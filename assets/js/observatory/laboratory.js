// The Sky Laboratory: eight experiments with several controls each. The words stand in the page (scripts/build_laboratory.py); lab.js does the reckoning, draw-lab.js the drawing. This file turns the controls, watches the tasks and opens the answer.
// Nothing is kept: a guess or a finished task lasts until the page is closed.
import { RUN, DONE } from './lab.js';
import { follow, opened, failed } from './loading.js';
import { draw, DEFS } from './draw-lab.js';

const R = window.OAResearch, ES = R.lang() === 'es', L = ES ? 'es' : 'en', tr = (en, es) => ES ? es : en, $ = id => document.getElementById(id), all = (q, from = document) => [...from.querySelectorAll(q)];
if (ES) { document.documentElement.lang = 'es'; for (const e of all('[data-es]')) e.textContent = e.dataset.es; for (const e of all('[data-es-label]')) { e.setAttribute('aria-label', e.dataset.esLabel); if (e.title) e.title = e.dataset.esLabel; } }
$('tt-lang').value = L; $('tt-lang').addEventListener('change', e => { if (R.write(R.keys.lang, e.target.value)) location.reload(); });
const stage = $('tt-stage'), view = $('tt-view'), calm = matchMedia('(prefers-reduced-motion: reduce)'), S = { x: null, set: {}, done: {}, guess: {}, playing: false }; let list = [], kept = {}, dirty = false;
const num = (v, k = 0) => v.toLocaleString(L, { minimumFractionDigits: k, maximumFractionDigits: k }), clock = h => { const m = Math.round(h * 60) % 1440; return new Date(Date.UTC(2000, 0, 1, 0, m)).toLocaleTimeString(ES ? 'es' : 'en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' }); }, date = d => new Date(Date.UTC(2027, 0, 1 + Math.round(d))).toLocaleDateString(ES ? 'es' : 'en-US', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const months = Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(2027, i, 15)).toLocaleDateString(L, { month: 'short', timeZone: 'UTC' })), plural = (v, k, one, many) => `${num(v, k)} ${num(v, k) === '1' ? one : many}`, days = (v, k = 0) => plural(v, k, tr('day', 'día'), tr('days', 'días'));
const north = v => v === 0 ? tr('equator', 'ecuador') : tr(`${num(Math.abs(v), v % 1 ? 1 : 0)}° ${v > 0 ? 'north' : 'south'}`, `${num(Math.abs(v), v % 1 ? 1 : 0)}° ${v > 0 ? 'norte' : 'sur'}`);
const SHOW = { days: v => num(v, v % 1 ? 1 : 0), hour: clock, date, deg: v => `${num(v, 1)}°`, lat: north, plain: v => num(v), plain2: v => num(v, 2), au: v => num(v, 2), kms: v => num(v, 1), kms0: v => num(v), years: v => num(v, 2), mm: v => num(v) };

