// What a drawing of the visitor's own is, how it becomes a picture, and where it is kept. easel.js is the desk on which someone draws.
// A drawing is a list of shapes and strokes, not a photograph, so it stays sharp at every size. sheet() is the only way in: what was saved and what comes out of a file both pass through it,
// and svg() writes only numbers, colors and escaped words, so that a hostile file cannot reach the page.
// Drawings are too large for localStorage. They are in a store of this browser that has more room (IndexedDB), and like everything else here they are sent nowhere.

export const FORMATS = { square: [1000, 1000], tall: [1000, 1400], wide: [1400, 1000] }, PAPERS = { parchment: '#ecdfc3', white: '#ffffff', black: '#14100d', none: '' };
export const STROKES = ['quill', 'pen', 'pencil', 'brush'], SHAPES = ['line', 'curve', 'circle', 'box', 'polygon', 'star'], FACES = { serif: "Georgia,'Times New Roman',serif", sans: 'Arial,Helvetica,sans-serif', hand: "'Segoe Script','Bradley Hand','Snell Roundhand',cursive" };
export const MOST_DRAWINGS = 200, MOST_PIECES = 60, MOST_LAYERS = 12, MOST_ITEMS = 1500, MOST_POINTS = 1500, MOST_IMAGE = 900000, LARGEST = 3e6, ROOM = 4e7, MOST_KEPT = 12;

const num = (v, lo, hi, other) => typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : other, round = (v, n = 1) => Math.round(v * 10 ** n) / 10 ** n, one = (v, list, other) => list.includes(v) ? v : other;
const words = (v, n) => typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '').slice(0, n) : '', hue = (v, other) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : other, list = (v, n) => (Array.isArray(v) ? v : []).slice(0, n).filter(x => x && typeof x === 'object');
export const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join(''), isKey = v => typeof v === 'string' && /^[a-z0-9]{12}$/.test(v);
const points = (v, size, most) => { const out = []; if (!Array.isArray(v)) return out; for (let i = 0; i + size <= v.length && i < most * size; i += size) { const p = v.slice(i, i + size); if (p.every(n => typeof n === 'number' && isFinite(n))) out.push(...p.map(n => round(num(n, -5000, 5000, 0)))); } return out; };

