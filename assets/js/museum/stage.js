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
  push: { long: 1.1, show: q => clamp(q * 1.5), grow: q => 1.06 - .06 * out(q) },
  arrive: { long: 1.5, show: q => soft(clamp(q * 1.7 - .5)), leave: q => 1 + .9 * q * q, grow: q => .94 + .06 * out(q) },  // a map goes on down to the place, and the place opens out of it
  lay: { long: 1.2, show: q => clamp(q * 2.2), rise: q => 7 * (1 - out(q)), leave: q => 1 - .04 * out(q) },                  // a page is laid on the table
  trace: { long: 1.4, show: q => soft(q), leave: q => 1 + .05 * q },                                                           // the picture sinks back and a drawing takes its place
  open: { long: 1.2, show: q => soft(clamp(q * 1.3)), grow: q => 1.05 - .05 * out(q) },                                        // from a drawing or a map back to the thing itself
  rebuild: { long: 2.4, show: () => 1, edge: q => soft(q) },                                                                    // a line passes over the ruin and leaves the reconstruction behind it, or the other way round
};
const soft = q => q * q * (3 - 2 * q), out = q => 1 - (1 - q) ** 3;
// Where a film names no turn, the two pictures decide it: what they are says how one leads to the other.
const sort = (shot, film) => shot.type === 'photo' ? film.pictures[shot.img].paper ? 'paper' : 'photo' : shot.type === 'footage' ? 'photo' : shot.type === 'diagram' ? 'drawing' : shot.type;
export function turnOf(shot, before, film) {
  if (shot.turn) return TURNS[shot.turn] || TURNS.cross; if (!before) return TURNS.cross;
  const a = sort(before, film), b = sort(shot, film); if (before.img && before.img === shot.img) return TURNS.cross;
  if (a === 'map' && b !== 'map') return TURNS.arrive; if (b === 'paper') return TURNS.lay; if (b === 'drawing') return TURNS.trace; if (a === 'drawing' || b === 'map') return TURNS.open; return TURNS.cross;
}
// The camera moves with a purpose: it rests on what it was brought to, travels, and rests again.
const ease = p => { const q = clamp((p - .06) / .8); return .12 * clamp(p) + .88 * q * q * q * (q * (6 * q - 15) + 10); };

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
    this.veil = Object.assign(document.createElement('div'), { className: 'mu-veil' }); this.wash = Object.assign(document.createElement('div'), { className: 'mu-veil is-wash' }); this.edge = Object.assign(document.createElement('div'), { className: 'mu-edge', hidden: true }); root.append(this.wash, this.veil, this.edge);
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
    let now = null, wash = 0, tint = '', edge = null; const film = this.ctx.film, turns = set.shots.map((s, n) => turnOf(s.shot, set.shots[n - 1]?.shot, film)), when = at => line.local(scene, at);
    set.shots.forEach((s, n) => {
      const start = line.local(scene, s.shot.at), next = set.shots[n + 1], end = next ? line.local(scene, next.shot.at) : scene.seconds, tail = next && !next.shot.cut && !still ? turns[n + 1].long : 0;
      const on = local >= start && local < end + tail || !next && local >= end; s.el.hidden = !on; if (!on) return s.view.rest?.();
      if (local < end || !next) now = s;
      const p = clamp((local - start) / (end + tail - start || 1));
      const turn = turns[n], q = n && !s.shot.cut && !still ? clamp((local - start) / turn.long) : 1;
      s.el.style.opacity = q < 1 ? turn.show(q) : 1; const go = tail && local > end ? clamp((local - end) / tail) : 0, big = go && turns[n + 1].leave ? turns[n + 1].leave(go) : q < 1 && turn.grow ? turn.grow(q) : 1, low = q < 1 && turn.rise ? turn.rise(q) : 0;
      s.el.style.transform = big !== 1 || low ? `translateY(${low.toFixed(2)}%) scale(${big.toFixed(4)})` : ''; const seen = turn.edge && q < 1 ? turn.edge(q) : null; s.el.style.clipPath = seen === null ? '' : `inset(0 ${(100 - seen * 100).toFixed(2)}% 0 0)`; if (seen !== null) edge = seen;
      if (turn.veil && q < 1) { wash = turn.veil(q); tint = turn.color; }
      s.view.render({ p: still ? .5 : ease(p), still, at: s.shot.still ? 99 : m.at, local, since: Math.max(0, local - start), when });
    });
    this.edge.hidden = edge === null; if (edge !== null) this.edge.style.left = (edge * 100).toFixed(2) + '%';
    this.wash.style.opacity = wash; if (tint) this.wash.style.background = tint;
    this.veil.style.opacity = playing && !still ? Math.max(clamp(1 - local / .9), clamp(1 - (scene.seconds - local) / .7)) : 0;
    this.now = now; return now;
  }
}
