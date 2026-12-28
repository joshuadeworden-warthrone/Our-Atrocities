// The Celestial Sanctuary: the real sky of tonight, a time of quiet under it, and lights for those who are remembered. The words that never change stand in the page (scripts/build_celestial.py).
// What a visitor writes here is kept only in this browser, with the other private things of the Sanctuary (../sanctuary/state.js). It never goes into an address, a request or Theia.
import { Scene } from './scene.js';
import { follow, opened, failed } from './loading.js';
import { calendar, moment, now } from './time.js';
import { PLACES, guess, local, moment_, civil } from './places.js';
import { date, clock, wind, year as yearWord, MONTHS } from './words.js';
import { rad, wrap } from './frames.js';
import { star } from './catalog.js';
import { eye } from './eye.js';
import { yearsAt, wanted, answers, lightOf, night, sunUp, showing, stands } from './lights.js';
import { store, light, MOST_LIGHTS } from '../sanctuary/state.js';
import * as sound from '../sanctuary/sound.js';

const R = window.OAResearch, ES = R.lang() === 'es', L = ES ? 'es' : 'en', tr = (en, es) => ES ? es : en, $ = id => document.getElementById(id), all = (q, from = document) => [...from.querySelectorAll(q)];
const make = (tag, text, cls) => { const e = document.createElement(tag); if (text !== undefined && text !== null) e.textContent = text; if (cls) e.className = cls; return e; };
if (ES) { document.documentElement.lang = 'es'; for (const e of all('[data-es]')) e.textContent = e.dataset.es; for (const e of all('[data-es-label]')) { e.setAttribute('aria-label', e.dataset.esLabel); if (e.title) e.title = e.dataset.esLabel; } }
$('cs-lang').value = L; $('cs-lang').addEventListener('change', e => { if (R.write(R.keys.lang, e.target.value)) location.reload(); });

const KEY = 'oa-observatory', stage = $('cs-stage'), view = $('cs-view'), calm = matchMedia('(prefers-reduced-motion: reduce)'), phone = matchMedia('(max-width:760px)');
const saver = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 700 || navigator.connection?.saveData, num = (v, a, b) => typeof v === 'number' && v >= a && v <= b;
const kept = R.read(KEY, {}) || {}, home = kept.place && num(kept.place.lat, -90, 90) && num(kept.place.lon, -180, 180) ? PLACES.find(p => p.en === kept.place.en) || { en: String(kept.place.en || ''), es: String(kept.place.es || ''), lat: kept.place.lat, lon: kept.place.lon, zone: kept.place.zone || null } : guess();
const S = { d: now(), home, place: home, live: true, open: null, found: null, asked: null, editing: null, sit: null, past: false };  // home: where the visitor is. place: whose sky is shown
let dirty = true, scene, list = [], events = [], glide = null, ring = null;
scene = new Scene(view, { base: '', light: saver, lang: L, flat: kept.flat === true, own: { figures: false, names: false, way: true, ground: true, air: true, grid: false, equator: false, ecliptic: false }, redraw: () => { dirty = true; } });
eye(view, scene, { moved: () => { glide = null; }, wake: () => { dirty = true; } });
const n = (v, k = 0) => v.toLocaleString(L, { minimumFractionDigits: k, maximumFractionDigits: k }), spot = p => p[L] || p.en || `${n(Math.abs(p.lat), 1)}° ${p.lat < 0 ? 'S' : 'N'}, ${n(Math.abs(p.lon), 1)}° ${p.lon < 0 ? tr('W', 'O') : 'E'}`;
const tell = t => { $('cs-tell').textContent = ''; requestAnimationFrame(() => { $('cs-tell').textContent = t; }); };

