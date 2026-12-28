// The Sacred Sky: one thing in the sky, and what different peoples said of it. The words stand in the page (scripts/build_sacred.py); this file sets the sky of each voice, with its own lines and names.
import { Scene } from './scene.js';
import { follow, opened, failed } from './loading.js';
import { calendar, unsure, yearOf } from './time.js';
import { BODY, date, clock } from './words.js';
import { rad, wrap } from './frames.js';
import { star } from './catalog.js';
import { eye } from './eye.js';
import { when, measure, find, lines, where } from './voices.js';

const R = window.OAResearch, ES = R.lang() === 'es', L = ES ? 'es' : 'en', tr = (en, es) => ES ? es : en, $ = id => document.getElementById(id), all = (q, from = document) => [...from.querySelectorAll(q)];
if (ES) { document.documentElement.lang = 'es'; for (const e of all('[data-es]')) e.textContent = e.dataset.es; for (const e of all('[data-es-label]')) { e.setAttribute('aria-label', e.dataset.esLabel); if (e.title) e.title = e.dataset.esLabel; } }
$('tt-lang').value = L; $('tt-lang').addEventListener('change', e => { if (R.write(R.keys.lang, e.target.value)) location.reload(); });

const stage = $('tt-stage'), view = $('tt-view'), slide = $('tt-slide'), calm = matchMedia('(prefers-reduced-motion: reduce)'), light = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 700 || navigator.connection?.saveData;
const S = { thing: null, voice: null, d: 0, western: false, held: true, playing: false }; let dirty = true, scene, list = [], glide = null;
const PLAIN = { figures: true, names: false, way: true, ground: true, air: true, grid: false, equator: false, ecliptic: false };
scene = new Scene(view, { base: '', light, lang: L, own: PLAIN, redraw: () => { dirty = true; } });
eye(view, scene, { moved: () => { S.held = false; glide = null; $('tt-back').hidden = false; }, wake: () => { dirty = true; } });
const starAt = (name, tt) => star(scene.data.set, find(scene.data.names, name).i, tt), spotOf = what => where(what, scene.all, scene.sky.tt, starAt);

// ---- where to look: the thing itself, low enough in the picture that the ground gives it a place
function aim() {
  const v = S.voice, fov = v.fov; if (v.aim === 'north') return { az: 0, alt: Math.max(v.place.lat, fov * .32), fov };
  const u = scene.seen(spotOf(v.aim)), alt = Math.asin(Math.max(-1, Math.min(1, u[2]))) / rad; return { az: wrap(Math.atan2(u[0], u[1]) / rad, 360), alt: Math.max(Math.min(alt, 90 - fov * .3) - fov * .1, fov * .2), fov };
}
function look(jump) { const k = scene.look, to = aim(); if (jump || calm.matches) { Object.assign(k, to); glide = null; } else glide = { a: { az: k.az, alt: k.alt, fov: k.fov }, t: 0 }; S.held = true; $('tt-back').hidden = true; dirty = true; }
function move(dt) {
  if (!S.held) return; const to = aim(), k = scene.look; if (!glide) { if (k.az !== to.az || k.alt !== to.alt || k.fov !== to.fov) { Object.assign(k, to); dirty = true; } return; }
  glide.t = Math.min(1, glide.t + dt / 1.1); const e = glide.t ** 2 * (3 - 2 * glide.t), a = glide.a, turn = wrap(to.az - a.az + 180, 360) - 180; k.az = a.az + turn * e; k.alt = a.alt + (to.alt - a.alt) * e; k.fov = a.fov * (to.fov / a.fov) ** e; dirty = true; if (glide.t === 1) glide = null;
}

// ---- time: through the night, or through the year at one hour
const days = () => S.voice.slide.unit === 'day', setAt = v => { S.d = when(S.voice, v); slide.setAttribute('aria-valuetext', stamp()); dirty = true; };
function stamp() { const c = calendar(S.d + S.voice.place.lon / 360); return `${date(c, L)}, ${clock(c)}`; }
function play(on = !S.playing) {
  S.playing = on; if (on && +slide.value >= +slide.max) { slide.value = slide.min; setAt(+slide.value); } const b = $('tt-play'); stage.classList.toggle('playing', on); b.setAttribute('aria-label', on ? tr('Stop', 'Parar') : tr('Let time run', 'Dejar correr el tiempo')); b.title = b.getAttribute('aria-label'); if (!on) say();
}
function run(dt) { if (!S.playing) return; S.at = Math.min(+slide.max, (S.at ?? +slide.value) + (slide.max - slide.min) / 24 * dt); slide.value = S.at; setAt(+slide.value); if (S.at >= +slide.max) play(false); }
slide.addEventListener('input', () => { if (S.playing) play(false); S.at = null; setAt(+slide.value); }); slide.addEventListener('change', say);

