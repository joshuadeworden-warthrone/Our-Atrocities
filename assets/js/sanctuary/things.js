// The things that can stand on the altar. Every shape is drawn here in code, in meters, standing on y = 0.
import * as T from 'three';
import { flame, smoke, ember, shade, SHADES, shared } from './effects.js';
import { SIGN, INNER, RING } from './symbols.js';

export const lathe = (pts, n = 56) => new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), n);
export const mat = (color, roughness, metalness = 0, more) => new T.MeshStandardMaterial({ color, roughness, metalness, ...more });
// No real surface is one even color. These add what the eye expects, worked out from where a point lies on the piece, so it costs no picture to download:
// metal that is worn brighter in some places and duller in others, wood with its grain along the piece, fired clay and river stone with their speckle, water that is never quite flat.
const GRAIN = `
float dh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float dn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(dh(i),dh(i+vec2(1,0)),f.x),mix(dh(i+vec2(0,1)),dh(i+vec2(1,1)),f.x),f.y);}
float d3(vec3 p){return .5*(dn(p.xy+p.z*1.7)+dn(p.yz*1.3+p.x*2.1));}`;
const WORN = {
  metal: 'float w1=d3(vOp*46.),w2=d3(vOp*260.);roughnessFactor=clamp(roughnessFactor*(.62+.85*w1)+.07*w2*w2,.05,1.);diffuseColor.rgb*=.84+.22*w1;',
  wood: 'float w1=dn(vec2((vOp.x+vOp.z*.8)*230.+d3(vOp*30.)*5.,vOp.y*11.)),w2=d3(vOp*18.);diffuseColor.rgb*=(.66+.5*w1)*(.85+.3*w2);roughnessFactor=clamp(roughnessFactor*(.8+.6*w1),0.,1.);',
  clay: 'float w1=d3(vOp*900.),w2=d3(vOp*34.);diffuseColor.rgb*=(.86+.2*w1)*(.86+.26*w2);roughnessFactor=clamp(roughnessFactor*(.85+.3*w2),0.,1.);',
  marble: 'float w1=d3(vOp*3.1),w2=dn(vec2((vOp.x+vOp.z*.55)*4.2+d3(vOp*7.)*3.4,vOp.y*4.)),w3=smoothstep(.09,.0,abs(w2-.5)),w4=smoothstep(.04,.0,abs(d3(vOp*11.+3.)-.5));diffuseColor.rgb*=(.86+.2*w1)*(1.-.42*w3*w1-.16*w4);roughnessFactor=clamp(roughnessFactor*(.8+.5*w1),.05,1.);',
  board: 'float pl=floor((vOp.z+.5)*5.4),w1=dn(vec2(vOp.x*3.4+pl*7.3+d3(vOp*4.)*.8,vOp.z*120.+pl)),w2=dn(vec2(vOp.x*1.1+pl*3.1,vOp.z*17.));diffuseColor.rgb*=(.7+.42*w1)*(.78+.4*w2)*mix(.35,1.,1.-step(.488,abs(fract((vOp.z+.5)*5.4)-.5)));roughnessFactor=clamp(roughnessFactor*(.8+.5*w1),0.,1.);',
  stone: 'float w1=d3(vOp*700.),w2=d3(vOp*40.),w3=smoothstep(.56,.6,dn(vOp.xz*55.+w2*3.));diffuseColor.rgb*=(.82+.3*w1)*(.8+.34*w2)*(1.+.22*w3);roughnessFactor=clamp(roughnessFactor*(.8+.45*w2),0.,1.);'
};
export const worn = (m, kind) => {
  m.onBeforeCompile = s => {
    s.vertexShader = 'varying vec3 vOp;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvOp=position;');
    s.fragmentShader = 'varying vec3 vOp;\n' + GRAIN + '\n' + s.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + WORN[kind]);
  };
  m.customProgramCacheKey = () => 'worn-' + kind; return m;
};
// Water in a bowl: the surface leans a little this way and that, more when the air moves, so what it mirrors is never perfectly still.
export const ripple = m => {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uTime: shared.uTime, uDraft: shared.uDraft });
    s.vertexShader = 'varying vec3 vOp;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvOp=position;');
    s.fragmentShader = 'varying vec3 vOp;uniform float uTime,uDraft;\n' + GRAIN + '\n' + s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
