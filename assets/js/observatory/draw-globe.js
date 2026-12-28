// Draws the Celestial Globe on a canvas: a ball in a stand with two rings, seen from outside, or the same stars from its middle. globe.js says where things stand.
import { mul, rad } from './frames.js';
import { stand, eye, outside, inside, at, sun, SHOWS, TWELVE } from './globe.js';

// Each globe has the look of its stuff: [light side, middle, dark side] of the ball, then figures, stars, circles, names, the sun's path, the sun
const SKINS = {
  night: { ball: ['#2c3a5c', '#141d35', '#060a14'], line: '#8fa3c8', star: '#fff6e2', ring: '#6f7f9f', name: '#e2d8c4', way: '#d9a653', sun: '#ffcf5a' },
  marble: { ball: ['#f0ebdf', '#bfb7a7', '#5d574c'], line: '#5a5142', star: '#3a3327', ring: '#8d8472', name: '#2e281e', way: '#8a4b20', sun: '#d9730f', halo: '#d8d1c2' },
  brass: { ball: ['#e8bd6c', '#a8772f', '#3b260b'], line: '#4c2f0c', star: '#fbf8ef', ring: '#7a5320', name: '#1d1002', way: '#6d1f10', sun: '#fff0a8', halo: '#c9964a' },
  gold: { ball: ['#3d3021', '#241c13', '#0f0b07'], line: '#b7935a', star: '#fff1d0', ring: '#e0b45f', name: '#f0dfba', way: '#ffd98a', sun: '#ffdf6e' },
  paper: { ball: ['#f1e2bb', '#cdb27c', '#5e4a26'], line: '#75543a', star: '#22160c', ring: '#96794c', name: '#2f1e0f', way: '#7a5a16', sun: '#e58a12', south: '#a3200f', halo: '#dcc694' },
  bronze: { ball: ['#8c8a63', '#4d4c34', '#17170f'], line: '#c2bb8c', star: '#fff7da', ring: '#8b8762', name: '#f4eccb', way: '#e2b45c', sun: '#ffd768' },
};
const METAL = ['#e2be7c', '#a5824c', '#4a3718'], step = 4, FULL = Array.from({ length: 360 / step + 1 }, (_, i) => i * step);

