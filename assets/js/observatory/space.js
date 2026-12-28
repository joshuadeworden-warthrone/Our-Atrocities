// The space that Beyond Earth flies through, from the ground to the edge of what can be seen. One camera looks home from any distance, and everything stands at its true distance.
// It is worked out point by point on the processor, without WebGL, so it looks the same on every machine and needs no graphics card.
// Axes: those of the year 2000. The nearest things are held in kilometers around the earth, the rest in light-years around the sun.
import { earth, fromSun, moonFromEarth, PLANETS, AU } from './orbits.js';
import { place, rad, unit, cross, dot, TAU } from './frames.js';
import { tint } from './catalog.js';
import { LY, spot, voyager, edge } from './far.js';

const KM = 1e3, YEAR = LY * KM, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const LOG = Math.log10(YEAR);  // a light-year, in powers of ten of a meter
export const CENTER = spot([266.41683, -29.00781, 26670]), ANDROMEDA = [10.6847, 41.2688, 2.482e6], NEAR = [['M33', 23.4621, 30.6599, 2.74e6], ['LMC', 80.894, -69.756, 161700], ['SMC', 13.187, -72.829, 203700]];

function points(buffer, size, a, b, star) {
  const v = new DataView(buffer), n = buffer.byteLength / size, at = new Float32Array(n * 3), abs = new Float32Array(n), color = new Uint8Array(n * 3);
  for (let i = 0, o = 0; i < n; i++, o += size) {
    const ra = (v.getUint8(o) | v.getUint8(o + 1) << 8 | v.getUint8(o + 2) << 16) / 0x1000000 * TAU, dec = (v.getUint8(o + 3) | v.getUint8(o + 4) << 8 | v.getUint8(o + 5) << 16) / 0xffffff * Math.PI - Math.PI / 2, ly = a * Math.exp(v.getUint16(o + 6, true) / 65535 * Math.log(b / a));
    at.set(place(ra, dec).map(x => x * ly), i * 3); abs[i] = star ? v.getInt16(o + 8, true) / 100 : -v.getUint8(o + 8) / 10; const c = tint(star ? v.getInt8(o + 10) / 50 : .95); color.set(c.map(x => x * 255), i * 3);
  }
  return { n, at, abs, color };
}
// The Milky Way cannot be photographed from outside. This is a drawing of it: a bar, a disc, and arms that follow the fits of M. Reid and others (2019) as far as they were measured, carried on evenly beyond
const ARMS = [[18, 4.46, 10], [23, 4.91, 13.1], [24, 6.04, 9], [40, 8.87, 9.5], [18, 12.24, 9.4]];  // angle, thousands of parsecs from the middle, slope
function galaxy() {
  let seed = 20270101; const r = () => (seed = seed * 48271 % 2147483647) / 2147483647, g = () => (r() + r() + r() + r() - 2) * 1.0, n = 30000, at = new Float32Array(n * 3), color = new Uint8Array(n * 3), R0 = 8.15, K = 3261.56;
  const x = unit(CENTER), z = place(192.85948 * rad, 27.12825 * rad), y = cross(z, x);  // toward the middle, to the north of the galaxy, and along its turn
  for (let i = 0; i < n; i++) {
    let R, b, h = .12, c; const kind = r();
    if (kind < .2) { const u = g() * 1.9, w = g() * .62; R = Math.hypot(u, w); b = Math.atan2(w, u) / rad - 30; h = .42 * Math.exp(-R / 3); c = [255, 214, 160]; }
    else if (kind < .5) { R = -2.9 * Math.log(1 - r() * .985); b = r() * 360; h = .22; c = [236, 214, 190]; }
    else { const [b0, R1, slope] = ARMS[i % 5], turn = (r() * 1.55 - .5) * 250; b = b0 + turn; R = R1 * Math.exp(-turn * rad * Math.tan(slope * rad)) + g() * .5; if (R < 2.6 || R > 15.5 || r() < (R - 5) / 14) { i--; continue; } c = r() < .06 ? [255, 150, 170] : [178, 202, 255]; }
    const X = -R * Math.cos(b * rad), Y = R * Math.sin(b * rad), Z = g() * h, p = [(X + R0) * K, Y * K, Z * K]; for (let k = 0; k < 3; k++) { at[i * 3 + k] = x[k] * p[0] + y[k] * p[1] + z[k] * p[2]; color[i * 3 + k] = c[k]; }
  }
  return { n, at, color };
}

