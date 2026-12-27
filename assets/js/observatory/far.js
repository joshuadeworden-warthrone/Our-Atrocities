// The ten experiments of Beyond Earth, without any page: what each one shows when its slider stands at v. scripts/check_sky.mjs runs this too, so the numbers in the texts are tested against the code that draws them.
import { moment, even } from './time.js';
import { earth, moonFromEarth, AU, LIGHT } from './orbits.js';
import { place, rad, unit, cross, dot, TAU, wrap } from './frames.js';

export const LY = 9.4607304725808e12, C = 299792.458, PC = 3.261563777;  // km in a light-year; km/s; light-years in a parsec
export const spot = ([ra, dec, ly]) => place(ra * rad, dec * rad).map(x => x * ly);

// ---- 1. Newton's cannon: a ball thrown sideways 300 km up, no air. v: km/s
export const WORLDS = { earth: { mu: 398600.44, R: 6371 }, moon: { mu: 4902.8, R: 1737.4 }, mars: { mu: 42828.4, R: 3389.5 } }, UP = 300;
export function cannon(v, where = 'earth') {
  const { mu, R } = WORLDS[where], r = R + UP, circle = Math.sqrt(mu / r), escape = circle * Math.SQRT2, e = v * v * r / mu - 1, p = (r * v) ** 2 / mu, c = v > 0 && e < 0 ? (p / R - 1) / e : 2;
  const fate = v === 0 ? 'falls' : c <= 1 && c >= -1 ? 'falls' : e < 1 ? 'orbits' : 'leaves', hit = v === 0 ? 0 : fate === 'falls' ? Math.acos(c) : null, a = r / (1 - e);
  const at = t => p / (1 + e * Math.cos(t)), end = fate === 'falls' ? hit : fate === 'orbits' ? TAU : Math.acos(-1 / e) * .985;
  return { fate, circle, escape, R, r, e, range: hit === null ? null : hit * R, period: fate === 'orbits' ? TAU * Math.sqrt(a ** 3 / mu) / 60 : null, top: fate === 'orbits' ? Math.max(r, a * (1 + e)) - R : null, left: fate === 'leaves' ? Math.sqrt(Math.max(0, v * v - escape * escape)) : null, path: Array.from({ length: 181 }, (_, i) => { const t = end * i / 180; return v === 0 ? [0, r - (r - R) * i / 180] : [at(t) * Math.sin(t), at(t) * Math.cos(t)]; }) };
}

// ---- 2. A flash of light to the moon and back. v: days from 1 January 2027
export const MONTH = moment(2027, 1, 1);
export function echo(v) { const d = MONTH + v, km = Math.hypot(...moonFromEarth(even(d))) * AU, gap = km - 6371 - 1737.4; return { d, km, gap, there: gap / C, back: 2 * gap / C }; }

// ---- 3. Voyager 1. v: the year. Its way from the sun is nearly straight and even since 1990; two dated distances fix it (see docs/observatory.md)
export const AWAY = place(257.6 * rad, 12.4 * rad), DAY_OUT = moment(2026, 11, 18, 10, 16);  // when a signal first needed a whole day
const yearly = d => 2000 + d / 365.25, dayOf = y => (y - 2000) * 365.25;
let line; const reach = d => { if (!line) { const e = earth(even(DAY_OUT)), b = dot(AWAY, e), r1 = b + Math.sqrt(b * b - dot(e, e) + LIGHT ** 2), r0 = 40.1, t0 = moment(1990, 2, 14), t1 = DAY_OUT; line = { r0, t0, k: (r1 - r0) / (t1 - t0) }; } return line.r0 + (d - line.t0) * line.k; };
export function voyager(v) { const d = dayOf(v), r = reach(d), e = earth(even(d)), away = Math.hypot(...AWAY.map((x, i) => x * r - e[i])); return { d, r, at: AWAY.map(x => x * r), away, hours: away / LIGHT * 24, answer: away / LIGHT * 48 }; }

// ---- 4. How a near star sways as the earth goes around. v: months from 1 January 2026; the star's own drift is left out
export function sway(v, row) {
  const start = moment(2026, 1, 1), s = place(row[0] * rad, row[1] * rad), east = unit(cross([0, 0, 1], s)), north = cross(s, east), pc = row[2] / PC, at = m => { const e = earth(even(start + m * 30.436875)); return { e, x: -dot(e, east) / pc, y: -dot(e, north) / pc }; };
  const now = at(v), trail = [], n = Math.max(1, Math.round(v * 6)); let seen = 0; for (let i = 0; i <= n; i++) { const p = at(v * i / n); trail.push([p.x, p.y]); }
  for (let i = 0; i <= n; i += 2) for (let j = 0; j < i; j += 2) seen = Math.max(seen, Math.hypot(trail[i][0] - trail[j][0], trail[i][1] - trail[j][1]) / 2);
  return { d: start + v * 30.436875, ...now, trail, seen, says: seen > .02 ? PC / seen : null, whole: 1 / pc, ly: row[2] };
}

