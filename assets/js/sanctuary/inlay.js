// The round floor in the middle of the circle: eight patterns in stone and metal, drawn here in code. It is fetched with late('inlay') when the room stands, or when someone opens its settings.
// A pattern is drawn once as a mask in three colors: red is metal, green the second stone, blue the joint between two stones. The graphics card turns that into a floor,
// so another stone, metal or light costs nothing. The words, sources and controls are in rounded.js.
import * as T from 'three';
import { MID } from './compass.js';

export const WIDE = 1.3, RISE = .012;  // Its radius, and how far it stands out of the floor, in meters
export const STONE = { night: [0x34343a, 0x77716a], gray: [0x8b867d, 0x474441], sand: [0xb59a72, 0x7d5d3f], red: [0x74382b, 0xc3a585], green: [0x35544a, 0xa3a48f] };
export const LINE = { brass: [0xc99a45, .3, 1], silver: [0xc2c0ba, .28, 1], copper: [0xb0623c, .32, 1], iron: [0x1b1918, .5, .75], stone: null };

const TAU = Math.PI * 2, at = (r, a) => [r * Math.sin(a), -r * Math.cos(a)];  // An angle counts from the altar, clockwise
// The brush. Everything is in parts of the radius, and up is toward the altar.
function brush(c) {
  const RED = '#f00', GREEN = '#0f0', BLUE = '#00f', path = (color, w, f) => { c.beginPath(); f(c); c.strokeStyle = color; c.lineWidth = w; c.stroke(); };
  const p = {
    c, metal: (w, f) => path(RED, w, f), joint: (f, w = .007) => path(BLUE, w, f), fill: f => { c.beginPath(); f(c); c.fillStyle = GREEN; c.fill(); }, plate: f => { c.beginPath(); f(c); c.fillStyle = RED; c.fill(); },
    clear: f => { c.save(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); f(c); c.fillStyle = '#000'; c.fill(); c.restore(); }, rub: (w, f) => { c.save(); c.globalCompositeOperation = 'destination-out'; path('#000', w, f); c.restore(); },
    ring: (r, w) => p.metal(w, () => c.arc(0, 0, r, 0, TAU)), seam: r => p.joint(() => c.arc(0, 0, r, 0, TAU)), dot: (x, y, r) => { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); },
    spokes: (n, a, b, off = 0) => p.joint(() => { for (let i = 0; i < n; i++) { const w = (i + off) / n * TAU; c.moveTo(...at(a, w)); c.lineTo(...at(b, w)); } }),
    shape: all => { all.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); },
    leaf(r, a, long, wide, lean = 0) { const [x, y] = at(r, a), t = a + lean, [u, v] = [Math.sin(t), -Math.cos(t)], q = (k, s) => [x + u * long * k - v * wide * s, y + v * long * k + u * wide * s]; c.moveTo(x, y); c.bezierCurveTo(...q(.25, 1.1), ...q(.7, .9), ...q(1, 0)); c.bezierCurveTo(...q(.7, -.9), ...q(.25, -1.1), x, y); return [x + u * long, y + v * long]; }
  }; return p;
}
// The rim that all of them share: a band of cut stones between two metal lines
function rim(p, rich) { p.fill(() => { p.dot(0, 0, .955); }); p.clear(() => p.dot(0, 0, .872)); p.ring(.955, .012); p.ring(.872, rich ? .008 : .005); p.seam(.991); p.spokes(24, .872, .955, .5); p.spokes(24, .955, .991); }
// Chance that comes out the same for the same number, so a pattern of one's own is only a number to keep
const chance = seed => { let s = seed * 2654435761 >>> 0 || 1; return (a = 0, b = 1) => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return a + s / 4294967296 * (b - a); }; };