vec2 rp=vOp.xz*17.;float rk=.03+.07*uDraft;vec3 lean=vec3(dn(rp+uTime*.21)-dn(rp*1.9-uTime*.17+4.),0.,dn(rp.yx+7.-uTime*.19)-dn(rp.yx*1.7+uTime*.23+2.))*rk;normal=normalize(normal+(viewMatrix*vec4(lean,0.)).xyz);`);
  };
  m.customProgramCacheKey = () => 'ripple'; return m;
};
// Glass is clear where you look straight through it and catches the light where it curves away, so its edges are drawn and its middle is not. What shines on it stays bright.
export const clear = (m, least, most) => {
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `float rim=pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),2.);diffuseColor.a=clamp(mix(${least.toFixed(2)},${most.toFixed(2)},rim)+min(.5,.8*max(totalSpecular.r,max(totalSpecular.g,totalSpecular.b))),0.,1.);\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => `clear${least}-${most}`; m.clone = function () { return clear(T.MeshPhysicalMaterial.prototype.clone.call(this), least, most); }; return m;
};
export const M = {  // Shared by every piece, so ten candles cost no more than one.
  brass: worn(mat(0xb98a42, .3, 1), 'metal'), bronze: worn(mat(0x6e4f30, .42, 1), 'metal'), silver: worn(mat(0xb9b6ae, .26, 1), 'metal'), wick: mat(0x16110d, 1), ash: mat(0x8d8780, 1), stick: mat(0x4a2f20, .95),
  grip: worn(mat(0x2a150c, .45), 'wood'), leather: worn(mat(0x3c1013, .52), 'clay'), page: mat(0xd9ccb0, .9), river: worn(mat(0x5c5a57, .62), 'stone'), clay: worn(mat(0x23201f, .5), 'clay'), stem: mat(0x32462a, .8), leaf: mat(0x3a5230, .75, 0, { side: T.DoubleSide }),
  terra: worn(mat(0x7d4526, .82), 'clay'), oil: mat(0x4a3108, .12, 0, { shadowSide: T.DoubleSide }), wood: worn(mat(0x4b2413, .42), 'wood'), gilt: worn(mat(0xc99a45, .27, 1), 'metal'), copper: worn(mat(0x9a5230, .33, 1), 'metal'), enamel: mat(0x1d3a72, .3), shell: mat(0xcdb59a, .55, 0, { side: T.DoubleSide }), facets: worn(mat(0xc99a45, .27, 1, { flatShading: true }), 'metal'),
  glass: clear(new T.MeshPhysicalMaterial({ color: 0xd8c79c, roughness: .06, metalness: 0, transparent: true, opacity: .42, clearcoat: 1, envMapIntensity: 1.8, side: T.DoubleSide, depthWrite: false }), .07, .62),
  paper: mat(0xdccfb3, .88, 0, { side: T.DoubleSide }), wax: mat(0x7c1519, .38), water: ripple(new T.MeshPhysicalMaterial({ color: 0x1b2326, roughness: .05, metalness: 0, transparent: true, opacity: .72, clearcoat: 1 })),
  quartz: new T.MeshPhysicalMaterial({ color: 0xdfe4ea, roughness: .08, metalness: 0, transparent: true, opacity: .62, flatShading: true, clearcoat: 1, envMapIntensity: 2.4, side: T.DoubleSide })
};
// What a thing can be made of, by the names in TYPES (state.js). Made once, when the first piece asks for it, and then shared like M.
const SHELF = {}, ASK = {
  black: () => worn(mat(0x1d1b1a, .5, .85), 'metal'), dark: () => worn(mat(0x1c0f0a, .4), 'wood'), pale: () => worn(mat(0xa98455, .5), 'wood'), stone: () => worn(mat(0x7a756c, .72), 'stone'), slate: () => worn(mat(0x2b2e33, .5), 'stone'),
  marble: () => worn(mat(0xd9d4ca, .24), 'marble'), ivory: () => worn(mat(0xcbb994, .5), 'clay'), 'stone-dark': () => worn(mat(0x2c2b2b, .55), 'stone'), 'stone-pale': () => worn(mat(0xb6ab98, .66), 'stone'), 'stone-red': () => worn(mat(0x7c4232, .64), 'stone'), 'stone-blue': () => worn(mat(0x1c3f92, .38), 'stone'),
  'book-brown': () => worn(mat(0x3f2412, .55), 'clay'), 'book-black': () => worn(mat(0x141110, .5), 'clay'), 'book-blue': () => worn(mat(0x14234a, .52), 'clay'), 'book-green': () => worn(mat(0x17301f, .52), 'clay'),
  ...Object.fromEntries([['rose', 0xf0b3bd], ['violet', 0xa98ad8], ['smoke', 0x5b4c42]].map(([k, c]) => ['quartz-' + k, () => { const m = M.quartz.clone(); m.color.setHex(c); m.opacity = .72; return m; }])),
  'top-marble': () => worn(mat(0xcfcac0, .3), 'marble'), 'top-slate': () => worn(mat(0x34373c, .46), 'marble'), 'top-oak': () => worn(mat(0x8a5f35, .55), 'board'), 'top-walnut': () => worn(mat(0x4a2a17, .45), 'board')
};
export const made = k => M[k] || (SHELF[k] ??= (m => { keep.add(m); return m; })(ASK[k]()));
export const WAXES = { white: 0xece8de, gold: 0xc98f2c, red: 0x7a1418, blue: 0x22386e, green: 0x2a4a30, black: 0x1f1c1c };
const BLOOM = { white: 0xe9e2d3, gold: 0xd98a16, red: 0x8f1620 };
export const mesh = (g, m, shadow = true) => { const o = new T.Mesh(g, m); o.castShadow = shadow; o.receiveShadow = true; return o; };

// A small brush of random marks, for wax and stone that would look plastic if they were perfectly even.
export function rough(geo, by, scale = 30, seed = 1) {
  const p = geo.attributes.position, v = new T.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const k = Math.sin(v.x * scale + seed) * Math.cos(v.y * scale * 1.3 + seed * 2) + Math.sin(v.z * scale * .8 + seed * 3) * .7;
    const l = Math.hypot(v.x, v.z) || 1; v.x += v.x / l * k * by; v.z += v.z / l * k * by; p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals(); return geo;
}

// Wax lets light through: the top of a burning candle shines from inside, less and less further down.
// Near a flame the wax is melted and shines like water; further down it is dull, a little cloudy, and paler where its edge lets light through.
const waxMat = (color, tall) => {
  const m = mat(color, .42), glow = { value: 0 };
  m.onBeforeCompile = s => {
    s.uniforms.uGlow = glow;
    s.vertexShader = 'varying float vTall;varying vec3 vOp;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvTall=position.y;vOp=position;');
    s.fragmentShader = 'varying float vTall;varying vec3 vOp;uniform float uGlow;\n' + GRAIN + '\n' + s.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nfloat dep=max(${tall.toFixed(3)}-vTall,0.),milk=d3(vOp*55.);diffuseColor.rgb*=.93+.13*milk;roughnessFactor=mix(roughnessFactor*(.82+.4*milk),.1,uGlow*exp(-dep*170.));`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\nfloat thin=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),2.5);totalEmissiveRadiance+=diffuseColor.rgb*thin*(.035+uGlow*.22*exp(-dep*9.));totalEmissiveRadiance+=uGlow*(vec3(1.5,.55,.14)*exp(-dep*42.)*1.05+vec3(.9,.25,.05)*exp(-dep*13.)*.3);`);
  };
  m.customProgramCacheKey = () => 'wax' + tall;
  m.userData.glow = glow;
  return m;
};

export const glowAt = (size, x, y) => { const e = ember(size); e.position.set(x, y, 0); e.visible = false; return e; };
export function candle(g, geo, color, top, size) {
  const wax = waxMat(color, top), body = mesh(geo, wax);
  const wick = mesh(new T.CylinderGeometry(.0011, .0014, .013, 6).translate(0, .0065, 0), M.wick, false); wick.position.y = top - .005; wick.rotation.z = .12;
  const ember = mesh(new T.SphereGeometry(.0017, 8, 6), new T.MeshBasicMaterial({ color: 0xff5a18, transparent: true, opacity: 0 }), false); ember.position.set(-.0015, top + .007, 0);
  const f = flame(size), s = smoke(.42, .8), red = glowAt(.011, -.0015, top + .007); f.position.y = top + .001; s.position.y = top + .008;
  g.add(body, wick, ember, red, f, s);
  let life = 0, out = 9;
  g.userData = { glow: top + .05, power: size, get life() { return life; }, beat(v) { f.userData.u.uBeat.value = v; }, set(on, now) { this.on = on; if (now) { life = +on; out = 9; this.step(0); } else if (!on) out = 0; },
    step(dt) {
      life += ((this.on ? 1 : 0) - life) * Math.min(1, dt * (this.on ? 3.2 : 7)); if (Math.abs((this.on ? 1 : 0) - life) < .004) life = +this.on;
      f.visible = life > .01; f.userData.u.uLife.value = life; wax.userData.glow.value = life;
      if (!this.on && out < 6) out += dt; const gone = this.on ? 9 : out;
      ember.material.opacity = Math.max(0, 1 - gone / 2.2); red.userData.u.uGlow.value = ember.material.opacity * .8; red.visible = gone < 2.2; s.visible = gone < 5;
      s.userData.u.uFade.value = Math.min(1, gone * 4) * Math.max(0, 1 - gone / 5); s.userData.u.uFrom.value = Math.max(0, gone - 1.4) * .3;
      return life !== +this.on || gone < 5;
    } };
}

