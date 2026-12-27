// The passage and chamber of Newgrange on a midwinter morning, in three dimensions. A reconstruction, and the page says so.
// Measured: the passage is 18.9 m long and climbs toward the chamber; the chamber is 5.2 m long, 6.5 m wide and 6 m high; the opening above the door is about 90 by 30 cm;
// at its widest the light on the floor is a narrow band (sources: data/museum/origins-of-belief.json, "newgrange-hi" and "newgrange-rte"; data/sanctuary.json, "newgrange").
// Ours: the shape, number and surface of single stones, the brightness of the light, and a passage drawn straight. The real one bends slightly.
import * as THREE from '../../vendor/three/three.module.min.js';
import { clamp } from './timeline.js';

const LONG = 18.9, DEEP = 24.1, floorY = z => 2 * clamp(z / LONG), soft = p => p * p * (3 - 2 * p), mix = (a, b, p) => a + (b - a) * p;

export async function build(ctx) {
  const light = ctx.light(), loader = new THREE.TextureLoader(), bin = [];
  const tex = async (file, colour) => { const t = await loader.loadAsync(ctx.base + 'assets/sanctuary/' + file); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (colour) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; bin.push(t); return t; };
  const [rock, rockN, ground, groundN] = await Promise.all([tex('rock.webp', true), tex('rock-n.webp'), tex('ground.webp', true), tex('ground-n.webp')]);
  const renderer = new THREE.WebGLRenderer({ antialias: !light, powerPreference: 'high-performance' }); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#05060a'); scene.fog = new THREE.FogExp2('#0a0806', .016);
  const camera = new THREE.PerspectiveCamera(58, 16 / 9, .05, 60);
  let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const keep = x => { bin.push(x); return x; };

  // Standing stones: boxes pushed about by a few slow waves, so that no two sides are flat or alike
  const stone = keep(new THREE.MeshStandardMaterial({ map: rock, normalMap: rockN, normalScale: new THREE.Vector2(1.5, 1.5), roughness: .96, color: '#b7a48c' }));
  const shapes = Array.from({ length: 5 }, () => {
    const g = keep(new THREE.BoxGeometry(1, 1, 1, 5, 9, 3)), p = g.attributes.position, a = rnd() * 9, b = rnd() * 9, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const top = v.y > .3 ? (v.y - .3) * .5 : 0; g.attributes.uv.setXY(i, g.attributes.uv.getX(i) * .55 + a, g.attributes.uv.getY(i) * 1.15 + b); p.setXYZ(i, v.x * (1 - top) + Math.sin(v.y * 5 + a) * .05 + Math.sin(v.z * 7 + b) * .03, v.y + Math.sin(v.x * 4 + b) * .03, v.z * (1 - top * .6) + Math.sin(v.y * 6 + b) * .1 + Math.cos(v.x * 5 + a) * .09); }
    g.computeVertexNormals(); return g;
  });
  const put = shapes.map(() => []), at = new THREE.Object3D();
  const slab = (x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0) => { at.position.set(x, y, z); at.scale.set(sx, sy, sz); at.rotation.set(rx, ry, rz); at.updateMatrix(); put[Math.floor(rnd() * shapes.length)].push(at.matrix.clone()); };

  // The passage: about twenty uprights on each side, and roof slabs across them that step up toward the chamber
  for (let i = 0; i < 21; i++) for (const side of [-1, 1]) { const z = .5 + i * .9, tall = 1.75 + 1.5 * soft(clamp((z - 5) / 14)); slab(side * (.72 + rnd() * .1), floorY(z) + tall / 2 - .1, z, .45, tall + .3, .98 + rnd() * .1, (rnd() - .5) * .14, 0, side * (rnd() * .07)); }
  for (let i = 0; i < 16; i++) { const z = 1.7 + i * 1.18, tall = 1.75 + 1.5 * soft(clamp((z - 5) / 14)); slab(0, floorY(z) + Math.max(tall, 2.62 - floorY(z) + .28) + .22, z, 2.3, .42, 1.34, (rnd() - .5) * .1, (rnd() - .5) * .04, (rnd() - .5) * .04); }
  // Around the opening: door jambs, the lintel under it and the slab over it
  slab(0, 1.98, .12, 1.9, .3, .5); slab(0, 2.72, .15, 2.4, .32, 1.1); for (const s of [-1, 1]) slab(s * .66, 2.34, .15, .4, .52, .5);
  // The chamber: great uprights with three recesses, then rings of overlapping slabs that close the roof
  const mid = LONG + 2.6;
  for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, x = Math.sin(a), z = Math.cos(a); if (z < -.86 && Math.abs(x) < .42) continue; const recess = Math.max(0, Math.abs(x) - .8) * 3.2 + Math.max(0, z - .85) * 4, r = 2.05 + recess; slab(x * r * 1.12, 2 + 1.1, mid + z * r, .5, 2.7, .95 + recess * .3, a + Math.PI / 2 + (rnd() - .5) * .2, 0, 0); }
  for (let ring = 0; ring < 9; ring++) { const r = 2.5 * (1 - Math.pow(ring / 9.6, 1.5)), n = Math.max(6, 15 - ring); for (let i = 0; i < n; i++) { const a = (i + ring * .5) / n * Math.PI * 2; if (ring === 0 && Math.cos(a) < -.86) continue; slab(Math.sin(a) * (r + .55), 4.45 + ring * .42, mid + Math.cos(a) * (r + .55), 1.5, .4, 1.45, a, 0, 0); } }
  slab(0, 8.2, mid, 1.8, .4, 1.8);
  shapes.forEach((g, i) => { const m = new THREE.InstancedMesh(g, stone, put[i].length); put[i].forEach((x, k) => m.setMatrixAt(k, x)); scene.add(m); bin.push(m); });

  // The earth floor
  const strip = keep(new THREE.PlaneGeometry(8, 28, 24, 90)); strip.rotateX(-Math.PI / 2); strip.translate(0, 0, 12);
  { const p = strip.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, floorY(z) + (Math.sin(x * 5.1 + z * 2.3) + Math.sin(z * 4.7 - x * 3)) * .012); } strip.computeVertexNormals(); }
  for (const t of [ground, groundN]) t.repeat.set(5, 17);
  scene.add(new THREE.Mesh(strip, keep(new THREE.MeshStandardMaterial({ map: ground, normalMap: groundN, roughness: 1, color: '#8d7a63' }))));

  // The sun: the sky in the opening, the shaft in the air and the band on the floor, whose far end moves with the film
  const gold = new THREE.Color('#ffdca0');
  const sky = new THREE.Mesh(keep(new THREE.PlaneGeometry(1.0, .34)), keep(new THREE.MeshBasicMaterial({ color: '#ffe7b0', fog: false, toneMapped: false }))); sky.position.set(0, 2.32, -.12); scene.add(sky);
  const glow = (vertex, fragment, uniforms) => keep(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms, vertexShader: vertex, fragmentShader: fragment }));
  const reach = { value: 0 }, power = { value: 0 }, plain = 'varying vec2 u;varying float z;void main(){u=uv;vec4 w=modelMatrix*vec4(position,1.);z=w.z;gl_Position=projectionMatrix*viewMatrix*w;}';
  const bandGeo = keep(new THREE.PlaneGeometry(1, 1, 1, 80)); bandGeo.rotateX(-Math.PI / 2);
  { const p = bandGeo.attributes.position; for (let i = 0; i < p.count; i++) { const k = p.getZ(i) + .5, z = 11 + k * 12.6; p.setXYZ(i, p.getX(i) * mix(.62, .34, k), floorY(z) + .035, z); } }
  scene.add(new THREE.Mesh(bandGeo, glow(plain, 'varying vec2 u;varying float z;uniform float r,p;uniform vec3 c;float h(vec2 q){return fract(sin(dot(floor(q),vec2(41.3,289.1)))*43758.5);}void main(){float e=abs(u.x-.5)*2.,g=mix(h(vec2(u.x*26.,z*38.)),h(vec2(u.x*9.,z*13.)),.5);float a=(1.-smoothstep(.55,1.,e+g*.18))*(1.-smoothstep(r-.7,r,z))*smoothstep(11.,12.5,z);gl_FragColor=vec4(c*(.62+g*.5),a*p*.95);}', { r: reach, p: power, c: { value: gold } })));
  const shaftGeo = keep(new THREE.BufferGeometry()), far = [23.4, 2.06];
  { const pos = [], uv = [], idx = []; for (let k = 0; k < 7; k++) { const x = (k / 6 - .5); pos.push(x * .84, 2.2, 0, x * .84, 2.46, 0, x * .3, far[1], far[0] - 3.4, x * .3, far[1] + .05, far[0]); uv.push(0, 0, 0, 1, 1, 0, 1, 1); const b = k * 4; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } shaftGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); shaftGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); shaftGeo.setIndex(idx); }
  scene.add(new THREE.Mesh(shaftGeo, glow(plain, 'varying vec2 u;varying float z;uniform float r,p;uniform vec3 c;void main(){float a=sin(clamp(u.y,0.,1.)*3.1416)*(1.-smoothstep(r-2.,r,z))*mix(1.,.35,u.x);gl_FragColor=vec4(c,a*p*.11);}', { r: reach, p: power, c: { value: gold } })));
  const halo = new THREE.Mesh(keep(new THREE.PlaneGeometry(5, 3.4)), glow(plain, 'varying vec2 u;varying float z;uniform float p;uniform vec3 c;void main(){float d=length((u-.5)*vec2(2.,2.6));gl_FragColor=vec4(c,pow(max(0.,1.-d),3.)*p*.5);}', { p: power, c: { value: gold } })); halo.position.set(0, 2.32, .5); scene.add(halo);
  // Light thrown back from the band onto the stones
  const bounce = [13, 16, 19, 22].map(z => { const l = new THREE.PointLight('#ffbe78', 0, 9, 1.5); l.position.set(0, floorY(z) + .35, z); scene.add(l); return l; });
  const door = new THREE.PointLight('#ffd9a0', 0, 9, 1.6); door.position.set(0, 2.3, 1.1); scene.add(door); scene.add(new THREE.HemisphereLight('#8296b8', '#2a2018', .85));

  let ratio = 1, slow = 0, last = 0, width = 1600, height = 900;
  const size = () => { renderer.setPixelRatio(Math.min(devicePixelRatio || 1, light ? 1 : 1.75) * ratio); renderer.setSize(width, height, false); camera.aspect = width / height; camera.updateProjectionMatrix(); };
  const stats = ctx.stats;
  return {
    canvas: renderer.domElement,
    resize(w, h) { width = w; height = h; size(); },
    render({ at, still }) {
      const p = soft(clamp((at - 2) / 1.35)), q = still ? .72 : p, z = mix(9.5, 22.7, q);  // back along the passage, ahead of the light, into the chamber
      camera.position.set(mix(.12, .34, q), floorY(z) + mix(1.32, 1.05, q), z); camera.lookAt(0, mix(2.2, 2.35, q), mix(0, 6, q));
      reach.value = mix(11, 23.4, soft(clamp((at - 2.35) / 1.0))); power.value = clamp((at - 2.05) * 2.4); door.intensity = 9 * power.value; sky.material.color.set('#ffe7b0').multiplyScalar(.25 + .75 * power.value);
      for (const l of bounce) l.intensity = 7.5 * clamp((reach.value - l.position.z + .8) / 1.5) * power.value;
      const now = performance.now(), took = now - last; last = now; renderer.render(scene, camera);
      if (took > 40 && took < 400) { if (++slow > 25 && ratio > .5) { ratio *= .8; slow = 0; size(); } } else slow = Math.max(0, slow - 1);
      if (stats) { stats.triangles = renderer.info.render.triangles; stats.ratio = ratio; }
    },
    dispose() { for (const x of bin) x.dispose(); renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove(); },
  };
}
