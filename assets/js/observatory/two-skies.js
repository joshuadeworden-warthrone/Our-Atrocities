// Two Skies: the same engine twice, side by side, for two dates (or two places) that are looked at together. What is measured stands in pairs.js.
import { Scene } from './scene.js';
import { BODY, MONTHS, date, clock } from './words.js';
import { rad, wrap, mul, poles, unit } from './frames.js';
import { star } from './catalog.js';
import { eye } from './eye.js';
import { covered, margin } from './seeing.js';
import { unsure, yearOf, calendar, moment } from './time.js';
import { PLACES, local, guess } from './places.js';
import { day, measure, still, read, write } from './pairs.js';
import { follow, opened, failed } from './loading.js';

const R = window.OAResearch, ES = R.lang() === 'es', L = ES ? 'es' : 'en', tr = (en, es) => ES ? es : en, $ = id => document.getElementById(id), all = (q, from = document) => [...from.querySelectorAll(q)];
if (ES) { document.documentElement.lang = 'es'; for (const e of all('[data-es]')) e.textContent = e.dataset.es; for (const e of all('[data-es-label]')) { e.setAttribute('aria-label', e.dataset.esLabel); if (e.title) e.title = e.dataset.esLabel; } }
$('tt-lang').value = L; $('tt-lang').addEventListener('change', e => { if (R.write(R.keys.lang, e.target.value)) location.reload(); });

const stage = $('tt-stage'), slide = $('tt-slide'), calm = matchMedia('(prefers-reduced-motion: reduce)'), touch = matchMedia('(pointer: coarse)').matches, light = touch && Math.min(screen.width, screen.height) < 700 || navigator.connection?.saveData;
const n = (v, k = 0) => v.toLocaleString(L, { minimumFractionDigits: k, maximumFractionDigits: k }), PLAIN = { figures: true, names: true, way: true, ground: true, air: true, grid: false, equator: false, ecliptic: false, kinds: true, doubt: false };
const S = { pair: null, off: 0, linked: true, held: true, playing: false, list: [] };

const half = i => {  // one of the two skies
  const view = $('ts-view-' + i), h = { i, view, dirty: true, base: 0, d: 0, side: null, was: null }; h.scene = new Scene(view, { base: '', light, lang: L, own: PLAIN, redraw: () => { h.dirty = true; } });
  h.hands = eye(view, h.scene, { moved: () => { S.held = false; $('tt-back').hidden = false; }, wake: () => { if (S.linked) carry(h); keep(h); h.dirty = true; } });
  view.addEventListener('keydown', e => { if (e.key === ' ' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); play(); } }); return h;
};
const sides = [half(0), half(1)], other = h => sides[1 - h.i], keep = h => { const k = h.scene.look; h.was = { az: k.az, alt: k.alt, fov: k.fov }; };
function carry(h) {  // what one hand does to one sky happens to the other
  const o = other(h), k = h.scene.look, q = o.scene.look, a = h.was; if (!a) return; q.az += wrap(k.az - a.az + 180, 360) - 180; q.alt += k.alt - a.alt; q.fov *= k.fov / a.fov; q.clean(); keep(o); o.dirty = true;
}
const direction = h => (name, tt) => star(h.scene.data.set, h.scene.data.names.find(s => s.name === name).i, tt);

// ---- where to look
function aim(h) {
  const { look } = h.side, k = h.scene.look; if (!look.see) { Object.assign(k, look); } else {
    const b = h.scene.all[look.see], u = h.scene.seen(b ? b.at : direction(h)(look.see, h.scene.sky.tt)); Object.assign(k, { az: wrap(Math.atan2(u[0], u[1]) / rad, 360), alt: Math.asin(Math.max(-1, Math.min(1, u[2]))) / rad, fov: look.fov });
  }
  k.clean(); keep(h); h.dirty = true;
}
function back() { S.held = true; $('tt-back').hidden = true; sides.forEach(aim); }

// ---- time: one slider turns both skies through the night
const setOff = v => { S.off = v; for (const h of sides) { h.d = h.base + v / 1440; h.scene.set({ d: h.d, lat: h.side.place.lat, lon: h.side.place.lon }); if (S.held && h.side.look.see) aim(h); h.dirty = true; } slide.setAttribute('aria-valuetext', sides.map(h => clock(local(h.side.place, h.d))).join(', ')); };
function play(on = !S.playing) { S.playing = on; S.at = null; if (on && +slide.value >= +slide.max) { slide.value = slide.min; setOff(+slide.value); } const b = $('tt-play'); stage.classList.toggle('playing', on); b.setAttribute('aria-label', on ? tr('Stop', 'Parar') : tr('Turn both skies', 'Girar los dos cielos')); b.title = b.getAttribute('aria-label'); if (!on) say(); }
slide.addEventListener('input', () => { if (S.playing) play(false); setOff(+slide.value); }); slide.addEventListener('change', say);