// ---- time and place
function tonight() {  // By day the coming night is shown, because a blue sky has no stars
  S.place = S.home; S.past = false; S.d = now(); S.live = sunUp(S.d, S.home) < -8; if (!S.live) { const [a, b] = night(S.d, S.home); S.d = a + (b - a) * .15; } dirty = true; caption();
}
function caption() {
  const c = local(S.place, S.d), today = local(S.place, now()); $('cs-where').textContent = spot(S.place);
  $('cs-when').textContent = S.live ? tr(`Now, ${clock(c)}`, `Ahora, ${clock(c)}`) : !S.past && c.day === today.day && c.month === today.month ? tr(`Tonight at ${clock(c)}`, `Esta noche a las ${clock(c)}`) : `${date(c, L)}, ${clock(c)}`; $('cs-back').hidden = S.sit || S.live || !S.away && !S.past;
}
const best = () => {  // the side of the sky with the most to see
  const bright = scene.data.names.filter(s => s.mag < 2.4).map(s => [stand(star(scene.data.set, s.i, scene.sky.tt)), 1.6 - s.mag / 2]).filter(([h]) => h.alt > 8 && h.alt < 60); let most = -1, side = 180;
  for (let az = 0; az < 360; az += 10) { const sum = bright.reduce((t, [h, w]) => { const off = Math.abs(wrap(h.az - az + 180, 360) - 180); return off < 42 ? t + w * (1 - off / 90) : t; }, 0); if (sum > most) { most = sum; side = az; } } return side;
};
const stand = v => { const u = scene.seen(v); return { az: wrap(Math.atan2(u[0], u[1]) / rad, 360), alt: Math.asin(Math.max(-1, Math.min(1, u[2]))) / rad }; };
function go(to) {  // turn the eye. A sheet at the side hides part of the sky, so what is looked at stands beside it
  const k = scene.look, fov = to.fov, aside = S.open && !phone.matches ? 200 / (view.clientHeight || 700) * fov : 0, end = { az: wrap(to.az + aside / Math.max(.2, Math.cos(to.alt * rad)), 360), alt: Math.max(fov * .28, Math.min(to.alt, 90 - fov * .2)), fov };
  if (calm.matches || document.hidden) { Object.assign(k, end); glide = null; } else glide = { a: { az: k.az, alt: k.alt, fov: k.fov }, b: end, t: 0 }; dirty = true;
}
function move(dt) { if (!glide) return; glide.t = Math.min(1, glide.t + dt / 2.2); const { a, b } = glide, e = glide.t ** 2 * (3 - 2 * glide.t), k = scene.look; k.az = a.az + (wrap(b.az - a.az + 180, 360) - 180) * e; k.alt = a.alt + (b.alt - a.alt) * e; k.fov = a.fov * (b.fov / a.fov) ** e; dirty = true; if (glide.t === 1) glide = null; }
const wide = () => phone.matches ? 64 : 78;
function home_() { S.away = false; ring = null; tonight(); place(); go({ az: best(), alt: 26, fov: wide() }); }
const place = () => scene.set({ d: S.d, lat: S.place.lat, lon: S.place.lon });

// ---- the sheets. One at a time
const doors = Object.fromEntries(['sit', 'remember', 'kept', 'place'].map(k => [k, $('cs-' + k)])), sheet = k => $('cs-sheet-' + k);
function low() { stage.style.setProperty('--low', S.open && phone.matches ? Math.min(sheet(S.open).offsetHeight, stage.clientHeight * .62) + 'px' : '0px'); }
function show(k) {
  if (S.open === k) return shut(true); shut(); S.open = k; sheet(k).hidden = false; doors[k].setAttribute('aria-expanded', 'true'); stage.classList.add('has-sheet'); if (k === 'kept') keptList(); if (k === 'place') fillPlace(); if (k === 'remember' && !S.found) form(); low(); (sheet(k).querySelector('h2') || sheet(k)).focus({ preventScroll: true });
}
function shut(back) { if (!S.open) return; const k = S.open; sheet(k).hidden = true; doors[k].setAttribute('aria-expanded', 'false'); stage.classList.remove('has-sheet'); S.open = null; low(); if (back) doors[k].focus({ preventScroll: true }); }
for (const [k, b] of Object.entries(doors)) b.addEventListener('click', () => show(k)); for (const b of all('[data-shut]')) b.addEventListener('click', () => shut(true)); $('cs-back').addEventListener('click', () => { home_(); view.focus({ preventScroll: true }); });
stage.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (S.sit) end(); else if (S.open) { e.stopPropagation(); shut(true); } });

