// Draws the same sky with an ordinary canvas, for a device without a usable graphics card and for whoever turns 3D off. Fewer stars and no Milky Way; every place, date and name is the same.
import { rad, mul, unit, dot, cross } from './frames.js';
import { COLOR } from './bodies.js';
import { faintest } from './look.js';
import { tint, star } from './catalog.js';

const css = (c, a = 1) => `rgba(${c.map(v => Math.round(v * 255)).join()},${a})`, mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), clamp = v => Math.max(0, Math.min(1, v));
export class Paper {
  constructor(canvas) { this.canvas = canvas; this.g = canvas.getContext('2d'); this.sets = []; this.lines = new Map(); this.stats = { frames: 0 }; }
  addStars(set) { this.sets.push(set); }
  setLines(key, list, local) { this.lines.set(key, { list: list || [], local }); }
  size(w, h, px) { this.px = px; this.canvas.width = Math.round(w * px); this.canvas.height = Math.round(h * px); }
  draw(f) {
    const { look, sky, all, layers } = f, g = this.g, W = look.w, H = look.h, m = look.axes(), sun = f.seen(all.sun.at), alt = Math.asin(sun[2]) / rad, day = layers.air ? clamp((alt + 9) / 16) * f.cover : 0, dusk = layers.air ? Math.exp(-(((alt + 3.5) / 5.2) ** 2)) * f.cover : 0;
    g.setTransform(this.px, 0, 0, this.px, 0, 0); const top = mix([.012, .02, .045], [.17, .36, .62], day), low = mix(mix([.04, .055, .085], [.6, .74, .87], day), [.62, .36, .22], dusk * .55), y0 = look.project([Math.sin(look.az * rad), Math.cos(look.az * rad), 0], m)?.[1] ?? H * 1.4;
    const sheet = g.createLinearGradient(0, Math.min(0, y0 - H), 0, Math.max(y0, 1)); sheet.addColorStop(0, css(top)); sheet.addColorStop(1, css(low)); g.fillStyle = sheet; g.fillRect(0, 0, W, H);
    for (const [key, l] of this.lines) if (layers[key]) { const fade = key === 'figures' ? clamp((f.faint - .6) / 3) : 1; if (!fade) continue; g.lineWidth = 1; for (const [a, b, c] of l.list) { const see = v => look.project(l.local ? v : key === 'equator' ? mul(sky.local, v) : f.seen(v), m), p = see(a), q = see(b); if (!p || !q || Math.hypot(p[0] - q[0], p[1] - q[1]) > W) continue; g.strokeStyle = css(c.slice(0, 3), c[3] * fade); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); } }
    const faint = Math.min(5.6, f.faint - .6) + (f.faint > 3 ? faintest(look.fov) - 6.5 : 0), dot_ = (p, mag, c) => { const l = 10 ** (.4 * (faint - mag)), r = Math.min(5, .55 + .5 * l ** .24); g.fillStyle = css(c, clamp(.3 + (faint - mag) * .25)); g.beginPath(); g.arc(p[0], p[1], r, 0, 7); g.fill(); };
    for (const set of this.sets) for (let i = 0; i < set.n && set.mag[i] < faint; i++) { const v = f.seen(star(set, i, sky.tt)); if (layers.ground && v[2] < 0) continue; const p = look.project(v, m); if (p && p[0] > -5 && p[1] > -5 && p[0] < W + 5 && p[1] < H + 5) dot_(p, set.mag[i], tint(set.color[i])); }
    for (const b of Object.values(all).sort((x, y) => y.dist - x.dist)) {
      const v = f.seen(b.at), p = look.project(v, m); if (!p) continue; const r = b.size * look.scale;
      if (r < 3 && b.name !== 'sun' && b.name !== 'moon') { if (b.mag < faint + .5) dot_(p, b.mag - .5, COLOR[b.name]); continue; }
      const R = Math.max(r, 4.5); if (b.name === 'sun') { const h = g.createRadialGradient(p[0], p[1], R, p[0], p[1], R * 7); h.addColorStop(0, css([1, .93, .75], .5)); h.addColorStop(1, css([1, .9, .7], 0)); g.fillStyle = h; g.beginPath(); g.arc(p[0], p[1], R * 7, 0, 7); g.fill(); g.fillStyle = css(COLOR.sun); g.beginPath(); g.arc(p[0], p[1], R, 0, 7); g.fill(); continue; }
      // the lit part, turned toward the sun
      const right = unit(m.slice(0, 3).map((x, k) => x - v[k] * dot(m.slice(0, 3), v))), up = cross(v.map(x => -x), right), l = mul(sky.turn, b.toSun), a = Math.atan2(-dot(l, up), dot(l, right)), k = Math.cos(b.angle); g.save(); g.translate(p[0], p[1]); g.rotate(a); g.fillStyle = css(mix(top, [.1, .11, .13], .5)); g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill(); g.fillStyle = css(COLOR[b.name], b.name === 'moon' && f.moonDim < .5 ? .35 : 1); if (b.name === 'moon' && f.moonDim < .5) g.fillStyle = '#7a3420';
      g.beginPath(); g.arc(0, 0, R, -Math.PI / 2, Math.PI / 2); g.ellipse(0, 0, Math.abs(k) * R, R, 0, Math.PI / 2, -Math.PI / 2, k < 0); g.fill(); g.restore();
    }
    if (layers.ground) {  // everything below the horizon
      g.fillStyle = '#0d0f12'; g.strokeStyle = '#a5824c'; g.lineWidth = 2; const pts = []; for (let i = -90; i <= 90; i += 3) { const a = (look.az + i) * rad, p = look.project([Math.sin(a), Math.cos(a), 0], m); if (p) pts.push(p); }
      if (pts.length > 1) { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); const inside = look.alt < 0 && pts.length < 3; if (!inside) { g.lineTo(Math.max(W, pts.at(-1)[0]) + 50, H * 3 + Math.max(0, pts.at(-1)[1])); g.lineTo(Math.min(0, pts[0][0]) - 50, H * 3 + Math.max(0, pts[0][1])); g.closePath(); g.fill(); } g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); }
    }
    this.stats.frames++;
  }
  dispose() { this.sets = []; this.lines.clear(); }
}
