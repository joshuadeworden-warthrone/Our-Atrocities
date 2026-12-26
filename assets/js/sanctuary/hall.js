// The hall of the Eternal Flame: one fire, a small lamp on the wall for each person and people the archive remembers, and steps for the visitor's own candles.
// The hall is imagined. It copies no memorial. flame.js holds the words; this file only draws, and says which light was touched.
import * as T from 'three';
import { shared, NOISE, END, lit, motes, beam } from './effects.js';
import { MOST_CANDLES } from './state.js';

const V = (x, y, z) => new T.Vector3(x, y, z), STEP = { r: 2.5, w: .56, h: .24, n: 4, wide: 1.92 }, WALL = 7.2, FIRE = .74;
const lathe = (pts, n = 72) => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), n);
const round = (r, a) => V(Math.sin(a) * r, 0, -Math.cos(a) * r);  // a = 0 is straight behind the fire

// Where a candle can stand. The first ones stand to either side of the fire, where they are seen best.
export const SLOTS = (() => {
  const out = [];
  for (let k = 0; k < STEP.n; k++) { const r = STEP.r + k * STEP.w + .25, n = Math.floor(STEP.wide * r / .2); for (let i = -n; i <= n; i++) { const a = i * .2 / r + (k % 2 ? .1 / r : 0); if (Math.abs(a) < STEP.wide - .03) out.push({ a, r, y: STEP.h * (k + 1), key: k * .34 + Math.abs(Math.abs(a) - .42) }); } }
  return out.sort((p, q) => p.key - q.key).slice(0, MOST_CANDLES);
})();

// Many small flames in one drawing: each has a place, a size, a seed and a life from 0 to 1.
function flames(max, pool = 1) {
  const plane = (n, up) => { const g = new T.InstancedBufferGeometry(), p = new T.PlaneGeometry(1, 1, 1, n).translate(0, up, 0); g.index = p.index; g.attributes.position = p.attributes.position; g.attributes.uv = p.attributes.uv; return g; };
  const at = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4), life = new T.InstancedBufferAttribute(new Float32Array(max), 1), group = new T.Group();
  const head = `attribute vec4 aAt;attribute float aLife;uniform float uTime,uDraft,uFlip;uniform vec2 uWind;varying vec2 vUv;varying float vLife,vSeed;${NOISE}
vec4 stand(vec2 p,float lean){vec3 c=vec3(aAt.x,aAt.y*uFlip,aAt.z),to=cameraPosition-c;vec3 right=normalize(cross(vec3(0,1,0),to));return projectionMatrix*viewMatrix*vec4(c+right*p.x+vec3(uWind.x*lean,p.y*uFlip,uWind.y*lean),1.);}`;
  const u = { ...shared, uFlip: { value: 1 } };
  const body = new T.Mesh(plane(10, .5), new T.ShaderMaterial({ ...lit, side: T.DoubleSide, uniforms: u, vertexShader: `${head}
void main(){vUv=uv;vLife=aLife;vSeed=fract(aAt.x*7.3+aAt.z*3.1)*90.;float y=uv.y,h=(.082+.013*noise(vec2(uTime*3.1,vSeed)))*aAt.w*mix(.2,1.,aLife);
 float side=(noise(vec2(uTime*1.5,vSeed))-.5)*.03*(.3+uDraft)*aAt.w*y*y;gl_Position=stand(vec2(position.x*.052*aAt.w+side,position.y*h),.05*aAt.w*y*y);}`,
    fragmentShader: `uniform float uTime;varying vec2 vUv;varying float vLife,vSeed;${NOISE}
void main(){float y=vUv.y,x=(vUv.x-.5)*2.;x+=(noise(vec2(vSeed,y*3.-uTime*2.4))-.5)*.16*y;float w=.64*pow(max(y+.02,0.),.42)*pow(max(1.-y,0.),.62);
 float b=smoothstep(w,w*.35,abs(x)),c=smoothstep(w*.72,0.,abs(x))*smoothstep(.02,.32,y)*smoothstep(1.,.45,y);vec3 k=mix(vec3(1.9,.52,.07),vec3(2.8,1.75,.7),c)*mix(.32,1.,smoothstep(.05,.3,y));
 float a=b*smoothstep(0.,.06,y)*smoothstep(0.,.25,vLife);gl_FragColor=vec4(k*a,a);${END}}` }));
  const halo = new T.Mesh(plane(1, 0), new T.ShaderMaterial({ ...lit, side: T.DoubleSide, uniforms: u, vertexShader: `${head}
void main(){vUv=uv;vLife=aLife;vSeed=0.;gl_Position=stand(position.xy*${(.62 * pool).toFixed(2)}*aAt.w+vec2(0,.04*aAt.w),0.);}`,
    fragmentShader: `varying vec2 vUv;varying float vLife;void main(){float d=length(vUv-.5)*2.;float a=(pow(max(1.-d,0.),2.4)*${(.16 * pool).toFixed(2)}+pow(max(1.-d,0.),14.)*.4)*vLife;gl_FragColor=vec4(vec3(1.,.5,.17)*a,a);${END}}` }));
  for (const m of [halo, body]) { m.geometry.setAttribute('aAt', at); m.geometry.setAttribute('aLife', life); m.geometry.instanceCount = 0; m.frustumCulled = false; m.renderOrder = 3; group.add(m); }
  return { group, at, life, u, show(n) { body.geometry.instanceCount = halo.geometry.instanceCount = n; at.needsUpdate = life.needsUpdate = true; },
    twin() { const g = new T.Group(); for (const m of [halo, body]) { const k = m.material.clone(); k.uniforms = { ...u, uFlip: { value: -1 } }; const o = new T.Mesh(m.geometry, k); o.frustumCulled = false; o.renderOrder = -2; g.add(o); } return g; } };
}

