// What a guided lesson asks of the sky, without any page: the moment and the place of a step, its numbers, and when it is done. scripts/check_sky.mjs solves every step with this file, so no lesson can ask for something that the sky does not show.
import { moment } from './time.js';
import { sky, standing, unit, wrap, rad, mul, horizon } from './frames.js';
import { bodies, BODIES } from './bodies.js';
import { cover } from './events.js';
import { measure as number } from './pairs.js';

const STARDAY = .99726957;  // the time in which the stars come round once, in days
export const start = step => (step.slide || step.hold)?.at ?? 0;
export function stand(lesson, step, v = start(step)) {  // hours are the sun's own at the place, so that noon is noon
  const p = { ...lesson.place }, unit_ = (step.slide || step.hold)?.unit, [y, m, d, h, i] = step.at || lesson.at; if (unit_ === 'lat') p.lat = v;
  return { place: p, d: moment(y, m, d, h, i) - p.lon / 360 + (unit_ === 'min' ? v / 1440 : unit_ === 'day' ? v : unit_ === 'starday' ? v * STARDAY : 0) };
}
export const where = (n, d, p) => { const s = sky(d, p.lat, p.lon); return bodies(s.tt, standing(s))[n].at; };
const along = (n, d, p) => { const v = unit(where(n, d, p)), e = 23.4393 * rad; return Math.atan2(v[1] * Math.cos(e) + v[2] * Math.sin(e), v[0]) / rad; };
export function measure(what, d, p, star) {
  const [kind, a] = what.split(':'); if (kind === 'hidden') { const c = cover(d, p.lat, p.lon); return c.up > -.01 ? c.part : 0; }
  if (kind === 'drift') return wrap(along(a, d + .5, p) - along(a, d - .5, p) + 180, 360) - 180;  // degrees a day along the sun's path; below zero is backward
  if (kind === 'az') { const s = sky(d, p.lat, p.lon); return horizon(mul(s.turn, BODIES.includes(a) ? bodies(s.tt, standing(s))[a].at : star(a, s.tt))).az; }
  return number(what, d, p, star);
}
// state: { v, picked (a name), answer (the number of an option) }
export function done(lesson, step, { v, picked, answer }, star) {
  const g = step.goal; if (g.pick) return g.pick.includes(picked); if ('ask' in g) return answer === g.ask; if ('slid' in g) return Math.abs(v - start(step)) >= g.slid;
  if (g.before !== undefined && v > g.before || g.after !== undefined && v < g.after) return false; const { d, place } = stand(lesson, step, v), x = measure(g.what, d, place, star);
  return g.min !== undefined ? x >= g.min : g.max !== undefined ? x <= g.max : Math.abs(x - g.is) <= g.by;
}
