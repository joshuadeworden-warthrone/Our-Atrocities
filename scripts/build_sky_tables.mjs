// Writes data/observatory/orbits.json: the terms from which the Observatory works out where the planets and the Moon are.
//
//   npm pack astronomia@4.3.1 && tar xzf astronomia-4.3.1.tgz      (MIT license; it carries the published tables)
//   node scripts/build_sky_tables.mjs <folder>/package
//
// Planets: VSOP87B, P. Bretagnon and G. Francou, Astronomy and Astrophysics 202 (1988). Moon: ELP/MPP02, J. Chapront and G. Francou, Astronomy and Astrophysics 404 (2003).
// Both are long sums of waves. Only the waves large enough to be seen between the years -3000 and 3000 are kept; scripts/check_sky.mjs measures what that costs against NASA's own positions.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const from = process.argv[2]; if (!from) { console.error('Give the folder of the astronomia package.'); process.exit(1); }
const get = async f => (await import(pathToFileURL(path.resolve(from, 'data', f + '.js')).href)).default;
const ARC = Math.PI / 648000, round = (v, n) => +v.toPrecision(n), out = { note: 'Written by scripts/build_sky_tables.mjs. Do not edit.', planets: {}, moon: {} };
// The smallest wave kept, in arcseconds as seen from the sun. Near planets are seen from closer by, so theirs is finer.
const FINE = { Mercury: 1.6, Venus: .7, Earth: .15, Mars: 1.2, Jupiter: 2.2, Saturn: 2.6, Uranus: 4, Neptune: 4 };
let kept = 0, all = 0;
for (const [name, fine] of Object.entries(FINE)) {
  const d = await get('vsop87B' + name.toLowerCase()), p = out.planets[name.toLowerCase()] = {}, far = d.R[0][0][0];
  for (const k of ['L', 'B', 'R']) p[k] = Object.keys(d[k]).map(n => {
    const rows = d[k][n]; all += rows.length;
    const keep = rows.filter(([a]) => Math.abs(a) * 5 ** n >= fine * ARC * (k === 'R' ? far * 3 : 1)); kept += keep.length;
    return keep.flatMap(([a, b, c]) => [round(a, c ? 7 : 13), round(b, 7), +c.toFixed(c > 1e3 ? 5 : 7)]);
  });
  for (const k of ['L', 'B', 'R']) while (p[k].length && !p[k].at(-1).length) p[k].pop();
}
const m = await get('elpMppDe'); out.moon.W = m.W1;
for (const [k, fine] of [['L', .35], ['B', .35], ['R', 3]]) out.moon[k] = Object.keys(m[k]).map(n => {
  const rows = m[k][n] || []; all += rows.length; const keep = rows.filter(([a]) => Math.abs(a) * 50 ** n >= fine); kept += keep.length;
  return keep.flatMap(([a, t0, t1, t2, t3, t4]) => [round(a, 7), round(t0, 8), +t1.toFixed(8), round(t2, 6), round(t3, 5), round(t4, 4)]);
}).filter(x => x.length);
fs.mkdirSync('data/observatory', { recursive: true }); fs.writeFileSync('data/observatory/orbits.json', JSON.stringify(out));
console.log(`${kept} of ${all} waves kept, ${Math.round(fs.statSync('data/observatory/orbits.json').size / 1024)} KB`);
