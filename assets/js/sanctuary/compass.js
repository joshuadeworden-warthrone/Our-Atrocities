// The Sanctuary Circle: where the four stations stand around the visitor, and the compass that shows which way someone looks, takes them to a station, and says where something waits to be finished.
// scene.js and circle.js build by the same numbers. The compass is fetched with the room, or by itself for whoever goes in without 3D, so its words are here in both languages.
import { lang } from './words.js';

const say = (en, es) => lang === 'es' ? es : en, quarter = Math.PI / 2;
export const MID = 2.35, AROUND = 1.95;  // The middle of the circle, this far in front of the altar, and how far from it the other stations are, in meters
const views = { turn: .62, near: .8, far: 1.9, low: 1.3, high: .7 };
// at: x and z. side: how far to the right of the altar, in radians. high: what the eyes rest on. most: how far back a narrow screen may step.
export const POSTS = {
  altar: { at: [0, 0], side: 0 },
  desk: { at: [AROUND, MID], side: quarter, high: .82, most: 2.3, views, start: { turn: 0, up: 1.0, far: 1.5 } },
  studio: { at: [0, MID + AROUND], side: 2 * quarter, high: 1.08, most: 2.6, views: { ...views, far: 2.4 }, start: { turn: 0, up: 1.24, far: 2.1 } },
  signs: { at: [-AROUND, MID], side: 3 * quarter, high: .8, most: 2.3, views, start: { turn: 0, up: .98, far: 1.5 } }
};
export const BETWEEN = { eye: 1.6, start: { up: 1.42 }, views: { turn: Infinity, near: 1, far: 3, low: 1.9, high: .6 } };
export const NAME = { altar: ['Main altar', 'Altar principal'], desk: ['Grimoire', 'Grimorio'], studio: ['Ritual Studio', 'Estudio de rituales'], signs: ['Divination', 'Adivinación'], middle: ['The middle', 'El centro'] };
const FOR = { altar: ['Practice, prayer and remembrance', 'Práctica, oración y recuerdo'], desk: ['Read, write and learn', 'Leer, escribir y aprender'], studio: ['Prepare a practice and what it needs', 'Preparar una práctica y lo que necesita'], signs: ['Tarot, runes and other ways of asking', 'Tarot, runas y otras formas de preguntar'], middle: ['Look around you', 'Mira a tu alrededor'] };
export const named = p => say(...NAME[p]);

// What someone began and has not finished, and at which station it waits. Nothing is kept for this: it is read from what is saved anyway.
export function waiting(s) {
  const out = [], q = x => x ? `“${x}”` : '';
  if (!s.session && s.aside?.length) out.push({ post: 'altar', what: 'aside', key: s.aside[0].key, text: say('Your practice', 'Tu práctica'), name: q(s.aside[0].session.ritual.title) });
  if (s.draft) out.push({ post: 'studio', what: 'draft', text: say('Your draft', 'Tu borrador'), name: q(s.draft.title) });
  if (s.table) out.push({ post: 'signs', what: 'table', text: say('Your reading', 'Tu lectura'), name: q(s.table.question) });
  else if (s.cast) out.push({ post: 'signs', what: 'cast', text: say('What you asked', 'Lo que preguntaste'), name: q(s.cast.question) });
  return out;
}

// The open tray (apothecary.js) in a few words, for the compass and the studio
export const tray = s => s.trays.find(x => x.key === s.tray) || s.trays[0] || null;
export function trayOf(s) { const x = tray(s); if (!x) return say('Get things ready, and send them to the altar', 'Prepara cosas y envíalas al altar'); const n = x.things.length, on = x.things.filter(o => s.things.some(a => a.kit === o.kit)).length; return `“${x.name || say('My tray', 'Mi bandeja')}”: ${n} ${n === 1 ? say('thing', 'cosa') : say('things', 'cosas')}${on ? `, ${on} ${say('on the altar', 'en el altar')}` : ''}`; }

