// Sky Through Time and The Sky and Power: a record on one side, the computed sky on the other. The words stand in the page (scripts/build_through.py, scripts/build_power_sky.py), which also names its list; this file sets the sky, measures it and lets the event run.
import { Scene } from './scene.js';
import { follow, opened, failed } from './loading.js';
import { calendar, unsure, yearOf } from './time.js';
import { BODY, date, clock, year } from './words.js';
import { rad, wrap, mul, poles, unit } from './frames.js';
import { star } from './catalog.js';
import { eye } from './eye.js';
import { covered } from './seeing.js';
import { stand, key, age, moments, measure, range, depth, markAt, AGES } from './records.js';

const R = window.OAResearch, ES = R.lang() === 'es', L = ES ? 'es' : 'en', tr = (en, es) => ES ? es : en, $ = id => document.getElementById(id), all = (q, from = document) => [...from.querySelectorAll(q)];
if (ES) { document.documentElement.lang = 'es'; for (const e of all('[data-es]')) e.textContent = e.dataset.es; for (const e of all('[data-es-label]')) { e.setAttribute('aria-label', e.dataset.esLabel); if (e.title) e.title = e.dataset.esLabel; } }
$('tt-lang').value = L; $('tt-lang').addEventListener('change', e => { if (R.write(R.keys.lang, e.target.value)) location.reload(); });

const stage = $('tt-stage'), view = $('tt-view'), slide = $('tt-slide'), calm = matchMedia('(prefers-reduced-motion: reduce)'), touch = matchMedia('(pointer: coarse)').matches, light = touch && Math.min(screen.width, screen.height) < 700 || navigator.connection?.saveData;
const n = (v, k = 0) => v.toLocaleString(ES ? 'es' : 'en', { minimumFractionDigits: k, maximumFractionDigits: k });
const S = { record: null, reading: null, p: null, d: 0, near: false, held: true, playing: false }; let dirty = true, scene, list = [], glide = null;

const PLAIN = { figures: false, names: true, way: true, ground: true, air: true, grid: false, equator: false, ecliptic: false, kinds: true, doubt: true };
scene = new Scene(view, { base: '', light, lang: L, own: PLAIN, redraw: () => { dirty = true; } });
const hands = eye(view, scene, { moved: () => { S.held = false; glide = null; $('tt-back').hidden = false; }, wake: () => { dirty = true; } });
const named = name => scene.data.names.find(s => s.name === name), starAt = (name, tt) => star(scene.data.set, named(name).i, tt);

// ---- where to look. The view holds the sun, the moon, a marked place or the north until the person turns it
const ages = () => S.reading.run === 'ages', aim = () => {
  const r = S.reading, k = scene.look, fov = S.near ? r.close : r.fov, still = r.north || r.see_star;
  if (still) return { az: 0, alt: Math.max(S.p.lat, S.near ? 0 : fov * .3), fov };
  const u = scene.seen(r.mark ? markAt(r.mark) : scene.all[r.see].at), alt = Math.asin(Math.max(-1, Math.min(1, u[2]))) / rad; return { az: wrap(Math.atan2(u[0], u[1]) / rad, 360), alt: S.near || fov < 12 || !scene.layers.ground ? alt - fov * .1 : Math.max(Math.min(alt, 90 - fov * .3) - fov * .16, fov * .17), fov: fov ?? k.fov };
};
function look(jump) { const k = scene.look, to = aim(); if (jump || calm.matches) { Object.assign(k, to); glide = null; } else glide = { a: { az: k.az, alt: k.alt, fov: k.fov }, t: 0 }; S.held = true; $('tt-back').hidden = true; dirty = true; }
function move(dt) {
  if (!S.held) return; const to = aim(), k = scene.look; if (!glide) { if (k.az !== to.az || k.alt !== to.alt || k.fov !== to.fov) { Object.assign(k, to); dirty = true; } return; }
  glide.t = Math.min(1, glide.t + dt / 1.1); const e = glide.t ** 2 * (3 - 2 * glide.t), a = glide.a, turn = wrap(to.az - a.az + 180, 360) - 180; k.az = a.az + turn * e; k.alt = a.alt + (to.alt - a.alt) * e; k.fov = a.fov * (to.fov / a.fov) ** e; dirty = true; if (glide.t === 1) glide = null;
}

