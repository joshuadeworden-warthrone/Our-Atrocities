// Sky Lessons: one step at a time. The step stands above the sky, its controls below, and the sky decides when it is done (lessons.js). The words stand in the page (scripts/build_lessons.py).
// Nothing is kept: how far a visitor has come lasts until the page is closed.
import { Scene } from './scene.js';
import { BODY, date, clock } from './words.js';
import { calendar } from './time.js';
import { rad, wrap, unit } from './frames.js';
import { star } from './catalog.js';
import { eye } from './eye.js';
import { covered } from './seeing.js';
import { stand, start, measure, done, where } from './lessons.js';
import { follow, opened, failed } from './loading.js';

const R = window.OAResearch, ES = R.lang() === 'es', L = ES ? 'es' : 'en', tr = (en, es) => ES ? es : en, $ = id => document.getElementById(id), all = (q, from = document) => [...from.querySelectorAll(q)];
if (ES) { document.documentElement.lang = 'es'; for (const e of all('[data-es]')) e.textContent = e.dataset.es; for (const e of all('[data-es-label]')) { e.setAttribute('aria-label', e.dataset.esLabel); if (e.title) e.title = e.dataset.esLabel; } }
$('tt-lang').value = L; $('tt-lang').addEventListener('change', e => { if (R.write(R.keys.lang, e.target.value)) location.reload(); });

const stage = $('tt-stage'), view = $('tt-view'), slide = $('tt-slide'), calm = matchMedia('(prefers-reduced-motion: reduce)'), touch = matchMedia('(pointer: coarse)').matches, light = touch && Math.min(screen.width, screen.height) < 700 || navigator.connection?.saveData;
const n = (v, k = 0) => v.toLocaleString(L, { minimumFractionDigits: k, maximumFractionDigits: k }), PLAIN = { figures: true, names: true, way: true, ground: true, air: true, grid: false, equator: false, ecliptic: false, kinds: false, doubt: false };
const S = { lesson: null, i: 0, v: 0, d: 0, place: null, held: true, at: {} }; let list = [], dirty = false, glide = null, tale = null, rest = 0, trail = [];
const scene = new Scene(view, { base: '', light, lang: L, own: PLAIN, redraw: () => { dirty = true; } });
const hands = eye(view, scene, { moved: () => { S.held = false; glide = null; $('ls-look').hidden = false; }, wake: () => { dirty = true; } });
const named = name => scene.data.names.find(s => s.name === name), starAt = (name, tt) => star(scene.data.set, named(name).i, tt), dirOf = name => scene.all[name]?.at || starAt(name, scene.sky.tt);
const step = () => S.lesson.steps[S.i], been = () => S.at[S.lesson.id] ||= { i: 0, done: [], tried: {} }, ready = () => !!been().done[S.i], through = x => S.at[x.id]?.done.filter(Boolean).length || 0;

// ---- where to look
function aim() { const to = step().look || S.lesson.look; if (!to.see) return to; const u = scene.seen(dirOf(to.see)); return { az: wrap(Math.atan2(u[0], u[1]) / rad, 360), alt: Math.asin(Math.max(-1, Math.min(1, u[2]))) / rad, fov: to.fov }; }
function turn(to, slow) { const k = scene.look; if (!slow || calm.matches) { Object.assign(k, to); k.clean(); glide = null; } else glide = { a: { az: k.az, alt: k.alt, fov: k.fov }, to, t: 0 }; dirty = true; }
function home(slow) { S.held = true; $('ls-look').hidden = true; turn(aim(), slow); }
function put(v) {
  S.v = v; Object.assign(S, stand(S.lesson, step(), v)); scene.set({ d: S.d, lat: S.place.lat, lon: S.place.lon }); if (S.held && !glide && (step().look || S.lesson.look).see) turn(aim()); dirty = true;
  const c = calendar(S.d + S.place.lon / 360), s = step().slide, day = date(c, L), hour = clock(c), wide = Math.abs(v) < .05 ? tr('Equator', 'Ecuador') : tr(`${n(Math.abs(v), 1)}° ${v < 0 ? 'south' : 'north'}`, `${n(Math.abs(v), 1)}° ${v < 0 ? 'sur' : 'norte'}`), lat = s?.unit === 'lat', text = lat ? wide : s?.unit === 'min' ? hour : day;
  $('ls-at').textContent = `${lat ? wide : S.lesson.place[L]}, ${day}${s?.unit === 'starday' ? '' : ', ' + hour}`; if (s) { $('ls-what').textContent = `${{ min: tr('Hour', 'Hora'), day: tr('Day', 'Día'), starday: tr('Day', 'Día'), lat: tr('Latitude', 'Latitud') }[s.unit]}: ${text}`; slide.setAttribute('aria-valuetext', text); }
}

