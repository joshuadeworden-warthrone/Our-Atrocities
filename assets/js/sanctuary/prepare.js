// The Ritual Studio's one path: choose a ritual, gather what it asks for, set it on the altar, begin. One main button at a time, and the list under it says where each thing is: still on the shelf, on the tray, or on the altar.
// Nothing is kept for the path itself. The ritual is the one the open tray is for (trays, state.js), and where someone stands on the path is read from where the things are. apothecary.js has the trays, the cabinet and what a ritual asks for.
import { minutes } from './practice.js';
import { t, lang, EN } from './words.js';

const say = (en, es) => lang === 'es' ? es : en, SIMPLE = 'guide:thanks';
const STEPS = [['Choose', 'Elegir'], ['Gather', 'Reunir'], ['Set the altar', 'Poner el altar'], ['Begin', 'Empezar']];

export function path(ui) {
  const { el, btn, icon, app, state, save, draw, toast, ritual, called, DATA } = ui, S = () => state();
  let choosing = false, held = null; const enough = new Set(), folds = new Set();  // held: the thing whose buttons are shown. enough: trays whose owner has gathered what they want, whatever is missing
  const top = () => { const p = app.querySelector('.s-panel'); p.scrollTop = 0; (p.querySelector('.s-view') || p.querySelector('h2'))?.focus({ preventScroll: true }); };
  // What is not needed all the time stays folded, and stays as someone left it while they are here.
  const fold = (key, name, ...kids) => { const d = el('details', { class: 'p-fold', 'data-fold': key }, el('summary', {}, name), el('div', {}, kids.flat())); d.open = folds.has(key); d.addEventListener('toggle', () => d.open ? folds.add(key) : folds.delete(key)); return d; };
  const row = (name, more, go, at = {}) => el('li', {}, el('button', { type: 'button', class: 's-thing-name', onclick: go, ...at }, el('b', {}, name), more && el('span', {}, more)));

  /* ---------- Where someone is on the path ---------- */
  // at: 0 choose, 1 gather, 2 set the altar, 3 begin
  function where() {
    const x = ui.mine(), need = x && ui.needs(x.of); if (!need) return { at: 0 };
    const list = need.list.map(n => { const o = x.things.find(ui.meets(n)), on = o ? ui.onAltar(o.kit) : S().things.find(ui.meets(n)); return { ...n, have: o, on: on || null }; }), rest = ui.waiting(x), missing = list.filter(n => !n.have && !n.on);
    const gather = !enough.has(x.key) && missing.length > 0 && (missing.some(n => n.must) || missing.length === list.length);
    return { at: gather ? 1 : rest.length ? 2 : 3, x, title: need.title, list, rest, missing, more: rest.filter(o => !list.some(n => n.have === o)) };
  }
  const steps = at => el('ol', { class: 'p-path', 'aria-label': say('The way through the studio', 'El camino por el estudio') }, STEPS.map(([en, es], i) => el('li', { class: i < at ? 'is-done' : null, 'aria-current': i === at ? 'step' : null }, el('i', { 'aria-hidden': 'true' }, i < at ? icon('confirm') : i + 1), el('span', {}, say(en, es)))));

  /* ---------- Choosing ---------- */
  const time = r => { const [a, b] = minutes(r.steps, 1); return a === b ? `${a} min` : `${a} ${say('to', 'a')} ${b} min`; };
  const asks = ref => { const l = ui.needs(ref).list.filter(n => n.must).map(n => called(n.o)); return [...new Set(l)].join(', ') || say('Needs nothing', 'No necesita nada'); };
  const ways = list => el('ul', { class: 's-things p-ways' }, list.map(([ref, name]) => row(name, `${time(ritual.plans(ref))}. ${asks(ref)}`, () => choose(ref), { 'data-for': ref })));
  function choose(ref) { choosing = false; held = null; if (!ui.take(ref)) return; enough.delete(ui.mine().key); draw(); top(); }
  function choices(now) {
    const all = ritual.all(), ours = all.filter(([ref]) => ref.startsWith('guide:') && !ritual.faith(ref)), own = all.filter(([ref]) => ref.startsWith('ritual:')), rest = all.filter(([ref]) => ritual.faith(ref)), simple = ritual.plans(SIMPLE), s = S();
    return [steps(0), now && btn([icon('leave'), now.title], () => { choosing = false; draw(); top(); }, { class: 's-link s-back' }),
      el('p', { class: 's-hint' }, say('Choose a ritual. You get its things ready here, and do it at your altar.', 'Elige un ritual. Aquí preparas sus cosas y lo haces en tu altar.')),
      el('button', { type: 'button', class: 'p-simple', 'data-simple': true, onclick: () => ritual.simple(SIMPLE) }, el('img', { src: 'assets/sanctuary/things/taper.webp', alt: '', width: 360, height: 360 }), el('span', {}, el('b', {}, say('Start a simple ritual', 'Empezar un ritual sencillo')), el('small', {}, `${simple.title}, ${time(simple)}. ${say('Everything is set out for you. Your own altar comes back afterwards.', 'Todo se prepara por ti. Tu altar vuelve después.')}`))),
      s.draft && el('section', {}, el('h3', {}, say('Go on where you stopped', 'Sigue donde lo dejaste')), el('ul', { class: 's-things' }, row(s.draft.title || t('Without a name'), say('Your draft of a practice', 'Tu borrador de una práctica'), () => ui.write('edit'), { 'data-go': 'draft' }))),
      own.length > 0 && el('section', {}, el('h3', {}, say('Your own rituals', 'Tus rituales')), ways(own)),
      el('section', {}, el('h3', {}, say('Choose a ritual', 'Elige un ritual')), ways(ours)),
      fold('faiths', say('Rituals from a tradition', 'Rituales de una tradición'), ways(rest)),
      btn(say('Write your own ritual', 'Escribir tu propio ritual'), () => ui.write('fresh'), { class: 's-do', 'data-go': 'fresh' }), el('ul', { class: 's-things' }, row(say('The Apothecary', 'La botica'), say('Herbs, stones, candles and their history', 'Hierbas, piedras, velas y su historia'), ui.browse, { 'data-go': 'apothecary' })), extras()];
  }

  /* ---------- Its things ---------- */
  const pair = (a, b) => `${a}: ${b}`, face = o => el('img', { src: ui.face(o), alt: '', width: 360, height: 360, loading: 'lazy' });
  function thing(key, o, name, state, on, buttons) {
    const open = held === key; return el('li', { class: [on && 'is-ready', open && 'is-open'].filter(Boolean).join(' ') || null, 'data-need': key }, el('button', { type: 'button', class: 'p-thing', 'aria-expanded': String(open), onclick: () => { held = open ? null : key; draw(); } }, face(o), el('b', {}, name), el('span', {}, state), el('i', { 'aria-hidden': 'true' }, on ? icon('confirm') : '')), open && el('div', { class: 's-row' }, buttons.filter(Boolean)));
  }
  function things(w) {
    const about = o => btn(t('About this'), () => ui.tell(o), { class: 's-link', 'aria-label': pair(t('About this'), called(o)) }), off = o => btn(say('Put it back on the shelf', 'Devolverlo al estante'), () => { held = null; ui.drop(o); }, { class: 's-link', 'data-off': true }), back = o => btn(say('Take it off the altar', 'Quitarlo del altar'), () => ui.back(o.kit), { class: 's-link', 'data-back': true });
    return el('ul', { class: 'p-things' }, w.list.map(n => {
      const o = n.have || n.on || n.o, name = called(n.have || n.o), other = n.have?.as && n.have.type !== n.o.type;
      return thing(n.key, o, name, [other && `${say('in place of', 'en lugar de')} ${called(n.o).toLowerCase()}`, n.on ? say('On the altar', 'En el altar') : n.have ? say('Ready on the tray', 'Lista en la bandeja') : n.must ? say('Still on the shelf', 'Todavía en el estante') : say('On the shelf. Optional', 'En el estante. Opcional')].filter(Boolean).join('. '), !!(n.have || n.on), [
        !n.have && !n.on && btn(say('Bring it', 'Traerlo'), () => ui.bring([n]), { class: 's-do', 'data-bring': true, 'aria-label': pair(say('Bring it', 'Traerlo'), called(n.o)) }), n.do && !n.on && btn(say('Use something else', 'Usar otra cosa'), () => ui.swap(n, n.have), { class: 's-link', 'data-swap': true, 'aria-label': pair(say('Use something else', 'Usar otra cosa'), called(n.o)) }),
        n.have && (n.on ? back(n.have) : off(n.have)), about(n.have || n.o)]);
    }), w.more.map(o => thing(o.kit, o, called(o), say('Added by you. On the tray', 'Lo añadiste tú. En la bandeja'), true, [off(o), about(o)])));
  }
  function gather(w) { enough.add(w.x.key); held = null; ui.bring(w.missing); app.querySelector('.p-main')?.focus({ preventScroll: true }); }
  function place(w) { held = null; if (ui.send(w.rest)) ui.turn(); }
  function prepared(w) {
    const { at, list, rest, missing } = w, plan = at === 2 && ui.plan(rest), none = plan && !plan.at.length, go = () => ritual.perform(w.x.of), r = ritual.plans(w.x.of);
    const out = w.x.things.filter(o => ui.onAltar(o.kit));
    const [line, name, press, mark] = at === 1 ? [say('Bring what this ritual asks for to the workbench.', 'Trae a la mesa lo que pide este ritual.'), missing.length === 1 ? pair(say('Bring', 'Traer'), called(missing[0].o)) : say('Gather everything', 'Reunir todo'), () => gather(w), 'gather']
      : at === 2 && !none ? [plan.left.length ? `${say('There is no room on the altar for', 'En el altar no hay sitio para')}: ${plan.left.map(called).join(', ')}. ${say('The rest finds a place.', 'El resto encuentra su lugar.')}` : say('Everything is ready. What already stands on your altar stays where it is.', 'Todo está listo. Lo que ya está en tu altar se queda donde está.'), say('Place everything on the altar', 'Poner todo en el altar'), () => place(w), 'all']
        : [none ? say('There is no room left on your altar. You can begin anyway, or clear a place first.', 'No queda sitio en tu altar. Puedes empezar igualmente o hacer sitio antes.') : out.length ? say('Your altar is set.', 'Tu altar está listo.') : list.some(n => n.on) ? say('Your altar already has what this ritual asks for.', 'Tu altar ya tiene lo que pide este ritual.') : list.length ? say('You can begin.', 'Puedes empezar.') : say('This ritual needs nothing. You can begin.', 'Este ritual no necesita nada. Puedes empezar.'), say('Begin the ritual', 'Empezar el ritual'), go, 'begin'];
    return [steps(at), el('div', { class: 'p-what' }, el('h3', { class: 's-view', tabindex: -1 }, w.title), btn(say('Choose another', 'Elegir otro'), () => { choosing = true; held = null; draw(); top(); }, { class: 's-link', 'data-other': true })),
      el('p', { class: 's-hint p-line', role: 'status' }, line), btn(name, press, { class: 's-act p-main', [`data-${mark}`]: true }),
      (list.length > 0 || w.more.length > 0) && things(w),
      el('div', { class: 's-row p-less' }, mark !== 'begin' && btn(say('Skip to the ritual', 'Pasar al ritual'), go, { class: 's-link', 'data-begin': true }), out.length > 0 && btn(say('Take it all off the altar', 'Quitarlo todo del altar'), () => ui.back(out.map(o => o.kit)), { class: 's-link', 'data-home': true }), btn(say('Add something from the Apothecary', 'Añadir algo de la botica'), ui.browse, { class: 's-link', 'data-go': 'apothecary' })),
      mark !== 'begin' && el('p', { class: 's-hint' }, say('Whatever you leave out is set out when a step needs it, and put away afterwards.', 'Lo que dejes fuera se pone cuando un paso lo necesita y se guarda después.')),
      fold('steps', `${say('What happens', 'Qué pasa')} (${time(r)})`, el('ol', { class: 's-prose' }, r.steps.map(s => el('li', { lang: s.title && w.x.of.startsWith('guide:') ? EN(s.title) : null }, s.title || (s.do ? r.say(s.do) : t(ritual.part(s.part)))))), btn(say('Times, sounds and sources', 'Tiempos, sonidos y fuentes'), () => { ritual.ready(w.x.of); ui.open('practice'); }, { class: 's-link', 'data-more': true })),
      at === 2 && !none && fold('plan', say('See where they go', 'Ver dónde irán'), ui.table(plan)), extras()].filter(Boolean);
  }
  // Everything that can wait. It is the same wherever someone is on the path.
  const extras = () => { const s = S(); return fold('more', say('More in the studio', 'Más en el estudio'), el('ul', { class: 's-things' }, [row(say('Your kits', 'Tus juegos de cosas'), say('Trays you keep to use again', 'Bandejas que guardas para otra vez'), () => ui.kits(), { 'data-go': 'kits' }), row(t('Saved altars'), s.saved.length ? String(s.saved.length) : say('Keep an arrangement to use it again', 'Guarda una composición para usarla otra vez'), () => ui.open('keep'), { 'data-go': 'altars' }),
    row(say('Change or copy a practice', 'Cambiar o copiar una práctica'), '', () => ui.write('list'), { 'data-go': 'practices' }), row(t('Days and moon'), say('A day for it', 'Un día para ella'), () => ui.open('calendar'), { 'data-go': 'days' })])); };

  return { fold, where, choose, unfold: k => folds.add(k),
    panel() { const w = where(); if (!w.at) choosing = false; return (!w.at || choosing ? choices(w.at ? w : null) : prepared(w)).filter(Boolean); },
    // What the workbench in the room shows (circle.js): the ritual on the page, and a ring for each thing that is still on the shelf
    bench() { const w = where(); return w.at ? { title: w.title, rows: w.list.map(n => [called(n.have || n.o), !!(n.have || n.on)]), missing: w.missing.map(n => ({ key: n.key, o: n.o })) } : { title: say('Choose a ritual', 'Elige un ritual'), rows: [], missing: [] }; },
    fetch(key) { const n = where().missing?.find(n => n.key === key); if (n) ui.bring([n]); },
    reset() { choosing = false; held = null; enough.clear(); folds.clear(); },
    esc() { if (held) { held = null; draw(); return true; } if (choosing) { choosing = false; draw(); top(); return true; } return false; } };
}