// ---- time: the slider runs through the event in minutes, or through five thousand years
const read = () => +slide.value, setAt = v => { S.d = ages() ? age(v, S.p.lat, S.p.lon) : key(S.reading) + v / 1440; slide.setAttribute('aria-valuetext', stamp()); dirty = true; };
function stamp() { if (ages()) return year(Math.round(read()), L); const c = calendar(S.d + S.p.lon / 360); return `${date(c, L)}, ${clock(c)}`; }
function play(on = !S.playing) {
  S.playing = on; if (on && read() >= +slide.max) { slide.value = slide.min; setAt(read()); } const b = $('tt-play'); stage.classList.toggle('playing', on); b.setAttribute('aria-label', on ? tr('Stop', 'Parar') : tr('Let it happen', 'Dejar que ocurra')); b.title = b.getAttribute('aria-label'); if (!on) say();
}
function run(dt) { if (!S.playing) return; S.at = Math.min(+slide.max, (S.at ?? read()) + (slide.max - slide.min) / (ages() ? 30 : 18) * dt); slide.value = S.at; setAt(S.at); if (S.at >= +slide.max) play(false); }
slide.addEventListener('input', () => { if (S.playing) play(false); S.at = null; setAt(read()); }); slide.addEventListener('change', say);

// ---- the numbers, in words
const part = (m, v) => m === 'hidden' && v > .9995 ? '100%' : WORDS[m](v)[1];
const VERDICT = { agrees: ['The sky agrees with the record', 'El cielo confirma el registro'], open: ['The sky cannot settle the question', 'El cielo no puede decidir la cuestión'], fails: ['The sky says otherwise than the story', 'El cielo dice otra cosa que el relato'] };
const up = v => { const a = Math.round(Math.abs(v)); return a < 1 ? tr('on the horizon', 'en el horizonte') : v >= -.3 ? tr(`${a}° up`, `a ${a}° de altura`) : tr(`${a}° below the horizon`, `${a}° bajo el horizonte`); };
const MARK = { crab: [tr('The marked place', 'El lugar marcado'), tr('where the Crab Nebula is', 'donde está la nebulosa del Cangrejo')], leonids: [tr('The meteors’ point', 'El punto de los meteoros'), tr('the meteors’ point', 'el punto de los meteoros')], pegasi: ['51 Pegasi', '51 Pegasi'] };  // in the numbers, and in the sky
const WORDS = {
  hidden: v => [tr('Sun covered', 'Sol cubierto'), v > .9995 ? tr('all of it', 'entero') : v > .985 ? `${n(Math.min(99.9, v * 100), 1)}%` : `${n(v * 100)}%`], shadow: v => [tr('Moon in the earth’s shadow', 'Luna en la sombra de la Tierra'), v >= 1 ? tr('all of it', 'entera') : `${n(v * 100)}%`],
  crossing: v => [tr('Venus', 'Venus'), [tr('beside the sun', 'junto al Sol'), tr('on the sun’s edge', 'en el borde del Sol'), tr('inside the sun', 'dentro del Sol')][v]], width: v => [tr('Of the sun’s width, covered', 'Del ancho del Sol, cubierto'), `${n(v * 100)}%`], far_mars: v => [tr('Mars is away', 'Marte está a'), tr(`${n(v, 1)} times the sun’s distance`, `${n(v, 1)} veces la distancia del Sol`)], height_star: v => ['Polaris', up(v)],
  height_mark: v => [MARK[S.reading.mark][0], up(v)], apart_moon: v => [tr('From the moon', 'Distancia a la Luna'), `${n(v, 1)}°`], pole_Polaris: v => [tr('Polaris, from the still point', 'La Polar, del punto quieto'), `${n(v, 1)}°`], pole_Thuban: v => [tr('Thuban, from the still point', 'Thuban, del punto quieto'), `${n(v, 1)}°`],
};
for (const b of ['sun', 'moon', 'venus', 'jupiter', 'saturn']) WORDS['height_' + b] = v => [BODY[b][L], up(v)];
const figures = () => S.reading.measure.map(m => [m, measure(m, S.d, S.p, { star: starAt, mark: S.reading.mark })]);
const shown = new Map(), blur = () => ages() || S.reading.even ? 0 : unsure(yearOf(S.d));
function sure(m) {  // the same number at both ends of the doubt about the clock, when that makes a difference that shows
  const b = blur(); if (b < 30) return ''; const [lo, hi] = range(m, S.d, S.p, b, { star: starAt, mark: S.reading.mark }).map(v => part(m, v)); return lo === hi ? '' : tr(`${lo} to ${hi}, as the clock is unsure`, `de ${lo} a ${hi}, porque el reloj es incierto`);
}
let counted = 0; function count() { const now = performance.now(), fresh = now - counted > 120; if (fresh) counted = now; else setTimeout(() => { dirty = true; }, 130); for (const [m, v] of figures()) { const [name, text] = WORDS[m](v), row = shown.get(m); if (row.text !== text) { row.text = text; row.dd.textContent = text; } row.dt.textContent = name; if (fresh) { const t = sure(m); if (row.small.textContent !== t) { row.small.textContent = t; if (t) row.dd.after(row.small); else row.small.remove(); } } } }
function rows() { const dl = $('tt-numbers'); dl.textContent = ''; shown.clear(); for (const m of S.reading.measure) { const box = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd'), small = document.createElement('dd'); small.className = 'tt-range'; box.append(dt, dd); dl.append(box); shown.set(m, { dt, dd, small }); }
  const b = blur(); if (b >= 30 && S.reading.measure.includes('hidden')) { const [lo, hi] = depth(S.record, S.reading, b).map(v => part('hidden', v)); if (lo !== hi) { const box = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = tr('At its deepest, somewhere from', 'En lo más profundo, entre'); dd.textContent = tr(`${lo} to ${hi}`, `${lo} y ${hi}`); box.className = 'tt-deep'; box.append(dt, dd); dl.append(box); } }
}
function say() { $('tt-tell').textContent = `${stamp()}. ${figures().map(([m, v]) => WORDS[m](v).join(': ')).join('. ')}.`; }

// ---- choosing a record and a reading of it
function choose(record, reading = record.readings[0], quiet) {
  const fresh = S.record !== record; Object.assign(S, { record, reading, p: stand(record, reading), at: null }); if (S.playing) play(false); if (fresh) S.near = false;
  for (const a of all('.tt-case')) a.hidden = a.id !== 'case-' + record.id; const mine = $('case-' + record.id);
  for (const b of all('[data-reading]', mine)) { const on = b.dataset.reading === reading.id; b.setAttribute('aria-pressed', on); b.nextElementSibling.hidden = !on; } for (const a of all('[data-case]')) { const on = a.dataset.case === record.id; if (on) { a.setAttribute('aria-current', 'true'); const o = a.closest('ol'); o.scrollTo({ left: a.parentElement.offsetLeft - o.clientWidth / 2 + a.offsetWidth / 2, behavior: calm.matches ? 'auto' : 'smooth' }); } else a.removeAttribute('aria-current'); }
  Object.assign(scene.layers, PLAIN, reading.layers); scene.picked = reading.mark ? { type: 'mark', at: markAt(reading.mark) } : reading.see_star ? { type: 'star', id: named(reading.see_star).i } : reading.ring ? { type: 'body', id: reading.ring } : null;
  const span = ages() ? AGES : reading.run; slide.min = span[0]; slide.max = span[1]; slide.step = ages() ? 1 : .25; slide.value = ages() ? reading.at[0] : 0; S.d = moments(record, reading); slide.setAttribute('aria-valuetext', stamp());
  $('tt-near').hidden = reading.close >= reading.fov; near(); rows(); const m = unsure(yearOf(S.d)) / 60; $('tt-doubt').hidden = ages() || m < 1; $('tt-doubt').textContent = tr(`The clock of that time is unsure by about ${n(m)} minutes`, `El reloj de esa época tiene una duda de unos ${n(m)} minutos`);
  const mine_ = record.readings.indexOf(reading) + 1; $('tt-basis').firstElementChild.textContent = record.verdict ? tr(`A computed sky: possibility ${mine_} of ${record.readings.length}.`, `Un cielo calculado: posibilidad ${mine_} de ${record.readings.length}.`) : record.readings.length > 1 ? tr(`A computed sky: ${mine_} of ${record.readings.length}.`, `Un cielo calculado: ${mine_} de ${record.readings.length}.`) : tr('A computed sky.', 'Un cielo calculado.'); $('tt-basis').lastElementChild.textContent = record.verdict ? VERDICT[record.verdict][ES ? 1 : 0] + '.' : '';
  $('tt-place').textContent = S.p[L]; scene.set({ d: S.d, lat: S.p.lat, lon: S.p.lon }); look(fresh); if (!quiet) { history.replaceState(null, '', `#${record.id}${reading === record.readings[0] ? '' : '/' + reading.id}`); say(); }
}
function near() { $('tt-near').setAttribute('aria-pressed', S.near); $('tt-near').textContent = S.near ? tr('Wide view', 'Vista amplia') : tr('Look closer', 'Ver de cerca'); }
$('tt-near').addEventListener('click', () => { S.near = !S.near; near(); look(); }); $('tt-back').addEventListener('click', () => { look(); view.focus({ preventScroll: true }); }); $('tt-play').addEventListener('click', () => play());
view.addEventListener('keydown', e => { if (e.key === ' ' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); play(); } });
document.addEventListener('click', e => {
  const c = e.target.closest('[data-case]'), r = e.target.closest('[data-reading]'); if (!list.length || e.ctrlKey || e.metaKey) return;
  if (c) { e.preventDefault(); choose(list.find(x => x.id === c.dataset.case)); $('tt-panel').scrollTop = 0; } else if (r) choose(S.record, S.record.readings.find(x => x.id === r.dataset.reading));
});
const asked = () => { const [a, b] = location.hash.slice(1).split('/'), record = list.find(x => x.id === a) || list[0]; return [record, record.readings.find(x => x.id === b)]; }; addEventListener('hashchange', () => list.length && choose(...asked()));

