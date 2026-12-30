// What every 3D scene of the museum needs: a renderer that lowers its own sharpness on a slow machine, stones that look like stones, textures, and a way to put it all away.
// A scene file (newgrange.js, gobekli.js) exports build(ctx), builds with this kit and returns kit.finish(draw).
import * as THREE from '../../vendor/three/three.module.min.js';

export async function kit(ctx, { files = {}, background = '#05060a', fog, fov = 50, exposure = 1.15, shadows = false }) {
  const light = ctx.light(), bin = [], keep = x => { bin.push(x); return x; }, loader = new THREE.TextureLoader(), tex = {};
  await Promise.all(Object.entries(files).map(async ([name, file]) => { const t = keep(await loader.loadAsync(ctx.base + file)); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (!/-n\./.test(file)) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; tex[name] = t; }));
  const renderer = new THREE.WebGLRenderer({ antialias: !light, powerPreference: 'high-performance' }); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = exposure;
  if (shadows) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; }
  const scene = new THREE.Scene(); scene.background = new THREE.Color(background); if (fog) scene.fog = new THREE.FogExp2(fog[0], fog[1]);
  const camera = new THREE.PerspectiveCamera(fov, 16 / 9, .05, 160);
  let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;  // the same stones on every visit

  // Boxes pushed about by a few slow waves, so that no two sides are flat or alike. rough: how far from a plain block. taper: how much the top narrows.
  const blocks = (count, { rough = 1, taper = .5, parts = [5, 9, 3], u = .55, v = 1.15 } = {}) => Array.from({ length: count }, () => {
    const g = keep(new THREE.BoxGeometry(1, 1, 1, ...parts)), p = g.attributes.position, a = rnd() * 9, b = rnd() * 9, q = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i); const top = q.y > .3 ? (q.y - .3) * taper : 0; g.attributes.uv.setXY(i, g.attributes.uv.getX(i) * u + a, g.attributes.uv.getY(i) * v + b);
      p.setXYZ(i, q.x * (1 - top) + (Math.sin(q.y * 5 + a) * .05 + Math.sin(q.z * 7 + b) * .03) * rough, q.y + Math.sin(q.x * 4 + b) * .03 * rough, q.z * (1 - top * .6) + (Math.sin(q.y * 6 + b) * .1 + Math.cos(q.x * 5 + a) * .09) * rough); }
    g.computeVertexNormals(); return g;
  });
  const at = new THREE.Object3D();
  const heap = (shapes, material) => {  // many copies of a few shapes, drawn in one go
    const put = shapes.map(() => []);
    return {
      slab(x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0) { at.position.set(x, y, z); at.scale.set(sx, sy, sz); at.rotation.set(rx, ry, rz, 'YXZ'); at.updateMatrix(); put[Math.floor(rnd() * shapes.length)].push(at.matrix.clone()); },
      done(parent = scene) { shapes.forEach((g, i) => { if (!put[i].length) return; const m = keep(new THREE.InstancedMesh(g, material, put[i].length)); m.castShadow = m.receiveShadow = shadows; put[i].forEach((x, k) => m.setMatrixAt(k, x)); parent.add(m); }); },
    };
  };
  const sharp = document.documentElement.classList.contains('oa-lite') ? 1 : light ? 2 : 1.75;  // a phone's picture is small: twice its size is still fewer points than a computer's
  let ratio = 1, held = true, slow = 0, last = 0, width = 1600, height = 900;
  const size = () => { renderer.setPixelRatio(Math.min(devicePixelRatio || 1, sharp) * (held ? 1 : ratio)); renderer.setSize(width, height, false); camera.aspect = width / height; camera.updateProjectionMatrix(); };
  const finish = draw => ({
    canvas: renderer.domElement,
    resize(w, h) { width = w; height = h; size(); },
    render(m) {
      const rest = !ctx.playing?.(); if (rest !== held) { held = rest; if (ratio < 1) size(); }  // a picture that is held still is drawn in full
      draw(m); const now = performance.now(), took = now - last; last = now; renderer.render(scene, camera);
      if (held) slow = 0; else if (took > 40 && took < 400) { if (++slow > 25 && ratio > .5) { ratio *= .8; slow = 0; size(); } } else slow = Math.max(0, slow - 1);
      if (ctx.stats) { ctx.stats.triangles = renderer.info.render.triangles; ctx.stats.ratio = ratio; }
    },
    dispose() { for (const x of bin) x.dispose(); renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove(); },
  });
  return { THREE, light, tex, renderer, scene, camera, rnd, keep, blocks, heap, finish };
}
export const soft = p => { p = p < 0 ? 0 : p > 1 ? 1 : p; return p * p * (3 - 2 * p); }, mix = (a, b, p) => a + (b - a) * p;
