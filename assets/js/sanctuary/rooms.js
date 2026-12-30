// More places around the same altar top: a garden, a temple, a study and Newgrange. Fetched only when a visitor chooses one of them.
// The first three are imagined. Newgrange is a reconstruction: every measure marked "measured" comes from the sources of its entry in data/sanctuary.json.
import * as T from 'three';
import { shared, NOISE, END, flame, motes, beam } from './effects.js';
import { TOP, V, add, map, block, chip, altarBlock, sky, hills, moonrise } from './places.js';

const box = (a, b) => new T.Box3(V(...a), V(...b)), rand = (a, b) => a + Math.random() * (b - a), UP = V(0, 1, 0);
const tinted = (m, color) => { const c = m.clone(); c.color.set(color); return c; };
const flat = (w, d, per) => map(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), per);

// Many copies of one shape in one drawing. each(i) gives where it stands, how it is turned, how large it is and its color.
function many(g, geo, m, n, each, cast = false) {
  const o = new T.InstancedMesh(geo, m, n), at = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), c = new T.Color();
  for (let i = 0; i < n; i++) { const [p, turn, size, color] = each(i); o.setMatrixAt(i, at.compose(p, turn.isQuaternion ? turn : q.setFromEuler(e.set(...turn)), size.isVector3 ? size : V(size, size, size))); if (color) o.setColorAt(i, c.setHSL(...color)); }
  o.castShadow = cast; o.receiveShadow = true; o.frustumCulled = false; g.add(o); return o;
}

function table(g, wood, leg = .06) {  // A plain wooden table
  const across = wood.clone(); for (const k of ['map', 'normalMap']) { across[k] = wood[k].clone(); across[k].rotation = Math.PI / 2; across[k].needsUpdate = true; }
  add(g, block(2.06, .05, .92, 1.3, .008), across, 0, TOP - .025, 0); add(g, block(1.86, .09, .76, 1.3, .006), across, 0, TOP - .095, 0);
  for (const x of [-.93, .93]) for (const z of [-.37, .37]) add(g, block(leg, TOP - .05, leg, .8, .006), wood, x, (TOP - .05) / 2, z);
}

// Still water. It mirrors the sky and the moon, not the things around it.
const water = (geo, top, low, moon) => new T.Mesh(geo, new T.ShaderMaterial({ uniforms: { ...shared, a: { value: new T.Color(top) }, b: { value: new T.Color(low) }, m: { value: moon.clone().normalize() } },
  vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader: `uniform float uTime;uniform vec3 a,b,m;varying vec3 w;${NOISE}
void main(){vec2 q=w.xz*vec2(2.2,5.);float t=uTime*.22;float n1=noise(q+t)+.5*noise(q*2.3-t*1.4+3.)+.25*noise(q*5.1+t*2.),n2=noise(q*1.3-t+7.)+.5*noise(q*2.9+t+1.)+.25*noise(q*6.3-t*2.);vec3 n=normalize(vec3((n1-.87)*.022,1.,(n2-.87)*.04));vec3 d=reflect(normalize(w-cameraPosition),n);
 float k=max(dot(d,m),0.);vec3 c=mix(b,a,smoothstep(0.,.5,d.y))*.75+vec3(.8,.86,.95)*(pow(k,1400.)*1.5+pow(k,160.)*.2+pow(k,24.)*.08);gl_FragColor=vec4(c,1.);${END}}` }));

function branch(limbs, tips, from, dir, long, r, left) {  // A tree, one limb growing out of another
  const to = from.clone().addScaledVector(dir, long); limbs.push([from, dir, long, r]); if (!left) return tips.push(to); if (left < 2) tips.push(from.clone().lerp(to, .6));
  const n = left > 2 ? 3 : 2 + Math.round(Math.random()); for (let i = 0; i < n; i++) branch(limbs, tips, to, dir.clone().multiplyScalar(.9).add(V(rand(-1, 1), rand(-.15, .55), rand(-1, 1)).multiplyScalar(.8)).normalize(), long * rand(.62, .82), r * .62, left - 1);
}

