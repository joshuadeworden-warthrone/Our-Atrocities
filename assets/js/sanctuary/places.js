// The first five places; rooms.js holds the others. Each builds a room around the same altar top, so what stands on the altar never moves when the place changes.
// All are imagined. None copies a real building or site, and the page says so.
import * as T from 'three';
import { motes, beam } from './effects.js';
export const TOP = .92;  // Height of the altar top

export const V = (x, y, z) => new T.Vector3(x, y, z), box = (a, b) => new T.Box3(V(...a), V(...b));
export const add = (g, geo, m, x = 0, y = 0, z = 0, cast = true) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; g.add(o); return o; };

// Stretch a texture by real size, so a stone is as large on a wall as it is on a step. per = meters for one repeat.
export function map(geo, per) {
  geo = geo.index ? geo.toNonIndexed() : geo; geo.computeVertexNormals();
  const p = geo.attributes.position, n = geo.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const k = i - i % 3, ax = Math.abs(n.getX(k) + n.getX(k + 1) + n.getX(k + 2)), ay = Math.abs(n.getY(k) + n.getY(k + 1) + n.getY(k + 2)), az = Math.abs(n.getZ(k) + n.getZ(k + 1) + n.getZ(k + 2)), x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    uv.set(ay > ax && ay > az ? [x / per, z / per] : ax > az ? [z / per, y / per] : [x / per, y / per], i * 2);
  }
  geo.setAttribute('uv', new T.BufferAttribute(uv, 2)); return geo;
}
export const block = (w, h, d, per, soft = .012) => {  // A block with worn edges
  const s = new T.Shape(), a = w / 2 - soft, b = h / 2 - soft; s.moveTo(-a, -b); s.lineTo(a, -b); s.lineTo(a, b); s.lineTo(-a, b);
  return map(new T.ExtrudeGeometry(s, { depth: d - soft * 2, bevelSize: soft, bevelThickness: soft, bevelSegments: 2 }).translate(0, 0, -d / 2 + soft), per);
};
export function chip(geo, by, scale) {  // Uneven, weathered surface
  const p = geo.attributes.position, v = V(0, 0, 0);
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = by * (Math.sin(v.x * scale + v.y * 3) * Math.cos(v.z * scale * 1.2 + 1) + .5 * Math.sin(v.y * scale * 2.1 + v.x * 5)); p.setXYZ(i, v.x + k, v.y + k * .6, v.z + k * .8); }
  geo.computeVertexNormals(); return geo;
}
export function altarBlock(g, m, per, top = m) {
  add(g, block(2.06, .1, .94, per, .016), top, 0, TOP - .05, 0); add(g, block(1.78, .66, .72, per), m, 0, TOP - .43, -.02); add(g, block(2.0, .16, .9, per, .018), m, 0, .08, 0);
  // Cut stone is finished with mouldings: two rounded steps under the top, and one above the foot, each catching its own line of light and shadow.
  add(g, block(1.96, .045, .86, per, .02), m, 0, TOP - .122, -.01); add(g, block(1.87, .04, .79, per, .018), m, 0, TOP - .164, -.015); add(g, block(1.9, .05, .82, per, .022), m, 0, .185, -.01);
}
export const sky = (top, low, glow, at) => { const o = dome(top, low, glow, at); o.userData.dome = [top, low, glow]; return o; };  // hours.js gives it the colors of another time of day
const dome = (top, low, glow, at) => new T.Mesh(new T.SphereGeometry(60, 48, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new T.Color(top) }, b: { value: new T.Color(low) }, c: { value: new T.Color(glow) }, m: { value: at.clone().normalize() } },
  vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 d;uniform vec3 a,b,c,m;void main(){vec3 n=normalize(d);float h=smoothstep(-.02,.42,n.y);float k=max(dot(n,m),0.);vec3 o=mix(b,a,h)+c*(pow(k,6.)*.35+pow(k,60.)*.6);gl_FragColor=vec4(o,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }));

