// Meditation: how long, a breath to follow, chimes, something to look at, sounds and a few questions. All of it can be left out, and it ends at one press.
// The engine for practices (practice.js) keeps the time, the pause and the words written afterwards. This file holds the choices, the breath and the layer with something to look at.
import { SITS, PACES, LOOKS, HUES, CHIMES, GUIDES, SOUNDS, TYPES } from './state.js';
import { t, lang } from './words.js';

const LOOK = { altar: 'The altar', circle: 'A circle', candle: 'A drawn candle', word: 'A word of your own', dark: 'Darkness' }, HUE = { gold: 'Gold', blue: 'Blue', green: 'Green', rose: 'Rose' };
const SOUND = { none: 'None', fire: 'Crackling fire', wind: 'Wind', rain: 'Rain', night: 'Night', stream: 'A stream', birds: 'Birds' };
const GUIDE = {  // Our own words. They come one after another and ask for nothing.
  none: [['None', 'Ninguna']],
  body: [['The body', 'El cuerpo'], ['Feel where your body touches the chair or the floor.', 'Siente dónde toca tu cuerpo la silla o el suelo.'], ['Notice your hands. They have nothing to do.', 'Fíjate en tus manos. No tienen nada que hacer.'], ['Is there a place that is at ease? Stay with it, or with the whole of you.', '¿Hay algún lugar que esté a gusto? Quédate con él, o con todo tu cuerpo.']],
  sounds: [['What you can hear', 'Lo que oyes'], ['Listen for the sound that is farthest away.', 'Busca el sonido más lejano.'], ['Now the one that is nearest.', 'Ahora el más cercano.'], ['Let the sounds come and go. You do not have to name them.', 'Deja que los sonidos vengan y se vayan. No tienes que ponerles nombre.']],
  day: [['This day', 'Este día'], ['What has stayed with you from today?', '¿Qué se te ha quedado de hoy?'], ['What was hard? You do not have to solve it now.', '¿Qué fue difícil? No tienes que resolverlo ahora.'], ['What would you like to leave here?', '¿Qué te gustaría dejar aquí?']],
  someone: [['Someone', 'Alguien'], ['Think of someone you care about, or someone you miss.', 'Piensa en alguien que te importa, o a quien echas de menos.'], ['What did you get from them?', '¿Qué recibiste de esa persona?'], ['If you could tell them one thing, what would it be?', 'Si pudieras decirle una sola cosa, ¿cuál sería?']]
};
const say = ([en, es]) => lang === 'es' ? es : en;
export const seconds = pace => pace === 'none' ? null : pace.split('-').map(Number);  // '4-6': in for 4 seconds, out for 6. There is never a hold.
export const asks = (s, minutes) => { const all = GUIDE[s.guide]; return all.length < 2 ? '' : say(all[1 + Math.min(2, Math.floor(s.past / (minutes ? minutes * 20 : 120)))]); };  // A third of the time each, or two minutes each without a timer

