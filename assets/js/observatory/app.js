// The Living Sky: the controls around the sky. What is drawn comes from scene.js, what is computed from events.js; this file only listens, asks and tells.
import { Scene } from './scene.js';
import { now, moment, yearOf, unsure } from './time.js';
import { PLACES, guess, civil, local, moment_ } from './places.js';
import { BODY, MEANING, MONTHS, wind, year, date, clock } from './words.js';
import { passes, phase, moonEclipse, sunEclipse } from './events.js';
import { rad, wrap } from './frames.js';
import { BODIES } from './bodies.js';
import { star, heat } from './catalog.js';
import { follow as count, opened, failed } from './loading.js';
import { inView, margin, covered } from './seeing.js';

const R = window.OAResearch, ES = R.lang() === 'es', L = ES ? 'es' : 'en', tr = (en, es) => ES ? es : en, $ = id => document.getElementById(id), all = q => [...document.querySelectorAll(q)];
const make = (tag, text, cls) => { const e = document.createElement(tag); if (text !== undefined && text !== null) e.textContent = text; if (cls) e.className = cls; return e; };
if (ES) { document.documentElement.lang = 'es'; for (const e of all('[data-es]')) e.textContent = e.dataset.es; for (const e of all('[data-es-label]')) { e.setAttribute('aria-label', e.dataset.esLabel); if (e.title) e.title = e.dataset.esLabel; } }
$('ob-lang').value = L; $('ob-lang').addEventListener('change', e => { if (R.write(R.keys.lang, e.target.value)) location.reload(); });

const KEY = 'oa-observatory', FIRST = moment(-2999, 1, 1), LAST = moment(3000, 12, 31), stage = $('ob-stage'), view = $('ob-view');
const calm = matchMedia('(prefers-reduced-motion: reduce)'), touch = matchMedia('(pointer: coarse)').matches, light = touch && Math.min(screen.width, screen.height) < 700 || navigator.connection?.saveData;
const kept = R.read(KEY, {}) || {}, num = (v, a, b) => typeof v === 'number' && v >= a && v <= b;
const place = kept.place && num(kept.place.lat, -90, 90) && num(kept.place.lon, -180, 180) ? PLACES.find(p => p.en === kept.place.en) || { en: String(kept.place.en || ''), es: String(kept.place.es || ''), lat: kept.place.lat, lon: kept.place.lon, zone: kept.place.zone || null } : guess();
const S = { d: now(), place, live: true, playing: false, speed: 0, follow: false, card: null };  // live: the clock on the wall
const keep = change => R.write(KEY, Object.assign(kept, change));
const spot = p => p[L] || p.en || degrees(p);
const degrees = p => `${Math.abs(p.lat).toFixed(2)}° ${p.lat < 0 ? 'S' : 'N'}, ${Math.abs(p.lon).toFixed(2)}° ${p.lon < 0 ? tr('W', 'O') : tr('E', 'E')}`;
const n1 = (v, k = 1) => v.toLocaleString(ES ? 'es' : 'en', { minimumFractionDigits: k, maximumFractionDigits: k }), n0 = v => Math.round(v).toLocaleString(ES ? 'es' : 'en');

let dirty = true, moved = 0, scene;
scene = new Scene(view, { base: '', light, lang: L, flat: kept.flat === true, own: { kinds: true, doubt: true, ...kept.layers }, redraw: () => { dirty = true; } });
scene.look.az = place.lat < 0 ? 0 : 180; scene.look.fov = innerWidth < 640 ? 62 : 74;

// ---- time
const SPEEDS = [
  { en: 'True speed', es: 'Velocidad real', rate: 1 / 86400, jump: 1 / 24 }, { en: '1 minute a second', es: '1 minuto por segundo', rate: 1 / 1440, jump: 1 / 24 }, { en: '20 minutes a second', es: '20 minutos por segundo', rate: 1 / 72, jump: 1 / 24 },
  { en: 'Night after night', es: 'Noche tras noche', every: 1, beat: 5 }, { en: 'Year after year', es: 'Año tras año', every: 365.2422, beat: 4 }, { en: 'Century after century', es: 'Siglo tras siglo', every: 3652.422, beat: 10 },
];
let from = 0, steps = 0, gone = 0;
function setTime(d, still) { S.d = Math.max(FIRST, Math.min(LAST, d)); if (S.d !== d) stop(); if (!still) { S.live = false; from = S.d; steps = 0; gone = 0; } dirty = true; }
function stop() { S.playing = false; bar(); }
function play(on = !S.playing) { S.playing = on; if (on) { S.live = false; from = S.d; steps = 0; gone = 0; } bar(); tell(on ? tr('Time is running: ', 'El tiempo corre: ') + SPEEDS[S.speed][L] : tr('Time stands still.', 'El tiempo está quieto.')); }
function run(dt) {
  if (S.live) { const t = now(); if (Math.abs(t - S.d) > .25 / 86400) { S.d = t; dirty = true; } return; }
  if (!S.playing) return; const s = SPEEDS[S.speed];
  if (s.rate) setTime(S.d + s.rate * dt, true); else { gone += dt * s.beat; if (Math.floor(gone) > steps) { steps = Math.floor(gone); setTime(from + Math.round(steps * s.every), true); } }  // whole days, so that the sky does not flash between day and night
}
function step(way) { const s = SPEEDS[S.speed]; S.playing = false; setTime(S.d + way * (s.jump || (S.speed === 5 ? Math.round(36524.22) : Math.round(s.every)))); bar(); say(); }
function tonight() {  // by day the visit opens on the coming night, because a blue sky has little to show. "Now" is one press away
  const p = passes('sun', S.d, S.place.lat, S.place.lon, -13), up = passes('sun', S.d, S.place.lat, S.place.lon, -6); if (up.up && p.set !== null) { S.live = false; S.d = p.set + 1 / 10; from = S.d; }
}
function best() {  // the side of the sky with the most to see
  const bright = [...scene.data.names.filter(s => s.mag < 2.6).map(s => [stand(star(scene.data.set, s.i, scene.sky.tt)), 1.6 - s.mag / 2]), ...['moon', 'venus', 'mars', 'jupiter', 'saturn'].map(n => [stand(scene.all[n].at), n === 'saturn' || n === 'mars' ? 1.5 : 2.5])].filter(x => x[0].alt > 8 && x[0].alt < 58); if (!bright.length) return scene.look.az;
  let most = -1, side = 180; for (let az = 0; az < 360; az += 10) { const sum = bright.reduce((t, [h, w]) => { const off = Math.abs((h.az - az + 540) % 360 - 180); return off < 42 ? t + w * (1 - off / 90) : t; }, 0); if (sum > most) { most = sum; side = az; } } return side;
}
function live() { S.live = true; S.playing = false; S.d = now(); dirty = true; bar(); say(); }
function bar() { stage.classList.toggle('playing', S.playing); const b = $('ob-play'); b.setAttribute('aria-label', S.playing ? tr('Stop time', 'Parar el tiempo') : tr('Let time run', 'Dejar correr el tiempo')); b.title = b.getAttribute('aria-label'); $('ob-now').hidden = S.live; low(); }
function low() { const c = innerWidth <= 760 ? !$('ob-card').hidden ? $('ob-card') : !$('ob-caption').hidden ? $('ob-caption') : null : null; stage.style.setProperty('--low', (c ? c.offsetHeight : 0) + 'px'); }  // on a phone the sky moves up to make room for the card