/* ---------- One thing on the page ---------- */
// x, y: where its middle is. a: how far it is turned. s: how large, as a factor. f: mirrored. o: how opaque. r: [n, 1] when it is repeated n times around the middle of the page, and mirrored too when the second is 1.
export function item(v, deep = 0) {
  if (!v || typeof v !== 'object') return null; const at = { x: round(num(v.x, -5000, 5000, 0)), y: round(num(v.y, -5000, 5000, 0)) }, o = num(v.o, .05, 1, 1);
  if (num(v.a, -360, 360, 0)) at.a = round(num(v.a, -360, 360, 0), 2); if (num(v.s, .02, 50, 1) !== 1) at.s = round(num(v.s, .02, 50, 1), 4); if (v.f === true) at.f = true; if (o !== 1) at.o = round(o, 2);
  if (Array.isArray(v.r) && Number.isInteger(v.r[0]) && v.r[0] >= 1 && v.r[0] <= 24 && (v.r[0] > 1 || v.r[1])) at.r = [v.r[0], v.r[1] ? 1 : 0];
  const c = hue(v.c, '#2a1c12'), w = round(num(v.w, .5, 200, 6));
  if (STROKES.includes(v.t)) { const p = points(v.p, 3, MOST_POINTS); return p.length ? { t: v.t, ...at, c, w, p } : null; }
  if (v.t === 'rub') { const p = points(v.p, 3, MOST_POINTS); return p.length ? { t: 'rub', ...at, w, p } : null; }
  if (v.t === 'area') { const d = (Array.isArray(v.d) ? v.d : []).slice(0, 200).map(l => points(l, 2, 3000)).filter(l => l.length >= 6); return d.length ? { t: 'area', ...at, c, d } : null; }
  if (SHAPES.includes(v.t)) {
    const out = { t: v.t, ...at, c, w: num(v.w, 0, 200, 6) === 0 ? 0 : w, h: [round(num(v.h?.[0], -2500, 2500, 100)), round(num(v.h?.[1], -2500, 2500, 100))] }, fill = hue(v.b, null); if (fill && !['line', 'curve'].includes(v.t)) out.b = fill; if (['polygon', 'star'].includes(v.t)) out.n = Math.round(num(v.n, 3, 24, 5)); if (v.t === 'star') out.q = round(num(v.q, .05, .95, .4), 2); if (!out.w && !out.b) out.w = 1; return out;
  }
  if (v.t === 'text') { const text = words(v.v, 600); return text.trim() ? { t: 'text', ...at, c, v: text, z: Math.round(num(v.z, 8, 400, 60)), k: one(v.k, Object.keys(FACES), 'serif') } : null; }
  if (v.t === 'image') return typeof v.u === 'string' && v.u.length <= MOST_IMAGE && /^data:image\/(?:jpeg|webp|png);base64,[A-Za-z0-9+/]+={0,2}$/.test(v.u) ? { t: 'image', ...at, u: v.u, h: [round(num(v.h?.[0], 1, 2500, 100)), round(num(v.h?.[1], 1, 2500, 100))] } : null;
  if (v.t === 'group' && deep < 4) { const all = list(v.i, 400).map(x => item(x, deep + 1)).filter(x => x && x.t !== 'rub'); return all.length ? { t: 'group', ...at, i: all } : null; }
  return null;
}
const layer = l => ({ id: isKey(l?.id) ? l.id : newKey(), name: words(l?.name, 40), ...(l?.off === true && { off: true }), ...(l?.lock === true && { lock: true }), i: list(l?.i, MOST_ITEMS).map(x => item(x)).filter(Boolean) });
const moment = v => typeof v === 'number' && v > 0 && v < 1e14 ? Math.round(v) : 0;
export function sheet(d) {
  d = d && typeof d === 'object' ? d : {}; let left = MOST_ITEMS; const seen = new Set(), layers = list(d.layers, MOST_LAYERS).map(layer).map(l => { l.i = l.i.slice(0, left); left -= l.i.length; if (seen.has(l.id)) l.id = newKey(); seen.add(l.id); return l; });
  return { key: isKey(d.key) ? d.key : newKey(), name: words(d.name, 80), made: moment(d.made), changed: moment(d.changed), rev: Number.isInteger(d.rev) && d.rev > 0 ? d.rev : 0, format: one(d.format, Object.keys(FORMATS), 'square'), paper: one(d.paper, Object.keys(PAPERS), 'parchment'), layers: layers.length ? layers : [layer({})],
    guides: list(d.guides, 20).map(g => ({ d: one(g.d, ['x', 'y'], 'x'), at: round(num(g.at, 0, 1400, 0)) })), around: [Math.round(num(d.around?.[0], 1, 24, 1)), d.around?.[1] ? 1 : 0], grid: one(d.grid, [0, 25, 50, 100], 0), snap: d.snap !== false, rule: d.rule === true };
}
export const piece = p => { const i = item(p?.i); return i && i.t !== 'rub' ? { key: isKey(p.key) ? p.key : newKey(), name: words(p.name, 60), i } : null; };
export const plain = d => JSON.stringify({ ...d, rev: 0, changed: 0 });  // Two drawings with the same content are the same drawing.