// ---- the readings under each experiment
const named = r => r.lit < 1 ? tr('new moon', 'luna nueva') : r.lit > 99 ? tr('full moon', 'luna llena') : r.lit < 45 ? tr(r.grows ? 'growing crescent' : 'shrinking crescent', r.grows ? 'creciente fina' : 'menguante fina') : r.lit < 55 ? tr('half moon', 'media luna') : tr(r.grows ? 'growing, nearly full' : 'shrinking, past full', r.grows ? 'creciente, casi llena' : 'menguante, pasada la llena');
const READ = {
  moon: r => [[tr('Lit part that we see', 'Parte iluminada que vemos'), `${num(r.lit)}%`], [tr('It is a', 'Es'), named(r)], [tr('In your sky', 'En tu cielo'), r.height > 0 ? tr(`${num(r.height)}° high`, `a ${num(r.height)}° de altura`) : tr('not up', 'no ha salido')]],
  seasons: r => [[tr('Daylight', 'Luz del día'), tr(`${num(r.hours, 1)} hours`, `${num(r.hours, 1)} horas`)], [tr('Sun at noon', 'Sol a mediodía'), r.noon > 0 ? tr(`${num(r.noon)}° high`, `a ${num(r.noon)}°`) : tr('below the horizon', 'bajo el horizonte')], [tr('Sunlight in a day', 'Luz solar en un día'), tr(`${num(r.light)} watts per m²`, `${num(r.light)} vatios por m²`)], [tr('Distance to the sun', 'Distancia al Sol'), tr(`${num(r.far, 1)} million km`, `${num(r.far, 1)} millones de km`)]],
  eclipses: r => [[tr('Eclipses this year', 'Eclipses este año'), num(r.count)], [r.next.kind === 'new' ? tr('Nearest: new moon', 'Más cerca: luna nueva') : tr('Nearest: full moon', 'Más cerca: luna llena'), r.on ? tr('eclipse now', 'eclipse ahora') : r.next.hit ? tr('will hit', 'acertará') : tr(`misses by ${num(Math.abs(r.next.up) - { new: 1.5, full: .95 }[r.next.kind], 1)}°`, `falla por ${num(Math.abs(r.next.up) - { new: 1.5, full: .95 }[r.next.kind], 1)}°`)]],
  loops: (r, s) => [[tr('Against the stars it moves', 'Ante las estrellas se mueve'), Math.abs(r.rate) < .02 ? tr('hardly at all', 'casi nada') : r.backward ? tr('backward', 'hacia atrás') : tr('forward', 'hacia delante')], [tr('Each time it goes backward for', 'Cada vez retrocede durante'), r.back ? days(r.back) : tr('never', 'nunca')], ...(r.back ? [[tr('That happens every', 'Eso ocurre cada'), days(r.every)]] : [])],
  gravity: r => [[tr('The path', 'El camino'), r.crash ? tr('falls into the star', 'cae en la estrella') : r.open ? tr('never returns', 'no vuelve nunca') : r.ecc < .012 ? tr('a circle', 'un círculo') : tr('an oval', 'un óvalo')], [tr('Once around takes', 'Una vuelta dura'), r.crash || r.open ? tr('it does not close', 'no se cierra') : r.years < 1000 ? plural(r.years, r.years < 100 ? 2 : 0, tr('year', 'año'), tr('years', 'años')) : tr('over 1,000 years', 'más de 1.000 años')], [tr('Speed now', 'Velocidad ahora'), r.gone ? tr('gone', 'ya no existe') : `${num(r.now, 1)} km/s`], [tr('Distance now, earth = 1', 'Distancia ahora, Tierra = 1'), num(r.gone ? 0 : r.r, 2)]],
  telescope: r => [[tr('Magnifies', 'Aumenta'), tr(`${num(r.times, r.times < 10 ? 1 : 0)} times`, `${num(r.times, r.times < 10 ? 1 : 0)} veces`)], [tr('Finest detail in the light', 'Detalle más fino en la luz'), tr(`${num(r.fine, 1)} arc seconds`, `${num(r.fine, 1)} segundos de arco`)], [tr('Held back by', 'Lo que limita'), r.needs > r.fine * 1.05 ? tr('too little magnification', 'el poco aumento') : r.lens < 1 ? tr('the air', 'el aire') : tr('the front lens', 'la lente delantera')], [tr('Light, against your eye', 'Luz, frente a tu ojo'), tr(`${num(r.light, r.light < 10 ? 1 : 0)} times`, `${num(r.light, r.light < 10 ? 1 : 0)} veces`)]],
  lines: (r, s) => [[tr('Lines with a partner', 'Líneas con pareja'), tr(`${r.met} of ${r.all}`, `${r.met} de ${r.all}`)], [tr('Lines that do not belong', 'Líneas que sobran'), num(r.extra)], [tr('Every line moved by', 'Cada línea, corrida un'), `${num((r.shift - 1) * 100, 1)}%`]],
  sundial: r => r.up ? [[tr('The dial says', 'El reloj de sol dice'), clock((r.says + 24) % 24)], [tr('It is off by', 'Falla por'), plural(Math.abs(r.off), 0, tr('minute', 'minuto'), tr('minutes', 'minutos'))], [tr('A clock says', 'Un reloj mecánico dice'), clock((S.set.hour - r.clock / 60 + 24) % 24)], [r.clock >= 0 ? tr('The sun is ahead by', 'El Sol va adelantado') : tr('The sun is behind by', 'El Sol va atrasado'), plural(Math.abs(r.clock), 1, tr('minute', 'minuto'), tr('minutes', 'minutos'))]] : [[tr('The dial says', 'El reloj de sol dice'), tr('nothing: no sun', 'nada: no hay sol')]],
};