// ---- the eye: glides, following, dragging, zooming
let glide = null, spin = null;
const stand = v => { const u = scene.seen(v); return { az: wrap(Math.atan2(u[0], u[1]) / rad, 360), alt: Math.asin(Math.max(-1, Math.min(1, u[2]))) / rad }; };
function go(to, then) {
  const k = scene.look, a = { az: k.az, alt: k.alt, fov: k.fov }, turn = to.az === undefined ? 0 : ((to.az - a.az) % 360 + 540) % 360 - 180, b = { alt: to.alt ?? a.alt, fov: to.fov ?? a.fov };
  spin = null; if (calm.matches) { Object.assign(k, { az: a.az + turn, ...b }); glide = null; dirty = true; then?.(); return; }
  const far = Math.hypot(turn * Math.cos(a.alt * rad), b.alt - a.alt), long = Math.min(2.6, .5 + far / 90 + Math.abs(Math.log2(b.fov / a.fov)) * .22); glide = { a, b, turn, t: 0, long, then };
}
function aim(what, fov) { const p = scene.spot(what); if (!p) return; const s = stand(p); go({ ...s, alt: Math.max(s.alt, scene.layers.ground ? 0 : -20), fov }); }
function move(dt) {
  if (glide) { glide.t += dt / glide.long; const x = Math.min(1, glide.t), e = x * x * x * (x * (6 * x - 15) + 10), { a, b, turn } = glide; Object.assign(scene.look, { az: a.az + turn * e, alt: a.alt + (b.alt - a.alt) * e, fov: a.fov * (b.fov / a.fov) ** e }); if (x >= 1) { const t = glide.then; glide = null; t?.(); } dirty = true; }
  else if (spin) { scene.look.az += spin.az * dt; scene.look.alt += spin.alt * dt; const k = Math.exp(-dt * 4.2); spin.az *= k; spin.alt *= k; if (Math.hypot(spin.az, spin.alt) < scene.look.fov * .01) spin = null; dirty = true; }
  if (S.follow && S.card && !glide) { const s = stand(scene.spot(S.card)); if (Math.abs(s.alt - scene.look.alt) + Math.abs(s.az - scene.look.az) > scene.look.fov * 1e-4) { scene.look.az = s.az; scene.look.alt = s.alt; dirty = true; } }
}
function zoom(by, x = scene.w / 2, y = scene.h / 2) {  // what lies under the finger stays under the finger
  const k = scene.look, was = k.unproject(x, y); glide = null; k.fov *= by; k.clean(); if (!S.follow) { const is = k.unproject(x, y), at = u => [Math.atan2(u[0], u[1]) / rad, Math.asin(u[2]) / rad], [a, b] = [at(was), at(is)]; if (Math.abs(b[1]) < 80) { k.az += ((a[0] - b[0]) % 360 + 540) % 360 - 180; k.alt += a[1] - b[1]; } } dirty = true; wake();
}
const fingers = new Map(); let start = null, pinch = 0, trail = [];
view.addEventListener('pointerdown', e => { if (e.button) return; view.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.offsetX, e.offsetY]); glide = spin = null; trail = []; start = fingers.size === 1 ? { x: e.offsetX, y: e.offsetY, t: performance.now() } : null; pinch = 0; });
view.addEventListener('pointermove', e => {
  if (!fingers.has(e.pointerId)) { hover(e); return; } const old = fingers.get(e.pointerId), p = [e.offsetX, e.offsetY]; fingers.set(e.pointerId, p);
  if (fingers.size === 2) { const [a, b] = [...fingers.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / g, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pinch = g; }
  if (start && Math.hypot(p[0] - start.x, p[1] - start.y) < 7) return; if (start) { start = null; follow(false); stage.classList.add('dragging'); }
  const k = scene.look, one = k.pixels * fingers.size, az = -(p[0] - old[0]) / one / Math.max(.17, Math.cos(k.alt * rad)), alt = (p[1] - old[1]) / one; if (S.follow) return; k.az += az; k.alt += alt; trail.push([performance.now(), az, alt]); if (trail.length > 6) trail.shift(); dirty = true; wake();
});
const lift = e => {
  if (!fingers.delete(e.pointerId)) return; stage.classList.remove('dragging'); pinch = 0; if (fingers.size) return;
  if (start && e.type === 'pointerup') { const w = scene.pick(start.x, start.y, e.pointerType !== 'mouse'); choose(w); if (!w) wake(); }
  else if (trail.length > 2 && !calm.matches && performance.now() - trail.at(-1)[0] < 60) { const t = (trail.at(-1)[0] - trail[0][0]) / 1000 || 1; spin = { az: trail.slice(1).reduce((s, x) => s + x[1], 0) / t, alt: trail.slice(1).reduce((s, x) => s + x[2], 0) / t }; } start = null;
};
view.addEventListener('pointerup', lift); view.addEventListener('pointercancel', lift);
let over = 0; function hover(e) { wake(); if (e.pointerType !== 'mouse' || performance.now() - over < 60 || !scene.sky) return; over = performance.now(); view.classList.toggle('over', !!scene.pick(e.offsetX, e.offsetY)); }
view.addEventListener('dblclick', e => { const w = scene.pick(e.offsetX, e.offsetY); if (w) { choose(w); closer(); } else zoom(.6, e.offsetX, e.offsetY); });
// The wheel, two fingers on a trackpad and Safari's own gesture change the view of the sky and never the size of the page
stage.addEventListener('wheel', e => { if (e.target.closest('.ob-card,.ob-sheet')) { if (e.ctrlKey) e.preventDefault(); return; } e.preventDefault(); const r = view.getBoundingClientRect(); zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaMode ? e.deltaY * 24 : e.deltaY)) * (e.ctrlKey ? .011 : .0028)), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
let grip = 1; for (const t of ['gesturestart', 'gesturechange', 'gestureend']) stage.addEventListener(t, e => { e.preventDefault(); if (fingers.size) return; if (t === 'gesturechange') zoom(grip / e.scale); grip = t === 'gesturestart' ? 1 : e.scale; }, { passive: false });
stage.addEventListener('touchmove', e => { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); }, { passive: false });

