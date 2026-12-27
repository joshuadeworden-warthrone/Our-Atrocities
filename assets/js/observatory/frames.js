// From the fixed axes of the year 2000 to the sky over one place: the slow turn of the earth's axis, its small nod, the turning earth and the bending of light in the air.
// Matrices are nine numbers, row by row. Angles are radians unless a name says otherwise.
import { even } from './time.js';
import { ARC, LIGHT } from './orbits.js';

export const TAU = Math.PI * 2, rad = Math.PI / 180, wrap = (a, n = TAU) => (a % n + n) % n;
export const mul = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
export const back = (m, v) => [m[0] * v[0] + m[3] * v[1] + m[6] * v[2], m[1] * v[0] + m[4] * v[1] + m[7] * v[2], m[2] * v[0] + m[5] * v[1] + m[8] * v[2]];
export const both = (a, b) => { const o = []; for (let i = 0; i < 9; i++) { const r = i - i % 3, c = i % 3; o.push(a[r] * b[c] + a[r + 1] * b[c + 3] + a[r + 2] * b[c + 6]); } return o; };  // first b, then a
export const len = v => Math.hypot(v[0], v[1], v[2]), unit = v => { const n = len(v) || 1; return [v[0] / n, v[1] / n, v[2] / n]; }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const apart = (a, b) => Math.atan2(len(cross(a, b)), dot(a, b));  // the angle between two directions
export const place = (lon, lat) => [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)], where = v => ({ lon: wrap(Math.atan2(v[1], v[0])), lat: Math.atan2(v[2], Math.hypot(v[0], v[1])) });