// Wax that has run down the side and set there: a few narrow ridges, each ending in a small bead.
function runs(geo, list) {
  const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z); if (r < .03) continue; let k = 0;
    for (const [a, end, w] of list) { let d = Math.abs(Math.atan2(z, x) - a); d = Math.min(d, 2 * Math.PI - d); const bead = Math.exp(-(((y - end) / .006) ** 2)); if (y > end - .008) k = Math.max(k, Math.exp(-((d / (w * (1 + .5 * bead))) ** 2)) * (y > end ? .0021 + .0013 * bead : .0034 * bead)); } p.setXYZ(i, x * (1 + k / r), y, z * (1 + k / r)); }
  geo.computeVertexNormals(); return geo;
}

export const MAKE = {
  pillar(g, o) {
    const top = .185;
    g.add(mesh(lathe([[0, 0], [.052, 0], [.054, .004], [.05, .009], [.044, .011], [0, .011]]), M.bronze));
    candle(g, runs(rough(lathe([[0, .011], [.034, .011], [.0355, .02], ...Array.from({ length: 34 }, (_, i) => [.0355 - .0012 * i / 33, .026 + i * .0046]), [.034, .19], [.0325, .1935], [.030, .191], [.026, .1865], [.012, .1845], [0, .184]], 84), .0005, 60, 3), [[1.25, .128, .11], [1.62, .151, .08], [2.5, .098, .1], [-.4, .137, .1], [-2.2, .115, .11]]), WAXES[o.finish] || 0xe2d2ae, top, 1.05);
  },
  taper(g, o) {
    g.add(mesh(lathe([[0, 0], [.05, 0], [.052, .004], [.047, .009], [.03, .013], [.014, .02], [.0085, .032], [.0085, .042], [.0155, .05], [.017, .056], [.0155, .062], [.008, .07], [.007, .088], [.013, .096], [.026, .1], [.028, .104], [.025, .105], [.014, .104], [.0135, .124], [.0148, .127], [.0148, .13], [.0118, .13], [.0118, .112], [0, .112]]), M.brass));
    candle(g, lathe([[0, .112], [.0114, .112], [.0112, .2], [.0098, .33], [.0085, .355], [.006, .3625], [0, .361]], 28), WAXES[o.finish] || 0xe7dcc3, .361, .92);
  },
  lamp(g) {  // A small open clay lamp, pinched at the lip where the wick rests
    const b = lathe([[0, .004], [.026, .004], [.03, 0], [.033, .001], [.05, .016], [.056, .03], [.0575, .034], [.055, .0345], [.05, .029], [.032, .014], [0, .0115]], 72), p = b.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = Math.exp(-a * a * 9) * Math.min(1, y / .034) ** 1.5; p.setXYZ(i, x * (1 + k * .3), y + k * .006, z * (1 - k * .25)); }
    g.add(mesh(rough(b, .0004, 70, 4), M.terra)); const o = mesh(new T.CircleGeometry(.0475, 40).rotateX(-Math.PI / 2), M.oil); o.position.y = .026; g.add(o);
    const w = new T.Group(); candle(w, new T.CylinderGeometry(.0022, .0026, .03, 8).rotateZ(-1.1).translate(-.012, .03, 0), 0xb5a88c, .036, .82); w.position.x = .054; g.add(w); g.userData = w.userData; g.rotation.y = -.5;
  },
  incense(g) {
    g.add(mesh(lathe([[0, .012], [.03, .012], [.034, 0], [.038, 0], [.036, .014], [.052, .02], [.072, .036], [.079, .056], [.077, .068], [.082, .073], [.081, .077], [.074, .076], [.071, .064], [0, .062]]), M.bronze));
    g.add(mesh(rough(lathe([[0, .069], [.03, .0675], [.055, .065], [.073, .064]], 40), .001, 90), M.ash, false));
    const stick = mesh(new T.CylinderGeometry(.0013, .0013, .19, 8).translate(0, .095, 0), M.stick), tip = new T.Group(), ember = mesh(new T.CylinderGeometry(.0015, .0016, .005, 8), new T.MeshBasicMaterial({ color: 0xff6a24 }), false), cold = mesh(new T.CylinderGeometry(.0014, .0014, .008, 8), M.ash, false), s = smoke(.78);
    stick.position.y = .06; stick.rotation.z = -.16; tip.position.set(Math.sin(.16) * .19, .06 + Math.cos(.16) * .19, 0); cold.position.y = .005; const red = glowAt(.02, 0, .001); tip.add(ember, cold, red, s); g.add(stick, tip);
    let fade = 0;
    g.userData = { set(on, now) { this.on = on; if (now) { fade = +on; this.step(0); } }, step(dt) {
      fade += Math.sign(+this.on - fade) * Math.min(Math.abs(+this.on - fade), dt * .45); ember.visible = red.visible = fade > .02; red.userData.u.uGlow.value = fade; s.visible = fade > .01; s.userData.u.uFade.value = fade; s.userData.u.uFrom.value = this.on ? 0 : (1 - fade) * .9; return fade !== +this.on; } };
  },
  bowl(g, o) {
    g.add(mesh(lathe([[0, .006], [.036, .006], [.038, 0], [.043, 0], [.041, .01], [.07, .022], [.096, .044], [.108, .066], [.11, .071], [.107, .072], [.093, .05], [.066, .029], [.03, .02], [0, .019]]), o.finish === 'clay' ? M.terra : made(o.finish || 'silver')));
    const w = mesh(new T.CircleGeometry(1, 56).rotateX(-Math.PI / 2), M.water, false); g.add(w); let k = 0;
    g.userData = { set(on, now) { this.on = on; if (now) { k = +on; this.step(0); } }, step(dt) { k += Math.sign(+this.on - k) * Math.min(Math.abs(+this.on - k), dt * .9); w.visible = k > .02; w.position.y = .022 + .034 * k; w.scale.setScalar(.045 + .053 * Math.sqrt(k)); return k !== +this.on; } };
  },
  bell(g, o) {
    const b = new T.Group();
    b.add(mesh(lathe([[.05, 0], [.053, .001], [.053, .005], [.046, .016], [.037, .036], [.0325, .058], [.029, .07], [.018, .079], [.006, .082], [.006, .088], [.011, .092], [.006, .096], [0, .096], [0, .078], [.017, .075], [.027, .066], [.034, .036], [.049, .001]]), made(o.finish || 'brass')),
      mesh(lathe([[0, .092], [.007, .094], [.0095, .108], [.0075, .122], [.011, .142], [.012, .156], [.0075, .166], [.009, .172], [.006, .178], [0, .179]], 32), M.grip));
    g.add(b); let t = 9;
    g.userData = { act() { t = 0; }, step(dt) { t += dt; const a = Math.max(0, 1 - t / 1.1); b.rotation.z = Math.sin(t * 17) * .2 * a; b.position.y = Math.abs(Math.sin(t * 17)) * .008 * a; return t < 1.2; } };
  },
  book(g, o) {
    const hide = o.finish ? made('book-' + o.finish) : M.leather, W = .15, D = .21, H = .03, cover = (c, y) => { const m = mesh(new T.BoxGeometry(W + .008, .0035, D + .01).translate(W / 2 + .004, 0, 0), c); m.position.set(-W / 2, y, 0); return m; };
    const back = cover(hide, .002), front = new T.Group(), lid = cover(hide, 0); lid.position.x = 0; front.add(lid);
    for (const [w, d, x, z] of [[W * .78, .0022, W / 2, D * .42], [W * .78, .0022, W / 2, -D * .42], [.0022, D * .84, W * .11, 0], [.0022, D * .84, W * .89, 0]]) front.add(mesh(new T.BoxGeometry(w, .0006, d).translate(x + .004, .002, z), M.brass, false));
    front.add(mesh(new T.PlaneGeometry(W * .97, D * .97).rotateX(Math.PI / 2).translate(W / 2 + .002, -.002, 0), M.page, false));
    front.position.set(-W / 2, H + .0055, 0);
    const pages = mesh(new T.BoxGeometry(W, H - .001, D).translate(.001, H / 2 + .0035, 0), [M.page, M.page, M.page, M.page, M.page, M.page]);
    const spine = mesh(new T.CylinderGeometry(H * .58, H * .58, D + .01, 20, 1, false, Math.PI, Math.PI).rotateX(Math.PI / 2).scale(.36, 1, 1), hide); spine.position.set(-W / 2, H / 2 + .0035, 0);
    g.add(back, front, pages, spine); let k = 0;
    g.userData = { set(on, now) { this.on = on; if (now) { k = +on; this.step(0); } }, step(dt) { k += Math.sign(+this.on - k) * Math.min(Math.abs(+this.on - k), dt * 1.1); const e = k * k * (3 - 2 * k); front.rotation.z = e * Math.PI * .985; front.position.y = H + .0055 - e * .012; g.children.forEach(c => { if (c.isMesh || c.isGroup) c.userData.x ??= c.position.x; c.position.x = c.userData.x + e * W * .5; }); return k !== +this.on; } };
  },
  flowers(g, o) {
    g.add(mesh(lathe([[0, 0], [.03, 0], [.033, .004], [.045, .03], [.052, .06], [.047, .092], [.03, .12], [.022, .138], [.025, .152], [.031, .158], [.028, .159], [.019, .14], [0, .13]]), M.clay));
    const petal = new T.SphereGeometry(1, 7, 5).scale(.0085, .0024, .0135).translate(0, 0, .011), count = 74, bloomMat = mat(BLOOM[o.color], .68), dummy = new T.Object3D(), heads = [[-.052, .262, .02, .95], [.046, .275, .015, 1], [-.004, .322, -.01, 1.12], [.078, .222, -.026, .85], [-.083, .216, -.018, .82], [.014, .232, .062, .9]];
    const inst = new T.InstancedMesh(petal, bloomMat, count * heads.length); inst.castShadow = inst.receiveShadow = true; let i = 0;
    for (const [x, y, z, s] of heads) {
      const from = new T.Vector3(x * .1, .14, z * .1), to = new T.Vector3(x, y - .008, z), mid = new T.Vector3(x * .5, (y + .14) * .5 + .02, z * .5);
      g.add(mesh(new T.TubeGeometry(new T.QuadraticBezierCurve3(from, mid, to), 10, .0019, 6), M.stem));
      const lf = mesh(new T.CircleGeometry(.03, 10).scale(.34, 1, 1).translate(0, .03, 0), M.leaf); lf.position.copy(mid); lf.rotation.set(.5 + z * 4, x * 30, x > 0 ? -.9 : .9); g.add(lf);
      const tilt = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(x * 5, 1, z * 6 + .35).normalize());
      for (let k = 0; k < count; k++) {  // Petals follow the spiral that a real flower head grows in.
        const f = k / count, a = k * 2.39996, up = Math.acos(1 - f * 1.05), q = new T.Quaternion().setFromEuler(new T.Euler(-1.25 + up * .95, a, 0, 'YXZ'));
        dummy.position.set(Math.sin(a) * Math.sin(up) * .012 * s, Math.cos(up) * .012 * s, Math.cos(a) * Math.sin(up) * .012 * s).applyQuaternion(tilt).add(new T.Vector3(x, y, z));
        dummy.quaternion.copy(tilt).multiply(q); dummy.scale.setScalar(s * (.62 + f * .62)); dummy.updateMatrix(); inst.setMatrixAt(i, dummy.matrix); inst.setColorAt(i++, new T.Color().setScalar(.62 + f * .3 + Math.sin(k * 7) * .08));
      }
    }
    inst.computeBoundingSphere(); g.add(inst); g.userData = { color(c) { bloomMat.color.setHex(BLOOM[c]); } };
  },
  crystal(g, o) {
    g.add(mesh(rough(new T.SphereGeometry(.06, 28, 14, 0, 6.2832, 0, 1.6).scale(1, .3, .85), .003, 70), M.river));
    for (const [x, z, h, r, a, b] of [[0, 0, .125, .019, .06, .05], [.03, .01, .078, .013, .42, .1], [-.028, .012, .09, .014, -.32, .16], [.006, .032, .055, .011, .1, .5], [-.008, -.03, .07, .012, -.1, -.35], [.04, -.02, .045, .009, .62, -.3]]) {
      const c = mesh(lathe([[0, 0], [r * .92, 0], [r, h * .7], [r * .42, h * .93], [0, h]], 6), o.finish ? made('quartz-' + o.finish) : M.quartz); c.position.set(x, .008, z); c.rotation.set(b, x * 40, -a); g.add(c);
    }
  },
  stone(g, o) { g.add(mesh(rough(new T.SphereGeometry(.05, 40, 24).scale(1.05, .46, .8).translate(0, .022, 0), .0016, 42, 5), o.finish ? made('stone-' + o.finish) : M.river)); },
  beads(g, o) {  // Thirty-three beads laid down in a loose loop, with a plain tassel
    const N = 33, at = a => { const r = .058 + .008 * Math.sin(a * 2 + .6) + .004 * Math.sin(a * 3); return new T.Vector3(Math.cos(a) * r * 1.12, .0055, Math.sin(a) * r * .82 - .008); }, m = new T.Matrix4(), round = new T.InstancedMesh(new T.SphereGeometry(.0058, 18, 12), made(o.finish || 'wood'), N); round.castShadow = round.receiveShadow = true;
    const line = new T.CatmullRomCurve3(Array.from({ length: 60 }, (_, i) => at(i / 60 * Math.PI * 2)), true); line.getSpacedPoints(N).slice(0, N).forEach((p, i) => round.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z))); round.computeBoundingSphere();
    const end = at(1.2), knot = mesh(new T.SphereGeometry(.0072, 16, 12).scale(.8, .8, 1.3), M.brass); knot.position.copy(end).add(new T.Vector3(.004, 0, .013));
    g.add(round, mesh(new T.TubeGeometry(line, 160, .0009, 5, true), M.stick, false), knot);
    // Counting: the bead someone has reached is lifted a little and catches the light; the ones already passed are a shade lighter. Counting starts beside the tassel.
    const spots = line.getSpacedPoints(N).slice(0, N), first = 7, pale = new T.Color(1.5, 1.42, 1.3), held = new T.Color(3.4, 2.9, 2.1), plain = new T.Color(1, 1, 1);
    g.userData = { bead(n) { spots.forEach((p, i) => { const k = (i - first + N) % N + 1; round.setMatrixAt(i, m.makeTranslation(p.x, p.y + (k === n ? .0028 : 0), p.z)); round.setColorAt(i, k === n ? held : k < n ? pale : plain); }); round.instanceMatrix.needsUpdate = true; round.instanceColor.needsUpdate = true; } }; g.userData.bead(0);
    for (let i = 0; i < 14; i++) { const a = (i / 13 - .5) * .55, s = knot.position.clone(), e = s.clone().add(new T.Vector3(Math.sin(a + .25) * .036, -.0035, Math.cos(a + .25) * .036)), q = s.clone().lerp(e, .5); q.y += .0015 + (i % 3) * .0008; g.add(mesh(new T.TubeGeometry(new T.QuadraticBezierCurve3(s, q, e), 6, .0009, 4), M.wax)); }
  },
  note(g) {
    const p = new T.PlaneGeometry(.13, .09, 12, 6).rotateX(-Math.PI / 2), a = p.attributes.position;
    for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i); a.setY(i, .004 + Math.abs(x) ** 2 * 1.6 + Math.abs(z) * .03); }
    p.computeVertexNormals(); const fold = p.clone().scale(.96, 1, .52).translate(0, .0035, -.019), seal = mesh(rough(lathe([[0, 0], [.0125, 0], [.0135, .002], [.011, .0042], [.0085, .003], [0, .0032]], 30), .0009, 260), M.wax);
    seal.position.set(0, .0085, .006); g.add(mesh(p, M.paper), mesh(fold, M.paper), seal);
  },
  name(g, o) {
    const W = .17, H = .105, c = document.createElement('canvas'); c.width = 680; c.height = 420;
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
    const frame = new T.Group(), face = mesh(new T.PlaneGeometry(W, H), new T.MeshStandardMaterial({ map: tex, roughness: .85 }), false);
    for (const [w, h, x, y] of [[W + .016, .008, 0, H / 2 + .004], [W + .016, .008, 0, -H / 2 - .004], [.008, H, W / 2 + .004, 0], [.008, H, -W / 2 - .004, 0]]) frame.add(mesh(new T.BoxGeometry(w, h, .011).translate(x, y, 0), M.brass));
    frame.add(face, mesh(new T.BoxGeometry(W, H, .005).translate(0, 0, -.004), M.grip)); frame.position.set(0, H / 2 + .008, 0); frame.rotation.x = -.2; g.add(frame);
    const leg = mesh(new T.BoxGeometry(.03, .1, .003), M.grip); leg.position.set(0, .046, -.038); leg.rotation.x = .42; g.add(leg);
    g.userData = { tips: frame, leg, text(t) {
      const x = c.getContext('2d'); x.fillStyle = '#e6dac0'; x.fillRect(0, 0, 680, 420); x.fillStyle = '#120b07'; x.textAlign = 'center'; x.textBaseline = 'middle';
      let size = 132, lines; const font = () => { x.font = `600 ${size}px "Source Serif 4",Georgia,serif`; };
      do { font(); lines = ['']; for (const w of t.trim().split(/\s+/)) { const next = (lines.at(-1) + ' ' + w).trim(); if (x.measureText(next).width > 590 && lines.at(-1)) lines.push(w); else lines[lines.length - 1] = next; } size -= 6; } while (size > 24 && (lines.length * size * 1.2 > 360 || lines.some(l => x.measureText(l).width > 600)));
      lines.forEach((l, i) => x.fillText(l, 340, 214 + (i - (lines.length - 1) / 2) * size * 1.24)); tex.needsUpdate = true; } };
    g.userData.text(o.text || '');
  },
  symbol(g, o) {  // Every symbol on the same disc of dark wood, gilded in the same gold
    const R = .066, stand = new T.Group(), { map, relief } = gilded(o.of), face = mesh(new T.CircleGeometry(R - .002, 64), new T.MeshStandardMaterial({ map, metalnessMap: relief, roughnessMap: relief, bumpMap: relief, bumpScale: .6, metalness: 1, roughness: 1 }), false);
    face.position.z = .0062; stand.add(mesh(new T.CylinderGeometry(R, R, .012, 64).rotateX(Math.PI / 2), M.grip), mesh(new T.TorusGeometry(R, .0032, 12, 72), M.brass), face);
    stand.position.set(0, R + .014, 0); stand.rotation.x = -.14; g.add(stand);
    g.add(mesh(lathe([[0, 0], [.036, 0], [.038, .004], [.034, .008], [.02, .011], [.012, .018], [0, .018]]).scale(1, 1, .72), M.brass)); g.userData = { tips: stand };
  },
  artifact(g, o) { MODEL[o.of](g); },
  deck(g) { pack(g, '#4d1115', '#3a0c10', x => { x.beginPath(); x.moveTo(140, 130); x.lineTo(215, 240); x.lineTo(140, 350); x.lineTo(65, 240); x.closePath(); }); }
};
export function pack(g, back, middle, shape) {  // A pack lying face down, squared up by hand and so never quite straight
  const W = .07, D = .12, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 280; c.height = 480;
  x.fillStyle = back; x.fillRect(0, 0, 280, 480); x.strokeStyle = '#d9b979'; x.lineWidth = 1.5; x.globalAlpha = .5; for (let i = -480; i < 760; i += 28) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 480, 480); x.moveTo(i, 480); x.lineTo(i + 480, 0); x.stroke(); }
  x.globalAlpha = 1; x.lineWidth = 4; x.strokeRect(14, 14, 252, 452); x.lineWidth = 2; x.strokeRect(24, 24, 232, 432); shape(x); x.fillStyle = middle; x.fill(); x.stroke();
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; const top = new T.MeshStandardMaterial({ map, roughness: .6 });
  for (let i = 0; i < 16; i++) { const h = .0019, m = mesh(new T.BoxGeometry(W, h - .0002, D), i === 15 ? [M.page, M.page, top, M.page, M.page, M.page] : M.page); m.position.set(Math.sin(i * 5) * .0011, h * (i + .5), Math.cos(i * 3) * .0011); m.rotation.y = Math.sin(i * 7 + 1) * .014; g.add(m); }
}

