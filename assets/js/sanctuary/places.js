// The first five places; rooms.js holds the others. Each builds a room around the same altar top, so what stands on the altar never moves when the place changes.
// All are imagined. None copies a real building or site, and the page says so.
import * as T from 'three';
import { motes, beam, flame } from './effects.js';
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
// Soft noise for clouds and slopes
const NOISE = 'float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}';
export const sky = (top, low, glow, at, cloud = 0) => { const o = dome(top, low, glow, at, cloud); o.userData.dome = [top, low, glow]; o.renderOrder = 1; return o; };  // hours.js gives it the colors of another time of day. cloud: how much thin cloud, 0 for none
const dome = (top, low, glow, at, cloud) => new T.Mesh(new T.SphereGeometry(60, 48, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new T.Color(top) }, b: { value: new T.Color(low) }, c: { value: new T.Color(glow) }, m: { value: at.clone().normalize() }, u: { value: cloud } },
  vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 d;uniform vec3 a,b,c,m;uniform float u;${NOISE}void main(){vec3 n=normalize(d);float h=smoothstep(-.02,.42,n.y);float k=max(dot(n,m),0.);vec3 o=mix(b,a,h)+c*(pow(k,6.)*.35+pow(k,60.)*.6);
if(u>0.&&n.y>.005){vec2 q=n.xz/(n.y+.16)*vec2(.75,1.9);float f=fb(q+fb(q*.6)*1.2),w=smoothstep(.46,.8,f)*smoothstep(.01,.12,n.y)*u;vec3 lit=mix(a,b,.75)*1.15+c*(.25+pow(k,3.)*1.5);o=mix(o,mix(lit,a*.9,smoothstep(.62,.95,f)*.55),w);}
gl_FragColor=vec4(o,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }));

// The stars themselves: the catalogue of the Observatory, as they stand at this hour over the place whose clocks run like the visitor's own. Brightness, color and place are real; by day they are there too, hidden by the light.
// The view is to the south, or to the north below the equator, where the stars pass highest. Without a network the place opens without them.
async function stars(most) {
  try {
    const [{ unpack, tint }, { sky: turned, mul }, { now }, { guess }] = await Promise.all(['catalog', 'frames', 'time', 'places'].map(f => import(`../observatory/${f}.js`))), here = guess(), up = turned(now(), here.lat, here.lon), way = here.lat < 0 ? 1 : -1;
    const r = await fetch(new URL('../../../data/observatory/stars-1.bin', import.meta.url)); if (!r.ok) throw new Error(r.status);
    const set = unpack(await r.arrayBuffer()), n = Math.min(most, set.n), p = new Float32Array(n * 3), c = new Float32Array(n * 3), s = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const v = mul(up.turn, set.at.subarray(i * 3, i * 3 + 3)), m = set.mag[i], b = Math.min(1.6, .27 + .95 * 10 ** (-.17 * m)); p.set([v[0] * way * 55, v[2] * 55, -v[1] * way * 55], i * 3);
      c.set(tint(set.color[i]).map(k => k * b), i * 3); s[i] = Math.max(1.6, 4.5 - .52 * m);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setAttribute('size', new T.BufferAttribute(s, 1));
    const all = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uPx: { value: 1 } }, vertexShader: 'attribute float size;attribute vec3 color;uniform float uPx;varying vec3 k;void main(){k=color*smoothstep(-.02,.16,normalize(position).y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=size*uPx*1.5;}',
      fragmentShader: 'varying vec3 k;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(k*pow(max(1.-d,0.),1.2)*3.4,1.);\n#include <colorspace_fragment>\n}' })); all.add(await way_(up.turn, way)); return all;
  } catch (e) { console.info('Sanctuary: the stars could not be fetched.', e.message); return null; }
}

