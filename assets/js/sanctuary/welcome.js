// The guided first altar: one question, a few ready-made altars, and three short steps. It opens by itself only for someone who has nothing saved here, and later from the Altar panel.
// Every part can be passed over, and one press ends it. An altar that someone has already made is put aside as a saved altar first, and comes back when they stop.
// The file is fetched only when it is needed, so its words are here in both languages and not in spanish.js.
import { TYPES, FIRST, MOST, MOST_SAVED, clean, freeSpot, plain } from './state.js';
import { t, lang } from './words.js';

const say = (en, es) => lang === 'es' ? es : en;
// Our own arrangements, which follow no tradition. offer: what the first step suggests. Every flame starts unlit, because lighting one is the second step.
export const READY = {
  remembrance: { name: ['To remember', 'Para recordar'], cloth: 'ivory', offer: ['name', 'stone', 'book'], things: [{ type: 'pillar', x: 0, z: -.16 }, { type: 'flowers', x: -.34, z: -.18, color: 'white' }, { type: 'flowers', x: .34, z: -.18, color: 'white' }] },
  quiet: { name: ['A quiet corner', 'Un rincón tranquilo'], cloth: 'blue', offer: ['stone', 'bell', 'incense'], things: [{ type: 'lamp', x: -.26, z: -.14 }, { type: 'bowl', x: .12, z: -.12, on: true }] },
  thanks: { name: ['Giving thanks', 'Dar las gracias'], cloth: 'green', offer: ['note', 'seeds', 'chalice'], things: [{ type: 'taper', x: -.42, z: -.18 }, { type: 'taper', x: .42, z: -.18 }, { type: 'plate', x: 0, z: -.08, holds: 'fruit' }, { type: 'flowers', x: -.64, z: -.14, color: 'gold' }] },
  candle: { name: ['One candle', 'Una sola vela'], cloth: 'none', offer: ['flowers', 'stone', 'note'], things: [{ type: 'pillar', x: 0, z: -.1 }] },
  full: { name: ['A full altar', 'Un altar completo'], cloth: FIRST.cloth, offer: ['crystal', 'beads', 'note'], things: FIRST.things.map(o => TYPES[o.type].does === 'light' ? { ...o, on: false } : o) },
  empty: { name: ['An empty altar', 'Un altar vacío'], cloth: 'red', offer: ['pillar', 'flowers', 'bowl'], things: [] }
};
const REASONS = [['remembrance', 'name', 'Remember someone', 'Recordar a alguien'], ['quiet', 'lamp', 'A quiet moment', 'Un momento de calma'], ['thanks', 'plate', 'Give thanks', 'Dar las gracias'], ['learn', 'book', 'Learn about the objects', 'Conocer los objetos']];
const TOLD = ['lamp', 'incense', 'bowl', 'bell', 'flowers', 'stone'];  // Whose history the answer "learn" offers first
const SPOT = [{ x: -.2, z: .16 }, { x: .2, z: .16 }, { x: .5, z: .12 }], QUIET = 60;
const bare = a => plain({ cloth: a.cloth, surface: a.surface || 'own', things: a.things.map(({ id, on, made, ...o }) => o) });
const ALTAR = k => { const c = clean({ cloth: READY[k].cloth, things: READY[k].things }); return { cloth: c.cloth, surface: c.surface, things: c.things }; };
const OURS = new Set([bare(clean(null)), ...Object.keys(READY).map(k => bare(ALTAR(k)))]);  // Nothing is lost when one of these is replaced