function gilded(of) {  // The symbol as a picture in color, and as a map of what is metal (blue), how rough it is (green) and how high it stands (red)
  const S = 640, both = [0, 1].map(() => { const c = document.createElement('canvas'); c.width = c.height = S; return c; }), [x, y] = both.map(c => c.getContext('2d')), d = SIGN[of], inner = INNER[of];
  x.fillStyle = '#23120a'; x.fillRect(0, 0, S, S); for (let i = 0; i < S; i += 3) { x.fillStyle = `rgba(${i % 2 ? '120,70,36' : '0,0,0'},${(.05 + .07 * Math.abs(Math.sin(i * .37) * Math.sin(i * .11))).toFixed(3)})`; x.fillRect(0, i, S, 2); }
  y.fillStyle = 'rgb(0,132,0)'; y.fillRect(0, 0, S, S);
  for (const [q, gold, wood] of [[x, '#e2b45c', '#23120a'], [y, 'rgb(255,104,176)', 'rgb(0,132,0)']]) {
    q.save(); q.translate(S / 2, S / 2); q.strokeStyle = gold; q.lineWidth = 3; q.beginPath(); q.arc(0, 0, S * .455, 0, Math.PI * 2); q.stroke();
    q.scale(S * .0066, S * .0066); q.fillStyle = gold; q.fill(new Path2D(d)); if (RING[of]) { q.lineWidth = 4; q.beginPath(); q.arc(0, 0, RING[of], 0, Math.PI * 2); q.stroke(); }
    if (inner) { q.translate(0, inner.y); q.scale(inner.by, inner.by); q.fillStyle = wood; q.fill(new Path2D(inner.d)); } q.restore();
  }
  const [map, relief] = both.map(c => { const t = new T.CanvasTexture(c); t.anisotropy = 8; return t; }); map.colorSpace = T.SRGBColorSpace; return { map, relief };
}

