// A book cover, drawn. Every pattern is a drawing in lines, as a binder's brass tools would press it, so it stays sharp at any size.
// plates() makes what a picture of the cover needs: its colors, how high every point lies, and where there is metal. picture() lights them, for places without 3D; bound.js puts them on a book that turns.
// Nothing here knows about the page around it or about three.js. The one thing it asks for is a drawing of the visitor's own, by its key.
import { late } from './state.js';
const TAU = Math.PI * 2;
export const COLOR = { oxblood: [74, 14, 18], black: [26, 23, 22], brown: [74, 43, 24], tan: [150, 98, 52], green: [26, 54, 36], blue: [24, 40, 82], plum: [62, 24, 58], gray: [92, 88, 84], ivory: [206, 190, 156], rust: [112, 48, 24] };
export const METAL = { gold: [214, 164, 78], silver: [198, 198, 196], copper: [190, 108, 70], iron: [58, 56, 56], blind: null };

function chance(n) { return () => { n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

/* ---------- The tools: each draws in white, about the middle, one unit from the middle to its edge ---------- */
const disc = (x, a, b, r) => { x.moveTo(a + r, b); x.arc(a, b, r, 0, TAU); };
const point = (x, n, out, into, turn = -Math.PI / 2) => { for (let i = 0; i < 2 * n; i++) { const a = turn + i * Math.PI / n, r = i % 2 ? into : out; x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); };
const leaf = (x, a, b, turn, long, wide = .38) => { x.save(); x.translate(a, b); x.rotate(turn); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(long * .25, -long * wide, long * .7, -long * wide, long, 0); x.bezierCurveTo(long * .7, long * wide, long * .25, long * wide, 0, 0); x.fill(); x.globalCompositeOperation = 'destination-out'; x.lineWidth = long * .045; x.beginPath(); x.moveTo(long * .1, 0); x.lineTo(long * .82, 0); x.stroke(); x.restore(); };
const line = (x, ...p) => { x.beginPath(); p.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](a, b)); x.stroke(); };
const cut = (x, f) => { x.save(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); f(); x.fill(); x.restore(); };
export const EMBLEM = {
  compass(x) {  // A rose of the winds: eight points, each split into a full and an open half
    x.lineWidth = .02; for (const r of [.98, .9]) { x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); } for (let i = 0; i < 64; i++) { const a = i * TAU / 64; x.lineWidth = i % 8 ? .012 : .026; line(x, [Math.cos(a) * .9, Math.sin(a) * .9], [Math.cos(a) * (i % 2 ? .87 : .84), Math.sin(a) * (i % 2 ? .87 : .84)]); }
    const ray = (a, long, wide) => { x.save(); x.rotate(a); x.beginPath(); x.moveTo(0, 0); x.lineTo(wide, -wide); x.lineTo(0, -long); x.closePath(); x.fill(); x.lineWidth = .016; x.lineJoin = 'miter'; x.beginPath(); x.moveTo(0, 0); x.lineTo(-wide, -wide); x.lineTo(0, -long); x.stroke(); x.restore(); };
    for (let i = 0; i < 4; i++) ray(Math.PI / 4 + i * Math.PI / 2, .56, .115); cut(x, () => point(x, 4, .8, .17)); for (let i = 0; i < 4; i++) ray(i * Math.PI / 2, .8, .135); cut(x, () => disc(x, 0, 0, .075)); x.beginPath(); disc(x, 0, 0, .045); x.fill();
  },
  sun(x) {
    for (let i = 0; i < 16; i++) { x.save(); x.rotate(i * TAU / 16); x.beginPath(); if (i % 2) { x.moveTo(-.052, -.5); x.bezierCurveTo(-.13, -.64, .07, -.72, 0, -.93); x.bezierCurveTo(.12, -.74, -.03, -.64, .06, -.5); } else { x.moveTo(-.075, -.5); x.lineTo(0, -.99); x.lineTo(.075, -.5); } x.closePath(); x.fill(); x.restore(); }
    x.lineWidth = .028; x.beginPath(); x.arc(0, 0, .45, 0, TAU); x.stroke(); x.beginPath(); disc(x, 0, 0, .39); x.fill(); x.save(); x.globalCompositeOperation = 'destination-out'; x.lineWidth = .02; for (const r of [.31, .2]) { x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); } for (let i = 0; i < 16; i++) { const a = i * TAU / 16; x.beginPath(); disc(x, Math.cos(a) * .255, Math.sin(a) * .255, .02); x.fill(); } x.restore();
  },
  moon(x) {
    x.lineWidth = .02; x.beginPath(); x.arc(0, 0, .97, 0, TAU); x.stroke(); x.setLineDash([.004, .061]); x.lineCap = 'round'; x.lineWidth = .036; x.beginPath(); x.arc(0, 0, .9, 0, TAU); x.stroke(); x.setLineDash([]);
    x.beginPath(); disc(x, -.06, 0, .7); x.fill(); cut(x, () => disc(x, .2, -.02, .57)); x.save(); x.globalCompositeOperation = 'destination-out'; x.lineWidth = .016; for (let i = 0; i < 9; i++) { const a = 2.2 + i * .235; line(x, [-.06 + Math.cos(a) * .665, Math.sin(a) * .665], [-.06 + Math.cos(a) * .59, Math.sin(a) * .59]); } x.restore();
    for (const [a, b, r] of [[.3, -.04, .2], [.62, -.3, .085], [.58, .3, .07], [.1, .36, .055], [.14, -.36, .06]]) { x.save(); x.translate(a, b); x.beginPath(); point(x, 4, r, r * .24); x.fill(); x.restore(); }
  },
  star(x) {  // Two squares and an eight-pointed star, woven
    x.lineWidth = .03; x.lineJoin = 'miter'; for (const t of [0, Math.PI / 4]) { x.save(); x.rotate(t); x.strokeRect(-.68, -.68, 1.36, 1.36); x.restore(); } x.lineWidth = .014; for (const t of [0, Math.PI / 4]) { x.save(); x.rotate(t); x.strokeRect(-.61, -.61, 1.22, 1.22); x.restore(); }
    x.beginPath(); point(x, 8, .55, .235); x.fill(); cut(x, () => disc(x, 0, 0, .15)); x.beginPath(); point(x, 8, .11, .05); x.fill(); for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * TAU / 8; x.beginPath(); disc(x, Math.cos(a) * .52, Math.sin(a) * .52, .034); x.fill(); }
  },
  eye(x) {
    const lid = (w, h) => { x.moveTo(-w, 0); x.bezierCurveTo(-w * .5, -h, w * .5, -h, w, 0); x.bezierCurveTo(w * .5, h, -w * .5, h, -w, 0); }; for (let i = 0; i < 25; i++) { const a = -Math.PI + i * Math.PI / 24, r = i % 2 ? .8 : .97; x.lineWidth = i % 2 ? .02 : .032; for (const s of [1, -1]) if (i % 24) line(x, [Math.cos(a) * .72, Math.sin(a) * .5 * s], [Math.cos(a) * r, Math.sin(a) * r * .86 * s]); }
    x.beginPath(); lid(.96, .62); x.fill(); cut(x, () => lid(.86, .5)); x.beginPath(); disc(x, 0, 0, .335); x.fill(); x.save(); x.globalCompositeOperation = 'destination-out'; x.lineWidth = .014; for (let i = 0; i < 40; i++) { const a = i * TAU / 40; line(x, [Math.cos(a) * .19, Math.sin(a) * .19], [Math.cos(a) * .3, Math.sin(a) * .3]); } x.restore(); cut(x, () => disc(x, 0, 0, .15)); x.beginPath(); disc(x, .055, -.055, .042); x.fill();
  },
  tree(x) {
    x.lineCap = 'round'; const grow = (a, b, turn, long, wide, n) => { const c = a + Math.cos(turn) * long, d = b + Math.sin(turn) * long; x.lineWidth = wide; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + Math.cos(turn - .22) * long * .55, b + Math.sin(turn - .22) * long * .55, c, d); x.stroke(); if (!n) { for (const s of [-.7, 0, .7]) leaf(x, c, d, turn + s, .1, .42); return; } for (const s of n > 2 ? [-.62, .02, .62] : [-.46, .46]) grow(c, d, turn + s, long * .72, wide * .62, n - 1); };
    grow(0, .42, -Math.PI / 2, .4, .085, 3); for (const [s, l] of [[-1, .46], [1, .46], [-.55, .4], [.55, .4], [0, .36]]) { x.lineWidth = .04; x.beginPath(); x.moveTo(s * .02, .4); x.bezierCurveTo(s * .05, .62, s * l * .8, .56, s * l * 1.25, .84 - Math.abs(s) * .1); x.stroke(); } x.lineWidth = .022; x.beginPath(); x.arc(0, 0, .97, 0, TAU); x.stroke();
  },
  key(x) {
    x.lineWidth = .06; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; x.beginPath(); x.arc(Math.cos(a) * .175, -.6 + Math.sin(a) * .175, .15, 0, TAU); x.stroke(); } x.beginPath(); point(x, 4, .1, .04); x.save(); x.translate(0, -.6); x.beginPath(); point(x, 4, .13, .045); x.fill(); x.restore();
    x.fillRect(-.045, -.3, .09, 1.16); for (const [y, w, h] of [[-.29, .2, .05], [-.21, .14, .035], [-.02, .13, .035], [.86, .13, .05]]) x.fillRect(-w / 2, y, w, h); x.beginPath(); x.rect(.045, .42, .33, .4); x.fill(); cut(x, () => { x.rect(.15, .5, .07, .24); x.rect(.29, .42, .09, .1); x.rect(.29, .72, .09, .1); x.rect(.2, .59, .1, .06); });
  },
  flame(x) {
    const tongue = (k, y) => { x.moveTo(0, y - 1.02 * k); x.bezierCurveTo(.1 * k, y - .62 * k, .56 * k, y - .42 * k, .5 * k, y + .08 * k); x.bezierCurveTo(.46 * k, y + .42 * k, .2 * k, y + .52 * k, 0, y + .52 * k); x.bezierCurveTo(-.24 * k, y + .52 * k, -.5 * k, y + .38 * k, -.5 * k, y + .04 * k); x.bezierCurveTo(-.5 * k, y - .22 * k, -.3 * k, y - .3 * k, -.27 * k, y - .56 * k); x.bezierCurveTo(-.1 * k, y - .44 * k, -.08 * k, y - .7 * k, 0, y - 1.02 * k); };
    x.beginPath(); tongue(.92, 0); x.fill(); cut(x, () => tongue(.72, .1)); x.beginPath(); tongue(.54, .19); x.fill(); cut(x, () => tongue(.3, .29)); x.beginPath(); x.moveTo(-.62, .58); x.bezierCurveTo(-.5, .88, .5, .88, .62, .58); x.bezierCurveTo(.36, .7, -.36, .7, -.62, .58); x.fill(); x.fillRect(-.05, .78, .1, .1); x.beginPath(); x.ellipse(0, .92, .32, .055, 0, 0, TAU); x.fill(); x.lineWidth = .02; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const a = -Math.PI / 2 + s * (.62 + i * .3); line(x, [Math.cos(a) * .72, Math.sin(a) * .72], [Math.cos(a) * (i % 2 ? .84 : .95), Math.sin(a) * (i % 2 ? .84 : .95)]); }
  },
  moth(x) {
    for (const s of [-1, 1]) { x.save(); x.scale(s, 1); const upper = k => { x.moveTo(.05 * k, -.2 * k); x.bezierCurveTo(.3 * k, -.62 * k, .8 * k, -.72 * k, .98 * k, -.6 * k); x.bezierCurveTo(.98 * k, -.3 * k, .72 * k, .02 * k, .42 * k, .1 * k); x.bezierCurveTo(.26 * k, .12 * k, .1 * k, .06 * k, .05 * k, -.02 * k); x.closePath(); }, lower = k => { x.moveTo(.06 * k, .08 * k); x.bezierCurveTo(.3 * k, .14 * k, .62 * k, .16 * k, .66 * k, .36 * k); x.bezierCurveTo(.66 * k, .6 * k, .4 * k, .74 * k, .26 * k, .62 * k); x.bezierCurveTo(.14 * k, .5 * k, .08 * k, .3 * k, .06 * k, .08 * k); };
      x.beginPath(); upper(1); lower(1); x.fill(); x.save(); x.globalCompositeOperation = 'destination-out'; x.lineWidth = .018; for (const [a, b] of [[.9, -.52], [.78, -.24], [.58, -.02]]) { x.beginPath(); x.moveTo(.12, -.12); x.quadraticCurveTo(a * .5, b * .9 - .06, a * .93, b * .95); x.stroke(); } for (const [a, b] of [[.56, .38], [.4, .6]]) line(x, [.12, .18], [a, b]); x.beginPath(); disc(x, .6, -.33, .105); disc(x, .4, .4, .08); x.fill(); x.restore(); x.beginPath(); disc(x, .6, -.33, .06); disc(x, .4, .4, .042); x.fill();
      x.lineWidth = .02; x.lineCap = 'round'; x.beginPath(); x.moveTo(.03, -.34); x.bezierCurveTo(.08, -.56, .2, -.66, .34, -.7); x.stroke(); for (let i = 1; i < 7; i++) { const a = .05 + i * .043, b = -.42 - i * .045; x.lineWidth = .013; line(x, [a, b], [a + .055, b + .035]); line(x, [a, b], [a - .01, b - .06]); } x.restore(); }
    x.beginPath(); x.ellipse(0, .16, .075, .42, 0, 0, TAU); x.fill(); x.beginPath(); x.ellipse(0, -.24, .1, .13, 0, 0, TAU); x.fill(); x.save(); x.globalCompositeOperation = 'destination-out'; x.lineWidth = .016; for (let i = 0; i < 6; i++) line(x, [-.08, .02 + i * .085], [.08, .02 + i * .085]); x.restore();
  }
};