// The stars themselves: the catalogue of the Observatory, as they stand at this hour over the place whose clocks run like the visitor's own. Brightness, color and place are real; by day they are there too, hidden by the light.
// The view is to the south, or to the north below the equator, where the stars pass highest. Without a network the place opens without them.
async function stars(most) {
  try {
    const [{ unpack, tint }, { sky: turned, mul }, { now }, { guess }] = await Promise.all(['catalog', 'frames', 'time', 'places'].map(f => import(`../observatory/${f}.js`))), here = guess(), up = turned(now(), here.lat, here.lon), way = here.lat < 0 ? 1 : -1;
    const r = await fetch(new URL('../../../data/observatory/stars-1.bin', import.meta.url)); if (!r.ok) throw new Error(r.status);
    const set = unpack(await r.arrayBuffer()), n = Math.min(most, set.n), p = new Float32Array(n * 3), c = new Float32Array(n * 3), s = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const v = mul(up.turn, set.at.subarray(i * 3, i * 3 + 3)), m = set.mag[i], b = Math.min(1.5, .1 + .8 * 10 ** (-.17 * m)); p.set([v[0] * way * 55, v[2] * 55, -v[1] * way * 55], i * 3);
      c.set(tint(set.color[i]).map(k => k * b), i * 3); s[i] = Math.max(1.15, 3.9 - .5 * m);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setAttribute('size', new T.BufferAttribute(s, 1));
    return new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uPx: { value: 1 } }, vertexShader: 'attribute float size;attribute vec3 color;uniform float uPx;varying vec3 k;void main(){k=color*smoothstep(-.02,.16,normalize(position).y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=size*uPx*1.5;}',
      fragmentShader: 'varying vec3 k;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(k*pow(max(1.-d,0.),1.2)*3.4,1.);\n#include <colorspace_fragment>\n}' }));
  } catch (e) { console.info('Sanctuary: the stars could not be fetched.', e.message); return null; }
}

// Four lines of hills, one behind another, each closer to the color of the air
export function hills(g, near, air, y0, tall) {
  for (let k = 0; k < 4; k++) {
    const R = 17 + k * 8, n = 160, geo = new T.PlaneGeometry(1, 1, n, 1), pos = geo.attributes.position;
    for (let i = 0; i <= n; i++) { const a = Math.PI * 1.1 * (i / n) - Math.PI * .05, y = y0 + (k * .55 + (Math.sin(a * 5 + k * 2) + Math.sin(a * 11 + k) * .5 + Math.sin(a * 27 + k * 5) * .16 + Math.sin(a * 61) * .05) * (.34 + k * .24)) * tall; pos.setXYZ(i, -Math.cos(a) * R, y, -Math.sin(a) * R); pos.setXYZ(i + n + 1, -Math.cos(a) * R, -9, -Math.sin(a) * R); }
    const m = new T.MeshBasicMaterial({ color: new T.Color(near).lerp(new T.Color(air), (k / 3.2) ** 1.2), fog: false, side: T.DoubleSide }), o = new T.Mesh(geo, m); o.frustumCulled = false; o.userData.ridge = [near, (k / 3.2) ** 1.2]; g.add(o);
  }
}

