// Where the sun, the moon and the planets are. Sums of waves (VSOP87 and ELP/MPP02, see scripts/build_sky_tables.mjs), checked against NASA's positions by scripts/check_sky.mjs.
// Every place is a vector [x, y, z] in astronomical units on the fixed axes of the year 2000: x to the March equinox, z to the north pole.
let W = null;
export const PLANETS = ['mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
export const load = tables => { W = tables; };
export const AU = 149597870.7, LIGHT = 173.1446326742403, ARC = Math.PI / 648000;  // km; AU that light covers in a day; one arcsecond

const waves = (rows, t) => { let s = 0; for (let i = 0; i < rows.length; i += 3) s += rows[i] * Math.cos(rows[i + 1] + rows[i + 2] * t); return s; };
const power = (list, t) => { let s = 0; for (let n = list.length - 1; n >= 0; n--) s = s * t + waves(list[n], t); return s; };
export function fromSun(name, tt) {  // VSOP87B, turned from the ecliptic to the equator of 2000
  const p = W.planets[name], t = tt / 365250, l = power(p.L, t), b = power(p.B, t), r = power(p.R, t), x = r * Math.cos(b) * Math.cos(l), y = r * Math.cos(b) * Math.sin(l), z = r * Math.sin(b);
  return [x + 4.4036e-7 * y - 1.90919e-7 * z, -4.79966e-7 * x + .917482137087 * y - .397776982902 * z, .397776982902 * y + .917482137087 * z];
}
const moonWaves = (list, T, cos) => list.reduceRight((s, rows) => { let v = 0; for (let i = 0; i < rows.length; i += 6) v += rows[i] * Math.sin(rows[i + 1] + T * (rows[i + 2] + T * (rows[i + 3] + T * (rows[i + 4] + T * rows[i + 5])))); return s * T + v; }, 0);
export function moonFromEarth(tt) {
  const T = tt / 36525, m = W.moon, l = m.W.reduceRight((s, k) => s * T + k, 0) + moonWaves(m.L, T) * ARC, b = moonWaves(m.B, T) * ARC, r = moonWaves(m.R, T) / AU;
  const x = r * Math.cos(l) * Math.cos(b), y = r * Math.sin(l) * Math.cos(b), z = r * Math.sin(b);
  const P = T * (1.0180391e-5 + T * (4.7020439e-7 + T * (-5.417367e-10 + T * (-2.507948e-12 + T * 4.63486e-15)))), Q = T * (-1.13469002e-4 + T * (1.2372674e-7 + T * (1.265417e-9 + T * (-1.371808e-12 - T * 3.20334e-15)))), s = Math.sqrt(1 - P * P - Q * Q);
  const u = (1 - 2 * P * P) * x + 2 * P * Q * y + 2 * P * s * z, v = 2 * P * Q * x + (1 - 2 * Q * Q) * y - 2 * Q * s * z, w = -2 * P * s * x + 2 * Q * s * y + (1 - 2 * P * P - 2 * Q * Q) * z;
  return [u, .917482062 * v - .397777156 * w, .397777156 * v + .917482062 * w];
}
export const earth = tt => fromSun('earth', tt);  // the earth itself, not the balance point of earth and moon
export function fromEarth(name, tt) {  // as seen: where it was when its light left it
  const e = earth(tt); if (name === 'sun') return e.map(v => -v);
  if (name === 'moon') { const back = 1.28 / 86400, m = moonFromEarth(tt - back), o = earth(tt - back); return m.map((v, i) => v + o[i] - e[i]); }  // the earth goes on 38 km while the moon's light is on its way
  let v = fromSun(name, tt).map((x, i) => x - e[i]);
  for (let i = 0; i < 2; i++) { const back = Math.hypot(...v) / LIGHT; v = fromSun(name, tt - back).map((x, j) => x - e[j]); }
  return v;
}
export const speed = tt => { const a = earth(tt + .5), b = earth(tt - .5); return a.map((v, i) => v - b[i]); };  // of the earth, AU a day
