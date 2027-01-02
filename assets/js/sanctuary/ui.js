// The Sanctuary's doors and controls. The page is plain HTML until the visitor enters; the 3D part is fetched only when it is needed.
import { store, clean, newId, TYPES, STUFF, PLACES, OPEN, SOUNDS, WEATHER, HOURS, TINTS, FROMS, moodOf, MOST_SAVED, MOST_SPOTS, BIGGEST, MOST, freeSpot, late, present } from './state.js';
import * as sound from './sound.js';
import { t, speak, controls, lang, EN, learn as spanish, local } from './words.js';
import { practices } from './practice.js';
import { research } from './research.js';
import { oracles } from './oracles.js';
import { flame } from './flame.js';
import { journal } from './journal.js';
import { altar } from './altar.js';
import { library } from './library.js';
import { sheet, jumps, rows, PHONE } from './sheet.js';
import { SIGN, INNER, RING } from './symbols.js';

const $ = (s, r = document) => r.querySelector(s), PAGE = JSON.parse($('#s-data').textContent), stage = $('#s-stage'), app = $('#s-app'), root = document.documentElement;
const prefs = (() => { try { return JSON.parse(localStorage.getItem('oa-prefs')) || {}; } catch (e) { return {}; } })();
const say = (en, es) => lang === 'es' ? es : en;
speak(window.OAResearch.lang());
if (lang === 'es') await Promise.all([fetch(PAGE.spanish, { signal: AbortSignal.timeout?.(9000) }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(spanish).catch(() => {}),  // Without it the long texts are in English, and say so
  Promise.race([late('spanish').catch(() => late('spanish')), new Promise((_, no) => setTimeout(no, 9000))]).then(m => controls(m.ES)).catch(() => {})]);  // The controls. Tried twice, because without them they are in English
const DATA = local(PAGE);
let S = store.load(), room = null, inside = false, chosen = null, panel = null, asked = null, trouble = '';
const slowMotion = matchMedia('(prefers-reduced-motion: reduce)');
const still = () => S.motion === 'still' || (S.motion !== 'moving' && (slowMotion.matches || prefs.motion === 'reduced'));

/* ---------- Small helpers ---------- */
function el(tag, props = {}, ...kids) {  // Text always goes in as text, never as HTML.
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) if (v === false || v == null) continue; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'class') e.className = v; else if (k === 'value' || k === 'checked') e[k] = v; else e.setAttribute(k, v === true ? '' : v);
  e.append(...kids.flat(9).filter(k => k != null && k !== false)); return e;
}
const btn = (label, onclick, more = {}) => el('button', { type: 'button', onclick, ...more }, label);
// The site's line icons (data/icons.json). A name that is missing here is called the same there.
const SHEET = $('use[href*="icons.svg"]').getAttribute('href').split('#')[0], ICON = { candles: 'stolen', silence: 'clock', days: 'calendar', cards: 'tarot', place: 'scenery', keep: 'save', leave: 'left', full: 'fullscreen', hide: 'hide-controls', show: 'show-controls', on: 'volume', off: 'mute', plus: 'add', minus: 'remove', next: 'right', back: 'collapse', forward: 'expand', tl: 'turn-left', tr: 'rotate', grid: 'snap' };
// Two that the site's sheet does not have: a tray with a candle and a bowl on it, and a cat
const OWN = { tray: 'M2.500 15.500a9.500 4 0 1 0 19 0a9.500 4 0 1 0-19 0zM7.500 15.500V8.500h3v7M9 6V4M13 13.500h5a2.500 2.500 0 0 1-5 0z', cat: 'M4.500 4l4 3.200a9 9 0 0 1 7 0l4-3.200v9a7.500 7.500 0 0 1-15 0zM9 12v1M15 12v1M10.700 16l1.300 1 1.300-1' };
function icon(name) { if (OWN[name]) { const N = 'http://www.w3.org/2000/svg', s = document.createElementNS(N, 'svg'), d = document.createElementNS(N, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); d.setAttribute('d', OWN[name]); s.append(d); return s; } const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', `${SHEET}#${ICON[name] || name}`); s.append(u); return s; }
const iconBtn = (name, label, onclick, more = {}) => el('button', { type: 'button', class: 's-icon', 'aria-label': label, title: label, onclick, ...more }, icon(name));
const nameOf = type => say(DATA.things[type][0], DATA.things[type][1]), which = o => DATA.which[o.type]?.[o.of], called = o => o.stuff ? say(STUFF[o.stuff][2], STUFF[o.stuff][3]) : which(o) ? say(...which(o)) : nameOf(o.type), about = o => which(o) ? `${o.type}-${o.of}` : DATA.things[o.type][2];
const find = id => S.things.find(o => o.id === id);
const spot = o => { const z = o.z < -.13 ? 'back' : o.z > .13 ? 'front' : 'middle', x = o.x < -.32 ? 'left' : o.x > .32 ? 'right' : 'middle'; return t(z === 'middle' && x === 'middle' ? 'center' : `${z} ${x}`); };
const doing = o => { const d = TYPES[o.type].does; return d === 'light' ? t(o.on ? (o.type === 'incense' ? 'burning' : 'lit') : 'not lit') : d === 'fill' ? t(o.on ? 'full' : 'empty') : d === 'open' ? t(o.on ? 'open' : 'closed') : d === 'cover' && o.on ? t('covered') : ''; };
const action = o => { const d = TYPES[o.type].does; return d === 'light' ? t(o.on ? 'Put out' : 'Light') : d === 'fill' ? t(o.on ? 'Empty' : 'Fill with water') : d === 'open' ? t(o.on ? 'Close it' : 'Open') : d === 'cover' ? t(o.on ? 'Uncover it' : 'Cover it') : t(DOING[d] || ''); };
const DOING = { ring: 'Ring', cards: 'Open the cards', trace: 'Trace a circle', sweep: 'Sweep', grind: 'Turn the pestle', key: 'Read how it moves', oracle: 'Open the cards', runes: 'Open the runes', iching: 'Throw the coins', pendulum: 'Try the pendulum', texts: 'Open the texts', study: 'Open the research', write: 'Write a new page', sky: 'Look at the sky today' };
const faith = o => which(o) && say(...DATA.from[which(o)[2]]), told = o => [faith(o), doing(o), spot(o)].filter(Boolean).join(', ');
const low = s => s.charAt(0).toLowerCase() + s.slice(1);

let toastTimer; function toast(text, undo, label = t('Undo')) {
  const box = $('.s-toast', app); clearTimeout(toastTimer); if (!text) return box.replaceChildren(); box.replaceChildren(el('span', {}, text), undo ? btn(label, () => { undo(); box.replaceChildren(); steady(); }) : ''); const away = () => { toastTimer = setTimeout(() => box.matches(':hover') || box.contains(document.activeElement) ? away() : box.replaceChildren(), undo ? 9000 : 4200); }, told = box.firstChild; requestAnimationFrame(() => box.firstChild === told && away());  // Its time begins when it can be seen: a slow device may stand still for longer than that. It stays while someone is on it
}
// The button that was pressed is gone, so the keyboard goes to what is open now, not back to the top of the page.
function steady() { const a = document.activeElement; if (inside && (!a || a === document.body)) ($('.s-panel:not([hidden]) h2,.s-now h2,.s-table:not([hidden])>:not([hidden]) h2,.is-book:not([hidden]) h2', app) || (S.flat || !room ? $('.s-leave', app) : $('#s-canvas'))).focus({ preventScroll: true }); }
let saveTimer; function save() { clearTimeout(saveTimer); saveTimer = setTimeout(() => { meet(); const was = store.kept; store.save(); if (was !== store.kept && (panel === 'keep' || book.on())) draw(); }, 200); }
addEventListener('pagehide', () => store.data && inside && store.save());
// Another tab has saved something: show it here too. A tab that was asleep looks when it wakes.
const OLD = 'The Sanctuary has been updated in another tab. Reload this page to go on saving here.';
function meet() {
  const was = store.newer, got = store.sync(), has = (...k) => k.some(x => got.includes(x)); if (!inside) return;
  if (store.newer && !was) { toast(t(OLD)); if (panel === 'keep') draw(); }
  if (!got.length) return; const had = app.contains(document.activeElement);
  clearTimeout(toastTimer); $('.s-toast', app).replaceChildren();  // An Undo from before would now undo the other tab's work.
  if (has('things', 'cloth', 'surface')) { start?.drop(); bench.forget(); room?.setSurface(S.surface); room?.setCloth(S.cloth); room?.setThings(S.things); if (!find(chosen)) chosen = null; room?.choose(chosen); }
  if (has('session')) { if (!hall.on()) $('.s-now', app)?.remove(); ritual.tick(); } if (has('rituals')) ritual.moved(); if (has('table', 'spreads', 'cast', 'casts')) cards.moved(); if (has('candles')) hall.paint(true); if (has('leaves', 'chapters', 'rituals', 'readings', 'casts', 'saved', 'blocks', 'spreads')) tome?.moved(); if (has('entries', 'folders', 'notes', 'rituals', 'readings', 'casts', 'saved')) book.moved(); if (has('trays', 'tray', 'things')) cabinet?.moved(); if (has('reminders')) days?.moved(); if (has('people')) day?.moved();
  draw(); if (had && !app.contains(document.activeElement)) (S.flat || !room ? $('.s-now h2, .s-read h2, .is-book:not([hidden]) h2, .s-panel h2, .s-leave', app) : $('#s-canvas'))?.focus({ preventScroll: true });
}
addEventListener('storage', e => { if (e.key === 'oa-sanctuary' || e.key === null) meet(); }); addEventListener('pageshow', e => { if (e.persisted) meet(); }); document.addEventListener('visibilitychange', () => { if (!document.hidden) meet(); });

/* ---------- The altar ---------- */
function change(o, how) { room?.sync(o, how); save(); if (how !== 'text') draw(); }
const relay = () => { room?.setSurface(S.surface); room?.setCloth(S.cloth); room?.setThings(S.things); chosen = null; room?.choose(null); save(); };
// Some things open another part of the Sanctuary. During a practice they do not, so that nobody is taken out of it.
const LEADS = { cards: () => { cards.tarot(); to('cards'); }, oracle: () => { cards.see('oracle'); to('cards'); }, runes: () => { cards.see('runes'); to('cards'); }, iching: () => { cards.see('iching'); to('cards'); }, pendulum: () => { cards.see('pendulum'); to('cards'); }, scrying: () => { cards.see('scrying'); to('cards'); }, key: () => { cards.see('pendulum'); to('cards'); }, texts: () => { cards.see('iching', 'all'); to('cards'); }, study: () => { bench.study(); to('altar'); }, write: () => book.write({ kind: 'reflection' }), sky: o => late('almanac').then(m => m.almanac(o.type, { el, btn, iconBtn, dialog: $('#s-learn'), about: () => learn(about(o)), calendar: () => to('calendar') })).catch(() => toast(t('This did not load. Check your connection and try again.'))) };
function to(name) { panel = null; open(name); }
const MOVES = ['ring', 'trace', 'sweep', 'grind'];  // What a thing does by itself, with a sound or a line of light, and is then as it was
function act(o) {
  const d = TYPES[o.type].does; if (!d) return; if (MOVES.includes(d)) { sound.level(S.volume, S.mute); if (d === 'ring') o.type === 'singing' ? sound.gong() : sound.bell(); else if (d !== 'trace') sound[d](); return change(o, 'ring'); }
  if (LEADS[d]) { if ((S.session || start?.on()) && d !== 'sky') return; if (d === 'pendulum') room?.sync(o, 'ring'); return LEADS[d](o); } o.on = !o.on; change(o); toast(`${called(o)}: ${doing(o) || t('uncovered')}`);
}
function choose(id, focus) { chosen = id; if (room?.look.on && room.look.on !== id) room.near(null); room?.choose(id); draw(); if (id && focus) $(`[data-thing="${id}"] .s-thing-name, .s-card .s-act, .s-card textarea`, app)?.focus({ preventScroll: false }); }
function show(a) { relay(); if (room?.slab) paved(); if (hall.on()) hall.paint(true); if (a) go(where()); draw(); }
const ownLight = () => JSON.stringify(moodOf(S)) !== JSON.stringify(moodOf({}));
function openSaved(a) {  // With the light it was kept in, when it had one of its own. Otherwise the light stays as it is now.
  const was = { place: S.place, cloth: S.cloth, surface: S.surface, things: S.things, ...moodOf(S) }, c = clean(a); Object.assign(S, { place: c.place, cloth: c.cloth, surface: c.surface, things: c.things }, a.mood && moodOf(a.mood)); lit(); show(true); toast(`“${a.name}” ${t('opened')}`, () => { Object.assign(S, was); lit(); show(true); }); }
const allLit = () => { const c = S.things.filter(o => TYPES[o.type].does === 'light' && o.type !== 'incense'); return c.length && c.every(o => o.on); };
function every() { const on = !allLit(); S.things.forEach(o => { if (TYPES[o.type].does === 'light' && o.type !== 'incense' && o.on !== on) { o.on = on; room?.sync(o); } }); save(); draw(); }

// Counting on the prayer beads: only when someone presses, one bead at a time, and only for this visit. Nothing about it is saved, and no words or number of rounds are suggested.
const BEADS = 33, reached = new Map();
function bead(o, n) { reached.set(o.id, n); room?.mark(o.id, n); draw(); live(n ? `${t('Bead')} ${n} ${t('of')} ${BEADS}${n === BEADS ? '. ' + t('You have gone round the whole string.') : ''}` : t('The count is cleared.')); }
const REMEMBERS = ['memorial', 'frame', 'plaque'];
function use(o) {  // What someone can do with a thing, apart from building. altar.js adds the rest.
  const T = TYPES[o.type], out = [];
  if (T.does) out.push(btn(action(o), () => act(find(o.id)), { class: 's-act' }));
  if (o.type === 'book') out.push(btn(t('Read your journal'), () => book.show(), { class: 's-do' }));
  if (o.type === 'beads') { const n = reached.get(o.id) || 0; out.push(el('div', { class: 's-count', role: 'group', 'aria-label': t('Count on the beads') }, el('p', { class: 's-hint' }, n ? `${t('Bead')} ${n} ${t('of')} ${BEADS}` : t('Count on the beads, if you like. Your place is kept for this visit only.')),
    el('div', { class: 's-row' }, btn(t(n === BEADS ? 'Go round again' : 'Next bead'), () => bead(o, n % BEADS + 1), { class: 's-do' }), n ? btn(t('Clear the count'), () => bead(o, 0), { class: 's-link' }) : ''))); }
  if (T.text) out.push(el('label', { class: 's-field' }, t(o.type === 'note' ? 'Your words' : 'A name, or a few words'), el(o.type === 'note' ? 'textarea' : 'input', { rows: 4, maxlength: T.text, value: o.text, autocomplete: 'off', oninput: e => { o.text = e.target.value; change(o, 'text'); } }), el('small', {}, t('Only you can see this. It is saved in this browser.'))));
  if (REMEMBERS.includes(o.type)) out.push(btn(t('Light a candle in the Eternal Flame'), () => cross(true), { class: 's-link' })); return out;
}
function sign(of) {  // The symbol as a small picture, for whoever uses the list
  const N = 'http://www.w3.org/2000/svg', s = document.createElementNS(N, 'svg'), put = (tag, at) => { const e = document.createElementNS(N, tag); for (const k in at) e.setAttribute(k, at[k]); s.append(e); }; s.setAttribute('viewBox', '-62 -62 124 124'); s.setAttribute('class', 's-sign'); s.setAttribute('aria-hidden', 'true');
  put('path', { d: SIGN[of] }); if (RING[of]) put('circle', { r: RING[of], class: 'is-ring' }); if (INNER[of]) put('path', { d: INNER[of].d, class: 'is-inner', transform: `translate(0 ${INNER[of].y}) scale(${INNER[of].by})` }); return s;
}
// Things from several traditions may stand together, but the page says that no tradition put them there.
function mixed() { const all = [...new Set(S.things.map(faith).filter(Boolean))].sort((a, b) => a.localeCompare(b, lang)); return all.length > 1 && el('p', { class: 's-hint s-mixed' }, `${t('Things from different traditions stand together here:')} ${all.join(', ')}. ${t('This is your own arrangement and not a practice of any of them. “About this” tells where each one comes from.')}`); }
function choice(label, name, list, value, pick, cls = '') {
  return el('fieldset', { class: 's-choice ' + cls }, el('legend', {}, label), el('div', {}, list.map(([v, text, extra]) => el('label', {}, el('input', { type: 'radio', name, value: v, checked: v === value, onchange: () => pick(v) }), el('span', {}, extra, text)))));
}
// How loud each kind of sound is. It stays folded until someone wants it, or has changed it.
let split = null;
function apart() {
  const open = split ?? Object.values(S.loud).some(v => v < 1), one = (k, name) => range(name, S.loud[k], v => { S.loud[k] = v; sound.shares(S.loud); save(); }, 'loud-' + k), things = open && one('things', say('Bells and other things', 'Campanas y otros objetos'));
  if (things) things.addEventListener('change', () => { sound.level(S.volume, S.mute); sound.bell(); });  // A level that nobody hears cannot be set
  return el('div', { class: 's-apart' }, btn(say('Set each kind by itself', 'Ajustar cada tipo por separado'), () => { split = !open; draw(); }, { class: 's-link s-more', 'aria-expanded': String(open), 'data-more': 'loud' }),
    open && el('div', { class: 's-mix', role: 'group', 'aria-label': say('Each kind by itself', 'Cada tipo por separado') }, one('place', say('The place around you', 'El lugar que te rodea')), things, present(S)?.voice && one('familiar', say('Your familiar', 'Tu animal'))));
}
const range = (label, value, input, name) => el('label', { class: 's-range' }, label, el('input', { type: 'range', name, min: 0, max: 100, step: 5, value: Math.round(value * 100), oninput: e => input(e.target.value / 100) }));

// The air of the place. It stays folded until someone wants it, or has changed it. Only what can be seen here and now is offered.
let airy = null;
function airs() {
  const open = airy ?? Object.values(S.air).some(v => v !== .5), wet = OPEN.includes(S.place) && S.weather !== 'clear', one = (k, name) => range(name, S.air[k], v => { S.air[k] = v; room?.breathe(S.air); save(); }, 'air-' + k);
  return el('div', { class: 's-apart' }, btn(say('The air', 'El aire'), () => { airy = !open; draw(); }, { class: 's-link s-more', 'aria-expanded': String(open), 'data-more': 'air' }),
    open && el('div', { class: 's-mix', role: 'group', 'aria-label': say('The air', 'El aire') }, !still() && one('draft', say('Draft that moves the flames', 'Corriente que mueve las llamas')), room?.at?.air && one('dust', say('Specks floating in the light', 'Motas que flotan en la luz')), wet && one('weather', S.weather === 'rain' ? say('How hard it rains', 'Cuánto llueve') : say('How thick the mist is', 'Cómo de espesa es la niebla')),
      el('p', { class: 's-hint' }, say('The middle is as the place has it.', 'El centro es como lo tiene el lugar.'))));
}
/* ---------- Panels ---------- */
// The parts of Settings. Each is a panel of its own, with the names of all of them above it. The hall has a place and a purpose of its own, and without 3D there is no light to set.
const SETS = ['place', 'light', 'floor', 'sound', 'view', 'keep'], sets = () => SETS.filter(k => !(S.flat && ['light', 'floor'].includes(k)) && !(hall.on() && ['place', 'floor', 'keep'].includes(k))), part = k => k === 'light' ? say('Light', 'Luz') : k === 'floor' ? say('Floor', 'Suelo') : k === 'keep' ? say('Your things', 'Tus cosas') : t(PANELS[k][0]);
let set = 'place', viaBook = false;
const settle = k => { panel = set = k; viaBook = false; asked = null; draw(); const p = $('.s-panel', app); p.scrollTop = 0; $(`[data-set=${k}]`, p)?.focus({ preventScroll: true }); };
const parts = now => el('nav', { class: 's-sets', 'aria-label': say('Parts of the settings', 'Partes de los ajustes') }, sets().map(k => btn(part(k), () => settle(k), { 'data-set': k, 'aria-current': k === now ? 'true' : null })));
const titled = k => SETS.includes(k) ? say('Settings', 'Ajustes') : t(PANELS[k][0]);
const PANELS = {
  place: ['Place', () => [
    // First, so that it is in reach without passing every place. The box keeps one height, so the places below do not jump.
    !S.flat && el('div', { class: 's-weather' }, OPEN.includes(S.place) ? choice(t('Weather'), 'weather', WEATHER.map(w => [w, t(w[0].toUpperCase() + w.slice(1))]), S.weather, v => { S.weather = v; save(); room?.setWeather(v); }) : el('p', { class: 's-hint' }, t('This place is indoors, so it has no weather.'))),
    el('div', { class: 's-places', role: 'radiogroup', 'aria-label': t('Place') }, PLACES.map(p => el('label', {}, el('input', { type: 'radio', name: 'place', value: p, checked: S.place === p, onchange: () => { S.place = p; save(); go(p); draw(); tray.reveal(); } }), el('img', { src: `assets/sanctuary/place-${p}.webp`, alt: '', loading: 'lazy' }), el('span', {}, el('b', {}, say(DATA.places[p][0], DATA.places[p][1])), el('i', { class: 's-made' }, DATA.places[p][4] ? say(...DATA.kinds.rebuilt) : t('Imagined')), el('span', { class: 's-tells' }, say(DATA.places[p][2], DATA.places[p][3])))))),
    el('p', { class: 's-hint s-here' }, say(DATA.places[S.place][2], DATA.places[S.place][3])),  // On a phone, instead of a text under every picture
    S.place === 'sky' && el('p', { class: 's-hint' }, t('They are placed for the city whose clock you share. We never ask where you are. By day they are up there too, behind the light.'), ' ', el('a', { href: 'observatory.html' }, t('See them named in the Observatory'))),
    ['sky', 'garden', 'woodland'].includes(S.place) && el('p', { class: 's-hint' }, S.place === 'sky' ? [t('Picture of the Milky Way:'), ' ', el('a', { href: 'https://commons.wikimedia.org/wiki/File:ESO_-_Milky_Way.jpg', rel: 'noopener' }, 'ESO/S. Brunier')] : [t('Face of the moon:'), ' ', el('a', { href: 'https://commons.wikimedia.org/wiki/Category:Solar_System_Scope', rel: 'noopener' }, 'Solar System Scope')], ', CC BY 4.0. ', t('Changed by us.')),
    DATA.places[S.place][4] && el('div', { class: 's-row' }, btn(t('About this place'), () => learn(DATA.places[S.place][4]), { class: 's-link' })),
    el('p', { class: 's-hint' }, t('An imagined place copies no real building or site. A reconstruction follows the measurements of a real one, and says what we had to guess.'))]],
  practice: ['Practice', () => ritual.panel()],
  cards: ['Cards and signs', () => cards.panel()],
  altar: ['Altar', () => bench.panel()],
  keep: ['Copies and saved altars', () => [
    viaBook && btn([icon('leave'), t('Your journal')], () => book.show(), { class: 's-link s-back' }),
    el('form', { class: 's-save', onsubmit: e => { e.preventDefault(); if (S.saved.length >= MOST_SAVED) return toast(t('You can keep 40 altars. Delete one first.')); const f = e.target.elements.name, d = new Date(), a = { name: f.value.trim() || t('My altar'), when: [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'), place: S.place, cloth: S.cloth, surface: S.surface, things: S.things, ...(ownLight() && { mood: moodOf(S) }) }; S.saved.unshift(clean({ things: [], saved: [a] }).saved[0]); save(); draw(); toast(`“${a.name}” ${t('saved')}`); } },
      el('label', { class: 's-field' }, t('Keep this altar'), el('input', { name: 'name', maxlength: 60, placeholder: t('Name'), autocomplete: 'off' })), el('button', { class: 's-act' }, t('Save'))),
    el('section', {}, el('h3', {}, t('Saved altars')), S.saved.length ? el('ul', { class: 's-saved' }, S.saved.map(a => el('li', {}, el('div', {}, el('b', {}, a.name), el('span', {}, [say(...DATA.places[a.place]), a.when && new Date(a.when + 'T12:00').toLocaleDateString(lang, { dateStyle: 'medium' })].filter(Boolean).join(', '))),
      btn(t('Open'), () => openSaved(a), { class: 's-link', 'aria-label': `${t('Open')} ${a.name}` }),
      btn(t('Delete'), () => { const i = S.saved.indexOf(a); S.saved.splice(i, 1); save(); draw(); toast(`“${a.name}” ${t('deleted')}`, () => { S.saved.splice(i, 0, a); save(); draw(); }); }, { class: 's-link', 'aria-label': `${t('Delete')} ${a.name}` })))) : el('p', { class: 's-hint' }, t('None saved yet.'))),
    el('section', {}, el('h3', {}, t('Where all this is')), el('p', { class: store.kept ? 's-hint' : 's-warn' }, t(store.newer ? OLD : store.kept ? 'Everything you make here is saved in this browser as you go. It is not sent to us, not locked, and not on your other devices. Anyone who uses this browser could open it. It goes when you clear your browser data, and maybe when you close a private window. Safari removes it after seven days of use without a visit to this site.' : 'This browser is not letting us save. What you make here will be gone when you close the page, unless you save a copy as a file.')),
      el('p', { class: 's-hint s-after' }, `${t('A browser gives this whole site room for about five million characters. You are using')} ${room5()}%.`)),
    moving(),
    el('section', {}, el('h3', {}, t('Copies')), el('p', { class: 's-hint' }, `${t('A copy is a file with everything in it: pages, altars, practices, readings, candles, lights, reminders, the people you remember, drawings and settings. Anyone who has the file can read it. Use it to bring your things to another device, another browser or a new address of this site.')} ${S.copied ? `${t('Last copy')}: ${new Date(S.copied + 'T12:00').toLocaleDateString(lang, { dateStyle: 'long' })}.` : t('You have not saved a copy yet.')}`),
      el('div', { class: 's-stack s-after' }, btn(t('Save a copy as a file'), copy),
        el('label', { class: 's-file' }, t('Open a saved file'), el('input', { type: 'file', accept: '.json,application/json', onchange: async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const text = f.size > BIGGEST ? '' : await f.text(); const drawn = JSON.parse(text).drawings; asked = { file: text, holds: { ...store.check(text), drawings: Array.isArray(drawn) ? drawn : [] } }; } catch (e) { asked = null; toast(t('That is not a Sanctuary file, so nothing was changed.')); } draw(); $('.s-ask .s-act', app)?.focus(); } })),
        asked?.file != null && el('div', { class: 's-ask', role: 'group' }, el('p', {}, `${t('This file holds')} ${holds(asked.holds)}. ${t('Adding keeps everything you have now, your altar and settings too. Replacing removes it first.')}`), btn(t('Add it to what is here'), () => bring(true), { class: 's-act' }), btn(t('Replace everything'), () => bring(false)), btn(t('Cancel'), () => { asked = null; draw(); })),
        btn(t('Save the journal as plain text'), () => give(book.text(), 'my-journal.txt', 'text/plain')))),
    el('section', {}, el('h3', {}, t('Erase')), el('p', { class: 's-hint' }, t('Erasing works on this browser. Files you saved are yours to delete.')), el('div', { class: 's-stack s-after' }, btn(t('Erase everything'), () => { asked = { erase: true }; draw(); $('.s-ask .s-act', app)?.focus(); }),
      asked?.erase && ask('This removes your altar, trays, saved altars, journal, practices, readings, castings, reminders, candles, lights in the sky, the people you remember, drawings, reflections, notes and settings from this browser. It cannot be undone.', 'Yes, erase everything', 'Keep it', () => { clearTimeout(saveTimer); S = store.erase(); forget(); asked = null; bench.reset(); cabinet?.reset(); settings(); show(true); clearTimeout(saveTimer); toast(t('Everything has been erased')); })))]],
  light: ['Light', () => [
    range(t('Room light'), S.light, v => { S.light = v; room?.setLight(v); save(); }, 'lamp'),
    !hall.on() && el('div', {}, ['sky', 'newgrange'].includes(S.place) ? el('p', { class: 's-hint' }, t(S.place === 'sky' ? 'This place has the real night sky, so it keeps its own light.' : 'This place has its own sunrise, so it keeps its own light.')) : [choice(t('Time of day'), 'hour', HOURS.map(h => [h, t({ place: 'As the place has it', clock: 'By your clock', dawn: 'Dawn', day: 'Day', dusk: 'Dusk', night: 'Night' }[h])]), S.hour, v => { S.hour = v; save(); room?.setHour(v); draw(); }), S.hour === 'clock' && el('p', { class: 's-hint s-after' }, t('It follows the clock of your device and changes slowly while you are here.')),
      choice(t('Color of the light'), 'tint', TINTS.map(k => [k, t(TINT[k]), k !== 'own' && el('i', { class: 's-swatch is-tint-' + k })]), S.tint, v => { S.tint = v; save(); room?.setMood(S); }, 's-cloths'),
      choice(t('The light falls'), 'from', FROMS.map(k => [k, t({ place: 'As the place has it', left: 'From the left', right: 'From the right', front: 'From the front', back: 'From behind', above: 'From above' }[k])]), S.from, v => { S.from = v; save(); room?.setMood(S); })]),
    !hall.on() && el('div', {}, range(t('Candlelight'), S.glow, v => { S.glow = v; save(); room?.setMood(S); }, 'glow'), ownLight() && btn(t('Back to the light of the place'), () => { const was = moodOf(S); Object.assign(S, moodOf({})); lit(); save(); draw(); toast(t('The light is as the place has it'), () => { Object.assign(S, was); lit(); save(); draw(); }); }, { class: 's-link s-relight' }), airs())]],
  sound: ['Sound', () => [
    choice(t('Sound'), 'sound', [['none', t('Silence')], ['fire', t('Crackling fire')], ['wind', t('Wind')], ['rain', t('Rain')], ['night', t('Night')], ['stream', t('A stream')], ['birds', t('Birds')], ['mix', t('Several at once')]], S.sound, v => { if (v === 'mix' && !Object.keys(S.mix).length) S.mix = { [S.sound === 'none' || S.sound === 'mix' ? 'fire' : S.sound]: .8 }; S.sound = v; sound.level(S.volume, S.mute); sound.play(v, S.mix); save(); draw(); }),
    S.sound === 'mix' && el('div', { class: 's-mix', role: 'group', 'aria-label': t('Several at once') }, SOUNDS.slice(1).map(k => range(t(HEARD[k]), S.mix[k] || 0, v => { v ? S.mix[k] = v : delete S.mix[k]; sound.play('mix', S.mix); save(); }))),
    range(t('Volume'), S.volume, v => { S.volume = v; sound.level(v, S.mute); save(); }), apart(),
    el('p', { class: 's-hint' }, t('The sounds are made by the page. They are not recordings.'))]],
  view: [say('View', 'Vista'), () => [
    !S.flat && !hall.on() && post === 'altar' && el('section', {}, el('h3', {}, t('Where you stand')), el('div', { class: 's-add' }, [['front', 'In front'], ['near', 'Close up'], ['above', 'From above'], ['left', 'From the left'], ['right', 'From the right'], ['seat', 'Seated at the altar'], ['film', 'A slow walk']].map(([k, n]) => btn(t(n), () => { room?.view(k); if (k === 'film' && still()) toast(t('Movement is turned off, so the view stays in one place.')); }))), el('p', { class: 's-hint' }, t('A slow walk moves the view gently by itself until you touch the picture.')), spots()),
    !S.flat && choice(t('Movement'), 'motion', [['moving', t('Moving')], ['still', t('Still')]], still() ? 'still' : 'moving', v => { S.motion = v; save(); root.classList.toggle('s-still', still()); room?.setStill(still()); }),
    !S.flat && choice(t('Picture'), 'quality', [['auto', t('Automatic')], ['low', t('Simple')], ['balanced', t('Balanced')], ['high', t('Full')]], S.quality, async v => { S.quality = v; save(); if (room) { room.setQuality(v); go(where()); } }),
    el('label', { class: 's-tick' }, el('input', { type: 'checkbox', name: 'direct', checked: S.direct, onchange: e => { S.direct = e.target.checked; save(); } }), el('span', {}, t('Go straight to my altar'), el('small', {}, t('When you open the Sanctuary’s page in this browser, it skips the front of the page. Leave works as before.')))),
    !S.session && !hall.on() && el('div', { class: 's-stack' }, btn(say('Show me around', 'Muéstrame el lugar'), () => touring()), S.hints.length > 0 && btn(say('Show the first hints again', 'Mostrar otra vez las primeras pistas'), () => { S.hints = []; been.clear(); save(); draw(); toast(say('Each station tells you once more what it is for.', 'Cada estación te dirá otra vez para qué sirve.')); })),
    el('div', { class: 's-stack' }, btn(t(S.flat ? 'Turn on 3D' : 'Turn off 3D'), () => flat(!S.flat)))]]
};
// Views of the visitor's own. Up close to one thing there is nothing to keep, because the thing may be gone tomorrow.
function spots() {
  const l = S.spots, name = v => v.name || `${say('My view', 'Mi vista')} ${l.indexOf(v) + 1}`;
  return el('div', { class: 's-spots' }, el('h4', {}, say('Your own views', 'Tus propias vistas')),
    l.length ? el('ul', { class: 's-saved' }, l.map(v => el('li', {}, el('input', { type: 'text', value: name(v), maxlength: 40, name: 'spot-' + v.id, 'aria-label': say('Name of this view', 'Nombre de esta vista'), autocomplete: 'off', onchange: e => { v.name = e.target.value.trim(); save(); draw(); } }), btn(say('Go there', 'Ir'), () => { room?.stand(v); live(name(v)); }, { class: 's-link', 'aria-label': `${say('Go there', 'Ir')}: ${name(v)}` }),
      btn(t('Delete'), () => { const i = l.indexOf(v), said = name(v); l.splice(i, 1); save(); draw(); toast(`“${said}” ${t('deleted')}`, () => { if (S.spots.length < MOST_SPOTS) S.spots.splice(i, 0, v); save(); draw(); }); }, { class: 's-link', 'aria-label': `${t('Delete')} ${name(v)}` })))) : el('p', { class: 's-hint' }, say('Drag the picture until you like what you see, and keep it here.', 'Arrastra la imagen hasta que te guste lo que ves y guárdalo aquí.')),
    el('div', { class: 's-add' }, btn(say('Keep this view', 'Guardar esta vista'), () => { if (!room) return; if (S.spots.length >= MOST_SPOTS) return toast(say('You can keep 6 views. Delete one first.', 'Puedes guardar 6 vistas. Elimina una primero.')); if (room.look.on) return toast(say('Step back from this thing first. A view is of the whole altar.', 'Aléjate primero de este objeto. Una vista es de todo el altar.')); let n = 1; while (S.spots.some(v => v.name === `${say('My view', 'Mi vista')} ${n}`)) n++; S.spots.push({ id: newId(), name: `${say('My view', 'Mi vista')} ${n}`, ...room.spot() }); save(); draw(); toast(say('View kept', 'Vista guardada')); })));
}
const hall = flame({ reading: () => reading(), el, btn, icon, iconBtn, choice, DATA, app, save, toast: (...a) => toast(...a), draw: () => draw(), say, live: s => live(s), still, state: () => S, room: () => room, inside: () => inside, bell: () => { sound.level(S.volume, S.mute); sound.bell(); }, close: () => { panel = null; }, show: name => { panel = name; }, home: () => (S.flat ? $('.s-panel h2', app) : $('#s-canvas'))?.focus({ preventScroll: true }) });
Object.assign(PANELS, hall.PANELS);
const where = () => hall.on() ? 'hall' : S.place, STILL = p => `assets/sanctuary/place-${p}.webp`;
const ask = (q, yes, no, go, stay = () => { asked = null; draw(); }) => el('div', { class: 's-ask', role: 'group' }, el('p', {}, t(q)), btn(t(yes), go, { class: 's-act' }), btn(t(no), stay));
// Files. The browser saves them where it saves every download; nothing is sent.
function give(text, name, type) { const u = URL.createObjectURL(new Blob([text], { type })), a = el('a', { href: u, download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); }
async function copy() { let drawn; try { drawn = await (await late('drawing')).keep.all(); } catch (e) { toast(t('Your drawings could not be put into this copy. Everything else is in it.')); } const d = new Date(); S.copied = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); give(store.export(drawn?.drawings.length || drawn?.pieces.length ? drawn : null), `my-sanctuary-${S.copied}.json`, 'application/json'); save(); draw(); }
function room5() { let n = 0; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); n += k.length + localStorage.getItem(k).length; } } catch (e) {} return n && n < 5e4 ? t('less than 1') : Math.min(100, Math.round(n / 5e4)); }
const holds = d => { const l = [[d.entries.length + d.notes.length, 'journal pages'], [d.leaves.length, 'pages of My Grimoire'], [d.saved.length, 'saved altars'], [d.trays.length, 'trays'], [d.rituals.length, 'practices'], [d.aside.length, say('practices put aside', 'prácticas para luego')], [d.readings.length + d.casts.length, 'readings'], [d.candles.length, 'candles'], [d.lights.length, 'lights in the sky'], [d.reminders.length, 'reminders'], [d.people.length, 'people you remember'], [d.drawings.length, 'drawings']].filter(([n]) => n).map(([n, w]) => `${t(w)} (${n})`); return l.length ? l.join(', ') : t('an altar and settings'); };
async function bring(add) {
  const file = asked.file; let bad = false; asked = null; clearTimeout(saveTimer);
  try { if (add) { let n = store.merge(file); show(false); n += await drawings(file, false).catch(() => { bad = true; return 0; }); toast(bad ? t(LOST) : n ? t('What was in the file is here now') : t('Everything in that file was already here.')); } else { S = store.import(file); bench.reset(); settings(); show(true); await drawings(file, true).catch(() => { bad = true; }); toast(t(bad ? LOST : 'Your file has been opened')); } }
  catch (e) { draw(); toast(t(e.message === 'full' ? 'There is not enough room to add all of it, so nothing was changed.' : 'That is not a Sanctuary file, so nothing was changed.')); }
}
// Drawings are in a store of their own (drawing.js), so a file is opened in two parts.
const LOST = 'Everything but the drawings has been opened. There was no room for them, or they could not be read.';
async function drawings(file, replace) { const { drawings, pieces } = JSON.parse(file); if (!drawings && !pieces && !replace) return 0; const { keep, small } = await late('drawing'); easel?.erased(); return keep.take({ drawings, pieces }, replace, small); }
async function forget() { easel?.erased(); try { await (await late('drawing')).keep.erase(); } catch (e) { indexedDB.deleteDatabase('oa-sanctuary-drawings'); } }
const moving = () => DATA.moving && el('p', { class: 's-warn' }, `${t('This site is moving to a new address')}: ${DATA.moving}. ${t('A browser does not take saved things along. Save a copy as a file now, and open that file at the new address.')}`);
function live(text) { const l = $('.s-live', app); l.textContent = ''; setTimeout(() => { l.textContent = text; }, 40); }