// ---- the numbers, in words
const up = v => { const a = Math.round(Math.abs(v)); return a < 1 ? tr('on the horizon', 'en el horizonte') : v > 0 ? `${a}°` : tr(`${a}° below the horizon`, `${a}° bajo el horizonte`); };
const way = v => { const a = `${n(Math.abs(v), 2)}° ${tr('a day', 'al día')}`; return Math.abs(v) <= .07 ? tr('standing still', 'quieto') : v > 0 ? `${tr('forward', 'hacia delante')}, ${a}` : `${tr('backward', 'hacia atrás')}, ${a}`; };
const text = (what, v) => ({ up, drift: way, gap: v => `${n(v / 60, 1)}°`, hidden: v => `${n(v > .9995 ? 100 : Math.min(99, v * 100))}%`, lit: v => `${n(v * 100)}%` })[what.split(':')[0]](v);
function count() { const dl = $('ls-numbers'), rows = step().rows || []; if (dl.children.length !== rows.length) dl.replaceChildren(...rows.map(() => { const b = document.createElement('div'); b.append(document.createElement('dt'), document.createElement('dd')); return b; })); rows.forEach((r, i) => { const [dt, dd] = dl.children[i].children, t = text(r.what, measure(r.what, S.d, S.place, starAt)); if (dt.textContent !== r.name[L]) dt.textContent = r.name[L]; if (dd.textContent !== t) dd.textContent = t; }); }

