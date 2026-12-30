// Films an edition of the Originals opening: every frame is drawn on its own, so nothing is dropped, and the sound is laid under it.
//   node scripts/film_originals.mjs <edition> <place> <width>x<height> <out.mp4> [--fps 24] [--workers 3]
// It needs playwright and ffmpeg. Without a graphics card a frame of 1280x720 takes about a second.
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import http from 'node:http'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { chromium } from 'playwright';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [edition, place, shape, out] = process.argv.slice(2), flag = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? +process.argv[i + 1] : d; }, fps = flag('--fps', 24), workers = flag('--workers', 3), [W, H] = shape.split('x').map(Number);
const { editions } = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/originals/editions.json'))), ed = editions[edition], frames = Math.round(ed.end * fps), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'originals-'));
const PAGE = `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/assets/css/originals.css"><canvas id="c"></canvas><script type="module">
import { opening } from '/assets/js/originals/opening.js'; import { titles, faces } from '/assets/js/originals/titles.js';
const get = async f => (await fetch(f)).json(), ed = (await get('/data/originals/editions.json')).editions['${edition}'], place = (await get('/data/originals/places.json')).places['${place}'];
await faces(); const film = await opening({ base: '/', place, edition: ed, canvas: document.getElementById('c'), preserve: true }); await film.ground; film.size(${W}, ${H});
const make = () => { const c = document.createElement('canvas'); c.width = ${W}; c.height = ${H}; return c.getContext('2d'); }, all = make(), words = make();
window.frame = t => { film.draw(t); all.drawImage(film.canvas, 0, 0); titles(words, ${W}, ${H}, t, ed, place); all.drawImage(words.canvas, 0, 0); return all.canvas.toDataURL('image/jpeg', .95); }; window.ready = true;
</script>`;
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/film') { r.writeHead(200, { 'content-type': 'text/html' }); r.end(PAGE); return; } fs.readFile(path.join(ROOT, u), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
await new Promise(r => server.once('listening', r)); const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let next = 0, done = 0; const name = i => path.join(dir, `${String(i).padStart(5, '0')}.jpg`);
await Promise.all(Array.from({ length: workers }, async () => { const page = await browser.newPage(); page.on('pageerror', e => { throw e; }); await page.goto(`http://localhost:${server.address().port}/film`); await page.waitForFunction(() => window.ready, null, { timeout: 120000 }); while (next < frames) { const i = next++; const d = await page.evaluate(t => window.frame(t), i / fps); fs.writeFileSync(name(i), Buffer.from(d.slice(d.indexOf(',') + 1), 'base64')); if (++done % 100 === 0) console.log(`${edition}: ${done} of ${frames}`); } }));
await browser.close(); server.close();
await new Promise((ok, no) => spawn('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', fps, '-i', path.join(dir, '%05d.jpg'), '-i', path.join(ROOT, `assets/originals/opening-${edition}.mp3`), '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], { stdio: 'inherit' }).on('exit', c => c ? no(new Error('ffmpeg failed')) : ok()));
fs.rmSync(dir, { recursive: true }); console.log(`${out}: ${frames} frames`);
