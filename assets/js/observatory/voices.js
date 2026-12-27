// What a voice of The Sacred Sky asks of the sky, without any page: the moment, the place, the numbers and the lines. scripts/check_sky.mjs runs this too, so the numbers in the texts are tested against the code that draws them.
import { moment } from './time.js';
import { sky, standing, apart, mul, horizon, place, rad } from './frames.js';
import { bodies } from './bodies.js';

export const SPOTS = { coalsack: [192.9, -63] };  // right ascension and declination of 2000, degrees: the dark cloud beside the Southern Cross
export const when = (v, slide = 0) => moment(...v.at) - v.place.lon / 360 + (v.slide.unit === 'day' ? slide : slide / 1440);  // the hour is that of the sun at the place
export const spot = at => place(at[0] * rad, at[1] * rad);

// A star by its name, or by its letter and constellation: "Vega", "θ CrB"
export function find(names, text) {
  const [letter, con] = text.split(' '), s = names.find(n => n.name === text) || names.find(n => n.letter === letter && n.con === con); if (!s) throw new Error('No star called ' + text); return s;
}
export const lines = (names, v) => v.lines.map((l, k) => ({ id: 'line' + k, pairs: l.slice(1).flatMap((b, i) => [find(names, l[i]).i, find(names, b).i]) }));

// Where something is, on the axes of 2000. star(name, tt) gives a star
export const where = (what, all, tt, star) => Array.isArray(what) ? spot(what) : all[what] ? all[what].at : SPOTS[what] ? spot(SPOTS[what]) : star(what, tt);
export function measure(what, d, p, star) {
  const [kind, a, b] = what.split('_'); if (kind === 'low') { let least = 90; for (let k = 0; k < 288; k++) least = Math.min(least, measure('height_' + a, d + k / 288, p, star)); return least; }
  const s = sky(d, p.lat, p.lon), all = bodies(s.tt, standing(s)), at = x => where(x, all, s.tt, star);
  if (kind === 'lit') return all[a].lit * 100; if (kind === 'apart') return apart(at(a), at(b)) / rad;
  const h = horizon(mul(s.turn, at(a))); return kind === 'bearing' ? h.az : h.alt;
}