// The stars around the north pole of the sky: degrees from the pole to the right and up, and how bright. Taken from the star catalog of the Observatory (data/observatory).
const STARS = [[.6, .5, 2], [-.4, -3.4, 4.3], [-2.5, -7.6, 4.2], [-6.8, -10.1, 4.3], [-6.2, -12.8, 4.9], [-11.6, -14, 3], [-11.6, -10.7, 2.1], [-36.3, 1, 2.4], [-32.9, -2.2, 3.3], [-27.4, 6.9, 1.8], [-32.5, 8.4, 2.3], [-33.1, -8, 1.8], [-32.7, -12.6, 2.2], [-36.3, -18.4, 1.9], [30.8, 1.2, 2.3], [32.9, 5.9, 2.2], [28.4, 7.2, 2.2], [27.7, 10.9, 2.7], [23.1, 12.6, 3.3], [18.6, -21.1, 3.4], [20.9, -17.8, 2.5], [15.4, -11.9, 3.2], [22.7, -7.2, 3.5], [12.3, -1.1, 3.2], [29.1, -12.2, 4.1], [28.3, -14.6, 3.4], [29.6, -14.6, 4.2], [25.8, -17.5, 4.2], [-20.5, 2.6, 3.8], [-20, -2.9, 3.8], [-21.9, -13.2, 3.7], [-19.4, -24.2, 3.3], [-15.5, -27.4, 4], [-11.6, -26, 2.7], [-5.4, -23.7, 3.2], [1.7, -18.6, 4.2], [1.6, -17.2, 3.5], [7, -21.2, 3.1], [9, -17.6, 3.8], [-.9, -33.1, 3.7], [-4.2, -34.6, 4.9], [-4.9, -37.4, 2.8], [-.6, -38.5, 2.2]];
const DIPPERS = [[0, 1, 2, 3, 4, 5, 6, 3], [7, 8, 9, 10, 7], [8, 11, 12, 13], [14, 15, 16, 17, 18]], OTHERS = [[19, 20, 21, 22, 23, 21], [22, 24, 25, 26, 27, 20], [28, 29, 30, 31, 32, 33, 34, 35, 36, 35, 37, 38, 37, 39, 40, 41, 42, 39]];