// Models after objects in museums. data/sanctuary.json names each one and says what we changed.
const MODEL = {
  cone(g) {  // The nail of Gudea, 11.6 by 5.9 cm, lying on a small wooden rest. The marks are strokes, not signs.
    const nail = new T.Group(), body = mesh(rough(lathe([[0, 0], [.022, .001], [.0285, .006], [.0295, .012], [.027, .018], [.02, .022], [.0185, .027], [.0165, .055], [.0125, .088], [.0065, .111], [.003, .1155], [0, .116]], 48), .0005, 80, 2), M.terra); nail.add(body);
    const marks = new T.InstancedMesh(new T.ConeGeometry(.0009, .0052, 3), M.clay, 150), at = new T.Object3D(); let n = 0;
    for (let row = 0; row < 10; row++) for (let k = 0; k < 15; k++) { const h = .031 + row * .0068, r = T.MathUtils.lerp(.0186, .0112, (h - .027) / .066) + .0001, a = k / 15 * Math.PI * 2 + Math.sin(row * 9 + k * 4) * .09; at.position.set(Math.cos(a) * r, h, Math.sin(a) * r); at.rotation.set(0, -a, (row + k) % 3 ? 0 : 1.2); at.updateMatrix(); marks.setMatrixAt(n++, at.matrix); }
    marks.computeBoundingSphere(); nail.add(marks); nail.rotation.z = -Math.PI / 2 - .08; nail.position.set(-.056, .034, 0); g.add(nail);
    for (const x of [-.028, .034]) g.add(mesh(new T.BoxGeometry(.008, x < 0 ? .014 : .017, .036).translate(x, x < 0 ? .007 : .0085, 0), M.wood)); g.add(mesh(new T.BoxGeometry(.1, .005, .042).translate(.002, .0025, 0), M.wood));
  },
  kiddush(g) {  // 12.5 cm high, eight sides, a stepped foot
    g.add(mesh(lathe([[0, 0], [.0335, 0], [.0335, .004], [.027, .008], [.026, .012], [.018, .017], [.009, .022], [.0065, .03], [.0115, .037], [.012, .041], [.0065, .048], [.0085, .054], [.022, .06], [.033, .07], [.037, .086], [.04, .106], [.0475, .125], [.0455, .125], [.038, .106], [.035, .087], [.03, .073], [0, .064]], 8), M.facets));
  },
  lota(g) {  // Round body, narrow neck and wide lip: brass, with a band and a foot of copper
    g.add(mesh(lathe([[0, .004], [.03, .008], [.055, .022], [.0715, .046], [.0757, .07], [.0725, .092], [.058, .112], [.04, .122], [.036, .13], [.038, .138], [.049, .148], [.058, .155], [.0575, .159], [.05, .154], [.034, .139], [.032, .13], [0, .118]]), M.brass));
    g.add(mesh(lathe([[.0755, .0585], [.0772, .06], [.0778, .07], [.0772, .08], [.0745, .0825]]), M.copper), mesh(lathe([[0, 0], [.034, 0], [.036, .003], [.031, .0095], [.028, .012]]), M.copper), mesh(new T.TorusGeometry(.0372, .0022, 10, 56).rotateX(Math.PI / 2).translate(0, .126, 0), M.copper));
  },
  lamp(g) {  // The shape of a Mamluk lamp at half its height, with bands of blue and gold and no writing
    const wall = [[.019, .012], [.022, .016], [.04, .03], [.058, .052], [.0635, .07], [.06, .086], [.045, .1], [.036, .108], [.041, .13], [.052, .16], [.061, .18]], r = y => { const i = Math.max(1, wall.findIndex(p => p[1] >= y)), [a, b] = [wall[i - 1], wall[i]]; return T.MathUtils.lerp(a[0], b[0], (y - a[1]) / (b[1] - a[1])); };
    const band = (a, b, m, out = .0006) => mesh(lathe(Array.from({ length: 7 }, (_, i) => { const y = a + (b - a) * i / 6; return [r(y) + out, y]; })), m, false); g.add(mesh(lathe(wall), M.glass, false), mesh(lathe([[0, 0], [.03, 0], [.031, .003], [.022, .008], [.0185, .013], [0, .013]]), M.glass, false));
    g.add(band(.041, .0475, M.enamel), band(.136, .154, M.enamel)); for (const y of [.039, .0475, .134, .154, .1765]) g.add(band(y, y + .0018, M.gilt, .0011));
    for (let i = 0; i < 12; i++) for (const [y, s] of [[.145, .0052], [.0443, .0022]]) { const a = i / 12 * Math.PI * 2, b = mesh(new T.OctahedronGeometry(s).scale(1, 1.3, .3), M.gilt, false); b.position.set(Math.sin(a) * (r(y) + .001), y, Math.cos(a) * (r(y) + .001)); b.rotation.y = a; g.add(b); }
    for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * Math.PI * 2, l = mesh(new T.TorusGeometry(.0075, .0017, 8, 22), M.gilt); l.position.set(Math.sin(a) * .066, .077, Math.cos(a) * .066); l.rotation.y = a + Math.PI / 2; g.add(l); }
  },
  shell(g) {  // A scallop: ribs that run out from the hinge, over a shallow dome
    const N = 96, K = 20, R = .083, pts = [], idx = [];
    for (let j = 0; j <= K; j++) for (let i = 0; i <= N; i++) { const u = i / N * 2 - 1, v = j / K, a = u * 1.12, rib = Math.cos(u * Math.PI * 11), edge = R * (1 - .16 * u * u) * (1 + .018 * rib) * v; pts.push(Math.sin(a) * edge, Math.cos(a) * edge, .021 * Math.sin(Math.min(1, v * 1.06) * Math.PI * .86) * (1 - .55 * u * u) + rib * .0019 * v); }
    for (let j = 0; j < K; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    const s = new T.BufferGeometry(); s.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); s.setIndex(idx); s.computeVertexNormals(); const lean = new T.Group(); lean.add(mesh(s, M.shell), mesh(new T.BoxGeometry(.036, .011, .006).translate(0, .003, .001), M.shell));
    lean.position.set(0, .012, .012); lean.rotation.x = -.5; g.add(lean, mesh(new T.BoxGeometry(.05, .008, .034).translate(0, .004, .012), M.wood)); const leg = mesh(new T.BoxGeometry(.012, .056, .003), M.wood); leg.position.set(0, .027, -.028); leg.rotation.x = .28; g.add(leg);
  },
  stupa(g) {  // Base, dome, railing and a spire of 13 discs
    for (const [w, h, y] of [[.1, .012, 0], [.088, .01, .012], [.078, .012, .022]]) g.add(mesh(new T.BoxGeometry(w, h, w).translate(0, y + h / 2, 0), M.bronze));
    g.add(mesh(lathe([[0, .034], [.037, .034], [.039, .038], [.036, .041], [.0365, .05], [.039, .053], [.0385, .062], [.035, .078], [.026, .092], [.013, .099], [0, .1]]), M.bronze), mesh(new T.BoxGeometry(.024, .013, .024).translate(0, .1045, 0), M.bronze), mesh(new T.BoxGeometry(.029, .003, .029).translate(0, .1125, 0), M.bronze), mesh(new T.CylinderGeometry(.002, .003, .076, 10).translate(0, .15, 0), M.bronze));
    for (let i = 0; i < 13; i++) { const r = .0165 - i * .00085; g.add(mesh(new T.CylinderGeometry(r * .86, r, .0026, 28).translate(0, .1175 + i * .0052, 0), M.bronze)); } g.add(mesh(new T.SphereGeometry(.0045, 16, 12).scale(1, 1.4, 1).translate(0, .191, 0), M.brass));
  }
};

