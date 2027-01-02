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
    done(name) { g.traverse(o => { if (o.isMesh && !o.material.isShaderMaterial) o.receiveShadow = true; }); return { group: g, items, pick: k => { const seen = o => !o || o.visible && seen(o.parent), hit = k.intersectObjects(ray, true).find(h => seen(h.object) && !h.object.material.isShaderMaterial); let o = hit?.object; while (o && !o.userData.opens) o = o.parent; return o ? `${name}:${o.userData.opens}` : null; } }; } };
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
  // On the bench: the tray in the middle, where the things of the chosen ritual are laid out, the page that names them, a mortar, a bowl, and a lamp to see by
  const mortar = s.piece('mortar', -.5, .1, { holds: 'herbs', size: 1.2 }, .6), bowl = s.piece('bowl', -.72, .17, { finish: 'copper', size: .9 }), tray = s.piece('tray', -.06, .09, { finish: 'dark', size: 1.4 }), quill = s.piece('quill', .7, .1, {}, -.3); s.piece('lamp', -.72, -.12, { on: true }, .7); s.piece('taper', .79, -.2, { on: true, finish: 'ivory' });
  const c = document.createElement('canvas'), x = c.getContext('2d'), font = (px, more = '') => `${more} ${px}px "Source Serif 4", Georgia, serif`; c.width = 768; c.height = 1056;
  // The page: what the ritual is called, and its things with a tick for each that is here. Before one is chosen it only says what to do.
  function write({ title, rows }) {
    x.fillStyle = '#e2d3b0'; x.fillRect(0, 0, 768, 1056); for (let i = 0; i < 1600; i++) { x.fillStyle = `rgba(110,78,36,${.06 * Math.abs(Math.sin(i * 7.7))})`; x.fillRect(Math.abs(Math.sin(i * 12.9)) * 768, Math.abs(Math.sin(i * 78.2)) * 1056, 21, 2.4); }
    x.strokeStyle = '#a8782a'; x.lineWidth = 4; x.strokeRect(46, 46, 676, 964); x.fillStyle = '#2b1a10'; x.textAlign = 'center'; x.font = font(74, '700'); const lines = ['']; for (const w of title.split(' ')) { const l = `${lines.at(-1)} ${w}`.trim(); if (x.measureText(l).width < 590) lines[lines.length - 1] = l; else lines.push(w); } lines.forEach((l, i) => x.fillText(l, 384, 160 + i * 72)); let y = 190 + lines.length * 72;
    x.fillStyle = '#8a1c1c'; x.fillRect(244, y - 46, 280, 4); x.textAlign = 'left'; const step = Math.min(104, (950 - y) / Math.max(1, rows.length)); x.font = font(Math.min(60, step * .66), '600'); y += step * .55;
    for (const [name, on] of rows) { x.strokeStyle = '#2b1a10'; x.lineWidth = 4; const b = Math.min(40, step * .5); x.strokeRect(92, y - b * .8, b, b); if (on) { x.strokeStyle = '#8a1c1c'; x.lineWidth = 9; x.beginPath(); x.moveTo(98, y - b * .4); x.lineTo(92 + b * .45, y); x.lineTo(100 + b, y - b); x.stroke(); } x.fillStyle = on ? '#2b1a10' : 'rgba(43,26,16,.8)'; x.fillText(name, 164, y, 530); y += step; }
  } write({ title: '', rows: [] });
  const ink = new T.CanvasTexture(c); ink.colorSpace = T.SRGBColorSpace; ink.anisotropy = 8; const leaf = new T.PlaneGeometry(.25, .344, 10, 10).rotateX(-Math.PI / 2), q = leaf.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, .002 + .014 * Math.max(0, (q.getX(i) - q.getZ(i) * .7) * 4.8 - .85) ** 2); leaf.computeVertexNormals(); const page = s.add(mesh(leaf, new T.MeshStandardMaterial({ map: ink, roughness: .95, side: T.DoubleSide })), .45, .001, .15, -.1);
  // Under the bench: two crocks and a folded cloth
  const crock = lathe([[0, 0], [.1, 0], [.135, .05], [.14, .16], [.11, .235], [.1, .25], [.108, .262], [.095, .262], [.09, .24]]), clay = worn(mat(0x6b4630, .8), 'clay'); for (const [x_, k] of [[-.5, 1], [-.2, .82]]) { const o = mesh(crock, clay); o.position.set(x_, .254, -.02); o.scale.setScalar(k); g.add(o); } const linen = worn(mat(0x5a1014, .95), 'clay'); for (let i = 0; i < 4; i++) g.add(box(.36 - i * .006, .032, .26 - i * .006, linen, .42, .272 + i * .033, 0));
  s.opens('path', page); s.opens('write', quill); s.opens('shelf', ...jars, ...more, mortar, bowl); 
  // What lies on the open tray and does not stand on the altar now (apothecary.js). It lies here as it lies in the panel.
  const lain = new T.Group(); lain.position.set(-.06, .0172, .09); top.add(lain); s.opens('tray', tray, lain); let was = '';
  // A thing that is still on the shelf has a gold ring where it will lie. A touch on the ring brings it.
  const gold = new T.MeshStandardMaterial({ color: 0xe0b65e, emissive: 0x8a5a14, emissiveIntensity: .9, metalness: .6, roughness: .35 }), veil = new T.MeshBasicMaterial({ color: 0xe0b65e, transparent: true, opacity: .1, depthWrite: false }); let plan = '';
  const ring = (r, key) => { const g = new T.Group(), a = new T.Mesh(new T.TorusGeometry(r, .0024, 6, 48).rotateX(Math.PI / 2), gold), b = new T.Mesh(new T.CircleGeometry(r, 40).rotateX(-Math.PI / 2), veil); a.position.y = .003; b.position.y = .002; g.add(a, b); g.userData.opens = `need:${key}`; g.userData.ring = true; return g; };
  return { ...s.done('studio'), lay(things, now) {
    const key = JSON.stringify([things.map(({ id, ...o }) => o), now?.missing]), words = JSON.stringify(now && [now.title, now.rows]); let other = false; if (now && words !== plan) { plan = words; write(now); ink.needsUpdate = other = true; } if (key === was) return other; was = key;
    for (const g of [...lain.children]) { lain.remove(g); if (g.userData.ring) g.traverse(m => m.geometry?.dispose()); else drop(g); }
    for (const o of things) { const g = build(o); g.position.set(o.x, 0, o.z); g.rotation.y = -o.turn * Math.PI / 180; g.traverse(m => { if (m.isMesh && !m.material.isShaderMaterial) m.receiveShadow = true; }); lain.add(g); }
    for (const { key, x, z, r } of now?.missing || []) { const g = ring(r * .9, key); g.position.set(x, 0, z); lain.add(g); }
    return true; } };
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
  const deck = s.piece('deck', -.02, .02, {}, .06, .001), oracle = s.piece('oracle', -.33, .14, {}, .5, .001), runes = s.piece('runes', .3, .16, {}, -.2, .001), coins = s.piece('coins', .2, .4, {}, .3, .001), mirror = s.piece('mirror', 0, -.36, { finish: 'dark' }, 0, .001), stone = s.piece('crystal', -.36, -.2, { finish: 'smoke' }, .4, .001); const weight = s.piece('pendulum', .37, -.18, { finish: 'brass' }, -.4, .001); s.piece('taper', -.2, -.42, { on: true, finish: 'red' }, 0, .001); s.piece('taper', .2, -.42, { on: true, finish: 'red' }, 0, .001);
  s.opens('tarot', deck); s.opens('oracle', oracle); s.opens('runes', runes); s.opens('iching', coins); s.opens('scrying', mirror); s.opens('pendulum', weight); s.opens('all', stone);
  return { ...s.done('signs'), lay: laying(s, { tarot: deck, oracle, runes, iching: coins, scrying: mirror, pendulum: weight, all: stone }) };
}

