// The ten benches of Age of Discovery, without any page: what an instrument shows when its slider stands at v. scripts/check_sky.mjs runs this too, so the numbers in the texts are tested against the code that draws them.
import { moment, even } from './time.js';
import { sky, standing, mul, unit, dot, cross, horizon, apart, rad, TAU, wrap } from './frames.js';
import { fromEarth, fromSun } from './orbits.js';
import { bodies } from './bodies.js';

const near = a => wrap(a + 180, 360) - 180, asin = x => Math.asin(Math.max(-1, Math.min(1, x))) / rad, acos = x => Math.acos(Math.max(-1, Math.min(1, x))) / rad;
// Along the sun's road of that day, in degrees from the spring point, for a direction on the axes of 2000
export function along(at, d) { const s = sky(d, 0, 0), v = unit(mul(s.date, at)); return wrap(Math.atan2(v[1] * Math.cos(s.tilt) + v[2] * Math.sin(s.tilt), v[0]) / rad, 360); }
export function high(what, d, p) { const s = sky(d, p.lat, p.lon), at = typeof what === 'string' ? fromEarth(what, s.tt).map((x, i) => x - standing(s)[i]) : what; return horizon(mul(s.turn, at)); }
export function ofDate(at, d) { const v = unit(mul(sky(d, 0, 0).date, at)); return { ra: wrap(Math.atan2(v[1], v[0]) / rad, 360), dec: asin(v[2]) }; }
// The sun's own noon at a place, on the day that begins at d
export function noon(d, p) { let t = Math.floor(d + .5) - p.lon / 360; for (let i = 0; i < 4; i++) { const s = sky(t, p.lat, p.lon); t -= near(s.lst / rad - ofDate(fromEarth('sun', s.tt), t).ra) / 360.9856; } return t; }

export const ALEXANDRIA = { lat: 31.2, lon: 29.9 }, SYENE = { lat: 24.09, lon: 32.9 }, BAGHDAD = { lat: 33.33, lon: 44.4 }, SAMARKAND = { lat: 39.675, lon: 67.006 };
export const OFF = { jamaica: { lat: 18.3, lon: -78.9 }, hispaniola: { lat: 18.3, lon: -74.7 } };

// ---- 1. A stick in the sun, Alexandria and Syene on the longest day of 240 BCE. v: minutes from noon
export const LONGEST = moment(-239, 6, 26);
export function shadow(v, city = 'alexandria') { const p = city === 'syene' ? SYENE : ALEXANDRIA, h = high('sun', noon(LONGEST, p) + v / 1440, p), angle = 90 - h.alt; return { angle, az: h.az, share: 360 / angle, around: 360 / angle * 5000 }; }

// ---- 2. How far the star Spica stands from the autumn point. v: a year. star(name, tt)
export const TIMOCHARIS = -293, HIPPARCHUS = -127;
export function spica(v, star) { const d = moment(Math.round(v), 6, 1), gap = near(along(star('Spica', even(d)), d) - 180); return { gap, year: Math.round(v) }; }

// ---- 3. The gears for the moon in the Antikythera mechanism. v: days turned on the crank, from 1 January 100 BCE, a day of our choice
export const TEETH = [[64, 38], [48, 24], [127, 32]], RATIO = 254 / 19, YEAR = 365.2468, SWING = 5;  // SWING: how far the pin in its slot pushes the moon ahead or back, in degrees
export const FIRST = moment(-99, 1, 1, 12);
const anomaly = d => (134.963 + 13.064993 * d) * rad;
export function gears(v, pin = 'pin') {
  const d = FIRST + v, sun = v / YEAR * 360, mean = sun * RATIO, swing = pin === 'pin' ? Math.atan2(Math.sin(anomaly(d)) * Math.sin(SWING * rad), 1 - Math.cos(anomaly(d)) * Math.sin(SWING * rad)) / rad : 0;
  const zero = along(fromEarth('moon', even(FIRST)), FIRST) - trueSwing(FIRST), moon = wrap(zero + mean + swing, 360), real = along(fromEarth('moon', even(d)), d);
  return { d, sun: wrap(along(fromEarth('sun', even(FIRST)), FIRST) + sun, 360), moon, real, gap: near(moon - real), turns: mean / 360 };
}
const trueSwing = d => 6.29 * Math.sin(anomaly(d)) + 1.27 * Math.sin(2 * (297.85 + 12.190749 * d) * rad - anomaly(d)) + .66 * Math.sin(2 * (297.85 + 12.190749 * d) * rad);  // the moon's three largest unevennesses, so that the pointer is set to the even moon