const NS = 'http://www.w3.org/2000/svg', make = (tag, props, ...kids) => { const e = document.createElementNS(NS, tag); for (const k in props) e.setAttribute(k, props[k]); e.append(...kids); return e; };
export function compass({ el, icon, state, visit, resume, flat }) {
  const beam = make('path', { d: 'M66 66 L40 13 A59 59 0 0 1 92 13 Z', class: 'is-view' }), ticks = Array.from({ length: 24 }, (_, i) => `M66 ${i % 6 ? 6 : 4}V${i % 6 ? 9 : 11}`).map((d, i) => make('path', { d, transform: `rotate(${i * 15} 66 66)` }));
  const rose = make('svg', { viewBox: '0 0 132 132', 'aria-hidden': 'true', focusable: 'false' }, make('circle', { cx: 66, cy: 66, r: 63 }), make('circle', { cx: 66, cy: 66, r: 24 }), beam, ...ticks);
  const ICON = { altar: 'altar', desk: 'glossary', studio: 'practice', signs: 'cards', middle: '' }, order = ['altar', 'desk', 'studio', 'signs', 'middle'];
  const but = Object.fromEntries(order.map(p => [p, el('button', { type: 'button', class: p === 'desk' && 's-desk', 'data-post': p, title: `${named(p)}: ${say(...FOR[p])}`, onclick: () => visit(p) }, ICON[p] ? icon(ICON[p]) : make('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, make('path', { d: 'M2 12Q12 2.5 22 12Q12 21.500 2 12Z' }), make('circle', { cx: 12, cy: 12, r: 3.2 })), el('span', {}, named(p)))]));
  const here = el('p', { class: 's-faces', 'aria-hidden': 'true' }), next = el('div', { class: 's-next-up' }), box = el('nav', { class: 's-compass', 'aria-label': say('The circle: four workstations around you', 'El círculo: cuatro estaciones a tu alrededor') }, el('div', { class: 's-dial' }, rose, order.map(p => but[p])), here, next);
  let last = null, faced = '';
  // Arrow keys go around the circle
  box.addEventListener('keydown', e => { const at = order.indexOf(e.target.dataset?.post), d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (at < 0 || !d) return; const n = flat() ? 4 : 5; e.preventDefault(); e.stopPropagation(); but[order[(Math.min(at, n - 1) + d + n) % n]].focus(); });
  return { box,
    turn(deg) {  // Called for every picture, so it changes the page only when there is something to see
      const d = Math.round(deg); if (d === last) return; last = d; beam.setAttribute('transform', `rotate(${d} 66 66)`); const to = order[Math.round(d / 90) % 4]; if (to !== faced) { faced = to; for (const p of order) but[p].classList.toggle('is-faced', p === to); if (box.dataset.at === 'middle') here.textContent = named(to); }
    },
    paint(at) {
      const wait = waiting(state()), held = tray(state()), lies = held?.things.length ? trayOf(state()) : '', key = JSON.stringify([at, flat(), wait, lies]); if (box.dataset.key === key) return; box.dataset.key = key; box.dataset.at = at; flat() ? but.middle.remove() : but.studio.after(but.middle); if (flat()) this.turn({ altar: 0, desk: 90, studio: 180, signs: 270 }[at] || 0);
      for (const p of order) { const w = wait.find(x => x.post === p), b = but[p]; p === at ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'); b.classList.toggle('is-waiting', !!w); b.setAttribute('aria-label', `${named(p)}: ${say(...FOR[p])}${w ? `. ${say('Waiting there', 'Te espera allí')}: ${[w.text, w.name].filter(Boolean).join(' ')}` : ''}`); }
      here.textContent = at === 'middle' ? named(faced || 'altar') : named(at); const w = wait.find(x => x.post !== at || x.what === 'aside'); next.replaceChildren(...(w ? [el('button', { type: 'button', 'data-next': w.what, onclick: () => resume(w) }, el('span', {}, say('Go on with', 'Sigue con')), el('b', {}, w.name || w.text)), wait.length > 1 && el('button', { type: 'button', 'data-next': 'all', onclick: () => resume({ what: 'onward' }) }, say('Everything you began', 'Todo lo que empezaste'))].filter(Boolean) : []), ...(lies ? [el('button', { type: 'button', class: 's-has-tray', 'data-tray': true, title: lies, onclick: () => resume({ what: 'tray' }) }, el('span', {}, say('Your tray', 'Tu bandeja')), ' ', el('b', {}, lies.replace(/^“.*”: /, '')))] : []));
    }
  };
}