// How wide and deep each piece is where it meets the altar, a little more under what overhangs close above it.
export const FOOT = { pillar: [.108], taper: [.104], lamp: [.115, .1], incense: [.13], bowl: [.16], bell: [.106], book: [.16, .22, 1], flowers: [.095], crystal: [.12, .1], stone: [.105, .08], beads: [.14, .11], note: [.13, .09, 1], name: [.17, .06, 1], symbol: [.08, .06], deck: [.072, .122, 1],
  cone: [.1, .045, 1], kiddush: [.07], lota: [.11], lamp_: [.09], shell: [.06, .05, 1], stupa: [.1, .1, 1] };
// Pieces that few altars have are drawn in pieces.js. It is fetched the first time an altar holds one, and adds itself to MAKE and FOOT.
export const known = type => !!MAKE[type];
// Where a model leans out of the round space it is given in state.js (TYPES, r), it is moved to the middle of that space, and made a little smaller if it must be: [x, z, scale]. Measured by the test part `places`.
const FITS = { lamp: [.009, .001, .98], singing: [.01, .007, 1], beads: [-.001, .014, 1], athame: [.013, 0, 1], branch: [.016, -.009, .905], quill: [.032, .026, 1], lantern: [0, 0, .925] };
export function build(o) {
  const g = new T.Group(); MAKE[o.type](g, o); const { tips, leg } = g.userData;
  if (tips && o.lean) {  // Only what stands in the frame or stand tips, about its lowest edge. The leg behind it is set to reach its middle again.
    const box = () => { const b = new T.Box3(); tips.updateMatrixWorld(true); tips.traverseVisible(m => m.isMesh && b.expandByObject(m, true)); return b; }, was = Math.max(0, box().min.y); tips.rotation.x -= o.lean * Math.PI / 180; tips.position.y += was - box().min.y;
    if (leg) { const c = box().getCenter(new T.Vector3()), y = c.y - .006, z = c.z - .01, back = .035; leg.position.set(0, y / 2, z - back / 2); leg.rotation.x = Math.atan2(back, y); leg.scale.y = Math.hypot(y, back) / leg.geometry.parameters.height; }
  }
  g.add(shade(...FOOT[o.type === 'artifact' ? (o.of === 'lamp' ? 'lamp_' : o.of) : o.type])); g.userData.on = o.on; g.userData.look = look(o); g.userData.set?.(o.on, true);
  const fit = FITS[o.type], k = (o.size || 1) * (fit?.[2] || 1); if (fit) { const mid = new T.Group(); mid.add(...g.children); mid.position.set(-fit[0], 0, -fit[1]); g.add(mid); }
  g.userData.size = k; if (k !== 1) { g.scale.setScalar(k); g.traverse(m => { const u = m.material?.uniforms?.uSize; if (u) u.value *= k; }); }  // Flames and embers are drawn to face the visitor and do not follow the scale by themselves.
  g.name = o.id; g.position.set(o.x, 0, o.z); g.rotation.y = -o.turn * Math.PI / 180;
  return g;
}
export const look = o => [o.of, o.finish, o.size, o.lean, o.holds, o.photo].join('|');  // When one of these changes, the piece is built anew
const keep = new Set([...Object.values(M), ...SHADES]);
export function drop(root) {  // Give the graphics card back what a removed piece was using.
  root.traverse(m => { if (m.isInstancedMesh) m.dispose(); if (m.geometry && !m.userData.shared) m.geometry.dispose(); for (const x of [m.material].flat()) if (x && !keep.has(x)) { for (const k of ['map', 'metalnessMap', 'emissiveMap']) x[k]?.isCanvasTexture && x[k].dispose(); x.dispose(); } });
  root.removeFromParent();
}

