// Borders by year and kinds of place on the Atlas.
//   node scripts/test_atlas_history.mjs data      the files alone, no browser
//   node scripts/test_atlas_history.mjs browser   the page, served on port 8765
// With no word it runs both.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const part = process.argv[2] || 'all';
const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const json = p => JSON.parse(read(p));

if (part !== 'browser') {
  Object.assign(globalThis, {
    window: globalThis, document: { getElementById: () => null, currentScript: null },
    topojson: createRequire(import.meta.url)('../assets/vendor/topojson-client.min.js'),
    fetch: async u => ({ ok: true, json: async () => json(u.split('?')[0]) })
  });
  vm.runInThisContext(read('assets/js/borders.js'));
  vm.runInThisContext(read('assets/js/map-places.js'));

  // [year, longitude, latitude, name, ruler, status]
  const facts = [
    [-264, 12.5, 41.9, /Roman Republic/], [1258, 44.4, 33.3, /Abbasid/], [1914, 35.5, 33.86, /Ottoman/], [1919, 74.9, 31.6, /British|India/],
    [1946, 74.3, 31.5, null, /United Kingdom/], [1948, 74.3, 31.5, /Pakistan/], [1960, 13.2, 32.9, /Libya/], [1962, 3, 36.7, /Algeria/, /France/],
    [1963, 3, 36.7, /Algeria/, ''], [1968, 105.8, 21, /North Vietnam/], [1968, 108.87, 15.18, /South Vietnam/], [1983, 125.6, -8.6, /Timor/, /Indonesia/, 'occ'],
    [2003, 125.6, -8.6, /Timor/, ''], [1966, 35.2, 31.9, /West Bank/, /Jordan/], [1968, 35.2, 31.9, /West Bank/, /Israel/, 'occ'], [1980, 18.4, 43.85, /Yugoslavia/],
    [1995, 18.4, 43.85, /Bosnia/], [1990, 30.5, 50.4, /Soviet Union/], [1992, 30.5, 50.4, /Ukraine/], [2015, 34.1, 45, null, /Russia/, 'occ'], [2012, 31.6, 4.85, /South Sudan/], [2010, 31.6, 4.85, /^Sudan/]
  ];
  for (const [y, lng, lat, name, ruler, status] of facts) {
    const f = OABorders.at(await OABorders.year(y), lng, lat), p = f && f.properties, where = `${y} at ${lat}, ${lng}: ${p && [p.name, p.ruler, p.status].join(' | ')}`;
    assert.ok(p, where);
    if (name) assert.match(p.name, name, where);
    if (ruler) assert.match(p.ruler || '', ruler, where); else if (ruler === '') assert.ok(!p.ruler, where);
    if (status) assert.equal(p.status, status, where);
  }
  // Every occupation or dispute must be explained, with a source.
  const index = json('assets/borders/index.json');
  for (const rows of Object.values(index.units)) for (const r of rows) if (r[3]) assert.ok(r[4] && index.notes[r[4]]?.sources.length, `${r[1]} from ${r[0]} has no sourced note`);
  console.log(`ok   ${facts.length} places have the right government in the right year`);

  const places = json('data/map-places.json').records, records = ['events', 'expansion', 'good'].flatMap(f => json(`data/${f}.json`));
  OAPlaces.load({ records: places });
  assert.deepEqual(records.filter(e => !places[e.id]).map(e => e.id), [], 'every record has a kind of place in data/map-places.json');
  const ids = new Set(records.map(e => e.id));
  for (const [id, r] of Object.entries(places)) {
    assert.ok(ids.has(id), `${id} is in data/map-places.json but is not a record`);
    assert.ok(OAPlaces.KINDS[r.kind], `${id}: unknown kind ${r.kind}`);
  }
  assert.deepEqual(records.filter(e => e.location.precision === 'exact' && places[e.id].kind !== 'site').map(e => e.id), [], 'only a record of one place may say its spot is exact');
  const codes = new Map(Object.entries(places).flatMap(([id, r]) => (r.areas || []).map(a => [a, id])));
  const now = new Set(json('assets/borders/since1946.json').objects.land.geometries.map(g => g.id)), parts = new Set(json('assets/borders/areas.json').objects.land.geometries.map(g => g.id));
  for (const [a, id] of codes) {
    if (a.includes(':')) assert.ok((await OABorders.shapes([a])).length, `${id}: no outline for ${a}`);
    else assert.ok((a.includes('-') ? parts : now).has(a), `${id}: no outline for ${a}`);
  }
  console.log(`ok   ${records.length} records have a kind of place, and ${codes.size} areas have an outline`);
}