// Which button of the bar a panel belongs to
const button = name => SETS.includes(name) ? 'settings' : name === 'people' ? 'calendar' : name === 'apothecary' ? 'tray' : name === 'studio' && post !== 'studio' ? 'practice' : name;
function open(name) { if (post !== 'altar' && name === 'altar') { stands('altar'); $('#s-canvas').setAttribute('aria-label', t(ALTAR)); } panel = panel === name ? null : name; asked = null; draw(); const p = $('.s-panel', app); if (panel) { p.scrollTop = 0; $('h2', p)?.focus({ preventScroll: true }); } else (Object.values(HOME).includes(name) && !S.flat && post !== 'altar' && $('#s-canvas') || $(`.s-bar:not([hidden]) [data-panel="${name === 'keep' && viaBook ? 'journal' : button(name)}"]`, app))?.focus({ preventScroll: true }); }
let drawing; function draw() {
  if (!inside) return; if (SETS.includes(panel)) { if (!sets().includes(panel)) panel = sets()[0]; set = panel; } else viaBook = false;
  // Redrawing a panel must not take the visitor's place away: keep the focused control and how far the panel is scrolled.
  const p = $('.s-panel', app), a = document.activeElement, all = 'button,input,textarea,select', path = a && app.contains(a) && a.closest('.s-panel,.s-card'), at = path ? [...path.querySelectorAll(all)].indexOf(a) : -1, key = path && [a.tagName, a.getAttribute('aria-label') || a.value || a.textContent, a.name || ''].join('|'), title = at < 0 && a?.matches('.s-panel h2,.s-panel .s-view') && (a.matches('.s-view') ? '.s-view' : 'h2'), y = p.scrollTop;
  if (hall.on()) { for (const b of [...cards.boxes, book.box, ...(easel ? [easel.box] : []), ...(tome ? [tome.box] : [])]) b.hidden = true; app.classList.remove('has-table', 'has-book'); }  // The hall never opens with the journal or the cards still lying over it.
  if (trip?.on() && (panel || hall.on() || start?.on())) trip.drop();  // Whoever opens something has seen enough
  const inHall = hall.on(), first = inHall ? 'remember' : HOME[post] || 'altar', table = !inHall && [cards.sync(), book.sync(), tome?.sync(), ...Object.values(readers).map(r => r.sync()), easel?.sync()].some(Boolean), guide = inHall ? hall.card() : ritual.card() || !table && (start?.card() || trip?.card()) || day?.card(), led = !!guide && !!trip?.on(), wide = guide || table ? null : S.flat && !panel ? first : panel, o = !inHall && !guide && !table && chosen && find(chosen), held = inHall && !guide && !wide && hall.held(), was = $('.s-now', app), y1 = was?.scrollTop;
  // The guide is redrawn only when it says something new, so that what someone is typing or reading in it stays put.
  if (!guide || !was || guide.outerHTML !== was.outerHTML || !was.contains(a)) { const had = was?.contains(a) && [...was.querySelectorAll('button,input,textarea')].indexOf(a); was?.remove(); if (guide) { app.insertBefore(guide, $('.s-toast', app)); guide.scrollTop = y1 || 0; if (had !== false && had >= 0) $('.s-next', guide)?.focus({ preventScroll: true }); } }
  const over = $('.k-stage', app), alone = S.flat && !!guide && !led && !inHall && !table; over.hidden = !alone; root.classList.toggle('s-drawn', alone); if (alone) { const d = pictured(); if (d && d.parentNode !== over) over.replaceChildren(d); }  // Beside a guided practice the drawing stands by itself.
  app.classList.toggle('has-easel', !inHall && !!easel?.on()); app.classList.toggle('has-guide', !!guide); app.classList.toggle('in-hall', inHall); app.classList.toggle('is-hushed', inHall && !!guide); app.querySelectorAll('.s-bar').forEach(b => { b.hidden = !!guide || table || b.classList.contains('is-hall') !== inHall; }); const way = $('.s-way', app); const home = inHall || cards.casting(), to = t(home ? 'Your altar' : 'The Eternal Flame'); way.hidden = !!guide || table && !cards.casting(); way.replaceChildren(icon(home ? 'altar' : 'flame'), el('span', {}, to)); way.setAttribute('aria-label', to); app.classList.toggle('at-desk', post === 'desk'); app.dataset.station = post; if (dial) { dial.paint(post); dial.box.hidden = !!guide && !led || table || inHall; if (!S.flat && dial.box.parentNode !== app) app.insertBefore(dial.box, $('.s-panel', app)); } stand((!guide || led) && !inHall);
  const again = shown === wide, wound = rows(p), broad = wide === 'altar' && bench.wide() || wide === 'apothecary', pages = ['desk', 'studio'].includes(post) && !!desk?.pages(wide); paged = pages && !S.flat && S.desk.wide; app.classList.toggle('has-page', paged); app.classList.toggle('has-wide', broad); p.hidden = !wide; if (wide) { p.setAttribute('aria-label', SETS.includes(wide) ? `${titled(wide)}: ${part(wide)}` : t(PANELS[wide][0])); p.replaceChildren(el('header', {}, el('h2', { tabindex: -1 }, titled(wide)), el('div', { class: 's-ends' }, pages && !S.flat && iconBtn('full', t(paged ? 'Narrow page' : 'Wide page'), () => { S.desk.wide = !paged; save(); draw(); }, { class: 's-icon s-widen' }), !S.flat && PHONE.matches && tray.button(wide), !(S.flat && wide === first) && iconBtn('close', t('Close'), () => open(wide))), SETS.includes(wide) && parts(wide) || ''), S.flat && dial && !inHall && !SETS.includes(wide) ? dial.box : '', S.flat && wide === first && (trouble || inHall || post === 'altar') ? el('p', { class: trouble ? 's-warn' : 's-hint' }, t(trouble || (inHall && 'You are using the Eternal Flame without 3D. Everything works the same way.') || 'You are using the Sanctuary without 3D. You can do the same things here. Only walking around the altar, the weather and the light of the room need 3D.')) : '', S.flat && wide === 'altar' && !inHall && bench.top() ? pictured() : '', ...hinted(wide, PANELS[wide][1]().filter(Boolean))); p.dataset.is = wide; const to = PHONE.matches && LONG.includes(wide) && jumps(p, { el, btn, t, still }); if (to) $('header', p).append(to); p.scrollTop = y; } else p.replaceChildren();
  const card = $('.s-card', app), had = card.contains(document.activeElement); card.hidden = !(o || held) || !!wide; card.setAttribute('aria-label', o ? called(o) : t('Your candles')); card.replaceChildren(...(held ? held : o && !wide ? [el('header', {}, el('h2', {}, called(o)), el('span', {}, doing(o)), iconBtn('close', t('Close'), () => { choose(null); $('#s-canvas').focus(); })), el('p', { class: 's-mean' }, bench.context(o)), !bench.building() && el('p', { class: 's-mean s-tale', lang: EN(DATA.learn.find(l => l.id === about(o))?.text[0]) }, bench.meaning(o)) || '', ...bench.controls(o), which(o) && mixed() || ''] : []));
  hereNow(); app.querySelectorAll('.s-bar [data-panel]').forEach(b => b.setAttribute('aria-expanded', String(!!wide && b.dataset.panel === button(wide))));
  const m = $('.s-mute', app); m.replaceChildren(icon(S.mute ? 'off' : 'on')); m.title = t(S.mute ? 'Unmute' : 'Mute'); m.setAttribute('aria-label', m.title);
  ritual.sit.paint(); const under = table || ritual.sit.covers(), seen3 = !S.flat && !under; canvas.tabIndex = seen3 ? 0 : -1; seen3 ? canvas.removeAttribute('aria-hidden') : canvas.setAttribute('aria-hidden', 'true'); awake();  // A picture that is covered or turned off is no stop for the keyboard
  app.classList.toggle('has-panel', !!wide); tray.drawn(wide); if (wide) wound(again); shown = wide; app.classList.toggle('has-card', !!(o || held) && !wide); aside(); if (room && !S.flat) rest(under);  // What covers the room lets it rest.
  if (at >= 0) { const now = path.isConnected && !path.hidden ? path : null, list = now ? [...now.querySelectorAll(all)] : [], same = list.filter(e => [e.tagName, e.getAttribute('aria-label') || e.value || e.textContent, e.name || ''].join('|') === key), best = same.sort((q, r) => Math.abs(list.indexOf(q) - at) - Math.abs(list.indexOf(r) - at))[0] || list[Math.min(at, list.length - 1)]; best?.focus({ preventScroll: true }); }
  else if (title && !p.hidden) ($(title, p) || $('h2', p)).focus({ preventScroll: true });  // What was fetched has arrived, and the heading that was being read is a new one.
}
const LONG = ['practice'], SEEN = ['altar', 'place', 'light', 'floor', 'view', 'candles', 'familiar'];  // Panels with links to their parts, and panels whose controls change the picture
let shown = null, resting, covered = false, paged = false, tray; function rest(under) {  // What covers the room lets it rest. Behind a tall sheet on a phone there is next to nothing to see, so the picture stops there too, once it has come to its place.
  const read = under && room.bench && (book.on() || tome?.on() ? 'desk' : cards.casting() ? 'signs' : null) || null; app.classList.toggle('is-over', read === 'signs'); if (read && room.over === read) return; covered = under; clearTimeout(resting); room.read(read || (!under && shown === 'floor' && !hall.on() ? 'floor' : null));  // Whoever chooses a floor sees it from above
  if (read) { room.start(); resting = setTimeout(() => { if (covered) room.stop(); }, still() ? 400 : 1500); return; } if (under) return room.stop(); room.start(); if (!SEEN.includes(shown) && (paged || tray.hides())) resting = setTimeout(() => { if (room && inside && !SEEN.includes(shown) && (paged || tray.hides())) room.stop(); }, paged ? 1800 : 900);
}
PHONE.addEventListener('change', () => { if (inside) draw(); });
// On a wide screen the card of a thing stands beside it and follows it. While building it is larger and keeps its place in the corner.
function beside() {
  const c = $('.s-card', app), wide = innerWidth > 1000 && innerHeight > 520; if (c.hidden || !room || !chosen || !wide || bench.building() || hall.on()) { if (c.style.left) c.style.cssText = ''; return; }
  const e = room.edges(chosen); if (!e) return; const w = c.offsetWidth, h = c.offsetHeight, outer = (e.l + e.r) / 2 > innerWidth / 2, fits = e.r + 22 + w < innerWidth - 12, right = fits && (outer || e.l - 22 - w < 12), x = right ? e.r + 22 : Math.max(12, e.l - 22 - w), y = Math.min(innerHeight - h - 160, Math.max(76, (e.t + e.b) / 2 - h / 2)), at = `${Math.round(x)},${Math.round(y)}`;
  if (c.dataset.at !== at || !c.style.left) { c.dataset.at = at; c.style.left = `${Math.round(x)}px`; c.style.top = `${Math.round(y)}px`; c.style.bottom = 'auto'; }
}
function aside() {  // Move the altar into the part of the picture that a panel leaves free
  if (!room) return; const p = $('.s-panel', app), c = $('.s-card', app), q = cards.casting() && $('.is-cast .s-read', app), side = !matchMedia('(max-width:1000px) and (orientation:portrait),(max-width:640px)').matches; let x = 0, y = 0;
  if (inside && !app.classList.contains('is-quiet')) { if (q) side ? x = q.offsetWidth / 2 : y = q.offsetHeight / 2; else if (!p.hidden) side ? x = paged ? 0 : p.offsetWidth / 2 : y = tray.lift(); else if (!c.hidden) side ? x = hall.on() ? -c.offsetWidth / 2 : 0 : y = c.offsetHeight / 2.2; const g = $('.s-now', app); if (g) g.matches('.is-welcome,.is-all') && innerWidth > 1000 && innerWidth > innerHeight ? x = -g.offsetWidth / 2 : y = g.offsetHeight / 2.3; }  // The first altar has its words at the side when there is room, so that nobody sets something down behind them.
  room.leave(x, y); room.after = () => { beside(); dial?.turn(room.heading()); }; room.after();
}