view.addEventListener('keydown', e => {
  if (e.metaKey || e.altKey || e.ctrlKey) return; const k = scene.look, turn = k.fov * (e.shiftKey ? .3 : .09), K = e.key; let did = true;
  if (K === 'ArrowLeft') k.az -= turn / Math.max(.17, Math.cos(k.alt * rad)); else if (K === 'ArrowRight') k.az += turn / Math.max(.17, Math.cos(k.alt * rad)); else if (K === 'ArrowUp') k.alt += turn; else if (K === 'ArrowDown') k.alt -= turn;
  else if (K === '+' || K === '=') zoom(.8); else if (K === '-' || K === '_') zoom(1.25); else if (K === ' ') play(); else if (K === ',') step(-1); else if (K === '.') step(1); else if (K === 'n' || K === 'N') live(); else if (K === 'f' || K === 'F') full();
  else if (K === '/') sheet('find'); else if (K === 'l' || K === 'L') sheet('layers'); else if (K === 'd' || K === 'D') sheet('when'); else if (K === 'c' || K === 'C') choose(scene.pick(scene.w / 2, scene.h / 2, true)); else if (K === 'Escape') { if (S.card) choose(null); else did = false; } else did = false;
  if (did) { e.preventDefault(); if (K.startsWith('Arrow')) { glide = spin = null; follow(false); clearTimeout(said); said = setTimeout(() => tell(facing()), 700); } dirty = true; wake(); }
}); let said = 0;
const facing = () => { const k = scene.look; return tr(`Looking ${wind(k.az, L)}, ${Math.round(k.alt)} degrees up, ${k.fov < 10 ? n1(k.fov) : Math.round(k.fov)} degrees wide.`, `Mirando al ${wind(k.az, L)}, a ${Math.round(k.alt)} grados de altura, ${k.fov < 10 ? n1(k.fov) : Math.round(k.fov)} grados de ancho.`); };
const tell = t => { $('ob-tell').textContent = t; };