// An unworked slab: uneven faces and worn corners. rough: how far the surface wanders, in meters.
let slabs = 0; function boulder(w, h, d, rough = .03) {
  const geo = new T.BoxGeometry(w, h, d, 14, 18, 4), p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv, k = ++slabs * 2.7;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.abs(x) / w * 2, b = Math.abs(y) / h * 2, c = Math.max(a, b) ** 10;
    uv.setXY(i, (Math.abs(n.getX(i)) > .5 ? z : x) / 1.1 + k, (Math.abs(n.getY(i)) > .5 ? z : y) / 1.1);
    const out = Math.sin(x * 3.1 + k) * Math.cos(y * 2.3 + k * 2) + .5 * Math.sin(x * 7.3 + y * 5.1 + k) + .3 * Math.sin(y * 13 - x * 9 + k);
    p.setXYZ(i, x * (1 - .05 * b ** 6) + rough * .6 * Math.sin(y * 4 + k), y * (1 - .04 * a ** 6) + rough * .5 * Math.sin(x * 5 + k), z * (1 - .3 * c) + rough * out);
  }
  geo.computeVertexNormals(); return geo;
}

// The triple spiral of Newgrange, simplified: three double spirals that meet. Drawn as pecked lines, paler than the stone.
function spirals() {
  const c = document.createElement('canvas'), k = c.getContext('2d'), N = 512; c.width = c.height = N; k.strokeStyle = 'rgba(236,232,216,.95)'; k.lineWidth = 9; k.lineCap = 'round';
  for (const [x, y, a0] of [[170, 185, .3], [345, 190, 2.5], [262, 345, 4.5]]) for (const half of [0, Math.PI]) { k.beginPath(); for (let i = 0; i <= 150; i++) { const a = i / 150 * Math.PI * 5, r = 8 + a * 5.6; k.lineTo(x + Math.cos(a + a0 + half) * r, y + Math.sin(a + a0 + half) * r); } k.stroke(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}

export const ROOMS = {
  async garden(g, tex, q) {
    const [stone, ground, floor, bark, rock] = await Promise.all([tex('stone', { roughness: .95, color: 0xdfe8f6 }), tex('ground', { roughness: 1 }), tex('floor', { roughness: .8, color: 0xc6ccd6 }), tex('bark', { roughness: 1 }), tex('rock', { roughness: .92, color: 0xd2d6dc })]);
    const moon = V(-1.45, 2.05, -13), top = 0x0a1326, low = 0x2b3c55; g.add(sky(top, low, 0x64799a, moon, .55));
    await moonrise(g, moon, 1.0);
    add(g, flat(40, 48, 2.4), ground, 0, -.02, -4, false);
    // The paved terrace, the long pool with its stone edge, and a path on each side of it
    add(g, map(new T.BoxGeometry(5.6, .1, 7.2), 2.1), floor, 0, -.05, 2); altarBlock(g, rock, 1.4);
    const pool = water(new T.PlaneGeometry(1.9, 6).rotateX(-Math.PI / 2), top, low, moon); pool.position.set(0, .06, -5.1); g.add(pool);
    for (const x of [-1, 1]) { add(g, block(.26, .16, 6.5, 1.3, .02), rock, x * 1.08, .05, -5.1); add(g, map(new T.BoxGeometry(.95, .06, 6.6), 2.1), floor, x * 1.7, -.01, -5.1); } for (const z of [-1.98, -8.22]) add(g, block(2.42, .16, .26, 1.3, .02), rock, 0, .05, z);
    // The garden wall, with an open arch at the end of the pool
    const wall = new T.Shape([[-9, 0], [9, 0], [9, 2.5], [-9, 2.5]].map(p => new T.Vector2(...p))), gate = new T.Path(); gate.moveTo(-.75, .01); gate.lineTo(.75, .01); gate.lineTo(.75, 1.45); gate.absarc(0, 1.45, .75, 0, Math.PI, false); gate.lineTo(-.75, .01); wall.holes.push(gate);
    add(g, map(new T.ExtrudeGeometry(wall, { depth: .4, bevelEnabled: false, curveSegments: 32 }), 1.7), stone, 0, 0, -10.4); for (const x of [-1, 1]) { add(g, block(8.4, .14, .6, 1.4, .02), rock, x * 4.9, 2.56, -10.2); add(g, map(new T.BoxGeometry(.4, 2.5, 18.4), 1.7), stone, x * 5.6, 1.25, -1.7); add(g, block(.6, .14, 18.4, 1.4, .02), rock, x * 5.6, 2.56, -1.7);
      add(g, map(new T.BoxGeometry(4.5, 2.5, .4), 1.7), stone, x * 3.35, 1.25, 7.4); add(g, block(4.7, .14, .6, 1.4, .02), rock, x * 3.35, 2.56, 7.4); add(g, block(.5, 2.9, .56, 1.3, .02), rock, x * 1.1, 1.45, 7.4); }
    // Behind the visitor the wall goes on to a wooden door, closed for the night, under a lintel
    add(g, block(2.9, .24, .62, 1.4, .02), rock, 0, 2.98, 7.4); add(g, new T.BoxGeometry(1.75, 2.86, .1), new T.MeshStandardMaterial({ color: 0x2a1d14, roughness: .85 }), 0, 1.43, 7.44); for (let i = 0; i < 7; i++) add(g, block(.225, 2.8, .04, .9, .006), tinted(bark, 0x8a7258), -.72 + i * .24, 1.42, 7.36, false); for (const y of [.55, 2.2]) add(g, new T.BoxGeometry(1.6, .07, .02), new T.MeshStandardMaterial({ color: 0x17161a, roughness: .5, metalness: .8 }), 0, y, 7.33, false);
    // Over the arch the coping rises one step, and cut stones frame the opening
    add(g, block(1.9, .3, .56, 1.4, .02), rock, 0, 2.62, -10.2); add(g, block(2.14, .12, .66, 1.4, .02), rock, 0, 2.83, -10.2); for (let i = 0; i < 11; i++) { const a = (i + .5) / 11 * Math.PI, o = add(g, block(.235, i === 5 ? .4 : .3, .5, 1.1, .012), rock, Math.cos(a) * .9, 1.45 + Math.sin(a) * (i === 5 ? .94 : .9), -10.16); o.rotation.z = a - Math.PI / 2; } for (const x of [-1, 1]) for (let i = 0; i < 3; i++) add(g, block(i % 2 ? .3 : .38, .47, .5, 1.1, .012), rock, x * (i % 2 ? .9 : .94), .24 + i * .48, -10.16);
    // Ivy that has climbed the wall, thickest at the foot and along the top
    const vine = new T.CircleGeometry(.05, 5).scale(.85, 1, 1), climbs = [[-3.4, .9], [-1.9, .5], [2.5, .8], [4.3, 1.1], [-4.8, .7]]; many(g, vine, new T.MeshStandardMaterial({ color: 0x2d432c, roughness: .8, side: T.DoubleSide }), q ? 5200 : 1700, i => { const [x, w] = climbs[i % 5], y = Math.random() ** 1.25 * 2.5, s = w * (1 - y / 3.4) * (.7 + .5 * Math.sin(y * 3 + x)), px = x + (rand(-1, 1) + rand(-1, 1)) / 1.6 * s; return [V(Math.abs(px) < 1.15 && y < 2.4 ? Math.sign(px || 1) * 1.2 : px, y, -9.97 + rand(-.02, .05)), [rand(-.5, .5), rand(-.6, .6), rand(0, 6)], rand(.6, 1.35), [rand(.27, .36), .3, rand(.3, .75)]]; });
    hills(g, 0x111b2b, low, .1, .8, .1);
    // Clipped hedges, thick with leaves, and beds of pale flowers in front of them
    const green = new T.MeshStandardMaterial({ color: 0x31452f, roughness: .9, side: T.DoubleSide }), leaf = new T.CircleGeometry(.04, 5).scale(.6, 1, 1), n = q ? 15000 : 4500;
    for (const x of [-1, 1]) add(g, new T.BoxGeometry(.6, .72, 6.4), new T.MeshStandardMaterial({ color: 0x0d150e, roughness: 1 }), x * 2.72, .36, -5.1);
    many(g, leaf, green, n, i => { const s = i % 2 ? 1 : -1, f = Math.random(); if (i % 9 < 1) return [V(s * (2.72 + rand(-.32, .32)), rand(.02, .74), -1.88 + rand(-.03, .03)), [rand(0, 6), rand(0, 6), rand(0, 6)], rand(.7, 1.4), [rand(.26, .36), .28, rand(.35, .8)]]; const x = f < .4 ? -.31 : f < .85 ? rand(-.32, .32) : .32, y = f < .4 || f >= .85 ? rand(.02, .74) : .73; return [V(s * (2.72 + x) + rand(-.03, .03), y + rand(-.03, .03), rand(-8.35, -1.85)), [rand(0, 6), rand(0, 6), rand(0, 6)], rand(.7, 1.4), [rand(.26, .36), .28, rand(.35, .8)]]; });
    const petal = new T.CircleGeometry(.034, 6).scale(.55, 1, 1).translate(0, .03, 0), white = new T.MeshStandardMaterial({ color: 0xf1f0ea, roughness: .7, side: T.DoubleSide, emissive: 0x2c3442, emissiveIntensity: .5 }), heads = Array.from({ length: q ? 620 : 240 }, (_, i) => V((i % 2 ? 1 : -1) * rand(2.22, 2.42), rand(.16, .46), rand(-8.3, -1.9)));
    for (let i = 0; i < (q ? 170 : 70); i++) heads.push(V((i % 2 ? 1 : -1) * rand(2.95, 4.9), rand(.2, .6), rand(-2.6, i % 5 < 3 ? 1.2 : 6.6)));
    many(g, petal, white, heads.length * 6, i => { const p = heads[i / 6 | 0]; return [p, new T.Quaternion().setFromAxisAngle(UP, (i / 6 | 0) + i * Math.PI / 3).multiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), 1.05)), 1, null]; });
    many(g, new T.CylinderGeometry(.003, .004, 1, 4).translate(0, -.5, 0), green, heads.length, i => [heads[i], [0, 0, 0], V(1, heads[i].y, 1), [.3, .3, .5]]);
    many(g, leaf, green, heads.length * 7, i => { const p = heads[i / 7 | 0]; return [V(p.x + rand(-.09, .09), rand(.02, p.y * .85), p.z + rand(-.09, .09)), [rand(0, 6), rand(0, 6), rand(0, 6)], rand(.9, 1.8), [rand(.27, .36), .3, rand(.35, .75)]]; });
    // Two blossom trees lean in over the path
    const limbs = [], tips = []; branch(limbs, tips, V(-3.75, -.05, -3.3), V(.12, 1, .04).normalize(), 1.35, .13, 4); branch(limbs, tips, V(3.95, -.05, -6), V(-.1, 1, 0).normalize(), 1.3, .12, 4);
    many(g, new T.CylinderGeometry(.62, 1, 1, 8, 1).translate(0, .5, 0), bark, limbs.length, i => { const [p, d, l, r] = limbs[i]; return [p, new T.Quaternion().setFromUnitVectors(UP, d), V(r, l * 1.03, r), null]; }, true);
    const each = q ? 46 : 16; many(g, new T.CircleGeometry(.036, 5), tinted(white, 0xe9dfe2), tips.length * each, i => { const p = tips[i / each | 0], v = V(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize().multiplyScalar(.42 * Math.random() ** .5); return [p.clone().add(v), [rand(0, 6), rand(0, 6), rand(0, 6)], rand(.7, 1.5), null]; });
    // Cypresses beyond the wall
    for (const [x, z, h] of [[-6.6, -13, 6.2], [-4.4, -14, 5.1], [5, -13.5, 5.8], [7.3, -13, 6.6]]) { const c = new T.ConeGeometry(.72, h, 14, 16), p = c.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + .16 * Math.sin(p.getY(i) * 9 + i) - .35 * Math.max(0, -p.getY(i) / h - .3); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } c.computeVertexNormals(); add(g, c, new T.MeshStandardMaterial({ color: 0x18241d, roughness: 1 }), x, h / 2, z, false); }
    return { fog: [0x223147, .034], sun: [0xc3d3f0, 88, V(-3.2, 8.4, -5.2), V(.1, .5, -.7), .74], fill: [0x7a92b6, 0x222b2c, 1.75], air: q && motes(80, box([-3, .2, -5], [3, 2.4, 2]), 0xd5e2f2, 10, .22), env: .5, draft: .6, open: true, bounce: [0x9db5da, 1.1], views: { turn: .62, near: 1.4, far: 3.6, low: 1.47, high: 1.0 } };
  },

  async temple(g, tex, q) {
    const [plaster, wood, floor, rock] = await Promise.all([tex('plaster', { roughness: .96, color: 0xf2f2f4 }), tex('wood', { roughness: .42 }), tex('floor', { roughness: .7 }), tex('rock', { roughness: .9, color: 0xdcd6cc })]);
    const beamWood = tinted(wood, 0xb8a698), sun = V(1.1, 1.9, -14), Z = -3.1, R = 1.28, Y = 1.98;
    g.add(sky(0x4f6f94, 0xc98a5c, 0x8a4a20, sun, .7)); hills(g, 0x2c3743, 0xb98a68, -.3, .95, .09);
    // The end wall and its round window, open to the morning
    const wall = new T.Shape([[-3.6, 0], [3.6, 0], [3.6, 4], [-3.6, 4]].map(p => new T.Vector2(...p))), hole = new T.Path(); hole.absarc(0, Y, R, 0, Math.PI * 2, false); wall.holes.push(hole);
    add(g, map(new T.ExtrudeGeometry(wall, { depth: .22, bevelEnabled: false, curveSegments: 72 }), 2.4), plaster, 0, 0, Z - .22);
    const ring = new T.TorusGeometry(R, .055, 14, 96); add(g, ring, beamWood, 0, Y, Z + .01);
    // Pillars, the beams they carry, and wooden panels between them
    for (const x of [-1, 1]) {
      add(g, map(new T.BoxGeometry(.2, 4, 10), 2.4), plaster, x * 3.3, 2, 1.8);
      for (const z of [-2.85, -.95, .95, 2.85]) { add(g, map(new T.CylinderGeometry(.105, .115, 3.2, 28), .9), beamWood, x * 2.55, 1.68, z); add(g, new T.CylinderGeometry(.17, .2, .1, 28), rock, x * 2.55, .05, z); add(g, block(1.0, .16, .2, .9, .01), beamWood, x * 2.75, 3.32, z); }
      add(g, block(.2, .24, 8, .9, .012), beamWood, x * 2.55, 3.5, 1); add(g, block(.05, .1, 8, .9, .006), beamWood, x * 3.18, 1.0, 1); for (let i = 0; i < 12; i++) add(g, block(.03, .95, .05, .9, .004), beamWood, x * 3.18, .5, -2.9 + i * .5, false);
    }
    for (const z of [-2.85, -.95, .95, 2.85]) add(g, block(5.4, .22, .2, .9, .012), beamWood, 0, 3.7, z); for (let i = 0; i < 9; i++) add(g, block(.09, .1, 8.6, .9, .006), beamWood, -2.4 + i * .6, 3.86, 1, false); add(g, map(new T.BoxGeometry(7, .1, 9), 2.4), plaster, 0, 3.97, 1.2, false); add(g, map(new T.BoxGeometry(7, 4, .2), 2.4), plaster, 0, 2, 6);
    add(g, map(new T.BoxGeometry(7, .1, 10), 1.5), wood, 0, -.05, 1.6); add(g, block(3, .1, 1.7, 2.1, .014), floor, 0, .03, 0); altarBlock(g, rock, 1.4);
    // A cushion on either side, for anyone who would rather sit
    const seat = new T.LatheGeometry([[0, 0], [.26, 0], [.33, .04], [.345, .085], [.32, .135], [.24, .16], [0, .165]].map(p => new T.Vector2(...p)), 48), cloth = new T.MeshStandardMaterial({ color: 0x2b1210, roughness: 1 }); for (const x of [-1, 1]) add(g, seat, cloth, x * 1.85, 0, -.9);
    if (q) g.add(beam(V(.7, 2.7, Z), V(-.5, .1, .9), 1.05, 1.15, 0xffd2a0, .06));
    return { fog: [0xd9b79c, .012], sun: [0xffd0a0, 78, V(2.0, 5.2, -9.4), V(-.25, .35, .1), .3], fill: [0xd9d2d4, 0x6d5546, .95], air: q && motes(80, box([-1.8, .3, -2.8], [1.8, 2.8, 1.8]), 0xffe2bd, 10, .3), env: .7, draft: .2, bounce: [0xf4ebe4, .9], views: { turn: .58, near: 1.35, far: 3.5, low: 1.5, high: 1.0 } };
  },

  async study(g, tex, q) {
    const [plaster, wood] = await Promise.all([tex('plaster', { roughness: .96, color: 0x8d7a66 }), tex('wood', { roughness: .48 })]), dark = tinted(wood, 0x9c8072), Z = -1.85;
    add(g, map(new T.BoxGeometry(8, 3.4, .2), 2.4), plaster, 0, 1.7, Z - .12); for (const x of [-1, 1]) add(g, map(new T.BoxGeometry(.2, 3.4, 9), 2.4), plaster, x * 3.2, 1.7, 2.4); add(g, map(new T.BoxGeometry(8, .2, 9), 2.4), plaster, 0, 3.3, 2.4, false); add(g, map(new T.BoxGeometry(8, 3.4, .2), 2.4), plaster, 0, 1.7, 6.4); add(g, map(new T.BoxGeometry(8, .1, 10), 1.1), wood, 0, -.05, 2.4);
    for (const x of [-2, 0, 2]) add(g, block(.16, .18, 9, .9, .01), dark, x, 3.1, 2.4, false);
    // A window in the middle, with the night behind it
    const night = new T.Mesh(new T.PlaneGeometry(1.1, 1.7), new T.ShaderMaterial({ vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 v;void main(){vec3 c=mix(vec3(.020,.030,.058),vec3(.005,.009,.024),v.y);c+=vec3(.05,.065,.10)*pow(max(1.-length(v-vec2(.72,.78)),0.),5.);gl_FragColor=vec4(c,1.);${END}}` })); night.position.set(0, 1.95, Z + .0); g.add(night);
    for (const x of [-.56, 0, .56]) add(g, block(x ? .09 : .04, 1.8, x ? .14 : .05, .9, .006), dark, x, 1.95, Z + .05); for (const y of [1.08, 2.83]) add(g, block(1.24, .09, .16, .9, .006), dark, 0, y, Z + .06); for (const y of [1.5, 1.95, 2.4]) add(g, block(1.1, .025, .04, .9, .003), dark, 0, y, Z + .04); add(g, block(1.36, .05, .3, .9, .006), dark, 0, 1.02, Z + .13);
    // Shelves on both sides, filled with books that carry no titles
    const books = [], at = [.12, .56, .98, 1.4, 1.82, 2.24, 2.66];
    for (const s of [-1, 1]) { const x0 = s * 1.93, W = 2.36; for (const x of [-W / 2, 0, W / 2]) add(g, block(.05, 2.9, .34, .9, .005), dark, x0 + x, 1.45, Z + .17); add(g, block(W + .14, .1, .4, .9, .012), dark, x0, 2.95, Z + .18); add(g, block(W + .08, .1, .36, .9, .008), dark, x0, .05, Z + .18);
      at.forEach((y, k) => { add(g, block(W, .032, .32, .9, .004), dark, x0, y, Z + .17); if (k === 6) return;
        for (const half of [-1, 1]) { let x = x0 + half * W / 4 - W / 4 + .04; const end = x + W / 2 - .09, gap = (k * 7 + half + s * 3) % 5 === 0 ? rand(.2, .4) : 0; while (x < end - gap) { const w = rand(.022, .058), h = rand(.21, .345), d = rand(.17, .235); if (x + w > end) break; books.push([V(x + w / 2, y + .016 + h / 2, Z + .31 - d / 2), V(w, h, d), Math.random()]); x += w + .0015; } } }); }
    const skins = [[.0, .5, .17], [.02, .42, .12], [.07, .4, .2], [.09, .35, .3], [.36, .25, .13], [.6, .25, .14], [.08, .15, .09]], leather = new T.MeshStandardMaterial({ roughness: .62 }), gilt = new T.MeshStandardMaterial({ color: 0xb58a45, roughness: .35, metalness: .85 });
    const spine = new T.BoxGeometry(1, 1, 1, 6, 1, 1), sp = spine.attributes.position; for (let i = 0; i < sp.count; i++) if (sp.getZ(i) > 0) sp.setZ(i, .5 - .055 * (sp.getX(i) * 2) ** 2); spine.computeVertexNormals();  // Bound books have a rounded back
    many(g, spine, leather, books.length, i => { const [p, s, r] = books[i], c = skins[r * skins.length | 0]; return [p, [0, 0, 0], s, [c[0], c[1], c[2] * rand(.3, .62)]]; }, true);
    const bound = books.filter(b => b[2] * 97 % 1 < .55); many(g, new T.BoxGeometry(1, 1, 1), gilt, bound.length * 2, i => { const [p, s] = bound[i >> 1]; return [V(p.x, p.y + s.y * (i % 2 ? .34 : -.36), p.z + s.z / 2), [0, 0, 0], V(s.x * .98, .004, .003), null]; });
    // A ladder for the upper shelves, leaning against the bookcase on the right
    { const lean = new T.Group(), rail = block(.045, 2.75, .03, .9, .006); for (const x of [-.19, .19]) add(lean, rail, dark, x, 1.36, 0); for (let i = 0; i < 8; i++) add(lean, block(.36, .026, .075, .9, .005), dark, 0, .3 + i * .315, 0); lean.position.set(1.72, 0, Z + .98); lean.rotation.x = -.235; g.add(lean); }
    // The candles of the room itself. They always burn, so the visitor's own can all be put out without losing the place.
    const wax = new T.MeshStandardMaterial({ color: 0xe9dcc0, roughness: .6, emissive: 0x6a3510, emissiveIntensity: .35 });
    for (const [x, y, z, h] of [[-.4, 1.045, Z + .17, .2], [-.28, 1.045, Z + .2, .13], [.38, 1.045, Z + .18, .17], [-2.78, 1.6, -.6, .16], [2.78, 1.6, -.6, .16]]) {
      add(g, new T.CylinderGeometry(.024, .026, h, 20), wax, x, y + h / 2, z, false); add(g, new T.CylinderGeometry(.055, .045, .014, 28), gilt, x, y + .005, z, false); add(g, new T.CylinderGeometry(.0018, .0018, .018, 5), dark, x, y + h + .008, z, false);
      if (Math.abs(x) > 2) { const arm = add(g, new T.CylinderGeometry(.009, .009, .34, 10), gilt, x + Math.sign(x) * .16, y - .012, z, false); arm.rotation.z = Math.PI / 2; const plate = add(g, new T.CylinderGeometry(.07, .07, .014, 28), gilt, x + Math.sign(x) * .3, y, z, false); plate.rotation.z = Math.PI / 2; }
      const f = flame(1); f.position.set(x, y + h + .012, z); f.userData.u.uLife.value = 1; g.add(f);
    }
    table(g, wood, .075); add(g, block(1.8, .2, .03, 1.3, .004), wood, 0, TOP - .2, .36); const rug = add(g, new T.PlaneGeometry(3.3, 2.3).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: 0x3f1512, roughness: 1 }), 0, .006, .1); rug.castShadow = false;
    return { fog: [0x120b07, .03], sun: [0xffa860, 34, V(2.5, 2.75, 2.7), V(-.7, 1.0, -1.2), .62], fill: [0x8a6a50, 0x2c1a10, .85], air: q && motes(70, box([-2, .8, -1.4], [2, 2.6, 1.8]), 0xffcf96, 9, .24), env: .6, draft: .16, bounce: [0xffb27a, 1.0], views: { turn: .55, near: 1.35, far: 3.4, low: 1.47, high: 1.0 } };
  },

  // Newgrange, County Meath, about 3200 BC. The chamber runs from its entrance at z = 1.9 to the back of the end recess at z = -3.3.
  async newgrange(g, tex, q) {
    const [rock, wood] = await Promise.all([tex('rock', { roughness: .96 }), tex('wood', { roughness: .55 })]);
    rock.map = null; rock.color.set(0x6e726f); rock.normalScale.set(1.15, 1.15); const deep = tinted(rock, 0x5c5e59), pale = tinted(rock, 0x8d8a7e);  // One even gray, so that the shape of each stone is seen and not a pattern
    const LONG = 5.2, WIDE = 6.5, HIGH = 6, RECESS = 2.5, FRONT = 1.9, BACK = FRONT - LONG;  // Measured, in meters. The recesses are 2.4 to 2.8 high.
    const slab = (w, h, d, x, z, turn = 0, m = rock, rough = .032) => { const o = add(g, boulder(w, h, d, rough), m, x, h / 2 - .06, z); o.rotation.y = turn; return o; };
    // The standing stones: end recess, the corners beside it, and the two side recesses
    slab(1.55, RECESS, .3, 0, BACK - .15); slab(1.75, RECESS, .26, -.98, -2.45, Math.PI / 2 - .16); const carved = slab(1.75, RECESS, .26, .98, -2.45, -Math.PI / 2 + .16, rock, .006);
    for (const s of [-1, 1]) {
      slab(.8, RECESS + .1, .3, s * 1.27, -1.55, s * -.5); slab(1.75, RECESS, .26, s * 2.4, -1.42, s * -.1, deep); slab(2.1, RECESS, .3, s * (WIDE / 2 + .15), -.35, Math.PI / 2, deep); slab(1.75, RECESS, .26, s * 2.4, .78, s * .1, deep); slab(.75, RECESS, .3, s * 1.62, 1.2, Math.PI / 2 + s * .3);
      const lid = add(g, boulder(2.1, .34, 2.6), rock, s * 2.55, RECESS + .1, -.35); lid.rotation.y = s * .05;
    }
    add(g, boulder(2.7, .36, 2.2), rock, 0, RECESS + .1, -2.55);
    // Behind the stones: the mound, seen only as darkness between them
    add(g, new T.BoxGeometry(9, 7, 11.5), new T.MeshStandardMaterial({ color: 0x0b0a09, roughness: 1, side: T.BackSide }), 0, 3.4, 2, false).receiveShadow = false;
    // The roof: rings of flat slabs, each reaching a little further in than the one below, closed by one stone. The number of rings is ours.
    const shapes = [0, 1, 2, 3].map(() => boulder(1, .34, .95, .026)), rings = 11, foot = RECESS + .3;
    for (let k = 0; k < rings; k++) { const f = k / (rings - 1), y = foot + f * (HIGH - .35 - foot), r = T.MathUtils.lerp(1.62, .42, f ** 1.25), n = Math.max(6, Math.round(r * 7.2));
      for (let i = 0; i < n; i++) { const a = (i + k * .5 + rand(-.08, .08)) / n * Math.PI * 2, o = add(g, shapes[(i * 3 + k) % 4], k % 3 ? rock : deep, Math.sin(a) * (r + .45), y + rand(-.02, .02), -.05 + Math.cos(a) * (r + .45)); o.rotation.set(rand(-.03, .03), a, rand(-.03, .03)); o.scale.set(Math.PI * 2 * (r + .2) / n * 1.06, 1, 1); } }
    add(g, boulder(1.7, .3, 1.7), rock, 0, HIGH + .15, -.05);
    // Basin stones, at their measured sizes: broken in the end recess, one to the left, one on another to the right
    const basin = (w, d, h, x, y, z, m = pale) => { const o = new T.LatheGeometry([[0, -.35], [.3, -.28], [.42, .1], [.47, .5], [.5, .42], [.5, -.5]].map(p => new T.Vector2(p[0], p[1] * h)), 40); const b = add(g, chip(map(o, 1.3), .006, 9), m, x, y + h / 2, z); b.scale.set(w, 1, d); return b; };
    const lying = (w, d, x, z, turn = 0) => { const o = add(g, boulder(w, .16, d, .012), pale, x, .06, z); o.rotation.y = turn; return o; };
    lying(.62, 1.05, -.36, -2.5, .1); lying(.52, .9, .34, -2.35, -.14); lying(.9, 1.2, -2.45, -.35, .06); lying(1.2, 1.8, 2.5, -.35, .04); basin(1.2, 1, .2, 2.5, .13, -.35);
    // The triple spiral, about 30 by 28 cm, on a stone of the end recess
    const cut = spirals(), mark = new T.Mesh(new T.PlaneGeometry(.3, .28), new T.MeshStandardMaterial({ map: cut, emissiveMap: cut, emissive: 0xffffff, emissiveIntensity: .12, transparent: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -4 })); mark.position.set(.1, .15, .16); mark.receiveShadow = true; carved.add(mark);
    add(g, flat(8, 11, 1.9), tinted(rock, 0x4f4a42), 0, 0, 2, false); table(g, wood);
    // Behind the visitor, where the real passage is only about a meter wide, a plain ring of rough stones and a low roof make room for the other stations. They are ours, and the text about this place says so.
    for (const [x, z, a, w] of [[-3.05, 2.0, 1.4, 1.5], [-3.15, 3.5, 1.62, 1.6], [-2.75, 5.0, 2.05, 1.6], [-1.6, 6.0, 2.7, 1.5], [0, 6.3, Math.PI, 1.7], [1.6, 6.0, -2.7, 1.5], [2.75, 5.0, -2.05, 1.6], [3.15, 3.5, -1.62, 1.6], [3.05, 2.0, -1.4, 1.5]]) slab(w, RECESS + .25, .3, x, z, a, deep);
    for (const [x, z, w, d] of [[-2.1, 3.9, 2.7, 5.4], [0, 4.4, 1.9, 4.4], [2.1, 3.9, 2.7, 5.4]]) add(g, boulder(w, .4, d), deep, x, RECESS + .42, z);  // The table is ours, and made of wood so that no one takes it for part of the tomb.
    if (q) g.add(beam(V(.0, 1.05, 3.4), V(0, .12, -3.0), .1, .2, 0xffc27a, .1));
    return { fog: [0x0b0908, .045], sun: [0xffcf9c, 42, V(.5, 2.3, 7.6), V(0, .9, -2.6), .26], fill: [0x9aa0a6, 0x34322f, 1.15], air: q && motes(90, box([-1.3, .2, -2.8], [1.3, 2.6, 1.6]), 0xffd3a0, 10, .3), env: .5, draft: .1, bounce: [0xffdcbc, 1.3], views: { turn: .42, near: 1.35, far: 3.3, low: 1.6, high: 1.08 } };
  }
};
