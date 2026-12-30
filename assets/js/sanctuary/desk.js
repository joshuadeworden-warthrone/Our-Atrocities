// The Workbench as a picture: a scholar's desk that stands beside the altar in every place. Fetched, and built, the first time someone goes there.
// Everything on it is drawn here or taken from the altar's own pieces. What can be opened carries the name of what it opens; workbench.js does the rest.
import * as T from 'three';
import { M, mat, worn, build, known } from './things.js';
import { clean, late } from './state.js';
import { shade } from './effects.js';

export const AT = new T.Vector3(1.98, 0, 2.28), HIGH = .77;  // Where the desk stands, clear of every place's own stones and pillars, and how high it is
export const LIMIT = { turn: .5, near: .85, far: 2.3, low: 1.22, high: .8 }, SEATED = { turn: -.05, up: .8, far: 1.42 };
const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d).translate(x, y, z), m); b.castShadow = b.receiveShadow = true; return b; };

function sheet(draw, w = 1024, h = 1408) {  // A page: paper with its fibers and a darker edge, then whatever is written on it
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = w; c.height = h; x.fillStyle = '#e4d6b6'; x.fillRect(0, 0, w, h); let n = 11; const roll = () => (n = n * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 5200; i++) { x.fillStyle = roll() > .5 ? `rgba(120,86,40,${.05 * roll()})` : `rgba(255,248,226,${.10 * roll()})`; x.fillRect(roll() * w, roll() * h, 1 + roll() * 26, 1 + roll() * 2.4); }
  for (let i = 0; i < 16; i++) { const r = 40 + roll() * 170, a = roll() * w, b = roll() * h, g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, `rgba(134,92,38,${.02 + .05 * roll()})`); g.addColorStop(1, 'rgba(134,92,38,0)'); x.fillStyle = g; x.fillRect(a - r, b - r, 2 * r, 2 * r); }
  for (const [a, b, p, q] of [[0, 0, 90, 0], [w, 0, w - 90, 0], [0, 0, 0, 90], [0, h, 0, h - 90]]) { const g = x.createLinearGradient(a, b, p, q); g.addColorStop(0, 'rgba(92,58,20,.36)'); g.addColorStop(1, 'rgba(92,58,20,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
  draw(x, w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}
const INK = '#2b1a10', RED = '#8a1c1c', GOLD = '#a8782a', font = (px, more = '') => `${more} ${px}px "Source Serif 4", Georgia, serif`;
function frame(x, w, h) { x.strokeStyle = GOLD; x.lineWidth = 5; x.strokeRect(74, 74, w - 148, h - 148); x.lineWidth = 1.6; x.strokeRect(88, 88, w - 176, h - 176); for (const [a, b] of [[74, 74], [w - 74, 74], [74, h - 74], [w - 74, h - 74]]) { x.save(); x.translate(a, b); x.rotate(Math.PI / 4); x.fillStyle = '#e4d6b6'; x.fillRect(-19, -19, 38, 38); x.lineWidth = 3.4; x.strokeRect(-19, -19, 38, 38); x.fillStyle = RED; x.fillRect(-7, -7, 14, 14); x.restore(); } }
// The left page: the eight phases of the moon round the earth, with the sun to the right, as seen from above the north. The lit half of every small moon faces the sun; the outer ones show what we see.
function moons(x, w, h, say) {
  frame(x, w, h); const X = w / 2 - 14, Y = h * .53, names = say.moons; x.textAlign = 'center'; x.fillStyle = INK; x.font = font(56, '600'); x.fillText(say.moon, w / 2, 216); x.strokeStyle = INK; x.lineWidth = 2.6; x.beginPath(); x.arc(X, Y, 216, 0, 7); x.stroke(); x.setLineDash([3, 9]); x.beginPath(); x.arc(X, Y, 322, 0, 7); x.stroke(); x.setLineDash([]);
  x.fillStyle = GOLD; x.beginPath(); x.arc(X, Y, 56, 0, 7); x.fill(); x.stroke(); x.beginPath(); x.ellipse(X, Y, 23, 56, 0, 0, 7); x.stroke(); x.beginPath(); x.moveTo(X - 56, Y); x.lineTo(X + 56, Y); x.stroke();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, px = X + Math.cos(a) * 216, py = Y - Math.sin(a) * 216, ox = X + Math.cos(a) * 322, oy = Y - Math.sin(a) * 322;
    x.fillStyle = INK; x.beginPath(); x.arc(px, py, 21, 0, 7); x.fill(); x.fillStyle = '#f3e8cd'; x.beginPath(); x.arc(px, py, 19, -Math.PI / 2, Math.PI / 2); x.fill();
    const r = 40, k = Math.cos(a), lit = i < 4 ? 1 : -1; x.fillStyle = INK; x.beginPath(); x.arc(ox, oy, r + 2.5, 0, 7); x.fill(); if (i) { x.fillStyle = '#f3e8cd'; x.beginPath(); x.arc(ox, oy, r, -Math.PI / 2, Math.PI / 2, lit < 0); x.ellipse(ox, oy, Math.abs(k) * r, r, 0, Math.PI / 2, -Math.PI / 2, (k > 0) === (lit > 0)); x.fill(); }
    x.fillStyle = INK; x.font = font(27, 'italic'); const low = a > Math.PI; x.fillText(names[i], Math.max(196, Math.min(w - 196, ox)), oy + (low || !i || i === 4 ? 78 : -58)); }
  x.fillStyle = RED; x.font = font(30, 'italic'); x.fillText(say.sun, w / 2, h - 146);
}
function opening(x, w, h, say) {
  frame(x, w, h); x.fillStyle = INK; x.textAlign = 'center'; x.font = font(92, '600'); x.fillText(say.title, w / 2, 268); x.strokeStyle = GOLD; x.lineWidth = 4; x.beginPath(); x.moveTo(w / 2 - 170, 322); x.lineTo(w / 2 + 170, 322); x.stroke(); x.fillStyle = RED; x.save(); x.translate(w / 2, 322); x.rotate(Math.PI / 4); x.fillRect(-10, -10, 20, 20); x.restore();
  const first = say.text[0], rest = say.text.slice(1); x.fillStyle = RED; x.fillRect(150, 420, 178, 178); x.strokeStyle = GOLD; x.lineWidth = 7; x.strokeRect(160, 430, 158, 158); x.fillStyle = '#e9c476'; x.font = font(158, '600'); x.fillText(first, 239, 562); x.textAlign = 'left'; x.fillStyle = INK; x.font = font(50);
  let line = '', y = 462; const left = () => y < 610 ? 358 : 150; for (const word of [...rest.split(' '), null]) { const next = word === null ? '' : line + (line ? ' ' : '') + word; if (word === null || x.measureText(next).width > w - 150 - left()) { x.fillText(line, left(), y); y += 72; line = word || ''; } else line = next; }
  x.strokeStyle = 'rgba(70,40,16,.34)'; x.lineWidth = 2; for (y += 30; y < h - 170; y += 72) { x.beginPath(); x.moveTo(150, y); x.lineTo(w - 150, y); x.stroke(); }
}

const W = .29, D = .4;  // One page of the great book
const rise = u => .013 + .036 * Math.sin(Math.min(1, u * 2.7) * Math.PI / 2) * (1 - .55 * u);  // How the leaves of an open book lie, from the fold (0) to the edge (1)
function leaves(side, map) {
  const g = new T.Group(), body = new T.Shape(); body.moveTo(0, .004); for (let i = 0; i <= 24; i++) body.lineTo(i / 24 * W, rise(i / 24)); body.lineTo(W + .004, .006); body.closePath();
  const block = new T.Mesh(new T.ExtrudeGeometry(body, { depth: D, bevelEnabled: false, curveSegments: 1 }).translate(0, 0, -D / 2), mat(0xc6b48d, .9)); block.castShadow = block.receiveShadow = true;
  const top = new T.PlaneGeometry(W, D, 24, 1).rotateX(-Math.PI / 2).translate(W / 2, 0, 0), p = top.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, rise(p.getX(i) / W) + .0012); top.computeVertexNormals();
  const page = new T.Mesh(top, new T.MeshStandardMaterial({ map, roughness: .86 })); page.receiveShadow = true; g.add(block, page);
  if (side < 0) { g.scale.x = -1; const uv = top.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); for (const m of [block, page]) m.material.side = T.DoubleSide; } return g;
}
function grimoire(say) {
  const g = new T.Group(), hide = worn(mat(0x1a0c0b, .5), 'clay'), put = (...a) => { const b = box(...a); g.add(b); return b; };
  put(W + .022, .007, D + .03, hide, W / 2 + .012, .0035); put(W + .022, .007, D + .03, hide, -W / 2 - .012, .0035); put(.05, .008, D + .03, hide, 0, .004);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const s = new T.Shape(); s.moveTo(0, 0); s.lineTo(.062, 0); s.quadraticCurveTo(.034, .012, .03, .03); s.quadraticCurveTo(.012, .034, 0, .062); s.closePath(); const c = new T.Mesh(new T.ExtrudeGeometry(s, { depth: .0095, bevelEnabled: true, bevelSize: .0012, bevelThickness: .0008, bevelSegments: 2 }).rotateX(Math.PI / 2), M.gilt); c.position.set(sx * (W + .0245), .0092, sz * (D / 2 + .0165)); corner(c, sx, sz); c.castShadow = true; g.add(c); }
  g.add(leaves(-1, sheet((x, w, h) => moons(x, w, h, say))), leaves(1, sheet((x, w, h) => opening(x, w, h, say))));
  const silk = new T.PlaneGeometry(.013, D + .13, 1, 30).rotateX(-Math.PI / 2), p = silk.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), out = Math.max(0, z - D / 2 - .012); p.setY(i, out ? Math.max(.0012, .017 - out * .7) : .0195); p.setX(i, p.getX(i) + .012 + Math.sin(z * 9) * .004); } silk.computeVertexNormals(); const ribbon = new T.Mesh(silk, mat(0x4e0d11, .72, 0, { side: T.DoubleSide })); ribbon.castShadow = true; g.add(ribbon); return g;
}
const corner = (c, sx, sz) => { c.rotation.y = { '1,1': Math.PI, '1,-1': -Math.PI / 2, '-1,1': Math.PI / 2, '-1,-1': 0 }[`${sx},${sz}`]; };
function closed(w, h, d, color) {  // A bound book lying flat, with raised bands on its back and a gold rule
  const g = new T.Group(), hide = worn(mat(color, .52), 'clay'); g.add(box(w, .005, d, hide, 0, .0025), box(w, .005, d, hide, 0, h - .0025), box(w - .012, h - .01, d - .014, mat(0xc9b78f, .92), .003, h / 2));
  const back = new T.Mesh(new T.CylinderGeometry(h / 2, h / 2, d, 24, 1, false, Math.PI, Math.PI).rotateX(Math.PI / 2).scale(.42, 1, 1).translate(-w / 2 + .002, h / 2, 0), hide); back.castShadow = true; g.add(back);
  for (const z of [-.34, -.12, .12, .34]) { const r = new T.Mesh(new T.TorusGeometry(h / 2 + .0006, .0017, 6, 20, Math.PI).rotateZ(Math.PI / 2).scale(.42, 1, 1).translate(-w / 2 + .002, h / 2, z * d), M.gilt); g.add(r); }
  for (const [a, b, x, z] of [[w * .8, .0014, 0, d * .42], [w * .8, .0014, 0, -d * .42], [.0014, d * .84, w * .4, 0], [.0014, d * .84, -w * .4, 0]]) g.add(box(a, .0007, b, M.gilt, x, h + .0001, z)); return g;
}

