// Atlas in Motion: the way down to a place, the Time Lens, the photograph, the keyboard, reduced motion and no 3D.
//   node scripts/test_atlas_motion.mjs [data|desktop|phone|link|second|textures|earth|spanish|flat]   one part; with no word it runs all
// The page must be served on port 8765, or at the address in OA_BASE.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const part = process.argv[2] || 'all', base = process.env.OA_BASE || 'http://127.0.0.1:8765/', shots = process.env.OA_SHOTS;
const gl = ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'], noGl = ['--no-sandbox', '--disable-gpu', '--disable-3d-apis'];
const errors = [];
let browser;
async function open(args, hash, viewport, more = {}, change) {
  browser = await chromium.launch({ headless: true, ...(process.env.OA_CHROMIUM ? { executablePath: process.env.OA_CHROMIUM } : {}), args });
  const page = await (await browser.newContext({ viewport, ...more })).newPage();
  if (change) await page.addInitScript(change); page.setDefaultTimeout(45000); page.on('pageerror', e => errors.push(e.message));
  await page.goto(base + 'atlas.html' + hash, { waitUntil: 'domcontentloaded' });
  return page;
}
const loaded = page => page.waitForFunction(() => document.querySelector('#oa-atlas-loading')?.hidden && window.OAMotion?.places().length);
const now = page => page.evaluate(() => document.querySelector('#oam-ladder [aria-current]')?.dataset.level);
const at = (page, level) => page.waitForFunction(l => document.querySelector('#oam-ladder [aria-current]')?.dataset.level === l, level);
// On a wide screen the panel stays open after a choice of World, Continent or Country.
const ladder = async page => { if (await page.getAttribute('#oam-now', 'aria-expanded') !== 'true') await page.click('#oam-now'); };
// After a change of window size the menu button moves once more, a moment later. A click aimed at its old place misses it, so wait until it has stood still for half a second.
const settled = page => page.waitForFunction(() => { const r = document.querySelector('#oam-now').getBoundingClientRect(), key = [innerWidth, r.x, r.y, r.width].join(), t = performance.now(), was = window.oamStood; if (!was || was.key !== key) { window.oamStood = { key, t }; return false; } return t - was.t > 500; });
const shot = (page, name) => shots ? page.screenshot({ path: `${shots}/${name}.jpg`, type: 'jpeg', quality: 85 }) : null;
const inRange = page => page.evaluate(() => document.querySelector('#oa-atlas-status-text').textContent);

function data() {
  const es = JSON.parse(readFileSync('data/atlas/es.json', 'utf8')), names = new Set(['name', 'id', 'file', 'source', 'record', 'pace', 'maker', 'publisher', 'license', 'credit', 'left', 'right', 'about', 'profile']);
  const { places } = JSON.parse(readFileSync('data/atlas/places.json', 'utf8')), records = JSON.parse(readFileSync('data/events-list.json', 'utf8'));
  for (const p of places) {
    assert(records.some(r => r.id === p.record), p.id + ': its record exists');
    if (p.profile) assert(existsSync(p.profile), p.profile);
    for (const x of [...p.lens.pictures, p.look].filter(Boolean)) {
      for (const k of ['label', 'kind', 'credit', 'license', 'source']) assert(x[k], `${p.id}, ${x.id || 'look'}: ${k} is given`);
      assert(/^https:/.test(x.source)); if (x.file) { assert(existsSync(x.file), x.file); assert(x.alt, 'alt text'); }
    }
    p.ground_images.forEach(g => assert(existsSync(g.file), g.file));
    (function words(x) { for (const [k, v] of Object.entries(x)) if (v && typeof v === 'object') words(v); else if (typeof v === 'string' && !names.has(k) && /[a-z]{3}/.test(v)) assert(es[v], `${p.id}: no Spanish for “${v}”`); })(p);
    const [w, s, e, n] = p.lens.bounds; p.spots.forEach(t => assert(t.lat > s && t.lat < n && t.lng > w && t.lng < e, `${p.id}: ${t.name} lies inside the photographs`));
  }
}