const CLOTH = { red: ['#4e0c11', '#b48a4a'], black: ['#100f11', '#a98a55'], ivory: ['#cfc3a9', '#8a6a35'], blue: ['#121c3c', '#a98a55'], green: ['#16291d', '#a98a55'] };
export function cloth(kind) {  // A runner over the altar: flat on top, hanging in soft folds in front.
  if (!CLOTH[kind]) return null;
  const [base, gold] = CLOTH[kind], W = 1.42, drop = .46, d = .965, long = d + drop, c = document.createElement('canvas'), S = 720; c.width = Math.round(W * S); c.height = Math.round(long * S);
  const x = c.getContext('2d'), m = document.createElement('canvas'); m.width = c.width; m.height = c.height; const y = m.getContext('2d');
  x.fillStyle = base; x.fillRect(0, 0, c.width, c.height); y.fillStyle = '#00e600'; y.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < c.height; i += 2) { x.fillStyle = i % 4 ? '#ffffff05' : '#00000012'; x.fillRect(0, i, c.width, 1); }
  const both = (f) => { for (const [q, col] of [[x, gold], [y, '#0070c8']]) { q.strokeStyle = q.fillStyle = col; f(q); } }, w = c.width, h = c.height, e = 26;
  both(q => { q.lineWidth = 5; q.strokeRect(e, e, w - e * 2, h - e * 2); q.lineWidth = 2; q.strokeRect(e + 13, e + 13, w - e * 2 - 26, h - e * 2 - 26);
    const y0 = h - 120, step = (w - e * 2 - 26) / 22; q.lineWidth = 2.5; q.beginPath(); q.moveTo(e + 13, y0 - 27); q.lineTo(w - e - 13, y0 - 27); q.moveTo(e + 13, y0 + 27); q.lineTo(w - e - 13, y0 + 27); q.stroke();
    for (let i = 0; i < 22; i++) { const cx = e + 13 + step * (i + .5); q.beginPath(); q.moveTo(cx, y0 - 17); q.lineTo(cx + 15, y0); q.lineTo(cx, y0 + 17); q.lineTo(cx - 15, y0); q.closePath(); i % 2 ? q.stroke() : q.fill(); } });
  const tex = new T.CanvasTexture(c), orm = new T.CanvasTexture(m); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = orm.anisotropy = 8;
  const g = new T.PlaneGeometry(W, long, 110, 90), p = g.attributes.position, bend = .022;
  for (let i = 0; i < p.count; i++) {
    const px = p.getX(i), s = long / 2 - p.getY(i), over = s - d;  // s runs from the back edge, over the top, and down the front
    if (over <= 0) p.setXYZ(i, px, .0035, -d / 2 + s - .004);
    else { const a = Math.min(over / bend, Math.PI / 2), down = Math.max(0, over - bend * Math.PI / 2), f = down / drop, fold = (Math.sin(px * 27) * .6 + Math.sin(px * 11 + 1) * .7 + Math.sin(px * 47 + 2) * .16) * .017 * f ** .7;
      p.setXYZ(i, px * (1 - f * .012), .0035 - bend * (1 - Math.cos(a)) - down, d / 2 - .004 + bend * Math.sin(a) + fold + .016 * f); }
  }
  g.computeVertexNormals();
  const o = mesh(g, new T.MeshStandardMaterial({ map: tex, roughnessMap: orm, metalnessMap: orm, metalness: 1, roughness: 1, side: T.DoubleSide })); o.userData.maps = [tex, orm];
  return o;
}

// A top for the altar that a visitor can choose instead of the one the place has. It sits over that one like a lid, so it fits every altar.
export const LID = .012;
export function lid(kind) {
  const m = made('top-' + kind), g = new T.Group(), soft = .008, W = 2.09, D = .955, H = .064, shape = new T.Shape(), a = W / 2 - soft, b = D / 2 - soft;
  shape.moveTo(-a, -b); shape.lineTo(a, -b); shape.lineTo(a, b); shape.lineTo(-a, b); g.add(mesh(new T.ExtrudeGeometry(shape, { depth: H - soft * 2, bevelSize: soft, bevelThickness: soft, bevelSegments: 3 }).rotateX(-Math.PI / 2).translate(0, LID - H + soft, 0), m)); return g;
}
