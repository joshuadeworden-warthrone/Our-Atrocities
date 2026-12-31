// Two ways of asking that need more than words beside the table, fetched when someone opens one: looking into a dark surface, and a pendulum that hangs from the visitor's own hand.
// Neither gives an answer, and nothing in this file is left to chance: the light on the surface only wavers, and the weight only follows the laws of motion.
import { lang } from './words.js';

const say = (en, es) => lang === 'es' ? es : en;

// A weight on a thread, seen from above. h: where the hand is, u: where the weight is, both in meters from the middle of the board. For small swings the two directions do not touch each other.
// The hand cannot jump: it follows the pointer as something with a little weight does.
export const LONG = .25, STEADY = .035;
export function hang(p, dt, to) {
  const w = Math.sqrt(9.81 / LONG); for (let left = dt; left > 0; left -= .004) { const s = Math.min(.004, left); for (const i of [0, 1]) { p.hv[i] += s * (400 * (to[i] - p.h[i]) - 36 * p.hv[i]); p.h[i] += s * p.hv[i]; p.v[i] += s * (-w * w * (p.u[i] - p.h[i]) - 2 * STEADY * w * p.v[i]); p.u[i] += s * p.v[i]; const far = LONG * .5; if (Math.abs(p.u[i]) > far) { p.u[i] = Math.sign(p.u[i]) * far; p.v[i] *= -.2; } } }
  return p;
}
export const rest = () => ({ h: [0, 0], hv: [0, 0], u: [0, 0], v: [0, 0] });
// Which line of the board the weight swings along: 'up', 'side', 'round' or null while it hardly moves. far: how far it went each way, in meters.
export const along = ([x, y]) => Math.max(x, y) < .004 ? null : y > x * 2 ? 'up' : x > y * 2 ? 'side' : 'round';

