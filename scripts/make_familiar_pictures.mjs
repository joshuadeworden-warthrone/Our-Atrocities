// The pictures of the familiars in the panel where someone chooses one, taken from the models themselves (assets/js/sanctuary/familiar.js).
// Run after a change of a model: python3 -m http.server 8765 (repo root), then node scripts/make_familiar_pictures.mjs
import { createRequire } from 'node:module'; import { writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright'), b = await chromium.launch(), p = await b.newPage({ viewport: { width: 640, height: 256 } }), base = process.env.OA_BASE || 'http://127.0.0.1:8765/';
await p.route('**/familiar-picture', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><script type="importmap">{"imports":{"three":"/assets/vendor/three/three.module.min.js"}}</script><canvas id="c" width="640" height="256"></canvas>' })); await p.goto(base + 'familiar-picture');
for (const [kind, coat, turn, high, far] of [['cat', 'black', .45, .18, .92], ['owl', 'brown', .22, .18, .9], ['raven', 'black', -1.0, .16, .95]]) {
  const url = await p.evaluate(async ([kind, coat, turn, high, far]) => {
    const T = await import('three'), { familiar } = await import('/assets/js/sanctuary/familiar.js'), r = new T.WebGLRenderer({ canvas: document.getElementById('c').cloneNode(), antialias: true, preserveDrawingBuffer: true }), s = new T.Scene(), e = new T.Scene(); r.setSize(640, 256, false); r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.25; r.shadowMap.enabled = true; s.background = new T.Color(0x15100c);
    const glow = (c, i, x, y, z, w, h) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); }; glow(0xffa65a, 9, -4, 2, 3, 1.3, 2.2); glow(0xffb56e, 7, 4.5, 1.6, 2, 1, 2); glow(0x9db4dd, 2.4, 1, 7, -1, 7, 5); glow(0x4a3524, 1.6, 0, -5, 0, 9, 9); s.environment = new T.PMREMGenerator(r).fromScene(e, .035).texture;
    for (const [c, i, x, y, z] of [[0xffa862, 1.5, -.6, .45, .7], [0xffc48a, .8, .7, .5, .5], [0x9db4dd, 1.1, .3, .8, -.7]]) { const l = new T.PointLight(c, i, 9, 2); l.position.set(x, y, z); s.add(l); } s.add(new T.HemisphereLight(0x8a8a90, 0x4c3a30, 2));
    const wall = new T.Mesh(new T.PlaneGeometry(4, 3), new T.MeshStandardMaterial({ color: 0x5a4636, roughness: 1 })); wall.position.z = -.75; s.add(wall); const cam = new T.PerspectiveCamera(26, 2.5, .02, 20); cam.position.set(0, high + .1, far); cam.lookAt(0, high, 0);
    const g = await familiar({ kind, look: { fur: coat, coat }, level: 'high', bodies: [kind] }), u = g.userData; await u.load(kind); u.dress({ fur: coat, coat }); u.animal.rotation.y = turn; u.shared.uEye.value.set(.8, .35, 0); u.shared.uWing.value = 0; u.figures[kind].look(kind === 'raven' ? .2 : -turn, 0, 0); s.add(g); s.updateMatrixWorld(true); r.render(s, cam); return r.domElement.toDataURL('image/webp', .86);
  }, [kind, coat, turn, high, far]);
  writeFileSync(`assets/sanctuary/familiars/${kind}.webp`, Buffer.from(url.split(',')[1], 'base64')); console.log(kind);
}
await b.close();
