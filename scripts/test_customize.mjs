// What Customize in the Control Center changes on the pages. Needs a server on port 8765 and Playwright.
//   node scripts/test_customize.mjs [care|comfort|view|resume|privacy|light|size ...]
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
const U = process.env.SITE || 'http://localhost:8765/', want = process.argv.slice(2), care = JSON.parse(await readFile(new URL('../data/care.json', import.meta.url)));
const browser = await chromium.launch(), failed = [];
// A new visitor, with what their browser already holds
async function visitor({w = 1280, h = 900, prefs, kept = {}} = {}) {
  const c = await browser.newContext({viewport: {width: w, height: h}, hasTouch: w < 700, isMobile: w < 700}); await c.addInitScript(([p, k]) => { if (sessionStorage.getItem('test')) return; sessionStorage.setItem('test', '1'); if (p) localStorage.setItem('oa-prefs', JSON.stringify(p)); for (const n in k) localStorage.setItem(n, JSON.stringify(k[n])); }, [prefs, kept]);
  const p = await c.newPage(); p.on('pageerror', e => failed.push(`${p.url()}: ${e.message}`)); p.setDefaultTimeout(20000); return p;
}
const customize = async p => { await p.click('.cc-launch', {timeout: 60000}); await p.waitForSelector('.cc[open]'); await p.waitForFunction(() => window.OAControl?.on); await p.click('.cc-tools button:last-child'); await p.waitForSelector('.cc-parts'); };
const stored = (p, k) => p.evaluate(k => JSON.parse(localStorage.getItem(k)), k), look = p => p.evaluate(() => document.documentElement.className);
const blurred = (p, s) => p.$eval(s, i => getComputedStyle(i).filter.includes('blur')), ready = p => p.waitForFunction(() => document.documentElement.classList.contains('oa-care-ready'));
const READING = {id: 'my-lai-massacre', title: 'My Lai Massacre', at: 'who-was-affected', when: Date.now() - 5000};

