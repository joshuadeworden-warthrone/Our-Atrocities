// One sky: a moment, a place and a direction of view, put together and handed to a painter (gl.js with a graphics card, flat.js without). The Living Sky and the films both use it.
import { sky, standing, mul, unit, ahead, lift, rad, apart, poles, cross, len, dot, place } from './frames.js';
import { load as orbits, speed, PLANETS } from './orbits.js';
import { bodies, BODIES } from './bodies.js';
import { hidden } from './events.js';
import { unpack, figures, star } from './catalog.js';
import { Look, faintest } from './look.js';
import { labels } from './labels.js';
import { follow } from './loading.js';

const VERSION = new URL(import.meta.url).search, DARK = [[-90, 6.5], [-18, 6.5], [-14, 5.9], [-11, 4.7], [-8, 2.9], [-6, 1.4], [-3, -1.2], [0, -3], [6, -4.4], [90, -4.6]];
const between = (t, x) => { for (let i = 1; i < t.length; i++) if (x <= t[i][0]) { const [a, p] = t[i - 1], [b, q] = t[i]; return p + (q - p) * (x - a) / (b - a); } return t.at(-1)[1]; };
let shared = null;
const fetched = (base, file, as) => follow(fetch(base + file + VERSION).then(r => { if (!r.ok) throw new Error(file + ' ' + r.status); return r[as](); }));
export const catalog = base => shared ||= Promise.all([fetched(base, 'data/observatory/orbits.json', 'json'), fetched(base, 'data/observatory/stars-1.bin', 'arrayBuffer'), fetched(base, 'data/observatory/stars.json', 'json')]).then(([o, s, n]) => {
  orbits(o); const set = unpack(s), figs = figures(n, set), names = n.names.map(([i, name, letter, con, ly, hip]) => ({ i, name, letter, con, ly, hip, mag: set.mag[i] })); return { set, figs, names, byStar: new Map(names.map(x => [x.i, x])) };
}).catch(e => { shared = null; throw e; });