// ---- the numbers, in words
const n = (v, k = 0) => v.toLocaleString(ES ? 'es' : 'en', { minimumFractionDigits: k, maximumFractionDigits: k }), WINDS = [['north', 'norte'], ['northeast', 'noreste'], ['east', 'este'], ['southeast', 'sureste'], ['south', 'sur'], ['southwest', 'suroeste'], ['west', 'oeste'], ['northwest', 'noroeste']];
const up = v => { const a = Math.round(Math.abs(v)); return a < 1 ? tr('on the horizon', 'en el horizonte') : v > 0 ? tr(`${a}° up`, `a ${a}° de altura`) : tr(`${a}° below the horizon`, `${a}° bajo el horizonte`); };
const called = id => (S.voice.names.find(x => x.at === id) || { [L]: BODY[id]?.[L] || (id === 'coalsack' ? tr('The emu’s head', 'La cabeza del emú') : id) })[L].replace(/^./, c => c.toUpperCase());
const wordsOf = (m, v) => { const [kind, a, b] = m.split('_'); return kind === 'apart' ? [tr(`${called(a)} and ${called(b)}`, `${called(a)} y ${called(b)}`), v < .1 ? tr(`${n(v * 60, 1)} arc minutes apart`, `a ${n(v * 60, 1)} minutos de arco`) : tr(`${n(v, 1)}° apart`, `a ${n(v, 1)}°`)] : kind === 'lit' ? [called(a), tr(`${n(v)}% lit`, `${n(v)}% iluminada`)] : kind === 'bearing' ? [tr('Direction', 'Dirección'), `${tr(...WINDS[Math.round(v / 45) % 8])}, ${n(v)}°`] : [called(a), up(v)]; };
const shownNumbers = () => Object.keys(S.voice.expect).filter(m => !m.startsWith('low')), figures = () => shownNumbers().map(m => [m, measure(m, S.d, S.voice.place, starAt)]);
let shown = new Map(); function rows() { const dl = $('tt-numbers'); dl.textContent = ''; shown = new Map(); for (const m of shownNumbers()) { const box = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd'); box.append(dt, dd); dl.append(box); shown.set(m, [dt, dd]); } }
function count() { for (const [m, v] of figures()) { const [name, text] = wordsOf(m, v), [dt, dd] = shown.get(m); if (dd.textContent !== text) dd.textContent = text; if (dt.textContent !== name) dt.textContent = name; } }
function say() { $('tt-tell').textContent = `${stamp()}. ${figures().map(([m, v]) => wordsOf(m, v).join(': ')).join('. ')}.`; }

// ---- choosing a thing, and a voice that speaks of it
function dress() { scene.drawn = S.western ? null : lines(scene.data.names, S.voice); scene.layers.names = S.western; scene.shapes(); const b = $('ss-west'); b.setAttribute('aria-pressed', S.western); b.textContent = S.western ? tr('Their names', 'Sus nombres') : tr('Today’s names', 'Nombres de hoy'); dirty = true; }
function choose(thing, voice = thing.voices[0], quiet) {
  const fresh = S.thing !== thing, near = !fresh; Object.assign(S, { thing, voice, at: null, western: false }); if (S.playing) play(false);
  for (const a of all('.tt-case')) a.hidden = a.id !== 'case-' + thing.id; for (const b of all('[data-voice]')) { const on = b.dataset.voice === voice.id; b.setAttribute('aria-expanded', on); $('voice-' + b.dataset.voice).hidden = !on; }
  for (const a of all('[data-case]')) { const on = a.dataset.case === thing.id; if (on) { a.setAttribute('aria-current', 'true'); const o = a.closest('ol'); o.scrollTo({ left: a.parentElement.offsetLeft - o.clientWidth / 2 + a.offsetWidth / 2, behavior: calm.matches ? 'auto' : 'smooth' }); } else a.removeAttribute('aria-current'); }
  Object.assign(scene.layers, PLAIN, voice.layers); slide.min = voice.slide.from; slide.max = voice.slide.to; slide.step = days() ? 1 : .5; slide.value = 0; S.d = when(voice); slide.setAttribute('aria-label', days() ? tr('Day of the year', 'Día del año') : tr('Hour of the night', 'Hora de la noche')); slide.setAttribute('aria-valuetext', stamp());
  $('tt-place').textContent = voice.place[L]; const m = unsure(yearOf(S.d)) / 60; $('tt-doubt').hidden = m < 5; $('tt-doubt').textContent = tr(`The clock of that time is unsure by about ${n(m)} minutes`, `El reloj de esa época tiene una duda de unos ${n(m)} minutos`);
  rows(); scene.set({ d: S.d, lat: voice.place.lat, lon: voice.place.lon }); dress(); look(!near || quiet); if (!quiet) { history.replaceState(null, '', `#${thing.id}${voice === thing.voices[0] ? '' : '/' + voice.id}`); say(); }
}
$('ss-west').addEventListener('click', () => { S.western = !S.western; dress(); }); $('tt-back').addEventListener('click', () => { look(); view.focus({ preventScroll: true }); }); $('tt-play').addEventListener('click', () => play());
view.addEventListener('keydown', e => { if (e.key === ' ' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); play(); } });
document.addEventListener('click', e => {
  const c = e.target.closest('[data-case]'), b = e.target.closest('[data-voice]'); if (!list.length || e.ctrlKey || e.metaKey) return;
  if (c) { e.preventDefault(); choose(list.find(x => x.id === c.dataset.case)); $('tt-panel').scrollTop = 0; } else if (b) { choose(S.thing, S.thing.voices.find(x => x.id === b.dataset.voice)); const box = $('tt-panel'), r = b.getBoundingClientRect(), t = box.getBoundingClientRect(); if (r.top < t.top) box.scrollTop += r.top - t.top - 8; }
});
const asked = () => { const [a, b] = location.hash.slice(1).split('/'), thing = list.find(x => x.id === a) || list[0]; return [thing, thing.voices.find(x => x.id === b)]; }; addEventListener('hashchange', () => list.length && choose(...asked()));

// ---- drawing
const size = () => { const w = view.clientWidth, h = view.clientHeight; if (w && h) { scene.size(w, h); dirty = true; } }; new ResizeObserver(size).observe(view);
function names() {  // what this people called what stands here
  if (S.western) return; const g = scene.pen, k = scene.look, m = k.axes(), small = scene.w < 600; g.save(); g.setTransform(scene.dpr, 0, 0, scene.dpr, 0, 0); g.shadowColor = 'rgba(2,4,9,.95)'; g.shadowBlur = 6; g.textBaseline = 'middle'; g.font = `500 ${small ? 15 : 19}px "Source Serif 4",Georgia,serif`;
  for (const x of S.voice.names) { const u = scene.seen(spotOf(x.at)); if (u[2] < -.004) continue; let p = k.project(u, m); if (!p) continue; const line = S.voice.lines.find(l => l.slice(1, -1).includes(x.at)), ends = line && line.map(n => k.project(scene.seen(spotOf(n)), m)).filter(Boolean); if (ends?.length) p = [ends.reduce((a, q) => a + q[0], 0) / ends.length, Math.max(...ends.map(q => q[1]))];
    const body = typeof x.at === 'string' && scene.all[x.at], r = body ? body.size * k.scale : 0, area = Array.isArray(x.at), w = g.measureText(x[L]).width, X = Math.max(8, Math.min(scene.w - w - 8, p[0] - w / 2)), Y = p[1] + (area ? 0 : x.at === 'sun' ? -Math.max(70, r + 40) : Math.max(24, r + 20)); if (p[0] < -60 || p[0] > scene.w + 60 || Y > scene.h - 12) continue; g.fillStyle = area ? '#d9c39a' : '#f0d9a8'; g.fillText(x[L], X, Y); }
  g.restore();
}
let last = 0; function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (t - last) / 1000 || 0); last = t; if (!S.voice || scene.lost) return; run(dt); if (dirty || S.playing) scene.set({ d: S.d, lat: S.voice.place.lat, lon: S.voice.place.lon }); move(dt); if (!dirty) return; dirty = false; scene.render(calm.matches ? 0 : t / 1000); names(); $('tt-at').textContent = stamp(); count();
}
scene.onlost = () => { stage.classList.remove('ready'); }; scene.onback = () => { stage.classList.add('ready'); dirty = true; };
try {
  const [things] = await Promise.all([follow(fetch('data/observatory/sacred.json' + (stage.dataset.v || '')).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })), scene.open()]); list = things; size(); choose(...asked(), true);
  document.body.classList.add('tt-live'); opened(stage); requestAnimationFrame(frame); document.body.dataset.ready = '1'; window.sacredSky = { S, scene, list, figures };
} catch (e) { console.error(e); document.body.dataset.failed = '1'; failed(stage); const p = $('tt-status'); p.hidden = false; p.textContent = tr('The sky could not be loaded. Every tradition and its sources can still be read. Load the page again to try once more.', 'No se pudo cargar el cielo. Todas las tradiciones y sus fuentes se pueden leer igualmente. Vuelve a cargar la página para intentarlo otra vez.'); }
