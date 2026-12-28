// Real-browser checks for the main claims that carry their own rating (ratedHtml in assets/js/story.js, evidence standard section 22):
// the record page on a computer and a phone, the Atlas panel, a link to one claim, Spanish, and records that are not rated yet.
// Run: python3 -m http.server 8765 (repo root), then node scripts/test_claim_ratings.mjs
// Set OA_SHOTS=<folder> to also save screenshots.
import {chromium as pw} from 'playwright';
import fs from 'node:fs';
const B = process.env.OA_BASE || 'http://127.0.0.1:8765/';
const root = new URL('../', import.meta.url), json = p => JSON.parse(fs.readFileSync(new URL(p, root), 'utf8'));
const out = process.env.OA_SHOTS ? process.env.OA_SHOTS.replace(/\/?$/, '/') : ''; if (out) fs.mkdirSync(out, {recursive: true});
const fails = []; const check = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails.push(m); };
const names = Object.fromEntries(json('data/evidence-ratings.json').ratings.map(r => [r.key, r]));
const events = json('data/events.json'), rated = events.filter(e => e.claim_ratings).map(e => e.id);
check(rated.length >= 4, `${rated.length} records have rated main claims`);

const b = await pw.launch({headless: true, ...(process.env.OA_CHROMIUM ? {executablePath: process.env.OA_CHROMIUM} : {}), args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
async function open(path, vw, vh, prefs = {}) {
  const ctx = await b.newContext({viewport: {width: vw, height: vh}, deviceScaleFactor: 2, hasTouch: vw < 600});
  await ctx.addInitScript(p => localStorage.setItem('oa-prefs', JSON.stringify(p)), Object.assign({quality: 'lite'}, prefs));
  const p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) p.errs.push(m.text()); });
  await p.goto(B + path, {waitUntil: 'domcontentloaded'});
  await p.waitForSelector('#story:not([hidden])', {timeout: 40000});
  if (await p.$('#ack')) await p.click('#ack');
  return {ctx, p};
}
const shot = async (p, sel, name) => { if (!out) return; await p.$eval(sel, el => el.scrollIntoView({block: 'start'})); await p.waitForTimeout(300); await p.screenshot({path: out + name}); };

