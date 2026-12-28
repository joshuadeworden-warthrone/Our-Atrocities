// The Celestial Globe: turn it, tip it, climb inside it. The words stand in the page (scripts/build_globe.py); globe.js does the reckoning, draw-globe.js the drawing. Nothing is kept: the page forgets everything when it is closed.
import { follow, opened, failed } from './loading.js';
import { unpack, star, figures } from './catalog.js';
import { mul, rad, unit, cross, dot } from './frames.js';
import { century, spread, spot, course, sun, stand, eye, SHOWS } from './globe.js';
import { Globe } from './draw-globe.js';
import { MEANING, wind, year as named } from './words.js';
import { guess } from './places.js';

const R = window.OAResearch, ES = R.lang() === 'es', L = ES ? 'es' : 'en', tr = (en, es) => ES ? es : en, $ = id => document.getElementById(id), all = (q, from = document) => [...from.querySelectorAll(q)];
if (ES) { document.documentElement.lang = 'es'; for (const e of all('[data-es]')) e.textContent = e.dataset.es; for (const e of all('[data-es-label]')) { e.setAttribute('aria-label', e.dataset.esLabel); if (e.title) e.title = e.dataset.esLabel; } }
$('tt-lang').value = L; $('tt-lang').addEventListener('change', e => { if (R.write(R.keys.lang, e.target.value)) location.reload(); });
const stage = $('tt-stage'), view = $('tt-view'), calm = matchMedia('(prefers-reduced-motion: reduce)'), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = (v, n) => (v % n + n) % n;
const S = { x: null, set: null, pick: null, playing: false }; let list = [], globe, data, dirty = false, glide = null, spin = 0, hold = null, said = '';
const num = (v, k = 0) => v.toLocaleString(L, { minimumFractionDigits: k, maximumFractionDigits: k }), clock = h => new Date(Date.UTC(2000, 0, 1, 0, Math.round(h * 60) % 1440)).toLocaleTimeString(ES ? 'es' : 'en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' }), date = d => new Date(Date.UTC(2027, 0, 1 + Math.round(d))).toLocaleDateString(ES ? 'es' : 'en-US', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const spanned = h => { const m = Math.round(h * 60); return tr(`${Math.floor(m / 60)} h ${m % 60} min`, `${Math.floor(m / 60)} h ${m % 60} min`); }, north = v => Math.abs(v) < .05 ? tr('equator', 'ecuador') : `${num(Math.abs(v), v % 1 ? 1 : 0)}° ${v > 0 ? tr('north', 'norte') : tr('south', 'sur')}`;
const SLIDERS = [['lat', tr('Latitude', 'Latitud'), -90, 90, .1, north], ['day', tr('Day', 'Día'), 0, 364, 1, date], ['hour', tr('Sun hour', 'Hora solar'), 0, 24, .01, clock], ['year', tr('Year', 'Año'), -2999, 3000, 1, v => named(v, L)]];

// ---- the stars of a year. Turning the globe does not move them on it; only the centuries do
function sky(set, figs, names) {
  let was = null, made = null; const n = [...set.mag].findIndex(m => m >= 4.6), used = Math.max(n, ...figs.flatMap(f => f.pairs)) + 1;
  const of = y => { if (y !== was) { const m = century(y), t = spread(y); made = Array.from({ length: used }, (_, i) => unit(mul(m, star(set, i, t)))); was = y; } return { set: made, m: set.mag }; };
  return { figs, names, of, middle: id => { const f = figs.find(x => x.id === id); return unit([0, 1, 2].map(k => [...new Set(f.pairs)].reduce((s, i) => s + made[i][k], 0))); } };
}
const chosen = () => { const { set } = data.of(S.set.year); return S.pick && spot(S.pick.type === 'star' ? set[S.pick.i] : data.middle(S.pick.id)); };

// ---- the readings
function rows() {
  const p = chosen(), s = S.set, c = course(p || sun(s.day), s), high = [tr('Highest', 'Más alto'), c.high > 0 ? tr(`${num(c.high)}° up at ${clock(c.top)}`, `a ${num(c.high)}°, ${clock(c.top)}`) : tr('stays below the ring', 'queda bajo el anillo')];
  const now = [p ? S.pick.name : tr('The sun now', 'El Sol ahora'), c.now >= 0 ? tr(`${num(c.now)}° up`, `a ${num(c.now)}° de altura`) : tr('below the horizon', 'bajo el horizonte')];
  if (c.always) return [now, [tr('Here it', 'Aquí'), tr('never sets', 'nunca se pone')], high]; if (c.never) return [now, [tr('Here it', 'Aquí'), tr('never rises', 'nunca sale')]];
  return [now, [tr('Rises', 'Sale'), clock(c.rise)], high, [tr('Sets', 'Se pone'), clock(c.set)], [p ? tr('Stays up', 'Está arriba') : tr('Daylight', 'Luz del día'), spanned(c.hours)]];
}
function line() {  // what the globe says when no view speaks for it
  const s = S.set, c = course(sun(s.day), s); return s.side === 'in' ? tr(`You look ${wind(wrap(s.az, 360), 'en')} from the middle of the globe. This is the sky as you would see it.`, `Miras al ${wind(wrap(s.az, 360), 'es')} desde el centro del globo. Así verías el cielo.`)
    : c.now > 0 ? tr('The sun is above the ring: it is day here, and its light hides the stars.', 'El Sol está sobre el anillo: aquí es de día y su luz oculta las estrellas.') : c.now > -18 ? tr('The sun is just below the ring: twilight.', 'El Sol está justo bajo el anillo: crepúsculo.') : tr('The sun is well below the ring: night. Everything above the ring can be seen.', 'El Sol está muy por debajo del anillo: es de noche. Todo lo que hay sobre el anillo se ve.');
}
const text = (e, t) => { if (e.textContent !== t) e.textContent = t; };
function show() {
  if (!S.x) return; const s = S.set; globe.draw(s, S.x.look, S.pick); const out = S.rows = rows(), dl = $('tt-numbers');
  while (dl.children.length > out.length) dl.lastChild.remove(); out.forEach(([a, v], i) => { let box = dl.children[i]; if (!box) { box = document.createElement('div'); box.append(document.createElement('dt'), document.createElement('dd')); dl.append(box); } text(box.firstChild, a); text(box.lastChild, v); });
  text($('lab-now'), said || line()); for (const [id, , , , , f] of SLIDERS) { const i = $('lab-' + id), o = i.parentElement.querySelector('output'); if (+i.value !== s[id]) i.value = s[id]; const t = f(s[id]); i.setAttribute('aria-valuetext', t); text(o, t); }
  for (const [id, on] of [['gl-side', s.side === 'in'], ['gl-rings', s.rings]]) $(id).setAttribute('aria-pressed', !!on); $('gl-rings').disabled = s.side === 'in';
}
function tell() { show(); dirty = false; text($('tt-tell'), S.rows.map(x => x.join(': ')).join('. ')); }

// ---- changing it
const looser = ['lat', 'day', 'year'];  // a text about a place, a day or a century no longer holds when one of them is changed; it holds while the globe is turned
function put(id, v) { S.set[id] = v; if (looser.includes(id)) unsay(); dirty = true; }
function unsay() { if (!said) return; said = ''; for (const b of all('[data-look]')) b.setAttribute('aria-pressed', 'false'); }
function turnBy(hours) { const s = S.set, h = s.hour + hours; s.hour = wrap(h, 24); if (h < 0 || h >= 24) s.day = wrap(s.day + Math.floor(h / 24), 365); dirty = true; }
function play(on = !S.playing) { S.playing = on; spin = 0; glide = null; const b = $('tt-play'); b.classList.toggle('on', on); text(b.lastElementChild, on ? tr('Stop', 'Parar') : tr('Let it turn', 'Girar solo')); if (!on) tell(); }
$('tt-play').addEventListener('click', () => play());
function side(to) { S.set.side = to; S.set.zoom = 1; if (to === 'in') { const p = chosen(); if (p) face(p, S.set); else S.set.up = Math.max(15, S.set.up); } else { S.set.up = clamp(S.set.up, -60, 80); } dirty = true; }
function face(p, s) { const c = Math.cos(p.dec * rad), v = mul(stand(s), [c * Math.cos(p.ra * rad), c * Math.sin(p.ra * rad), Math.sin(p.dec * rad)]); s.az = wrap(Math.atan2(v[0], v[1]) / rad, 360); s.up = clamp(Math.asin(clamp(v[2], -1, 1)) / rad, -80, 80); }
$('gl-side').addEventListener('click', () => { unsay(); side(S.set.side === 'in' ? 'out' : 'in'); tell(); });
$('gl-rings').addEventListener('click', () => { unsay(); S.set.rings = !S.set.rings; tell(); });
$('lab-reset').addEventListener('click', () => choose(S.x));
for (const [id, k] of [['gl-more', 1.3], ['gl-less', 1 / 1.3]]) $(id).addEventListener('click', () => zoom(k));
function zoom(k) { S.set.zoom = clamp(S.set.zoom * k, .8, S.set.side === 'in' ? 5 : 3.2); dirty = true; }
function pick(p, turnTo) { S.pick = p; $('gl-find').value = p ? (p.type === 'star' ? 's' + p.i : 'f' + p.id) : ''; if ($('gl-find').selectedIndex < 0) $('gl-find').value = ''; if (p && turnTo) face(chosen(), S.set); tell(); }
const byStar = name => { const x = data.names.find(n => n.name === name); return x && { type: 'star', i: x.i, name: x.name }; };
$('gl-find').addEventListener('change', e => { const v = e.target.value; unsay(); pick(!v ? null : v[0] === 's' ? { type: 'star', i: +v.slice(1), name: data.names.find(n => n.i === +v.slice(1)).name } : figure(v.slice(1)), true); });
const figure = id => { const f = data.figs.find(x => x.id === id); return { type: 'figure', id, name: `${f.name} (${MEANING(f, L)})` }; };

// A view worth trying: the globe swings there, or is there at once for those who asked for less motion
function go(i, b) {
  const l = S.x.looks[i], to = { ...S.set, zoom: 1, ...l.set }; delete to.star; if (S.playing) play(false); spin = 0; unsay(); if ('star' in l.set) pick(l.set.star ? byStar(l.set.star) : null); if (to.side === 'in') to.rings = false;
  const r = view.getBoundingClientRect(); if (r.top < 0 || r.top > innerHeight * .6) stage.scrollIntoView({ block: 'start', behavior: calm.matches ? 'auto' : 'smooth' });  // on a phone the views stand under the globe
  const from = { ...S.set }, inOut = to.side !== from.side; S.set.side = to.side; S.set.rings = to.rings; if (to.side === 'in') { const keep = S.set; S.set = to; const p = chosen(); if (p) face(p, to); S.set = keep; }
  said = l.say[L]; for (const o of all('[data-look]')) o.setAttribute('aria-pressed', o === b); if (calm.matches || inOut) { Object.assign(S.set, to); tell(); return; }
  const short = (a, b, n) => a + wrap(b - a + n / 2, n) - n / 2; glide = { t: 0, from, to: { ...to, az: short(from.az, to.az, 360), hour: short(from.hour, to.hour, 24) }, end: to };
}
document.addEventListener('click', e => { const b = e.target.closest('[data-look]'); if (b && list.length) { go(+b.dataset.look, b); return; } const c = e.target.closest('[data-case]'); if (!c || !list.length || e.ctrlKey || e.metaKey) return; e.preventDefault(); choose(list.find(x => x.id === c.dataset.case)); $('tt-panel').scrollTop = 0; });

// ---- the hand: on the ball it turns the globe, beside it, it walks around the stand
view.addEventListener('pointerdown', e => { if (e.button) return; const r = view.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; view.setPointerCapture(e.pointerId); if (hold) { hold.two = { id: e.pointerId, x, y }; hold.gap = Math.hypot(x - hold.x, y - hold.y); return; } if (S.playing) play(false); glide = null; spin = 0; hold = { id: e.pointerId, x, y, x0: x, y0: y, far: 0, ball: S.set.side === 'out' && Math.hypot(x - globe.cx, y - globe.cy) < globe.R, t: e.timeStamp }; });
const pull = () => { const s = S.set, e = eye(s.az, s.up), P = [0, -Math.cos(s.lat * rad), -Math.sin(s.lat * rad)], k = dot(cross(P, e.f), e.right); return (k < 0 ? -1 : 1) * Math.max(.4, Math.abs(k)); };  // which way the near side goes when the hours run
view.addEventListener('pointermove', e => {
  if (!hold) return; const r = view.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, s = S.set;
  if (hold.two) { const p = hold.id === e.pointerId ? hold : hold.two; p.x = x; p.y = y; const gap = Math.hypot(hold.x - hold.two.x, hold.y - hold.two.y); if (hold.gap > 10) zoom(gap / hold.gap); hold.gap = gap; hold.far = 99; return; }
  if (e.pointerId !== hold.id) return; const dx = x - hold.x, dy = y - hold.y; hold.far = Math.max(hold.far, Math.hypot(x - hold.x0, y - hold.y0)); if (hold.far < 5) return; const deg = 1 / globe.R / rad;
  if (s.side === 'in') { s.az = wrap(s.az - dx * deg * 2 / Math.max(.25, Math.cos(s.up * rad)), 360); s.up = clamp(s.up + dy * deg * 2, -85, 85); }
  else { if (hold.ball) { const h = dx * deg / pull() / 15; turnBy(h); spin = h / Math.max(8, e.timeStamp - hold.t) * 1000; } else s.az = wrap(s.az + dx * deg * .8, 360); s.up = clamp(s.up + dy * deg * .8, -80, 85); }
  hold.x = x; hold.y = y; hold.t = e.timeStamp; dirty = true;
});
const drop = e => { if (!hold) return; if (hold.two) { if (e.pointerId === hold.id) Object.assign(hold, { id: hold.two.id, x: hold.two.x, y: hold.two.y }); hold.two = null; hold.ball = false; return; } if (e.pointerId !== hold.id) return; const h = hold; hold = null; if (h.far < 5 && e.type === 'pointerup') { spin = 0; tap(h.x0, h.y0); } else if (calm.matches || e.timeStamp - h.t > 80) { spin = 0; tell(); } };
view.addEventListener('pointerup', drop); view.addEventListener('pointercancel', drop);
function tap(x, y) {  // a named star first, then a figure's name
  let best = null, gap = 24; if (S.x.look.stars && !(S.set.rings && S.set.side === 'out')) for (const n of data.names) { if (!n.name || data.of(S.set.year).m[n.i] >= S.x.look.stars) continue; const p = globe.star(n.i); if (!globe.shown(p)) continue; const d = Math.hypot(p[0] - x, p[1] - y); if (d < gap) { gap = d; best = { type: 'star', i: n.i, name: n.name }; } }
  if (!best && !S.set.rings) { gap = 44; for (const [id, a, b] of globe.tags || []) { const d = Math.hypot(a - x, b - y); if (d < gap) { gap = d; best = figure(id); } } } pick(best);
}
view.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * .0015)); }, { passive: false });
view.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; const s = S.set, k = e.key, walk = e.shiftKey || s.side === 'in'; if (k === ' ') { e.preventDefault(); play(); return; } if (k === '+' || k === '=') zoom(1.2); else if (k === '-') zoom(1 / 1.2); else if (k === 'ArrowLeft' || k === 'ArrowRight') { const way = k === 'ArrowRight' ? 1 : -1; if (walk) s.az = wrap(s.az + (s.side === 'in' ? way : -way) * 6, 360); else turnBy(way * .25 / Math.sign(pull())); } else if (k === 'ArrowUp' || k === 'ArrowDown') s.up = clamp(s.up + (k === 'ArrowUp' ? 5 : -5), -85, 85); else return; e.preventDefault(); glide = null; spin = 0; if (S.playing) play(false); tell();
});

