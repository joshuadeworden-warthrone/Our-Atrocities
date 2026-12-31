// The Altar panel. In Practice the things on the altar can be used and looked at, and nothing can be moved by accident. In Build they can be added, moved, changed and taken away.
// Everything the picture can do is also here as buttons and lists. What a visitor makes is kept by state.js; this file keeps only which part of the panel is open, and the steps to undo.
import { TYPES, SIZES, LEANS, BURNS, late, CLOTHS, SURFACES, MOST, MOST_PHOTO, clean, freeSpot, settle, carry, shift, riders, reach, touching, altarFile, altarFrom } from './state.js';
import { t, lang, EN } from './words.js';

export const CELL = .05, MOST_STEPS_BACK = 60;
// What a thing does, in a sentence, for the catalogue
const USE = { light: 'Light it and put it out by itself. It stays as you left it.', fill: 'Fill it with water, or empty it.', ring: 'Ring it. The sound is made by the page.', open: 'Open it, close it, and read your journal from it.', cards: 'Opens the tarot.', oracle: 'Opens our own deck of 24 cards.', runes: 'Opens the runes, with their history.', iching: 'Opens the I Ching, where three coins are thrown.', pendulum: 'Swings, and opens the page on how a pendulum works.',
  trace: 'Draws one ring of light in the air. It is only a picture of a gesture.', cover: 'Lay a cloth over it, or take it off.', sky: 'Shows where the sun or the moon stands today, worked out on your device.', study: 'Opens our research on the traditions.', texts: 'Opens the I Ching in James Legge’s translation of 1882.', write: 'Opens a new page in your journal.', sweep: 'Sweeps once, with a soft sound made by the page. It is only a picture of a gesture.', key: 'Opens the page on how a pendulum works. A key on a cord moves for the same reason.' };
const MORE = { beads: 'Count on them, one bead at a time.', note: 'Write on it. Only you can see it.', name: 'Write a name on it. Only you can see it.', frame: 'Put in a photograph and a name. Both stay in this browser.', plaque: 'Put a few words on it. Only you can see them.', memorial: 'Light it, and write a name on its label.', plate: 'Set out bread, fruit, grain or petals.', mortar: 'Turn the pestle, with a soft sound made by the page. Dried herbs, seeds or petals can lie in it.', jar: 'Keep dried herbs, seeds, petals, salt or resin in it.', tray: 'Smaller things stand on it and move with it.', step: 'Smaller things stand on it, higher than the rest.' };
const FINISH = { ivory: 'Ivory', white: 'White', gold: 'Gold', red: 'Red', blue: 'Blue', green: 'Green', black: 'Black', brass: 'Brass', silver: 'Silver', bronze: 'Bronze', copper: 'Copper', clay: 'Clay', glass: 'Glass', brown: 'Brown', clear: 'Clear', rose: 'Rose', violet: 'Violet', smoke: 'Smoky', gray: 'Gray', dark: 'Dark', pale: 'Pale', wood: 'Wood', stone: 'Stone', quartz: 'Quartz' }, HOLDS = { none: 'Nothing', bread: 'Bread', fruit: 'Fruit', grain: 'Grain', petals: 'Petals', herbs: 'Dried herbs', seeds: 'Seeds', salt: 'Salt', resin: 'Pale resin', gum: 'Dark resin' };
const TOP = { own: 'As the place has it', marble: 'Marble', slate: 'Slate', oak: 'Oak', walnut: 'Walnut' }, STANDS = ['tray', 'step'];

export async function shrink(file) {  // A small square picture, made on the visitor's device. The file itself is not kept and nothing is sent.
  const img = await createImageBitmap(file), c = document.createElement('canvas'), k = Math.min(1, 440 / Math.min(img.width, img.height)); c.width = c.height = Math.round(Math.min(img.width, img.height) * k); c.getContext('2d').drawImage(img, (c.width - img.width * k) / 2, (c.height - img.height * k) / 2, img.width * k, img.height * k); img.close();
  let url, q = .86; do { url = c.toDataURL('image/jpeg', q); q -= .1; } while (url.length > MOST_PHOTO && q > .1); if (url.length > MOST_PHOTO) throw new Error('too big'); return url;
}

