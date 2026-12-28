// The sky as a shot in a museum film. The film's data says where one stands, when, and which way one looks; assets/js/museum/stage.js hands this file a moment of the film and gets that sky.
//   place   [degrees north, degrees east]
//   stars   true: the view keeps still among the stars, north up, without ground or air, as in a telescope that follows the sky
//   keys    [{ at, t, az, alt, fov, see, radec }]  at: the line of the scene (1.5 is halfway through the second); t: [year, month, day, hour, minute] at Greenwich;
//           fov: degrees from top to bottom; and the direction as az and alt, as a body to look at (see), or as a point of the star maps of 2000 (radec, in degrees)
//   quiet   no names on the sky before this line of the scene, while the scene's own title stands there.   grow: draws points of light larger
//   eyepiece  true: a round field, as in a telescope.   track: a body whose path among the stars is drawn.   layers: see scene.js.   clock: 'date', 'time' or false.   say: the words of the small label
import { Scene } from './scene.js';
import { moment, calendar, even } from './time.js';
import { bodies } from './bodies.js';
import { sky, standing, unit, place, rad, wrap, mul } from './frames.js';
import { date, clock } from './words.js';

const mix = (a, b, p) => a + (b - a) * p, smooth = p => p * p * (3 - 2 * p), turn = (a, b, p) => wrap(a + (wrap(b - a + 180, 360) - 180) * p, 360);
export async function build(ctx) {
  const { shot } = ctx, box = document.createElement('div'); box.className = 'mu-sky';
  const [lat, lon] = shot.stars ? [90, 0] : shot.place, local = shot.stars ? (shot.place?.[1] || 0) / 360 : lon / 360;  // from the pole the sky turns without changing its height, so the view can follow it exactly
  const own = { figures: false, names: true, way: true, ground: !shot.stars, air: !shot.stars, compass: !shot.stars, grid: false, equator: false, ecliptic: false, track: !!shot.track, ...shot.layers };
  const scene = new Scene(box, { base: ctx.base, light: ctx.light(), lang: ctx.lang(), own, redraw: ctx.redraw });
  scene.look.lowest = -89;
  scene.onlost = () => box.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
  await scene.open(); if (scene.flat) { scene.dispose(); throw new Error('no graphics card'); }
  const keys = shot.keys.map(k => ({ ...k, d: moment(...k.t) })), first = keys[0].d, last = keys.at(-1).d;
  if (shot.grow) scene.grow = shot.grow;
  // The path of a body among the stars, worked out once
  const path = []; if (shot.track) for (let i = 0, n = 220; i <= n; i++) { const d = mix(first, last, i / n), s = sky(d, lat, lon); path.push([d, unit(bodies(even(d), standing(s))[shot.track].at)]); }
  let W = 1600, H = 900, drawnTo = -1;
  const aim = k => {  // a key's direction, at the moment that is shown now
    const v = k.see ? scene.spot({ type: 'body', id: k.see }) : k.radec ? place(k.radec[0] * rad, k.radec[1] * rad) : null; if (!v) return [k.az, k.alt];
    const u = k.see || !shot.stars ? scene.seen(v) : unit(mul(scene.sky.turn, v)); return [wrap(Math.atan2(u[0], u[1]) / rad, 360), Math.asin(u[2]) / rad];
  };
  return {
    canvas: box, scene,
    resize(w, h) { W = w; H = h; scene.size(w, h); },
    render({ at, still }) {
      if (!scene.w) { const w = box.clientWidth, h = box.clientHeight; if (!w) return; this.resize(w, h); }  // made after the stage was measured
      let i = 0; while (i < keys.length - 1 && at >= keys[i + 1].at) i++;
      const a = keys[i], b = keys[i + 1] || a, q = b === a || still ? 0 : (at - a.at) / (b.at - a.at), p = smooth(q), d = mix(a.d, b.d, a.even ? q : p);
      scene.set({ d, lat, lon }); const A = aim(a), B = aim(b), look = scene.look; look.az = turn(A[0], B[0], p); look.alt = mix(A[1], B[1], p); look.fov = a.fov * (b.fov / a.fov) ** p;
      if (shot.track) { const n = path.findIndex(x => x[0] > d), upto = n < 0 ? path.length : n; if (upto !== drawnTo) { drawnTo = upto; const o = []; for (let k = 1; k < upto; k++) o.push([path[k - 1][1], path[k][1], [.95, .62, .38, .9]]); scene.painter.setLines('track', o); } }
      scene.quiet = at < (shot.quiet || 0); scene.render(0); words(d);
    },
    dispose() { scene.dispose(); box.remove(); },
  };
  function words(d) {
    const g = scene.pen, k = Math.max(.62, W / 1600), l = ctx.lang(), c = calendar(d + local); g.save(); g.setTransform(scene.dpr, 0, 0, scene.dpr, 0, 0);
    if (shot.eyepiece) { const r = H * .47, f = g.createRadialGradient(W / 2, H / 2, r * .985, W / 2, H / 2, r * 1.004); f.addColorStop(0, 'rgba(2,3,4,0)'); f.addColorStop(1, 'rgba(2,3,4,1)'); g.fillStyle = f; g.fillRect(0, 0, W, H); g.lineWidth = 1.5; g.strokeStyle = 'rgba(165,130,76,.55)'; g.beginPath(); g.arc(W / 2, H / 2, r * 1.006, 0, 7); g.stroke(); }
    const lines = [shot.clock === false ? '' : date(c, l) + (shot.clock === 'date' ? '' : ', ' + clock(c)), shot.say?.[l] || ''].filter(Boolean); g.textBaseline = 'alphabetic'; g.shadowColor = 'rgba(2,4,9,.95)'; g.shadowBlur = 6;
    if (W < 640) {  // on a phone the date and the label each take a corner, in short lines
      const corner = (t, font, color, right, wide, step) => { g.font = font; g.fillStyle = color; g.textAlign = right ? 'right' : 'left'; const rows = ['']; for (const w of t.split(' ')) { const more = (rows.at(-1) + ' ' + w).trim(); if (rows.at(-1) && g.measureText(more).width > wide) rows.push(w); else rows[rows.length - 1] = more; } rows.reverse().forEach((r, n) => g.fillText(r, right ? W - 10 : 10, H - 10 - n * step)); };
      if (shot.clock !== false) corner(lines.shift(), '500 13px "Source Serif 4",Georgia,serif', '#f0dcb4', !lines.length && !shot.eyepiece, W * (shot.eyepiece ? .26 : .9), 16); if (lines.length) corner(lines[0], '400 11px Inter,system-ui,sans-serif', '#b9c2ce', true, W * .27, 13.5); g.restore(); return;
    }
    // Under the picture's label: the player's controls and the subtitle need the foot of the screen.
    let y = Math.max(44, 66 * k); g.textAlign = 'left';
    lines.forEach((t, i) => { const small = i > 0, px = Math.max(small ? 11 : 13, (small ? 25 : 34) * k), wide = shot.eyepiece ? (W - H) / 2 : W * .5, rows = ['']; g.font = small ? `400 ${px}px Inter,system-ui,sans-serif` : `500 ${px}px "Source Serif 4",Georgia,serif`; g.fillStyle = small ? '#b9c2ce' : '#f0dcb4';
      for (const w of t.split(' ')) { const more = (rows.at(-1) + ' ' + w).trim(); if (rows.at(-1) && g.measureText(more).width > wide) rows.push(w); else rows[rows.length - 1] = more; }
      for (const r of rows) g.fillText(r, Math.max(10, 26 * k), y += px * 1.3); });
    g.restore();
  }
}
