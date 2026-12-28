// The Celestial Codex: how old each light is right now, where the thing stands over the visitor, and the search in the list. The words stand in the pages (scripts/build_codex.py).
import { load, fromEarth, LIGHT } from './orbits.js';
import { even, now } from './time.js';
import { sky, standing, horizon, mul, place, rad } from './frames.js';
import { passes } from './events.js';
import { PLACES, guess, local } from './places.js';
import { clock, wind } from './words.js';

const R = window.OAResearch, ES = R.lang() === 'es', L = ES ? 'es' : 'en', tr = (en, es) => ES ? es : en, $ = id => document.getElementById(id), all = q => [...document.querySelectorAll(q)];
if (ES) { document.documentElement.lang = 'es'; for (const e of all('[data-es]')) e.textContent = e.dataset.es; for (const e of all('[data-es-label]')) e.setAttribute('aria-label', e.dataset.esLabel); for (const e of all('[data-es-alt]')) e.alt = e.dataset.esAlt; }
$('cx-lang').value = L; $('cx-lang').addEventListener('change', e => { if (R.write(R.keys.lang, e.target.value)) location.reload(); });

const n = (v, k = 0) => v.toLocaleString(L, { minimumFractionDigits: k, maximumFractionDigits: k });
const count = (v, one, many, k = 0) => `${n(v, k)} ${v === 1 ? one : many}`;
const minutes = name => Math.hypot(...fromEarth(name, even(now()))) / LIGHT * 1440;
const age = m => m < 1 ? tr(`${n(m * 60, 1)} seconds`, `${n(m * 60, 1)} segundos`) : m < 90 ? count(Math.round(m), tr('minute', 'minuto'), tr('minutes', 'minutos')) : `${count(Math.floor(Math.round(m) / 60), tr('hour', 'hora'), tr('hours', 'horas'))} ${count(Math.round(m) % 60, tr('minute', 'minuto'), tr('minutes', 'minutos'))}`;

function here() {  // the place the visitor chose in the Observatory, or a guess from the clock of the device
  const p = (R.read('oa-observatory', {}) || {}).place, ok = (v, a) => typeof v === 'number' && Math.abs(v) <= a; return p && ok(p.lat, 90) && ok(p.lon, 180) ? PLACES.find(x => x.en === p.en) || p : guess();
}
function stands(main) {  // where it is now, and when that changes
  const p = here(), d = now(), what = main.dataset.body || place(+main.dataset.ra * rad, +main.dataset.dec * rad), s = sky(d, p.lat, p.lon), v = typeof what === 'string' ? fromEarth(what, s.tt).map((x, i) => x - standing(s)[i]) : what, h = horizon(mul(s.turn, v));
  const sun = horizon(mul(s.turn, fromEarth('sun', s.tt))).alt, t = passes(what, d, p.lat, p.lon), at = x => clock(local(p, x)), from = p[L] || p.en, up = t.up, day = up && sun > -6 && !['sun', 'moon'].includes(what);
  const now_ = up ? tr(`Seen from ${from}, it stands ${n(Math.max(0, h.alt))}° above the horizon in the ${wind(h.az, L)} right now`, `Desde ${from}, ahora mismo está a ${n(Math.max(0, h.alt))}° sobre el horizonte, hacia el ${wind(h.az, L)}`) + (day ? tr(', lost in the daylight.', ', perdido en la luz del día.') : '.') : tr(`Seen from ${from}, it is below the horizon right now.`, `Desde ${from}, ahora mismo está bajo el horizonte.`);
  const next = t.always ? tr('There it never sets.', 'Allí nunca se pone.') : t.never ? tr('There it does not rise today.', 'Allí no sale hoy.') : up && t.set ? tr(`It sets at ${at(t.set)}.`, `Se pone a las ${at(t.set)}.`) : !up && t.rise ? tr(`It rises at ${at(t.rise)} in the ${wind(t.riseAz, L)}.`, `Sale a las ${at(t.rise)} por el ${wind(t.riseAz, L)}.`) : '';
  return `${now_} ${next}`.trim();
}

const main = $('main'), rows = all('.cx-list li'), base = document.querySelector('.cx-up') ? '../' : '';
load(await fetch(`${base}data/observatory/orbits.json${new URL(import.meta.url).search}`).then(r => { if (!r.ok) throw Error(`orbits ${r.status}`); return r.json(); }));
if (rows.length) {
  for (const li of rows) if (li.dataset.body) { const m = minutes(li.dataset.body); li.querySelector('[data-age]').textContent = age(m); li.dataset.far = m / 525960; }
  for (const list of all('.cx-list')) list.append(...[...list.children].sort((a, b) => a.dataset.far - b.dataset.far));
} else {
  if (main.dataset.body) { const live = document.createElement('b'); live.textContent = age(minutes(main.dataset.body)); $('cx-light').replaceChildren(live, tr(' ago the light you see now left it.', ' hace que salió de allí la luz que ves ahora.')); }
  if (main.dataset.body || main.dataset.ra) { const tell = () => { $('cx-where').textContent = stands(main); }; tell(); setInterval(() => { if (!document.hidden) tell(); }, 60000); }
}
const q = $('cx-q'), plain = s => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
if (q) {
  const find = () => { const words = plain(q.value).split(/\s+/).filter(Boolean); let any = false; for (const li of rows) { const hit = words.every(w => plain(li.dataset.find).includes(w)); li.hidden = !hit; any ||= hit; } for (const s of all('.cx-lists section')) s.hidden = !s.querySelector('li:not([hidden])'); $('cx-none').hidden = any; };
  q.addEventListener('input', find); if (q.value) find();
}
document.documentElement.dataset.codex = 'ready';
