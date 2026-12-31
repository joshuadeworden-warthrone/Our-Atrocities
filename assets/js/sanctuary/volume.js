// The visitor's open book: My Grimoire (grimoire.js) and the journal (journal.js) as two parts of one volume. Both keep their own pages and their own code.
// This file puts what they have in common around them: the boards in the binding the visitor chose (binder.js), the tabs from one part to the other, the size of the letters and a page by itself.
// The pages stay ordinary text on the page, so they can be read aloud, searched, selected and written on. Behind them is the desk, seen from above (read() in scene.js).
import { dressed } from './state.js';
import { COLOR, METAL } from './cover.js';
import { lang } from './words.js';

const say = (en, es) => lang === 'es' ? es : en, hex = c => `rgb(${(c || METAL.gold).join()})`;
const PART = { tome: ['My Grimoire', 'Mi grimorio', 'glossary'], journal: ['Journal', 'Diario', 'notes'], cover: ['Binding', 'Encuadernación', 'keep'] }, EDGE = { plain: '#cdbb92', gold: '#c9953f', red: '#8d3a34', sprinkled: '#b7a183' };

export function volume(ui) {
  const { el, btn, icon, state, save, draw, live } = ui, S = () => state(), all = []; let alone = false;
  const styles = Promise.all(['sanctuary-grimoire', 'sanctuary-volume'].map(f => new Promise(done => { const at = new URL(`../../css/${f}.css`, import.meta.url); at.search = new URL(import.meta.url).search; document.head.append(el('link', { rel: 'stylesheet', href: at.href, onload: done, onerror: done })); })));
  function size(n) { const d = S().desk, to = Math.max(0, Math.min(3, d.size + n)); if (to === d.size) return; d.size = to; save(); draw(); live(`${say('Size of the letters', 'Tamaño de la letra')}: ${to + 1} ${say('of', 'de')} 4`); }
  // box: the whole of a part. Its first child is the contents, its second the page.
  function wrap(box, part) {
    const board = el('div', { class: 'ob-board', 'aria-hidden': 'true' }, el('i'), el('i'), el('i'), el('i')), fold = el('div', { class: 'ob-fold', 'aria-hidden': 'true' });
    const tabs = el('nav', { class: 'ob-tabs', 'aria-label': say('Parts of your book', 'Partes de tu libro') }, Object.entries(PART).map(([k, [en, es, i]]) => el('button', { type: 'button', 'data-part': k, 'aria-current': k === part ? 'page' : null, onclick: () => k !== part && ui.turn(k) }, icon(i), el('span', {}, say(en, es)))));
    const less = btn('A−', () => size(-1), { 'aria-label': say('Smaller letters', 'Letra más pequeña') }), more = btn('A+', () => size(1), { 'aria-label': say('Larger letters', 'Letra más grande') });
    const only = el('button', { type: 'button', class: 'ob-only', 'aria-label': say('Only the page', 'Solo la página'), onclick: () => { alone = !alone; paint(); live(alone ? say('Only the page is shown', 'Solo se muestra la página') : say('The contents are shown again', 'Se muestra otra vez el contenido')); } }, icon('full'), el('span', {}, say('Only the page', 'Solo la página')));
    const dark = el('button', { type: 'button', class: 'ob-night', 'aria-label': say('Night pages', 'Páginas de noche'), title: say('Night pages', 'Páginas de noche'), onclick: () => { const d = S().desk; d.night = !d.night; save(); paint(); live(d.night ? say('The pages are dark', 'Las páginas son oscuras') : say('The pages are light', 'Las páginas son claras')); } }, icon('moon'));
    const nav = box.children[0], tools = el('div', { class: 'ob-tools', role: 'group', 'aria-label': say('How the page is shown', 'Cómo se muestra la página') }, only, dark, less, more);
    box.classList.add('is-volume'); box.prepend(board, tabs, tools); nav.after(fold); all.push({ box, nav, less, more, only, dark }); let was = '';
    function paint() {
      const c = S().cover, { size: d, night } = S().desk; for (const x of all) {
        x.box.classList.toggle('is-alone', alone); x.box.classList.toggle('is-night', night); x.dark.setAttribute('aria-pressed', String(night)); x.only.setAttribute('aria-pressed', String(alone)); x.less.setAttribute('aria-disabled', String(d <= 0)); x.more.setAttribute('aria-disabled', String(d >= 3)); for (let i = 0; i < 4; i++) x.box.classList.toggle('is-size-' + i, i === d);
        const now = JSON.stringify(c); if (x.was === now) continue; x.was = now; x.nav.className = `b-contents g-paper ob-left ${x.box.classList.contains('is-grimoire') ? 'g-nav ' : ''}${dressed(c)}`;
        x.box.style.setProperty('--hide', hex(COLOR[c.color])); x.box.style.setProperty('--metal', hex(METAL[c.fittings])); x.box.style.setProperty('--cut', EDGE[c.edge]); x.box.dataset.corners = c.corners;
      }
    }
    return { paint, alone: v => { alone = v; paint(); } };
  }
  return { styles, wrap, page: () => `g-paper ${dressed(S().cover)}` };
}