// ---- the visitor's place, shared with the Living Sky
for (const box of [$('cs-f-home'), $('cs-f-place')]) for (const p of [...PLACES].sort((a, b) => a[L].localeCompare(b[L], L))) box.append(Object.assign(make('option', p[L]), { value: p.en }));
const own = Object.assign(make('option', ''), { value: '' }), own2 = own.cloneNode(); $('cs-f-home').prepend(own); $('cs-f-place').prepend(own2);
function fillPlace() { const known = PLACES.includes(S.home); own.textContent = own2.textContent = known ? '' : spot(S.home); own.hidden = own2.hidden = known; $('cs-f-home').value = known ? S.home.en : ''; $('cs-f-say').textContent = ''; }
function settle(p) { S.home = p; kept.place = { ...p }; R.write(KEY, kept); fillPlace(); $('cs-f-place').value = PLACES.includes(p) ? p.en : ''; S.found = null; ring = null; home_(); }
$('cs-f-home').addEventListener('change', e => { const p = PLACES.find(x => x.en === e.target.value); if (p) settle(p); });
$('cs-f-here').addEventListener('click', () => {
  const say = t => { $('cs-f-say').textContent = t; }; if (!navigator.geolocation) return say(tr('This browser cannot tell where it is.', 'Este navegador no puede decir dónde está.')); say(tr('Asking your browser…', 'Preguntando a tu navegador…'));
  navigator.geolocation.getCurrentPosition(p => { let zone = null; try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { /* the sun's time then */ } settle({ en: 'My place', es: 'Mi lugar', lat: Math.round(p.coords.latitude * 10) / 10, lon: Math.round(p.coords.longitude * 10) / 10, zone }); say(tr('Rounded to about 10 km. It stays in this browser.', 'Redondeado a unos 10 km. Se queda en este navegador.')); },
    () => say(tr('Your browser did not share a place. Choose one from the list.', 'Tu navegador no compartió un lugar. Elige uno de la lista.')), { maximumAge: 6e5, timeout: 1e4 });
});

// ---- a star, in words
const full = s => s.name || `${s.letter} ${s.con}`, inside = s => scene.data.figs.find(f => f.id === s.con)?.name || s.con, off = s => s.give < 1 ? tr('less than a year', 'menos de un año') : s.give < 1.5 ? tr('a year', 'un año') : tr(`${n(Math.round(s.give))} years`, `${n(Math.round(s.give))} años`), left = s => Math.floor(yearsAt(S.live || S.past ? now() : S.d) - s.ly);
const many = v => v < 20 ? n(v, 1) : n(Math.round(v)), years = v => tr(`${many(v)} years`, `${many(v)} años`);
const about = s => tr(`${full(s)}’s light tonight left around ${left(s)}.`, `La luz de ${full(s)} de esta noche salió hacia ${left(s)}.`);
function when(a) {  // of someone's day, as it was given
  if (!a.month) return yearWord(a.year, L); if (!a.day) return tr(`${MONTHS.en[a.month - 1]} ${yearWord(a.year, L)}`, `${MONTHS.es[a.month - 1]} de ${yearWord(a.year, L)}`); return date(a, L);
}