// The precession of the axis over many thousand years: J. Vondrak, N. Capitaine, P. Wallace, Astronomy and Astrophysics 534, A22 (2011). A new pole star every few thousand years comes out of these lines.
const EQ = [[256.75, -819.940624, 75004.344875, 81491.287984, 1558.515853], [708.15, -8444.676815, 624.033993, 787.163481, 7774.939698], [274.2, 2600.009459, 1251.136893, 1251.296102, -2219.534038], [241.45, 2755.17563, -1102.212834, -1257.950837, -2523.969396], [2309, -167.659835, -2660.66498, -2966.79973, 247.850422], [492.2, 871.855056, 699.291817, 639.744522, -846.485643], [396.1, 44.769698, 153.16722, 131.600209, -1393.124055], [288.9, -512.313065, -950.865637, -445.040117, 368.526116], [231.1, -819.415595, 499.754645, 584.522874, 749.045012], [1610, -538.071099, -145.18821, -89.756563, 444.704518], [620, -189.793622, 558.116553, 524.42963, 235.934465], [157.87, -402.922932, -23.923029, -13.549067, 374.049623], [220.3, 179.516345, -165.405086, -210.157124, -171.33018], [1200, -9.814756, 9.344131, -44.919798, -22.899655]];
const EC = [[708.15, -5486.751211, -684.66156, 667.66673, -5523.863691], [2309, -17.127623, 2446.28388, -2354.886252, -549.74745], [1620, -617.517403, 399.671049, -428.152441, -310.998056], [492.2, 413.44294, -356.652376, 376.202861, 421.535876], [1183, 78.614193, -186.387003, 184.778874, -36.776172], [622, -180.732815, -316.800070, 335.321713, -145.278396], [882, -87.676083, 198.296701, -185.138669, -34.74445], [547, 46.140315, 101.135679, -120.97283, 22.885731]];
const sum = (rows, a, b, T) => { let x = a[0] + T * (a[1] + T * (a[2] + T * a[3])), y = b[0] + T * (b[1] + T * (b[2] + T * b[3])); for (const [p, c1, c2, s1, s2] of rows) { const w = TAU * T / p, c = Math.cos(w), s = Math.sin(w); x += c * c1 + s * s1; y += c * c2 + s * s2; } return [x * ARC, y * ARC]; };
const E0 = 84381.406 * ARC;
export function poles(tt) {  // where the poles of the equator and of the earth's orbit point
  const T = tt / 36525, [x, y] = sum(EQ, [5453.282155, .4252841, -.00037173, -1.52e-7], [-73750.93035, -.7675452, -.00018725, 2.31e-7], T), [p, q] = sum(EC, [5851.607687, -.1189, -.00028913, 1.01e-7], [-1600.8863, 1.1689818, -2e-7, -4.37e-7], T), w = Math.sqrt(1 - p * p - q * q);
  return { equator: [x, y, Math.sqrt(1 - x * x - y * y)], orbit: [p, -q * Math.cos(E0) - w * Math.sin(E0), -q * Math.sin(E0) + w * Math.cos(E0)] };
}
export function nod(tt) {  // the nod of the axis, up to 17 arcseconds, that James Bradley found: its four largest terms
  const T = tt / 36525, o = (125.04452 - 1934.136261 * T) * rad, l = (280.4665 + 36000.7698 * T) * rad, m = (218.3165 + 481267.8813 * T) * rad;
  return { lon: (-17.2 * Math.sin(o) - 1.32 * Math.sin(2 * l) - .23 * Math.sin(2 * m) + .21 * Math.sin(2 * o)) * ARC, tilt: (9.2 * Math.cos(o) + .57 * Math.cos(2 * l) + .1 * Math.cos(2 * m) - .09 * Math.cos(2 * o)) * ARC };
}
export function axes(tt) {  // the turn from the axes of 2000 to the equator and equinox of the day, and the tilt of the axis
  const { equator, orbit } = poles(tt), x = unit(cross(equator, orbit)), y = cross(equator, x), mean = [...x, ...y, ...equator], tilt = apart(equator, orbit), n = nod(tt);
  const e = tilt + n.tilt, c = Math.cos(tilt), s = Math.sin(tilt), C = Math.cos(e), S = Math.sin(e), a = Math.cos(n.lon), b = Math.sin(n.lon);
  return { turn: both([a, -b * c, -b * s, b * C, a * c * C + s * S, a * s * C - c * S, b * S, a * c * S - s * C, a * s * S + c * C], mean), mean, tilt: e, even: n.lon * C };
}
export function sidereal(d, tt = even(d), nodding = 0) {  // how far the earth has turned under the stars at Greenwich (IAU 2006)
  const T = tt / 36525; return wrap(TAU * (.779057273264 + .00273781191135448 * d + (d % 1)) + (.014506 + T * (4612.156534 + T * (1.3915817 + T * (-4.4e-7 + T * (-2.9956e-5 - T * 3.68e-8))))) * ARC + nodding);
}
export function sky(d, lat, lon) {  // everything that turns the stars at one moment (d, see time.js) over one place (degrees north and east)
  const tt = even(d), a = axes(tt), lst = wrap(sidereal(d, tt, a.even) + lon * rad), f = lat * rad, s = Math.sin(lst), c = Math.cos(lst), S = Math.sin(f), C = Math.cos(f);
  const local = [-s, c, 0, -S * c, -S * s, C, C * c, C * s, S];  // equator of the day -> x east, y north, z up
  return { d, tt, lat, lon, lst, tilt: a.tilt, date: a.turn, local, turn: both(local, a.turn) };
}
// The place itself moves the near moon by up to a degree. Radius of the earth 6378.137 km, flattened by 1/298.257.
export function standing(s) { const f = s.lat * rad, C = 1 / Math.sqrt(1 - .00669438 * Math.sin(f) ** 2), k = 6378.137 / 149597870.7, r = [C * Math.cos(f) * Math.cos(s.lst) * k, C * Math.cos(f) * Math.sin(s.lst) * k, C * .99330562 * Math.sin(f) * k]; return back(s.date, r); }
// Light seems to come a little from ahead, because the earth moves (Bradley again): up to 20 arcseconds. speed: AU a day
export const ahead = (v, speed) => { const n = len(v), u = unit([v[0] / n + speed[0] / LIGHT, v[1] / n + speed[1] / LIGHT, v[2] / n + speed[2] / LIGHT]); return [u[0] * n, u[1] * n, u[2] * n]; };
// Air lifts what stands near the horizon: Saemundsson 1986, for ordinary air at sea level. Degrees in, degrees out.
export const lift = alt => alt < -1.9 ? 0 : 1.02 / 60 / Math.tan((alt + 10.3 / (alt + 5.11)) * rad) * (alt < -1 ? (alt + 1.9) / .9 : 1);
export const horizon = v => { const l = len(v); return { az: wrap(Math.atan2(v[0], v[1])) / rad, alt: Math.asin(v[2] / l) / rad }; };