// ---- choosing a globe
$('lab-sliders').append(...SLIDERS.map(([id, name, from, to, step, f]) => { const l = document.createElement('label'), a = document.createElement('span'), o = document.createElement('output'), i = document.createElement('input'); a.textContent = name; Object.assign(i, { type: 'range', id: 'lab-' + id, min: from, max: to, step }); i.setAttribute('aria-label', name); o.setAttribute('aria-hidden', 'true'); i.addEventListener('input', () => { if (S.playing) play(false); glide = null; spin = 0; put(id, +i.value); }); i.addEventListener('change', tell); l.append(a, o, i); return l; }));
function choose(x, quiet) {
  if (S.playing) play(false); glide = null; spin = 0; said = ''; S.x = x; for (const a of all('.tt-case')) a.hidden = a.id !== 'case-' + x.id;
  for (const a of all('[data-case]')) { const on = a.dataset.case === x.id; if (on) { a.setAttribute('aria-current', 'true'); const o = a.closest('ol'); o.scrollTo({ left: a.parentElement.offsetLeft - o.clientWidth / 2 + a.offsetWidth / 2, behavior: calm.matches ? 'auto' : 'smooth' }); } else a.removeAttribute('aria-current'); }
  for (const b of all('[data-look]')) b.setAttribute('aria-pressed', 'false');
  S.set = { side: 'out', rings: false, zoom: 1, ...x.start }; if (x.id === 'today') { const n = new Date(); S.set.year = n.getFullYear(); S.set.day = Math.min(364, Math.floor((Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) - Date.UTC(n.getFullYear(), 0, 1)) / 864e5)); S.set.lat = Math.round(guess().lat * 10) / 10; }
  data.of(S.set.year); const box = $('gl-find'), shows = SHOWS[x.look.figures], stars = data.names.filter(n => n.name && n.mag < 2.6).sort((a, b) => a.name.localeCompare(b.name, L)), opt = (v, t) => new Option(t, v), group = (t, o) => { const g = document.createElement('optgroup'); g.label = t; g.append(...o); return g; };
  box.replaceChildren(opt('', tr('The sun', 'El Sol')), group(tr('Stars', 'Estrellas'), [...stars, ...data.names.filter(n => x.looks.some(l => l.set.star === n.name) && n.mag >= 2.6)].map(n => opt('s' + n.i, n.name))), group(tr('Figures', 'Figuras'), data.figs.filter(f => shows(f.id)).sort((a, b) => a.name.localeCompare(b.name, L)).map(f => opt('f' + f.id, `${f.name} (${MEANING(f, L)})`)))); S.pick = null; box.value = '';
  if (!quiet) { history.replaceState(null, '', '#' + x.id); tell(); }
}
const asked = () => list.find(x => x.id === location.hash.slice(1)) || list[0]; addEventListener('hashchange', () => list.length && choose(asked()));