/* ---------- From a drawing to a picture ---------- */
const esc = s => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), f = n => String(round(n, 2));
function finer(p, step) {  // More points on a rounded line through the ones that were kept, so that a broad stroke has no corners
  const n = p.length / 3, out = [], at = i => p.slice(3 * Math.max(0, Math.min(n - 1, i)), 3 * Math.max(0, Math.min(n - 1, i)) + 3);
  for (let i = 0; i < n - 1; i++) { const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], many = Math.min(24, Math.max(1, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / step)));
    for (let k = 0; k < many; k++) { const u = k / many, uu = u * u, uuu = uu * u; out.push([0, 1, 2].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * uu + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * uuu))); } }
  out.push(at(n - 1)); return out;
}
function curve(p) {  // An even line
  const n = p.length / 3; if (n === 1) return `M${f(p[0])} ${f(p[1])}h.01`; let d = `M${f(p[0])} ${f(p[1])}`; for (let i = 1; i < n - 1; i++) d += `Q${f(p[3 * i])} ${f(p[3 * i + 1])} ${f((p[3 * i] + p[3 * i + 3]) / 2)} ${f((p[3 * i + 1] + p[3 * i + 4]) / 2)}`; return d + `L${f(p[3 * n - 3])} ${f(p[3 * n - 2])}`;
}
const NIB = [Math.cos(-.7), Math.sin(-.7)];  // The quill is held at a slant, so it is broad one way and thin the other.
const quad = (a, b, c, d) => { const area = (a[0] * b[1] - b[0] * a[1]) + (b[0] * c[1] - c[0] * b[1]) + (c[0] * d[1] - d[0] * c[1]) + (d[0] * a[1] - a[0] * d[1]); return 'M' + (area < 0 ? [d, c, b, a] : [a, b, c, d]).map(p => `${f(p[0])} ${f(p[1])}`).join('L') + 'Z'; };
function stroke({ t, p, w, c }) {
  const line = `fill="none" stroke="${c}" stroke-linecap="round" stroke-linejoin="round"`;
  if (t === 'pen') return `<path d="${curve(p)}" ${line} stroke-width="${w}"/>`;
  if (t === 'pencil') return `<path d="${curve(p)}" ${line} stroke-width="${f(w * .8)}" opacity=".5"/><path d="${curve(p)}" ${line} stroke-width="${f(w * .45)}" stroke-dasharray="${f(w * 1.7)} ${f(w * .7)} ${f(w * .6)} ${f(w * .9)}" opacity=".7"/>`;
  const l = finer(p, Math.max(3, w * .35)), wide = q => Math.max(.12, Math.min(1, q / 100)) * w / 2; let d = '';
  if (t === 'quill') { const e = l.map(q => { const r = wide(q[2]); return [[q[0] - NIB[0] * r, q[1] - NIB[1] * r], [q[0] + NIB[0] * r, q[1] + NIB[1] * r]]; }); if (e.length === 1) d = `M${f(e[0][0][0])} ${f(e[0][0][1])}L${f(e[0][1][0])} ${f(e[0][1][1])}`; for (let i = 1; i < e.length; i++) d += quad(e[i - 1][0], e[i - 1][1], e[i][1], e[i][0]); return `<path d="${d}" fill="${c}" stroke="${c}" stroke-width="${f(Math.max(.6, w * .14))}" stroke-linejoin="round" stroke-linecap="round"/>`; }
  l.forEach((q, i) => { const r = wide(q[2]); d += `M${f(q[0] - r)} ${f(q[1])}a${f(r)} ${f(r)} 0 1 1 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 1 ${f(-2 * r)} 0Z`; if (!i) return; const b = l[i - 1], s = wide(b[2]), x = q[0] - b[0], y = q[1] - b[1], g = Math.hypot(x, y) || 1, nx = -y / g, ny = x / g; d += quad([b[0] - nx * s, b[1] - ny * s], [b[0] + nx * s, b[1] + ny * s], [q[0] + nx * r, q[1] + ny * r], [q[0] - nx * r, q[1] - ny * r]); });
  return `<path d="${d}" fill="${c}"/>`;
}
export const corners = ({ t, h, n, q }) => t === 'box' ? [[-h[0], -h[1]], [h[0], -h[1]], [h[0], h[1]], [-h[0], h[1]]] : Array.from({ length: t === 'star' ? 2 * n : n }, (_, i) => { const a = i * Math.PI * 2 / (t === 'star' ? 2 * n : n) - Math.PI / 2, r = t === 'star' && i % 2 ? q : 1; return [Math.cos(a) * h[0] * r, Math.sin(a) * h[1] * r]; });
function shape(i) {
  const look = `fill="${i.b || 'none'}" ${i.w ? `stroke="${i.c}" stroke-width="${i.w}"` : ''} stroke-linejoin="round" stroke-linecap="round"`;
  if (i.t === 'line') return `<path d="M${f(-i.h[0])} ${f(-i.h[1])}L${f(i.h[0])} ${f(i.h[1])}" ${look}/>`; if (i.t === 'curve') return `<path d="M${f(-i.h[0])} 0Q0 ${f(-2 * i.h[1])} ${f(i.h[0])} 0" ${look}/>`;
  if (i.t === 'circle') return `<ellipse rx="${f(Math.abs(i.h[0]))}" ry="${f(Math.abs(i.h[1]))}" ${look}/>`; return `<path d="M${corners(i).map(p => p.map(f).join(' ')).join('L')}Z" ${look}/>`;
}
const looks = new WeakMap();  // A thing is never changed, only replaced, so its picture can be kept.
export function inner(i) {
  let s = looks.get(i); if (s) return s;
  if (STROKES.includes(i.t)) s = stroke(i); else if (SHAPES.includes(i.t)) s = shape(i);
  else if (i.t === 'area') s = `<path d="${i.d.map(l => 'M' + Array.from({ length: l.length / 2 }, (_, k) => `${f(l[2 * k])} ${f(l[2 * k + 1])}`).join('L') + 'Z').join('')}" fill="${i.c}" fill-rule="evenodd"/>`;
  else if (i.t === 'text') s = `<text text-anchor="middle" fill="${i.c}" font-size="${i.z}" font-family="${esc(FACES[i.k])}">${i.v.split('\n').map((l, k, all) => `<tspan x="0" y="${f((k - (all.length - 1) / 2) * i.z * 1.25 + i.z * .34)}">${esc(l) || ' '}</tspan>`).join('')}</text>`;
  else if (i.t === 'image') s = `<image x="${f(-i.h[0])}" y="${f(-i.h[1])}" width="${f(2 * i.h[0])}" height="${f(2 * i.h[1])}" preserveAspectRatio="none" href="${i.u}"/>`;
  else if (i.t === 'group') s = i.i.map(x => whole(x, null)).join(''); else s = '';
  looks.set(i, s); return s;
}
export const turned = i => `translate(${f(i.x)} ${f(i.y)})${i.a ? ` rotate(${f(i.a)})` : ''}${i.s || i.f ? ` scale(${round((i.f ? -1 : 1) * (i.s || 1), 4)} ${i.s || 1})` : ''}`;
export function turns(r, [w, h]) { const out = []; if (r) for (let k = 0; k < r[0]; k++) { const a = `rotate(${round(360 / r[0] * k, 3)} ${w / 2} ${h / 2})`; if (k) out.push(a); if (r[1]) out.push(`${a} translate(${w} 0) scale(-1 1)`); } return out; }
let ids = 0; const uses = new WeakMap();
export function whole(i, size) {  // With its place, and repeated around the middle when it is
  const one = `<g transform="${turned(i)}"${i.o ? ` opacity="${i.o}"` : ''}>${inner(i)}</g>`; if (!i.r || !size) return one; if (!uses.has(i)) uses.set(i, `oa-d${++ids}`); const id = uses.get(i);
  return `<g><g id="${id}">${one}</g>${turns(i.r, size).map(a => `<use href="#${id}" transform="${a}"/>`).join('')}</g>`;
}
export function rubbed(i, size, under) {  // What the eraser went over is hidden by a mask, so the strokes beneath stay whole and Undo is exact.
  const id = `oa-m${++ids}`, one = `<g transform="${turned(i)}"><path d="${curve(i.p)}" fill="none" stroke="#000" stroke-width="${i.w}" stroke-linecap="round" stroke-linejoin="round"/></g>`, all = i.r ? [`<g>${one}</g>`, ...turns(i.r, size).map(a => `<g transform="${a}">${one}</g>`)].join('') : one;
  return `<mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="${size[0]}" height="${size[1]}"><rect width="${size[0]}" height="${size[1]}" fill="#fff"/>${all}</mask><g mask="url(#${id})">${under}</g>`;
}
export const strip = (l, size) => l.i.reduce((s, i) => i.t === 'rub' ? s ? rubbed(i, size, s) : s : s + whole(i, size), '');
export function svg(d, { paper = true, size, label } = {}) {
  const at = FORMATS[d.format], [w, h] = at, bg = paper && PAPERS[d.paper];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"${size ? ` width="${Math.round(w * size)}" height="${Math.round(h * size)}"` : ''}${label ? ` role="img" aria-label="${esc(label)}"` : ''}>${bg ? `<rect width="${w}" height="${h}" fill="${bg}"/>` : ''}${d.layers.filter(l => !l.off).map(l => `<g>${strip(l, at)}</g>`).join('')}</svg>`;
}
export async function raster(d, wide, paper = true, canvas = document.createElement('canvas')) {  // The same drawing in dots
  const [w, h] = FORMATS[d.format], k = wide / Math.max(w, h), i = new Image(), u = URL.createObjectURL(new Blob([svg(d, { paper, size: k })], { type: 'image/svg+xml' }));
  try { i.src = u; await i.decode(); canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); canvas.getContext('2d').drawImage(i, 0, 0, canvas.width, canvas.height); } finally { URL.revokeObjectURL(u); } return canvas;
}
export const photo = c => { for (const q of [.86, .7, .5, .3]) { let u = c.toDataURL('image/webp', q); if (!u.startsWith('data:image/webp')) u = c.toDataURL('image/jpeg', q); if (u.length <= 60000) return u; } return ''; };

