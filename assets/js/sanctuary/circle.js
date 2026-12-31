// The two stations that join the altar and the desk (desk.js) around the visitor: the Ritual Studio behind, and the table for divination on the left. compass.js says where they stand.
// Each is made once and then stands in every place. What lies on them are the altar's own pieces; what can be opened carries the name of what it opens.
import * as T from 'three';
import { M, mat, worn, build, known, mesh, lathe, drop } from './things.js';
import { clean } from './state.js';
import { shade } from './effects.js';

const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const o = mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); return o; };
// A station: its group, the pieces that burn or move, and what a touch on it opens
function station(high) {
  const g = new T.Group(), top = new T.Group(), items = [], ray = []; top.position.y = high; g.add(top);
  const add = (o, x, y, z, turn = 0) => { o.position.set(x, y, z); o.rotation.y = turn; top.add(o); return o; };
  return { g, top, items, add,
    piece(type, x, z, more = {}, turn = 0, y = 0) { const p = build(clean({ things: [{ type, x: 0, z: 0, ...more }] }).things[0]); p.userData.seed = x * 17 + z * 5 + 9; items.push(p); return add(p, x, y, z, turn); },
    opens(name, ...all) { for (const o of all) { o.userData.opens = name; ray.push(o); } },
    done(name) { g.traverse(o => { if (o.isMesh && !o.material.isShaderMaterial) o.receiveShadow = true; }); return { group: g, items, pick: k => { const hit = k.intersectObjects(ray, true).find(h => h.object.visible && !h.object.material.isShaderMaterial); let o = hit?.object; while (o && !o.userData.opens) o = o.parent; return o ? `${name}:${o.userData.opens}` : null; } }; } };
}

