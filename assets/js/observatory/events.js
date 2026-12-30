// When things rise, set, turn full or go dark. Every answer is found by looking for the moment in the same positions that draw the sky.
import { sky, standing, mul, apart, rad, horizon, wrap, ahead } from './frames.js';
import { fromEarth, speed, AU } from './orbits.js';
import { RADIUS } from './bodies.js';
import { even } from './time.js';

const height = (what, d, lat, lon) => { const s = sky(d, lat, lon), v = typeof what === 'string' ? fromEarth(what, s.tt).map((x, i) => x - standing(s)[i]) : what; return horizon(mul(s.turn, v)); };
const zero = (f, a, b, n = 22) => { let x = f(a); for (let i = 0; i < n; i++) { const m = (a + b) / 2, y = f(m); if (y > 0 === x > 0) { a = m; x = y; } else b = m; } return (a + b) / 2; };
const least = (f, a, b, n = 40) => { const g = .381966; let c = a + g * (b - a), e = b - g * (b - a), C = f(c), E = f(e); for (let i = 0; i < n; i++) if (C < E) { b = e; e = c; E = C; c = a + g * (b - a); C = f(c); } else { a = c; c = e; C = E; e = b - g * (b - a); E = f(e); } return (a + b) / 2; };

// Rising, highest and setting within the day after d. what: a name (sun, moon, a planet) or a direction on the axes of 2000. The upper edge of the sun and moon counts, and air lifts everything by about half a degree.
export function passes(what, d, lat, lon, edge = what === 'sun' || what === 'moon' ? -.8333 : -.5667) {
  const N = 48, h = t => height(what, t, lat, lon).alt - edge, a = Array.from({ length: N + 1 }, (_, i) => h(d + i / N)), out = { rise: null, set: null, top: null, up: a[0] > 0 };
  for (let i = 0; i < N; i++) { const p = d + i / N, q = d + (i + 1) / N; if (a[i] <= 0 && a[i + 1] > 0 && out.rise === null) out.rise = zero(h, p, q); if (a[i] > 0 && a[i + 1] <= 0 && out.set === null) out.set = zero(h, p, q); if (i && a[i] >= a[i - 1] && a[i] > a[i + 1] && out.top === null) out.top = least(t => -h(t), d + (i - 1) / N, q); }
  if (out.top !== null) { const t = height(what, out.top, lat, lon); out.topAlt = t.alt; out.topAz = t.az; } for (const k of ['rise', 'set']) if (out[k] !== null) out[k + 'Az'] = height(what, out[k], lat, lon).az;
  out.always = a.every(x => x > 0); out.never = a.every(x => x <= 0); return out;
}
// How far the moon is ahead of the sun along the ecliptic, 0 to 360
export function lead(d) { const s = sky(d, 0, 0), e = [1, 0, 0, 0, Math.cos(s.tilt), Math.sin(s.tilt), 0, -Math.sin(s.tilt), Math.cos(s.tilt)], way = speed(s.tt), l = n => { const v = mul(e, mul(s.date, ahead(fromEarth(n, s.tt), way))); return Math.atan2(v[1], v[0]) / rad; }; return wrap(l('moon') - l('sun'), 360); }
export function phase(d, goal, way = 1) {  // the next (or last) moment at which the moon is that far ahead: 0 new, 90 first quarter, 180 full, 270 last quarter
  let t = d + (way > 0 ? wrap(goal - lead(d), 360) : -wrap(lead(d) - goal, 360)) / 360 * 29.530589;
  for (let i = 0; i < 7; i++) t += (wrap(goal - lead(t) + 180, 360) - 180) / 360 * 29.530589;
  return way > 0 ? t > d + 1e-4 ? t : phase(d + 2, goal, 1) : t < d - 1e-4 ? t : phase(d - 2, goal, -1);
}
// Eclipses of the moon are the same for everyone who can see it. k: 1 the earth's axis of shadow, measured from the middle of the earth
function dark(d) { const tt = even(d), way = speed(tt), m = ahead(fromEarth('moon', tt), way), s = ahead(fromEarth('sun', tt), way), M = Math.hypot(...m), S = Math.hypot(...s), pm = 6378.137 / AU / M, ps = 6378.137 / AU / S, sr = RADIUS.sun / AU / S; return { gap: apart(m, s.map(v => -v)), moon: RADIUS.moon / AU / M, in: 1.01 * pm + ps - sr, out: 1.01 * pm + ps + sr }; }
export const moonShadow = d => { const k = dark(d); return Math.max(0, Math.min(1, (k.in + k.moon - k.gap) / (2 * k.moon))); };  // how much of the moon's width stands in the full shadow, 0 to 1
export function moonEclipse(d, way = 1) {
  for (let i = 0, t = d; i < 60; i++) {
    t = phase(t, 180, way); const top = least(x => dark(x).gap, t - .15, t + .15), k = dark(top), big = (k.in + k.moon - k.gap) / (2 * k.moon);
    if (big > 0 && (way > 0 ? top > d : top < d)) { const edge = f => { const g = x => f(dark(x)) - dark(x).gap; return g(top) > 0 ? [zero(g, top - .2, top), zero(g, top, top + .2)] : null; }; return { kind: big >= 1 ? 'total' : 'partial', top, big, part: edge(x => x.in + x.moon), full: big >= 1 ? edge(x => x.in - x.moon) : null }; }
    t += way * 2;
  } return null;
}
export function cover(d, lat, lon) {  // how much of the sun the moon hides at a place, 0 to 1, and how far apart they stand
  const s = sky(d, lat, lon), here = standing(s), m = fromEarth('moon', s.tt).map((v, i) => v - here[i]), u = fromEarth('sun', s.tt).map((v, i) => v - here[i]); return hidden(apart(m, u), Math.asin(RADIUS.sun / AU / Math.hypot(...u)), Math.asin(RADIUS.moon / AU / Math.hypot(...m)), mul(s.turn, u)[2]);
}
export function hidden(gap, R, r, up = 1) {
  let part = 0; if (gap <= Math.abs(R - r)) part = r >= R ? 1 : r * r / R / R; else if (gap < R + r) { const a = Math.acos((gap * gap + R * R - r * r) / (2 * gap * R)), b = Math.acos((gap * gap + r * r - R * R) / (2 * gap * r)); part = (a - Math.sin(2 * a) / 2) / Math.PI + (b - Math.sin(2 * b) / 2) * r * r / R / R / Math.PI; }
  return { part, gap, R, r, up, wide: (R + r - gap) / (2 * R), total: r > R && gap < r - R, ring: r < R && gap < R - r };
}
export function sunEclipse(d, lat, lon, way = 1, years = 60) {  // the next one that can be seen from this place
  for (let t = d; Math.abs(t - d) < years * 365.25;) {
    t = phase(t, 0, way); const near = least(x => cover(x, lat, lon).gap, t - .2, t + .2), k = cover(near, lat, lon);
    if (k.part > .005 && (way > 0 ? near > d : near < d)) {
      const touch = f => { const g = x => f(cover(x, lat, lon)); return g(near) > 0 ? [zero(g, near - .12, near), zero(g, near, near + .12)] : null; }, part = touch(x => x.R + x.r - x.gap), up = x => cover(x, lat, lon).up > -.0145;
      if (up(near) || up(part[0]) || up(part[1])) return { kind: k.total ? 'total' : k.ring ? 'ring' : 'partial', top: near, big: k.wide, part, full: k.total ? touch(x => x.r - x.R - x.gap) : k.ring ? touch(x => x.R - x.r - x.gap) : null, up: up(near) };
    }
    t += way * 2;
  } return null;
}
