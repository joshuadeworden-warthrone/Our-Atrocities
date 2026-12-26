// The things that can stand on the altar. Every shape is drawn here in code, in meters, standing on y = 0.
import * as T from 'three';
import { flame, smoke } from './effects.js';

const lathe = (pts, n = 56) => new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), n);
const mat = (color, roughness, metalness = 0, more) => new T.MeshStandardMaterial({ color, roughness, metalness, ...more });
const M = {  // Shared by every piece, so ten candles cost no more than one.
  brass: mat(0xb98a42, .3, 1), bronze: mat(0x6e4f30, .42, 1), silver: mat(0xb9b6ae, .26, 1), wick: mat(0x16110d, 1), ash: mat(0x8d8780, 1), stick: mat(0x4a2f20, .95),
  grip: mat(0x2a150c, .45), leather: mat(0x3c1013, .52), page: mat(0xd9ccb0, .9), river: mat(0x5c5a57, .62), clay: mat(0x23201f, .5), stem: mat(0x32462a, .8), leaf: mat(0x3a5230, .75, 0, { side: T.DoubleSide }),
  terra: mat(0x7d4526, .82), oil: mat(0x4a3108, .12, 0, { shadowSide: T.DoubleSide }), wood: mat(0x4b2413, .42),
  paper: mat(0xdccfb3, .88, 0, { side: T.DoubleSide }), wax: mat(0x7c1519, .38), water: new T.MeshPhysicalMaterial({ color: 0x1b2326, roughness: .05, metalness: 0, transparent: true, opacity: .72, clearcoat: 1 }),
  quartz: new T.MeshPhysicalMaterial({ color: 0xdfe4ea, roughness: .08, metalness: 0, transparent: true, opacity: .62, flatShading: true, clearcoat: 1, envMapIntensity: 2.4, side: T.DoubleSide })
};
const BLOOM = { white: 0xe9e2d3, gold: 0xd98a16, red: 0x8f1620 };
const mesh = (g, m, shadow = true) => { const o = new T.Mesh(g, m); o.castShadow = shadow; o.receiveShadow = true; return o; };

// A small brush of random marks, for wax and stone that would look plastic if they were perfectly even.
function rough(geo, by, scale = 30, seed = 1) {
  const p = geo.attributes.position, v = new T.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const k = Math.sin(v.x * scale + seed) * Math.cos(v.y * scale * 1.3 + seed * 2) + Math.sin(v.z * scale * .8 + seed * 3) * .7;
    const l = Math.hypot(v.x, v.z) || 1; v.x += v.x / l * k * by; v.z += v.z / l * k * by; p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals(); return geo;
}

// Wax lets light through: the top of a burning candle shines from inside, less and less further down.
const waxMat = (color, tall) => {
  const m = mat(color, .42), glow = { value: 0 };
  m.onBeforeCompile = s => {
    s.uniforms.uGlow = glow;
    s.vertexShader = 'varying float vTall;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvTall=position.y;');
    s.fragmentShader = 'varying float vTall;uniform float uGlow;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\nfloat dep=max(${tall.toFixed(3)}-vTall,0.);totalEmissiveRadiance+=uGlow*(vec3(1.5,.55,.14)*exp(-dep*42.)*.75+vec3(.9,.25,.05)*exp(-dep*13.)*.2);`);
  };
  m.customProgramCacheKey = () => 'wax' + tall;
  m.userData.glow = glow;
  return m;
};

function candle(g, geo, color, top, size) {
  const wax = waxMat(color, top), body = mesh(geo, wax);
  const wick = mesh(new T.CylinderGeometry(.0011, .0014, .013, 6).translate(0, .0065, 0), M.wick, false); wick.position.y = top - .005; wick.rotation.z = .12;
  const ember = mesh(new T.SphereGeometry(.0017, 8, 6), new T.MeshBasicMaterial({ color: 0xff5a18, transparent: true, opacity: 0 }), false); ember.position.set(-.0015, top + .007, 0);
  const f = flame(size), s = smoke(.42, .8); f.position.y = top + .001; s.position.y = top + .008;
  g.add(body, wick, ember, f, s);
  let life = 0, out = 9;
  g.userData = { glow: top + .05, power: size, get life() { return life; }, set(on, now) { this.on = on; if (now) { life = +on; out = 9; this.step(0); } else if (!on) out = 0; },
    step(dt) {
      life += ((this.on ? 1 : 0) - life) * Math.min(1, dt * (this.on ? 3.2 : 7)); if (Math.abs((this.on ? 1 : 0) - life) < .004) life = +this.on;
      f.visible = life > .01; f.userData.u.uLife.value = life; wax.userData.glow.value = life;
      if (!this.on && out < 6) out += dt; const gone = this.on ? 9 : out;
      ember.material.opacity = Math.max(0, 1 - gone / 2.2); s.visible = gone < 5;
      s.userData.u.uFade.value = Math.min(1, gone * 4) * Math.max(0, 1 - gone / 5); s.userData.u.uFrom.value = Math.max(0, gone - 1.4) * .3;
      return life !== +this.on || gone < 5;
    } };
}