new ResizeObserver(() => { dirty = true; }).observe(view); let last = 0;
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (t - last) / 1000 || 0); last = t;
  if (glide) { glide.t = Math.min(1, glide.t + dt / 1.3); const k = glide.t * glide.t * (3 - 2 * glide.t); for (const id of ['lat', 'day', 'hour', 'year', 'az', 'up', 'zoom']) S.set[id] = glide.from[id] + (glide.to[id] - glide.from[id]) * k; S.set.hour = wrap(S.set.hour, 24); S.set.year = Math.round(S.set.year); dirty = true; if (glide.t === 1) { Object.assign(S.set, glide.end); glide = null; tell(); } }
  else if (S.playing) turnBy(dt * 1.6); else if (spin && !hold) { turnBy(clamp(spin, -14, 14) * dt); spin *= Math.exp(-dt * 2.6); if (Math.abs(spin) < .05) { spin = 0; tell(); } }
  if (dirty) { dirty = false; show(); }
}
try {
  const version = stage.dataset.v || '', get = (p, as, v = version) => follow(fetch('data/observatory/' + p + v).then(r => { if (!r.ok) throw new Error(p + ' ' + r.status); return r[as](); }));
  const [globes, bin, names] = await Promise.all([get('globes.json', 'json'), get('stars-1.bin', 'arrayBuffer'), get('stars.json', 'json')]); list = globes; const set = unpack(bin);
  data = sky(set, figures(names, set), names.names.map(([i, name]) => ({ i, name, mag: set.mag[i] }))); globe = new Globe($('gl-canvas'), data, L); document.body.classList.add('tt-live'); choose(asked(), true); show(); await document.fonts?.ready; show(); opened(stage); requestAnimationFrame(frame); document.body.dataset.ready = '1'; window.celestialGlobe = { S, list, choose, put, tell, go, get globe() { return globe; } };
} catch (e) { console.error(e); document.body.dataset.failed = '1'; failed(stage); const p = $('tt-status'); p.hidden = false; p.textContent = tr('The globe could not be loaded. Every story and source can still be read. Load the page again to try once more.', 'No se pudo cargar el globo. Todas las historias y fuentes se pueden leer igualmente. Vuelve a cargar la página para intentarlo otra vez.'); }