export function sitting(ui) {
  const { el, btn, choice, app, state, save, draw, learn, sound } = ui, S = () => state().sit, now = () => state().session;
  const on = () => !!(ui.inside() && now()?.sit && now().at < now().ritual.steps.length), pace = s => t('In for') + ` ${s[0]}, ` + t('out for') + ` ${s[1]}`;
  const ring = el('i', { class: 's-ring' }), told = el('p', { class: 's-breath' }), figure = el('div', { class: 's-figure' }), box = el('div', { class: 's-sit', hidden: true, 'aria-hidden': 'true' }, el('div', {}, figure, told));
  let breath = null, heard = false, shown = '';

  function view(back, head, begin) {
    const s = S(), set = (k, v) => { s[k] = v; save(); draw(); }, tick = (k, label, small) => el('label', { class: 's-tick' }, el('input', { type: 'checkbox', name: 'sit-' + k, checked: s[k], onchange: e => set(k, e.target.checked) }), el('span', {}, label, small && el('small', {}, small)));
    return [back, head(t('Meditation')), el('p', { class: 's-prose' }, t('Sit, stand or lie down, with your eyes open or closed. Everything here is optional, and you can end at any moment.')),
      choice(t('How long'), 'sit-minutes', SITS.map(n => [String(n), n ? `${n} min` : t('No timer')]), String(s.minutes), v => set('minutes', +v)), s.minutes > 0 && tick('clock', t('Show the time that is left')),
      choice(t('A breath to follow'), 'sit-pace', PACES.map(p => [p, p === 'none' ? t('None') : pace(seconds(p))]), s.pace, v => set('pace', v)),
      s.pace !== 'none' && el('p', { class: 's-hint s-after' }, t('In seconds. Follow it only while it feels easy, and never force your breath. If you get dizzy or tense, stop following and breathe the way you always do.')), s.pace !== 'none' && !s.silent && tick('tone', t('A soft tone for the breath'), t('It rises as you breathe in, so you can close your eyes.')),
      choice(t('Something to look at'), 'sit-look', LOOKS.map(k => [k, t(LOOK[k])]), s.look, v => set('look', v)),
      s.look === 'word' && el('label', { class: 's-field' }, t('Your word, or a few'), el('input', { maxlength: 60, autocomplete: 'off', value: s.word, oninput: e => { s.word = e.target.value; save(); } }), el('small', {}, t('Only you can see this. It is saved in this browser.'))),
      (['circle', 'word'].includes(s.look) || s.pace !== 'none') && choice(t('Its color'), 'sit-hue', HUES.map(h => [h, t(HUE[h]), el('i', { class: 's-swatch is-hue-' + h })]), s.hue, v => set('hue', v)),
      el('section', { class: 's-heard' }, el('h3', {}, t('What you hear')), tick('silent', t('Silence'), t('Nothing makes a sound, not even at the end.')),
        !s.silent && [tick('ends', t('A chime at the beginning and the end')), choice(t('A chime along the way'), 'sit-chime', CHIMES.map(n => [String(n), n ? `${t('Every')} ${n} min` : t('None')]), String(s.chime), v => set('chime', +v)), choice(t('A sound from nature'), 'sit-sound', SOUNDS.map(k => [k, t(SOUND[k])]), s.sound, v => set('sound', v)), el('div', { class: 's-stack s-after' }, btn(t('Hear the chime'), () => ui.chime()))]),
      choice(t('Something to think about'), 'sit-guide', GUIDES.map(g => [g, say(GUIDE[g][0])]), s.guide, v => set('guide', v)), s.guide !== 'none' && el('p', { class: 's-hint s-after' }, t('Three short questions or invitations, spread over the time.')),
      el('p', { class: 's-care' }, t('This is not medical or mental health care and does not replace it. For some people sitting still makes things worse. If that happens, stop.')),
      el('div', { class: 's-row' }, btn(t('Begin'), begin, { class: 's-act' }), btn(t('About meditation'), () => learn('meditation'), { class: 's-link' }))];
  }

  function card(s, time, { pause, end, finish }) {
    const sit = s.sit, sec = seconds(sit.pace), ask = asks(sit, s.quiet);
    return el('section', { class: 's-now is-sit', 'aria-label': t('Meditation') },
      el('header', {}, el('h2', { tabindex: -1 }, t('Meditation')), s.quiet > 0 && (sit.clock || s.left <= 0) && el('p', { class: 's-time' }, sit.clock && el('span', { class: 's-clock', role: 'timer' }, time(Math.ceil(s.left))), s.left <= 0 && el('span', {}, t('The time is up. Stay as long as you like.'))), ui.iconBtn('pause', t('Pause'), pause), ui.iconBtn('close', t('End now'), end)),
      ask && el('p', { class: 's-say s-ask-now' }, ask),
      el('div', { class: 's-steps' }, sec && btn(t(sit.off ? 'Follow the breath again' : 'Stop following the breath'), () => { sit.off = !sit.off; save(); draw(); }, { class: 's-link', title: pace(sec) }), btn(t('Finish'), finish, { class: 's-act s-next' })));
  }

  /* ---------- The breath ---------- */
  function rest() { clearTimeout(breath?.timer); breath = null; sound.breathe(null); told.textContent = ''; ring.style.transitionDuration = '1s'; box.dataset.breath = 'rest'; }
  function turn(way) {
    const s = now()?.sit; if (!s || !breath) return; const long = seconds(s.pace)[way === 'in' ? 0 : 1]; ring.style.transitionDuration = long + 's'; box.dataset.breath = way; told.textContent = t(way === 'in' ? 'Breathe in' : 'Breathe out');
    if (s.tone && !s.silent && !document.hidden) { ui.level(); sound.breathe(way, long); } breath.timer = setTimeout(turn, long * 1000, way === 'in' ? 'out' : 'in');
  }
  function paint() {  // Called whenever the page is drawn: shows, changes or takes away what the session asks for
    const active = on(), s = active && now().sit, look = s ? s.look : ''; box.hidden = !active; app.classList.toggle('is-sitting', active);
    if (active !== heard) { heard = active; if (ui.inside()) { ui.level(); sound.play(active ? s.silent ? 'none' : s.sound : state().sound, state().mix); } }  // The visitor's own sound comes back afterwards
    if (!active) { shown = ''; return breath && rest(); }
    const key = look + s.hue + s.word; if (key !== shown) { shown = key; box.className = `s-sit is-${look} is-hue-${s.hue}`; figure.replaceChildren(...(look === 'candle' ? [flameOf()] : look === 'word' ? [el('b', {}, s.word)] : []), ring); }
    box.style.setProperty('--low', (app.querySelector('.s-now')?.offsetHeight || 0) + 'px');
    const breathes = s.pace !== 'none' && !s.off && !now().paused; box.classList.toggle('has-breath', s.pace !== 'none' && !s.off);
    if (breathes && !breath) { breath = {}; box.dataset.breath = 'rest'; told.textContent = ''; breath.timer = setTimeout(turn, 1600, 'in'); } else if (!breathes && breath) rest();
  }
  const N = 'http://www.w3.org/2000/svg';
  function flameOf() { const v = document.createElementNS(N, 'svg'); v.setAttribute('viewBox', '0 0 100 170'); v.setAttribute('class', 's-lit'); for (const [d, c] of [['M34 84h32v80q-16 6-32 0Z', 'is-wax'], ['M34 84a16 5 0 0 1 32 0a16 5 0 0 1-32 0Z', 'is-top'], ['M50 84V70', 'is-wick'], ['M50 8C58 30 65 42 65 57a15 17 0 0 1-30 0C35 42 42 30 50 8Z', 'is-flame'], ['M50 36c4 11 8 17 8 25a8 10 0 0 1-16 0c0-8 4-14 8-25Z', 'is-heart']]) { const p = document.createElementNS(N, 'path'); p.setAttribute('d', d); p.setAttribute('class', c); v.append(p); } return v; }

  return { box, view, card, paint, covers: () => on() && now().sit.look !== 'altar',
    begin() { const s = S(); state().session = { ritual: { title: t('Meditation'), intention: '', for: '', of: '', steps: [{ part: 'quiet', title: '', text: '', minutes: 1 }] }, own: true, at: 0, quiet: s.minutes, left: s.minutes * 60, paused: false, bell: false, did: [], text: '', before: null, sit: { past: 0, off: false, ...s } }; if (s.ends && !s.silent) ui.chime(); },
    pass(by) {  // Time goes by. Returns true when there is something new to say.
      const s = now(), was = s.sit.past, ask = asks(s.sit, s.quiet), nth = n => Math.floor(n / (s.sit.chime * 60)); s.sit.past = was + by;
      if (!s.sit.silent && s.sit.chime && nth(s.sit.past) > nth(was) && (!s.quiet || s.left > 20)) ui.chime(); return asks(s.sit, s.quiet) !== ask; },
    over() { const s = now().sit; if (s.ends && !s.silent) ui.chime(); } };
}