if (part !== 'data') {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch({ headless: true, ...(process.env.OA_CHROMIUM ? { executablePath: process.env.OA_CHROMIUM } : {}), args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const errors = [];
  async function open(hash, viewport, lang) {
    const page = await browser.newPage({ viewport, reducedMotion: 'reduce' });
    page.on('pageerror', e => errors.push(hash + ': ' + e.message));
    if (lang) await page.addInitScript(l => { const p = JSON.parse(localStorage.getItem('oa-prefs') || '{}'); p.lang = l; localStorage.setItem('oa-prefs', JSON.stringify(p)); }, lang);
    await page.goto('http://127.0.0.1:8765/atlas.html' + hash, { waitUntil: 'domcontentloaded' });
    await page.locator('#oa-atlas-loading').waitFor({ state: 'hidden', timeout: 45000 });
    return page;
  }
  const year = (page, y) => page.waitForFunction(v => window.OABorders.current() && window.OABorders.current().year === v, y, { timeout: 30000 });

  const flat = async () => {
    const page = await open('#from=all', { width: 1440, height: 900 });
    await page.locator('[data-view=map]').click();
    assert.equal(await page.evaluate(() => performance.getEntriesByType('resource').some(r => /assets\/borders\/(b?ce|since)/.test(r.name))), false, 'no border file is loaded until someone asks');
    await page.locator('#discover-period').click(); await page.locator('#t-borders').click();
    await page.locator('#b-year').fill('1914'); await page.locator('#b-year').press('Enter'); await year(page, 1914);
    assert.match(page.url(), /borders=1914/); assert.ok(await page.locator('#oa-flat-world .oa-border-shape').count() > 50, '1914 is drawn on the 2D map');
    const status = await page.locator('#t-borders-row').textContent(); assert.match(status, /Cliopatria/, 'the source is credited'); assert.match(status, /CC BY 4\.0/);
    await page.locator('#b-next').click(); await page.waitForFunction(() => window.OABorders.current().year > 1914);
    await page.locator('#b-year').fill('1983'); await page.locator('#b-year').press('Enter'); await year(page, 1983);
    await page.locator('#b-only').check();
    await page.waitForFunction(() => /^1983/.test(document.querySelector('#t-from-label').textContent) && /^1983/.test(document.querySelector('#t-to-label').textContent));
    await page.locator('#t-borders').click(); await page.waitForFunction(() => !window.OABorders.current() && !/borders=/.test(location.hash));
    assert.equal(await page.locator('#oa-flat-world .oa-border-shape').count(), 0, 'today’s map comes back');
    console.log('ok   2D map: choose a year, step, limit the records, credit, turn off');
    await page.close();
  };
  const globe = async () => {
    const page = await open('#event=jim-crow-segregation', { width: 1440, height: 900 });
    await page.locator('.oa-place-kind').first().waitFor({ state: 'visible', timeout: 30000 });
    await page.getByRole('button', { name: 'See the borders of 1877' }).click(); await year(page, 1877);
    assert.match(await page.locator('#story').textContent(), /A law, policy or system/);
    await page.locator('#b-off').click(); await page.waitForFunction(() => !window.OABorders.current());
    console.log('ok   globe: a law says it is a law, leads to the borders of its first year, and back');
    await page.close();
  };
  const phone = async () => {
    const page = await open('#borders=1938', { width: 390, height: 844 }, 'es'); await year(page, 1938);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no sideways scroll on a phone');
    for (const id of ['#b-year', '#b-prev', '#b-next', '#b-slide']) { const b = await page.locator(id).boundingBox(); assert.ok(b && b.x >= 0 && b.x + b.width <= 390 && b.y + b.height <= 844, id + ' fits on a phone'); }
    assert.match(await page.locator('#t-borders').textContent(), /Fronteras por año/);
    console.log('ok   phone, in Spanish: the controls fit');
    await page.close();
  };
  // One after another: together they left GitHub's machines, which draw the globe without a graphics card, no picture for 30 seconds, and a button is only pressed once it stands still for two pictures
  try { await flat(); await globe(); await phone(); assert.deepEqual(errors, []); } finally { await browser.close(); }
}
