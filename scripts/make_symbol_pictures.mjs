// The small pictures of the symbols in the encyclopedia's list, drawn from the first form of each entry (data/encyclopedia/<id>.json).
// Run after a form has changed: python3 -m http.server 8765 (repo root), then node scripts/make_symbol_pictures.mjs
import { createRequire } from 'node:module'; import { readFileSync, writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright'), read = f => JSON.parse(readFileSync(f)), b = await chromium.launch(), p = await b.newPage();
await p.goto((process.env.OA_BASE || 'http://127.0.0.1:8765/') + 'about.html');
for (const id of read('data/encyclopedia.json').entries) {
  const e = read(`data/encyclopedia/${id}.json`); if (!e.forms) continue;
  const url = await p.evaluate(async items => { const { sheet, raster } = await import('./assets/js/sanctuary/drawing.js'); return (await raster(sheet({ layers: [{ i: items }] }), 232)).toDataURL('image/webp', .85); }, e.forms[0].items);
  writeFileSync(`assets/sanctuary/encyclopedia/${id}-sign.webp`, Buffer.from(url.split(',')[1], 'base64')); console.log(id);
}
await b.close();
