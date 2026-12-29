// The opening of Our Atrocities Originals: one camera move, from a stroke on the time wheel, through the golden eye, down to the place the film is about.
// Everything is a function of the time. The same second always gives the same picture, so it can be played, searched, filmed and tested.
import * as THREE from '../../vendor/three/three.module.min.js';
import { emblem, room, yearAngle } from './emblem.js';
import { earth } from './earth.js';
import { lens } from './lens.js';

const RAD = Math.PI / 180, V3 = THREE.Vector3, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p;
const soft = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * x * (x * (6 * x - 15) + 10); };
// A curve through keys [time, value, slope?] with no corner anywhere, so the camera never stops and starts again.
function curve(keys) {
  const n = keys.length, d = keys.map((k, i) => { if (k[2] !== undefined) return k[2]; if (!i || i === n - 1) return 0; const a = (k[1] - keys[i - 1][1]) / (k[0] - keys[i - 1][0]), b = (keys[i + 1][1] - k[1]) / (keys[i + 1][0] - k[0]); return a * b <= 0 ? 0 : 2 * a * b / (a + b); });
  return t => { if (t <= keys[0][0]) return keys[0][1]; if (t >= keys[n - 1][0]) return keys[n - 1][1]; let i = 0; while (t > keys[i + 1][0]) i++; const h = keys[i + 1][0] - keys[i][0], s = (t - keys[i][0]) / h, s2 = s * s, s3 = s2 * s; return (2 * s3 - 3 * s2 + 1) * keys[i][1] + (s3 - 2 * s2 + s) * h * d[i] + (3 * s2 - 2 * s3) * keys[i + 1][1] + (s3 - s2) * h * d[i + 1]; };
}
export const HANDOVER = { altitude: 2.2, fov: 50 };   // the frame that the Historical Atlas can take over from
const BACK = 1.1;                                      // how far the Earth stands behind the wheel