const DRAW = {
  // Plain stone: rings of cut slabs around a round one
  stone(p, rich) { [.2, .42, .64].forEach(p.seam); p.spokes(6, .2, .42); p.spokes(12, .42, .64, .5); p.spokes(18, .64, .872); if (rich) { p.ring(.64, .006); p.ring(.2, .006); } if (rich > 1) { p.fill(() => p.dot(0, 0, .2)); for (let i = 0; i < 12; i++) p.plate(() => { const [x, y] = at(.53, (i + 1) / 12 * TAU); p.shape([[x, y - .016], [x + .016, y], [x, y + .016], [x - .016, y]]); }); } },
  // Six petals: seven circles of one size, drawn with nothing but a compass
  petals(p, rich) {
    const { c } = p, flower = (x, y, r, w) => { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, tip = at(r, a), m1 = at(r, a - TAU / 6), m2 = at(r, a + TAU / 6), side = m => Array.from({ length: 25 }, (_, k) => { const s = Math.atan2(-m[1], -m[0]), e = Math.atan2(tip[1] - m[1], tip[0] - m[0]), v = s + Math.atan2(Math.sin(e - s), Math.cos(e - s)) * k / 24; return [x + m[0] + r * Math.cos(v), y + m[1] + r * Math.sin(v)]; }), lens = () => p.shape([...side(m1), ...side(m2).reverse()]); p.fill(lens); p.metal(w, lens); } };
    if (rich > 1) { c.save(); c.beginPath(); c.arc(0, 0, .84, 0, TAU); c.clip(); const r = .28; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const x = (i + j / 2) * r * Math.sqrt(3) / 2 * 2 / Math.sqrt(3), y = j * r * Math.sqrt(3) / 2; if (Math.hypot(x, y) < 1.15) p.metal(.006, () => p.dot(x, y, r)); } c.restore(); for (const [x, y] of [[0, 0], ...Array.from({ length: 6 }, (_, i) => [r * 2 * Math.cos(i / 6 * TAU), r * 2 * Math.sin(i / 6 * TAU)])]) p.fill(() => p.dot(x, y, .05)); p.ring(.84, .01); return; }
    flower(0, 0, .82, .009); p.ring(.82, .011); if (rich) for (let i = 0; i < 6; i++) p.metal(.006, () => { const a = (i + .5) / 6 * TAU; p.dot(...at(.62, a), .1); p.dot(...at(.62, a), .03); }); },
  // A wreath of leaves with berries, around an open flower
  plants(p, rich) {
    const { c } = p, wreath = (r, n, long, wide) => { p.metal(.007, () => c.arc(0, 0, r, 0, TAU)); for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const a = (i + (s > 0 ? .5 : 0)) / n * TAU, one = () => p.leaf(r, a, long, wide, s > 0 ? .95 : Math.PI - .95); p.fill(one); p.metal(.0045, one); p.metal(.003, () => { const [x, y] = at(r, a), t = a + (s > 0 ? .95 : Math.PI - .95); c.moveTo(x, y); c.lineTo(x + Math.sin(t) * long * .8, y - Math.cos(t) * long * .8); }); } };
    wreath(.665, [16, 22, 26][rich], [.2, .17, .15][rich], [.055, .045, .038][rich]); if (rich) { const n = [0, 22, 26][rich]; for (let i = 0; i < n; i += 2) p.plate(() => p.dot(...at(.8, (i + .25) / n * TAU), .012)); }
    for (let k = rich > 1 ? 2 : 1; k--;) for (let i = 0; i < 8; i++) { const petal = () => p.leaf(.06, (i + k / 2) / 8 * TAU, k ? .36 : .27, .07); p.clear(petal); p.fill(petal); p.metal(.006, petal); } p.clear(() => p.dot(0, 0, .075)); p.ring(.075, .008); p.plate(() => p.dot(0, 0, .03)); if (rich > 1) { p.ring(.46, .005); } else p.seam(.44); },
  // The stars around the pole, as they stand in the sky
  stars(p, rich) {
    const { c } = p, k = .84 / 41, lines = [...DIPPERS, ...(rich ? OTHERS : [])], used = new Set(lines.flat()); [10, 20, 30].forEach(d => p.seam(d * k)); if (rich > 1) { p.spokes(24, .1, .872); for (let i = 0; i < 24; i++) p.metal(.004, () => { c.moveTo(...at(.835, i / 24 * TAU)); c.lineTo(...at(.872, i / 24 * TAU)); }); }
    for (const l of lines) p.metal(.0055, () => l.forEach((n, i) => c[i ? 'lineTo' : 'moveTo'](STARS[n][0] * k, -STARS[n][1] * k)));
    for (const n of used) { const [x, y, m] = STARS[n], r = .009 + .0085 * Math.max(0, 5 - m); p.rub(.012, () => p.dot(x * k, -y * k, r + .006)); p.plate(() => { if (n && m > 2.6) p.dot(x * k, -y * k, r * .8); else { const q = n ? 5 : 8, b = r * (n ? 1.5 : 1.9); p.shape(Array.from({ length: q * 2 }, (_, i) => { const [u, v] = at(i % 2 ? b * .42 : b, i / q / 2 * TAU); return [x * k + u, -y * k + v]; })); } }); } },
  // A compass rose: each point half in one stone and half in the other
  compass(p, rich) {
    const { c } = p, point = (a, long, wide) => { const [x, y] = at(long, a), l = at(wide, a - Math.PI / 4), r = at(wide, a + Math.PI / 4), all = () => p.shape([[0, 0], l, [x, y], r]); p.clear(all); p.fill(() => p.shape([[0, 0], [x, y], r])); p.metal(.007, all); p.metal(.005, () => { c.moveTo(0, 0); c.lineTo(x, y); }); };
    p.ring(.62, .006); if (rich > 1) for (let i = 0; i < 32; i++) p.metal(i % 4 ? .004 : .008, () => { c.moveTo(...at(i % 2 ? .845 : .82, i / 32 * TAU)); c.lineTo(...at(.872, i / 32 * TAU)); });
    if (rich) for (let i = 0; i < 8; i++) point((i + .5) / 8 * TAU, .5, .1); for (let i = 0; i < 4; i++) point((i + .5) / 4 * TAU, .68, .15); for (let i = 0; i < 4; i++) point(i / 4 * TAU, .85, .19); p.clear(() => p.dot(0, 0, .07)); p.ring(.07, .01); p.fill(() => p.dot(0, 0, .035)); },
  // Eight phases of the moon, from the new moon at the altar clockwise, and the full disc in the middle
  moon(p, rich, { tone }) {  // The brighter of the two stones is the light
    const { c } = p, R = .125, dark = ['gray', 'sand'].includes(tone); p.seam(.42); if (rich) { p.ring(.42, .006); for (let i = 0; i < 28; i++) p.plate(() => p.dot(...at(.475, i / 28 * TAU), i % 7 ? .007 : .013)); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, [x, y] = at(.66, a), lit = (1 - Math.cos(a)) / 2, wax = i < 4 ? 1 : -1; c.save(); c.translate(x, y); c.rotate(a); if (dark) p.fill(() => p.dot(0, 0, R)); if (lit > 0) (dark ? p.clear : p.fill)(() => { c.arc(0, 0, R, -Math.PI / 2, Math.PI / 2, wax < 0); c.ellipse(0, 0, Math.abs(1 - 2 * lit) * R, R, 0, Math.PI / 2, -Math.PI / 2, wax > 0 ? lit < .5 : lit > .5); }); p.metal(.009, () => p.dot(0, 0, R)); c.restore(); }
    if (!dark) p.fill(() => p.dot(0, 0, .29)); p.ring(.29, .01); if (rich > 1) { for (const [x, y, r] of [[-.09, -.1, .07], [.05, -.13, .05], [.1, -.03, .06], [-.13, .03, .045], [.02, .14, .035], [-.03, -.01, .04]]) p.metal(.004, () => p.dot(x, y, r)); for (let i = 0; i < 8; i++) p.metal(.005, () => { c.moveTo(...at(.8, (i + .5) / 8 * TAU)); c.lineTo(...at(.872, (i + .5) / 8 * TAU)); }); } },
  // The labyrinth of the old coins and tablets, in its round form: one way, seven rounds, no wrong turn. It opens toward the Ritual Studio.
  labyrinth(p, rich) {
    const { c } = p, r = n => .8 - (n - 1) * .075, A = .15, end = (n, s) => [s * A, Math.sqrt(r(n) ** 2 - A * A)], ang = (n, s) => Math.atan2(end(n, s)[1], end(n, s)[0]), way = () => {
      c.moveTo(.04, .95); c.lineTo(.04, end(2, 1)[1]); let side = 1; const turn = (from, to) => { const a = end(from, side), b = to > 7 ? [side * .02, .2] : end(to, side), w = Math.abs(to - from) * .075 / 2 * 1.33, k = -side * w; c.bezierCurveTo(a[0] + k, a[1], b[0] + (to > 7 ? 0 : k), b[1] + (to > 7 ? .12 : 0), ...b); };
      c.quadraticCurveTo(.04, end(3, 1)[1], ...end(3, 1)); for (const [n, next] of [[3, 2], [2, 1], [1, 4], [4, 7], [7, 6], [6, 5], [5, 8]]) { c.arc(0, 0, r(n), ang(n, side), ang(n, -side), side > 0 ? true : false); side = -side; turn(n, next); } };
    c.lineJoin = 'round'; p.metal(.058, way); p.rub(.05, way); c.save(); c.strokeStyle = '#0f0'; c.lineWidth = .05; c.beginPath(); way(); c.stroke(); c.restore(); p.clear(() => p.dot(0, 0, .245)); p.fill(() => p.dot(0, 0, .24)); p.ring(.243, .008); if (rich) DRAW.rose(p, .19); if (rich > 1) for (let i = 0; i < 48; i++) if (Math.abs(i - 23.5) > 3) p.plate(() => p.dot(...at(.851, i / 48 * TAU), .006)); },
  rose(p, r) { for (let i = 0; i < 6; i++) { const one = () => p.leaf(.035, i / 6 * TAU, r - .035, r * .24); p.clear(one); p.metal(.005, one); } p.plate(() => p.dot(0, 0, .018)); },
  // One's own: chance lays out one part, and the others follow around the middle
  own(p, rich, { fold, seed }) {
    const { c } = p, any = chance(seed), n = fold, count = 3 + rich * 2; let r = .84; for (let k = 0; k < count && r > .12; k++) { const kind = any(0, 7) | 0, deep = Math.min(r - .06, any(.13, .3)), a = r - deep, m = (r + a) / 2, off = any() < .5 ? .5 : 0, N = any() < .4 && r > .4 ? n * 2 : n, w = .006, each = f => { for (let i = 0; i < N; i++) f((i + off) / N * TAU); }, room = Math.min(deep / 2, m * Math.PI / N) * .86;
      if (kind === 0) each(v => { const f = () => p.dot(...at(m, v), room); p.fill(f); p.metal(w, f); }); else if (kind === 1) each(v => { const f = () => p.leaf(a, v, deep * .96, room * .8); p.fill(f); p.metal(w, f); });
      else if (kind === 2) { const f = () => p.shape(Array.from({ length: N * 2 }, (_, i) => at(i % 2 ? a + .01 : r - .01, (i / 2 + off) / N * TAU))); p.fill(f); p.metal(w, f); p.clear(() => p.dot(0, 0, a)); } else if (kind === 3) each(v => { p.metal(w, () => { const [x, y] = at(a, v); c.arc(x, y, deep * .94, v - Math.PI, v); }); }); else if (kind === 4) each(v => { const f = () => p.shape([at(m + room, v), at(m, v + room / m * .7), at(m - room, v), at(m, v - room / m * .7)]); p.fill(f); p.metal(w, f); });
      else if (kind === 5) { p.fill(() => p.dot(0, 0, r - .015)); p.clear(() => p.dot(0, 0, a + .015)); p.spokes(N, a, r, off); } else { p.spokes(N, a, r, off); each(v => p.plate(() => p.dot(...at(m, v + Math.PI / N), Math.min(.02, room * .5)))); }
      p.ring(a, .006); r = a; }
    p.fill(() => p.dot(0, 0, r * .55)); p.metal(.007, () => p.dot(0, 0, r * .55)); }
};
export const PATTERNS = ['stone', 'petals', 'plants', 'stars', 'compass', 'moon', 'labyrinth', 'own'];