// ---- remembering: which star's light set out then
const F = k => $('cs-f-' + k); MONTHS[L].forEach((m, i) => F('month').append(Object.assign(make('option', m), { value: i + 1 })));
function form(from) {  // the empty form, or a kept light to change
  sheet('remember').scrollTop = 0; S.found = null; S.editing = from || null; $('cs-found').hidden = true; $('cs-ask').hidden = false; F('error').textContent = ''; $('cs-form').reset(); fillPlace(); F('place').value = PLACES.includes(S.home) ? S.home.en : ''; $('cs-hits').textContent = ''; F('q').value = ''; near();
  if (from) { F('name').value = from.name; F('text').value = from.text; F('year').value = from.year; F('month').value = from.month || ''; F('day').value = from.day || ''; } $('cs-pick').hidden = !!from;
}
$('cs-form').addEventListener('submit', e => {
  e.preventDefault(); const bad = (t, k) => { F('error').textContent = t; F(k).setAttribute('aria-invalid', 'true'); F(k).focus(); }; for (const x of all('[aria-invalid]', $('cs-form'))) x.removeAttribute('aria-invalid'); F('error').textContent = '';
  const year = +F('year').value, month = +F('month').value || 0, day = +F('day').value || 0; if (!Number.isInteger(year) || year < 1 || year > 3000) return bad(tr('A year is all it needs. Write it with four digits, such as 1987.', 'Solo hace falta un año. Escríbelo con cuatro cifras, como 1987.'), 'year');
  if (day && !month) return bad(tr('Choose the month too, or leave the day empty.', 'Elige también el mes, o deja vacío el día.'), 'month'); if (day) { const c = calendar(moment(year, month, day, 12)); if (c.day !== day || c.month !== month) return bad(tr('That month has no such day.', 'Ese mes no tiene ese día.'), 'day'); }
  if (wanted(year, month, day).y - (month ? 0 : .5) > yearsAt(now())) return bad(tr('That day has not come yet.', 'Ese día aún no ha llegado.'), 'year');
  find({ name: F('name').value.trim(), text: F('text').value.trim(), year, month, day, of: S.editing?.of || '', where: PLACES.find(p => p.en === F('place').value) || S.home });
});
function find(a) {  // a: { name, text, year, month, day, of, where }
  S.asked = a; const got = lightOf(list, wanted(a.year, a.month, a.day), yearsAt(now()), S.home.lat); S.found = got; S.kept = null; if (S.editing && got.star) { const same = [got.star, ...got.others].find(s => s.hip === S.editing.star); if (same) { got.others = [got.star, ...got.others].filter(s => s !== same); got.star = same; } } result(); if (got.star) look(got.star); else { ring = null; home_(); }
}
function look(s) {  // the hour at which it can be seen, and the eye on it
  tonight(); if (!s) return; const h = stands(S.d, S.home, scene.data.set, s.i); S.shown = null; S.away = false; if (h.alt < 12) { S.shown = showing(S.d, S.home, scene.data.set, s.i); S.d = S.shown.d; S.live = false; S.away = true; } place(); ring = s.i; const k = stand(star(scene.data.set, s.i, scene.sky.tt)); go({ ...k, fov: phone.matches ? 46 : 52 }); caption(); whereNow(s, k);
}
function whereNow(s, k) { const c = local(S.home, S.d), up = tr(`${n(Math.round(k.alt))}° up in the ${wind(k.az, 'en')}`, `a ${n(Math.round(k.alt))}° de altura, hacia el ${wind(k.az, 'es')}`), days = S.shown?.days || 0; $('cs-stands').textContent = tr(`From ${spot(S.home)} it stands ${up} ${S.live ? 'now' : days ? `on ${date(c, L)} at ${clock(c)}. It is not up in the dark tonight` : `tonight at ${clock(c)}`}.`, `Desde ${spot(S.home)} está ${up} ${S.live ? 'ahora' : days ? `el ${date(c, L)} a las ${clock(c)}. Esta noche no se ve a oscuras` : `esta noche a las ${clock(c)}`}.`); }
function result() {
  const a = S.asked, r = S.found, s = r.star, then = when(a), box = $('cs-found'); $('cs-ask').hidden = true; box.hidden = false; const record = events.find(e => e.id === a.of);
  $('cs-for').textContent = [a.name, record && record.years !== a.name ? record.years : then].filter(Boolean).join(', '); $('cs-for').lang = record ? 'en' : L; $('cs-star').textContent = s ? full(s) : tr('Too long ago for a star', 'Demasiado lejos para una estrella');
  const at = left(s || { ly: 0 }), year = yearWord(a.year, L);
  $('cs-light').textContent = r.kind === 'now' ? tr(`Its light has traveled ${years(s.ly)}, give or take ${off(s)}, to reach us tonight. It set out around ${at}${String(at) === year ? '.' : `, which is ${year} as nearly as the distance is known.`}`, `Su luz ha viajado ${years(s.ly)}, con un margen de ${off(s)}, para llegar esta noche. Salió hacia ${at}${String(at) === year ? '.' : `, que es ${year} con la exactitud con que se conoce la distancia.`}`)
    : r.kind === 'near' ? tr(`No star that the eye can see is at just the right distance for ${year}. This one comes closest: its light set out around ${at}, ${years(s.ly)} ago, give or take ${off(s)}.`, `Ninguna estrella visible a simple vista está a la distancia justa para ${year}. Esta es la que más se acerca: su luz salió hacia ${at}, hace ${years(s.ly)}, con un margen de ${off(s)}.`)
    : r.kind === 'later' ? tr(`This was so near to us in time that no star’s light from then has arrived yet. The light that left ${full(s)} in ${year} is on its way. It will be here around ${Math.floor(r.comes)}.`, `Esto está tan cerca en el tiempo que aún no ha llegado la luz de ninguna estrella de entonces. La luz que salió de ${full(s)} en ${year} está en camino. Llegará hacia ${Math.floor(r.comes)}.`)
    : tr(`The farthest stars whose distance is known well enough to name a year are about ${n(Math.round(list.at(-1).ly / 10) * 10)} light-years away. Light from ${year} comes from beyond them, and we will not guess a star.`, `Las estrellas más lejanas cuya distancia se conoce lo bastante bien para dar un año están a unos ${n(Math.round(list.at(-1).ly / 10) * 10)} años luz. La luz de ${year} viene de más allá, y no vamos a adivinar una estrella.`);
  $('cs-other').textContent = r.kind === 'now' ? tr(`The other way round it holds too: the daylight of ${year} that left the earth is reaching ${full(s)} about now.`, `También es cierto al revés: la luz del día de ${year} que salió de la Tierra está llegando a ${full(s)} más o menos ahora.`) : '';
  $('cs-stands').textContent = ''; $('cs-in').textContent = s ? tr(`A star in ${inside(s)}`, `Una estrella de ${inside(s)}`) : '';
  const more = $('cs-more'); more.textContent = ''; for (const o of r.others || []) { const b = make('button', full(o)); b.type = 'button'; b.addEventListener('click', () => { r.others = [s, ...r.others.filter(x => x !== o)]; r.star = o; S.kept = null; result(); look(o); $('cs-star').focus({ preventScroll: true }); }); more.append(b); } $('cs-more-h').hidden = !more.children.length;
  $('cs-keep').hidden = !s || !!S.kept; $('cs-keep').textContent = S.editing ? tr('Keep the change', 'Guardar el cambio') : tr('Keep this light', 'Guardar esta luz'); $('cs-day').hidden = !(a.month && a.day); const link = $('cs-record'); link.hidden = !record; if (record) link.href = `events/${record.id}.html`; $('cs-note').textContent = ''; low(); sheet('remember').scrollTop = 0; $('cs-star').focus({ preventScroll: true });
}
$('cs-again').addEventListener('click', () => { form(); home_(); F('name').focus(); });
$('cs-keep').addEventListener('click', () => {
  const a = S.asked, c = calendar(now()), today = local(S.home, now()), l = light({ ...a, star: S.found.star.hip, when: `${c.year}-${String(today.month).padStart(2, '0')}-${String(today.day).padStart(2, '0')}` }), D = store.data; store.sync(); const old = S.editing ? D.lights.findIndex(x => x.id === S.editing.id) : -1, was = [...D.lights];
  if (old < 0 && D.lights.length >= MOST_LIGHTS) { $('cs-note').textContent = tr('There is room for 200 lights, and all of it is in use.', 'Hay sitio para 200 luces y ya está todo ocupado.'); return; } if (old < 0) D.lights.push(l); else D.lights[old] = { ...l, when: D.lights[old].when };
  if (!store.save()) { D.lights = was; $('cs-note').textContent = tr('This browser did not let us save it, so nothing was kept.', 'Este navegador no nos dejó guardarla, así que no se ha guardado nada.'); return; }
  S.kept = l; S.editing = null; $('cs-keep').hidden = true; $('cs-note').textContent = tr('Kept in this browser. Its star is marked in your sky from now on.', 'Guardada en este navegador. Desde ahora su estrella está marcada en tu cielo.'); $('cs-star').focus({ preventScroll: true }); counts(); dirty = true;
});
$('cs-day').addEventListener('click', () => {  // the night that followed, over the place where it was
  const a = S.asked, p = a.where, noon = moment_(p, a.year, a.month, a.day, 12, 0), [x, y] = night(noon, p); Object.assign(S, { place: p, live: false, past: true, away: true, d: (x + y) / 2 }); ring = null; place(); go({ az: best(), alt: 28, fov: wide() }); caption();
  $('cs-stands').textContent = tr(`This is the sky over ${spot(p)} in the middle of the night that followed. The stars, the moon and the planets are where they were. The hour is our choice, and whether there were clouds we do not know.`, `Este es el cielo sobre ${spot(p)} a la mitad de la noche que siguió. Las estrellas, la Luna y los planetas están donde estaban. La hora la elegimos nosotros, y no sabemos si había nubes.`); tell($('cs-stands').textContent);
});