// ---- 4. An astrolabe for Baghdad, night of 10 November 927. v: the measured height of a star in the east
export const NIGHT = moment(927, 11, 10), STARS = { aldebaran: ['Aldebaran', 'Aldebaran'], rigel: ['Rigel', 'Rigel'], sirius: ['Sirius', 'Sirius'] };
export function astrolabe(v, which, star) {
  const p = BAGHDAD, mid = noon(NIGHT, p) + .5, s = ofDate(star(STARS[which][0], even(mid)), mid), sun = ofDate(fromEarth('sun', even(mid)), mid), f = p.lat * rad, c = (Math.sin(v * rad) - Math.sin(f) * Math.sin(s.dec * rad)) / Math.cos(f) / Math.cos(s.dec * rad);
  const most = 90 - Math.abs(p.lat - s.dec), H = -acos(c), lst = wrap(s.ra + H, 360), hour = wrap((lst - sun.ra) / 15 + 12, 24); return { lst, hour, most, star: s, sun, sunAlong: along(fromEarth('sun', even(mid)), mid), d: noon(NIGHT, p) + wrap(hour - 12, 24) / 24, tilt: sky(mid, 0, 0).tilt / rad };
}

// ---- 5. Noon in the great arc of Samarkand, 1437. v: the day of the year
export function arc(v) { const d = noon(moment(1437, 1, 1) + Math.round(v), SAMARKAND); return { d, height: high('sun', d, SAMARKAND).alt }; }
export function tilt() { let a = 90, b = 0; for (const [from, to] of [[155, 175], [335, 357]]) for (let k = from; k < to; k++) { const h = arc(k).height; a = Math.min(a, h); b = Math.max(b, h); } return { low: a, high: b, tilt: (b - a) / 2 }; }

// ---- 6. Mars from the sun, as it went from 1604 to 1606, against Kepler's circle and his ellipse. v: days since Mars stood nearest to the sun
let course; function road() {  // nearest and farthest point, and the plane of the orbit, read off the computed Mars
  if (course) return course; const r = t => Math.hypot(...fromSun('mars', even(t))), seek = (a, b, k) => { for (let i = 0; i < 60; i++) { const m = a + (b - a) * .382, n = a + (b - a) * .618; if (k * r(m) < k * r(n)) b = n; else a = m; } return (a + b) / 2; };
  let first = moment(1604, 1, 1); for (let t = first; t < moment(1605, 11, 18); t += 10) if (r(t) < r(first)) first = t; first = seek(first - 40, first + 40, 1); const far = seek(first + 280, first + 400, -1), x = unit(fromSun('mars', even(first))), n = unit(cross(x, fromSun('mars', even(first + 170))));
  // The best ellipse for these two years: when Mars was nearest, how lopsided the way is, and where its long axis points, moved step by step until the largest miss is smallest
  const y = cross(n, x), days = 686.98, seen = Array.from({ length: 46 }, (_, i) => { const t = first + i * 15, at = fromSun('mars', even(t)); return [t, Math.atan2(dot(at, y), dot(at, x)) / rad]; }), k = [first, (r(far) - r(first)) / (r(far) + r(first)), 0], miss = q => Math.max(...seen.map(([t, a]) => Math.abs(near(swept((t - q[0]) / days * TAU, q[1]) + q[2] - a))));
  for (let step = [1, .001, .1], n = 0, best = miss(k); n < 24; n++) { let moved = false; for (const i of [0, 1, 2]) for (const w of [1, -1]) { const q = k.slice(); q[i] += w * step[i]; const m = miss(q); if (m < best) { best = m; k[i] = q[i]; moved = true; } } if (!moved) step = step.map(v => v / 2); }
  return course = { first: k[0], days, ecc: k[1], turn: k[2], x, y };
}
const full = (M, e) => { let E = M; for (let i = 0; i < 12; i++) E = M + e * Math.sin(E); return { x: Math.cos(E) - e, y: Math.sqrt(1 - e * e) * Math.sin(E) }; }, swept = (M, e) => { const q = full(M, e); return Math.atan2(q.y, q.x) / rad; };
export function mars(v) {
  const { first, days, ecc: e, turn, x, y } = road(), M = v / days * TAU, at = fromSun('mars', even(first + v)), a = o => wrap(Math.atan2(o.y, o.x) / rad, 360), size = 1.5237, c = Math.cos(turn * rad), z = Math.sin(turn * rad), p = dot(at, x) / size, q = dot(at, y) / size;
  const real = { x: p * c + q * z, y: q * c - p * z }, ellipse = full(M, e), s = e * Math.cos(M) + Math.sqrt(1 - (e * Math.sin(M)) ** 2), circle = { x: s * Math.cos(M) - 2 * e, y: s * Math.sin(M) };  // the circle's middle lies between the sun and a second point, from which Mars seems to move evenly
  return { d: first + v, days, ecc: e, real, circle, ellipse, at: a(real), byCircle: near(a(circle) - a(real)) * 60, byEllipse: near(a(ellipse) - a(real)) * 60 };
}