// ---- the numbers
const up = v => { const a = Math.round(Math.abs(v)); return a < 1 ? tr('on the horizon', 'en el horizonte') : v > 0 ? tr(`${a}° up`, `a ${a}° de altura`) : tr(`${a}° below the horizon`, `${a}° bajo el horizonte`); };
const text = (what, v) => { const k = what.split(':')[0]; return k === 'up' && S.pair.id === 'ten-days' && Math.abs(v) >= 1 ? v > 0 ? tr(`${n(v, 1)}° up`, `a ${n(v, 1)}° de altura`) : up(v) : k === 'up' || k === 'top' ? up(v) : k === 'lit' ? `${n(v * 100)}%` : k === 'gap' ? v >= 60 ? `${n(v / 60, 1)}°` : v < 2 ? `${n(v, 1)}′` : `${n(v)}′` : `${n(v, 1)}°`; };
const OWN = [{ what: 'up:sun', name: { en: 'Sun', es: 'Sol' } }, { what: 'lit:moon', name: { en: 'Moon, lit part', es: 'Luna, parte iluminada' } }];
const rows = () => S.pair.rows.map(r => ({ name: r.name[L], v: sides.map(h => text(r.what, measure(r.what, h.d, h.side.place, direction(h)))) }));
function count() { const list = rows(); sides.forEach((h, i) => { const dl = $('ts-numbers-' + i), key = list.map(r => r.name + r.v[i]).join('|'); if (dl.dataset.key === key) return; dl.dataset.key = key; dl.textContent = ''; for (const r of list) { const box = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = r.name; dd.textContent = r.v[i]; box.append(dt, dd); dl.append(box); } }); }
const spot = p => p[L] || p.en;
function caption(h) {
  const c = local(h.side.place, h.d); $('ts-at-' + h.i).textContent = h.side.label && !/\d/.test(h.side.label.en) ? h.side.label[L] : date(c, L); $('ts-place-' + h.i).textContent = h.side.label && !/\d/.test(h.side.label.en) ? `${date(c, L)}, ${clock(c)}` : `${spot(h.side.place)}, ${clock(c)}`;
  const doubt = $('ts-doubt-' + h.i), far = unsure(yearOf(h.d)) >= 60; doubt.hidden = !far; doubt.textContent = tr(`Clock unsure by ${margin(h.d, L)}`, `Hora incierta en ${margin(h.d, L)}`);
}
function glance() {  // both skies in words, for reading, for a screen reader, and for whoever cannot see the pictures
  const body = $('ts-glance'), line = (name, f) => { const row = document.createElement('tr'), th = document.createElement('th'); th.scope = 'row'; th.textContent = name; row.append(th, ...sides.map(h => { const td = document.createElement('td'); td.textContent = f(h); return td; })); return row; };
  sides.forEach(h => { $('ts-col-' + h.i).textContent = h.side.label ? h.side.label[L] : date(local(h.side.place, h.d), L); }); const high = h => k => measure('up:' + k, h.d, h.side.place, direction(h));
  body.replaceChildren(line(tr('Place and time', 'Lugar y hora'), h => `${spot(h.side.place)}, ${date(local(h.side.place, h.d), L)}, ${clock(local(h.side.place, h.d))}`), line(BODY.sun[L], h => up(high(h)('sun'))), line(BODY.moon[L], h => `${up(high(h)('moon'))}, ${n(h.scene.all.moon.lit * 100)}% ${tr('lit', 'iluminada')}`),
    line(tr('Planets above the horizon', 'Planetas sobre el horizonte'), h => ['mercury', 'venus', 'mars', 'jupiter', 'saturn'].filter(k => high(h)(k) > 0).map(k => BODY[k][L]).join(', ') || tr('none', 'ninguno')),
    line(tr('Star nearest to the still point in the north', 'Estrella más cercana al punto quieto del norte'), h => { const b = still(h.d, h.scene.data.names, (i, tt) => star(h.scene.data.set, i, tt)); return `${b.name}, ${n(b.gap, 1)}°`; }), line(tr('How sure the clock is', 'Cuánto se sabe de la hora'), h => unsure(yearOf(h.d)) < 60 ? tr('within a minute', 'con menos de un minuto de error') : margin(h.d, L)));
}
function say() { glance(); $('tt-tell').textContent = rows().map(r => `${r.name}: ${sides.map((h, i) => `${h.side.label ? h.side.label[L] : date(local(h.side.place, h.d), L)}, ${r.v[i]}`).join('; ')}`).join('. ') + '.'; }

