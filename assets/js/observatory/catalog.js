// The stars, read from the files that scripts/build_sky_stars.py writes.
import { place, rad } from './frames.js';
const MAS = rad / 3600000, YEAR = 365.25;

export function unpack(buffer) {
  const b = new DataView(buffer), n = b.byteLength / 13, at = new Float32Array(n * 3), drift = new Float32Array(n * 3), mag = new Float32Array(n), color = new Float32Array(n);
  for (let i = 0, o = 0; i < n; i++, o += 13) {
    const ra = (b.getUint8(o) | b.getUint8(o + 1) << 8 | b.getUint8(o + 2) << 16) / 0x1000000 * 2 * Math.PI, dec = (b.getUint8(o + 3) | b.getUint8(o + 4) << 8 | b.getUint8(o + 5) << 16) / 0xffffff * Math.PI - Math.PI / 2;
    const a = b.getInt16(o + 6, true) * MAS / YEAR, d = b.getInt16(o + 8, true) * MAS / YEAR, c = Math.cos(dec), s = Math.sin(dec), C = Math.cos(ra), S = Math.sin(ra);
    at.set([c * C, c * S, s], i * 3); drift.set([-S * a - C * s * d, C * a - S * s * d, c * d], i * 3); mag[i] = b.getInt16(o + 10, true) / 100; color[i] = b.getInt8(o + 12) / 50;
  }
  return { n, at, drift, mag, color };
}
export const star = (set, i, tt) => [0, 1, 2].map(k => set.at[i * 3 + k] + set.drift[i * 3 + k] * tt);  // where a star stands at a time, on the axes of 2000
export const heat = bv => 4600 * (1 / (.92 * bv + 1.7) + 1 / (.92 * bv + .62));  // B-V to degrees kelvin: F. Ballesteros, EPL 97 (2012)
export function tint(bv) {  // the color of a glowing body at that heat, softened, because eyes see faint stars nearly white
  const t = Math.max(2200, Math.min(25000, heat(bv))) / 100, r = t <= 66 ? 1 : 1.293 * (t - 60) ** -.1332, g = t <= 66 ? .39 * Math.log(t) - .632 : 1.13 * (t - 60) ** -.0755, b = t >= 66 ? 1 : t <= 19 ? 0 : .543 * Math.log(t - 10) - 1.196, m = Math.max(r, g, b);
  return [r / m, g / m, b / m].map(v => Math.max(0, .22 + .78 * v));
}
// Lines of a constellation as pairs of star numbers, and the middle of it for its name
export function figures(data, set) {
  return Object.entries(data.figures).map(([id, f]) => { const m = [0, 0, 0]; for (const i of f.pairs) for (let k = 0; k < 3; k++) m[k] += set.at[i * 3 + k]; const n = Math.hypot(...m) || 1; return { id, ...f, at: m.map(v => v / n) }; });
}
export { place };