// ---- from the archive
const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function hits(found) { const box = $('cs-hits'); box.textContent = ''; for (const e of found) { const li = make('li'), b = make('button'), t = make('b', e.name), y = make('span', e.years); t.lang = y.lang = 'en'; b.type = 'button'; b.append(t, y); b.addEventListener('click', () => find({ name: e.name, text: '', year: e.year, month: e.month, day: e.day, of: e.id, where: { en: e.place, es: e.place, lat: e.lat, lon: e.lon, zone: null } })); li.append(b); box.append(li); } low(); }
function near() { const c = local(S.home, now()), day = (m, d) => m * 30.4 + d, t = day(c.month, c.day), gap = e => { const x = Math.abs(day(e.month, e.day) - t); return Math.min(x, 365 - x); }; $('cs-hits-h').textContent = tr('Near this day of the year', 'Cerca de este día del año'); hits(events.filter(e => e.day).sort((a, b) => gap(a) - gap(b)).slice(0, 4)); }
F('q').addEventListener('input', () => { const q = plain(F('q').value).split(/\s+/).filter(Boolean); if (!q.length) return near(); const got = events.filter(e => q.every(w => e.find.includes(w))); $('cs-hits-h').textContent = got.length ? tr(`${n(got.length)} found`, `${n(got.length)} encontrados`) : tr('Nothing by that name. Try a country or a year.', 'Nada con ese nombre. Prueba con un país o un año.'); hits(got.slice(0, 8)); });

