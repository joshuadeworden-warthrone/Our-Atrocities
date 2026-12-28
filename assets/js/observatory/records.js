// What a record of Sky Through Time asks of the sky, without any page: the moment, the place and the numbers. scripts/check_sky.mjs runs this too, so the numbers in the texts are tested against the same code that draws them.
import { moment, deltaT, yearOf } from './time.js';
import { sky, standing, apart, mul, horizon, poles, place, rad, TAU, wrap } from './frames.js';
import { bodies } from './bodies.js';
import { cover, moonShadow } from './events.js';
import { even } from './time.js';

export const MARKS = { crab: [83.633, 22.015], leonids: [153.8, 21.8], pegasi: [344.3666, 20.7688] };  // right ascension and declination of 2000, degrees: the Crab Nebula, and roughly where the Leonid meteors seem to come from; and the star 51 Pegasi
export const markAt = name => place(MARKS[name][0] * rad, MARKS[name][1] * rad);
export const AGES = [-2999, 3000];

export function stand(record, reading) {  // where one stands. "even": the earth as it would have turned without slowing, which is the same as standing farther east
  const p = reading.place || record.place, late = reading.even ? deltaT(yearOf(moment(...reading.at))) / 240 : 0; return { ...p, lon: p.lon + late };
}
export const key = reading => moment(...reading.at);
export function age(year, lat, lon) {  // the same hour of the turning stars, in spring, in any year, so that only the slow sway of the axis is left to see
  const d = moment(2000, 3, 20, 21, 30) - lon / 360, want = sky(d, lat, lon).lst, t = d + (year - 2000) * 365.2422; return t + (wrap(want - sky(t, lat, lon).lst + Math.PI) - Math.PI) / TAU * .99727;
}
export const moments = (record, reading) => { const p = stand(record, reading); return reading.run === 'ages' ? age(reading.at[0], p.lat, p.lon) : key(reading); };

// The numbers. star(name): the direction of a named star at an even moment
// The same number when the earth is turned a little more or less, as far as the clock of the century is unsure (seconds). Turning the earth is the same as standing farther east or west at the same even moment
const BY = [-1, -.5, 0, .5, 1], shifted = (p, seconds, k) => ({ ...p, lon: p.lon + k * seconds * 360.98565 / 86400 });
export function range(what, d, p, seconds, more) { const v = BY.map(k => measure(what, d, shifted(p, seconds, k), more)); return [Math.min(...v), Math.max(...v)]; }
export function depth(record, reading, seconds) {  // how much of the sun is covered at the deepest moment, within that doubt
  const [a, b] = reading.run, p = stand(record, reading), d = key(reading), v = BY.map(k => { const at = shifted(p, seconds, k), most = (from, to, step) => { let best = [-1, from]; for (let t = from; t <= to; t += step) { const c = measure('hidden', d + t / 1440, at); if (c > best[0]) best = [c, t]; } return best; }, t = most(a, b, 6)[1]; return most(t - 6, t + 6, .5)[0]; }); return [Math.min(...v), Math.max(...v)];
}
export function measure(what, d, p, { star, mark } = {}) {
  if (what === 'hidden') { const c = cover(d, p.lat, p.lon); return c.up > -.01 ? c.part : 0; }
  if (what === 'shadow') return moonShadow(d);
  const s = sky(d, p.lat, p.lon), all = bodies(s.tt, standing(s)), [kind, of] = what.split('_');
  if (kind === 'crossing') { const g = apart(all.sun.at, all.venus.at), R = all.sun.size, r = all.venus.size; return g > R + r ? 0 : g > R - r ? 1 : 2; }  // off the sun, on its edge, inside
  if (kind === 'far') return all[of].dist;  // in distances of the sun
  if (kind === 'width') { const g = apart(all.sun.at, all.moon.at), r = all.sun.size; return Math.max(0, Math.min(1, (r + all.moon.size - g) / 2 / r)); }  // how much of the sun's width is covered: the old forecasts counted in this way
  if (kind === 'pole') return apart(poles(even(d)).equator, star(of, s.tt)) / rad;
  const v = of === 'mark' ? markAt(mark) : of === 'star' ? star('Polaris', s.tt) : all[of].at;
  return kind === 'height' ? horizon(mul(s.turn, v)).alt : apart(v, markAt(mark)) / rad;
}