// The mask of a pattern, on a square canvas
export function mask(floor, size, canvas = document.createElement('canvas')) {
  canvas.width = canvas.height = size; const c = canvas.getContext('2d', { willReadFrequently: size < 400 }); c.fillStyle = '#000'; c.setTransform(size / 2, 0, 0, size / 2, size / 2, size / 2); c.lineCap = 'round'; const p = brush(c); rim(p, floor.rich); DRAW[floor.design](p, floor.rich, floor); return canvas; }
// A small picture of it for a button, in its own stone and metal
export function picture(floor, size) {
  const canvas = mask(floor, size * 2), c = canvas.getContext('2d', { willReadFrequently: true }), d = c.getImageData(0, 0, size * 2, size * 2), rgb = h => [h >> 16, h >> 8 & 255, h & 255], [a, b] = STONE[floor.tone].map(rgb), l = LINE[floor.line] ? rgb(LINE[floor.line][0]).map(v => Math.min(255, v * 1.12)) : b.map(v => (v + 90) / 1.5);
  for (let i = 0; i < d.data.length; i += 4) { const [m, s, j] = [d.data[i] / 255, d.data[i + 1] / 255, d.data[i + 2] / 255], x = i / 4 % (size * 2) / size - 1, y = (i / 4 / (size * 2) | 0) / size - 1, r = Math.hypot(x, y); for (let k = 0; k < 3; k++) { const stone = (a[k] + (b[k] - a[k]) * s) * (1 - .55 * j) * (1.06 - .16 * (x + y + 1.4) / 2.8); d.data[i + k] = stone + (l[k] - stone) * m; } d.data[i + 3] = 255 * Math.min(1, Math.max(0, (1 - r) * size)); }
  c.putImageData(d, 0, 0); return canvas; }