// Every rated record: the page holds each claim with the right label, straight from the file, before any script runs.
for (const id of rated) {
  const kc = json(`data/evidence/${id}.json`).key_claims, html = fs.readFileSync(new URL(`events/${id}.html`, root), 'utf8');
  check(kc.every(c => html.includes(`id="rated-${c.id}"`)) && (html.match(/class="oa-rated-item /g) || []).length === kc.length, `${id}: all ${kc.length} claims are written into the page`);
  check(!html.includes('oa-rated-wait') && !html.includes('oa-rated-none'), `${id}: no waiting line and no "not rated" note`);
}

for (const [name, vw, vh] of [['computer', 1280, 800], ['phone', 390, 844]]) {
  const {ctx, p} = await open('events/my-lai-massacre.html', vw, vh);
  const kc = json('data/evidence/my-lai-massacre.json').key_claims;
  const seen = await p.$$eval('.oa-rated-item', els => els.map(li => ({id: li.id, chip: li.querySelector('.verdict-chip').textContent, claim: li.querySelector('.oa-rated-claim b').textContent, open: li.querySelector('details').open})));
  check(JSON.stringify(seen.map(x => [x.id, x.chip, x.claim])) === JSON.stringify(kc.map(c => ['rated-' + c.id, names[c.label].en, c.claim])), `${name}: each claim shows its own rating`);
  check(seen.every(x => !x.open), `${name}: evidence starts closed`);
  check(await p.$eval('.oa-rated-count', el => el.textContent.replace(/\s+/g, ' ').trim()) === '5 main claims rated: 2 established, 1 well documented, 2 contested', `${name}: the count line adds up`);
  check(await p.$eval('#on-this-page, .record-menu, nav', () => !!document.querySelector('a[href$="#the-main-claims-rated"]')), `${name}: the page menu lists the section`);
  const sum = await p.$('#rated-k2 summary'), box = await sum.boundingBox();
  check(box.height >= 44, `${name}: "See the evidence" is at least 44px tall (${Math.round(box.height)})`);
  await sum.scrollIntoViewIfNeeded(); await sum.click();
  const k2 = kc[1], shown = await p.$eval('#rated-k2', li => ({open: li.querySelector('details').open, quotes: [...li.querySelectorAll('blockquote p')].map(q => q.textContent), heads: [...li.querySelectorAll('h4')].map(h => h.textContent), links: [...li.querySelectorAll('.oa-rated-open a')].map(a => a.href)}));
  check(shown.open && JSON.stringify(shown.quotes) === JSON.stringify([...k2.evidence, ...k2.against].map(x => x.excerpt)), `${name}: the passages are the file's words, for and against`);
  check(JSON.stringify(shown.heads) === JSON.stringify(['What supports it', 'What goes against it']), `${name}: both sides are headed`);
  check(shown.links.length === 3 && shown.links.every(u => /^https:\/\//.test(u)), `${name}: each passage links to its source`);
  check(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `${name}: nothing is wider than the screen`);
  await shot(p, '#the-main-claims-rated', `ratings-${name}.png`);
  // Keyboard: the summary opens with Enter.
  await p.focus('#rated-k1 summary'); await p.keyboard.press('Enter');
  check(await p.$eval('#rated-k1 details', d => d.open), `${name}: Enter opens the evidence`);
  check(!p.errs.length, `${name}: no script errors${p.errs.length ? ': ' + p.errs[0] : ''}`);
  await ctx.close();
}

{ // A link to one claim opens it.
  const {ctx, p} = await open('events/gulf-of-tonkin-incident.html#rated-k5', 1280, 800);
  await p.waitForFunction(() => document.querySelector('#rated-k5 details').open, null, {timeout: 10000}).catch(() => {});
  check(await p.$eval('#rated-k5 details', d => d.open), 'a link to one claim opens its evidence');
  check(await p.$eval('#rated-k5', li => { const r = li.getBoundingClientRect(); return r.top >= 0 && r.top < window.innerHeight; }), 'and brings the claim into view');
  check(await p.$eval('#rated-k5 .verdict-chip', c => c.textContent) === 'Contested', 'the disputed claim is rated Contested');
  await ctx.close();
}
{ // The Atlas panel loads the same list from the file.
  const {ctx, p} = await open('atlas.html#event=tuskegee-syphilis-study', 1280, 800);
  await p.waitForSelector('#story .oa-rated-item', {timeout: 40000});
  const kc = json('data/evidence/tuskegee-syphilis-study.json').key_claims;
  check(await p.$$eval('#story .oa-rated-item', x => x.length) === kc.length && !(await p.$('#story .oa-rated-wait')), 'Atlas panel: the ratings load into the story');
  await p.click('#story #rated-k4 summary');
  check(await p.$eval('#story #rated-k4', li => li.querySelectorAll('blockquote').length) === 3, 'Atlas panel: the passages open');
  await shot(p, '#story .oa-rated', 'ratings-atlas.png');
  check(!p.errs.length, `Atlas panel: no script errors${p.errs.length ? ': ' + p.errs[0] : ''}`);
  await ctx.close();
}
{ // Spanish.
  const {ctx, p} = await open('events/federal-indian-boarding-schools.html', 390, 844, {lang: 'es'});
  await p.waitForFunction(() => /calificadas/.test(document.querySelector('#the-main-claims-rated').textContent), null, {timeout: 10000}).catch(() => {});
  check(await p.$eval('#the-main-claims-rated', h => h.textContent) === 'Las afirmaciones principales, calificadas', 'Spanish: the heading is translated');
  check(await p.$eval('#rated-k4 .verdict-chip', c => c.textContent) === names.unproven.es, 'Spanish: the rating uses the name in the ratings file');
  await ctx.close();
}
{ // A record that has not been rated says so, and a Claims record keeps its own claim-by-claim labels.
  const plain = events.find(e => !e.claim_ratings && e.status === 'published' && !['unproven', 'disproven'].includes(e.evidence_strength) && !e.record && !(e.claims || []).some(c => c.label));
  const {ctx, p} = await open(`events/${plain.id}.html`, 390, 844);
  check(/have not been rated one by one yet/.test(await p.$eval('.oa-rated-none', el => el.textContent)) && !(await p.$('.oa-rated')), `${plain.id}: says its claims are not rated yet`);
  await ctx.close();
  const claim = events.find(e => e.evidence_strength === 'disproven' && (e.claims || []).some(c => c.label));
  const html = fs.readFileSync(new URL(`events/${claim.id}.html`, root), 'utf8');
  check(!html.includes('oa-rated-none') && !html.includes('class="oa-rated"'), `${claim.id}: a Claims record is left as it was`);
}
await b.close();
if (fails.length) { console.log(`\n${fails.length} failed`); process.exit(1); }
console.log('\nAll claim rating checks passed');