// The guided first altar (welcome.js), fetched the first time it is needed. step: where to begin, the opening question if nothing is said.
let start = null; async function guided(step) {
  try { start ??= (await late('welcome')).welcome({ el, btn, iconBtn, choice, app, save, toast, draw, relay: () => { bench.forget(); relay(); }, change, called, about, learn: id => learn(id), use, reading, live: s => live(s), state: () => S, add: o => { S.things.push(o); room?.add(o); }, lift: id => room?.remove(id), open: n => { panel = null; open(n); }, tour: () => touring(), study: () => { bench.study(); panel = null; open('altar'); }, build: () => { bench.start(); panel = null; open('altar'); }, home: () => (S.flat || !room ? $('.s-panel h2', app) : $('#s-canvas'))?.focus({ preventScroll: true }) }); }
  catch (e) { toast(t('This did not load. Check your connection and try again.')); return; }
  if (!inside || S.session || hall.on() || start.on()) return; bench.reset(); panel = null; asked = null; chosen = null; room?.choose(null); start.open(step);
}
const bench = altar({ guided: () => guided(), el, btn, icon, iconBtn, choice, DATA, app, save: () => save(), draw: () => draw(), toast, say, live: s => live(s), learn: id => learn(id), find, called, nameOf, faith, about, told, spot, use, relay, mixed, every, show: () => show(), open: n => open(n), openSaved, give: (...a) => give(...a), ask: (...a) => ask(...a), get study() { return study; }, material: withStock((c, id) => c.material(id)), back: withStock((c, kit) => c.back(kit)), sign, system: id => cards.system(id), waiting: () => cards.waiting(),
  state: () => S, room: () => room, flat: () => S.flat || !room, chosen: () => chosen, pick: id => { chosen = id; if (room?.look.on && room.look.on !== id) room.near(null); room?.choose(id); }, choose, asked: () => asked, setAsked: v => { asked = v; draw(); $('.s-ask .s-act', app)?.focus(); } });