/* ---------- Work on lines ---------- */
export function simpler(p, near, size = 3) {  // Leaves out the points that change nothing (Ramer, Douglas and Peucker)
  const n = p.length / size; if (n < 3) return p; const keep = new Uint8Array(n), todo = [[0, n - 1]]; keep[0] = keep[n - 1] = 1;
  while (todo.length) { const [a, b] = todo.pop(), x = p[a * size], y = p[a * size + 1], dx = p[b * size] - x, dy = p[b * size + 1] - y, g = Math.hypot(dx, dy); let far = near, at = -1;
    for (let i = a + 1; i < b; i++) { const u = p[i * size] - x, v = p[i * size + 1] - y; let d = g ? Math.abs(u * dy - v * dx) / g : Math.hypot(u, v); if (g) { const along = (u * dx + v * dy) / g; if (along < 0 || along > g) d = Math.max(d, along < 0 ? -along : along - g); } if (size === 3) d = Math.max(d, Math.abs(p[i * 3 + 2] - (p[a * 3 + 2] + (p[b * 3 + 2] - p[a * 3 + 2]) * (i - a) / (b - a))) / 12 * near); if (d > far) { far = d; at = i; } }
    if (at > 0) { keep[at] = 1; todo.push([a, at], [at, b]); } }
  const out = []; for (let i = 0; i < n; i++) if (keep[i]) out.push(...p.slice(i * size, i * size + size)); return out;
}
export function pool(img, x, y, near = 60) {  // The patch of one color around a dot, as lines around it: what the fill tool fills
  const { width: w, height: h, data } = img, seen = new Uint8Array(w * h), at = (x, y) => 4 * (y * w + x), s = at(x, y), like = i => Math.abs(data[i] - data[s]) + Math.abs(data[i + 1] - data[s + 1]) + Math.abs(data[i + 2] - data[s + 2]) + Math.abs(data[i + 3] - data[s + 3]) <= near, todo = [y * w + x]; seen[y * w + x] = 1; let n = 0;
  while (todo.length) { const i = todo.pop(), px = i % w; n++; for (const [j, ok] of [[i - 1, px > 0], [i + 1, px < w - 1], [i - w, i >= w], [i + w, i < w * (h - 1)]]) if (ok && !seen[j] && like(4 * j)) { seen[j] = 1; todo.push(j); } }
  const grown = seen.slice(); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (seen[y * w + x]) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (x + a >= 0 && x + a < w && y + b >= 0 && y + b < h) grown[(y + b) * w + x + a] = 1;  // A dot further, so that no pale seam stays beside the line
  const full = (x, y) => x >= 0 && y >= 0 && x < w && y < h && grown[y * w + x], next = new Map(), add = (a, b) => { const l = next.get(a); l ? l.push(b) : next.set(a, [b]); }, id = (x, y) => y * (w + 1) + x;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (full(x, y)) { if (!full(x, y - 1)) add(id(x, y), id(x + 1, y)); if (!full(x + 1, y)) add(id(x + 1, y), id(x + 1, y + 1)); if (!full(x, y + 1)) add(id(x + 1, y + 1), id(x, y + 1)); if (!full(x - 1, y)) add(id(x, y + 1), id(x, y)); }
  const loops = []; for (const from of next.keys()) while (next.get(from).length) { const l = []; let p = from; do { l.push(p % (w + 1), Math.floor(p / (w + 1))); p = next.get(p).pop(); } while (p !== from && next.get(p)?.length); if (l.length >= 8) loops.push(l); }
  return { n, loops: loops.map(l => simpler([...l, l[0], l[1]], 1.1, 2).slice(0, -2)).filter(l => l.length >= 6).sort((a, b) => b.length - a.length).slice(0, 200) };
}