// The Ritual Studio: a heavy oak bench with a rack of jars and hanging herbs, where a practice is put together
function studio() {
  const L = 1.72, B = .74, s = station(.86), oak = worn(mat(0x4a2c17, .5), 'board'), dark = worn(mat(0x2a170d, .55), 'wood'), { g, top } = s;
  // Planks with a small gap between them, on square legs with a rail and a low shelf
  for (let i = 0; i < 4; i++) top.add(box(L, .045, B / 4 - .004, oak, 0, -.0225, (i - 1.5) * B / 4)); top.add(box(L + .03, .05, .03, dark, 0, -.027, B / 2 + .012), box(L + .03, .05, .03, dark, 0, -.027, -B / 2 - .012));
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(box(.09, .815, .09, dark, x * (L / 2 - .09), .4075, z * (B / 2 - .07))); for (const z of [-1, 1]) g.add(box(L - .2, .1, .035, dark, 0, .745, z * (B / 2 - .07))); g.add(box(L - .14, .028, B - .1, oak, 0, .24, 0)); g.add((m => { m.scale.set(L * 1.15, 1, B * 1.3); m.position.y = .004; return m; })(shade(1, 1, true)));
  // The rack behind it: two posts, two shelves and a rail for what hangs to dry
  for (const x of [-1, 1]) top.add(box(.05, 1.02, .05, dark, x * (L / 2 - .06), .51, -B / 2 + .06)); for (const y of [.36, .66]) { top.add(box(L - .08, .022, .15, oak, 0, y, -B / 2 + .085)); top.add(box(L - .08, .03, .008, M.gilt, 0, y + .022, -B / 2 + .162)); } top.add(box(L + .04, .04, .06, dark, 0, 1.02, -B / 2 + .06));
  const jars = ['herbs', 'seeds', 'petals', 'salt', 'herbs', 'petals', 'seeds'].map((holds, i) => s.piece('jar', -.66 + i * .22, -B / 2 + .085, { holds, size: [1.1, 1, 1.2, 1, 1.1, .9, 1.2][i] }, i, .371)), more = [s.piece('stone', -.68, -B / 2 + .085, { finish: 'red' }, .4, .671), s.piece('crystal', -.5, -B / 2 + .085, { finish: 'violet', size: .8 }, .2, .671), s.piece('seashell', -.3, -B / 2 + .085, {}, .5, .671), s.piece('jar', .3, -B / 2 + .085, { holds: 'salt', size: 1.2 }, 0, .671), s.piece('crystal', .5, -B / 2 + .085, { finish: 'clear', size: .7 }, 1, .671), s.piece('stone', .67, -B / 2 + .085, { finish: 'pale' }, 2, .671)];
  // Three bundles hang from the rail by a cord, stems up
  for (const [x, finish, turn] of [[-.52, 'violet', .3], [-.05, 'green', 1.2], [.42, 'silver', 2.2]]) { const h = new T.Group(), p = build(clean({ things: [{ type: 'herbs', x: 0, z: 0, finish }] }).things[0]), b = new T.Box3().setFromObject(p), size = b.getSize(new T.Vector3()), mid = b.getCenter(new T.Vector3()); p.position.sub(mid); const lie = new T.Group(); lie.add(p); lie.rotation.z = size.x > size.z ? Math.PI / 2 : 0; if (size.x <= size.z) lie.rotation.x = Math.PI / 2; h.add(lie); const cord = mesh(new T.CylinderGeometry(.0018, .0018, .1, 5), mat(0x8a744c, .9)); cord.position.y = Math.max(size.x, size.z) / 2 + .03; h.add(cord); more.push(s.add(h, x, 1.0 - Math.max(size.x, size.z) / 2 - .07, -B / 2 + .15, turn)); }
  // On the bench: the mortar, a bowl, the tray, the page a practice is written on, and a lamp to see by
  const mortar = s.piece('mortar', -.5, .1, { holds: 'herbs', size: 1.2 }, .6), bowl = s.piece('bowl', -.22, -.06, { finish: 'copper', size: .9 }), tray = s.piece('tray', .5, .09, { finish: 'dark', size: 1.4 }), quill = s.piece('quill', .07, -.13, {}, -.3); s.piece('lamp', -.72, -.12, { on: true }, .7); s.piece('taper', .79, -.2, { on: true, finish: 'ivory' });
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 512; c.height = 704; x.fillStyle = '#e2d3b0'; x.fillRect(0, 0, 512, 704); for (let i = 0; i < 1600; i++) { x.fillStyle = `rgba(110,78,36,${.06 * Math.abs(Math.sin(i * 7.7))})`; x.fillRect(Math.abs(Math.sin(i * 12.9)) * 512, Math.abs(Math.sin(i * 78.2)) * 704, 14, 1.6); }
  x.strokeStyle = '#a8782a'; x.lineWidth = 3; x.strokeRect(34, 34, 444, 636); x.fillStyle = x.strokeStyle = '#2b1a10'; x.lineWidth = 3; for (let i = 0; i < 6; i++) { const y = 130 + i * 88; x.strokeRect(74, y - 22, 26, 26); if (i < 2) { x.save(); x.strokeStyle = '#8a1c1c'; x.lineWidth = 6; x.beginPath(); x.moveTo(78, y - 10); x.lineTo(87, y); x.lineTo(106, y - 28); x.stroke(); x.restore(); } x.fillStyle = 'rgba(43,26,16,.62)'; for (let j = 0, w = 124; w < 430 - (i * 37) % 90; j++) { const l = 22 + Math.abs(Math.sin(i * 5 + j * 3)) * 48; x.fillRect(w, y - 12, l, 5); w += l + 14; } }
  const ink = new T.CanvasTexture(c); ink.colorSpace = T.SRGBColorSpace; ink.anisotropy = 8; const leaf = new T.PlaneGeometry(.2, .275, 10, 10).rotateX(-Math.PI / 2), q = leaf.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, .002 + .014 * Math.max(0, (q.getX(i) - q.getZ(i) * .7) * 6 - .85) ** 2); leaf.computeVertexNormals(); const page = s.add(mesh(leaf, new T.MeshStandardMaterial({ map: ink, roughness: .9, side: T.DoubleSide })), .06, .001, .16, .08);
  // Under the bench: two crocks and a folded cloth
  const crock = lathe([[0, 0], [.1, 0], [.135, .05], [.14, .16], [.11, .235], [.1, .25], [.108, .262], [.095, .262], [.09, .24]]), clay = worn(mat(0x6b4630, .8), 'clay'); for (const [x_, k] of [[-.5, 1], [-.2, .82]]) { const o = mesh(crock, clay); o.position.set(x_, .254, -.02); o.scale.setScalar(k); g.add(o); } const linen = worn(mat(0x5a1014, .95), 'clay'); for (let i = 0; i < 4; i++) g.add(box(.36 - i * .006, .032, .26 - i * .006, linen, .42, .272 + i * .033, 0));
  s.opens('write', page, quill); s.opens('shelf', ...jars, ...more, mortar, bowl); 
  // What lies on the open tray and does not stand on the altar now (apothecary.js). It lies here as it lies in the panel.
  const lain = new T.Group(); lain.position.set(.5, .0172, .09); top.add(lain); s.opens('tray', tray, lain); let was = '';
  return { ...s.done('studio'), lay(things) { const key = JSON.stringify(things.map(({ id, ...o }) => o)); if (key === was) return false; was = key; for (const g of [...lain.children]) drop(g); for (const o of things) { const g = build(o); g.position.set(o.x, 0, o.z); g.rotation.y = -o.turn * Math.PI / 180; g.traverse(m => { if (m.isMesh && !m.material.isShaderMaterial) m.receiveShadow = true; }); lain.add(g); } return true; } };
}

