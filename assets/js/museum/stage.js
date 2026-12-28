// The director. It is handed a moment and draws that moment: the same moment always gives the same picture, whether the film got there by playing, seeking or a link.
// Each scene lists its shots in data/museum/<exhibition>.json. A shot has a type, and each type is drawn by one function in SHOTS.
import { clamp } from './timeline.js';
import { photo } from './photo.js';
import { map } from './map.js';
import { diagram } from './diagrams.js';
import { footage } from './footage.js';

const SHOTS = {
  photo, map, diagram, footage,
  model: (shot, ctx) => solid(shot, ctx, () => import(`./${shot.name}.js`)),
  sky: (shot, ctx) => solid(shot, { ...ctx, shot }, () => import('../observatory/shot.js')),  // the Observatory's sky, for films about it
};
// How one shot gives way to the next: the seconds it takes, and what the coming shot and a veil of color do meanwhile (q runs from 0 to 1).
//   cross  one picture through the other        dip    through black, for a change of place or time
//   light  through warm light, into a dawn      push   the new picture arrives with a short step forward
export const TURNS = {
  cross: { long: .9, show: q => q },
  dip: { long: 1.2, show: q => q < .5 ? 0 : 1, veil: q => 1 - Math.abs(q * 2 - 1), color: '#05070b' },
  light: { long: 1.6, show: q => clamp(q * 1.6 - .3), veil: q => .5 * Math.sin(Math.PI * clamp(q)), color: '#f0c884' },
  push: { long: 1.1, show: q => clamp(q * 1.5), grow: q => 1.06 - .06 * (1 - (1 - q) ** 3) },
};
const turnOf = shot => TURNS[shot.turn] || TURNS.cross;
const ease = p => { p = clamp(p); return p * .4 + p * p * (3 - 2 * p) * .6; };

// A scene in three dimensions. The drawing named in `alt` stands in until it is ready, and for good where 3D is off, refused or too slow.
function solid(shot, ctx, load) {
  const flat = diagram({ name: shot.alt }, ctx), el = document.createElement('div'); el.className = 'mu-model'; el.append(flat.el);
  let room = null, gone = false, width = 0, height = 0;
  const ready = flat.ready.then(async () => {
    if (ctx.flat()) return;
    try {
      const { build } = await load();
      const made = await build(ctx); if (gone) return made.dispose();
      made.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); made.canvas.remove(); flat.el.hidden = false; room = null; ctx.redraw(); });
      if (width) made.resize?.(width, height);  // the stage was measured while this was being built
      room = made; el.append(made.canvas); flat.el.hidden = true; ctx.redraw();
    } catch (e) { console.info('Museum: showing the drawing instead of the 3D scene.', e.message); }
  });
  return { el, ready, get solid() { return !!room; }, render(m) { room ? room.render(m) : flat.render(m); }, resize(w, h) { width = w; height = h; flat.resize?.(w, h); room?.resize?.(w, h); }, dispose() { gone = true; room?.dispose(); flat.dispose?.(); } };
}

export class Stage {
  constructor(root, ctx) {
    this.root = root; this.ctx = ctx; this.sets = new Map(); this.width = 0; this.made = 0; this.closed = 0;
    this.veil = Object.assign(document.createElement('div'), { className: 'mu-veil' }); this.wash = Object.assign(document.createElement('div'), { className: 'mu-veil is-wash' }); root.append(this.wash, this.veil);
    this.watch = new ResizeObserver(() => { this.measure(); ctx.redraw(); }); this.watch.observe(root); this.measure();
  }
  measure() {
    const w = this.root.clientWidth, h = this.root.clientHeight; if (!w || w === this.width && h === this.height) return;  // on a phone the opening is taller than the film
    this.width = w; this.height = h; this.root.style.setProperty('--k', 1600 / w);
    for (const set of this.sets.values()) for (const s of set.shots) s.view.resize?.(w, h);
  }
  set(scene) {  // build a scene's shots, unseen
    let set = this.sets.get(scene.id);
    if (!set) {
      set = { scene, shots: scene.data.shots.map((shot, n) => {
        const view = SHOTS[shot.type](shot, this.ctx), el = document.createElement('div');
        el.className = 'mu-shot is-' + shot.type; el.style.zIndex = n + 1; el.hidden = true; el.append(view.el); this.root.insertBefore(el, this.wash);
        view.resize?.(this.width, this.height); return { shot, view, el };
      }) };
      set.ready = Promise.all(set.shots.map(s => s.view.ready)); this.sets.set(scene.id, set); this.made++;
    }
    set.scene = scene; return set;
  }
  keep(scenes) {  // let go of every scene but these
    for (const [id, set] of this.sets) if (!scenes.some(s => s && s.id === id)) { for (const s of set.shots) { s.view.dispose?.(); s.el.remove(); } this.sets.delete(id); this.closed++; }
  }
  shot(line, m) {  // which shot belongs to a moment, without drawing it: for listening only
    const { scene, local } = m, list = scene.data.shots; let k = 0; while (k < list.length - 1 && local >= line.local(scene, list[k + 1].at)) k++; return { shot: list[k] };
  }
  render(line, m, playing) {
    const { scene, local } = m, set = this.set(scene), still = this.ctx.still();
    for (const [id, other] of this.sets) if (id !== scene.id) for (const s of other.shots) { s.el.hidden = true; s.view.rest?.(); }
    let now = null, wash = 0, tint = '';
    set.shots.forEach((s, n) => {
      const start = line.local(scene, s.shot.at), next = set.shots[n + 1], end = next ? line.local(scene, next.shot.at) : scene.seconds, tail = next && !next.shot.cut && !still ? turnOf(next.shot).long : 0;
      const on = local >= start && local < end + tail || !next && local >= end; s.el.hidden = !on; if (!on) return s.view.rest?.();
      if (local < end || !next) now = s;
      const p = clamp((local - start) / (end + tail - start || 1));
      const turn = turnOf(s.shot), q = n && !s.shot.cut && !still ? clamp((local - start) / turn.long) : 1;
      s.el.style.opacity = q < 1 ? turn.show(q) : 1; s.el.style.transform = turn.grow && q < 1 ? `scale(${turn.grow(q).toFixed(4)})` : '';
      if (turn.veil && q < 1) { wash = turn.veil(q); tint = turn.color; }
      s.view.render({ p: still ? .5 : ease(p), still, at: s.shot.still ? 99 : m.at, local, since: Math.max(0, local - start) });
    });
    this.wash.style.opacity = wash; if (tint) this.wash.style.background = tint;
    this.veil.style.opacity = playing && !still ? Math.max(clamp(1 - local / .9), clamp(1 - (scene.seconds - local) / .7)) : 0;
    this.now = now; return now;
  }
}