export function welcome(ui) {
  const { el, btn, iconBtn, choice, app, save, toast, draw, relay, change, called, about, learn, use } = ui, S = ui.state;
  let at = null, kind = 'candle', was = null, theirs = false, laid = [], left = QUIET, clock = null, last = 0;
  const on = () => at !== null, find = id => S().things.find(o => o.id === id), flames = () => S().things.filter(o => TYPES[o.type].does === 'light' && o.type !== 'incense');
  const picture = type => el('img', { src: `assets/sanctuary/things/${type}.webp`, alt: '', width: 360, height: 360 }), name = type => called({ type });
  const heading = () => app.querySelector('.s-now h2')?.focus({ preventScroll: true });
  function to(step) { at = step; if (step === 'sit') left = QUIET; tick(); draw(); heading(); }

  /* ---------- The altar, and the one that was there ---------- */
  function set(k) {  // Lay out a ready-made altar. What someone set down in the first step comes along.
    if (theirs && !was) {  // Kept on the list of saved altars too, so that it is safe even if this page closes now
      if (S().saved.length >= MOST_SAVED) { toast(t('You can keep 40 altars. Delete one first.')); return false; }
      const now = new Date(), when = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, '0')).join('-');
      const copy = clean({ things: [], saved: [{ name: say('My altar before the guide', 'Mi altar antes de la guía'), when, place: S().place, cloth: S().cloth, surface: S().surface, things: S().things }] }).saved[0];
      was = { cloth: S().cloth, surface: S().surface, things: S().things, copy }; S().saved.unshift(copy);
    }
    kind = k; const mine = laid.map(find).filter(Boolean); Object.assign(S(), ALTAR(k)); laid = [];
    for (const o of mine) { const spot = freeSpot(S().things, o.type, o); if (spot) { Object.assign(o, spot); S().things.push(o); laid.push(o.id); } }
    relay(); return true;
  }
  function stop(keep) {  // Without keep, an altar that was put aside comes back.
    const old = was; at = was = null; laid = []; tick();
    if (old && !keep) { const i = S().saved.findIndex(a => plain(a) === plain(old.copy)); if (i >= 0) S().saved.splice(i, 1); Object.assign(S(), { cloth: old.cloth, surface: old.surface, things: old.things }); relay(); }
    save(); return !!old && !keep;
  }
  function end(keep) { const back = stop(keep); draw(); toast(back ? t('Your own altar is back.') : t('Drag to look around. Tap a thing on the altar to use it.')); ui.home(); }
  const away = (panel, keep) => { stop(keep); draw(); ui.open(panel); };

  /* ---------- The steps ---------- */
  function lay(type, i) {  // Set one of the suggested things down, or take it away again
    const old = laid.map(find).find(o => o?.type === type); if (old) { S().things.splice(S().things.indexOf(old), 1); laid.splice(laid.indexOf(old.id), 1); ui.lift(old.id); }
    else { const spot = S().things.length < MOST && freeSpot(S().things, type, SPOT[i]); if (!spot) return toast(t('The altar is full. Remove something first.')); const o = clean({ things: [{ type, ...spot }] }).things[0]; laid.push(o.id); ui.add(o); }
    save(); draw(); app.querySelector(`.s-now [data-lay="${type}"]`)?.focus({ preventScroll: true }); ui.live(`${name(type)} ${t(old ? 'removed' : 'added')}`);
  }
  function light(all) {
    let list = flames().filter(o => !o.on); if (!list.length && !flames().length) { const spot = freeSpot(S().things, 'pillar', { x: 0, z: -.1 }); if (!spot) return; const o = clean({ things: [{ type: 'pillar', ...spot }] }).things[0]; laid.push(o.id); ui.add(o); list = [o]; }
    for (const o of all ? list : list.slice(0, 1)) { o.on = true; change(o); } app.querySelector('.s-now .s-next')?.focus({ preventScroll: true }); ui.live(t('It is lit'));
  }
  const time = n => `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, '0')}`;
  function tick() {  // The minute runs by the real time that passes, and waits while someone reads.
    clearInterval(clock); if (at !== 'sit') return; last = performance.now();
    clock = setInterval(() => { const now = performance.now(); if (!ui.reading()) left = Math.max(0, left - (now - last) / 1000); last = now; const c = app.querySelector('.s-now .s-clock'); if (c) c.textContent = time(Math.ceil(left)); if (!left) { clearInterval(clock); draw(); ui.live(t('The time is up. Stay as long as you like.')); } }, 1000);
  }

  const things = () => { const n = new Map(); for (const o of S().things) n.set(called(o), (n.get(called(o)) || 0) + 1); return [...n].map(([k, v]) => v > 1 ? `${k.toLowerCase()} (${v})` : k.toLowerCase()); }, offer = () => READY[kind].offer;
  const top = n => el('header', {}, el('p', {}, n ? `${n} ${t('of')} 3` : ''), btn(was ? say('Stop, and bring my altar back', 'Parar y recuperar mi altar') : say('Skip this', 'Saltar esto'), () => end(false), { class: 's-link' }));
  const steps = (back, next, label) => el('div', { class: 's-steps' }, back && btn(t('Back'), () => to(back), { class: 's-link' }), btn(label || t('Next'), () => next === 'end' ? to('end') : to(next), { class: 's-act s-next' }));
  const VIEW = {
    ask: () => [el('h2', { tabindex: -1 }, say('What brings you here?', '¿Qué te trae aquí?')), el('p', { class: 's-hint' }, say('Your answer only chooses an altar to start from. It is not saved or sent.', 'Tu respuesta solo elige un altar para empezar. No se guarda ni se envía.')),
      el('ul', { class: 'w-ways' }, REASONS.map(([k, pic, en, es]) => el('li', {}, btn([picture(pic), el('b', {}, say(en, es))], () => { if (k === 'learn') to('learn'); else if (set(k)) to('altar'); }, { 'data-why': k })))),
      el('div', { class: 's-steps' }, btn(say('Show me around', 'Muéstrame el lugar'), () => { stop(false); draw(); ui.tour(); }), btn(say('Just look around', 'Solo mirar'), () => end(false)))],
    learn: () => [top(), el('h2', { tabindex: -1 }, say('Every object here has a history', 'Cada objeto tiene una historia')), el('p', { class: 's-hint' }, say('Choose one to read where it comes from, with sources.', 'Elige uno para leer de dónde viene, con fuentes.')),
      el('ul', { class: 'w-ways is-six' }, TOLD.map(type => el('li', {}, btn([picture(type), el('b', {}, name(type))], () => learn(about({ type })), { 'data-told': type })))),
      el('div', { class: 's-steps' }, btn(t('Back'), () => to('ask'), { class: 's-link' }), btn(t('Research on the traditions'), () => { stop(false); ui.study(); }), btn(say('Make an altar', 'Montar un altar'), () => { if (set('full')) to('altar'); }, { class: 's-act s-next' }))],
    altar: () => [top(), el('h2', { tabindex: -1 }, say('Choose an altar to start from', 'Elige un altar para empezar')), choice(say('Ready-made altars', 'Altares ya preparados'), 'ready', Object.entries(READY).map(([k, a]) => [k, say(...a.name)]), kind, k => { set(k); draw(); app.querySelector('.s-now input:checked')?.focus({ preventScroll: true }); }, 'w-ready'),
      el('p', { class: 's-hint', role: 'status' }, things().length ? `${say('On it', 'En él')}: ${things().join(', ')}.` : say('Nothing is on it yet.', 'Aún no hay nada en él.'), ' ', say('These are our own arrangements and follow no tradition. You can change everything later.', 'Son arreglos nuestros y no siguen ninguna tradición. Luego puedes cambiarlo todo.')), steps('ask', 'place')],
    place: () => { const words = laid.map(find).filter(o => o && TYPES[o.type].text); return [top(1), el('h2', { tabindex: -1 }, say('Set something down', 'Coloca algo')), el('p', { class: 's-hint' }, say('Choose one or more, or nothing. Press again to take it away.', 'Elige una o más cosas, o ninguna. Pulsa otra vez para quitarla.')),
      el('ul', { class: 'w-ways is-three' }, offer().map((type, i) => el('li', {}, btn([picture(type), el('b', {}, name(type))], () => lay(type, i), { 'data-lay': type, 'aria-pressed': String(laid.map(find).some(o => o?.type === type)) })))), ...words.map(o => el('div', {}, use(o).filter(e => e.matches('.s-field')))), steps('altar', 'light')]; },
    light: () => { const all = flames(), lit = all.filter(o => o.on).length; return [top(2), el('h2', { tabindex: -1 }, lit ? t('It is lit') : say('Light a candle', 'Enciende una vela')), el('p', { class: 's-hint' }, all.length ? say('You can also tap a candle on the altar. Tap it again to put it out.', 'También puedes tocar una vela del altar. Tócala otra vez para apagarla.') : say('There is no candle on this altar yet, so this sets one down first.', 'Aún no hay ninguna vela en este altar, así que esto coloca una primero.')),
      el('div', { class: 's-steps' }, btn(t('Back'), () => to('place'), { class: 's-link' }), (!lit || lit < all.length) && btn(!lit ? say('Light one', 'Encender una') : say('Light the rest', 'Encender las demás'), () => light(lit > 0), { class: 's-do' }), btn(t(lit ? 'Next' : 'Next, or skip'), () => to('sit'), { class: 's-act s-next' }))]; },
    sit: () => [top(3), el('h2', { tabindex: -1 }, say('Stay for a minute', 'Quédate un minuto')), el('p', { class: 's-say' }, say('Look at the flame, or close your eyes. There is nothing you have to do.', 'Mira la llama o cierra los ojos. No tienes que hacer nada.')), el('p', { class: 's-time' }, el('span', { class: 's-clock', role: 'timer' }, time(Math.ceil(left))), !left && el('span', {}, t('The time is up. Stay as long as you like.'))), steps('light', 'end', left ? t('Next, or skip') : t('Next'))],
    end: () => [el('h2', { tabindex: -1 }, say('This is your altar', 'Este es tu altar')), el('p', { class: 's-hint' }, say('It is kept in this browser only. It is not sent to us.', 'Se guarda solo en este navegador. No se nos envía.'), was ? ' ' + say('Your altar from before is under Saved altars.', 'Tu altar de antes está en Altares guardados.') : ''),
      el('div', { class: 's-steps' }, was && btn(say('Bring my altar back', 'Recuperar mi altar'), () => end(false), { class: 's-link' }), btn(say('Guided practices', 'Prácticas guiadas'), () => away('practice', true)), btn(say('Change it', 'Cambiarlo'), () => { stop(true); draw(); ui.build(); }), btn(say('Done', 'Listo'), () => end(true), { class: 's-act s-next' }))]
  };
  return { on, timing: () => at === 'sit' && left > 0, card: () => on() ? el('section', { class: `s-now is-welcome w-at-${at}`, 'aria-label': say('Your first altar', 'Tu primer altar') }, VIEW[at]().filter(Boolean)) : null,
    open(step) { laid = []; was = null; theirs = !OURS.has(bare(S())); to(step || 'ask'); }, esc: () => on() && (end(at === 'end'), true), reset: () => { if (on()) stop(at === 'end'); },
    drop() { if (on()) { at = was = null; laid = []; tick(); } } };  // The altar was changed in another tab: leave everything as it is there.
}
