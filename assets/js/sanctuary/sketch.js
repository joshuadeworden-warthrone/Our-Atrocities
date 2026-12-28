// The visitor's own altar as a drawing, for the version without 3D: cut-out pictures of the same models, each where the visitor put it. Fetched only without 3D.
// It repeats what the list on the panel says, for the eyes and for a finger or a mouse. Everything here can also be done in the list, so the drawing is no stop for the keyboard.
import { TYPES, TABLE, under, top } from './state.js';
import { lang } from './words.js';

const say = (en, es) => lang === 'es' ? es : en;
export const UP = 24 * Math.PI / 180, PX = 640;  // How far above the altar one looks, and how many dots of a cut-out make a meter
const DOES = ['light', 'fill', 'open', 'cover'];  // What looks different when it is on
export const name = o => { const T = TYPES[o.type]; return [o.type, T.of && o.of, T.colors && o.color, T.finish && T.finish.indexOf(o.finish) > 0 && o.finish, T.holds && o.holds !== T.holds[0] && o.holds, DOES.includes(T.does) && o.on && 'on'].filter(Boolean).join('-'); };
export function cuts() {  // Every way a thing can look, for scripts/draw_sanctuary_things.mjs --cut
  const out = []; for (const [type, T] of Object.entries(TYPES)) for (const of of T.of || [undefined]) for (const color of T.colors || [undefined]) for (const finish of T.finish || [undefined]) for (const holds of T.holds || [undefined]) for (const on of DOES.includes(T.does) ? [false, true] : [false]) {
    const o = { type, on, ...(of && { of }), ...(color && { color }), ...(finish && T.finish.indexOf(finish) > 0 && { finish }), ...(holds && { holds }), ...(T.text && { text: '' }) }; out.push({ key: name(o), o }); }
  return out;
}

