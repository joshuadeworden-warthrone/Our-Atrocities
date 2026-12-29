// Checks the Originals opening. First the camera move itself, as numbers; then the page in a browser, at computer and phone size and with reduced motion.
//   node scripts/test_originals.mjs            everything
//   node scripts/test_originals.mjs --numbers  only the camera move (one second)
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path'; import assert from 'node:assert/strict'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), read = f => JSON.parse(fs.readFileSync(path.join(ROOT, f)));
const { score, HANDOVER } = await import('../assets/js/originals/opening.js');
const { editions } = read('data/originals/editions.json'), { places } = read('data/originals/places.json');

for (const [id, ed] of Object.entries(editions)) {
  const order = [0, ed.macro, ed.hero, ed.push, ed.handover, ed.history, ed.ground, ed.end]; assert.deepEqual(order, [...order].sort((a, b) => a - b), `${id}: the times are in order`);
  assert.ok(fs.existsSync(path.join(ROOT, `assets/originals/opening-${id}.mp3`)), `${id}: has its sound`);
  for (const place of Object.values(places)) for (const aspect of [16 / 9, 4 / 3, 1, 9 / 16, 390 / 844]) {
    const S = score(ed, place, aspect), tag = `${id}, ${place.id}, ${aspect.toFixed(2)}`, step = 1 / 60; let was = null, wasGrow = null;
    for (let t = 0; t <= ed.end; t += step) {
      const s = S.at(t), d = s.alt === null ? Math.hypot(s.pos.x, s.pos.y, s.pos.z + 1.1) / S.R : 1 + s.alt, half = Math.asin(1 / d);
      for (const v of [s.pos.x, s.pos.y, s.pos.z, s.fov, s.lat, s.lng, d]) assert.ok(Number.isFinite(v), `${tag}: a number at ${t.toFixed(2)}`);
      if (t >= ed.hero && s.pos.z > .35) assert.ok(Math.tan(half) <= .925 / (s.pos.z + .22), `${tag}: the Earth stays inside the wheel at ${t.toFixed(2)}`);
      if (was) {   // no cut and no jolt: the size on screen changes smoothly, and from the emblem on only grows
        const size = Math.log(Math.tan(half) / Math.tan(s.fov * Math.PI / 360)), grow = d < 1.2 ? Math.log(was.alt / s.alt) : size - was.size;
        if (t > ed.hero + step) assert.ok(grow > -2e-3, `${tag}: the Earth never shrinks on the way in, at ${t.toFixed(2)} (${grow.toFixed(4)})`);
        assert.ok(Math.abs(grow) < (ed.end < 9 ? .16 : .075), `${tag}: no jump at ${t.toFixed(2)} (${grow.toFixed(3)})`);
        assert.ok(s.pos.distanceTo(was.pos) < .06 * Math.max(1, s.pos.length()) * (ed.end < 9 ? 8 : 2), `${tag}: no cut at ${t.toFixed(2)}`);
        was = { size, alt: s.alt, pos: s.pos.clone() };
      } else was = { size: Math.log(Math.tan(half) / Math.tan(s.fov * Math.PI / 360)), alt: s.alt, pos: s.pos.clone() };
    }
    const h = S.at(ed.handover), e = S.at(ed.end);
    assert.ok(Math.abs(h.alt - HANDOVER.altitude) < 1e-6 && Math.abs(h.fov - 50) < 1e-6 && !h.emblem, `${tag}: the frame that the Atlas takes over from`);
    for (const s of [h, e]) assert.ok(Math.abs(s.lat - place.lat) < 1e-9 && Math.abs(s.lng - place.lng) < 1e-9, `${tag}: the place is in the middle`);
  }
}
for (const p of Object.values(places)) {
  for (const s of [...p.satellite, ...p.history]) { const [w, so, e, n] = s.bounds; assert.ok(w < p.lng && p.lng < e && so < p.lat && p.lat < n, `${p.id}: ${s.file} holds the place`); assert.ok(fs.existsSync(path.join(ROOT, 'assets/originals/places', p.id, s.file)), `${p.id}: ${s.file} is there`); if (p.small && p.satellite.includes(s)) assert.ok(fs.existsSync(path.join(ROOT, 'assets/originals/places', p.id, s.file.replace('.webp', '-small.webp'))), `${p.id}: the small ${s.file} is there`);
    const wide = (e - w) * Math.cos(p.lat * Math.PI / 180), high = n - so; assert.ok(Math.abs(wide / high - 1) < .02, `${p.id}: ${s.file} is square on the ground (${(wide / high).toFixed(3)})`); }
  assert.ok(p.ground.license && p.ground.credit && (!p.history.length || (p.pictures.license && p.pictures.link)), `${p.id}: every picture has its source and license`);
}
console.log('The camera move is one piece in every edition, place and shape.');
if (process.argv.includes('--numbers')) process.exit(0);

