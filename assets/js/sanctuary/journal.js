// The private journal: a book that holds the visitor's own pages beside everything else they kept here, that is reflections, practices, readings and saved altars.
// Nothing is copied. A reading or an altar is shown from where it is saved, and the journal only adds a folder, tags, a star or a ribbon to it (MARKS in state.js). Searching happens in the browser and is sent nowhere.
import { KINDS, MOST_ENTRIES, MOST_FOLDERS, MOST_LINKS, LONGEST, entry, folder, tags, plain, newId } from './state.js';
import { t, lang } from './words.js';

const KIND = { reflection: 'Reflection', prayer: 'Prayer', intention: 'Intention', spellwork: 'Spellwork', dream: 'Dream', research: 'Historical research', excerpt: 'Sacred text', symbol: 'Symbol', note: 'Personal note', practice: 'Practice', tarot: 'Tarot reading', cast: 'Oracle or other reading', altar: 'Saved altar', gratitude: 'Gratitude', noticed: 'What I noticed', writing: 'My own writing' };
const FROM = { notes: 'reflection', rituals: 'practice', readings: 'tarot', casts: 'cast', saved: 'altar' }, LISTS = ['entries', ...Object.keys(FROM)];
const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); };
const bare = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase(), empty = e => ![e.title, e.text, e.source].some(s => s.trim()) && !e.tags && !e.links;