export async function inked(c) { if (c.emblem !== 'own' || !c.art) return null; try { const m = await late('drawing'), d = await m.keep.get(c.art); return d ? await m.raster(d, 900, false) : null; } catch (e) { return null; } }
export const ready = () => Promise.race([Promise.all(['600 40px "Source Serif 4"', 'italic 500 40px "Source Serif 4"'].map(f => document.fonts?.load(f))).catch(() => {}), new Promise(r => setTimeout(r, 2500))]);

/* ---------- The pattern on a board. w, h: its size. u: one hundredth of its width ---------- */
const frame = (x, u, w, h, at, wide) => { x.lineWidth = wide * u; x.lineJoin = 'miter'; x.strokeRect(at * u, at * u, w - 2 * at * u, h - 2 * at * u); };
const corners = (w, h, at, f, x) => { for (const [a, b, c, d] of [[at, at, 1, 1], [w - at, at, -1, 1], [at, h - at, 1, -1], [w - at, h - at, -1, -1]]) { x.save(); x.translate(a, b); x.scale(c, d); f(); x.restore(); } };
function spray(x, u) {  // A corner piece: a stem with leaves that runs out along both edges, and a flower in the angle
  const curl = () => { x.lineWidth = .7 * u; x.lineCap = 'round'; x.beginPath(); x.moveTo(3 * u, 3 * u); x.bezierCurveTo(13 * u, 1.5 * u, 19 * u, 4 * u, 22 * u, 8.5 * u); x.bezierCurveTo(23.4 * u, 11.6 * u, 19 * u, 13.4 * u, 17.6 * u, 10.4 * u); x.stroke(); x.beginPath(); disc(x, 17.8 * u, 10.2 * u, 1.05 * u); x.fill(); for (const [a, b, t, l] of [[8.5, 2.6, -.42, 5.4], [13, 3, .95, 5], [18, 5, -.3, 5.6], [22, 8.8, .5, 5.8]]) leaf(x, a * u, b * u, t, l * u); };
  curl(); x.save(); x.transform(0, 1, 1, 0, 0, 0); curl(); x.restore(); x.save(); x.translate(8.6 * u, 8.6 * u); x.rotate(Math.PI / 4); for (let i = 0; i < 5; i++) leaf(x, 0, 0, (i - 2) * .56, (i === 2 ? 9.4 : 7) * u, .3); x.restore(); x.save(); x.translate(4.6 * u, 4.6 * u); x.beginPath(); disc(x, 0, 0, 2.3 * u); x.fill(); cut(x, () => disc(x, 0, 0, 1.2 * u)); x.beginPath(); disc(x, 0, 0, .6 * u); x.fill(); x.restore();
}
function run(x, w, h, at, step, f) {  // Something repeated along the four sides, a whole number of times
  const W = w - 2 * at, H = h - 2 * at, nx = Math.max(2, 2 * Math.round(W / step / 2)), ny = Math.max(2, 2 * Math.round(H / step / 2)); for (const [a, b, t, l, n] of [[at, at, 0, W, nx], [w - at, at, Math.PI / 2, H, ny], [w - at, h - at, Math.PI, W, nx], [at, h - at, -Math.PI / 2, H, ny]]) { x.save(); x.translate(a, b); x.rotate(t); for (let i = 0; i < n; i++) f(i * l / n, l / n, i, n); x.restore(); }
}
export const FRAME = {
  none() {}, rule(x, w, h, u) { frame(x, u, w, h, 6, 1); frame(x, u, w, h, 8, .35); },
  corners(x, w, h, u) { frame(x, u, w, h, 6, .9); frame(x, u, w, h, 7.8, .32); corners(w, h, 9.4 * u, () => spray(x, u), x); },
  panel(x, w, h, u) {
    frame(x, u, w, h, 5.5, .9); frame(x, u, w, h, 7.2, .32); frame(x, u, w, h, 17, .32); frame(x, u, w, h, 18.7, .9); corners(w, h, 0, () => { x.lineWidth = .32 * u; line(x, [7.2 * u, 7.2 * u], [17 * u, 17 * u]); x.save(); x.translate(12.1 * u, 12.1 * u); cut(x, () => point(x, 4, 4 * u, 4 * u, 0)); x.beginPath(); point(x, 8, 2.9 * u, 1.3 * u); x.fill(); x.restore(); }, x);
    run(x, w, h, 12.1 * u, 9 * u, (a, l, i, n) => { if (i && i < n) { x.save(); x.translate(a, 0); x.beginPath(); point(x, 4, 1.7 * u, .62 * u); x.fill(); x.restore(); } if (i > 0 && i < n - 1) { x.beginPath(); disc(x, a + l / 2, 0, .5 * u); x.fill(); } }); corners(w, h, 20 * u, () => { for (const t of [.18, Math.PI / 4, Math.PI / 2 - .18]) leaf(x, 0, 0, t, (t > .7 && t < .9 ? 12 : 8.4) * u, .26); x.beginPath(); disc(x, 0, 0, 1.3 * u); x.fill(); }, x);
  },
  knot(x, w, h, u) {  // Two bands that pass over and under each other all the way round
    frame(x, u, w, h, 5, .8); frame(x, u, w, h, 16.6, .8); const at = 10.8 * u, r = 2.7 * u, band = (a, l, s, from, to) => { x.beginPath(); for (let k = from; k <= to + 1e-6; k += (to - from) / 20) { const px = a + l * k, py = s * r * Math.sin(k * Math.PI); x[k === from ? 'moveTo' : 'lineTo'](px, py); } };
    const strap = () => { x.lineCap = 'butt'; x.lineWidth = 2.1 * u; x.stroke(); x.save(); x.globalCompositeOperation = 'destination-out'; x.lineWidth = .9 * u; x.stroke(); x.restore(); }, clear = () => { x.save(); x.lineCap = 'butt'; x.globalCompositeOperation = 'destination-out'; x.lineWidth = 3 * u; x.stroke(); x.restore(); };
    run(x, w, h, at, 7.4 * u, (a, l, i) => { const s = i % 2 ? -1 : 1; band(a, l, -s, 0, 1); strap(); band(a, l, s, 0, 1); strap(); }); run(x, w, h, at, 7.4 * u, (a, l, i) => { if (!i) return; const s = i % 2 ? 1 : -1; band(a, l, s, -.26, .26); clear(); strap(); x.beginPath(); disc(x, a + l / 2, 0, .75 * u); x.fill(); });
    corners(w, h, at, () => { cut(x, () => x.rect(-4.6 * u, -4.6 * u, 9.2 * u, 9.2 * u)); x.lineWidth = .7 * u; x.strokeRect(-3.8 * u, -3.8 * u, 7.6 * u, 7.6 * u); x.beginPath(); point(x, 4, 3 * u, 1 * u); x.fill(); }, x);
  },
  vine(x, w, h, u) {
    frame(x, u, w, h, 5, .8); frame(x, u, w, h, 17.4, .32); const at = 11.2 * u; run(x, w, h, at, 9.5 * u, (a, l, i, n) => { if (!i || i === n - 1) return; const s = i % 2 ? 1 : -1; x.lineWidth = .55 * u; x.lineCap = 'round'; x.beginPath(); x.moveTo(a, 0); x.quadraticCurveTo(a + l / 2, s * 4.4 * u, a + l, 0); x.stroke(); leaf(x, a + l * .5, s * 2.2 * u, -s * .95, 5.2 * u, .4); leaf(x, a + l * .42, s * 2 * u, s * 2.3, 3 * u, .4); x.beginPath(); disc(x, a + l * .84, s * 2.9 * u, .62 * u); disc(x, a + l * .93, s * 3.8 * u, .5 * u); x.fill(); });
    corners(w, h, at, () => { for (let i = 0; i < 6; i++) leaf(x, 0, 0, i * TAU / 6 + .26, 4.7 * u, .36); cut(x, () => disc(x, 0, 0, 1.5 * u)); x.beginPath(); disc(x, 0, 0, .95 * u); x.fill(); }, x);
  },
  stars(x, w, h, u) {
    FRAME.rule(x, w, h, u); const nx = 6, ny = Math.round(nx * (h - 24 * u) / (w - 24 * u)), dx = (w - 26 * u) / (nx - 1), dy = (h - 26 * u) / (ny - 1); for (let j = 0; j < ny; j++) for (let i = 0; i < nx - (j % 2); i++) { x.save(); x.translate(13 * u + (i + (j % 2) / 2) * dx, 13 * u + j * dy); x.beginPath(); if ((i + j) % 2) disc(x, 0, 0, .6 * u); else point(x, 6, 2 * u, .8 * u); x.fill(); x.restore(); }
  },
  rays(x, w, h, u) {
    FRAME.rule(x, w, h, u); x.save(); x.beginPath(); x.rect(10 * u, 10 * u, w - 20 * u, h - 20 * u); x.clip(); x.translate(w / 2, h / 2); for (let i = 0; i < 96; i++) { const a = i * TAU / 96; x.save(); x.rotate(a); if (i % 4) { x.lineWidth = (i % 2 ? .2 : .32) * u; line(x, [36 * u, 0], [(i % 2 ? 58 : 95) * u, 0]); } else { x.beginPath(); x.moveTo(35 * u, -.9 * u); x.lineTo(95 * u, 0); x.lineTo(35 * u, .9 * u); x.fill(); } x.restore(); } x.lineWidth = .6 * u; x.beginPath(); x.arc(0, 0, 33 * u, 0, TAU); x.stroke(); x.restore();
  }
};
const FACE = { capitals: '"Source Serif 4",Georgia,serif', italic: '"Source Serif 4",Georgia,serif', plain: '"Source Serif 4",Georgia,serif' };
function letters(x, text, kind, size, room, lines = 2) {  // Words about the middle, in one line or two, as large as fits. Gives the height they took.
  const say = kind === 'capitals' ? text.toLocaleUpperCase() : text, set = px => { x.font = `${kind === 'italic' ? 'italic 500' : 600} ${px}px ${FACE[kind]}`; try { x.letterSpacing = kind === 'capitals' ? px * .06 + 'px' : '0px'; } catch (e) {} }; x.textAlign = 'center'; x.textBaseline = 'middle'; let rows = [say], best = 0;
  const parts = say.split(' '), ways = [[say]]; if (lines > 1) for (let i = 1; i < parts.length; i++) ways.push([parts.slice(0, i).join(' '), parts.slice(i).join(' ')]); for (const way of ways) { set(size); const wide = Math.max(...way.map(s => x.measureText(s).width)), px = Math.min(size, size * room / wide); if (px > best + .5) { best = px; rows = way; } }
  set(best); const step = best * 1.16; rows.forEach((s, i) => x.fillText(s, 0, (i - (rows.length - 1) / 2) * step)); return rows.length * step;
}