// Every quantity of the move for one edition, one place and one picture shape.
export function score(ed, place, aspect) {
  const T = ed, wide = aspect >= 1, fov0 = 32, D = wide ? 9.9 * Math.max(1, 1.62 / aspect) : 5.05 / aspect / (2 * Math.tan(fov0 * RAD / 2));
  const R = .0843 * 10.82 / (D + .22) * .978 * (D + BACK), far = (D + BACK) / R - 1;
  const A = 24 * RAD, rim = 1.075, P = new V3(Math.cos(A) * rim, Math.sin(A) * rim, 0), along = new V3(-Math.sin(A), Math.cos(A), 0), m1 = T.macro, mid = mix(m1, T.hero, .42), late = mix(m1, T.hero, .72);
  const spot = (a, o, z) => P.clone().addScaledVector(along, a).addScaledVector(new V3(Math.cos(A), Math.sin(A), 0), o).setZ(z), s0 = spot(.20, -.17, .105), s1 = spot(.115, -.155, .20);
  const x = curve([[0, s0.x], [m1, s1.x], [mid, .98], [late, .62], [T.hero, 0, 0]]), y = curve([[0, s0.y], [m1, s1.y], [mid, -.18], [late, -.42], [T.hero, .02, 0]]);
  const lz = curve([[0, Math.log(s0.z)], [m1, Math.log(s1.z)], [mid, Math.log(D * .16)], [late, Math.log(D * .5)], [T.hero, Math.log(D), 0]]);
  const L0 = spot(-.03, -.005, 0), L1 = spot(-.012, 0, 0), tx = curve([[0, L0.x], [m1, L1.x], [mid, .42], [late, .13], [T.hero, 0, 0]]), ty = curve([[0, L0.y], [m1, L1.y], [mid, .12], [late, .06], [T.hero, wide ? .05 : .25, 0]]);
  const roll = curve([[0, 44 * RAD], [m1, 36 * RAD], [mid, 13 * RAD], [late, 3 * RAD], [T.hero, 0, 0]]);
  const la = curve([[T.hero, Math.log(far), 0], [T.handover, Math.log(HANDOVER.altitude)], [mix(T.handover, T.history, .52), Math.log(.075)], [T.history, Math.log(place.altitude * 4.6)], [T.ground, Math.log(place.altitude), ed.calm ? -.03 : -.05], [T.end + .01, Math.log(place.altitude * .84)]]);
  // The Earth turns eastward at one speed, then settles with the place in the middle.
  const stop = T.handover, slow = Math.min(stop - T.hero * .6, 5), rate = T.spin / (stop - slow / 2), turn = t => t >= stop ? 0 : t < stop - slow ? rate * (stop - slow / 2 - t) : rate * (stop - t) ** 2 / (2 * slow);
  const mark = yearAngle(place.wheel), wheelAt = t => (T.turn * RAD) * (m1 * .92 - t) / T.hero;
  // While the wheel is in the picture the Earth never outgrows it, so it is always seen through the eye and never around it.
  const inside = (t, z) => { const free = Math.exp(la(t)); if (z <= -.2) return free; const least = 1 / Math.sin(Math.atan(.905 / (z + .22))) - 1, w = soft(T.hero, mix(T.hero, T.handover, .3), t); return free * Math.pow(1 + w * Math.pow(least / free, 24), 1 / 24); };
  return { T, D, R, wide, A,
    at(t) {
      const h = t <= T.hero, e = clamp((t - T.hero) / (T.handover - T.hero)), z = h ? Math.exp(lz(t)) : mix(D, -.7, e * e * (2 - e)), y1 = h ? y(t) : mix(.02, 0, soft(0, .7, e));
      const pos = new V3(h ? x(t) : 0, y1, z), aim = new V3(h ? tx(t) : 0, h ? ty(t) : mix(wide ? .05 : .25, 0, soft(0, .75, e)), h ? 0 : z - 5);
      if (!h) aim.y = y1 + (aim.y - .02) * Math.max(0, 5 / Math.max(5, z));
      return { pos, aim, roll: h ? roll(t) : 0, fov: mix(fov0, HANDOVER.fov, soft(mix(T.hero, T.handover, .45), T.handover, t)), alt: h ? null : inside(t, z),
        lat: mix(place.lat * .35 + 6, place.lat, soft(T.hero * .3, stop, t)), lng: place.lng + turn(t), wheel: wheelAt(t) + mark + A - Math.PI / 2,
        emblem: t < T.handover && z > -.6, through: e };
    },
    // how fast the camera falls, in halvings of the height for each second
    speed(t) { return (la(t - .02) - la(t + .02)) / .04 / Math.LN2; },
  };
}

