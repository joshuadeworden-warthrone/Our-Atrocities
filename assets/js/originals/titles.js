// The few words the opening shows. Drawn on a canvas, from the time alone, so the page and the exported film show the same letters.
const soft = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const TRANSITION = 'Through the Eye of History';
export function titles(c, w, h, t, ed, place, line = TRANSITION) {
  c.clearRect(0, 0, w, h); const tall = h > w, k = tall ? w / 720 : Math.min(h / 720, w / 1000), M = tall ? 54 * k : 60 * k;
  const text = (s, x, y, size, gap, a, face, weight = 500, align = 'left') => { if (a <= .004) return; c.globalAlpha = a; c.font = `${weight} ${size * k}px ${face}`; c.letterSpacing = `${gap * k}px`; c.textAlign = 'left'; const wide = c.measureText(s).width - gap * k; c.fillText(s, align === 'center' ? x - wide / 2 : align === 'right' ? x - wide : x, y); };
  const shade = (a, up) => { if (a <= .004) return; const g = c.createLinearGradient(0, h, 0, h * (1 - up)); g.addColorStop(0, `rgba(6,5,4,${a})`); g.addColorStop(tall ? .55 : .4, `rgba(6,5,4,${a * .72})`); g.addColorStop(1, 'rgba(6,5,4,0)'); c.globalAlpha = 1; c.shadowBlur = 0; c.fillStyle = g; c.fillRect(0, h * (1 - up), w, h * up); c.fillStyle = '#f4ecdb'; c.shadowBlur = 14 * k; };
  const cinzel = '"OA Cinzel",Georgia,serif', inter = 'Inter,system-ui,sans-serif'; c.fillStyle = '#f4ecdb'; c.shadowColor = 'rgba(0,0,0,.75)'; c.shadowBlur = 14 * k;
  if (ed.title) { const run = ed.history - ed.handover, a = ed.handover - run * .02, z = ed.handover + run * .62, on = soft(a, a + run * .22, t) * (1 - soft(z - run * .2, z, t)); shade(on * .62, .26); text(line, w / 2, h - M * 1.1, 24, 5, on, cinzel, 600, 'center'); }
  const from = ed.history + (ed.ground - ed.history) * .45, on = soft(from, from + (ed.title ? 1.1 : .4), t), last = place.history.length - 1;
  const y = h - M - (tall ? h * .14 : 0), size = tall ? 58 : 46;
  // a soft shade under the words, because the ground there may be bright
  shade(on * .86, tall ? .56 : .42);
  text(place.name, M, y - 58 * k, size, 3, on, cinzel, 600); text(place.when, M, y - 24 * k, tall ? 25 : 20, .4, on * .95, inter);
  place.history.forEach((p, i) => { const second = ed.second || ed.ground, a = last ? (i ? soft(second + .9, second + 2.2, t) : 1 - soft(second + .2, second + 1.2, t)) : 1; c.fillStyle = '#d9c7a0'; text(p.caption, M, y + 6 * k, tall ? 21 : 17, .3, on * a, inter); c.fillStyle = '#f4ecdb'; });
  if (!place.history.length && place.note) { c.fillStyle = '#d9c7a0'; text(place.note, M, y + 6 * k, tall ? 21 : 17, .3, on, inter); }
  c.globalAlpha = 1;
}
export async function faces() { await Promise.all(['600 40px "OA Cinzel"', '500 40px "OA Cinzel"', '500 20px Inter'].map(f => document.fonts.load(f, 'Our').catch(() => 0))); }