// ---- what is kept
let gone = null; const counts = () => { const k = store.data.lights.length; $('cs-count').textContent = k ? ` (${n(k)})` : ''; };
function keptList() {
  const box = $('cs-lights'), L_ = store.data.lights; box.textContent = ''; counts(); $('cs-none').hidden = !!L_.length; $('cs-undo').hidden = !gone; $('cs-full').hidden = store.kept && !store.newer;
  for (const l of L_) { const s = scene.data.names.find(x => x.hip === l.star), li = make('li'), b = make('button', null, 'cs-light'), acts = make('p', null, 'cs-row'); b.type = 'button'; b.append(make('b', l.name || when(l)), make('span', [l.name && when(l), s && full(s)].filter(Boolean).join(', '))); li.append(b); if (l.text) li.append(make('p', l.text, 'cs-words'));
    b.addEventListener('click', () => { if (!s) return; look(s); tell(`${l.name || when(l)}. ${$('cs-stands').textContent}`); }); const act = (t, f) => { const x = make('button', t); x.type = 'button'; x.setAttribute('aria-label', `${t}: ${l.name || when(l)}`); x.addEventListener('click', f); acts.append(x); };
    act(tr('Change', 'Cambiar'), () => { show('remember'); form(l); F('name').focus(); }); act(tr('Remove', 'Quitar'), () => { store.sync(); const at = store.data.lights.findIndex(x => x.id === l.id); if (at < 0) return; gone = [l, at]; store.data.lights.splice(at, 1); store.save(); ring = null; dirty = true; keptList(); $('cs-undo').focus(); }); li.append(acts); box.append(li); }
  low();
}
$('cs-undo').addEventListener('click', () => { if (!gone) return; store.sync(); store.data.lights.splice(gone[1], 0, gone[0]); store.save(); gone = null; dirty = true; keptList(); sheet('kept').querySelector('h2').focus(); });
addEventListener('storage', () => { if (store.sync().includes('lights')) { dirty = true; counts(); if (S.open === 'kept') keptList(); } });