// ---- drawing
const size = () => { const w = view.clientWidth, h = view.clientHeight; if (w && h) { scene.size(w, h); dirty = true; } }; new ResizeObserver(size).observe(view);
function notes() {  // the date, and what the mark and the still point are
  const g = scene.pen, k = scene.look, m = k.axes(), small = scene.w < 600; g.save(); g.setTransform(scene.dpr, 0, 0, scene.dpr, 0, 0); g.shadowColor = 'rgba(2,4,9,.95)'; g.shadowBlur = 6; g.textBaseline = 'middle'; g.font = `500 ${small ? 13 : 15}px "Source Serif 4",Georgia,serif`; g.fillStyle = '#e6c88f';
  const at = (v, text) => { const p = k.project(v, m); if (!p) return; const w = g.measureText(text).width, x = Math.max(8, Math.min(scene.w - w - 8, p[0] - w / 2)); g.fillText(text, x, p[1] + 30); };
  if (S.reading.mark) { const u = scene.seen(markAt(S.reading.mark)); if (u[2] > 0 || !scene.layers.ground) at(u, MARK[S.reading.mark][1]); }
  if (S.reading.see_star) at(scene.seen(scene.spot(scene.picked)), 'Polaris'); if (S.reading.near_star) at(scene.seen(starAt(S.reading.near_star.star, scene.sky.tt)), S.reading.near_star[L]);
  if (S.reading.north) { const u = unit(mul(scene.sky.turn, poles(scene.sky.tt).equator)), p = k.project(u, m); if (p) { g.strokeStyle = '#e6c88f'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(p[0] - 9, p[1]); g.lineTo(p[0] + 9, p[1]); g.moveTo(p[0], p[1] - 9); g.lineTo(p[0], p[1] + 9); g.stroke(); at(u, tr('the still point', 'el punto quieto')); } }
  g.restore();
}
let last = 0; function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (t - last) / 1000 || 0); last = t; if (!S.record || scene.lost) return; run(dt); if (dirty || S.playing) scene.set({ d: S.d, lat: S.p.lat, lon: S.p.lon }); move(dt); if (!dirty) return; dirty = false; scene.covered = covered(view, '.tt-now', '.tt-foot'); scene.render(calm.matches ? 0 : t / 1000); notes(); $('tt-at').textContent = stamp(); count();
}
scene.onlost = () => { stage.classList.remove('ready'); }; scene.onback = () => { stage.classList.add('ready'); dirty = true; };
try {
  const [records] = await Promise.all([follow(fetch(`data/observatory/${stage.dataset.list || 'records.json'}` + (stage.dataset.v || '')).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })), scene.open()]); list = records; size(); choose(...asked(), true);
  document.body.classList.add('tt-live'); opened(stage); requestAnimationFrame(frame); document.body.dataset.ready = '1'; window.skyThroughTime = { S, scene, list, figures };
} catch (e) { console.error(e); document.body.dataset.failed = '1'; failed(stage); const p = $('tt-status'); p.hidden = false; p.textContent = tr('The sky could not be loaded. The records and their sources can still be read. Load the page again to try once more.', 'No se pudo cargar el cielo. Los registros y sus fuentes se pueden leer igualmente. Vuelve a cargar la página para intentarlo otra vez.'); }