/* ---------- One board: which = front or back ---------- */
export const words = c => ({ title: c.title ?? null, by: c.by });
function tooling(c, which, w, h, title, art) {  // White where a tool has pressed
  const k = canvas(w, h), x = k.getContext('2d'), u = w / 100; x.fillStyle = x.strokeStyle = '#fff'; (FRAME[c.frame] || FRAME.none)(x, w, h, u); const inner = c.frame === 'panel' ? 24 : c.frame === 'knot' ? 18 : c.frame === 'vine' ? 19 : 11, open = c.frame === 'stars' || c.frame === 'rays';
  const clearing = (cy, rx, ry) => { if (!open) return; x.save(); x.translate(w / 2, cy); cut(x, () => x.rect(-rx, -ry, 2 * rx, 2 * ry)); x.restore(); };
  if (which === 'back') { clearing(h / 2, 15 * u, 15 * u); x.save(); x.translate(w / 2, h / 2); x.scale(11 * u, 11 * u); x.beginPath(); point(x, 8, 1, .42); x.fill(); cut(x, () => disc(x, 0, 0, .22)); x.restore(); return { mask: k }; }
  const has = c.emblem !== 'none' && !(c.emblem === 'own' && !art), room = w - 2 * (inner + 5) * u, mid = h / 2, rays = c.frame === 'rays', spray_ = c.frame === 'corners', r = (rays ? 26 : spray_ ? 21 : 23) * u, ty = rays ? h * .165 : !has ? h * .44 : h * (spray_ ? .315 : .232), ey = rays ? mid : title ? h * (spray_ ? .612 : .555) : mid; let panel = null;
  if (has) { if (!rays) clearing(ey, 31 * u, 31 * u); if (c.emblem !== 'own') { x.save(); x.translate(w / 2, ey); x.scale(r, r); EMBLEM[c.emblem](x); x.restore(); }
    else { const box = c.print === 'inlaid' ? { w: Math.min(room, 50 * u), h: 0 } : { w: 2 * r * 1.1, h: 0 }; box.h = box.w * Math.min(1.3, art.height / art.width); if (box.h / box.w < art.height / art.width) box.w = box.h * art.width / art.height; const a = w / 2 - box.w / 2, b = ey - box.h / 2; panel = { a, b, ...box }; if (c.print === 'inlaid') { x.lineWidth = .9 * u; x.strokeRect(a - 1.4 * u, b - 1.4 * u, box.w + 2.8 * u, box.h + 2.8 * u); x.lineWidth = .3 * u; x.strokeRect(a - 2.8 * u, b - 2.8 * u, box.w + 5.6 * u, box.h + 5.6 * u); cut(x, () => x.rect(a, b, box.w, box.h)); }
      else { const d = canvas(Math.max(1, Math.round(box.w)), Math.max(1, Math.round(box.h))), y = d.getContext('2d'); y.drawImage(art, 0, 0, d.width, d.height); const p = y.getImageData(0, 0, d.width, d.height), q = p.data; for (let i = 0; i < q.length; i += 4) { q[i + 3] = q[i + 3] * Math.min(1, 1.25 * (1 - (q[i] * .3 + q[i + 1] * .59 + q[i + 2] * .11) / 255) + .12); q[i] = q[i + 1] = q[i + 2] = 255; } y.putImageData(p, 0, 0); x.drawImage(d, a, b); } } }
  if (title) { x.save(); x.translate(w / 2, ty); clearingAt(x, open, room, u, () => letters(x, title, c.letters, (rays ? 9 : has ? 13 : 16) * u, room, rays ? 1 : 2), rays ? 7 : 15); x.restore(); }
  if (c.by) { x.save(); x.translate(w / 2, h * (has || rays ? .845 : .68)); clearingAt(x, open, room, u, () => letters(x, c.by, c.letters, 5.6 * u, room, 1), 5); x.restore(); }
  if (title && !has && !rays) { x.save(); x.translate(w / 2, h * .575); x.beginPath(); point(x, 4, 2.6 * u, .9 * u); x.fill(); x.fillRect(-14 * u, -.16 * u, 10 * u, .32 * u); x.fillRect(4 * u, -.16 * u, 10 * u, .32 * u); x.restore(); }
  return { mask: k, panel };
}
function clearingAt(x, open, room, u, f, high = 15) { if (open) cut(x, () => x.rect(-room / 2 - 2 * u, -high * u, room + 4 * u, 2 * high * u)); f(); }
function backbone(c, w, h, title) {  // The spine: a small tool in every panel, and the title in the second
  const k = canvas(w, h), x = k.getContext('2d'), u = h / 100; x.fillStyle = x.strokeStyle = '#fff'; const n = { none: 0, three: 3, four: 4, five: 5 }[c.spine], at = bands(c.spine), cells = [0, ...at, 1].slice(0, -1).map((a, i) => [a, [0, ...at, 1][i + 1]]), into = [.25 * w, .75 * w];
  for (const b of at) for (const s of [-1, 1]) x.fillRect(0, (b + s * .017) * h - .12 * u, w, .24 * u); for (const y of [.018, .982]) x.fillRect(0, y * h - .2 * u, w, .4 * u);
  cells.forEach(([a, b], i) => { const cy = (a + b) / 2 * h, room = (b - a) * h; x.save(); x.translate(w / 2, cy); if (title && (n ? i === 1 : true)) { const wide = into[1] - into[0]; if (n && title.length < 13 || !n && false) letters(x, title, c.letters, 3 * u, wide * 1.02); else { x.rotate(Math.PI / 2); letters(x, title, c.letters, n ? 3 * u : 5 * u, room * (n ? .82 : .7), n ? 2 : 1); } } else if (c.frame !== 'none') { x.beginPath(); point(x, 8, 2.9 * u, 1.2 * u); x.fill(); cut(x, () => disc(x, 0, 0, .65 * u)); } x.restore(); }); return { mask: k };
}
export const bands = kind => { const n = { none: 0, three: 3, four: 4, five: 5 }[kind]; return Array.from({ length: n }, (_, i) => .5 + (i - (n - 1) / 2) * .8 / Math.max(4, n + .6) * (n === 3 ? 1.05 : 1)); };