// ---- sitting
let awake = null, next = 0, used = [];
$('cs-sit-form').addEventListener('submit', e => {
  e.preventDefault(); const f = new FormData(e.target), minutes = +f.get('minutes'); shut(); home_(); const [, dawn] = night(S.d, S.home), from = S.d; S.sit = { minutes, past: 0, all: f.get('pace') === 'night', from, dawn, lines: f.get('lines') === 'on' }; if (S.sit.all) S.live = false; stage.classList.add('sitting'); $('cs-end').hidden = false; $('cs-back').hidden = true; next = 6; used = [];
  if (f.get('wide') === 'on') stage.requestFullscreen?.().catch(() => {});
  sound.level(.5, false); if (f.get('sound') !== 'none') sound.play(f.get('sound')); if (minutes) sound.chime(); navigator.wakeLock?.request('screen').then(w => { if (S.sit) awake = w; else w.release(); }).catch(() => {}); $('cs-end').focus({ preventScroll: true }); tell(minutes ? tr(`${minutes} minutes of quiet have begun. Press Escape to end.`, `Empiezan ${minutes} minutos de silencio. Pulsa Escape para terminar.`) : tr('The quiet has begun. Press Escape to end.', 'Empieza el silencio. Pulsa Escape para terminar.')); say('');
});
function end(whole) { if (!S.sit) return; const m = S.sit.minutes; S.sit = null; ring = null; if (document.fullscreenElement === stage) document.exitFullscreen().catch(() => {}); stage.classList.remove('sitting'); $('cs-end').hidden = true; sound.hush(); awake?.release().catch(() => {}); awake = null; if (whole) { sound.chime(); const t = tr(`That was ${m} minutes. The sky stays as long as you like.`, `Han sido ${m} minutos. El cielo se queda el tiempo que quieras.`); say(t); tell(t); } else say(''); S.live = false; S.away = true; caption(); doors.sit.focus({ preventScroll: true }); dirty = true; }
$('cs-end').addEventListener('click', () => end()); stage.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) end(); });  // Escape leaves the full screen without telling the page of the key
let fade = 0; function say(t) { const p = $('cs-line'); clearTimeout(fade); p.classList.remove('on'); if (t) fade = setTimeout(() => { p.textContent = t; p.classList.add('on'); }, calm.matches ? 0 : p.textContent ? 1400 : 0); }
function sit(dt) {
  const q = S.sit; if (!q) return; q.past += dt; if (q.minutes && q.past >= q.minutes * 60) return end(true); if (q.all) { S.d = Math.min(q.dawn, q.from + (q.dawn - q.from) * q.past / ((q.minutes || 20) * 60)); dirty = true; } else if (!S.live) { S.d = q.from + q.past / 86400; dirty = true; }
  if (!q.lines || q.past < next) return; next = q.past + 24; const k = scene.look, m = k.axes(), can = list.filter(s => s.name && s.mag < 3 && !used.includes(s.i)).filter(s => { const u = scene.seen(star(scene.data.set, s.i, scene.sky.tt)), p = u[2] > .1 && k.project(u, m); return p && p[0] > 50 && p[0] < scene.w - 50 && p[1] > 50 && p[1] < scene.h - 130; }).sort((a, b) => a.mag - b.mag);
  if (!can.length) { if (used.length) used = []; return; } const s = can[0]; used.push(s.i); ring = s.i; dirty = true; say(about(s));
}
let down = null; view.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; }); view.addEventListener('click', e => {  // a star that is touched says when its light set out
  if (S.sit || !down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return; const r = view.getBoundingClientRect(), w = scene.pick(e.clientX - r.left, e.clientY - r.top, e.pointerType === 'touch'), s = w?.type === 'star' && list.find(x => x.i === w.id); ring = s ? s.i : null; dirty = true; say(s ? about(s) : ''); if (s) tell(about(s));
});

// ---- drawing
const size = () => { const w = view.clientWidth, h = view.clientHeight; if (w && h) { scene.size(w, h); dirty = true; } }; new ResizeObserver(() => { size(); low(); }).observe(view); addEventListener('resize', low);
function marks() {
  const g = scene.pen, k = scene.look, m = k.axes(), D = scene.dpr, at = i => { const u = scene.seen(star(scene.data.set, i, scene.sky.tt)); return u[2] > -.01 && k.project(u, m); }; g.save(); g.setTransform(D, 0, 0, D, 0, 0); g.shadowColor = 'rgba(2,4,9,.95)'; g.shadowBlur = 6; g.textBaseline = 'middle'; g.textAlign = 'center';
  const round = (p, r, c, w) => { g.beginPath(); g.arc(p[0], p[1], r, 0, 7); g.strokeStyle = c; g.lineWidth = w; g.stroke(); }, word = (p, t, y, size_, c) => { g.font = `500 ${size_}px "Source Serif 4",Georgia,serif`; g.fillStyle = c; while (t.length > 4 && g.measureText(t).width > 260) t = t.slice(0, -2).trimEnd() + '…'; const w = g.measureText(t).width / 2 + 8; g.fillText(t, Math.max(w, Math.min(scene.w - w, p[0])), p[1] + y); };
  if (!S.past) for (const [i, l] of keptStars()) { const p = at(i); if (!p) continue; round(p, 9, 'rgba(230,200,143,.75)', 1.2); if (!S.sit && i !== ring) word(p, l.map(x => x.name || when(x)).join(', '), 22, 14, 'rgba(236,230,216,.85)'); }
  if (ring !== null) { const p = at(ring), s = scene.data.byStar.get(ring); if (p) { round(p, 15, '#e6c88f', 1.5); if (!S.sit) word(p, full(s), 32, 18, '#f0d9a8'); } } g.restore();
}
function keptStars() { const by = new Map(); for (const l of store.data.lights) { const s = scene.data.names.find(x => x.hip === l.star); if (s) by.set(s.i, [...by.get(s.i) || [], l]); } return by; }
let last = 0, shown = '', drawn = 0; function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(1, (t - last) / 1000 || 0); last = t; if (scene.lost) return; sit(dt); if (S.live) { const d = now(); if (Math.abs(d - S.d) > .5 / 86400) { S.d = d; dirty = true; } } move(Math.min(.1, dt)); if (S.sit && !calm.matches && t - drawn > 60) dirty = true; if (!dirty) return;
  dirty = false; drawn = t; place(); scene.render(calm.matches ? 0 : t / 1000); marks(); const c = local(S.place, S.d), k = `${c.day} ${clock(c)} ${S.live}`; if (k !== shown) { shown = k; caption(); }
}
scene.onlost = () => stage.classList.remove('ready'); scene.onback = () => { stage.classList.add('ready'); dirty = true; };
const door = () => { const m = /^#(sit|remember|kept)$/.exec(location.hash), e = /^#event=([a-z0-9-]{1,80})$/.exec(location.hash), r = e && events.find(x => x.id === e[1]); if (m && S.open !== m[1]) show(m[1]); if (r) { if (S.open !== 'remember') show('remember'); find({ name: r.name, text: '', year: r.year, month: r.month, day: r.day, of: r.id, where: { en: r.place, es: r.place, lat: r.lat, lon: r.lon, zone: null } }); } }; addEventListener('hashchange', door);
try {
  const got = f => follow(fetch(`data/observatory/${f}${stage.dataset.v}`).then(r => { if (!r.ok) throw new Error(`${f} ${r.status}`); return r.json(); })), [sure, records] = await Promise.all([got('lights.json'), got('light-events.json'), scene.open()]);
  list = answers(scene.data.set, scene.data.names, sure); events = records.map(([id, name, years_, year, month, day, lat, lon, place_, country]) => ({ id, name, years: years_, year, month, day, lat, lon, place: place_, find: plain(`${name} ${years_} ${place_} ${country}`) })); store.load();
  size(); tonight(); place(); Object.assign(scene.look, { az: best(), alt: phone.matches ? 30 : 26, fov: wide() }); counts(); document.body.classList.add('cs-live'); opened(stage); if (!store.kept || store.newer) $('cs-full').hidden = false;
  requestAnimationFrame(frame); document.body.dataset.ready = '1'; window.celestialSanctuary = { S, scene, list, events, store, look, at: (to, name) => { go(to); ring = name ? scene.data.names.find(x => x.name === name).i : null; }, get ring() { return ring; } }; door();
} catch (e) { console.error(e); document.body.dataset.failed = '1'; failed(stage); const p = $('cs-status'); p.hidden = false; p.textContent = tr('The sky could not be loaded. The stars and the years of their light can be read below. Load the page again to try once more.', 'No se pudo cargar el cielo. Más abajo puedes leer las estrellas y los años de su luz. Vuelve a cargar la página para intentarlo otra vez.'); }