// ---- 7. Venus in the telescope, from 1 October 1610. v: days. In Ptolemy's order Venus rides on a small circle that always stays between us and the sun
export const AUTUMN = moment(1610, 10, 1, 17);
export function venus(v) {
  const d = AUTUMN + v, all = bodies(even(d)), b = all.venus, away = apart(b.at, all.sun.at), r = .7194, far = b.dist > Math.cos(away) * all.sun.dist, root = Math.sqrt(Math.max(0, r * r - Math.sin(away) ** 2)), dist = Math.max(.05, Math.cos(away) + (far ? root : -root)), S = 1 + r + .05;  // the sun just beyond the farthest point of the small circle
  const toSun = S * S + dist * dist - 2 * S * dist * Math.cos(away), c = (dist * dist + toSun - S * S) / (2 * dist * Math.sqrt(toSun)); return { d, lit: b.lit * 100, wide: 2 * b.size / rad * 3600, away: away / rad, ptolemy: (1 + c) / 2 * 100, ptolemyWide: 2 * b.size / rad * 3600 * b.dist / (dist * all.sun.dist), east: true };
}

// ---- 8. The noon sun off Jamaica, 27 November 1781. v: the angle on the sextant
export const SEA = moment(1781, 11, 27), HALF = 16.2 / 60;
export function sextant(v, where = 'jamaica') { const p = OFF[where], d = noon(SEA, p), sun = high('sun', d, p).alt, dec = ofDate(fromEarth('sun', even(d)), d).dec, edge = sun - HALF; return { sun, edge, dec, off: v - edge, latitude: 90 - (v + HALF) + dec, touches: Math.abs(v - edge) < .06 }; }

