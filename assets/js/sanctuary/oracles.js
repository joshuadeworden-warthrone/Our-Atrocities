// The panel for cards and signs: the tarot, and the other ways that people have asked questions. Four of them can be cast here, one is only looked into, three can be tried and understood, and the rest are only described.
// Chance lives in deck.js, the drawings and the arithmetic in signs.js, the words in data/sanctuary-divination.json and data/sanctuary-iching.json.
import { tarot } from './tarot.js';
import { CASTS, WAYS, MOST_CASTS, done, newId, late } from './state.js';
import { mix, line as throwLine, dots } from './deck.js';
import { oracle, rune, blank, hexagram, coins, chart, figure, whole, lines, turned, make, line, ring } from './signs.js';
import { back } from './art.js';
import { sun } from './moon.js';
import { t, lang, EN, local } from './words.js';

const pad = n => String(n).padStart(2, '0'), day = d => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(pad).join('-');
const ROLE = ['Mother', 'Mother', 'Mother', 'Mother', 'Daughter', 'Daughter', 'Daughter', 'Daughter', 'Niece', 'Niece', 'Niece', 'Niece', 'Right Witness', 'Left Witness', 'Judge'];
const LATIN = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', CHEIRO = [1, 2, 3, 4, 5, 8, 3, 5, 1, 1, 2, 3, 4, 5, 7, 8, 1, 2, 3, 4, 6, 6, 6, 5, 1, 7];
const GREEK = Object.fromEntries([...'αβγδεϛζηθικλμνξοπϙρστυφχψωϡ'].map((c, i) => [c, (i % 9 + 1) * 10 ** Math.floor(i / 9)])), HEBREW = Object.fromEntries([...'אבגדהוזחטיכלמנסעפצקרשת'].map((c, i) => [c, i < 9 ? i + 1 : i < 18 ? (i - 8) * 10 : (i - 17) * 100])), FINAL = { ך: 'כ', ם: 'מ', ן: 'נ', ף: 'פ', ץ: 'צ' };

export function sums(text) {  // How each system counts a word. For numerology, and for its test
  const flat = text.normalize('NFD').replace(/\p{M}/gu, ''), low = [...flat.toLowerCase().replace(/ς/g, 'σ')], out = [], sum = l => l.reduce((s, [, n]) => s + n, 0);
  const digits = n => { const all = [n]; while (n > 9) { n = [...String(n)].reduce((s, c) => s + +c, 0); all.push(n); } return all; };
  const latin = [...flat.toUpperCase()].filter(c => LATIN.includes(c)), greek = low.filter(c => GREEK[c]), hebrew = low.map(c => FINAL[c] || c).filter(c => HEBREW[c]);
  if (latin.length) for (const [id, f] of [['modern', c => LATIN.indexOf(c) % 9 + 1], ['cheiro', c => CHEIRO[LATIN.indexOf(c)]]]) { const l = latin.map(c => [c, f(c)]); out.push({ id, letters: l, totals: digits(sum(l)) }); }
  if (greek.length) { const l = greek.map(c => [c, GREEK[c]]); out.push({ id: 'greek', letters: l, totals: [sum(l)] }); }
  if (hebrew.length) { const l = hebrew.map(c => [c, HEBREW[c]]); out.push({ id: 'hebrew', letters: l, totals: [sum(l)] }); }
  return out;
}
// The constellation behind the sun. The list gives where each begins in 2021; the borders move slowly against the equinox, about one degree in 72 years.
export function behind(ms, stars) { const at = sun(ms), drift = (new Date(ms).getUTCFullYear() - 2021) * .01397; let k = stars.length - 1; stars.forEach((s, i) => { if (at >= s[2] + drift) k = i; }); return { at, sign: Math.floor(at / 30), stars: k, drift }; }
// A weight on a thread whose upper end moves a little: how far the weight swings each way, in millimeters, after some seconds.
export const THREAD = .25, HAND = .0005, OWN = Math.sqrt(9.81 / THREAD);
export function swing(p, dt, how) {
  const w = how === 'off' ? OWN * 1.5 : OWN, A = how === 'hold' ? 0 : HAND; for (let left = dt; left > 0; left -= .002) { const h = Math.min(.002, left); p.v += h * (-9.81 / THREAD * Math.sin(p.a) - 2 * .008 * OWN * p.v + A * w * w / THREAD * Math.sin(w * p.t) * Math.cos(p.a)); p.a += h * p.v; p.t += h; }
  p.hand = A * Math.sin(w * p.t); return p;
}

