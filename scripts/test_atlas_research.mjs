// The Atlas's clean opening, its four ways in, the research filters, the list of records and the country profiles.
// Usage: node scripts/test_atlas_research.mjs [desk|phone]   (a server on 8765; OA_SHOTS=folder saves pictures)
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const base = process.env.OA_BASE || 'http://127.0.0.1:8765/', shots = process.env.OA_SHOTS, only = process.argv[2];
const browser = await chromium.launch({ executablePath: process.env.OA_CHROMIUM || undefined, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
async function open(hash, viewport, more = {}, lang) {
  const page = await (await browser.newContext({ viewport, reducedMotion: 'reduce', locale: 'en-US', ...more })).newPage(); page.setDefaultTimeout(45000);
  page.on('pageerror', e => errors.push(hash + ': ' + e.message)); page.asked = []; page.on('request', r => page.asked.push(r.url()));
  if (lang) await page.addInitScript(l => localStorage.setItem('oa-prefs', JSON.stringify({ lang: l })), lang);
  await page.goto(base + 'atlas.html' + hash, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.OAAtlas && document.querySelector('#oa-atlas-loading').hidden && /\d/.test(document.querySelector('#oa-atlas-status-text').textContent));
  return page;
}
const shot = (page, name) => shots ? page.screenshot({ path: `${shots}/${name}.png` }) : null;
// Pressed from inside the page: a software-drawn globe can hold Playwright's own clicks up for seconds.
const press = (page, sel) => page.evaluate(s => { const e = document.querySelector(s); if (!e) throw new Error('nothing to press: ' + s); e.click(); }, sel);
const there = (page, sel) => page.waitForFunction(s => document.querySelector(s)?.checkVisibility(), sel);
const pick = async (page, k, v) => { const sel = `[data-k="${k}"][data-v="${v}"]`; await page.waitForFunction(s => document.querySelector(s), sel); await press(page, sel); };
const group = (page, id) => page.evaluate(g => new Promise(r => { document.querySelector(`[data-group="${g}"]`).open = true; setTimeout(r, 60); }), id);
const count = page => page.evaluate(() => +document.querySelector('.research-count b').textContent.replace(/\D/g, ''));
const beside = (page, k, v) => page.evaluate(([k, v]) => { const e = document.querySelector(`[data-k="${k}"][data-v="${v}"]`); return e ? +e.closest('label,button').querySelector('b').textContent.replace(/\D/g, '') : 0; }, [k, v]);
const markers = page => page.evaluate(() => document.querySelectorAll('#globe .node-anchor, #globe .oa-cluster-anchor').length);
const hash = page => page.evaluate(() => decodeURIComponent(location.hash.replace(/\+/g, ' ')));
const seen = (page, sel) => page.evaluate(s => !!document.querySelector(s)?.checkVisibility(), sel);
const tab = async (page, t) => { await press(page, '#place-tab-' + t); await page.waitForFunction(() => document.querySelector('#place-panel') && !document.querySelector('#place-panel[aria-busy]')); return page.innerText('#place-panel'); };

async function desk() {
  const page = await open('', { width: 1280, height: 800 });
  // A clean Earth: nothing is asked of the visitor and nothing else has been loaded.
  assert.equal(await markers(page), 0, 'no markers'); for (const s of ['#timeline', '#filters.open', '#discover', '#legend', '.oa-layer-content', '#topics']) assert.equal(await seen(page, s), false, s + ' stays closed');
  assert.ok(await seen(page, '.first-hint button')); assert.equal(await hash(page), '');
  assert.ok(!page.asked.some(u => /atlas-research|atlas-country|research\.json|data\/history\.json|web-near/.test(u)), 'research, histories and connections wait until they are wanted'); await shot(page, 'open');
  assert.match(await page.innerText('[data-hint=records]'), /^Browse all \d+ records$/); assert.equal(await seen(page, '#oa-atlas-status'), false, 'the way to all records stands in the tip, and only there');
  await press(page, '[data-hint=records]'); await there(page, '#oa-atlas-list-body [data-record]'); assert.ok(await seen(page, '#research-tab-records[aria-selected=true]')); assert.equal(await markers(page), 0, 'reading the list leaves the Earth clean'); await press(page, '#close-filters');
  // Each way in shows only its own choices.
  for (const way of ['subject', 'place', 'journeys']) { await press(page, '#discover-' + way); await there(page, `[data-way=${way}]`); assert.equal(await page.evaluate(() => [...document.querySelectorAll('[data-way]')].filter(d => !d.hidden).length), 1); assert.equal(await seen(page, '#timeline'), false); }
  await press(page, '#discover-period'); await there(page, '#timeline'); assert.equal(await seen(page, '#discover'), false); await press(page, '#discover-period'); assert.equal(await seen(page, '#timeline'), false);
  await press(page, '#discover-subject'); await there(page, '[data-theme=repression]'); await shot(page, 'subject'); await press(page, '[data-theme=repression]');
  await there(page, '#shelf-narrow .shelf-tile'); await page.waitForFunction(() => document.querySelectorAll('#globe .oa-total').length > 4); assert.match(await hash(page), /theme=repression/);
  assert.equal(await page.evaluate(() => document.querySelectorAll('#globe .oa-cluster-anchor').length), 0, 'totals stand in place of a crowd of markers'); await press(page, '[data-discover-close]');
  // The person's own example: South America, the twentieth century, political repression.
  await press(page, '#toggle-filters'); await press(page, '#research-tab-filters'); await there(page, '.research-count'); await pick(page, 'region', 'South America'); await group(page, 'period'); await press(page, '[data-span="1901,2000"]');
  const n = await count(page), records = JSON.parse(await (await page.request.get(base + 'data/events-list.json')).text()); assert.ok(n > 2 && n < 40, 'records: ' + n);
  await group(page, 'subject'); await group(page, 'entities'); await group(page, 'accountability');
  assert.equal(await page.evaluate(() => [...document.querySelectorAll('#research-body .research-option:not(.is-on) b')].filter(b => b.textContent === '0').length), 0, 'a choice that would leave nothing is not offered');
  const said = await page.evaluate(() => { const b = [...document.querySelectorAll('[data-facet=country] input:not(:checked)')][0]; return { v: b.dataset.v, n: +b.closest('label').querySelector('b').textContent }; });
  await shot(page, 'filters'); await pick(page, 'country', said.v); assert.equal(await count(page), said.n, 'the number beside a choice is what it leaves');
  const second = await page.evaluate(() => { const b = [...document.querySelectorAll('[data-facet=country] input:not(:checked)')][0]; return b.dataset.v; }), alone = await beside(page, 'country', second);
  await pick(page, 'country', second); const either = await count(page); assert.ok(either >= said.n && either <= said.n + alone, 'either of two countries'); assert.ok(await seen(page, '[data-join=any][aria-pressed=true]'));
  await press(page, '[data-k=country][data-join=all]'); assert.ok(await count(page) <= either, 'both of two countries'); assert.match(await hash(page), /join=country\.all/);
  // Undo, one group, everything.
  await press(page, '[data-do=undo]'); assert.equal(await count(page), either); await press(page, '[data-do=undo]'); assert.equal(await count(page), said.n); await press(page, '[data-do=undo]'); assert.equal(await count(page), n);
  await press(page, '[data-reset=scope]'); const h = await hash(page); assert.ok(!/region=|section=/.test(h) && /theme=repression/.test(h) && /to=2000/.test(h), 'only one group is reset: ' + h); await press(page, '[data-do=undo]'); assert.equal(await count(page), n);
  // Open means usable at once: with a visibility that is still changing, nothing inside takes the keyboard.
  assert.equal(await page.evaluate(async () => { const p = document.querySelector('#filters'), was = p.className; p.classList.remove('open'); await new Promise(r => setTimeout(r, 400)); p.className = was; return getComputedStyle(p).visibility; }), 'visible', 'the panel can be used the moment it opens');
  // The list holds the same records, opens one, and gives the keyboard back.
  await press(page, '#research-tab-records'); await page.waitForFunction(n => document.querySelectorAll('#oa-atlas-list-body [data-record]').length === n, n); await shot(page, 'records');
  await page.focus('#oa-atlas-list-body [data-record]'); const row = await page.evaluate(() => document.activeElement.dataset.record); await page.keyboard.press('Enter'); await there(page, '#story h2'); await page.keyboard.press('Escape');
  await page.waitForFunction(r => document.activeElement?.dataset.record === r, row);
  // What is chosen stands above the list, and one press takes a choice away.
  assert.equal(await page.locator('#research-now [data-drop]').count(), 4); await press(page, '#research-now [data-drop=region]'); await page.waitForFunction(n => +document.querySelector('#research-n').textContent > n, n); assert.ok(!/region=/.test(await hash(page))); await press(page, '#research-tab-filters'); await press(page, '[data-do=undo]'); assert.equal(await count(page), n);
  // To the Vault, and into the visitor's own research.
  await press(page, '#research-tab-filters');
  const go = await page.evaluate(() => { const p = new URL(OAAtlasResearch.vault(), document.baseURI); return { path: p.pathname, ids: p.searchParams.get('records').split(','), label: p.searchParams.get('label'), from: p.searchParams.get('from') }; });
  assert.ok(/index\.html$/.test(go.path)); assert.equal(go.ids.length, n); assert.ok(go.ids.every(i => records.some(r => r.id === i))); assert.match(go.label, /South America/); assert.ok(go.from.startsWith('atlas.html#'));
  await press(page, '[data-do=save]'); await page.fill('#research-name', 'My question'); await page.keyboard.press('Enter'); await page.waitForFunction(() => /Saved/.test(document.querySelector('#research-said').textContent));
  await press(page, '[data-do=clear]'); assert.ok(!/theme|region/.test(await hash(page)));
  // Large sets go by way of this browser.
  const big = await page.evaluate(() => { OAAtlasResearch; const u = new URL(OAAtlasResearch.vault(), document.baseURI); return { r: u.searchParams.get('records'), s: JSON.parse(localStorage.getItem('oa-vault-set')), len: u.href.length }; });
  assert.equal(big.r, 'stored'); assert.ok(big.s.ids.length > 250 && big.s.from.startsWith('atlas.html') && big.len < 3000);
  await press(page, '#close-filters');
  // The saved address, with the first Atlas closed: two globes drawn at once are too much for a slow machine.
  const work = await page.context().newPage(); work.setDefaultTimeout(45000); await page.close(); work.on('pageerror', e => errors.push('workspace: ' + e.message)); await work.goto(base + 'workspace.html'); await work.click('[data-desk-tab=investigations]'); const link = work.locator('a[href*="theme=repression"]').first(); await link.waitFor({ state: 'attached' }); assert.match(await work.innerText('main'), /My question[\s\S]*Open in the Atlas/);
  const back = await link.getAttribute('href'); await work.goto(base + back.replace(/^\.\//, '')); await work.waitForFunction(n => new RegExp('^' + n + ' ').test(document.querySelector('#oa-atlas-status-text')?.textContent || ''), n); await work.close();   // the saved address brings the same records back
  console.log(`ok   clean opening, ways in, filters (${n} records in the example), list, saving and the Vault`); await page.context().close();
}
// One question after another, the Earth whole above them, and totals until the reader asks for single records.
async function steps() {
  for (const [w, h, more] of [[1280, 800, {}], [390, 844, { isMobile: true, hasTouch: true }]]) {
    const page = await open('', { width: w, height: h }, more), whole = async what => {
      const free = () => page.evaluate(() => { const g = OAAtlas.globeCenter(), top = Math.max(...['.topbar', '.main-row'].map(q => document.querySelector(q).getBoundingClientRect().bottom)); return { y: g.y, r: g.r, top, end: Math.min(...['#discover', '#timeline', '.oa-mapbar'].map(q => document.querySelector(q)).filter(e => e.offsetHeight).map(e => e.getBoundingClientRect().top)) }; });
      // The Earth moves only in drawn frames. Without a graphics card the page can answer for many seconds before the next one, so time alone does not count: 12 seconds and 20 frames do.
      const drawn = () => page.evaluate(() => { if (globalThis.__frames == null) { globalThis.__frames = 0; (function next() { globalThis.__frames++; requestAnimationFrame(next); })(); } return globalThis.__frames; }), first = await drawn(), start = Date.now();
      let f, n = 0; for (let i = 0; i < 60 || n < 20 && Date.now() - start < 90000; i++) { n = await drawn() - first; f = await free(); if (f.y - f.r >= f.top - 2 && f.y + f.r <= f.end + 2 && f.r > 60) return; await page.waitForTimeout(200); } assert.fail(what + ': the Earth is not whole above the panel after ' + n + ' frames ' + JSON.stringify(f));
    };
    for (const way of ['subject', 'place', 'journeys', 'period']) { await press(page, '#discover-' + way); await page.waitForTimeout(300); await whole(way); }
    await press(page, '#discover-subject'); await press(page, '#toggle-facts'); await there(page, '#shelf-narrow [data-pick=region]'); await whole('narrow');
    const left = () => page.evaluate(() => +document.querySelector('#shelf-question').textContent.replace(/^\D+/, '').match(/\d+/)[0]);
    const tile = async k => { const n = await page.evaluate(k => { const b = document.querySelector(`#shelf-narrow [data-pick=${k}]`), n = +b.querySelector('b').textContent; b.click(); return n; }, k); await page.waitForTimeout(500); return n; };
    assert.equal(await tile('region'), await left(), 'an answer leaves what it said'); assert.match(await hash(page), /show=totals/); await tile('country'); await there(page, '#shelf-narrow [data-pick=period]');
    // The number stands on the globe from the next drawn frame, which can take seconds without a graphics card.
    const numbers = () => page.locator('#globe .oa-total').count(); for (let i = 0; i < 100 && await numbers() !== 1; i++) await page.waitForTimeout(200); assert.equal(await numbers(), 1, 'one country, one number');
    await press(page, '[data-shelf=skip]'); await there(page, '#shelf-narrow [data-pick=types]'); await press(page, '[data-shelf=back]'); await there(page, '#shelf-narrow [data-pick=period]'); await tile('period'); await there(page, '.shelf-records [data-open]'); assert.ok(await page.locator('.shelf-records [data-open]').count() <= 12);
    await press(page, '[data-drop=country]'); await page.waitForTimeout(300); assert.ok(!/country=/.test(await hash(page))); await press(page, '[data-shelf=all]'); assert.equal(await seen(page, '#discover'), false); await page.waitForFunction(() => document.querySelector('#globe .oa-cluster-anchor') && !document.querySelector('#globe .oa-total'));
    // The name and the parts of a place stay where they are while its page scrolls.
    await page.evaluate(() => { OurAtrocities.openPlace('Germany'); document.querySelector('#place-tab-records').click(); }); await there(page, '#place-panel [data-go]');
    const head = await page.evaluate(() => { const s = document.querySelector('#story'), t = document.querySelector('.place-top'); s.scrollTop = 400; const a = s.getBoundingClientRect(), b = t.getBoundingClientRect(), x = a.left + a.width / 2; return { gap: b.top - a.top, over: [2, 20, b.height - 3].every(y => t.contains(document.elementFromPoint(x, b.top + y))), left: b.left - a.left, right: a.right - b.right, scrolled: s.scrollTop }; });
    assert.ok(head.scrolled > 100 && head.gap <= 2 && head.over && head.left <= 2 && head.right <= 18, 'the head of a profile stays: ' + JSON.stringify(head)); await page.context().close();
  }
  console.log('ok   step by step, whole Earth above every panel, totals, fixed place header');
}
async function country() {
  const page = await open('', { width: 1280, height: 800 });
  await press(page, '#discover-place'); await there(page, '#place-find'); await page.fill('#place-find', 'argen'); await press(page, '[data-place-row=Argentina]'); await there(page, '.place-tabs');
  assert.ok(!page.asked.some(u => /history\.json|web-near|layers\.json|atlas-country/.test(u)), 'nothing but the summary is loaded'); await page.waitForFunction(() => document.querySelectorAll('#globe .node-anchor, #globe .oa-cluster-anchor').length > 0); assert.ok(await markers(page) > 0, 'the country brings its records');
  assert.match(await tab(page, 'land'), /Chile/); await shot(page, 'country'); assert.match(await tab(page, 'links'), /People|Governments/); assert.ok((await tab(page, 'journeys')).length > 40); assert.ok((await tab(page, 'history')).length > 40);
  await tab(page, 'records'); const title = await page.evaluate(() => document.querySelector('#place-panel [data-go]').textContent); await press(page, '#place-panel [data-go]'); await there(page, '.oa-back-to-place'); await page.waitForFunction(t => (document.querySelector('#story h2')?.textContent || '').includes(t.slice(0, 12)), title.trim());
  await press(page, '.oa-back-to-place'); await there(page, '#place-tab-records[aria-selected=true]'); assert.equal(await page.locator('.node-anchor.active').count(), 0, 'no record is left marked');
  await page.focus('#place-tab-records'); await page.keyboard.press('ArrowRight'); assert.equal(await page.evaluate(() => document.activeElement.id), 'place-tab-history');
  // Two places in quick succession: the slower answer may not take over the newer one.
  await page.evaluate(() => { OurAtrocities.openPlace('Germany'); document.querySelector('#place-tab-history').click(); OurAtrocities.openPlace('Japan'); document.querySelector('#place-tab-land').click(); }); await page.waitForFunction(() => !document.querySelector('#place-panel[aria-busy]') && /Asia/.test(document.querySelector('#place-panel').textContent));
  console.log('ok   country profile: tabs on demand, back to the country, keyboard'); await page.context().close();
}
async function phone() {
  const page = await open('', { width: 390, height: 844 }, { isMobile: true, hasTouch: true }, 'es'), wide = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  assert.ok(await wide()); await shot(page, 'phone');
  const bar = await page.evaluate(() => [...document.querySelectorAll('.oa-mapbar [data-discover], #toggle-filters, #more-btn')].map(e => { const r = e.getBoundingClientRect(); return [e.id, r.left, r.right, r.height]; }));
  assert.ok(bar.every(b => b[1] >= 0 && b[2] <= 391 && b[3] >= 36), 'the whole bar fits: ' + JSON.stringify(bar)); assert.ok(bar.slice(1).every((b, i) => b[1] >= bar[i][2] - 1), 'nothing in the bar overlaps');
  for (const w of ['subject', 'place', 'journeys']) { await press(page, '#discover-' + w); await page.waitForTimeout(400); assert.ok(await wide()); await shot(page, 'phone-' + w); assert.doesNotMatch(await page.innerText('#discover'), /\b(Choose|Lessons|Whole|records|region)\b/, w + ' is in Spanish'); }
  await press(page, '#toggle-filters'); await press(page, '#research-tab-filters'); await there(page, '.research-count'); await pick(page, 'region', 'Europe'); await shot(page, 'phone-filters'); assert.ok(await wide()); assert.doesNotMatch(await page.innerText('#filters'), /\b(Filters|Records|Clear|Undo|Show|Scope|Region|matches)\b/, 'the panel is in Spanish');
  const n = await count(page); assert.match(await page.innerText('#research-show'), new RegExp(String(n))); await press(page, '#research-show'); assert.equal(await seen(page, '#filters.open'), false); await page.waitForFunction(() => document.querySelector('#globe .oa-total'));
  // 2D stands on the same records.
  await press(page, '[data-view=map]'); assert.match(await page.innerText('#oa-atlas-status-text'), new RegExp('^' + n + ' '));
  await page.evaluate(() => OurAtrocities.openPlace('Germany')); await there(page, '.place-tabs'); assert.ok(await wide()); await shot(page, 'phone-country');
  // The panel of the timeline: its title, its eras and its buttons, before and after a period is chosen.
  await press(page, '#story .close'); await press(page, '#discover-period'); await there(page, '#timeline .shelf-h'); const inSpanish = async () => assert.doesNotMatch(await page.evaluate(() => { const t = document.querySelector('#timeline'); return t.querySelector('.shelf-h').textContent + t.querySelector('.t-head').textContent + t.querySelector('#t-eras').innerHTML; }), /Choose|All years|Next|BCE|Ancient|Medieval|World wars|Cold War|Since|The 1800s|modern/, 'the timeline is in Spanish');
  await inSpanish(); await press(page, '#t-eras button[data-i="0"]'); await page.waitForTimeout(400); await inSpanish(); assert.match(await page.innerText('#t-from-label'), /a\. C\.$/);
  console.log('ok   phone, in Spanish'); await page.context().close();
}
// A long list has the whole panel: the bar steps aside on the way down and comes back on the way up. A record gives the place in the list back.
async function room() {
  for (const [w, h, more] of [[1280, 800, {}], [390, 844, { isMobile: true, hasTouch: true }]]) {
    const page = await open('', { width: w, height: h }, more), is = () => page.evaluate(() => { const r = document.querySelector('#research-records'), p = r.getBoundingClientRect(), hit = document.elementFromPoint(p.left + 60, p.top + 30); return { bar: !!hit?.closest('.filters-head'), top: r.scrollTop, tall: p.height, low: document.body.classList.contains('research-low'), open: document.querySelector('#filters').classList.contains('open') }; });
    const go = async to => { await page.evaluate(to => document.querySelector('#research-records').scrollTo(0, to), to); await page.waitForTimeout(400); };
    await press(page, '[data-hint=records]'); await there(page, '#oa-atlas-list-body [data-record]'); assert.ok((await is()).bar); const first = await is(); assert.ok(first.tall > (w > 900 ? 500 : 600), 'the list has the panel to itself: ' + first.tall);
    await go(3000); assert.equal((await is()).bar, false, 'on the way down the bar is away'); await go(2900); assert.ok((await is()).bar, 'one move up brings it back'); await go(3000);
    const id = await page.evaluate(() => { const p = document.querySelector('#research-records').getBoundingClientRect(), r = document.elementFromPoint(p.left + 150, p.top + 300).closest('[data-record]'); r.click(); return r.dataset.record; }); await there(page, '#story h2'); await page.waitForTimeout(400);
    if (w < 700) { assert.equal((await is()).open, false); await there(page, '.oa-back-to-group'); await press(page, '.oa-back-to-group'); } else await press(page, '#story .close');
    await page.waitForFunction(id => document.activeElement?.dataset.record === id, id); const again = await is(); assert.ok(again.open && Math.abs(again.top - 3000) < 3, 'back at the same place: ' + JSON.stringify(again));
    if (w < 700) { await press(page, '#research-grip'); await page.waitForTimeout(400); assert.ok((await is()).tall < first.tall - 150, 'half of the screen for the map'); await press(page, '#research-grip'); await page.waitForTimeout(400); assert.ok((await is()).tall >= first.tall - 2); }
    await press(page, '#research-tab-filters'); await press(page, '#research-tab-records'); assert.ok(Math.abs((await is()).top - 3000) < 3, 'each side keeps its place'); await page.context().close();
  }
  console.log('ok   the research panel: room to scroll, and back to the same place');
}
async function links() {   // addresses shared before
  // A button pressed while the page is still loading is answered as soon as it can be.
  const slow = await (await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })).newPage(); let go; const held = new Promise(r => go = r);
  await slow.route(/assets\/js\/app\.js/, async r => { await held; await r.continue(); }); await slow.goto(base + 'atlas.html', { waitUntil: 'commit' }); await slow.waitForSelector('#toggle-filters'); await press(slow, '#toggle-filters'); go(); await there(slow, '#oa-atlas-list-body [data-record]'); await slow.context().close();
  const list = await open('#view=list', { width: 1280, height: 800 }); await there(list, '#oa-atlas-list-body [data-record]'); assert.ok(await seen(list, '#research-tab-records[aria-selected=true]')); assert.match(await hash(list), /from=1992/); await list.context().close();
  const old = await open('#type=genocide&region=Europe&from=1900&to=1950&us=response', { width: 1000, height: 800 }); assert.match(await old.innerText('#oa-atlas-status-text'), /^\d+ records? of/); assert.equal(await old.evaluate(() => document.querySelector('#filter-count').textContent), '4'); await old.context().close();
  const quiet = await open('#from=none&at=10,20,2', { width: 1000, height: 800 }); assert.equal(await markers(quiet), 0); await quiet.context().close();
  const event = await open('#event=my-lai-massacre', { width: 1000, height: 800 }); await there(event, '#story h2'); assert.ok(await markers(event) >= 1); await event.context().close();
  console.log('ok   older addresses still lead to what they meant');
}
try { for (const [k, f] of Object.entries({ desk, steps, country, phone, room, links })) if (!only || only === k) await f(); assert.deepEqual(errors, []); } finally { await browser.close(); }
