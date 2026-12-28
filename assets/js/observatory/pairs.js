// What a pair of Two Skies asks of the sky, without any page: the two moments, where to look, and the numbers. scripts/check_sky.mjs runs this too, so the numbers in the texts are tested against the code that draws them.
import { moment_ } from './places.js';
import { sky, standing, apart, mul, horizon, poles, rad } from './frames.js';
import { bodies, BODIES } from './bodies.js';
import { passes } from './events.js';
import { even } from './time.js';

export const day = side => moment_(side.place, ...side.at);
const seen = (d, p) => { const s = sky(d, p.lat, p.lon); return { s, all: bodies(s.tt, standing(s)) }; };
// star(name, tt): the direction of a named star at an even moment
export function measure(what, d, p, star) {
  const [kind, a, b] = what.split(':'), pole = () => poles(even(d)).equator;
  if (kind === 'pole') return apart(pole(), star(a, even(d))) / rad;  // from the point around which the sky turns
  if (kind === 'top') return 90 - Math.abs(p.lat - (90 - apart(pole(), star(a, even(d))) / rad));  // the greatest height it ever has over this place, without the lift of the air
  if (kind === 'tilt') { const q = poles(even(d)); return apart(q.equator, q.orbit) / rad; }
  if (kind === 'rise') return passes(a, d - .3, p.lat, p.lon).riseAz;
  const { s, all } = seen(d, p), at = n => BODIES.includes(n) ? all[n].at : star(n, s.tt);
  if (kind === 'lit') return all[a].lit; if (kind === 'gap') return apart(at(a), at(b)) / rad * 60;
  if (kind === 'from') return apart(all.sun.at, at(a)) / rad; return horizon(mul(s.turn, at(a))).alt;
}
export const still = (d, stars, direction) => {  // the star that an eye would take for the pole star: the nearest one bright enough to find
  const p = poles(even(d)).equator; let best = null; for (const s of stars) if (s.name && s.mag < 4) { const gap = apart(p, direction(s.i, even(d))) / rad; if (!best || gap < best.gap) best = { name: s.name, gap }; } return best;
};
// A sky in an address, so that a pair can be sent to somebody: year,month,day,hour,minute,latitude,longitude
export const write = ({ at, place }) => [...at, +place.lat.toFixed(3), +place.lon.toFixed(3)].join(',');
export function read(text, places) {
  const v = (text || '').split(',').map(Number); if (v.length !== 7 || !v.every(Number.isFinite)) return null; const [y, m, d, h, i, lat, lon] = v;
  if (y < -2999 || y > 3000 || m < 1 || m > 12 || d < 1 || d > 31 || h < 0 || h > 23 || i < 0 || i > 59 || Math.abs(lat) > 90 || Math.abs(lon) > 180 || v.slice(0, 5).some(x => x % 1)) return null;
  const known = places.find(p => Math.abs(p.lat - lat) < .002 && Math.abs(p.lon - lon) < .002); return { at: [y, m, d, h, i], place: known || { en: `${lat}°, ${lon}°`, es: `${lat}°, ${lon}°`, lat, lon } };
}