export function journal(ui) {
  const { el, btn, icon, iconBtn, DATA, app, state, save, toast, draw, say, live } = ui, S = () => state();
  let linking = false, tome = null, here = false, cur = null, edit = false, side = '', q = '', want = { kind: '', folder: '', tag: '', only: '', sort: 'new' }, adding = false, snap = '', stamp = 0, drawn = '', headed = '';
  const head = el('div', { class: 'b-head' }), list = el('div', { class: 'b-list' }), leaf = el('div', { class: 'b-leaf' }), box = el('section', { class: 's-table is-book', hidden: true, 'aria-label': t('Your journal') }, el('nav', { class: 'b-contents', 'aria-label': t('Pages') }, head, list), leaf);
  const on = () => here && ui.free(), date = d => d ? new Date(d + 'T12:00').toLocaleDateString(lang, { dateStyle: 'long' }) : '';

  /* ---------- What the book holds ---------- */
  const tell = (k, o) => k === 'readings' ? ui.reading(o) : k === 'casts' ? ui.cast(o) : null;
  function page(k, o) {
    const x = tell(k, o), lines = x?.lines || [], first = k === 'entries' && o.text.trim().split('\n')[0].slice(0, 70), kind = FROM[k] || o.kind;
    const title = k === 'saved' ? o.name : (o.title || '').trim() || (o.question || '').trim() || x?.name || first || t(k === 'entries' ? 'A page without a title' : k === 'rituals' ? 'Without a name' : KIND[kind]);
    const inside = k === 'rituals' ? [o.intention, ...o.steps.flatMap(s => [s.title, s.text])] : k === 'saved' ? o.things.map(a => `${ui.called(a)} ${a.text || ''}`) : [x?.name, ...lines.flat()];
    return { k, o, kind, title, when: o.when || '', words: [o.text, o.source, ...inside].filter(Boolean).join('\n') };
  }
  const all = () => LISTS.flatMap(k => S()[k].map(o => page(k, o))), marked = () => LISTS.flatMap(k => S()[k]);
  const byName = (a, b) => a.localeCompare(b, lang, { sensitivity: 'base' }), names = () => [...new Set([...S().folders.map(f => f.name), ...marked().map(o => o.folder).filter(Boolean)])].sort(byName), labels = () => [...new Set(marked().flatMap(o => o.tags || []))].sort(byName);
  function shown() {
    const w = bare(q.trim()).split(/\s+/).filter(Boolean), by = { new: (a, b) => b.when.localeCompare(a.when), old: (a, b) => (a.when || '9').localeCompare(b.when || '9'), title: (a, b) => byName(a.title, b.title) }[want.sort];
    return all().filter(p => (!want.kind || p.kind === want.kind) && (!want.folder || (want.folder === '-' ? !p.o.folder : p.o.folder === want.folder)) && (!want.tag || p.o.tags?.includes(want.tag)) && (!want.only || p.o[want.only]))
      .filter(p => { if (!w.length) return true; const s = bare([p.title, p.words, p.o.folder, ...(p.o.tags || []), t(KIND[p.kind]), date(p.when)].join('\n')); return w.every(x => s.includes(x)); }).sort((a, b) => !!b.o.ribbon - !!a.o.ribbon || by(a, b));
  }

  /* ---------- Moving about ---------- */
  const focus = sel => box.querySelector(sel)?.focus({ preventScroll: true }), get = () => cur && page(cur.k, cur.o), note = () => { snap = cur ? plain(cur.o) : ''; };
  function tidy() { const l = S().entries; if (cur?.k === 'entries' && empty(cur.o) && l.includes(cur.o)) { l.splice(l.indexOf(cur.o), 1); save(); } }  // A new page that stayed empty is not kept.
  function turn(k, o, write = false) { if (cur?.o !== o) tidy(); cur = o ? { k, o } : null; edit = write; linking = false; side = ''; adding = false; note(); draw(); leaf.scrollTop = 0; focus(write ? '.b-title' : o ? '.b-leaf h2' : '.b-search input'); }
  function view(name) { tidy(); cur = null; edit = false; side = name; draw(); leaf.scrollTop = 0; focus('.b-leaf h2'); }
  function start(more = {}) {
    if (S().entries.length >= MOST_ENTRIES) return toast(`${t('The journal is full. It can hold')} ${MOST_ENTRIES} ${t('pages of your own.')}`);
    tidy(); const e = entry({ kind: want.kind, folder: want.folder === '-' ? '' : want.folder, when: today(), ...more }); if (!KINDS.includes(want.kind) && !more.kind) e.kind = 'reflection'; S().entries.unshift(e); q = ''; save(); turn('entries', e, true);
  }
  function show() { here = true; ui.bound(); ui.close(); draw(); focus('h2'); }
  function close() { tidy(); here = false; edit = false; cur = null; side = ''; draw(); ui.home(); }

  /* ---------- Keeping order ---------- */
  function mark(k) { const o = cur.o; o[k] ? delete o[k] : o[k] = true; note(); save(); draw(); focus(`[data-mark=${k}]`); live(t(k === 'fav' ? (o[k] ? 'Added to your favorites' : 'No longer a favorite') : o[k] ? 'The ribbon is on this page' : 'The ribbon is gone')); }
  function into(name) { const f = folder(name), o = cur.o; if (f && !names().includes(f)) { if (S().folders.length >= MOST_FOLDERS) return toast(t('You can have 40 folders.')); S().folders.push({ id: newId(), name: f }); } f ? o.folder = f : delete o.folder; adding = false; note(); save(); drawn = ''; draw(); focus('[name=folder]'); }
  function rename(was, name) { const f = folder(name); if (!f || f === was) { drawn = ''; return draw(); } const l = S().folders, i = l.findIndex(x => x.name === was); if (l.some(x => x.name === f)) { if (i >= 0) l.splice(i, 1); } else if (i >= 0) l[i].name = f; else l.push({ id: newId(), name: f }); marked().forEach(o => { if (o.folder === was) o.folder = f; }); if (want.folder === was) want.folder = f; save(); drawn = ''; draw(); toast(`“${f}” ${t('saved')}`); }
  function drop(name) { const l = S().folders, i = l.findIndex(x => x.name === name), f = i >= 0 && l.splice(i, 1)[0], held = marked().filter(o => o.folder === name); held.forEach(o => { delete o.folder; }); if (want.folder === name) want.folder = ''; save(); drawn = ''; draw(); focus('.b-leaf h2'); toast(t('The folder is gone. Its pages are still here.'), () => { if (f) S().folders.splice(i, 0, f); const now = marked(); held.forEach(o => { if (now.includes(o)) o.folder = name; }); save(); drawn = ''; draw(); }); }
  function remove() {
    const { k, o } = cur, title = get().title, l = S()[k], i = l.indexOf(o), d = S().draft, e = k === 'rituals' && d ? d.edits : null; if (i < 0) return; l.splice(i, 1); if (e != null) d.edits = e === i ? null : e > i ? e - 1 : e;
    cur = null; edit = false; save(); draw(); focus('.b-search input'); toast(`“${title}” ${t('deleted')}`, () => { S()[k].splice(i, 0, o); if (e != null && S().draft) S().draft.edits = e; save(); if (on()) turn(k, o); });
  }

  /* ---------- The contents ---------- */
  const select = (name, label, options, value, pick) => el('label', { class: 's-field' }, label, el('select', { name, onchange: e => pick(e.target.value) }, options.map(([v, s]) => el('option', { value: v, selected: v === value }, s))));
  const filtered = () => want.kind || want.folder || want.tag || want.only;
  function heading() {
    const F = names(), L = labels(), token = JSON.stringify([F, L, want]); if (token === headed) return; headed = token; if (want.tag && !L.includes(want.tag)) want.tag = ''; if (want.folder && want.folder !== '-' && !F.includes(want.folder)) want.folder = '';
    const a = document.activeElement, was = head.contains(a) && a.name, open = head.querySelector('details')?.open, set = k => v => { want[k] = v; draw(); };
    head.replaceChildren(el('div', { class: 'b-top' }, el('h2', { tabindex: -1 }, t('Your journal')), iconBtn('close', t('Close the journal'), close)),
      el('div', { class: 'b-search' }, el('label', { class: 's-field' }, t('Search your journal'), el('input', { type: 'text', inputmode: 'search', name: 'q', value: q, autocomplete: 'off', oninput: e => { q = e.target.value; contents(); } })), btn(t('New page'), () => start(), { class: 's-act' })),
      el('details', { class: 's-old', open: open || !!filtered() }, el('summary', {}, t('Choose and sort')), el('div', { class: 'b-filters' },
        select('kind', t('Kind of page'), [['', t('Every kind')], ...Object.entries(KIND).map(([k, v]) => [k, t(v)])], want.kind, set('kind')), select('only', t('Marked'), [['', t('All pages')], ['fav', t('Favorites')], ['ribbon', t('Bookmarked')]], want.only, set('only')),
        select('in', t('Folder'), [['', t('Every folder')], ['-', t('In no folder')], ...F.map(f => [f, f])], want.folder, set('folder')), L.length > 0 && select('tag', t('Tag'), [['', t('Every tag')], ...L.map(x => [x, x])], want.tag, set('tag')),
        select('sort', t('Order'), [['new', t('Newest first')], ['old', t('Oldest first')], ['title', t('By title')]], want.sort, set('sort')))));
    if (was) head.querySelector(`[name="${was}"]`)?.focus({ preventScroll: true });
  }
  function piece(p) {  // The words around what was looked for, or the beginning
    const s = p.words.replace(/\s+/g, ' ').trim(), w = bare(q.trim()).split(/\s+/)[0]; if (!w) return s.slice(0, 90);
    const flat = [...s].map(c => bare(c)[0] || ' ').join(''), i = [...s].length === s.length ? flat.indexOf(w) : -1; if (i < 0) return s.slice(0, 90);
    const a = Math.max(0, i - 34); return [a ? '…' : '', s.slice(a, i), el('mark', {}, s.slice(i, i + w.length)), s.slice(i + w.length, i + 60)];
  }
  function contents() {
    const got = shown(), a = document.activeElement, at = list.contains(a) && a.dataset.page, any = marked().length, y = list.scrollTop, id = p => p.k + (p.o.key || p.o.id);
    list.replaceChildren(el('p', { class: 'b-said', role: 'status' }, q || filtered() ? `${got.length} ${t(got.length === 1 ? 'page found' : 'pages found')}` : ''),
      got.length ? el('ul', { class: 's-things' }, got.map(p => el('li', {}, el('button', { type: 'button', class: 'b-row', 'data-page': id(p), 'aria-current': cur?.o === p.o && 'true', onclick: () => turn(p.k, p.o) },
        el('b', {}, p.title), el('span', { class: 'b-marks' }, p.o.ribbon && el('i', { role: 'img', 'aria-label': t('Bookmarked') }, icon('keep')), p.o.fav && el('i', { role: 'img', 'aria-label': t('Favorite') }, icon('star'))), el('span', {}, [t(KIND[p.kind]), p.when && new Date(p.when + 'T12:00').toLocaleDateString(lang, { dateStyle: 'medium' }), p.o.folder].filter(Boolean).join(', ')), q.trim() ? el('small', {}, piece(p)) : null))))
        : el('p', { class: 's-hint' }, t(any ? 'No page fits this.' : 'Nothing here yet. Your reflections, practices, readings and saved altars will appear here too.')),
      filtered() || q ? btn(t('Show every page'), () => { q = ''; want = { ...want, kind: '', folder: '', tag: '', only: '' }; headed = ''; draw(); focus('.b-search input'); }, { class: 's-link' }) : '',
      el('div', { class: 's-stack b-foot' }, btn(t('Folders'), () => view('folders')), btn(t('Copies, saved altars and erasing'), ui.keep)), el('p', { class: ui.kept() ? 's-hint' : 's-warn' }, t(ui.kept() ? 'This journal is kept in this browser only. It is not sent to us, it is not locked, and no search on this site looks into it. Save a copy as a file now and then.' : CANNOT)));
    list.scrollTop = y; if (at) (list.querySelector(`[data-page="${at}"]`) || head.querySelector('input')).focus({ preventScroll: true });
  }
  const CANNOT = 'This browser is not letting us save. What you write will be gone when you close the page, unless you save a copy as a file.';

  /* ---------- The page on the right ---------- */
  const paras = s => s.trim() && el('div', { class: 'b-text' }, s.trim()), all0 = () => btn([icon('leave'), t('All pages')], () => turn(null, null), { class: 's-link b-all' });
  function extras({ k, o }) {  // What a kept thing holds besides what the visitor wrote about it
    if (k === 'readings' || k === 'casts') { const x = tell(k, o); return [x && x.name !== get().title && el('p', { class: 'b-sub' }, x.name), x ? el('ol', { class: 'b-lines' }, x.lines.map(([a, own]) => el('li', {}, a, own && el('div', { class: 'b-text' }, own)))) : el('p', { class: 'b-sub' }, t('The names of the cards and signs have not loaded.'))]; }
    if (k === 'rituals') return [o.intention && el('p', { class: 'b-sub' }, o.intention), el('ol', { class: 'b-lines' }, o.steps.map(s => el('li', {}, el('b', {}, s.title || t({ prepare: 'Prepare', open: 'Opening', words: 'Words', act: 'Action', quiet: 'Quiet', close: 'Closing' }[s.part])), s.text && el('div', { class: 'b-text' }, s.text), s.quote && el('div', { class: 'b-text' }, `“${s.quote}” ${s.by}`))))];
    if (k === 'saved') return [el('p', { class: 'b-sub' }, say(...DATA.places[o.place])), o.things.length ? el('ul', { class: 'b-lines' }, o.things.map(a => el('li', {}, ui.called(a), a.text && `: ${a.text}`))) : el('p', { class: 'b-sub' }, t('Nothing on it.'))];
    return o.source ? [el('p', { class: 'b-source' }, `${t('Where it comes from')}: `, /^https?:\/\/\S+$/.test(o.source.trim()) ? el('a', { href: o.source.trim(), target: '_blank', rel: 'noopener noreferrer' }, o.source.trim()) : o.source)] : [];
  }
  const place = { rituals: ['Open it under Practice', o => ui.practice(S().rituals.indexOf(o))], readings: ['Lay it out again', o => ui.relay('readings', o)], casts: ['Open it again', o => ui.relay('casts', o)], saved: ['Open this altar', o => ui.altar(o)] };
  function read() {
    const p = get(), { k, o } = p;
    return [all0(), el('header', {}, el('p', { class: 'b-kind' }, [t(KIND[p.kind]), date(p.when)].filter(Boolean).join(', ')), el('h2', { tabindex: -1 }, p.title)),
      k === 'entries' || k === 'notes' ? [paras(o.text) || el('p', { class: 'b-sub' }, t('Nothing is written here yet.')), extras(p)] : [extras(p), o.text && [el('h3', {}, t('What you wrote')), paras(o.text)]],
      linked(o), (o.folder || o.tags) && el('p', { class: 'b-filed' }, o.folder && btn(`${t('Folder')}: ${o.folder}`, () => { want = { ...want, folder: o.folder }; draw(); if (narrow()) turn(null, null); }, { class: 's-link' }), (o.tags || []).map(x => btn(x, () => { want = { ...want, tag: x }; draw(); if (narrow()) turn(null, null); }, { class: 'b-tag', 'aria-label': `${t('Tag')}: ${x}` }))),
      el('footer', { class: 'b-tools' }, btn(t(k === 'entries' || k === 'notes' ? 'Edit' : 'Folder, tags and words'), () => { edit = true; draw(); leaf.scrollTop = 0; focus(k === 'rituals' ? '[name=folder]' : '.b-title,.b-leaf textarea'); }, { class: 'b-do' }), toggle('fav', 'star', 'Favorite'), toggle('ribbon', 'keep', 'Bookmark'), k === 'entries' && !linking && btn([icon('link'), t('Connect')], () => { linking = true; draw(); gather(); }, { class: 'b-do', 'data-do': 'connect' }), place[k] && btn(t(place[k][0]), () => { const [, go] = place[k]; here = false; cur = null; go(o); }, { class: 's-link' }), btn(t('Delete'), remove, { class: 's-link' }))];
  }
  // What the page is connected with. My Grimoire knows the names of everything, so it is asked (grimoire.js).
  async function gather() { try { tome = await ui.tome(); if (!on()) return; draw(); await tome.ready(); stamp++; if (on()) { draw(); if (linking) focus('[name=seek]'); } } catch (e) { linking = false; toast(t('This did not load. Check your connection and try again.')); if (on()) draw(); } }
  function connect(ref) { const o = cur.o, l = o.links || [], i = l.indexOf(ref); if (i < 0 && l.length >= MOST_LINKS) return toast(`${t('A page can be connected with this many things')}: ${MOST_LINKS}`); const next = i < 0 ? [...l, ref] : l.filter(r => r !== ref); next.length ? o.links = next : delete o.links; note(); save(); draw(); live(t(i < 0 ? 'Connected' : 'No longer connected')); }
  function linked(o) {
    const l = o.links || []; if (!l.length && !linking) return ''; if (!tome) { if (!linking) queueMicrotask(gather); return el('p', { class: 'b-sub' }, t('Opening')); }
    return [l.length > 0 && [el('h3', {}, t('Connected with')), el('ul', { class: 'g-list b-links' }, l.map(r => { const x = tome.thing(r); return el('li', {}, x ? el('button', { type: 'button', class: 'g-row', 'data-to': r, onclick: () => { here = false; cur = null; tome.page(r); } }, el('span', { class: 'g-face' + (x.face ? ' is-picture' : '') }, x.face ? el('img', { src: x.face, alt: '' }) : icon('link')), el('span', { class: 'g-name' }, el('b', {}, x.title), el('small', {}, [x.kind, x.sub].filter(Boolean).join(', ')))) : el('span', { class: 'b-sub' }, t(x === null ? 'Something that is no longer here' : 'Opening')), (linking || x === null) && btn(t('Remove'), () => { connect(r); focus(linking ? '[name=seek]' : '.b-leaf h2'); }, { class: 's-link', 'aria-label': `${t('Remove')}: ${x?.title || ''}` })); }))],
      linking && tome.linker({ has: l, skip: [], pick: r => { connect(r); focus(`[data-pick="${r}"]`); }, done: () => { linking = false; tome.clearSeek(); draw(); focus('[data-do=connect]'); } })];
  }
  const toggle = (k, i, name) => el('button', { type: 'button', class: 'b-do', 'data-mark': k, 'aria-pressed': String(!!cur.o[k]), onclick: () => mark(k) }, icon(i), t(name)), narrow = () => getComputedStyle(box).getPropertyValue('--one').trim() === '1';
  function write() {
    const { k, o, kind } = get(), put = (f, v) => { cur.o[f] = v; note(); save(); contents(); }, line = (f, label, max, more = {}) => el('label', { class: 'b-field' }, label, el('input', { name: f, maxlength: max, value: o[f] || '', autocomplete: 'off', oninput: e => put(f, e.target.value), ...more }));
    const own = k === 'entries', words = own || k === 'notes' || k === 'readings' || k === 'casts';
    return [all0(), (own || k === 'notes') && line('title', t('Title'), own ? 120 : 80, { class: 'b-title' }), k === 'saved' && el('label', { class: 'b-field' }, t('Name'), el('input', { name: 'name', class: 'b-title', maxlength: 60, value: o.name, autocomplete: 'off', oninput: e => put('name', e.target.value) })), !own && k !== 'notes' && k !== 'saved' && el('h2', { tabindex: -1 }, get().title),
      own && el('div', { class: 'b-two' }, el('label', { class: 'b-field' }, t('Kind of page'), el('select', { name: 'kind', onchange: e => { put('kind', e.target.value); drawn = ''; draw(); focus('.b-leaf [name=kind]'); } }, KINDS.map(x => el('option', { value: x, selected: x === kind }, t(KIND[x]))))), line('when', t('Date, if you like'), null, { type: 'date', min: '1000-01-01', max: '9999-12-31' })),
      words && el('label', { class: 'b-field' }, t(own || k === 'notes' ? 'Your words' : 'What do you make of it?'), el('textarea', { name: 'text', rows: own ? 14 : 8, maxlength: own ? LONGEST : 4000, value: o.text, oninput: e => { put('text', e.target.value); grow(e.target); } })),
      own && line('source', t('Where it comes from, if you want to note it'), 300), own && kind === 'research' && el('p', { class: 'b-sub' }, t('These are your own notes. They are never added to the records of this site.')),
      el('div', { class: 'b-two' }, adding ? el('form', { class: 'b-new', onsubmit: e => { e.preventDefault(); into(e.target.elements.folder.value); } }, el('label', { class: 'b-field' }, t('Name of the new folder'), el('input', { name: 'folder', maxlength: 40, autocomplete: 'off' })), el('button', { class: 'b-do' }, t('Add'))) : el('label', { class: 'b-field' }, t('Folder'), el('select', { name: 'folder', onchange: e => { if (e.target.value === '+') { adding = true; drawn = ''; draw(); focus('[name=folder]'); } else into(e.target.value === '-' ? '' : e.target.value.slice(1)); } }, [['-', t('In no folder')], ...names().map(f => ['=' + f, f]), ['+', t('New folder')]].map(([v, s]) => el('option', { value: v, selected: v === (o.folder ? '=' + o.folder : '-') }, s)))),
        el('label', { class: 'b-field' }, t('Tags, with commas between them'), el('input', { name: 'tags', maxlength: 400, value: (o.tags || []).join(', '), autocomplete: 'off', onchange: e => { const l = tags(e.target.value.split(',')); l.length ? cur.o.tags = l : delete cur.o.tags; e.target.value = l.join(', '); note(); save(); draw(); } }))),
      el('footer', { class: 'b-tools' }, btn(t('Done'), () => { const o = cur.o; if (cur.k === 'entries' && empty(o)) return turn(null, null); if (cur.k === 'saved' && !o.name.trim()) { o.name = t('My altar'); save(); } edit = false; note(); draw(); leaf.scrollTop = 0; focus('.b-leaf h2'); }, { class: 'b-do is-main' }), el('span', { class: 'b-kept', role: 'status' }), btn(t('Delete'), remove, { class: 's-link' }))];
  }
  const grow = a => { a.style.height = 'auto'; a.style.height = `${a.scrollHeight + 4}px`; };
  const SIDE = {
    '': () => [el('header', { class: 'b-cover' }, el('h2', { tabindex: -1 }, t('Your journal')), el('p', {}, t('A book for prayers, dreams, intentions, passages you want to keep, and anything else. Your reflections, practices, readings and saved altars are in it too.')), el('p', {}, t('Only you write in it. We cannot read it, and it is kept apart from the records of this site.'))), el('div', { class: 'b-begin' }, el('h3', {}, t('Write a new page')), el('div', { class: 'b-kinds' }, ['reflection', 'dream', 'gratitude', 'noticed', 'intention', 'prayer', 'research', 'writing'].map((k, i) => btn(t(KIND[k]), () => start({ kind: k }), { class: 'b-do' + (i ? '' : ' is-main'), 'data-kind': k })))), el('p', { class: 'b-sub' }, t('Every page has a kind, and may have a date, a folder and tags. A star makes it a favorite. A ribbon keeps it at the top.'))],
    folders: () => { const F = names(); return [all0(), el('h2', { tabindex: -1 }, t('Folders')), el('p', { class: 'b-sub' }, t('Change a name and press Enter. Two folders with the same name become one.')), F.length ? el('ul', { class: 'b-folders' }, F.map(f => el('li', {}, el('form', { onsubmit: e => { e.preventDefault(); rename(f, e.target.elements.name.value); } }, el('label', { class: 'b-field' }, el('span', { class: 'b-said' }, `${t('Name')}: ${f}`), el('input', { name: 'name', maxlength: 40, value: f, autocomplete: 'off', onchange: e => rename(f, e.target.value) }))), btn(t('Show its pages'), () => { want = { ...want, folder: f }; turn(null, null); }, { class: 's-link', 'aria-label': `${t('Show its pages')}: ${f}` }), btn(t('Delete'), () => drop(f), { class: 's-link', 'aria-label': `${t('Delete')} ${f}` })))) : el('p', { class: 'b-sub' }, t('No folders yet.')),
      el('form', { class: 'b-new', onsubmit: e => { e.preventDefault(); const i = e.target.elements.name, f = folder(i.value); if (!f || names().includes(f)) return; if (S().folders.length >= MOST_FOLDERS) return toast(t('You can have 40 folders.')); S().folders.push({ id: newId(), name: f }); save(); draw(); focus('.b-new input'); } }, el('label', { class: 'b-field' }, t('New folder'), el('input', { name: 'name', maxlength: 40, autocomplete: 'off' })), el('button', { class: 'b-do' }, t('Add')))]; }
  };

  function find() {  // Another tab has saved, so the same page may now be another object. First the page as it was, then the one with the same key.
    if (!cur || S()[cur.k].includes(cur.o)) return; const l = S()[cur.k], o = l.find(x => plain(x) === snap) || (cur.o.key && l.find(x => x.key === cur.o.key));
    if (!o) { cur = null; edit = false; return; } cur = { k: cur.k, o }; if (plain(o) !== snap) { stamp++; note(); }
  }
  function sync() {  // Called by every redraw. True while the book is open.
    const open = on(); app.classList.toggle('has-book', open); if (box.hidden === open) { box.hidden = !open; drawn = headed = ''; if (!open) { head.replaceChildren(); list.replaceChildren(); leaf.replaceChildren(); } } if (!open) return false;
    ui.volume()?.paint(); find(); heading(); contents(); box.classList.toggle('is-open', !!(cur || side));
    const x = cur && tell(cur.k, cur.o), token = [cur ? cur.k + cur.o.id : side, edit, stamp, linking, !!tome, ui.volume()?.page(), edit ? adding : cur ? plain(cur.o) : '', !!x, !cur && side === 'folders' ? names().join('\n') : ''].join('|');
    if (token !== drawn) { drawn = token; const a = document.activeElement, was = leaf.contains(a) && a.name, y = leaf.scrollTop, spot = was && a.selectionStart; leaf.replaceChildren(el('div', { class: `b-paper ${ui.volume()?.page() || ''}` + (cur?.o.ribbon ? ' has-ribbon' : '') }, (cur ? edit ? write() : read() : SIDE[side]()).flat(9).filter(x => x != null && x !== false && x !== ''))); leaf.scrollTop = y; const b = was && leaf.querySelector(`[name="${was}"]`); if (b) { b.focus({ preventScroll: true }); try { b.setSelectionRange(spot, spot); } catch (e) {} } leaf.querySelectorAll('textarea').forEach(grow); }
    const k = leaf.querySelector('.b-kept'); if (k) { const s = t(ui.kept() ? 'Kept in this browser as you write' : CANNOT); if (k.textContent !== s) k.textContent = s; k.classList.toggle('is-bad', !ui.kept()); }
    return true;
  }

  return {
    box, sync, on, show, write(more) { here = true; ui.close(); want = { ...want, kind: '', folder: '', tag: '', only: '' }; start({ kind: 'reflection', ...more }); },
    about(k, o, write = true) { here = true; ui.close(); turn(k, o, write); if (write) focus('.b-leaf textarea'); },  // A page that was just kept elsewhere, open to write on
    // Everything with a date, for the calendar
    pages: () => ['entries', 'notes', 'readings', 'casts'].flatMap(k => S()[k].filter(o => o.when).map(o => ({ id: k + (o.key || o.id), when: o.when, title: page(k, o).title, open: () => { here = true; ui.close(); turn(k, o); } }))),
    text() {  // The whole journal as a plain file that any program can read
      return `${t('My journal')}\n${date(today())}\n\n` + all().sort((a, b) => a.when.localeCompare(b.when)).map(p => { const { o, k } = p, x = tell(k, o); return [p.title, [t(KIND[p.kind]), date(p.when)].filter(Boolean).join(', '), o.folder && `${t('Folder')}: ${o.folder}`, o.tags && `${t('Tags')}: ${o.tags.join(', ')}`, o.source && `${t('Where it comes from')}: ${o.source}`, '', ...(k === 'rituals' ? [o.intention, ...o.steps.map((s, i) => `${i + 1}. ${[s.title, s.text].filter(Boolean).join(': ')}`)] : k === 'saved' ? o.things.map(a => `- ${ui.called(a)}${a.text ? `: ${a.text}` : ''}`) : x ? [x.name, ...x.lines.map(([a, own]) => `- ${a}${own ? `\n  ${own}` : ''}`)] : []), o.text].filter(s => s != null && s !== false).join('\n').trim(); }).join(`\n\n${'-'.repeat(40)}\n\n`) + '\n';
    },
    leave() { tidy(); here = edit = linking = false; cur = null; side = ''; }, esc() { if (!on()) return false; if (linking) { linking = false; draw(); focus('[data-do=connect]'); } else if (adding) { adding = false; drawn = ''; draw(); focus('[name=folder]'); } else if (edit) { if (cur.k === 'entries' && empty(cur.o)) turn(null, null); else { edit = false; draw(); focus('.b-leaf h2'); } } else if (cur || side) turn(null, null); else close(); return true; },
    moved: () => { headed = ''; }, reset() { tidy(); here = edit = adding = false; cur = null; side = q = ''; want = { kind: '', folder: '', tag: '', only: '', sort: 'new' }; }
  };
}
