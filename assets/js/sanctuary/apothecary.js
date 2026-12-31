// The Ritual Studio's cabinet and the Sanctuary Tray. The Apothecary shows what can stand on an altar, by what it is made of, with its history. The tray holds what someone gets ready, and goes along to every station.
// A tray keeps a place for each of its things. While one of them stands on the altar, both carry the same key (kit), so nothing is there twice and nothing is lost: what leaves the altar is on its tray again.
// The tray on the bench (circle.js) and this panel are drawn from the same saved data. Fetched when someone first opens either, so the words are here in both languages.
import { TYPES, STUFF, TABLE, MOST, TRAY, MOST_TRAYS, MOST_ON_TRAY, CLOTHS, clean, trayed, deed, reach, freeSpot, newKey } from './state.js';
import { aim } from './practice.js';
import { t, lang, EN } from './words.js';

const say = (en, es) => lang === 'es' ? es : en, bare = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
// What a statement about a material rests on
const RESTS = { found: ['What the records show', 'Lo que muestran las fuentes'], belief: ['What people have believed', 'Lo que la gente ha creído'], today: ['Today', 'Hoy'], unknown: ['What we do not know', 'Lo que no sabemos'] };
// Trays to begin with. Each is only a start: everything on it can be changed.
const READY = [
  ['reflection', 'Daily reflection', 'Reflexión diaria', ['taper', 'book']], ['meditation', 'Meditation', 'Meditación', ['singing', 'stone', 'pillar']], ['candle', 'Candle practice', 'Práctica con velas', ['stuff:beeswax', 'taper', 'bowl']], ['season', 'Seasonal observance', 'Celebración de la estación', ['branch', 'flowers', 'plate']],
  ['asking', 'Divination', 'Adivinación', ['deck', 'taper', 'crystal']], ['ceremony', 'Personal ceremony', 'Ceremonia personal', ['pillar', 'bowl', 'herbs', 'bell']], ['own', 'An empty tray', 'Una bandeja vacía', []]
];
const N = 'http://www.w3.org/2000/svg', svg = (tag, at = {}, ...kids) => { const e = document.createElementNS(N, tag); for (const k in at) if (at[k] != null) e.setAttribute(k, at[k]); e.append(...kids.filter(Boolean)); return e; };