const WIDE = 2.1, TALL = .5, FACE = .24, DEEP = Math.sin(UP), RISE = Math.cos(UP), HIGH = TALL + TABLE.d * DEEP + FACE;  // In meters: how much the drawing shows, above, on and below the altar's top
const CLOTH = { red: ['#5e1117', '#b48a4a'], black: ['#1b191d', '#a98a55'], ivory: ['#cfc3a9', '#8a6a35'], blue: ['#1a2852', '#a98a55'], green: ['#1f3a28', '#a98a55'] }, TOP = { own: ['#75685b', '#4b4138'], marble: ['#d5d0c6', '#a29b8e'], slate: ['#454a50', '#2c3035'], oak: ['#a27a4c', '#6e4f2e'], walnut: ['#5d3c28', '#3a2417'] };
const PAPER = { name: [.2, .1, .6, .71, '#2b1d12'], plaque: [.21, .09, .58, .72, '#24170b'], frame: [.21, .08, .58, .775, '#2b1d12'] };  // Where words and a photograph go, as parts of the cut-out
const left = x => (x + WIDE / 2) / WIDE * 100, down = z => (TALL + (z + TABLE.d / 2) * DEEP) / HIGH * 100;
let sizes = null, coming = null; const load = () => coming ??= fetch('assets/sanctuary/cut/cut.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(j => { sizes = j; }).catch(() => { coming = null; });

export function sketch(ui) {
  const { el, bench, find } = ui, S = ui.state, box = el('div', { class: 'k-altar', role: 'img' }), made = new Map(); let hold = null, told = '';
  box.style.aspectRatio = `${WIDE} / ${HIGH}`;
  const table = el('div', { class: 'k-table' }), face = el('div', { class: 'k-face' }), run = el('div', { class: 'k-cloth' }), fall = el('div', { class: 'k-fall' }); box.append(table, face, run, fall);
  const put = (e, x0, y0, x1, y1) => Object.assign(e.style, { left: `${x0}%`, top: `${y0}%`, width: `${x1 - x0}%`, height: `${y1 - y0}%` });
  const back = down(-TABLE.d / 2), front = down(TABLE.d / 2); put(table, left(-TABLE.w / 2), back, left(TABLE.w / 2), front); put(face, left(-TABLE.w / 2), front, left(TABLE.w / 2), 100); put(run, left(-.71), back, left(.71), front); put(fall, left(-.71), front, left(.71), front + (100 - front) * .82);
  function place(o) {
    const key = name(o), at = sizes[key] || sizes[o.type]; let e = made.get(o.id); if (!at) return;
    if (!e) { e = el('div', { class: 'k-thing', 'data-cut': o.id }, el('img', { alt: '', draggable: false }), el('span')); made.set(o.id, e); box.append(e); }
    const img = e.firstChild, src = `assets/sanctuary/cut/${sizes[key] ? key : o.type}.webp`; if (img.getAttribute('src') !== src) img.src = src;
    const base = under(S().things, o), k = (o.size || 1) / PX, lift = base ? top(base) * RISE : 0; Object.assign(e.style, { left: `${left(o.x - at[2] * k)}%`, top: `${down(o.z) - (at[3] * k + lift) / HIGH * 100}%`, width: `${at[0] * k / WIDE * 100}%`, zIndex: Math.round(((base ? Math.max(o.z, base.z + .001) : o.z) + 1) * 1000) + (base ? 1 : 0) });
    const on = ui.chosen() === o.id; e.classList.toggle('is-on', on); e.classList.toggle('is-lit', o.on && TYPES[o.type].does === 'light'); e.classList.toggle('is-loose', ui.loose(o));
    const p = PAPER[o.type], w = e.lastChild; w.hidden = !p || !(o.text || o.photo);
    if (!w.hidden) { Object.assign(w.style, { left: `${p[0] * 100}%`, top: `${p[1] * 100}%`, width: `${p[2] * 100}%`, height: `${p[3] * 100}%`, color: p[4], backgroundImage: o.photo ? `url("${o.photo}")` : '' }); w.textContent = o.photo ? '' : o.text; const wide = at[0] * k / WIDE * 100 * p[2], word = Math.max(4, ...o.text.split(/\s+/).map(x => x.length)); w.style.fontSize = `${Math.min(1.7, wide / word / .64, wide / Math.sqrt(o.text.length + 1) * 1.2).toFixed(2)}cqw`; }
  }
  function paint() {
    if (!sizes) { load().then(() => { if (sizes) paint(); }); return box; }
    const all = S().things, here = new Set(all.map(o => o.id)); for (const [id, e] of made) if (!here.has(id)) { e.remove(); made.delete(id); }
    const c = CLOTH[S().cloth], s = TOP[S().surface] || TOP.own; run.hidden = fall.hidden = !c; if (c) for (const e of [run, fall]) { e.style.setProperty('--c', c[0]); e.style.setProperty('--hem', c[1]); } table.style.setProperty('--c', s[0]); face.style.setProperty('--c', s[1]);
    all.forEach(place); box.classList.toggle('is-lit', all.some(o => o.on && TYPES[o.type].does === 'light' && o.type !== 'incense'));
    const now = `${say('A drawing of your altar', 'Un dibujo de tu altar')}. ${all.length ? all.map(o => `${ui.called(o)}, ${ui.told(o)}`).join('. ') : say('Nothing is on it.', 'No hay nada en él.')}`; if (now !== told) box.setAttribute('aria-label', told = now);
    return box;
  }

  /* ---------- A finger or a mouse ---------- */
  const spot = e => { const r = box.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width - .5) * WIDE, z: ((e.clientY - r.top) / r.height * HIGH - TALL) / DEEP - TABLE.d / 2 }; };
  function under2(e) {  // The thing in front at this place, or else the nearest one within a finger's width
    let best = null; for (const [id, d] of made) { const r = d.getBoundingClientRect(), dx = Math.max(r.left - e.clientX, 0, e.clientX - r.right), dy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom), far = Math.hypot(dx, dy), z = +d.style.zIndex; if (far > 22) continue; if (!best || far < best.far || far === best.far && z > best.z) best = { id, far, z }; }
    return best && find(best.id);
  }
  box.addEventListener('pointerdown', e => { if (e.button || hold) return; const o = under2(e), p = spot(e); hold = { by: e.pointerId, id: o?.id, x: e.clientX, y: e.clientY, dx: o ? o.x - p.x : 0, dz: o ? o.z - p.z : 0, ...(o && ui.loose(o) && { was: bench.snap() }) }; if (hold.was) box.setPointerCapture(e.pointerId); });
  box.addEventListener('pointermove', e => {
    if (hold?.by !== e.pointerId) return; if (!hold.moved && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) < 7) return; hold.moved = true;
    const o = hold.was && find(hold.id); if (o) { const p = spot(e); bench.drag(o, p.x + hold.dx, p.z + hold.dz); box.classList.add('is-moving'); S().things.forEach(place); }
  });
  const lift = e => { if (hold?.by !== e.pointerId) return; const h = hold; hold = null; box.classList.remove('is-moving'); if (h.moved) { if (h.was && find(h.id)) ui.down(h); return; } if (e.type === 'pointercancel') return; ui.tap(h.id && find(h.id), e); };
  box.addEventListener('pointerup', lift); box.addEventListener('pointercancel', lift);
  return { box, paint };
}
