// Building D at Göbekli Tepe, in three dimensions, as it may have stood in use. A reconstruction, and the page says so.
// Published: an oval about 14 m across inside; 11 pillars found in its wall and room for a twelfth (Schmidt expected 12); pillars in the wall 3 to 4 m tall, a wall preserved to over 3 m, a bench around its foot;
// two pillars of 5.5 m in the middle, facing south, on pedestals 20 to 30 cm high cut from the bedrock floor, with arms, hands and a belt (sources: data/museum/origins-of-belief.json, "gobekli-plan" and "gobekli-dai").
// Ours: the exact places in the ring, the shape and color of single stones, the evening light and the fire. Left out: the animal carvings, because we have no measured drawing of them. Left open: whether there was a roof. Nobody knows.
import { clamp } from './timeline.js';
import { kit, soft, mix } from './solid.js';

export async function build(ctx) {
  const k = await kit(ctx, { files: { pale: 'assets/sanctuary/plaster.webp', rock: 'assets/sanctuary/rock.webp', rockN: 'assets/sanctuary/rock-n.webp', ground: 'assets/sanctuary/ground.webp', groundN: 'assets/sanctuary/ground-n.webp' }, background: '#1a2030', fog: ['#2a2a34', .012], fov: 46, exposure: 1.05, shadows: true });
  const { THREE, scene, camera, rnd, keep, light, tex: { pale, rock, rockN, ground, groundN } } = k;
  const lime = keep(new THREE.MeshStandardMaterial({ map: pale, normalMap: rockN, normalScale: new THREE.Vector2(.9, .9), roughness: .9, color: '#e6d5b4' }));
  const wall = keep(new THREE.MeshStandardMaterial({ map: pale, normalMap: rockN, normalScale: new THREE.Vector2(1.3, 1.3), roughness: .96, color: '#b09a78' }));

  // The sky after sunset: a dome from ember to deep blue, and the stars that come out as the film moves on
  const dusk = { value: 0 }, dome = new THREE.Mesh(keep(new THREE.SphereGeometry(120, 32, 16)), keep(new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { d: dusk }, vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 v;uniform float d;float h(vec3 q){return fract(sin(dot(q,vec3(12.99,78.23,37.72)))*43758.55);}void main(){float y=max(v.y,0.),w=pow(max(0.,dot(normalize(vec3(v.x,0.,v.z)),vec3(-1.,0.,0.))),2.);vec3 c=mix(vec3(.19,.2,.3),vec3(.022,.035,.085),smoothstep(0.,.65,y));c+=vec3(.95,.36,.1)*w*exp(-y*7.)*(1.-d*.65)+vec3(.34,.15,.09)*exp(-y*9.)*(1.-d*.7);vec3 g=floor(v*260.),o=fract(v*260.)-.5;float s=step(.9965,h(g))*h(g+3.)*(1.-smoothstep(.12,.42,length(o)));c+=vec3(s)*smoothstep(.08,.4,y)*d;gl_FragColor=vec4(c,1.);}' })));
  scene.add(dome);

  // The bedrock floor, smoothed by its builders, and the hill outside the wall
  for (const t of [ground, groundN]) t.repeat.set(26, 26);
  const disc = keep(new THREE.CircleGeometry(9.4, 64)); disc.rotateX(-Math.PI / 2);
  const floor = new THREE.Mesh(disc, keep(new THREE.MeshStandardMaterial({ map: rock, normalMap: groundN, normalScale: new THREE.Vector2(.25, .25), roughness: .86, color: '#e2cda6' }))); floor.receiveShadow = true; scene.add(floor);
  const hillGeo = keep(new THREE.RingGeometry(7.5, 70, 72, 24)); hillGeo.rotateX(-Math.PI / 2);
  { const p = hillGeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z); p.setY(i, r < 9 ? 3.0 : 3.05 - Math.pow((r - 9) / 26, 1.5) * 4 + Math.sin(x * .7 + z * .3) * .16 + Math.sin(z * .9) * .12); } hillGeo.computeVertexNormals(); }
  const hill = new THREE.Mesh(hillGeo, keep(new THREE.MeshStandardMaterial({ map: rock, normalMap: groundN, roughness: 1, color: '#b89a6c' }))); hill.receiveShadow = true; scene.add(hill);

  // The wall of field stones, laid in courses, and the bench along its foot
  const stones = k.heap(k.blocks(6, { rough: .8, taper: .25, parts: [3, 3, 3], u: .35, v: .14 }), wall), OX = 7.25, OZ = 6.7;
  for (let row = 0; row < 13; row++) for (let i = 0; i < 74; i++) {
    const a = (i + (row % 2) * .5 + rnd() * .25) / 74 * Math.PI * 2, out = .28 + rnd() * .12; if (row === 12 && rnd() < .3) continue;
    stones.slab(Math.sin(a) * (OX + out), .14 + row * .24, Math.cos(a) * (OZ + out), .62 + rnd() * .2, .25 + rnd() * .05, .6, a, 0, (rnd() - .5) * .07);
  }
  for (let i = 0; i < 40; i++) { const a = (i + rnd() * .1) / 40 * Math.PI * 2; stones.slab(Math.sin(a) * (OX - .42), .27, Math.cos(a) * (OZ - .42), 1.2, .56, .95, a, 0, 0); }
  stones.done();

  // A T-shaped pillar: a tall slab, thin when seen from the front, under a longer head. Its narrow side is its front.
  const slabs = k.blocks(4, { rough: .16, taper: .03, parts: [4, 14, 4], u: .8, v: 1.6 }), heads = k.blocks(4, { rough: .2, taper: .12, parts: [8, 4, 3], u: 1, v: .5 });
  // The surface is laid on by real size, about 1.6 m to a picture, so that a tall stone does not look like stretched timber
  const cut = (shape, sx, sy, sz) => { const g = keep(shape.clone()); g.scale(sx, sy, sz); g.computeVertexNormals(); const q = g.attributes.position, n = g.attributes.normal, a = rnd(), b = rnd(); for (let i = 0; i < q.count; i++) { const side = Math.abs(n.getX(i)) > Math.abs(n.getZ(i)); g.attributes.uv.setXY(i, (side ? q.getZ(i) : q.getX(i)) / 1.6 + a, q.getY(i) / 1.6 + b); } return g; };
  const mesh = (g, sx, sy, sz, x, y, z) => { const m = new THREE.Mesh(cut(g, sx, sy, sz), lime); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
  const pillar = (x, z, turn, tall, n) => { const g = new THREE.Group(), deep = tall * .23, thick = tall * .075, head = tall * .19; g.add(mesh(slabs[n % 4], thick, tall - head * .8, deep, 0, (tall - head) / 2, 0), mesh(heads[n % 4], thick * 1.12, head, deep * 1.95, 0, tall - head / 2, deep * .12)); g.position.set(x, 0, z); g.rotation.y = turn; scene.add(g); return g; };
  for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * Math.PI * 2, x = Math.sin(a) * (OX - .25), z = Math.cos(a) * (OZ - .25); pillar(x, z, Math.atan2(-x, -z), 3.35 + rnd() * .5, i); }  // each looks toward the middle

  // The pair in the middle. Arms bend at the elbow and the fingers meet above a belt.
  const pedestal = k.heap(k.blocks(2, { rough: .25, taper: .1, parts: [6, 2, 4] }), wall); for (const s of [-1, 1]) pedestal.slab(s * 1.35, .1, 0, 1.25, .28, 2.3); pedestal.done();
  const limb = keep(new THREE.CapsuleGeometry(.5, 1, 3, 8)), band = keep(new THREE.BoxGeometry(1, 1, 1));
  const twins = [-1, 1].map(s => {
    const g = pillar(s * 1.35, 0, 0, 5.5, s + 1); g.position.y = .22; const t = 5.5 * .075 / 2, d = 5.5 * .23 / 2;
    for (const side of [-1, 1]) {
      const x = side * (t + .012), bar = (y1, z1, y2, z2, w) => { const m = new THREE.Mesh(limb, lime), long = Math.hypot(y2 - y1, z2 - z1); m.scale.set(.09, long / 2, w); m.position.set(x, (y1 + y2) / 2, (z1 + z2) / 2); m.rotation.x = Math.atan2(z2 - z1, y2 - y1); m.castShadow = true; g.add(m); };
      bar(3.75, -.12, 2.75, -.3, .17); bar(2.75, -.3, 2.05, d - .05, .15);  // upper arm and forearm
      for (let f = 0; f < 5; f++) { const m = new THREE.Mesh(limb, lime); m.scale.set(.036, .075, .05); m.rotation.z = Math.PI / 2; m.position.set(side * .1, 2.12 - f * .062, d + .012); g.add(m); }
    }
    const belt = new THREE.Mesh(band, lime); belt.scale.set(t * 2 + .05, .17, d * 2 + .05); belt.position.set(0, 1.56, 0); belt.castShadow = true; g.add(belt);
    for (const v of [-1, 1]) { const m = new THREE.Mesh(band, lime); m.scale.set(.05, .62, .04); m.position.set(v * .055, 3.72, d + .015); m.rotation.z = v * -.17; g.add(m); }  // the lines at the neck
    return g;
  });

  // Light: what is left of the sun in the west, and one fire on the floor
  scene.add(new THREE.HemisphereLight('#9fb0dc', '#6b5238', 2.1));
  const sun = new THREE.DirectionalLight('#ff9a58', 2.6); sun.position.set(-22, 9, 5); sun.castShadow = true; sun.shadow.mapSize.set(light ? 1024 : 2048, light ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 60 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; scene.add(sun);
  const fire = new THREE.PointLight('#ff9a4a', 0, 17, 1.5); fire.position.set(.2, .7, 3.3); scene.add(fire);
  const ember = new THREE.Sprite(keep(new THREE.SpriteMaterial({ color: '#ffb46a', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, map: glowMap(THREE, keep) }))); ember.position.set(.2, .32, 3.3); scene.add(ember);
  const logs = k.heap(k.blocks(2, { rough: .4, parts: [2, 2, 2] }), keep(new THREE.MeshStandardMaterial({ color: '#1d1510', roughness: 1 }))); for (let i = 0; i < 5; i++) logs.slab(.2 + Math.cos(i * 1.3) * .12, .08 + (i > 2 ? .08 : 0), 3.3 + Math.sin(i * 1.3) * .12, .09, .09, .62, i * 1.26); logs.done();

  // One slow move, the way the words go: from the hands of the two figures, seen from the height of a person, back and up over the wall until the whole ring lies below. Meanwhile the evening ends.
  const path = new THREE.CatmullRomCurve3([[-.5, 1.65, 3.9], [-.8, 2.5, 4.7], [-2.7, 5.9, 7.8], [-8.6, 9.2, 14.2]].map(p => new THREE.Vector3(...p))), look = new THREE.CatmullRomCurve3([[.75, 2.75, 0], [.3, 2.7, 0], [0, 1.7, 0], [0, 1.1, 0]].map(p => new THREE.Vector3(...p))), v = new THREE.Vector3();
  return k.finish(({ p, still, local }) => {
    const q = still ? .5 : soft(clamp(p)); path.getPoint(q, camera.position); camera.lookAt(look.getPoint(q, v)); dusk.value = still ? .3 : q; sun.intensity = mix(6.5, 1.6, q);
    const f = still ? 1 : .88 + .07 * Math.sin(local * 9.1) + .05 * Math.sin(local * 14.7 + 1); fire.intensity = mix(16, 46, q) * f; ember.scale.setScalar(1.15 * f);
  });
}
function glowMap(THREE, keep) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.25, '#ffb766'); r.addColorStop(.6, '#a63d0a55'); r.addColorStop(1, '#0000'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return keep(new THREE.CanvasTexture(c)); }