export function asking(ui) {
  const { el, btn, still, live } = ui;
  const styles = new Promise(done => { const at = new URL('../../css/sanctuary-asking.css', import.meta.url); at.search = new URL(import.meta.url).search; document.head.append(el('link', { rel: 'stylesheet', href: at.href, onload: done, onerror: done })); });
  const canvas = (w, h, more) => { const c = el('canvas', more), k = Math.min(2, devicePixelRatio || 1); c.width = w * k; c.height = h * k; const x = c.getContext('2d'); x.scale(k, k); return [c, x]; };
  // Draws while it can be seen, and once when movement is turned off
  const run = (c, draw) => { draw(0, 0); if (still()) return; let last = 0, t = 0; const step = now => { if (!c.isConnected) return; const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; t += dt; draw(t, dt); requestAnimationFrame(step); }; requestAnimationFrame(() => requestAnimationFrame(step)); };
  const waver = (t, s) => Math.sin(t * .9 + s) * .5 + Math.sin(t * 2.3 + s * 2.1) * .3 + Math.sin(t * 5.1 + s * .7) * .2;

  // kind: 0 a polished black mirror, 1 water in a dark bowl. The light of two candles lies on it.
  function surface(kind) {
    const N = 560, R = 250, [c, x] = canvas(N, N, { class: 'a-dark', role: 'img', 'aria-label': kind ? say('Still water in a dark bowl, with the light of two candles on it', 'Agua quieta en un cuenco oscuro, con la luz de dos velas') : say('A polished black mirror, with the light of two candles on it', 'Un espejo negro pulido, con la luz de dos velas') });
    const light = (px, py, w, h, a, turn = 0) => { x.save(); x.translate(px, py); x.rotate(turn); x.scale(w, h); const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(255,214,150,${a})`); g.addColorStop(.3, `rgba(222,140,62,${a * .42})`); g.addColorStop(1, 'rgba(120,50,20,0)'); x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore(); };
    run(c, t => {
      x.clearRect(0, 0, N, N); x.save(); x.translate(N / 2, N / 2);
      const rim = x.createLinearGradient(-R, -R, R, R); kind ? [[0, '#7b4a2e'], [.45, '#3d2114'], [1, '#1d0e08']].forEach(s => rim.addColorStop(...s)) : [[0, '#d9b266'], [.4, '#6d4a1e'], [.7, '#b28a45'], [1, '#3c2610']].forEach(s => rim.addColorStop(...s));
      x.shadowColor = '#000c'; x.shadowBlur = 26; x.shadowOffsetY = 12; x.fillStyle = rim; x.beginPath(); x.arc(0, 0, R, 0, 7); x.fill(); x.shadowColor = 'transparent';
      const r = R - (kind ? 22 : 13); x.beginPath(); x.arc(0, 0, r, 0, 7); x.clip(); const deep = x.createRadialGradient(-40, -70, 20, 0, 0, r); (kind ? [[0, '#17191c'], [.6, '#0b0c0e'], [1, '#040405']] : [[0, '#1b1820'], [.55, '#0c0a0f'], [1, '#030204']]).forEach(s => deep.addColorStop(...s)); x.fillStyle = deep; x.fillRect(-r, -r, 2 * r, 2 * r);
      x.globalCompositeOperation = 'lighter';
      // A slow veil of brown light that drifts, so faint that the eye is not sure of it
      for (let i = 0; i < 4; i++) light(Math.sin(t * .07 + i * 1.9) * 95, Math.cos(t * .053 + i * 2.6) * 85, 175, 130, .035 + .012 * Math.sin(t * .13 + i * 2), i + t * .02);
      for (const [side, s] of [[-1, 0], [1, 4.2]]) { const w = waver(t, s), px = side * (104 + w * 2.4), py = -122 + w * 1.6;
        if (kind) for (let i = 0; i < 9; i++) light(px + Math.sin(t * 1.1 + i * 1.3 + s) * (2 + i * 1.3), py + i * 15 - 10, 24 - i * 1.3, 5.2, (.62 - i * .055) * (1 + w * .16)); else { light(px, py, 62, 78, .22 + w * .03); light(px, py, 10, 31 + w * 3, .95); } }
      if (kind && !still()) { x.lineWidth = 1; for (let i = 0; i < 3; i++) { const q = (t * .055 + i / 3) % 1; x.strokeStyle = `rgba(214,178,128,${.07 * Math.sin(q * Math.PI)})`; x.beginPath(); x.ellipse(14, 26, q * r * 1.25, q * r * 1.2, 0, 0, 7); x.stroke(); } }
      x.restore();
    });
    return el('div', { class: 'a-gaze' }, c);
  }

  // The pendulum over a round board, held by the visitor. The hand moves a twentieth of what the pointer does, so a hand that seems still is not.
  function held() {
    const N = 340, K = 1150, less = 1 / 20, [c, x] = canvas(N, N, { class: 'a-board', tabindex: 0, role: 'img', 'aria-label': say('A pendulum over a round board with two lines that cross, seen from above. The arrow keys move the hand.', 'Un péndulo sobre un tablero redondo con dos líneas que se cruzan, visto desde arriba. Las flechas mueven la mano.') });
    const p = rest(), to = [0, 0], most = [0, 0], out = el('p', { class: 's-clock', role: 'status' }), path = []; let since = 0, grip = null;
    const tell = () => { const k = along(most), mm = Math.round(Math.hypot(...most) * 1000), text = !k ? say('The weight hangs almost still', 'El peso cuelga casi quieto') : `${{ up: say('It swings along the upright line', 'Oscila por la línea vertical'), side: say('It swings along the level line', 'Oscila por la línea horizontal'), round: say('It swings in a round', 'Oscila en círculo') }[k]}, ${mm} mm ${say('each way', 'a cada lado')}`; if (out.textContent !== text) out.textContent = text; };
    const move = e => { const b = c.getBoundingClientRect(), s = N / b.width / K; if (!grip) { grip = [e.clientX, e.clientY, ...to]; return; } to[0] = Math.max(-.03, Math.min(.03, grip[2] + (e.clientX - grip[0]) * s * less * 6)); to[1] = Math.max(-.03, Math.min(.03, grip[3] + (e.clientY - grip[1]) * s * less * 6)); };
    c.addEventListener('pointerdown', e => { grip = null; c.setPointerCapture(e.pointerId); move(e); }); c.addEventListener('pointermove', move); c.addEventListener('pointerleave', () => { grip = null; });
    const nudge = (i, d) => { p.v[i] += d * .12; if (still()) { most[0] = Math.hypot(p.u[0], p.v[0] / 6.26); most[1] = Math.hypot(p.u[1], p.v[1] / 6.26); paint(); tell(); } };
    c.addEventListener('keydown', e => { const d = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [1, -1], ArrowDown: [1, 1] }[e.key]; if (!d) return; e.preventDefault(); nudge(...d); });
    function paint() {
      const m = N / 2, at = v => m + v * K; x.clearRect(0, 0, N, N); x.fillStyle = '#d9c9a4'; x.beginPath(); x.arc(m, m, m - 4, 0, 7); x.fill(); x.strokeStyle = '#4a2415'; for (const [r, w] of [[m - 8, 3], [m - 15, 1], [100, 1], [50, 1]]) { x.lineWidth = w; x.beginPath(); x.arc(m, m, r, 0, 7); x.stroke(); }
      x.lineWidth = 1.6; x.beginPath(); x.moveTo(m, 16); x.lineTo(m, N - 16); x.moveTo(16, m); x.lineTo(N - 16, m); x.stroke();
      if (still() && Math.max(...most) > .004) { x.strokeStyle = '#8e222699'; x.lineWidth = 3; x.beginPath(); x.moveTo(at(-most[0]), at(-most[1])); x.lineTo(at(most[0]), at(most[1])); x.stroke(); }
      path.forEach(([a, b], i) => { x.fillStyle = `rgba(142,34,38,${i / path.length * .35})`; x.beginPath(); x.arc(at(a), at(b), 2.4, 0, 7); x.fill(); });
      const [hx, hy, ux, uy] = [at(p.h[0]), at(p.h[1]), at(p.u[0]), at(p.u[1])]; x.fillStyle = '#0004'; x.beginPath(); x.ellipse(ux + 7, uy + 9, 13, 11, 0, 0, 7); x.fill();
      const g = x.createRadialGradient(ux - 4, uy - 5, 1, ux, uy, 13); g.addColorStop(0, '#ffe6a8'); g.addColorStop(.45, '#c9963f'); g.addColorStop(1, '#6a4312'); x.fillStyle = g; x.beginPath(); x.arc(ux, uy, 12, 0, 7); x.fill(); x.strokeStyle = '#efe4ca'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(ux, uy); x.lineTo(hx, hy); x.stroke(); x.fillStyle = '#efe4ca'; x.beginPath(); x.arc(hx, hy, 3.4, 0, 7); x.fill();
    }
    const high = [0, 0]; run(c, (t, dt) => { if (!still()) { hang(p, dt, to); path.push([...p.u]); if (path.length > 90) path.shift(); for (const i of [0, 1]) high[i] = Math.max(high[i], Math.abs(p.u[i])); since += dt; if (since > 1.6) { since = 0; most[0] = high[0]; most[1] = high[1]; high[0] = high[1] = 0; tell(); } } paint(); });
    tell(); return [c, out, el('div', { class: 's-row a-push' }, btn(say('Push it sideways', 'Empújalo de lado'), () => nudge(0, 1)), btn(say('Push it up and down', 'Empújalo arriba y abajo'), () => nudge(1, 1)), btn(say('Hold it still', 'Detenlo'), () => { Object.assign(p, rest()); to[0] = to[1] = most[0] = most[1] = 0; path.length = 0; grip = null; paint(); tell(); live(out.textContent); })),
      el('p', { class: 's-hint' }, say('Move the pointer or a finger over the board in small, slow strokes, about one a second. The hand above the weight follows, but moves much less. When your rhythm meets the thread’s own, tiny movements become a wide swing.', 'Mueve el puntero o un dedo sobre el tablero con trazos pequeños y lentos, uno por segundo más o menos. La mano que sujeta el peso te sigue, pero se mueve mucho menos. Cuando tu ritmo coincide con el del hilo, unos movimientos diminutos se convierten en una gran oscilación.')),
      el('p', { class: 's-hint' }, say('People often agree beforehand that one line means yes and the other no. Try it: think of one line and watch what your hand does. The weight knows nothing that your hand does not.', 'Muchas personas acuerdan antes que una línea significa sí y la otra no. Pruébalo: piensa en una línea y observa lo que hace tu mano. El peso no sabe nada que tu mano no sepa.'))];
  }
  return { styles, surface, held };
}