// ---- drawing: only when something changed
function show() {
  settle();
  const w = view.clientWidth, h = view.clientHeight; if (!w || !h || !S.x) return; const r = S.r = RUN[S.x.id](S.set), rows = READ[S.x.id](r, S.set), small = w < 600, dl = $('tt-numbers');
  while (dl.children.length > rows.length) dl.lastChild.remove(); rows.forEach(([a, v], i) => { let box = dl.children[i]; if (!box) { box = document.createElement('div'); box.append(document.createElement('dt'), document.createElement('dd')); dl.append(box); } if (box.firstChild.textContent !== a) box.firstChild.textContent = a; if (box.lastChild.textContent !== v) box.lastChild.textContent = v; });
  const names = Object.fromEntries((S.x.toggles || []).map(t => [t.id, t.name[L]])), pad = small ? 14 : 34; view.innerHTML = `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true" class="${small ? 'small' : ''}">${DEFS}${draw[S.x.id](r, S.set, { x: pad, y: 14, w: w - pad * 2, h: h - 26 }, { tr, num, months, names })}</svg>`; S.rows = rows;
  for (const s of S.x.sliders) { const i = $('lab-' + s.id), out = SHOW[s.show](S.set[s.id]); i.setAttribute('aria-valuetext', out); const o = i.parentElement.querySelector('output'); if (o.textContent !== out) o.textContent = out; }
}
function tell() { show(); dirty = false; const t = S.rows.map(x => x.join(': ')).join('. '); if ($('tt-tell').textContent !== t) $('tt-tell').textContent = t; }

// ---- tasks and the answer
// A task counts when the visitor has stopped there, not when a slider only passes by
let rest = 0; function settle() { clearTimeout(rest); if (!S.playing) rest = setTimeout(check, 450); }
const place = () => $('case-' + S.x.id);
function check() {
  const id = S.x.id, was = S.done[id] ||= [false, false, false]; let fresh = -1; DONE[id].forEach((f, i) => { if (!was[i] && f(S.set, S.r)) { was[i] = true; fresh = i; } }); if (fresh >= 0) mark();
  if (fresh >= 0) { const left = was.filter(v => !v).length; $('lab-news').textContent = left ? tr(`Task ${fresh + 1} done.`, `Tarea ${fresh + 1} hecha.`) : tr('All three done. The answer is open.', 'Las tres hechas. La respuesta está abierta.'); if (!left) answer(); }
}
function mark() {
  const id = S.x.id, was = S.done[id] || [], next = [0, 1, 2].find(i => !was[i]); all('.lab-tasks li', place()).forEach((li, i) => { li.classList.toggle('done', !!was[i]); li.querySelector('.lab-state').textContent = was[i] ? tr('Done', 'Hecha') : ''; });
  $('lab-now').textContent = next === undefined ? tr('All three tasks are done. Keep playing, or read the answer.', 'Las tres tareas están hechas. Sigue jugando o lee la respuesta.') : S.x.tasks[next].text[L]; $('lab-count').textContent = next === undefined ? '' : tr(`Task ${next + 1} of 3`, `Tarea ${next + 1} de 3`);
}
function answer() { const box = place().querySelector('.lab-answer'); box.open = true; verdict(); }
function verdict() { const g = S.guess[S.x.id], p = place().querySelector('.lab-verdict'); p.hidden = g === undefined; if (g !== undefined) p.textContent = g === S.x.right ? tr('Your guess was right.', 'Acertaste.') : tr(`You guessed: “${S.x.guesses[g].en}”. The experiment says otherwise.`, `Tu respuesta fue: «${S.x.guesses[g].es}». El experimento dice otra cosa.`); }