// The table for divination: a round table under a heavy cloth, with the ways of asking laid out on it
function signs() {
  const R = .62, s = station(.77), { g, top } = s, N = 144, rows = [[0, 0], [R * .55, 0], [R - .014, 0], [R - .003, -.004], [R + .004, -.016], [R + .008, -.05], [R + .014, -.16], [R + .03, -.36], [R + .05, -.56], [R + .062, -.735]], P = [], U = [], I = [];
  // The cloth: flat on top, falling in folds that grow deeper toward the floor
  rows.forEach(([r, y], k) => { const fall = Math.max(0, -y) / .735; for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, fold = fall ** .8 * (.036 * Math.sin(a * 13 + Math.sin(a * 3) * 1.3) + .016 * Math.sin(a * 29 + 1.7 * Math.sin(a * 2))), q = r + fold; P.push(Math.sin(a) * q, y, Math.cos(a) * q); const w = (y ? R - y : r) * .5; U.push(.5 + Math.sin(a) * w, .5 - Math.cos(a) * w); if (k && i < N) { const o = k * (N + 1) + i, p = o - N - 1; I.push(p, o, p + 1, o, o + 1, p + 1); } } });
  const cloth = new T.BufferGeometry(); cloth.setAttribute('position', new T.Float32BufferAttribute(P, 3)); cloth.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); cloth.setIndex(I); cloth.computeVertexNormals();
  // On it, in gold thread: a ring of twenty-four marks around an eight-pointed star. It is ours and belongs to no tradition.
  const c = document.createElement('canvas'), x = c.getContext('2d'), W = 1024; c.width = c.height = W; x.fillStyle = '#1b0a12'; x.fillRect(0, 0, W, W); for (let i = 0; i < W; i += 4) { x.fillStyle = `rgba(${i % 8 ? '0,0,0' : '255,220,210'},.05)`; x.fillRect(i, 0, 2, W); x.fillRect(0, i, W, 2); }
  x.translate(W / 2, W / 2); x.strokeStyle = '#b98f45'; const k = W * .5; x.lineCap = 'round'; for (const [r, w] of [[.565, 5], [.545, 2], [.45, 2.500], [.7, 5], [.72, 2]]) { x.lineWidth = w; x.beginPath(); x.arc(0, 0, r * k, 0, 7); x.stroke(); } for (let i = 0; i < 24; i++) { x.save(); x.rotate(i * Math.PI / 12); x.lineWidth = i % 3 ? 2 : 5; x.beginPath(); x.moveTo(0, .47 * k); x.lineTo(0, (i % 3 ? .505 : .53) * k); x.stroke(); x.restore(); } x.lineWidth = 2.5; for (const t of [0, Math.PI / 4]) { x.save(); x.rotate(t); x.strokeRect(-.3 * k, -.3 * k, .6 * k, .6 * k); x.restore(); }
  const thread = new T.CanvasTexture(c); thread.colorSpace = T.SRGBColorSpace; thread.anisotropy = 8; const spread = mesh(cloth, new T.MeshStandardMaterial({ map: thread, roughness: .88, side: T.DoubleSide })); top.add(spread); g.add((m => { m.scale.set(1.9, 1, 1.9); m.position.y = .004; return m; })(shade(1)));
  const deck = s.piece('deck', -.02, .02, {}, .06, .001), oracle = s.piece('oracle', -.33, .14, {}, .5, .001), runes = s.piece('runes', .3, .16, {}, -.2, .001), coins = s.piece('coins', .2, .4, {}, .3, .001), mirror = s.piece('mirror', 0, -.36, { finish: 'dark' }, 0, .001), stone = s.piece('crystal', -.36, -.2, { finish: 'smoke' }, .4, .001); s.piece('pendulum', .37, -.18, { finish: 'brass' }, -.4, .001); s.piece('taper', -.2, -.42, { on: true, finish: 'red' }, 0, .001); s.piece('taper', .2, -.42, { on: true, finish: 'red' }, 0, .001);
  s.opens('tarot', deck); s.opens('oracle', oracle); s.opens('runes', runes); s.opens('iching', coins); s.opens('all', mirror, stone); return s.done('signs');
}

export async function tables() { if (!known('jar')) await import('./pieces.js'); return { studio: studio(), signs: signs() }; }
