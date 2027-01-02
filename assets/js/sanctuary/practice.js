// Guided practices: one engine for the practices we wrote, for those of a tradition, and for the visitor's own. A practice is a list of steps (state.js);
// this file shows them one at a time, lets each step do something on the altar, and keeps the visitor's place. ui.js lends it the altar, the panels and the buttons.
import { MARKS, TYPES, QUIET, MOST, MOST_RITUALS, MOST_NOTES, MOST_READINGS, CLOTHS, clean, ritual, reading as kept, setting, lasts, freeSpot, late } from './state.js';
import { t, lang, EN } from './words.js';
import { moon } from './moon.js';
import { shuffle } from './deck.js';
import { sitting, asks } from './sit.js';

export const PART = { aim: 'Intention', read: 'Reading', think: 'Reflection', prepare: 'Prepare', open: 'Opening', words: 'Words', act: 'Action', quiet: 'Quiet', close: 'Closing' };
export const DO = { card: 'Draw a card', moon: 'See where the moon stands', keep: 'Write down what you notice', 'light:pillar': 'Light a pillar candle', 'light:taper': 'Light a tall candle', 'light:lamp': 'Light the lamp', 'light:incense': 'Light the incense', out: 'Put out every light', fill: 'Fill the bowl with water', ring: 'Ring the bell', open: 'Open the book', 'place:flowers': 'Set out flowers', 'place:stone': 'Set down a stone', 'place:crystal': 'Set down a crystal', 'place:beads': 'Set out the beads', write: 'Write a note', name: 'Write a name' };
const DID = { dim: 'It is out', use: 'Done', symbol: 'It is on the altar', take: 'It is put away', light: 'It is lit', out: 'The lights are out', fill: 'The bowl is full', open: 'The book is open', place: 'It is on the altar' };
const MOON = { new: 'New moon', waxing: 'Waxing moon', full: 'Full moon', waning: 'Waning moon' };
const LIGHTS = ['pillar', 'taper', 'lamp'], SET = ['flowers', 'stone', 'crystal', 'beads', 'bowl', 'bell', 'book'];  // What someone can set out for an intention
const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); };

// Words for anything a step can do: the ones above, or a verb with the name of the thing
export const VERB = { light: 'Light', dim: 'Put out', use: 'Use', place: 'Set out', symbol: 'Set out a symbol', take: 'Put away', show: 'Show one of your drawings' };
// The one thing that a deed asks for: its type, or which symbol
export const aim = v => ({ fill: 'bowl', ring: 'bell', open: 'book' })[v] || (/^(?:light|dim|use|place|symbol):/.test(v || '') ? v.split(':')[1] : '');
export const task = (v, DATA, say) => { if (DO[v]) return t(DO[v]); const [verb, what] = v.split(':'); if (verb === 'show') return t(VERB.show); return `${t(VERB[verb])}: ${say(...(verb === 'symbol' ? DATA.which.symbol[what] : DATA.things[what]))}`; };
// Whether a step is part of the way that was chosen, and of this moment. A step that belongs to a way nobody offers is always there.
const HOUR = { morning: h => h >= 4 && h < 12, evening: h => h >= 17 || h < 4 };
export const offered = steps => new Set(steps.flatMap(s => s.paths || []));
export function along(steps, took = [], now = new Date()) { const all = offered(steps); return steps.flatMap((s, i) => (!s.only || !all.has(s.only) || took.includes(s.only)) && (!s.when || (HOUR[s.when] ? HOUR[s.when](now.getHours()) : moon(now).phase === s.when)) ? [i] : []); }
// How many minutes a practice takes, from the shortest way through it to the longest. Reading goes at 130 words a minute, and each step gets a few seconds more.
export function minutes(steps, quiet) {
  const each = s => lasts(s, quiet) + `${s.text || ''} ${s.quote || ''}`.split(/\s+/).filter(Boolean).length / 130 + .2, all = offered(steps); let least = 0, most = 0;
  for (const s of steps) if (!(s.only && all.has(s.only))) { most += each(s); if (!s.when && !s.optional) least += each(s); }
  for (const s of steps) if (s.paths) { const ways = s.paths.map(p => steps.filter(x => x.only === p).reduce((n, x) => n + each(x), 0)); least += Math.min(...ways); most += Math.max(...ways); }
  return [Math.max(1, Math.round(least)), Math.max(1, Math.round(most))];
}

const SPOT = { flowers: { x: -.45, z: -.22 }, pillar: { x: .3, z: -.18 }, taper: { x: .3, z: -.18 }, lamp: { x: 0, z: -.05 }, incense: { x: .5, z: -.12 } };  // Tall things go to the back, so they do not hide the rest.

