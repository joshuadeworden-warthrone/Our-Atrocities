// Guided practices: one engine for the practices we wrote, for those of a tradition, and for the visitor's own. A practice is a list of steps (state.js);
// this file shows them one at a time, lets each step do something on the altar, and keeps the visitor's place. ui.js lends it the altar, the panels and the buttons.
import { MARKS, TYPES, PARTS, QUIET, DOES, MOST, MOST_RITUALS, MOST_STEPS, MOST_NOTES, CLOTHS, clean, bare, ritual, freeSpot } from './state.js';
import { t, lang, EN } from './words.js';
import { moon } from './moon.js';
import { sitting, asks } from './sit.js';

const PART = { prepare: 'Prepare', open: 'Opening', words: 'Words', act: 'Action', quiet: 'Quiet', close: 'Closing' };
const DO = { 'light:pillar': 'Light a pillar candle', 'light:taper': 'Light a tall candle', 'light:lamp': 'Light the lamp', 'light:incense': 'Light the incense', out: 'Put out every light', fill: 'Fill the bowl with water', ring: 'Ring the bell', open: 'Open the book', 'place:flowers': 'Set out flowers', 'place:stone': 'Set down a stone', 'place:crystal': 'Set down a crystal', 'place:beads': 'Set out the beads', write: 'Write a note', name: 'Write a name' };
const DID = { light: 'It is lit', out: 'The lights are out', fill: 'The bowl is full', open: 'The book is open', place: 'It is on the altar' };
const MOON = { new: 'New moon', waxing: 'Waxing moon', full: 'Full moon', waning: 'Waning moon' };
const LIGHTS = ['pillar', 'taper', 'lamp'], SET = ['flowers', 'stone', 'crystal', 'beads', 'bowl', 'bell', 'book'];  // What someone can set out for an intention
const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); };

const SPOT = { flowers: { x: -.45, z: -.22 }, pillar: { x: .3, z: -.18 }, taper: { x: .3, z: -.18 }, lamp: { x: 0, z: -.05 }, incense: { x: .5, z: -.12 } };  // Tall things go to the back, so they do not hide the rest.

