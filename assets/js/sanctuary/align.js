// Lining things up on the altar. While a thing is carried it stops where it would stand in line with another, in the middle of the altar, or as far from its neighbors as they are from each other,
// and a thin line of light shows why. Fetched with late('align') when someone first moves something. Holding Shift, or turning Line up off, carries it freely.
import { TABLE, reach, riders, under } from './state.js';

export const PULL = .014;  // How near it must come, in meters
const SAME = .0008;
const beside = (list, o) => { const own = riders(list, o), on = under(list, o); return list.filter(b => b !== o && b !== on && !own.includes(b)); };  // Not what it stands on, and not what stands on it

// Where it would stand in line: the nearest place within reach in each direction, or the place asked for
export function pull(list, o, x, z, far = PULL) {
  const all = beside(list, o), nearest = (v, spots) => { let best = v, d = far; for (const s of spots) if (Math.abs(s - v) < d) { best = s; d = Math.abs(s - v); } return best; };
  z = nearest(z, all.map(b => b.z));
  const row = all.filter(b => Math.abs(b.z - z) < SAME).map(b => b.x).sort((a, b) => a - b), gaps = [];
  for (let i = 1; i < row.length; i++) { const a = row[i - 1], b = row[i]; gaps.push((a + b) / 2, 2 * b - a, 2 * a - b); }
  const X = TABLE.w / 2 - reach(o); return { x: nearest(x, [0, ...all.map(b => b.x), ...gaps.filter(g => Math.abs(g) <= X)]), z };
}
// What it stands in line with now. mid: the middle of the altar. row, file: the nearest thing beside it, and the nearest in front of or behind it. even: the two others of three with equal room between them.
export function lines(list, o) {
  const all = beside(list, o), near = (hits, k) => hits.sort((a, b) => Math.abs(a[k] - o[k]) - Math.abs(b[k] - o[k]))[0] || null, row = all.filter(b => Math.abs(b.z - o.z) < SAME), side = s => near(row.filter(b => (b.x - o.x) * s > SAME), 'x');
  const l = side(-1), r = side(1), after = s => { const a = side(s), b = a && row.filter(c => (c.x - a.x) * s > SAME).sort((c, d) => (c.x - d.x) * s)[0]; return b && Math.abs(Math.abs(a.x - o.x) - Math.abs(b.x - a.x)) < SAME ? [a, b] : null; };
  return { mid: Math.abs(o.x) < SAME, row: near(row, 'x'), file: near(all.filter(b => Math.abs(b.x - o.x) < SAME), 'z'), even: l && r && Math.abs(r.x + l.x - 2 * o.x) < SAME ? [l, r] : after(1) || after(-1) };
}
// The lines themselves, as [x, z, x, z]
export function drawn(list, o) {
  const w = lines(list, o), out = [], span = (a, b) => [Math.min(a, b), Math.max(a, b)];
  if (w.mid) out.push([0, -TABLE.d / 2 + .02, 0, TABLE.d / 2 - .02]);
  if (w.file && !w.mid) { const [a, b] = span(o.z, w.file.z); out.push([o.x, a - .05, o.x, b + .05]); }
  const row = w.even || (w.row && [w.row]); if (row) { const xs = [o, ...row].map(b => b.x), a = Math.min(...xs), b = Math.max(...xs); out.push([a - .05, o.z, b + .05, o.z]); if (w.even) for (const x of xs) out.push([x, o.z - .03, x, o.z + .03]); }
  return out;
}
let light = null, fade = 0;
export function show(room, list, o, ms) {  // Nothing to show takes them away. With ms they go by themselves.
  clearTimeout(fade); if (light) { light.leave(); light = null; }
  const all = room && o ? drawn(list, o) : []; if (!all.length) return;
  const p = [], W = .002; for (const [a, b, c, d] of all) { const x = a === c ? W : 0, z = a === c ? 0 : W * 1.8;  // One that lies across is seen at a slant, so it is wider.
    p.push(a - x, 0, b - z, a + x, 0, b + z, c + x, 0, d + z, a - x, 0, b - z, c + x, 0, d + z, c - x, 0, d - z); }
  light = room.band(p); if (ms) fade = setTimeout(() => show(room), ms);
}
// The same without the picture: what it is in line with, in words
export function told(list, o, called, say) {
  const w = lines(list, o), out = []; if (w.mid) out.push(say('in the middle', 'en el centro'));
  if (w.even) out.push(say('evenly spaced', 'a la misma distancia')); const b = w.row || (!w.mid && w.file); if (b) out.push(say('in line with: ', 'alineado con: ') + called(b)); return out.map(x => ', ' + x).join('');
}
// And as buttons. To the middle of the altar, or into the row of the thing that is nearest in depth and not in its row already.
export const middle = o => ({ x: 0, z: o.z });
export function next(list, o) { const b = beside(list, o).filter(b => Math.abs(b.z - o.z) >= SAME).sort((a, b) => Math.abs(a.z - o.z) - Math.abs(b.z - o.z))[0]; return b ? { x: o.x, z: b.z } : null; }
