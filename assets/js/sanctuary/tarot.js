// The Tarot Studio. This file has the reading table, the setup of a reading, and the visitor's own readings and spreads. The deck library and the card inspector are in studio.js.
// A reading on the table stays there when the visitor looks at a deck or goes back to the altar (away), until they put it away.
// Chance lives in deck.js and nowhere else: this file shows the order it was given. ui.js lends it the panels and the buttons.
import { DECKS, MOST_PLACES, MOST_SPREADS, MOST_READINGS, reading, spread, newId } from './state.js';
import { CARDS, shuffle, card } from './deck.js';
import { face, back } from './art.js';
import { t, lang, EN, local } from './words.js';
import { rooms, swap } from './studio.js';

const TALL = 1.72, today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); };

export function tarot(ui) {
  const { el, btn, icon, iconBtn, choice, DATA, app, state, save, toast, draw, learn, say, live } = ui, S = () => state();
  let D = null, wait = null, failed = false, view = { at: 'home' }, own = null, at = null, drawn = '', told = '', mode = null;  // mode: which room of the Studio is open, or null
  const holder = el('div', { class: 't-on' }), tilt = btn('', () => { const T = S().tarot; T.view = T.view === 'above' ? 'angle' : 'above'; save(); draw(); }, { class: 't-view' }), board = el('div', { class: 's-board' }, el('div', { class: 't-plane' }, el('div', { class: 't-cloth' }), holder), tilt), side = el('div', { class: 's-read' });
  const tabs = [['table', 'Reading table', 'Table'], ['library', 'Deck library', 'Library'], ['card', 'Card inspector', 'Inspector']].map(([k, long, short]) => el('button', { type: 'button', 'data-mode': k, 'aria-label': t(long), onclick: () => open(k) }, el('span', { class: 'is-long' }, t(long)), el('span', { class: 'is-short' }, t(short))));
  const box = el('section', { class: 's-table is-studio', hidden: true, 'aria-label': t('Tarot Studio') }, el('header', { class: 't-bar' }, el('button', { type: 'button', class: 't-out', 'aria-label': t('Back to the Sanctuary'), title: t('Back to the Sanctuary'), onclick: () => shut() }, icon('leave'), el('span', {}, t('Back to the Sanctuary'))), el('nav', { 'aria-label': t('Tarot Studio') }, tabs)), board, side);
  function load() { wait ??= fetch(DATA.tarot).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => { D = local(d); }).catch(() => { failed = true; wait = null; }).then(() => { if (ui.inside()) draw(); }); }
  const waiting = () => failed ? [el('p', { class: 's-warn' }, t('The cards did not load. Check your connection and try again.')), btn(t('Try again'), () => { failed = false; draw(); }, { class: 's-act' })] : (load(), [el('p', { class: 's-hint' }, t('Fetching the cards'))]);

  /* ---------- Cards ---------- */
  const info = id => D.cards.find(c => c.id === id), name = id => say(info(id).name, info(id).es), way = r => t(r ? 'Reversed' : 'Upright');
  // size: thumb, full or zoom. A deck that has pictures names its files and how wide they are; a deck without them is drawn by art.js. The browser takes the smallest file that is sharp enough.
  const files = (id, deck, size) => { const f = D.decks[deck].files; return f && (size === 'thumb' ? f.thumb : f.full).map(([dir, w]) => [`${f.path}${dir}${id}.webp`, w]); };
  function picture(id, deck, size, missing) {  // If a picture does not arrive, the drawn card takes its place.
    const f = files(id, deck, size); if (!f) return face(id, name(id)); const many = size !== 'full' && f.length > 1, i = el('img', { alt: '', loading: size === 'thumb' ? 'lazy' : 'eager', decoding: 'async', draggable: 'false', width: 100, height: 172, sizes: many && (size === 'thumb' ? '150px' : '440px'), srcset: many && f.map(([u, w]) => `${u} ${w}w`).join(', '), src: f[0][0] });
    i.addEventListener('error', () => { if (i.srcset) { i.removeAttribute('srcset'); i.src = f[0][0]; return; } i.replaceWith(face(id, name(id))); missing?.(); }); return i;
  }
  const deckName = d => say(D.decks[d].name, D.decks[d].es), credit = (k, smith = false) => { const d = D.decks[k]; return el('p', { class: 's-hint' }, smith && [el('a', { href: D.sources[4][2], target: '_blank', rel: 'noopener' }, D.sources[4][0]), el('br')], d.link ? el('a', { href: d.link, target: '_blank', rel: 'noopener', lang: EN(d.credit) }, d.credit) : el('span', { lang: EN(d.credit) }, d.credit)); };
  // What is in the picture belongs to one deck's picture and never to the card: each deck describes its own 78. What the card is about is shared.
  const inPicture = (id, deck, instead) => { const d = D.decks[deck], a = d.art[id]; return el('div', { class: 's-prose s-art', 'data-deck': deck }, el('h4', {}, t('In the picture')), instead && el('p', { class: 's-hint' }, t('Smith’s picture did not arrive, so you see our own drawing of this card.')), el('p', { lang: EN(a.see) }, a.see),
    a.said ? [el('h4', {}, t('What Waite wrote about this picture')), el('p', { lang: EN(a.said) }, `“${a.said}”`)] : [el('h4', {}, t('What the signs stand for')), el('p', { lang: EN(a.signs) }, a.signs)],
    credit(deck, !!a.said)); };
  function shown(id, deck) {  // The large picture and the words that belong to it. If our drawing has to take its place, the words change with it.
    const words = inPicture(id, deck); return [picture(id, deck, 'full', () => words.replaceWith(inPicture(id, 'line', true))), words];
  }
  const cite = s => s.split(/(\[\d+\])/).map(x => /^\[\d+\]$/.test(x) ? el('sup', {}, x) : x);
  // reversed: true or false for a card that was drawn, undefined when just looking.
  function think(id, reversed) {
    const c = info(id); return el('div', { class: 's-prose' }, el('h4', {}, t('To think about')), reversed !== undefined ? el('p', { lang: EN(c.think[+reversed]) }, c.think[+reversed]) : [el('p', {}, el('b', {}, t('Upright') + ': '), el('span', { lang: EN(c.think[0]) }, c.think[0])), el('p', {}, el('b', {}, t('Reversed') + ': '), el('span', { lang: EN(c.think[1]) }, c.think[1]))], el('p', { class: 's-asks', lang: EN(c.ask) }, c.ask), el('p', { class: 's-hint' }, t('Written for this site, before any card was drawn. It is a suggestion, not a message.')));
  }
  function old(id, reversed) {
    const c = info(id), W = c.waite, line = i => W[i] ? el('span', { lang: EN(W[i]) }, `“${W[i]}”`) : t('The book gives no meaning for this card reversed.');
    return el('div', { class: 's-prose' }, reversed === undefined && el('h4', {}, t('What Waite’s book said in 1911')), reversed !== undefined ? el('p', {}, line(+reversed)) : [el('p', {}, el('b', {}, t('Upright') + ': '), line(0)), el('p', {}, el('b', {}, t('Reversed') + ': '), line(1))], el('p', { class: 's-hint' }, t('A fortune-telling book of its time, quoted as it was printed. It speaks of illness, death, money and marriage as if cards could know. They cannot.')),
      c.old && el('p', { class: 's-hint' }, `${t('In the older Marseilles pattern')}: ${c.old}.`), el('p', { class: 's-hint' }, el('a', { href: D.sources[4][2], target: '_blank', rel: 'noopener' }, `${D.sources[4][0]}, ${D.sources[4][1]}`)));
  }
  const about = (id, words, reversed) => [words, think(id, reversed), el('details', { class: 's-old' }, el('summary', {}, t('What Waite’s book said in 1911')), old(id, reversed))];  // What a drawn card says. words: from shown()
  const sources = () => el('section', { class: 's-prose' }, el('h4', {}, t('Sources')), el('ol', {}, D.sources.map(([a, b, u]) => el('li', {}, el('a', { href: u, target: '_blank', rel: 'noopener' }, a), ', ' + b))));
  const L = rooms(ui, { data: () => D, info, name, say, cite: s => cite(s), picture, inPicture, credit: k => credit(k), deckName, think, old, sources, open: (m, more) => open(m, more), onTable: () => R()?.cards.filter(c => c.up).map(c => card(c.c).id) || [], fetch: (id, d) => { const f = files(id, d, 'full'); if (f) new Image().src = f[0][0]; } }); box.append(...L.boxes);

  /* ---------- The reading on the table ---------- */
  const R = () => S().table, on = () => ui.inside() && !S().session && !!(mode || R() && !R().away), now = () => mode || 'table', ours = id => D.spreads.find(s => s.id === id), count = () => R().spread.places.length, laid = () => R().stage === 'laid';
  const place = (r, i) => { const p = r.spread.places[i], o = ours(r.spread.of)?.places[i]; return o ? { name: say(o[0], o[1]), about: o[2] } : { name: p.name || `${t('Place')} ${i + 1}`, about: '' }; };
  const called = r => { const o = ours(r.spread.of); return o ? say(o.name, o.es) : r.spread.name || t('My spread'); };
  function open(m, more = {}) {  // Into a room of the Studio, or from one to another. What is on the table and what was looked at stay as they are.
    const was = on() ? now() : null, r = R(), up = r?.cards.filter(c => c.up) || [];
    if (m === 'card' && !more.id && was === 'table' && up.length) { const c = at != null && r.cards[at].up ? r.cards[at] : up[0]; more = { id: card(c.c).id, deck: r.deck, from: 'table' }; }
    if (m === 'card') L.aim(more); if (was === null) { ui.close(); toast(''); } mode = m; if (m === 'table' && r?.away) { delete r.away; save(); } draw(); m === 'table' ? focus(at != null ? '.t-near,h2' : 'h2') : L.focus(m); if (m !== was) live(t({ table: 'Reading table', library: 'Deck library', card: 'Card inspector' }[m]));
  }
  function shut() { mode = null; if (R()) R().away = true; save(); draw(); ui.out(); if (R()) toast(t('Your reading stays on the table. It is under Cards and signs.')); }
  // A new reading takes the place of one that was left on the table. One that had been kept goes back to where it was kept.
  function make() { const s = S(), was = s.table; if (!was) return toast(''); s.table = null; if (was.kept && put(was)) return toast(''); if (was.cards.length) toast(t('The reading that was on the table is put away.'), () => { s.table = { ...was, away: undefined }; mode = 'table'; at = null; save(); draw(); focus('h2'); }, t('Bring it back')); }
  function begin() {
    const s = S(), mine = own != null && s.spreads[own], o = ours(s.tarot.spread) || D.spreads[0];
    const sp = mine ? spread(mine) : { id: newId(), of: o.id, name: o.name, places: o.places.map(p => ({ name: p[0] })) };
    make(); mode = 'table'; s.table = { id: newId(), when: today(), spread: sp, deck: s.tarot.deck, question: s.tarot.question, cards: [], text: '', stage: 'pile', order: shuffle(s.tarot.reversed), kept: false }; s.tarot.question = ''; at = null;
    save(); ui.close(); draw(); riffle(); focus('h2'); live(t('The cards are shuffled.'));
  }
  const focus = q => side.querySelector(q)?.focus({ preventScroll: true });
  function again() { const r = R(); r.order = shuffle(S().tarot.reversed); r.cards = []; r.stage = 'pile'; save(); draw(); riffle(); live(t('The cards are shuffled.')); }
  function take(code) {  // The visitor's choice from the row, or the next card from the top of the pile
    const r = R(); if (r.cards.length >= count() || r.cards.some(c => c.c === code)) return; r.cards.push({ c: code, up: false, own: '' }); if (r.cards.length === count()) lay(); else { save(); draw(); live(`${t('Card')} ${r.cards.length} ${t('of')} ${count()}`); }
  }
  function lay() { const r = R(); for (const c of r.order) { if (r.cards.length === count()) break; if (!r.cards.some(x => x.c === c)) r.cards.push({ c, up: false, own: '' }); } r.stage = 'laid'; delete r.order; save(); draw(); fly(); focus('h2'); live(t('The cards are on the table, face down.')); }
  function turn(i) { const c = R().cards[i], first = !c.up; c.up = true; at = i; save(); draw(); side.scrollTop = 0; if (first) live(`${place(R(), i).name}: ${name(card(c.c).id)}, ${way(card(c.c).reversed)}`); }
  function look(i) { at = i; draw(); side.scrollTop = 0; focus('h2'); }
  function put(r) { const o = { ...r, kept: undefined, away: undefined }, l = S().readings; if (l.length >= MOST_READINGS) { toast(t('You can keep 100 readings. Delete one first.')); return false; } const k = l.findIndex(x => x.when <= r.when); l.splice(k < 0 ? l.length : k, 0, o); return o; }
  function relay(r) { const s = S(); s.readings.splice(s.readings.indexOf(r), 1); make(); mode = 'table'; s.table = { ...reading(r), stage: 'laid', kept: true }; at = null; save(); ui.close(); draw(); focus('h2'); }  // A kept reading, back on the table
  // For the journal: the name of the spread, the cards and what was written about each. Null until the cards have arrived.
  const tell = r => D ? { name: called(r), lines: r.cards.map((c, i) => [`${place(r, i).name}: ${name(card(c.c).id)}${card(c.c).reversed ? ` (${way(true).toLowerCase()})` : ''}`, c.own]) } : (failed || load(), null);
  function away(keep) {
    const s = S(), r = s.table, before = [...s.readings]; if (keep && !put(r)) return; s.table = null; mode = 'table'; at = null; view = { at: 'home' }; save(); draw(); focus('h2');
    toast(t(keep ? 'Your reading is kept, under Tarot cards.' : r.kept ? 'Reading deleted' : 'The cards are put away.'), () => { s.readings = before; s.table = r; mode = 'table'; save(); draw(); focus('h2'); }, t(keep || r.kept ? 'Undo' : 'Bring them back'));
  }

  function toBook() { const s = S(), o = put(s.table); if (!o) return; s.table = null; mode = null; at = null; view = { at: 'home' }; save(); ui.journal('readings', o); }

  // Where each card lies, in card widths, for the space there is.
  function spots(W, H) {
    const sp = plan(), n = sp.places.length, at = ours(sp.of)?.at, gap = .16, low = n > 1 ? .3 : .16; let w = 0, list = [];
    if (at) { const X = Math.max(...at.map(a => a[0])) + 1, Y = Math.max(...at.map(a => a[1])) + 1;  w = Math.min(W / (X + gap * (X - 1)), H / (Y * TALL + gap * (Y - 1)), 180); list = at.map(([x, y, turned]) => ({ x: x * (1 + gap), y: y * (TALL + gap), turned: !!turned })); }
    else for (let c = 1; c <= n; c++) { const rows = Math.ceil(n / c), k = Math.min(W / (c + gap * (c - 1)), H / (rows * TALL + low * (rows - 1) + (n > 1 ? .12 : 0)), 230); if (k > w + .5) { w = k; list = Array.from({ length: n }, (_, i) => { const row = Math.floor(i / c), in_ = row === rows - 1 ? n - row * c : c; return { x: (i % c) * (1 + gap) + (c - in_) * (1 + gap) / 2, y: row * (TALL + low) }; }); } }
    const wide = (Math.max(...list.map(s => s.x)) + 1) * w, high = (Math.max(...list.map(s => s.y)) + TALL) * w;
    return { w, named: !at && n > 1 && w >= 96, list: list.map(s => ({ ...s, x: s.x * w + (W - wide) / 2, y: s.y * w + (H - high) / 2 })) };
  }
  const chosen = () => { const s = S(), mine = own != null && s.spreads[own], o = ours(s.tarot.spread) || D.spreads[0]; return mine || { of: o.id, places: o.places.map(p => ({ name: p[0] })) }; }, plan = () => R()?.spread || chosen();  // The spread on the table, or the one that is being chosen
  const size = () => [holder.clientWidth, holder.clientHeight];
  const set = (e, x, y, w) => { e.style.cssText = `left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${w.toFixed(1)}px`; };
  function arrange() {
    if (!on() || !D || now() !== 'table' || !holder.firstChild) return; const [W, H] = size(), all = [...holder.firstChild.children], r = R(); if (!W || !H) return;
    if (r?.stage === 'pile') { const w = Math.min(190, W * .42, H * .8 / TALL); all.forEach((e, i) => set(e, (W - w) / 2 + i * .7, (H - w * TALL) / 2 - i * .9, w)); }
    else if (!r || laid()) { const s = spots(W, H); board.classList.toggle('is-named', s.named); all.forEach((e, i) => { set(e, s.list[i].x, s.list[i].y, s.w); e.classList.toggle('is-across', !!s.list[i].turned); }); }
    else { const n = all.length, w = W < 600 ? 54 : 92, h = w * TALL; let rows = 1, per = n; for (; rows < 12; rows++) { per = Math.ceil(n / rows); if ((W - w) / (per - 1) >= 26) break; } const dx = Math.min(44, (W - w) / (per - 1)), dy = rows > 1 ? Math.min(h * 1.08, (H - h) / (rows - 1)) : 0, top = (H - h - dy * (rows - 1)) / 2, left = (W - w - dx * (per - 1)) / 2;
      all.forEach((e, i) => { const row = Math.floor(i / per), k = i % per; set(e, left + k * dx, top + row * dy, w); }); board.dataset.per = per; }
  }
  function build() {
    const r = R(), inner = el('div', { class: 's-spots is-' + (r ? r.stage : 'empty') });
    if (!r) { const sp = plan(); inner.setAttribute('aria-hidden', 'true'); sp.places.forEach((p, i) => inner.append(el('span', { class: 's-tc' }, el('b', {}, place({ spread: sp }, i).name), el('i', {}, i + 1)))); }
    else if (r.stage === 'pile') for (let i = 0; i < 14; i++) inner.append(el('span', { class: 's-tc' }, back()));
    else if (laid()) r.cards.forEach((c, i) => { const b = el('button', { type: 'button', class: 's-tc', onclick: () => turn(i) }, el('span', { class: 's-in' }, el('span', { class: 's-bk' }, back()), el('span', { class: 's-fc' })), el('i', {}, i + 1, el('b', {}, ' ' + place(r, i).name))); inner.append(b); const f = files(card(c.c).id, r.deck, 'full'); if (f) new Image().src = f[0][0]; });
    else { r.order.forEach((c, i) => inner.append(el('button', { type: 'button', class: 's-tc', tabindex: i ? -1 : 0, 'aria-label': `${t('Face down card')} ${i + 1}`, onclick: () => take(c) }, back()))); inner.setAttribute('role', 'group'); inner.setAttribute('aria-label', t('The whole pack, face down. Use the arrow keys to move along it.')); inner.addEventListener('keydown', step); }
    holder.replaceChildren(inner); arrange();
  }
  function step(e) {
    const all = [...holder.firstChild.children], i = all.indexOf(document.activeElement), per = +board.dataset.per, by = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: per, ArrowUp: -per }[e.key]; if (i < 0 || !(by || e.key === 'Home' || e.key === 'End')) return; e.preventDefault();
    let k = e.key === 'Home' ? 0 : e.key === 'End' ? all.length - 1 : i + by; while (all[k]?.disabled) k += Math.sign(by || (e.key === 'End' ? -1 : 1)); if (all[k]) { all[i].tabIndex = -1; all[k].tabIndex = 0; all[k].focus(); }
  }
  function refresh() {  // Bring the cards on the table up to date without making them again, so that a card can be seen turning.
    const r = R(), all = [...holder.firstChild.children]; if (!r) return;
    if (laid()) r.cards.forEach((c, i) => { const e = all[i], k = card(c.c), f = e.querySelector('.s-fc'); if (c.up && !f.firstChild) f.append(picture(k.id, r.deck, 'full')); e.classList.toggle('is-up', c.up); e.classList.toggle('is-reversed', k.reversed && c.up); e.classList.toggle('is-on', i === at); e.setAttribute('aria-label', `${i + 1}. ${place(r, i).name}: ${c.up ? `${name(k.id)}, ${way(k.reversed)}` : t('face down')}`); });
    else if (r.stage === 'pick') { r.order.forEach((c, i) => { const taken = r.cards.some(x => x.c === c); if (taken && !all[i].disabled) { const had = all[i] === document.activeElement; all[i].disabled = true; if (had || all[i].tabIndex === 0) { const n = all.slice(i).find(e => !e.disabled) || all.find(e => !e.disabled); all[i].tabIndex = -1; n.tabIndex = 0; if (had) n.focus({ preventScroll: true }); } } }); }
  }
  const move = (e, frames, more) => ui.still() || !e.animate ? null : e.animate(frames, { easing: 'cubic-bezier(.4,0,.2,1)', fill: 'backwards', ...more });
  function riffle() {  // The two halves come apart and fall back into each other, three times. The order was already settled in deck.js.
    [...board.querySelectorAll('.is-pile>.s-tc')].forEach((e, i, all) => { const left = i % 2, out = `translate(${left ? -62 : 62}%,${-(i % 5) * 1.5}%) rotate(${left ? -7 : 7}deg)`; move(e, [{ transform: 'none' }, { transform: out, offset: .4 }, { transform: out, offset: .5 }, { transform: 'none' }], { duration: 620, iterations: 3, delay: i * 14 }); });
  }
  function fly() { const [W, H] = size(); [...board.querySelectorAll('.is-laid>.s-tc')].forEach((e, i) => { move(e, [{ transform: `translate(${W / 2 - e.offsetLeft - e.offsetWidth / 2}px,${H - e.offsetTop}px) rotate(${i % 2 ? 24 : -24}deg)`, opacity: 0 }, { opacity: 1, offset: .3 }, { transform: e.classList.contains('is-across') ? 'rotate(90deg)' : 'none' }], { duration: 640, delay: i * 90 }); }); }

  const foot = () => el('div', { class: 's-row s-foot' }, btn(t('How the draw works'), () => fair(), { class: 's-link' }), btn(t('Put the cards away'), () => away(false), { class: 's-link' }));
  function words() {  // The words beside the table
    const r = R(); if (!r) return VIEW[view.at](view.id); const n = count(), head = [el('h2', { tabindex: -1 }, called(r)), r.question && el('p', { class: 's-lead' }, r.question)];
    if (r.stage === 'pile') return [...head, el('p', { class: 's-prose' }, t('The pack is shuffled and its order is fixed. Nothing you do from here changes it.')), el('div', { class: 's-stack' }, btn(t(n === 1 ? 'Deal the top card' : 'Deal from the top'), lay, { class: 's-act' }), btn(t(n === 1 ? 'Choose a card yourself' : 'Choose the cards yourself'), () => { r.stage = 'pick'; save(); draw(); board.querySelector('.s-tc')?.focus({ preventScroll: true }); }), btn(t('Shuffle again'), again)), foot()];
    if (r.stage === 'pick') { const k = r.cards.length, p = place(r, k); return [...head, el('p', { class: 's-kind' }, `${t('Choose card')} ${k + 1} ${t('of')} ${n}`), el('h3', {}, p.name), p.about && el('p', { class: 's-prose' }, p.about), el('div', { class: 's-stack' }, btn(t(k ? 'Deal the rest for me' : 'Deal them for me'), lay), btn(t('Shuffle again'), again)), foot()]; }
    if (at != null) {
      const c = r.cards[at], k = card(c.c), p = place(r, at), next = r.cards.findIndex((x, i) => i > at && !x.up), [pic, seen] = c.up ? shown(k.id, r.deck) : [];
      return [el('div', { class: 's-back-row' }, btn([icon('leave'), t(n === 1 ? 'Back' : 'All the cards')], () => { const was = at; at = null; draw(); side.scrollTop = 0; (side.querySelectorAll('.s-thing-name')[was] || side.querySelector('h2'))?.focus({ preventScroll: true }); }, { class: 's-link s-back' }), n > 1 && el('span', {}, `${at + 1} ${t('of')} ${n}`), n > 1 && iconBtn('left', t('Previous card'), () => look(at - 1), { disabled: at === 0 }), n > 1 && iconBtn('right', t('Next card'), () => look(at + 1), { disabled: at === n - 1 })),
        el('p', { class: 's-kind' }, p.name), p.about && el('p', { class: 's-hint' }, p.about),
        ...(c.up ? [el('div', { class: 's-shown' }, el('button', { type: 'button', class: 's-pic t-near', 'aria-label': `${t('Look closer')}: ${name(k.id)}`, title: t('Look closer'), onclick: () => open('card') }, pic), el('div', {}, el('h2', { tabindex: -1 }, name(k.id)), el('p', { class: 's-hint' }, say(D.suits[k.id[0]].name, D.suits[k.id[0]].es), el('br'), k.reversed ? t('Drawn reversed. The picture here is the right way up.') : t('Upright')), btn(t('Look closer'), () => open('card'), { class: 's-link' }))), ...about(k.id, seen, k.reversed),
          el('label', { class: 's-field' }, t('What you see in it'), el('textarea', { rows: 3, maxlength: 1000, value: c.own, oninput: e => { c.own = e.target.value; save(); } })), n === 1 && ending(r), next >= 0 && el('div', { class: 't-dock' }, btn(`${t('Turn the next card')}: ${place(r, next).name}`, () => { turn(next); focus('h2'); }, { class: 's-act' }))]
          : [el('h2', { tabindex: -1 }, t('Still face down')), btn(t('Turn it over'), () => { turn(at); focus('h2'); }, { class: 's-act' })])];
    }
    return [...head, ours(r.spread.of)?.note && el('details', { class: 's-old' }, el('summary', {}, t('About this spread')), el('p', { class: 's-prose' }, ours(r.spread.of).note)),
      el('ol', { class: 's-things' }, r.cards.map((c, i) => el('li', {}, el('button', { type: 'button', class: 's-thing-name', onclick: () => { c.up ? look(i) : turn(i); focus('h2'); } }, el('b', {}, `${i + 1}. ${place(r, i).name}`), el('span', {}, c.up ? name(card(c.c).id) + (card(c.c).reversed ? `, ${t('Reversed').toLowerCase()}` : '') : t('Turn it over')))))),
      r.cards.some(c => !c.up) && el('div', { class: 's-stack' }, btn(t(n === 1 ? 'Turn it over' : 'Turn them all over'), () => { if (n === 1) { turn(0); return focus('h2'); } r.cards.forEach(c => { c.up = true; }); save(); draw(); side.scrollTop = 0; focus('h2'); live(r.cards.map((c, i) => `${place(r, i).name}: ${name(card(c.c).id)}`).join('. ')); })), ending(r)];
  }
  const ending = r => !r.cards.some(c => c.up) ? foot() : el('div', { class: 's-ending' }, el('label', { class: 's-field' }, t('Anything you want to remember?'), el('textarea', { rows: 3, maxlength: 4000, value: r.text, oninput: e => { r.text = e.target.value; save(); } }), el('small', {}, t('Only in this browser.'))), el('div', { class: 's-stack' }, btn(t('Keep this reading'), () => away(true), { class: r.cards.every(c => c.up) ? 's-act' : '' }), btn(t('Keep it and write in your journal'), toBook)), el('div', { class: 's-row s-foot' }, btn(t('How the draw works'), () => fair(), { class: 's-link' }), btn(t(r.kept ? 'Delete this reading' : 'Put away without keeping'), () => away(false), { class: 's-link' })));
  const fair = () => learn({ name: 'How the draw works', es: 'Cómo funciona el sorteo', kind: 'ours', text: D.fair, heading: t('Check it yourself'), here: t('The shuffle is a short, open file on this site, and our test deals thousands of packs to see that no card or place is favored.'), sources: [], links: [['assets/js/sanctuary/deck.js', t('The code of the shuffle')]] });

  function sync() {  // Called by every redraw. True while the Studio is open.
    const show = on(), m = now(); app.classList.toggle('in-studio', show); if (box.hidden === show) { box.hidden = !show; drawn = told = ''; if (!show) { holder.replaceChildren(); side.replaceChildren(); L.empty(); } } if (!show) return false;
    tabs.forEach(b => b.dataset.mode === m ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')); board.hidden = side.hidden = !!D && m !== 'table'; box.dataset.cloth = S().cloth;
    if (!D) { told = drawn = ''; holder.replaceChildren(); L.show(null); side.replaceChildren(el('h2', { tabindex: -1 }, t('Tarot Studio')), ...waiting()); return true; }
    L.show(m === 'table' ? null : m); if (m !== 'table') return true;
    const r = R(), above = S().tarot.view === 'above', flat = r?.stage === 'pick', b = r ? r.id + r.stage + (r.stage === 'pile' ? r.order[0] + r.order[1] : '') : JSON.stringify(chosen()); board.classList.toggle('is-angle', !above && !flat); tilt.hidden = flat; tilt.textContent = t(above ? 'See it at an angle' : 'See it from above');
    if (b !== drawn) { build(); drawn = b; } else arrange(); refresh();
    const w = r ? [r.id, r.stage, at, r.kept, ...r.cards.map(c => c.c + c.up)].join() : JSON.stringify([view, own, S().spreads, S().readings.length, { ...S().tarot, question: '', view: '' }]); if (w !== told) { swap(side, words()); told = w; }
    return true;
  }

  /* ---------- The panel ---------- */
  const go = (where, id, more) => { view = { at: where, id, ...more }; draw(); if (on()) { side.scrollTop = 0; return focus('.s-view,h2'); } const p = app.querySelector('.s-panel'); p.scrollTop = 0; p.querySelector('.s-view')?.focus({ preventScroll: true }); };
  const home = (label = t(on() ? 'A new reading' : 'Tarot cards'), where = 'home', id) => btn([icon('leave'), label], () => go(where, id), { class: 's-link s-back' }), head = text => el('h3', { class: 's-view', tabindex: -1 }, text), when = r => r.when ? new Date(r.when + 'T12:00').toLocaleDateString(lang, { dateStyle: 'medium' }) : '';
  const decks = () => choice(t('Deck'), 'deck', DECKS.map(d => [d, deckName(d)]), S().tarot.deck, v => { S().tarot.deck = v; save(); draw(); });
  const VIEW = {
    home: () => {
      const s = S(), T = s.tarot, mine = own != null && s.spreads[own]; if (!mine) own = null; const o = ours(T.spread) || D.spreads[0];
      const room = on(), waits = !room && R();  // The same setup stands in the panel and beside the empty table
      return [...(room ? [el('h2', { tabindex: -1 }, t('A new reading'))] : ui.hub(t('Tarot cards'))), el('p', { class: 's-hint' }, t('Pictures to think with. Cards cannot tell the future, and these do not claim to.')),
        waits && el('div', { class: 't-waits' }, el('p', {}, el('b', {}, t('A reading is on the table')), waits.question || called(waits)), btn(t('Go on with your reading'), () => open('table'), { class: 's-act' })),
        el('label', { class: 's-field' }, t('A question, if you have one'), el('textarea', { rows: 2, maxlength: 300, value: T.question, oninput: e => { T.question = e.target.value; save(); } }), el('small', {}, t('Questions that start with “what” or “how” work better than “will I”.'))),
        el('div', {}, choice(t('Spread'), 'spread', [...D.spreads.map(x => [x.id, say(x.name, x.es)]), ...s.spreads.map((x, i) => [String(i), x.name || t('My spread')])], mine ? String(own) : o.id, v => { if (/^\d+$/.test(v)) own = +v; else { own = null; T.spread = v; } save(); draw(); }), el('p', { class: 's-hint s-after' }, mine ? mine.places.map((p, i) => p.name || `${t('Place')} ${i + 1}`).join(', ') : say(o.about, o.aboutEs)),
          el('div', { class: 's-row' }, mine ? btn(t('Edit this spread'), () => go('spread', own), { class: 's-link' }) : btn(t('Make your own spread'), () => { if (s.spreads.length >= MOST_SPREADS) return toast(t('You can keep 20 spreads. Delete one first.')); s.spreads.push(spread({ name: '', places: [{ name: '' }, { name: '' }, { name: '' }] })); own = s.spreads.length - 1; save(); go('spread', own); }, { class: 's-link' }))),
        el('div', {}, decks(), el('div', { class: 's-peek', 'aria-hidden': 'true' }, ['m17', 'c02', 'm18', 'w13'].map(id => picture(id, T.deck, 'thumb'))), btn(t('Look through all 78 cards'), () => open('library'), { class: 's-link' })),
        el('label', { class: 's-tick' }, el('input', { type: 'checkbox', checked: T.reversed, onchange: e => { T.reversed = e.target.checked; save(); } }), t('Let cards come up reversed')),
        el('div', { class: 's-stack' }, !room && !waits && btn(t('Open the Tarot Studio'), () => open('table')), s.readings.length > 0 && btn(`${t('Your readings')} (${s.readings.length})`, () => go('readings')), btn(t('How the draw works'), fair), btn(t('Where tarot comes from'), () => learn('tarot'))),
        el('div', { class: 't-dock' }, btn(t('Shuffle the cards'), begin, { class: waits ? 't-plain' : 's-act' }))];
    },
    readings: () => { const s = S(); return [home(), head(t('Your readings')), el('p', { class: 's-hint' }, t('Only in this browser. They are part of the file you can save under Journal.')), el('ul', { class: 's-notes' }, s.readings.map(r => el('li', {}, el('b', {}, r.question || called(r)), el('span', {}, [when(r), r.question && called(r)].filter(Boolean).join(', ')), el('p', { class: 's-names' }, r.cards.map(c => name(card(c.c).id)).join(', ')), r.text && el('p', {}, r.text), el('div', { class: 's-row' },
      btn(t('Lay it out again'), () => relay(r), { class: 's-link', 'aria-label': `${t('Lay it out again')}: ${r.question || called(r)}` }),
      btn(t('Delete'), () => { const i = s.readings.indexOf(r); s.readings.splice(i, 1); save(); s.readings.length ? draw() : go('home'); toast(t('Reading deleted'), () => { s.readings.splice(i, 0, r); save(); draw(); }); }, { class: 's-link', 'aria-label': `${t('Delete')}: ${r.question || called(r)}` })))))]; },
    spread: i => { const s = S(), x = s.spreads[i]; if (!x) { view = { at: 'home' }; return VIEW.home(); } const P = x.places, shift = (a, b) => { P.splice(b, 0, ...P.splice(a, 1)); save(); draw(); }, line = (label, o, extra) => el('label', { class: 's-field' }, label, el('input', { maxlength: 60, value: o.name, autocomplete: 'off', oninput: e => { o.name = e.target.value; save(); }, ...extra }));
      return [home(), head(t('Your own spread')), el('p', { class: 's-hint' }, t('Name each place with what it stands for. It is saved as you write.')), line(t('Name'), x), el('ol', { class: 's-edit' }, P.map((p, k) => el('li', {}, el('header', {}, line(`${t('Place')} ${k + 1}`, p), iconBtn('back', `${t('Move up')}, ${t('place')} ${k + 1}`, () => shift(k, k - 1), { disabled: !k }), iconBtn('forward', `${t('Move down')}, ${t('place')} ${k + 1}`, () => shift(k, k + 1), { disabled: k === P.length - 1 }), iconBtn('close', `${t('Remove')}, ${t('place')} ${k + 1}`, () => { P.splice(k, 1); save(); draw(); }, { disabled: P.length === 1 }))))),
        el('div', { class: 's-stack' }, P.length < MOST_PLACES ? btn(t('Add a place'), () => { P.push({ name: '' }); save(); draw(); app.querySelector('.s-edit>li:last-child input').focus(); }) : el('p', { class: 's-hint' }, t('A spread can have 12 places.'))), el('div', { class: 's-row' }, btn(t('Done'), () => go('home'), { class: 's-act' }), btn(t('Delete this spread'), () => { s.spreads.splice(i, 1); own = null; save(); go('home'); toast(t('Spread deleted'), () => { s.spreads.splice(i, 0, x); save(); draw(); }); }, { class: 's-link' }))]; }
  };
  addEventListener('resize', arrange);
  // One card inside a guided practice: its picture, its name and what to think about
  const one = code => { const c = card(code), deck = S().tarot.deck; return D ? el('div', { class: 's-drew', 'data-card': c.id }, el('div', { class: c.reversed ? 'is-turned' : '' }, picture(c.id, deck, 'thumb')), el('div', {}, el('h3', {}, name(c.id), el('small', {}, way(c.reversed))), think(c.id, c.reversed))) : el('div', { class: 's-drew' }, waiting()); };
  return { one, relay, tell, box, sync, open, waits: () => !!R(), panel: () => D ? VIEW[view.at](view.id).filter(Boolean) : waiting(), reset() { view = { at: 'home' }; at = null; own = null; mode = null; L.reset(); }, moved() { if (view.at === 'spread') view = { at: 'home' }; at = null; own = null; },
    esc() { if (!on()) return false; if (now() === 'card') L.back(); else if (now() === 'library') shut(); else if (at != null && R() && laid()) { at = null; draw(); focus('h2'); } else if (!R() && view.at !== 'home') go('home'); else shut(); return true; }, on };
}