// The floor itself: a round slab with a small bevel. dress(floor) gives it another look; tell(way, part) lights the rim toward a station, or as far as a practice has come.
export function inlay(size) {
  const g = new T.Group(), pic = new T.CanvasTexture(document.createElement('canvas')), U = { uMask: { value: pic }, uA: { value: new T.Color() }, uB: { value: new T.Color() }, uL: { value: new T.Color() }, uM: { value: new T.Vector2() }, uGlow: { value: 0 }, uWay: { value: new T.Vector3(0, 0, 0) }, uPart: { value: -1 }, uPx: { value: 1 / size } }; pic.anisotropy = 8; pic.colorSpace = T.NoColorSpace;
  const m = new T.MeshStandardMaterial({ roughness: .7, metalness: 0 }); m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U); s.vertexShader = 'varying vec3 vOp;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvOp=position;');
    s.fragmentShader = `varying vec3 vOp;uniform sampler2D uMask;uniform vec3 uA,uB,uL,uWay;uniform vec2 uM;uniform float uGlow,uPart,uPx;
float ih(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float in2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ih(i),ih(i+vec2(1,0)),f.x),mix(ih(i+vec2(0,1)),ih(i+vec2(1,1)),f.x),f.y);}
float cloud(vec2 p){float s=0.,a=.55;for(int i=0;i<3;i++){s+=a*in2(p);p=mat2(.8,.6,-.6,.8)*p*2.13+7.3;a*=.47;}return s/.93;}
float tall(vec2 u){vec3 k=texture2D(uMask,u).rgb;return -.9*k.b-.22*k.r;}\n` + s.fragmentShader
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
vec2 iu=vec2(.5+vOp.x*${(.5 / WIDE).toFixed(6)},.5-vOp.z*${(.5 / WIDE).toFixed(6)});vec3 ik=texture2D(uMask,iu).rgb;float n1=in2(vOp.xz*620.),n3=cloud(mat2(.6,.8,-.8,.6)*vOp.xz*4.1+9.),n2=cloud(mat2(.8,.6,-.6,.8)*vOp.xz*23.+n3*2.),n4=smoothstep(.07,.0,abs(in2(vOp.xz*3.1+in2(vOp.xz*9.)*1.6)-.5));
vec3 stone=mix(uA,uB,ik.g);stone*=(.86+.2*n1)*(.82+.3*n2)*(.84+.3*n3)*(1.+.16*n4)*(1.-.62*ik.b)*.62;float metal=ik.r;diffuseColor.rgb=mix(stone,uL*(.86+.2*n2),metal);roughnessFactor=mix(clamp(.72+.24*n2-.2*n3+.3*ik.b,.3,1.),clamp(uM.x*(.7+.8*n2)+.05*n1,.06,1.),metal);metalnessFactor=uM.y*metal;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
vec2 sl=vec2(tall(iu+vec2(uPx,0.))-tall(iu-vec2(uPx,0.)),tall(iu+vec2(0.,uPx))-tall(iu-vec2(0.,uPx)));normal=normalize(normal+(viewMatrix*vec4(-sl.x*.55+(n2-.5)*.02,0.,sl.y*.55+(n3-.5)*.02,0.)).xyz);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
float far_=length(vOp.xz)/${WIDE.toFixed(2)},band=smoothstep(.935,.95,far_)*smoothstep(.975,.96,far_),turn_=atan(vOp.x,-vOp.z)/6.2831853;turn_=turn_<0.?turn_+1.:turn_;float toward=uPart>=0.?smoothstep(.0,.004,turn_)*smoothstep(uPart+.004,uPart-.002,turn_):uWay.z*pow(max(0.,dot(normalize(vOp.xz+1e-5),uWay.xy)),26.);
totalEmissiveRadiance+=metal*(uL*.6+vec3(.35,.25,.13))*(uGlow*(.75+.25*n3)+band*toward*.45);`); }; m.customProgramCacheKey = () => 'inlay';
  const b = .014, top = new T.Mesh(new T.LatheGeometry([[0, RISE], [WIDE - b, RISE], [WIDE - b * .3, RISE - b * .3], [WIDE, RISE - b], [WIDE, -.09]].reverse().map(q => new T.Vector2(...q)), 128), m); top.receiveShadow = true; g.add(top); g.position.set(0, 0, MID); let was = '';
  g.userData = { dress(f) {
      const key = [f.design, f.rich, ...(f.design === 'own' ? [f.fold, f.seed] : [])].join(); if (key !== was) { was = key; mask(f, size, pic.image); pic.needsUpdate = true; } const [a, b] = STONE[f.tone], l = LINE[f.line]; U.uA.value.setHex(a); U.uB.value.setHex(b);
      if (l) { U.uL.value.setHex(l[0]); U.uM.value.set(l[1], l[2]); } else { U.uL.value.setHex(b).lerp(new T.Color(0xffffff), .18); U.uM.value.set(.55, 0); } U.uGlow.value = f.glow ? .1 : 0; },
    // way: where the visitor is looking to, or null. part: how far a practice has come, 0 to 1, or null. Gives back whether it has to be drawn anew.
    tell(way, part, ease) { const to = part ?? -1, v = U.uWay.value, on = way === null ? 0 : 1; if (way !== null) { v.x = Math.sin(way); v.y = -Math.cos(way); } const d = on - v.z, e = to < 0 || U.uPart.value < 0 ? to : U.uPart.value + (to - U.uPart.value) * ease, moved = Math.abs(d) > .004 || Math.abs(e - U.uPart.value) > .001; v.z = Math.abs(d) > .004 ? v.z + d * ease : on; U.uPart.value = moved ? e : to; return moved; },
    leave() { pic.dispose(); m.dispose(); top.geometry.dispose(); } };
  return g; }