// Every place returns what the scene needs to know: its light, its air, and how far the visitor may turn, come close and step back.
export const PLACE = {
  async chamber(g, tex, q) {
    const [stone, floor] = await Promise.all([tex('stone', { roughness: .92, color: 0xc4c2c4 }), tex('floor', { roughness: .62 })]);
    const pale = stone.clone(); pale.color.set(0xe6e0d8); pale.normalScale.set(.5, .5);
    // The wall behind the altar, with an arched recess
    const wall = new T.Shape([[-4, 0], [4, 0], [4, 6], [-4, 6]].map(p => new T.Vector2(...p))), R = 1.32, S = 1.75, hole = new T.Path();
    hole.moveTo(-R, .16); hole.lineTo(R, .16); hole.lineTo(R, S); hole.absarc(0, S, R, 0, Math.PI, false); hole.lineTo(-R, .16); wall.holes.push(hole);
    add(g, map(new T.ExtrudeGeometry(wall, { depth: .34, bevelEnabled: false, curveSegments: 48 }), 1.35), stone, 0, 0, -1.3);
    // Round recess and its half dome
    const cyl = new T.CylinderGeometry(R, R, S - .16, 48, 1, true, Math.PI / 2, Math.PI), dome = new T.SphereGeometry(R, 48, 20, 0, Math.PI, 0, Math.PI / 2);
    const inside = stone.clone(); inside.side = T.BackSide; for (const k of ['map', 'normalMap']) { inside[k] = stone[k].clone(); inside[k].repeat.set(3, 1.2); inside[k].needsUpdate = true; }
    add(g, cyl, inside, 0, (S + .16) / 2, -1.3); const d = add(g, dome.rotateY(Math.PI), inside, 0, S, -1.3); d.castShadow = false;
    // The arch stones around it
    for (let i = 0; i < 15; i++) { const a = (i + .5) / 15 * Math.PI, w = Math.PI * (R + .14) / 15 - .012, o = add(g, block(w, .3, .16, 1.1, .01), pale, Math.cos(a) * (R + .15), S + Math.sin(a) * (R + .15), -.93); o.rotation.z = a - Math.PI / 2; }
    for (const x of [-1, 1]) { for (let i = 0; i < 3; i++) add(g, block(.3, .5, .16, 1.1, .01), pale, x * (R + .15), .42 + i * .53, -.93); add(g, block(.42, .09, .26, 1.1, .012), pale, x * (R + .15), S - .03, -.92); add(g, block(.4, .17, .26, 1.1, .012), pale, x * (R + .15), .085, -.92); }
    for (const x of [-1, 1]) { add(g, map(new T.BoxGeometry(.4, 6, 9), 1.7), stone, x * 3.3, 3, 2.6);
      for (const z of [-.2, 2.6]) { add(g, block(.34, 3.1, .5, 1.4), pale, x * 3.06, 1.55, z); add(g, block(.46, .16, .64, 1.1, .02), pale, x * 3.02, 3.16, z); } }
    add(g, map(new T.BoxGeometry(8, .3, 11), 2.3), floor, 0, -.15, 2.6); add(g, map(new T.BoxGeometry(8, .4, 11), 1.7), stone, 0, 5, 2.6);
    add(g, map(new T.BoxGeometry(8, 6, .4), 1.7), stone, 0, 3, 7.4);
    add(g, block(3.1, .16, 1.75, 2.1, .014), floor, 0, .0, .08); altarBlock(g, pale, 1.3);
    // Candles in two wall niches are only light here; the visitor's own candles stay the center.
    if (q) g.add(beam(V(2.7, 4.6, 1.9), V(-.7, .7, -.35), .16, .62, 0xa9bde8, .05));
    return { fog: [0x0b0806, .05], sun: [0xa9bde8, 40, V(2.9, 4.7, 2.1), V(-.55, .8, -.3), .21], fill: [0x7f8088, 0x46342a, 2.1], air: q && motes(110, box([-1.8, .5, -1], [1.8, 2.8, 1.8]), 0xffd9a0, 11, .32), env: .85, draft: .22, bounce: [0xffc298, 2.2], views: { turn: .62, near: 1.35, far: 3.5, low: 1.42, high: 1.05 } };
  },

  async ruin(g, tex, q) {
    const [rock, floor] = await Promise.all([tex('rock', { roughness: .95 }), tex('floor', { roughness: .85 })]), warm = rock.clone(); warm.color.set(0xd9c7ac);
    const shaft = (h, r) => { const c = new T.CylinderGeometry(r * .84, r, h, 120, 24), p = c.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), l = Math.hypot(x, z); if (l > .01) { const k = 1 - .045 * Math.abs(Math.sin(Math.atan2(z, x) * 10)); p.setX(i, x * k); p.setZ(i, z * k); } } const uv = c.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * h / 1.4); return chip(c, .006, 7); };
    const H = 4.4, col = shaft(H, .34), base = block(.94, .2, .94, 1.4, .02), cap = map(new T.CylinderGeometry(.5, .3, .26, 40), 1.4), slab = block(1.02, .2, 1.02, 1.4, .02);
    [-1, 1].forEach(x => [-1.9, -4.5, -7.1, -9.7, 1.0].forEach((z, i) => {
      const broken = (x < 0 && i === 1) || (x > 0 && i === 4), at = x * 2.45; add(g, base, warm, at, .1, z);
      if (broken) { const s = add(g, shaft(1.9, .34), warm, at, 1.15, z); s.rotation.y = i; return; }
      add(g, col, warm, at, .2 + H / 2, z).rotation.y = i * 1.7; add(g, cap, warm, at, H + .3, z); add(g, slab, warm, at, H + .52, z);
    }));
    for (const x of [-1, 1]) for (const [z, l] of x < 0 ? [[-8.4, 3.9], [-.45, 3.9]] : [[-8.4, 3.9], [-4.5, 3.9], [-1.2, 2.7]]) add(g, chip(block(.8, .62, l, 1.5, .03), .008, 5), warm, x * 2.45, H + .93, z);
    // The far wall and its doorway, open to the evening
    for (const x of [-1, 1]) add(g, chip(block(3.3, 5.2, .8, 1.6, .03), .01, 4), warm, x * 2.65, 2.6, -11.8); add(g, chip(block(3.6, .8, .95, 1.6, .03), .01, 4), warm, 0, 3.75, -11.8);
    add(g, map(new T.BoxGeometry(18, .3, 26), 2.6), floor, 0, -.15, -4);
    add(g, block(3.5, .17, 2.3, 2.1, .02), floor, 0, .05, 0); altarBlock(g, warm, 1.5);
    const f = add(g, shaft(1.5, .33), warm, -1.75, .32, -3.4); f.rotation.set(Math.PI / 2, 0, .9);
    for (let i = 0; i < 16; i++) { const s = .1 + Math.random() * .22, side = i % 2 ? 1 : -1, r = add(g, chip(block(s * 1.5, s, s * 1.2, 1.2, .02), .02, 9), warm, side * (1.5 + Math.random() * 1.1), s * .42, 1 - Math.random() * 9); r.rotation.set(Math.random() * .4, Math.random() * 6, Math.random() * .4); }
    hills(g, 0x54392f, 0x7c5a48, .5, .8); const sun = V(-3, 3.2, -14); g.add(sky(0x2a3850, 0x7c5a48, 0x9a5426, sun));
    if (q) { g.add(beam(V(-3.2, 6.2, -4.6), V(.5, .4, -1.6), .5, 1.25, 0xffc890, .085)); g.add(beam(V(-3.2, 6.4, -7.6), V(.9, .2, -4.6), .5, 1.3, 0xffc890, .07)); }
    return { fog: [0x7c5a48, .068], sun: [0xffc48a, 95, V(-5.2, 7.4, -1.6), V(.1, .7, -.5), .42], fill: [0x6b7690, 0x3b2a1e, 1.0], air: q && motes(170, box([-2.5, .2, -5], [2.5, 4, 2]), 0xffd2a0, 13, .3), env: .8, draft: .5, open: true, bounce: [0xffa868, .8], views: { turn: .6, near: 1.4, far: 3.7, low: 1.45, high: 1.0 } };
  },

  async woodland(g, tex, q) {
    const [bark, ground, rock] = await Promise.all([tex('bark', { roughness: 1 }), tex('ground', { roughness: 1 }), tex('rock', { roughness: .95 })]);
    const land = new T.PlaneGeometry(60, 60, 120, 120).rotateX(-Math.PI / 2), p = land.attributes.position, lift = (x, z) => { const r = Math.hypot(x, z); return (Math.sin(x * .9 + z * .4) * Math.cos(z * .7) * .16 + Math.sin(x * 2.3) * Math.sin(z * 2.1) * .04) * T.MathUtils.smoothstep(r, 1.2, 5) + T.MathUtils.smoothstep(r, 9, 28) * 1.6; };
    for (let i = 0; i < p.count; i++) p.setY(i, lift(p.getX(i), p.getZ(i))); land.computeVertexNormals(); add(g, map(land, 2.4), ground, 0, 0, 0, false);
    const rand = (a, b) => a + Math.random() * (b - a), m = new T.Matrix4(), Q = new T.Quaternion(), trunks = [];
    for (let i = 0; i < 400 && trunks.length < (q ? 95 : 55); i++) { const a = rand(0, 6.283), r = 3.6 + Math.random() ** .8 * 17, x = Math.sin(a) * r, z = Math.cos(a) * r; if ((z > 1 && Math.abs(x) < 2.6) || (Math.abs(x + 1.2) < .8 && z < 0 && r < 12) || trunks.some(t => Math.hypot(t[0] - x, t[1] - z) < 1)) continue; trunks.push([x, z, rand(.11, .3)]); }
    const tg = new T.CylinderGeometry(.62, 1, 1, 14, 18).translate(0, .5, 0), tp = tg.attributes.position; for (let i = 0; i < tp.count; i++) { const y = tp.getY(i), a = Math.atan2(tp.getZ(i), tp.getX(i)), flare = 1 + .9 * Math.exp(-y * 38) * (1 + .35 * Math.sin(a * 4)); tp.setX(i, tp.getX(i) * flare + Math.sin(y * 7) * .25); tp.setZ(i, tp.getZ(i) * flare + Math.cos(y * 5) * .2); } tg.computeVertexNormals(); const u = tg.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 2, u.getY(i) * 9);
    const wood = new T.InstancedMesh(tg, bark, trunks.length), limbs = [], leaves = []; wood.castShadow = wood.receiveShadow = true;
    trunks.forEach(([x, z, r], i) => { const h = rand(9, 13), lean = Q.setFromEuler(new T.Euler(rand(-.05, .05), rand(0, 6), rand(-.05, .05))).clone(); wood.setMatrixAt(i, m.compose(V(x, lift(x, z) - .1, z), lean, V(r, h, r)));
      for (let k = 0; k < 7; k++) { const y = rand(.24, .8) * h, l = rand(.9, 2.4), dir = new T.Euler(rand(.75, 1.3), rand(0, 6.28), 0, 'YXZ'); limbs.push([V(x, y, z), new T.Quaternion().setFromEuler(dir), V(r * .24, l, r * .24)]); const tip = V(0, l * .9, 0).applyEuler(dir).add(V(x, y, z)); for (let n = 0; n < (q ? 34 : 12); n++) leaves.push(tip.clone().add(V(rand(-.75, .75), rand(-.5, .5), rand(-.75, .75)))); } });
    const limb = new T.InstancedMesh(new T.CylinderGeometry(.25, 1, 1, 6, 3).translate(0, .5, 0), bark, limbs.length); limbs.forEach((l, i) => limb.setMatrixAt(i, m.compose(...l))); limb.castShadow = true;
    const leafShape = new T.CircleGeometry(.075, 6).scale(.55, 1, 1), foliage = new T.InstancedMesh(leafShape, new T.MeshStandardMaterial({ color: 0x24361f, roughness: .85, side: T.DoubleSide }), leaves.length);
    leaves.forEach((v, i) => { foliage.setMatrixAt(i, m.compose(v, Q.setFromEuler(new T.Euler(rand(0, 6), rand(0, 6), rand(0, 6))), V(1, 1, 1).multiplyScalar(rand(.7, 1.6)))); foliage.setColorAt(i, new T.Color().setHSL(rand(.22, .33), .35, rand(.35, .75))); });
    // Grass and fern blades, thicker away from the altar
    const blade = new T.PlaneGeometry(.02, 1, 1, 4).translate(0, .5, 0), bp = blade.attributes.position; for (let i = 0; i < bp.count; i++) { const y = bp.getY(i); bp.setX(i, bp.getX(i) * (1 - y * .92)); bp.setZ(i, y * y * .35); } blade.computeVertexNormals();
    const many = q ? 26000 : 7000, grass = new T.InstancedMesh(blade, new T.MeshStandardMaterial({ color: 0x59683f, roughness: .9, side: T.DoubleSide }), many); grass.receiveShadow = true;
    for (let i = 0; i < many; i++) { const a = rand(0, 6.283), r = .95 + Math.random() ** .7 * 8, x = Math.sin(a) * r * 1.15, z = Math.cos(a) * r, clump = .55 + .45 * Math.sin(x * 2.1) * Math.cos(z * 1.7); grass.setMatrixAt(i, m.compose(V(x, lift(x, z) - .01, z), Q.setFromEuler(new T.Euler(rand(-.3, .3), rand(0, 6), rand(-.3, .3))), V(1, rand(.05, .22) * clump + .03, 1))); grass.setColorAt(i, new T.Color().setHSL(rand(.17, .3), .4, rand(.35, .8))); }
    wood.frustumCulled = limb.frustumCulled = foliage.frustumCulled = grass.frustumCulled = false; g.add(wood, limb, foliage, grass);
    rock.color.set(0xb9bcb2); add(g, chip(block(2.12, .2, .98, 1.3, .05), .013, 6), rock, 0, TOP - .1 - .013, 0); for (const x of [-.68, .66]) add(g, chip(block(.42, .78, .66, 1.2, .05), .018, 7), rock, x, .37, 0);
    const moon = V(-2.4, 5.2, -13); g.add(sky(0x0b1424, 0x26343f, 0x5d7488, moon));
    const disc = new T.Mesh(new T.CircleGeometry(1.15, 40), new T.MeshBasicMaterial({ color: 0xf2efe2, fog: false })); disc.position.copy(moon).multiplyScalar(3.6); disc.lookAt(0, 1, 0); g.add(disc);
    if (q) g.add(beam(V(-2.6, 7.4, -6.5), V(.6, .1, -1.8), .5, 1.5, 0xaac4e6, .05));
    return { fog: [0x26343f, .085], sun: [0xb6cbec, 60, V(-3.6, 7.6, -4.6), V(0, .7, 0), .62], fill: [0x5d7896, 0x1a2014, .95], air: q && motes(120, box([-3, .1, -4], [3, 2.6, 2.4]), 0xcfe0ee, 12, .26), env: .55, draft: .8, open: true, bounce: [0x7fa0c8, .5], views: { turn: .75, near: 1.4, far: 3.9, low: 1.47, high: 1.0 } };
  },

  async sky(g, tex, q) {
    const [rock, st] = await Promise.all([tex('rock', { roughness: .95 }), stars(q ? 9000 : 5000)]), dark = rock.clone(); dark.color.set(0xa4a8b4); if (st) g.add(st);
    g.add(sky(0x03050c, 0x1b2740, 0x101a2e, V(0, -.1, -1))); 
    add(g, chip(map(new T.CylinderGeometry(3.6, 3.9, .5, 72, 4), 2.2), .01, 4), dark, 0, -.25, 0);
    for (let i = 0; i < 11; i++) { const a = Math.PI * (i / 10) + Math.PI, h = .34 + (i * 7 % 5) * .07; const s = add(g, chip(block(.5, h, .34, 1.2, .05), .02, 7), dark, Math.cos(a) * 3.2, h / 2 - .02, Math.sin(a) * 3.2); s.rotation.y = -a + Math.PI / 2; }
    // Hills below, one behind another
    hills(g, 0x05070d, 0x1a2438, -1.1, 1);
    altarBlock(g, dark, 1.3);
    return { fog: [0x0a1020, .012], sun: [0xa9bfec, 34, V(3.4, 7, 2.6), V(0, .7, 0), .5], fill: [0x4d6190, 0x12141c, .62], air: null, env: .4, draft: .65, open: true, bounce: [0x8fa8dc, .35], stars: st, views: { turn: 1.2, near: 1.4, far: 4.2, low: 1.56, high: 1.0 } };
  },

  async plain(g, tex, q) {
    const [plaster, wood] = await Promise.all([tex('plaster', { roughness: .96 }), tex('wood', { roughness: .5 })]);
    const wall = new T.Shape([[-3.4, 0], [3.4, 0], [3.4, 3.2], [-3.4, 3.2]].map(p => new T.Vector2(...p)));
    add(g, map(new T.ExtrudeGeometry(wall, { depth: .2, bevelEnabled: false }), 2.4), plaster, 0, 0, -1.6);
    // The window is to the left, so its light falls across the table
    for (const [w, h, z, y] of [[2.5, 3.2, -.2, 1.6], [3.2, .75, 2.2, .375], [3.2, .45, 2.2, 2.975], [3, 3.2, 5.2, 1.6]]) add(g, map(new T.BoxGeometry(.3, h, w), 2.4), plaster, -2.6, y, z);
    for (const [z, w] of [[1.7, .045], [2.7, .045]]) add(g, new T.BoxGeometry(.05, 2.05, w), wood, -2.62, 1.75, z); add(g, new T.BoxGeometry(.05, .045, 3), wood, -2.62, 1.75, 2.2);
    const pane = new T.Mesh(new T.PlaneGeometry(2.6, 2), new T.MeshBasicMaterial({ color: 0xb9c6cf, fog: false })); pane.rotation.y = Math.PI / 2; pane.position.set(-2.72, 1.75, 2.2); g.add(pane);
    add(g, map(new T.BoxGeometry(.2, 3.2, 9), 2.4), plaster, 2.7, 1.6, 3); add(g, map(new T.BoxGeometry(8, .2, 9), 2.4), plaster, 0, 3.3, 3, false); add(g, map(new T.BoxGeometry(8, 3.2, .2), 2.4), plaster, 0, 1.6, 6.6);
    add(g, map(new T.BoxGeometry(8, .1, 10), 1.1), wood, 0, -.05, 3); add(g, new T.BoxGeometry(5.2, .11, .016), plaster, 0, .055, -1.39);
    const across = wood.clone(); for (const k of ['map', 'normalMap']) { across[k] = wood[k].clone(); across[k].rotation = Math.PI / 2; across[k].needsUpdate = true; }
    add(g, block(2.06, .05, .92, 1.3, .008), across, 0, TOP - .025, 0); add(g, block(1.86, .09, .76, 1.3, .006), across, 0, TOP - .095, 0);
    for (const x of [-.93, .93]) for (const z of [-.37, .37]) add(g, block(.06, TOP - .05, .06, .8, .006), wood, x, (TOP - .05) / 2, z);
    if (q) g.add(beam(V(-2.5, 2.6, 2.2), V(.6, .8, -.6), .55, .8, 0xe8eef2, .05));
    return { fog: [0x5a5650, .018], sun: [0xf0f1f0, 62, V(-5.4, 3.7, 4.4), V(.1, .85, -.35), .42], fill: [0xd4dade, 0x8a7d70, 2.1], air: q && motes(60, box([-2.2, .8, -1], [1.4, 2.6, 2]), 0xffffff, 9, .2), env: .95, draft: .15, bounce: [0xf2ece4, 1.6], views: { turn: .55, near: 1.35, far: 3.4, low: 1.45, high: 1.0 } };
  }
};