export function oracles(ui) {
  const { el, btn, icon, iconBtn, choice, DATA, app, state, save, toast, draw, learn, say, live, still } = ui, S = () => state();
  let view = { at: 'hub' }, D = null, I = null, question = '', many = 1, way = 'coins', into = 0, at = null, told = '', drawn = '', failed = false, wait = {}, date = '', word = '', how = 'hold';
  const box = el('section', { class: 's-table is-cast', hidden: true, 'aria-label': t('What you cast') }), board = el('div', { class: 's-board' }), side = el('div', { class: 's-read' }); box.append(board, side);
  const go = (where, id) => { view = { at: where, id }; draw(); const p = app.querySelector('.s-panel'); p.scrollTop = 0; p.querySelector('.s-view')?.focus({ preventScroll: true }); };
  const home = (label = t('Cards and signs'), where = 'hub', id) => btn([icon('leave'), label], () => go(where, id), { class: 's-link s-back' }), head = text => el('h3', { class: 's-view', tabindex: -1 }, text);
  const T = tarot({ ...ui, home: () => { view = { at: 'tarot' }; ui.home(); }, hub: name => [home(), head(name)] });

  const get = (name, put) => { wait[name] ??= fetch(DATA[name]).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(local).then(put).catch(() => { failed = true; wait[name] = null; }).then(() => { if (ui.inside()) draw(); }); };
  const needs = kind => { if (failed) return false; if (!D) get('divination', d => { D = d; }); if (kind === 'iching' && !I) get('iching', d => { I = d.hexagrams; }); return !!D && (kind !== 'iching' || !!I); };
  const waiting = () => failed ? [el('p', { class: 's-warn' }, t('This did not load. Check your connection and try again.')), btn(t('Try again'), () => { failed = false; draw(); }, { class: 's-act' })] : [el('p', { class: 's-hint' }, t('Fetching the words and signs'))];
  // Looking into a dark surface and the pendulum in one's own hand (asking.js) are fetched when someone opens them.
  let A = null, coming = null, lost = false; const more = put => { if (A) return put(A); if (!lost) coming ??= late('asking').then(async m => { const a = m.asking(ui); await a.styles; A = a; }).catch(() => { lost = true; }).then(() => { coming = null; told = ''; drawn = ''; if (ui.inside()) draw(); });
    return lost ? [el('p', { class: 's-warn' }, t('This did not load. Check your connection and try again.')), btn(t('Try again'), () => { lost = false; drawn = told = ''; draw(); }, { class: 's-act' })] : el('p', { class: 's-hint' }, t('Fetching the words and signs')); };
  const INTO = [[say('Dark mirror', 'Espejo oscuro'), 'mirror'], [say('Bowl of water', 'Cuenco de agua'), 'bowl']];
  const sys = id => D.systems.find(s => s.id === id), nameOf = x => say(x.name, x.es), kindOf = x => say(...DATA.kinds[x.kind]), when = c => c.when ? new Date(c.when + 'T12:00').toLocaleDateString(lang, { dateStyle: 'medium' }) : '';
  const english = () => lang === 'es' && el('p', { class: 's-hint' }, t('Legge’s book is quoted in English, as it was printed.'));
  const origins = id => learn({ ...sys(id), heading: t('On this page') });
  const fair = id => learn({ name: 'How chance works here', es: 'Cómo funciona el azar aquí', kind: 'ours', text: sys(id).fair, heading: t('Check it yourself'), here: t('All chance comes from one short, open file on this site. Our test runs it thousands of times to see that each result comes as often as it should.'), sources: [], links: [['assets/js/sanctuary/deck.js', t('The code of the shuffle')]] });

  /* ---------- What each sign says ---------- */
  const hex = got => I.findIndex(h => h.lines === lines(got)), hexName = i => `${i + 1}. ${say(I[i].name, I[i].es)}`, fig = rows => D.geomancy.find(f => f.rows === rows.join(''));
  const list = kind => kind === 'iching' ? I : D[kind], pic = (kind, i) => kind === 'oracle' ? oracle(i, say(D.oracle[i].name, D.oracle[i].es)) : kind === 'runes' ? rune(i) : kind === 'iching' ? hexagram([...I[i].lines].map(n => 8 - n)) : figure(D.geomancy[i].rows);
  const title = (kind, i) => { const x = list(kind)[i]; return kind === 'oracle' ? nameOf(x) : kind === 'runes' ? `${x.name}: ${say(x.sense, x.es)}` : kind === 'iching' ? hexName(i) : `${x.name}: ${say(x.sense, x.es)}`; };
  const suggest = () => el('p', { class: 's-hint' }, t('Written for this site, before anything was cast. It is a suggestion, not a message.'));
  const link = ([, by, url]) => el('a', { href: url, target: '_blank', rel: 'noopener' }, by);
  function about(kind, i, changing) {  // changing: the lines that change, for a figure of the I Ching that was cast
    const x = list(kind)[i];
    if (kind === 'oracle') return el('div', { class: 's-prose' }, el('h4', {}, t('To think about')), el('p', {}, say(x.think, x.thinkEs)), el('p', { class: 's-asks' }, say(x.ask, x.askEs)), suggest());
    if (kind === 'runes') return el('div', { class: 's-prose' }, el('p', {}, `${t('The letter')} ${x.sound}.`), x.name[0] === '*' && el('p', { class: 's-hint' }, t('An asterisk marks a name that scholars have worked out from later ones.')), el('h4', {}, t('In the Old English poem')), el('blockquote', {}, el('p', { lang: EN(x.verse) }, x.verse), el('cite', {}, t('Translated by Bruce Dickins, 1915'))), el('h4', {}, t('To think about')), el('p', { class: 's-asks', lang: EN(x.ask) }, x.ask), suggest(), x.note && [el('h4', {}, t('Misuse')), el('p', { lang: EN(x.note[0]) }, x.note[0]), el('p', { class: 's-hint' }, link(x.note))]);
    if (kind === 'geomancy') return el('div', { class: 's-prose' }, el('p', {}, `${t('In the book of 1655 it goes with')}: ${say(x.planet, x.planetEs)}.`), el('p', { class: 's-hint' }, t('We name the figure and leave it there. The old books turn it into forecasts of illness, money and marriage, and it cannot know any of them.')));
    const say1 = k => el('li', { value: k + 1, lang: EN(x.text[k]) }, x.text[k]);
    return el('div', { class: 's-prose' }, el('p', { class: 's-hint' }, `${x.zh}, ${x.py}. ${t('Legge writes')} ${x.legge}.`), el('h4', {}, t('The text of the figure')), el('blockquote', {}, el('p', { lang: EN(x.judgment) }, x.judgment), el('cite', {}, t('Translated by James Legge, 1882'))),
      changing ? changing.length > 0 && [el('h4', {}, t(changing.length === 1 ? 'The line that changes' : 'The lines that change')), el('ol', { class: 's-lines' }, changing.map(say1))] : [el('h4', {}, t('The six lines, from the bottom up')), el('ol', { class: 's-lines' }, x.text.map((_, k) => say1(k)))],
      el('h4', {}, t('To think about')), el('p', { class: 's-asks', lang: EN(x.ask) }, x.ask), suggest());
  }

  /* ---------- What is on the table ---------- */
  const R = () => S().cast, on = () => ui.inside() && !!R() && !R().away && !T.on() && !S().session, focus = q => side.querySelector(q)?.focus({ preventScroll: true }), pieces = r => r.kind === 'oracle' || r.kind === 'runes';
  const placeOf = (r, i) => say(...D.places[r.got.length][i]);
  // What is on the table can be left lying while the visitor goes back to the altar, and is taken up again from the panel.
  function aside() { R().away = true; at = null; save(); draw(); ui.out(); toast(t('It stays on the table. You find it under Cards and signs.')); }
  function resume() { delete R().away; save(); ui.close(); toast(''); draw(); focus('h2'); }
  function replace() {  // Something new takes its place. What had been kept goes back to where it was kept, and the rest can be brought back.
    const s = S(), was = s.cast; toast(''); if (!was) return; s.cast = null; if (was.kept && s.casts.length < MOST_CASTS) { const k = s.casts.findIndex(x => x.when <= was.when); s.casts.splice(k < 0 ? s.casts.length : k, 0, { ...was, kept: false, away: undefined }); return; }
    if (was.got.length) toast(t('What was on the table is put away.'), () => { s.cast = { ...was, away: undefined }; at = null; save(); ui.close(); draw(); focus('h2'); }, t('Bring it back'));
  }
  function toBook() { const s = S(), r = s.cast; if (s.casts.length >= MOST_CASTS) return toast(t('You can keep 100 of these. Delete one first.')); const o = { ...r, kept: false }, k = s.casts.findIndex(x => x.when <= r.when); s.casts.splice(k < 0 ? s.casts.length : k, 0, o); s.cast = null; at = null; view = { at: 'hub' }; save(); ui.journal('casts', o); }
  function begin(kind) {
    replace();  // An offer to bring back what was there before ends here
    const got = kind === 'scrying' ? [into] : kind === 'iching' ? [] : kind === 'geomancy' ? Array.from({ length: 16 }, () => dots()) : mix(24).slice(0, many);
    S().cast = { id: newId(), kind, when: day(new Date()), question, got, text: '', kept: false, ...(kind === 'iching' ? { way } : kind === 'geomancy' || kind === 'scrying' ? {} : { open: got.map(() => false) }) }; question = ''; at = null;
    save(); ui.close(); draw(); arrive(); focus('h2'); live(kind === 'scrying' ? INTO[into][0] : t(kind === 'geomancy' ? 'The chart is ready.' : kind === 'iching' ? 'Throw the first line.' : 'They are on the table, face down.'));
  }
  function turn(i) { const r = R(); if (!r.open[i]) live(`${placeOf(r, i)}: ${title(r.kind, r.got[i])}`); r.open[i] = true; at = i; save(); draw(); side.scrollTop = 0; focus('h2'); }
  function throwOne(all) { const r = R(); do r.got.push(throwLine(r.way)); while (all && r.got.length < 6); save(); draw(); const v = r.got.at(-1); if (r.got.length < 6) { live(`${t('Line')} ${r.got.length}: ${lineName(v)}`); (side.querySelector('.s-act'))?.focus({ preventScroll: true }); } else { side.scrollTop = 0; focus('h2'); live(`${t('The figure is complete')}: ${hexName(hex(r.got))}`); } }
  const lineName = v => t({ 6: 'broken, changing', 7: 'whole', 8: 'broken', 9: 'whole, changing' }[v]);
  function away(keep) {
    const s = S(), r = s.cast, before = [...s.casts]; if (keep) { if (s.casts.length >= MOST_CASTS) return toast(t('You can keep 100 of these. Delete one first.')); const k = s.casts.findIndex(x => x.when <= r.when); s.casts.splice(k < 0 ? s.casts.length : k, 0, { ...r, kept: false }); }
    s.cast = null; at = null; view = { at: 'system', id: r.kind }; save(); draw(); ui.home();
    toast(t(keep ? 'Kept, under Cards and signs.' : r.kept ? 'Deleted' : 'Put away.'), () => { s.casts = before; s.cast = r; save(); draw(); focus('h2'); }, t(keep || r.kept ? 'Undo' : 'Bring it back'));
  }
  const move = (e, frames, more) => still() || !e.animate ? null : e.animate(frames, { easing: 'cubic-bezier(.4,0,.2,1)', fill: 'backwards', ...more });
  // The stones roll out of their bag, the cards come off the pack one after the other, and a chart is written from right to left. What came was settled before anything moves.
  function arrive() {
    const W = board.clientWidth, H = board.clientHeight, kind = R()?.kind; if (kind === 'scrying') return void move(board.firstChild, [{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 1400 });
    board.querySelectorAll('.o-piece,.o-fig').forEach((e, i) => { const x = e.offsetLeft + e.offsetWidth / 2, y = e.offsetTop + e.offsetHeight / 2;
      if (kind === 'runes') move(e, [{ transform: `translate(${W * .96 - x}px,${H * .3 - y}px) rotate(${i % 2 ? 400 : -380}deg) scale(.5)`, opacity: 0 }, { opacity: 1, offset: .15 }, { transform: `translate(${(i - 1) * 9}px,-12px) rotate(${i % 2 ? 26 : -22}deg)`, offset: .78 }, { transform: 'none' }], { duration: 1150 + i * 130, delay: i * 150, easing: 'cubic-bezier(.2,.6,.3,1)' });
      else if (kind === 'oracle') move(e, [{ transform: `translate(${W * .04 - x}px,${H * .36 - y}px) rotate(-9deg) scale(.55)`, opacity: 0 }, { opacity: 1, offset: .12 }, { transform: 'translateY(-16px) rotate(2deg) scale(1.02)', offset: .8 }, { transform: 'none' }], { duration: 820, delay: 120 + i * 240 });
      else move(e, [{ transform: 'translateY(26px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, delay: i * 70 }); });
  }

  function build(r) {
    box.dataset.kind = r.kind;
    if (r.kind === 'scrying') return el('div', { class: 'o-gaze' }, more(a => a.surface(r.got[0])));
    if (pieces(r)) return el('div', { class: `o-pieces is-${r.kind}${r.got.length === 1 ? ' is-one' : ''}` }, r.got.map((g, i) => el('button', { type: 'button', class: 'o-piece', onclick: () => turn(i) }, el('span', { class: 's-in' }, el('span', { class: 's-bk' }, r.kind === 'oracle' ? back() : blank(g)), el('span', { class: 's-fc' })), r.got.length > 1 && el('i', {}, i + 1))));
    if (r.kind === 'geomancy') return el('div', { class: 'o-chart', role: 'group', 'aria-label': t('The chart, read from right to left') }, chart(r.got).map((rows, i) => el('button', { type: 'button', class: 'o-fig', 'data-n': i, 'aria-label': `${roleOf(i)}: ${fig(rows).name}`, onclick: () => { at = i; draw(); side.scrollTop = 0; focus('h2'); } }, figure(rows), el('span', {}, roleOf(i)))));
    return el('div', { class: 'o-hexes' });
  }
  const roleOf = i => t(ROLE[i]) + (i < 12 ? ` ${i % 4 + 1}` : '');
  function refresh(r) {
    if (r.kind === 'scrying') return; if (pieces(r)) [...board.firstChild.children].forEach((e, i) => { const f = e.querySelector('.s-fc'), up = r.open[i]; if (up && !f.firstChild) f.append(pic(r.kind, r.got[i])); e.classList.toggle('is-up', up); e.classList.toggle('is-on', i === at); e.setAttribute('aria-label', `${i + 1}. ${placeOf(r, i)}: ${up ? title(r.kind, r.got[i]) : t('face down')}`); });
    else if (r.kind === 'geomancy') [...board.firstChild.children].forEach((e, i) => e.classList.toggle('is-on', i === at));
    else { const full = r.got.length === 6, moves = full && r.got.some(v => v === 6 || v === 9), one = (got, name) => el('figure', {}, hexagram(got), el('figcaption', {}, name)), last = r.got.at(-1);
      board.firstChild.replaceChildren(...[el('div', { class: 'o-pair' }, one(r.got, full ? hexName(hex(r.got)) : `${r.got.length} / 6`), moves && [el('span', { class: 'o-to', 'aria-hidden': 'true' }, icon('right')), one(turned(r.got), hexName(hex(turned(r.got))))]), !full && r.way === 'coins' && el('div', { class: 'o-coins' }, last && coins(last))].filter(Boolean));
      if (last && !full) board.querySelectorAll('.o-coins svg').forEach((e, i) => move(e, [{ transform: 'translateY(-60px) rotateX(720deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 520, delay: i * 80 })); }
  }

  const foot = r => el('div', { class: 's-row s-foot' }, r.kind === 'scrying' ? btn(say('Why people see things', 'Por qué se ven cosas'), () => origins(r.kind), { class: 's-link' }) : btn(t('How chance works here'), () => fair(r.kind), { class: 's-link' }), btn(t(r.kept ? 'Delete this' : 'Put it away without keeping'), () => away(false), { class: 's-link' }));
  const ending = r => !done(r) ? foot(r) : el('div', { class: 's-ending' }, el('label', { class: 's-field' }, r.kind === 'scrying' ? say('What came to mind?', '¿Qué te vino a la mente?') : t('What do you make of it?'), el('textarea', { rows: 3, maxlength: 4000, value: r.text, oninput: e => { r.text = e.target.value; save(); } }), el('small', {}, t('Only in this browser.'))), el('div', { class: 's-stack' }, btn(t('Keep this'), () => away(true), { class: 's-act' }), btn(t('Keep it and write in your journal'), toBook)), foot(r));
  const steps = (n, label) => el('div', { class: 's-back-row' }, btn([icon('leave'), label], () => { at = null; draw(); side.scrollTop = 0; focus('h2'); }, { class: 's-link s-back' }), el('span', {}, `${at + 1} ${t('of')} ${n}`), iconBtn('left', t('Previous'), () => { at--; draw(); focus('h2'); }, { disabled: at === 0 }), iconBtn('right', t('Next'), () => { at++; draw(); focus('h2'); }, { disabled: at === n - 1 }));
  function words(r) {
    const s = sys(r.kind), top = [el('h2', { tabindex: -1 }, nameOf(s)), r.question && el('p', { class: 's-lead' }, r.question)], n = r.got.length;
    if (pieces(r)) {
      if (n === 1 && r.open[0]) at = 0;
      if (at != null) { const g = r.got[at], next = r.open.findIndex((o, i) => !o && i > at), x = D[r.kind][g];
        return [n > 1 && steps(n, t('All of them')), r.question && n === 1 && el('p', { class: 's-hint' }, r.question), n > 1 && el('p', { class: 's-kind' }, placeOf(r, at)), ...(r.open[at] ? [el('h2', { tabindex: -1 }, r.kind === 'oracle' ? nameOf(x) : x.name), el('p', { class: 's-hint' }, r.kind === 'oracle' ? say(x.see, x.seeEs) : say(x.sense, x.es)), r.kind !== 'oracle' && english(), about(r.kind, g), next >= 0 && btn(`${t('Turn over the next')}: ${placeOf(r, next)}`, () => turn(next), { class: 's-act' }), n === 1 && ending(r)] : [el('h2', { tabindex: -1 }, t('Still face down')), btn(t('Turn it over'), () => turn(at), { class: 's-act' })])]; }
      return [...top, el('p', { class: 's-prose' }, t('What came is fixed. Nothing you do from here changes it.')), el('ol', { class: 's-things' }, r.got.map((g, i) => el('li', {}, el('button', { type: 'button', class: 's-thing-name', onclick: () => turn(i) }, el('b', {}, `${i + 1}. ${placeOf(r, i)}`), el('span', {}, r.open[i] ? title(r.kind, g) : t('Turn it over')))))), ending(r)];
    }
    if (r.kind === 'iching') {
      if (n < 6) return [...top, el('p', { class: 's-kind' }, `${t('Line')} ${n + 1} ${t('of')} 6`), el('p', { class: 's-prose' }, t(n ? 'The lines are built from the bottom up. A line marked in gold is changing.' : 'Six lines, from the bottom up. Take your time between them, if you like.')), n > 0 && el('ol', { class: 's-prose' }, r.got.map(v => el('li', {}, `${lineName(v)} (${v})`))), el('div', { class: 's-stack' }, btn(t(r.way === 'coins' ? 'Throw three coins' : 'Find the next line'), () => throwOne(), { class: 's-act' }), btn(t(n ? 'Do the rest for me' : 'Do all six for me'), () => throwOne(true))), foot(r)];
      const a = hex(r.got), z = hex(turned(r.got)), changing = r.got.map((v, i) => v === 6 || v === 9 ? i : -1).filter(i => i >= 0), x = I[z];
      return [el('p', { class: 's-kind' }, nameOf(s)), el('h2', { tabindex: -1 }, hexName(a)), r.question && el('p', { class: 's-lead' }, r.question), english(), about('iching', a, changing), changing.length ? el('details', { class: 's-old' }, el('summary', {}, `${t('It changes into')} ${hexName(z)}`), about('iching', z, [])) : el('p', { class: 's-hint' }, t('No line is changing, so there is no second figure.')), ending(r)];
    }
    if (r.kind === 'scrying') return [el('p', { class: 's-kind' }, nameOf(s)), el('h2', { tabindex: -1 }, INTO[r.got[0]][0]), r.question && el('p', { class: 's-lead' }, r.question),
      el('div', { class: 's-prose' }, el('p', {}, say('Sit so that you are comfortable, and let your eyes rest on the dark part. You do not have to search for anything.', 'Siéntate con comodidad y deja que tus ojos descansen en la parte oscura. No tienes que buscar nada.')), el('p', {}, say('There is no time to keep. Only the light moves. If shapes or thoughts come, they come from you.', 'No hay ningún tiempo que cumplir. Solo se mueve la luz. Si llegan formas o pensamientos, vienen de ti.')), el('p', {}, say('If it becomes unpleasant, look away and turn on a light.', 'Si resulta desagradable, aparta la vista y enciende una luz.'))), ending(r)];
    const all = chart(r.got);
    if (at != null) { const x = fig(all[at]), from = at < 4 ? `${t('Lines')} ${at * 4 + 1}–${at * 4 + 4}: ${r.got.slice(at * 4, at * 4 + 4).map(v => `${v} ${t(v % 2 ? 'odd' : 'even')}`).join(', ')}.` : at < 8 ? `${t('Taken sideways from the four Mothers: their row')} ${at - 3}.` : `${roleOf((at - 8) * 2)} + ${roleOf((at - 8) * 2 + 1)}. ${t('An odd sum gives one point, an even sum two.')}`;
      return [steps(15, t('The whole chart')), el('p', { class: 's-kind' }, roleOf(at)), el('h2', { tabindex: -1 }, x.name), el('p', { class: 's-hint' }, say(x.sense, x.es)), el('div', { class: 's-prose' }, el('h4', {}, t('Where it comes from')), el('p', {}, from)), about('geomancy', D.geomancy.indexOf(x))]; }
    return [...top, el('p', { class: 's-prose' }, t('Sixteen lines of dots were made by chance. Everything in the chart follows from them. It is read from right to left, and from the top down. Choose a figure to see how it was made.')),
      el('p', { class: 's-prose' }, `${t('The Judge, at the bottom, is')} ${fig(all[14]).name}: ${say(fig(all[14]).sense, fig(all[14]).es).toLowerCase()}. ${t('It has an even number of points, as every Judge must.')}`),
      el('details', { class: 's-old' }, el('summary', {}, t('The sixteen lines')), el('ol', { class: 'o-dots' }, r.got.map(v => el('li', {}, el('span', { 'aria-hidden': 'true' }, '•'.repeat(v)), ` ${v}, ${t(v % 2 ? 'odd' : 'even')}`)))), ending(r)];
  }
  function sync() {
    const tarotOn = T.sync(), show = !tarotOn && on(); app.classList.toggle('has-table', tarotOn || show); if (box.hidden === show) { box.hidden = !show; drawn = told = ''; if (!show) { board.replaceChildren(); side.replaceChildren(); } } if (!show) return tarotOn;
    const r = R(); if (!needs(r.kind)) { told = drawn = ''; board.replaceChildren(); side.replaceChildren(...waiting()); return true; }
    if (r.id !== drawn) { board.replaceChildren(build(r)); drawn = r.id; told = ''; }
    const w = [r.id, at, r.kept, ...r.got, ...(r.open || [])].join(); if (w !== told) { refresh(r); side.replaceChildren(...words(r).flat(9).filter(x => x != null && x !== false && x !== '')); told = w; } return true;
  }

  /* ---------- To try and understand: no chance, and nothing kept ---------- */
  const entry = (x, onclick, sign) => el('li', {}, el('button', { type: 'button', class: 's-thing-name' + (sign ? ' has-sign' : ''), onclick }, sign && el('i', { class: 'o-sign', 'aria-hidden': 'true' }, sign), el('b', {}, nameOf(x)), el('span', {}, say(x.line ?? x.when, x.lineEs ?? x.whenEs))));
  const glyph = (d, ...more) => make('svg', { viewBox: '-20 -20 40 40' }, line(d, { 'stroke-width': 1.5 }), ...more), GOLD = { fill: '#d9b979' };
  const SIGNS = { oracle: () => oracle(3, ''), runes: () => rune(1), iching: () => hexagram([7, 8, 7, 7, 8, 7]), geomancy: () => figure([1, 2, 1, 1]), pendulum: () => glyph('M-12-15H12M0-15L6 6', make('path', { d: 'M6 5L10 10L8 17L3 11Z', ...GOLD })), astrology: () => glyph(ring(0, 0, 16) + ring(0, 0, 9) + 'M9 0H16M-9 0H-16M0 9V16M0-9V-16', make('circle', { r: 3, ...GOLD })), scrying: () => glyph(ring(0, 0, 15) + ring(0, 0, 11), make('circle', { cx: -4, cy: -4, r: 1.6, ...GOLD }), make('circle', { cx: 4, cy: -4, r: 1.6, ...GOLD })), numerology: () => glyph('M-13-9L-9-13V9M-13 9H-5M0-7Q0-13 6-13T12-7Q12-3 0 9H13') };
  function pendulum() {
    const hands = choice(t('The hand'), 'hand', [['own', say('Is yours: hold it', 'Es la tuya: sujétalo')], ['hold', t('Holds still')], ['in', t('Moves half a millimeter, in time')], ['off', t('Moves half a millimeter, out of time')]], how, v => { how = v; draw(); });
    if (how === 'own') return [hands, more(a => a.held())].flat();
    const N = 250, svg = make('svg', { viewBox: '-110 -22 220 300', class: 'o-pendulum', role: 'img', 'aria-label': t('A weight on a thread, held by a hand') }), trace = line('', { opacity: .4, 'stroke-dasharray': '3 4' }), thread = line('', { stroke: '#d8ccb6', 'stroke-width': 1 }), bob = make('path', { d: 'M0-9L6 0L0 20L-6 0Z', fill: '#c9a05c' }), hand = make('path', { d: 'M-46-14Q-22-22-4-10L6-5Q9 1 3 3L-10 1Q-26 8-46 4Z', fill: '#7a5a44' });
    svg.append(line('M-60 254H60', { opacity: .25 }), trace, thread, bob, hand);
    const out = el('p', { class: 's-clock', role: 'status' }), show = (p, most) => { const x = p.hand * 1000, bx = x + N * Math.sin(p.a), by = N * Math.cos(p.a); thread.setAttribute('d', `M${x} 0L${bx} ${by}`); bob.setAttribute('transform', `translate(${bx} ${by}) rotate(${-p.a * 57.3})`); hand.setAttribute('transform', `translate(${x} 0)`); trace.setAttribute('d', most > .5 ? `M${-most} ${Math.sqrt(N * N - most * most)}Q0 ${N + 3} ${most} ${Math.sqrt(N * N - most * most)}` : ''); };
    const tell = mm => { const text = `${t('The weight swings')} ${mm < 1.5 ? mm.toLocaleString(lang, { maximumFractionDigits: 1, minimumFractionDigits: 1 }) : Math.round(mm)} mm ${t('each way')}`; if (out.textContent !== text) out.textContent = text; };
    const p = { a: 0, v: 0, t: 0, hand: 0 };
    if (still()) { swing(p, 90, how); let most = 0; for (let i = 0; i < 400; i++) { swing(p, .005, how); most = Math.max(most, Math.abs(N * Math.sin(p.a))); } for (let i = 0; i < 400 && Math.abs(N * Math.sin(p.a)) < most * .97; i++) swing(p, .005, how); show(p, most); tell(most); }
    else { let last = 0, most = 0, high = 0, since = 0; const frame = now => { if (!svg.isConnected) return; const dt = last ? Math.min(1, (now - last) / 1000) : 0; last = now; swing(p, dt, how); high = Math.max(high, Math.abs(N * Math.sin(p.a))); since += dt; if (since > 2) { most = high; high = since = 0; tell(most); } show(p, most); requestAnimationFrame(frame); }; tell(0); show(p, 0); requestAnimationFrame(now => { requestAnimationFrame(frame); }); }
    return [hands, svg, out, el('p', { class: 's-hint' }, t({ hold: 'With a truly still hand, nothing happens. No real hand is this still.', in: 'The hand moves in the thread’s own rhythm, about once a second. Each small push adds to the last. Give it half a minute.', off: 'The hand moves just as far, but too fast for the thread. The pushes work against each other.' }[how]), still() && ' ' + t('Movement is off, so you see where it ends up after a minute and a half.'))];
  }
  function sky() {
    const now = new Date(); date ||= day(now); const d = new Date(date + 'T12:00'), b = behind(+d, D.stars), P = (deg, r) => { const a = (180 + deg) * Math.PI / 180; return [r * Math.cos(a), -r * Math.sin(a)].map(n => n.toFixed(2)).join(' '); };
    const slice = (from, to, r, R, on) => { const big = (to - from + 360) % 360 > 180 ? 1 : 0; return make('path', { d: `M${P(from, r)}L${P(from, R)}A${R} ${R} 0 ${big} 0 ${P(to, R)}L${P(to, r)}A${r} ${r} 0 ${big} 1 ${P(from, r)}Z`, fill: on ? '#8e2226' : '#1c1511', stroke: '#d9b979', 'stroke-width': on ? 1.1 : .5 }); };
    const text = (deg, r, s) => { const [x, y] = P(deg, r).split(' '), e = make('text', { x, y, 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': 6.6, fill: '#ecd9b0' }); e.textContent = s; return e; }, start = i => D.stars[i % 13][2] + b.drift, mid = i => { const f = start(i), w = (start(i + 1) - f + 360) % 360; return f + w / 2; };
    const svg = make('svg', { viewBox: '-104 -104 208 208', class: 'o-sky', role: 'img', 'aria-label': t('Two rings: outside the twelve signs, inside the thirteen constellations, and a line to the sun') }, ...D.signs.map((_, i) => slice(i * 30, i * 30 + 30, 76, 100, i === b.sign)), ...D.stars.map((_, i) => slice(start(i), start(i + 1), 46, 72, i === b.stars)), ...D.signs.map((s, i) => text(i * 30 + 15, 88, say(...s).slice(0, 3))), ...D.stars.map((s, i) => text(mid(i), 59, say(s[0], s[1]).slice(0, 3))), make('path', { d: `M0 0L${P(b.at, 102)}`, stroke: '#f3d58f', 'stroke-width': 1.2 }), make('circle', { r: 5, fill: '#5d7f95' }), make('circle', { r: 4.4, fill: '#f3d58f', cx: P(b.at, 38).split(' ')[0], cy: P(b.at, 38).split(' ')[1] }));
    const days = () => { const y = d.getFullYear(), out = []; let was = behind(+new Date(y, 0, 0, 12), D.stars).stars; for (let i = 1; i <= 366; i++) { const x = new Date(y, 0, i, 12); if (x.getFullYear() !== y) break; const k = behind(+x, D.stars).stars; if (k !== was) out.push([k, x]); was = k; } return out; };
    return [el('label', { class: 's-field' }, t('A day'), el('input', { type: 'date', min: '1900-01-01', max: '2100-12-31', value: date, onchange: e => { if (e.target.value >= '1900-01-01' && e.target.value <= '2100-12-31') { date = e.target.value; draw(); } } }), el('small', {}, t('From 1900 to 2100. It is not saved.'))), svg,
      el('div', { class: 'o-found', role: 'status' }, el('dl', { class: 'o-two' }, el('div', {}, el('dt', {}, t('The sign in astrology')), el('dd', {}, say(...D.signs[b.sign]))), el('div', {}, el('dt', {}, t('The stars behind the sun')), el('dd', {}, say(D.stars[b.stars][0], D.stars[b.stars][1]))))),
      el('p', { class: 's-hint' }, t('At noon where you are. The outer ring is the twelve signs, all the same size. The inner ring is the thirteen constellations that the sun passes. The small circle in the middle is the Earth.')),
      el('details', { class: 's-old' }, el('summary', {}, `${t('When the sun enters each constellation in')} ${d.getFullYear()}`), el('ul', { class: 's-prose' }, days().map(([k, x]) => el('li', {}, `${say(D.stars[k][0], D.stars[k][1])}: ${x.toLocaleDateString(lang, { day: 'numeric', month: 'long' })}`))), el('p', { class: 's-hint' }, t('Give or take a day.')))];
  }
  const SYSTEM = { modern: ['Modern numerology', 'A to I are 1 to 9, and then it starts again. The digits are added until one is left.'], cheiro: ['“Chaldean” numerology', 'Made popular by Cheiro. No letter is 9. The digits are added until one is left.'], greek: ['Greek isopsephy', 'The number that each Greek letter stood for. The sum stays as it is.'], hebrew: ['Hebrew gematria', 'The number that each Hebrew letter stands for. The sum stays as it is.'] };
  function count() {
    const out = el('div', { class: 'o-sums', role: 'status' }), show = () => { const all = sums(word), two = all.filter(x => x.id === 'modern' || x.id === 'cheiro').map(x => x.totals.at(-1)); out.replaceChildren(...all.map(x => el('section', {}, el('h4', {}, t(SYSTEM[x.id][0])), el('p', { class: 'o-letters', dir: x.id === 'hebrew' ? 'rtl' : 'ltr' }, x.letters.map(([c, n]) => el('span', {}, c, el('small', {}, n)))), el('p', { class: 's-clock' }, x.totals.join(' → ')), el('p', { class: 's-hint' }, t(SYSTEM[x.id][1])))), two.length ? el('p', { class: 's-prose' }, t(two[0] === two[1] ? 'This time both modern systems end on the same number. That happens about once in nine times by chance.' : 'The same word, two modern systems, two different numbers.')) : word.trim() ? el('p', { class: 's-hint' }, t('No system here counts these letters. Try Latin, Greek or Hebrew letters.')) : ''); };
    show(); return [el('label', { class: 's-field' }, t('A word or a name'), el('input', { maxlength: 40, value: word, autocomplete: 'off', oninput: e => { word = e.target.value; show(); } }), el('small', {}, t('Latin, Greek or Hebrew letters. It is not saved and not sent.'))), el('div', { class: 's-row' }, ['Remembrance', 'Αρμονία', 'חי'].map(w => btn(w, () => { word = w; draw(); }, { class: 's-link' }))), out];
  }
  const TRY = { pendulum, astrology: sky, numerology: count };

  /* ---------- The panel ---------- */
  const names = c => c.kind === 'scrying' ? INTO[c.got[0]][0] : c.kind === 'iching' ? [hexName(hex(c.got)), c.got.some(v => v === 6 || v === 9) && hexName(hex(turned(c.got)))].filter(Boolean).join(' → ') : c.kind === 'geomancy' ? `${t('Judge')}: ${fig(chart(c.got)[14]).name}` : c.got.map(g => c.kind === 'oracle' ? nameOf(D.oracle[g]) : D.runes[g].name).join(', ');
  function relay(c) { const s = S(); s.casts.splice(s.casts.indexOf(c), 1); replace(); s.cast = { ...c, id: newId(), kept: true }; at = null; save(); ui.close(); draw(); focus('h2'); }
  const tell = c => needs(c.kind) ? { name: nameOf(sys(c.kind)), lines: [[names(c), '']] } : null;  // For the journal. Null until the words have arrived.
  const VIEW = {
    hub: () => {  // What chance decides, what is only shown to be understood, and what is only described stand apart.
      const s = S(), ok = needs(), list = by => el('ul', { class: 's-things' }, by), row = id => entry(sys(id), () => go('system', id), SIGNS[id]?.()), r = s.cast, chance = D ? D.systems.filter(x => !TRY[x.id] && x.id !== 'scrying') : [];
      return [el('p', { class: 's-hint' }, t('Ways that people have asked questions, each with its own history. Nothing here can tell the future or claims to.')),
        r && el('div', { class: 't-waits' }, el('p', {}, el('b', {}, t('Still on the table')), r.question || (D ? nameOf(sys(r.kind)) : '')), btn(t('Go on with it'), resume, { class: 's-act' })),
        el('section', {}, el('h3', {}, t('Drawn by chance')), el('p', { class: 's-hint' }, t('Honest chance decides what comes, and you decide what to make of it.')), list([entry({ name: 'Tarot cards', es: 'Cartas del tarot', line: 'All 78 cards, two decks, and spreads of your own', lineEs: 'Las 78 cartas, dos barajas y tus propias tiradas' }, () => go('tarot'), back()), ...chance.map(x => row(x.id))])),
        ...(ok ? [el('section', {}, el('h3', {}, say('To look into', 'Para mirar dentro')), el('p', { class: 's-hint' }, say('No chance and no signs. What comes to mind comes from you.', 'Sin azar y sin signos. Lo que te viene a la mente viene de ti.')), list(row('scrying'))),
          el('section', {}, el('h3', {}, t('To try and understand')), el('p', { class: 's-hint' }, t('No chance and no answers. Each one shows how something works.')), list(Object.keys(TRY).map(row))),
          el('section', {}, el('h3', {}, t('Only to read about')), el('p', { class: 's-hint' }, t('Some belong to people who train for years, or to a faith that is alive today.')), list(entry({ name: 'Older and living ways', es: 'Maneras antiguas y vivas', line: `${D.history.length} ways, described and not imitated`, lineEs: `${D.history.length} maneras, descritas y no imitadas` }, () => go('history')))),
          s.casts.length > 0 && el('div', { class: 's-stack' }, btn(`${t('What you kept')} (${s.casts.length})`, () => go('kept')))] : waiting())]; },
    system: id => {
      if (!needs(id)) return [home(), ...waiting()]; const x = sys(id), cards = id === 'oracle' || id === 'runes', top = [home(), el('div', {}, head(nameOf(x)), el('p', { class: 's-kind' }, `${kindOf(x)}. ${t('On this page')}: ${say(...DATA.kinds.simulation).toLowerCase()}`))], from = btn(t('Where this comes from'), () => origins(id));
      if (TRY[id]) return [...top, el('p', { class: 's-hint' }, t('To try and understand. It gives no answers.')), ...TRY[id](), el('div', { class: 's-stack' }, from)];
      return [...top, el('p', { class: 's-hint' }, t('Something to think with. It cannot tell the future, and it does not claim to.')), id === 'iching' && english(),
        el('label', { class: 's-field' }, t('A question, if you have one'), el('textarea', { rows: 2, maxlength: 300, value: question, oninput: e => { question = e.target.value; } }), el('small', {}, t('Questions that start with “what” or “how” work better than “will I”.'))),
        cards && choice(t('How many'), 'many', [['1', t('One')], ['3', t('Three')]], String(many), v => { many = +v; }), id === 'scrying' && choice(say('Into what', 'En qué'), 'into', INTO.map(([n], i) => [String(i), n]), String(into), v => { into = +v; }), id === 'iching' && choice(t('With what'), 'way', WAYS.map(w => [w, t({ coins: 'Three coins', yarrow: 'Yarrow stalks' }[w])]), way, v => { way = v; }),
        btn(id === 'scrying' ? say('Sit down before it', 'Siéntate delante') : t({ oracle: 'Shuffle the cards', runes: 'Mix the stones', iching: 'Begin with the first line', geomancy: 'Make the sixteen lines' }[id]), () => begin(id), { class: 's-act' }),
        el('div', { class: 's-stack' }, id !== 'scrying' && btn(t({ oracle: 'Look through all 24 cards', runes: 'Look through all 24 runes', iching: 'Look through all 64 figures', geomancy: 'Look through all 16 figures' }[id]), () => go('all', id)), id !== 'scrying' && btn(t('How chance works here'), () => fair(id)), from)];
    },
    all: id => { if (!needs(id)) return [home(), ...waiting()]; const x = sys(id); return [home(nameOf(x), 'system', id), head(t({ oracle: 'All 24 cards', runes: 'All 24 runes', iching: 'All 64 figures', geomancy: 'All 16 figures' }[id])), el('ul', { class: 'o-grid is-' + id }, list(id).map((_, i) => el('li', {}, el('button', { type: 'button', 'aria-label': title(id, i), title: title(id, i), onclick: () => go('one', [id, i]) }, pic(id, i)))))]; },
    one: ([id, i]) => { if (!needs(id)) return [home(), ...waiting()]; const x = list(id)[i]; return [el('div', { class: 's-back-row' }, home(t('All of them'), 'all', id), el('span', {}), iconBtn('left', t('Previous'), () => go('one', [id, i - 1]), { disabled: !i }), iconBtn('right', t('Next'), () => go('one', [id, i + 1]), { disabled: i === list(id).length - 1 })), el('div', { class: 'o-big is-' + id }, pic(id, i)), el('div', {}, head(id === 'runes' ? x.name : id === 'geomancy' ? x.name : title(id, i)), el('p', { class: 's-kind' }, id === 'oracle' ? say(x.see, x.seeEs) : id === 'iching' ? '' : say(x.sense, x.es))), id === 'iching' && english(), about(id, i)]; },
    history: () => needs() ? [home(), head(t('Older and living ways')), el('p', { class: 's-hint' }, t('Only described here. Some belong to people who train for years, or to a faith that is alive today.')), el('ul', { class: 's-things' }, D.history.map(x => entry(x, () => learn({ ...x, heading: t('On this page') }))))] : [home(), ...waiting()],
    kept: () => { const s = S(); if (!needs(s.casts.some(c => c.kind === 'iching') ? 'iching' : '')) return [home(), ...waiting()];
      return [home(), head(t('What you kept')), el('p', { class: 's-hint' }, t('Only in this browser. They are part of the file you can save under Journal.')), el('ul', { class: 's-notes' }, s.casts.map(c => { const label = c.question || nameOf(sys(c.kind)); return el('li', {}, el('b', {}, label), el('span', {}, [when(c), c.question && nameOf(sys(c.kind))].filter(Boolean).join(', ')), el('p', { class: 's-names' }, names(c)), c.text && el('p', {}, c.text), el('div', { class: 's-row' },
        btn(t('Open it again'), () => relay(c), { class: 's-link', 'aria-label': `${t('Open it again')}: ${label}` }),
        btn(t('Delete'), () => { const i = s.casts.indexOf(c); s.casts.splice(i, 1); save(); s.casts.length ? draw() : go('hub'); toast(t('Deleted'), () => { s.casts.splice(i, 0, c); save(); draw(); }); }, { class: 's-link', 'aria-label': `${t('Delete')}: ${label}` }))); }))]; },
    tarot: () => T.panel()
  };
  const start = () => { view = { at: 'hub' }; at = null; };
  // What the table in the room is laid with: what is being cast, or what is open in the panel
  const asks = () => T.on() || view.at === 'tarot' ? 'tarot' : on() ? R().kind : view.at === 'system' || view.at === 'all' ? view.id : view.at === 'one' ? view.id[0] : null;
  return { one: T.one, aside, asks, casting: on, relay, tell, reading: T.relay, tellReading: T.tell, boxes: [T.box, box], sync, on: () => T.on() || on(), panel: () => VIEW[view.at](view.id).flat(9).filter(Boolean), about(id) { if (needs()) return origins(id); go('system', id); ui.home(); }, system: id => needs() ? sys(id) : null, waiting, tarot() { T.reset(); view = { at: 'tarot' }; }, see(id, where = 'system') { T.reset(); view = { at: where, id }; },
    reset() { T.reset(); start(); question = word = date = ''; how = 'hold'; }, moved() { T.moved(); at = null; told = ''; if (view.at === 'kept' && !S().casts.length) view = { at: 'hub' }; }, esc() { if (T.esc()) return true; if (!on()) return false; if (at != null && !(pieces(R()) && R().got.length === 1)) { at = null; draw(); focus('h2'); } else aside(); return true; } };
}
