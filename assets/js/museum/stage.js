// The director. It is handed a moment and draws that moment: the same moment always gives the same picture, whether the film got there by playing, seeking or a link.
// Each scene lists its shots in data/museum/<exhibition>.json. A shot has a type, and each type is drawn by one function in SHOTS.
import { clamp } from './timeline.js';
import { photo } from './photo.js';
import { map } from './map.js';
import { diagram } from './diagrams.js';

const SHOTS = { photo, map, diagram, model };
const FADE = .9, ease = p => { p = clamp(p); return p * .4 + p * p * (3 - 2 * p) * .6; };

// A scene in three dimensions. The drawing named in `alt` stands in until it is ready, and for good where 3D is off, refused or too slow.
function model(shot, ctx) {
  const flat = diagram({ name: shot.alt }, ctx), el = document.createElement('div'); el.className = 'mu-model'; el.append(flat.el);
  let room = null, gone = false;
  const ready = flat.ready.then(async () => {
    if (ctx.flat()) return;
    try {
      const { build } = await import(`./${shot.name}.js`);
      const made = await build(ctx); if (gone) return made.dispose();
      made.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); made.canvas.remove(); flat.el.hidden = false; room = null; ctx.redraw(); });
      room = made; el.append(made.canvas); flat.el.hidden = true; ctx.redraw();
    } catch (e) { console.info('Museum: showing the drawing instead of the 3D scene.', e.message); }
  });
  return { el, ready, get solid() { return !!room; }, render(m) { room ? room.render(m) : flat.render(m); }, resize(w, h) { flat.resize?.(w, h); room?.resize(w, h); }, dispose() { gone = true; room?.dispose(); flat.dispose?.(); } };
}

export class Stage {
  constructor(root, ctx) {
    this.root = root; this.ctx = ctx; this.sets = new Map(); this.width = 0; this.made = 0; this.closed = 0;
    this.veil = Object.assign(document.createElement('div'), { className: 'mu-veil' }); root.append(this.veil);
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
        el.className = 'mu-shot is-' + shot.type; el.style.zIndex = n + 1; el.hidden = true; el.append(view.el); this.root.insertBefore(el, this.veil);
        view.resize?.(this.width, this.height); return { shot, view, el };
      }) };
      set.ready = Promise.all(set.shots.map(s => s.view.ready)); this.sets.set(scene.id, set); this.made++;
    }
    set.scene = scene; return set;
  }
  keep(scenes) {  // let go of every scene but these
    for (const [id, set] of this.sets) if (!scenes.some(s => s && s.id === id)) { for (const s of set.shots) { s.view.dispose?.(); s.el.remove(); } this.sets.delete(id); this.closed++; }
  }
  render(line, m, playing) {
    const { scene, local } = m, set = this.set(scene), still = this.ctx.still();
    for (const [id, other] of this.sets) if (id !== scene.id) for (const s of other.shots) s.el.hidden = true;
    let now = null;
    set.shots.forEach((s, n) => {
      const start = line.local(scene, s.shot.at), next = set.shots[n + 1], end = next ? line.local(scene, next.shot.at) : scene.seconds, tail = next && !next.shot.cut && !still ? FADE : 0;
      const on = local >= start && local < end + tail || !next && local >= end; s.el.hidden = !on; if (!on) return;
      if (local < end || !next) now = s;
      const p = clamp((local - start) / (end + tail - start || 1));
      s.el.style.opacity = n && !s.shot.cut && !still ? clamp((local - start) / FADE) : 1;
      s.view.render({ p: still ? .5 : ease(p), still, at: s.shot.still ? 99 : m.at, local });
    });
    this.veil.style.opacity = playing && !still ? Math.max(clamp(1 - local / .9), clamp(1 - (scene.seconds - local) / .7)) : 0;
    this.now = now; return now;
  }
}