// ---- choosing a pair
function choose(pair, quiet) {
  if (S.playing) play(false); S.pair = pair; S.held = true; $('tt-back').hidden = true; for (const a of all('.tt-case')) a.hidden = a.id !== 'case-' + pair.id;
  for (const a of all('[data-case]')) { if (a.dataset.case === pair.id) { a.setAttribute('aria-current', 'true'); const o = a.closest('ol'); o.scrollTo({ left: a.parentElement.offsetLeft - o.clientWidth / 2 + a.offsetWidth / 2, behavior: calm.matches ? 'auto' : 'smooth' }); } else a.removeAttribute('aria-current'); }
  slide.value = 0; sides.forEach((h, i) => { h.side = pair.sides[i]; h.base = day(h.side); Object.assign(h.scene.layers, PLAIN, pair.layers); h.view.setAttribute('aria-label', `${tr('Sky', 'Cielo')} ${i + 1}: ${h.side.label ? h.side.label[L] + ', ' : ''}${spot(h.side.place)}`); }); setOff(0); sides.forEach(aim); count(); glance();
  if (!quiet) { history.replaceState(null, '', '#' + (pair.id === 'own' ? `own/${pair.sides.map(write).join('/')}` : pair.id)); say(); }
}
document.addEventListener('click', e => { const c = e.target.closest('[data-case]'); if (!c || !S.list.length || e.ctrlKey || e.metaKey) return; e.preventDefault(); choose(c.dataset.case === 'own' ? own() : S.list.find(x => x.id === c.dataset.case)); $('tt-panel').scrollTop = 0; });

// ---- two skies of one's own
const f = (i, k) => $(`ts-f-${k}-${i}`), LOOK = p => ({ az: p.lat < 0 ? 0 : 180, alt: 34, fov: 96 });
const make = found => ({ id: 'own', layers: {}, stars: [], rows: OWN, sides: found.map(s => ({ ...s, look: LOOK(s.place) })) });
for (const i of [0, 1]) { f(i, 'month').append(...MONTHS[L].map((m, k) => new Option(m, k + 1))); f(i, 'place').append(...PLACES.map(p => new Option(p[L], p.en))); }
function fill(found) { found.forEach(({ at: [y, m, d, h, mi], place }, i) => { const sel = f(i, 'place'), key = PLACES.includes(place) ? place.en : 'there'; sel.querySelector('[value=there]')?.remove(); if (key === 'there') sel.append(new Option(spot(place), 'there')); sel.value = key; sel.place = place; f(i, 'day').value = d; f(i, 'month').value = m; f(i, 'year').value = y > 0 ? y : 1 - y; f(i, 'era').value = y > 0 ? 'ce' : 'bce'; f(i, 'time').value = `${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}`; }); }
function own(found) {  // from the address, or tonight beside the same evening five hundred years ago
  if (!found) { const p = guess(), c = calendar(moment(...(t => [t.getFullYear(), t.getMonth() + 1, t.getDate()])(new Date()))), at = [c.year, c.month, c.day === 29 && c.month === 2 ? 28 : c.day, 21, 0]; found = [{ at: [at[0] - 500, ...at.slice(1)], place: p }, { at, place: p }]; } fill(found); return make(found);
}
$('ts-form').addEventListener('submit', e => {
  e.preventDefault(); const say_ = $('ts-f-say'), found = []; say_.textContent = '';
  for (const i of [0, 1]) {
    const y = +f(i, 'year').value * 1, year = f(i, 'era').value === 'bce' ? 1 - y : y, m = +f(i, 'month').value, d = +f(i, 'day').value, [h, mi] = f(i, 'time').value.split(':').map(Number), wrong = (k, en, es) => { say_.textContent = `${tr(i ? 'Right sky' : 'Left sky', i ? 'Cielo derecho' : 'Cielo izquierdo')}: ${tr(en, es)}`; f(i, k).focus(); return true; };
    if (!Number.isInteger(y) || y < 1 || y > 3000) { wrong('year', 'the year must be between 3000 BCE and 3000.', 'el año debe estar entre 3000 a. C. y 3000.'); return; } if (!Number.isFinite(h) || !Number.isFinite(mi)) { wrong('time', 'give an hour, such as 21:00.', 'escribe una hora, como 21:00.'); return; }
    const c = calendar(moment(year, m, d, 12)); if (!Number.isInteger(d) || c.day !== d || c.month !== m || c.year !== year) { if (year === 1582 && m === 10 && d > 4 && d < 15) wrong('day', 'the days from 5 to 14 October 1582 were left out of the calendar.', 'los días del 5 al 14 de octubre de 1582 se quitaron del calendario.'); else wrong('day', 'that day is not in the calendar.', 'ese día no está en el calendario.'); return; }
    found.push({ at: [year, m, d, h, mi], place: f(i, 'place').value === 'there' ? f(i, 'place').place : PLACES.find(p => p.en === f(i, 'place').value) });
  }
  choose(make(found)); if (stage.getBoundingClientRect().bottom < 120 || stage.getBoundingClientRect().top < 0) stage.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' });
});
const asked = () => { const [a, b, c] = location.hash.slice(1).split('/'); if (a === 'own') { const x = read(b, PLACES), y = read(c, PLACES); return own(x && y ? [x, y] : null); } return S.list.find(x => x.id === a) || S.list[0]; };
addEventListener('hashchange', () => S.list.length && choose(asked()));