function fire(flip = 1) {  // Three sheets of flame, one behind another, each with its own movement
  const g = new T.Group();
  for (let i = 0; i < 3; i++) {
    const m = new T.Mesh(new T.PlaneGeometry(1, 1, 1, 1).translate(0, .5, 0), new T.ShaderMaterial({ ...lit, side: T.DoubleSide, uniforms: { ...shared, uSeed: { value: 3 + i * 17.3 }, uFlip: { value: flip }, uSize: { value: [1, .78, .6][i] }, uOff: { value: [0, .1, -.12][i] } },
      vertexShader: `uniform float uFlip,uSize,uOff;uniform vec2 uWind;varying vec2 vUv;void main(){vUv=uv;vec3 c=vec3(0.,${FIRE.toFixed(2)}*uFlip,0.),to=cameraPosition-c;vec3 right=normalize(cross(vec3(0,1,0),to));float y=uv.y;
 gl_Position=projectionMatrix*viewMatrix*vec4(c+right*(position.x*1.5*uSize+uOff)+vec3(uWind.x*.35*y*y,position.y*1.62*uSize*uFlip,uWind.y*.35*y*y),1.);}`,
      fragmentShader: `uniform float uTime,uSeed;varying vec2 vUv;${NOISE}
float fbm(vec2 p){return noise(p)*.54+noise(p*2.1+3.7)*.28+noise(p*4.3+9.1)*.14;}
void main(){float y=vUv.y,x=(vUv.x-.5)*2.,t=uTime*1.15;
 x+=(fbm(vec2(uSeed+x*.7,y*1.7-t))-.48)*.95*y;x+=(noise(vec2(uSeed*2.,t*.7))-.5)*.22*y*y;
 float w=.6*pow(max(1.-y,0.),.86)*(.74+.26*smoothstep(0.,.14,y));float lick=fbm(vec2(x*3.4+uSeed,y*3.1-t*1.9));
 float d=abs(x)/max(w,.001)+(lick-.42)*(.35+2.1*y);float b=smoothstep(1.05,.35,d)*smoothstep(1.,.72,y+lick*.25),c=smoothstep(.72,0.,d)*smoothstep(.95,.1,y);
 float vein=smoothstep(.3,.75,fbm(vec2(x*5.+uSeed,y*4.2-t*2.6)));vec3 k=mix(vec3(.7,.075,.008),vec3(1.25,.34,.035),smoothstep(0.,.8,b));k=mix(k,vec3(1.75,.86,.2),c*(.45+.55*vein));k=mix(k,vec3(1.9,1.35,.6),c*c*c*vein*smoothstep(.75,.1,y));
 float a=b*smoothstep(0.,.07,y)*.6;gl_FragColor=vec4(k*a,a);${END}}` }));
    m.frustumCulled = false; m.renderOrder = flip > 0 ? 4 : -2; g.add(m);
  }
  const glow = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ ...lit, uniforms: { ...shared, uFlip: { value: flip } }, vertexShader: `uniform float uFlip;varying vec2 vUv;void main(){vUv=uv;vec3 c=vec3(0.,1.2*uFlip,0.),to=normalize(cameraPosition-c),r=normalize(cross(vec3(0,1,0),to)),u=cross(to,r);gl_Position=projectionMatrix*viewMatrix*vec4(c+(r*position.x+u*position.y)*6.4,1.);}`,
    fragmentShader: `uniform float uTime;varying vec2 vUv;${NOISE}void main(){float d=length(vUv-.5)*2.;float a=(pow(max(1.-d,0.),2.6)*.17+pow(max(1.-d,0.),8.)*.16)*(.9+.2*noise(vec2(uTime*2.,3.)));gl_FragColor=vec4(vec3(1.,.44,.12)*a,a);${END}}` }));
  glow.frustumCulled = false; glow.renderOrder = flip > 0 ? 2 : -3; g.add(glow); return g;
}
function embers(n) {
  const g = new T.BufferGeometry(), p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = Math.random(); g.setAttribute('position', new T.BufferAttribute(p, 3));
  const m = new T.Points(g, new T.ShaderMaterial({ ...lit, uniforms: shared, vertexShader: `uniform float uTime;uniform vec2 uWind;varying float vA;${NOISE}void main(){float k=fract(position.y+uTime*(.1+.1*position.x)),a=position.z*6.283;
 vec3 q=vec3(cos(a)*.2*position.x,${FIRE.toFixed(2)}+.25+k*2.5,sin(a)*.2*position.x);q.x+=(noise(vec2(k*3.+position.z*20.,position.x*9.))-.5)*1.1*k+uWind.x*k;q.z+=(noise(vec2(k*3.,position.z*31.))-.5)*1.1*k;
 vec4 v=viewMatrix*vec4(q,1.);gl_Position=projectionMatrix*v;gl_PointSize=9./-v.z*(1.2-k);vA=smoothstep(0.,.1,k)*pow(1.-k,1.6);}`, fragmentShader: `varying float vA;void main(){float a=pow(max(1.-length(gl_PointCoord-.5)*2.,0.),1.5)*vA;gl_FragColor=vec4(vec3(2.4,.85,.2)*a,a);${END}}` }));
  m.frustumCulled = false; m.renderOrder = 5; return m;
}