function learn(id) {  // The history of a thing, by its id, or of a practice, as the same kind of record. What is also a way of asking has its history there.
  if (typeof id === 'string' && id.startsWith('sign:')) return cards.about(id.slice(5));
  const l = typeof id === 'string' ? DATA.learn.find(x => x.id === id) : id, d = $('#s-learn'), kind = DATA.kinds[l.kind], cite = s => s.split(/(\[\d+\])/).map(x => /^\[\d+\]$/.test(x) ? el('sup', {}, x) : x);
  d.replaceChildren(el('header', {}, el('h2', { tabindex: -1, id: 's-learn-h' }, say(l.name, l.es)), iconBtn('close', t('Close'), () => d.close())), el('p', { class: 's-kind' }, say(kind[0], kind[1])), ...l.text.map(x => el('p', { lang: EN(x) }, cite(x))), el('h3', {}, l.heading && t(l.heading) || t(l.kind === 'rebuilt' ? 'How we rebuilt it' : 'On this altar')), el('p', { lang: typeof id === 'string' ? EN(l.here) : null }, l.here),
    l.sources.length ? el('h3', {}, t('Sources')) : '', l.sources.length ? el('ol', {}, l.sources.map(([a, b, u]) => el('li', {}, el('a', { href: u, target: '_blank', rel: 'noopener' }, a), ', ' + b))) : '', l.links.length ? el('h3', {}, t('More on this site')) : '', l.links.length ? el('ul', {}, l.links.map(([u, n]) => el('li', {}, el('a', u[0] === '#' ? { href: u, onclick: e => { e.preventDefault(); d.close(); entries(u.slice(7)); } } : { href: u, target: '_blank' }, n)))) : '');
  d.showModal(); $('h2', d).focus();
}
const reading = () => !!document.querySelector('dialog[open]'), study = research({ el, btn, iconBtn, say, DATA, draw: () => draw() });
$('#s-learn').addEventListener('click', e => { if (e.target.id === 's-learn') e.target.close(); });

