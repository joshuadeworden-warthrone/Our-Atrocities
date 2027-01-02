/* Customize, the Control Center's own view of what a visitor can change. control-center.js fetches this file when Customize is opened and hands
   over its tools as C. Choices about the menu are in oa-control-center; choices about the pages are in oa-prefs, which scripts/look.js reads on every
   page and the Atlas and the Research Workspace read too. Nothing is sent anywhere. */
window.OACustom = function (C, focus) {
  'use strict';
  const { el, ico, tr, say, read, panel, body, box } = C, H = document.documentElement;
  const has = C.has, prefs = () => { const p = read('oa-prefs', {}); return p && typeof p === 'object' && !Array.isArray(p) ? p : {}; };
  const note = el('p', { class: 'cc-note', role: 'status', style: 'padding:0' });

  /* ---------- Keeping a choice ---------- */
  function set(k, v) {
    if (window.OAPrefs?.set) window.OAPrefs.set(k, v);
    else try { const p = prefs(); p.lang ||= C.es ? 'es' : 'en'; p[k] = v; localStorage.setItem('oa-prefs', JSON.stringify(p)); } catch { /* said below */ }
    if (prefs()[k] !== v) say(tr('This browser is not keeping changes, so they last until you leave.', 'Este navegador no guarda los cambios; duran hasta que salgas.'));
    window.OALook({ ...prefs(), [k]: v }); window.OADesk?.apply();
  }
  const mine = C.mine, keep = () => { C.keep(); C.dress(); };
  const part = (name, more, ...kids) => { const id = `cc-part-${part.n = (part.n || 0) + 1}`; return el('section', { class: 'cc-part', 'aria-labelledby': id }, el('h3', { id }, name), more && el('p', {}, more), ...kids); };
  const choices = (name, key, list, value, change) => el('fieldset', {}, el('legend', {}, name), el('div', { class: 'cc-pick' }, ...list.map(([v, label]) => el('label', {}, el('input', { type: 'radio', name: `cc-${key}`, value: v, checked: v === value, onchange: () => change(v) }), label))));
  const tick = (key, name, more, on, change) => el('label', { class: 'cc-check' }, el('input', { type: 'checkbox', name: `cc-${key}`, checked: on, onchange: e => change(e.target.checked) }), el('span', {}, name, more && el('small', {}, more)));
  const button = (icon, name, run, more = {}) => el('button', { type: 'button', class: 'cc-chip', onclick: run, ...more }, ico(icon), name);

  /* ---------- What is kept in this browser ---------- */
  // The places a page writes down by itself. "Don't remember my visit" stops these, and nothing that someone made or saved.
  const TRAIL = /^oa-(last-read|recent-documents|learned|expedition-.+|tour-.+-pos)$/;
  const keys = () => { try { return Object.keys(localStorage).filter(k => k.startsWith('oa-')); } catch { return []; } };
  function forgetPlaces() {
    try {
      keys().filter(k => TRAIL.test(k)).forEach(k => localStorage.removeItem(k));
      const m = read('oa-museum', null); if (m?.films) { for (const [k, f] of Object.entries(m.films)) if (f?.bookmarks?.length) m.films[k] = { bookmarks: f.bookmarks }; else delete m.films[k]; localStorage.setItem('oa-museum', JSON.stringify(m)); }
    } catch { /* nothing was kept */ }
  }
  const OWN = [  // Who each name belongs to, in the order shown before everything is erased
    [/^oa-(saved-|projects?|research-notes|cases|boards?|cite|classroom|assign|learning|prepare|recent|desk|vault|last-backup)/, 'Your research: saved records, notes, projects, cases, boards and assignments', 'Tu investigación: registros guardados, notas, proyectos, casos, tableros y tareas'],
    [/^oa-sanctuary/, 'Your Sanctuary: altar, journal, readings, practices and drawings', 'Tu Santuario: altar, diario, lecturas, prácticas y dibujos'],
    [/^oa-(last-read|learned|expedition-|tour-|museum|seen)/, 'Your place in records, lessons and films, and film bookmarks', 'Tu lugar en registros, lecciones y películas, y los marcadores de películas'],
    [/^oa-observatory/, 'The place you chose in the Observatory', 'El lugar que elegiste en el Observatorio'],
    [/./, 'Your settings: language, reading comfort and this menu', 'Tus ajustes: idioma, comodidad de lectura y este menú']];
  const ROOMS = [['oa-research', 0], ['oa-sanctuary-drawings', 1]];  // Larger things, kept in IndexedDB
  async function kept() {
    const found = new Set(keys().map(k => OWN.findIndex(o => o[0].test(k)))); let rooms = null;
    try { rooms = (await indexedDB.databases()).map(d => d.name); } catch { /* an older browser does not say */ }
    for (const [name, n] of ROOMS) if (rooms?.includes(name) && await full(name)) found.add(n); return OWN.filter((o, i) => found.has(i)).map(o => tr(o[1], o[2]));
  }
  // A store that was opened once and never used holds nothing.
  const full = name => new Promise(done => { const r = indexedDB.open(name); r.onerror = () => done(true); r.onsuccess = () => { const d = r.result, all = [...d.objectStoreNames]; if (!all.length) { d.close(); return done(false); } const t = d.transaction(all); let n = 0; all.forEach(s => { const c = t.objectStore(s).count(); c.onsuccess = () => { n += c.result; }; }); t.oncomplete = () => { d.close(); done(n > 0); }; t.onerror = () => { d.close(); done(true); }; }; });
  function eraseAll() {
    const names = ROOMS.map(r => r[0]), gone = name => new Promise(ok => { const r = indexedDB.deleteDatabase(name); r.onsuccess = r.onerror = r.onblocked = ok; });  // blocked: it goes as soon as this page is left
    try { for (const s of [localStorage, sessionStorage]) Object.keys(s).filter(k => k.startsWith('oa-')).forEach(k => s.removeItem(k)); } catch { /* nothing was kept */ }
    Storage.prototype.setItem = () => {};  // The page that is still open would write its own part back while it closes
    return Promise.all(names.map(n => { try { return gone(n); } catch { return null; } }));
  }
  const wipe = el('div', { class: 'cc-wipe', hidden: true });
  async function askErase() {
    const list = await kept(); wipe.hidden = false;
    if (!list.length) { wipe.replaceChildren(el('p', { tabindex: '-1' }, tr('This browser holds nothing from this site.', 'Este navegador no guarda nada de este sitio.'))); wipe.firstChild.focus(); return; }
    const h = el('h4', { tabindex: '-1' }, tr('Erase all of this from this browser?', '¿Borrar todo esto de este navegador?'));
    wipe.replaceChildren(h, el('ul', {}, ...list.map(t => el('li', {}, t))),
      el('p', {}, tr('This cannot be undone. To keep a copy, save a file first: ', 'No se puede deshacer. Para conservar una copia, guarda antes un archivo: '), el('a', { href: `${C.base}workspace.html` }, tr('Research Workspace', 'Espacio de investigación')), tr(' or ', ' o '), el('a', { href: `${C.base}sanctuary.html` }, tr('Sanctuary', 'Santuario')), '.'),
      el('div', { class: 'cc-line', style: 'padding:0' },
        button('delete', tr('Erase everything', 'Borrar todo'), async () => {
          await eraseAll(); const done = el('p', { tabindex: '-1' }, tr('Everything is erased. If this site is open in another tab, close that tab too.', 'Todo está borrado. Si tienes este sitio abierto en otra pestaña, ciérrala también.'));
          box.replaceChildren(el('h2', { class: 'cc-gone' }, tr('Erased', 'Borrado')), done, button('reset', tr('Start fresh', 'Empezar de nuevo'), () => { location.href = `${C.base}index.html`; })); done.focus();
        }, { class: 'cc-chip cc-danger' }),
        button('close', tr('Keep it', 'Conservarlo'), () => { wipe.hidden = true; wipe.replaceChildren(); erase.focus(); })));
    h.focus({ preventScroll: true }); wipe.scrollIntoView({ block: 'nearest' });
  }
  const erase = button('delete', tr('Erase everything kept here…', 'Borrar todo lo guardado aquí…'), askErase);

  /* ---------- The view ---------- */
  const file = el('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async () => {
    let x; try { x = JSON.parse(await file.files[0].text()); } catch { x = null; }
    if (!x || x.kind !== 'our-atrocities-control-center') { say(''); note.textContent = tr('That is not a Control Center file. Choose one you saved here.', 'No es un archivo del Centro de control. Elige uno guardado aquí.'); return; }
    C.mine = C.clean(x.choices); C.keep(); C.custom('cc-custom-h').then(() => say(tr('Your choices are back.', 'Tus preferencias han vuelto.'))); } });
  const p = prefs(), light = el('p', { class: 'cc-note', role: 'status', style: 'padding:0' });
  box.replaceChildren(
    el('div', { class: 'cc-mine-top' }, el('button', { type: 'button', 'aria-label': tr('Back to the Control Center', 'Volver al Centro de control'), onclick: C.done }, ico('back')), el('h2', { id: 'cc-custom-h', tabindex: '-1' }, tr('Customize', 'Personalizar'))),
    el('div', { class: 'cc-parts' },
      part(tr('Sensitive content', 'Contenido sensible'), null,
        tick('blur', tr('Blur graphic pictures until I open them', 'Difuminar las imágenes gráficas hasta que las abra'), tr('Pictures of the dead, and of people being killed, tortured or starved. Captions and sources stay in view.', 'Imágenes de muertos y de personas asesinadas, torturadas o hambrientas. Los pies de foto y las fuentes siguen a la vista.'), p.blur === true, v => set('blur', v)),
        tick('warn', tr('Warn me before the hardest pages', 'Avisarme antes de las páginas más duras'), tr('Says what a page tells of before it opens, such as sexual violence, torture or the killing of children.', 'Dice de qué trata una página antes de abrirla, como violencia sexual, tortura o el asesinato de niños.'), p.warn === true, v => set('warn', v))),
      part(tr('Picking up again', 'Retomar'), null,
        tick('resume', tr('Continue where you left off', 'Sigue donde lo dejaste'), tr('One line at the top, back to the record or lesson you were reading.', 'Una línea arriba que te lleva al registro o la lección que leías.'), mine.resume, v => { C.mine.resume = v; if (!v) try { localStorage.removeItem('oa-last-read'); } catch { /* nothing was kept */ } keep(); }),
        tick('suggest', tr('Suggest what to pick up again', 'Sugerir qué retomar'), tr('Uses only what this browser keeps. It never reads your journal, readings or altar.', 'Usa solo lo que guarda este navegador. Nunca lee tu diario, tus lecturas ni tu altar.'), mine.suggest, v => { C.mine.suggest = v; keep(); }),
        choices(tr('Suggest first', 'Sugerir primero'), 'layout', Object.entries(C.FIRST).map(([k, v]) => [k, tr(v[0], v[1])]), mine.layout, v => { C.mine.layout = v; keep(); })),
      part(tr('Reading comfort', 'Comodidad de lectura'), null,
        choices(tr('Text size', 'Tamaño del texto'), 'text', [['normal', 'Normal'], ['large', tr('Large', 'Grande')], ['xl', tr('Largest', 'Muy grande')]], ['large', 'xl'].includes(p.text) ? p.text : 'normal', v => set('text', v)),
        tick('contrast', tr('Stronger contrast', 'Más contraste'), null, p.contrast === 'on', v => set('contrast', v ? 'on' : 'off')),
        tick('motion', tr('Less motion', 'Menos movimiento'), matchMedia('(prefers-reduced-motion: reduce)').matches ? tr('Your device already asks for this.', 'Tu dispositivo ya lo pide.') : null, H.classList.contains('oa-reduce-motion'), v => set('motion', v ? 'reduced' : matchMedia('(prefers-reduced-motion: reduce)').matches ? 'full' : 'auto'))),
      part(tr('Privacy', 'Privacidad'), tr('This site has no accounts. What you save or make stays in this browser and is not sent to us.', 'Este sitio no tiene cuentas. Lo que guardas o creas se queda en este navegador y no se nos envía.'),
        tick('forget', tr('Don’t remember my visit', 'No recordar mi visita'), tr('Stops keeping your place in records, lessons, films and documents, and forgets the places kept so far. What you save or make yourself, such as notes, records and your Sanctuary, is still kept.', 'Deja de guardar tu lugar en registros, lecciones, películas y documentos, y olvida los ya guardados. Lo que guardas o creas tú, como notas, registros y tu Santuario, se conserva.'), p.remember === false, v => { set('remember', !v); if (v) { forgetPlaces(); say(tr('The places kept so far are forgotten.', 'Se olvidaron los lugares guardados.')); } }),
        el('div', { class: 'cc-line', style: 'padding:0' }, erase), wipe),
      part(tr('Slow connection', 'Conexión lenta'), null,
        tick('light', tr('Use less data', 'Usar menos datos'), tr('Smaller photos, a simpler globe and a still emblem.', 'Fotos más pequeñas, un globo más sencillo y un emblema quieto.'), H.classList.contains('oa-less-data'), v => { set('quality', v ? 'lite' : navigator.connection?.saveData ? 'high' : 'auto'); light.textContent = tr('Starts with the next page you open.', 'Empieza con la próxima página que abras.'); }), light),
      part(tr('This menu', 'Este menú'), null,
        choices(tr('Size', 'Tamaño'), 'density', [['comfortable', tr('Comfortable', 'Amplio')], ['compact', tr('Compact', 'Compacto')]], mine.density, v => { C.mine.density = v; keep(); }),
        choices(tr('Show', 'Mostrar'), 'words', [['yes', tr('Icons and names', 'Iconos y nombres')], ['no', tr('Icons only', 'Solo iconos')]], mine.words ? 'yes' : 'no', v => { C.mine.words = v === 'yes'; keep(); }),
        el('div', { class: 'cc-line', style: 'padding:0' },
          button('download', tr('Save to a file', 'Guardar en un archivo'), () => { const u = URL.createObjectURL(new Blob([JSON.stringify({ kind: 'our-atrocities-control-center', choices: { ...C.mine, seen: undefined } }, null, 2)], { type: 'application/json' })); el('a', { href: u, download: 'our-atrocities-control-center.json' }).click(); setTimeout(() => URL.revokeObjectURL(u), 5000); }),
          button('upload', tr('Open a file', 'Abrir un archivo'), () => file.click()), file,
          button('undo', tr('Reset this menu', 'Restablecer este menú'), () => { C.mine = C.clean({ seen: C.mine.seen }); C.keep(); C.custom('cc-custom-h').then(() => say(tr('The menu is as it was at first.', 'El menú está como al principio.'))); })), note)));
  box.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (!wipe.hidden) { wipe.hidden = true; erase.focus(); } else C.done(); } });
  C.dress(); const to = typeof focus === 'string' ? panel.querySelector(`#${CSS.escape(focus)}`) : panel.querySelector('#cc-custom-h'); if (to?.id === 'cc-custom-h') body.scrollTop = 0; to?.focus({ preventScroll: to.id === 'cc-custom-h' });
};
