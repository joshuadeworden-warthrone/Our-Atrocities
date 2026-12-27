// Two of the three rooms of the Tarot Studio: the deck library, with every card of a deck, and the card inspector, with one card large or the same card in two decks.
// The third, the reading table, is in tarot.js, which also opens and shuts the Studio. Nothing here draws a card by chance or changes a reading.
import { DECKS } from './state.js';
import { CARDS } from './deck.js';
import { t, EN } from './words.js';

// New words in place of the old ones, with the keyboard left on the same control, or on the heading if that control is gone.
export function swap(box, kids) {
  const all = 'button,input,textarea,select,summary', a = document.activeElement, had = box.contains(a), key = e => [e.tagName, e.getAttribute('aria-label') || e.value || e.textContent, e.name || ''].join('|'), was = had && a.matches(all) && key(a);
  box.replaceChildren(...kids.flat(9).filter(x => x != null && x !== false && x !== ''));
  if (had) (was && [...box.querySelectorAll(all)].find(e => !e.disabled && key(e) === was) || box.querySelector('h2,h3[tabindex]'))?.focus({ preventScroll: true });
}

const MOST = 6;  // How many times larger a card can get

export function rooms(ui, T) {
  const { el, btn, icon, iconBtn, choice, live, state } = ui, S = () => state();

  /* ---------- The deck library ---------- */
  const lib = el('div', { class: 't-lib', hidden: true }); let shelf = null, suit = 'all', last = CARDS[0], put = '', went = false;
  const deck = () => shelf || S().tarot.deck;
  function library() {
    const D = T.data(), k = deck(), d = D.decks[k], token = [k, suit, S().tarot.deck].join(); if (token === put) return; put = token;
    const shown = Object.keys(D.suits).filter(s => suit === 'all' || s === suit), first = shown.includes(last[0]) ? last : CARDS.find(c => shown.includes(c[0]));
    swap(lib, [
      el('div', { class: 't-shelf' }, el('h2', { tabindex: -1 }, t('Deck library')),
        el('fieldset', { class: 't-decks' }, el('legend', {}, t('Choose a deck')), DECKS.map(x => el('label', {}, el('input', { type: 'radio', name: 'shelf', value: x, checked: x === k, onchange: () => { shelf = x; ui.draw(); } }),
          el('span', { class: 't-fan', 'aria-hidden': 'true' }, ['m18', 'c02', 'm17'].map(id => T.picture(id, x, 'thumb'))), el('span', {}, el('b', {}, T.deckName(x)), `${CARDS.length} ${t('cards')}`)))),
        k === S().tarot.deck ? el('p', { class: 's-hint' }, t('Your readings use this deck.')) : btn(t('Read with this deck'), () => { S().tarot.deck = k; ui.save(); ui.draw(); live(t('Your readings use this deck.')); }, { class: 's-act' }),
        el('details', { class: 't-about', open: matchMedia('(min-width:1001px),(orientation:landscape)').matches }, el('summary', {}, t('About this deck')), el('div', { class: 's-prose' }, el('p', { lang: EN(d.about) }, T.cite(d.about)), T.credit(k)))),
      el('div', { class: 't-all' }, choice(t('Which cards'), 'suit', [['all', t('All')], ...Object.entries(D.suits).map(([s, x]) => [s, T.say(x.name, x.es)])], suit, v => { suit = v; ui.draw(); lib.scrollTop = 0; }, 't-suits'),
        shown.map(s => el('section', {}, el('h3', {}, T.say(D.suits[s].name, D.suits[s].es)), el('p', { class: 's-hint' }, [D.suits[s].text, d.suits[s]].filter(Boolean).map((x, i) => [i ? ' ' : '', el('span', { lang: EN(x) }, T.cite(x))])),
          el('ul', { class: 't-grid' }, CARDS.filter(c => c[0] === s).map(id => el('li', {}, el('button', { type: 'button', 'data-card': id, tabindex: id === first ? 0 : -1, onclick: () => { last = id; went = true; T.open('card', { id, deck: k, from: 'library' }); } }, el('span', { class: 's-pic' }, T.picture(id, k, 'thumb')), el('span', {}, T.name(id)))))))),
        T.sources())]);
  }
  // One stop for the Tab key, and the arrows move from card to card. Up and down go to the card that is really above or below.
  lib.addEventListener('keydown', e => {
    const from = e.target.closest?.('[data-card]'); if (!from) return; const all = [...lib.querySelectorAll('[data-card]')], i = all.indexOf(from), r = from.getBoundingClientRect(); let to;
    if (e.key === 'ArrowRight') to = all[i + 1]; else if (e.key === 'ArrowLeft') to = all[i - 1]; else if (e.key === 'Home') to = all[0]; else if (e.key === 'End') to = all.at(-1);
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { const down = e.key === 'ArrowDown', far = x => down ? x.top - r.top : r.top - x.top, near = (down ? all.slice(i + 1) : all.slice(0, i)).map(b => [b, b.getBoundingClientRect()]).filter(([, x]) => far(x) > 5), row = Math.min(...near.map(([, x]) => far(x))); to = near.filter(([, x]) => far(x) < row + 5).sort((a, b) => Math.abs(a[1].left - r.left) - Math.abs(b[1].left - r.left))[0]?.[0]; }
    else return; e.preventDefault(); if (to) at(to);
  });
  const at = b => { lib.querySelectorAll('[data-card][tabindex="0"]').forEach(x => { x.tabIndex = -1; }); b.tabIndex = 0; last = b.dataset.card; b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest' }); };

  /* ---------- The card inspector ---------- */
  const lens = { id: CARDS[0], deck: null, beside: null, two: false, tab: 'see', from: 'library' }, gone = new Set(); let z = 1, x = 0, y = 0, hung = '', told = '';
  const wall = el('div', { class: 't-wall', tabindex: 0, role: 'group' }), side = el('div', { class: 's-read t-side' }), tools = el('div', { class: 't-tools', role: 'group', 'aria-label': t('The picture') }), look = el('div', { class: 't-look', hidden: true }, el('div', { class: 't-stage' }, wall, tools), side);
  const mine = () => lens.deck || deck(), other = () => lens.beside && lens.beside !== mine() ? lens.beside : DECKS.find(d => d !== mine()), decks = () => lens.two ? [mine(), other()] : [mine()], list = () => lens.from === 'table' ? T.onTable() : CARDS;
  const zooms = () => [...wall.querySelectorAll('.t-zoom')];
  function settle() {  // The card never leaves its frame, and the browser is told how large it is drawn, so that it fetches the fine picture only when that is needed.
    const f = wall.querySelector('.t-frame'), c = zooms()[0]; if (!c || !f.clientWidth) return; const w = Math.max(0, (c.offsetWidth * z - f.clientWidth) / 2), h = Math.max(0, (c.offsetHeight * z - f.clientHeight) / 2);
    x = Math.min(w, Math.max(-w, x)); y = Math.min(h, Math.max(-h, y)); for (const e of zooms()) { e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${z.toFixed(3)})`; const i = e.querySelector('img'); if (i?.srcset) i.sizes = `${Math.ceil(c.offsetWidth * z)}px`; }
    wall.classList.toggle('is-near', z > 1); const [out, much, more] = tools.children; if (more) { out.disabled = z <= 1; more.disabled = z >= MOST; much.textContent = `${Math.round(z * 100)}%`; }
  }
  function zoom(to, px = 0, py = 0) { const n = Math.min(MOST, Math.max(1, to)); x = px - (px - x) * n / z; y = py - (py - y) * n / z; z = n; settle(); }
  const middle = e => { const r = (e.target.closest?.('.t-frame') || wall.querySelector('.t-frame')).getBoundingClientRect(); return [e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2]; };
  const step = by => { const l = list(), i = l.indexOf(lens.id) + by; if (l[i]) { lens.id = l[i]; if (lens.from === 'library') last = l[i]; z = 1; x = y = 0; ui.draw(); side.scrollTop = 0; live(T.name(lens.id)); } };
  function inspect() {
    const D = T.data(), l = list(), i = l.indexOf(lens.id), c = T.info(lens.id), s = D.suits[lens.id[0]], hang = [lens.id, ...decks()].join(), n = [hang, lens.tab, lens.two, lens.from, l.length, ...gone].join();
    if (hang !== hung) {
      hung = hang; wall.setAttribute('aria-label', `${T.name(lens.id)}. ${t('Plus and minus make the picture larger and smaller. The arrows move it.')}`);
      wall.replaceChildren(...decks().map(d => { const id = lens.id; return el('figure', { class: 't-frame' }, el('div', { class: 't-zoom s-pic' }, T.picture(id, d, 'zoom', () => { gone.add(d + id); ui.draw(); })), lens.two && el('figcaption', {}, T.deckName(d))); })); settle();
      // The cards on either side are fetched once this one is here.
      const near = () => { if (lens.id === l[i]) for (const j of [i + 1, i - 1]) if (l[j]) for (const d of decks()) T.fetch(l[j], d); }, pic = wall.querySelector('img'); !pic || pic.complete ? near() : pic.addEventListener('load', near, { once: true });
    }
    if (n === told) return; told = n; const spare = DECKS.filter(d => d !== mine()), many = DECKS.map(d => [d, T.deckName(d)]);
    swap(tools, [iconBtn('minus', t('Smaller'), () => zoom(z / 1.5)), btn(`${Math.round(z * 100)}%`, () => zoom(1), { title: t('Show the whole card'), 'aria-label': `${Math.round(z * 100)}%. ${t('Show the whole card')}` }), iconBtn('plus', t('Larger'), () => zoom(z * 1.5)), btn(t('Compare two decks'), () => { lens.two = !lens.two; z = 1; x = y = 0; ui.draw(); }, { 'aria-pressed': String(lens.two) })]);
    const see = d => { const e = gone.has(d + lens.id) ? T.inPicture(lens.id, 'line', d !== 'line') : T.inPicture(lens.id, d); if (!lens.two) e.querySelectorAll('h4').forEach(h => h.setAttribute('aria-level', 3)); return e; };  // Without the names of two decks above them, the headings stand one step higher.
    swap(side, [el('div', { class: 's-back-row' }, btn([icon('leave'), t(lens.from === 'table' ? 'Back to the reading' : 'All 78 cards')], back, { class: 's-link s-back' }), l.length > 1 && [el('span', {}, `${i + 1} ${t('of')} ${l.length}`), iconBtn('left', t('Previous card'), () => step(-1), { disabled: i <= 0 }), iconBtn('right', t('Next card'), () => step(1), { disabled: i === l.length - 1 })]),
      el('div', {}, el('h2', { tabindex: -1 }, T.name(lens.id)), el('p', { class: 's-kind' }, T.say(s.name, s.es))),
      (!lens.two || spare.length > 1) && choice(t('Deck'), 'lens', many, mine(), v => { lens.deck = v; ui.draw(); }), lens.two && spare.length > 1 && choice(t('Beside it'), 'beside', many.filter(([d]) => d !== mine()), other(), v => { lens.beside = v; ui.draw(); }),
      choice(t('What to read'), 'tab', [['see', t('The picture')], ['think', t('To think about')], ['old', t('History')]], lens.tab, v => { lens.tab = v; ui.draw(); }, 's-mode'),
      lens.tab === 'see' ? decks().map(d => el('section', {}, lens.two && el('h3', {}, T.deckName(d)), see(d))) : lens.tab === 'think' ? T.think(lens.id) : [T.old(lens.id), T.sources()]]); settle();
  }
  function back() { lens.from === 'table' ? T.open('table') : T.open('library'); }
  const hands = new Map(); let hold = null;
  wall.addEventListener('pointerdown', e => { if (e.button) return; wall.setPointerCapture(e.pointerId); hands.set(e.pointerId, [e.clientX, e.clientY]); const p = [...hands.values()]; hold = p.length === 2 ? { far: Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]), z } : { px: e.clientX - x, py: e.clientY - y }; });
  wall.addEventListener('pointermove', e => {
    if (!hands.has(e.pointerId) || !hold) return; hands.set(e.pointerId, [e.clientX, e.clientY]); const p = [...hands.values()];
    if (hold.far) { if (p.length === 2) zoom(hold.z * Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) / Math.max(20, hold.far), ...middle({ target: e.target, clientX: (p[0][0] + p[1][0]) / 2, clientY: (p[0][1] + p[1][1]) / 2 })); } else if (z > 1) { x = e.clientX - hold.px; y = e.clientY - hold.py; settle(); }
  });
  for (const k of ['pointerup', 'pointercancel']) wall.addEventListener(k, e => { hands.delete(e.pointerId); const [p] = hands.values(); hold = p ? { px: p[0] - x, py: p[1] - y } : null; });
  wall.addEventListener('wheel', e => { e.preventDefault(); zoom(z * Math.exp(-Math.sign(e.deltaY) * Math.min(80, Math.abs(e.deltaY)) * .003), ...middle(e)); }, { passive: false });
  wall.addEventListener('dblclick', e => zoom(z > 1 ? 1 : 2.5, ...middle(e)));
  wall.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key, a = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[k];
    if (k === '+' || k === '=') zoom(z * 1.3); else if (k === '-') zoom(z / 1.3); else if (k === '0') zoom(1); else if (a && z > 1) { x += a[0] * 60; y += a[1] * 60; settle(); } else if (a && a[0]) step(-a[0]); else return; e.preventDefault();
  });
  addEventListener('resize', () => { if (!look.hidden) settle(); });

  return {
    boxes: [lib, look], back,
    aim(more) { if (more.id && more.id !== lens.id || more.deck && more.deck !== mine()) { z = 1; x = y = 0; } Object.assign(lens, more); },
    // Shows one of the two, or neither. What was looked at stays as it was, so coming back is instant.
    show(mode) { lib.hidden = mode !== 'library'; look.hidden = mode !== 'card'; if (mode === 'library') library(); if (mode === 'card') { inspect(); settle(); } },
    focus(mode) { if (mode === 'library') { const b = went && lib.querySelector(`[data-card="${last}"]`); b ? at(b) : lib.querySelector('h2')?.focus({ preventScroll: true }); } else side.querySelector('h2')?.focus({ preventScroll: true }); },
    empty() { lib.replaceChildren(); wall.replaceChildren(); side.replaceChildren(); tools.replaceChildren(); put = hung = told = ''; gone.clear(); }, reset() { shelf = null; went = false; suit = 'all'; last = CARDS[0]; Object.assign(lens, { id: CARDS[0], deck: null, beside: null, two: false, tab: 'see', from: 'library' }); z = 1; x = y = 0; }
  };
}