export class Globe {
  constructor(canvas, data, lang) { Object.assign(this, { canvas, data, lang, pen: canvas.getContext('2d') }); }
  size() { const w = this.canvas.clientWidth, h = this.canvas.clientHeight, k = Math.min(devicePixelRatio || 1, 2); if (this.canvas.width !== Math.round(w * k) || this.canvas.height !== Math.round(h * k)) { this.canvas.width = Math.round(w * k); this.canvas.height = Math.round(h * k); } this.w = w; this.h = h; this.k = k; return w && h; }
  // Where a direction on the stand lands on the screen. far: how many globe radii from the middle
  see(v, far = 1) {
    if (this.within) { const p = inside(v, this.e); return p && [this.cx + p[0] * this.R, this.cy - p[1] * this.R, p[2]]; }
    const p = outside(v, this.e); return [this.cx + p[0] * this.R * far, this.cy - p[1] * this.R * far, p[2]];
  }
  onBall(ra, dec) { return mul(this.turn, at(ra, dec)); }
  draw(s, look, picked) {
    if (!this.size()) return; const g = this.pen, { w, h, k } = this, small = Math.min(w, h) < 420; g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, h); g.lineJoin = 'round'; g.lineCap = 'round';
    this.within = s.side === 'in'; this.e = eye(s.az, s.up); this.turn = stand(s); this.skin = SKINS[look.skin]; this.small = small; this.took = []; this.cx = w / 2; this.cy = this.within ? h / 2 : h * .455;
    this.R = this.within ? Math.min(w, h) / 2 / Math.tan(100 / s.zoom / 4 * rad) : Math.min(w * .37, h * .4) * s.zoom;
    const { set, m } = this.data.of(s.year); this.stars = set; this.mags = m; this.shows = SHOWS[look.figures]; this.rings = s.rings && !this.within;
    if (this.within) this.sky(s, look, picked); else this.object(s, look, picked);
  }
  // ---- from outside
  object(s, look, picked) {
    const g = this.pen, { R, cx, cy, skin } = this;
    this.stage(false); this.meridian(false); this.band(false);
    if (this.rings) { this.circles(false); this.earth(); this.circles(true); }
    else {
      const b = g.createRadialGradient(cx - R * .42, cy - R * .5, R * .05, cx - R * .12, cy - R * .15, R * 1.16); skin.ball.forEach((c, i) => b.addColorStop([0, .5, 1][i], c)); g.fillStyle = b; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill(); this.below();
      this.circles(true); this.figures(look); this.dots(look, s);
    }
    this.sunAt(s);
    if (!this.rings) this.names(picked); this.meridian(true); this.band(true); if (s.up > -10) this.stage(true); this.points(); this.mark(picked);
  }
  below() {  // the part of the ball under the horizon, dimmed: it is there, but nobody at this place sees it
    const g = this.pen, { R, cx, cy } = this, tilt = this.e.f[2]; g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip(); g.beginPath();
    g.ellipse(cx, cy, R, R * Math.abs(tilt), 0, 0, Math.PI, tilt < 0); g.lineTo(cx - R * 1.1, cy + R * 1.1); g.lineTo(cx + R * 1.1, cy + R * 1.1); g.closePath(); g.fillStyle = this.e.f[2] < 0 ? '#0002' : '#0005'; g.fill(); g.restore();
  }
  metal(width, front) { const g = this.pen, { R, cx } = this, b = g.createLinearGradient(cx - R * 1.2, 0, cx + R * 1.2, 0); b.addColorStop(0, METAL[2]); b.addColorStop(.3, METAL[0]); b.addColorStop(.6, METAL[1]); b.addColorStop(1, METAL[2]); g.strokeStyle = g.fillStyle = b; g.lineWidth = width; g.globalAlpha = front ? 1 : .62; }
  arc(points, far, front) { const g = this.pen; g.beginPath(); let on = false, was = null; for (const v of points) { const p = this.see(v, far), here = p[2] >= -.001 === front; if (here && !on) g.moveTo(...(was || p)); if (here || on) g.lineTo(p[0], p[1]); on = here; was = [p[0], p[1]]; } }
  meridian(front) { const ring = FULL.map(a => [0, Math.cos(a * rad), Math.sin(a * rad)]), g = this.pen; g.save(); this.metal(this.R * .05, front); g.lineCap = 'butt'; this.arc(ring, 1.055, front); g.stroke(); g.strokeStyle = '#1b1307'; g.globalAlpha = .55; g.lineWidth = 1; this.arc(ring, 1.055, front); g.stroke(); g.restore(); }
  band(front) {  // the flat ring of the horizon, as two halves, so that the ball stands in it
    const g = this.pen, side = [], n = 45, a0 = Math.atan2(this.e.f[1], this.e.f[0]) + (front ? 0 : Math.PI); for (let i = 0; i <= n; i++) { const a = a0 + (i / n - .5) * Math.PI; side.push([Math.cos(a), Math.sin(a), 0]); }
    const outer = side.map(v => this.see(v, 1.24)), inner = side.map(v => this.see(v, 1.085)).reverse(); g.save(); this.metal(1, front); g.beginPath(); [...outer, ...inner].forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill(); g.strokeStyle = '#f0d9a6'; g.globalAlpha = front ? .75 : .35; g.lineWidth = 1; g.stroke();
    if (Math.abs(this.e.f[2]) > .12) { g.strokeStyle = '#1b1307'; g.globalAlpha = .6; for (let a = 0; a < 360; a += 10) { const v = [Math.sin(a * rad), Math.cos(a * rad), 0]; const p = this.see(v, a % 30 ? 1.2 : 1.16), q = this.see(v, 1.235); if ((p[2] >= 0) === front) { g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); } } } g.restore();
  }
  stage(front) {  // four legs and a foot
    const g = this.pen, foot = (a, r, z) => [Math.cos(a) * r, Math.sin(a) * r, z], shot = v => { const p = outside(v, this.e); return [this.cx + p[0] * this.R, this.cy - p[1] * this.R, p[2]]; }; g.save(); this.metal(this.R * .042, front);
    if (!front) { g.lineWidth = this.R * .05; g.beginPath(); for (let i = 0; i <= 60; i++) { const p = shot(foot(i * 6 * rad, .6, -1.2)); if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); } g.stroke(); this.metal(this.R * .042, front); }
    for (let i = 0; i < 4; i++) { const a = (45 + i * 90) * rad, near = Math.cos(a) * this.e.f[0] + Math.sin(a) * this.e.f[1] >= 0; if (near !== front) continue; const p = [foot(a, 1.16, 0), foot(a, 1.2, -.7), foot(a, .95, -1.02), foot(a, .6, -1.2)].map(shot); g.beginPath(); g.moveTo(p[0][0], p[0][1]); g.bezierCurveTo(p[1][0], p[1][1], p[2][0], p[2][1], p[3][0], p[3][1]); g.stroke(); } g.restore();
  }
  points() {  // the compass on the ring
    const g = this.pen, names = this.lang === 'es' ? ['N', 'E', 'S', 'O'] : ['N', 'E', 'S', 'W'], px = this.small ? 13 : 16; g.font = `600 ${px}px Inter,system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    names.forEach((t, i) => { const p = this.see([Math.sin(i * 90 * rad), Math.cos(i * 90 * rad), 0], 1.35); if (p[2] < 0 && !this.rings && Math.hypot(p[0] - this.cx, p[1] - this.cy) < this.R * 1.12) return; g.lineWidth = 4; g.strokeStyle = '#08090d'; g.globalAlpha = p[2] < -.05 ? .6 : 1; g.strokeText(t, p[0], p[1]); g.fillStyle = '#f0c98a'; g.fillText(t, p[0], p[1]); }); g.globalAlpha = 1;
  }
  earth() { const g = this.pen, { R, cx, cy } = this, r = R * .13, b = g.createRadialGradient(cx - r * .4, cy - r * .5, r * .1, cx, cy, r); b.addColorStop(0, '#8fc0d8'); b.addColorStop(.6, '#3f7391'); b.addColorStop(1, '#152f3d'); g.fillStyle = b; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); }
  // ---- what is written on the ball, seen from either side
  shown(p) { return p && (this.within || p[2] > 0); }
  trace(points, front = true) { const g = this.pen; g.beginPath(); let was = null; for (const v of points) { const p = this.see(v), ok = p && (this.within || (p[2] >= 0) === front) && (!was || !this.within || Math.hypot(p[0] - was[0], p[1] - was[1]) < this.w); if (ok && was) g.lineTo(p[0], p[1]); else if (p && (this.within || (p[2] >= 0) === front)) g.moveTo(p[0], p[1]); was = p && (this.within || (p[2] >= 0) === front) ? p : null; } g.stroke(); }
  circles(front) {
    const g = this.pen, { skin, rings } = this, thick = rings ? this.R * .02 : 1, C = Math.cos(23.44 * rad), S = Math.sin(23.44 * rad), way = a => mul(this.turn, [Math.cos(a), Math.sin(a) * C, Math.sin(a) * S]); g.save(); g.strokeStyle = skin.ring; g.globalAlpha = (front ? 1 : .42) * (rings ? 1 : .6); if (rings) g.lineCap = 'butt';
    for (const dec of [66.56, 23.44, -23.44, -66.56]) { g.lineWidth = thick * (rings ? .75 : 1); if (!rings) g.setLineDash([3, 5]); this.trace(FULL.map(a => this.onBall(a, dec)), front); } g.setLineDash([]);
    g.lineWidth = rings ? thick : 1.6; this.trace(FULL.map(a => this.onBall(a, 0)), front); g.lineWidth = thick; for (const ra of [0, 90]) this.trace(FULL.map(a => this.onBall(a > 90 && a < 270 ? ra + 180 : ra, a > 90 && a < 270 ? 180 - a : a >= 270 ? a - 360 : a)), front);
    g.strokeStyle = skin.way; g.globalAlpha = front ? .95 : .5; g.lineWidth = rings ? this.R * .05 : this.small ? 2.4 : 3.2; this.trace(FULL.map(a => way(a * rad)), front);
    g.lineWidth = 1.2; for (let a = 0; a < 360; a += 10) { const l = a % 30 ? .018 : .045, v = [Math.cos(a * rad), Math.sin(a * rad) * C, Math.sin(a * rad) * S], off = q => { const u = [v[0], v[1] - S * q, v[2] + C * q], n = Math.hypot(...u); return mul(this.turn, u.map(x => x / n)); }; this.trace([off(-l), off(l)], front); }  // the twelve signs, thirty degrees each
    g.restore();
  }
  figures(look) {
    const g = this.pen, { skin } = this; g.save(); g.lineWidth = this.small ? 1 : 1.35;
    for (const f of this.data.figs) { if (!this.shows(f.id)) continue; const fresh = look.figures === 'south' && TWELVE.includes(f.id); g.strokeStyle = fresh ? skin.south : skin.line; g.lineWidth = fresh ? 2.2 : this.small ? 1 : 1.35; g.globalAlpha = fresh ? 1 : .85; g.beginPath();
      for (let i = 0; i < f.pairs.length; i += 2) { const p = this.star(f.pairs[i]), q = this.star(f.pairs[i + 1]); if (this.shown(p) && this.shown(q) && Math.hypot(p[0] - q[0], p[1] - q[1]) < this.R) { g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); } } g.stroke(); } g.restore();
  }
  star(i) { return this.see(mul(this.turn, this.stars[i])); }
  dots(look) {
    if (!look.stars) return; const g = this.pen, k = this.within ? 1.15 : Math.max(.75, Math.min(1.5, this.R / 260)); g.fillStyle = this.skin.star;
    for (let i = 0; i < this.stars.length && this.mags[i] < look.stars; i++) { const p = this.star(i); if (!this.shown(p) || p[0] < -9 || p[1] < -9 || p[0] > this.w + 9 || p[1] > this.h + 9) continue; g.globalAlpha = this.within ? 1 : Math.min(1, .25 + p[2] * 1.6); g.beginPath(); g.arc(p[0], p[1], Math.max(.7, (3.9 - this.mags[i] * .68) * k), 0, 7); g.fill(); } g.globalAlpha = 1;
  }
  sunAt(s) { const o = sun(s.day), p = this.see(this.onBall(o.ra, o.dec)); this.sunSpot = p; if (!p || !this.rings && !this.shown(p)) return; const g = this.pen, r = Math.max(6, this.within ? 10 : this.R * .036); g.save(); if (this.rings && p[2] < 0) g.globalAlpha = .55; g.fillStyle = this.skin.sun; g.strokeStyle = '#1b1307'; g.lineWidth = 1.5; for (let i = 0; i < 12; i++) { const a = i * 30 * rad; g.beginPath(); g.moveTo(p[0] + Math.cos(a - .17) * r, p[1] + Math.sin(a - .17) * r); g.lineTo(p[0] + Math.cos(a) * r * 1.75, p[1] + Math.sin(a) * r * 1.75); g.lineTo(p[0] + Math.cos(a + .17) * r, p[1] + Math.sin(a + .17) * r); g.fill(); } g.beginPath(); g.arc(p[0], p[1], r, 0, 7); g.fill(); g.stroke(); g.restore(); }
  where(picked) { return picked && this.see(picked.type === 'star' ? mul(this.turn, this.stars[picked.i]) : mul(this.turn, this.data.middle(picked.id))); }
  mark(picked) { const p = this.where(picked); if (!p) return; const g = this.pen, there = this.shown(p); g.save(); g.lineWidth = 5; g.strokeStyle = '#0a0a0c'; if (!there) { g.setLineDash([4, 5]); g.globalAlpha = .75; } g.beginPath(); g.arc(p[0], p[1], 13, 0, 7); g.stroke(); g.lineWidth = 2.4; g.strokeStyle = '#ffd891'; g.stroke(); g.restore(); if (there && picked.type === 'star') this.word(picked.name, p[0], p[1] - 24, `600 ${this.small ? 13.5 : 15.5}px Inter,system-ui,sans-serif`, true); }
  word(text, x, y, font, must) { const g = this.pen; g.font = font; const w = g.measureText(text).width, h = 17, box = [x - w / 2 - 3, y - h / 2, w + 6, h]; if (!must && (x - w / 2 < 4 || x + w / 2 > this.w - 4 || y < 12 || y > this.h - 12 || this.took.some(t => box[0] < t[0] + t[2] && box[0] + box[2] > t[0] && box[1] < t[1] + t[3] && box[1] + h > t[1]))) return false; this.took.push(box); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = must ? 4 : 3; g.strokeStyle = must ? '#0a0a0c' : this.within ? '#070a12' : this.skin.halo || this.skin.ball[1]; g.fillStyle = must ? '#ffe3b0' : this.within ? '#e2d8c4' : this.skin.name; g.strokeText(text, x, y); g.fillText(text, x, y); return true; }
  names(picked) { const font = `italic ${this.small ? 13 : 15.5}px "Source Serif 4",Georgia,serif`; this.tags = []; for (const f of [...this.data.figs].sort((a, b) => b.pairs.length - a.pairs.length)) { if (!this.shows(f.id)) continue; const p = this.see(mul(this.turn, this.data.middle(f.id))); if (!p || !this.within && p[2] < .42) continue; const on = picked?.id === f.id; if (this.word(f.name, p[0], p[1], font, on)) this.tags.push([f.id, p[0], p[1]]); } }
  // ---- from the middle
  sky(s, look, picked) {
    const g = this.pen, { w, h, cx, cy, R } = this; g.fillStyle = '#070b16'; g.fillRect(0, 0, w, h); const was = this.skin; this.skin = { ...SKINS.night, south: '#ff8a70' }; this.circles(true); this.figures(look); this.dots({ stars: look.stars || 4.6 }); this.sunAt(s);
    // the ground: in this projection the horizon is a circle
    const z = [-this.e.right[2], this.e.top[2], this.e.f[2]], n = Math.abs(z[2]) < .002 ? .002 : z[2], x = cx + z[0] / n * R, y = cy - z[1] / n * R, r = R / Math.abs(n); g.beginPath(); if (n > 0) g.rect(0, 0, w, h); g.arc(x, y, r, 0, Math.PI * 2, n > 0); g.fillStyle = '#17120ccc'; g.fill(n > 0 ? 'evenodd' : 'nonzero'); g.strokeStyle = '#a5824c'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
    this.names(picked); this.mark(picked); const P = this.lang === 'es' ? ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'] : ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']; g.font = '600 16px Inter,system-ui,sans-serif'; g.textAlign = 'center'; P.forEach((t, i) => { const p = this.see([Math.sin(i * 45 * rad), Math.cos(i * 45 * rad), 0]); if (p) { g.lineWidth = 4; g.strokeStyle = '#08090d'; g.strokeText(t, p[0], p[1] + 16); g.fillStyle = '#f0c98a'; g.fillText(t, p[0], p[1] + 16); } }); this.skin = was;
  }
}
