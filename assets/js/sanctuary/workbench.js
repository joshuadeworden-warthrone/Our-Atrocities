// The Workbench: where someone reads, writes and prepares. The altar is where they do it. Both use the same practices (practice.js), the same entries and the same saved data.
// This file is the desk as a list of places to go and a reading page; desk.js draws it, and everything works without that picture. Fetched when someone first goes there, so its words are here in both languages.
import { TYPES, deed } from './state.js';
import { t, lang, EN } from './words.js';

const say = (en, es) => lang === 'es' ? es : en;
const SHELF = { objects: ['Objects', 'Objetos'], symbols: ['Symbols', 'Símbolos'], finds: ['Objects from museums', 'Objetos de museos'], more: ['Cards, moon, stillness and places', 'Cartas, luna, quietud y lugares'], faiths: ['Traditions', 'Tradiciones'] };
export function workbench(ui) {
  const { el, btn, icon, iconBtn, DATA, app, state, save, draw, toast, live, open, ritual, study, book } = ui, S = () => state(), D = () => S().desk;
  let view = { at: 'home' };  // home, shelf (id), read (key: 'about:candle' or 'faith:islam')
  const used = new Set(Object.values(DATA.things).map(x => x[2])), kind = l => /^symbol-/.test(l.id) ? 'symbols' : /^artifact-/.test(l.id) ? 'finds' : used.has(l.id) ? 'objects' : 'more', byName = (a, b) => a[1].localeCompare(b[1], lang);
  const shelf = id => id === 'faiths' ? DATA.practices.traditions.filter(x => DATA.research[x.id]).map(x => ['faith:' + x.id, say(x.name, x.es || x.name)]).sort(byName) : DATA.learn.filter(l => kind(l) === id).map(l => ['about:' + l.id, say(l.name, l.es)]).sort(byName);
  const all = () => Object.keys(SHELF).flatMap(k => shelf(k).map(([key, name]) => [key, name, k])), entry = key => all().find(x => x[0] === key);
  const top = () => { const p = app.querySelector('.s-panel'); p.scrollTop = 0; (p.querySelector('.s-view') || p.querySelector('h2'))?.focus({ preventScroll: true }); };
  function go(at, id) { view = { at, id }; if (at === 'read') { if (!entry(id)) return go('home'); D().last = id; save(); } if (at !== 'home') ui.raise(); draw(); top(); }
  const back = (label, at, id) => btn([icon('leave'), label], () => go(at, id), { class: 's-link s-back' }), head = text => el('h3', { class: 's-view', tabindex: -1 }, text);
  const rows = list => el('ul', { class: 's-things' }, list.filter(Boolean).map(([name, more, press, attrs]) => el('li', {}, el('button', { type: 'button', class: 's-thing-name', onclick: press, ...attrs }, el('b', {}, name), more && el('span', {}, more)))));
  const read = key => [entry(key)[1], '', () => go('read', key)], write = at => { ritual.go(at); open('practice'); };

  // An entry can go straight into a practice: the thing or the symbol it is about becomes a step.
  const step = key => { const id = key.replace('about:', ''), of = id.replace('symbol-', ''), type = Object.keys(DATA.things).find(k => DATA.things[k][2] === id), v = /^symbol-/.test(id) ? `symbol:${of}` : type && `place:${type}`; return v && deed(v) ? v : null; };
  function bring(v, name) {
    const s = S(), d = s.draft, x = { part: 'act', title: name, text: '', do: v }; if (!d) { ritual.start({ title: '', steps: [x] }); open('practice'); return; }
    if (d.steps.length >= 20) return toast(t('A practice can have 20 steps.')); d.steps.push(x); save(); toast(`“${name}”: ${say('added to your draft', 'añadido a tu borrador')}`, () => { const i = d.steps.indexOf(x); if (i >= 0) d.steps.splice(i, 1); save(); draw(); });
  }
  const VIEW = {
    home: () => {
      const s = S(), d = D(), last = entry(d.last), n = s.rituals.length, kept = d.kept.map(entry).filter(Boolean);
      return [el('p', { class: 's-hint' }, say('Read, write and prepare here. What you make is done at the altar.', 'Aquí se lee, se escribe y se prepara. Lo que hagas se realiza en el altar.')),
        (s.draft || last) && el('section', {}, el('h3', {}, say('Go on where you stopped', 'Sigue donde lo dejaste')), rows([s.draft && [s.draft.title || t('Without a name'), say('Your draft of a practice', 'Tu borrador de una práctica'), () => write('edit'), { 'data-go': 'draft' }], last && [last[1], say('You were reading this', 'Estabas leyendo esto'), () => go('read', d.last), { 'data-go': 'last' }]])),
        el('section', {}, el('h3', {}, say('Read', 'Leer')), rows([[say('The Our Atrocities Grimoire', 'El grimorio de Our Atrocities'), say('Lessons, each around one piece of evidence', 'Lecciones, cada una en torno a una prueba'), () => ui.learn(), { 'data-go': 'learn' }], [say('Historical library', 'Biblioteca histórica'), say('Old books of magic, page by page, with our notes', 'Libros antiguos de magia, página a página, con nuestras notas'), () => ui.shelf(), { 'data-go': 'books' }], [say('Encyclopedia', 'Enciclopedia'), say('What people have done, and how we know', 'Qué ha hecho la gente, y cómo lo sabemos'), () => ui.entry(), { 'data-go': 'encyclopedia' }], ...Object.keys(SHELF).map(k => [say(...SHELF[k]), String(shelf(k).length), () => go('shelf', k), { 'data-shelf': k }])])),
        el('section', {}, el('h3', {}, say('Write', 'Escribir')), rows([[say('A new practice', 'Una práctica nueva'), say('A ritual, a prayer, a remembrance and more', 'Un ritual, una oración, un recuerdo y más'), () => write('fresh'), { 'data-go': 'fresh' }], [say('Your practices and ours', 'Tus prácticas y las nuestras'), n ? `${n} ${say('of your own', n === 1 ? 'propia' : 'propias')}` : '', () => write('list'), { 'data-go': 'practices' }], [say('Your drawings', 'Tus dibujos'), say('Symbols, diagrams and pictures of your own', 'Símbolos, esquemas e imágenes propias'), () => ui.easel(), { 'data-go': 'drawings' }], [say('My Grimoire', 'Mi grimorio'), say('What you know and make, in chapters of your own', 'Lo que sabes y creas, en capítulos tuyos'), () => ui.tome(), { 'data-go': 'grimoire' }], [say('Bookbinder', 'Encuadernador'), say('Choose how My Grimoire looks, outside and inside', 'Elige cómo es tu grimorio, por fuera y por dentro'), () => ui.binder(), { 'data-go': 'binder' }], [t('Your journal'), '', () => book(), { 'data-go': 'journal' }]])),
        el('section', {}, el('h3', {}, say('Prepare', 'Preparar')), rows([[t('Saved altars'), s.saved.length ? String(s.saved.length) : '', () => open('keep'), { 'data-go': 'altars' }], [t('Days and moon'), '', () => open('calendar'), { 'data-go': 'days' }]])),
        kept.length > 0 && el('section', {}, el('h3', {}, say('Your bookmarks', 'Tus marcadores')), rows(kept.map(x => read(x[0])))), theia()];
    },
    shelf: id => [back(say('Workbench', 'Escritorio'), 'home'), head(say(...SHELF[id])), rows(shelf(id).map(([key]) => read(key)))],
    read: key => {
      const [, name, from] = entry(key), list = shelf(from), i = list.findIndex(x => x[0] === key), d = D(), mark = d.kept.includes(key), id = key.split(':')[1], v = key.startsWith('about:') && step(key), l = key.startsWith('about:') && DATA.learn.find(x => x.id === id);
      const cite = s => s.split(/(\[\d+\])/).map(x => /^\[\d+\]$/.test(x) ? el('sup', {}, x.slice(1, -1)) : x);
      return [back(say(...SHELF[from]), 'shelf', from), head(name), l && el('p', { class: 's-kind' }, say(DATA.kinds[l.kind][0], DATA.kinds[l.kind][1])),
        el('div', { class: 's-row w-tools' }, btn(mark ? say('Remove the bookmark', 'Quitar el marcador') : say('Bookmark', 'Poner un marcador'), () => { if (mark) d.kept = d.kept.filter(x => x !== key); else if (d.kept.length >= 200) return toast(say('You can keep 200 bookmarks. Remove one first.', 'Puedes tener 200 marcadores. Quita uno primero.')); else d.kept.unshift(key); save(); draw(); live(mark ? say('Bookmark removed', 'Marcador quitado') : say('Bookmarked', 'Marcador puesto')); }, { class: 's-link', 'aria-pressed': String(mark) }),
          btn('A−', () => size(-1), { class: 's-link', 'aria-label': say('Smaller text', 'Texto más pequeño'), disabled: d.size <= 0 }), btn('A+', () => size(1), { class: 's-link', 'aria-label': say('Larger text', 'Texto más grande'), disabled: d.size >= 3 })),
        el('article', { class: `w-read is-size-${d.size}` }, l ? [...l.text.map(x => el('p', { lang: EN(x) }, cite(x))), el('h4', {}, l.heading ? t(l.heading) : t(l.kind === 'rebuilt' ? 'How we rebuilt it' : 'On this altar')), el('p', { lang: EN(l.here) }, l.here),
          l.sources.length ? [el('h4', {}, t('Sources')), el('ol', {}, l.sources.map(([a, b, u]) => el('li', {}, el('a', { href: u, target: '_blank', rel: 'noopener' }, a), ', ' + b)))] : '', l.links.length ? [el('h4', {}, t('More on this site')), el('ul', {}, l.links.map(([u, n]) => el('li', {}, el('a', { href: u, target: '_blank' }, n))))] : ''] : study.body(id)),
        v && btn(S().draft ? say('Add it to your draft', 'Añadirlo a tu borrador') : say('Make a practice with it', 'Hacer una práctica con esto'), () => bring(v, name), { class: 's-do' }),
        btn(say('Write a note on it in My Grimoire', 'Escribir una nota en mi grimorio'), () => ui.tome(key, true), { class: 's-do' }),
        el('div', { class: 's-row w-turn' }, i > 0 && btn([icon('leave'), list[i - 1][1]], () => go('read', list[i - 1][0]), { class: 's-link s-back', 'aria-label': `${say('Before this', 'Anterior')}: ${list[i - 1][1]}` }), i < list.length - 1 && btn([list[i + 1][1], icon('next')], () => go('read', list[i + 1][0]), { class: 's-link s-back', 'aria-label': `${say('After this', 'Siguiente')}: ${list[i + 1][1]}` }))];
    }
  };
  const size = n => { D().size = Math.max(0, Math.min(3, D().size + n)); save(); draw(); };
  const theia = () => el('form', { class: 's-save', action: 'index.html', method: 'get', target: '_blank', role: 'search' }, el('label', { class: 's-field' }, say('Search the whole site with Theia', 'Busca en todo el sitio con Theia'), el('input', { name: 'q', type: 'search', required: true, maxlength: 200, autocomplete: 'off' })), el('button', { class: 's-act' }, say('Ask', 'Preguntar')));
  // What someone touches on the desk
  const touch = id => { const k = id?.slice(5), d = D(); if (k === 'last') entry(d.last) ? show('read', d.last) : show('home'); else if (k === 'read') show('home'); else if (k === 'mine') ui.tome(); else if (k === 'write') write(S().draft ? 'edit' : 'fresh'); else if (k === 'days') open('calendar'); else if (k === 'light') open('light'); };
  const show = (at, id) => { view = { at, id }; if (!ui.opened()) open('desk'); if (at !== 'home') ui.raise(); draw(); top(); };
  return { panel: () => VIEW[view.at](view.id).filter(Boolean), touch, show, reset() { view = { at: 'home' }; }, esc() { if (view.at === 'home') return false; view.at === 'read' ? go('shelf', entry(view.id)[2]) : go('home'); return true; },
    // Reading and writing can have the whole width, with nothing beside it.
    pages: panel => panel === 'desk' && view.at === 'read' || panel === 'practice' && ritual.writing(), words: () => ({ mine: [S().cover, S().cover.title ?? say('My Grimoire', 'Mi grimorio')], title: 'Grimoire', moon: say('The phases of the moon', 'Las fases de la luna'), moons: lang === 'es' ? ['Nueva', 'Creciente', 'Cuarto creciente', 'Gibosa creciente', 'Llena', 'Gibosa menguante', 'Cuarto menguante', 'Menguante'] : ['New', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full', 'Waning gibbous', 'Last quarter', 'Waning crescent'], sun: say('The sun stands to the right.', 'El sol está a la derecha.'), text: say('What people have held sacred, how we know it, and what you make of it.', 'Lo que la gente ha tenido por sagrado, cómo lo sabemos y lo que haces tú con ello.'), plan: t('Practice'), steps: ['Prepare', 'Intention', 'Opening', 'Action', 'Reflection'].map(x => t(x)) }) };
}