const ritual = practices({ prepare: ref => withStock((c, r) => c.prepare(r))(ref), plan: (ref, title) => dated().then(d => { if (!d) return; d.plan(ref, title); panel = 'calendar'; draw(); $('.s-panel h2', app)?.focus({ preventScroll: true }); }),  drawn: key => sketched(key), drawings: async () => (await late('drawing')).keep.list(), room: scene, lift: id => room?.remove(id), point: id => { if (room && !chosen && room.chosen !== id) room.choose(id); }, show: name => { panel = name; draw(); $('.s-panel .s-view', app)?.focus({ preventScroll: true }); }, card: c => cards.one(c), today: () => session(), sound, level: () => sound.level(S.volume, S.mute), chime: () => { sound.level(S.volume, S.mute); sound.chime(); }, research: study, reading, el, btn, icon, iconBtn, choice, DATA, app, save, toast, draw, change, act, relay, learn, say, live, state: () => S, inside: () => inside,
  add: o => { S.things.push(o); room?.add(o); save(); }, bell: () => { sound.level(S.volume, S.mute); sound.bell(); }, close: () => { panel = null; }, home: () => (S.flat ? $('.s-panel h2', app) : $('#s-canvas')).focus({ preventScroll: true }) });

const cards = oracles({ el, range, btn, icon, iconBtn, choice, DATA, app, save, toast, draw, learn, say, live, still, state: () => S, inside: () => inside, close: () => { panel = null; }, home: () => { panel = 'cards'; draw(); $('.s-panel h2', app)?.focus({ preventScroll: true }); }, out: () => $('.s-bar:not([hidden]) [data-panel=cards]', app)?.focus({ preventScroll: true }), journal: (k, o) => book.about(k, o) });

const book = journal({ bound: () => bindUp().catch(() => {}), volume: () => shells.get(book), tome: () => tomed(), el, btn, icon, iconBtn, DATA, app, save, toast, draw, say, live, state: () => S, free: () => inside && !S.session && !cards.on() && !hall.on(), kept: () => store.kept, close: () => { panel = null; asked = null; }, home: () => $('.s-bar:not([hidden]) [data-panel=journal]', app)?.focus({ preventScroll: true }),
  reading: r => cards.tellReading(r), cast: c => cards.tell(c), called, keep: () => { book.reset(); panel = null; viaBook = true; open('keep'); }, practice: i => { ritual.show(i); panel = null; open('practice'); }, relay: (k, o) => k === 'readings' ? cards.reading(o) : cards.relay(o), altar: a => { panel = null; openSaved(a); $('.s-bar:not([hidden]) [data-panel=journal]', app)?.focus({ preventScroll: true }); } });
// The calendar is fetched when it is opened, or on the way in by someone who has a reminder or a person whose day it could be.
let days = null; const dated = async () => { try { const m = await late('calendar'); if (!days) { days = m.calendar({ el, btn, icon, iconBtn, choice, give, DATA, app, save, toast, draw, learn, say, live, state: () => S, inside: () => inside, pages: () => book.pages(), write: more => book.write(more), people: id => people(id), go: ref => leadTo(ref) }); PANELS.calendar = days.PANELS.calendar; } return days; } catch (e) { toast(t('This did not load. Check your connection and try again.')); return null; } };
PANELS.calendar = ['Days and moon', () => { dated().then(d => d && panel === 'calendar' && draw()); return [el('p', { class: 's-hint' }, say('One moment', 'Un momento'))]; }];
function leadTo(ref) {  // What a day in the calendar is for
  const i = ref.indexOf(':'), k = ref.slice(0, i), v = ref.slice(i + 1), a = k === 'altar' && S.saved.find(x => x.key === v), n = k === 'ritual' ? S.rituals.findIndex(x => x.key === v) : -1;
  if (k === 'lesson') return lessons(v); if (k === 'entry') return entries(v); if (a) { panel = null; openSaved(a); $('.s-bar:not([hidden]) [data-panel=calendar]', app)?.focus({ preventScroll: true }); return; }
  if (n >= 0) ritual.show(n); else if (k === 'ritual' || k === 'altar' || !ritual.find(v)) return; panel = null; open('practice');
}
// The session for today and the people the visitor remembers (today.js), fetched the first time either is opened.
async function daily() {
  try { return day ??= (await late('today')).today({ el, btn, icon, iconBtn, choice, DATA, app, save, toast, draw, called, spot, reading, ask, live: s => live(s), state: () => S, add: o => { S.things.push(o); room?.add(o); save(); }, close: () => { panel = null; }, open: n => { panel = null; open(n); }, journal: () => book.show(), cross: what => cross(true, what), home: () => (S.flat || !room ? $('.s-panel h2', app) : $('#s-canvas'))?.focus({ preventScroll: true }) }); }
  catch (e) { dayFails = true; toast(t('This did not load. Check your connection and try again.')); draw(); }
}
async function session() { if (!await daily() || !inside || S.session || hall.on() || start?.on() || day.on()) return; $('.s-toast', app).replaceChildren(); bench.reset(); panel = null; asked = null; chosen = null; room?.choose(null); day.begin(); }
// The familiar beside the altar (company.js)
// The round floor in the middle of the circle (inlay.js, rounded.js)
const paved = () => room?.pave(S.floor.design === 'none' ? null : S.floor); let floors; const floored = async () => { try { return floors ??= await (await late('rounded')).rounded({ el, btn, choice, state: () => S, save, draw, live, room: () => room }); } catch (e) { toast(t('This did not load. Check your connection and try again.')); } };
PANELS.floor = [say('Floor', 'Suelo'), () => floors ? floors() : (floored().then(p => p && panel === 'floor' && draw()), [el('p', { class: 's-hint' }, say('One moment', 'Un momento'))])];
let pets; const petted = async () => { try { return pets ??= (await late('company')).company({ el, btn, choice, go: () => !['altar', 'middle'].includes(post) && visit('middle'), state: () => S, save, draw, toast, live, room: () => room }); } catch (e) { toast(t('This did not load. Check your connection and try again.')); } };
PANELS.familiar = [say('My Familiars', 'Mis animales'), () => pets ? pets.panel() : (petted().then(p => p && panel === 'familiar' && draw()), [el('p', { class: 's-hint' }, say('One moment', 'Un momento'))])];
// The Apothecary and the tray (apothecary.js), fetched when someone first opens either, or prepares a practice
let cabinet = null, cabinetFails = false; const stocked = async () => { try { return cabinet ??= (await late('apothecary')).apothecary({ el, btn, icon, iconBtn, choice, DATA, app, state: () => S, save, draw, toast, live, learn, called, about, bench, ritual, room: () => room, panel: () => panel, raise: () => tray.raise(), unpick: () => { chosen = null; room?.choose(null); }, tome: ref => grimoire(ref, true), open: n => { if (n === 'practice' && post !== 'altar' && S.flat) stands('altar'); to(n); }, studio: workplace, turn: () => { if (post !== 'altar') bureau(false); to('studio'); }, write: k => { ritual.go(k); to('practice'); } }); } catch (e) { cabinetFails = true; toast(t('This did not load. Check your connection and try again.')); } };
const stock = (name, part) => () => cabinet ? cabinet[part]() : (cabinetFails || stocked().then(() => inside && draw()), [el('p', { class: 's-hint' }, t(cabinetFails ? 'This did not load. Check your connection and try again.' : 'Opening')), cabinetFails && btn(t('Try again'), () => { cabinetFails = false; draw(); })]);
PANELS.apothecary = [say('The Apothecary', 'La botica'), stock('apothecary', 'cabinet')]; PANELS.tray = [say('Your tray', 'Tu bandeja'), stock('tray', 'trays')]; PANELS.studio = ['Ritual Studio', stock('studio', 'studio')];
function workplace() { if (post === 'studio' || busy()) { if (panel !== 'studio') to('studio'); else draw(); } else visit('studio'); }  // To the path through the studio (prepare.js), at the workbench
function withStock(f) { return (...a) => stocked().then(c => c && inside && f(c, ...a)); }
PANELS.people = ['People you remember', () => { if (day) return day.panel(); if (!dayFails) daily().then(d => d && panel === 'people' && draw()); return [el('p', { class: 's-hint' }, t(dayFails ? 'This did not load. Check your connection and try again.' : 'Opening')), dayFails && btn(t('Try again'), () => { dayFails = false; draw(); })]; }];
async function people(id) { dayFails = false; panel = null; day?.show(id); open('people'); if (id && !day && await daily()) { day.show(id); draw(); } }