// ---- the card about what was chosen
const title = w => w.type === 'body' ? BODY[w.id][L] : w.type === 'figure' ? w.id && scene.data.figs.find(f => f.id === w.id).name : w.type === 'star' ? nameOf(w.id) : tr('A star without a name', 'Una estrella sin nombre');
const conOf = id => scene.data.figs.find(f => f.id === id)?.name || id;
const nameOf = i => { const s = scene.data.byStar.get(i); return s ? s.name || `${s.letter} ${conOf(s.con)}` : tr('A star without a name', 'Una estrella sin nombre'); };
function follow(on) { S.follow = on; const b = $('ob-follow'); if (b) b.setAttribute('aria-pressed', on); }
function choose(w, quiet) {
  S.card = w; const same = scene.picked; scene.picked = w; if (w?.type === 'figure' || same?.type === 'figure') scene.shapes(); follow(false); $('ob-card').hidden = !w; stage.classList.toggle('has-card', !!w); dirty = true; low(); if (!w) { tell(tr('Nothing chosen.', 'Nada elegido.')); return; }
  if (!quiet) shut(); fill(true); low(); tell(`${title(w)}. ${$('ob-where').textContent}`);
}
function closer() {
  const w = S.card; if (!w) return; const b = w.type === 'body' ? scene.all[w.id] : null, fov = b ? (w.id === 'jupiter' ? .42 : Math.max(.012, b.size / rad * (w.id === 'saturn' ? 7 : w.id === 'sun' ? 6 : 3.4))) : w.type === 'figure' ? 42 : 5; follow(true); aim(w, Math.max(.08, fov));
}
const when = d => { const c = local(S.place, d), h = local(S.place, S.d); return clock(c) + (c.day !== h.day ? ` (${c.day} ${MONTHS[L][c.month - 1].slice(0, 3)})` : ''); };
const day = d => { const c = local(S.place, d); return `${date(c, L)}, ${clock(c)}`; };
let filled = 0, sums = null;
// What has a page in the Celestial Codex. A constellation leads to the thing in it that has one
const CODEX = { ...Object.fromEntries(['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn'].map(k => [k, k])), Sirius: 'sirius', Betelgeuse: 'betelgeuse', Polaris: 'polaris', Alcyone: 'pleiades', Ori: 'orion-nebula', Tau: 'crab', Sgr: 'milky-way', And: 'andromeda' };
function fill(fresh) {
  const w = S.card; if (!w) return; const v = scene.spot(w), h = stand(v), b = w.type === 'body' ? scene.all[w.id] : null, up = h.alt > -.3;
  $('ob-where').textContent = up ? tr(`${Math.max(0, Math.round(h.alt))}° above the horizon, in the ${wind(h.az, L)}`, `${Math.max(0, Math.round(h.alt))}° sobre el horizonte, al ${wind(h.az, L)}`) : tr('Below the horizon now', 'Ahora bajo el horizonte');
  if (!fresh && sums && Math.abs(sums.d - S.d) < .02 && sums.lat === S.place.lat) return; if (!fresh && S.playing && performance.now() - filled < 400) return; filled = performance.now(); sums = { d: S.d, lat: S.place.lat };
  $('ob-name').textContent = title(w); const kind = $('ob-kind'), list = $('ob-facts'), more = $('ob-more'); list.textContent = ''; more.textContent = ''; const row = (a, b_) => { list.append(make('dt', a), make('dd', b_)); };
  $('ob-closer').textContent = w.type === 'figure' ? tr('Center it', 'Centrarla') : tr('Look closer', 'Ver de cerca');
  if (w.type !== 'figure') { const p = passes(b ? w.id : v, S.d, S.place.lat, S.place.lon); if (p.always) row(tr('Today', 'Hoy'), tr('never sets here', 'aquí no se pone')); else if (p.never) row(tr('Today', 'Hoy'), tr('does not rise here', 'aquí no sale')); else { if (p.rise !== null) row(tr('Next rises', 'Próxima salida'), when(p.rise)); if (p.top !== null) row(tr('Highest', 'Más alto'), `${when(p.top)}, ${Math.round(p.topAlt)}°`); if (p.set !== null) row(tr('Next sets', 'Próxima puesta'), when(p.set)); } }
  if (b) {
    kind.textContent = w.id === 'sun' ? tr('Our star', 'Nuestra estrella') : w.id === 'moon' ? tr('The earth’s moon', 'La luna de la Tierra') : tr('Planet', 'Planeta');
    row(tr('Distance', 'Distancia'), w.id === 'moon' ? `${n0(b.dist * 149597870.7)} km` : `${n0(b.dist * 149.5978707)} ${tr('million km', 'millones de km')}`); if (w.id !== 'moon') { const m = b.dist * 8.316746; row(tr('Its light takes', 'Su luz tarda'), m < 60 ? `${n0(m)} ${tr('minutes', 'minutos')}` : `${n1(m / 60)} ${tr('hours', 'horas')}`); }
    if (w.id !== 'sun') row(tr('Lit side', 'Parte iluminada'), `${Math.round(b.lit * 100)}%`); row(tr('Brightness', 'Brillo'), `${tr('magnitude', 'magnitud')} ${n1(b.mag)}`); const wide = b.size * 2 / rad; row(tr('Width in the sky', 'Tamaño en el cielo'), wide > .1 ? `${n1(wide, 2)}°` : `${n1(wide * 3600)}″`);
    const link = (d, text) => { const x = make('button', text, 'ob-jump'); x.type = 'button'; x.addEventListener('click', () => { setTime(d); aim(w, Math.min(scene.look.fov, 3)); follow(true); fill(true); say(); }); more.append(x); };
    if (w.id === 'sun') { more.append(make('p', tr('Never look at the sun with your eyes or a telescope. Here you can.', 'Nunca mires al Sol con tus ojos ni con un telescopio. Aquí sí puedes.'), 'ob-warn')); if (!S.playing) { const e = sunEclipse(S.d, S.place.lat, S.place.lon, 1, 25); if (e && e.top < LAST) link(e.top, `${tr('Next eclipse here', 'Próximo eclipse aquí')}: ${day(e.top)}, ${e.kind === 'total' ? tr('total', 'total') : e.kind === 'ring' ? tr('ring', 'anular') : `${Math.round(e.big * 100)}%`}`); } }
    if (w.id === 'moon' && !S.playing) { link(phase(S.d, 180), `${tr('Next full moon', 'Próxima luna llena')}: ${day(phase(S.d, 180))}`); link(phase(S.d, 0), `${tr('Next new moon', 'Próxima luna nueva')}: ${day(phase(S.d, 0))}`); const e = moonEclipse(S.d); if (e && e.top < LAST) link(e.top, `${tr('Next eclipse of the moon', 'Próximo eclipse de Luna')}: ${day(e.top)}, ${e.kind === 'total' ? 'total' : tr('partial', 'parcial')}`); }
    if (w.id === 'jupiter') more.append(make('p', tr('Look closer to see the four moons that Galileo found.', 'Acércate para ver las cuatro lunas que encontró Galileo.')));
  } else if (w.type === 'figure') { const f = scene.data.figs.find(x => x.id === w.id); kind.textContent = `${tr('Constellation', 'Constelación')}: ${MEANING(f, L)}`; const first = scene.data.names.find(s => s.con === f.id); if (first) row(tr('Brightest star', 'Estrella más brillante'), nameOf(first.i)); more.append(make('p', tr('The lines are one tradition’s drawing, agreed on by Western astronomers in the 1900s. Other peoples joined these stars differently.', 'Las líneas son el dibujo de una sola tradición, acordado por los astrónomos occidentales en el siglo XX. Otros pueblos unieron estas estrellas de otra manera.'))); }
  else {
    const set = w.type === 'star' ? scene.data.set : scene.deep, warm = n0(Math.round((heat(set.color[w.id]) - 273) / 100) * 100), s = w.type === 'star' ? scene.data.byStar.get(w.id) : null; kind.textContent = s ? [s.name && s.letter ? `${s.letter} ${conOf(s.con)}` : '', tr('star', 'estrella')].filter(Boolean).join(', ') : tr('From the Hipparcos catalogue', 'Del catálogo Hipparcos');
    row(tr('Brightness', 'Brillo'), `${tr('magnitude', 'magnitud')} ${n1(set.mag[w.id], 2)}`); if (s?.ly) row(tr('Distance', 'Distancia'), `${s.ly < 100 ? n1(s.ly) : n0(s.ly)} ${tr('light years', 'años luz')}`); row(tr('Surface', 'Superficie'), tr(`about ${warm} °C`, `unos ${warm} °C`)); if (s?.hip) row('Hipparcos', String(s.hip));
    if (s?.ly && s.ly < 2100) { const y = yearOf(S.d) - s.ly; if (y > -3000) more.append(make('p', tr(`The light you see left it around ${year(Math.round(y), L)}.`, `La luz que ves salió de ella hacia ${ES && y > 0 ? 'el año ' : ''}${year(Math.round(y), L)}.`))); }
  }
  const page = CODEX[w.type === 'star' ? scene.data.byStar.get(w.id)?.name : w.id]; if (page) { const x = make('a', tr('Read about it in the Codex', 'Léelo en el Códice'), 'ob-jump'); x.href = `codex/${page}.html`; more.append(x); }
}
$('ob-shut').addEventListener('click', () => { choose(null); view.focus({ preventScroll: true }); }); $('ob-closer').addEventListener('click', closer); $('ob-follow').addEventListener('click', () => { follow(!S.follow); if (S.follow) aim(S.card); });