// ---- 9. Leavitt's stars: name, her period in days, mean brightness as measured since, freed from the dimming of dust (Table 1 of arXiv:2502.17438)
export const CLOUD = [['1505', 1.253, 15.96], ['1436', 1.664, 15.784], ['1446', 1.762, 15.679], ['1506', 1.875, 15.634], ['1413', 2.174, 15.473], ['1460', 2.913, 14.689], ['1422', 3.501, 14.93], ['842', 4.289, 14.506], ['1425', 4.547, 14.377], ['1742', 4.987, 14.081], ['1646', 5.311, 14.038], ['1649', 5.323, 14.124], ['1492', 6.293, 13.798], ['1400', 6.65, 13.76], ['1355', 7.483, 13.613], ['1374', 8.397, 13.502], ['818', 10.336, 13.291], ['1610', 11.645, 13.052], ['1365', 12.417, 13.246], ['1351', 13.08, 12.995], ['827', 13.47, 12.788], ['822', 16.75, 12.544], ['823', 31.94, 11.365], ['824', 65.8, 10.111], ['821', 127, 9.315]];
export const LINE = (() => { const n = CLOUD.length, x = CLOUD.map(c => Math.log10(c[1])), y = CLOUD.map(c => c[2]), mx = x.reduce((a, b) => a + b) / n, my = y.reduce((a, b) => a + b) / n, k = x.reduce((a, v, i) => a + (v - mx) * (y[i] - my), 0) / x.reduce((a, v) => a + (v - mx) ** 2, 0); return { slope: k, at: my - k * mx, spread: Math.sqrt(x.reduce((a, v, i) => a + (y[i] - my - k * (v - mx)) ** 2, 0) / n) }; })();
export const CASES = { hv842: 7, hv1365: 18, hv823: 22 };
const shape = f => { f = wrap(f, 1); return f < .28 ? -.5 + (1 - f / .28) : -.5 + (f - .28) / .72; };  // quick to brighten, slow to fade: our drawing of such a star, not her measurements
export const NIGHTS = Array.from({ length: 46 }, (_, i) => i * 4.137 + 2.9 * Math.sin(i * 12.9898) + 1.1 * Math.cos(i * 4.1414)).sort((a, b) => a - b);
export function pulse(v, which) {  // v: the period that is tried, as a share of the true one
  const [name, period, mag] = CLOUD[CASES[which]], tried = period * v, dots = NIGHTS.map(t => ({ t, f: wrap(t / tried, 1), y: shape(t / period) })).sort((a, b) => a.f - b.f); let walk = 0; dots.forEach((p, i) => { walk += Math.abs(p.y - dots[(i + 1) % dots.length].y); });
  return { name, period, mag, tried, dots, order: Math.max(0, Math.min(100, 100 * (1 - (walk - 2) / 13))), says: LINE.at + LINE.slope * Math.log10(tried) };
}

// ---- 10. What heat does to the lines in starlight. v: degrees kelvin. M. Saha's law and Boltzmann's, at one even pressure of electrons
export const PRESSURE = 10, K = 8.617333e-5;  // pascal; electronvolts for each degree
const saha = (T, gap, parts) => parts * 2 * .033297 * T ** 2.5 * Math.exp(-gap / K / T) / PRESSURE;  // how many have lost one more electron, for each that has not
export function heat(v) {
  const T = v, h = saha(T, 13.598, .5), two = 4 * Math.exp(-10.199 / K / T), H = two / (1 + two) / (1 + h);
  const c1 = saha(T, 6.113, 2.3 / 1.32), c2 = saha(T, 11.872, 1 / 2.3), Ca = 1 / (1 / c1 + 1 + c2);  // calcium that has lost exactly one electron, all but a few percent ready for its line at 393 nanometers
  const n1 = saha(T, 5.139, .5), Na = 1 / (1 + n1), i1 = saha(T, 24.587, 2), He = 9 / 1 * Math.exp(-20.964 / K / T) / (1 + i1), f1 = saha(T, 7.902, 42 / 27), Fe = 1 / (1 + f1); return { T, H, Ca, Na, He, Fe, times: Ca / H };
}
// The lines that the bench draws: element, nanometers, and how strong one gets when every atom is ready
export const LINES = [['H', 656.3, 'Hα'], ['H', 486.1, 'Hβ'], ['H', 434, 'Hγ'], ['H', 410.2, 'Hδ'], ['Ca', 396.8, 'H'], ['Ca', 393.4, 'K'], ['Na', 589.3, 'D'], ['Fe', 527, 'E'], ['Fe', 438.4, 'e'], ['He', 587.6, 'He'], ['He', 447.1, 'He']];
export const ABUND = { H: 1, He: .085, Ca: 2.2e-6, Na: 1.7e-6, Fe: 3.2e-5 };  // for each atom of hydrogen in the sun, today's values
export const strength = (h, el, of = ABUND) => { const x = h[el] * of[el] * 1e9 * (el === 'Ca' ? 30 : el === 'Na' ? 25 : el === 'Fe' ? .4 : 1); return x <= 0 ? 0 : Math.min(1, Math.log10(1 + x) / 4.6); };