const parts = {
  async care() {
    const plain = await visitor(), asked = []; plain.on('request', r => asked.push(r.url())); await plain.goto(U + 'events/my-lai-massacre.html'); await plain.waitForLoadState('load');
    assert(!asked.some(u => /care\.js/.test(u)), 'nobody who did not ask fetches the list'); assert.equal(await blurred(plain, '.record-photo img'), false); assert.equal(await plain.$('.care-note'), null);
    await customize(plain); await plain.check('[name=cc-blur]'); await ready(plain); assert.equal(await blurred(plain, '.record-photo img'), true, 'the page that is open changes at once'); await plain.uncheck('[name=cc-blur]'); assert.equal(await blurred(plain, '.record-photo img'), false); assert.equal(await plain.isVisible('.care-show'), false);
    const p = await visitor({prefs: {blur: true, warn: true}}); await p.goto(U + 'events/my-lai-massacre.html'); await p.waitForSelector('.care-note[open]');
    assert.match(await p.textContent('.care-note'), /My Lai Massacre.*sexual violence and the killing of children\. It shows graphic pictures\./s); await p.click('.care-note button >> nth=0');
    assert.equal(await p.$('.care-note'), null); assert(await p.isVisible('.record-text h3'), 'the page\'s own note is answered by the same press'); assert(await p.isVisible('.record-photo figcaption a'), 'the credit stays in view');
    await p.click('.care-show'); assert.equal(await blurred(p, '.record-photo img'), false); await p.click('.care-show'); assert.equal(await blurred(p, '.record-photo img'), true); await p.reload(); await ready(p); assert.equal(await p.$('.care-note'), null, 'asked once in a visit');
    await p.goto(U + 'index.html'); await ready(p); await p.goto(U + 'people/mary-turner.html'); await p.waitForSelector('.care-note[open]'); await p.click('.care-note button >> nth=1'); await p.waitForURL(/index\.html|\/$/).catch(async () => assert.match(p.url(), /index\.html/));
    await p.goto(U + 'events/apollo-11.html').catch(() => {}); assert.equal(await p.$('.care-note'), null);
    // A phone, a case in Stolen Lives, and a photo inside a link: it stays blurred and the link still works
    const s = await visitor({w: 390, h: 844, prefs: {blur: true, warn: true, lang: 'es'}, kept: {'oa-research-language': 'es'}}); await s.goto(U + 'serial-killers/ted-bundy.html'); await s.waitForSelector('.care-note[open]'); assert.match(await s.textContent('.care-note'), /Antes de leer.*Trata de asesinato/s); await s.keyboard.press('Escape'); await s.waitForURL(/index\.html/);
    await s.goto(U + 'events/congo-free-state.html'); await s.click('.care-note button >> nth=0'); await s.evaluate(() => scrollTo(0, 0)); await s.waitForTimeout(200); await s.locator('.record-photo img').tap({position: {x: 190, y: 60}}); assert.equal(await blurred(s, '.record-photo img'), false, 'a tap on the picture opens it');
    const g = await visitor({prefs: {blur: true}}); await g.goto(U + 'history/india.html'); await ready(g); const hard = await g.$$eval('img.care-hard', l => l.map(i => [!!i.closest('a'), !!i.dataset.care])); assert(hard.length && hard.every(([a, o]) => a !== o)); assert.equal(await g.evaluate(() => document.querySelectorAll('img[src*="/photos/"]:not(.care-hard)').length > 0), true);
    const a = await visitor({prefs: {warn: true, blur: true}}); await a.goto(U + 'atlas.html#event=nanjing-massacre'); await a.waitForSelector('.story .warning .care-kinds', {timeout: 60000}); assert.match(await a.textContent('.care-kinds'), /sexual violence/);
    const m = await visitor({prefs: {blur: true}}); await m.goto(U + 'museum/origins-of-belief.html'); await m.waitForFunction(() => document.getElementById('mu-stage')?.classList.contains('hide-hard'));
    assert(care.pictures.length >= 40 && Object.keys(care.pages).length > 150);
  },
  async comfort() {
    const p = await visitor(); await p.goto(U + 'about.html'); await customize(p); await p.check('[name=cc-text][value=xl]', {force: true}); await p.check('[name=cc-contrast]'); await p.check('[name=cc-motion]');
    assert.match(await look(p), /oa-text-xl/); const x = await stored(p, 'oa-prefs'); assert.deepEqual([x.text, x.contrast, x.motion], ['xl', 'on', 'reduced']);
    assert.equal(await p.$eval('main', m => getComputedStyle(m).zoom), '1.26'); assert.equal(await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--muted').trim()), '#f5efe5');
    // The same choices reach the records, the Atlas' settings window and the workspace
    await p.goto(U + 'events/my-lai-massacre.html'); assert.match(await look(p), /oa-text-xl/); assert.equal(await p.isChecked('#settings [name=set-text][value=xl]'), true); await customize(p); assert.equal(await p.isChecked('[name=cc-text][value=xl]'), true); await p.check('[name=cc-text][value=normal]', {force: true}); assert.equal(await p.isChecked('#settings [name=set-text][value=normal]'), true); assert.doesNotMatch(await look(p), /oa-text/);
    await p.goto(U + 'workspace.html'); await customize(p); await p.check('[name=cc-text][value=large]', {force: true}); assert.match(await look(p), /oa-text-large/); assert.equal((await stored(p, 'oa-prefs')).contrast, 'on');
  },
  async view() {  // The view itself: it fits, can be touched, and speaks Spanish
    await Promise.all([['en', 1280, 800], ['es', 390, 844], ['es', 320, 568], ['es', 844, 390]].map(async ([lang, w, h]) => {
      const p = await visitor({w, h, prefs: {lang}, kept: {'oa-research-language': lang, 'oa-saved-records': ['x']}}); await p.goto(U + 'about.html'); await customize(p); await p.click('.cc-line button:has(use[href$="#delete"])'); await p.waitForSelector('.cc-wipe h4');
      const r = await p.evaluate(() => { const box = document.querySelector('.cc-panel').getBoundingClientRect(), all = [...document.querySelectorAll('.cc-mine :is(button,label,p,li,h3)')].filter(e => e.getClientRects().length); return {out: all.filter(e => { const b = e.getBoundingClientRect(); return b.left < box.left || b.right > box.right + 1; }).map(e => e.textContent), small: innerWidth <= 650 ? all.filter(e => e.matches('button:not(.cc-mine-top button),label') && e.getBoundingClientRect().height < 40).map(e => e.textContent) : [], words: document.querySelector('.cc-mine').innerText}; });
      assert.deepEqual([r.out, r.small], [[], []], `${lang} ${w}`); if (lang === 'es') assert.doesNotMatch(r.words, /\b(Blur|Warn|Text size|Erase|Privacy|Your|menu)\b/); await p.keyboard.press('Escape'); assert.equal(await p.isVisible('.cc-wipe'), false); await p.keyboard.press('Escape'); assert.equal(await p.$('.cc-parts'), null);
    }));
  },
  async size() {
    const pages = ['about', 'index', 'now', 'belief', 'power', 'progress', 'serial-killers', 'museum', 'observatory', 'sky-lessons', 'sanctuary', 'web', 'teachers', 'academy', 'research', 'methodology', 'support', 'start', 'gaza-timeline', 'documents', 'celestial-codex', 'missions', 'people/index', 'people/anne-frank', 'history/germany', 'belief/judaism', 'serial-killers/ted-bundy', 'places/hiroshima', 'compare/amritsar', 'academy/do-the-accounts-agree', 'expeditions/how-empires-and-cities-grew', 'web/bellarmine', 'museum/galileo', 'biographies/albert-einstein', 'documents/annie-davis-letter', 'codex/andromeda'];
    const wide = p => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), bad = [], left = [...pages];
    await Promise.all([1, 2, 3, 4].map(async () => { for (let n; (n = left.shift());) for (const w of [390, 1280]) { const p = await visitor({w, prefs: {text: 'xl', contrast: 'on'}}); await p.goto(`${U}${n}.html`, {waitUntil: 'domcontentloaded'}); await p.waitForTimeout(250);
      const over = await wide(p), cut = await p.evaluate(() => [...document.querySelectorAll('main h1,main h2,main p')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 60 && r.height > 8 && r.top < 3000 && (r.right > innerWidth + 2 || r.left < -2) && getComputedStyle(e).visibility === 'visible' && !e.closest('[class*=track],[class*=slide],[class*=strip],[style*=transform]') && (() => { for (let a = e.parentElement; a; a = a.parentElement) if (/auto|scroll/.test(getComputedStyle(a).overflowX)) return false; return true; })(); }).slice(0, 2).map(e => e.textContent.trim().slice(0, 40)));
      if (over > 1 || cut.length) bad.push([n, w, over, ...cut]); await p.context().close(); } })); assert.deepEqual(bad, []);
  },
  async resume() {
    const p = await visitor({kept: {'oa-last-read': READING, 'oa-tour-genocide-law-pos': {i: 1, done: false, when: Date.now() - 9e6}}}); await p.goto(U + 'about.html'); await p.click('.cc-launch'); await p.waitForSelector('.cc-resume a');
    assert.equal(await p.textContent('.cc-resume'), 'Continue where you left offMy Lai Massacre'); assert.match(await p.getAttribute('.cc-resume a', 'href'), /events\/my-lai-massacre\.html#who-was-affected$/); assert(!(await p.textContent('.cc-own')).includes('My Lai'), 'said once');
    await p.evaluate(() => localStorage.setItem('oa-last-read', JSON.stringify({...JSON.parse(localStorage.getItem('oa-last-read')), when: 1}))); await p.reload(); await p.click('.cc-launch'); await p.waitForSelector('.cc-resume a'); assert.match(await p.getAttribute('.cc-resume a', 'href'), /atlas\.html#lesson=/, 'the later of the two');
    await p.click('.cc-tools button:last-child'); await p.waitForSelector('.cc-parts'); await p.uncheck('[name=cc-resume]'); await p.click('.cc-mine-top button'); assert.equal(await p.isVisible('.cc-resume'), false); assert.equal(await stored(p, 'oa-last-read'), null); assert.equal((await stored(p, 'oa-control-center')).resume, false);
    const old = await visitor({kept: {'oa-control-center': {version: 1, suggest: false}, 'oa-last-read': READING}}); await old.goto(U + 'about.html'); await old.click('.cc-launch'); await old.waitForFunction(() => window.OAControl?.on); assert.equal(await old.isVisible('.cc-resume'), false, 'whoever had turned suggestions off is not given the line');
  },
  async privacy() {
    const SAVED = {'oa-saved-records': ['my-lai-massacre'], 'oa-research-notes': {a: 'mine'}, 'oa-sanctuary': {v: 1, things: []}, 'oa-museum': {films: {galileo: {mark: {scene: 'x', at: 3}, seen: ['x'], bookmarks: [{scene: 'x', at: 1}]}, other: {mark: {scene: 'y'}, bookmarks: []}}, settings: {rate: 1}}}, TRAIL = {'oa-last-read': READING, 'oa-recent-documents': [{id: 'a', at: 1}], 'oa-expedition-x': 2, 'oa-tour-x-pos': {i: 1}, 'oa-learned': {done: {}}};
    const p = await visitor({kept: {...SAVED, ...TRAIL}}); await p.goto(U + 'about.html'); await customize(p); await p.check('[name=cc-forget]');
    for (const k in TRAIL) assert.equal(await stored(p, k), null, k); for (const k of ['oa-saved-records', 'oa-research-notes']) assert.deepEqual(await stored(p, k), SAVED[k]); assert.deepEqual(await stored(p, 'oa-museum'), {films: {galileo: {bookmarks: [{scene: 'x', at: 1}]}}, settings: {rate: 1}}); assert((await stored(p, 'oa-sanctuary')).v, 'the Sanctuary is not touched');
    await p.goto(U + 'events/apollo-program.html').catch(() => {}); await p.goto(U + 'events/my-lai-massacre.html'); if (await p.isVisible('#ack')) await p.click('#ack'); for (let i = 0; i < 6; i++) { await p.mouse.wheel(0, 900); await p.waitForTimeout(80); } assert.equal(await stored(p, 'oa-last-read'), null, 'nothing new is written down');
    await p.goto(U + 'documents/annie-davis-letter.html'); await p.waitForLoadState('load'); assert.equal(await stored(p, 'oa-recent-documents'), null);
    await customize(p); await p.uncheck('[name=cc-forget]'); await p.goto(U + 'events/my-lai-massacre.html'); if (await p.isVisible('#ack')) await p.click('#ack'); for (let i = 0; i < 12 && !await stored(p, 'oa-last-read'); i++) { await p.mouse.wheel(0, 700); await p.waitForTimeout(80); } assert.equal((await stored(p, 'oa-last-read')).id, 'my-lai-massacre');
    // Erasing says what goes, asks, and can be called off
    await p.evaluate(() => { localStorage.setItem('someone-elses', '1'); return new Promise(ok => { const r = indexedDB.open('oa-research', 1); r.onupgradeneeded = () => r.result.createObjectStore('t'); r.onsuccess = () => { const t = r.result.transaction('t', 'readwrite'); t.objectStore('t').put(1, 1); t.oncomplete = () => { r.result.close(); ok(); }; }; }); });
    await p.goto(U + 'about.html'); await customize(p); await p.click('text=Erase everything kept here'); await p.waitForSelector('.cc-wipe h4'); const said = await p.textContent('.cc-wipe'); for (const w of ['saved records', 'Sanctuary', 'bookmarks', 'settings', 'cannot be undone', 'save a file']) assert(said.includes(w), w); await p.click('text=Keep it'); assert.deepEqual(await stored(p, 'oa-saved-records'), ['my-lai-massacre']);
    await p.click('text=Erase everything kept here'); await p.click('.cc-danger'); await p.waitForSelector('text=Everything is erased'); await p.click('text=Start fresh'); await p.waitForURL(/index\.html/); await p.waitForLoadState('load');
    assert.deepEqual(await p.evaluate(async () => [Object.keys(localStorage).filter(k => k !== 'someone-elses'), localStorage.getItem('someone-elses'), (await indexedDB.databases()).map(d => d.name)]), [[], '1', []]);
    // In the Sanctuary itself, where an open page saves while it closes
    const s = await visitor({kept: {'oa-sanctuary': SAVED['oa-sanctuary']}}); await s.goto(U + 'sanctuary.html'); await customize(s); await s.click('text=Erase everything kept here'); await s.click('.cc-danger'); await s.click('text=Start fresh'); await s.waitForURL(/index\.html/); assert.equal(await stored(s, 'oa-sanctuary'), null);
  },
  async light() {
    const weigh = async prefs => { const p = await visitor({w: 390, h: 844, prefs}); let n = 0; const got = []; p.on('response', async r => { if (/\/assets\/photos\//.test(r.url())) { got.push(r.url()); n += +(r.headers()['content-length'] || 0); } }); for (const u of ['history/germany.html', 'progress.html', 'events/hiroshima-nagasaki.html']) { await p.goto(U + u); for (let i = 0; i < 8; i++) { await p.mouse.wheel(0, 1200); await p.waitForTimeout(60); } await p.waitForTimeout(200); } const big = await p.$$eval('img[src*="/photos/"]', l => l.filter(i => i.currentSrc && !/-(small|tiny)\.webp/.test(i.currentSrc)).length); return [Math.round(n / 1024), big]; };
    const [full, light] = await Promise.all([weigh(null), weigh({quality: 'lite'})]); console.log(`   photos on three pages: ${full[0]} KB, with less data ${light[0]} KB`); assert.equal(light[1], 0); assert(light[0] < full[0] * .5, `${light[0]} of ${full[0]}`);
    const p = await visitor(), got = []; p.on('request', r => got.push(r.url())); await p.goto(U + 'about.html'); await customize(p); await p.check('[name=cc-light]'); assert.equal((await stored(p, 'oa-prefs')).quality, 'lite'); got.length = 0; await p.reload(); await p.waitForLoadState('load'); await p.waitForTimeout(900); assert(!got.some(u => /logo-earth\.webp/.test(u))); assert.match(await look(p), /oa-lite/);
  },
};
const out = await Promise.allSettled(Object.entries(parts).filter(([n]) => !want.length || want.includes(n)).map(async ([n, run]) => { const t = Date.now(); try { await run(); console.log(`${n} passed (${Math.round((Date.now() - t) / 1000)} s)`); } catch (e) { console.log(`${n} FAILED: ${String(e.stack).slice(0, 900)}`); throw e; } }));
await browser.close(); if (failed.length) console.log('page errors', failed.slice(0, 5)); process.exit(failed.length || out.some(o => o.status === 'rejected') ? 1 : 0);