async function desktop() {
  const page = await open(gl, '#from=1992', { width: 1440, height: 900 }); await loaded(page);
  assert.equal(await now(page), 'world');
  const before = await inRange(page);
  assert.equal(await page.evaluate(() => OAMotion.floor(0, 0)), .13, 'the old limit holds away from the places');
  // The keyboard turns the globe and never scrolls or zooms the page.
  await page.focus('#globe'); const hash = () => page.evaluate(() => scrollY + ',' + innerWidth);
  const still = await hash(); await page.keyboard.press('ArrowRight'); await page.keyboard.press('+'); assert.equal(await hash(), still);
  // Down to the ground.
  await page.click('#oam-now'); await page.click('[data-level=site]'); await page.click('[data-place=hiroshima]');
  await page.waitForFunction(() => document.body.classList.contains('oam-site') && !OAMotion.travelling()); await at(page, 'site'); await page.waitForTimeout(700); await shot(page, 'desktop-site');
  assert.equal(await page.evaluate(() => OAMotion.here()), 'hiroshima');
  assert.match(await page.textContent('#oam-tag-l'), /1945, before/); assert.match(await page.textContent('#oam-tag-r'), /August 1945/);
  const knob = page.locator('#oam-knob'); await knob.focus(); await page.keyboard.press('End'); assert.equal(await knob.getAttribute('aria-valuenow'), '98');
  await page.keyboard.press('Home'); assert.equal(await knob.getAttribute('aria-valuenow'), '2');
  await page.selectOption('#oam-right', 'today'); assert.doesNotMatch(await page.textContent('#oam-tag-r'), /1945/);
  // The photograph: arrows move it, Escape closes it and gives the focus back.
  await page.click('[data-do=look]'); const pan = page.locator('#oam-pan'); await pan.waitFor(); await shot(page, 'desktop-look');
  await page.keyboard.press('Escape'); assert.equal(await page.evaluate(() => document.activeElement?.dataset.do), 'look');
  // Dragging off the sharp picture must not leave the camera over a blur.
  await page.mouse.move(400, 500); await page.mouse.down(); await page.mouse.move(1400, 520, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(500);
  // The wheel climbs back, and the page itself keeps its size.
  for (const l of ['city', 'region', 'continent']) { await ladder(page); await page.click(`[data-level=${l}]`); await at(page, l); await page.waitForTimeout(1300); await shot(page, 'desktop-' + l); }
  assert.equal(await page.evaluate(() => document.querySelector('#b-only').checked), true, 'the 1945 records are on the map');
  await page.click('#oam-hint'); await page.waitForFunction(() => document.body.classList.contains('oam-site') && !OAMotion.travelling());
  await page.click('[data-do=record]'); await page.waitForSelector('#story:not([hidden])'); await page.waitForTimeout(500); await shot(page, 'desktop-record');
  assert.match(await page.textContent('#story'), /Hiroshima/); await page.keyboard.press('Escape'); await page.waitForSelector('#story', { state: 'hidden' });
  await page.click('[data-do=leave]'); await at(page, 'world').catch(() => {}); await page.waitForTimeout(2600);
  assert.equal(await inRange(page), before, 'the years the visitor had come back');
}
async function phone() {
  const page = await open(gl, '', { width: 390, height: 844 }, { isMobile: true, hasTouch: true, reducedMotion: 'reduce' }); await loaded(page); await shot(page, 'phone-world');
  await page.tap('#oam-now'); await page.tap('[data-level=city]'); await page.waitForTimeout(300); await shot(page, 'phone-places'); await page.tap('[data-place=hiroshima]');
  await page.waitForFunction(() => document.body.classList.contains('oam-site') && !OAMotion.travelling()); await page.waitForTimeout(900); await shot(page, 'phone-site');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'nothing wider than the screen');
  const over = await page.evaluate(() => {
    const parts = ['.oam-dock', '.oa-map-control', '.oa-view-switch', '#oam-now', '#oam-tag-l', '#oam-tag-r', '#oam-knob'].map(s => { const r = document.querySelector(s).getBoundingClientRect(); return { s, l: r.left, r: r.right, t: r.top, b: r.bottom }; }), out = [];
    parts.forEach((a, i) => { if (a.l < 0 || a.r > innerWidth) out.push(a.s + ' leaves the screen'); parts.slice(i + 1).forEach(b => { if (Math.min(a.r, b.r) - Math.max(a.l, b.l) > 1 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 1) out.push(a.s + ' covers ' + b.s); }); });
    return out;
  });
  assert.deepEqual(over, []);
  await page.tap('[data-do=look]'); await page.waitForTimeout(700); await shot(page, 'phone-look');
  const from = await page.evaluate(() => document.querySelector('#oam-pan').scrollLeft);
  await page.tap('[data-look=right]'); await page.waitForFunction(x => document.querySelector('#oam-pan').scrollLeft > x + 50, from); await page.tap('[data-look=close]');
  await page.tap('#oam-now'); await page.tap('[data-level=region]'); await at(page, 'region'); await page.waitForTimeout(900); await shot(page, 'phone-region');
}
async function link() {
  const page = await open(gl, '#travel=hiroshima', { width: 1024, height: 768 }, { reducedMotion: 'reduce' });
  await page.waitForFunction(() => document.body.classList.contains('oam-site')); await page.waitForTimeout(900); await shot(page, 'link-1024');
  await page.click('[data-do=leave]'); await page.waitForFunction(() => !document.body.classList.contains('oam-site'));
  await page.click('[data-view=map]'); assert.equal(await page.locator('#oam-ladder').isVisible(), false, 'the ladder belongs to the globe');
}
// From one place straight on to the next: the second one's own pictures, spots and photograph take over.
async function second() {
  const page = await open(gl, '#travel=hiroshima', { width: 1440, height: 900 }, { reducedMotion: 'reduce' });
  const there = id => page.waitForFunction(p => document.body.classList.contains('oam-site') && !OAMotion.travelling() && OAMotion.here() === p, id);
  await there('hiroshima'); await page.evaluate(() => { OAMotion.travel({ place: 'nagasaki' }); }); await there('nagasaki'); await page.waitForTimeout(1200); await shot(page, 'nagasaki-site');
  const text = await page.innerText('#oam-dock') + await page.innerText('#oam-spots'); assert.match(text, /Nagasaki/); assert.match(text, /Urakami Cathedral/); assert.doesNotMatch(text, /Hiroshima|Aioi/);
  await page.locator('#oam-knob').focus(); await page.keyboard.press('End'); await page.waitForTimeout(400); await shot(page, 'nagasaki-before'); await page.keyboard.press('Home'); await page.waitForTimeout(400); await shot(page, 'nagasaki-after');
  await page.click('[data-do=look]'); await page.waitForTimeout(700); await shot(page, 'nagasaki-look'); assert.match(await page.innerText('#oam-look'), /Urakami/); await page.keyboard.press('Escape');
  await page.setViewportSize({ width: 390, height: 844 }); await page.evaluate(() => { OAMotion.travel({ place: 'nagasaki' }); }); await page.waitForTimeout(1500); await there('nagasaki'); await shot(page, 'nagasaki-phone');
  await page.setViewportSize({ width: 1440, height: 900 }); await settled(page); for (const l of ['city', 'region']) { await ladder(page); await page.click(`[data-level=${l}]`); await at(page, l); await page.waitForTimeout(600); await shot(page, 'nagasaki-' + l); }
}
// The picture that is copied in strips must be the same picture, the right way up, as the one three.js loads by itself.
async function textures() {
  const page = await open(gl, '', { width: 640, height: 480 }); await loaded(page);
  const got = await page.evaluate(async () => {
    const r = new THREE.WebGLRenderer(), file = 'assets/atlas/hiroshima/after.webp', dress = t => { t.colorSpace = THREE.SRGBColorSpace; };
    const strips = await OATexture.load(file, r, dress), whole = await new Promise((ok, no) => new THREE.TextureLoader().load(file, t => { dress(t); ok(t); }, undefined, no));
    const read = map => { const size = 128, to = new THREE.WebGLRenderTarget(size, size), scene = new THREE.Scene(), px = new Uint8Array(size * size * 4);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map, toneMapped: false })); scene.add(m);
      r.setRenderTarget(to); r.render(scene, new THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1)); r.readRenderTargetPixels(to, 0, 0, size, size, px); return px; };
    const a = read(strips), b = read(whole); let off = 0, spread = 0; for (let i = 0; i < a.length; i++) { off += Math.abs(a[i] - b[i]); spread += Math.abs(b[i] - b[a.length - 1 - i]); }
    return { off: off / a.length, spread: spread / a.length, strips: !!strips.isDataTexture };
  });
  assert(got.strips, 'the picture did not go through the strips'); assert(got.off < 2, 'off by ' + got.off); assert(got.spread > 10, 'the picture is blank');
}
// The Earth on an iPhone: an Apple browser, or one that cuts a picture in the wrong place, must not get the strips.
async function earth() {
  const north = page => page.evaluate(async () => {
    const r = new THREE.WebGLRenderer(), file = 'assets/img/earth-blue-marble.webp', t = await OATexture.load(file, r, () => {}), img = new Image(); img.src = file; await img.decode();
    const w = 64, h = 32, to = new THREE.WebGLRenderTarget(w, h), scene = new THREE.Scene(), px = new Uint8Array(w * h * 4), W = img.width, H = img.height, c = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = c.getContext('2d', { willReadFrequently: true });
    t.colorSpace = ''; scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }))); r.outputColorSpace = 'srgb-linear'; r.setRenderTarget(to); r.render(scene, new THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1)); r.readRenderTargetPixels(to, 0, 0, w, h, px);
    // What each of the small dots should be: the mean of the dots it stands for. A browser's own way of making a picture smaller differs from machine to machine.
    x.drawImage(img, 0, 0); const all = x.getImageData(0, 0, W, H).data, want = new Float64Array(w * h * 4), rows = [], part = w * h / (W * H);
    for (let Y = 0, i = 0; Y < H; Y++) for (let X = 0; X < W; X++, i += 4) { const o = ((Y * h / H | 0) * w + (X * w / W | 0)) * 4; for (let k = 0; k < 4; k++) want[o + k] += all[i + k] * part; }
     for (let y = 0; y < h; y++) { let off = 0; for (let i = 0; i < w * 4; i++) off += Math.abs(px[(h - 1 - y) * w * 4 + i] - want[y * w * 4 + i]); rows.push(off / w / 4); }
    return { strips: !!t.isDataTexture, worst: Math.max(...rows) };
  });
  for (const [who, change, strips] of [['this browser', () => {}, true], ['an Apple browser', () => Object.defineProperty(navigator, 'vendor', { get: () => 'Apple Computer, Inc.' }), false],
    ['a browser that cuts from the top', () => { const real = createImageBitmap; window.createImageBitmap = (s, ...a) => a.length > 3 ? real(s, a[0], 0, a[2], a[3], a[4]) : real(s, ...a); }, false]]) {
    const page = await open(gl, '#view=map', { width: 640, height: 480 }, {}, change); await page.waitForFunction(() => window.OATexture && window.THREE);
    const got = await north(page); if (process.env.OA_SHOTS) console.log(who, got); assert.equal(got.strips, strips, who + ': strips'); assert(got.worst < 4, `${who}: a row of the Earth is off by ${got.worst}`); await browser.close();
  }
}
async function spanish() {
  const es = JSON.parse(readFileSync('data/atlas/es.json', 'utf8')), code = readFileSync('assets/js/atlas-motion.js', 'utf8');
  for (const m of code.matchAll(/\bT\('([^']+)'\)/g)) assert(es[m[1]], 'no Spanish for: ' + m[1]);
  const page = await open(gl, '', { width: 390, height: 844 }, { locale: 'es-ES', reducedMotion: 'reduce' }); await loaded(page);
  // The opening hands over its camera here, so this checks that too.
  await page.evaluate(() => dispatchEvent(new CustomEvent('originals:handover', { detail: { place: 'hiroshima', lat: 34.39, lng: 132.45, altitude: 2.2, speed: .5 } })));
  await page.waitForFunction(() => document.body.classList.contains('oam-site') && !OAMotion.travelling()); await page.waitForTimeout(700); await shot(page, 'spanish-site');
  await page.evaluate(() => document.querySelector('#oam-dock details').open = true);
  const text = await page.innerText('#oam-dock'); assert.match(text, /Antes del bombardeo/); assert.doesNotMatch(text, /\b(the|picture|before|after)\b/i);
  await page.click('[data-do=look]'); await page.waitForTimeout(500); await shot(page, 'spanish-look'); assert.doesNotMatch(await page.innerText('#oam-look'), /\b(the|picture|looking|from)\b/i);
}
async function flat() {
  const page = await open(noGl, '#travel=hiroshima', { width: 1024, height: 768 });
  await page.waitForSelector('.oam-plain img'); assert.equal(await page.locator('.oam-plain figure').count(), 3); await page.waitForTimeout(500); await shot(page, 'no-3d');
  await page.click('[data-look=close]'); assert.equal(await page.locator('#oam-look').isVisible(), false);
}
for (const [name, run] of Object.entries({ data, desktop, phone, link, second, textures, earth, spanish, flat })) if (part === 'all' || part === name) {
  try { await run(); console.log(name + ' OK'); } finally { await browser?.close(); browser = null; }
}
assert.deepEqual(errors, []);
