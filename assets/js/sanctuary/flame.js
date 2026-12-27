// The Eternal Flame: light a candle for someone in the archive or someone only you know, read who they were, keep silence, and see the days when others remember.
// hall.js draws the hall. Everything here also works as a list, without 3D. Nothing is counted, and nothing leaves the browser.
import { candle, MOST_CANDLES } from './state.js';
import { t, lang, EN, local } from './words.js';

const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); };
export function dayOf(on, from = new Date()) {  // The next time a day comes round, today included, by the visitor's own calendar. '11-sat4' is the fourth Saturday of November.
  const at = y => { const m = +on.slice(0, 2) - 1, n = /sat(\d)$/.exec(on); return n ? new Date(y, m, 1 + (13 - new Date(y, m, 1).getDay()) % 7 + (n[1] - 1) * 7) : new Date(y, m, +on.slice(3)); };
  const start = new Date(from.getFullYear(), from.getMonth(), from.getDate()), here = at(start.getFullYear()); return here < start ? at(start.getFullYear() + 1) : here;
}
const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function flame(ui) {
  const { el, btn, icon, iconBtn, choice, DATA, app, state, save, toast, draw, say, live, still } = ui, S = () => state();
  let here = false, D = null, wait = null, bad = false, view = { at: 'start' }, kind = 'person', find = '', words = '', held = null, way = { min: 1, names: true, bell: false }, quiet = null, rite = null, clock = null, last = 0;
  const room = () => ui.room(), all = () => S().candles, date = (d, more = { dateStyle: 'medium' }) => (typeof d === 'string' ? new Date(d + 'T12:00') : d).toLocaleDateString(lang, more);
  const load = () => wait ??= fetch(DATA.flame).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => { D = local(d); bad = false; paint(true); draw(); }).catch(() => { bad = true; wait = null; draw(); });
  const go = (at, id) => { view = { at, id }; words = ''; draw(); const p = app.querySelector('.s-panel'); p.scrollTop = 0; p.querySelector('.s-view')?.focus({ preventScroll: true }); };
  const back = (label = 'Everyone', at = 'start') => btn([icon('leave'), t(label)], () => go(at), { class: 's-link s-back' }), head = text => el('h3', { class: 's-view', tabindex: -1 }, text);
  const row = (label, small, onclick) => el('li', {}, el('button', { type: 'button', class: 's-thing-name', onclick }, el('b', {}, label), el('span', {}, small)));
  const who = { person: id => D?.people.find(p => p.id === id), event: id => D?.events.find(e => e.id === id), people: id => D?.peoples.find(p => p.id === id) };
  const nameOf = c => (c.kind === 'lost' ? t('Everyone whose name is lost') : who[c.kind]?.(c.of)?.name) || c.name || t('Someone you remember');
  const forWhom = c => c.kind === 'event' ? `${t('Those who suffered in')}: ${nameOf(c)}` : nameOf(c);
  function paint(now) { room()?.setMemory(D ? lights : [], all().map(c => ({ id: c.id, at: c.at })), now); room()?.regard(held); }
  let lights = []; const wall = () => { lights = [...D.people.map(p => 'person:' + p.id), ...D.peoples.map(p => 'people:' + p.id)]; };

  /* ---------- Candles ---------- */
  function make(c) { const made = candle(all(), { ...c, when: today() }); if (!made) toast(t('The steps are full. Put a candle out to make room.')); else { all().push(made); words = ''; } return made; }
  function light(c) {
    const made = make(c); if (!made) return; held = made.id; view = { at: 'start' }; save(); paint(); room()?.regard(made.id, true); live(`${t('A candle is burning for')} ${nameOf(made)}`);
    if (S().flat) { view = { at: 'start' }; ui.show('candles'); } else ui.close(); draw(); (app.querySelector('.s-card:not([hidden]) h2') || app.querySelector('.s-things .is-on button'))?.focus({ preventScroll: true });
  }
  function out(c) { const i = all().indexOf(c); if (i < 0) return; all().splice(i, 1); held = null; save(); paint(); draw(); toast(t('The candle is out'), () => { if (all().length >= MOST_CANDLES || all().some(x => x.at === c.at)) return; all().splice(i, 0, c); save(); paint(true); draw(); }); }
  const note = (value, input) => el('label', { class: 's-field' }, t('A few words, if you like'), el('textarea', { rows: 3, maxlength: 600, value, oninput: e => input(e.target.value) }), el('small', {}, t('Only you can see this. It is saved in this browser.')));
  const offer = (label, c) => [note(words, v => { words = v; }), btn(label, () => light({ ...c, text: words }), { class: 's-act s-light' })];
  const read = c => c.kind === 'person' || c.kind === 'event' || c.kind === 'people' ? btn(t(c.kind === 'event' ? 'What happened' : c.kind === 'people' ? 'Who they were' : 'Read their story'), () => { held = null; ui.show('remember'); go(c.kind, c.of); }, { class: 's-link' }) : null;
  const tend = c => [note(c.text, v => { c.text = v; save(); }), el('div', { class: 's-row' }, read(c), btn(t('Put out'), () => out(c), { class: 's-link' }))];

  /* ---------- Who the candle is for ---------- */
  const failed = () => [el('p', { class: 's-warn' }, t('The names did not load. Check your connection and try again.')), btn(t('Try again'), () => { bad = false; load(); draw(); }, { class: 's-act' })];
  const cited = s => el('p', { lang: EN(s) }, s), more = (url, label) => el('p', { class: 's-prose' }, el('a', { href: url, target: '_blank' }, label));
  const review = x => x.review && el('p', { class: 's-hint' }, t('This page is still being checked against its sources.'));
  const keep = (k, id) => el('div', { class: 's-stack' }, btn(t('Keep a remembrance, step by step'), () => observe(k, id)));
  // What the archive holds next to an event: records it names as related, a chapter of Belief & Power, the history of the country.
  const around = e => (e.related || e.belief || e.history) && el('details', { class: 's-old' }, el('summary', {}, t('Read further in the archive')),
    e.related && el('ul', { class: 's-things' }, e.related.map(([id, name]) => who.event(id) ? row(name, who.event(id).years, () => go('event', id)) : el('li', { class: 's-prose' }, el('a', { href: `events/${id}.html`, target: '_blank' }, name)))),
    [...(e.belief || []), ...(e.history || [])].map(([url, name]) => more(url, name)));
  const VIEW = {
    start: () => {
      const near = D.days.map(d => ({ ...d, next: dayOf(d.on) })).sort((a, b) => a.next - b.next)[0], soon = (near.next - new Date(today() + 'T00:00')) / 864e5;
      const list = () => { const f = plain(find.trim()), hit = kind === 'person' ? D.people : D.events, got = f ? hit.filter(x => f.split(/\s+/).every(w => plain(`${x.name} ${x.years} ${x.place || ''}`).includes(w))) : hit; return el('ul', { class: 's-things s-found' }, got.length ? got.map(x => row(x.name, x.years, () => go(kind, x.id))) : el('li', { class: 's-hint' }, t('Nobody here by that name. You can light a candle for someone of your own.'))); };
      return [
        el('p', { class: 's-lead' }, t('Who is your candle for?')),
        soon < 8 && el('div', { class: 's-soon' }, el('p', {}, el('b', {}, soon < .5 ? t('Today') : date(near.next, { weekday: 'long', month: 'long', day: 'numeric' })), say(near.name, near.es)), btn(t('Remember with others'), () => near.event ? go('event', near.event) : go('lost'), { class: 's-link' }), btn(t('Keep it here, step by step'), () => observe(near.event ? 'event' : 'lost', near.event, near), { class: 's-link' })),
        choice(t('A candle for'), 'for', [['person', t('A person')], ['event', t('An event')], ['people', t('A people or a place')]], kind, v => { kind = v; find = ''; draw(); }, 's-for'),
        el('div', { class: 's-row s-else' }, btn(t('The unnamed'), () => go('lost'), { class: 's-link' }), btn(t('Someone of your own'), () => go('own'), { class: 's-link' })),
        kind === 'people' ? el('ul', { class: 's-things' }, D.peoples.map(p => row(p.name, p.place, () => go('people', p.id)))) : el('div', {}, el('label', { class: 's-field' }, t(kind === 'person' ? 'Find a name' : 'Find an event'), el('input', { type: 'text', inputmode: 'search', value: find, autocomplete: 'off', oninput: e => { find = e.target.value; app.querySelector('.s-found').replaceWith(list()); } })), list()),
        el('p', { class: 's-hint' }, t(kind === 'event' ? 'Events in this archive in which people suffered or died, in alphabetical order.' : 'People who have died and whose story is told on this site, in alphabetical order. Nobody is ranked.'))];
    },
    person: id => { const p = who.person(id); if (!p) return VIEW.start(); return [back(), el('div', { class: p.face ? 's-who' : '' }, p.face && el('img', { src: p.face.src, alt: p.face.alt }), el('div', {}, head(p.name), el('p', { class: 's-kind' }, p.years), el('p', { class: 's-lead', lang: EN(p.line) }, p.line))),
      el('details', { class: 's-old' }, el('summary', {}, t('What happened to them')), el('div', { class: 's-prose' }, p.warn && el('p', { class: 's-hint' }, t('This story describes violence and loss.')), p.story.map(cited))),
      review(p), more(`people/${p.page || p.id}.html`, t('Their full story, with every source')), who.event(p.event) && el('ul', { class: 's-things' }, row(who.event(p.event).name, t('What happened around them'), () => go('event', p.event))), ...offer(`${t('Light a candle for')} ${p.name}`, { kind: 'person', of: p.id, name: p.name }), keep('person', p.id), p.face && el('p', { class: 's-hint' }, `${t('Photo')}: `, el('a', { href: p.face.link, target: '_blank', rel: 'noopener' }, p.face.credit), p.face.license && `, ${p.face.license}`)]; },
    event: id => { const e = who.event(id); if (!e) return VIEW.start(); const folk = D.people.filter(p => p.event === id), day = D.days.find(d => d.event === id); return [back(), el('div', {}, head(e.name), el('p', { class: 's-kind' }, [e.years, e.place].filter(Boolean).join(', '))),
      el('details', { class: 's-old' }, el('summary', {}, t('What happened')), el('div', { class: 's-prose' }, e.text.map(cited))), review(e), more(`events/${e.id}.html`, t('The full record, with every source')),
      folk.length ? el('section', {}, el('h3', {}, t('Some of the people')), el('ul', { class: 's-things' }, folk.map(p => row(p.name, p.years, () => go('person', p.id))))) : null, around(e), day && el('p', { class: 's-hint' }, `${t('Remembered on')} ${date(dayOf(day.on), { month: 'long', day: 'numeric' })}. `, el('a', { href: day.source[2], target: '_blank', rel: 'noopener' }, day.source[0])),
      ...offer(t('Light a candle for those who suffered'), { kind: 'event', of: e.id, name: e.name }), keep('event', e.id)]; },
    people: id => { const p = who.people(id); if (!p) return VIEW.start(); return [back(), el('div', {}, head(p.name), el('p', { class: 's-kind' }, p.place)), el('div', { class: 's-prose' }, cited(p.text)), more(`events/${p.event}.html`, t('The full record, with every source')), ...offer(`${t('Light a candle for')} ${p.name}`, { kind: 'people', of: p.id, name: p.name })]; },
    lost: () => [back(), head(t('Everyone whose name is lost')), el('p', { class: 's-lead' }, t('Most of the people who suffered in the events on this site left no name in any record we have. Someone knew each of them.')), ...offer(t('Light a candle for them'), { kind: 'lost' }), keep('lost')],
    own: () => { let name = ''; return [back(), head(t('Someone of your own')), el('p', { class: 's-hint' }, t('For someone you knew, or someone you carry with you. The name stays in this browser and is not added to the archive.')), el('label', { class: 's-field' }, t('A name, or a few words'), el('input', { type: 'text', maxlength: 120, autocomplete: 'off', oninput: e => { name = e.target.value; } })), note(words, v => { words = v; }), btn(t('Light a candle for them'), () => light({ kind: 'own', name: name.trim(), text: words }), { class: 's-act s-light' })]; }
  };

  const PANELS = {
    remember: ['Remember', () => D ? VIEW[view.at](view.id) : bad ? failed() : [el('p', { class: 's-hint' }, t('Opening the names'))]],
    candles: ['Your candles', () => [
      all().length ? el('ul', { class: 's-things' }, [...all()].reverse().map(c => el('li', { class: c.id === held ? 'is-on' : '' }, el('button', { type: 'button', class: 's-thing-name', 'aria-expanded': String(c.id === held), onclick: () => { held = c.id === held ? null : c.id; room()?.regard(held); draw(); } }, el('b', {}, forWhom(c)), el('span', {}, c.when && date(c.when))), c.id === held && el('div', { class: 's-controls' }, tend(c))))) : [el('p', { class: 's-lead' }, t('You have not lit one yet.')), btn(t('Light a candle'), () => ui.show('remember'), { class: 's-act' })],
      el('p', { class: 's-kind' }, say(...DATA.kinds.simulation)), el('p', { class: 's-hint' }, t('A candle here is a drawing on your own screen. No real flame is lit, nobody else sees it, and we do not know about it. It burns until you put it out or clear your browser data. A copy goes into the file you can save under Journal, at your altar.'))]],
    silence: ['Silence', () => [
      el('p', { class: 's-lead' }, t('The hall grows darker and everything else steps back. You can stop at any moment.')),
      choice(t('How long'), 'silence', [1, 3, 5, 10, 0].map(n => [String(n), n ? `${n} min` : t('No timer')]), String(way.min), v => { way.min = +v; draw(); }),
      el('div', {}, el('label', { class: 's-tick' }, el('input', { type: 'checkbox', checked: way.names, onchange: e => { way.names = e.target.checked; } }), t('Show the names, one at a time')), el('label', { class: 's-tick' }, el('input', { type: 'checkbox', checked: way.bell, onchange: e => { way.bell = e.target.checked; } }), t('Ring a bell when the time is up'))),
      btn(t('Begin the silence'), begin, { class: 's-act' }), el('p', { class: 's-hint' }, t('The names are the people and communities on the Remembrance Wall. They come in alphabetical order, starting from a place picked by chance, and each stays equally long.'))]],
    days: ['Days', () => D ? [el('p', { class: 's-hint' }, t('Days on which people somewhere remember together, starting from today by your device’s calendar. Many are still missing.')), el('ul', { class: 's-notes s-days' }, D.days.map(d => ({ ...d, next: dayOf(d.on) })).sort((a, b) => a.next - b.next).map(d => el('li', {}, el('span', {}, date(d.next, { dateStyle: 'full' }) + (+d.next === +new Date(today() + 'T00:00') ? `, ${t('today')}` : '')), el('b', {}, say(d.name, d.es)), el('p', { lang: EN(d.text) }, d.text), el('div', { class: 's-row' }, btn(t('Light a candle'), () => { ui.show('remember'); d.event ? go('event', d.event) : go('lost'); }, { class: 's-link', 'aria-label': `${t('Light a candle')}: ${say(d.name, d.es)}` }), btn(t('Keep this day here'), () => observe(d.event ? 'event' : 'lost', d.event, d), { class: 's-link', 'aria-label': `${t('Keep this day here')}: ${say(d.name, d.es)}` }), el('a', { class: 's-from', href: d.source[2], target: '_blank', rel: 'noopener', 'aria-label': `${t('Source')}: ${d.source[1]}, ${d.source[0]}` }, d.source[1])))))] : bad ? failed() : [el('p', { class: 's-hint' }, t('Opening the names'))]]
  };

  /* ---------- Silence ---------- */
  const names = () => rite ? namesFor() : D ? [...D.people.map(p => [p.name, p.years]), ...D.peoples.map(p => [p.name, p.place])] : [];
  const dim = on => { room()?.regard(null); room()?.setLight(S().light * (on ? .3 : 1)); if (on) room()?.aim({ turn: 0, up: 1.4, far: 5.2 }); };
  function begin() { const n = names(); quiet = { left: way.min * 60, timed: way.min > 0, over: false, i: n.length ? Math.floor(Math.random() * n.length) : 0, shown: 0 }; held = null; ui.close(); dim(true); draw(); tick(); app.querySelector('.s-now h2')?.focus({ preventScroll: true }); }
  function end() { clearInterval(clock); if (!quiet && !rite) return; quiet = rite = null; words = ''; dim(false); draw(); ui.home(); }
  function tick() { clearInterval(clock); last = performance.now(); clock = setInterval(() => {
    if (!quiet) return clearInterval(clock); const at = performance.now(), dt = ui.reading() ? 0 : (at - last) / 1000; last = at; quiet.shown += dt;
    if (way.names && !quiet.over && quiet.shown >= 8) { quiet.shown = 0; quiet.i = (quiet.i + 1) % (names().length || 1); const b = app.querySelector('.s-called'); if (b) b.replaceWith(called()); }
    if (quiet.timed && !quiet.over) { quiet.left = Math.max(0, quiet.left - dt); if (!quiet.left) { quiet.over = true; if (way.bell) ui.bell(); draw(); live(t('The time is up. Stay as long as you like.')); } }
  }, 500); }
  const called = () => { const n = names()[quiet.i]; return el('div', { class: 's-called', 'aria-live': 'polite' }, n && [el('b', {}, n[0]), el('span', {}, n[1])]); };

  /* ---------- A remembrance, step by step ---------- */
  // Four steps that anyone can pass over or leave: who or what it is for, silence, a candle, and where to read on. It is for one person, one event
  // or everyone whose name is lost, and it can stand on a day that people keep together. Only a candle that is lit is saved.
  const STEPS = ['read', 'silence', 'candle', 'on'];
  const subject = () => rite.kind === 'lost' ? { name: t('Everyone whose name is lost'), years: '', text: [t('Most of the people who suffered in the events on this site left no name in any record we have. Someone knew each of them.')] } : who[rite.kind](rite.id);
  function namesFor() {  // Only names that belong to this remembrance are shown in its silence.
    const s = subject(); if (rite.kind !== 'event') return [[s.name, s.years || s.place || '']];
    const own = [...D.people.filter(p => p.event === rite.id).map(p => [p.name, p.years]), ...D.peoples.filter(p => p.event === rite.id).map(p => [p.name, p.place])]; return own.length ? own : [[s.name, s.years]];
  }
  function observe(k, id, day) { if (k !== 'lost' && !who[k]?.(id)) return; rite = { kind: k, id, at: 0, day: day || (k === 'event' && D.days.find(d => d.event === id)) || null }; held = null; ui.close(); dim(true); step(0); }
  function step(n) { clearInterval(clock); quiet = null; rite.at = n; if (STEPS[n] === 'silence') { quiet = { left: way.min * 60, timed: way.min > 0, over: false, i: 0, shown: 0 }; tick(); } draw(); app.querySelector('.s-now h2')?.focus({ preventScroll: true }); }
  function riteCard() {
    const s = subject(), at = STEPS[rite.at], d = rite.day, next = (label, f = () => step(rite.at + 1), cls = 's-act s-next') => btn(t(label), f, { class: cls }), page = rite.kind === 'person' ? `people/${s.page || s.id}.html` : rite.kind === 'event' ? `events/${s.id}.html` : rite.kind === 'people' ? `events/${s.event}.html` : '';
    const text = [].concat(rite.kind === 'person' ? s.story[0] : s.text).slice(0, 1), rest = rite.kind === 'event' && s;
    return el('section', { class: 's-now s-rite', 'aria-label': t('A remembrance') },
      el('header', {}, el('p', {}, el('span', { class: 's-which' }, `${t('A remembrance')}, `), `${rite.at + 1} ${t('of')} ${STEPS.length}`), iconBtn('close', t('End now'), end)),
      ...(at === 'read' ? [el('h2', { tabindex: -1 }, s.name), d && dayOf(d.on) && el('p', { class: 's-hint' }, `${say(d.name, d.es)}: ${date(dayOf(d.on), { month: 'long', day: 'numeric' })}. ${d.text} `, el('a', { href: d.source[2], target: '_blank', rel: 'noopener' }, d.source[1])),
          s.warn && el('p', { class: 's-hint' }, t('This story describes violence and loss.')), ...text.map(x => el('p', { class: 's-say', lang: rite.kind === 'lost' ? null : EN(x) }, x)), review(s), el('p', { class: 's-hint' }, t('Nothing is expected of you. Pass over any part, or stop when you like.'))]
        : at === 'silence' ? [el('h2', { tabindex: -1, class: quiet?.over ? '' : 's-live' }, t(quiet?.over ? 'The time is up' : 'Silence')), quiet?.over ? el('p', { class: 's-hint' }, t('Stay as long as you like.')) : called(), quiet && !quiet.over && choice(t('How long'), 'rite', [1, 3, 5, 0].map(n => [String(n), n ? `${n} min` : t('No timer')]), String(way.min), v => { way.min = +v; step(rite.at); })]
        : at === 'candle' ? [el('h2', { tabindex: -1 }, t('Light a candle')), el('p', { class: 's-hint' }, t('It is a drawing on your own screen. No real flame is lit, and nobody else sees it.')), note(words, v => { words = v; })]
        : [el('h2', { tabindex: -1 }, t('That is the end')), el('p', { class: 's-say' }, t('Remembering can go on as reading. These records say what is known, and how it is known.')), page && more(page, t(rite.kind === 'person' ? 'Their full story, with every source' : 'The full record, with every source')), ...(rest ? [...(rest.belief || []), ...(rest.history || [])].map(([u, n]) => more(u, n)) : []), !page && more('remembrance.html', t('The Remembrance Wall'))]),
      el('div', { class: 's-steps' }, rite.at > 0 && btn(t('Back'), () => step(rite.at - 1), { class: 's-link' }),
        at === 'candle' ? [next('Go on without one', undefined, 's-link'), next('Light a candle', () => { const made = make({ kind: rite.kind, of: rite.id, name: rite.kind === 'lost' ? '' : s.name, text: words }); if (!made) return; save(); paint(); live(`${t('A candle is burning for')} ${nameOf(made)}`); step(rite.at + 1); })] : at === 'on' ? next('Go back to the hall', end) : next(at === 'silence' && !quiet?.over ? 'Next, or skip' : 'Next')));
  }
  function card() { if (!here || !ui.inside()) return null; if (rite) return riteCard(); if (!quiet) return null; return el('section', { class: 's-now s-hush', 'aria-label': t('Silence') }, el('h2', { tabindex: -1, class: quiet.over || !way.names ? '' : 's-live' }, t(quiet.over ? 'The time is up' : 'Silence')), quiet.over ? el('p', { class: 's-hint' }, t('Stay as long as you like.')) : way.names && called(), btn(t(quiet.over ? 'Go back to the hall' : 'End the silence'), end, { class: quiet.over ? 's-act' : 's-link' })); }

  return {
    PANELS, card, on: () => here, busy: () => !!(quiet || rite), timing: () => !!quiet?.timed && !quiet.over, end, observe,
    enter(what) { here = true; held = null; view = { at: 'start' }; if (D) wall(); load().then?.(() => { if (D) { wall(); paint(true); const [k, id] = (what || '').split(':'); if (who[k]?.(id)) { ui.show('remember'); go(k, id); } } }); paint(true); },
    leave() { clearInterval(clock); if (quiet || rite) dim(false); quiet = rite = null; here = false; held = null; }, paint,
    // One light was touched: the visitor's own candle, or a lamp on the wall
    touch(id) { if (!id) { held = null; room()?.regard(null); return draw(); } if (id.includes(':')) { held = null; const [k, of] = id.split(':'); room()?.regard(id); ui.show('remember'); return go(k, of); } held = id; room()?.regard(id); ui.close(); draw(); },
    held() { const c = held && all().find(c => c.id === held); return c && [el('header', {}, el('h2', { tabindex: -1 }, nameOf(c)), el('span', {}, c.when && date(c.when)), iconBtn('close', t('Close'), () => { held = null; room()?.regard(null); draw(); ui.home(); })), ...tend(c)]; },
    drop() { if (!held) return false; held = null; room()?.regard(null); draw(); return true; }
  };
}