// ---- a step: what is asked, and whether it is done
function tell(...lines) { $('ls-now').replaceChildren(...lines.filter(Boolean).map(t => { const p = document.createElement('p'); p.textContent = t; return p; })); }
function mark() {  // the words around the sky follow the state of the lesson
  const x = S.lesson, b = been(), s = step(), full = through(x) === x.steps.length, last = S.i === x.steps.length - 1, next = list[list.indexOf(x) + 1], box = $('case-' + x.id);
  $('ls-count').textContent = tr(`Step ${S.i + 1} of ${x.steps.length}${ready() ? ', done' : ''}`, `Paso ${S.i + 1} de ${x.steps.length}${ready() ? ', hecho' : ''}`); box.classList.toggle('done', full);
  all('.ls-steps>li', box).forEach((li, i) => { li.classList.toggle('done', !!b.done[i]); li.classList.toggle('now', i === S.i); if (i === S.i) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
  $('ls-before').disabled = S.i === 0; $('ls-show').disabled = ready(); const go = $('ls-next'); go.disabled = !ready() || last && !next && !full; go.classList.toggle('on', ready()); go.textContent = !last ? tr('Next step', 'Paso siguiente') : next ? tr('Next lesson', 'Lección siguiente') : tr('Read on', 'Seguir leyendo');
  all('#ls-options button').forEach((o, i) => { o.classList.toggle('right', ready() && i === s.goal.ask); o.classList.toggle('wrong', !!b.tried[S.i]?.includes(i)); }); stage.classList.toggle('picking', !!s.goal.pick && !ready());
  const far = document.querySelector(`[data-case="${x.id}"] .ls-far`), k = through(x); far.classList.toggle('done', full); far.textContent = full ? tr('Finished', 'Terminada') : k ? tr(`${k} of ${x.steps.length} steps`, `${k} de ${x.steps.length} pasos`) : tr(`${x.steps.length} steps`, `${x.steps.length} pasos`);
}
const answer = () => { const s = step(); return 'ask' in s.goal ? s.options[s.goal.ask].reply[L] : s.after[L]; };
function finish() { if (ready()) return; been().done[S.i] = true; mark(); const x = S.lesson, whole = through(x) === x.steps.length; tell(answer(), whole && tr('Lesson finished. Beside or below the sky you find something to try outside.', 'Lección terminada. Junto al cielo o debajo encuentras algo que probar al aire libre.')); keepUp(); dirty = true; }
function keepUp() { const box = $('tt-panel'), li = $('case-' + S.lesson.id).querySelector(through(S.lesson) === S.lesson.steps.length ? '.ls-end' : '.now'); if (box.scrollHeight > box.clientHeight + 4) box.scrollTo({ top: li.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - 18, behavior: calm.matches ? 'auto' : 'smooth' }); }
function check() { clearTimeout(rest); if (step().slide && !ready() && done(S.lesson, step(), S, starAt)) finish(); }
function enter(i, slow) {  // begin a step, or look at one again
  tale = null; clearTimeout(rest); been().i = S.i = i; const s = step(), run = s.slide; scene.picked = null; Object.assign(scene.layers, PLAIN, S.lesson.layers, s.layers); $('ls-slide').hidden = !run; if (run) { slide.min = run.from; slide.max = run.to; slide.step = run.step; }
  trail = s.trail ? Array.from({ length: Math.floor((run.to - run.from) / 3) + 1 }, (_, k) => { const v = run.from + k * 3, { d, place } = stand(S.lesson, s, v); return { v, at: where(s.trail, d, place) }; }) : [];
  S.held = false; put(ready() && run ? run.solve : start(s)); if (run) slide.value = S.v; home(slow);
  $('ls-options').replaceChildren(...(s.options || []).map((o, k) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = o.text[L]; b.addEventListener('click', () => choose(k)); return b; })); tell(s.say[L], ready() && answer()); count(); mark(); if (i) keepUp();
}
function choose(k) { const s = step(), b = been(), tried = b.tried[S.i] ||= []; if (done(S.lesson, s, { answer: k }, starAt)) { if (ready()) tell(s.say[L], answer()); else finish(); } else { if (!tried.includes(k)) tried.push(k); tell(s.say[L], s.options[k].reply[L]); mark(); } }
function pick(what) {
  const s = step(); if (!s.goal.pick || ready()) return; const name = !what ? null : what.type === 'body' ? what.id : what.type === 'star' ? scene.data.names.find(x => x.i === what.id)?.name : null;
  if (done(S.lesson, s, { picked: name }, starAt)) { scene.picked = what; finish(); return; }
  const called = name && (BODY[name]?.[L] || name); tell(s.say[L], called ? tr(`That is ${called}. Try another.`, `Eso es ${called}. Prueba con otra.`) : what && what.type !== 'figure' ? tr('That one has no name of its own here. Try another.', 'Esa no tiene aquí nombre propio. Prueba con otra.') : tr('Nothing to choose just there. Tap right on the star.', 'Ahí no hay nada que elegir. Toca justo encima de la estrella.')); scene.picked = what?.type === 'figure' ? null : what; dirty = true;
}
function show() {  // do the step for the visitor
  const s = step(), g = s.goal; if (ready()) return; if (g.pick) { const id = g.pick[0], u = scene.seen(dirOf(id)); S.held = false; $('ls-look').hidden = false; turn({ ...scene.look, az: wrap(Math.atan2(u[0], u[1]) / rad, 360), alt: Math.asin(u[2]) / rad, fov: Math.min(scene.look.fov, 60) }, true); pick(scene.all[id] ? { type: 'body', id } : { type: 'star', id: named(id).i }); }
  else if ('ask' in g) choose(g.ask); else if (calm.matches) { slide.value = s.slide.solve; put(+slide.value); check(); } else tale = { from: S.v, to: s.slide.solve, t: 0 };
}

// ---- hands
slide.addEventListener('input', () => { tale = null; put(+slide.value); clearTimeout(rest); rest = setTimeout(check, 380); }); slide.addEventListener('change', check);
$('ls-show').addEventListener('click', show); $('ls-before').addEventListener('click', () => S.i && enter(S.i - 1, true)); $('ls-look').addEventListener('click', () => { home(true); view.focus({ preventScroll: true }); });
$('ls-next').addEventListener('click', () => { if (S.i < S.lesson.steps.length - 1) enter(S.i + 1, true); else { const next = list[list.indexOf(S.lesson) + 1]; if (next) open(next); else $('case-' + S.lesson.id).querySelector('.ls-end').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'nearest' }); } });
let down = null; view.addEventListener('pointerdown', e => { down = down || e.button ? null : { x: e.clientX, y: e.clientY, id: e.pointerId }; });
view.addEventListener('pointerup', e => { const a = down; down = null; if (!a || a.id !== e.pointerId || Math.hypot(e.clientX - a.x, e.clientY - a.y) > 7) return; const r = view.getBoundingClientRect(); pick(scene.pick(e.clientX - r.left, e.clientY - r.top, e.pointerType === 'touch')); }); view.addEventListener('pointercancel', () => { down = null; });
view.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); pick(scene.pick(scene.w / 2, scene.h / 2, true)); } });

