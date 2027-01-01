// The Atlas around the map: nothing overlaps, names stay quiet after a choice, the globe sits in the free space,
// the three views keep the reader's place, and a shared link brings everything back.
//   node scripts/test_atlas_view.mjs layout   sizes and panels (2D, quick)
//   node scripts/test_atlas_view.mjs globe    the 3D globe
// With no word it runs both. The page must be served on port 8765.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const part = process.argv[2] || 'all', base = process.env.OA_BASE || 'http://127.0.0.1:8765/';
const browser = await chromium.launch({ headless: true, ...(process.env.OA_CHROMIUM ? { executablePath: process.env.OA_CHROMIUM } : {}), args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
async function open(hash, viewport) {
  const page = await browser.newPage({ viewport, reducedMotion: 'reduce' });
  page.setDefaultTimeout(45000); page.on('pageerror', e => errors.push(hash + ': ' + e.message));
  await page.goto(base + 'atlas.html' + hash, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.OAAtlas && /\d/.test(document.querySelector('#t-count')?.textContent || ''));
  return page;
}
const frames = page => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));

async function layout() {
  const page = await open('#from=1992&view=map', { width: 1440, height: 900 });
  await page.waitForSelector('#oa-flat-markers [data-cluster]');
  // Layers sits in the last space of the map buttons on phones, and a panel may cover what it replaces only if that is hidden.
  const parts = ['#timeline', '#legend', '#oa-atlas-status', '.oa-view-switch', '.oa-map-control', '#oa-layer-panel>summary', '#oam-now', '#discover', '#oa-cluster-tray', '#filters.open', '.first-hint', '.foot'];
  const bad = [];
  for (const state of ['', 'cluster', 'filters', 'borders', 'borders cluster', 'discover']) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(async state => {
      OAAtlas.closeCluster(false); if (document.body.classList.contains('filters-open')) document.querySelector('#close-filters').click();
      await OABorders.set(state.includes('borders') ? 1914 : null);
      if (state.includes('cluster')) document.querySelector('#oa-flat-markers [data-cluster]').dispatchEvent(new MouseEvent('click', { bubbles: true }));
      if (state === 'discover' || !document.querySelector('#discover').hidden) document.querySelector('#discover-subject').click();
      if (state === 'filters') document.querySelector('#toggle-filters').click();
    }, state);
    await page.waitForTimeout(350);
    for (const [width, height] of [[1920, 1080], [1440, 900], [1280, 800], [1252, 800], [1180, 800], [1024, 768], [901, 800], [900, 800], [768, 1024], [701, 800], [390, 844], [320, 600]]) {
      await page.setViewportSize({ width, height }); await frames(page);
      const look = () => page.evaluate(parts => {
        const on = parts.map(s => { const e = [...document.querySelectorAll(s)].find(x => x.checkVisibility({ visibilityProperty: true, opacityProperty: true })); if (!e) return null; const r = e.getBoundingClientRect(); return { s, l: r.left, r: r.right, t: r.top, b: r.bottom }; }).filter(Boolean), out = [];
        on.forEach((a, i) => on.slice(i + 1).forEach(b => { if (Math.min(a.r, b.r) - Math.max(a.l, b.l) > 1 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 1) out.push(a.s + ' covers ' + b.s); }));
        // On a phone the open panel takes the screen; the map buttons share a corner with Layers.
        const kept = innerWidth <= 700 ? out.filter(x => !/oa-cluster-tray|#filters|layer-panel/.test(x)) : out;
        document.querySelectorAll('#t-eras button').forEach(b => { const s = [...b.children].find(c => getComputedStyle(c).display !== 'none'); if (b.checkVisibility() && s.scrollWidth > s.clientWidth + 1) kept.push('era name cut off: ' + s.textContent); });
        return kept;
      }, parts);
      let found = await look(); if (found.length) { await page.waitForTimeout(500); found = await look(); } // a slow machine may still be settling
      if (found.length) bad.push(`${state || 'plain'} ${width}x${height}: ${found.join(', ')}`);
    }
  }
  assert.deepEqual(bad, [], 'controls overlap');
  console.log('ok   the timeline and the other controls never overlap, in 72 combinations of size and open panel');

  // The list, and the opened Layers panel.
  await page.evaluate(() => { if (!document.querySelector('#discover').hidden) document.querySelector('[data-discover-close]').click(); });
  await page.evaluate(() => { OAAtlas.closeCluster(false); return OABorders.set(null); });
  for (const [width, height] of [[1440, 900], [1024, 768], [768, 1024], [390, 844]]) for (const what of ['list', 'layers']) {
    await page.setViewportSize({ width, height });
    if (what === 'list') { await page.locator('#oa-atlas-status-open').click(); await page.locator('#oa-atlas-list .oa-record-row').first().waitFor(); }
    if (what === 'layers') { if (width < 701) continue; await page.locator('#oa-layer-panel>summary').click(); }
    await page.waitForTimeout(300);
    const look = () => page.evaluate(sel => { const a = document.querySelector(sel).getBoundingClientRect(); return ['#timeline', ...(sel === '#filters' && innerWidth > 900 ? ['.oa-view-switch', '#oa-atlas-status'] : [])].filter(s => { const e = document.querySelector(s); if (!e.checkVisibility()) return false; const b = e.getBoundingClientRect(); return Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1; }); }, what === 'list' ? '#oa-atlas-list' : '.oa-layer-content');
    let hit = await look(); for (let k = 0; hit.length && k < 20; k++) { await page.waitForTimeout(250); hit = await look(); } // a slow machine moves the timeline late. A real overlap stays, and fails
    if (what === 'layers') await page.locator('#oa-layer-panel>summary').evaluate(e => e.parentElement.removeAttribute('open'));
    if (what === 'list') await page.locator('#close-filters').click();
    assert.deepEqual(hit, [], `${what} at ${width}x${height}`);
  }
  console.log('ok   the list and the Layers panel end where the timeline begins');

  // Names on the flat map clear each other, and the reader sets how many there are.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(() => { OAAtlas.closeCluster(false); return OABorders.set(null); });
  const names = async () => page.locator('#oa-flat-labels text').evaluateAll(t => t.map(x => { const r = x.getBoundingClientRect(); return [x.textContent, r.left, r.right, r.top, r.bottom]; }));
  const some = await names(), clash = some.flatMap((a, i) => some.slice(i + 1).filter(b => Math.min(a[2], b[2]) - Math.max(a[1], b[1]) > 1 && Math.min(a[4], b[4]) - Math.max(a[3], b[3]) > 3).map(b => a[0] + '/' + b[0]));
  assert.ok(some.length > 8, 'the map has place names: ' + some.length); assert.deepEqual(clash, [], 'place names cover each other');
  const count = async v => { await page.evaluate(v => OAAtlas.setLayers({ names: v }), v); return (await names()).length; };
  const few = await count('fewer'), more = await count('more'); await count('balanced');
  assert.ok(few < some.length && some.length < more, `names: fewer ${few}, balanced ${some.length}, more ${more}`);
  console.log(`ok   place names keep clear of each other (${few}, ${some.length} or ${more} of them)`);

  // Rows: a photograph or an icon, a description of its own, and the evidence spelled out.
  await page.evaluate(() => { location.hash = 'from=all&view=list'; });
  await page.waitForFunction(() => document.querySelectorAll('#oa-atlas-list .oa-record-row').length > 250);
  const rows = await page.locator('#oa-atlas-list .oa-record-row').evaluateAll(r => r.map(x => ({ id: x.dataset.record, text: x.querySelector('.oa-row-description').textContent, ev: x.querySelector('.oa-ev')?.textContent, img: !!x.querySelector('img') })));
  assert.equal(new Set(rows.map(r => r.text)).size, rows.length, 'every row has its own description');
  assert.ok(rows.every(r => r.text.length > 20 && !/\[s?\d/.test(r.text)), 'descriptions are clean'); assert.ok(rows.every(r => /Established|Well documented|Contested|Unproven|Disproven/.test(r.ev)), 'every row names its evidence');
  assert.ok(rows.filter(r => r.img).length > rows.length * .8, 'most rows have a photograph');
  assert.ok(!rows.find(r => r.id === 'srebrenica-genocide').img, 'pictures of the dead stay inside the record');
  assert.ok(await page.locator('#oa-atlas-list .oa-photo-credits li').count() > 100, 'photographs are credited');
  console.log(`ok   ${rows.length} rows have their own description, evidence label and credited photograph`);
  await page.close();
}

async function globe() {
  const page = await open('#from=1992', { width: 1440, height: 900 });
  await page.locator('#oa-atlas-loading').waitFor({ state: 'hidden' });
  const clear = () => page.evaluateHandle(() => [...document.querySelectorAll('.oa-cluster-anchor:not(.behind) .oa-cluster-button')].find(b => { const r = b.getBoundingClientRect(); return r.width && r.left > 380 && r.right < 900 && b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); }));
  await page.waitForFunction(() => document.querySelectorAll('.oa-cluster-anchor:not(.behind)').length > 2);
  // Groups that would cover each other step aside after the map is drawn, twice, and a slow machine is seconds late
  // with that. Aim only when they have all stood still for two seconds.
  const still = () => page.waitForFunction(() => { const at = [...document.querySelectorAll('.oa-cluster-anchor')].map(e => { const r = e.querySelector('.oa-cluster-button').getBoundingClientRect(); return Math.round(r.x) + ',' + Math.round(r.y); }).join(' '), was = window.__still; if (!was || was.at !== at) { window.__still = { at, since: performance.now() }; return false; } return performance.now() - was.since > 2000; }, null, { polling: 200 });
  await still();
  let marker = (await clear()).asElement();
  if (!marker) { await page.locator('[data-map-action=plus]').click(); await page.waitForTimeout(500); await still(); marker = (await clear()).asElement(); }
  assert.ok(marker, 'a group in the left half of the globe');
  const box = await marker.boundingBox(), x = box.x + box.width / 2, y = box.y + box.height / 2;
  await page.mouse.move(x - 60, y); await page.mouse.move(x, y, { steps: 3 });
  const shown = () => page.evaluate(() => [...document.querySelectorAll('.oa-cluster-peek,.node-label,.float-tooltip-kap,.oa-border-tip')].filter(e => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && e.textContent.trim() && !e.closest('.behind')).map(e => e.textContent.slice(0, 60)));
  // Without a graphics card a frame can take a second, so wait for what should happen, not for a set time.
  const until = async (what, ok) => { const end = Date.now() + 20000; let v; do { v = await what(); if (ok(v)) return v; await page.waitForTimeout(200); } while (Date.now() < end); return v; };
  const names = await until(shown, l => l.some(t => /records in this area/.test(t)));
  assert.ok(names.some(t => /records in this area/.test(t)), 'pointing at a group shows its name: ' + JSON.stringify(names));
  // the editor, Dec 30: a long name stays inside its box, and the box stays between the header and the open panels.
  const spilled = () => page.evaluate(async () => {
    const bad = [], floor = () => Math.min(innerHeight, ...['#timeline', '#discover', '.oa-mapbar'].map(q => document.querySelector(q)).filter(e => e && e.checkVisibility()).map(e => e.getBoundingClientRect().top));
    for (const group of document.querySelectorAll('.oa-cluster-anchor:not(.behind)')) {
      group.dispatchEvent(new MouseEvent('mouseenter')); await new Promise(r => setTimeout(r, 40));
      const box = group.querySelector('.oa-cluster-peek'), b = box.getBoundingClientRect();
      const out = [...box.children].some(line => { const r = document.createRange(); r.selectNodeContents(line); const t = r.getBoundingClientRect(); return t.left < b.left || t.right > b.right || t.top < b.top || t.bottom > b.bottom; });
      if (out || b.left < 0 || b.right > innerWidth || b.top < document.querySelector('.topbar').getBoundingClientRect().bottom || b.bottom > floor()) bad.push(box.textContent.slice(0, 60) + (out ? ' (text outside the box)' : ' (box off the free part)'));
      group.dispatchEvent(new MouseEvent('mouseleave'));
    }
    return bad;
  });
  assert.deepEqual(await spilled(), [], 'the names of a group stay inside their box, and the box on the map');
  await page.mouse.down(); await page.mouse.up(); await page.waitForSelector('#oa-cluster-tray:not([hidden])'); await until(shown, l => !l.length); await page.waitForTimeout(1200);
  assert.deepEqual(await shown(), [], 'the name goes as soon as the group is chosen, and none takes its place');
  assert.equal(await page.locator('.oa-cluster-anchor.is-open').count(), 1, 'the open group stays marked');
  console.log('ok   choosing a group clears the pop-up names');

  // The middle of the globe is the middle of the space the panel leaves free.
  const off = await until(() => page.evaluate(() => { const c = document.querySelector('#oa-cluster-tray').getBoundingClientRect(), t = document.querySelector('#timeline').getBoundingClientRect(), b = document.querySelector('.topbar').getBoundingClientRect(), g = OAAtlas.globeCenter(); return [g.x - c.left / 2, g.y - (b.bottom + t.top) / 2]; }), o => Math.abs(o[0]) < 3 && Math.abs(o[1]) < 3);
  assert.ok(Math.abs(off[0]) < 3 && Math.abs(off[1]) < 3, 'the globe is centered in the free space: off by ' + off);
  const open3d = await page.evaluate(() => document.querySelector('.oa-cluster-anchor.is-open').dataset.group);
  await page.evaluate(() => new Promise(r => setTimeout(r, 700)));
  const overlaps = await until(() => page.evaluate(() => { const l = [...document.querySelectorAll('.oa-geographic-label:not(.behind) span')].map(e => e.getBoundingClientRect()); return l.flatMap((a, i) => l.slice(i + 1).filter(b => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 4)).length; }), n => n === 0);
  assert.equal(overlaps, 0, 'place names on the globe cover each other');
  console.log('ok   the globe is centered beside the open panel');

  // 3D, 2D and back: the same group, filters and place.
  await page.locator('[data-view=map]').click(); assert.ok(await page.locator('#oa-cluster-tray').isVisible(), 'the group stays open in 2D');
  await page.locator('[data-view=globe]').click(); assert.ok(await page.locator('#oa-cluster-tray').isVisible());

  // Share view: everything comes back in a new window.
  await page.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async t => { window.__link = t; } } }); });
  await page.evaluate(() => { document.querySelector('[data-map-action=labels]').click(); OAAtlas.setLayers({ density: 'detailed' }); OAAtlas.setLayers({ density: 'balanced', base: 'terrain' }); });
  await page.locator('#share-view').click(); await page.waitForFunction(() => window.__link);
  const link = await page.evaluate(() => window.__link), was = await page.evaluate(() => OAAtlas.look());
  await page.close();
  const again = await open(link.slice(link.indexOf('#')), { width: 1440, height: 900 });
  await again.locator('#oa-atlas-loading').waitFor({ state: 'hidden' }); await again.waitForSelector('#oa-cluster-tray:not([hidden])');
  const now = await again.evaluate(() => ({ look: OAAtlas.look(), group: OAAtlas.openGroup().map(e => e.id).sort().join('|'), labels: document.querySelector('[data-map-action=labels]').getAttribute('aria-pressed'), base: OAAtlas.layerOptions().base }));
  assert.ok(['lat', 'lng', 'altitude'].every(k => Math.abs(now.look[k] - was[k]) < .02), 'the same place: ' + JSON.stringify([was, now.look]));
  assert.equal(now.group, open3d); assert.equal(now.labels, 'false'); assert.equal(now.base, 'terrain');
  console.log('ok   a shared link brings back the place, the group and the map settings');
  await again.close();
}

try {
  if (part !== 'globe') await layout();
  if (part !== 'layout') await globe();
  assert.deepEqual(errors, [], 'no uncaught page errors');
} finally { await browser.close(); }