// ---- the sheets: place and time, search, layers. One at a time
let open = null; const doors = { when: $('ob-when'), find: $('ob-find'), layers: $('ob-layers') };
function sheet(name) { if (open === name) { shut(true); return; } shut(); open = name; const s = $('ob-sheet-' + name); s.hidden = false; doors[name].setAttribute('aria-expanded', 'true'); stage.classList.add('has-sheet'); if (name === 'when') fillForm(); if (name === 'find') { $('ob-q').value = ''; look(); } (s.querySelector('[data-first]') || s).focus({ preventScroll: true }); wake(); }
function shut(back) { if (!open) return; $('ob-sheet-' + open).hidden = true; doors[open].setAttribute('aria-expanded', 'false'); stage.classList.remove('has-sheet'); if (back) doors[open].focus({ preventScroll: true }); open = null; }
for (const [n, b] of Object.entries(doors)) b.addEventListener('click', () => sheet(n)); for (const b of all('[data-shut]')) b.addEventListener('click', () => shut(true));
stage.addEventListener('keydown', e => { if (e.key === 'Escape' && open) { e.stopPropagation(); shut(true); } }, true); view.addEventListener('pointerdown', () => shut());

const F = id => $('ob-f-' + id), pick = F('place');
for (const p of [...PLACES].sort((a, b) => a[L].localeCompare(b[L], L))) { const o = make('option', p[L]); o.value = p.en; pick.append(o); } pick.append(Object.assign(make('option', tr('Another place', 'Otro lugar')), { value: '' }));
MONTHS[L].forEach((m, i) => F('month').append(Object.assign(make('option', m), { value: i + 1 })));
let draft = null;
function fillForm() { const c = local(S.place, S.d); draft = S.place; pick.value = PLACES.includes(S.place) ? S.place.en : ''; F('lat').value = S.place.lat.toFixed(2); F('lon').value = S.place.lon.toFixed(2); F('day').value = c.day; F('month').value = c.month; F('year').value = c.year > 0 ? c.year : 1 - c.year; F('era').value = c.year > 0 ? 'ce' : 'bce'; F('time').value = clock(c); $('ob-f-say').textContent = ''; clockNote(); }
function clockNote() { $('ob-f-clock').textContent = civil(draft, S.d) ? tr('Times are the clock time of this place.', 'Las horas son las del reloj de este lugar.') : tr('Times are the sun’s own time at this place: noon is when the sun stands highest.', 'Las horas son las del Sol en este lugar: el mediodía es cuando el Sol está más alto.'); }
pick.addEventListener('change', () => { const p = PLACES.find(x => x.en === pick.value); if (p) { draft = p; F('lat').value = p.lat.toFixed(2); F('lon').value = p.lon.toFixed(2); clockNote(); } else F('lat').focus(); });
for (const k of ['lat', 'lon']) F(k).addEventListener('input', () => { pick.value = ''; draft = { en: '', es: '', lat: +F('lat').value, lon: +F('lon').value, zone: null }; clockNote(); });
F('here').addEventListener('click', () => {
  if (!navigator.geolocation) { $('ob-f-say').textContent = tr('This browser cannot tell where it is.', 'Este navegador no puede decir dónde está.'); return; } $('ob-f-say').textContent = tr('Asking your browser…', 'Preguntando a tu navegador…');
  navigator.geolocation.getCurrentPosition(p => { const lat = Math.round(p.coords.latitude * 10) / 10, lon = Math.round(p.coords.longitude * 10) / 10; let zone = null; try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { /* the sun's time then */ } draft = { en: 'My place', es: 'Mi lugar', lat, lon, zone }; pick.value = ''; F('lat').value = lat.toFixed(2); F('lon').value = lon.toFixed(2); clockNote(); $('ob-f-say').textContent = tr('Rounded to about 10 km. It stays in this browser.', 'Redondeado a unos 10 km. Se queda en este navegador.'); },
    () => { $('ob-f-say').textContent = tr('Your browser did not share a place. Choose one from the list, or type the degrees.', 'Tu navegador no compartió un lugar. Elige uno de la lista o escribe los grados.'); }, { maximumAge: 6e5, timeout: 1e4 });
});
$('ob-form').addEventListener('submit', e => {
  e.preventDefault(); const say_ = t => { $('ob-f-say').textContent = t; }, lat = +F('lat').value, lon = +F('lon').value, y = Math.round(+F('year').value), Y = F('era').value === 'bce' ? 1 - y : y, m = +F('month').value, D = Math.round(+F('day').value), [h, mi] = (F('time').value || '0:0').split(':').map(Number);
  if (!F('lat').value || !F('lon').value || !num(lat, -90, 90) || !num(lon, -180, 180)) return say_(tr('Latitude runs from −90 to 90 and longitude from −180 to 180.', 'La latitud va de −90 a 90 y la longitud de −180 a 180.')); if (!(y >= 1) || Y < -2999 || Y > 3000) return say_(tr('This sky reaches from 3000 BCE to the year 3000.', 'Este cielo va del 3000 a. C. al año 3000.'));
  const d = moment_(draft, Y, m, D, h, mi), c = local(draft, d); if (c.day !== D || c.month !== m) return say_(Y === 1582 && m === 10 ? tr('The days from 5 to 14 October 1582 do not exist: the calendar skipped them.', 'Los días del 5 al 14 de octubre de 1582 no existen: el calendario se los saltó.') : tr('That month has no such day.', 'Ese mes no tiene ese día.'));
  const same = Math.abs(d - S.d) < 1 / 1440; S.place = draft; keep({ place: { ...draft } }); if (!same) setTime(d); S.playing = false; caption(null); bar(); shut(true); dirty = true; say();
});

