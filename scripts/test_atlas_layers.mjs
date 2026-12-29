// Atlas Layers: their data, the panel, the marks on the globe and the flat map, the card, the timeline, shared links, phones and Spanish.
//   node scripts/test_atlas_layers.mjs [data|desktop|flat|phone|spanish]   one part; with no word it runs all
// The page must be served on port 8765, or at the address in OA_BASE.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const part = process.argv[2] || 'all', base = process.env.OA_BASE || 'http://127.0.0.1:8765/', shots = process.env.OA_SHOTS;
const json = f => JSON.parse(readFileSync(f, 'utf8')), errors = [];
let browser;
async function open(hash, viewport, more = {}) {
  browser = await chromium.launch({ headless: true, ...(process.env.OA_CHROMIUM ? { executablePath: process.env.OA_CHROMIUM } : {}), args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await (await browser.newContext({ viewport, reducedMotion: 'reduce', ...more })).newPage();
  page.setDefaultTimeout(45000); page.on('pageerror', e => errors.push(e.message));
  page.asked = []; page.on('request', r => page.asked.push(r.url()));
  await page.goto(base + 'atlas.html' + hash, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.querySelector('#oa-atlas-loading')?.hidden);
  return page;
}
const shot = (page, name) => shots ? page.screenshot({ path: `${shots}/${name}.png` }) : null;
const has = (page, kind, yes = true) => page.waitForFunction(([k, y]) => window.OALayers?.shown().some(x => x.startsWith(k + ':')) === y, [kind, yes]);
const layer = (page, id) => page.click(`#oal-panel label:has([data-layer=${id}])`);
// No two tiles may cover each other, and every one must take the click meant for it.
async function apart(page, most) {
  await page.waitForTimeout(700); let got;
  // While the map still moves the marks only follow it, so give a slow machine time to come to rest.
  for (let i = 0; i < 20; i++) { got = await look(page); if (got.n && !got.over && !got.lost.length) break; await page.waitForTimeout(500); }
  assert(got.n > 0 && got.n <= most, `${got.n} marks`); assert.equal(got.over, 0, 'marks cover each other'); assert.deepEqual(got.lost, [], 'marks lie under the map'); assert.equal(got.small, 0, 'marks too small to press');
}
function look(page) {
  return page.evaluate(() => {
    const t = [...document.querySelectorAll('.oal-mark:not(.is-away) .oal-tile')].map(e => ({ e, r: e.getBoundingClientRect() })); let over = 0, lost = [], small = 0;
    for (const [i, a] of t.entries()) {
      if (a.r.width < 24 || a.r.height < 24) small++;
      for (const b of t.slice(i + 1)) if (a.r.left < b.r.right - 1 && b.r.left < a.r.right - 1 && a.r.top < b.r.bottom - 1 && b.r.top < a.r.bottom - 1) over++;
      const x = a.r.left + a.r.width / 2, y = a.r.top + a.r.height / 2, hit = document.elementFromPoint(x, y);
      if (hit?.closest('#globe,#oa-flat-map')) lost.push(a.e.parentNode.dataset.key);
    }
    const names = [...document.querySelectorAll('.oal-mark.is-named:not(.is-away) .oal-name')].map(e => e.getBoundingClientRect());
    for (const [i, a] of names.entries()) for (const b of names.slice(i + 1)) if (a.left < b.right - 2 && b.left < a.right - 2 && a.top < b.bottom - 2 && b.top < a.bottom - 2) over++;
    return { n: t.length, over, lost, small };
  });
}

function data() {
  const d = json('data/atlas/layers.json'), code = readFileSync('assets/js/atlas-layers.js', 'utf8'), records = new Set([...json('data/events-list.json'), ...json('data/good.json')].map(e => e.id)), ids = new Set();
  for (const kind of ['memorials', 'sites', 'films']) for (const p of d[kind]) {
    const at = kind + ' ' + p.id; assert(!ids.has(p.id), at + ' is there twice'); ids.add(p.id);
    assert(Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180 && Number.isInteger(p.from) && p.from <= p.to, at + ': position and years');
    for (const k of ['name', 'when', 'country', ...(kind === 'films' ? ['film'] : ['text'])]) assert(p[k] && p[k + '_es'], `${at}: ${k} in both languages`);
    if (kind === 'films') { const [page, scene] = p.link.split('#scene='); assert(existsSync(page), page); assert(json('data/' + page.replace('.html', '.json')).scenes.some(s => s.id === scene && s.title.en === p.name && s.title.es === p.name_es), at + ': the film has this scene under this title'); }
    else {
      // A place of UNESCO's list says since when. Any other names who wrote the page, and the page its position is from.
      if (/whc\.unesco\.org/.test(p.source)) { assert(/^https:\/\/whc\.unesco\.org\/en\/list\/\d+(\/maps)?$/.test(p.source), at); assert(p.listed >= 1978 && p.listed <= 2026); }
      else { assert(/^https:\/\//.test(p.source) && p.by && !p.listed, at + ': who wrote the page'); assert(!p.where === !p.where_by && (!p.where || /^https:\/\//.test(p.where)), at + ': where the position is from'); assert(!/wikipedia|wikidata/.test(p.source + p.where), at); } (p.records || []).forEach(r => assert(records.has(r), `${at}: no record ${r}`));
    }
  }
  for (const m of code.matchAll(/\bT\('((?:[^'\\]|\\.)+)'\)|(?:name|hint): '([^']+)'/g)) assert(d.es[m[1] || m[2]], 'no Spanish for: ' + (m[1] || m[2]));
}

async function desktop() {
  const page = await open('#at=39,-98,2.3', { width: 1440, height: 900 });
  assert(!page.asked.some(u => /atlas-layers|layers\.json/.test(u)), 'the layers were loaded before anyone asked');
  await page.click('#oa-layer-panel summary'); await page.waitForSelector('#oal-panel [data-layer=events]:checked');
  assert.equal(await page.locator('#oal-panel [data-layer]:checked').count(), 1, 'only the events are on at first');
  await layer(page, 'memorials'); await has(page, 'memorials'); await shot(page, 'layers-america');
  await layer(page, 'sites'); await has(page, 'sites'); await shot(page, 'layers-panel');
  assert.equal(await page.locator('#oal-places li button').evaluateAll(b => b.length), await page.evaluate(() => OALayers.shown().length), 'the list in the panel names the same places');
  await page.click('#oal-list .oal-now'); assert(await page.locator('#oal-places li button').first().isVisible(), 'the list opens');
  // The records can be hidden and come back.
  await layer(page, 'events'); await page.waitForFunction(() => !document.querySelector('#globe .oa-cluster-anchor')); await layer(page, 'events'); await page.waitForFunction(() => document.querySelector('#globe .oa-cluster-anchor'));
  // The timeline starts in 1992: nothing ancient is left once it decides.
  await page.click('label:has(#oal-years)'); await has(page, 'sites', false); await page.click('label:has(#oal-years)'); await has(page, 'sites');
  await page.click('#oa-layer-close'); await apart(page, 50);
  // A place outside UNESCO's list names both pages: the one with the facts and the one with the position.
  await page.evaluate(() => OALayers.open('memorials:sand-creek')); const card = page.locator('#oal-card'); await card.waitFor();
  assert.match(await card.innerText(), /Facts: National Park Service\. Position: Recreation\.gov/); assert.equal(await card.locator('.oal-small a').count(), 2); await page.waitForTimeout(900); await shot(page, 'layers-america-card');
  await page.evaluate(() => OALayers.open('memorials:tuol-sleng')); await card.waitFor();
  assert.match(await card.innerText(), /S-21[\s\S]*UNESCO page/); await page.waitForTimeout(900); await shot(page, 'layers-card');
  assert(await page.evaluate(() => { const m = document.querySelector('.oal-mark.is-open:not(.is-away)').getBoundingClientRect(), c = document.querySelector('#oal-card').getBoundingClientRect(); return m.left > c.right || m.top < c.top; }), 'the card hides its own place');
  const link = await page.evaluate(() => new Promise(ok => { navigator.clipboard.writeText = u => { ok(u); return Promise.resolve(); }; document.querySelector('#share-view').click(); }));
  assert.match(link, /layers=memorials\.sites/);
  await page.keyboard.press('Escape'); assert(await card.isHidden()); assert(await page.evaluate(() => document.activeElement.closest('#oal') !== null), 'the keyboard goes back to the mark');
  await page.evaluate(() => OALayers.open('memorials:tuol-sleng')); await page.click('#oal-card [data-record=cambodia-khmer-rouge]'); await page.waitForSelector('#story:not([hidden])'); assert(await card.isHidden());
  await browser.close();
  // Closer in: photographs, credited, and never one that shows the dead or injured.
  const near = await open('#at=44,20,.5&layers=photos.good', { width: 1440, height: 900 }); await has(near, 'photos'); await has(near, 'good'); await apart(near, 50); await shot(near, 'layers-near');
  const skip = Object.keys(json('data/card-photos.json').skip), pictures = await near.evaluate(() => OALayers.shown().filter(k => k.startsWith('photos:')));
  assert(pictures.length <= 12); assert(!pictures.some(k => skip.includes(k.slice(7)))); await near.evaluate(k => OALayers.open(k), pictures[0]); assert.match(await near.innerText('#oal-card'), /may not be where it was taken/);
}
async function flat() {
  const page = await open('#at=20,20,2.3&view=map&layers=memorials.sites.films.noevents', { width: 1280, height: 800 }); await has(page, 'films'); await apart(page, 50); await shot(page, 'layers-flat');
  assert.equal(await page.locator('#oa-flat-markers g[role=button]').count(), 0, 'the records stay on the flat map');
  // A mark stands on its place: Bikini Atoll, by the map's own ruler.
  const off = await page.evaluate(() => { const m = document.querySelector('#oa-map-svg').getScreenCTM(), r = document.querySelector('[data-key="memorials:bikini"]').getBoundingClientRect(); return Math.hypot(r.left - ((165.38056 + 180) / .36 * m.a + m.e), r.top - ((90 - 11.6) / .36 * m.d + m.f)); }); assert(off < 1.5, 'off by ' + off);
  await page.click('[data-view=list]'); await page.waitForFunction(() => !document.querySelector('.oal-mark:not(.is-away)'));
}
async function phone() {
  const page = await open('#at=35,20,1.6&layers=memorials.sites', { width: 390, height: 844 }, { hasTouch: true, isMobile: true }); await has(page, 'sites'); await apart(page, 24);
  await page.click('#oa-layer-panel summary'); await page.waitForSelector('#oal-panel [data-layer=events]'); await shot(page, 'layers-phone');
  assert(await page.evaluate(() => { const c = document.querySelector('.oa-layer-content'); return c.scrollWidth <= c.clientWidth && c.getBoundingClientRect().right <= innerWidth; }), 'the panel is wider than the phone');
  await page.click('#oa-layer-close'); await page.evaluate(() => OALayers.open('memorials:auschwitz')); await page.waitForTimeout(900); await shot(page, 'layers-phone-card');
  assert(await page.evaluate(() => { const m = document.querySelector('.oal-mark.is-open:not(.is-away)').getBoundingClientRect(), c = document.querySelector('#oal-card').getBoundingClientRect(); return m.top < c.top && c.right <= innerWidth; }), 'the card hides its own place');
}
async function spanish() {
  const page = await open('#at=35,20,1.6&layers=films.close', { width: 1024, height: 768 }, { locale: 'es-ES' }); await has(page, 'films'); await page.click('#oa-layer-panel summary');
  const text = await page.innerText('#oal-panel'); assert.match(text, /Yacimientos arqueológicos/); assert.doesNotMatch(text, /\b(the|places|years|when)\b/i);
  await page.evaluate(() => OALayers.open('films:origins-of-belief-gobekli')); assert.match(await page.innerText('#oal-card'), /Ver esta escena/); await shot(page, 'layers-spanish');
}
for (const [name, run] of Object.entries({ data, desktop, flat, phone, spanish })) if (part === 'all' || part === name) {
  try { await run(); console.log(name + ' OK'); } finally { await browser?.close(); browser = null; }
}
assert.deepEqual(errors, [], 'errors on the page');