export function practices(ui) {
  const { el, btn, icon, iconBtn, choice, DATA, app, state, save, toast, draw, change, add, act, relay, learn, research, reading, say } = ui, P = DATA.practices;
  const ours = id => P.rituals.find(r => r.id === id), faith = id => P.traditions.find(x => x.id === id), name = x => say(x.name, x.es), title = r => ours(r.id) ? say(r.title, r.es) : r.title || t('Without a name');
  const sit = sitting(ui);
  let view = { at: 'list' }, mode = 'practice', way = { own: false, quiet: 1, bell: false }, idea = null, clock = null, last = 0;
  const go = (at, id) => { view = { at, id }; draw(); const p = app.querySelector('.s-panel'); p.scrollTop = 0; p.querySelector('.s-view')?.focus({ preventScroll: true }); };
  const back = (label, at, id) => btn([icon('leave'), label], () => go(at, id), { class: 's-link s-back' }), head = text => el('h3', { class: 's-view', tabindex: -1 }, text);
  const row = (label, small, onclick) => el('li', {}, el('button', { type: 'button', class: 's-thing-name', onclick }, el('b', {}, label), el('span', {}, small)));
  const kindOf = r => DATA.kinds[r.kind || 'personal'], kind = r => say(kindOf(r)[0], kindOf(r)[1]);
  const about = r => { const f = faith(r.for); learn({ name: title(r), es: title(r), kind: r.kind, text: r.about.length ? [...r.about, f.text.background, f.text.practice] : [r.intention], heading: t('On this page'), here: r.here, sources: f ? f.sources : [], links: f ? f.links : [] }); };
  const cite = s => s.split(/(\[\d+\])/).map(x => /^\[\d+\]$/.test(x) ? el('sup', {}, x) : x);
  const count = r => { const n = r.steps.length; return `${n} ${t(n === 1 ? 'step' : 'steps')}`; };

  const setOf = r => ours(r.id) ? r.set && { cloth: r.cloth, things: r.set } : r.altar, copy = r => ({ ...r, title: title(r), of: r.id, altar: setOf(r) });  // What a practice sets out, and a copy of one of ours
  function sky() { const m = moon(); return el('p', { class: 's-hint s-moon' }, `${t(MOON[m.phase])}, ${m.lit}% ${t('lit up')}. ${t(m.next.phase === 'new' ? 'Next new moon' : 'Next full moon')}: ${m.next.on.toLocaleDateString(lang, { day: 'numeric', month: 'long' })}.`); }

  /* ---------- Under way ---------- */
  const now = () => state().session, S = () => state(), step = () => now().ritual.steps[now().at], timed = () => !!now() && now().quiet > 0 && step()?.part === 'quiet';
  function begin(r) {
    const s = S(), plain = ritual(ours(r.id) ? { ...r, title: title(r), of: r.id } : r), set = setOf(r), before = way.own || !set ? null : { cloth: s.cloth, things: s.things };
    for (const k of ['altar', 'safety', 'from', ...MARKS]) delete plain[k];
    s.session = { ritual: plain, own: !ours(r.id), at: 0, quiet: way.quiet, left: way.quiet * 60, paused: false, bell: way.bell, did: [], text: '', before };
    if (before) { const c = clean({ cloth: set.cloth, things: set.things.map(o => ({ ...o, made: true })) }); s.cloth = c.cloth; s.things = c.things; }
    relay(); ui.close(); arrive();
  }
  function arrive() { const s = now(); s.left = s.quiet * 60; if (s.sit) s.sit.past = 0; save(); draw(); tick(); app.querySelector('.s-now h2')?.focus({ preventScroll: true }); }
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
  function put(type, lit) {  // Find what the step asks for, or add it. Returns null when the altar is full.
    const list = S().things; if (lit) { const o = list.find(o => o.type === type && !o.on); if (o) return o; }
    else { const o = list.find(o => o.type === type && (o.made || !TYPES[type].text)); if (o) return o; }
    const at = list.length < MOST && freeSpot(list, type, SPOT[type]); if (!at) { const any = list.find(o => o.type === type && !TYPES[type].text); if (!any) toast(t('The altar is full, so nothing was added. You can go on without it.')); return any || null; }
    const o = clean({ things: [{ type, ...at, on: false, made: true }] }).things[0]; add(o); return o;
  }
  function perform(what) {
    const [verb, type] = what.split(':'), on = o => { if (o && !o.on) { o.on = true; change(o); } return o; }; let ok = true;
    if (verb === 'light') ok = on(put(type, true)); else if (verb === 'fill') ok = on(put('bowl')); else if (verb === 'open') ok = on(put('book')); else if (verb === 'place') ok = put(type);
    else if (verb === 'ring') { ok = put('bell'); if (ok) act(ok); } else if (verb === 'out') S().things.filter(o => o.on && TYPES[o.type].does === 'light').forEach(o => { o.on = false; change(o); });
    const s = now(); if (ok && !s.did.includes(s.at)) s.did.push(s.at); save(); draw(); app.querySelector('.s-now .s-next')?.focus({ preventScroll: true }); if (ok && DID[verb]) ui.live(t(DID[verb]));
  }
  function field(what) {  // Written words go onto the altar as a note or a name card, made for this practice and never over one that was there.
    const type = what === 'write' ? 'note' : 'name', mine = () => S().things.find(o => o.type === type && o.made);
    return el('label', { class: 's-field' }, t(type === 'note' ? 'Your words' : 'A name, or a few words'), el(type === 'note' ? 'textarea' : 'input', { rows: 3, maxlength: TYPES[type].text, autocomplete: 'off', value: mine()?.text || '', oninput: e => { let o = mine(); if (!o && e.target.value) o = put(type); if (o) { o.text = e.target.value; change(o, 'text'); } } }), el('small', {}, t('Only you can see this. It is saved in this browser.')));
  }
  function stop(keep) {  // keep: the altar stays as the practice left it
    const s = S(), p = s.session; clearInterval(clock); if (p.text.trim()) { s.notes.unshift({ id: 'n' + Date.now(), title: p.ritual.title, when: today(), text: p.text }); s.notes.length = Math.min(s.notes.length, MOST_NOTES); }
    const wrote = p.before && s.things.some(o => o.made && o.text); s.session = null; if (p.before && !keep) { const was = { cloth: s.cloth, things: s.things }; s.cloth = p.before.cloth; s.things = p.before.things; relay(); toast(t(p.text.trim() ? 'Your reflection is saved. Your own altar is back.' : 'Your own altar is back.'), () => { Object.assign(S(), was); S().things.forEach(o => { delete o.made; }); relay(); }, t(wrote ? 'Keep this altar and its words' : 'Keep this altar')); }
    else { s.things.forEach(o => { delete o.made; }); if (p.text.trim()) toast(t('Your reflection is saved.')); }
    view = { at: 'list' }; save(); draw(); ui.home();
  }
  function card() {  // What is on screen while a practice is under way
    const s = now(); if (!s || !ui.inside()) return null; const r = s.ritual, source = !s.own && ours(r.of), n = r.steps.length;
    if (s.paused) return el('section', { class: 's-now is-paused', 'aria-label': t('Practice') }, el('div', {}, el('h2', { tabindex: -1 }, r.title || t('Without a name')), el('p', { class: 's-hint' }, `${t('Paused')}. ${s.at < n && !s.sit ? `${t('Step')} ${s.at + 1} ${t('of')} ${n}.` : ''}`)), btn(t('Continue'), () => pause(false), { class: 's-act' }), btn(t('End now'), () => stop(false), { class: 's-link' }));
    if (s.sit && s.at < n) return sit.card(s, time, { pause: () => pause(true), end: () => stop(false), finish: () => to(1) });
    if (s.at >= n) return el('section', { class: 's-now is-over', 'aria-label': t('Practice') }, el('h2', { tabindex: -1 }, t('That is the end')),
      el('label', { class: 's-field' }, t('Anything you want to remember?'), el('textarea', { rows: 3, maxlength: 4000, value: s.text, oninput: e => { s.text = e.target.value; save(); } }), el('small', {}, t('Leave it empty if you like. It is saved in this browser, under Practice.'))),
      el('div', { class: 's-steps' }, btn(t('Back'), () => to(n - 1), { class: 's-link' }), s.before && btn(t('Finish and keep this altar'), () => stop(true)), btn(t(s.before ? 'Finish, and bring my altar back' : 'Finish'), () => stop(false), { class: 's-act' })));
    const p = step(), verb = p.do?.split(':')[0], done = s.did.includes(s.at), quiet = timed();
    return el('section', { class: 's-now', 'aria-label': t('Practice') },
      el('header', {}, el('p', {}, el('span', { class: 's-which' }, `${r.title || t('Without a name')}, `), `${s.at + 1} ${t('of')} ${n}`), source && btn(t(source.for ? 'Research' : 'Where this comes from'), () => source.for ? research.open(source.for, name(faith(source.for)), [el('h3', {}, title(source)), el('p', { class: 's-kind' }, kind(source)), ...source.about.map(x => el('p', {}, cite(x))), el('p', { class: 's-hint' }, source.here), el('ol', { class: 's-cites' }, faith(source.for).sources.map(([a, b, u], i) => source.about.join(' ').includes(`[${i + 1}]`) && el('li', { value: i + 1 }, el('a', { href: u, target: '_blank', rel: 'noopener' }, a), ', ' + b))), el('h3', {}, name(faith(source.for)))]) : about(source), { class: 's-link' }), iconBtn('pause', t('Pause'), () => pause(true)), iconBtn('close', t('End now'), () => stop(false))),
      el('h2', { tabindex: -1 }, p.title ? el('span', { lang: source ? EN(p.title) : null }, p.title) : t(PART[p.part]), p.optional && el('small', {}, t('Optional'))), p.text && el('p', { class: 's-say', lang: source ? EN(p.text) : null }, p.text), p.quote && el('blockquote', { lang: EN(p.quote) }, el('p', {}, `“${p.quote}”`), el('cite', {}, p.by)), r.moon && !s.at && sky(),
      quiet && el('p', { class: 's-time' }, el('span', { class: 's-clock', role: 'timer' }, time(Math.ceil(s.left))), s.left <= 0 && el('span', {}, t('The time is up. Stay as long as you like.'))), (verb === 'write' || verb === 'name') && field(p.do),
      el('div', { class: 's-steps' }, s.at > 0 && btn(t('Back'), () => to(s.at - 1), { class: 's-link' }), verb && DO[p.do] && verb !== 'write' && verb !== 'name' && (done && verb !== 'ring' ? el('span', { class: 's-did' }, t(DID[verb])) : btn(t(DO[p.do]), () => perform(p.do), { class: 's-do' })),
        btn(t(s.at === n - 1 ? 'Finish' : p.optional && !done ? 'Next, or skip' : 'Next'), () => to(s.at + 1), { class: 's-act s-next' })));
  }

  /* ---------- Choosing one ---------- */
  const VIEW = {
    list: () => [
      el('section', { class: 's-soon s-day' }, el('p', {}, el('b', {}, t('Today')), t('A question, someone to remember and a quiet moment. Skip any of it.')), btn(t('Begin today’s session'), ui.today, { class: 's-act' })),
      el('p', { class: 's-hint' }, t('Follow a practice step by step, at your own pace. You can pause, skip or stop at any point.')),
      el('section', {}, el('h3', {}, t('Meditation')), el('div', { class: 's-stack' }, btn(t('Sit for a while'), () => go('sit'))), el('p', { class: 's-hint s-after' }, t('A breath to follow, chimes, or something to look at. Or none of it.'))),
      el('section', {}, el('h3', {}, t('Of our own')), el('ul', { class: 's-things' }, P.rituals.filter(r => !r.for).map(r => row(title(r), count(r), () => go('ritual', r.id))))),
      el('section', {}, el('h3', {}, t('From a tradition')), el('ul', { class: 's-things' }, P.traditions.map(x => row(name(x), x.closed ? t('To read, not to act out') : title(P.rituals.find(r => r.for === x.id)), () => go('faith', x.id)))), el('p', { class: 's-hint s-after' }, t('In alphabetical order. Some have a guided practice and some are only to read about, because their ceremonies are not ours to show. Many traditions are still missing. We do not save which ones you look at.'))),
      el('section', {}, el('h3', {}, t('Made by you')), S().rituals.length ? el('ul', { class: 's-things' }, S().rituals.map((r, i) => row(title(r), count(r), () => go('mine', i)))) : null, el('div', { class: 's-stack' }, S().draft && btn(t('Go on with your draft'), () => go('edit')), btn(t('Make your own'), () => start({ steps: [{ part: 'open' }, { part: 'quiet' }, { part: 'close' }] })), btn(t('Practice without a guide'), () => go('free')))),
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
    ritual: id => { const r = ours(id), f = faith(r.for); return [f ? back(name(f), 'faith', f.id) : back(t('All practices'), 'list'), ...offer(r), el('div', { class: 's-row' }, btn(t('Where this comes from'), () => about(r), { class: 's-link' }), btn(t('Copy and change'), () => start(copy(r)), { class: 's-link' }))]; },
    mine: i => { const s = S(), r = s.rituals[i]; if (!r) { view = { at: 'list' }; return VIEW.list(); } const full = () => s.rituals.length >= MOST_RITUALS && (toast(t('You can keep 40 practices. Delete one first.')), true);
      return [back(t('All practices'), 'list'), ...offer(r), r.of && ours(r.of) && el('p', { class: 's-hint' }, `${t('Changed by you from')} “${title(ours(r.of))}”.`), el('div', { class: 's-row' }, btn(t('Edit'), () => start(r, i), { class: 's-link' }),
        btn(t('Duplicate'), () => { if (full()) return; s.rituals.splice(i + 1, 0, ritual({ ...r, title: `${title(r)} (${t('copy')})`.slice(0, 80) })); if (s.draft?.edits > i) s.draft.edits++; save(); go('mine', i + 1); toast(t('Copied')); }, { class: 's-link' }),
        btn(t('Delete'), () => { const e = s.draft?.edits; s.rituals.splice(i, 1); if (s.draft) s.draft.edits = e === i ? null : e > i ? e - 1 : e; save(); go('list'); toast(`“${title(r)}” ${t('deleted')}`, () => { s.rituals.splice(i, 0, r); if (s.draft) s.draft.edits = e; save(); draw(); }); }, { class: 's-link' }))]; },
    notes: () => [back(t('All practices'), 'list'), head(t('Your reflections')), el('p', { class: 's-hint' }, t('Only in this browser. They are part of the file you can save under Journal.')), el('ul', { class: 's-notes' }, S().notes.map(n => el('li', {}, el('b', {}, n.title || t('Without a name')), el('span', {}, n.when && new Date(n.when + 'T12:00').toLocaleDateString(lang, { dateStyle: 'medium' })), el('p', {}, n.text), btn(t('Delete'), () => { const s = S(), i = s.notes.indexOf(n); s.notes.splice(i, 1); save(); s.notes.length ? draw() : go('list'); toast(t('Reflection deleted'), () => { s.notes.splice(i, 0, n); save(); draw(); }); }, { class: 's-link', 'aria-label': `${t('Delete')} ${n.title}` }))))],
    edit: () => { const s = S(), d = s.draft; if (!d) { view = { at: 'list' }; return VIEW.list(); } const steps = d.steps, put = (i, n) => { steps.splice(n, 0, ...steps.splice(i, 1)); save(); draw(); }, old = d.edits != null && s.rituals[d.edits];
      return [back(t('All practices'), 'list'), head(t(old ? 'Edit your practice' : 'Make your own')), el('p', { class: 's-hint' }, t('This draft is kept as you write.')), line(t('Name'), d, 'title', 80), line(t('Intention'), d, 'intention', 300, true),
        el('ol', { class: 's-edit' }, steps.map((x, i) => el('li', {}, el('header', {}, el('h4', {}, `${t('Step')} ${i + 1}`), iconBtn('back', `${t('Move up')}, ${t('step')} ${i + 1}`, () => put(i, i - 1), { disabled: !i }), iconBtn('forward', `${t('Move down')}, ${t('step')} ${i + 1}`, () => put(i, i + 1), { disabled: i === steps.length - 1 }), iconBtn('close', `${t('Remove')}, ${t('step')} ${i + 1}`, () => { steps.splice(i, 1); save(); draw(); toast(t('Step removed'), () => { steps.splice(i, 0, x); save(); draw(); }); })),
          pick(t('Kind of step'), PARTS.map(p => [p, t(PART[p])]), x.part, v => { x.part = v; if (v === 'quiet') delete x.do; }), x.part !== 'quiet' && pick(t('On the altar'), [['', t('Nothing')], ...DOES.map(v => [v, t(DO[v])])], x.do || '', v => { v ? x.do = v : delete x.do; }), line(t('Heading'), x, 'title', 80), line(t('What to do or say'), x, 'text', 1200, true), x.quote && el('blockquote', {}, el('p', {}, `“${x.quote}”`), el('cite', {}, x.by), btn(t('Remove these words'), () => { delete x.quote; delete x.by; save(); draw(); }, { class: 's-link' })), el('label', { class: 's-tick' }, el('input', { type: 'checkbox', checked: !!x.optional, onchange: e => { e.target.checked ? x.optional = true : delete x.optional; save(); } }), t('Can be skipped'))))),
        el('div', { class: 's-stack' }, btn(t('Add a step'), () => { if (steps.length >= MOST_STEPS) return toast(t('A practice can have 20 steps.')); steps.push({ part: 'act', title: '', text: '' }); save(); draw(); app.querySelector('.s-edit>li:last-child select').focus(); })),
        el('section', { class: 's-more-of' }, el('h3', {}, t('More about it')),
          pick(t('A tradition it draws on'), [['', t('None')], ...P.traditions.filter(x => !x.closed).map(x => [x.id, name(x)])], d.for, v => { d.for = v; }), d.for && el('p', { class: 's-hint' }, t('It will still be shown as your own words and not as a practice of that tradition.')),
          line(t('Where it comes from, if you did not make it up'), d, 'from', 300, true), line(t('Something to take care with'), d, 'safety', 300, true),
          pick(t('Altar'), [['', t('Mine, as it is')], ['1', t('One set out for this')]], d.altar ? '1' : '', v => { v ? d.altar = bare(S()) : delete d.altar; }),
          d.altar && el('p', { class: 's-hint' }, `${d.altar.things.length ? [...new Set(d.altar.things.map(o => say(...DATA.things[o.type])))].join(', ') : t('Nothing on it')}. ${t('Notes and names are left out.')}`), d.altar && btn(t('Use my altar as it is now'), () => { d.altar = bare(S()); save(); draw(); toast(t('Taken from your altar')); }, { class: 's-link' }), ...moonTick(d, () => { save(); draw(); })),
        el('div', { class: 's-row' }, btn(t('Save'), () => { if (!steps.length) return toast(t('Add a step first.')); if (!old && s.rituals.length >= MOST_RITUALS) return toast(t('You can keep 40 practices. Delete one first.')); const r = ritual(d); if (!r.title.trim()) r.title = t('My practice'); const i = old ? d.edits : 0; old ? s.rituals[i] = r : s.rituals.unshift(r); s.draft = null; save(); go('mine', i); toast(`“${r.title}” ${t('saved')}`); }, { class: 's-act' }), btn(t('Discard the draft'), () => { const was = s.draft; s.draft = null; save(); go('list'); toast(t('Draft discarded'), () => { s.draft = was; save(); go('edit'); }); }, { class: 's-link' }))]; }
  };
  function start(from, edits = null) { const s = S(), was = s.draft; s.draft = { ...ritual(from), edits }; save(); go('edit'); if (was && was.edits !== edits) toast(t('Your earlier draft was replaced'), () => { s.draft = was; save(); go('edit'); }); }
  function build() {  // The practice that the choices in "make" add up to
    const I = idea, [, en, es, q, , preg] = P.intentions.find(x => x[0] === I.id), ask = say(q, preg), text = I.text.trim(), things = [], lay = (type, near) => { const at = freeSpot(things, type, near); if (at) things.push({ id: type, type, ...at }); };
    if (I.light) lay(I.light, { x: 0, z: -.2 }); for (const v of I.things) if (I.act !== 'place:' + v) lay(v, SPOT[v]);
    return { title: say(en, es), intention: text, moon: I.moon, altar: { cloth: I.cloth, things }, steps: [text ? { part: 'prepare', title: ask, text } : { part: 'prepare', title: ask, do: 'write' }, I.light && { part: 'open', do: 'light:' + I.light }, I.act && { part: 'act', do: I.act }, { part: 'quiet' }, I.light ? { part: 'close', do: 'out', optional: true } : { part: 'close' }].filter(Boolean) };
  }
  const moonTick = (o, then) => [el('label', { class: 's-tick' }, el('input', { type: 'checkbox', name: 'moon', checked: !!o.moon, onchange: e => { e.target.checked ? o.moon = true : delete o.moon; then(); } }), t('Say where the moon stands')), o.moon && sky(), o.moon && btn(t('What people make of the moon'), () => learn('moon'), { class: 's-link' })];
  const timing = r => { const quiet = r.steps.some(s => s.part === 'quiet'); return [quiet && choice(t('Each quiet moment'), 'quiet', QUIET.map(n => [String(n), n ? `${n} min` : t('No timer')]), String(way.quiet), v => { way.quiet = +v; draw(); }),
    quiet && way.quiet > 0 && el('label', { class: 's-tick' }, el('input', { type: 'checkbox', name: 'bell', checked: way.bell, onchange: e => { way.bell = e.target.checked; } }), t('Ring a bell when the time is up'))]; };
  const line = (label, o, key, max, tall) => el('label', { class: 's-field' }, label, el(tall ? 'textarea' : 'input', { rows: 2, maxlength: max, value: o[key] || '', autocomplete: 'off', oninput: e => { o[key] = e.target.value; save(); } }));
  const pick = (label, list, value, set) => el('label', { class: 's-field' }, label, el('select', { onchange: e => { set(e.target.value); save(); draw(); } }, list.map(([v, n]) => el('option', { value: v, selected: v === value }, n))));
  function offer(r) {  // A practice before it begins
    const mine = !ours(r.id), f = mine && faith(r.for), set = setOf(r);
    return [el('div', {}, head(title(r)), el('p', { class: 's-kind' }, r.for && !mine ? `${kind(r)}. ${t('On this page')}: ${say(...DATA.kinds.simulation).toLowerCase()}` : kind(r)), r.intention && el('p', { class: 's-lead', lang: mine ? null : EN(r.intention) }, r.intention)),
      f && el('p', { class: 's-hint' }, `${t('Draws on')}: ${name(f)}. ${t('These are your own words and not a practice of that tradition.')}`),
      !mine && el('p', { class: 's-hint', lang: EN(r.here) }, r.here), r.safety && el('p', { class: 's-care', lang: mine ? null : EN(r.safety) }, r.safety),
      mine && r.from && el('p', { class: 's-hint' }, `${t('Where it comes from, in your words')}: ${r.from}`), mine && r.moon && sky(), ...timing(r),
      set && choice(t('Altar'), 'own', [['', t('One set out for this')], ['1', t('Mine, as it is')]], way.own ? '1' : '', v => { way.own = !!v; draw(); }),
      set && !way.own && el('p', { class: 's-hint s-after' }, t('Your own altar is put aside and comes back at the end.')),
      btn(t('Begin'), () => begin(r), { class: 's-act' }),
      el('section', {}, el('h3', {}, t('What happens')), el('ol', { class: 's-prose' }, r.steps.map(s => el('li', { lang: s.title && !mine ? EN(s.title) : null }, s.title || t(s.do ? DO[s.do] : PART[s.part]), s.optional && ` (${t('Optional').toLowerCase()})`))))];
  }
  // An address can open a tradition or one practice: sanctuary.html#practice=judaism, or #practice=still
  const find = id => id === 'meditation' ? { at: 'sit' } : faith(id) ? { at: 'faith', id } : ours(id) ? { at: 'ritual', id } : null;
  return { panel: () => VIEW[view.at](view.id).filter(Boolean), card, tick, sit, timing: () => !!now() && !now().paused && (timed() ? now().left > 0 : !!now().sit && !!step()), find(id) { const v = find(id); if (v) { view = v; mode = 'practice'; } return !!v; }, reset() { view = { at: 'list' }; }, show(i) { view = { at: 'mine', id: i }; }, moved() { if (view.at === 'mine') view = { at: 'list' }; }, rest() { clearInterval(clock); if (now()) now().paused = true; } };
}