const spots = Array.from({ length: 25 }, (_, i) => { const R = .5 + i * .5, n = Math.ceil(R * 2.2), d = new Float32Array((2 * n + 1) ** 2); let k = 0; for (let y = -n; y <= n; y++) for (let x = -n; x <= n; x++) { const q = (x * x + y * y) / (R * R); d[k++] = q > 4.8 ? 0 : Math.exp(-q * 1.5); } return { n, d }; });  // soft round spots, half a pixel to 12

export class Space {
  constructor(box, { stars, galaxies, far, pictures }, day) {
    this.box = box; this.canvas = document.createElement('canvas'); this.g = this.canvas.getContext('2d', { alpha: false }); this.lines = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); this.lines.setAttribute('class', 'be-lines'); this.canvas.setAttribute('aria-hidden', 'true'); this.lines.setAttribute('aria-hidden', 'true'); box.append(this.canvas, this.lines);
    this.stars = points(stars, 11, 4, 40000, true); this.others = points(galaxies, 9, 1e7, 1e10, false); this.home = galaxy(); this.far = far; this.pictures = pictures; this.look = { log: 7.4, lon: 200, lat: 20 }; this.balls = {}; this.clock(day);
  }
  clock(tt) {  // where the bodies are; the orbits as closed lines
    this.tt = tt; const e = earth(tt); this.earth = e; this.moon = moonFromEarth(tt).map(x => x * AU); this.planets = PLANETS.map(n => [n, fromSun(n, tt)]); const P = { mercury: 88, venus: 224.7, mars: 687, jupiter: 4332.6, saturn: 10759, uranus: 30688, neptune: 60182 }, ring = (f, days, n = 96) => Array.from({ length: n + 1 }, (_, i) => f(tt - days * i / n));
    this.orbits = [...PLANETS.map(n => ring(t => fromSun(n, t), P[n])), ring(earth, 365.256)]; this.moonWay = ring(t => moonFromEarth(t).map(x => x * AU), 27.3217, 72); this.craft = voyager(2000 + tt / 365.25).at;
  }
  frame() {  // the camera: how far, from which side, and what it looks at. Close by that is the earth, then the sun, then the middle of the galaxy
    const { log, lon, lat } = this.look, D = 10 ** (log - 3), out = place(lon * rad, lat * rad), f = out.map(x => -x), right = unit(cross(f, [0, 0, 1])), up = cross(right, f), w = this.w, h = this.h, F = Math.min(w, h * 1.25) * .95;
    const s = 1 - ease(11, 12.6, log), c = ease(LOG + 4, LOG + 5, log), hub = this.earth.map((x, i) => x * AU * s + CENTER[i] * LY * c);  // km from the sun
    return { D, f, right, up, F, hub, cx: w / 2, cy: h * this.rise, log, ly: 10 ** (log - LOG) };
  }
  see(c, p, unitKm) { const q = [0, 1, 2].map(i => (p[i] * unitKm - c.hub[i]) / c.D), z = 1 + dot(q, c.f); return z > .02 ? { x: c.cx + c.F * dot(q, c.right) / z, y: c.cy - c.F * dot(q, c.up) / z, z } : null; }
  draw(rough = false) {
    const w = this.box.clientWidth, h = this.box.clientHeight; if (!w || !h) return; const k = rough ? Math.min(1, 1100 / w) : Math.min(devicePixelRatio || 1, 1.6, 2600 / w), W = Math.round(w * k), H = Math.round(h * k); this.w = w; this.h = h; this.rise ??= .5;
    if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; this.data = this.g.createImageData(W, H); this.whole = new Uint32Array(this.data.data.buffer); }
    this.whole.fill(0xff0b0604); const c = this.frame(), { log, ly } = c, px = this.data.data;
    const dab = (x, y, r, red, green, blue, a) => {  // adds a soft spot of light
      x *= k; y *= k; r *= k; const s = spots[clamp(Math.round(r * 2 - 1), 0, 24)], n = s.n, X = Math.round(x), Y = Math.round(y); if (X < -n || Y < -n || X >= W + n || Y >= H + n) return; const side = 2 * n + 1;
      for (let j = Math.max(-n, -Y); j <= n && Y + j < H; j++) { let i = Math.max(-n, -X), o = ((Y + j) * W + X + i) * 4, q = (j + n) * side + i + n; for (; i <= n && X + i < W; i++, o += 4, q++) { const v = s.d[q] * a; if (v < .004) continue; px[o] += red * v; px[o + 1] += green * v; px[o + 2] += blue * v; } }
    };
    const cloud = (set, step, paint) => { const m = YEAR / KM / c.D, [hx, hy, hz] = c.hub.map(v => v / c.D), [fx, fy, fz] = c.f, [rx, ry, rz] = c.right, [ux, uy, uz] = c.up, { at, color } = set; for (let i = 0; i < set.n; i += step) { const X = at[i * 3] * m - hx, Y = at[i * 3 + 1] * m - hy, Z = at[i * 3 + 2] * m - hz, z = 1 + X * fx + Y * fy + Z * fz; if (z < .02) continue; const x = c.cx + c.F * (X * rx + Y * ry + Z * rz) / z, y = c.cy - c.F * (X * ux + Y * uy + Z * uz) / z; if (x < -20 || y < -20 || x > w + 20 || y > h + 20) continue; paint(i, x, y, z, color[i * 3], color[i * 3 + 1], color[i * 3 + 2]); } };
    // The Milky Way, drawn: from inside a faint band, from outside a disc
    const mw = .2 + .43 * ease(LOG + 2.8, LOG + 4.4, log) - .3 * ease(LOG + 6, LOG + 7.6, log), thin = clamp((c.F * 1e5 / ly / 330) ** 1.6, .04, 1); if (log < LOG + 9) cloud(this.home, (rough ? 3 : 1) * (log > LOG + 7 ? 6 : 1), (i, x, y, z, r, g, b) => dab(x, y, .75, r, g, b, mw * thin));
    // Other galaxies, at the distances their redshifts give; the near ones drawn like our own
    const og = ease(LOG + 5.6, LOG + 7, log) * clamp(c.F * 1.2e9 / ly / 1500, .07, 1); if (og > 0) cloud(this.others, rough ? 2 : 1, (i, x, y, z, r, g, b) => { const t = clamp((-this.others.abs[i] - 16) / 6); dab(x, y, .7 + t * .9, r, g, b, og * (.25 + t * .75) * (1 - .35 * ease(LOG + 9.5, LOG + 10.8, log))); });
    if (log > LOG + 3) { const s = Math.sqrt(c.F / 700); for (const [p, size] of [[ANDROMEDA, 75000], ...NEAR.map((n, i) => [n.slice(1), [30000, 9000, 5000][i]])]) { const q = this.see(c, spot(p), LY); if (!q) continue; const R = c.F * size / ly / q.z, n = R < 1 ? 1 : 420; for (let i = 0; i < n; i++) { const a = i * 2.39996, d = R * Math.sqrt(i / n) * (i % 7 ? 1 : .35); dab(q.x + d * Math.cos(a), q.y + d * Math.sin(a) * .34 + d * Math.cos(a) * .3, R < 1 ? 1.3 * s : .9, 226, 218, 235, og ? .3 * og + .1 : .12); } } }
    // The stars, as bright as they look from here. Farther out the eye is opened wider, so that a crowd of far stars does not go dark
    const st = 1 - ease(LOG + 3.3, LOG + 4.3, log); if (st > 0) { const open = 6.7 + 2 * Math.log10(1 + ly / 6), scale = c.D / LY / 3.2616; cloud(this.stars, 1, (i, x, y, z, r, g, b) => { const dx = (x - c.cx) / c.F, dy = (y - c.cy) / c.F, t = open - (this.stars.abs[i] + 5 * Math.log10(Math.max(1e-6, z * Math.sqrt(1 + dx * dx + dy * dy) * scale)) - 5); if (t > -.8) dab(x, y, Math.min(5.5, .55 + Math.max(0, t) * .34), r, g, b, st * clamp(.3 + t * .22, 0, 1.25)); }); }
    // Sun, planets, spacecraft
    const sun = this.see(c, [0, 0, 0], 1), near = 1 - ease(LOG - 2.6, LOG - 1.6, log); if (sun && log < LOG + 3.4) { const R = clamp(c.F * 695700 / c.D / sun.z, near ? 3.2 : 2.2, 11), a = 1 - ease(LOG + 2.6, LOG + 3.4, log); dab(sun.x, sun.y, R, 255, 240, 205, 1.6 * a); if (near) dab(sun.x, sun.y, 11.5, 255, 200, 120, .3 * near); }
    const pl = ease(9.6, 10.6, log) * near; if (pl > 0) { for (const [n, p] of this.planets) { const q = this.see(c, p, AU); if (q) dab(q.x, q.y, 1.7, ...(n === 'mars' ? [255, 150, 110] : n === 'neptune' || n === 'uranus' ? [150, 200, 255] : [250, 226, 190]), pl); } const q = this.see(c, this.earth, AU); if (q) dab(q.x, q.y, 1.9, 120, 180, 255, 1.4 * pl); const v = this.see(c, this.craft, AU); if (v) dab(v.x, v.y, 1.6, 240, 170, 110, 1.2 * near); }
    this.g.putImageData(this.data, 0, 0); this.g.setTransform(k, 0, 0, k, 0, 0);
    if (log < 11) { const e = this.earth.map(x => x * AU), list = [['earth', e, 6371], ['moon', e.map((x, i) => x + this.moon[i]), 1737.4]].map(([n, p, R]) => [n, p, R, this.see(c, p, 1)]).filter(x => x[3]).sort((a, b) => b[3].z - a[3].z); for (const [n, p, R, q] of list) this.ball(n, c, unit(p.map(x => -x)), q, c.F * R / c.D / q.z, rough, k); }
    this.drawLines(c);
  }
  ball(name, c, sunward, q, R, rough, k) {  // a globe with its picture, lit by the sun
    if (R < 2.2) { this.g.fillStyle = name === 'moon' ? '#d6d3cb' : '#9cc4f0'; this.g.beginPath(); this.g.arc(q.x, q.y, Math.max(name === 'moon' ? 2.2 : 3.4, R), 0, TAU); this.g.fill(); return; }
    const n = Math.min(rough ? 180 : 620, Math.ceil(R * 2 * k)), pic = this.pictures[name], key = [n, this.look.lon.toFixed(2), this.look.lat.toFixed(2), !!pic].join(), was = this.balls[name] ||= {}; if (was.key !== key) {
      was.key = key; const cv = was.canvas ||= document.createElement('canvas'); cv.width = cv.height = n; const g = cv.getContext('2d'), im = g.createImageData(n, n), o = im.data, sx = dot(sunward, c.right), sy = dot(sunward, c.up), sz = -dot(sunward, c.f); const src = pic && (this.maps ||= {})[name] || (pic ? this.maps[name] = read(pic) : null);
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i + .5) / n * 2 - 1, y = 1 - (j + .5) / n * 2, q2 = x * x + y * y; if (q2 >= 1) continue; const z = Math.sqrt(1 - q2), v = [0, 1, 2].map(m => c.right[m] * x + c.up[m] * y - c.f[m] * z), l = Math.max(0, x * sx + y * sy + z * sz), light = .035 + 1.4 * Math.min(1, l * 1.35), t = (j * n + i) * 4; let col = name === 'moon' ? [190, 186, 178] : [60, 100, 150]; if (src) { const u = Math.floor((Math.atan2(v[1], v[0]) / TAU + .5) * src.w) % src.w, m = Math.min(src.h - 1, Math.floor((.5 - Math.asin(clamp(v[2], -1, 1)) / Math.PI) * src.h)), s = (m * src.w + u) * 4; col = [src.d[s], src.d[s + 1], src.d[s + 2]]; } const air = name === 'earth' ? (1 - z) ** 3 * l * 130 : 0; o[t] = col[0] * light + air * .5; o[t + 1] = col[1] * light + air * .8; o[t + 2] = col[2] * light + air * 1.3; o[t + 3] = 255 * clamp((1 - Math.sqrt(q2)) * n / 2); }
      g.putImageData(im, 0, 0);
    }
    this.g.drawImage(was.canvas, q.x - R, q.y - R, 2 * R, 2 * R);
  }
  drawLines(c) {
    const { log } = c, S = this, n = v => v.toFixed(1); let o = ''; const way = (ps, unitKm, cls, a) => { if (a <= .01) return; let d = '', on = false; for (const p of ps) { const q = S.see(c, p, unitKm); if (!q || Math.abs(q.x) > 9000 || Math.abs(q.y) > 9000) { on = false; continue; } d += (on ? 'L' : 'M') + n(q.x) + ' ' + n(q.y); on = true; } o += `<path class="${cls}" style="opacity:${a.toFixed(2)}" d="${d}"/>`; };
    const inner = ease(9.9, 11, log) * (1 - ease(12.9, 13.6, log)), outer = ease(11.4, 12.4, log) * (1 - ease(LOG - 1.9, LOG - 1.2, log)); S.orbits.forEach((r, i) => way(r, AU, 'orbit', [0, 1, 2, 7].includes(i) ? inner : outer)); const e = S.earth.map(x => x * AU); way(S.moonWay.map(p => p.map((x, i) => x + e[i])), 1, 'orbit', ease(8, 8.8, log) * (1 - ease(10.2, 10.9, log))); way([[0, 0, 0], S.craft], AU, 'flight', ease(12.6, 13.2, log) * (1 - ease(LOG - 1.7, LOG - 1, log)));
    const rim = ease(LOG + 9.6, LOG + 10.5, log); if (rim > 0) { const q = S.see(c, [0, 0, 0], 1), R = c.F * edge()[0] * 1e9 / c.ly; o += `<circle class="rim" cx="${n(q.x)}" cy="${n(q.y)}" r="${n(R)}" style="opacity:${rim.toFixed(2)}"/>`; }
    const put = []; for (const l of S.labels || []) { const a = ease(l.from - .35, l.from, log) * (1 - ease(l.to, l.to + .35, log)); if (a < .05) continue; const p = l.at(S), q = p && (l.unit ? S.see(c, p, l.unit) : p(c)); if (!q || q.x < 6 || q.y < (S.top || 0) || q.x > S.w - 20 || q.y > S.h - (S.low || 0)) continue; const wide = l.name.length * 7.4 + 14, left = q.x + wide > S.w - 6; const box = [left ? q.x - wide : q.x, q.y - 10, left ? q.x : q.x + wide, q.y + 10]; if (put.some(b => b[0] < box[2] && b[2] > box[0] && b[1] < box[3] && b[3] > box[1])) continue; put.push(box); o += `<text x="${n(q.x + (left ? -9 : 9))}" y="${n(q.y + 4.5)}" text-anchor="${left ? 'end' : 'start'}" style="opacity:${a.toFixed(2)}">${l.name}</text>`; }
    S.lines.setAttribute('viewBox', `0 0 ${S.w} ${S.h}`); S.lines.innerHTML = o; S.named = put.length;
  }
}
const read = img => { const w = Math.min(2048, img.naturalWidth || img.width), h = w / 2, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, w, h); return { w, h, d: g.getImageData(0, 0, w, h).data }; };
