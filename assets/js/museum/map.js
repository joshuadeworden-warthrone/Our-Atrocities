// A map the camera can fly over. A view is [longitude, latitude, degrees of longitude across the frame]. Coastlines: Natural Earth, public domain.
import { clamp } from './timeline.js';

let world = null;
const coast = base => world ||= fetch(base + 'assets/museum/world.json').then(r => r.json()).then(d => d.rings.map(r => {
  const path = new Path2D(); let x = r[0], y = r[1], a = x, b = x, c = y, e = y; path.moveTo(x / 10, -y / 10);
  for (let i = 2; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; path.lineTo(x / 10, -y / 10); a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); e = Math.max(e, y); }
  path.closePath(); return { path, box: [a / 10, b / 10, c / 10, e / 10] };
})).catch(e => { world = null; throw e; });

export function map(shot, ctx) {
  const el = document.createElement('div'), canvas = document.createElement('canvas'); el.className = 'mu-map'; el.append(canvas);
  const g = canvas.getContext('2d'), marks = shot.marks.map(m => { const d = document.createElement('div'); d.className = 'mu-place is-' + (m.side || 'r') + (m.main ? ' is-main' : ''); d.innerHTML = '<i></i><span></span>'; d.lastChild.textContent = m.text[ctx.lang()]; el.append(d); return { m, d }; });
  let land = null, W = 1600, H = 900, D = 1, drawn = '';
  return {
    el, ready: coast(ctx.base).then(l => { land = l; drawn = ''; ctx.redraw(); }).catch(() => ctx.missing('map')),
    resize(w, h) { W = w; H = h; D = Math.min(devicePixelRatio || 1, ctx.light() ? 1 : 2); canvas.width = W * D; canvas.height = H * D; drawn = ''; },
    render({ p, still, at }) {
      const a = shot.from, b = shot.to, q = still ? 1 : clamp(p * 1.25), e = q * q * (3 - 2 * q), lon = a[0] + (b[0] - a[0]) * e, lat = a[1] + (b[1] - a[1]) * e;
      const far = Math.hypot(b[0] - a[0], b[1] - a[1]), rise = 1 + Math.sin(Math.PI * e) * clamp(far / Math.max(a[2], b[2]) - .5, 0, .8), span = a[2] * Math.pow(b[2] / a[2], e) * rise;
      const sx = W / span, sy = sx / Math.cos(lat * Math.PI / 180), X = l => W / 2 + (l - lon) * sx, Y = l => H / 2 - (l - lat) * sy, key = [lon, lat, span, W, H].join();
      if (key !== drawn && land) {
        drawn = key; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#0a1018'; g.fillRect(0, 0, canvas.width, canvas.height);
        const west = lon - span / 2, east = lon + span / 2, half = H / 2 / sy, step = span > 80 ? 20 : span > 40 ? 10 : 5;
        g.setTransform(D, 0, 0, D, 0, 0); g.strokeStyle = '#ffffff0b'; g.lineWidth = 1; g.beginPath();
        for (let l = Math.ceil(west / step) * step; l < east; l += step) { g.moveTo(X(l), 0); g.lineTo(X(l), H); }
        for (let l = Math.ceil((lat - half) / step) * step; l < lat + half; l += step) { g.moveTo(0, Y(l)); g.lineTo(W, Y(l)); }
        g.stroke(); g.setTransform(sx * D, 0, 0, sy * D, (W / 2 - lon * sx) * D, (H / 2 + lat * sy) * D); g.fillStyle = '#1f2a36'; g.strokeStyle = '#51647a'; g.lineWidth = 1.1 / sx; g.lineJoin = 'round';
        for (const r of land) if (r.box[1] > west && r.box[0] < east && r.box[3] > lat - half && r.box[2] < lat + half) { g.fill(r.path); g.stroke(r.path); }
      }
      for (const { m, d } of marks) { const o = clamp((at - m.at) * 6); d.style.opacity = o; d.hidden = !o; d.style.transform = `translate3d(${X(m.lon).toFixed(1)}px,${Y(m.lat).toFixed(1)}px,0)`; }
    },
    dispose() { canvas.width = canvas.height = 0; },
  };
}