const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); let index = null, moments = [], hits = [], at = -1;
function words() { const names = scene.data.names.filter(s => s.name).map(s => ({ t: s.name, k: `${tr('star in', 'estrella de')} ${conOf(s.con)}`, w: { type: 'star', id: s.i } })); return [...BODIES.map(n => ({ t: BODY[n][L], k: n === 'sun' ? tr('our star', 'nuestra estrella') : n === 'moon' ? tr('moon', 'luna') : tr('planet', 'planeta'), w: { type: 'body', id: n } })), ...scene.data.figs.map(f => ({ t: f.name, k: MEANING(f, L), w: { type: 'figure', id: f.id } })), ...names, ...moments.map(m => ({ t: m.title[L], k: tr('moment', 'momento'), m }))].map(x => ({ ...x, f: plain(x.t + ' ' + x.k) })); }
function look() {
  index ||= words(); const q = plain($('ob-q').value.trim()), list = $('ob-hits'); hits = q ? index.map(x => [x.f.startsWith(q) ? 0 : x.f.split(/[ ,]+/).some(p => p.startsWith(q)) ? 1 : x.f.includes(q) ? 2 : 9, x]).filter(x => x[0] < 9).sort((a, b) => a[0] - b[0]).slice(0, 8).map(x => x[1]) : index.filter(x => x.w?.type === 'body').slice(0, 7);
  at = -1; list.textContent = ''; hits.forEach((x, i) => { const o = make('li'); o.id = 'ob-hit-' + i; o.setAttribute('role', 'option'); o.setAttribute('aria-selected', 'false'); o.append(make('b', x.t), ' ', make('span', x.k)); o.addEventListener('pointerdown', e => e.preventDefault()); o.addEventListener('click', () => take(x)); list.append(o); }); $('ob-q').removeAttribute('aria-activedescendant'); $('ob-nohit').hidden = !!hits.length;
}
function take(x) { if (!x) return; shut(); if (x.m) { visit(x.m); view.focus({ preventScroll: true }); return; } choose(x.w); const wide = x.w.type === 'figure' ? 55 : 45; aim(x.w, Math.min(scene.look.fov, wide) < 12 ? wide : Math.min(scene.look.fov, wide)); view.focus({ preventScroll: true }); }
$('ob-q').addEventListener('input', look); $('ob-q').addEventListener('keydown', e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const o = [...$('ob-hits').children]; if (!o.length) return; o[at]?.setAttribute('aria-selected', 'false'); at = (at + (e.key === 'ArrowDown' ? 1 : -1) + o.length) % o.length; o[at].setAttribute('aria-selected', 'true'); o[at].scrollIntoView({ block: 'nearest' }); $('ob-q').setAttribute('aria-activedescendant', o[at].id); } else if (e.key === 'Enter') { e.preventDefault(); take(hits[Math.max(0, at)]); } });

for (const box of all('[data-layer]')) { const k = box.dataset.layer; box.checked = k === 'day' ? !scene.layers.air : k === 'flat' ? kept.flat === true : !!scene.layers[k]; box.addEventListener('change', async () => {
  if (k === 'flat') { keep({ flat: box.checked }); await scene.paintWith(box.checked); } else { scene.layers[k === 'day' ? 'air' : k] = k === 'day' ? !box.checked : box.checked; const { figures, names, way, ground, air, grid, equator, ecliptic, kinds, doubt } = scene.layers; keep({ layers: { figures, names, way, ground, air, grid, equator, ecliptic, kinds, doubt } }); seeing(true); } dirty = true; }); }

// ---- moments that people wrote down
let told = null;
function caption(m) { told = m; const c = $('ob-caption'); c.hidden = !m; stage.classList.toggle('has-caption', !!m); if (!m) { low(); return; } $('ob-cap-title').textContent = m.title[L]; $('ob-cap-text').textContent = m.text[L]; $('ob-cap-note').textContent = m.note[L]; const s = $('ob-cap-src'); s.textContent = ''; for (const x of m.sources) { const li = make('li'), a = make('a', x.title); a.href = R.safeURL(x.url); a.rel = 'noopener'; a.lang = 'en'; li.append(a, `, ${x.who}. ${x.for[L]}.`); s.append(li); } low(); }
function visit(m) {
  const own = { figures: true, ...m.layers }; for (const [k, v] of Object.entries(own)) { scene.layers[k] = v; const b = document.querySelector(`[data-layer="${k}"]`); if (b) b.checked = v; } scene.layers.air = true; document.querySelector('[data-layer="day"]').checked = false;
  S.place = PLACES.find(p => Math.abs(p.lat - m.place.lat) < .05 && Math.abs(p.lon - m.place.lon) < .05) || { ...m.place, zone: { 'moon-landing': 'America/Chicago', 'eclipse-2024': 'America/Chicago' }[m.id] || null }; S.speed = m.play === 'day' ? 2 : m.id === 'galileo-first-night' ? 3 : 1; $('ob-speed').value = S.speed;
  S.playing = false; setTime(moment(...m.at)); scene.set({ d: S.d, lat: S.place.lat, lon: S.place.lon }); bar(); const w = m.aim ? { type: 'body', id: m.aim } : m.see ? { type: 'star', id: scene.data.names.find(s => s.name === m.see.star).i } : null; choose(w, true); $('ob-card').hidden = true; stage.classList.remove('has-card'); caption(m);
  if (m.aim) { follow(true); aim(w, m.look.fov); } else go(m.look); say(); history.replaceState(null, '', '#moment=' + m.id); stage.scrollIntoView({ block: 'start', behavior: calm.matches ? 'auto' : 'smooth' }); tell(`${m.title[L]}. ${m.text[L]}`);
}
$('ob-cap-shut').addEventListener('click', () => { caption(null); history.replaceState(null, '', location.pathname); });
for (const a of all('[data-moment]')) a.addEventListener('click', e => { const m = moments.find(x => x.id === a.dataset.moment); if (m) { e.preventDefault(); visit(m); view.focus({ preventScroll: true }); } });

