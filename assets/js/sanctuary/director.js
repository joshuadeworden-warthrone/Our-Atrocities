// The Ceremony Director. practice.js runs a practice one step at a time. This file adds the whole of it: every step at once with what is done and what is left out, doing them in any order,
// what is still missing on the altar, putting a practice aside for another day, and a closing. It has no steps or state of its own: all of it is the session that practice.js runs.
// Fetched when a practice begins, so the words are here in both languages. Nothing here pushes: no score, no reminder, no step that has to be done.
import { TYPES, MOST_ASIDE, clean, newKey } from './state.js';
import { t, lang, EN } from './words.js';

const say = (en, es) => lang === 'es' ? es : en;
const CALM = ['write', 'name', 'keep', 'moon', 'card', 'show'];  // What has to be seen at the step itself

export function director(ui, run) {
  const { el, btn, iconBtn, app, state, save, draw, toast, relay } = ui, { now, ways, task, aim, title, perform, to, open } = run, S = () => state();
  const at = new URL('../../css/sanctuary-director.css', import.meta.url); at.search = new URL(import.meta.url).search; document.head.append(el('link', { rel: 'stylesheet', href: at.href }));
  const name = (s, i) => { const p = s.ritual.steps[i]; return p.title || (p.do ? task(p.do) : title(p)); }, done = (s, i) => s.did.includes(i) || !!s.seen?.includes(i);
  const head = q => app.querySelector(q)?.focus({ preventScroll: true });

  // What the steps that are left ask for and the altar does not have
  function lacks(s) {
    const have = S().things.map(o => [o.type, o.as && aim(o.as), o.type === 'symbol' && o.of]).flat(), out = new Map();
    for (const i of ways()) { const v = s.ritual.steps[i].do, k = aim(v); if (!k || /^(?:dim|take):/.test(v) || done(s, i) || have.includes(k)) continue; const was = out.get(k); if (!was) out.set(k, { v, free: !!s.ritual.steps[i].optional }); else if (!s.ritual.steps[i].optional) was.free = false; }
    return [...out].map(([k, o]) => ({ k, ...o, name: say(...(TYPES[k] ? ui.DATA.things[k] : ui.DATA.which.symbol[k])) }));
  }
  const tick = (s, i) => { const on = done(s, i); run.undo(i); s.seen = (s.seen || []).filter(n => n !== i); if (!on) s.seen.push(i); save(); draw(); head(`[data-tick="${i}"]`); };

  // Every step of the practice at once
  function all(s) {
    const W = ways(), n = W.filter(i => done(s, i)).length, miss = lacks(s), theirs = !s.own;
    return el('section', { class: 's-now is-all', 'aria-label': t('Practice') },
      s.trial && el('p', { class: 's-trial' }, t('Trying it out. Nothing is kept.')),
      el('header', {}, el('p', {}, `${n} ${t('of')} ${W.length} ${say('done', W.length === 1 ? 'hecho' : 'hechos')}`), iconBtn('pause', t('Pause'), run.pause), iconBtn('close', t('End now'), () => run.stop(false))),
      el('h2', { tabindex: -1 }, s.ritual.title || t('Without a name')),
      el('p', { class: 's-hint' }, say('Do them in any order, and only the ones you want. Press a step to open it.', 'Hazlos en el orden que quieras, y solo los que quieras. Pulsa un paso para abrirlo.')),
      miss.length > 0 && el('div', { class: 'r-miss' }, el('p', {}, el('b', {}, say('Not on the altar yet:', 'Aún no está en el altar:')), ` ${miss.map(m => m.name + (m.free ? ` (${t('Optional').toLowerCase()})` : '')).join(', ')}. `, say('Each is set out when its step is done.', 'Cada cosa se coloca al hacer su paso.')), btn(miss.length > 1 ? say('Set them out now', 'Colocarlas ahora') : say('Set it out now', 'Colocarla ahora'), () => { const had = S().things.length; for (const m of miss) if (!run.fetch(m.v)) break; const k = S().things.length - had; save(); draw(); head('.s-now h2'); if (k) ui.live(`${k} ${say(k === 1 ? 'thing is on the altar' : 'things are on the altar', k === 1 ? 'cosa está en el altar' : 'cosas están en el altar')}`); }, { class: 's-do', 'data-fetch': true })),
      el('ol', { class: 'r-steps' }, W.map(i => { const p = s.ritual.steps[i], on = done(s, i), label = name(s, i), act = p.do && !CALM.includes(p.do.split(':')[0]) && !s.did.includes(i);
        return el('li', { class: on ? 'is-done' : null }, el('button', { type: 'button', class: 'r-tick', 'data-tick': i, 'aria-pressed': String(on), 'aria-label': `${say('Done', 'Hecho')}: ${label}`, onclick: () => tick(s, i) }, ui.icon('confirm')),
          el('button', { type: 'button', class: 'r-step', 'data-step': i, 'aria-current': i === s.at ? 'step' : null, onclick: () => { s.all = false; to(i); } }, el('b', { lang: theirs && p.title ? EN(p.title) : null }, label), (p.optional || p.only) && el('small', {}, [p.only, p.optional && t('Optional')].filter(Boolean).join(', '))),
          act && btn(p.title ? task(p.do) : t('Begin') === 'Begin' ? 'Do it' : 'Hacerlo', () => { perform(p.do, i); head(`[data-step="${i}"]`); }, { class: 's-do', 'data-do': i, 'aria-label': p.title ? null : `${say('Do it', 'Hacerlo')}: ${label}` })); })),
      el('div', { class: 's-steps' }, btn(say('One step at a time', 'Paso a paso'), () => { s.all = false; to(W.find(i => !done(s, i)) ?? W.at(-1) ?? 0); }, { class: 's-link', 'data-one': true }), !s.trial && btn(say('Put it aside', 'Dejarla para luego'), park, { class: 's-link', 'data-park': true }), btn(t('Finish'), () => { s.all = false; to(s.ritual.steps.length); }, { class: 's-act s-next' })));
  }

  // At the end: what was left out, and what may be tidied up. All of it can be passed over.
  function closing(s) {
    const left = ways().filter(i => !done(s, i)), lit = S().things.some(o => o.on && TYPES[o.type].does === 'light'), lent = S().things.filter(o => o.kit), mine = s.before?.things.some(o => o.kit);
    return [left.length > 0 && el('p', { class: 'r-left' }, `${say('You left out', 'No hiciste')}: `, left.map((i, k) => [k ? ', ' : '', btn(name(s, i), () => to(i), { class: 's-link', 'data-left': i })]), '. ', say('That is fine. Press one to go back to it.', 'Está bien así. Pulsa uno para volver a él.')),
      (lit || lent.length > 0 || mine) && el('div', { class: 's-row r-tidy', role: 'group', 'aria-label': say('Tidy up, if you like', 'Recoger, si quieres') }, lit && btn(t('Put out every light'), () => { for (const o of S().things) if (o.on && TYPES[o.type].does === 'light') { o.on = false; ui.change(o); } save(); draw(); head('.s-now h2'); ui.live(t('The lights are out')); }, { class: 's-do', 'data-tidy': 'out' }),
        (lent.length > 0 || mine) && btn(say('Put your tray’s things back on it', 'Devolver las cosas a tu bandeja'), () => { const s0 = S(), was = [s0.things, s.before?.things], away = l => l.filter(o => !o.kit); s0.things = away(s0.things); if (s.before) s.before.things = away(s.before.things); relay(); save(); draw(); head('.s-now h2'); toast(say('They are on your tray again', 'Están otra vez en tu bandeja'), () => { if (S().session !== s) return; [s0.things] = was; if (s.before) s.before.things = was[1]; relay(); save(); draw(); }); }, { class: 's-do', 'data-tidy': 'tray' }))];
  }

  // Put aside: the practice waits with its altar as it is, and the visitor's own altar comes back.
  function park() {
    const s = S(), p = s.session; if (!p) return; if (s.aside.length >= MOST_ASIDE) return toast(say(`${MOST_ASIDE} practices are waiting already. Go on with one or let it go first.`, `Ya hay ${MOST_ASIDE} prácticas esperando. Sigue con una o quítala primero.`));
    const key = newKey(), { before, ...rest } = p, d = new Date();
    s.aside.unshift(clean({ things: [], aside: [{ key, when: [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'), session: rest, ...(before && { altar: { cloth: s.cloth, surface: s.surface, things: s.things.map(({ kit, ...o }) => o) } }) }] }).aside[0]);
    if (p.home) ui.room(p.home); s.session = null; if (before) { s.cloth = before.cloth; s.things = before.things; relay(); } run.rested(); toast(`“${p.ritual.title || t('Without a name')}” ${say('waits for you under Practice', 'te espera en Práctica')}`, () => resume(key), say('Go on', 'Seguir'));
  }
  function resume(key) {
    const s = S(), i = s.aside.findIndex(a => a.key === key); if (i < 0 || s.session) return; const [a] = s.aside.splice(i, 1), altar = a.altar;
    s.session = { ...a.session, paused: false, before: altar ? { cloth: s.cloth, things: s.things.map(o => ({ ...o })) } : null }; if (a.session.home) s.session.home = { place: s.place, weather: s.weather, hour: s.hour, light: s.light, sound: s.sound };
    if (altar) { s.cloth = altar.cloth; s.things = altar.things; } toast(''); open();
  }
  const rows = () => S().aside.map(a => { const W = a.session.ritual, n = a.session.did.length + (a.session.seen?.length || 0), called = W.title || t('Without a name'); return el('li', { class: 'r-aside' }, el('button', { type: 'button', class: 's-thing-name', 'data-aside': a.key, onclick: () => resume(a.key) }, el('b', {}, called), el('span', {}, `${n} ${t('of')} ${W.steps.length} ${say('done', 'hechos')}${a.when ? `, ${new Date(a.when + 'T12:00').toLocaleDateString(lang, { day: 'numeric', month: 'long' })}` : ''}`)),
    btn(t('Delete'), () => { const l = S().aside, i = l.indexOf(a); if (i < 0) return; l.splice(i, 1); save(); draw(); toast(`“${called}” ${t('deleted')}`, () => { S().aside.splice(i, 0, a); save(); draw(); }); }, { class: 's-link', 'aria-label': `${t('Delete')} ${called}` })); });
  return { all, closing, park, resume, rows };
}