function lump(r, seed) { const g = new T.IcosahedronGeometry(r, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / r, y = p.getY(i) / r, z = p.getZ(i) / r, k = 1 + .22 * Math.sin(x * 3 + seed) * Math.cos(z * 4 + seed * 2) + .1 * Math.sin(y * 9 + seed * 3); p.setXYZ(i, p.getX(i) * k * 1.25, p.getY(i) * k * .8, p.getZ(i) * k); } g.computeVertexNormals(); return g; }
function sector(r0, r1, h, wide, y = 0) {  // A curved stone step, open toward the visitor
  const s = new T.Shape(), a0 = Math.PI / 2 - wide, a1 = Math.PI / 2 + wide, b = .014; s.absarc(0, 0, r1 - b, a0, a1, false); s.absarc(0, 0, r0 + b, a1, a0, true);
  const g = new T.ExtrudeGeometry(s, { depth: h - b * 2, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 72 }).rotateX(-Math.PI / 2).translate(0, y + b, 0), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); Math.abs(n.getY(i)) > .5 ? uv.setXY(i, x / 1.5, z / 1.5) : uv.setXY(i, Math.atan2(x, -z) * r1 / 1.5, p.getY(i) / 1.5); }
  return g;
}

export async function hall(g, tex, q) {
  const [stone, floor] = await Promise.all([tex('stone', { roughness: .84, color: 0x8f8a88 }), tex('floor', { roughness: .3 })]);
  const step = stone.clone(); step.color.set(0x77716e); const bronze = new T.MeshStandardMaterial({ color: 0x7a5630, roughness: .36, metalness: 1 }), coal = new T.ShaderMaterial({ uniforms: shared, vertexShader: 'varying vec3 w,n;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `uniform float uTime;varying vec3 w,n;${NOISE}void main(){float a=noise(w.xz*21.+w.y*13.),b=noise(w.xz*52.+w.y*31.+5.),heat=smoothstep(.5,.0,length(w.xz)),pulse=.75+.4*noise(vec2(uTime*.6+w.x*6.,w.z*6.));
 float crack=smoothstep(.52,.3,a*.65+b*.35)*pulse;vec3 c=vec3(.022,.016,.013)*(1.+1.5*b)*(.6+.6*n.y)+mix(vec3(.55,.05,.005),vec3(1.5,.42,.05),crack*heat)*crack*(.35+.9*heat);gl_FragColor=vec4(c,1.);${END}}` });
  const solid = new T.Group(), mirror = new T.Group(); mirror.scale.y = -1; g.add(solid, mirror);
  const add = (geo, m, twin = true, cast = true) => { const o = new T.Mesh(geo, m); o.castShadow = cast; o.receiveShadow = true; solid.add(o); if (twin && q) mirror.add(new T.Mesh(geo, m)); return o; };
  // The hearth
  const uv = (geo, x, y) => { const a = geo.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * x, a.getY(i) * y); return geo; };
  add(uv(lathe([[1.28, 0], [1.28, .13], [1.265, .145], [.98, .145]]), 6, .4), step); add(uv(lathe([[.98, .14], [.98, .27], [.965, .285], [.6, .285]]), 5, .4), step);
  add(uv(lathe([[.6, .28], [.585, .5], [.6, .56], [.62, .57], [.62, .6], [.52, .6]]), 3, .5), stone);
  add(lathe([[.1, .56], [.3, .585], [.44, .65], [.53, .735], [.55, .765], [.565, .765], [.57, .75], [.55, .72], [.46, .625], [.4, .59]].reverse()), bronze);
  const bed = add(new T.CircleGeometry(.52, 40).rotateX(-Math.PI / 2).translate(0, .725, 0), coal, false, false); bed.receiveShadow = false;
  for (let i = 0; i < 70; i++) { const a = i * 2.4, r = .47 * Math.sqrt(i / 70), o = add(lump(.04 + (i * 7 % 5) * .008, i), coal, false, false); o.position.set(Math.cos(a) * r, .735, Math.sin(a) * r); o.rotation.set(i, i * 2, i * 3); }
  // Steps, wall, ledges and piers
  for (let k = 0; k < STEP.n; k++) add(sector(STEP.r + k * STEP.w, STEP.r + (k + 1) * STEP.w + (k === STEP.n - 1 ? .5 : .05), STEP.h * (k + 1), STEP.wide), step);
  const wall = stone.clone(); wall.side = T.BackSide; for (const k of ['map', 'normalMap']) { wall[k] = stone[k].clone(); wall[k].repeat.set(22, 5); wall[k].needsUpdate = true; } wall.color.set(0x6f6a69);
  add(new T.CylinderGeometry(WALL, WALL, 8, 96, 1, true).translate(0, 4, 0), wall, true, false);
  const ROWS = [1.75, 2.62, 3.49], BAYS = 9, bay = .385;
  for (const y of ROWS) add(sector(WALL - .24, WALL + .05, .09, 1.78, y - .09), step, true, false);
  for (let i = 0; i <= BAYS; i++) { const a = (i - BAYS / 2) * bay, o = add(uv(new T.BoxGeometry(.4, 6.4, .5), .4, 4.4), stone); o.position.copy(round(WALL - .14, a)).setY(3.2); o.rotation.y = -a; mirror.children.at(-1)?.position.copy(o.position); mirror.children.at(-1)?.rotation.copy(o.rotation); }
  add(sector(WALL - .5, WALL + .05, .34, 1.95, 5.1), stone, false, false);
  // Dark polished stone. What stands on it is drawn a second time underneath and shows through.
  floor.color.set(0x4a4341); if (q) { floor.transparent = true; floor.opacity = .8; } else floor.roughness = .55; const ground = new T.CircleGeometry(WALL + .1, 96).rotateX(-Math.PI / 2); uv(ground, 6, 6); const f = new T.Mesh(ground, floor); f.receiveShadow = true; f.renderOrder = -1; g.add(f);
  g.add(fire()); if (q) { g.add(fire(-1)); g.add(embers(46)); g.add(beam(V(0, 8.2, 0), V(0, .9, 0), .5, 1.5, 0x9fb4dc, .045)); }

  // The lamps on the wall: one for everyone the archive names here, in alphabetical order, all alike.
  const lamps = flames(120, 1.35), cup = lathe([[0, 0], [.05, 0], [.058, .012], [.085, .05], [.092, .075], [.086, .075], [.078, .055], [0, .045]], 24), cups = new T.InstancedMesh(cup, bronze, 120), M = new T.Matrix4(); cups.count = 0; cups.frustumCulled = false; g.add(cups, lamps.group); if (q) mirror.parent.add(lamps.twin());
  let who = [];
  // The visitor's candles
  const own = flames(MOST_CANDLES), wax = new T.MeshStandardMaterial({ color: 0xcdb88e, roughness: .55, emissive: 0xff7a22, emissiveIntensity: 0 });
  wax.onBeforeCompile = s => { s.vertexShader = 'attribute float aLit;varying float vLit,vUp;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLit=aLit;vUp=position.y;'); s.fragmentShader = 'varying float vLit,vUp;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vLit*(vec3(1.5,.55,.14)*exp((vUp-1.)*7.)*.45+vec3(.8,.25,.06)*exp((vUp-1.)*2.4)*.16);'); };
  const stick = lathe([[0, 0], [.044, 0], [.045, .05], [.0435, .97], [.041, 1], [.034, .985], [0, .97]], 24), body = new T.InstancedMesh(stick, wax, MOST_CANDLES), glowing = new T.InstancedBufferAttribute(new Float32Array(MOST_CANDLES), 1); stick.setAttribute('aLit', glowing); body.count = 0; body.castShadow = false; body.receiveShadow = true; body.frustumCulled = false; g.add(body);
  const under = q && new T.InstancedMesh(stick, wax, MOST_CANDLES); if (under) { under.count = 0; under.frustumCulled = false; under.instanceMatrix = body.instanceMatrix; mirror.add(under); g.add(own.twin()); } g.add(own.group);
  let mine = [], held = null; const tall = s => .16 + (Math.abs(Math.sin(s * 12.9898) * 43758.5453) % 1) * .13;
  const ring = new T.Mesh(new T.RingGeometry(.068, .08, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xf0cf94, transparent: true, opacity: .9, depthWrite: false })); ring.visible = false; ring.renderOrder = 2; g.add(ring);

  const spot = c => { const s = SLOTS[c.at] || SLOTS[0]; return round(s.r, s.a).setY(s.y); };
  const api = {
    people(list) { who = list.map((p, i) => { const row = i % ROWS.length, col = Math.floor(i / ROWS.length), cols = Math.ceil(list.length / ROWS.length), per = Math.ceil(cols / BAYS), b = Math.floor(col / per), a = (b - (BAYS - 1) / 2) * bay + ((col % per) - (per - 1) / 2) * (bay * .8 / per); return { id: p, v: round(WALL - .17, a).setY(ROWS[row]) }; });
      who.forEach((p, i) => { cups.setMatrixAt(i, M.makeTranslation(p.v.x, p.v.y, p.v.z)); lamps.at.setXYZW(i, p.v.x, p.v.y + .05, p.v.z, 2.1); lamps.life.setX(i, 1); }); cups.count = who.length; cups.instanceMatrix.needsUpdate = true; lamps.show(who.length); },
    candles(list, now) { const was = new Map(mine.map(c => [c.id, c.life])); mine = list.slice(0, MOST_CANDLES).map(c => ({ id: c.id, v: spot(c), tall: tall(c.at + 1), life: now || !was.size && !api.shown ? 1 : was.get(c.id) ?? 0 })); api.shown = true;
      mine.forEach((c, i) => { body.setMatrixAt(i, M.makeScale(1, c.tall, 1).setPosition(c.v)); own.at.setXYZW(i, c.v.x, c.v.y + c.tall * .985, c.v.z, 1.5); }); body.count = mine.length; if (under) under.count = mine.length; body.instanceMatrix.needsUpdate = true; api.hold(held); api.step(0); },
    hold(id) { held = id; const c = mine.find(c => c.id === id) || who.find(p => p.id === id); ring.visible = !!c; if (c) { ring.position.copy(c.v); ring.position.y += .004; ring.scale.setScalar(c.tall ? 1 : 1.5); } return c; },
    all: () => [...mine, ...who],
    step(dt) { let busy = false; mine.forEach((c, i) => { if (c.life < 1) { c.life = Math.min(1, c.life + dt * .55); busy = true; } const e = c.life * c.life * (3 - 2 * c.life); own.life.setX(i, e); glowing.setX(i, e); }); glowing.needsUpdate = true; own.show(mine.length); return busy; },
    lamps(t, still) {  // The fire, then the visitor's candles in up to three groups
      const f = still ? 1 : 1 + (Math.sin(t * 7.3) * .4 + Math.sin(t * 11.9 + 2) * .3 + Math.sin(t * 3.1) * .3) * .09, out = [{ x: still ? 0 : Math.sin(t * 5.1) * .03, y: 1.32 + (still ? 0 : Math.sin(t * 6.7) * .03), z: .05, p: 30 * f }];
      for (const side of [v => v.x < -1.1, v => Math.abs(v.x) <= 1.1, v => v.x > 1.1]) { const c = mine.filter(c => side(c.v)); if (!c.length) continue; const s = c.reduce((s, c) => s + c.life, 0) || .001, at = a => c.reduce((n, c) => n + c.v[a] * c.life, 0) / s; out.push({ x: at('x'), y: at('y') + .5, z: at('z') + .25, p: Math.min(3.4, .8 * Math.sqrt(s)) }); } return out; }
  };
  return { hall: api, fog: [0x090605, .045], sun: [0x9fb4dc, 26, V(0, 8.4, .4), V(0, 0, 0), .32], fill: [0x4a4a58, 0x241610, .55], air: q && motes(120, new T.Box3(V(-3, .4, -3), V(3, 4.6, 3)), 0xffc890, 12, .26), env: .3, draft: .35, bounce: [0xff9a58, .5],
    focus: V(0, 1.42, -.6), start: { turn: 0, up: 1.38, far: 6.3 }, views: { turn: .8, near: 2.6, far: 7, low: 1.5, high: 1.15 } };
}