// The four stations of the circle (compass.js): the altar, the desk of the Grimoire, the Ritual Studio and the table for divination. In 3D the view turns to them, and the room stays as it is. A practice that begins at another station is done at the altar, and afterwards that station is there again.
// post: where someone is, 'middle' when they stand between the stations and look around. HOME: the panel that belongs to a station.
let desk = null, post = 'altar', deskFails = false, dial = null; const HOME = { desk: 'desk', studio: 'studio', signs: 'cards' };
const busy = () => !!(S.session || hall.on() || start?.on() || day?.on() || cards.on()), LOOK = p => t({ altar: ALTAR, desk: DESK, studio: STUDIO, signs: SIGNS, middle: MIDDLE }[p]);
function stands(p) { post = p; if (/^#inside(=(desk|studio|signs))?$/.test(location.hash)) history.replaceState(history.state, '', HOME[p] ? `#inside=${p}` : '#inside'); }  // So that a page that is loaded again opens at the same station
const equip = async () => { desk ??= (await late('workbench')).workbench({ el, btn, icon, iconBtn, DATA, app, state: () => S, save, draw, toast, live, ritual, study, open: n => { if (panel !== n) open(n); }, opened: () => panel === 'desk', raise: () => tray.raise(), book: () => book.show(), easel: key => sketching(key), tome: (ref, note) => grimoire(ref, note), binder: () => binding(), learn: lessons, shelf: oldBooks, entry: entries, cabinet: () => { cabinet?.show(); to('apothecary'); }, prepared: () => workplace(), fetch: key => stocked().then(c => c?.fetch(key)), signs: k => LEADS[k] ? LEADS[k]() : to('cards') }); };
const rosed = async () => { if (!dial) { const m = await late('compass'); dial ??= m.compass({ el, icon, state: () => S, flat: () => S.flat, visit: p => visit(p), resume: goes }); } };
function goes(w) { if (w.post) visit(w.post); if (w.what === 'draft') { ritual.go('edit'); to('practice'); } else if (w.what === 'table') LEADS.cards(); else if (w.what === 'aside') ritual.resume(w.key); else if (w.what === 'tray' || w.what === 'onward') to(w.what); }
// Being shown around (tour.js), and the list of what someone had begun (onward.js). been: the stations whose first line of help was shown on this visit.
let trip = null, going = null; const been = new Set(), trips = async () => trip ??= (await late('tour')).tour({ el, btn, app, state: () => S, flat: () => S.flat, visit: p => visit(p), draw, save, home: () => (S.flat || !room ? $('.s-panel h2', app) : $('#s-canvas'))?.focus({ preventScroll: true }),
  go(k, p) { if (k === 'learn') bureau().then(() => lessons()); else if (k === 'own') guided(); else if (k === 'stay') { if (HOME[p]) visit(p); else { draw(); $('#s-canvas').focus({ preventScroll: true }); } } else { if (post !== 'altar') bureau(false); to(k); } } });
async function touring() { if (location.hash === '#inside=tour') history.replaceState(history.state, '', '#inside'); try { await Promise.all([trips(), rosed()]); } catch (e) { return toast(t('This did not load. Check your connection and try again.')); } if (!inside || S.session || hall.on() || cards.on() || book.on()) return; start?.drop(); bench.reset(); asked = null; panel = null; chosen = null; room?.choose(null); trip.start(); }
function hinted(k, list) { const p = Object.keys(HOME).find(x => HOME[x] === k), deep = list.some(e => e.matches?.('.s-back,.p-what') || e.querySelector?.('.s-back')); if (!p || post !== p || deep || S.hints.includes(p)) return list; been.add(p); if (trip) return [trip.hint(k), ...list].filter(Boolean); trips().then(() => panel === k && draw(), () => {}); return list; }  // Only over the station's own list, not over what was opened from it
PANELS.onward = [say('Go on with', 'Seguir con'), () => { if (going) return going(); Promise.all([late('onward'), rosed()]).then(([m]) => { going = m.onward({ el, btn, state: () => S, go: goOn }); if (panel === 'onward') draw(); }).catch(() => toast(t('This did not load. Check your connection and try again.'))); return [el('p', { class: 's-hint' }, say('One moment', 'Un momento'))]; }];
function goOn(k, key) {
  if (k === 'lesson') return bureau().then(() => lessons(key)); if (k === 'old') return bureau().then(() => oldBooks(key)); if (k === 'page') return bureau().then(() => grimoire(key)); if (k === 'desk') return visit('desk'); if (k === 'journal') return book.show();
  if (k === 'cast') { stands('signs'); return LEADS[S.cast?.kind] ? LEADS[S.cast.kind]() : to('cards'); } if (k === 'familiar' || k === 'altar') { if (post !== 'altar') bureau(false); return to(k); } goes({ what: k, key, post: { draft: 'studio', table: 'signs', aside: 'altar' }[k] });
}
const waits = () => !!(S.session || S.aside.length || S.draft || S.table || S.cast || S.trays.some(x => x.things.some(o => !S.things.some(a => a.kit === o.kit))) || S.entries.length || S.book.last.length || S.learn.last || S.books.last || S.desk.kept.length || S.familiars.length || S.saved.length);
async function visit(p, view) {
  if (p !== 'altar' && busy()) return; if (S.flat && p === 'middle') p = 'altar'; const came = p !== post; if (came && p !== 'altar') { bench.reset(); chosen = null; room?.choose(null); } if (!came && panel && panel === HOME[p] && !view && !deskFails) return;
  if (came) { trip?.came(p); if (HOME[p] && !trip?.on() && been.has(p) && !S.hints.includes(p)) { S.hints.push(p); save(); } } stands(p); asked = null; panel = trip?.on() ? null : HOME[p] || null; $('#s-canvas').setAttribute('aria-label', LOOK(p)); draw(); if (came) live(p === 'altar' ? t('You are at your altar') : p === 'middle' ? t('You stand in the middle of the circle') : `${t('You are here')}: ${t(p === 'signs' ? 'Divination' : PANELS[HOME[p]][0])}`); (panel || S.flat ? $('.s-panel h2', app) : $('#s-canvas'))?.focus({ preventScroll: true });
  const shows = () => { if (panel && room && !S.flat) tray.reveal(); }; if (!['desk', 'studio'].includes(p)) return view || shows(); if (desk) return view ? desk.show(...view) : shows(); deskFails = false;
  try { await equip(); } catch (e) { deskFails = true; } if (view) desk?.show(...view); draw(); if (!view) shows();
}
const bureau = (on = true, view) => visit(on ? 'desk' : 'altar', view);
// The drawing desk (easel.js) lies over everything, like the journal, and is fetched the first time someone draws. sketched(): one of the visitor's drawings as a picture, for a practice that shows it.
let easel = null, after = null; const pictures = new Map();  // after: who sent the visitor here and wants them back, with the drawing they made last
async function sketching(key, then = null) {
  after = then; try { if (!easel) { easel = (await late('easel')).easel({ el, btn, icon, iconBtn, toast, live, draw, give, free: () => inside && !S.session && !cards.on() && !hall.on() && !book.on(), close: () => { panel = null; asked = null; }, home: () => { pictures.clear(); if (after) { const f = after; after = null; return f(easel.last); } if (HOME[post]) { stands(post); panel = HOME[post]; draw(); } (panel ? $('.s-panel h2', app) : $('#s-canvas'))?.focus({ preventScroll: true }); },
    practice: (v, name) => { easel.reset(); pictures.clear(); const d = S.draft, x = { part: 'words', title: name, text: '', do: v }; if (!d) ritual.start({ title: '', steps: [x] }); else if (d.steps.length >= 20) toast(t('A practice can have 20 steps.')); else { d.steps.push(x); save(); ritual.go('edit'); } panel = null; open('practice'); },
    frame: (photo, name) => { const at = S.things.length < MOST && freeSpot(S.things, 'frame'), o = at && clean({ things: [{ type: 'frame', ...at, photo, text: name }] }).things[0]; if (!o) return false; S.things.push(o); room?.add(o); save(); return true; } }); app.insertBefore(easel.box, $('.k-stage', app)); } await easel.show(key); }
  catch (e) { toast(t('This did not load. Check your connection and try again.')); }
}
// My Grimoire (grimoire.js), fetched the first time it is opened. It names the visitor's practices, drawings, altars and readings, and sends them to the part of the Sanctuary where each is used.
// The journal and My Grimoire are two parts of one open book (volume.js). shells: what each has around it.
let binder_ = null; const shells = new Map();
async function bindUp() { binder_ ??= late('volume').then(async m => { const v = m.volume({ el, btn, icon, state: () => S, save, draw, live, turn: k => { if (k === 'cover') { book.leave(); tome?.leave(); return binding(); } if (k === 'tome') { book.leave(); return grimoire(); } tome?.leave(); book.show(); } }); await v.styles; shells.set(book, { ...v.wrap(book.box, 'journal'), page: v.page }); shells.v = v; if (inside) draw(); return v; }).catch(e => { binder_ = null; throw e; }); return binder_; }
let tome = null; async function tomed() {
  await bindUp().catch(() => {}); if (!tome) { const m = await late('grimoire'); if (!tome) {
    tome = m.grimoire({ volume: () => shells.get(tome), journal: e => book.about('entries', e, false), el, btn, icon, iconBtn, DATA, app, save, toast, draw, live, give, state: () => S, free: () => inside && !S.session && !cards.on() && !hall.on() && !book.on() && !easel?.on(), kept: () => store.kept, called, sketched, reading: r => cards.tellReading(r), cast: c => cards.tell(c), close: () => { panel = null; asked = null; }, home: () => { if (HOME[post]) { stands(post); panel = HOME[post]; draw(); } (panel ? $('.s-panel h2', app) : $('#s-canvas'))?.focus({ preventScroll: true }); },
    easel: (key, then) => sketching(key, then), binder: () => binding(), material: withStock((c, id) => c.material(id)), practice: i => { ritual.show(i); panel = null; open('practice'); }, start: r => { ritual.start(r); panel = null; open('practice'); }, altar: a => { if (post !== 'altar') bureau(false); panel = null; openSaved(a); }, relay: (k, o) => { stands('signs'); k === 'readings' ? cards.reading(o) : cards.relay(o); }, read: key => bureau(true, key ? ['read', key] : ['home']), learn: lessons, shelf: oldBooks, entry: entries, keep: () => { panel = null; open('keep'); }, cards: () => { stands('signs'); panel = null; open('cards'); } }); if (shells.v) shells.set(tome, shells.v.wrap(tome.box, 'tome')); app.insertBefore(tome.box, $('.k-stage', app)); } } return tome;
}
async function grimoire(ref, note) {
  try { await tomed(); shut(); await (note ? tome.note(ref) : tome.show(ref)); }
  catch (e) { toast(t('This did not load. Check your connection and try again.')); }
}
// The Learning Grimoire (lessons.js), the Historical Library (books.js) and the encyclopedia (encyclopedia.js): each is fetched the first time it is opened, and one closes the other.
const readers = {}, shut = but => { for (const k in readers) if (k !== but) readers[k].leave(); };
async function reader(file, id) {
  try { if (!readers[file]) { const r = (await late(file))[file]({ el, btn, icon, iconBtn, DATA, app, save, toast, draw, live, still, state: () => S, free: () => inside && !S.session && !cards.on() && !hall.on() && !book.on() && !easel?.on(), close: () => { panel = null; asked = null; }, home: () => { if (HOME[post]) { stands(post); panel = HOME[post]; draw(); } (panel ? $('.s-panel h2', app) : $('#s-canvas'))?.focus({ preventScroll: true }); },
    read: key => bureau(true, ['read', key]), note: ref => grimoire(ref, true), tome: () => grimoire(), learn: lessons, shelf: oldBooks, entry: entries, journal: () => book.show(), practice: i => { ritual.show(i); panel = null; open('practice'); }, lay: k => { if (post !== 'altar') bureau(false); panel = null; bench.add(k, undefined, 'use'); },
    tool: (k, then) => { if (k.startsWith('easel')) return sketching(k.slice(6), then); if (k.startsWith('in:')) return grimoire(k); start?.drop(); if (k === 'cards') stands('signs'); else if (post !== 'altar') bureau(false); panel = null; if (k === 'practice') ritual.go('fresh'); open(k); } }); app.insertBefore(r.box, $('.k-stage', app)); readers[file] = r; } tome?.leave(); shut(file); await readers[file].show(id); }
  catch (e) { toast(t('This did not load. Check your connection and try again.')); }
}
const lessons = id => reader('lessons', id), oldBooks = id => reader('books', id), entries = id => reader('encyclopedia', id), binding = () => reader('binder');
function sketched(key) {
  if (!pictures.has(key)) { pictures.set(key, null); late('drawing').then(async m => { const d = await m.keep.get(key); pictures.set(key, d ? { url: 'data:image/svg+xml,' + encodeURIComponent(m.svg(d)), name: d.name } : 'gone'); }).catch(() => pictures.set(key, 'gone')).then(() => draw()); }
  const p = pictures.get(key); return !p ? el('p', { class: 's-hint' }, t('Opening')) : p === 'gone' ? el('p', { class: 's-hint' }, t('This drawing is no longer in this browser.')) : el('img', { class: 's-drawing', src: p.url, alt: p.name || t('Your drawing') });
}
const atWork = part => () => desk ? desk[part]() : [el('p', { class: 's-hint' }, t(deskFails ? 'This did not load. Check your connection and try again.' : 'Opening')), deskFails && btn(t('Try again'), () => visit(post))];
PANELS.desk = ['Grimoire', atWork('panel')];
// The tables of the other stations are fetched once the altar can be seen. On a line that saves data they wait until someone turns to them.
const lain = () => { room.asks(cards.asks()); const x = S.trays.find(y => y.key === S.tray) || S.trays[0]; room.lay(x ? x.things.filter(o => !S.things.some(a => a.kit === o.kit)) : [], cabinet?.bench()); };
function stand(free) { if (!room || S.flat) return; room.go(free ? post : 'altar'); if (room.bench) lain(); if (desk && (room.bench || post !== 'altar')) furnish(); }
async function furnish() { try { await Promise.all([equip(), rosed()]); if (!room || S.flat) return; const first = !room.bench; paved(); await room.furnish(desk.words()); if (room && !S.flat) { lain(); if (first && cards.casting()) draw(); } } catch (e) { if (post !== 'altar') toast(t('The picture of this station did not load. Everything on it is in the list.')); } }

/* ---------- The 3D room ---------- */
const saving = !!navigator.connection?.saveData, modest = saving || (navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 2;
// The files of the room name each other one after another. Asking for all of them at once saves a phone several trips.
function ahead() { for (const u of ahead.done ? [] : DATA.room) document.head.append(el('link', { rel: 'modulepreload', href: u })); ahead.done = true; }
// Before anyone enters, the page shows our own first altar. The visitor's altar, with any names on it, appears only inside.
function dress(r, mine) { const s = mine ? S : clean(null); r.setLight(s.light); r.setHour(s.hour); r.setMood(s); r.setSurface(s.surface); r.setCloth(s.cloth); r.setThings(s.things); r.keep(mine ? present(s) : null); if (mine && hall.on()) hall.paint(true); return r.setPlace(mine ? where() : s.place, s.weather); }
let opening, gone; function openRoom() {
  if (room || S.flat) return Promise.resolve(!!room);
  return opening ??= (async () => {
    stage.classList.add('is-loading'); ahead();
    try {
      const { Room } = await late('scene'), c = $('#s-canvas'), r = new Room(c, { still: still(), quality: S.quality, assets: 'assets/sanctuary/', small: saving || Math.min(innerWidth, innerHeight) < 600, modest });
      r.events.addEventListener('missing', () => inside && toast(t('Some things did not load. Check your connection and open the altar again.'))); r.events.addEventListener('lost', () => { stage.classList.remove('is-live'); clearTimeout(gone); if (!document.hidden) gone = setTimeout(fail, 8000); }); r.events.addEventListener('back', () => { clearTimeout(gone); if (room === r && !S.flat) stage.classList.add('is-live'); }); await document.fonts?.load('600 40px "Source Serif 4"').catch(() => {}); const mine = inside; await dress(r, mine); room = r; r.hushed = () => !!S.session || !!start?.on(); r.along = () => S.session ? (S.session.at + 1) / S.session.ritual.steps.length : null; if (hall.on()) hall.paint(true); if (mine !== inside || inside && r.at.name !== where()) await dress(r, inside);
      if (S.flat && inside) return true; stage.classList.add('is-live'); root.dataset.sanctuary = 'live'; if (inside ? !cards.on() && !ritual.sit.covers() : seen) r.start(); if (chosen) r.choose(chosen); bench.lines(); bench.tidy(); aside(); stand(!ritual.card() && !hall.on()); if (!saving && inside) furnish(); return true;
    } catch (e) { console.warn('The 3D room could not open:', e.message); fail(); return false; } finally { stage.classList.remove('is-loading'); opening = null; }
  })();
}
function fail() { room?.stop(); room = null; stage.classList.remove('is-live'); root.dataset.sanctuary = 'flat'; if (!inside) return; trouble = 'The 3D room could not open on this device, so you are using the list instead. Everything on the altar still works.'; S.flat = true; store.pass('flat'); app.classList.add('is-flat'); draw(); }  // Only for this visit: next time the room is tried again
function scenery(p) { const e = $('#s-still'); if (p !== 'chamber') e.parentNode.querySelector('source')?.remove(); if (e.getAttribute('src') !== STILL(p)) e.src = STILL(p); }  // The still picture behind the 3D room. A phone has its own cut of the first place.
async function go(p) {
  scenery(p); if (!room) return; stage.classList.add('is-changing');
  try { if (await room.setPlace(p, S.weather)) stage.classList.remove('is-changing'); } catch (e) { stage.classList.remove('is-changing'); toast(t('That place did not load. Check your connection and try again.')); if (room.at && !hall.on() && room.at.name !== 'hall') { S.place = room.at.name; save(); draw(); } }
}
function flat(v) { store.pass('flat', false); S.flat = v; trouble = ''; save(); app.classList.toggle('is-flat', v); if (v) { room?.stop(); stage.classList.remove('is-live'); panel = null; draw(); $('.s-now h2, .s-panel h2', app)?.focus(); } else { panel = null; draw(); if (room) { room.setThings(S.things); room.setSurface(S.surface); room.setCloth(S.cloth); bench.lines(); bench.tidy(); stage.classList.add('is-live'); hall.on() && hall.paint(true); go(where()); room.start(); } else openRoom(); steady(); } }
const TINT = { own: 'As the place has it', white: 'White', warm: 'Warm', amber: 'Amber', rose: 'Rose', violet: 'Violet', moon: 'Cool blue', green: 'Green' }, HEARD = { fire: 'Crackling fire', wind: 'Wind', rain: 'Rain', night: 'Night', stream: 'A stream', birds: 'Birds' };
// A practice sets the place, the light and the sound. Only what differs is touched, so that a step never makes the picture blink.
function scene(want, view) {
  const was = { ...S }; for (const k of ['place', 'weather', 'hour', 'light', 'sound']) if (want[k] !== undefined) S[k] = want[k]; if (S.sound !== was.sound) { sound.level(S.volume, S.mute); sound.play(S.sound, S.mix); }
  if (S.hour !== was.hour || S.light !== was.light) lit(); if (S.place !== was.place) go(S.place); else if (S.weather !== was.weather) room?.setWeather(S.weather); if (view) room?.view(view); save();
}
function lit() { room?.setHour(S.hour); room?.setMood(S); room?.setLight(S.light); }
function settings() { sound.shares(S.loud); sound.level(S.volume, S.mute); sound.play(S.sound, S.mix); root.classList.toggle('s-still', still()); app.classList.toggle('is-flat', S.flat); room?.setLight(S.light); room?.setHour(S.hour); room?.setMood(S); room?.setQuality(S.quality); room?.setStill(still()); if (!S.flat && !room) openRoom(); }

/* ---------- Coming in and leaving ---------- */
// Between the visitor's room and the hall. Each keeps its own things; nothing on the altar changes.
function cross(to, what) { if (to === hall.on()) return; stands('altar'); stand(false); panel = null; asked = null; if (to) { choose(null); hall.enter(what); } else hall.leave(); if (location.hash !== (to ? '#flame' : '#inside')) history.replaceState(history.state, '', to ? '#flame' : '#inside'); $('#s-canvas').setAttribute('aria-label', t(to ? HALL : ALTAR)); go(where()); draw(); live(t(to ? 'You are in the hall of the Eternal Flame' : 'You are at your altar')); (S.flat ? $('.s-panel h2', app) : $('#s-canvas'))?.focus({ preventScroll: true }); }
const DESK = 'The desk of your Grimoire. Drag to look around. Select the book, the papers or the globe of rings to open what they stand for. The panel has the same as a list.', STUDIO = 'The Ritual Studio. Drag to look around. Select the page, the jars or a gold ring to open or bring what they stand for. The panel has the same as a list.', SIGNS = 'The table for divination. Drag to look around. Select the cards, the stones or the coins to open them. The panel has the same as a list.', MIDDLE = 'You stand in the middle of the circle. Drag, or use the arrow keys, to turn around. Select a station to go there, or press Enter for the one you face.', ALTAR = 'Your altar. Drag to look around. Select a thing to use it. The Altar panel has the same controls as buttons.', HALL = 'The hall of the Eternal Flame. Drag to look around. Select a light to see who it is for. The panels have the same as lists.', IN = /^#(inside|flame|practice|lesson|book|entry)\b/;
// Opens what the address names. An address followed from inside does the same (follow), but never breaks into a practice, a card table, a page being written or a drawing.
let turn = 0; function arrive(asks) {  // Of two addresses followed quickly, only the last one opens
  const p = panelAsked(), n = ++turn, l = lessonAsked(), k = bookAsked(), y = entryAsked(), at = async then => { if (n !== turn) return; await bureau(); if (n === turn) then?.(); };
  const desk = { desk: () => at(), grimoire: () => at(() => grimoire()), binder: () => at(() => binding()), studio: () => visit('studio'), signs: () => visit('signs'), tour: () => touring(), first: () => { history.replaceState(history.state, '', '#inside'); guided(); }, learn: () => at(() => lessons(l)), books: () => at(() => oldBooks(k)), encyclopedia: () => at(() => entries(y)) };
  if (asks && !S.session && ritual.find(asks)) panel = 'practice'; else if (p && !S.session && !cards.on() && !hall.on()) { if (p === 'journal') book.show(); else if (desk[p]) setTimeout(desk[p]); else panel = p; }
}
function follow() {
  if (S.session || cards.on() || book.on() || easel?.on()) return; trip?.drop(); const who = wants(), to = location.hash; start?.drop(); tome?.leave(); shut();
  if (who !== null) { if (hall.on()) { hall.enter(who); draw(); } else { cross(true, who); history.replaceState(history.state, '', to); } return; }
  if (hall.on()) { cross(false); history.replaceState(history.state, '', to); } if (post !== 'altar') { post = 'altar'; draw(); } panel = null; arrive(practiceAsked()); draw(); if (panel) $('.s-panel h2', app)?.focus({ preventScroll: true });
}
let y0 = 0, from; function enter(noThree, flameFor) {
  if (inside) return; inside = true; if (flameFor != null) hall.enter(flameFor); $('#s-canvas').setAttribute('aria-label', t(hall.on() ? HALL : ALTAR)); from = document.activeElement; y0 = scrollY; if (noThree) S.flat = true; else if (noThree === false) S.flat = false;
  root.classList.add('s-inside'); app.hidden = false; app.classList.toggle('is-flat', S.flat); document.querySelectorAll('[data-out]').forEach(e => { e.inert = true; });
  if (!IN.test(location.hash)) history.pushState({ s: 1 }, '', hall.on() ? '#flame' : '#inside'); if (S.sound !== 'none') { sound.level(S.volume, S.mute); sound.play(S.sound, S.mix); }
  scenery(where()); rosed().then(() => inside && draw(), () => {}); const asks = practiceAsked(), isNew = store.fresh; store.fresh = false; arrive(asks); draw(); if (S.flat && room) { room.stop(); stage.classList.remove('is-live'); } if (S.flat) (panel && !S.session && $('.s-panel h2', app) || $('.s-now h2, .s-table:not([hidden]) h2, .s-panel h2, .s-leave', app)).focus(); else { if (room) { stage.classList.add('is-changing'); dress(room, true).catch(() => {}).finally(() => { stage.classList.remove('is-changing'); if (!saving && inside) furnish(); }); if (!cards.on() && !ritual.sit.covers()) room.start(); } else openRoom(); (cards.on() ? $('.s-read h2', app) || $('.s-leave', app) : panel ? $('.s-panel h2', app) : $('#s-canvas'))?.focus({ preventScroll: true }); if (hall.on()) toast(t('Every small light on the wall is for someone. Tap one to see who.')); else if (!S.session && !cards.on() && !panel && !isNew) toast(t('Drag to look around. Tap a thing on the altar to use it.')); }
  if (isNew && !hall.on() && !S.session && !cards.on() && !panel && !book.on() && !panelAsked()) guided();  // Someone who has never been here gets one question and not seven buttons.
  if (!(hall.on() || S.session || cards.on()) && (S.reminders.length || S.people.length)) dated().then(d => { const due = inside && d ? d.due() : []; if (due.length) toast(`${t('Today')}: ${due.map(r => r.title).join(', ')}`, () => { d.today(); panel = null; open('calendar'); }, t('Open the calendar')); });
}
function leave() { if (!inside) return; post = 'altar'; stand(false); desk?.reset(); app.classList.remove('at-desk', 'has-page'); ritual.rest(); ritual.reset(); start?.reset(); trip?.drop(); been.clear(); day?.reset(); cards.reset(); book.reset(); easel?.reset(); tome?.reset(); cabinet?.reset(); for (const k in readers) readers[k].reset(); after = null; days?.reset(); bench.reset(); hall.leave(); app.classList.remove('in-hall', 'is-hushed'); store.save(); inside = false; panel = chosen = null; room?.choose(null); ritual.sit.paint(); sound.hush(); if (document.fullscreenElement) document.exitFullscreen(); quiet(false); root.classList.remove('s-inside', 's-drawn'); app.hidden = true; app.classList.remove('has-panel', 'has-card'); document.querySelectorAll('[data-out]').forEach(e => { e.inert = false; }); canvas.tabIndex = -1; canvas.removeAttribute('aria-hidden'); awake(); document.querySelectorAll('dialog[open]').forEach(d => d.close()); scenery('chamber'); if (room) { room.leave(0, 0); room.view('front'); dress(room, false).catch(() => {}); stage.classList.toggle('is-live', !S.flat || seen); } scrollTo(0, y0); door(); (from?.isConnected && !from.hidden && from !== document.body ? from : $('#s-enter')).focus({ preventScroll: true }); if (room && !S.flat) seen ? room.start() : room.stop(); }
addEventListener('popstate', () => { !IN.test(location.hash) ? leave() : inside ? follow() : enter(undefined, wants()); });
const out = () => { if (history.state?.s) history.back(); else { history.replaceState(null, '', location.pathname + location.search); leave(); } };
function quiet(v) { app.classList.toggle('is-quiet', v); const b = $('.s-hide', app); if (b) { b.replaceChildren(icon(v ? 'show' : 'hide')); b.title = t(v ? 'Show controls' : 'Hide controls'); b.setAttribute('aria-label', b.title); } app.querySelectorAll('.s-bar,.s-panel,.s-card,.s-now,.s-table,.s-way').forEach(e => { e.inert = v; }); aside(); }
// The bar. Its first button is the work of the station where someone stands, and the others go along everywhere.
const knob = (k, i, text, name = text, go = () => open(k)) => el('button', { type: 'button', 'data-panel': k, 'aria-label': name, title: name, 'aria-expanded': 'false', onclick: go }, icon(i), el('span', {}, text));
const gear = () => knob('settings', 'settings', say('Settings', 'Ajustes'), undefined, () => open(SETS.includes(panel) ? panel : sets().includes(set) ? set : sets()[0]));
function hereNow() {
  const b = $('.s-at', app), k = HOME[post] || 'altar', n = (S.trays.find(x => x.key === S.tray) || S.trays[0])?.things.filter(o => !S.things.some(a => a.kit === o.kit)).length || 0, tray = $('.s-bar [data-panel=tray]', app);
  if (b.dataset.panel !== k) { const name = t(PANELS[k][0]); b.dataset.panel = k; b.title = name; b.setAttribute('aria-label', name); b.replaceChildren(icon({ desk: 'glossary', studio: 'customize' }[k] || k), el('span', {}, { studio: say('Studio', 'Estudio'), cards: t('Cards') }[k] || name)); }
  tray.hidden = !['tray', 'apothecary'].includes(panel) && (!n || post === 'studio');  // Nothing to carry, no tray. In the studio it lies on the workbench.
  if (tray.dataset.n !== String(n)) { tray.dataset.n = n; $('i', tray)?.remove(); if (n) tray.append(el('i', { 'aria-hidden': 'true' }, n)); const name = t(PANELS.tray[0]) + (n ? `: ${n} ${n === 1 ? say('thing', 'cosa') : say('things', 'cosas')}` : ''); tray.setAttribute('aria-label', name); tray.title = name; }
}
const full = () => document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen?.().catch(() => {});

app.append(ritual.sit.box, el('div', { class: 's-top' }, el('button', { type: 'button', class: 's-leave', onclick: out }, icon('leave'), t('Leave')), el('button', { type: 'button', class: 's-leave s-way', onclick: () => cards.casting() ? cards.aside() : cross(!hall.on()) }), el('div', {}, iconBtn('on', t('Mute'), () => { S.mute = !S.mute; sound.level(S.volume, S.mute); save(); draw(); }, { class: 's-icon s-mute' }), document.fullscreenEnabled ? iconBtn('full', t('Full screen'), full, { class: 's-icon s-fullscreen' }) : '', iconBtn('hide', t('Hide controls'), () => quiet(!app.classList.contains('is-quiet')), { class: 's-icon s-hide' }))),
  ...cards.boxes, book.box, el('div', { class: 'k-stage', hidden: true }), el('section', { class: 's-panel', hidden: true }), el('section', { class: 's-card', hidden: true }),
  el('nav', { class: 's-bar', 'aria-label': t('Sanctuary controls') }, el('button', { type: 'button', class: 's-at', 'aria-expanded': 'false', onclick: () => open(HOME[post] || 'altar') }),
    knob('practice', 'practice', t('Practice')), knob('tray', 'tray', say('Tray', 'Bandeja'), t(PANELS.tray[0])), knob('journal', 'journal', say('Journal', 'Diario'), t('Your journal'), () => book.show()), knob('calendar', 'days', say('Calendar', 'Días'), say('Calendar, days and moon', 'Días y luna')), knob('familiar', 'cat', say('Familiar', 'Animal'), t(PANELS.familiar[0])), gear()),
  el('nav', { class: 's-bar is-hall', hidden: true, 'aria-label': t('Controls of the hall') }, [['remember', 'flame'], ['candles', 'candles'], ['silence', 'silence'], ['days', 'days']].map(([k, i]) => knob(k, i, t(k === 'candles' ? 'Candles' : PANELS[k][0]), t(PANELS[k][0]))), gear()),
  el('div', { class: 's-toast', role: 'status' }), el('p', { class: 's-live', 'aria-live': 'polite' }));
tray = sheet({ app, panel: $('.s-panel', app), still, t, iconBtn, shut: () => panel && open(panel), moved() { aside(); if (room && !S.flat) rest(covered); } });
$('.s-panel', app).addEventListener('change', e => { if (['weather', 'hour', 'tint', 'from', 'lamp', 'glow'].includes(e.target.name)) tray.reveal(); });
document.addEventListener('fullscreenchange', () => { const b = $('.s-fullscreen', app); if (b) { b.title = t(document.fullscreenElement ? 'Exit full screen' : 'Full screen'); b.setAttribute('aria-label', b.title); } });

/* ---------- Hands on the picture ---------- */
const hush = () => app.classList.contains('is-quiet') || !!S.session || !!start?.on() || !!day?.on();  // Then a tap uses a thing and opens no card.
// What a hand may move: anything while building or in the first altar, and otherwise only the thing that was chosen first. Never during a practice.
const loose = o => !S.session && !app.classList.contains('is-quiet') && (bench.building() || !!start?.on() || chosen === o.id);
// Without 3D the altar is drawn (sketch.js), fetched the first time it is needed. When it does not arrive, the list is still there.
let drawn = null, sent = false; function pictured() {
  if (!drawn && !sent) { sent = true; late('sketch').then(m => { drawn = m.sketch({ el, bench, find, called, told, state: () => S, chosen: () => chosen, loose, down, tap(o, e) { if (o && bench.building() && (e.shiftKey || bench.several())) return bench.toggle(o.id); if (!o) return choose(null); if (hush() || chosen === o.id) act(o); else choose(o.id); } }); if (inside) draw(); }).catch(() => { sent = false; }); }
  return drawn?.paint();
}
let day = null, dayFails = false;
const canvas = $('#s-canvas'), hands = new Map(); let hold = null;
canvas.addEventListener('pointerdown', e => {
  if (!inside || !room) return; canvas.setPointerCapture(e.pointerId); hands.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (hands.size === 2) { if (hold?.was && hold.moved) down(hold); const [a, b] = [...hands.values()]; hold = { pinch: Math.hypot(a.x - b.x, a.y - b.y), far: room.look.far }; return; }
  if (hall.on()) { hold = { light: room.pickLight(e.clientX, e.clientY), x: e.clientX, y: e.clientY, turn: room.look.turn, up: room.look.up, moved: false }; return; }
  if (post !== 'altar') { hold = { desk: room.pick(e.clientX, e.clientY), x: e.clientX, y: e.clientY, turn: room.look.turn, up: room.look.up, moved: false }; return; }
  const id = room.pick(e.clientX, e.clientY), p = room.onTop(e.clientX, e.clientY), o = id && find(id); hold = { id, x: e.clientX, y: e.clientY, turn: room.look.turn, up: room.look.up, dx: o && p ? o.x - p.x : 0, dz: o && p ? o.z - p.z : 0, moved: false, ...(o && loose(o) ? { was: bench.snap() } : {}) };
});
canvas.addEventListener('pointermove', e => {
  if (!inside || !room) return; const was = hands.get(e.pointerId); room.stir(e.movementX, e.movementY); if (!was) { if (e.pointerType === 'mouse' && !e.buttons) canvas.style.cursor = (hall.on() ? room.pickLight(e.clientX, e.clientY) : room.pick(e.clientX, e.clientY)) ? 'pointer' : 'grab'; return; }
  was.x = e.clientX; was.y = e.clientY; if (!hold) return;
  if (hold.pinch) { if (hands.size === 2) { const [a, b] = [...hands.values()]; room.aim({ far: hold.far * hold.pinch / Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)) }); } return; }
  if (!hold.moved && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) < 7) return; hold.moved = true; canvas.style.cursor = 'grabbing';
  const o = hold.was && find(hold.id); if (o) { if (chosen !== o.id && !hush() && !bench.several()) { chosen = o.id; room.choose(o.id); } if (room.held !== o.id && !bench.several()) { room.hold(o.id); app.classList.add('is-moving'); } const p = room.onTop(e.clientX, e.clientY); if (p) bench.drag(o, p.x + hold.dx, p.z + hold.dz, e.shiftKey); }
  else room.pan(hold.turn, hold.up, (e.clientX - hold.x) * .0032, (e.clientY - hold.y) * .0026);
});
const down = h => { const o = find(h.id); room?.hold(null); if (chosen) room?.choose(chosen); app.classList.remove('is-moving'); bench.keep(h.was); save(); draw(); if (o && !bench.building()) toast(`${called(o)}: ${spot(o)}`, () => bench.back(h.was)); };  // What was carried stands
const lift = e => { hands.delete(e.pointerId); if (!hold || !inside) return; const h = hold; if (h.pinch) { if (!hands.size) hold = null; return; } hold = null; canvas.style.cursor = ''; if (h.moved) { if (h.was) down(h); return; } if (e.type === 'pointercancel') return;
  if (hall.on()) { if (!hall.busy() && !app.classList.contains('is-quiet')) hall.touch(h.light); return; }
  if (app.classList.contains('is-quiet') && post !== 'altar') return; const over = post === 'altar' ? h.id : h.desk; if (over?.startsWith?.('go:')) { if (!hush() && !bench.building()) return visit(over.slice(3)); if (post !== 'altar') return; h.id = null; } const petting = () => petted().then(p => p?.touch(hush() ? null : () => to('familiar'))); if (post !== 'altar') { if (h.desk === 'familiar') return petting(); if (h.desk) equip().then(() => desk.touch(h.desk), () => {}); return; }
  const o = h.id && find(h.id); if (o && bench.building() && (e.shiftKey || bench.several())) return bench.toggle(o.id); if (h.id === 'familiar') return petting(); if (!o) return choose(null); if (hush() || chosen === o.id) { act(o); ritual.touched(o); } else choose(o.id); };
canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
canvas.addEventListener('wheel', e => { if (!inside || !room) return; e.preventDefault(); room.aim({ far: room.look.far * Math.exp(Math.sign(e.deltaY) * Math.min(80, Math.abs(e.deltaY)) * .0014) }); }, { passive: false });
canvas.addEventListener('keydown', e => {
  if (!inside || !room || e.ctrlKey || e.metaKey || e.altKey) return; const at = bench.building() ? bench.picks()[0] || chosen : null, o = chosen && find(chosen), b = at && find(at), k = e.key, a = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
  if (a) b ? bench.move(b, a[0] * (e.shiftKey ? .01 : .04), a[1] * (e.shiftKey ? .01 : .04)) : room.pan(room.look.turn, room.look.up, -a[0] * .1, -a[1] * .06);
  else if (/^[0-4]$/.test(k) && !b && !o && !hall.on() && !hush()) visit(['middle', 'altar', 'desk', 'studio', 'signs'][k]); else if (post === 'middle' && k === 'Enter') visit(['altar', 'desk', 'studio', 'signs'][Math.round(room.heading() / 90) % 4]);
  else if (o && (k === 'Enter' || k === ' ')) act(o); else if (b && ',.<>;:'.includes(k)) bench.turn(b, { ',': -15, '.': 15, '<': -5, ';': -5, '>': 5, ':': 5 }[k]); else if (o && b && (k === 'Delete' || k === 'Backspace')) bench.remove(o); else if (k === '+' || k === '=') room.aim({ far: room.look.far * .9 }); else if (k === '-') room.aim({ far: room.look.far * 1.1 }); else return;
  e.preventDefault();
});
// Undo and redo from the keyboard while building. In a field the browser undoes the typing.
for (const x of [app, canvas]) x.addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (!inside || !(e.ctrlKey || e.metaKey) || e.altKey || !['z', 'y'].includes(k) || !bench.building() || e.target.matches('textarea,input:not([type=radio],[type=checkbox],[type=range])')) return; e.preventDefault(); k === 'y' || e.shiftKey ? bench.redo() : bench.undo(); });
app.addEventListener('keydown', esc); canvas.addEventListener('keydown', esc);
function esc(e) { if (e.key !== 'Escape' || !inside) return; if (app.classList.contains('is-quiet')) quiet(false); else if (cards.esc() || book.esc() || easel?.esc() || tome?.esc() || Object.values(readers).some(r => r.esc())) return; else if (start?.esc() || trip?.esc() || day?.esc()) return; else if (asked) { asked = null; draw(); } else if (panel === 'calendar' && days?.esc() || panel === 'people' && day?.back()) return; else if (['apothecary', 'tray', 'studio'].includes(panel) && cabinet?.esc(panel) || panel === 'altar' && bench.esc() || panel === 'desk' && desk?.esc()) return; else if (panel) open(panel); else if (hall.busy()) hall.end(); else if (hall.on() && hall.drop()) canvas.focus(); else if (chosen) { choose(null); canvas.focus(); } else if (post !== 'altar') bureau(false); }
addEventListener('resize', aside);

