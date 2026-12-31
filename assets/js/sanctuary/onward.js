// "Go on with": everything a visitor had begun, in one list. Nothing is kept for this list. It is read from what is saved anyway, so it can never disagree with it, and opening something from here changes nothing by itself.
import { lang } from './words.js';
import { trayOf, tray, waiting } from './compass.js';

const say = (en, es) => lang === 'es' ? es : en;
export function begun(s) {
  const out = waiting(s).filter(w => w.what !== 'aside').map(w => [w.what, w.text, w.name, w.post]), day = x => x ? new Date(x + 'T12:00').toLocaleDateString(lang, { dateStyle: 'medium' }) : '', count = (n, a, b, c, d) => `${n} ${n === 1 ? say(a, c) : say(b, d)}`;
  if (!s.session) out.unshift(...s.aside.map(a => ['aside', say('A practice you set aside', 'Una práctica que dejaste a medias'), a.session.ritual.title || say('Without a name', 'Sin nombre'), a.key]));
  if (tray(s)?.things.length) out.push(['tray', say('Your tray', 'Tu bandeja'), trayOf(s)]);
  const e = [...s.entries].sort((a, b) => (b.when || '').localeCompare(a.when || ''))[0]; if (e) out.push(['journal', say('Your journal', 'Tu diario'), [e.title || say('Your last page', 'Tu última página'), day(e.when)].filter(Boolean).join(', ')]);
  if (s.book.last[0]) out.push(['page', say('My Grimoire', 'Mi Grimorio'), say('The page you had open last', 'La última página que tuviste abierta'), s.book.last[0]]);
  if (s.learn.last) out.push(['lesson', say('A lesson', 'Una lección'), say('The one you had open last', 'La última que tuviste abierta'), s.learn.last]);
  if (s.books.last) out.push(['old', say('An old book', 'Un libro antiguo'), say('The one you had open last', 'El último que tuviste abierto'), s.books.last]);
  if (s.desk.kept.length) out.push(['desk', say('Your research', 'Tu investigación'), count(s.desk.kept.length, 'thing kept on the desk', 'things kept on the desk', 'cosa guardada en la mesa', 'cosas guardadas en la mesa')]);
  const f = s.familiars.find(x => x.key === s.pet) || s.familiars[0]; if (f) out.push(['familiar', say('Your familiar', 'Tu animal'), f.name || say('Change how it looks or what it does', 'Cambia su aspecto o lo que hace')]);
  if (s.saved.length) out.push(['altar', say('Saved altars', 'Altares guardados'), count(s.saved.length, 'altar', 'altars', 'altar', 'altares')]);
  return out;
}
export function onward({ el, btn, state, go }) {
  return () => { const l = begun(state()); return [el('p', { class: 's-hint' }, l.length ? say('What you had begun, or used last. Each waits as you left it, and nothing here asks you to finish it.', 'Lo que habías empezado o usaste por última vez. Cada cosa espera como la dejaste, y nada te pide que la termines.') : say('Nothing waits for you. What you begin and set aside will be here.', 'Nada te espera. Lo que empieces y dejes a medias estará aquí.')),
    l.length ? el('ul', { class: 's-onward' }, l.map(([k, text, name, key]) => el('li', {}, btn([el('b', {}, text), name && el('span', {}, name)], () => go(k, key), { 'data-on': k })))) : '']; };
}