/* ---------- The hide: how high each point lies, 0 to 1, as numbers ---------- */
function* noise(w, h, size, roll) {  // Soft hills of about this size, that do not repeat
  const a = Math.ceil(w / size) + 2, b = Math.ceil(h / size) + 2, g = Float32Array.from({ length: a * b }, roll), out = new Float32Array(w * h); for (let y = 0; y < h; y++) { if (y % 24 === 0) yield; const v = y / size, j = v | 0, q = v - j, t = q * q * (3 - 2 * q); for (let x = 0; x < w; x++) { const s = x / size, i = s | 0, p = s - i, r = p * p * (3 - 2 * p), k = j * a + i; out[y * w + x] = (g[k] * (1 - r) + g[k + 1] * r) * (1 - t) + (g[k + a] * (1 - r) + g[k + a + 1] * r) * t; } } return out;
}
function* pebbles(w, h, size, roll) {  // The grain of leather: small cells with a groove between them
  const a = Math.ceil(w / size) + 3, b = Math.ceil(h / size) + 3, px = new Float32Array(a * b), py = new Float32Array(a * b), out = new Float32Array(w * h); for (let i = 0; i < a * b; i++) { px[i] = (i % a - 1 + roll()) * size; py[i] = ((i / a | 0) - 1 + roll()) * size; }
  for (let y = 0; y < h; y++) { if (y % 12 === 0) yield; const j = (y / size | 0) + 1; for (let x = 0; x < w; x++) { const i = (x / size | 0) + 1; let d1 = 1e9, d2 = 1e9; for (let v = j - 1; v <= j + 1; v++) for (let s = i - 1; s <= i + 1; s++) { const k = v * a + s, dx = px[k] - x, dy = py[k] - y, d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } out[y * w + x] = Math.min(1, (Math.sqrt(d2) - Math.sqrt(d1)) / size * 1.7); } } return out;
}
const SKIN = {  // [height, tone]: tone makes a point lighter or darker, about 1. k is one hundredth of the board's width
  *calf(w, h, k, roll) { const a = yield* pebbles(w, h, 1.0 * k, roll), b = yield* noise(w, h, 14 * k, roll), c = yield* noise(w, h, 2.6 * k, roll); return [i => .5 + .16 * a[i] + .1 * c[i], i => .8 + .28 * b[i] + .1 * c[i]]; },
  *goat(w, h, k, roll) { const a = yield* pebbles(w, h, 1.9 * k, roll), b = yield* noise(w, h, 12 * k, roll); return [i => .3 + .55 * Math.sqrt(a[i]), i => .74 + .22 * b[i] + .16 * a[i]]; },
  *vellum(w, h, k, roll) { const a = yield* noise(w, h, 9 * k, roll), b = yield* noise(w, h, 1.3 * k, roll), c = yield* noise(w, h, 30 * k, roll); return [i => .5 + .05 * b[i] + .1 * a[i], i => .8 + .16 * a[i] + .1 * c[i]]; },
  *linen(w, h, k, roll) { const a = yield* noise(w, h, 8 * k, roll), n = Math.max(3, Math.round(k * .72)), wide = yield* noise(w, h, 18 * k, roll); return [i => { const x = i % w, y = i / w | 0, over = (x / n | 0) + (y / n | 0) & 1; return .3 + .5 * (over ? Math.sin((x % n + .5) / n * Math.PI) : Math.sin((y % n + .5) / n * Math.PI)) * (.6 + .5 * a[i]); }, i => { const x = i % w, y = i / w | 0, over = (x / n | 0) + (y / n | 0) & 1; return (over ? .98 : .82) * (.84 + .2 * a[i] + .1 * wide[i]); }]; },
  *velvet(w, h, k, roll) { const a = yield* noise(w, h, 7 * k, roll), b = yield* noise(w, h, .5 * k + 1, roll), c = yield* noise(w, h, 22 * k, roll); return [i => .5 + .12 * b[i] + .1 * a[i], i => .55 + .42 * a[i] * c[i] + .28 * b[i]]; },
  *wood(w, h, k, roll) { const a = yield* noise(w, h, 16 * k, roll), b = yield* noise(w, h, 5 * k, roll), fine = Float32Array.from({ length: w + 64 }, roll); return [i => { const x = i % w, s = x / k + a[i] * 7 + b[i] * .8, g = Math.abs((s * .55) % 1 - .5) * 2; return .5 + .16 * g + .1 * fine[x + (a[i] * 40 | 0)]; }, i => { const x = i % w, s = x / k + a[i] * 7 + b[i] * .8, g = Math.abs((s * .55) % 1 - .5) * 2; return .68 + .34 * g + .16 * fine[x + (a[i] * 40 | 0)]; }]; }
};
const skins = new Map(); function* skin(hide, which, w, h, k, roll) { const id = [hide, which, w, h].join(); if (!skins.has(id)) { if (skins.size > 8) skins.delete(skins.keys().next().value); skins.set(id, yield* SKIN[hide](w, h, k, roll)); } return skins.get(id); }  // The hide stays the same while its color or its tools change
const GLOSS = { calf: .46, goat: .5, vellum: .4, linen: .92, velvet: .96, wood: .48 };