export async function opening({ base = '', place, edition, light = false, canvas, preserve = false }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: preserve }); renderer.autoClear = false; renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 16 / 9, .1, 60), env = room(renderer); scene.environment = env.texture;
  const [E, G] = await Promise.all([emblem(renderer, base, light), earth(renderer, base, place, light)]); scene.add(G.mesh, E.group);
  const key = new THREE.DirectionalLight('#ffe3bd', 1.6); key.position.set(-3.6, 5.2, 6); key.castShadow = true; key.shadow.mapSize.set(light ? 1024 : 2048, light ? 1024 : 2048); Object.assign(key.shadow.camera, { left: -2.7, right: 2.7, top: 2.9, bottom: -2.2, near: 2, far: 14 }); key.shadow.bias = -.0006; key.shadow.normalBias = .012; key.shadow.radius = 4; scene.add(key);
  const name = await wordmark(); E.group.add(name.mesh); name.mesh.position.y = -2.2;
  const glass = lens(renderer, light), M = new THREE.Matrix3(), q = new THREE.Quaternion(); let S, ed = edition, w = 1280, h = 720;
  const plan = () => { S = score(ed, place, w / h); name.mesh.position.y = S.wide ? -2.22 : -2.5; name.mesh.scale.setScalar(S.wide ? 1 : 1.05); };
  const earthward = (v, east, north, out, o = new V3()) => o.set(0, 0, 0).addScaledVector(east, v.x).addScaledVector(north, v.y).addScaledVector(out, v.z);

  function draw(t) {
    const T = S.T, s = S.at(t), calm = ed.calm, dawn = soft(0, Math.min(1.6, T.macro * .9), t), arrive = soft(T.hero * .55, T.hero, t), show = s.emblem;
    camera.position.copy(s.pos); camera.up.set(Math.sin(s.roll), Math.cos(s.roll), 0); camera.lookAt(s.aim); camera.fov = s.fov; camera.aspect = w / h;
    const reach = s.pos.length(); camera.near = Math.max(.012, Math.min(.2, reach * .03)); camera.far = 40; if (s.pos.z < 1.5) camera.near = .012; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    E.eye.visible = E.wheel.visible = show; E.wheel.rotation.z = s.wheel;
    // the light crosses the metal slowly while the camera draws back
    scene.environmentRotation.set(.12 * Math.sin(t * .13), mix(-1.15, .1, soft(0, T.hero * 1.05, t)) + t * .012, 0); scene.environmentIntensity = mix(.75, 1, soft(0, T.hero * .8, t)) * (calm ? .62 : 1) * dawn; key.intensity = mix(2.6, 1.7, arrive) * (calm ? .6 : 1) * dawn;
    const lit = soft(T.macro * .5, T.hero * .92, t) * ed.torch, beat = 1 + .10 * Math.sin(t * 7.3) * Math.sin(t * 3.1) + .06 * Math.sin(t * 12.7 + 1.3); E.glow.intensity = 5.5 * lit * beat;
    E.fire.mesh.visible = show && lit > .01; const f = E.fire.u; f.time.value = t * (calm ? .62 : 1); f.power.value = lit; f.eye.value.copy(camera.position).sub(E.torch.position).sub(E.fire.mesh.position);
    const on = ed.title ? soft(mix(T.macro, T.hero, .74), T.hero, t) * (1 - soft(T.push + (T.handover - T.push) * .22, T.push + (T.handover - T.push) * .55, t)) : 0; name.mesh.visible = show && on > .002; name.mat.opacity = on;
    // the Earth, in its own coordinates
    const la = s.lat * RAD, lo = s.lng * RAD, out = new V3(Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la)), east = new V3(-Math.sin(lo), Math.cos(lo), 0), north = new V3().crossVectors(out, east), u = G.u;
    const rel = s.pos.clone().setZ(s.pos.z + BACK).divideScalar(S.R); let alt = rel.length() - 1; if (s.alt !== null) { alt = s.alt; rel.set(0, 0, 1); }
    earthward(rel.normalize(), east, north, out, u.dir.value); u.alt.value = alt; const X = new V3(), Y = new V3(), Z = new V3(); camera.matrixWorld.extractBasis(X, Y, Z);
    if (s.alt !== null && s.through > .8) { X.set(1, 0, 0); Y.set(0, 1, 0); Z.set(0, 0, 1); }
    earthward(X, east, north, out, u.right.value); earthward(Y, east, north, out, u.up.value); earthward(Z.negate(), east, north, out, u.fwd.value);
    const face = soft(T.hero, T.handover, t), sun = new V3(mix(-.70, -.42, face), mix(.36, .40, face), mix(.50, .80, face)).normalize(); earthward(sun, east, north, out, u.sun.value);
    u.tanY.value = Math.tan(s.fov * RAD / 2); u.aspect.value = w / h; u.light.value = dawn * mix(.55, 1, arrive) * (calm ? .8 : 1); u.calm.value = calm * soft(T.hero, T.ground, t); G.reveal(alt);
    // The historical picture. It opens like an eye over the place; in the remembrance edition it only comes up, quietly, and never spreads from the point.
    // Where the film begins at nightfall (`dusk`), the light goes from the ground at the end.
    const km = alt * 6371, first = place.history.length ? soft(mix(T.history, T.ground, .16), mix(T.history, T.ground, .96), t) : 0, second = place.history.length > 1 ? soft(T.second || T.ground, (T.second || T.ground) + 2.8, t) : 0, span = Math.max(1.5, place.altitude * 6371 * 1.5);
    u.hw.value.set(calm ? first : first > 0 ? 1 : 0, second); u.hEdge.value = span * 1.1; u.hOpen.value.set(calm ? 1e4 : first * span * 2.6, 1e4); const open = [first, second];
    u.age.value = place.history.length ? soft(mix(T.handover, T.history, .8), mix(T.history, T.ground, .42), t) : place.dusk ? place.dusk * soft(mix(T.history, T.ground, .5), T.end - 1.8, t) : 0; u.haze.value = 0; const near = s.pos.distanceTo(s.aim);
    glass.draw(scene, camera, { focus: t < T.hero ? near : 10, blur: show ? mix(.052, 0, soft(T.macro * .8, T.hero * .86, t)) * (S.wide ? 1 : .8) : 0, glow: mix(.05, .085, arrive) * (calm ? .7 : 1), exposure: 1, black: 1 - soft(-.05, Math.min(.9, T.macro * .5), t), grain: calm ? .026 : .017, time: t, edge: mix(.42, .26, arrive), tone: calm * .42 });
    return { ...s, alt, km, open };
  }
  return { renderer, canvas: renderer.domElement, ground: G.ground, draw, get score() { return S; },
    set(next) { ed = next; plan(); }, size(a, b, ratio = 1) { w = a; h = b; renderer.setPixelRatio(ratio); renderer.setSize(a, b, false); glass.size(Math.round(a * ratio), Math.round(b * ratio)); plan(); },
    dispose() { E.dispose(); G.dispose(); glass.dispose(); env.dispose(); name.dispose(); renderer.dispose(); } };   // never forceContextLoss(): where 3D is drawn without a graphics card it stops the whole page from drawing for half a minute
}

