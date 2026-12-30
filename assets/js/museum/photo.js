// A photograph and the camera over it. A view is [x, y, w]: the point at the middle of the frame, and how much of the picture's width the frame takes in.
// With w above 1 the whole width shows, over a soft copy of itself. Notes are fixed to points on the picture and move with it.
// `lamp` lights part of the picture and leaves the rest in the dark, as a lamp held up to a wall would: { from: [x, y, radius], to: [...], dark: 0 to 1 }. The photograph itself is not changed.
import { clamp } from './timeline.js';

const mix = (a, b, p) => a + (b - a) * p;
export function frame(view, ratio, W, H) {  // ratio: picture height / width. Returns where the picture lies in a W x H frame, never showing past an edge it can avoid.
  const [cx, cy, w] = view, pw = W / w, ph = pw * ratio, seeH = H / ph;
  const x = w >= 1 ? .5 : clamp(cx, w / 2, 1 - w / 2), y = seeH >= 1 ? .5 : clamp(cy, seeH / 2, 1 - seeH / 2);
  return { x: W / 2 - x * pw, y: H / 2 - y * ph, w: pw, h: ph };
}

const between = (a, b, p) => [mix(a[0], b[0], p), mix(a[1], b[1], p), a[2] * Math.pow(b[2] / a[2], p)];
// A camera with something to look at: `path` names the views and the moments in the words when it should be there. It sets out a little early, so that it arrives with the word.
function along(shot, local, when, still, p) {
  let v = shot.from; for (const k of shot.path) { const take = k.take || 2.8, q = clamp((local - when(k.at) + take * .6) / take); v = between(v, k.see, still ? +(q >= .5) : q * q * q * (q * (6 * q - 15) + 10)); }
  return still ? v : [v[0], v[1], v[2] * (1 - .025 * p)];
}
export function photo(shot, ctx) {
  const pic = ctx.film.pictures[shot.img], el = document.createElement('div'); el.className = 'mu-photo';
  const files = pic.files, biggest = files[0], ratio = biggest[2] / biggest[1], small = files[files.length - 1];
  const back = new Image(), img = new Image(); back.className = 'mu-back'; img.className = 'mu-pic'; back.alt = img.alt = ''; img.decoding = back.decoding = 'async';
  const stops = shot.path ? [shot.from, ...shot.path.map(k => k.see)] : [shot.from, shot.to], closest = Math.min(...stops.map(v => v[2])), need = Math.min(ctx.width() * Math.min(devicePixelRatio || 1, 2) / closest, ctx.light() ? 1000 : 1e5);
  img.src = ctx.base + (files.slice().reverse().find(f => f[1] >= need) || biggest)[0]; back.src = ctx.base + small[0];
  if (Math.max(...stops.map(v => v[2])) > 1 || ratio < 9 / 16) el.append(back);
  el.append(img); const lamp = shot.lamp && document.createElement('div'); if (lamp) { lamp.className = 'mu-lamp'; el.append(lamp); }
  if (shot.sensitive) el.classList.add('is-sensitive');
  const notes = (shot.notes || []).map(n => { const d = document.createElement('div'); d.className = 'mu-note is-' + (n.side || 'r'); d.innerHTML = '<i></i><span></span>'; d.lastChild.textContent = n.text[ctx.lang()]; el.append(d); return { n, d }; });
  let W = 1600, H = 900;
  return {
    el, ready: img.decode().catch(() => { el.classList.add('is-missing'); ctx.missing(shot.img); }),
    resize(w, h) { W = w; H = h; for (const o of notes) o.wide = 0; },
    render({ p, at, still, local, when }) {
      const r = frame(shot.path ? along(shot, local, when, still, p) : between(shot.from, shot.to, p), ratio, W, H);
      img.style.width = r.w.toFixed(2) + 'px'; img.style.height = r.h.toFixed(2) + 'px'; img.style.transform = `translate3d(${r.x.toFixed(2)}px,${r.y.toFixed(2)}px,0)`;
      if (lamp) {
        const l = shot.lamp, q = still ? 1 : p, x = r.x + mix(l.from[0], l.to[0], q) * r.w, y = r.y + mix(l.from[1], l.to[1], q) * r.h, lit = mix(l.from[2], l.to[2], q) * r.w * (still ? 1 : 1 + .012 * Math.sin(local * 7.3) + .008 * Math.sin(local * 12.1)), d = l.dark ?? .8;
        lamp.style.background = `radial-gradient(circle ${lit.toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px,#ffb45a12 0,#05060a00 30%,rgba(5,6,10,${(d * .55).toFixed(3)}) 68%,rgba(5,6,10,${d}) 100%)`;
      }
      for (const note of notes) { const { n, d } = note, x = r.x + n.x * r.w, o = Math.min(clamp((at - n.at) * 7), n.until ? clamp((n.until - at) * 7) : 1); d.style.opacity = o; d.hidden = !o; if (!o) continue;
        note.wide ||= d.lastChild.offsetWidth + 24; const left = n.side === 'l'; d.classList.toggle('is-l', left ? x > note.wide || x > W / 2 : x + note.wide > W && x > note.wide);  // on the other side where it would run off the picture
        d.style.transform = `translate3d(${x.toFixed(1)}px,${(r.y + n.y * r.h).toFixed(1)}px,0)`; }
    },
    dispose() { img.src = back.src = ''; },
  };
}
