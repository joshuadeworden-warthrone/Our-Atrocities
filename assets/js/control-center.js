/* What is personal in the Control Center: shortcuts, pinned places, this page's own tools, Theia's line, and making it your own.
   shared-navigation.js fetches this file when someone reaches for the menu. Everything is kept in this browser and nothing is sent anywhere.
   Of the Sanctuary it knows only that something was saved there: it never reads what. How it works: docs/control-center.md. */
(function () {
  'use strict';
  const nav = window.OANavigation, base = nav.base, es = nav.spanish, tr = (a, b) => es ? b : a, cc = document.querySelector('.cc'), panel = cc.querySelector('.cc-panel');
  const body = panel.querySelector('.cc-body'), own = panel.querySelector('.cc-own'), groups = panel.querySelector('.cc-groups'), ask = panel.querySelector('.cc-ask'), input = ask.querySelector('input'), less = panel.querySelector('.cc-less');
  const KEY = 'oa-control-center', MOST = 12, read = (k, other) => { try { return JSON.parse(localStorage.getItem(k)) ?? other; } catch { return other; } };
  const has = k => { try { return localStorage.getItem(k) !== null; } catch { return false; } };
  const at = h => new URL(h, base).href, here = location.href.split('#')[0], DATA = { places: [], films: {}, lessons: {}, days: {}, changed: {} };
  const place = id => DATA.places.find(p => p.id === id);

  function el(tag, more = {}, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(more)) if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v === true) e.setAttribute(k, ''); else if (v !== false && v != null) e.setAttribute(k, v);
    e.append(...kids.filter(k => k != null)); return e;
  }
  const sprite = cc.querySelector('.cc-tile use').getAttribute('href').split('#')[0];
  function ico(name) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); s.setAttribute('class', 'ico'); s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', `${sprite}#${name}`); s.append(u); return s; }

  /* ---------- The visitor's choices ---------- */
  // where: what each starting layout puts first when there is more to pick up again than there is room for.
  const LAYOUTS = {
    standard: { name: ['Standard', 'Estándar'], pins: [], density: 'comfortable', where: '' },
    researcher: { name: ['Researcher', 'Investigador'], pins: ['workspace', 'sources', 'web', 'claims'], density: 'compact', where: 'research' },
    explorer: { name: ['Explorer', 'Explorador'], pins: ['observatory', 'atlas', 'belief', 'secrets'], density: 'comfortable', where: 'explore' },
    sanctuary: { name: ['Sanctuary', 'Santuario'], pins: ['altar', 'practice', 'journal', 'calendar', 'flame'], density: 'comfortable', where: 'sanctuary' },
    student: { name: ['Student', 'Estudiante'], pins: ['teachers', 'web', 'academy', 'glossary'], density: 'comfortable', where: 'learn' },
  };
  // The only way in: saved choices and opened files both pass through here.
  function clean(x) {
    x = x && typeof x === 'object' ? x : {}; const layout = Object.hasOwn(LAYOUTS, x.layout) ? x.layout : 'standard', seen = {};
    if (x.seen && typeof x.seen === 'object') for (const [k, v] of Object.entries(x.seen).slice(0, 500)) if (/^[a-z0-9-]{1,120}$/.test(k) && /^\d{4}-\d\d-\d\d$/.test(v)) seen[k] = v;
    return { version: 1, layout, pins: Array.isArray(x.pins) ? [...new Set(x.pins)].filter(p => typeof p === 'string' && place(p)).slice(0, MOST) : [...LAYOUTS[layout].pins],
      density: ['compact', 'comfortable'].includes(x.density) ? x.density : LAYOUTS[layout].density, words: x.words !== false, suggest: x.suggest !== false, seen };
  }
  let mine = clean({});
  function keep() { try { localStorage.setItem(KEY, JSON.stringify(mine)); return true; } catch { say(tr('This browser is not keeping changes, so they last until you leave.', 'Este navegador no guarda los cambios; duran hasta que salgas.')); return false; } }
  function dress() { panel.classList.toggle('cc-compact', mine.density === 'compact'); panel.classList.toggle('cc-icons', !mine.words); panel.querySelectorAll('.cc-tile').forEach(a => { if (mine.words) a.removeAttribute('title'); else a.title = a.querySelector('span').textContent; }); }
  const live = el('p', { class: 'sr-only cc-live', role: 'status', style: 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);margin:0' }); panel.append(live);
  const say = t => { live.textContent = ''; setTimeout(() => { live.textContent = t; }, 30); };

  /* ---------- Picking up again ---------- */
  // Each one is offered only when what it promises is there. of: which starting layout likes it. when: how lately it was used, if that is known.
  function shortcuts() {
    if (!mine.suggest) return [];
    const out = [], add = (icon, of, name, note, href, when, done) => out.push({ icon, of, name, note, href: at(href), when: when || 0, done });
    const films = Object.entries(read('oa-museum', {})?.films || {}).filter(([k, f]) => DATA.films[k] && f?.mark?.scene).sort((a, b) => (b[1].when || 0) - (a[1].when || 0))[0];
    if (films) add('continue', 'explore', tr('Continue the documentary', 'Seguir el documental'), tr(...DATA.films[films[0]]), `museum/${films[0]}.html#scene=${encodeURIComponent(films[1].mark.scene)}&at=${(+films[1].mark.at || 0).toFixed(2)}`, films[1].when);
    const last = read('oa-last-read', null); if (last && typeof last.title === 'string' && /^[a-z0-9-]+$/.test(last.id) && /^[a-z0-9-]+$/.test(last.at)) add('vault', 'research', tr('Continue reading', 'Seguir leyendo'), last.title, `events/${last.id}.html#${last.at}`, last.when);
    const saved = (k => Array.isArray(k) ? k.filter(x => typeof x === 'string') : [])(read('oa-saved-records', [])), themes = read('oa-saved-collections', []), projects = [read('oa-project-last', null), ...Object.values(read('oa-projects', {}) || {})].filter(p => p && p.name); // the first is written by projects.js; the rest are from before the projects moved
    for (const id of saved) { const now = DATA.changed[id]; if (!now) continue; if (!mine.seen[id]) { mine.seen[id] = now; fresh = true; } else if (now > mine.seen[id] && !out.some(x => x.done)) add('edit', 'research', tr('A record you saved has changed', 'Un registro guardado ha cambiado'), nameOf(id), `events/${id}.html`, Date.now(), () => { mine.seen[id] = now; keep(); }); }
    if (projects[0]) add('workspace', 'research', tr('Resume your research', 'Retomar tu investigación'), String(projects[0].name), 'workspace.html', projects[0].at);
    else if (saved.length) add('saved', 'research', tr('Open your saved records', 'Abrir tus registros guardados'), `${saved.length} ${saved.length === 1 ? tr('record', 'registro') : tr('records', 'registros')}`, 'workspace.html');
    if (Array.isArray(themes) && themes.length) add('collections', 'research', tr('Open your saved collections', 'Abrir tus colecciones guardadas'), `${themes.length} ${themes.length === 1 ? tr('collection', 'colección') : tr('collections', 'colecciones')}`, 'workspace.html');
    for (const k of Object.keys(DATA.lessons)) { const p = read(`oa-tour-${k}-pos`, null); if (p && !p.done && p.i >= 0) { add('education', 'learn', tr('Continue the lesson', 'Seguir la lección'), DATA.lessons[k], `atlas.html#lesson=${k}`); break; } }
    if (has('oa-sanctuary')) { add('altar', 'sanctuary', tr('Return to your altar', 'Volver a tu altar'), tr('As you left it', 'Como lo dejaste'), 'sanctuary.html#inside=altar'); if (mine.layout === 'sanctuary') add('practice', 'sanctuary', tr('Resume your practice', 'Retomar tu práctica'), tr('Guided practice', 'Práctica guiada'), 'sanctuary.html#inside=practice'); }
    if (has('oa-observatory')) add('observatory', 'explore', tr('Return to your sky', 'Volver a tu cielo'), tr('Celestial Observatory', 'Observatorio celeste'), 'observatory.html');
    const d = new Date(), today = DATA.days[`${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`]?.[0];
    if (today) today[1] = today[1].replace(/ \([^)]*\)$/, '');
    if (today) add('today', 'learn', `${tr('On this day', 'Un día como hoy')}, ${today[2]}`, { on: today[1], began: `${tr('Began', 'Comenzó')}: ${today[1]}`, ended: `${tr('Ended', 'Terminó')}: ${today[1]}` }[today[3]], `events/${today[0]}.html`, 1);
    const want = LAYOUTS[mine.layout].where, day = 864e5, worth = x => (x.of === want ? 3 : 0) + (x.when > 1 ? 2 + Math.max(0, 1 - (Date.now() - x.when) / (30 * day)) : x.when ? 0 : 1);
    return out.filter(x => x.href.split('#')[0] !== here).map((x, i) => [worth(x) - i / 1000, x]).sort((a, b) => b[0] - a[0]).slice(0, 4).map(x => x[1]);
  }
  let fresh = false;
  const nameOf = id => { for (const list of Object.values(DATA.days)) { const hit = list.find(x => x[0] === id); if (hit) return hit[1]; } return id.replace(/-/g, ' ').replace(/^./, c => c.toUpperCase()); };

  /* ---------- This page's own tools ---------- */
  // A tool is listed only while the page really has it, and it presses the page's own button. [icon, English, Spanish, what to press or go to, "show" to bring it into view]
  const TOOLS = [
    ['[data-story].record', [['cite', 'Cite this record', 'Citar este registro', '[data-cite-title]'], ['save', 'Save this record', 'Guardar este registro', '[data-oa-save="record"][aria-pressed="false"]'], ['sources', 'See its sources', 'Ver sus fuentes', '.record-sources', 'show'], ['place', 'See it on the Atlas', 'Verlo en el Atlas', '.record-go[href*="atlas.html"]']]],
    ['#oa-canvas-tools', [['layers', 'Map layers', 'Capas del mapa', '#oa-layer-panel:not([open])>summary'], ['borders', 'Borders by year', 'Fronteras por año', '#t-borders,#discover-period[aria-expanded="false"]', '#t-borders'], ['filter', 'Research', 'Investigar', '#toggle-filters'], ['flat-map', 'Flat map', 'Mapa plano', '[data-view="map"][aria-pressed="false"]'], ['globe', 'Globe', 'Globo', '[data-view="globe"][aria-pressed="false"]'], ['today', 'On this day', 'Un día como hoy', '#otd-btn']]],
    ['#mu-stage', [['play', 'Play or pause', 'Reproducir o pausar', '#mu-poster [data-start="full"],#mu-play'], ['chapters', 'Chapters', 'Capítulos', '#mu-chapters:not([open])>summary'], ['transcript', 'Transcript', 'Transcripción', '#script', 'show'], ['lens', 'Examine the evidence', 'Examinar las pruebas', '#tab-investigate']]],
    ['#s-enter', [['altar', 'My altar', 'Mi altar', '#inside=altar'], ['calendar', 'My calendar', 'Mi calendario', '#inside=calendar'], ['journal', 'My journal', 'Mi diario', '#inside=journal'], ['practice', 'Guided practice', 'Práctica guiada', '#inside=practice']]],
    ['#ob-stage', [['clock', 'Choose a time', 'Elegir la hora', '#ob-when'], ['constellation', 'What to show', 'Qué mostrar', '#ob-layers'], ['lens', 'Find in the sky', 'Buscar en el cielo', '#ob-find']]],
  ];
  // A fifth part is 'show', or a button that can be used once the first is pressed.
  function tools() {
    const set = TOOLS.find(t => document.querySelector(t[0])); if (!set) return [];
    return set[1].map(([icon, en, sp, to, how]) => {
      if (/^#inside=/.test(to)) return { icon, name: tr(en, sp), href: here + to };
      const target = [...document.querySelectorAll(to)].find(e => e.getClientRects().length && !e.disabled && !e.closest('[inert]')); if (!target) return null;  // the first one that can be used now
      return { icon, name: tr(en, sp), run() { nav.close(); if (how !== 'show') { target.focus({ preventScroll: true }); target.click(); if (how && target !== document.querySelector(how)) document.querySelector(how).click(); return; } if (target.tagName === 'DETAILS') target.open = true; if (!target.hasAttribute('tabindex')) target.tabIndex = -1; target.scrollIntoView({ block: 'start' }); target.focus({ preventScroll: true }); } };
    }).filter(Boolean).slice(0, 4);
  }

  const chip = x => x.run ? el('button', { type: 'button', class: 'cc-chip', title: !mine.words && x.name, onclick: x.run }, ico(x.icon), el('span', {}, x.name)) : el('a', { class: 'cc-chip', href: x.href, 'data-cc': x.id, title: !mine.words && x.name }, ico(x.icon), el('span', {}, x.name));
  const called = p => tr(p.en, p.es), pinned = () => mine.pins.map(place).filter(Boolean).map(p => ({ id: p.id, icon: p.icon, name: called(p), href: at(p.href) }));
  const part = (name, box) => el('div', { role: 'group', 'aria-label': name }, el('p', { class: 'cc-h' }, name), box);
  function paint() {
    dress(); fresh = false; const pins = pinned(), again = shortcuts(), now = tools(); if (fresh) keep();
    own.replaceChildren(...[
      pins.length && part(tr('Pinned', 'Fijados'), el('div', { class: 'cc-line' }, ...pins.map(chip))),
      now.length && part(tr('On this page', 'En esta página'), el('div', { class: 'cc-line' }, ...now.map(chip))),
      again.length && part(tr('For you', 'Para ti'), el('div', { class: 'cc-quick' }, ...again.map(x => el('a', { class: 'cc-go', href: x.href, onclick: x.done }, ico(x.icon), el('span', {}, el('b', {}, x.name), el('small', {}, x.note)))))),
    ].filter(Boolean)); own.hidden = !own.children.length; if (matchMedia('(max-width:650px)').matches && !own.querySelector('.cc-chip')) groups.after(own); else groups.before(own);  /* On a phone the day's suggestions wait under the places */ hint.hidden = pins.length > 0;
  }

  /* ---------- Theia's line ---------- */
  const usual = [...body.children, panel.querySelector('.cc-how')], found = el('div', { class: 'cc-found', id: 'cc-found', role: 'listbox', 'aria-label': tr('What Theia found', 'Lo que encontró Theia'), hidden: true }); body.append(found);
  for (const [k, v] of Object.entries({ role: 'combobox', 'aria-expanded': 'false', 'aria-controls': 'cc-found', 'aria-autocomplete': 'list' })) input.setAttribute(k, v);
  ask.append(el('kbd', { 'aria-hidden': 'true' }, /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'));
  let theia = null, turn = 0, timer, picked = 0;
  const wake = () => theia || (theia = window.Theia ? Promise.resolve(window.Theia) : new Promise((ok, no) => { const s = el('script', { src: `${base}assets/js/theia.js${nav.version}` }); s.onload = () => ok(window.Theia); s.onerror = () => { theia = null; no(); }; document.head.append(s); }));
  // Things to do, not only places to go. The words are for finding them.
  function commands() {
    const list = DATA.places.map(p => ({ name: called(p), find: `${p.en} ${p.es} ${p.find}`, icon: p.icon, href: at(p.href) }));
    for (const s of shortcuts()) list.unshift({ name: s.name, note: s.note, find: `${s.note} ${{ continue: 'film documentary museum documental', vault: 'record registro', altar: 'altar restore restaurar', workspace: 'research saved investigacion', observatory: 'sky observatory cielo' }[s.icon] || ''}`, icon: s.icon, href: s.href, run: s.done });
    for (const t of tools()) list.unshift({ name: t.name, note: tr('On this page', 'En esta página'), find: '', icon: t.icon, href: t.href, run: t.run });
    list.push({ name: tr('Find historical records', 'Buscar registros históricos'), find: 'evidence vault search records registros', icon: 'vault', href: at('index.html') },
      { name: tr('Cambiar a español', 'Switch to English'), find: 'language interface idioma interfaz spanish english español ingles translate', icon: 'language', run: swap },
      { name: tr('Customize the Control Center', 'Personalizar el Centro de control'), find: 'settings preferences pin shortcuts layout ajustes preferencias fijar', icon: 'customize', run: custom });
    const s = document.getElementById('open-settings'); if (s) list.push({ name: tr('Reading settings', 'Ajustes de lectura'), find: 'text size contrast motion accessibility settings letra contraste movimiento accesibilidad', icon: 'accessibility', run() { nav.close(); s.click(); } });
    return list;
  }
  // "Open my altar" and "take me to the altar" both ask for the altar.
  const bare = q => q.replace(/^\s*(?:please\s+|por favor\s+)?(?:open|find|go to|go|take me to|show me|show|start|continue|resume|return to|restore|explore|switch to|change|abre|abrir|buscar|busca|ir a|ve a|llevame a|muestra|muestrame|continuar|seguir|explorar|cambiar)\b\s*/i, '').replace(/\b(?:relevant|page|section|pagina|seccion|mis?|el|la|los|las)\b/gi, ' ').trim();
  function matching(T, q) {
    const words = bare(q); if (!words) return commands().slice(0, 6);
    const seen = new Set(), got = T.rankList(words, commands()), said = got.read || words;
    return got.items.filter(c => T.matchText(said, `${c.name} ${c.find}`) && ![c.name, c.href].some(x => x && seen.has(x)) && seen.add(c.name) && seen.add(c.href || c.name)).slice(0, 4);
  }
  function option(x) {
    const e = el('a', { role: 'option', id: `cc-o${found.querySelectorAll('[role=option]').length}`, 'aria-selected': 'false', tabindex: '-1', href: x.href }, ico(x.icon), el('span', {}, el('b', { style: 'font-weight:600' }, x.name), x.note ? el('small', {}, x.note) : null));
    e.addEventListener('click', ev => { if (x.run) { if (!x.href) ev.preventDefault(); x.run(); } }); return e;
  }
  const options = () => [...found.querySelectorAll('[role=option]')];
  function pick(n, move) { const list = options(); if (!list.length) return; picked = (n + list.length) % list.length; list.forEach((o, i) => o.setAttribute('aria-selected', String(i === picked))); input.setAttribute('aria-activedescendant', list[picked].id); if (move) list[picked].scrollIntoView({ block: 'nearest' }); }
  function group(name, list) { if (!list.length) return; const g = el('div', { role: 'group', 'aria-label': name }, el('p', { class: 'cc-h' }, name)); found.append(g); list.forEach(x => g.append(option(x))); }
  function clear() { clearTimeout(timer); turn++; input.value = ''; found.hidden = true; found.replaceChildren(); input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); }
  const front = v => { usual.forEach(e => { e.style.display = v ? '' : 'none'; }); };
  async function look() {
    const q = input.value.trim(), mineTurn = ++turn; mineBox?.remove(); mineBox = null;
    if (!q) { clear(); front(true); return; }
    let T; try { T = await wake(); } catch { T = null; } if (mineTurn !== turn) return;
    const vault = { icon: 'vault', name: `${tr('Search every record for', 'Buscar en todos los registros')} “${q}”`, href: `${at('index.html')}?q=${encodeURIComponent(q)}` };
    front(false); found.hidden = false; found.replaceChildren(); input.setAttribute('aria-expanded', 'true');
    if (!T) { group(tr('Search', 'Buscar'), [vault]); pick(0); return; }
    const hits = matching(T, q), told = hits.length && bare(q) !== q;  // told: "open my altar" asks for a place, so records are left out
    group(tr('Open', 'Abrir'), hits); group(tr('Search', 'Buscar'), [vault]); pick(0); body.scrollTop = 0;
    clearTimeout(timer); timer = setTimeout(async () => {
      if (q.length < 3 && !/^[A-Z]{2}$/.test(q)) return;
      const quiet = p => p.catch(() => []), [records, people, museum, sacred, faiths] = await Promise.all([told ? [] : quiet(T.records(q, 5)), told ? [] : quiet(T.people(q)), quiet(T.museum(q)), quiet(T.sanctuary(q)), quiet(T.profiles(q))]); if (mineTurn !== turn) return;
      const was = picked, name = x => es && x.es || x.name, note = x => es && x.noteEs || x.note;
      group(tr('Records', 'Registros'), records.map(r => ({ icon: 'vault', name: r.title, href: at(`events/${r.id}.html`) })));
      group(tr('People', 'Personas'), people.slice(0, 3).map(p => ({ icon: 'people', name: p.name, note: p.role, href: at(p.url) })));
      group(tr('Museum, Sanctuary and belief', 'Museo, Santuario y creencias'), [...museum.slice(0, 2).map(x => ({ icon: 'museum', name: name(x), note: note(x), href: at(x.url) })), ...sacred.slice(0, 2).map(x => ({ icon: 'sanctuary', name: name(x), note: note(x), href: at(x.url) })), ...faiths.slice(0, 2).map(x => ({ icon: 'belief', name: x.name, href: at(x.url) }))]);
      pick(was); say(`${options().length} ${tr('results', 'resultados')}`);
    }, 160);
  }
  input.addEventListener('focus', () => wake().catch(() => {}), { once: true });
  input.addEventListener('input', look);
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (!found.hidden) { e.preventDefault(); pick(picked + (e.key === 'ArrowDown' ? 1 : -1), true); } }
    else if (e.key === 'Escape' && input.value) { e.preventDefault(); e.stopPropagation(); clear(); front(true); }
  });
  ask.addEventListener('submit', e => { const o = options()[picked]; if (!found.hidden && o) { e.preventDefault(); o.click(); } else if (!input.value.trim()) e.preventDefault(); });

  /* ---------- Making it your own ---------- */
  function swap() { const to = es ? 'en' : 'es'; try { localStorage.setItem('oa-research-language', JSON.stringify(to)); localStorage.setItem('oa-prefs', JSON.stringify({ ...read('oa-prefs', {}), lang: to })); } catch { say(tr('This browser did not keep the change.', 'Este navegador no guardó el cambio.')); return; } location.reload(); }
  let mineBox = null;
  function done() { const was = !!mineBox; mineBox?.remove(); mineBox = null; front(true); paint(); body.scrollTop = 0; if (was) tune.focus({ preventScroll: true }); }
  function choices(name, key, list, value, set) { return el('fieldset', {}, el('legend', {}, name), el('div', { class: 'cc-pick' }, ...list.map(([v, label]) => el('label', {}, el('input', { type: 'radio', name: `cc-${key}`, value: v, checked: v === value, onchange: () => { set(v); keep(); dress(); } }), label)))); }
  function custom(focus) {
    clear(); front(false); mineBox?.remove();
    const pins = el('ul', { class: 'cc-pins' }), redo = to => { keep(); custom(to); };
    mine.pins.forEach((id, n) => { const p = place(id), step = (d, icon, word) => el('button', { type: 'button', id: `cc-${icon}-${id}`, 'aria-label': `${word}: ${called(p)}`, disabled: !mine.pins[n + d], onclick: () => { mine.pins.splice(n, 1); mine.pins.splice(n + d, 0, id); say(`${called(p)}: ${n + d + 1} ${tr('of', 'de')} ${mine.pins.length}`); redo(mine.pins[n + 2 * d] ? `cc-${icon}-${id}` : `cc-${icon === 'collapse' ? 'expand' : 'collapse'}-${id}`); } }, ico(icon));
      pins.append(el('li', {}, ico(p.icon), el('span', {}, called(p)), step(-1, 'collapse', tr('Move up', 'Subir')), step(1, 'expand', tr('Move down', 'Bajar')), el('button', { type: 'button', 'aria-label': `${tr('Unpin', 'Quitar')}: ${called(p)}`, onclick: () => { mine.pins.splice(n, 1); say(`${called(p)}: ${tr('unpinned', 'quitado')}`); redo('cc-custom-h'); } }, ico('close')))); });
    const full = mine.pins.length >= MOST, rest = DATA.places.filter(p => !p.quiet && !mine.pins.includes(p.id));
    const file = el('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async () => {
      let x; try { x = JSON.parse(await file.files[0].text()); } catch { x = null; }
      if (!x || x.kind !== 'our-atrocities-control-center') { say(''); note.textContent = tr('That is not a Control Center file. Choose one you saved here.', 'No es un archivo del Centro de control. Elige uno guardado aquí.'); return; }
      mine = clean(x.choices); keep(); custom('cc-custom-h'); say(tr('Your choices are back.', 'Tus preferencias han vuelto.')); } });
    const note = el('p', { class: 'cc-note', role: 'status', style: 'padding:0' });
    mineBox = el('div', { class: 'cc-mine' },
      el('div', { class: 'cc-mine-top' }, el('button', { type: 'button', 'aria-label': tr('Back to the Control Center', 'Volver al Centro de control'), onclick: done }, ico('back')), el('h2', { id: 'cc-custom-h', tabindex: '-1' }, tr('Customize', 'Personalizar'))),
      choices(tr('Start from', 'Empezar con'), 'layout', Object.entries(LAYOUTS).map(([k, v]) => [k, tr(...v.name)]), mine.layout, v => { mine.layout = v; mine.pins = [...LAYOUTS[v].pins]; mine.density = LAYOUTS[v].density; setTimeout(() => { custom(); panel.querySelector(`[name=cc-layout][value=${v}]`).focus(); }); }),
      el('fieldset', {}, el('legend', {}, tr('Pinned', 'Fijados')), pins, el('div', { class: 'cc-line', style: 'padding:0' }, ...rest.map(p => el('button', { type: 'button', class: 'cc-chip cc-add', disabled: full, 'aria-label': `${tr('Pin', 'Fijar')}: ${called(p)}`, onclick: () => { mine.pins.push(p.id); say(`${called(p)}: ${tr('pinned', 'fijado')}`); redo('cc-custom-h'); } }, ico('add'), called(p))))),
      choices(tr('Size', 'Tamaño'), 'density', [['comfortable', tr('Comfortable', 'Amplio')], ['compact', tr('Compact', 'Compacto')]], mine.density, v => { mine.density = v; }),
      choices(tr('Show', 'Mostrar'), 'words', [['yes', tr('Icons and names', 'Iconos y nombres')], ['no', tr('Icons only', 'Solo iconos')]], mine.words ? 'yes' : 'no', v => { mine.words = v === 'yes'; }),
      el('label', { class: 'cc-check' }, el('input', { type: 'checkbox', checked: mine.suggest, onchange: e => { mine.suggest = e.target.checked; if (!mine.suggest) try { localStorage.removeItem('oa-last-read'); } catch { /* nothing was kept */ } keep(); } }), el('span', {}, tr('Suggest what to pick up again', 'Sugerir qué retomar'), el('small', {}, tr('Uses only what this browser keeps. It never reads your journal, readings or altar.', 'Usa solo lo que guarda este navegador. Nunca lee tu diario, tus lecturas ni tu altar.')))),
      el('div', { class: 'cc-line', style: 'padding:0' },
        el('button', { type: 'button', class: 'cc-chip', onclick: () => { const u = URL.createObjectURL(new Blob([JSON.stringify({ kind: 'our-atrocities-control-center', choices: { ...mine, seen: undefined } }, null, 2)], { type: 'application/json' })); el('a', { href: u, download: 'our-atrocities-control-center.json' }).click(); setTimeout(() => URL.revokeObjectURL(u), 5000); } }, ico('download'), tr('Save to a file', 'Guardar en un archivo')),
        el('button', { type: 'button', class: 'cc-chip', onclick: () => file.click() }, ico('upload'), tr('Open a file', 'Abrir un archivo')), file,
        el('button', { type: 'button', class: 'cc-chip', onclick: () => { mine = clean({ seen: mine.seen }); keep(); custom('cc-custom-h'); say(tr('Back to the standard layout.', 'De vuelta al diseño estándar.')); } }, ico('undo'), tr('Reset', 'Restablecer'))), note);
    mineBox.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(); } });
    body.append(mineBox); dress(); const to = typeof focus === 'string' ? panel.querySelector(`#${CSS.escape(focus)}`) : focus === undefined || focus?.type ? panel.querySelector('#cc-custom-h') : null; if (to?.id === 'cc-custom-h') body.scrollTop = 0; to?.focus({ preventScroll: to.id === 'cc-custom-h' });
  }
  const tune = el('button', { type: 'button', onclick: () => custom() }, ico('customize'), tr('Customize', 'Personalizar'));
  less.append(el('div', { class: 'cc-tools' }, el('button', { type: 'button', lang: es ? 'en' : 'es', onclick: swap }, ico('language'), es ? 'English' : 'Español'), tune));

  const hint = el('p', { class: 'cc-hint' }, ico('pin'), tr('Press and hold a place to pin it', 'Mantén pulsado un lugar para fijarlo')); less.querySelector('.cc-tools').before(hint);

  /* ---------- Press and hold to pin ---------- */
  // Customize does the same without holding, so the keyboard and a screen reader lose nothing.
  const toast = el('div', { class: 'cc-told', hidden: true }); panel.append(el('div', { class: 'cc-told-at' }, toast)); let fade;
  function told(text, undo) { clearTimeout(fade); toast.replaceChildren(el('span', {}, text), ...(undo ? [el('button', { type: 'button', onclick: () => { undo(); toast.hidden = true; } }, tr('Undo', 'Deshacer'))] : [])); toast.hidden = false; say(text); fade = setTimeout(() => { toast.hidden = true; }, 6000); }
  function pin(id) {
    const p = place(id), was = [...mine.pins]; if (!p) return;
    if (was.includes(id)) mine.pins = was.filter(x => x !== id); else if (was.length >= MOST) { told(tr(`${MOST} places are pinned already. Hold one to unpin it.`, `Ya hay ${MOST} lugares fijados. Mantén pulsado uno para quitarlo.`)); return; } else mine.pins.push(id);
    keep(); paint(); told(`${called(p)}: ${was.includes(id) ? tr('unpinned', 'quitado') : tr('pinned', 'fijado')}`, () => { mine.pins = was; keep(); paint(); });
  }
  let hold = 0, held = false, from = null;
  const letGo = () => { clearTimeout(hold); hold = 0; from?.a.classList.remove('cc-held'); from = null; };
  panel.addEventListener('pointerdown', e => {
    letGo(); held = false; const a = e.target.closest('a[data-cc]'); if (!a || e.button || !control.on || !place(a.dataset.cc)) return;
    from = { a, x: e.clientX, y: e.clientY }; a.classList.add('cc-held'); hold = setTimeout(() => { held = true; letGo(); try { navigator.vibrate?.(12); } catch { /* no matter */ } pin(a.dataset.cc); }, 500);
  });
  panel.addEventListener('pointermove', e => { if (from && Math.hypot(e.clientX - from.x, e.clientY - from.y) > 10) letGo(); });
  for (const k of ['pointerup', 'pointercancel', 'pointerleave']) panel.addEventListener(k, letGo);
  panel.addEventListener('scroll', letGo, { passive: true, capture: true });
  panel.addEventListener('click', e => { if (held) { held = false; if (e.target.closest('a[data-cc]')) { e.preventDefault(); e.stopImmediatePropagation(); } } }, true);
  panel.addEventListener('contextmenu', e => { if ((hold || held) && e.target.closest('a[data-cc]')) e.preventDefault(); });
  panel.addEventListener('dragstart', e => { if (e.target.closest?.('a[data-cc]')) e.preventDefault(); });

  /* ---------- Swipe down to close, on a phone ---------- */
  const phone = matchMedia('(max-width:650px)'); let swipe = null;
  const settle = () => { panel.style.transform = ''; swipe = null; };
  panel.addEventListener('touchstart', e => { swipe = phone.matches && e.touches.length === 1 && panel.scrollTop <= 0 ? { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now(), by: 0, on: false } : null; }, { passive: true });
  panel.addEventListener('touchmove', e => {
    if (!swipe || held) return; const dx = e.touches[0].clientX - swipe.x, dy = e.touches[0].clientY - swipe.y;
    if (!swipe.on) { if (Math.hypot(dx, dy) < 6) return; if (dy <= Math.abs(dx) || e.touches.length > 1) { swipe = null; return; } swipe.on = true; panel.style.transition = 'none'; }
    if (e.cancelable) e.preventDefault(); swipe.by = Math.max(0, dy); panel.style.transform = `translateY(${swipe.by}px)`;
  }, { passive: false });
  panel.addEventListener('touchend', () => { if (!swipe?.on) { swipe = null; return; } const far = swipe.by > 120 || (swipe.by > 40 && swipe.by / (Date.now() - swipe.t) > .5); panel.style.transition = ''; settle(); if (far) nav.close(true); });
  panel.addEventListener('touchcancel', () => { panel.style.transition = ''; settle(); });

  const control = window.OAControl = { on: false, show() { mineBox?.remove(); mineBox = null; clear(); front(true); paint(); body.scrollTop = 0; }, hide() { letGo(); toast.hidden = true; mineBox?.remove(); mineBox = null; clear(); front(true); } };
  control.ready = fetch(`${base}data/control-center.json${nav.version}`).then(r => r.ok ? r.json() : {}).catch(() => ({})).then(d => { Object.assign(DATA, d); mine = clean(read(KEY, {})); control.on = true; if (!cc.open) return; const typed = input.value; control.show(); if (typed) { input.value = typed; look(); } });
})();