// ---- 5. The seven planets of TRAPPIST-1 before their star: dip in percent, days, minutes, size against the earth (E. Agol and others, 2021). v: minutes from the middle
export const SEVEN = { b: [.7378, 1.510826, 36.06, 1.116], c: [.7123, 2.421937, 42.03, 1.097], d: [.3676, 4.049219, 48.87, .788], e: [.5012, 6.101013, 55.76, .92], f: [.6465, 9.20754, 62.85, 1.045], g: [.7555, 12.352446, 68.24, 1.129], h: [.3375, 18.772866, 76.16, .755] }, STAR = { R: .1192, M: .0898 };
const lens = (d, k) => { if (d >= 1 + k) return 0; if (d <= 1 - k) return k * k; const a = Math.acos((d * d + k * k - 1) / (2 * d * k)), b = Math.acos((d * d + 1 - k * k) / (2 * d)); return (k * k * a + b - .5 * Math.sqrt(Math.max(0, 4 * d * d - (1 + d * d - k * k) ** 2))) / Math.PI; };  // how much of the star's disc is covered
export function transit(v, which) {
  const [dip, days, minutes] = SEVEN[which], k = Math.sqrt(dip / 100), a = Math.cbrt(STAR.M * (days / 365.25) ** 2) * AU / (STAR.R * 695700), speed = TAU * a / (days * 1440), half = speed * minutes / 2, low = Math.sqrt(Math.max(0, (1 + k) ** 2 - half * half)), hide = t => lens(Math.hypot(t * speed, low), k) * 100;
  return { days, minutes, k, low, x: v * speed, lost: hide(v), curve: Array.from({ length: 161 }, (_, i) => [i - 80, hide(i - 80)]), size: k * STAR.R * 695700 / 6371, dip };
}

// ---- 6. A constellation from the side. v: degrees walked around it, on a circle that keeps its middle star as far off as it is from home
export const JOIN = { Ori: ['Alp Gam', 'Gam Del', 'Alp Zet', 'Del Eps', 'Eps Zet', 'Del Bet', 'Zet Kap', 'Bet Kap'], UMa: ['Eta Zet', 'Zet Eps', 'Eps Del', 'Del Gam', 'Gam Bet', 'Bet Alp', 'Alp Del'], Cas: ['Bet Alp', 'Alp Gam', 'Gam Del', 'Del Eps'] };
export function around(v, rows, more = []) {
  const at = rows.map(r => spot(r.slice(2))), far = rows.map(r => r[4]).sort((a, b) => a - b), mid = far[Math.floor(far.length / 2)], f = unit(at.map(p => unit(p)).reduce((a, b) => a.map((x, i) => x + b[i]), [0, 0, 0])), hub = f.map(x => x * mid), side = unit(cross([0, 0, 1], f)), c = Math.cos(v * rad), s = Math.sin(v * rad);
  const from = hub.map((x, i) => x - (f[i] * c + side[i] * s) * mid), ahead = f.map((x, i) => x * c + side[i] * s), right = unit(cross(ahead, [0, 0, 1])), up = cross(right, ahead);
  const see = p => { const q = p.map((x, i) => x - from[i]), z = dot(q, ahead), n = Math.hypot(...q); return { x: dot(q, right) / z, y: dot(q, up) / z, z, n }; };
  return { mid, near: far[0], last: far.at(-1), ratio: far.at(-1) / far[0], stars: rows.map((r, i) => ({ id: r[0], name: r[1], ly: r[4], color: r[6], mag: r[5] + 5 * Math.log10(see(at[i]).n / r[4]), ...see(at[i]) })), rest: more.map(see) };
}

// ---- 7. The star S2 around the dark middle of the Milky Way (GRAVITY Collaboration, 2019). v: the year; mass: millions of suns
export const S2 = { a: .125072, e: .884282, i: 133.911, node: 228.067, peri: 66.25, t: 2018.379, pc: 8179, mass: 4.154 };
export function s2(v, mass = S2.mass) {
  const a = S2.a * S2.pc, P = Math.sqrt(a ** 3 / (mass * 1e6)), at = t => { const M = wrap((t - S2.t) / P * TAU + Math.PI) - Math.PI; let E = M + S2.e * Math.sin(M); for (let i = 0; i < 40; i++) E -= (E - S2.e * Math.sin(E) - M) / (1 - S2.e * Math.cos(E)); return sky(E); };
  const sky = E => { const X = Math.cos(E) - S2.e, Y = Math.sqrt(1 - S2.e ** 2) * Math.sin(E), r = Math.hypot(X, Y), w = Math.atan2(Y, X) + S2.peri * rad, O = S2.node * rad, ci = Math.cos(S2.i * rad), k = r * S2.a * 1000; return { east: k * (Math.cos(w) * Math.sin(O) + Math.sin(w) * Math.cos(O) * ci), north: k * (Math.cos(w) * Math.cos(O) - Math.sin(w) * Math.sin(O) * ci), r: r * a }; };
  const p = at(v); return { ...p, P, a, speed: 29.7847 * Math.sqrt(mass * 1e6 * (2 / p.r - 1 / a)), loop: Array.from({ length: 121 }, (_, i) => sky(i / 120 * TAU)), dots: Array.from({ length: 33 }, (_, i) => ({ year: 2002 + i, ...at(2002 + i) })) };
}