export function altar(ui) {
  const { el, btn, icon, iconBtn, choice, DATA, save, draw, toast, say, live, learn, find, called, nameOf, faith, about, told, spot, use, relay } = ui, S = ui.state, room = ui.room;
  let mode = 'use', grid = false, several = false, view = null, shown = 'all', extra = false, finer = false, small = false, ali = null; const group = new Set(), past = [], ahead = [];
  const building = () => mode === 'build' && !S().session, list = () => S().things;

  // What a beginner does not need stands behind one button, which stays open for the visit once someone opens it.
  const more = (id, label, open, flip, body) => [el('button', { type: 'button', class: 's-link s-more', 'aria-expanded': String(open), 'data-more': id, onclick: () => { flip(); draw(); } }, t(label)), open && body];

  const aid = () => { ali ??= late('align').then(m => { ali = m; if (finer) draw(); }, () => { ali = null; }); return ali.pull ? ali : null; };  // How things line up comes when something is first moved.

  /* ---------- Undo ---------- */
  // A step back brings back what stood where, in what material and on which top and cloth. Flames and written words stay as they are now.
  const snap = () => ({ things: list().map(o => ({ ...o })), cloth: S().cloth, surface: S().surface });
  function keep(was) { ali?.show?.(room()); past.push(was); if (past.length > MOST_STEPS_BACK) past.shift(); ahead.length = 0; }
  const forget = () => { past.length = ahead.length = 0; group.clear(); };
  function put(was) { for (const o of was.things) { const now = find(o.id); if (now) { o.on = now.on; if (now.text != null) o.text = now.text; } } const held = ui.chosen(); Object.assign(S(), was); relay(); if (held && find(held)) ui.pick(held); tidy(); draw(); }
  function step(from, to, word) { if (!building() || !from.length) return; to.push(snap()); put(from.pop()); live(t(word));
    if (document.activeElement === document.body) ui.app.querySelector('.s-tools button:enabled')?.focus({ preventScroll: true }); }  // The button that was pressed may have nothing left to do, and a button that is off loses its place.
  const undo = () => step(past, ahead, 'One step back'), redo = () => step(ahead, past, 'One step forward again');
  function attempt(work, refused = 'There is no room there.') {  // Do something that may not fit. When it does not, all is as before.
    const was = snap(); if (work() === false) { for (const o of was.things) { const now = find(o.id); if (now) Object.assign(now, { x: o.x, z: o.z, turn: o.turn }); } toast(t(refused)); return false; } keep(was); return true;
  }
  const done = (all, how) => { for (const o of all) room()?.sync(o, how); save(); draw(); };

  /* ---------- One thing ---------- */
  const near = v => Math.round(v / CELL) * CELL, load = o => [o, ...riders(list(), o)];
  function move(o, dx, dz) {
    if (group.size > 1 && group.has(o.id)) return moveAll(dx, dz); const all = load(o), x = o.x, z = o.z; const by = grid && Math.hypot(dx, dz) > .02; if (by) { dx = Math.sign(dx) * CELL; dz = Math.sign(dz) * CELL; }
    if (attempt(() => carry(list(), o, by ? near(x + dx) : x + dx, by ? near(z + dz) : z + dz) && Math.hypot(o.x - x, o.z - z) >= .004)) { done(all); stands(o); }
  }
  function stands(o) { const a = aid(); if (a) a.show(room(), list(), o, 1600); live(`${called(o)}, ${spot(o)}${a ? a.told(list(), o, called, say) : ''}`); }  // Where it stands now, seen and said
  function put_(o, at) { if (at && attempt(() => carry(list(), o, at.x, at.z))) { done(load(o)); stands(o); } }
  function turn(o, by) { keep(snap()); for (const a of group.size > 1 && group.has(o.id) ? chosen() : [o]) { a.turn = (a.turn + by) % 360; room()?.sync(a); } save(); draw(); }
  function add(type, of, how = 'build') {
    const at = list().length < MOST && freeSpot(list(), type); if (!at) return toast(t('The altar is full. Remove something first.'));
    keep(snap()); mode = how; const o = clean({ things: [{ type, of, ...at, on: false }] }).things[0]; list().push(o); room()?.add(o); save(); ui.choose(o.id, !view); toast(`${called(o)} ${t('added')}, ${spot(o)}`);
  }
  function like(o, at, more) { const c = clean({ things: [{ ...o, ...at, ...more }] }).things[0]; delete c.made; delete c.kit; delete c.as; list().push(c); room()?.add(c); return c; }
  function copy(o) { const at = list().length < MOST && freeSpot(list(), o.type, o, o.size); if (!at) return toast(t('The altar is full. Remove something first.')); keep(snap()); const c = like(o, at); save(); ui.choose(c.id, true); toast(`${called(c)} ${t('added')}, ${spot(c)}`); }
  function twin(all) {  // The same things on the other side, as in a mirror. All of them, or none.
    const from = all.filter(o => Math.abs(o.x) > .02), want = from.map(o => ({ ...o, id: 'new' + o.id, x: -o.x, turn: -o.turn }));
    if (!from.length) return toast(t('It stands in the middle, so it has no other side.')); if (list().length + want.length > MOST) return toast(t('The altar is full. Remove something first.'));
    if (want.some(c => list().some(b => touching(b, c)))) return toast(t('Something else stands there already.'));
    keep(snap()); const made = want.map(c => like(c, {})); save(); if (all.length > 1) { group.clear(); made.forEach(o => group.add(o.id)); tidy(); draw(); } else ui.choose(made[0].id, true); toast(`${made.map(called).join(', ')} ${t('added')}`);
  }
  function remove(all) {
    const was = snap(), gone = all.map(o => [list().indexOf(o), o]).sort((a, b) => b[0] - a[0]); keep(was); for (const [i, o] of gone) { list().splice(i, 1); room()?.remove(o.id); group.delete(o.id); } ui.pick(null); tidy(); save(); draw();
    toast(`${all.length > 1 ? `${all.length} ${t('things')}` : called(all[0])} ${t('removed')}`, () => { keep(snap()); for (const [i, o] of gone.reverse()) { if (list().length >= MOST) break; list().splice(i, 0, o); settle(list(), o); room()?.add(o); } save(); draw(); });
  }
  function set(o, k, v, usual) {  // Another material, size, angle or content. What is usual is not written down.
    const had = o[k]; if (attempt(() => { if (k === 'finish' || k === 'holds') delete o.stuff; v === usual ? delete o[k] : o[k] = v; if (k !== 'size') return; if (settle(list(), o) && !list().some((a, i) => list().some((b, j) => j > i && touching(a, b)))) return; had == null ? delete o[k] : o[k] = had; return false; }, 'There is no room for it at that size.')) done([o, ...list().filter(b => k === 'size' && b !== o)]); else draw();
  }
  const pick = (label, all, value, go) => el('label', { class: 's-field' }, label, el('select', { onchange: e => go(e.target.value) }, all.map(([v, name]) => el('option', { value: v, selected: String(v) === String(value) }, name))));
  async function photo(o, file) {
    try { const url = await shrink(file); if (!find(o.id)) return; keep(snap()); o.photo = url; done([o]); toast(t('The photograph is in the frame. It stays in this browser.'));
    } catch (e) { toast(t('That picture could not be opened, so nothing was changed.')); }
  }
  const moves = (go, spin, by = small ? .01 : .06, deg = small ? 5 : 15) => el('div', { class: 's-moves', role: 'group', 'aria-label': t('Move') }, iconBtn('left', t('Left'), () => go(-by, 0)), iconBtn('back', t('Back'), () => go(0, -by)), iconBtn('forward', t('Forward'), () => go(0, by)), iconBtn('right', t('Right'), () => go(by, 0)), iconBtn('tl', t('Turn left'), () => spin(-deg)), iconBtn('tr', t('Turn right'), () => spin(deg)),
    el('button', { type: 'button', class: 's-small', 'aria-pressed': String(small), title: say('One centimeter, or five degrees', 'Un centímetro, o cinco grados'), onclick: () => { small = !small; draw(); } }, say('Small steps', 'Pasos cortos')));
  function controls(o) {  // The same in the list and on the small card over the picture
    const T = TYPES[o.type], out = use(o), kinds = [];
    const closer = !ui.flat() && btn(t(room()?.look.on === o.id ? 'Step back' : 'Look closely'), () => { room()?.near(room().look.on === o.id ? null : o.id); draw(); }, { class: 's-link' });
    if (!building()) { const ref = `about:${about(o).replace(':', '-')}`, d = S().desk, held = d.kept.includes(ref);  // Three choices, each with a picture and a color of its own: use it, learn about it, save it
      return [el('div', { class: 's-three' }, el('div', { class: 'is-use' }, el('b', {}, icon('flame'), t('Use')), out, closer), btn([icon('glossary'), t('Learn')], () => o.stuff ? ui.material(o.stuff) : learn(about(o)), { class: 'is-learn' }), !about(o).startsWith('sign:') && btn([icon('star'), t(held ? 'Saved' : 'Save')], () => { held ? d.kept = d.kept.filter(k => k !== ref) : d.kept = [ref, ...d.kept].slice(0, 200); save(); draw(); live(t(held ? 'Not saved' : 'Saved')); }, { class: 'is-save', 'aria-pressed': String(held) })),
        btn(t('Move or change it'), () => { mode = 'build'; ui.choose(o.id, true); }, { class: 's-link' })]; }
    if (closer) out.push(closer);
    if (T.of) out.push(el('div', { class: 's-one-of' }, o.type === 'symbol' && ui.sign(o.of), pick(t(o.type === 'symbol' ? 'Symbol' : 'Object'), T.of.map(k => [k, `${called({ type: o.type, of: k })} (${faith({ type: o.type, of: k })})`]), o.of, v => { set(o, 'of', v); live(`${called(o)}, ${faith(o)}`); })));
    if (T.colors) out.push(choice(t('Color'), 'color-' + o.id, T.colors.map(c => [c, t(c[0].toUpperCase() + c.slice(1))]), o.color, v => { keep(snap()); delete o.stuff; o.color = v; done([o]); }));
    if (T.holds) kinds.push(pick(t(T.holds.includes('bread') ? 'What is on it' : 'What is in it'), T.holds.map(h => [h, t(HOLDS[h])]), o.holds, v => set(o, 'holds', v)));
    const own = kinds.splice(0); if (own.length) out.push(el('div', { class: 's-pair' }, own));
    if (T.finish) kinds.push(pick(t('Material'), T.finish.map(f => [f, t(FINISH[f])]), o.finish || T.finish[0], v => set(o, 'finish', v, T.finish[0])));
    if (!T.fixed) kinds.push(pick(t('Size'), SIZES.map(n => [n, n === 1 ? t('Usual') : `${Math.round(n * 100)}%`]), o.size || 1, v => set(o, 'size', +v, 1)));
    if (T.does === 'light' && o.type !== 'incense') kinds.push(pick(say('Flame', 'Llama'), BURNS.map(n => [n, n < 1 ? say('Low', 'Baja') : n > 1 ? say('High', 'Alta') : t('Usual')]), o.burn || 1, v => set(o, 'burn', +v, 1)));
    if (T.lean) kinds.push(pick(t('Lean'), LEANS.map(n => [n, n ? `${t(n < 0 ? 'Toward you' : 'Away from you')}, ${Math.abs(n)}°` : t('Usual')]), o.lean || 0, v => set(o, 'lean', +v, 0)));
    if (T.photo) out.push(el('div', { class: 's-stack' }, el('label', { class: 's-file' }, t(o.photo ? 'Another photograph' : 'Put in a photograph'), el('input', { type: 'file', accept: 'image/*', onchange: e => { const f = e.target.files[0]; e.target.value = ''; if (f) photo(o, f); } })), o.photo && btn(t('Take the photograph out'), () => set(o, 'photo', null, null))));
    out.push(moves((x, z) => move(find(o.id), x, z), by => turn(find(o.id), by)));
    out.push(el('div', { class: 's-row' }, btn(t('About this'), () => o.stuff ? ui.material(o.stuff) : learn(about(o)), { class: 's-link' }), o.kit && btn(t('Back to the tray'), () => ui.back(o.kit), { class: 's-link' }), btn(t('Remove'), () => remove([o]), { class: 's-link' })));
    const row_ = finer && aid()?.next(list(), o);
    out.push(...more('thing', kinds.length ? 'Size, material and copies' : 'Copies', finer, () => { finer = !finer; }, el('div', { class: 's-finer' }, kinds.length > 0 && el('div', { class: 's-pair' }, kinds), el('div', { class: 's-row' }, Math.abs(o.x) > .001 && btn(say('To the middle', 'Al centro'), () => put_(o, { x: 0, z: o.z }), { class: 's-link' }), row_ && btn(say('Into line with the nearest', 'En línea con lo más cercano'), () => put_(o, row_), { class: 's-link' }), btn(t('Copy'), () => copy(o), { class: 's-link' }), btn(t('The same on the other side'), () => twin([o]), { class: 's-link' })))).filter(Boolean));
    return out;
  }

  /* ---------- Several at once ---------- */
  const chosen = () => list().filter(o => group.has(o.id)), withLoad = all => [...new Set(all.flatMap(load))];
  function tidy() { for (const id of group) if (!find(id)) group.delete(id); room()?.select(several && building() ? [...group] : []); }
  function toggle(id) { if (!several) { several = true; if (ui.chosen()) group.add(ui.chosen()); } group.has(id) ? group.delete(id) : group.add(id); ui.pick(null); tidy(); draw(); live(`${group.size} ${t('chosen')}`); }
  function moveAll(dx, dz) { const all = withLoad(chosen()); if (grid && Math.hypot(dx, dz) > .02) { dx = Math.sign(dx) * CELL; dz = Math.sign(dz) * CELL; } if (attempt(() => shift(list(), all.map(o => [o, o.x + dx, o.z + dz])))) done(all); }
  const places = to => { const out = []; for (const [o, x, z] of to) for (const a of load(o)) out.push([a, a.x + x - o.x, a.z + z - o.z]); return out; };  // Each takes along what stands on it.
  function row() {  // Side by side in one line. If they would overlap, they move apart as far as they must.
    const all = chosen().sort((a, b) => a.x - b.x), n = all.length, z = all.reduce((s, o) => s + o.z, 0) / n, mid = all.reduce((s, o) => s + o.x, 0) / n, wide = all.reduce((s, o) => s + 2 * reach(o) + .012, 0); let x = mid - wide / 2;
    const tight = all.map(o => { x += reach(o) + .006; const at = [o, x, z]; x += reach(o) + .006; return at; }); if (attempt(() => shift(list(), places(all.map(o => [o, o.x, z]))) || shift(list(), places(tight)), 'They do not fit in one line there.')) done(withLoad(all));
  }
  function even() { const all = chosen().sort((a, b) => a.x - b.x), a = all[0].x, by = (all.at(-1).x - a) / (all.length - 1); if (attempt(() => shift(list(), places(all.map((o, i) => [o, a + by * i, o.z]))), 'There is no room to space them evenly.')) done(withLoad(all)); }
  function copies() { const all = chosen(); if (list().length + all.length > MOST) return toast(t('The altar is full. Remove something first.')); const was = snap(), made = []; for (const o of all) { const at = freeSpot(list(), o.type, o, o.size); if (!at) break; made.push(like(o, at)); } if (!made.length) return toast(t('The altar is full. Remove something first.')); keep(was); group.clear(); made.forEach(o => group.add(o.id)); tidy(); save(); draw(); toast(`${made.length} ${t('things')} ${t('added')}`); }
  const tools = () => several && el('section', { class: 's-group' }, el('p', { class: 's-hint' }, group.size ? `${group.size} ${t('chosen')}` : t('Tick what you want to change together, or tap it on the altar.')),
    group.size > 0 && [moves(moveAll, by => { keep(snap()); const all = chosen(); all.forEach(o => { o.turn = (o.turn + by) % 360; }); done(all); }), el('div', { class: 's-add' }, group.size > 1 && [btn(t('Line them up'), row), group.size > 2 && btn(t('Space them evenly'), even)], btn(t('Copy'), copies), btn(t('The same on the other side'), () => twin(chosen())), btn(t('Remove'), () => remove(chosen())))]);

  /* ---------- The catalogue ---------- */
  const ALL = DATA.shelves.flatMap(([id, , , names]) => names.map(n => { const [type, of] = n.split(':'); return { id, key: of ? `${type}-${of}` : type, type, of }; })), learnt = x => about(x).startsWith('sign:') ? ui.system(about(x).slice(5)) : DATA.learn.find(l => l.id === about(x));  // Null until the words on the ways of asking have arrived
  const meaning = x => {  // The first words of its history, for the small card. The whole text and its sources are behind About this.
    const l = learnt(x); if (!l?.text) return ''; const all = l.text[0].replace(/\[\d+\]/g, '').match(/.+?[.!?](?=\s|$)/g) || [l.text[0]]; return all[0].length < 60 && all[1] ? all[0] + all[1] : all[0]; };
  const context = x => faith(x) || say(DATA.things[x.type][3], DATA.things[x.type][4]), what = x => t(MORE[x.type] || USE[TYPES[x.type].does] || 'It stands on the altar. You can turn it, move it and change it.'), picture = (x, more) => el('img', { src: `assets/sanctuary/things/${x.key}.webp`, alt: '', width: 360, height: 360, loading: 'lazy', ...more });
  const go = v => { view = v; draw(); const p = ui.app.querySelector('.s-panel'); p.scrollTop = 0; p.querySelector('.s-view')?.focus({ preventScroll: true }); }, back = (word, to) => btn([icon('leave'), t(word)], () => go(to), { class: 's-link s-back' }), head = text => el('h3', { class: 's-view', tabindex: -1 }, text);
  const VIEW = {
    add: () => [back('Your altar', null), head(t('Add to the altar')), choice(t('Kind of thing'), 'shelf', [['all', t('Everything')], ...DATA.shelves.map(([id, en, es]) => [id, say(en, es)])], shown, v => { shown = v; draw(); }, 'c-shelves'),
      el('ul', { class: 'c-grid' }, ALL.filter(x => shown === 'all' || x.id === shown).map(x => el('li', {}, el('button', { type: 'button', class: 'c-see', onclick: () => go({ at: 'one', x }) }, picture(x), el('b', {}, called(x)), el('span', {}, context(x))), btn(t('Add'), () => add(x.type, x.of), { class: 'c-add', 'data-add': x.key, 'aria-label': `${t('Add')}: ${called(x)}` })))),
      el('p', { class: 's-hint' }, t('Every picture is drawn from the model that will stand on your altar. No thing here has any power, and none of them heals.'))],
    one: ({ x }) => { const l = learnt(x), T = TYPES[x.type], k = l && DATA.kinds[l.kind]; return [back('All things', { at: 'add' }), picture(x, { class: 'c-big' }), el('div', {}, head(called(x)), el('p', { class: 's-kind' }, [context(x), k && say(k[0], k[1])].filter(Boolean).join('. '))),
      btn(t('Add to the altar'), () => add(x.type, x.of), { class: 's-act', 'data-add': x.key }),
      el('dl', { class: 'c-facts' }, [['What it does', what(x)], T.finish && ['Materials', T.finish.map(f => t(FINISH[f]).toLowerCase()).join(', ')], ['You can change', [T.colors && 'its color', T.text && 'its words', T.photo && 'its picture', T.holds && (T.holds.includes('bread') ? 'what is on it' : 'what is in it'), !T.fixed && 'its size', T.lean && 'how it leans', 'where it stands'].filter(Boolean).map(w => t(w)).join(', ')]].filter(Boolean).map(([a, b]) => el('div', {}, el('dt', {}, t(a)), el('dd', {}, b)))),
      ...!l ? ui.waiting() : [el('section', { class: 's-prose' }, el('h4', {}, t('Where it comes from')), el('p', { lang: EN(l.text[0]) }, l.text[0].replace(/\[\d+\]/g, '')), btn(t(l.text.length > 1 ? 'Read all of it, with sources' : 'Read this with its sources'), () => learn(about(x)), { class: 's-link' })),
      l.sources.length > 0 && el('section', { class: 's-prose' }, el('h4', {}, t('Sources')), el('ol', {}, l.sources.map(([a, b, u]) => el('li', {}, el('a', { href: u, target: '_blank', rel: 'noopener' }, a), ', ' + b))))]]; },
    study: () => [back('Your altar', null), head(t('Research on the traditions')), el('p', { class: 's-hint' }, t('What is known, how it is known and what is argued about.')), el('ul', { class: 's-things' }, DATA.practices.traditions.map(x => el('li', {}, el('button', { type: 'button', class: 's-thing-name', onclick: () => go({ at: 'research', x }) }, el('b', {}, say(x.name, x.es))))))],
    research: ({ x }) => [back('Research on the traditions', { at: 'study' }), head(say(x.name, x.es)), ...ui.study.body(x.id)]
  };

  /* ---------- The panel ---------- */
  const lights = () => list().filter(o => TYPES[o.type].does === 'light' && o.type !== 'incense');
  function onIt() {
    const many = building() && several; return el('section', {}, el('h3', {}, t('On the altar')), list().length ? el('ul', { class: 's-things' }, list().map(o => { const open = !many && o.id === ui.chosen(); return el('li', { 'data-thing': o.id, class: open || many && group.has(o.id) ? 'is-on' : '' },
      many ? el('label', { class: 's-tick' }, el('input', { type: 'checkbox', checked: group.has(o.id), value: o.id, onchange: () => toggle(o.id) }), el('span', {}, el('b', {}, called(o)), el('small', {}, told(o))))
        : el('button', { type: 'button', class: 's-thing-name', 'aria-expanded': String(open), onclick: () => ui.choose(open ? null : o.id, true) }, el('b', {}, called(o)), el('span', {}, told(o))), open && el('div', { class: 's-controls' }, controls(o))); })) : el('p', { class: 's-hint' }, t(building() ? 'Nothing yet. Add something above.' : 'Nothing yet. Choose Build to set something out.')), ui.mixed());
  }
  function setMode(v) { mode = v; view = null; if (v !== 'build') { several = false; group.clear(); } lines(); tidy(); draw(); }
  const lines = () => room()?.grid(grid && building() ? CELL : 0);
  const askTo = (key, q, yes, work) => ui.asked()?.[key] && ui.ask(q, yes, 'Keep it as it is', () => { ui.setAsked(null); work(); });
  function swap(to, said) { keep(snap()); const was = snap(); Object.assign(S(), to); ui.show(); toast(t(said), () => { keep(snap()); Object.assign(S(), was); ui.show(); }); }
  const stem = s => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'altar';
  async function openFile(f) { try { const a = altarFrom(await f.text()); keep(snap()); ui.openSaved({ ...a, name: a.name || t('My altar') }); } catch (e) { toast(t('That is not a file of one altar, so nothing was changed.')); } }
  const panel = () => {
    if (view && !S().session) return VIEW[view.at](view);
    const top = choice(t('What you are doing'), 'mode', [['use', t('Practice')], ['build', t('Build')]], building() ? 'build' : 'use', setMode, 'a-mode'), n = lights(), every = n.length > 0 && btn(t(n.every(o => o.on) ? 'Put out every candle' : 'Light every candle'), ui.every, { class: 's-link' });
    const ready = btn(t('Start from a ready-made altar'), ui.guided), kept = btn(t('Keep this altar, or open a saved one'), () => ui.open('keep'));
    if (!building()) return [top, el('p', { class: 's-hint' }, t('Use what is on the altar. Nothing can be moved or removed by accident.'), !ui.flat() && ' ' + t('To move a thing in the picture, tap it once and then drag it.')), onIt(), every && el('div', { class: 's-row' }, every), el('div', { class: 's-stack' }, ready, kept)];
    const tool = (name, label, pressed, go) => el('button', { type: 'button', 'aria-pressed': String(pressed), onclick: go }, icon(name), t(label)), looks = (label, name, all, now, go) => choice(t(label), name, all, now, go, 's-cloths');
    return [top, el('div', { class: 's-tools is-two', role: 'group', 'aria-label': t('Building tools') }, btn([icon('undo'), t('Undo')], undo, { disabled: !past.length }), btn([icon('redo'), t('Redo')], redo, { disabled: !ahead.length })),
      btn(t('Add something'), () => go({ at: 'add' }), { class: 's-act s-open-shelf' }), tools(), onIt(), every && el('div', { class: 's-row' }, every),
      looks('Altar cloth', 'cloth', CLOTHS.map(c => [c, t(c[0].toUpperCase() + c.slice(1)), el('i', { class: 's-swatch is-' + c })]), S().cloth, v => { keep(snap()); S().cloth = v; room()?.setCloth(v); save(); draw(); }), el('div', { class: 's-row' }, btn(t('About this') + ': ' + t('Altar cloth').toLowerCase(), () => learn('cloth'), { class: 's-link' })),
      el('section', {}, el('h3', {}, t('Start over')), el('div', { class: 's-add' }, ready, list().length > 0 && btn(t('Clear the altar'), () => ui.setAsked({ clear: true })), btn(t('Back to the first altar'), () => ui.setAsked({ first: true }))),
        askTo('clear', 'Take everything off the altar?', 'Yes, clear it', () => swap({ things: [] }, 'Altar cleared')), askTo('first', 'Put our first altar in the place of yours? Keep yours first if you want it back later.', 'Yes, start again', () => { const c = clean(null); swap({ things: c.things, cloth: c.cloth, surface: c.surface }, 'This is the first altar again'); })),
      el('div', { class: 's-stack' }, kept),
      ...more('tools', 'More tools', extra || grid || several, () => { const open = extra || grid || several; extra = !open; if (open) { grid = several = false; group.clear(); lines(); tidy(); } }, el('div', { class: 's-extra' },
        el('div', { class: 's-tools is-two', role: 'group', 'aria-label': t('More tools') }, tool('row', say('Line up', 'Alinear'), !S().loose, () => { S().loose = !S().loose; extra = true; save(); draw(); }), tool('grid', 'Grid', grid, () => { grid = !grid; extra = true; lines(); draw(); }), tool('several', 'Several', several, () => { several = !several; extra = true; group.clear(); if (several && ui.chosen()) group.add(ui.chosen()); ui.pick(null); tidy(); draw(); })),
        el('p', { class: 's-hint' }, say('With Line up, a thing you drag stops where it stands in line with others, and a line of light shows it. Hold Shift to drag freely. ', 'Con Alinear, lo que arrastras se detiene donde queda en línea con otras cosas, y una línea de luz lo muestra. Mantén pulsada Mayús para arrastrar libremente. '), t('The grid lines things up as you move them. Several lets you move or change more than one at a time.')),
        looks('Altar top', 'surface', SURFACES.map(s => [s, t(TOP[s]), el('i', { class: 's-swatch is-top-' + s })]), S().surface, v => { keep(snap()); S().surface = v; room()?.setSurface(v); save(); draw(); }),
        el('section', {}, el('h3', {}, t('Give it to someone')), el('div', { class: 's-stack' }, btn(t('Save this altar as a file'), () => ui.give(altarFile(S(), ''), `${stem(t('My altar'))}.json`, 'application/json')),
          el('label', { class: 's-file' }, t('Open an altar from a file'), el('input', { type: 'file', accept: '.json,application/json', onchange: e => { const f = e.target.files[0]; e.target.value = ''; if (f) openFile(f); } }))), el('p', { class: 's-hint s-after' }, t('A file of one altar leaves out every written word, name and photograph, so you can give it to someone.')))))].filter(Boolean);
  };

  // Dragging on the picture. was is what stood where before the hand went down, so that a whole drag is one step to undo.
  function drag(o, x, z, freely) { const all = group.size > 1 && group.has(o.id) ? withLoad(chosen()) : load(o); const many = all.length > 1 && group.has(o.id) && group.size > 1, a = aid(), line = a && !grid && !many && !freely && !S().loose; if (grid) { x = near(x); z = near(z); } else if (line) ({ x, z } = a.pull(list(), o, x, z)); const ok = many ? shift(list(), all.map(a => [a, a.x + x - o.x, a.z + z - o.z])) : carry(list(), o, x, z); if (ok) all.forEach(a => room()?.sync(a)); if (a) a.show(room(), list(), line ? o : null); }
  return { context, what, meaning, back(was) { if (past.at(-1) === was) { past.pop(); put(was); } }, start() { mode = 'build'; view = null; }, fetch() { mode = 'build'; go({ at: 'add' }); }, panel, controls, building, move, turn, remove: o => remove([o]), toggle, several: () => several && building(), drag, snap, keep, undo, redo, forget, tidy, lines, top: () => !view || !!S().session, wide: () => !!view && ['add', 'one'].includes(view.at) && !S().session, study: () => { view = { at: 'study' }; }, picks: () => several ? [...group] : [], add,
    esc() { if (view && !S().session) { go(view.at === 'one' ? { at: 'add' } : view.at === 'research' ? { at: 'study' } : null); return true; } if (several) { several = false; group.clear(); tidy(); draw(); return true; } return false; }, reset() { mode = 'use'; grid = several = false; extra = finer = false; view = null; shown = 'all'; forget(); tidy(); lines(); }, home() { view = null; } };
}