/* ---------- Where they are kept ---------- */
// drawings: the whole of each. list: only what the overview needs. kept: earlier states of a drawing. pieces: parts to use again.
const NAMES = ['drawings', 'list', 'kept', 'pieces'], memory = Object.fromEntries(NAMES.map(n => [n, new Map()])); let base = null, broken = false;
const open = () => base ??= new Promise((yes, no) => {
  const r = indexedDB.open('oa-sanctuary-drawings', 1); r.onupgradeneeded = () => { const d = r.result; for (const n of ['drawings', 'list', 'pieces']) d.createObjectStore(n, { keyPath: 'key' }); d.createObjectStore('kept', { keyPath: 'id', autoIncrement: true }).createIndex('key', 'key'); };
  r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); base = null; }; yes(r.result); }; r.onerror = () => no(r.error); r.onblocked = () => no(new Error('blocked'));
}).catch(e => { base = null; throw e; });
const wait = r => new Promise((yes, no) => { r.onsuccess = () => yes(r.result); r.onerror = () => no(r.error); });
async function within(mode, work) { const d = await open(), tx = d.transaction(NAMES, mode), end = new Promise((yes, no) => { tx.oncomplete = yes; tx.onerror = tx.onabort = () => no(tx.error || new Error('not saved')); }); end.catch(() => {}); let out; try { out = await work(n => tx.objectStore(n)); } catch (e) { try { tx.abort(); } catch (x) {} throw e; } await end; return out; }
const line = globalThis.BroadcastChannel && globalThis.document ? new BroadcastChannel('oa-sanctuary-drawings') : null, hear = new Set(); if (line) line.onmessage = e => hear.forEach(f => f(e.data)); const tell = what => { line?.postMessage(what); };
const brief = (d, face, size) => ({ key: d.key, name: d.name, changed: d.changed, made: d.made, face, size });
export const keep = {
  get safe() { return !broken; }, hear: f => hear.add(f),  // safe: false when this browser does not let us keep drawings, which are then gone when the page is closed.
  async list() { try { const l = await within('readonly', s => wait(s('list').getAll())); broken = false; return l.sort((a, b) => b.changed - a.changed); } catch (e) { broken = true; return [...memory.list.values()].sort((a, b) => b.changed - a.changed); } },
  async get(key) { if (!isKey(key)) return null; try { const d = broken ? memory.drawings.get(key) : await within('readonly', s => wait(s('drawings').get(key))); return d ? sheet(d) : null; } catch (e) { broken = true; const d = memory.drawings.get(key); return d ? sheet(d) : null; } },
  // Returns the drawing as it was saved. When another tab has saved the same one in the meantime, this one becomes a drawing of its own, and nothing is lost.
  async put(d, face = '') {
    const size = JSON.stringify(d).length; if (size > LARGEST) throw new Error('large'); let out = { ...d, changed: Date.now(), made: d.made || Date.now(), rev: d.rev + 1 };
    const save = async s => { const [there, all] = await Promise.all([wait(s('drawings').get(d.key)), wait(s('list').getAll())]); if (d.rev && !there) throw new Error('gone'); if ((there?.rev || 0) !== d.rev) out = { ...out, key: newKey(), name: `${d.name || '?'} (2)`.slice(0, 80), rev: 1, forked: true }; const others = all.filter(x => x.key !== out.key); if (others.length >= MOST_DRAWINGS) throw new Error('many'); if (others.reduce((n, x) => n + x.size, size) > ROOM) throw new Error('full'); const { forked, ...clean } = out; s('drawings').put(clean); s('list').put(brief(clean, face, size)); };
    if (!broken) try { await within('readwrite', save); tell({ key: out.key }); return out; } catch (e) { if (['many', 'full', 'gone'].includes(e.message)) throw e; if (e.name === 'QuotaExceededError') throw new Error('full'); broken = true; }
    memory.drawings.set(out.key, out); memory.list.set(out.key, brief(out, face, size)); return out;
  },
  async drop(key) {  // Returns what is needed to bring it back
    const d = await this.get(key), l = (await this.list()).find(x => x.key === key); if (broken) { memory.drawings.delete(key); memory.list.delete(key); return [d, l]; }
    await within('readwrite', s => { s('drawings').delete(key); s('list').delete(key); }); tell({ key, gone: true }); return [d, l];
  },
  async back([d, l]) { if (broken) { memory.drawings.set(d.key, d); memory.list.set(d.key, l); } else { await within('readwrite', s => { s('drawings').put(d); s('list').put(l); }); tell({ key: d.key }); } },
  // Earlier states: the newest twelve of each drawing
  async mark(d) { if (broken) return; await within('readwrite', async s => { const at = s('kept').index('key'), old = await wait(at.getAll(d.key)); if (old.length && plain(sheet(old.at(-1).d)) === plain(d)) return; s('kept').add({ key: d.key, when: Date.now(), d }); old.slice(0, Math.max(0, old.length - MOST_KEPT + 1)).forEach(x => s('kept').delete(x.id)); }).catch(() => {}); },
  async marks(key) { try { return (await within('readonly', s => wait(s('kept').index('key').getAll(key)))).reverse(); } catch (e) { return []; } },
  async pieces() { try { return (broken ? [...memory.pieces.values()] : await within('readonly', s => wait(s('pieces').getAll()))).map(piece).filter(Boolean); } catch (e) { return []; } },
  async piece(p) { if (broken) memory.pieces.set(p.key, p); else await within('readwrite', s => { s('pieces').put(p); }); }, async unpiece(key) { if (broken) memory.pieces.delete(key); else await within('readwrite', s => { s('pieces').delete(key); }); },
  // For the copy as a file
  async all() { try { return await within('readonly', async s => { const [drawings, pieces] = await Promise.all([wait(s('drawings').getAll()), wait(s('pieces').getAll())]); return { drawings, pieces }; }); } catch (e) { return { drawings: [...memory.drawings.values()], pieces: [...memory.pieces.values()] }; } },
  async take(file, replace, face) {  // From a file. add: what is here stays, and a drawing that is different under the same key gets a key of its own. Everything is read before anything is changed.
    const drawings = list(file.drawings, MOST_DRAWINGS).map(sheet), pieces = list(file.pieces, MOST_PIECES).map(piece).filter(Boolean), faces = new Map(); for (const d of drawings) faces.set(d, await face(d).catch(() => '')); let added = 0;
    await within('readwrite', async s => {
      const here = new Map(), mine = new Map(); let held = 0, parts = 0; if (replace) NAMES.forEach(n => s(n).clear()); else { for (const d of await wait(s('drawings').getAll())) { here.set(d.key, d); held += JSON.stringify(d).length; } for (const p of await wait(s('pieces').getAll())) mine.set(p.key, p); } parts = mine.size;
      const same = new Set([...here.values()].map(d => plain(sheet({ ...d, key: 'a'.repeat(12) })))), now = Date.now();
      for (const d of drawings) { if (same.has(plain({ ...d, key: 'a'.repeat(12) }))) continue; if (here.has(d.key)) d.key = newKey(); d.rev ||= 1; d.changed ||= now; const size = JSON.stringify(d).length; held += size; if (here.size + 1 > MOST_DRAWINGS || held > ROOM) throw new Error('full'); here.set(d.key, d); added++; s('drawings').put(d); s('list').put(brief(d, faces.get(d), size)); }
      for (const p of pieces) if (!mine.has(p.key) && parts < MOST_PIECES) { parts++; added++; s('pieces').put(p); }
    }); tell({ all: true }); return added;
  },
  async erase() { NAMES.forEach(n => memory[n].clear()); await within('readwrite', s => { NAMES.forEach(n => s(n).clear()); }).catch(() => {}); tell({ erased: true }); }
};
export const small = async d => photo(await raster(d, 280));