// ---- buttons
$('tt-play').addEventListener('click', () => play()); $('tt-back').addEventListener('click', () => { slide.value = 0; if (S.playing) play(false); setOff(0); back(); say(); sides[0].view.focus({ preventScroll: true }); });
$('ts-link').addEventListener('click', () => { S.linked = !S.linked; $('ts-link').setAttribute('aria-pressed', S.linked); });

// ---- drawing
const size = h => { const w = h.view.clientWidth, t = h.view.clientHeight; if (w && t) { h.scene.size(w, t); h.dirty = true; } }; for (const h of sides) new ResizeObserver(() => size(h)).observe(h.view);
function notes(h) {  // the stars that the pair is about, and the point that stands still
  const { scene } = h, g = scene.pen, k = scene.look, m = k.axes(); g.save(); g.setTransform(scene.dpr, 0, 0, scene.dpr, 0, 0); g.shadowColor = 'rgba(2,4,9,.95)'; g.shadowBlur = 6; g.textBaseline = 'middle'; g.font = `500 ${scene.w < 420 ? 13 : 15}px "Source Serif 4",Georgia,serif`; g.fillStyle = g.strokeStyle = '#e6c88f'; g.lineWidth = 1.5;
  const put = (u, words, ring) => { if (scene.layers.ground && u[2] < 0) return; const p = k.project(u, m); if (!p || p[0] < 0 || p[0] > scene.w || p[1] < 0 || p[1] > scene.h) return; g.beginPath(); if (ring) g.arc(p[0], p[1], 7.5, 0, 7); else { g.moveTo(p[0] - 9, p[1]); g.lineTo(p[0] + 9, p[1]); g.moveTo(p[0], p[1] - 9); g.lineTo(p[0], p[1] + 9); } g.stroke(); if (words) { const w = g.measureText(words).width; g.fillText(words, Math.max(8, Math.min(scene.w - w - 8, p[0] - w / 2)), p[1] + (ring ? -20 : 24)); } };
  for (const s of S.pair.stars) put(scene.seen(direction(h)(s, scene.sky.tt)), scene.data.names.find(x => x.name === s).mag > 1.7 ? s : '', true); if (S.pair.pole) put(unit(mul(scene.sky.turn, poles(scene.sky.tt).equator)), tr('the still point', 'el punto quieto')); g.restore();
}
let last = 0, told = 0; function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (t - last) / 1000 || 0); last = t; if (!S.pair || document.hidden) return;
  if (S.playing) { S.at = Math.min(+slide.max, (S.at ?? +slide.value) + 24 * dt); slide.value = S.at; setOff(S.at); if (S.at >= +slide.max) play(false); }
  let drew = false; for (const h of sides) if (h.dirty && !h.scene.lost) { h.dirty = false; drew = true; h.scene.covered = covered(h.view, `#ts-now-${h.i}`); h.scene.render(0); notes(h); caption(h); }
  if (drew && (t - told > 120 || !S.playing)) { told = t; count(); }
}
for (const h of sides) { h.scene.onlost = () => { h.view.classList.add('lost'); }; h.scene.onback = () => { h.view.classList.remove('lost'); h.dirty = true; }; }
try {
  const [pairs] = await Promise.all([follow(fetch('data/observatory/pairs.json' + (stage.dataset.v || '')).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })), ...sides.map(h => h.scene.open())]); S.list = pairs; sides.forEach(size); choose(asked(), true);
  document.body.classList.add('tt-live'); sides.forEach(size); opened(stage); requestAnimationFrame(frame); document.body.dataset.ready = '1'; window.twoSkies = { S, sides, rows, aim, setOff };
} catch (e) { console.error(e); document.body.dataset.failed = '1'; failed(stage); const p = $('tt-status'); p.hidden = false; p.textContent = tr('The skies could not be loaded. The pairs and their sources can still be read. Load the page again to try once more.', 'No se pudieron cargar los cielos. Las parejas y sus fuentes se pueden leer igualmente. Vuelve a cargar la página para intentarlo otra vez.'); }