export async function desk(room, say) {
  if (!known('quill')) await import('./pieces.js'); await document.fonts?.load('600 40px "Source Serif 4"').catch(() => {});
  const g = new T.Group(), top = new T.Group(), items = [], oak = worn(mat(0x3a1c10, .42), 'board'), dark = worn(mat(0x24110a, .5), 'wood'), L = 1.46, B = .8; g.position.copy(AT); top.position.y = HIGH; g.add(top);
  const add = (o, x, z, turn = 0, y = 0) => { o.position.set(x, y, z); o.rotation.y = turn; top.add(o); return o; }, piece = (type, x, z, more = {}, turn = 0) => { const p = build(clean({ things: [{ type, x: 0, z: 0, on: true, ...more }] }).things[0]); p.userData.seed = x * 17 + 9; add(p, x, z, turn); items.push(p); return p; }, opens = (name, ...all) => all.forEach(o => { o.userData.opens = name; });
  // The desk: a thick top with a rounded edge and two brass lines, over two chests of drawers
  const edge = new T.Shape(), r = .02; edge.moveTo(-L / 2 + r, -B / 2); edge.lineTo(L / 2 - r, -B / 2); edge.quadraticCurveTo(L / 2, -B / 2, L / 2, -B / 2 + r); edge.lineTo(L / 2, B / 2 - r); edge.quadraticCurveTo(L / 2, B / 2, L / 2 - r, B / 2); edge.lineTo(-L / 2 + r, B / 2); edge.quadraticCurveTo(-L / 2, B / 2, -L / 2, B / 2 - r); edge.lineTo(-L / 2, -B / 2 + r); edge.quadraticCurveTo(-L / 2, -B / 2, -L / 2 + r, -B / 2);
  const slab = new T.Mesh(new T.ExtrudeGeometry(edge, { depth: .026, bevelEnabled: true, bevelSize: .009, bevelThickness: .009, bevelSegments: 5 }).rotateX(Math.PI / 2).translate(0, -.009, 0), oak); slab.castShadow = slab.receiveShadow = true; top.add(slab);
  const pad = box(.98, .002, .6, worn(mat(0x4a1013, .58), 'clay'), 0, .0004, .06); top.add(pad); for (const [w, d, x, z] of [[.94, .0032, 0, -.222], [.94, .0032, 0, .342], [.0032, .566, -.47, .06], [.0032, .566, .47, .06], [L - .05, .0042, 0, -B / 2 + .025], [L - .05, .0042, 0, B / 2 - .025], [.0042, B - .05, -L / 2 + .025, 0], [.0042, B - .05, L / 2 - .025, 0]]) top.add(box(w, .0014, d, M.gilt, x, .0014, z));
  for (const s of [-1, 1]) { g.add(box(.36, HIGH - .045, B - .1, dark, s * (L / 2 - .22), (HIGH - .045) / 2, 0)); for (let i = 0; i < 3; i++) { const y = .13 + i * .225; g.add(box(.31, .19, .012, oak, s * (L / 2 - .22), y, B / 2 - .045)); const k = new T.Mesh(new T.SphereGeometry(.013, 16, 10), M.gilt); k.position.set(s * (L / 2 - .22), y, B / 2 - .028); g.add(k); } } g.add(box(L - .1, .1, .02, dark, 0, HIGH - .09, -B / 2 + .08));
  // What lies on it
  const book = add(grimoire(say), 0, .07); book.rotation.x = 0; top.add(((m) => { m.position.set(0, .003, .07); m.scale.set(1.2, 1, .95); return m; })(shade(.3, .55))); opens('last', book);
  const a = add(closed(.2, .042, .27, 0x4a1412), -.585, .03, .12), b = add(closed(.18, .034, .25, 0x14231a), -.58, .035, -.1, .042), c = add(closed(.155, .03, .215, 0x151d33), -.59, .03, .3, .076); opens('read', a, b, c);
  const paper = new T.Group(); [[0, 0, .05, 0], [.012, .0009, -.06, 1]].forEach(([x, y, turn, up]) => { const s = new T.PlaneGeometry(.185, .255, 12, 12).rotateX(-Math.PI / 2), q = s.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, .0016 + y + .012 * Math.max(0, (q.getX(i) + q.getZ(i) * -.7) * 6 - .75) ** 2); s.computeVertexNormals(); const m = new T.Mesh(s, new T.MeshStandardMaterial({ roughness: .9, side: T.DoubleSide, map: sheet((k, w, h) => { if (!up) return; k.fillStyle = INK; k.font = font(76, '600'); k.fillText(say.plan, 130, 210); k.font = font(54, 'italic'); say.steps.forEach((x, i) => { k.fillStyle = RED; k.fillText(`${i + 1}.`, 130, 350 + i * 128); k.fillStyle = INK; k.fillText(x, 210, 350 + i * 128); k.strokeStyle = 'rgba(70,40,16,.3)'; k.lineWidth = 2; k.beginPath(); k.moveTo(130, 382 + i * 128); k.lineTo(w - 120, 382 + i * 128); k.stroke(); }); }, 768, 1056) })); m.position.x = x; m.rotation.y = turn; m.receiveShadow = m.castShadow = true; paper.add(m); }); add(paper, .575, .16, -.14);
  opens('write', paper, piece('quill', .5, -.135, {}, -.5)); opens('days', piece('armillary', .615, -.25, {}, .4)); piece('taper', -.33, -.285); piece('taper', .29, -.29); const lamp = piece('lamp', -.6, -.245, {}, .6); opens('light', lamp);
  // The visitor's own book, bound as they had it bound (bound.js). It is made again when the binding has changed.
  const mine = new T.Group(); add(mine, -.565, .285, .1); let worn_ = '', asked = 0;
  async function bind(c, title) { const now = JSON.stringify([c, title]); if (now === worn_) return; worn_ = now; const n = ++asked; try { const [m, k] = await Promise.all([late('bound'), late('cover')]), art = await k.inked(c); await k.ready(); const b = await m.make(c, title, art, 512, () => n === asked); if (!b) return; b.scale.setScalar(.205); b.rotation.x = -Math.PI / 2; b.position.y = m.SIZE.d / 2 * .205 + .002; opens('mine', mine); for (const o of [...mine.children]) { mine.remove(o); o.userData.dispose(); } mine.add(b); room.changed(true); } catch (e) { if (n === asked) worn_ = ''; } }
  g.traverse(o => { if (o.isMesh && !o.material.isShaderMaterial) o.receiveShadow = true; }); g.visible = false; room.scene.add(g);
  const ray = [book, a, b, c, paper, mine, ...items];
  return { group: g, items, bind, pick: k => { const hit = k.intersectObjects(ray, true).find(h => h.object.visible && !h.object.material.isShaderMaterial); let o = hit?.object; while (o && !o.userData.opens && o !== g) o = o.parent; return o?.userData.opens ? 'desk:' + o.userData.opens : null; } };
}