export class Scene {
  constructor(el, { base = '', light = false, flat = false, lang = 'en', redraw = () => {}, own = {} } = {}) {
    Object.assign(this, { el, base, light, lang, redraw, wantFlat: flat }); this.look = new Look(); this.look.widest = 130;
    this.layers = { figures: true, names: true, way: true, ground: true, air: true, grid: false, equator: false, ecliptic: false, kinds: false, doubt: false, ...own }; this.picked = null; this.at = { d: 0, lat: 40, lon: 0 };
    this.canvas = document.createElement('canvas'); this.top = document.createElement('canvas'); this.canvas.className = 'ob-sky'; this.top.className = 'ob-names'; for (const c of [this.canvas, this.top]) c.setAttribute('aria-hidden', 'true'); el.append(this.canvas, this.top); this.pen = this.top.getContext('2d');
  }
  async open() {
    this.data = await catalog(this.base); await this.paintWith(this.wantFlat); this.shapes(); this.set(this.at); return this;
  }
  async paintWith(flat) {
    this.painter?.dispose(); if (this.painter) { const c = this.canvas.cloneNode(); this.canvas.replaceWith(c); this.canvas = c; } this.painter = null; this.flat = flat;
    if (!flat) try { const { Painter } = await import('./gl.js'); this.painter = new Painter(this.canvas, { base: this.base, light: this.light, redraw: this.redraw }); this.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; this.onlost?.(); }); this.canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.painter.revive(); this.redraw(); this.onback?.(); }); }
    catch (e) { console.info('Observatory: drawing the sky without the graphics card.', e.message); this.flat = true; const c = this.canvas.cloneNode(); this.canvas.replaceWith(c); this.canvas = c; }
    if (!this.painter) { const { Paper } = await import('./flat.js'); this.painter = new Paper(this.canvas); }
    this.painter.addStars(this.data.set); if (this.deep) this.painter.addStars(this.deep); if (this.w) this.size(this.w, this.h); this.shapes(); this.built = null; if (this.sky) this.axes();
  }
  size(w, h) { this.w = w; this.h = h; const px = Math.min(devicePixelRatio || 1, this.light ? 1.5 : 2) * (this.sharp || 1), P = Math.min(devicePixelRatio || 1, 2); this.look.size(w, h); this.painter?.size(w, h, px); if (this.top.width !== Math.round(w * P) || this.top.height !== Math.round(h * P)) { this.top.width = Math.round(w * P); this.top.height = Math.round(h * P); } this.dpr = P; }
  shapes() {  // lines that stand still among the stars
    const { set } = this.data, list = []; for (const f of this.drawn || this.data.figs) { const mine = this.drawn || this.picked?.type === 'figure' && this.picked.id === f.id, c = mine ? [.95, .76, .44, .95] : [.42, .56, .74, .42]; for (let i = 0; i < f.pairs.length; i += 2) { const a = star(set, f.pairs[i], this.sky?.tt || 0), b = star(set, f.pairs[i + 1], this.sky?.tt || 0), n = 1 - Math.min(.3, .35 * rad / Math.max(.01, apart(a, b))); list.push([a.map((v, k) => v * n + b[k] * (1 - n)), b.map((v, k) => v * n + a[k] * (1 - n)), c]); } }
    this.painter.setLines('figures', list);
    const arc = (f, a, b, step, c, out) => { for (let x = a; x < b; x += step) out.push([f(x), f(Math.min(b, x + step)), c]); return out; }, grid = (c, main) => { const o = []; for (let l = 0; l < 360; l += 15) arc(b => place(l * rad, b * rad), -80, 80, 4, l % 90 ? c : main, o); for (let b = -75; b <= 75; b += 15) arc(l => place(l * rad, b * rad), 0, 360, 4, b ? c : main, o); return o; };
    this.painter.setLines('grid', grid([.55, .47, .34, .3], [.72, .6, .4, .5]), true); this.painter.setLines('equator', grid([.32, .5, .56, .3], [.42, .68, .74, .55]));
  }
  axes() {  // lines that follow the slow turn of the earth's axis
    const { orbit, equator } = poles(this.sky.tt), x = unit(cross(equator, orbit)), y = cross(orbit, x), o = [], at = l => x.map((v, i) => v * Math.cos(l * rad) + y[i] * Math.sin(l * rad)); for (let l = 0; l < 360; l += 3) o.push([at(l), at(l + 3), [.86, .68, .36, .6]]);
    this.painter.setLines('ecliptic', o); this.built = this.sky.tt;
  }
  set({ d, lat = this.at.lat, lon = this.at.lon }) {
    if (this.sky && this.at.d === d && this.at.lat === lat && this.at.lon === lon) return; this.at = { d, lat, lon }; this.sky = sky(d, lat, lon); const tt = this.sky.tt; this.all = bodies(tt, standing(this.sky)); this.moving = speed(tt); this.speed = this.moving.map(v => v / 173.1446);
    if (this.built === null || this.built === undefined || Math.abs(this.built - tt) > 3650) this.axes(); if (Math.abs((this.shaped || 0) - tt) > 36500) { this.shapes(); this.shaped = tt; }
    const s = this.all.sun, m = this.all.moon, up = mul(this.sky.turn, unit(s.at))[2], h = hidden(apart(s.at, m.at), s.size, m.size, up); this.eclipse = up > -.02 ? h.part : 0; this.totality = h.total && up > -.02;
    this.sunAlt = Math.asin(up) / rad; this.moonAlt = Math.asin(mul(this.sky.turn, unit(m.at))[2]) / rad;
  }
  seen = v => {  // a direction on the axes of 2000, as it is seen from here
    const u = unit(mul(this.sky.turn, ahead(v, this.moving))); if (!this.layers.air) return u; const a = Math.asin(Math.max(-1, Math.min(1, u[2]))) / rad; if (a < -1.9 || a > 60) return u;
    const b = (a + lift(a)) * rad, c = Math.hypot(u[0], u[1]) || 1e-9; return [u[0] / c * Math.cos(b), u[1] / c * Math.cos(b), Math.sin(b)];
  };
  get faint() {  // the faintest star the eye would see through this sky
    if (!this.layers.air) return 6.5; let f = between(DARK, this.sunAlt); if (this.eclipse > .97) f = Math.max(f, this.totality ? 1.6 : -3 + (this.eclipse - .97) * 90);
    return this.moonAlt > 0 ? Math.min(f, 6.5 - 1.9 * this.all.moon.lit ** 2 * this.redMoon * Math.min(1, this.moonAlt / 12)) : f;
  }
  get redMoon() { const m = this.all.moon, s = this.all.sun, off = Math.PI - apart(m.at, s.at), umbra = .0125; return off > .02 ? 1 : Math.max(.02, Math.min(1, (off - umbra + m.size) / (2 * m.size))); }  // the full moon gives no light while the earth's shadow covers it
  spot(what) {  // where a thing is, on the axes of 2000
    if (!what) return null; if (what.type === 'body') return this.all[what.id].at; if (what.type === 'star') return star(this.data.set, what.id, this.sky.tt); if (what.type === 'deep') return star(this.deep, what.id, this.sky.tt); if (what.type === 'figure') return this.data.figs.find(f => f.id === what.id).at; return what.at || null;
  }
  render(time = 0) {
    if (!this.painter || !this.w) return; const { look } = this; look.clean(); if (look.fov < 26 && !this.deep && !this.asked && !this.light && !this.flat) { this.asked = true; fetched(this.base, 'data/observatory/stars-2.bin', 'arrayBuffer').then(b => { this.deep = unpack(b); this.painter.addStars(this.deep); this.redraw(); }).catch(() => {}); }
    const cover = this.eclipse > 0 ? this.totality ? .008 : Math.max(.03, Math.sqrt(1 - this.eclipse)) : 1;  // the eye opens as the light goes, so a sun that is nine tenths covered still gives a dim day, not a night
    this.painter.draw({ look, sky: this.sky, all: this.all, seen: this.seen, speed: this.speed, moving: this.moving, layers: this.layers, time, cover, faint: this.faint, moonDim: this.redMoon, grow: this.grow });
    labels(this);
  }
  pick(x, y, touch) {  // what stands at a point on the screen
    const m = this.look.axes(), r = touch ? 30 : 18, hide = this.layers.ground, best = { gap: 1e9, what: null }; const at = (v, what, reach, pull) => { const s = this.seen(v); if (hide && s[2] < -.012) return; const p = this.look.project(s, m); if (!p) return; const g = Math.hypot(p[0] - x, p[1] - y); if (g < reach && g - pull < best.gap) { best.gap = g - pull; best.what = what; } };
    for (const n of BODIES) { const b = this.all[n]; at(b.at, { type: 'body', id: n }, Math.max(r, b.size * this.look.scale + 6), 14); }
    const lim = this.faint + faintest(this.look.fov) - 6.5; for (const [set, type] of [[this.data.set, 'star'], [this.deep, 'deep']]) if (set) for (let i = 0; i < set.n && set.mag[i] < lim; i++) at(star(set, i, this.sky.tt), { type, id: i }, r, 9 - 1.6 * set.mag[i]);
    if (!best.what && this.layers.figures && this.layers.names) for (const f of this.data.figs) at(f.at, { type: 'figure', id: f.id }, 34, 0);
    return best.what;
  }
  dispose() { this.painter?.dispose(); this.canvas.remove(); this.top.remove(); }
}
export { BODIES, PLANETS, dot, len };