// Each way of asking has the table to itself while someone is with it: its own surface in the middle, its things at the side, the rest put away. The two candles always stand at the back.
// kind: a way of asking, or null for the table with something of everything on it. The surfaces are made the first time they are needed.
function laying(s, own) {
  const home = Object.fromEntries(Object.entries(own).map(([k, o]) => [k, [o.position.clone(), o.rotation.y, o.scale.x]])), made = {}; let was = null;
  const paint = (w, h, f) => { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = w; c.height = h; f(x, w, h); const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; return map; };
  const weave = (x, w, h, base, dark, light) => { x.fillStyle = base; x.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 3) { x.fillStyle = i % 6 ? dark : light; x.globalAlpha = .06 + .05 * Math.abs(Math.sin(i * 3.1)); x.fillRect(i, 0, 1.5, h); if (i < h) x.fillRect(0, i, w, 1.5); } x.globalAlpha = 1; };
  // A cloth that was folded before it was spread out: the creases stay a little raised, and the edge does not lie quite flat
  const spread = (w, d, map, lift = .0016) => { const g = new T.PlaneGeometry(w, d, 60, 46).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), edge = Math.max(Math.abs(x) / w, Math.abs(z) / d) * 2, near = v => Math.exp(-((v * 90) ** 2)); p.setXYZ(i, x + Math.sin(z * 34) * .0016, .0035 + lift * (near(x) + near(z)) + lift * .7 * Math.sin(x * 21 + z * 13) ** 2 + Math.max(0, edge - .9) * .012 * (1 + Math.sin(x * 60 + z * 47)), z + Math.sin(x * 29) * .0016); } g.computeVertexNormals(); return mesh(g, new T.MeshStandardMaterial({ map, roughness: .95, side: T.DoubleSide })); };
  const border = (x, w, h, color, ...at) => { x.strokeStyle = color; for (const [o, t] of at) { x.lineWidth = t; x.strokeRect(o, o, w - o * 2, h - o * 2); } }, group = (...all) => { const g = new T.Group(); g.add(...all); return g; }, frame = (w, d, h, t, m) => [box(w, h, t, m, 0, h / 2, -d / 2), box(w, h, t, m, 0, h / 2, d / 2), box(t, h, d + t, m, -w / 2, h / 2, 0), box(t, h, d + t, m, w / 2, h / 2, 0)];
  const wood = worn(mat(0x3a1d10, .45), 'wood');
  const SURFACE = {
    tarot: () => spread(.78, .54, paint(1024, 709, (x, w, h) => { weave(x, w, h, '#5a1015', '#1c0306', '#c0454a'); border(x, w, h, '#c79b4b', [34, 5], [48, 1.6]); })),
    oracle: () => spread(.78, .54, paint(1024, 709, (x, w, h) => { weave(x, w, h, '#16233f', '#050a16', '#6f86b8'); border(x, w, h, '#b9a268', [36, 4], [50, 1.4]); })),
    runes: () => group(spread(.68, .52, paint(1024, 784, (x, w, h) => { weave(x, w, h, '#cdbf9f', '#8a7850', '#f3ead3'); border(x, w, h, '#8e2226', [40, 5], [54, 1.6]); }), .003)),
    iching: () => group(box(.7, .014, .46, worn(mat(0x1a0d0a, .22), 'wood'), 0, .007, 0), ...frame(.7, .46, .022, .012, mat(0x7a1a16, .3)), stalks()),
    geomancy: () => group(box(.7, .008, .5, wood, 0, .004, 0), ...frame(.7, .5, .034, .018, wood), sand()),
    pendulum: () => { const o = mesh(new T.CylinderGeometry(.27, .27, .012, 90), [wood, new T.MeshStandardMaterial({ roughness: .8, map: paint(1024, 1024, (x, w) => { x.fillStyle = '#d9c9a4'; x.fillRect(0, 0, w, w); x.translate(w / 2, w / 2); x.strokeStyle = '#4a2415'; for (const [r, t] of [[470, 8], [448, 2], [300, 2], [150, 2]]) { x.lineWidth = t; x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); } x.lineWidth = 5; x.beginPath(); x.moveTo(-448, 0); x.lineTo(448, 0); x.moveTo(0, -448); x.lineTo(0, 448); x.stroke(); }) }), wood]); o.position.y = .006; return group(o); },
    scrying: () => group(spread(.74, .5, paint(768, 520, (x, w, h) => weave(x, w, h, '#0d0a10', '#000000', '#4a3c55'))), water()),
    astrology: () => group(s.piece('armillary', 0, -.02, { finish: 'brass', size: 1.6 }), s.piece('astrolabe', -.3, .1, { finish: 'brass', size: 1.1 }, .5)),
    numerology: () => group(s.piece('scroll', 0, .04, { size: 1.5 }), s.piece('quill', .3, .02, {}, -.5))
  };
  function stalks() {  // Forty-nine stalks of yarrow, tied in the middle, as they are counted for the I Ching
    const g = new T.Group(), m = mat(0xa98a52, .8), one = new T.CylinderGeometry(.0017, .0023, .34, 5).rotateX(Math.PI / 2), all = new T.InstancedMesh(one, m, 49), q = new T.Object3D(); all.castShadow = true; for (let i = 0; i < 49; i++) { const r = Math.sqrt(i / 49) * .014, a = i * 2.4; q.position.set(Math.cos(a) * r, .017 + Math.sin(a) * r, Math.sin(i * 5.3) * .012); q.rotation.set(Math.sin(i * 3.7) * .03, Math.sin(i * 7.1) * .05, 0); q.updateMatrix(); all.setMatrixAt(i, q.matrix); }
    const tie = mesh(new T.TorusGeometry(.0155, .0026, 8, 26), mat(0x7a1a16, .9)); tie.position.y = .017; g.add(all, tie); g.position.set(-.41, .002, .04); g.rotation.y = .1; return g;
  }
  function sand() {  // Dry sand, smoothed by hand, with a few rows of dots pressed into it
    const map = paint(1024, 720, (x, w, h) => { x.fillStyle = '#b08d5a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const a = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1, b = Math.abs(Math.sin(i * 78.233) * 12543.137) % 1; x.fillStyle = i % 2 ? '#7d6038' : '#d9b987'; x.globalAlpha = .28; x.fillRect(a * w, b * h, 2.4, 2.4); } x.globalAlpha = .2; x.strokeStyle = '#6b4f2b'; x.lineWidth = 5; for (let i = 0; i < 18; i++) { x.beginPath(); x.moveTo(0, i * 42 + 10); x.bezierCurveTo(w * .3, i * 42 - 14, w * .6, i * 42 + 34, w, i * 42 + 6); x.stroke(); }
      x.globalAlpha = 1; [13, 10, 15, 12].forEach((n, r) => { for (let i = 0; i < n; i++) { const u = 60 + i * 21, v = h - 150 + r * 34 + Math.sin(i * 2.3 + r) * 3; x.fillStyle = '#5b4222'; x.beginPath(); x.ellipse(u, v, 5.5, 4.6, 0, 0, 7); x.fill(); x.fillStyle = '#dcbf8e'; x.beginPath(); x.ellipse(u + 1, v + 5, 5, 1.6, 0, 0, 7); x.fill(); } }); });
    const o = mesh(new T.PlaneGeometry(.685, .485).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map, roughness: 1 })); o.position.y = .017; return o;
  }
  const water = () => s.piece('bowl', .37, .05, { finish: 'clay', on: true, size: 1.05 }, 0, .004);
  // Where the things of each way of asking lie beside its surface: x, z, turn, size. What is not named is put away.
  const AT = { tarot: { tarot: [-.47, -.04, .12, 1] }, oracle: { oracle: [-.47, -.04, .16, 1] }, runes: { runes: [.45, -.08, -.3, 1.15] }, iching: { iching: [.43, .02, .3, 1.15] }, geomancy: {}, pendulum: { pendulum: [.4, -.12, -.4, 1.2] }, scrying: { scrying: [0, -.12, 0, 1.7] }, astrology: {}, numerology: {} };
  return kind => {
    if (!SURFACE[kind]) kind = null; if (kind === was) return false; was = kind; if (kind && !made[kind]) { made[kind] = SURFACE[kind](); made[kind].traverse(o => { if (o.isMesh && !o.material.isShaderMaterial) o.receiveShadow = true; }); s.top.add(made[kind]); }
    for (const k in made) made[k].visible = k === kind;
    for (const [k, o] of Object.entries(own)) { const [p, turn, size] = home[k], a = kind && AT[kind][k]; o.visible = !kind || !!a; a ? o.position.set(a[0], .001, a[1]) : o.position.copy(p); o.rotation.y = a ? a[2] : turn; o.scale.setScalar(size * (a ? a[3] : 1)); }
    return true;
  };
}

export async function tables() { if (!known('jar')) await import('./pieces.js'); return { studio: studio(), signs: signs() }; }