// What a picture of one side needs. color: its colors. relief: which way every point looks. shine: how rough it is (green) and whether it is metal (blue).
function* making(c, which, w, h, title = '', art = null) {
  const { mask, panel } = which === 'spine' ? backbone(c, w, h, title) : tooling(c, which, w, h, title, art), roll = chance({ front: 7331, back: 1913, spine: 577 }[which]), k = which === 'spine' ? h / 139 : w / 100, m = mask.getContext('2d').getImageData(0, 0, w, h).data, [high, tone] = yield* skin(c.hide, which, w, h, k, roll), n = w * h, H = new Float32Array(n), tint = COLOR[c.color], metal = METAL[c.metal], worn = { new: 0, handled: .5, old: 1 }[c.wear], patch = worn ? yield* noise(w, h, 11 * k, roll) : null, fine = worn ? yield* noise(w, h, 1.5 * k, roll) : null, color = canvas(w, h), shine = canvas(w, h), relief = canvas(w, h);
  const cx = color.getContext('2d'), sx = shine.getContext('2d'), rx = relief.getContext('2d'), C = cx.createImageData(w, h), S = sx.createImageData(w, h), R = rx.createImageData(w, h), pale = c.color === 'ivory' || c.hide === 'vellum'; let base = tint; if (c.hide === 'vellum') base = tint.map((v, i) => v * .55 + [206, 190, 156][i] * .45); if (c.hide === 'wood') base = tint.map((v, i) => v * .72 + [120, 74, 40][i] * .28);
  let pic = null; if (panel && c.print === 'inlaid') { const d = canvas(w, h), y = d.getContext('2d'); y.fillStyle = '#e6d9ba'; y.fillRect(panel.a, panel.b, panel.w, panel.h); y.drawImage(art, panel.a, panel.b, panel.w, panel.h); pic = y.getImageData(0, 0, w, h).data; }
  for (let i = 0; i < n; i++) {
    if (i % (w * 12) === 0) yield; const x = i % w, y = i / w | 0, t = m[i * 4 + 3] / 255, grain = high(i), j = i * 4; let v = tone(i), gone = 0, gloss = GLOSS[c.hide], bare = 0;
    if (worn) { const e = Math.min(x, w - 1 - x, y, h - 1 - y) / k, rub = Math.max(0, 1 - e / (2.2 + 3.4 * patch[i])) * (.4 + .6 * fine[i]), scuff = Math.max(0, patch[i] - .62) * 2.6 * (.3 + .7 * fine[i]); bare = Math.min(1, worn * (rub * 1.15 + scuff * .5)); gone = Math.min(1, worn * Math.max(0, (.62 * patch[i] + .55 * fine[i] - .52) * 2.1 + rub * .8)); v *= 1 - .12 * worn * (1 - patch[i]); gloss += .1 * worn * (fine[i] - .3); }
    const inlay = pic && pic[j + 3] > 0, has = metal ? t * (1 - gone) : 0; let r = base[0] * v, g = base[1] * v, b = base[2] * v; if (bare) { const q = pale ? [142, 116, 80] : [Math.min(255, base[0] * 1.5 + 44), Math.min(255, base[1] * 1.5 + 32), Math.min(255, base[2] * 1.45 + 22)]; r += (q[0] - r) * bare * .7; g += (q[1] - g) * bare * .7; b += (q[2] - b) * bare * .7; gloss += .16 * bare; }
    if (t) { const d = 1 - (metal ? .45 : .5) * t; r *= d; g *= d; b *= d; } if (has) { r += (metal[0] - r) * has; g += (metal[1] - g) * has; b += (metal[2] - b) * has; gloss += (.27 + .1 * grain - gloss) * has; } else if (t) gloss += (.36 - gloss) * t * .7; if (inlay) { const a = .93 + .07 * grain; r = pic[j] * a; g = pic[j + 1] * a; b = pic[j + 2] * a; gloss = .7; }
    C.data[j] = r; C.data[j + 1] = g; C.data[j + 2] = b; C.data[j + 3] = 255; S.data[j] = 255; S.data[j + 1] = gloss * 255; S.data[j + 2] = has > .05 ? has * 255 : 0; S.data[j + 3] = 255; H[i] = grain * (inlay ? .06 : 1 - .8 * t) * (c.hide === 'goat' ? 1.1 : c.hide === 'linen' ? 1 : .85) - t * 1.5 - (inlay ? .5 : 0);
  }
  const joint = which === 'spine' ? null : (which === 'front' ? x => x : x => w - 1 - x);  // The groove along which a board opens
  if (joint) for (let i = 0; i < n; i++) { const e = (joint(i % w) / k - 3.4) / 1.5; if (e > -3 && e < 3) H[i] -= 5.2 * Math.exp(-e * e); }
  const deep = .62 * k / 10.24 * 2.4; for (let y = 0; y < h; y++) { if (y % 24 === 0) yield; for (let x = 0; x < w; x++) { const i = y * w + x, j = i * 4, dx = (H[y * w + Math.min(w - 1, x + 1)] - H[y * w + Math.max(0, x - 1)]) * deep, dy = (H[Math.min(h - 1, y + 1) * w + x] - H[Math.max(0, y - 1) * w + x]) * deep, l = 1 / Math.sqrt(dx * dx + dy * dy + 1); R.data[j] = (-dx * l * .5 + .5) * 255; R.data[j + 1] = (dy * l * .5 + .5) * 255; R.data[j + 2] = (l * .5 + .5) * 255; R.data[j + 3] = 255; } }
  cx.putImageData(C, 0, 0); sx.putImageData(S, 0, 0); rx.putImageData(R, 0, 0); return { color, shine, relief };
}