// ---- 8. Hubble's star in Andromeda. v: the logarithm of the distance tried, in millions of light-years
export const V1 = { mag: 18.2, period: 31.4 }, YARD = { then: V1.mag - 22.2, now: V1.mag - 24.407 };  // brightest, as he measured it; what the two distances say it truly is
export function lamp(v, which = 'then') { const mly = 10 ** v, says = YARD[which] + 5 * Math.log10(mly * 1e6 / PC) - 5; return { mly, says, off: says - V1.mag, fits: Math.abs(says - V1.mag) < .06, ways: mly * 10 }; }

// ---- 9. Hubble's table of 1929: name, millions of parsecs, km/s. v: km/s for each million parsecs
export const NEBULAE = [['SMC', .032, 170], ['LMC', .034, 290], ['6822', .214, -130], ['598', .263, -70], ['221', .275, -185], ['224', .275, -220], ['5457', .45, 200], ['4736', .5, 290], ['5194', .5, 270], ['4449', .63, 200], ['4214', .8, 300], ['3031', .9, -30], ['3627', .9, 650], ['4826', .9, 150], ['5236', .9, 500], ['1068', 1, 920], ['5055', 1.1, 450], ['7331', 1.1, 500], ['4258', 1.4, 500], ['4151', 1.7, 960], ['4382', 2, 500], ['4472', 2, 850], ['4486', 2, 800], ['4649', 2, 1090]];
export const BEST = NEBULAE.reduce((s, n) => s + n[1] * n[2], 0) / NEBULAE.reduce((s, n) => s + n[1] ** 2, 0);
export function spread(v) { return { k: v, miss: Math.sqrt(NEBULAE.reduce((s, n) => s + (n[2] - v * n[1]) ** 2, 0) / NEBULAE.length), age: 977.792 / v }; }  // age: billions of years since everything was together, had it always gone at this pace

// ---- 10. The oldest light: waves in a centimeter, brightness as COBE measured it (MJy/sr), and its error (kJy/sr). v: kelvin
export const COBE = [[2.27, 200.723, 14], [2.72, 249.508, 19], [3.18, 293.024, 25], [3.63, 327.77, 23], [4.08, 354.081, 22], [4.54, 372.079, 21], [4.99, 381.493, 18], [5.45, 383.478, 18], [5.9, 378.901, 16], [6.35, 368.833, 14], [6.81, 354.063, 13], [7.26, 336.278, 12], [7.71, 316.076, 11], [8.17, 293.924, 10], [8.62, 271.432, 11], [9.08, 248.239, 12], [9.53, 225.94, 14], [9.98, 204.327, 16], [10.44, 183.262, 18], [10.89, 163.83, 22], [11.34, 145.75, 22], [11.8, 128.835, 23], [12.25, 113.568, 23], [12.71, 99.451, 23], [13.16, 87.036, 22], [13.61, 75.876, 21], [14.07, 65.766, 20], [14.52, 57.008, 19], [14.97, 49.223, 19], [15.43, 42.267, 19], [15.88, 36.352, 21], [16.34, 31.062, 23], [16.79, 26.58, 26], [17.24, 22.644, 28], [17.7, 19.255, 30], [18.15, 16.391, 32], [18.61, 13.811, 33], [19.06, 11.716, 35], [19.51, 9.921, 41], [19.97, 8.364, 55], [20.42, 7.087, 88], [20.87, 5.801, 155], [21.33, 4.523, 282]];
export const glow = (waves, T) => 39.728917 * waves ** 3 / (Math.exp(1.438776877 * waves / T) - 1);
export function relic(v) { let most = 0; for (const [x, y] of COBE) most = Math.max(most, Math.abs(glow(x, v) - y)); return { T: v, most, share: most / 383.478 * 100, fits: most < 1.2 }; }

// ---- The flight. What light needs from a place that is now this many light-years away, while space stretches: a flat universe of 67.4 km/s for each million parsecs, 31.5 percent matter (Planck 2018)
const H = 67.4, OM = .315, OR = 9.2e-5, OL = 1 - OM - OR; let road;
export function lookback(ly) {
  if (!road) { road = [[0, 0]]; let d = 0, t = 0, a = 1; const n = 4000, k = 977.792 / H; for (let i = 0; i < n; i++) { const b = Math.exp(Math.log(1 / 1090) * (i + 1) / n), m = (a + b) / 2, E = Math.sqrt(OR / m ** 4 + OM / m ** 3 + OL); t += k * (a - b) / m / E; d += k * (a - b) / (m * m * E); a = b; road.push([d, t]); } }
  const g = ly / 1e9; if (g >= road.at(-1)[0]) return null; let i = road.findIndex(r => r[0] >= g); if (i < 1) return ly / 1e9; const [a, b] = [road[i - 1], road[i]]; return a[1] + (b[1] - a[1]) * (g - a[0]) / (b[0] - a[0]);  // billions of years
}
export const edge = () => { lookback(1); return road.at(-1); };
