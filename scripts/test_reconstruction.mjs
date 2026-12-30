// Historical Reconstruction: its data, its panel on the flat map, and the globe.
//   node scripts/test_reconstruction.mjs data     no browser
//   node scripts/test_reconstruction.mjs browser  the page must be served on port 8765
import assert from 'node:assert/strict';
import fs from 'node:fs';

const part = process.argv[2] || 'all', read = f => JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'));
if (part !== 'browser') {
  const powers = read('assets/borders/powers.json'), regimes = read('assets/borders/regimes.json'), index = read('assets/borders/index.json');
  const held = (id, y) => { let a = 0; powers.powers.find(p => p.id === id).land.forEach(r => { if (r[0] <= y) a = r[1]; }); return a / 1e6; };
  const near = (id, y, low, high) => { const v = held(id, y); assert.ok(v >= low && v <= high, `${id} in ${y}: ${v} million km²`); };
  near('us', 2000, 9.3, 9.9); near('russia', 1900, 21.5, 23.5); near('russia', 2000, 16.5, 17.6); near('japan', 2000, .36, .39); near('france', 2000, .6, .7); near('rome', 117, 4.4, 5.6); near('mongol', 1279, 22, 29); near('ottoman', 1950, 0, 0);
  for (const p of powers.powers) { assert.ok(p.land.every((r, i) => !i || r[0] > p.land[i - 1][0]), p.id + ' runs forward in time'); assert.ok(p.names.length); }
  console.log(`ok   ${powers.powers.length} powers and ${Object.keys(powers.names).length} names have land areas that fit known sizes`);
  assert.equal(regimes.credit.license, 'CC BY-SA 4.0'); assert.ok(regimes.credit.url && regimes.credit.license_url);
  const at = (n, y) => (regimes.names[n].find(r => r[0] <= y && r[1] >= y) || [])[2];
  assert.equal(at('Nazi Germany', 1940), 0); assert.equal(at('Soviet Union', 1950), 0); assert.ok(at('Kingdom of Sweden', 1930) >= 2); assert.ok(at('West Germany', 1970) >= 2); assert.equal(at('East Germany', 1970), 0);
  assert.equal(regimes.names['British Raj'], undefined, 'land ruled from outside is not rated as a state');
  for (const [n, rows] of Object.entries(regimes.names)) assert.ok(rows.every(r => r[0] >= 1900 && r[1] <= regimes.last && r[2] >= 0 && r[2] <= 3), n);
  const names = new Set(Object.values(index.units).flat().map(r => r[1]));
  index.chunks.filter(c => c.to >= 1900).forEach(c => read('assets/borders/' + c.file).objects.land.geometries.forEach(g => names.add(g.properties.n)));
  assert.deepEqual(Object.keys(regimes.names).filter(n => !names.has(n)), [], 'every rated name is on a map');
  console.log(`ok   ${Object.keys(regimes.names).length} states have a rating from 1900 to ${regimes.last}, with its license`);
}
if (part !== 'data') {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch({ headless: true, ...(process.env.OA_CHROMIUM ? { executablePath: process.env.OA_CHROMIUM } : {}), args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const errors = [], base = process.env.OA_BASE || 'http://127.0.0.1:8765/';
  const open = async (hash, viewport, more = {}) => {
    const page = await browser.newPage({ viewport, reducedMotion: 'reduce', ...more }); page.setDefaultTimeout(40000); page.on('pageerror', e => errors.push(hash + ': ' + e.message));
    await page.goto(base + 'atlas.html' + hash, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.OABorders && /\d/.test(document.querySelector('#t-count')?.textContent || '')); return page;
  };
  const year = page => page.evaluate(() => OABorders.current()?.year);
  const flat = async () => {
    let page = await open('#view=map', { width: 1440, height: 900 });
    assert.equal(await page.evaluate(() => performance.getEntriesByType('resource').some(r => /reconstruction|powers\.json|regimes\.json/.test(r.name))), false, 'nothing extra loads until it is asked for');
    await page.locator('#t-borders').click(); await page.locator('#b-recon').click(); await page.locator('#oa-recon').waitFor();
    await page.waitForFunction(() => document.querySelectorAll('#oa-recon-follow option').length > 1000 && OABorders.current());
    // Follow an empire: the others fade, and the year moves to one it existed in.
    await page.locator('#oa-recon-follow').selectOption('mongol'); await page.waitForFunction(() => OABorders.current().year === 1206);
    await page.locator('#oa-recon-power button', { hasText: 'Largest' }).click(); await page.waitForFunction(() => OABorders.current().year === 1279);
    assert.match(await page.locator('.oa-recon-figure').textContent(), /1279 about 27 million km² \(10 million square miles\)/);
    assert.match(await page.locator('#oa-recon-sure').textContent(), /A sketch.*does not currently encode possible border uncertainty.*Cliopatria/s);
    assert.equal(await page.locator('#oa-flat-world').getAttribute('data-vague'), '3', 'old borders are drawn soft');
    // Play goes to the next change, and a hand on the slider stops it.
    await page.locator('#b-play').click(); await page.waitForFunction(() => OABorders.current().year > 1279); await page.locator('#b-prev').click();
    assert.equal(await page.locator('#b-play').getAttribute('aria-pressed'), 'false'); const stopped = await year(page); await page.waitForTimeout(1500); assert.ok(await year(page) <= stopped, 'it stays stopped');
    console.log('ok   follow an empire through time, play and pause');
    // Political systems.
    await page.locator('#oa-recon-follow').selectOption(''); await page.locator('#oa-recon-by-system, [name=oa-recon-by][value=system]').check(); await page.locator('#oa-recon-key button').click();
    await page.waitForFunction(() => OABorders.current().year === 1900 && document.querySelectorAll('.oa-recon-key li').length === 6);
    assert.match(await page.locator('#oa-recon-key').textContent(), /judgments by country experts.*V-Dem.*CC BY-SA 4\.0/s);
    await page.locator('#b-year').fill('1938'); await page.locator('#b-year').press('Enter'); await page.waitForFunction(() => OABorders.current().year === 1938);
    const fill = name => page.evaluate(name => { const i = OABorders.current().features.findIndex(f => f.properties.name === name); return document.querySelector(`#oa-flat-world [data-border="${i}"] path`).getAttribute('style'); }, name);
    assert.match(await fill('Nazi Germany'), /#d95926/); assert.match(await fill('Kingdom of Sweden'), /#2f78cf|#8fbbea/); assert.match(await fill('British Raj'), /#4b4768/); assert.match(await fill('Belgian Congo'), /#4b4768/, 'a colony the source lists without a ruler is not shown as a state of its own');
    console.log('ok   political systems color the states, and land ruled from outside stands apart');
    // How land was held: disputes since 1946 come with sources.
    await page.locator('[name=oa-recon-by][value=hold]').check(); await page.evaluate(() => OABorders.set(1985));
    await page.evaluate(() => OARecon.place(35.25, 31.95)); await page.waitForFunction(() => /entries in the source/.test(document.querySelector('#oa-recon-place').textContent));
    const place = await page.locator('#oa-recon-place').textContent(); assert.match(place, /West Bank \(Palestine\)/); assert.match(place, /Ottoman Empire/); assert.ok(await page.locator('#oa-recon-place .oa-border-note').count(), 'the note and its sources show');
    const slow = await page.evaluate(async () => { const t = OABorders.current().features.length; return t > 100; }); assert.ok(slow);
    // The quick test for "which shape holds this point" agrees with the full one.
    const differ = await page.evaluate(async () => {
      const bad = []; for (const [lng, lat] of [[2.35, 48.85], [28.97, 41.01], [77.2, 28.6], [-99.1, 19.4]]) {
        OARecon.place(lng, lat); await new Promise(r => { const t = setInterval(() => { if (/entr(y|ies) in the source/.test(document.querySelector('#oa-recon-place').textContent)) { clearInterval(t); r(); } }, 50); });
        for (const y of [-300, 150, 1000, 1550, 1800, 1914, 1970]) { const d = await OABorders.year(y), f = OABorders.at(d, lng, lat); await OABorders.set(y); const on = document.querySelector('#oa-recon-place .is-on b')?.textContent || 'No state is recorded here', want = f ? f.properties.name : 'No state is recorded here'; if (on !== want && !(on === 'No state is recorded here' && !f)) bad.push([lng, lat, y, on, want]); }
      } return bad; });
    assert.deepEqual(differ, []);
    console.log('ok   the history of a place agrees with the map in every year tried, and shows its disputes');
    // Any two years: the names only one map has, and what the layers hold for the year.
    await page.evaluate(() => OABorders.set(1914)); await page.locator('#oa-recon-year').fill('1938'); await page.locator('#oa-recon-year').press('Enter');
    await page.waitForFunction(() => /Only on the map of 1914:.*Austria-Hungary.*Only on the map of 1938:.*not always a new state/s.test(document.querySelector('#oa-recon-diff').textContent)); assert.ok(await page.locator('#oa-recon-today').isChecked());
    assert.match(decodeURIComponent(await page.evaluate(() => location.hash)), /~with:1938/);
    await page.evaluate(() => OABorders.set(1915)); const moved = page.locator('[data-also="moves:armenians-1915"]'); await moved.waitFor(); assert.equal(await page.locator('[data-also="moves:partition-1947"]').count(), 0, 'only the year on the map');
    await page.locator('#oa-recon-follow-year').check(); await page.waitForFunction(() => OALayers.shown().includes('moves:armenians-1915')); await page.evaluate(() => OABorders.set(1947)); await page.waitForFunction(() => { const s = OALayers.shown(); return s.includes('moves:partition-1947') && !s.includes('moves:armenians-1915'); });
    await page.locator('#oa-recon-follow-year').uncheck(); await page.waitForFunction(() => !OALayers.shown().length, null); await page.locator('#oa-recon-today').uncheck(); await page.locator('#oa-recon-year').fill(String(new Date().getFullYear())); await page.locator('#oa-recon-year').press('Enter'); await page.locator('#oa-recon-today').uncheck();
    console.log('ok   two years compared, and the layers follow the year');
    // Today's borders on top, records, the list, and the shared address.
    await page.locator('#oa-recon-today').check(); await page.waitForFunction(() => document.querySelectorAll('#oa-flat-today path').length > 150);
    assert.equal(await page.locator('#oa-flat-markers').evaluate(e => getComputedStyle(e).visibility), 'hidden'); await page.locator('#oa-recon-records').check();
    await page.waitForFunction(() => getComputedStyle(document.querySelector('#oa-flat-markers')).visibility === 'visible'); assert.ok(await page.locator('#b-only').isChecked());
    await page.locator('#oa-recon-all summary').click(); await page.locator('.oa-recon-list li').nth(50).waitFor({ state: 'attached' }); // the map can be read as a list
    await page.locator('#oa-recon-follow').selectOption('ottoman'); await page.waitForTimeout(300);
    const link = await page.evaluate(() => location.hash); assert.match(decodeURIComponent(link), /recon=hold~follow:ottoman~place:[-\d.]+,[-\d.]+~today/); const was = await year(page); await page.close();
    page = await open(link + '&view=map', { width: 1440, height: 900 }); await page.waitForFunction(y => OABorders.current()?.year === y && document.querySelector('#oa-recon-follow')?.value === 'ottoman', was);
    assert.ok(await page.locator('[name=oa-recon-by][value=hold]').isChecked()); assert.ok(await page.locator('#oa-recon-today').isChecked());
    await page.locator('#oa-recon').press('Escape'); assert.ok(await page.locator('#oa-recon').isHidden()); assert.equal(await page.evaluate(() => /recon/.test(location.hash)), false);
    assert.equal(await page.locator('#oa-flat-today path').count(), 0, 'closing clears the map'); await page.close();
    console.log('ok   today’s borders, records, the list and a shared link');
  };
  const small = async () => {
    const page = await open('#view=map&borders=1914&recon=hold', { width: 390, height: 844 }, { hasTouch: true, isMobile: true });
    await page.locator('#oa-recon').waitFor(); await page.waitForFunction(() => document.querySelectorAll('.oa-recon-key li').length > 1);
    for (const [width, height] of [[390, 844], [320, 600], [768, 1024], [1024, 768], [1440, 900]]) {
      await page.setViewportSize({ width, height }); await page.waitForTimeout(450);
      const look = () => page.evaluate(() => { const box = s => { const e = document.querySelector(s); return e && e.checkVisibility({ visibilityProperty: true }) ? e.getBoundingClientRect() : null; }, on = ['#oa-recon', '#timeline', '.oa-view-switch', '.oa-map-control', '#oa-layer-panel summary', '.oa-mapbar'].map(s => [s, box(s)]).filter(x => x[1]);
        const out = on.flatMap(([a, p], i) => on.slice(i + 1).filter(([, q]) => Math.min(p.right, q.right) - Math.max(p.left, q.left) > 1 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 1).map(([b]) => a + ' covers ' + b)); if (document.documentElement.scrollWidth > innerWidth) out.push('wider than the screen'); return out; });
      let bad = await look(); for (const until = Date.now() + 10000; bad.length && Date.now() < until; bad = await look()) await page.waitForTimeout(250); // a slow machine may still be settling; a real overlap stays
      assert.deepEqual(bad.filter(x => !/oa-map-control covers #oa-layer/.test(x)), [], `${width}x${height} ` + await page.evaluate(() => `window ${innerWidth}x${innerHeight}, body ${document.body.className}, panel ${JSON.stringify(document.querySelector('#oa-recon').getBoundingClientRect())}`));
    }
    await page.close(); console.log('ok   the panel, timeline and map controls keep clear of each other at 5 sizes');
  };
  const globe = async () => {
    const page = await open('#borders=1683&recon=power~follow:ottoman', { width: 1100, height: 750 });
    await page.locator('#oa-atlas-loading').waitFor({ state: 'hidden' }); await page.waitForFunction(() => OABorders.current()?.year === 1683 && /3\.\d million/.test(document.querySelector('.oa-recon-figure')?.textContent || ''));
    await page.waitForFunction(() => { const v = OAAtlas.look(); return v.lng > 0 && v.lng < 60 && v.lat > 10 && v.lat < 50; });
    await page.close(); console.log('ok   on the globe, a link to an empire turns to its land');
  };
  try { await Promise.all([flat(), small(), globe()]); assert.deepEqual(errors, []); } finally { await browser.close(); }
}
