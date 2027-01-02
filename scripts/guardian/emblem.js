/* The Guardians of History emblem, sculpted in the browser.
   Every part that is metal (shield, border, eye, bowl, book) is pressed into ONE height map and lit together, so nothing looks laid on top.
   The fire and the Earth are the owner's approved logo. draw.mjs saves the site's pictures with it; studio.html lets the owner try designs.
   Units: the square picture shows 1900 x 1900, with (0, 0) near the middle of the shield. */
const Emblem = (() => {
const SPAN = 1900, CX = 0, CY = -60;
const DEFAULT = { shape: 'crest', metal: 'gold', field: 'black', pattern: 'rays', rim: 'beads', bowl: 'lotus', globe: 'earth', base: 'book', fire: 100, glow: 60, eye: 100, depth: 100, polish: 60, age: 55, light: 35 };
// Left halves, top to bottom; each is mirrored
const SHAPES = {
  crest: 'M0,-610 C-90,-612 -170,-640 -250,-682 C-370,-738 -500,-735 -640,-690 C-655,-560 -668,-430 -662,-290 C-645,190 -420,560 0,860',
  classic: 'M0,-700 L-640,-700 C-652,-500 -656,-320 -644,-170 C-610,270 -380,600 0,850',
  kite: 'M0,-720 C-300,-720 -540,-650 -640,-480 C-700,-330 -660,-60 -560,180 C-420,500 -220,730 0,890',
  round: 'M0,-730 C-440,-730 -770,-390 -770,40 C-770,470 -440,800 0,800',
  winged: 'M0,-600 C-60,-690 -170,-700 -270,-660 C-400,-610 -540,-650 -690,-770 C-640,-620 -610,-520 -640,-380 C-690,-140 -610,80 -500,270 C-380,480 -180,640 0,880',
};
const EYE_OUT = 'M0,-420 C-190,-420 -290,-330 -385,-240 C-440,-190 -490,-155 -575,-130 C-490,-105 -440,-60 -385,-5 C-300,85 -220,140 -120,172 C-60,192 -22,214 0,262';
const EYE_IN = 'M0,-340 C-165,-340 -255,-266 -335,-196 C-370,-166 -400,-146 -446,-130 C-400,-112 -370,-88 -335,-58 C-255,22 -165,92 0,92';
const METALS = { // what a mirror of this metal gives back, and the color of its brightest light
  gold: [[1.0, .575, .125], [1, .88, .52]], champagne: [[1.0, .70, .31], [1, .93, .74]], rose: [[1.0, .47, .26], [1, .84, .70]],
  bronze: [[.78, .46, .20], [1, .84, .60]], silver: [[.86, .87, .88], [1, 1, 1]], iron: [[.36, .36, .38], [.88, .92, 1]],
};
const FIELDS = { black: null, crimson: [.13, .003, .004], blue: [.003, .013, .070], green: [.002, .034, .016], onyx: [.004, .004, .005] };

const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const smooth = (v, a, b) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const smax = (a, b, k) => { const h = clamp(.5 + .5 * (a - b) / k); return b + (a - b) * h + k * h * (1 - h); };
const dome = (d, w) => { const t = clamp(1 - d / w); return Math.sqrt(1 - t * t); };
const bump = (d, at, w) => { const t = (d - at) / w; return t * t < 1 ? Math.sqrt(1 - t * t) : 0; };

function outline(path, steps = 60) {
  const out = []; let pos;
  for (const [, op, nums] of path.matchAll(/([MCL])([^MCL]*)/g)) {
    const v = nums.trim().split(/\s+/).map(p => p.split(',').map(Number));
    if (op !== 'C') { if (pos) for (let i = 1; i < steps; i++) out.push([pos[0] + (v[0][0] - pos[0]) * i / steps, pos[1] + (v[0][1] - pos[1]) * i / steps]); out.push(v[0]); pos = v[0]; continue; }
    for (let i = 0; i < v.length; i += 3) {
      for (let s = 1; s <= steps; s++) { const t = s / steps, u = 1 - t, c = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t], q = [pos, v[i], v[i + 1], v[i + 2]]; out.push([0, 1].map(k => c[0] * q[0][k] + c[1] * q[1][k] + c[2] * q[2][k] + c[3] * q[3][k])); }
      pos = v[i + 2];
    }
  }
  return out.concat(out.slice(0, -1).reverse().map(([x, y]) => [-x, y]));
}

// How far each point inside (+) or outside (-) a shape is from its edge, in units. Edges fall between pixels, so slopes stay smooth.
function distance(poly, n) {
  const k = n / SPAN, c = new OffscreenCanvas(n, n), x = c.getContext('2d', { willReadFrequently: true });
  x.beginPath(); for (const p of poly) x.lineTo((p[0] - CX + SPAN / 2) * k, (p[1] - CY + SPAN / 2) * k); x.closePath(); x.fill();
  const a = x.getImageData(0, 0, n, n).data, inn = new Float32Array(n * n), out = new Float32Array(n * n), BIG = 1e9;
  for (let i = 0; i < n * n; i++) { const v = a[i * 4 + 3] / 255; inn[i] = v >= 1 ? BIG : v <= 0 ? 0 : Math.max(0, v - .5) ** 2; out[i] = v <= 0 ? BIG : v >= 1 ? 0 : Math.max(0, .5 - v) ** 2; }
  edt(inn, n); edt(out, n);
  const d = new Float32Array(n * n); for (let i = 0; i < d.length; i++) d[i] = (Math.sqrt(inn[i]) - Math.sqrt(out[i])) / k;
  return blur(d, n, 1.6);
}
function edt(g, n) { // squared distance to the nearest zero (Felzenszwalb and Huttenlocher)
  const f = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
  const line = (at, step) => {
    for (let i = 0; i < n; i++) f[i] = g[at + i * step];
    let k = 0; v[0] = 0; z[0] = -Infinity; z[1] = Infinity;
    for (let q = 1; q < n; q++) {
      let s; do { const r = v[k]; s = (f[q] + q * q - f[r] - r * r) / (2 * q - 2 * r); } while (s <= z[k] && --k > -1);
      k++; v[k] = q; z[k] = s; z[k + 1] = Infinity;
    }
    k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; g[at + q * step] = (q - v[k]) ** 2 + f[v[k]]; }
  };
  for (let i = 0; i < n; i++) line(i, n);
  for (let i = 0; i < n; i++) line(i * n, 1);
}
function blur(src, n, r) { // three box passes come close to a round blur
  let a = Float32Array.from(src), b = new Float32Array(src.length); const w = Math.max(1, Math.round(r * .95)), m = 2 * w + 1;
  for (let pass = 0; pass < 3; pass++) for (const [s, t] of [[1, n], [n, 1]]) {
    for (let j = 0; j < n; j++) { const o = j * t; let sum = a[o] * (w + 1); for (let i = 0; i < w; i++) sum += a[o + Math.min(n - 1, i) * s];
      for (let i = 0; i < n; i++) { sum += a[o + Math.min(n - 1, i + w) * s] - (i ? a[o + Math.max(0, i - w - 1) * s] : a[o]); b[o + i * s] = sum / m; } }
    [a, b] = [b, a];
  }
  return a;
}
// A line that runs inside the edge at a fixed distance, cut into equal steps: where the beads, rivets and leaves sit
function belt(poly, D, n, inset, gap) {
  const k = n / SPAN, at = (x, y) => D[clamp(Math.round((y - CY + SPAN / 2) * k), 0, n - 1) * n + clamp(Math.round((x - CX + SPAN / 2) * k), 0, n - 1)], pts = [];
  for (let i = 0; i < poly.length >> 1; i++) {
    const a = poly[(i + poly.length - 1) % poly.length], b = poly[(i + 1) % poly.length], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1;
    for (const s of [1, -1]) { const x = poly[i][0] - s * ty / l * inset, y = poly[i][1] + s * tx / l * inset; if (Math.abs(at(x, y) - inset) < 2.5 + 1 / k) { pts.push([x, y]); break; } }
  }
  // the two halves are measured from the bottom point, so the emblem stays symmetrical
  const half = pts.filter(p => p[0] <= .01); let len = [0];
  for (let i = 1; i < half.length; i++) len.push(len[i - 1] + Math.hypot(half[i][0] - half[i - 1][0], half[i][1] - half[i - 1][1]));
  const total = len.at(-1), count = Math.round(total / gap), out = []; let j = 1;
  for (let i = 0; i <= count; i++) { const s = total * i / count; while (j < half.length - 1 && len[j] < s) j++; const t = (s - len[j - 1]) / (len[j] - len[j - 1] || 1), a = half[j - 1], b = half[j], x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, ang = Math.atan2(b[1] - a[1], b[0] - a[0]); if (i === count) { out.push([0, y, 0, i]); break; } out.push([x, y, ang, i]); if (x < -4) out.push([-x, y, Math.PI - ang, i, true]); }
  return out;
}

