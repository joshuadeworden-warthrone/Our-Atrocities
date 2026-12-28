// What stands in the view right now, for the line of words that stays beside the sky, and how far the sky may be turned when the clock of a century is unsure.
import { rad, cross, dot } from './frames.js';
import { star } from './catalog.js';
import { unsure, yearOf } from './time.js';

const PLANETS = ['venus', 'jupiter', 'mars', 'saturn', 'mercury', 'uranus', 'neptune'];
export function inView(s, most) {  // the things a visitor would ask about first: sun, moon and planets, then the brightest stars, then the constellations nearest the middle
  const m = s.look.axes(), ground = s.layers.ground, edge = 24, at = v => { const u = s.seen(v); if (ground && u[2] < .01) return null; const p = s.look.project(u, m); return p && p[0] > edge && p[1] > edge && p[0] < s.w - edge && p[1] < s.h - edge ? Math.hypot(p[0] - s.w / 2, p[1] - s.h / 2) : null; };
  const clear = b => !s.layers.air || b.mag <= s.faint + 1.2, bodies = ['sun', 'moon', ...PLANETS].filter(n => { const b = s.all[n]; if (n !== 'sun' && !(n === 'moon' ? b.lit > .004 || s.eclipse : clear(b))) return false; if (PLANETS.indexOf(n) > 4 && s.look.fov > 10) return false; return at(b.at) !== null; }).map(id => ({ type: 'body', id }));
  const stars = s.data.names.filter(x => x.name && x.mag < Math.min(1.7, s.faint - .5)).map(x => ({ w: { type: 'star', id: x.i }, mag: x.mag, gap: at(star(s.data.set, x.i, s.sky.tt)) })).filter(x => x.gap !== null).sort((a, b) => a.mag - b.mag).map(x => x.w);
  const figs = s.faint > 2.5 && s.look.fov > 12 ? s.data.figs.filter(f => f.pairs.length > 11).map(f => ({ w: { type: 'figure', id: f.id }, gap: at(f.at), mag: Math.min(4, ...s.data.names.filter(x => x.con === f.id).map(x => x.mag)) })).filter(x => x.gap !== null).sort((a, b) => a.gap / s.h + a.mag * .3 - b.gap / s.h - b.mag * .3).map(x => x.w) : [];
  const room = Math.max(1, most - Math.min(bodies.length, most - 1)), k = Math.min(stars.length, Math.ceil(room / 2)); return [...bodies.slice(0, most - 1), ...stars.slice(0, k), ...figs.slice(0, room - k)].slice(0, most);
}

// The slowing of the earth is not known exactly for old dates. The sun, moon and stars keep their places among each other, but the whole sky may have been turned a little more or less around its pole.
export const turned = (d, by = 1) => by * unsure(yearOf(d)) * 360.98565 / 86400;  // degrees, one standard error
export function around(u, lat, deg) {  // a direction over a place (east, north, up), carried around the pole of the sky
  const k = [0, Math.cos(lat * rad), Math.sin(lat * rad)], a = -deg * rad, c = Math.cos(a), s = Math.sin(a), x = cross(k, u), n = dot(k, u) * (1 - c); return u.map((v, i) => v * c + x[i] * s + k[i] * n);
}
export function margin(d, lang) { const m = Math.round(unsure(yearOf(d)) / 60); return m < 60 ? `± ${m} min` : `± ${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`; }

export function covered(view, ...q) {  // where words of the page lie over the sky, so that no name is written under them
  const v = view.getBoundingClientRect(); return q.map(x => document.querySelector(x)).filter(e => e && e.offsetParent !== null).map(e => e.getBoundingClientRect()).filter(r => r.width).map(r => [r.left - v.left - 4, r.top - v.top - 4, r.width + 8, r.height + 8]);
}