// ---- the sky in words, for whoever cannot see it, and the small print of the hour
function say() {
  if (!scene.sky) return; scene.set({ d: S.d, lat: S.place.lat, lon: S.place.lon }); const c = local(S.place, S.d), box = $('ob-words'); box.textContent = ''; const sun = scene.sunAlt, light_ = sun > 0 ? tr('It is day.', 'Es de día.') : sun > -6 ? tr('It is dusk or dawn, and only the brightest planets show.', 'Es el crepúsculo y solo se ven los planetas más brillantes.') : sun > -18 ? tr('It is twilight, and the faint stars are still hidden.', 'Es el crepúsculo y las estrellas débiles siguen ocultas.') : tr('It is full night.', 'Es noche cerrada.');
  box.append(make('p', `${spot(S.place)}, ${date(c, L)}, ${clock(c)}. ${light_}`)); const up = [], down = []; for (const n of BODIES) { const h = stand(scene.all[n].at), name = BODY[n][L]; if (n === 'uranus' || n === 'neptune') continue; (h.alt > 0 ? up : down).push(h.alt > 0 ? `${name}: ${Math.round(h.alt)}°, ${wind(h.az, L)}${n === 'moon' ? `, ${Math.round(scene.all.moon.lit * 100)}% ${tr('lit', 'iluminada')}` : ''}` : name); }
  if (up.length) { const u = make('ul'); for (const x of up) u.append(make('li', x)); box.append(make('p', tr('Above the horizon, with height and direction:', 'Sobre el horizonte, con altura y dirección:')), u); } if (down.length) box.append(make('p', `${tr('Below it', 'Debajo')}: ${down.join(', ')}.`));
  if (sun < -6) { const high = scene.data.names.filter(s => s.name && s.mag < 1.6).map(s => [stand(star(scene.data.set, s.i, scene.sky.tt)), s]).filter(x => x[0].alt > 10).sort((a, b) => b[0].alt - a[0].alt).slice(0, 8); if (high.length) box.append(make('p', `${tr('Bright stars, highest first', 'Estrellas brillantes, de más alta a más baja')}: ${high.map(([h, s]) => `${s.name} (${Math.round(h.alt)}°, ${wind(h.az, L)})`).join('; ')}.`)); }
  if (scene.eclipse > 0) box.append(make('p', tr(`The moon covers ${Math.round(scene.eclipse * 100)}% of the sun.`, `La Luna cubre el ${Math.round(scene.eclipse * 100)}% del Sol.`)));
  const y = yearOf(S.d), u = unsure(y), sure = $('ob-sure'); sure.textContent = u < 30 ? tr('For this date the sky’s turning is known to within a few seconds.', 'Para esta fecha, el giro del cielo se conoce con un margen de pocos segundos.') : tr(`For this date we do not know exactly how far the earth had turned. The clock may be off by about ${u < 90 ? Math.round(u) + ' seconds' : Math.round(u / 60) + ' minutes'}, so rising times and the place of an eclipse are uncertain by as much. The stars’ places among each other are not affected.`, `Para esta fecha no sabemos con exactitud cuánto había girado la Tierra. El reloj puede errar en unos ${u < 90 ? Math.round(u) + ' segundos' : Math.round(u / 60) + ' minutos'}, así que las horas de salida y el lugar de un eclipse son igual de inciertos. La posición de unas estrellas respecto a otras no cambia.`);
}
let spoke = 0;
// The line that stays beside the sky: what kind of sky this is, which way it looks, and the names of what stands in it. Each name can be pressed
let saw = '', looked = 0;
function seeing(now) {
  const box = $('ob-seeing'); box.hidden = !scene.layers.kinds; if (box.hidden || !scene.sky || !now && performance.now() - looked < 350) return; looked = performance.now(); const k = scene.look, sun = scene.sunAlt, close = k.fov < 12;
  const hour = !scene.layers.air ? tr('The stars without daylight or air', 'Las estrellas sin luz del día ni aire') : scene.totality ? tr('A total eclipse of the sun', 'Un eclipse total de Sol') : sun > 0 ? tr('Daylight', 'Es de día') : sun > -6 ? tr('Dusk or dawn', 'Crepúsculo') : sun > -18 ? tr('Twilight', 'Crepúsculo, casi de noche') : tr('Full night', 'Noche cerrada');
  const view_ = close ? tr(`${hour}, close up: a piece of sky ${k.fov < 10 ? n1(k.fov) : Math.round(k.fov)}° wide`, `${hour}, de cerca: un trozo de cielo de ${k.fov < 10 ? n1(k.fov) : Math.round(k.fov)}° de ancho`) : k.alt > 75 ? tr(`${hour}, looking straight up`, `${hour}, mirando hacia arriba`) : tr(`${hour}, looking ${wind(k.az, L)}`, `${hour}, mirando al ${wind(k.az, L)}`), list = inView(scene, innerWidth < 760 ? 3 : 5), old = scene.doubtful ? margin(S.d, L) : '';
  const key = view_ + list.map(w => w.type + w.id).join() + old; if (key === saw) return; saw = key; dirty = true; $('ob-view-is').textContent = view_ + '.'; const ul = $('ob-view-has'), had = ul.contains(document.activeElement) ? document.activeElement.dataset.w : null; ul.textContent = '';
  for (const w of list) { const li = make('li'), b = make('button', title(w)); b.type = 'button'; b.dataset.w = w.type + w.id; b.append(' ', make('small', w.type === 'figure' ? tr('constellation', 'constelación') : w.type === 'star' ? tr('star', 'estrella') : w.id === 'sun' ? tr('our star', 'nuestra estrella') : w.id === 'moon' ? tr('our moon', 'nuestra luna') : tr('planet', 'planeta'))); b.addEventListener('click', () => choose(w)); li.append(b); ul.append(li); if (b.dataset.w === had) b.focus({ preventScroll: true }); }
  $('ob-view-none').hidden = !!list.length; const u = $('ob-view-old'); u.hidden = !old; if (old) u.textContent = tr(`Broken line: the clock of this century is unsure (${old}), so the whole sky may have been turned a little more or less.`, `Línea discontinua: el reloj de este siglo es incierto (${old}), así que todo el cielo pudo estar girado un poco más o un poco menos.`);
}
function top() { const c = local(S.place, S.d), t = `${spot(S.place)}`, w = `${date(c, L)}, ${clock(c)}`; if ($('ob-at').textContent !== t) $('ob-at').textContent = t; if ($('ob-date').textContent !== w) $('ob-date').textContent = w; const doubt = unsure(yearOf(S.d)); $('ob-doubt').hidden = doubt < 90; if (doubt >= 90) $('ob-doubt').textContent = tr(`give or take ${Math.round(doubt / 60)} min`, `unos ${Math.round(doubt / 60)} min de margen`); }