const MAKE = {
  pillar(g) {
    const top = .185;
    g.add(mesh(lathe([[0, 0], [.052, 0], [.054, .004], [.05, .009], [.044, .011], [0, .011]]), M.bronze));
    candle(g, rough(lathe([[0, .011], [.034, .011], [.0355, .02], [.035, .09], [.0345, .17], [.034, .19], [.0325, .1935], [.030, .191], [.026, .1865], [.012, .1845], [0, .184]], 48), .0005, 60, 3), 0xe2d2ae, top, 1.05);
  },
  taper(g) {
    g.add(mesh(lathe([[0, 0], [.05, 0], [.052, .004], [.047, .009], [.03, .013], [.014, .02], [.0085, .032], [.0085, .042], [.0155, .05], [.017, .056], [.0155, .062], [.008, .07], [.007, .088], [.013, .096], [.026, .1], [.028, .104], [.025, .105], [.014, .104], [.0135, .124], [.0148, .127], [.0148, .13], [.0118, .13], [.0118, .112], [0, .112]]), M.brass));
    candle(g, lathe([[0, .112], [.0114, .112], [.0112, .2], [.0098, .33], [.0085, .355], [.006, .3625], [0, .361]], 28), 0xe7dcc3, .361, .92);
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
    stick.position.y = .06; stick.rotation.z = -.16; tip.position.set(Math.sin(.16) * .19, .06 + Math.cos(.16) * .19, 0); cold.position.y = .005; tip.add(ember, cold, s); g.add(stick, tip);
    let fade = 0;
    g.userData = { set(on, now) { this.on = on; if (now) { fade = +on; this.step(0); } }, step(dt) {
      fade += Math.sign(+this.on - fade) * Math.min(Math.abs(+this.on - fade), dt * .45); ember.visible = fade > .02; s.visible = fade > .01; s.userData.u.uFade.value = fade; s.userData.u.uFrom.value = this.on ? 0 : (1 - fade) * .9; return fade !== +this.on; } };
  },
  bowl(g) {
    g.add(mesh(lathe([[0, .006], [.036, .006], [.038, 0], [.043, 0], [.041, .01], [.07, .022], [.096, .044], [.108, .066], [.11, .071], [.107, .072], [.093, .05], [.066, .029], [.03, .02], [0, .019]]), M.silver));
    const w = mesh(new T.CircleGeometry(1, 56).rotateX(-Math.PI / 2), M.water, false); g.add(w); let k = 0;
    g.userData = { set(on, now) { this.on = on; if (now) { k = +on; this.step(0); } }, step(dt) { k += Math.sign(+this.on - k) * Math.min(Math.abs(+this.on - k), dt * .9); w.visible = k > .02; w.position.y = .022 + .034 * k; w.scale.setScalar(.045 + .053 * Math.sqrt(k)); return k !== +this.on; } };
  },
  bell(g) {
    const b = new T.Group();
    b.add(mesh(lathe([[.05, 0], [.053, .001], [.053, .005], [.046, .016], [.037, .036], [.0325, .058], [.029, .07], [.018, .079], [.006, .082], [.006, .088], [.011, .092], [.006, .096], [0, .096], [0, .078], [.017, .075], [.027, .066], [.034, .036], [.049, .001]]), M.brass),
      mesh(lathe([[0, .092], [.007, .094], [.0095, .108], [.0075, .122], [.011, .142], [.012, .156], [.0075, .166], [.009, .172], [.006, .178], [0, .179]], 32), M.grip));
    g.add(b); let t = 9;
    g.userData = { act() { t = 0; }, step(dt) { t += dt; const a = Math.max(0, 1 - t / 1.1); b.rotation.z = Math.sin(t * 17) * .2 * a; b.position.y = Math.abs(Math.sin(t * 17)) * .008 * a; return t < 1.2; } };
  },
  book(g) {
    const W = .15, D = .21, H = .03, cover = (c, y) => { const m = mesh(new T.BoxGeometry(W + .008, .0035, D + .01).translate(W / 2 + .004, 0, 0), c); m.position.set(-W / 2, y, 0); return m; };
    const back = cover(M.leather, .002), front = new T.Group(), lid = cover(M.leather, 0); lid.position.x = 0; front.add(lid);
    for (const [w, d, x, z] of [[W * .78, .0022, W / 2, D * .42], [W * .78, .0022, W / 2, -D * .42], [.0022, D * .84, W * .11, 0], [.0022, D * .84, W * .89, 0]]) front.add(mesh(new T.BoxGeometry(w, .0006, d).translate(x + .004, .002, z), M.brass, false));
    front.add(mesh(new T.PlaneGeometry(W * .97, D * .97).rotateX(Math.PI / 2).translate(W / 2 + .002, -.002, 0), M.page, false));
    front.position.set(-W / 2, H + .0055, 0);
    const pages = mesh(new T.BoxGeometry(W, H - .001, D).translate(.001, H / 2 + .0035, 0), [M.page, M.page, M.page, M.page, M.page, M.page]);
    const spine = mesh(new T.CylinderGeometry(H * .58, H * .58, D + .01, 20, 1, false, Math.PI, Math.PI).rotateX(Math.PI / 2).scale(.36, 1, 1), M.leather); spine.position.set(-W / 2, H / 2 + .0035, 0);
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
  crystal(g) {
    g.add(mesh(rough(new T.SphereGeometry(.06, 28, 14, 0, 6.2832, 0, 1.6).scale(1, .3, .85), .003, 70), M.river));
    for (const [x, z, h, r, a, b] of [[0, 0, .125, .019, .06, .05], [.03, .01, .078, .013, .42, .1], [-.028, .012, .09, .014, -.32, .16], [.006, .032, .055, .011, .1, .5], [-.008, -.03, .07, .012, -.1, -.35], [.04, -.02, .045, .009, .62, -.3]]) {
      const c = mesh(lathe([[0, 0], [r * .92, 0], [r, h * .7], [r * .42, h * .93], [0, h]], 6), M.quartz); c.position.set(x, .008, z); c.rotation.set(b, x * 40, -a); g.add(c);
    }
  },
  stone(g) { g.add(mesh(rough(new T.SphereGeometry(.05, 40, 24).scale(1.05, .46, .8).translate(0, .022, 0), .0016, 42, 5), M.river)); },
  beads(g) {  // Thirty-three beads laid down in a loose loop, with a plain tassel
    const N = 33, at = a => { const r = .058 + .008 * Math.sin(a * 2 + .6) + .004 * Math.sin(a * 3); return new T.Vector3(Math.cos(a) * r * 1.12, .0055, Math.sin(a) * r * .82 - .008); }, m = new T.Matrix4(), round = new T.InstancedMesh(new T.SphereGeometry(.0058, 18, 12), M.wood, N); round.castShadow = round.receiveShadow = true;
    const line = new T.CatmullRomCurve3(Array.from({ length: 60 }, (_, i) => at(i / 60 * Math.PI * 2)), true); line.getSpacedPoints(N).slice(0, N).forEach((p, i) => round.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z))); round.computeBoundingSphere();
    const end = at(1.2), knot = mesh(new T.SphereGeometry(.0072, 16, 12).scale(.8, .8, 1.3), M.brass); knot.position.copy(end).add(new T.Vector3(.004, 0, .013));
    g.add(round, mesh(new T.TubeGeometry(line, 160, .0009, 5, true), M.stick, false), knot);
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
    g.userData = { text(t) {
      const x = c.getContext('2d'); x.fillStyle = '#e6dac0'; x.fillRect(0, 0, 680, 420); x.fillStyle = '#120b07'; x.textAlign = 'center'; x.textBaseline = 'middle';
      let size = 132, lines; const font = () => { x.font = `600 ${size}px "Source Serif 4",Georgia,serif`; };
      do { font(); lines = ['']; for (const w of t.trim().split(/\s+/)) { const next = (lines.at(-1) + ' ' + w).trim(); if (x.measureText(next).width > 590 && lines.at(-1)) lines.push(w); else lines[lines.length - 1] = next; } size -= 6; } while (size > 24 && (lines.length * size * 1.2 > 360 || lines.some(l => x.measureText(l).width > 600)));
      lines.forEach((l, i) => x.fillText(l, 340, 214 + (i - (lines.length - 1) / 2) * size * 1.24)); tex.needsUpdate = true; } };
    g.userData.text(o.text || '');
  }
};

export function build(o) {
  const g = new T.Group(); MAKE[o.type](g, o); g.userData.on = o.on; g.userData.set?.(o.on, true);
  g.name = o.id; g.position.set(o.x, 0, o.z); g.rotation.y = -o.turn * Math.PI / 180;
  return g;
}
const keep = new Set(Object.values(M));
export function drop(root) {  // Give the graphics card back what a removed piece was using.
  root.traverse(m => { if (m.geometry && !m.userData.shared) m.geometry.dispose(); for (const x of [m.material].flat()) if (x && !keep.has(x)) { x.map?.isCanvasTexture && x.map.dispose(); x.dispose(); } });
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