export function apothecary(ui) {
  const { el, btn, icon, iconBtn, choice, DATA, app, state, save, draw, toast, live, learn, called, about, bench, ritual, room } = ui, S = () => state();
  const at = new URL('../../css/sanctuary-apothecary.css', import.meta.url); at.search = new URL(import.meta.url).search; document.head.append(el('link', { rel: 'stylesheet', href: at.href }));
  let book = null, fails = false, coming = null, seen = null, shelf = 'all', show = 'all', asked = '', stead = null, picked = null, preview = false, more = false, naming = false; const past = [];  // stead: what something is being chosen in place of

  /* ---------- What there is ---------- */
  function fetching() {
    if (fails) return [el('p', { class: 's-warn' }, t('This did not load. Check your connection and try again.')), btn(t('Try again'), () => { fails = false; draw(); }, { class: 's-act' })];
    coming ??= fetch(DATA.apothecary).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(b => { book = b; }).catch(() => { fails = true; coming = null; }).then(() => { if (['apothecary', 'tray'].includes(ui.panel())) draw(); });
    return [el('p', { class: 's-hint' }, t('Opening'))];
  }
  const split = key => { const [a, b] = key.split(':'); return a === 'stuff' ? { type: STUFF[b][0], ...STUFF[b][1], stuff: b } : b ? { type: a, of: b } : { type: a }; };
  const keyOf = o => o.stuff ? `stuff:${o.stuff}` : o.of ? `${o.type}:${o.of}` : o.type, face = o => `assets/sanctuary/things/${keyOf(o).replace(':', '-')}.webp`;
  const mat = id => book.materials.find(m => m.id === id), entry = o => DATA.learn.find(l => l.id === about(o)), refOf = o => o.stuff ? `stuff:${o.stuff}` : `about:${about(o).replace(':', '-')}`;
  const all = () => book.shelves.flatMap(([id, , , names]) => [...book.materials.filter(m => m.shelf === id).map(m => 'stuff:' + m.id), ...names].map(key => key === 'cloth' ? { id, key, name: t('Altar cloth'), line: say('Woven, in five colors', 'Tejido, en cinco colores') }
    : key.startsWith('stuff:') && !STUFF[key.slice(6)] ? { id, key, closed: true, name: say(...mat(key.slice(6)).name), line: say(...mat(key.slice(6)).line) } : (o => ({ id, key, o, name: o.stuff ? say(...mat(o.stuff).name) : called(o), line: o.stuff ? say(...mat(o.stuff).line) : bench.context(o) }))(split(key))));
  const words = x => bare([x.name, x.line, ...(x.key.startsWith('stuff:') ? mat(x.key.slice(6)).says.map(s => say(s[1], s[2])) : [])].join(' '));
  const starred = x => S().desk.kept.includes(x.key.startsWith('stuff:') ? x.key : x.key === 'cloth' ? 'about:cloth' : refOf(x.o));

  /* ---------- The trays ---------- */
  const mine = () => S().trays.find(x => x.key === S().tray) || S().trays[0] || null, onAltar = kit => [...S().things, ...(S().session?.before?.things || [])].find(o => o.kit === kit), waiting = x => x.things.filter(o => !onAltar(o.kit));
  const wordsOf = x => x.name || say('My tray', 'Mi bandeja'), count = x => { const n = x.things.length, k = n - waiting(x).length; return `${n} ${t(n === 1 ? 'thing' : 'things')}${k ? `, ${k} ${say('on the altar', 'en el altar')}` : ''}`; };
  function change(work) {  // Every change to what lies on a tray can be taken back, one step at a time. What stands on the altar is not part of that.
    const x = mine(), was = { key: x.key, things: x.things.map(o => ({ ...o })) }; if (work(x) === false) return false; past.push(was); if (past.length > 40) past.shift(); save(); draw(); return true;
  }
  function undo() { const was = past.pop(), x = was && S().trays.find(y => y.key === was.key); if (!x) return; x.things = was.things; save(); draw(); live(t('One step back')); if (document.activeElement === document.body) app.querySelector('.s-panel h2')?.focus({ preventScroll: true }); }
  const unless = other => { const mark = past.at(-1); return () => past.at(-1) === mark ? undo() : other(); };  // Undo in a message is about what the message says, also when something else was done since
  const clear = (list, o, x, z) => Math.hypot(x, z) <= TRAY - reach(o) + .001 && !list.some(b => b.kit !== o.kit && Math.hypot(b.x - x, b.z - z) < reach(b) + reach(o) - .001);
  function gap(list, o, near, ok = () => true) {  // The free place on the tray that is nearest to where it was wanted. If nowhere was named, one close to the rim and to its neighbors, so that what comes later finds room too
    const from = near ? (x, z) => Math.hypot(x - near.x, z - near.z) : (x, z) => TRAY - reach(o) - Math.hypot(x, z) + .7 * Math.min(.3, ...list.map(b => Math.hypot(b.x - x, b.z - z) - reach(b) - reach(o))) + .02 * (z + x); let best = null; const most = TRAY - reach(o); for (let x = -most; x <= most + .001; x += .012) for (let z = -most; z <= most + .001; z += .012) if (clear(list, o, x, z) && ok(x, z)) { const d = from(x, z); if (!best || d < best.d) best = { x, z, d }; } return best;
  }
  const fit = o => { const c = clean({ things: [{ ...o, on: false }] }).things[0]; c.kit = newKey(); return c; };
  function lay(x, o) { const c = fit(o); if (x.things.length >= MOST_ON_TRAY) return null; const g = gap(x.things, c); if (g) { c.x = g.x; c.z = g.z; } else if (!closer(x, c)) return null; x.things.push(c); return c; }
  function closer(x, c) {  // It would fit if the others stood closer together: the largest first, and then a few other orders
    const all = [...x.things, c], big = [...all].sort((a, b) => reach(b) - reach(a)); for (let n = 0; n < all.length * 2; n++) {
      const order = [...big.slice(n % all.length), ...big.slice(0, n % all.length)], to = []; if (n >= all.length) order.reverse(); if (order.every(o => { const g = gap(to, o); if (g) to.push({ ...o, x: g.x, z: g.z }); return g; })) { for (const p of to) { const o = all.find(a => a.kit === p.kit); o.x = p.x; o.z = p.z; } return true; } } return false;
  }
  const FULL = () => say('The tray is full. Take something off it, or start another tray.', 'La bandeja está llena. Quita algo o empieza otra.');
  function open(name, keys = [], of = '') { if (S().trays.length >= MOST_TRAYS) return toast(say('You can keep 12 trays. Delete one first.', 'Puedes tener 12 bandejas. Elimina una primero.')), null; const x = trayed({ name, of, things: [] }); for (const k of keys) lay(x, split(k)); S().trays.push(x); S().tray = x.key; picked = null; past.length = 0; save(); return x; }
  function put(o, as) {  // Onto the open tray. The first thing someone takes from the cabinet starts one.
    const x = mine() || open(say('My tray', 'Mi bandeja')); if (!x) return; let c; const were = JSON.stringify(x.things.map(b => [b.x, b.z])), n = x.things.length; if (!change(y => { c = lay(y, { ...o, ...(as && { as }) }); return !!c; })) return toast(FULL()); const nearer = were !== JSON.stringify(x.things.slice(0, n).map(b => [b.x, b.z])); picked = c.kit; draw(); toast(`${called(c)}: ${say('on your tray', 'en tu bandeja')} “${wordsOf(x)}”${nearer ? `. ${say('The others moved closer to make room.', 'Lo demás se ha juntado para hacer sitio.')}` : ''}`, unless(() => change(y => { y.things = y.things.filter(b => b.kit !== c.kit); }))); return c;
  }

  /* ---------- Between the tray and the altar ---------- */
  // Where things would stand: together as they lie on the tray when there is room for that, or else each in the free place nearest to it. Nothing that stands there already is moved.
  function plan(list) {
    const here = S().things, X = o => TABLE.w / 2 - reach(o), Z = o => TABLE.d / 2 - reach(o), free = (o, x, z, l) => Math.abs(x) <= X(o) && Math.abs(z) <= Z(o) && !l.some(b => Math.hypot(b.x - x, b.z - z) < reach(b) + reach(o) + .004);
    if (list.length && here.length + list.length <= MOST) { let best = null; for (let dx = -.9; dx <= .9; dx += .03) for (let dz = -.36; dz <= .36; dz += .03) { const d = Math.hypot(dx, dz - .1); if (best && d >= best.d) continue; if (list.every(o => free(o, o.x + dx, o.z + dz, here))) best = { dx, dz, d }; } if (best) return { whole: true, at: list.map(o => [o, o.x + best.dx, o.z + best.dz]), left: [] }; }
    const l = [...here], at = [], left = []; for (const o of list) { const g = l.length < MOST && freeSpot(l, o.type, { x: o.x, z: o.z + .1 }, o.size || 1); if (g) { at.push([o, g.x, g.z]); l.push({ ...o, id: o.kit, ...g }); } else left.push(o); } return { whole: false, at, left };
  }
  function send(list) {
    if (S().session) return; const p = plan(list); if (!p.at.length) return toast(say('There is no room on the altar. Everything is still on the tray.', 'No hay sitio en el altar. Todo sigue en la bandeja.'));
    bench.keep(bench.snap()); for (const [o, x, z] of p.at) { const c = clean({ things: [{ ...o, on: false }] }).things[0]; c.x = x; c.z = z; S().things.push(c); room()?.add(c); } save(); draw(); const kits = p.at.map(([o]) => o.kit);
    toast(`${p.at.length === 1 ? called(p.at[0][0]) : `${p.at.length} ${t('things')}`}: ${say('on the altar', 'en el altar')}${p.left.length ? `. ${say('No room for', 'Sin sitio para')}: ${p.left.map(called).join(', ')}` : ''}`, () => back(kits));
  }
  function back(kits) {  // Off the altar and onto the tray again, with the words, the picture and the look it has now
    kits = [kits].flat(); const s = S(); if (s.session) return; bench.keep(bench.snap()); let n = 0, last;
    for (const kit of kits) { const i = s.things.findIndex(o => o.kit === kit); if (i < 0) continue; const [o] = s.things.splice(i, 1), home = s.trays.find(x => x.things.some(b => b.kit === kit)); room()?.remove(o.id);
      if (home) { const j = home.things.findIndex(b => b.kit === kit), was = home.things[j]; home.things[j] = { ...o, on: false, x: was.x, z: was.z }; const g = clear(home.things, home.things[j], was.x, was.z) ? was : gap(home.things, home.things[j], was); if (g) Object.assign(home.things[j], { x: g.x, z: g.z }); else home.things[j] = { ...was, ...(o.text != null && { text: o.text }), ...(o.photo && { photo: o.photo }) }; }
      else { const x = mine() || open(say('My tray', 'Mi bandeja')), c = x && lay(x, o); if (!c) { s.things.splice(i, 0, o); room()?.add(o); toast(FULL()); continue; } } n++; last = o; }
    ui.unpick(); save(); draw(); if (n) toast(`${n === 1 ? called(last) : `${n} ${t('things')}`}: ${say('back on the tray', 'de vuelta en la bandeja')}`);
  }

  /* ---------- What a practice needs ---------- */
  // Read from its steps, so there is no second list to keep. must: a step that is not optional asks for it.
  function needs(ref) {
    const p = ref && ritual.plans(ref); if (!p) return null; const out = new Map();
    for (const s of p.steps) { const what = aim(s.do); if (!what || !s.do || s.do.startsWith('take:')) continue; const o = s.do.startsWith('symbol:') ? { type: 'symbol', of: what } : { type: what }, k = keyOf(o), was = out.get(k); if (!Object.hasOwn(TYPES, o.type)) continue; if (was) { was.must ||= !s.optional; was.light ||= s.do.startsWith('light:'); } else out.set(k, { key: k, o, do: s.do, must: !s.optional, light: s.do.startsWith('light:'), for: s.title }); }
    for (const o of p.set) { if (TYPES[o.type].high) continue; const k = keyOf({ ...o, stuff: '' }), was = out.get(k), look = { ...o }; for (const j of ['id', 'x', 'z', 'on', 'made', 'kit', 'text', 'photo']) delete look[j]; if (was) was.o = look; else out.set(k, { key: k, o: look, do: deed(`place:${o.type}`) ? `place:${o.type}` : '', must: false, set: true }); }
    return { title: p.title, list: [...out.values()].sort((a, b) => b.must - a.must) };
  }
  const meets = n => o => o.as && n.do && aim(o.as) === aim(n.do) || o.type === n.o.type && (o.of || '') === (n.o.of || '');
  // What can take its place: something that does the same. What only has to be there can be anything.
  const instead = n => x => x.o && !TYPES[x.o.type].high && !meets(n)(x.o) && (n.light ? TYPES[x.o.type].does === 'light' : ['fill', 'ring', 'open', 'trace', 'sweep', 'grind'].includes(TYPES[n.o.type].does) && !n.do.startsWith('place:') ? TYPES[x.o.type].does === TYPES[n.o.type].does : true);
  const uses = o => ritual.all().filter(([ref]) => needs(ref)?.list.some(n => meets(n)(o)));

  /* ---------- The cabinet ---------- */
  const top = () => { const p = app.querySelector('.s-panel'); p.scrollTop = 0; (p.querySelector('.s-view') || p.querySelector('h2'))?.focus({ preventScroll: true }); };
  const see = key => { seen = key; ui.raise(); draw(); top(); };
  const lead = (label, go) => btn([icon('leave'), label], go, { class: 's-link s-back' }), head = text => el('h3', { class: 's-view', tabindex: -1 }, text), cite = s => s.split(/(\[\d+\])/).map(x => /^\[\d+\]$/.test(x) ? el('sup', {}, x) : x);
  const cup = o => el('img', { src: face(o), alt: '', width: 360, height: 360, loading: 'lazy' }), blank = key => key === 'cloth' ? el('i', { class: 'p-cloths', 'aria-hidden': 'true' }, CLOTHS.slice(1).map(c => el('i', { class: 's-swatch is-' + c }))) : el('i', { class: 'p-none', 'aria-hidden': 'true' }, icon('uncertain'));
  const linked = x => btn([x ? `${say('Your tray', 'Tu bandeja')}: ${wordsOf(x)}` : say('Your tray', 'Tu bandeja'), el('small', {}, x ? count(x) : say('Nothing on it yet', 'Todavía vacía'))], () => ui.open('tray'), { class: 'p-tray', 'data-go': 'tray' });
  function star(x) { const ref = x.key.startsWith('stuff:') ? x.key : x.key === 'cloth' ? 'about:cloth' : refOf(x.o), d = S().desk, on = d.kept.includes(ref); return btn([icon('star'), on ? say('A favorite', 'Es favorito') : say('Make it a favorite', 'Hacer favorito')], () => { if (!on && d.kept.length >= 200) return toast(say('You can keep 200 bookmarks. Remove one first.', 'Puedes tener 200 marcadores. Quita uno primero.')); d.kept = on ? d.kept.filter(k => k !== ref) : [ref, ...d.kept]; save(); draw(); live(t(on ? 'Not saved' : 'Saved')); }, { class: 'p-star', 'aria-pressed': String(on) }); }
  function found() {
    const w = bare(asked.trim()).split(/\s+/).filter(Boolean), x = mine(), need = x && needs(x.of), ok = stead && instead(stead);
    return all().filter(i => (shelf === 'all' || i.id === shelf) && (!ok || ok(i)) && (show !== 'star' || starred(i)) && (show !== 'tray' || x?.things.some(o => keyOf(o) === i.key)) && (show !== 'need' || i.o && need?.list.some(n => meets(n)(i.o))) && w.every(q => words(i).includes(q)));
  }
  const grid = () => { const list = found(); return [el('p', { class: 's-hint', role: 'status' }, list.length ? `${list.length} ${t(list.length === 1 ? 'thing' : 'things')}` : say('Nothing here matches. Try another word, or choose every shelf.', 'Nada coincide. Prueba otra palabra o elige todos los estantes.')),
    el('ul', { class: 'c-grid' }, list.map(i => el('li', {}, el('button', { type: 'button', class: 'c-see', 'data-see': i.key, onclick: () => see(i.key) }, i.o ? cup(i.o) : blank(i.key), el('b', {}, i.name), el('span', {}, i.line)),
      i.o ? btn(stead ? say('Use this', 'Usar esto') : say('On the tray', 'A la bandeja'), () => { if (stead) { const n = stead; if (put(i.o, n.do)) { stead = null; ui.open('tray'); } } else put(i.o); }, { class: 'c-add', 'data-put': i.key, 'aria-label': `${stead ? say('Use this', 'Usar esto') : say('Put on the tray', 'Poner en la bandeja')}: ${i.name}` }) : el('span', { class: 'p-not' }, i.closed ? say('To read about', 'Para leer') : say('To lay out', 'Para extender')))))]; };
  function cabinet() {
    if (!book) return fetching(); if (seen) return one(all().find(i => i.key === seen)) || (seen = null, cabinet()); const x = mine(), out = el('div', { class: 'p-found' }, grid()), again = () => out.replaceChildren(...grid());
    const ways = [['all', say('Everything', 'Todo')], ['star', say('Your favorites', 'Tus favoritos')], x && ['tray', say('On your tray', 'En tu bandeja')], x && needs(x.of) && ['need', say('What your practice asks for', 'Lo que pide tu práctica')]].filter(Boolean); if (!ways.some(([v]) => v === show)) show = 'all';
    return [stead ? el('div', { class: 's-ask p-stead', role: 'group' }, el('p', {}, `${say('Choose what takes the place of', 'Elige lo que ocupa el lugar de')}: ${called(stead.o)}. ${say('In your practice it is used in the same way.', 'En tu práctica se usa del mismo modo.')}`), btn(t('Cancel'), () => { stead = null; ui.open('tray'); })) : el('p', { class: 's-hint' }, say('What people have laid on altars, and what is known about it. Everything is free, and there is always enough.', 'Lo que la gente ha puesto en los altares y lo que se sabe de ello. Todo es gratis y siempre hay suficiente.')), !stead && linked(x),
      el('label', { class: 's-field' }, say('Search the cabinet', 'Buscar en el armario'), el('input', { type: 'search', name: 'materials', value: asked, maxlength: 60, autocomplete: 'off', placeholder: say('For example: Egypt', 'Por ejemplo: Egipto'), oninput: e => { asked = e.target.value; again(); } })),
      el('div', { class: 's-pair' }, el('label', { class: 's-field' }, say('Shelf', 'Estante'), el('select', { name: 'shelf', onchange: e => { shelf = e.target.value; again(); } }, [['all', say('Every shelf', 'Todos los estantes')], ...book.shelves.map(([id, en, es]) => [id, say(en, es)])].map(([v, n]) => el('option', { value: v, selected: v === shelf }, n)))),
        el('label', { class: 's-field' }, say('Show', 'Mostrar'), el('select', { name: 'show', onchange: e => { show = e.target.value; again(); } }, ways.map(([v, n]) => el('option', { value: v, selected: v === show }, n))))),
      out, el('p', { class: 's-hint' }, say('Nothing here has any power, and none of it heals. These pages are history. They do not tell you to eat, burn or put anything on your skin: real plants, resins and oils can be poisonous or catch fire.', 'Nada de esto tiene poder y nada cura. Estas páginas son historia. No te dicen que comas, quemes ni te pongas nada en la piel: las plantas, resinas y aceites reales pueden ser venenosos o prenderse.'))];
  }
  function one(i) {
    if (!i) return null; const { o } = i, m = i.key.startsWith('stuff:') && mat(i.key.slice(6)), l = !m && (i.key === 'cloth' ? DATA.learn.find(x => x.id === 'cloth') : entry(o)), k = l && DATA.kinds[l.kind], us = o ? uses(o) : [], sources = m ? m.sources : l?.sources || [];
    const listed = sources.length > 0 && el('section', { class: 's-prose' }, el('h4', {}, t('Sources')), el('ol', {}, sources.map(([a, b, u]) => el('li', {}, el('a', { href: u, target: '_blank', rel: 'noopener' }, a), ', ' + b))));
    return [lead(say('The cabinet', 'El armario'), () => { const was = seen; see(null); app.querySelector(`[data-see="${was}"]`)?.focus(); }), o ? el('img', { class: 'c-big', src: face(o), alt: '', width: 360, height: 360 }) : i.key === 'cloth' && blank('cloth'), el('div', {}, head(i.name), el('p', { class: 's-kind' }, [i.line, k && say(k[0], k[1])].filter(Boolean).join('. '))),
      o && el('div', { class: 'p-do' }, btn(stead ? say('Use this', 'Usar esto') : say('Put it on the tray', 'Ponerlo en la bandeja'), () => { if (stead && instead(stead)(i)) { if (put(o, stead.do)) { stead = null; seen = null; ui.open('tray'); } } else put(o); }, { class: 's-act', 'data-put': i.key }), star(i)),
      i.key === 'cloth' && el('div', {}, choice(say('Lay it on the altar', 'Ponerlo en el altar'), 'p-cloth', CLOTHS.map(c => [c, t(c[0].toUpperCase() + c.slice(1)), el('i', { class: 's-swatch is-' + c })]), S().cloth, v => { bench.keep(bench.snap()); S().cloth = v; room()?.setCloth(v); save(); draw(); }, 's-cloths')), !o && star(i),
      i.closed && el('p', { class: 's-care' }, say(m.ours[0], m.ours[1])),
      ...m ? m.says.map(([rests, en, es]) => el('section', { class: `s-prose p-says is-${rests}` }, el('h4', {}, say(...RESTS[rests])), el('p', {}, cite(say(en, es))))) : l ? [el('section', { class: 's-prose' }, el('h4', {}, t('Where it comes from')), l.text.map(x => el('p', { lang: EN(x) }, cite(x))))] : [],
      m && !i.closed && el('section', { class: 's-prose' }, el('h4', {}, say('Here', 'Aquí')), el('p', {}, say(...m.ours))),
      o && el('section', { class: 's-prose' }, el('h4', {}, say('What you can do with it', 'Lo que puedes hacer')), el('p', {}, bench.what(o))),
      us.length > 0 && el('section', {}, el('h4', { class: 's-kind' }, say('Practices that ask for it', 'Prácticas que lo piden')), el('ul', { class: 's-things' }, us.map(([ref, name]) => el('li', {}, el('button', { type: 'button', class: 's-thing-name', onclick: () => prepare(ref) }, el('b', {}, name), el('span', {}, say('Prepare it on a tray', 'Prepararla en una bandeja'))))))),
      btn(say('Write a note on it in My Grimoire', 'Escribir una nota en mi grimorio'), () => ui.tome(m ? i.key : i.key === 'cloth' ? 'about:cloth' : refOf(o)), { class: 's-do' }), listed].filter(Boolean);
  }

  /* ---------- The tray ---------- */
  const NUDGE = .02;
  function move(o, dx, dz) { const x = o.x + dx, z = o.z + dz; if (clear(mine().things, o, x, z)) change(() => { o.x = x; o.z = z; }); else { const g = gap(mine().things, o, { x, z }, (a, b) => (a - o.x) * Math.sign(dx) + (b - o.z) * Math.sign(dz) > .008); g ? change(() => { o.x = g.x; o.z = g.z; }) : toast(say('There is no room that way.', 'No hay sitio hacia ese lado.')); } }
  function disc(o, more = {}) {  // One thing, seen from above, as large as the room it takes
    const r = reach(o) * 1000, id = 'p' + (o.kit || o.id), g = svg('g', { transform: `translate(${o.x * 1000} ${o.z * 1000})`, ...more }, svg('clipPath', { id }, svg('circle', { r: r - 3 })), svg('circle', { r: r - 2, class: 'p-foot' }), svg('image', { href: face(o), x: -r, y: -r, width: 2 * r, height: 2 * r, 'clip-path': `url(#${id})` }), svg('circle', { r: r - 2, class: 'p-rim' })); return g;
  }
  function round(x) {  // The tray from above. Everything it does can also be done from the list below it.
    const s = svg('svg', { viewBox: '-290 -290 580 580', class: 'p-round', 'aria-hidden': 'true' }, svg('circle', { r: 284, class: 'p-edge' }), svg('circle', { r: 264, class: 'p-floor' }));
    for (const o of x.things) { const away = onAltar(o.kit), g = disc(o, { class: `p-disc${away ? ' is-away' : ''}${picked === o.kit ? ' is-on' : ''}`, 'data-kit': o.kit }); s.append(g);
      g.addEventListener('pointerdown', e => {
        if (e.button) return; e.preventDefault(); const from = { x: e.clientX, y: e.clientY }, k = .58 / s.getBoundingClientRect().width, was = { x: o.x, z: o.z }; let to = was, moved = false; try { g.setPointerCapture(e.pointerId); } catch (_) {}
        const go = q => { const dx = (q.clientX - from.x) * k, dz = (q.clientY - from.y) * k; if (!moved && Math.hypot(dx, dz) < .008) return; moved = true; const f = TRAY - reach(o); let nx = was.x + dx, nz = was.z + dz; const d = Math.hypot(nx, nz); if (d > f) { nx *= f / d; nz *= f / d; } to = { x: nx, z: nz }; g.classList.toggle('is-tight', !clear(x.things, o, nx, nz)); g.setAttribute('transform', `translate(${nx * 1000} ${nz * 1000})`); };
        const end = q => { g.removeEventListener('pointermove', go); g.removeEventListener('pointerup', end); g.removeEventListener('pointercancel', end); picked = o.kit; if (!moved || q.type === 'pointercancel') return draw(); const at = clear(x.things, o, to.x, to.z) ? to : gap(x.things, o, to); if (at) change(() => { o.x = at.x; o.z = at.z; }); else draw(); };
        g.addEventListener('pointermove', go); g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end);
      }); }
    return s;
  }
  function table(p) {  // The altar from above: what stands there, and where the rest would go
    const s = svg('svg', { viewBox: '-970 -410 1940 820', class: 'p-table', role: 'img', 'aria-label': say('The altar from above. What would come is ringed in gold.', 'El altar desde arriba. Lo que se añadiría tiene un borde dorado.') }, svg('rect', { x: -950, y: -390, width: 1900, height: 780, rx: 10, class: 'p-floor' }));
    for (const o of [...S().things].sort((a, b) => (TYPES[b.type].high || 0) - (TYPES[a.type].high || 0))) s.append(disc(o, { class: 'p-disc is-there' })); for (const [o, x, z] of p.at) s.append(disc({ ...o, x, z }, { class: 'p-disc is-coming' })); return s;
  }
  const other = () => S().trays.length > 1 && el('label', { class: 's-field' }, say('Which tray', 'Qué bandeja'), el('select', { name: 'tray', onchange: e => { S().tray = e.target.value; picked = null; preview = false; past.length = 0; save(); draw(); } }, S().trays.map(y => el('option', { value: y.key, selected: y === mine() }, `${wordsOf(y)} (${y.things.length})`))));
  const fresh = () => el('ul', { class: 's-things' }, READY.map(([id, en, es, keys]) => el('li', {}, el('button', { type: 'button', class: 's-thing-name', 'data-ready': id, onclick: () => { more = false; if (open(keys.length ? say(en, es) : say('My tray', 'Mi bandeja'), keys)) { draw(); top(); live(say('A new tray', 'Una bandeja nueva')); } } }, el('b', {}, say(en, es)), el('span', {}, keys.map(k => called(split(k))).join(', ') || say('Name it as you like', 'Ponle el nombre que quieras'))))));
  function checklist(x) {
    const n = needs(x.of), all = ritual.all(), pick = el('label', { class: 's-field' }, say('The practice it is for', 'La práctica para la que es'), el('select', { name: 'for', onchange: e => { x.of = e.target.value; save(); draw(); } }, [['', say('No practice in particular', 'Ninguna en particular')], ...all].map(([v, name]) => el('option', { value: v, selected: v === x.of }, name)))); if (!n) return [pick];
    const has = i => x.things.find(meets(i)), there = i => S().things.find(meets(i)), missing = n.list.filter(i => !has(i) && !there(i)), state = i => { const o = has(i), a = o ? onAltar(o.kit) : there(i); return `${a ? say('On the altar', 'En el altar') : o ? say('On the tray', 'En la bandeja') : i.must ? say('Not here yet', 'Todavía falta') : say('Optional', 'Opcional')}${o?.as && !(o.type === i.o.type) ? `: ${called(o)}` : ''}`; };
    return [pick, n.list.length ? el('ul', { class: 'p-needs' }, n.list.map(i => { const ready = has(i) || there(i); return el('li', { class: ready ? 'is-ready' : '', 'data-need': i.key }, el('i', { 'aria-hidden': 'true' }, ready ? icon('confirm') : ''), el('div', {}, el('b', {}, called(i.o)), el('span', {}, state(i))), !ready && el('div', { class: 's-row' }, btn(say('Put it on the tray', 'Ponerlo en la bandeja'), () => put(i.o), { class: 's-link', 'aria-label': `${say('Put it on the tray', 'Ponerlo en la bandeja')}: ${called(i.o)}` }), i.do && btn(say('Use something else', 'Usar otra cosa'), () => { stead = i; seen = null; shelf = show = 'all'; asked = ''; ui.open('apothecary'); ui.raise(); }, { class: 's-link', 'aria-label': `${say('Use something else', 'Usar otra cosa')}: ${called(i.o)}` }))); })) : el('p', { class: 's-hint' }, say('This practice asks for nothing on the altar.', 'Esta práctica no pide nada en el altar.')),
      missing.length > 1 && btn(say('Put everything that is missing on the tray', 'Poner en la bandeja todo lo que falta'), () => { let n = 0; change(y => { for (const i of missing) if (lay(y, i.o)) n++; return n > 0; }); toast(n < missing.length ? FULL() : `${n} ${t('things')}: ${say('on your tray', 'en tu bandeja')}`); }, { class: 's-do' }),
      el('div', { class: 'p-do' }, btn(say('Begin at the altar', 'Empezar en el altar'), () => { ritual.ready(x.of); ui.open('practice'); }, { class: 's-do', 'data-begin': true })), el('p', { class: 's-hint' }, say('You can begin with any of this missing. What a step needs is then set out for it, and your own altar comes back afterwards.', 'Puedes empezar aunque falte algo. Lo que necesite un paso se pone para él, y después vuelve tu altar.'))];
  }
  function item(x, o) {
    const away = onAltar(o.kit), on = picked === o.kit, name = called(o); return el('li', { class: on ? 'is-on' : '', 'data-item': o.kit }, el('button', { type: 'button', class: 's-thing-name', 'aria-expanded': String(on), onclick: () => { picked = on ? null : o.kit; draw(); } }, el('b', {}, name), el('span', {}, [away ? say('on the altar', 'en el altar') : say('on the tray', 'en la bandeja'), o.as && aim(o.as) !== o.type && `${say('in place of', 'en lugar de')} ${called(o.as.startsWith('symbol:') ? { type: 'symbol', of: aim(o.as) } : { type: aim(o.as) }).toLowerCase()}`].filter(Boolean).join(', '))),
      on && el('div', { class: 's-controls' }, away ? btn(say('Take it back', 'Traerlo de vuelta'), () => back(o.kit), { class: 's-act', 'data-back': true }) : btn(say('To the altar', 'Al altar'), () => send([o]), { class: 's-act', 'data-send': true }),
        !away && el('div', { class: 's-moves', role: 'group', 'aria-label': t('Move') }, iconBtn('left', t('Left'), () => move(o, -NUDGE, 0)), iconBtn('back', t('Back'), () => move(o, 0, -NUDGE)), iconBtn('forward', t('Forward'), () => move(o, 0, NUDGE)), iconBtn('right', t('Right'), () => move(o, NUDGE, 0))),
        el('div', { class: 's-row' }, btn(t('About this'), () => o.stuff ? material(o.stuff) : learn(about(o)), { class: 's-link' }), btn(say('Take it off the tray', 'Quitarlo de la bandeja'), () => { change(y => { y.things = y.things.filter(b => b.kit !== o.kit); }); picked = null; draw(); toast(`${name}: ${away ? say('no longer on the tray, still on the altar', 'ya no está en la bandeja, sigue en el altar') : say('off the tray', 'fuera de la bandeja')}`, unless(() => change(y => { const g = y.key === x.key && y.things.length < MOST_ON_TRAY && gap(y.things, o, o); if (!g) return false; y.things.push({ ...o, x: g.x, z: g.z }); }))); }, { class: 's-link' }))));
  }
  function trays() {
    if (!book) return fetching(); const x = mine();
    if (!x || more) return [more && lead(wordsOf(x), () => { more = false; draw(); top(); }), more && head(say('A new tray', 'Una bandeja nueva')), el('p', { class: 's-hint' }, say('Get things ready on a tray, at any station, and send them to your altar when you like. A tray stays as you leave it. Start with one of these, and change everything on it.', 'Prepara cosas en una bandeja, desde cualquier estación, y envíalas a tu altar cuando quieras. La bandeja se queda como la dejas. Empieza con una de estas y cambia lo que quieras.')), fresh()].filter(Boolean);
    const rest = waiting(x), out = x.things.filter(o => !rest.includes(o)), p = preview && rest.length && plan(rest);
    return [other(), naming ? el('form', { class: 's-save', onsubmit: e => { e.preventDefault(); x.name = e.target.elements.called.value.trim().slice(0, 40); naming = false; save(); draw(); top(); } }, el('label', { class: 's-field' }, say('Name of this tray', 'Nombre de esta bandeja'), el('input', { name: 'called', value: wordsOf(x), maxlength: 40, autocomplete: 'off' })), el('button', { class: 's-act' }, t('Save'))) : head(wordsOf(x)),
      round(x), el('p', { class: 's-hint' }, x.things.length ? say('Drag things to arrange them. A dashed ring is the place of something that stands on the altar now.', 'Arrastra las cosas para ordenarlas. Un borde discontinuo es el lugar de algo que ahora está en el altar.') : say('Nothing on it yet.', 'Todavía vacía.')),
      el('div', { class: 'p-do' }, btn(say('Add from the Apothecary', 'Añadir de la botica'), () => { stead = seen = null; shelf = show = 'all'; asked = ''; ui.open('apothecary'); ui.raise(); }, { class: 's-act', 'data-go': 'apothecary' }), btn([icon('undo'), t('Undo')], undo, { class: 's-link', disabled: !past.length, 'data-undo': true })),
      x.things.length > 0 && el('ul', { class: 's-things' }, x.things.map(o => item(x, o))),
      x.things.length > 0 && el('section', { class: 'p-send' }, el('h3', {}, say('To your altar', 'A tu altar')), rest.length > 0 && el('p', { class: 's-hint' }, say('Each thing goes to a free place. Nothing that stands there is moved.', 'Cada cosa va a un lugar libre. No se mueve nada de lo que ya está.')), p && [table(p), el('p', { class: 's-hint' }, !p.at.length ? say('There is no room on the altar now.', 'Ahora no hay sitio en el altar.') : p.whole ? say('They stand together, as on the tray.', 'Quedan juntas, como en la bandeja.') : p.left.length ? `${say('No room for', 'Sin sitio para')}: ${p.left.map(called).join(', ')}` : say('Together there is no room, so each has a place of its own.', 'Juntas no caben, así que cada una tiene su lugar.'))],
        el('div', { class: 'p-do' }, rest.length > 0 && btn(rest.length === x.things.length ? say('Send everything', 'Enviar todo') : say('Send the rest', 'Enviar el resto'), () => { preview = false; send(rest); }, { class: 's-act', 'data-all': true }), rest.length > 0 && btn(preview ? say('Hide the plan', 'Ocultar el plano') : say('See where they go', 'Ver dónde irían'), () => { preview = !preview; draw(); }, { class: 's-link', 'aria-expanded': String(preview), 'data-plan': true }), out.length > 0 && btn(say('Take everything back', 'Traer todo de vuelta'), () => back(out.map(o => o.kit)), { class: 's-link', 'data-home': true }))),
      el('section', { class: 'p-for' }, el('h3', {}, say('What a practice needs', 'Lo que necesita una práctica')), checklist(x)),
      el('section', {}, el('h3', {}, say('This tray', 'Esta bandeja')), el('div', { class: 's-add' }, !naming && btn(say('Rename it', 'Cambiar el nombre'), () => { naming = true; draw(); app.querySelector('[name=called]')?.focus(); }), btn(say('A copy of it', 'Una copia'), () => { const c = S().trays.length < MOST_TRAYS && trayed({ ...x, key: '', name: `${wordsOf(x).slice(0, 36)} 2`, things: x.things.map(o => ({ ...o, kit: '' })) }); if (!c) return toast(say('You can keep 12 trays. Delete one first.', 'Puedes tener 12 bandejas. Elimina una primero.')); S().trays.push(c); S().tray = c.key; past.length = 0; picked = null; save(); draw(); top(); }), btn(say('A new tray', 'Una bandeja nueva'), () => { more = true; draw(); top(); }, { 'data-new': true }),
        btn(say('Delete this tray', 'Eliminar esta bandeja'), () => { const i = S().trays.indexOf(x); S().trays.splice(i, 1); S().tray = S().trays[Math.max(0, i - 1)]?.key || ''; picked = null; naming = preview = false; past.length = 0; save(); draw(); top(); toast(`“${wordsOf(x)}” ${t('deleted')}`, () => { S().trays.splice(i, 0, x); S().tray = x.key; save(); draw(); }); }, { 'data-delete': true })))].filter(Boolean);
  }
  function material(id) { const d = document.querySelector('dialog[open]'); d?.close(); stead = null; seen = `stuff:${id}`; ui.open('apothecary'); ui.raise(); }
  function prepare(ref) {  // A tray for this practice: the one that is for it already, or a new one with its name
    const x = S().trays.find(y => y.of === ref); if (x) S().tray = x.key; else if (!open(ritual.plans(ref).title.slice(0, 40), [], ref)) return; more = naming = preview = false; picked = null; past.length = 0; save(); ui.open('tray'); ui.raise();
  }
  return { cabinet, trays, back, material, prepare, show(shelf_ = 'all') { stead = null; seen = null; shelf = shelf_; }, moved() { past.length = 0; if (!mine()?.things.some(o => o.kit === picked)) picked = null; }, reset() { seen = stead = picked = null; shelf = show = 'all'; asked = ''; preview = more = naming = false; past.length = 0; },
    esc(panel) { if (panel === 'apothecary') { if (seen) { see(null); return true; } if (stead) { stead = null; ui.open('tray'); return true; } return false; } if (naming || more) { naming = more = false; draw(); top(); return true; } if (picked) { picked = null; draw(); return true; } return false; } };
}