// ---- the controls
function put(id, v, from) { const s = S.x.sliders.find(q => q.id === id), i = $('lab-' + id); i.value = v; S.set[id] = +i.value; dirty = true; }
function play(on = !S.playing) {
  const s = S.x.sliders.find(q => q.id === S.x.run); if (!s) on = false; if (on && S.set[s.id] >= s.to) put(s.id, s.from); S.playing = on; S.at = s ? S.set[s.id] : 0; const b = $('tt-play'); b.classList.toggle('on', on); b.lastElementChild.textContent = on ? tr('Stop', 'Parar') : tr('Let it run', 'Dejar que corra'); if (!on && S.r) tell();
}
$('tt-play').addEventListener('click', () => play());
$('lab-reset').addEventListener('click', () => { delete kept[S.x.id]; choose(S.x); });
function group(name, items, on, many) { const box = document.createElement('div'); box.className = 'lab-pick'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', name); for (const c of items) { const b = document.createElement('button'); b.type = 'button'; b.dataset[many ? 'toggle' : 'choice'] = c.id; b.textContent = c.name[L]; b.addEventListener('click', () => { if (many) S.set.on = S.set.on.includes(c.id) ? S.set.on.filter(v => v !== c.id) : [...S.set.on, c.id]; else S.set.choice = c.id; press(); tell(); }); box.append(b); } return box; }
const press = () => { for (const b of all('#lab-picks button')) b.setAttribute('aria-pressed', b.dataset.toggle ? S.set.on.includes(b.dataset.toggle) : b.dataset.choice === S.set.choice); };
function choose(x, quiet) {
  if (S.playing) play(false); S.x = x; for (const a of all('.tt-case')) a.hidden = a.id !== 'case-' + x.id;
  for (const a of all('[data-case]')) { const on = a.dataset.case === x.id; if (on) { a.setAttribute('aria-current', 'true'); const o = a.closest('ol'); o.scrollTo({ left: a.parentElement.offsetLeft - o.clientWidth / 2 + a.offsetWidth / 2, behavior: calm.matches ? 'auto' : 'smooth' }); } else a.removeAttribute('aria-current'); }
  S.set = kept[x.id] ||= { ...Object.fromEntries(x.sliders.map(s => [s.id, s.at])), choice: x.choices?.[0].id, on: [] };
  $('lab-sliders').replaceChildren(...x.sliders.map(s => { const l = document.createElement('label'), a = document.createElement('span'), o = document.createElement('output'), i = document.createElement('input'); a.textContent = s.name[L]; i.type = 'range'; i.id = 'lab-' + s.id; i.min = s.from; i.max = s.to; i.step = s.step; i.value = S.set[s.id]; i.setAttribute('aria-label', s.name[L]); o.htmlFor = i.id; o.setAttribute('aria-hidden', 'true'); i.addEventListener('input', () => { if (S.playing) play(false); S.set[s.id] = +i.value; dirty = true; }); i.addEventListener('change', tell); l.append(a, o, i); return l; }));
  $('lab-picks').replaceChildren(...(x.choices ? [group(tr('What to look at', 'Qué mirar'), x.choices)] : []), ...(x.toggles ? [group(tr('Gases', 'Gases'), x.toggles, 0, true)] : [])); press(); $('tt-play').hidden = !x.run; mark(); if (!quiet) { history.replaceState(null, '', '#' + x.id); tell(); }
}
document.addEventListener('click', e => { const c = e.target.closest('[data-case]'); if (!c || !list.length || e.ctrlKey || e.metaKey) return; e.preventDefault(); choose(list.find(x => x.id === c.dataset.case)); $('tt-panel').scrollTop = 0; });
document.addEventListener('change', e => { const g = e.target.closest('.lab-guess input'); if (g) { S.guess[S.x.id] = +g.value; verdict(); } });
document.addEventListener('toggle', e => { if (e.target.classList?.contains('lab-answer') && e.target.open && S.x) verdict(); }, true);
const asked = () => list.find(x => x.id === location.hash.slice(1)) || list[0]; addEventListener('hashchange', () => list.length && choose(asked()));

new ResizeObserver(() => { dirty = true; }).observe(view); let last = 0;
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (t - last) / 1000 || 0); last = t;
  if (S.playing) { const s = S.x.sliders.find(q => q.id === S.x.run); S.at += (s.to - s.from) / 16 * dt; put(s.id, S.at); if (S.at >= s.to) play(false); }
  if (dirty) { dirty = false; show(); }
}
try {
  list = await follow(fetch('data/observatory/experiments.json' + (stage.dataset.v || '')).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }));
  for (const d of all('.lab-answer')) d.open = false; document.body.classList.add('tt-live'); choose(asked(), true); show(); opened(stage); requestAnimationFrame(frame); document.body.dataset.ready = '1'; window.skyLaboratory = { S, list, choose, put, tell };
} catch (e) { console.error(e); document.body.dataset.failed = '1'; failed(stage); const p = $('tt-status'); p.hidden = false; p.textContent = tr('The experiments could not be loaded. Every question, answer and source can still be read. Load the page again to try once more.', 'No se pudieron cargar los experimentos. Todas las preguntas, respuestas y fuentes se pueden leer igualmente. Vuelve a cargar la página para intentarlo otra vez.'); }