export function practices(ui) {
  const { el, btn, icon, iconBtn, choice, DATA, app, state, save, toast, draw, change, add, act, relay, learn, research, reading, say } = ui, P = DATA.practices;
  const ours = id => P.rituals.find(r => r.id === id), faith = id => P.traditions.find(x => x.id === id), name = x => say(x.name, x.es), title = r => ours(r.id) ? say(r.title, r.es) : r.title || t('Without a name');
  const sit = sitting(ui);
  let B = null, lost = false, coming = null, view = { at: 'list' }, mode = 'practice', way = { own: false, all: false, quiet: 1, bell: false, hush: false }, idea = null, clock = null, last = 0;
  const go = (at, id) => { view = { at, id }; draw(); const p = app.querySelector('.s-panel'); p.scrollTop = 0; p.querySelector('.s-view')?.focus({ preventScroll: true }); };
  // The builder is a file of its own, fetched when someone makes or changes a practice.
  function fetching() {
    if (lost) return [back(t('All practices'), 'list'), el('p', { class: 's-warn' }, t('This did not load. Check your connection and try again.')), btn(t('Try again'), () => { lost = false; draw(); }, { class: 's-act' })];
    coming ??= late('builder').then(m => { B = m.builder(ui, { P, faith, title, name, go, back, head, sky, moonTick, start, begin: (r, trial) => begin(r, trial), show: i => go('mine', i), way }); }).catch(() => { lost = true; coming = null; }).then(() => { if (ui.inside()) draw(); }); return [el('p', { class: 's-hint' }, t('Opening'))];
  }
  const back = (label, at, id) => btn([icon('leave'), label], () => go(at, id), { class: 's-link s-back' }), head = text => el('h3', { class: 's-view', tabindex: -1 }, text);
  const row = (label, small, onclick) => el('li', {}, el('button', { type: 'button', class: 's-thing-name', onclick }, el('b', {}, label), el('span', {}, small)));
  const kindOf = r => DATA.kinds[r.kind || 'personal'], kind = r => say(kindOf(r)[0], kindOf(r)[1]);
  const about = r => { const f = faith(r.for); learn({ name: title(r), es: title(r), kind: r.kind, text: r.about.length ? [...r.about, f.text.background, f.text.practice] : [r.intention], heading: t('On this page'), here: r.here, sources: f ? f.sources : [], links: f ? f.links : [] }); };
  const cite = s => s.split(/(\[\d+\])/).map(x => /^\[\d+\]$/.test(x) ? el('sup', {}, x) : x);
  const count = r => { const n = r.steps.length; return `${n} ${t(n === 1 ? 'step' : 'steps')}`; };

  const setOf = r => ours(r.id) ? r.set && { cloth: r.cloth, things: r.set } : r.altar, copy = r => ({ ...r, title: title(r), of: r.id, altar: setOf(r) });  // What a practice sets out, and a copy of one of ours
  function sky() { const m = moon(); return el('p', { class: 's-hint s-moon' }, `${t(MOON[m.phase])}, ${m.lit}% ${t('lit up')}. ${t(m.next.phase === 'new' ? 'Next new moon' : 'Next full moon')}: ${m.next.on.toLocaleDateString(lang, { day: 'numeric', month: 'long' })}.`); }

  /* ---------- Under way ---------- */
  // The Ceremony Director (director.js) shows a practice as a whole. Until it is here, or if it cannot be fetched, a practice goes on step by step.
  let D = null, sent = null; const direct = () => D ? Promise.resolve(D) : sent ??= late('director').then(m => D = m.director({ ...ui, DATA }, { now, ways, aim, perform, undo, to, stop, pause: () => pause(true), task: v => task(v, DATA, say), title: p => t(PART[p.part]), fetch: v => { const [verb, type] = v.split(':'); if (verb === 'symbol') { const l = S().things, at = l.length < MOST && freeSpot(l, 'symbol'); if (!at) toast(t('The altar is full, so nothing was added. You can go on without it.')); else add(clean({ things: [{ type: 'symbol', of: type, ...at, made: true }] }).things[0]); return !!at; } return put(aim(v), false, v); },
    open: () => { relay(); ui.close(); arrive(); }, rested: () => { clearInterval(clock); ui.point(null); view = { at: 'list' }; save(); draw(); ui.home(); } })).catch(() => { sent = null; });
  const whole = () => direct().then(d => { const s = now(); if (!d) return toast(t('This did not load. Check your connection and try again.')); if (!s) return; s.all = true; save(); draw(); app.querySelector('.s-now h2')?.focus({ preventScroll: true }); });
  // The one thing on the altar that this step is about, while it has not been done
  function about1() { const s = now(), v = s && !s.paused && !s.all && !s.did.includes(s.at) && step()?.do, k = aim(v), lit = /^light:/.test(v || ''), o = k && S().things.find(o => (o.type === k || o.as && aim(o.as) === k || o.type === 'symbol' && o.of === k) && !(lit && o.on)); return o ? o.id : null; }
  const passed = () => { const s = now(), p = step(); if (p && (!p.do || ['write', 'name', 'keep', 'moon', 'show'].includes(p.do.split(':')[0])) && !s.seen?.includes(s.at)) (s.seen ??= []).push(s.at); };
  const now = () => state().session, S = () => state(), step = () => now().ritual.steps[now().at], long = () => now().calm ? 0 : lasts(step(), now().quiet), timed = () => !!now() && !now().sit ? long() > 0 : !!now() && now().quiet > 0 && step()?.part === 'quiet', ways = () => along(now().ritual.steps, now().took);
  // How the room should be at this step: what the practice asks for, changed by each step up to here. What it does not ask for stays as the visitor had it.
  function dress() { const s = now(); if (!s.home) return; const want = { ...s.home, ...s.ritual.room }; for (const i of ways()) if (i <= s.at) Object.assign(want, s.ritual.steps[i].room); if (s.hush) want.sound = s.home.sound; delete want.view; ui.room(want, step()?.room?.view || s.at === 0 && s.ritual.room?.view); }
  function begin(r, trial) {
    const s = S(), plain = ritual(ours(r.id) ? { ...r, title: title(r), of: r.id } : r), set = setOf(r), acts = plain.steps.some(x => x.do && !['write', 'name', 'keep', 'card', 'moon'].includes(x.do)), before = !trial && !acts && (way.own || !set) ? null : { cloth: s.cloth, things: s.things.map(o => ({ ...o })) };
    for (const k of ['altar', 'safety', 'from', ...MARKS]) delete plain[k];
    s.session = { ritual: plain, own: !ours(r.id), at: 0, quiet: way.quiet, left: way.quiet * 60, paused: false, bell: way.bell, did: [], text: '', before, ...(trial && { trial: true }), ...(way.hush && { hush: true }) }; s.session.at = ways()[0] ?? 0; if (way.all) s.session.all = true; direct().then(() => now()?.all && draw());
    if (plain.room || plain.steps.some(x => x.room)) s.session.home = { place: s.place, weather: s.weather, hour: s.hour, light: s.light, sound: s.sound };
    if (before && set && !way.own) { const c = clean({ cloth: set.cloth, things: set.things.map(o => ({ ...o, made: true })) }); s.cloth = c.cloth; s.things = c.things; }
    relay(); ui.close(); arrive();
  }
  function arrive() { const s = now(); s.left = (s.sit ? s.quiet : long()) * 60; if (s.sit) s.sit.past = 0; dress(); save(); draw(); tick(); app.querySelector('.s-now h2')?.focus({ preventScroll: true }); }
  function to(n) { const s = now(); s.at = Math.min(s.ritual.steps.length, Math.max(0, n)); arrive(); }
  const pause = v => { now().paused = v; save(); draw(); tick(); app.querySelector(v ? '.s-now .s-act' : '.s-now h2')?.focus({ preventScroll: true }); };
  const time = n => `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, '0')}`;
  function tick() {  // The clock measures real time, so a slow or sleeping page does not stretch the quiet.
    clearInterval(clock); clock = null; const sits = () => !!now()?.sit && !!step(); if (!(timed() && now().left > 0 || sits()) || now().paused || !ui.inside()) return; last = performance.now(); let kept = 0;
    clock = setInterval(() => {
      const s = now(); if (!s || !ui.inside()) return clearInterval(clock); const at = performance.now(); const by = reading() ? 0 : (at - last) / 1000, was = s.left; s.left = Math.max(0, s.left - by); last = at;  // Reading about a practice does not use up its quiet
      if (s.sit && sit.pass(by)) { const a = asks(s.sit, s.quiet), p = app.querySelector('.s-ask-now'); if (p) p.textContent = a; ui.live(a); }
      const c = app.querySelector('.s-clock'); if (c) c.textContent = time(Math.ceil(s.left)); if (++kept % 10 === 0) save();
      if (s.quiet > 0 && was > 0 && s.left <= 0) { if (!s.sit) clearInterval(clock); else sit.over(); save(); if (s.bell) ui.bell(); draw(); ui.live(t('The time is up. Stay as long as you like.')); }
    }, 1000);
  }
  // The step after this one, or before it, on the way that was chosen
  const next = () => ways().find(i => i > now().at) ?? now().ritual.steps.length, before = () => ways().filter(i => i < now().at).at(-1) ?? 0;
  function take(path) { passed(); const s = now(), all = step().paths; s.took = [...(s.took || []).filter(p => !all.includes(p)), ...(path ? [path] : [])]; to(next()); }
  function put(type, lit, what) {  // Find what the step asks for, or what the visitor chose in its place, or add it. Returns null when the altar is full.
    const list = S().things, stand = what && list.find(o => o.as && aim(o.as) === aim(what) && !(lit && o.on)); if (stand) return stand; if (lit) { const o = list.find(o => o.type === type && !o.on); if (o) return o; }
    else { const o = list.find(o => o.type === type && (o.made || !TYPES[type].text)); if (o) return o; }
    const at = list.length < MOST && freeSpot(list, type, SPOT[type]); if (!at) { const any = list.find(o => o.type === type && !TYPES[type].text); if (!any) toast(t('The altar is full, so nothing was added. You can go on without it.')); return any || null; }
    const o = clean({ things: [{ type, ...at, on: false, made: true }] }).things[0]; add(o); return o;
  }
  // A step that is to be done again: what it lit, filled or opened goes back first, so that doing it again does not set out a second one
  function undo(n) {
    const s = now(), v = s.ritual.steps[n].do || ''; if (!s.did.includes(n)) return; s.did = s.did.filter(i => i !== n); if (!/^(?:light|fill|open)/.test(v)) return;
    const o = S().things.findLast(o => o.on && (o.type === aim(v) || o.as && aim(o.as) === aim(v))); if (o) { o.on = false; change(o); }
  }
  function perform(what, n = now().at) {
    const [verb, type] = what.split(':'), on = o => { if (o && !o.on) { o.on = true; change(o); } return o; }; let ok = true;
    if (verb === 'light') ok = on(put(type, true, what)); else if (verb === 'fill') ok = on(put('bowl', false, what)); else if (verb === 'open') ok = on(put('book', false, what)); else if (verb === 'place') ok = put(type, false, what);
    else if (verb === 'ring') { ok = put('bell', false, what); if (ok) act(ok); } else if (verb === 'out') S().things.filter(o => o.on && TYPES[o.type].does === 'light').forEach(o => { o.on = false; change(o); });
    else if (verb === 'dim') S().things.filter(o => (o.type === type || o.as && aim(o.as) === type) && o.on).forEach(o => { o.on = false; change(o); });
    else if (verb === 'use') { ok = put(type, false, what); if (ok && ['fill', 'open'].includes(TYPES[ok.type].does)) on(ok); else if (ok) act(ok); }
    else if (verb === 'take') { const l = S().things, i = l.findLastIndex(o => o.type === type); if (i >= 0) { const [o] = l.splice(i, 1); ui.lift(o.id); } }
    else if (verb === 'symbol') { const l = S().things; if (!l.some(o => o.type === 'symbol' && o.of === type || o.as === what)) { const at = l.length < MOST && freeSpot(l, 'symbol'); if (at) add(clean({ things: [{ type: 'symbol', of: type, ...at, made: true }] }).things[0]); else { toast(t('The altar is full, so nothing was added. You can go on without it.')); ok = false; } } }
    else if (verb === 'card') { const p = now(), had = new Set((p.drew || []).map(d => d.c.slice(0, 3))); if (!p.drew?.some(d => d.at === p.at)) (p.drew ??= []).push({ at: p.at, c: shuffle(S().tarot.reversed).find(c => !had.has(c.slice(0, 3))) }); }
    const s = now(); if (ok && !s.did.includes(n)) s.did.push(n); save(); draw(); app.querySelector('.s-now .s-next')?.focus({ preventScroll: true }); if (ok && DID[verb]) ui.live(t(DID[verb]));
  }
  function field(what) {  // Written words go onto the altar as a note or a name card, made for this practice and never over one that was there.
    const type = what === 'write' ? 'note' : 'name', mine = () => S().things.find(o => o.type === type && o.made);
    return el('label', { class: 's-field' }, t(type === 'note' ? 'Your words' : 'A name, or a few words'), el(type === 'note' ? 'textarea' : 'input', { rows: 3, maxlength: TYPES[type].text, autocomplete: 'off', value: mine()?.text || '', oninput: e => { let o = mine(); if (!o && e.target.value) o = put(type); if (o) { o.text = e.target.value; change(o, 'text'); } } }), el('small', {}, t('Only you can see this. It is saved in this browser.')));
  }
  function stop(keep) {  // keep: the altar stays as the practice left it
    const s = S(), p = s.session; clearInterval(clock); ui.point(null); if (p.home) ui.room(p.home);
    if (p.trial) { s.session = null; if (p.before) { s.cloth = p.before.cloth; s.things = p.before.things; } relay(); go('edit'); ui.show('practice'); return; }  // Trying out keeps nothing.
    if (p.drew?.length && p.at >= p.ritual.steps.length) { const r = kept({ when: today(), deck: s.tarot.deck, question: p.ritual.title, spread: { name: '', of: p.drew.length === 1 ? 'one' : '', places: p.drew.map(() => ({ name: '' })) }, cards: p.drew.map(d => ({ c: d.c, up: true })) }); if (r && s.readings.length < MOST_READINGS) s.readings.unshift(r); }
    if (p.text.trim()) { s.notes.unshift({ id: 'n' + Date.now(), title: p.ritual.title, when: today(), text: p.text }); s.notes.length = Math.min(s.notes.length, MOST_NOTES); }
    const wrote = p.before && s.things.some(o => o.made && o.text); s.session = null; if (p.before && !keep) { const was = { cloth: s.cloth, things: s.things }; s.cloth = p.before.cloth; s.things = p.before.things; relay(); toast(t(p.text.trim() ? 'Your reflection is saved. Your own altar is back.' : 'Your own altar is back.'), () => { Object.assign(S(), was); S().things.forEach(o => { delete o.made; }); relay(); }, t(wrote ? 'Keep this altar and its words' : 'Keep this altar')); }
    else { s.things.forEach(o => { delete o.made; }); if (p.text.trim()) toast(t('Your reflection is saved.')); }
    view = { at: 'list' }; save(); draw(); ui.home();
  }
  function card() {  // What is on screen while a practice is under way
    const s = now(); if (!s || !ui.inside()) return null; ui.point(about1()); if (!D && !s.sit) direct().then(d => d && draw()); if (s.all && D && !s.paused && !s.sit && s.at < s.ritual.steps.length) return D.all(s); const r = s.ritual, source = !s.own && ours(r.of), n = r.steps.length, W = ways(), stand = W.indexOf(s.at) + 1, open = r.steps.some((x, i) => i >= s.at && x.paths && !x.paths.some(w => s.took?.includes(w))), of = open ? '' : ` ${t('of')} ${W.length}`, trying = s.trial && el('p', { class: 's-trial' }, t('Trying it out. Nothing is kept.'));
    if (s.paused) return el('section', { class: 's-now is-paused', 'aria-label': t('Practice') }, el('div', {}, el('h2', { tabindex: -1 }, r.title || t('Without a name')), el('p', { class: 's-hint' }, `${t('Paused')}. ${s.at < n && !s.sit ? `${t('Step')} ${stand}${of}.` : ''}`)), btn(t('Continue'), () => pause(false), { class: 's-act' }), D && !s.sit && !s.trial && s.at < n && btn(say('Put it aside', 'Dejarla para luego'), D.park, { class: 's-link', 'data-park': true }), btn(t('End now'), () => stop(false), { class: 's-link' }));
    if (s.sit && s.at < n) return sit.card(s, time, { pause: () => pause(true), end: () => stop(false), finish: () => to(1) });
    if (s.at >= n && s.trial) return el('section', { class: 's-now is-over', 'aria-label': t('Practice') }, el('h2', { tabindex: -1 }, t('That is the end')), trying, el('div', { class: 's-steps' }, btn(t('Back'), () => to(before()), { class: 's-link' }), btn(t('Back to the builder'), () => stop(false), { class: 's-act' })));
    if (s.at >= n) return el('section', { class: 's-now is-over', 'aria-label': t('Practice') }, el('h2', { tabindex: -1 }, t('That is the end')),
      el('label', { class: 's-field' }, t('Anything you want to remember?'), el('textarea', { rows: 3, maxlength: 4000, value: s.text, oninput: e => { s.text = e.target.value; save(); } }), el('small', {}, t('Leave it empty if you like. It is saved in this browser, in your journal and under Practice.'))), s.drew && el('p', { class: 's-hint' }, t('The card you drew is kept in your journal.')), D && !s.sit && D.closing(s),
      el('div', { class: 's-steps' }, btn(t('Back'), () => to(before()), { class: 's-link' }), s.before && btn(t('Finish and keep this altar'), () => stop(true)), btn(t(s.before ? 'Finish, and bring my altar back' : 'Finish'), () => stop(false), { class: 's-act' })));
    const p = step(), verb = p.do?.split(':')[0], done = s.did.includes(s.at), quiet = timed(), drew = s.drew?.find(d => d.at === s.at), last = next() >= n;
    return el('section', { class: 's-now', 'aria-label': t('Practice') },
      trying, el('header', {}, el('p', {}, el('span', { class: 's-which' }, `${r.title || t('Without a name')}, `), of ? `${stand}${of}` : `${t('Step').toLowerCase()} ${stand}`), source && btn(t(source.for ? 'Research' : 'Where this comes from'), () => source.for ? research.open(source.for, name(faith(source.for)), [el('h3', {}, title(source)), el('p', { class: 's-kind' }, kind(source)), ...source.about.map(x => el('p', {}, cite(x))), el('p', { class: 's-hint' }, source.here), el('ol', { class: 's-cites' }, faith(source.for).sources.map(([a, b, u], i) => source.about.join(' ').includes(`[${i + 1}]`) && el('li', { value: i + 1 }, el('a', { href: u, target: '_blank', rel: 'noopener' }, a), ', ' + b))), el('h3', {}, name(faith(source.for)))]) : about(source), { class: 's-link' }), n > 1 && iconBtn('list', say('Every step', 'Todos los pasos'), whole, { 'data-all': true }), iconBtn('pause', t('Pause'), () => pause(true)), iconBtn('close', t('End now'), () => stop(false))),
      el('h2', { tabindex: -1 }, p.title ? el('span', { lang: source ? EN(p.title) : null }, p.title) : t(PART[p.part]), p.optional && el('small', {}, t('Optional'))), p.text && el('p', { class: 's-say', lang: source ? EN(p.text) : null }, p.text), p.quote && el('blockquote', { lang: EN(p.quote) }, el('p', {}, `“${p.quote}”`), el('cite', {}, p.by)), (r.moon && !s.at || p.do === 'moon') && sky(), drew && ui.card(drew.c), verb === 'show' && ui.drawn(p.do.slice(5)), p.do === 'keep' && el('label', { class: 's-field' }, t('What you notice'), el('textarea', { rows: 3, maxlength: 4000, value: s.text, oninput: e => { s.text = e.target.value; save(); } }), el('small', {}, t('It is there again at the end, and is saved in this browser.'))),
      quiet && el('p', { class: 's-time' }, el('span', { class: 's-clock', role: 'timer' }, time(Math.ceil(s.left))), s.left <= 0 && el('span', {}, t('The time is up. Stay as long as you like.'))), !s.sit && lasts(p, s.quiet) > 0 && btn(s.calm ? say('With a clock', 'Con reloj') : say('Without a clock', 'Sin reloj'), () => { s.calm ? delete s.calm : s.calm = true; arrive(); }, { class: 's-link', 'data-calm': true }), (verb === 'write' || verb === 'name') && field(p.do),
      p.paths && el('div', { class: 's-paths', role: 'group', 'aria-label': t('Choose a way') }, p.paths.map(w => btn(w, () => take(w), { class: s.took?.includes(w) ? 'is-on' : '' }))),
      el('div', { class: 's-steps' }, stand > 1 && btn(t('Back'), () => to(before()), { class: 's-link' }), (done && !['ring', 'use', 'card', 'take'].includes(verb) || quiet && s.left <= 0) && btn(say('Repeat this step', 'Repetir este paso'), () => { undo(s.at); arrive(); }, { class: 's-link', 'data-again': true }), verb && !['write', 'name', 'moon', 'keep', 'show'].includes(verb) && (done && verb !== 'ring' && verb !== 'use' ? el('span', { class: 's-did' }, t(DID[verb] || '')) : btn(task(p.do, DATA, say), () => perform(p.do), { class: 's-do' })),
        btn(t(p.paths ? 'Go on without choosing' : last ? 'Finish' : p.optional && !done ? 'Next, or skip' : 'Next'), () => { passed(); p.paths ? take(null) : to(next()); }, { class: `s-act s-next${p.paths ? ' is-plain' : ''}` })));
  }

  /* ---------- Choosing one ---------- */
  const onDay = (ref, name) => btn(say('Put it in the calendar', 'Ponerla en el calendario'), () => ui.plan(ref, name), { class: 's-link' });
  const VIEW = {
    list: () => [
      el('section', { class: 's-soon s-day' }, el('p', {}, el('b', {}, t('Today')), t('A question, someone to remember and a quiet moment. Skip any of it.')), btn(t('Begin today’s session'), ui.today, { class: 's-act' })),
      S().aside.length > 0 && el('section', {}, el('h3', {}, say('Put aside', 'Para luego')), D ? el('ul', { class: 's-things' }, D.rows()) : (direct().then(d => d && draw()), el('p', { class: 's-hint' }, t('Opening')))),
      el('p', { class: 's-hint' }, t('Follow a practice step by step, at your own pace. You can pause, skip or stop at any point.')),
      el('section', {}, el('h3', {}, t('Meditation')), el('div', { class: 's-stack' }, btn(t('Sit for a while'), () => go('sit'))), el('p', { class: 's-hint s-after' }, t('A breath to follow, chimes, or something to look at. Or none of it.'))),
      el('section', {}, el('h3', {}, t('Of our own')), el('ul', { class: 's-things' }, P.rituals.filter(r => !r.for).map(r => row(title(r), count(r), () => go('ritual', r.id))))),
      el('section', {}, el('h3', {}, t('From a tradition')), el('ul', { class: 's-things' }, P.traditions.map(x => row(name(x), x.closed ? t('To read, not to act out') : title(P.rituals.find(r => r.for === x.id)), () => go('faith', x.id)))), el('p', { class: 's-hint s-after' }, t('In alphabetical order. Some have a guided practice and some are only to read about, because their ceremonies are not ours to show. Many traditions are still missing. We do not save which ones you look at.'))),
      el('section', {}, el('h3', {}, t('Made by you')), S().rituals.length ? el('ul', { class: 's-things' }, S().rituals.map((r, i) => row(title(r), count(r), () => go('mine', i)))) : null, el('div', { class: 's-stack' }, S().draft && btn(t('Go on with your draft'), () => go('edit')), btn(t('Make your own'), () => go('fresh')), btn(t('Practice without a guide'), () => go('free')))),
      el('section', {}, el('h3', {}, t('Start from an intention')), el('div', { class: 's-add' }, P.intentions.map(([id, en, es]) => btn(say(en, es), () => { if (idea?.id !== id) idea = { id, text: '', light: 'pillar', act: P.intentions.find(x => x[0] === id)[4], things: [], cloth: 'none', moon: false }; go('make'); }))), el('p', { class: 's-hint s-after' }, t('A symbolic practice for yourself. It cannot heal, foresee anything or act on another person.'))),
      S().notes.length ? el('div', { class: 's-stack' }, btn(`${t('Your reflections')} (${S().notes.length})`, () => go('notes'))) : null],
    sit: () => sit.view(back(t('All practices'), 'list'), head, () => { sit.begin(); ui.close(); arrive(); }),
    free: () => { const r = { title: t('Practice without a guide'), steps: [{ part: 'quiet' }] }; return [back(t('All practices'), 'list'), head(t('Practice without a guide')), el('p', { class: 's-prose' }, t('Your altar stays as it is, and we say nothing. Do what you came to do. A clock can tell you when the time is up.')), ...timing(r), btn(t('Begin'), () => begin(r), { class: 's-act' })]; },
    make: () => {  // A practice built around an intention. Nothing is saved until the visitor keeps it, changes it or begins.
      const I = idea, [, en, es, q, first, preg] = P.intentions.find(x => x[0] === I.id), name = say(en, es), ask = say(q, preg), set = (k, v) => { I[k] = v; draw(); }, r = build();
      return [back(t('All practices'), 'list'), head(name), el('p', { class: 's-lead' }, ask),
        el('label', { class: 's-field' }, t('In your own words'), el('textarea', { rows: 3, maxlength: 300, value: I.text, oninput: e => { I.text = e.target.value; } }), el('small', {}, t('Leave it empty to write during the practice.'))),
        choice(t('A light'), 'light', [...LIGHTS.map(v => [v, say(...DATA.things[v])]), ['', t('None')]], I.light, v => set('light', v)),
        choice(t('Something to do'), 'act', [...new Set([first, 'place:flowers', 'place:stone', 'place:crystal', 'place:beads', 'fill', 'ring', 'open', 'name'])].map(v => [v, t(DO[v])]).concat([['', t('Nothing')]]), I.act, v => set('act', v)),
        el('fieldset', { class: 's-choice' }, el('legend', {}, t('Also on the altar')), el('div', {}, SET.map(v => el('label', {}, el('input', { type: 'checkbox', name: 'set-' + v, checked: I.things.includes(v), onchange: e => set('things', e.target.checked ? [...I.things, v] : I.things.filter(x => x !== v)) }), el('span', {}, say(...DATA.things[v])))))),
        choice(t('Altar cloth'), 'idea-cloth', CLOTHS.map(c => [c, t(c[0].toUpperCase() + c.slice(1)), el('i', { class: 's-swatch is-' + c })]), I.cloth, v => set('cloth', v), 's-cloths'), el('p', { class: 's-hint s-after' }, t('Choose the color you like. Colors mean different things in different places, so we give them no meaning here.')),
        ...moonTick(I, draw), ...timing(r), el('p', { class: 's-hint' }, t('A symbolic practice for yourself. It cannot heal, foresee anything or act on another person.')),
        el('div', { class: 's-row' }, btn(t('Begin'), () => { way.own = false; begin(build()); }, { class: 's-act' }), btn(t('Keep this practice'), () => { const s = S(); if (s.rituals.length >= MOST_RITUALS) return toast(t('You can keep 40 practices. Delete one first.')); s.rituals.unshift(ritual(build())); if (s.draft?.edits != null) s.draft.edits++; idea = null; save(); go('mine', 0); toast(`“${name}” ${t('saved')}`); }, { class: 's-link' }), btn(t('Change the steps'), () => start(build()), { class: 's-link' }))]; },
    faith: id => { const x = faith(id), r = P.rituals.filter(r => r.for === id), T = x.text, both = choice(t('Research or practice'), 'mode', [['practice', t('Practice')], ['research', t('Research')]], mode, v => { mode = v; draw(); }, 's-mode');
      if (mode === 'research') return [back(t('All practices'), 'list'), head(name(x)), both, ...research.body(id)];
      return [back(t('All practices'), 'list'), head(name(x)), both, el('div', { class: 's-prose' }, [['', T.background], ['What people do', T.practice], ['Texts', T.texts], ['Days', T.days], ['On this altar', T.altar], ['With respect', T.care]].map(([h, p]) => [h && el('h4', {}, t(h)), el('p', { lang: EN(p) }, cite(p))])),
      x.closed ? el('section', {}, el('h3', {}, t('To read, not to act out')), el('p', { class: 's-care', lang: EN(x.closed) }, cite(x.closed))) : el('section', {}, el('h3', {}, t('Guided practice')), el('ul', { class: 's-things' }, r.map(r => row(title(r), count(r), () => go('ritual', r.id))))),
      el('section', { class: 's-prose' }, el('h4', {}, t('Sources')), el('ol', {}, x.sources.map(([a, b, u]) => el('li', {}, el('a', { href: u, target: '_blank', rel: 'noopener' }, a), ', ' + b)))), el('p', { class: 's-prose' }, !x.page && t('Our full page on this tradition is not written yet.') + ' ', x.links.map(([u, n], i) => [i ? ', ' : '', el('a', { href: u, target: '_blank' }, n)]))]; },
    ritual: id => { const r = ours(id), f = faith(r.for); return [f ? back(name(f), 'faith', f.id) : back(t('All practices'), 'list'), ...offer(r), el('div', { class: 's-row' }, btn(t('Where this comes from'), () => about(r), { class: 's-link' }), btn(t('Copy and change'), () => start(copy(r)), { class: 's-link' }), onDay('guide:' + r.id, title(r)))]; },
    mine: i => { const s = S(), r = s.rituals[i]; if (!r) { view = { at: 'list' }; return VIEW.list(); } const full = () => s.rituals.length >= MOST_RITUALS && (toast(t('You can keep 40 practices. Delete one first.')), true);
      return [back(t('All practices'), 'list'), ...offer(r), r.of && ours(r.of) && el('p', { class: 's-hint' }, `${t('Changed by you from')} “${title(ours(r.of))}”.`), el('div', { class: 's-row' }, btn(t('Edit'), () => start(r, i), { class: 's-link' }),
        onDay('ritual#' + i, title(r)), btn(t('Duplicate'), () => { if (full()) return; s.rituals.splice(i + 1, 0, ritual({ ...r, key: null, title: `${title(r)} (${t('copy')})`.slice(0, 80) })); if (s.draft?.edits > i) s.draft.edits++; save(); go('mine', i + 1); toast(t('Copied')); }, { class: 's-link' }),
        btn(t('Delete'), () => { const e = s.draft?.edits; s.rituals.splice(i, 1); if (s.draft) s.draft.edits = e === i ? null : e > i ? e - 1 : e; save(); go('list'); toast(`“${title(r)}” ${t('deleted')}`, () => { s.rituals.splice(i, 0, r); if (s.draft) s.draft.edits = e; save(); draw(); }); }, { class: 's-link' }))]; },
    notes: () => [back(t('All practices'), 'list'), head(t('Your reflections')), el('p', { class: 's-hint' }, t('Only in this browser. They are part of the file you can save under Journal.')), el('ul', { class: 's-notes' }, S().notes.map(n => el('li', {}, el('b', {}, n.title || t('Without a name')), el('span', {}, n.when && new Date(n.when + 'T12:00').toLocaleDateString(lang, { dateStyle: 'medium' })), el('p', {}, n.text), btn(t('Delete'), () => { const s = S(), i = s.notes.indexOf(n); s.notes.splice(i, 1); save(); s.notes.length ? draw() : go('list'); toast(t('Reflection deleted'), () => { s.notes.splice(i, 0, n); save(); draw(); }); }, { class: 's-link', 'aria-label': `${t('Delete')} ${n.title}` }))))],
    fresh: () => B ? B.fresh() : fetching(), edit: () => S().draft ? B ? B.view() : fetching() : (view = { at: 'list' }, VIEW.list())
  };
  function start(from, edits = null) { const s = S(), was = s.draft; s.draft = { ...ritual(edits == null ? { ...from, key: null } : from), edits }; save(); go('edit'); if (was && was.edits !== edits) toast(t('Your earlier draft was replaced'), () => { s.draft = was; save(); go('edit'); }); }
  function build() {  // The practice that the choices in "make" add up to
    const I = idea, [, en, es, q, , preg] = P.intentions.find(x => x[0] === I.id), ask = say(q, preg), text = I.text.trim(), things = [], lay = (type, near) => { const at = freeSpot(things, type, near); if (at) things.push({ id: type, type, ...at }); };
    if (I.light) lay(I.light, { x: 0, z: -.2 }); for (const v of I.things) if (I.act !== 'place:' + v) lay(v, SPOT[v]);
    return { title: say(en, es), intention: text, moon: I.moon, altar: { cloth: I.cloth, things }, steps: [text ? { part: 'prepare', title: ask, text } : { part: 'prepare', title: ask, do: 'write' }, I.light && { part: 'open', do: 'light:' + I.light }, I.act && { part: 'act', do: I.act }, { part: 'quiet' }, I.light ? { part: 'close', do: 'out', optional: true } : { part: 'close' }].filter(Boolean) };
  }
  const moonTick = (o, then) => [el('label', { class: 's-tick' }, el('input', { type: 'checkbox', name: 'moon', checked: !!o.moon, onchange: e => { e.target.checked ? o.moon = true : delete o.moon; then(); } }), t('Say where the moon stands')), o.moon && sky(), o.moon && btn(t('What people make of the moon'), () => learn('moon'), { class: 's-link' })];
  const timing = r => { const quiet = r.steps.some(s => s.part === 'quiet' && s.time === undefined), sounds = [r.room, ...r.steps.map(s => s.room)].some(x => x?.sound && x.sound !== 'none'); return [sounds && el('label', { class: 's-tick' }, el('input', { type: 'checkbox', name: 'hush', checked: !way.hush, onchange: e => { way.hush = !e.target.checked; } }), t('With its sounds')),quiet && choice(t('Each quiet moment'), 'quiet', QUIET.map(n => [String(n), n ? `${n} min` : t('No timer')]), String(way.quiet), v => { way.quiet = +v; draw(); }),
    quiet && way.quiet > 0 && el('label', { class: 's-tick' }, el('input', { type: 'checkbox', name: 'bell', checked: way.bell, onchange: e => { way.bell = e.target.checked; } }), t('Ring a bell when the time is up'))]; };
  const length = r => { const [a, b] = minutes(r.steps, way.quiet); return `${t('About')} ${a === b ? a : `${a} ${t('to')} ${b}`} min.${r.steps.some(s => lasts(s, way.quiet) === 0 && s.part === 'quiet') ? ` ${t('Quiet moments without a clock come on top.')}` : ''}`; };
  function offer(r) {  // A practice before it begins
    const mine = !ours(r.id), f = mine && faith(r.for), set = setOf(r);
    return [el('div', {}, head(title(r)), el('p', { class: 's-kind' }, r.for && !mine ? `${kind(r)}. ${t('On this page')}: ${say(...DATA.kinds.simulation).toLowerCase()}` : kind(r)), r.intention && el('p', { class: 's-lead', lang: mine ? null : EN(r.intention) }, r.intention)),
      f && el('p', { class: 's-hint' }, `${t('Draws on')}: ${name(f)}. ${t('These are your own words and not a practice of that tradition.')}`),
      !mine && el('p', { class: 's-hint', lang: EN(r.here) }, r.here), r.safety && el('p', { class: 's-care', lang: mine ? null : EN(r.safety) }, r.safety),
      mine && r.from && el('p', { class: 's-hint' }, `${t('Where it comes from, in your words')}: ${r.from}`), mine && r.moon && sky(), ...timing(r), el('p', { class: 's-hint' }, length(r)),
      r.steps.length > 1 && el('label', { class: 's-tick' }, el('input', { type: 'checkbox', name: 'whole', checked: way.all, onchange: e => { way.all = e.target.checked; } }), say('Show every step at once, to do in my own order', 'Ver todos los pasos a la vez, para hacerlos en mi orden')),
      set && choice(t('Altar'), 'own', [['', t('One set out for this')], ['1', t('Mine, as it is')]], way.own ? '1' : '', v => { way.own = !!v; draw(); }),
      set && !way.own && el('p', { class: 's-hint s-after' }, t('Your own altar is put aside and comes back at the end.')),
      btn(t('Begin'), () => begin(r), { class: 's-act' }), btn(t('Prepare it in the Ritual Studio'), () => ui.prepare(refOf(r)), { class: 's-do', 'data-prepare': true }),
      el('section', {}, el('h3', {}, t('What happens')), el('ol', { class: 's-prose' }, r.steps.map(s => el('li', { lang: s.title && !mine ? EN(s.title) : null }, s.title || (s.do ? task(s.do, DATA, say) : t(PART[s.part])), (s.only || s.when) && el('small', {}, ` ${s.only || t({ new: 'At new moon', full: 'At full moon', morning: 'In the morning', evening: 'In the evening' }[s.when])}`), s.optional && ` (${t('Optional').toLowerCase()})`))))];
  }
  // An address can open a tradition or one practice: sanctuary.html#practice=judaism, or #practice=still
  const find = id => id === 'meditation' ? { at: 'sit' } : faith(id) ? { at: 'faith', id } : ours(id) ? { at: 'ritual', id } : null;
  // The practice that a tray is prepared for (apothecary.js): its name, its steps and what is set out for it. ready: open it, to be done with the visitor's own altar.
  const byRef = ref => { const [k, id] = (ref || '').split(':'), i = k === 'ritual' ? S().rituals.findIndex(r => r.key === id) : -1; return k === 'guide' ? ours(id) : S().rituals[i]; };
  const plans = ref => { const r = byRef(ref); return r && { title: title(r), steps: r.steps, set: setOf(r)?.things || [], say: v => task(v, DATA, say) }; };
  const refOf = r => { if (ours(r.id)) return `guide:${r.id}`; if (!r.key) { r.key = newKey(); save(); } return `ritual:${r.key}`; };
  // What someone does with a thing on the altar by their own hand counts for the step they are at.
  function touched(o) { const s = now(), v = s && !s.sit && !s.paused && step()?.do, k = aim(v); if (!k || s.did.includes(s.at) || !(o.type === k || o.as && aim(o.as) === k) || /^(?:place|symbol|take):/.test(v) || (/^dim:/.test(v) ? o.on : TYPES[o.type].does !== 'ring' && /^(?:light|fill|open)/.test(v) && !o.on)) return; s.did.push(s.at); save(); draw(); }
  // perform: the ritual that was prepared, on the visitor's own altar. simple: one of ours with everything set out for it. Neither changes what was chosen on the practice's own page.
  const from = (ref, own) => { const r = byRef(ref), was = way; if (!r) return; toast(''); way = { ...way, own, all: false }; begin(r); way = was; };
  return { faith: ref => !!byRef(ref)?.for && ref.startsWith('guide:'), part: k => PART[k], perform: ref => from(ref, true), simple: ref => from(ref, false), touched, resume: key => direct().then(d => d && d.resume(key)), plans, all: () => [...P.rituals.map(r => [`guide:${r.id}`, title(r)]), ...S().rituals.map(r => [refOf(r), title(r)])], ready(ref) { const [k, id] = ref.split(':'); way.own = true; view = k === 'guide' ? { at: 'ritual', id } : { at: 'mine', id: S().rituals.findIndex(r => r.key === id) }; mode = 'practice'; }, panel: () => VIEW[view.at](view.id).filter(Boolean), card, tick, sit, start, go, writing: () => view.at === 'edit', timing: () => !!now() && !now().paused && (timed() ? now().left > 0 : !!now().sit && !!step()), find(id) { const v = find(id); if (v) { view = v; mode = 'practice'; } return !!v; }, reset() { view = { at: 'list' }; }, show(i) { view = { at: 'mine', id: i }; }, moved() { if (view.at === 'mine') view = { at: 'list' }; }, rest() { clearInterval(clock); if (now()) now().paused = true; } };
}