// ---- buttons, sleep and the loop
SPEEDS.forEach((s, i) => $('ob-speed').append(Object.assign(make('option', s[L]), { value: i }))); $('ob-speed').addEventListener('change', e => { S.speed = +e.target.value; from = S.d; steps = 0; gone = 0; if (S.live && S.speed) play(true); });
$('ob-play').addEventListener('click', () => { if (S.live && !S.speed) { S.speed = 1; $('ob-speed').value = 1; } play(); }); $('ob-back').addEventListener('click', () => step(-1)); $('ob-fwd').addEventListener('click', () => step(1)); $('ob-now').addEventListener('click', () => { live(); caption(null); });
$('ob-in').addEventListener('click', () => zoom(.7)); $('ob-out').addEventListener('click', () => zoom(1.42));
const canFull = document.fullscreenEnabled || document.webkitFullscreenEnabled; function full() { const on = document.fullscreenElement || document.webkitFullscreenElement; if (stage.classList.contains('wide') || on) { stage.classList.remove('wide'); document.documentElement.classList.remove('ob-wide'); if (on) (document.exitFullscreen || document.webkitExitFullscreen).call(document); } else if (canFull) Promise.resolve((stage.requestFullscreen || stage.webkitRequestFullscreen).call(stage)).catch(widen); else widen(); fit(); }
function widen() { stage.classList.add('wide'); document.documentElement.classList.add('ob-wide'); fit(); }  // an iPhone has no full screen for pages, so the sky fills the window
$('ob-full').addEventListener('click', full);
let asleep = 0; function wake() { moved = performance.now(); if (asleep) { asleep = 0; stage.classList.remove('asleep'); } } for (const t of ['pointermove', 'pointerdown', 'keydown', 'focusin']) stage.addEventListener(t, wake, { passive: true });
function fit() { const r = view.getBoundingClientRect(); if (r.width && r.height) { scene.size(r.width, r.height); dirty = true; } } new ResizeObserver(fit).observe(view);
let seen = true; new IntersectionObserver(x => { seen = x.at(-1).isIntersecting; }).observe(stage);
scene.onlost = () => { $('ob-status').hidden = false; $('ob-status').textContent = tr('The graphics card stopped. Drawing without 3D until it is back.', 'La tarjeta gráfica se detuvo. Dibujamos sin 3D hasta que vuelva.'); setTimeout(() => { if (scene.lost) { scene.lost = false; scene.paintWith(true).then(() => { dirty = true; }); } }, 2500); };
scene.onback = () => { $('ob-status').hidden = true; dirty = true; };
let last = 0, drawn = 0, slow = 0, fine = 0;
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (t - last) / 1000); last = t; if (!seen || document.hidden || !scene.sky && !scene.data) return;
  run(dt); move(dt); const twinkle = !calm.matches && !scene.flat && scene.sunAlt < -4 && scene.look.fov > 8; if (!dirty && !(twinkle && t - drawn > 45)) { seeing(); idle(t); return; }
  if (t - drawn < 40 && dirty && (glide || spin || S.playing || fingers.size)) { if (dt > .034) slow++; else fine++; if (slow + fine > 50) { const s = scene.sharp || 1; if (slow > 25 && s > .5) { scene.sharp = s * .8; fit(); } slow = fine = 0; } } else if (dirty && dt > .06) slow++;
  dirty = false; drawn = t; scene.set({ d: S.d, lat: S.place.lat, lon: S.place.lon }); scene.covered = covered(view, '#ob-when', '#ob-view-is', '#ob-view-has', '.ob-head h1', '#ob-view-old'); scene.render(calm.matches ? 0 : t / 1000 % 1e4); top(); seeing(); if (S.card && !$('ob-card').hidden) fill(); if (t - spoke > 4000 && (S.playing || S.live && t - spoke > 60000)) { spoke = t; say(); } idle(t);
}
function idle(t) { if (!asleep && t - moved > 5200 && !open && !S.card && !stage.matches(':focus-within:has(:focus-visible)')) { asleep = 1; stage.classList.add('asleep'); } }

function asked() {  // the address names a night (#moment=) or a thing to look at (#see=)
  const q = new URLSearchParams(location.hash.slice(1)), m = moments.find(x => x.id === q.get('moment')), see = q.get('see'); if (m) { if (m !== told) visit(m); return; } if (!see) return;
  const w = BODIES.includes(see) ? { type: 'body', id: see } : scene.data.figs.some(f => f.id === see) ? { type: 'figure', id: see } : (s => s && { type: 'star', id: s.i })(scene.data.names.find(s => plain(s.name || '') === plain(see))); if (w) { choose(w); aim(w, 45); }
}
(async () => {
  try { const [m] = await Promise.all([count(fetch('data/observatory/moments.json' + new URL(import.meta.url).search).then(r => r.json())), scene.open()]); moments = m; } catch (e) { console.error(e); failed(stage); stage.classList.add('failed'); $('ob-status').hidden = false; $('ob-status').textContent = tr('The sky could not be fetched. Check your connection and load the page again.', 'No se pudo cargar el cielo. Revisa tu conexión y vuelve a cargar la página.'); return; }
  Promise.all(['500 14px', 'italic 14px'].map(f => document.fonts?.load(f + ' "Source Serif 4"'))).then(() => { dirty = true; }); fit(); tonight(); scene.set({ d: S.d, lat: S.place.lat, lon: S.place.lon }); scene.look.az = best(); scene.look.alt = 26; bar(); top(); say(); opened(stage); moved = performance.now();
  asked();
  requestAnimationFrame(frame); document.body.dataset.ready = 'yes';
})();
window.addEventListener('hashchange', asked);
export { scene, S, setTime, choose, closer, visit };