// The name, cast in the same gold and standing under the emblem, so the camera leaves it behind like everything else.
async function wordmark() {
  const face = '"OA Cinzel"'; try { await Promise.all([document.fonts.load(`600 80px ${face}`, 'OUR'), document.fonts.load(`500 80px ${face}`, 'OUR')]); } catch { /* the serif stands in */ }
  const c = document.createElement('canvas'); c.width = 2048; c.height = 384; const x = c.getContext('2d'); x.textAlign = 'center'; x.fillStyle = '#fff';
  const spaced = (s, y, size, gap, weight) => { x.font = `${weight} ${size}px ${face},Georgia,serif`; const w = [...s].map(k => x.measureText(k).width), all = w.reduce((a, b) => a + b, 0) + gap * (s.length - 1); let at = 1024 - all / 2; x.textAlign = 'left'; [...s].forEach((k, i) => { x.fillText(k, at, y); at += w[i] + gap; }); return all; };
  spaced('OUR ATROCITIES', 150, 138, 26, 600); const w = spaced('ORIGINALS', 292, 62, 46, 500); x.fillRect(1024 - w / 2 - 250, 269, 190, 3); x.fillRect(1024 + w / 2 + 60, 269, 190, 3);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; const mat = new THREE.MeshStandardMaterial({ color: '#f6cf86', metalness: .75, roughness: .34, alphaMap: t, transparent: true, depthWrite: false, emissive: '#8a5a20', emissiveIntensity: .35 }), g = new THREE.PlaneGeometry(4.1, 4.1 * 384 / 2048), mesh = new THREE.Mesh(g, mat); mesh.renderOrder = 4;
  return { mesh, mat, dispose() { t.dispose(); mat.dispose(); g.dispose(); } };
}