let kept = {};
const keep = (key, make) => { if (!kept[key]) { const all = Object.keys(kept); if (all.length > 26) delete kept[all[0]]; kept[key] = make(); } return kept[key]; };

// Bowls are turned on a lathe: how wide they are at each height below the lip
const BOWLS = {
  lotus: { lip: 150, ry: 27, flutes: 9, prof: [[0, 142], [12, 138], [44, 122], [74, 88], [92, 50], [100, 36], [108, 46], [118, 46], [126, 36], [140, 46], [160, 96], [172, 150]] },
  goblet: { lip: 138, ry: 26, flutes: 0, prof: [[0, 130], [22, 131], [56, 112], [84, 62], [98, 30], [108, 26], [115, 44], [126, 44], [133, 26], [144, 40], [160, 90], [172, 145]] },
  brazier: { lip: 166, ry: 29, flutes: 0, prof: [[0, 154], [14, 158], [28, 150], [32, 142], [58, 128], [84, 92], [96, 70], [106, 66], [118, 74], [136, 78], [156, 104], [172, 165]] },
  crown: { lip: 146, ry: 26, flutes: 12, prof: [[0, 136], [24, 134], [30, 142], [40, 142], [46, 134], [86, 112], [104, 104], [112, 114], [126, 116], [136, 108], [156, 116], [172, 160]] },
};
const RIM_Y = -572; // the lip of the bowl
const widthAt = (prof, y) => { for (let i = 1; i < prof.length; i++) if (y <= prof[i][0]) { const a = prof[i - 1], b = prof[i], t = (y - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * (t * t * (3 - 2 * t)); } return -1; };

function sculpt(o, n) {
  const key = ['shape', 'pattern', 'rim', 'bowl', 'globe', 'base', 'eye', 'depth', 'field'].map(k => o[k]).join() + n;
  return keep('H' + key, () => {
    const k = n / SPAN, N = n * n, H = new Float32Array(N), kind = new Uint8Array(N), poly = outline(SHAPES[o.shape]); // kind: 0 none, 1 metal, 2 field, 3 globe, 4 the mouth of the bowl
    const D = keep('D' + o.shape + n, () => distance(poly, n)), es = o.eye / 100, ey = -128;
    const scaled = p => outline(p).map(([x, y]) => [x * es, ey + (y - ey) * es]);
    const Eo = keep('O' + o.eye + n, () => distance(scaled(EYE_OUT), n)), Ei = keep('I' + o.eye + n, () => distance(scaled(EYE_IN), n));
    const X = i => (i % n + .5) / k - SPAN / 2 + CX, Y = i => ((i / n | 0) + .5) / k - SPAN / 2 + CY, dp = o.depth / 100;
    const R = 192 * es, bowl = BOWLS[o.bowl], lipY = ey + (RIM_Y - ey) * es;
    // The shield: a rolled edge, a channel for the ornament, an inner line, then the field, all gently swelling toward the middle
    for (let i = 0; i < N; i++) {
      const d = D[i]; if (d <= -1.5) { H[i] = -60; continue; }
      const x = X(i), y = Y(i); kind[i] = d > 117 ? 2 : 1;
      let h = 52 * dome(Math.max(0, d), 26) - 34 * smooth(d, 40, 54) + 13 * bump(d, 108, 10);
      if (d > 117) {
        h -= 4; const rx = x, ry = y - ey, far = Math.hypot(rx, ry), a = Math.atan2(rx, ry), fade = smooth(d, 118, 150);
        if (o.pattern === 'rays') h += fade * 13 * Math.pow(.5 + .5 * Math.cos(a * 96), 2.2) * smooth(far, 120, 380);
        else if (o.pattern === 'sun') { const t = Math.abs(((a * 16 / Math.PI) % 2 + 2) % 2 - 1); h += fade * 20 * (1 - t) * smooth(far, 120, 500); }
        else if (o.pattern === 'scales') { const q = 62, row = Math.floor(y / (q * .5)); let best = 0; for (let r = row - 1; r <= row + 1; r++) { const cx = (Math.round(x / q - (r & 1) * .5) + (r & 1) * .5) * q, dd = Math.hypot(x - cx, y - r * q * .5); if (dd < q * .52) { best = 15 * Math.sqrt(1 - (dd / (q * .53)) ** 2) + (1 - dd / q) * 4; break; } } h += fade * best; }
        else if (o.pattern === 'rings') h += fade * 7 * (.5 + .5 * Math.cos(far / 30 * 6.283));
      }
      H[i] = h;
    }
    const stamp = (cx, cy, r, f) => { const x0 = Math.max(0, Math.floor((cx - r - CX + SPAN / 2) * k)), x1 = Math.min(n - 1, Math.ceil((cx + r - CX + SPAN / 2) * k)), y0 = Math.max(0, Math.floor((cy - r - CY + SPAN / 2) * k)), y1 = Math.min(n - 1, Math.ceil((cy + r - CY + SPAN / 2) * k)); for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) { const i = yy * n + xx; f(i, X(i) - cx, Y(i) - cy); } };
    const mid = 78;
    if (o.rim === 'beads') for (const [x, y] of belt(poly, D, n, mid, 29)) stamp(x, y, 14, (i, a, b) => { const q = 1 - (a * a + b * b) / 169; if (q > 0) H[i] = Math.max(H[i], 17 + 17 * Math.sqrt(q)); });
    if (o.rim === 'rivets') for (const [x, y] of belt(poly, D, n, mid, 118)) stamp(x, y, 24, (i, a, b) => { const r = Math.hypot(a, b); if (r < 21) H[i] = Math.max(H[i], 16 + 24 * Math.sqrt(1 - (r / 21) ** 2)); else H[i] = Math.max(H[i], 18 + 4 * bump(r, 21, 3)); });
    if (o.rim === 'rope') for (const [x, y, ang, , mirror] of belt(poly, D, n, mid, 21)) { const t = ang + (mirror ? -1 : 1) * .85, c = Math.cos(t), s = Math.sin(t); stamp(x, y, 24, (i, a, b) => { const u = a * c + b * s, v = -a * s + b * c, q = 1 - (u / 23) ** 2 - (v / 9.5) ** 2; if (q > 0) H[i] = Math.max(H[i], 14 + 21 * Math.sqrt(q)); }); }
    if (o.rim === 'laurel') for (const [x, y, ang, j, mirror] of belt(poly, D, n, mid, 30)) for (const side of [1, -1]) { const t = ang + side * .55, c = Math.cos(t), s = Math.sin(t), ox = x + c * 9, oy = y + s * 9; stamp(ox, oy, 27, (i, a, b) => { const u = (a * c + b * s) / 25, v = -a * s + b * c, w = 9.5 * (1 - u * u); if (u * u < 1 && Math.abs(v) < w) H[i] = Math.max(H[i], 15 + 17 * Math.sqrt(1 - (v / w) ** 2) - 5 * Math.exp(-v * v / 3)); }); }
    // The eye: three flutes that run together at the corners, as in the logo. It grows out of the field with a soft foot.
    for (let i = 0; i < N; i++) {
      const a = Eo[i], b = Ei[i]; if (a < -26) continue;
      const foot = 30 * dp * smooth(a, -26, 4);
      if (a > -26 && a <= 0) H[i] = smax(H[i], foot, 10);
      if (a > 0 && b <= 0) {
        const t = a / (a - b + .001), w = a - b, rise = 92 * dp * Math.sqrt(clamp(1 - (2 * t - 1) ** 2)) * smooth(w, 0, 60) + 30 * dp, flute = Math.abs(Math.sin(t * Math.PI * 3));
        H[i] = Math.max(H[i], rise - 21 * (1 - Math.pow(flute, .62)) * smooth(w, 16, 70) * smooth(Math.min(a, -b), 1, 9)); kind[i] = 1;
      } else if (b > 0) { H[i] = -8 - 22 * smooth(b, 0, 26); kind[i] = 1; }
    }
    // The setting of the globe: a stepped ring, then the ball sunk into it
    stamp(0, ey, R + 62, (i, a, b) => {
      const r = Math.hypot(a, b); if (r > R + 60) return;
      if (r > R) { const h = 30 * dp + 36 * bump(r, R + 34, 24) + 14 * bump(r, R + 7, 7); if (Ei[i] > 0 || h > H[i]) { H[i] = Ei[i] > 0 ? smax(H[i], h, 8) : Math.max(H[i], h); kind[i] = 1; } }
      else { H[i] = -6 + 96 * Math.sqrt(1 - (r / R) ** 2); kind[i] = 3; }
    });
    // The book, or laurel, below the eye
    const by = ey + 390 * es + 92;
    if (o.base === 'book') {
      const W = 206; stamp(0, by + 100, 260, (i, x, y0) => {
        const y = y0 + 100, u = Math.abs(x) / W; if (u > 1.09) return;
        const top = -46 * Math.sin(Math.min(1, u) * 2.3) + 2, q = y - top, curve = 30 * Math.pow(Math.sin(clamp(u) * Math.PI * .93), .7) - 24 * Math.exp(-Math.abs(x) / 9);
        if (u < 1 && q > 0 && q < 178) { const e = Math.min(q, 178 - q, (1 - u) * W); let h = (34 + curve) * dome(e, 7); if (q > 30 && q < 150 && u > .15 && u < .87) h -= 5 * smooth(Math.cos((q - 30) / 20 * 6.283), .2, .8); H[i] = h; kind[i] = 1; }
        else if (q > 6 && q < 204) { const e = Math.min(q - 6, 204 - q, (1.09 - u) * W); H[i] = 24 * dome(e, 7) - 5 * smooth(Math.sin(q * .75), 0, .6) * smooth(q, 180, 184); kind[i] = 1; }
      });
    } else if (o.base === 'laurel') {
      const leaf = (cx, cy, ang, len, wid) => { const c = Math.cos(ang), s = Math.sin(ang); stamp(cx, cy, len + 4, (i, a, b) => { const u = (a * c + b * s) / len, v = -a * s + b * c, w = wid * Math.pow(1 - u * u, .8) * (1 - .25 * u); if (u * u < 1 && Math.abs(v) < w) { H[i] = Math.max(H[i], 22 + 26 * Math.sqrt(1 - (v / w) ** 2) - 9 * Math.exp(-v * v / 5)); kind[i] = 1; } }); };
      for (const m of [1, -1]) for (let j = 0; j < 8; j++) { const t = j / 7, a = 1.45 - t * 1.25, cx = m * 300 * Math.cos(a) * .95, cy = by - 120 + 270 * Math.sin(a), dir = a - Math.PI / 2; for (const side of [1, -1]) { const g = dir + side * .5, px = cx / m + Math.cos(g) * 30, py = cy + Math.sin(g) * 30; leaf(m * px, py, m > 0 ? g : Math.PI - g, 46 - t * 10, 15 - t * 3); } }
    }
    // The bowl, turned in the round. Its foot melts into the brow of the eye.
    const front = new Uint8Array(N), cup = new Uint8Array(N), lift = 58 * dp, hs = .62, BAR = 11, hoop = Array.from({ length: 480 }, (_, j) => [bowl.lip * Math.cos(j * Math.PI / 240), bowl.ry * Math.sin(j * Math.PI / 240)]);
    stamp(0, lipY + 80 * es, 210, (i, x, yy) => {
      x /= es; const y = (yy + 80 * es) / es, e = (x / bowl.lip) ** 2 + (y / bowl.ry) ** 2, rr = Math.sqrt(e);
      const w = widthAt(bowl.prof, y - bowl.ry * Math.sqrt(Math.max(0, 1 - (x / bowl.lip) ** 2)) * .8); let h = -1e9;
      if (w > 0 && Math.abs(x) < w && y > 0) {
        const s = x / w, th = Math.asin(s), round = w * Math.sqrt(1 - s * s), q = y - bowl.ry * .8; h = lift + round * hs;
        if (bowl.flutes && q > 4 && q < 92) h += (o.bowl === 'crown' ? 5 : 8) * (Math.pow(Math.abs(Math.cos(th * bowl.flutes / 1.0)), .5) - .7) * Math.sqrt(1 - s * s) * smooth(q, 4, 16) * (smooth(92 - q, 0, 24));
        if (y > 128) { H[i] = smax(H[i], h - Math.pow((y - 128) / 44, 2) * 90, 14); } else H[i] = Math.max(H[i], h); kind[i] = 1; front[i] = 1; cup[i] = 1;
      }
      // The lip is a round bar bent into a ring. Its true distance is measured, so it keeps one thickness all the way round.
      let ring = 1e9; if (Math.abs(y) < bowl.ry + 14 && Math.abs(x) < bowl.lip + 14) { for (const [ex, ey2] of hoop) { const q = (x - ex) ** 2 + (y - ey2) ** 2; if (q < ring) ring = q; } ring = Math.sqrt(ring); }
      if (ring < BAR) { const side = Math.sqrt(Math.max(0, 1 - (x / (bowl.lip + BAR)) ** 2)) * bowl.lip * hs, tube = 24 * Math.sqrt(1 - (ring / BAR) ** 2), f = Math.min(1, Math.max(0, (y / bowl.ry + 1) / 2)), h2 = lift + tube + side * (1.15 * f * f * (3 - 2 * f) - .15); H[i] = h2; front[i] = y > 0 ? 1 : 0; kind[i] = 1; cup[i] = 1; }
      else if (rr < 1) { H[i] = lift - 10; kind[i] = 4; front[i] = 0; cup[i] = 1; }
    });
    return { H, kind, D, front, cup, k, n, es, ey, R, lipY, bowl };
  });
}