// During a timed quiet the screen stays on where the browser allows it, or a phone would lock itself and never ring the bell.
let light = null, asking = false; async function awake() {
  const want = inside && !document.hidden && (ritual.timing() || hall.timing() || start?.timing() || day?.timing()); if (!want) { light?.release().catch(() => {}); light = null; return; }
  if (light && !light.released || asking || !navigator.wakeLock) return; asking = true; try { light = await navigator.wakeLock.request('screen'); } catch (e) { light = null; } finally { asking = false; } if (light && !(inside && (ritual.timing() || hall.timing() || start?.timing() || day?.timing()))) awake();
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { clearTimeout(gone); return; } if (inside) { awake(); sound.back(); } if (room?.gone && !S.flat) { clearTimeout(gone); gone = setTimeout(fail, 8000); } });
// On a phone the files of the room are asked for as soon as a finger touches the button.
for (const id of ['#s-enter', '#s-enter-flame']) for (const what of ['pointerdown', 'pointerenter', 'focus']) $(id).addEventListener(what, () => { if (!S.flat && !saving) ahead(); }, { once: true, passive: true });

/* ---------- The page before you enter ---------- */
const pick = $('#now-language'); pick.value = lang; pick.addEventListener('change', () => { if (window.OAResearch.write(window.OAResearch.keys.lang, pick.value)) location.reload(); });
if (lang === 'es') { document.querySelectorAll('[data-es]').forEach(e => { e.textContent = e.dataset.es; e.lang = 'es'; }); for (const e of [app, canvas, $('#s-learn'), $('#s-research')]) e.lang = 'es';
  for (const e of document.querySelectorAll('[data-tx]')) {  // The same long texts, as they stand in the page. The numbers of the sources are links, and they move along.
    const notes = [...e.querySelectorAll('sup')], text = [...e.childNodes].map(n => n.nodeName === 'SUP' ? `[${n.textContent}]` : n.textContent).join(''), es = local(text); if (EN(es)) { if (text.trim()) e.classList.add('s-en'); continue; }
    e.replaceChildren(...es.split(/\[(\d+)\]/).map((x, i) => i % 2 ? notes.splice(notes.findIndex(n => n.textContent === x), 1)[0] ?? `[${x}]` : x)); e.lang = 'es';
    e.querySelectorAll('sup a').forEach(a => a.setAttribute('aria-label', `${t('Source')} ${a.textContent}`));
  }
}  // What has no Spanish stays English, and so does the page
library();  // the tabs of the library below the door, once its texts are in the visitor's language
canvas.setAttribute('aria-label', t(ALTAR)); quiet(false); root.classList.toggle('s-still', still()); slowMotion.addEventListener('change', () => { root.classList.toggle('s-still', still()); room?.setStill(still()); });
function door() {  // Someone who has been here goes back to their own altar in one press, the way they used it last. Nothing of it is shown out here.
  const b = $('#s-enter'), own = !store.fresh; b.dataset.es = own ? 'Volver a tu altar' : 'Entrar'; b.textContent = say(own ? 'Return to your altar' : 'Enter', b.dataset.es); $('#s-enter-flat').hidden = S.flat; $('#s-enter-3d').hidden = !S.flat; $('#s-onward').hidden = !own || !waits(); $('#s-tour').hidden = own;
}
door(); $('#s-enter').addEventListener('click', () => enter(S.flat ? undefined : false)); $('#s-enter-3d').addEventListener('click', () => enter(false)); $('#s-enter-flat').addEventListener('click', () => enter(true)); $('#s-enter-flame').addEventListener('click', () => enter(undefined, '')); $('#s-enter').disabled = $('#s-enter-3d').disabled = $('#s-enter-flat').disabled = $('#s-enter-flame').disabled = false;
// #flame opens the hall, and #flame=person:anne-frank opens it at one person, so other pages can link there.
const practiceAsked = () => /^#practice=([a-z0-9-]{1,40})$/.exec(location.hash)?.[1];  // #practice=judaism opens the panel at one tradition or practice
const lessonAsked = () => /^#lesson=([a-z0-9-]{1,60})$/.exec(location.hash)?.[1], bookAsked = () => /^#book=([a-z0-9-]{1,60})$/.exec(location.hash)?.[1], entryAsked = () => /^#entry=([a-z0-9-]{1,60})$/.exec(location.hash)?.[1], panelAsked = () => lessonAsked() ? 'learn' : bookAsked() ? 'books' : entryAsked() || /^#inside=(object|symbol)s$/.test(location.hash) ? 'encyclopedia' : /^#inside=(practice|cards|altar|journal|calendar|desk|studio|signs|grimoire|binder|learn|books|encyclopedia|familiar|place|onward|tour|first)$/.exec(location.hash)?.[1];  // #inside=journal opens a visitor's own journal; the Control Center links to these
const wants = () => { const m = /^#flame(?:=((?:person|event|people):[a-z0-9-]{1,80}))?$/.exec(location.hash); return m ? m[1] || '' : null; };
let seen = true; new IntersectionObserver(([x]) => { seen = x.isIntersecting; if (!inside && room && !S.flat) seen ? room.start() : room.stop(); }, { threshold: .05 }).observe(stage);
// Someone passing by on a phone, a slow line or with movement turned off sees the picture. The room itself opens when they enter.
const gentle = saving || innerWidth < 800 || modest || still();
if (IN.test(location.hash)) enter(undefined, wants()); else if (S.direct && !location.hash) enter(); else if (!gentle && !S.flat) (window.requestIdleCallback || setTimeout)(() => openRoom());
window.Sanctuary = { get room() { return room; }, get state() { return S; }, hall, sound: sound.state };  // For scripts/test_sanctuary.mjs