// The Milky Way, from the same picture as in the Observatory and turned the same way, so it lies where it lies tonight, below the horizon too
const GAL = [-.0548755604, -.8734370902, -.4838350155, .4941094279, -.44482963, .7469822445, -.867666149, -.1980763734, .4559837762];  // as in observatory/gl.js
async function way_(turn, way) {
  const t = await new T.TextureLoader().loadAsync(new URL('../../observatory/milky-way.webp', import.meta.url).href).catch(() => null); if (!t) return new T.Group(); t.wrapS = T.RepeatWrapping; t.generateMipmaps = false; t.minFilter = T.LinearFilter;
  const G = new T.Matrix3().set(...GAL), U = new T.Matrix3().set(...turn).transpose(), S = new T.Matrix3().set(way, 0, 0, 0, 0, -way, 0, 1, 0);  // from this room to the sky over us, to the axes of 2000, to the plane of the Milky Way
  const m = new T.ShaderMaterial({ side: T.BackSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: { value: t }, g: { value: G.multiply(U).multiply(S) } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 d;uniform sampler2D t;uniform mat3 g;void main(){vec3 n=normalize(d),v=normalize(g*n);vec2 uv=vec2(fract(.5-atan(v.y,v.x)/6.2831853),.5+asin(clamp(v.z,-1.,1.))/3.14159265);vec3 w=pow(texture2D(t,uv).rgb,vec3(1.7));gl_FragColor=vec4(w*vec3(.62,.66,.8)*smoothstep(-.01,.2,n.y),1.);\n#include <colorspace_fragment>\n}' });
  m.addEventListener('dispose', () => t.dispose()); return new T.Mesh(new T.SphereGeometry(57, 48, 24), m);
}

// The full moon with its real face: the near side, taken from the Observatory's map of the moon
export async function moonrise(g, at, r) {
  const t = await new T.TextureLoader().loadAsync(new URL('../../sanctuary/moon.webp', import.meta.url).href).catch(() => null); if (t) { t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; }
  const disc = new T.Mesh(new T.CircleGeometry(r, 64), new T.MeshBasicMaterial({ color: new T.Color(0xfff6e2).multiplyScalar(t ? 1.9 : .9), map: t, fog: false, transparent: true })); disc.position.copy(at).multiplyScalar(3.6); disc.lookAt(0, 1, 0); g.add(disc);
}

// Four lines of hills, one behind another, each closer to the color of the air, with folds in their slopes and haze where they meet. trees: how high the woods on the two nearest stand, 0 for bare hills
export function hills(g, near, air, y0, tall, trees = 0) {
  // Treetops: rounded and pointed, wide and narrow, thinning out here and there
  const wood = (n, k) => { const o = new Float32Array(n + 1), chance = i => Math.abs(Math.sin(i * 91.7 + k * 13.1) * 43758.5) % 1; for (let i = 0, t = 0; i < n; t++) { const wide = 3 + Math.floor(chance(t) * 6), high = .25 + .75 * chance(t + .5) ** 1.5, thick = .55 + .45 * Math.sin(t * .05 + k) * Math.sin(t * .13), point = 1.1 + chance(t + .3) * 1.2; for (let j = 0; j < wide && i <= n; j++, i++) o[i] = (.3 + .7 * (1 - Math.abs(j / (wide - 1) * 2 - 1) ** point)) * high * Math.max(.15, thick); } return o; };
  for (let k = 0; k < 4; k++) {
    const R = 17 + k * 8, wooded = k < 2 ? trees : 0, n = wooded ? 2400 : 260, tops = wooded && wood(n, k), geo = new T.PlaneGeometry(1, 1, n, 1), pos = geo.attributes.position, land = new Float32Array(pos.count * 2), far = (k / 3.2) ** 1.2;
    for (let i = 0; i <= n; i++) { const a = Math.PI * (i / n), y = y0 + (k * .55 + (Math.sin(a * 5 + k * 2) + Math.sin(a * 11 + k) * .5 + Math.sin(a * 27 + k * 5) * .16 + Math.sin(a * 61) * .05 + Math.sin(a * 143 + k) * .022) * (.34 + k * .24)) * tall + (tops ? wooded * tops[i] : 0); pos.setXYZ(i, -Math.cos(a) * R, y, -Math.sin(a) * R); pos.setXYZ(i + n + 1, -Math.cos(a) * R, -9, -Math.sin(a) * R); land.set([a * 17, 0], i * 2); land.set([a * 17, y + 9], (i + n + 1) * 2); }
    geo.setAttribute('land', new T.BufferAttribute(land, 2));
    const m = new T.MeshBasicMaterial({ color: new T.Color(near).lerp(new T.Color(air), far), fog: false, side: T.DoubleSide }), haze = { value: new T.Color(air) }, o = new T.Mesh(geo, m);
    m.onBeforeCompile = s => { s.uniforms.haze = haze; s.uniforms.far = { value: far }; s.vertexShader = 'attribute vec2 land;varying vec2 vL;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=land;');
      s.fragmentShader = `varying vec2 vL;uniform vec3 haze;uniform float far;${NOISE}\n` + s.fragmentShader.replace('#include <color_fragment>', `vec2 q=vec2(vL.x*.62+vL.y*.22,vL.y*.55-vL.x*.1)+far*7.;q+=.35*fb(q*1.7+3.);float e=fb(q),l=(fb(q+vec2(.16,-.12))-e)*(1.-far*.5);diffuseColor.rgb*=1.+clamp(l*3.2,-.4,.55)+(e-.5)*.3*(1.-far);diffuseColor.rgb=mix(diffuseColor.rgb,haze,smoothstep(.05,2.2,vL.y)*(.12+.2*far));`); };
    o.frustumCulled = false; o.userData.ridge = [near, far]; o.userData.haze = haze.value; g.add(o); const back = new T.Mesh(geo, m); back.scale.z = -1; back.frustumCulled = false; g.add(back); o.userData.half = 1; back.userData.half = -1;  // The other half, behind the visitor: the same hills seen in a mirror, so that both ends meet
  }
}

// A candle on an iron arm of the wall, with the warm light it throws on the stones behind it. It belongs to the room and burns by itself.
function sconce(g, x, y, z) {
  const iron = new T.MeshStandardMaterial({ color: 0x1b1715, roughness: .55, metalness: .8 }), wax = new T.MeshStandardMaterial({ color: 0xe9dcc0, roughness: .6, emissive: 0x6a3510, emissiveIntensity: .4 }), f = flame(1);
  add(g, block(.075, .26, .018, 1, .004), iron, x, y - .06, z + .01); const arm = add(g, new T.TorusGeometry(.085, .009, 10, 24, Math.PI), iron, x, y - .075, z + .095); arm.rotation.set(0, Math.PI / 2, Math.PI);
  add(g, new T.CylinderGeometry(.052, .03, .022, 28), iron, x, y - .07, z + .18); add(g, new T.CylinderGeometry(.021, .023, .15, 20), wax, x, y + .015, z + .18, false); add(g, new T.CylinderGeometry(.0016, .0016, .016, 5), iron, x, y + .097, z + .18, false); f.position.set(x, y + .1, z + .18); f.userData.u.uLife.value = 1; g.add(f);
  const glow = new T.Mesh(new T.PlaneGeometry(1.5, 1.7), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.DstColorFactor, blendDst: T.OneFactor, vertexShader: 'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;void main(){float d=length(v*vec2(1.,.9)-vec2(0.,-.05)),k=pow(max(1.-d,0.),2.2);gl_FragColor=vec4(vec3(1.,.66,.36)*k*2.,1.);}' }));  // It brightens what is there, so the joints of the wall stay visible
  glow.position.set(x, y + .12, z + .012); glow.renderOrder = 2; g.add(glow);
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
    // A candle on each side of the recess, small and high, so that the visitor's own stay the center
    for (const x of [-1, 1]) sconce(g, x * 1.9, 1.98, -.96);
    if (q) g.add(beam(V(2.7, 4.6, 1.9), V(-.7, .7, -.35), .16, .62, 0xa9bde8, .05));
    return { fog: [0x0b0806, .05], sun: [0xa9bde8, 40, V(2.9, 4.7, 2.1), V(-.55, .8, -.3), .21], fill: [0x8a8a90, 0x4c3a30, 3], air: q && motes(110, box([-1.8, .5, -1], [1.8, 2.8, 1.8]), 0xffd9a0, 11, .32), env: .85, draft: .22, bounce: [0xffc298, 2.8], views: { turn: .62, near: 1.35, far: 3.5, low: 1.42, high: 1.05 } };
  },

  async ruin(g, tex, q) {
    const [rock, floor, lime] = await Promise.all([tex('rock', { roughness: .95 }), tex('floor', { roughness: .85 }), tex('plaster', { roughness: .93, color: 0xe2cdaa })]), warm = rock.clone(); warm.color.set(0xf0dfc4); floor.color.set(0xe6d6c0); warm.normalScale.set(.7, .7);
    // A column of drums, one on another, with twenty flutes and a worn edge where two drums meet
    const shaft = (h, r) => {
      const ys = [], drum = 1.08; for (let y = 0; y < h; y += drum) for (const d of [.0, .014, .05, .36, .7, 1.03, 1.066]) if (y + d < h - .01) ys.push(y + d); ys.push(h);
      const c = new T.CylinderGeometry(1, 1, 1, 140, ys.length - 1, false), p = c.attributes.position, uv = c.attributes.uv;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), l = Math.hypot(x, z), y = ys[Math.min(ys.length - 1, Math.round((p.getY(i) + .5) * (ys.length - 1)))], in_ = y % drum, a = Math.atan2(z, x), nick = in_ < .01 || in_ > drum - .016 ? .965 : 1, wear = 1 - .02 * Math.max(0, Math.sin(a * 3 + y * 2.3) * Math.sin(y * 4.1 + a)), R = l > .01 ? r * (1 - .16 * (y / 4.4) ** 1.3) * (1 - .075 * Math.abs(Math.sin(a * 10)) ** .8) * nick * wear : 0; p.setXYZ(i, l > .01 ? x / l * R : 0, y - h / 2, l > .01 ? z / l * R : 0); uv.setXY(i, uv.getX(i) * 2, y / 1.4 + Math.floor(y / drum) * .37); }
      c.computeVertexNormals(); return c;
    };
    const H = 4.4, col = shaft(H, .34), base = block(.94, .2, .94, 1.4, .02), cap = map(new T.CylinderGeometry(.5, .3, .26, 40), 1.4), slab = block(1.02, .2, 1.02, 1.4, .02);
    [-1, 1].forEach(x => [-1.9, -4.5, -7.1, -9.7, 1.0, 4.9, 7.5, 10.1].forEach((z, i) => {
      const broken = (x < 0 && (i === 1 || i === 6)) || (x > 0 && (i === 4 || i === 5)), at = x * 2.45; add(g, base, warm, at, .1, z);
      if (broken) { const s = add(g, shaft(1.9, .34), lime, at, 1.15, z); s.rotation.y = i; return; }
      add(g, col, lime, at, .2 + H / 2, z).rotation.y = i * 1.7; add(g, cap, lime, at, H + .3, z); add(g, slab, warm, at, H + .52, z);
    }));
    for (const x of [-1, 1]) for (const [z, l] of x < 0 ? [[-8.4, 3.9], [-.45, 3.9]] : [[-8.4, 3.9], [-4.5, 3.9], [-1.2, 2.7], [8.8, 3.9]]) add(g, chip(block(.8, .62, l, 1.5, .03), .008, 5), warm, x * 2.45, H + .93, z);
    // The far wall and its doorway, open to the evening
    for (const x of [-1, 1]) for (let i = 0; i < 6; i++) { const w = i % 2 ? [2.1, 1.16] : [1.16, 2.1]; add(g, chip(block(w[0], .85, .8 + (i % 3) * .03, 1.6, .022), .006, 4), lime, x * (1 + w[0] / 2), .43 + i * .865, -11.8); add(g, chip(block(w[1], .85, .8 + (i % 2) * .04, 1.6, .022), .006, 4), lime, x * (1.012 + w[0] + w[1] / 2), .43 + i * .865, -11.8); }  // of cut blocks, laid in bond
    add(g, chip(block(3.6, .8, .95, 1.6, .03), .01, 4), lime, 0, 3.75, -11.8);
    add(g, map(new T.BoxGeometry(18, .3, 32), 2.6), floor, 0, -.15, -1);
    add(g, block(3.5, .17, 2.3, 2.1, .02), floor, 0, .05, 0); altarBlock(g, warm, 1.5);
    const f = add(g, shaft(1.5, .33), lime, -1.75, .32, -3.4); f.rotation.set(Math.PI / 2, 0, .9);
    for (let i = 0; i < 16; i++) { const s = .1 + Math.random() * .22, side = i % 2 ? 1 : -1, r = add(g, chip(block(s * 1.5, s, s * 1.2, 1.2, .02), .02, 9), warm, side * (1.5 + Math.random() * 1.1), s * .42, 1 - Math.random() * 9); r.rotation.set(Math.random() * .4, Math.random() * 6, Math.random() * .4); }
    hills(g, 0x5c4034, 0xa0705a, .5, .8, .07); const sun = V(-3, 3.2, -14); g.add(sky(0x35486a, 0xa8745a, 0xa85c28, sun, .85));
    if (q) { g.add(beam(V(-3.2, 6.2, -4.6), V(.5, .4, -1.6), .5, 1.25, 0xffc890, .085)); g.add(beam(V(-3.2, 6.4, -7.6), V(.9, .2, -4.6), .5, 1.3, 0xffc890, .07)); }
    return { fog: [0x8a6552, .032], sun: [0xffc48a, 95, V(-5.2, 7.4, -1.6), V(.1, .7, -.5), .42], fill: [0x8a94b4, 0x5a3f2c, 1.5], air: q && motes(170, box([-2.5, .2, -5], [2.5, 4, 2]), 0xffd2a0, 13, .3), env: .8, draft: .5, open: true, bounce: [0xffa868, .8], views: { turn: .6, near: 1.4, far: 3.7, low: 1.45, high: 1.0 } };
  },

  async woodland(g, tex, q) {
    const [bark, ground, rock] = await Promise.all([tex('bark', { roughness: 1 }), tex('ground', { roughness: 1 }), tex('rock', { roughness: .95 })]);
    const land = new T.PlaneGeometry(60, 60, 120, 120).rotateX(-Math.PI / 2), p = land.attributes.position, lift = (x, z) => { const r = Math.hypot(x, z); return (Math.sin(x * .9 + z * .4) * Math.cos(z * .7) * .16 + Math.sin(x * 2.3) * Math.sin(z * 2.1) * .04) * T.MathUtils.smoothstep(r, 1.2, 5) * T.MathUtils.smoothstep(Math.hypot(x, z - 2.35), 1.8, 2.8) + T.MathUtils.smoothstep(r, 9, 28) * 1.6; };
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
    // Behind them the wood goes on: more trunks, too far away for branches, and a dark edge of undergrowth instead of a bare horizon
    const deep = new T.InstancedMesh(new T.CylinderGeometry(.7, 1, 1, 7, 1).translate(0, .5, 0), bark, q ? 210 : 110); for (let i = 0; i < deep.count; i++) { const a = rand(0, 6.283), R = rand(12, 27), x = Math.sin(a) * R, z = Math.cos(a) * R, w = rand(.09, .3); deep.setMatrixAt(i, m.compose(V(x, lift(x, z) - .2, z), Q.setFromEuler(new T.Euler(rand(-.05, .05), 0, rand(-.05, .05))), V(w, 14, w))); } deep.frustumCulled = false; g.add(deep);
    hills(g, 0x222f38, 0x26343f, .95, .2, 1.7);
    // Ferns: each frond a bent rib with leaflets on both sides, shorter toward the tip
    const fern = (() => { const P = [], n = 15, at = t => [t * .62, .34 * Math.sin(t * 2.2)]; for (let i = 0; i < n; i++) { const t = .1 + i / n * .88, [z, y] = at(t), [z2, y2] = at(t + .05), l = .17 * Math.sin(Math.PI * Math.min(1, t * .82 + .2)) ** 1.1; for (const s of [-1, 1]) P.push(0, y, z, 0, y2, z2, s * l, (y + y2) / 2 - .035, z + .06); } for (let i = 0; i < 8; i++) { const [z, y] = at(i / 8), [z2, y2] = at((i + 1) / 8); P.push(-.004, y, z, .004, y, z, 0, y2, z2); } const f = new T.BufferGeometry(); f.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); f.computeVertexNormals(); return f; })();
    const spots = []; for (let i = 0; i < 900 && spots.length < (q ? 74 : 30); i++) { const a = rand(0, 6.283), R = 1.95 + Math.random() ** .8 * 6.5, x = Math.sin(a) * R, z = Math.cos(a) * R; if ((z > .4 && Math.abs(x) < 2.1) || Math.sin(x * 1.3 + 2) * Math.cos(z * 1.1) < -.15) continue; spots.push([x, z, rand(.6, 1.25)]); }
    const fronds = new T.InstancedMesh(fern, new T.MeshStandardMaterial({ color: 0x4d6a3c, roughness: .8, side: T.DoubleSide }), spots.length * 9); fronds.receiveShadow = true; spots.forEach(([x, z, k], i) => { const turn = rand(0, 6); for (let j = 0; j < 9; j++) { fronds.setMatrixAt(i * 9 + j, m.compose(V(x, lift(x, z), z), Q.setFromEuler(new T.Euler(rand(-.5, .12), turn + j * .698 + rand(-.15, .15), 0, 'YXZ')), V(k, k * rand(.8, 1.2), k))); fronds.setColorAt(i * 9 + j, new T.Color().setHSL(rand(.23, .31), .42, rand(.4, .8))); } }); fronds.frustumCulled = false; g.add(fronds);
    // Stones with moss on their upper sides, and a trunk that fell long ago
    const mossy = (m0, much) => { const c = m0.clone(); c.onBeforeCompile = s => { m0.onBeforeCompile?.(s); s.vertexShader = 'varying vec3 mUp;varying vec3 mAt;\n' + s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nmUp=mat3(modelMatrix)*objectNormal;mAt=(modelMatrix*vec4(position,1.)).xyz;'); s.fragmentShader = `varying vec3 mUp;varying vec3 mAt;${NOISE}\n` + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\nfloat mo=smoothstep(.12,.62,normalize(mUp).y*.75+fb(mAt.xz*3.+mAt.y*2.)*.75-.3)*${much};diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05,.08,.024)*(.35+1.3*fb(mAt.xz*34.)),mo);`); }; c.customProgramCacheKey = () => 'moss' + much; return c; };
    const stone = mossy(rock, '.95'); for (const [x, z, w, h, d, t] of [[-2.35, -.7, .8, .46, .6, .3], [-2.75, -1.35, .5, .3, .45, 1], [2.55, -1.5, 1, .62, .75, 2.1], [3.2, -.95, .5, .28, .4, .4], [1.9, -2.7, .42, .24, .36, 1.4], [-1.75, -3.6, .6, .3, .5, 2.6], [-3.4, 1.0, .7, .4, .6, .9], [3.3, 1.3, .8, .4, .6, 2.9]]) { const o = add(g, chip(map(new T.IcosahedronGeometry(.62, 4), .9), .05, 5), stone, x, lift(x, z) + h * .22, z); o.scale.set(w, h, d); o.rotation.y = t; }
    const fell = tg.clone(); { const f = add(g, fell, mossy(bark, '.9'), -4.1, lift(-4.1, -4.4) + .2, -4.4); f.scale.set(.25, 5.2, .25); f.rotation.set(0, .38, -Math.PI / 2 + .03); }
    // Grass and fern blades, thicker away from the altar
    const blade = new T.PlaneGeometry(.02, 1, 1, 4).translate(0, .5, 0), bp = blade.attributes.position; for (let i = 0; i < bp.count; i++) { const y = bp.getY(i); bp.setX(i, bp.getX(i) * (1 - y * .92)); bp.setZ(i, y * y * .35); } blade.computeVertexNormals();
    const many = q ? 26000 : 7000, grass = new T.InstancedMesh(blade, new T.MeshStandardMaterial({ color: 0x59683f, roughness: .9, side: T.DoubleSide }), many); grass.receiveShadow = true;
    for (let i = 0; i < many; i++) { const a = rand(0, 6.283), r = .95 + Math.random() ** .7 * 8, x0 = Math.sin(a) * r * 1.15, z0 = Math.cos(a) * r - 2.35, away = Math.max(1, 1.36 / Math.max(.05, Math.hypot(x0, z0))), x = x0 * away, z = z0 * away + 2.35, clump = .55 + .45 * Math.sin(x * 2.1) * Math.cos(z * 1.7); grass.setMatrixAt(i, m.compose(V(x, lift(x, z) - .01, z), Q.setFromEuler(new T.Euler(rand(-.3, .3), rand(0, 6), rand(-.3, .3))), V(1, rand(.05, .22) * clump + .03, 1))); grass.setColorAt(i, new T.Color().setHSL(rand(.17, .3), .4, rand(.35, .8))); }
    wood.frustumCulled = limb.frustumCulled = foliage.frustumCulled = grass.frustumCulled = false; g.add(wood, limb, foliage, grass);
    rock.color.set(0xb9bcb2); add(g, chip(block(2.12, .2, .98, 1.3, .05), .013, 6), rock, 0, TOP - .1 - .013, 0); for (const x of [-.68, .66]) add(g, chip(block(.42, .78, .66, 1.2, .05), .018, 7), rock, x, .37, 0);
    const moon = V(-2.4, 5.2, -13); g.add(sky(0x0b1424, 0x26343f, 0x5d7488, moon));
    await moonrise(g, moon, 1.25);
    if (q) g.add(beam(V(-2.6, 7.4, -6.5), V(.6, .1, -1.8), .5, 1.5, 0xaac4e6, .05));
    return { fog: [0x26343f, .066], sun: [0xb6cbec, 60, V(-3.6, 7.6, -4.6), V(0, .7, 0), .62], fill: [0x5d7896, 0x1a2014, .95], air: q && motes(120, box([-3, .1, -4], [3, 2.6, 2.4]), 0xcfe0ee, 12, .26), env: .55, draft: .8, open: true, bounce: [0x7fa0c8, .5], views: { turn: .75, near: 1.4, far: 3.9, low: 1.47, high: 1.0 } };
  },

  async sky(g, tex, q) {
    const [rock, st] = await Promise.all([tex('rock', { roughness: .95 }), stars(q ? 9000 : 5000)]), dark = rock.clone(); dark.color.set(0xa4a8b4); if (st) g.add(st);
    g.add(sky(0x02040a, 0x182338, 0x101a2e, V(0, -.1, -1))); 
    add(g, chip(map(new T.CylinderGeometry(5.0, 5.3, .5, 96, 4), 2.2), .01, 4), dark, 0, -.25, 1.6);
    for (let i = 0; i < 26; i++) { const a = Math.PI * (i / 13) + Math.PI, h = .34 + (i * 7 % 5) * .07; const s = add(g, chip(block(.5, h, .34, 1.2, .05), .02, 7), dark, Math.cos(a) * 4.55, h / 2 - .02, 1.6 + Math.sin(a) * 4.55); s.rotation.y = -a + Math.PI / 2; }  // Around the whole terrace
    // Hills below, one behind another
    hills(g, 0x0b111e, 0x22304a, -1.1, 1, .13);
    altarBlock(g, dark, 1.3);
    return { fog: [0x0a1020, .012], sun: [0xa9bfec, 46, V(3.4, 7, 2.6), V(0, .7, 0), .5], fill: [0x4d6190, 0x12141c, .62], air: null, env: .4, draft: .65, open: true, bounce: [0x8fa8dc, .35], stars: st, views: { turn: 1.2, near: 1.4, far: 4.2, low: 1.56, high: 1.0 } };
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
    // In the corner a clay jar with dry branches, and a woven rug under the table
    const jar = new T.LatheGeometry([[0, 0], [.1, 0], [.15, .06], [.175, .17], [.165, .29], [.115, .39], [.072, .44], [.07, .475], [.084, .5], [.072, .5], [.06, .47], [.06, .4]].map(p => new T.Vector2(...p)), 48), clay = new T.MeshStandardMaterial({ color: 0x8c7a68, roughness: .82 }), twig = new T.MeshStandardMaterial({ color: 0x5b4634, roughness: 1 }), pod = new T.MeshStandardMaterial({ color: 0xc9b491, roughness: .9, side: T.DoubleSide }); add(g, jar, clay, 1.92, 0, -1.02);
    for (let i = 0; i < 8; i++) { let p = V(1.92, .42, -1.02), d = V(Math.sin(i * 2.4) * .3 - .06, 1, Math.cos(i * 2.4) * .16 + .06).normalize(); for (let k = 0; k < 7; k++) { const l = .15 - k * .009, to = p.clone().addScaledVector(d, l), o = add(g, new T.CylinderGeometry(.0042 - k * .0005, .0047 - k * .0005, l * 1.04, 6), twig, 0, 0, 0); o.position.copy(p).lerp(to, .5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d); if (k > 2) for (const s of [-1, 1]) { const b = add(g, new T.SphereGeometry(.0135, 8, 6), pod, to.x + s * .021, to.y + .004 * i, to.z + .012 * s); b.scale.set(.75, 1.5, .75); b.rotation.z = -s * .7; } p = to; d = d.clone().add(V(Math.sin(i * 3.1 + k) * .13, -.015, Math.cos(i * 1.7 + k) * .09)).normalize(); } }
    const c = document.createElement('canvas'), k = c.getContext('2d'); c.width = 512; c.height = 352; k.fillStyle = '#b9a88e'; k.fillRect(0, 0, 512, 352); for (let y = 0; y < 352; y += 3) { k.fillStyle = `rgba(${y % 2 ? '70,55,40' : '255,245,225'},${.05 + .05 * Math.abs(Math.sin(y * 1.7))})`; k.fillRect(0, y, 512, 2); } k.fillStyle = '#6d3a2e'; for (const x of [22, 40, 466, 484]) k.fillRect(x, 0, x % 4 ? 5 : 9, 352); const weave = new T.CanvasTexture(c); weave.colorSpace = T.SRGBColorSpace; weave.anisotropy = 4; const rug = add(g, new T.PlaneGeometry(3.1, 2.1).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: weave, roughness: 1 }), 0, .006, .15); rug.castShadow = false;
    if (q) g.add(beam(V(-2.5, 2.6, 2.2), V(.6, .8, -.6), .55, .8, 0xe8eef2, .05));
    return { fog: [0x5a5650, .018], sun: [0xf0f1f0, 62, V(-5.4, 3.7, 4.4), V(.1, .85, -.35), .42], fill: [0xd4dade, 0x8a7d70, 2.1], air: q && motes(60, box([-2.2, .8, -1], [1.4, 2.6, 2]), 0xffffff, 9, .2), env: .95, draft: .15, bounce: [0xf2ece4, 1.6], views: { turn: .55, near: 1.35, far: 3.4, low: 1.45, high: 1.0 } };
  }
};