// ---- choosing a lesson
function open(x, quiet) {
  S.lesson = x; for (const a of all('.tt-case')) a.hidden = a.id !== 'case-' + x.id;
  for (const a of all('[data-case]')) { if (a.dataset.case === x.id) { a.setAttribute('aria-current', 'true'); const o = a.closest('ol'); o.scrollTo({ left: a.parentElement.offsetLeft - o.clientWidth / 2 + a.offsetWidth / 2, behavior: calm.matches ? 'auto' : 'smooth' }); } else a.removeAttribute('aria-current'); }
  enter(been().i); $('tt-panel').scrollTop = 0; if (!quiet) history.replaceState(null, '', '#' + x.id);
}
document.addEventListener('click', e => { const c = e.target.closest('[data-case]'); if (!c || !list.length || e.ctrlKey || e.metaKey) return; e.preventDefault(); open(list.find(x => x.id === c.dataset.case)); });
const asked = () => list.find(x => x.id === location.hash.slice(1)) || list[0]; addEventListener('hashchange', () => list.length && open(asked()));

// ---- drawing
const size = () => { const w = view.clientWidth, h = view.clientHeight; if (w && h) { scene.size(w, h); dirty = true; } }; new ResizeObserver(size).observe(view);
function near(g, k, m) {  // the moon as a small telescope shows it: its lit part, turned toward the sun as it stands in this sky
  const { moon, sun } = scene.all, u = scene.seen(moon.at), r = Math.min(46, scene.h * .17), x = scene.w - r - 16, y = scene.h - r - 34; if (u[2] < 0) return;
  const p = k.project(u, m), to = scene.seen(sun.at), q = k.project(unit(u.map((a, i) => a + to[i] * .03)), m); g.shadowBlur = 0; g.fillStyle = '#0a0d14'; g.strokeStyle = '#a5824c'; g.beginPath(); g.arc(x, y, r + 7, 0, 7); g.fill(); g.stroke();
  g.save(); g.translate(x, y); g.rotate(p && q ? Math.atan2(q[1] - p[1], q[0] - p[0]) : 0); g.fillStyle = '#2b2e35'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.fillStyle = '#efe7d6'; g.beginPath(); g.arc(0, 0, r, -Math.PI / 2, Math.PI / 2); g.ellipse(0, 0, Math.abs(2 * moon.lit - 1) * r, r, 0, Math.PI / 2, Math.PI * 1.5, moon.lit < .5); g.fill(); g.restore();
  const words = tr('The moon, close up', 'La Luna, de cerca'); g.fillStyle = '#e6c88f'; g.shadowBlur = 6; g.font = '500 13px "Source Serif 4",Georgia,serif'; g.fillText(words, scene.w - g.measureText(words).width - 12, y + r + 20);
}
const marked = at => [...(step().mark || []).map(x => ({ x })), ...(scene.picked?.type === 'star' && ready() ? [{ x: scene.data.names.find(q => q.i === scene.picked.id).name, bare: true }] : [])].map(o => ({ ...o, p: at(dirOf(o.x)) })).filter(({ p }) => p && p[0] >= 0 && p[0] <= scene.w && p[1] >= 0 && p[1] <= scene.h);
function notes() {  // the stars a step speaks of, the way from one to the next, and the path of a wanderer
  const g = scene.pen, k = scene.look, m = k.axes(), s = step(), at = v => { const u = scene.seen(v); return scene.layers.ground && u[2] < -.01 ? null : k.project(u, m); }; g.save(); g.setTransform(scene.dpr, 0, 0, scene.dpr, 0, 0); g.shadowColor = 'rgba(2,4,9,.95)'; g.shadowBlur = 6; g.textBaseline = 'middle'; g.font = `500 ${scene.w < 420 ? 13 : 15}px "Source Serif 4",Georgia,serif`; g.fillStyle = g.strokeStyle = '#e6c88f'; g.lineWidth = 1.5;
  for (const t of trail) if (t.v < S.v) { const p = at(t.at); if (p) { g.beginPath(); g.arc(p[0], p[1], 1.7, 0, 7); g.fill(); } }
  if (s.line && ready()) { const [a, b] = s.line.map(x => at(dirOf(x))); if (a && b) { g.setLineDash([5, 6]); g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); g.setLineDash([]); } }
  const marks = marked(at); for (const { x, p, bare } of marks) { if (!bare) { g.beginPath(); g.arc(p[0], p[1], 8, 0, 7); g.stroke(); } const w = g.measureText(x).width, under = s.under || marks.some(o => o.x !== x && Math.hypot(o.p[0] - p[0], o.p[1] - p[1]) < 60 && o.p[1] < p[1]); g.fillText(x, Math.max(8, Math.min(scene.w - w - 8, p[0] - w / 2)), p[1] + (under ? 20 : -20) * (bare ? 1.3 : 1)); } if (S.lesson.close) near(g, k, m); g.restore();
}
let last = 0; function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (t - last) / 1000 || 0); last = t; if (!S.lesson || scene.lost || document.hidden) return;
  if (tale) { const a = tale; a.t = Math.min(1, a.t + dt / 3.2); const e = a.t * a.t * (3 - 2 * a.t); slide.value = a.t === 1 ? a.to : a.from + (a.to - a.from) * e; put(+slide.value); if (a.t === 1) { tale = null; check(); } }
  if (glide) { glide.t = Math.min(1, glide.t + dt / .9); const { a, to, t: x } = glide, e = x * x * (3 - 2 * x); Object.assign(scene.look, { az: a.az + (wrap(to.az - a.az + 180, 360) - 180) * e, alt: a.alt + (to.alt - a.alt) * e, fov: a.fov * (to.fov / a.fov) ** e }); scene.look.clean(); if (x === 1) glide = null; dirty = true; }
  if (!dirty) return; dirty = false; scene.covered = [...covered(view, '#ls-at'), ...(S.lesson.close ? [[scene.w - 150, scene.h - 145, 150, 145]] : []), ...marked(v => scene.look.project(scene.seen(v), scene.look.axes())).map(({ p }) => [p[0] - 48, p[1] - 30, 150, 60])]; scene.render(0); notes(); count();
}
scene.onlost = () => view.classList.add('lost'); scene.onback = () => { view.classList.remove('lost'); dirty = true; };
try {
  const [found] = await Promise.all([follow(fetch('data/observatory/lessons.json' + (stage.dataset.v || '')).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })), scene.open()]); list = found; size(); open(asked(), true);
  document.body.classList.add('tt-live'); size(); opened(stage); requestAnimationFrame(frame); document.body.dataset.ready = '1'; window.skyLessons = { S, scene, list, show, check, ready, enter, hands };
} catch (e) { console.error(e); document.body.dataset.failed = '1'; failed(stage); const p = $('tt-status'); p.hidden = false; p.textContent = tr('The sky could not be loaded. Every step, answer and source can still be read. Load the page again to try once more.', 'No se pudo cargar el cielo. Todos los pasos, respuestas y fuentes se pueden leer igualmente. Vuelve a cargar la página para intentarlo otra vez.'); }