// At once, or in small pieces with room between them, so that the page never stops while a book is made. The second gives null when it is no longer wanted.
export function plates(...a) { const g = making(...a); for (;;) { const r = g.next(); if (r.done) return r.value; } }
export async function gently(wanted, ...a) { const g = making(...a); for (;;) { const end = performance.now() + 9; while (performance.now() < end) { const r = g.next(); if (r.done) return r.value; } await new Promise(go => setTimeout(go)); if (!wanted()) return null; } }

// The cover as a flat picture, lit from the upper left. For the page of My Grimoire, for swatches, and for devices without 3D.
export function picture(c, w, h, title, art) {
  const p = plates(c, 'front', w, h, title, art), get = k => k.getContext('2d').getImageData(0, 0, w, h).data, C = get(p.color), S = get(p.shine), R = get(p.relief), out = canvas(w, h), x = out.getContext('2d'), O = x.createImageData(w, h), L = [-.46, .56, .69], F = [-.24, .3, .92];
  for (let i = 0; i < w * h; i++) { const j = i * 4, a = R[j] / 127.5 - 1, b = R[j + 1] / 127.5 - 1, z = R[j + 2] / 127.5 - 1, lit = Math.max(0, a * L[0] + b * L[1] + z * L[2]), half = Math.max(0, a * F[0] + b * F[1] + z * F[2]), rough = S[j + 1] / 255, metal = S[j + 2] / 255, fall = 1.12 - .34 * ((i % w) / w * .5 + (i / w | 0) / h * .5), hot = Math.pow(half, 6 + 90 * (1 - rough) ** 2) * (metal ? 1 : .3 * (1 - rough)), k = (.42 + 1.02 * lit) * fall * (metal ? .62 + .5 * hot : 1); for (let q = 0; q < 3; q++) O.data[j + q] = C[j + q] * k * 1.22 + hot * fall * (metal ? C[j + q] * .55 : 34); O.data[j + 3] = 255; }
  x.putImageData(O, 0, 0);
  const u = w / 100; if (c.corners !== 'none') { const g = x.createLinearGradient(0, 0, w, h), m = METAL[c.fittings]; [[0, 1.05], [.12, .72], [.2, .98], [.5, .8], [.8, .62], [.9, .92], [1, .6]].forEach(([a, b]) => g.addColorStop(a, `rgb(${m.map(v => Math.min(255, v * b)).join()})`)); corners(w, h, 0, () => { x.shadowColor = '#000a'; x.shadowBlur = 2 * u; x.fillStyle = g; x.fill(corner(c.corners, u * .86)); x.shadowColor = '#0000'; x.lineWidth = .35 * u; x.strokeStyle = '#0007'; x.stroke(corner(c.corners, u * .78)); x.lineWidth = .25 * u; x.strokeStyle = '#fff5'; x.stroke(corner(c.corners, u * .86)); x.fillStyle = '#0006'; x.beginPath(); disc(x, 4.6 * u, 4.6 * u, .95 * u); x.fill(); x.fillStyle = '#fff6'; x.beginPath(); disc(x, 4.35 * u, 4.35 * u, .5 * u); x.fill(); }, x); }
  return out;
}
// The outline of a metal corner, from the corner itself, for the flat picture and the book alike. u: its scale.
export function corner(kind, u, P = Path2D) {
  const p = new P(), m = (a, b) => p.moveTo(a * u, b * u), l = (a, b) => p.lineTo(a * u, b * u), q = (a, b, c, d) => p.quadraticCurveTo(a * u, b * u, c * u, d * u); m(0, 0);
  if (kind === 'scroll') { l(23, 0); q(21.5, 4.6, 17, 4.4); q(18.6, 9.4, 12.4, 9.2); q(13.4, 13.4, 9.2, 12.4); q(9.4, 18.6, 4.4, 17); q(4.6, 21.5, 0, 23); } else if (kind === 'pierced') { l(20, 0); q(17, 8, 10.6, 10.6); q(8, 17, 0, 20); } else l(17, 0), l(0, 17);
  p.closePath(); return p;
}