const { chromium } = await import('playwright');
const TYPES = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };
const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } const m = /bytes=(\d+)-(\d*)/.exec(q.headers.range || ''), a = m ? +m[1] : 0, b = m && m[2] ? +m[2] : d.length - 1; r.writeHead(m ? 206 : 200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'accept-ranges': 'bytes', 'content-length': b - a + 1, ...(m ? { 'content-range': `bytes ${a}-${b}/${d.length}` } : {}) }); r.end(d.subarray(a, b + 1)); }); }).listen(0);
await new Promise(r => server.once('listening', r)); const URL0 = `http://localhost:${server.address().port}/originals-opening.html`;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
async function visit(name, options, edition, extra) {
  const page = await browser.newPage(options), wrong = []; page.on('pageerror', e => wrong.push(e.message)); page.on('console', m => { if (m.type() === 'error') wrong.push(m.text()); }); page.on('response', r => { if (r.status() >= 400 && !/favicon/.test(r.url())) wrong.push(`${r.status()} ${r.url()}`); });
  await page.addInitScript(() => addEventListener('originals:handover', e => { window.handed = e.detail; }));
  await page.goto(`${URL0}?edition=${edition}`); await page.waitForFunction(() => document.getElementById('or-wait').hidden, null, { timeout: 45000 });
  const seek = async t => { await page.evaluate(t => { const r = document.getElementById('or-time'); r.value = t; r.dispatchEvent(new Event('input')); }, t); await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); };
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name}: nothing runs off the side`);
  await extra(page, seek); assert.deepEqual(wrong, [], `${name}: no errors`); await page.close(); console.log(`${name}: good`);
}
const shots = process.env.SHOTS, snap = (page, n) => shots && page.screenshot({ path: `${shots}/${n}.png` });
const only = process.argv.find(a => a.startsWith('--only='))?.slice(7), want = n => !only || only === n;
if (want('computer')) await visit('Computer', { viewport: { width: 1280, height: 860 } }, 'remembrance', async (page, seek) => {
  await seek(editions.remembrance.hero); await snap(page, 'computer'); await seek(editions.remembrance.handover - .4); assert.equal(await page.evaluate(() => window.handed), undefined);
  await page.click('#or-play'); await page.waitForFunction(() => window.handed, null, { timeout: 60000 }); const d = await page.evaluate(() => window.handed);
  assert.equal(d.place, 'hiroshima'); assert.equal(d.altitude, 2.2); assert.ok(d.speed > 0); await page.click('#or-play');
});
if (want('phone')) await visit('Phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true }, 'short', async (page, seek) => { await seek(editions.short.hero); await snap(page, 'phone'); await page.tap('input[value=standard]'); await page.waitForFunction(() => !document.getElementById('or-stage').classList.contains('tall') && document.getElementById('or-wait').hidden, null, { timeout: 60000 }); assert.equal(await page.inputValue('#or-time'), '0'); });
if (want('still')) await visit('Reduced motion', { viewport: { width: 900, height: 700 }, reducedMotion: 'reduce' }, 'standard', async (page, seek) => {
  const look = () => page.evaluate(() => { const c = document.getElementById('or-picture'), s = document.createElement('canvas'); s.width = 48; s.height = 27; return new Promise(r => requestAnimationFrame(() => { document.getElementById('or-time').dispatchEvent(new Event('input')); s.getContext('2d').drawImage(c, 0, 0, 48, 27); r([...s.getContext('2d').getImageData(0, 0, 48, 27).data]); })); });
  await seek(2); const a = await look(); await seek(3); const b = await look(); const apart = a.reduce((n, v, i) => n + Math.abs(v - b[i]), 0) / a.length; assert.ok(apart < .5, `the picture holds still (${apart.toFixed(2)})`);
});
await browser.close(); server.close(); console.log('The opening passes.');
