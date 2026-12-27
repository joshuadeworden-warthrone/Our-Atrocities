// The eye of the Observatory: which way it looks and how a direction in the sky becomes a point on the screen.
// Stereographic, as on an astrolabe: small shapes keep their form at every width of view.
import { rad, wrap } from './frames.js';

export class Look {
  constructor() { this.az = 180; this.alt = 25; this.fov = 70; this.w = 1; this.h = 1; }  // degrees; fov is measured down the shorter side
  size(w, h) { this.w = w; this.h = h; }
  clean() { this.az = wrap(this.az, 360); this.alt = Math.max(this.lowest ?? -20, Math.min(90, this.alt)); this.fov = Math.max(.08, Math.min(this.widest || 130, this.fov)); }
  get scale() { return Math.min(this.w, this.h) / 2 / (2 * Math.tan(this.fov * rad / 4)); }  // pixels for one unit of the flat picture
  axes() {  // rows: right, up, back; for a sky with x east, y north, z up
    const a = this.az * rad, h = this.alt * rad, s = Math.sin(a), c = Math.cos(a), S = Math.sin(h), C = Math.cos(h);
    return [c, -s, 0, -s * S, -c * S, C, -s * C, -c * C, -S];
  }
  project(v, m = this.axes()) {  // v: a direction over this place. Returns x, y in pixels, or null when it lies behind the eye
    const n = Math.hypot(v[0], v[1], v[2]), x = (m[0] * v[0] + m[1] * v[1] + m[2] * v[2]) / n, y = (m[3] * v[0] + m[4] * v[1] + m[5] * v[2]) / n, z = (m[6] * v[0] + m[7] * v[1] + m[8] * v[2]) / n;
    if (z > .55) return null; const k = 2 / (1 - z) * this.scale; return [this.w / 2 + x * k, this.h / 2 - y * k];
  }
  unproject(px, py, m = this.axes()) {
    const x = (px - this.w / 2) / this.scale / 2, y = (this.h / 2 - py) / this.scale / 2, r = x * x + y * y, k = 1 / (1 + r), v = [2 * x * k, 2 * y * k, (r - 1) * k];
    return [m[0] * v[0] + m[3] * v[1] + m[6] * v[2], m[1] * v[0] + m[4] * v[1] + m[7] * v[2], m[2] * v[0] + m[5] * v[1] + m[8] * v[2]];
  }
  get pixels() { return this.scale * rad; }  // pixels for one degree at the middle
}
// The faintest star worth drawing: what a good eye sees under a dark sky, and more as the view narrows, as in a telescope
export const faintest = fov => fov > 50 ? 6.5 : Math.min(8, 6.5 + 1.2 * Math.log2(50 / fov));
