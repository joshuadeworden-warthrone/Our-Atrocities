// What the Celestial Sanctuary works out, without any page: which star's light set out in a year, and when and where it can be seen. scripts/check_sky.mjs runs this too.
import { calendar, moment } from './time.js';
import { sky, standing, mul, horizon, rad } from './frames.js';
import { bodies } from './bodies.js';
import { star } from './catalog.js';

export const yearsAt = d => { const y = calendar(d).year, a = moment(y, 1, 1), b = moment(y + 1, 1, 1); return y + (d - a) / (b - a); };  // a moment as a year with a fraction
// A day someone gave: a whole day, a month, or only a year, which is then unsure by half a year
export const wanted = (year, month, day) => month ? { y: yearsAt(moment(year, month, day || 15, 12)), by: day ? 0 : .05 } : { y: year + .5, by: .5 };

// The stars that can answer: [{ i, name, letter, con, ly, mag, give, dec }], nearest first
export const answers = (set, names, sure) => { const by = new Map(names.map(n => [n.i, n])); return sure.map(([i, give]) => ({ ...by.get(i), give, dec: Math.asin(set.at[i * 3 + 2]) / rad })).filter(s => s.mag <= 4.6).sort((a, b) => a.ly - b.ly); };
const rises = (s, lat) => 90 - Math.abs(lat - s.dec) > 12;  // high enough to be seen from there

// The star whose light set out then and arrives now. kind: 'now', or 'near' when none fits and this is the closest, or 'later' when even the nearest star is too far and its light is on its way, or 'none' when that was too long ago
export function lightOf(list, want, now, lat) {
  const age = now - want.y, seen = list.filter(s => rises(s, lat)), all = seen.map(s => ({ s, off: Math.abs(s.ly - age), by: Math.max(s.give, .3) + want.by })); if (age < -want.by) return { kind: 'ahead' };
  const worth = x => x.off + x.s.give + x.s.mag * .8 + (x.s.name ? 0 : 3), fits = all.filter(x => x.off <= x.by).sort((a, b) => worth(a) - worth(b));  // near the year, sure, bright, and with a name
  if (fits.length) return { kind: 'now', star: fits[0].s, others: fits.slice(1, 5).map(x => x.s), age };
  if (age < seen[0].ly) { const s = seen.filter(s => s.ly < seen[0].ly + 6).sort((a, b) => a.mag - b.mag)[0]; return { kind: 'later', star: s, others: [], age, comes: want.y + s.ly }; }  // the brightest of the nearest
  if (age > list.at(-1).ly + list.at(-1).give) return { kind: 'none', age }; const s = all.sort((a, b) => a.off - b.off)[0].s; return { kind: 'near', star: s, others: [], age };
}

const height = (d, p, what) => { const s = sky(d, p.lat, p.lon), all = what === 'sun' && bodies(s.tt, standing(s)); return horizon(mul(s.turn, all ? all.sun.at : what(s.tt))); };
export const sunUp = (d, p) => height(d, p, 'sun').alt, stands = (d, p, set, i) => height(d, p, tt => star(set, i, tt));
// The night that is now, or the next one: from dusk (or from now) to dawn. Where the sun does not go down far enough, the hour around its lowest
export function night(d, p, dark = -12) {
  const step = 1 / 96, low = [1e9, d]; let from = null; for (let k = 0; k <= 160; k++) { const t = d + k * step, h = sunUp(t, p); if (h < low[0]) low.splice(0, 2, h, t); if (h < dark && from === null) from = t; if (h >= dark && from !== null) return [from, t]; if (from === null && k > 100) return [low[1] - 1 / 48, low[1] + 1 / 48]; } return [from, from + 1];
}
// When a star can be seen from a place: the hour of the coming night at which it stands highest, or the first night on which it stands high enough
export function showing(d, p, set, i) {
  let best = null; for (let k = 0; k < 366; k += k ? 7 : 1) { const [a, b] = night(d + k, p); let top = -90, at = a; for (let t = a; t <= b; t += 1 / 72) { const h = stands(t, p, set, i).alt; if (h > top) { top = h; at = t; } } if (top >= 15) return { d: at, days: k, alt: top }; if (!best || top > best.alt) best = { d: at, days: k, alt: top }; } return best;
}