let parts;
const load = async at => { const get = async f => createImageBitmap(await (await fetch(at[f])).blob()); parts = { flame: await get('flame'), earth: await get('earth') }; };

function render(opts, n) {
  const o = { ...DEFAULT, ...opts }, g = sculpt(o, n), { kind, D, front, k, es, ey, R, lipY, bowl } = g, N = n * n;
  const S = keep('S' + ['shape', 'pattern', 'rim', 'bowl', 'globe', 'base', 'eye', 'depth', 'field'].map(x => o[x]).join() + n, () => {
    const H = blur(g.H, n, .7 * k + .2); // edges of real metal are never knife sharp
    const a = blur(H, n, 8 * k), b = blur(H, n, 26 * k), c = blur(H, n, 70 * k), ao = new Float32Array(N), cast = new Float32Array(N).fill(1);
    for (let i = 0; i < N; i++) ao[i] = clamp(.50 * clamp((a[i] - H[i]) / 16, -.5, 1) + .50 * clamp((b[i] - H[i]) / 42, -.5, 1) + .34 * clamp((c[i] - H[i]) / 88, -.4, 1), -.5, 1);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x; if (!kind[i]) continue; let s = 0; for (let t = 1; t <= 14; t++) { const r = t * 7 * k, xx = Math.round(x - r * .6), yy = Math.round(y - r * .8); if (xx < 0 || yy < 0) break; const over = H[yy * n + xx] - H[i] - t * 7 * .95; if (over > s) s = over; } cast[i] = 1 - .62 * smooth(s, 2, 34); }
    return { H, ao, cast: blur(cast, n, 3.2 * k) };
  });
  const noise = keep('N' + n, () => { let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647 - .5, a = new Float32Array(N), b = new Float32Array(N); for (let i = 0; i < N; i++) { a[i] = r(); b[i] = r(); } const big = blur(a, n, 9 * k), w = Math.max(2, Math.round(16 * k)), fine = new Float32Array(N); for (let y = 0; y < n; y++) { let sum = 0; for (let x = 0; x < n; x++) { const i = y * n + x; sum += b[i] - (x >= w ? b[i - w] : 0); fine[i] = sum / Math.sqrt(w); } } let m = 0; for (let i = 0; i < N; i += 97) m += big[i] * big[i]; m = Math.sqrt(m / (N / 97)); for (let i = 0; i < N; i++) big[i] /= m; return { big, fine }; });
  const { H, ao, cast } = S, [F, W] = METALS[o.metal], enamel = FIELDS[o.field], pol = o.polish / 100, age = o.age / 100, turn = (o.light - 50) / 50 * 1.1, out = new ImageData(n, n), px = out.data;
  const lx = Math.sin(turn), rough = 1 - pol, kx = 1.0 * k, glow = o.glow / 100, fireY = lipY - 120 * es * o.fire / 100;
  const earth = keep('E' + o.eye + n, () => { const q = Math.ceil(R * 2 * k) + 2, c = new OffscreenCanvas(q, q), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(parts.earth, 0, 0, q, q); return { q, d: x.getImageData(0, 0, q, q).data }; });
  const ex = Math.round((0 - CX + SPAN / 2 - R) * k) - 1, eyy = Math.round((ey - CY + SPAN / 2 - R) * k) - 1;
  // A softbox above, moved by the light control, a strip of window at the far side, and a dark room
  const p1 = 5 + 9 * pol, p2 = 26 + 70 * pol, norm = (x, y, z) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; }, A = norm(lx * .75, -.78, .52), B = norm(lx * .52, -.60, .80), C = norm(-lx * 1.1 || .9, -.02, .30), E = norm(.05, .95, .32);
  const dot = (v, x, y, z) => { const d = v[0] * x + v[1] * y + v[2] * z; return d > 0 ? d : 0; };
  for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) {
    const i = y * n + x, t = kind[i]; if (!t) continue;
    const ux = (x + .5) / k - SPAN / 2 + CX, uy = (y + .5) / k - SPAN / 2 + CY;
    let gx = (H[i + 1] - H[i - 1]) * .5 * kx, gy = (H[i + n] - H[i - n]) * .5 * kx;
    gx += ux / 1500; gy += (uy - 40) / 1700; // the whole shield swells toward the reader
    if (t !== 3) { const b = noise.big, f = noise.fine[i] * rough * .055; gx += (b[i + 1] - b[i - 1]) * .5 * .035 * rough * 9 * k + f * .25; gy += (b[i + n] - b[i - n]) * .5 * .035 * rough * 9 * k + f; }
    const nz = 1 / Math.sqrt(1 + gx * gx + gy * gy), nx = -gx * nz, ny = -gy * nz, rx = 2 * nz * nx, ry = 2 * nz * ny, rz = 2 * nz * nz - 1;
    const sky = .035 + .27 * smooth(-ry, -.5, .95), soft = Math.pow(dot(A, rx, ry, rz), p1), hot = Math.pow(dot(B, rx, ry, rz), p2), strip = Math.pow(dot(C, rx, ry, rz), 9), low = Math.pow(dot(E, rx, ry, rz), 7);
    const open = clamp(1 - 1.15 * Math.max(0, ao[i]), .05, 1) * (1 + .5 * Math.max(0, -ao[i])) * cast[i];
    // The fire lights what faces it
    const fx = -ux, fy = fireY - uy, fz = 190 - H[i] * .3, fl = Math.hypot(fx, fy, fz), fd = Math.max(0, (nx * fx + ny * fy + nz * fz) / fl), fs = Math.pow(Math.max(0, (rx * fx + ry * fy + rz * fz) / fl), 8), fall = glow * 2.1 / (1 + (fl / 210) ** 2.4), heat = fall * (.30 * fd + 1.5 * fs) * clamp(open * 1.3);
    let r, gg, b;
    if (t === 3 && o.globe === 'earth') {
      const q = earth.q, e = (clamp(y - eyy, 0, q - 1) * q + clamp(x - ex, 0, q - 1)) * 4, rr = Math.hypot(ux, uy - ey) / R, lit = (.34 + .95 * Math.max(0, nx * A[0] + ny * A[1] * .8 + nz * .62)) * (1 - .75 * smooth(rr, .80, 1)) * (1 - .55 * smooth(-(uy - ey) / R, .45, .98));
      const c = v => Math.pow(v / 255, 2.1) * 1.25 * lit, gl = .55 * hot + .05 * soft, air = .10 * smooth(rr, .6, .95) * lit;
      r = c(earth.d[e]) + gl + heat * .10; gg = c(earth.d[e + 1]) + gl + heat * .03 + air * .4; b = c(earth.d[e + 2]) + gl * 1.05 + heat * .02 + air;
    } else if (t === 4) { const q = glow * .8 + .35, v = Math.max(0, 1 - (ux / (bowl.lip * es)) ** 2); r = 1.5 * q * v; gg = .36 * q * v * v; b = .05 * q * v; }
    else {
      const raw = sky + 1.05 * soft + 2.4 * hot * (.4 + pol) + .62 * strip + .16 * low, sh = (raw < .5 ? Math.pow(raw * 2, 1.55) * .5 : raw) * open;
      const worn = t === 2 ? smooth(H[i], 1, 17) : smooth(H[i], -16, 30), dark = 1 - Math.min(1, age * (t === 2 ? 1.55 : 1)) * .95 * clamp((1 - worn) * .9 + Math.max(0, ao[i]) * 1.1); // age leaves the hollows black
      const v = sh * dark * (t !== 2 || enamel ? 1.3 : o.pattern === 'plain' ? .30 : .34 + .86 * worn), white = Math.max(0, hot * (.35 + .9 * pol) + .10 * soft) * open * dark * .55;
      r = F[0] * v + W[0] * white; gg = F[1] * v + W[1] * white; b = F[2] * v + W[2] * white;
      const edge = Math.max(0, v - .55) * .45; gg += edge * .25 * F[1]; b += edge * .30 * F[2];
      if (t === 2 && enamel) { const m = o.pattern === 'plain' ? 1 : 1 - smooth(H[i], 13.5, 20) * .0 - smooth(-ao[i], .02, .22) * .85, gl = (.03 * sky + .05 * soft + .55 * hot) * open; r += (enamel[0] * (.55 + 1.3 * sh) + gl - r) * m; gg += (enamel[1] * (.55 + 1.3 * sh) + gl - gg) * m; b += (enamel[2] * (.55 + 1.3 * sh) + gl - b) * m; }
      r += heat * 1.0 * (F[0] * .7 + .3); gg += heat * .30 * (F[1] * .7 + .3); b += heat * .06;
    }
    // Brightness is rolled off as a whole, so gold stays gold instead of turning olive as it gets lighter
    const top = Math.max(r, gg, b, 1e-4), roll = top * 1.55 / (1 + top * .62) / top, over = Math.max(0, top - 1.1) * .22, tone = v => Math.pow(clamp(Math.max(0, v) * roll + over), 1 / 2.0) * 255;
    px[i * 4] = tone(r); px[i * 4 + 1] = tone(gg); px[i * 4 + 2] = tone(b); px[i * 4 + 3] = 255 * clamp(D[i] * k + .5 > 1 ? 1 : Math.max(D[i] * k + .5, t && D[i] < 0 && uy < -300 ? 1 : 0));
  }
  // Put it together: a breath of light in the air, the shield, the fire standing in the bowl, then the front of the bowl over its foot
  const can = new OffscreenCanvas(n, n), c = can.getContext('2d'), metal = new OffscreenCanvas(n, n), at = (x, y) => [(x - CX + SPAN / 2) * k, (y - CY + SPAN / 2) * k]; metal.getContext('2d').putImageData(out, 0, 0);
  const fw = 322 * es * o.fire / 100 * Math.sqrt(bowl.lip / 150), fh = fw * parts.flame.height / parts.flame.width * 1.06, [mx, my] = at(0, lipY + 7 * es);
  const air = (r, a) => { const [gx, gy] = at(0, lipY - fh * .42), q = c.createRadialGradient(gx, gy, 0, gx, gy, r * k); q.addColorStop(0, `rgba(255,98,26,${a})`); q.addColorStop(.45, `rgba(255,70,16,${a * .32})`); q.addColorStop(1, 'rgba(255,60,10,0)'); c.fillStyle = q; c.fillRect(0, 0, n, n); };
  air(fh * 1.15, .34 * glow); c.drawImage(metal, 0, 0); c.globalCompositeOperation = 'lighter'; air(fh * .85, .30 * glow); c.globalCompositeOperation = 'source-over';
  const fire = keep('F' + fw.toFixed(1) + n, () => { // enlarged, then sharpened, and its foot narrowed to sit inside the lip
    const w = Math.round(fw * k), h = Math.round(fh * k), q = new OffscreenCanvas(w, h), x = q.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(parts.flame, 0, 0, w, h);
    const im = x.getImageData(0, 0, w, h), a = im.data, foot = bowl.lip * es * .86 / (fw / 2);
    const src = Uint8ClampedArray.from(a); for (let y = 0; y < h; y++) { const v = y / h, pinch = 1 - (1 - Math.min(1, foot)) * smooth(v, .62, 1); for (let xx = 0; xx < w; xx++) { const s = (xx - w / 2) / pinch + w / 2, j = (y * w + xx) * 4; if (s < 0 || s >= w - 1) { a[j + 3] = 0; continue; } const s0 = s | 0, f = s - s0, e = (y * w + s0) * 4; for (let m = 0; m < 4; m++) a[j + m] = src[e + m] * (1 - f) + src[e + 4 + m] * f; } }
    x.putImageData(im, 0, 0); return q; });
  c.drawImage(fire, mx - fire.width / 2, my - fire.height + 5 * es * k);
  // For a page that wants the fire on its own: the bowl, its front, and the fire, each cut out
  if (opts.part) {
    const x0 = Math.round(at(-200 * es, 0)[0]), y0 = Math.round(at(0, lipY - 40 * es)[1]), w = Math.round(400 * es * k), h = Math.round(168 * es * k);
    const layer = m => { const q = new OffscreenCanvas(n, n), d = new ImageData(n, n); for (let i = 0; i < N; i++) if (m[i]) d.data.set(px.subarray(i * 4, i * 4 + 4), i * 4); q.getContext('2d').putImageData(d, 0, 0); const r = new OffscreenCanvas(w, h); r.getContext('2d').drawImage(q, -x0, -y0); return r; };
    return opts.part === 'fire' ? fire : layer(opts.part === 'front' ? front : g.cup);
  }
  // The front of the bowl again, cut out along its own edge
  const cut = new OffscreenCanvas(n, n), cx = cut.getContext('2d'), fr = new ImageData(n, n); for (let i = 0; i < N; i++) if (front[i]) { fr.data.set(px.subarray(i * 4, i * 4 + 4), i * 4); } cx.putImageData(fr, 0, 0); c.drawImage(cut, 0, 0);
  return can;
}
return { DEFAULT, SHAPES, METALS, FIELDS, BOWLS, load, render };
})();
if (typeof window !== 'undefined') window.Emblem = Emblem;
