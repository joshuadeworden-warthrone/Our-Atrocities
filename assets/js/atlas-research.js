/* The Atlas's research panel and the two ways in that need lists, Subject and Place. Loaded when one of them first opens.
   It shows and changes the one filter state in app.js, which the globe, the flat map, the timeline and the list of records
   all read. The counting is atlas-facets.js; the facts behind themes, people and outcomes are data/atlas/research.json.
   How it works: docs/atlas-research.md */
(function () {
  'use strict';
  var H, $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var es = function () { return !!(window.OAPrefs && window.OAPrefs.lang() === 'es'); };
  function T(en, sp) { return es() ? sp : en; }
  function word(s) { return window.OAPrefs && window.OAPrefs.t ? window.OAPrefs.t(s) : s; }   // names the site already translates
  function num(n) { return Number(n).toLocaleString(es() ? 'es' : 'en-US'); }
  function records(n) { return num(n) + ' ' + (n === 1 ? T('record', 'registro') : T('records', 'registros')); }

  /* ---------- What each filter is called ---------- */
  var SECTION = { now: ['Now', 'Ahora'], history: ['History', 'Historia'], covert: ['Secrets Exposed', 'Secretos revelados'], claims: ['Claims Observatory', 'Observatorio de afirmaciones'], good: ['Acts of Humanity', 'Actos de humanidad'], all: ['The whole archive', 'Todo el archivo'] };
  var OUTCOME = { convicted: ['Convicted', 'Condenados'], penalty: ['Paid a penalty', 'Pagaron una multa'], compensated: ['Survivors were paid', 'Se pagó a las víctimas'], apology: ['Official apology', 'Disculpa oficial'], removed: ['Lost their post', 'Perdieron el cargo'], undone: ['Overturned or cut short', 'Anulado o reducido'], pardoned: ['Pardoned', 'Indultados'], nobody: ['Nobody convicted', 'Nadie condenado'] };
  var HAS = { t1: ['A primary record', 'Un documento primario'], dc: ['Declassified records', 'Documentos desclasificados'], doc: ['A document to read in full', 'Un documento para leer completo'], said: ['Words of those responsible', 'Palabras de los responsables'], ps: ['A personal story', 'Una historia personal'], photo: ['Photographs', 'Fotografías'], sub: ['Smaller incidents recorded inside it', 'Incidentes menores registrados dentro'] };
  var CHECKED = { yes: ['Main facts confirmed independently', 'Hechos principales confirmados de forma independiente'], partly: ['Partly confirmed', 'Confirmados en parte'], no: ['Not confirmed independently', 'Sin confirmar de forma independiente'] };
  var from = function (map) { return function (v) { return map[v] ? T(map[v][0], map[v][1]) : v; }; };
  var listed = function (rows) { return function (v) { var x = rows.find(function (r) { return r[0] === v; }); return x ? (x[2] && es() ? x[2] : word(x[1])) : v; }; };
  var named = function (k) { return function (v) { return H.names && H.names.names[k][v] || v; }; };
  var C = window.OAClasses, S = window.OAStory;
  // one: a record has only one value, so "all of these" would never find anything.
  var FACETS = {
    section: { name: ['Research collection', 'Colección de investigación'], label: from(SECTION), one: true },
    region: { name: ['Region', 'Región'], label: word, few: 12 },
    country: { name: ['Country where it happened', 'País donde ocurrió'], label: word, find: true },
    usstate: { name: ['U.S. state', 'Estado de EE. UU.'], label: word, one: true, find: true },
    theme: { name: ['Theme', 'Tema'], few: 9, label: function (v) { var x = H.names && H.names.themes.find(function (t) { return t[0] === v; }); return x ? T(x[1], x[2]) : v; } },
    subject: { name: ['Kind of record', 'Tipo de registro'], label: listed(C.SUBJECTS), one: true },
    types: { name: ['What happened', 'Qué ocurrió'], label: listed(S.TYPES) },
    conduct: { name: ['Documented misconduct', 'Conducta indebida documentada'], label: listed(C.CONDUCT) },
    party: { name: ['Responsible party', 'Responsable'], label: word, find: true, parts: [['state', 'Governments and empires', 'Gobiernos e imperios'], ['group', 'Movements, armed groups and others', 'Movimientos, grupos armados y otros'], ['body', 'Institutions and companies', 'Instituciones y empresas']], part: function (v) { return H.parties[v] || 'group'; } },
    body: { name: ['Institution connected to it', 'Institución relacionada'], label: named('body'), find: true },
    who: { name: ['Person connected to it', 'Persona relacionada'], label: named('who'), find: true, note: ['A name here means a documented connection, such as a victim, witness, leader or judge. It is not a finding of guilt.', 'Un nombre aquí indica una relación documentada, como víctima, testigo, dirigente o juez. No es una declaración de culpa.'] },
    usrole: { name: ['Part played by the United States', 'Papel de Estados Unidos'], label: function (v) { var r = S.US_ROLE[v]; return r ? word(r[1]) : v; }, one: true },
    review: { name: ['Publication status', 'Estado de publicación'], label: from({ published: ['Published', 'Publicado'], review: ['Under review', 'En revisión'] }), one: true },
    evidence: { name: ['Strength of the evidence', 'Solidez de las pruebas'], label: listed(S.EVIDENCE), one: true },
    checked: { name: ['Independent confirmation', 'Confirmación independiente'], label: from(CHECKED), one: true, note: ['Assessed for some records only.', 'Evaluado solo en algunos registros.'] },
    has: { name: ['The record includes', 'El registro incluye'], label: from(HAS) },
    inquiry: { name: ['Documented investigation', 'Investigación documentada'], label: named('inquiry'), find: true },
    legal: { name: ['Legal status', 'Situación jurídica'], label: listed(C.LEGAL) },
    outcome: { name: ['What happened to those responsible', 'Qué pasó con los responsables'], label: from(OUTCOME), note: ['Marked only where the record’s own words show it.', 'Marcado solo cuando las palabras del registro lo muestran.'] },
    out: { name: ['How it came out', 'Cómo salió a la luz'], label: function (v) { var x = window.OAResearch.cameOut.find(function (r) { return r[0] === v; }); return x ? x[1] : v; } }
  };
  var GROUPS = [
    { id: 'scope', name: ['Scope', 'Alcance'], keys: ['section', 'region', 'country', 'usstate'] },
    { id: 'period', name: ['Period', 'Período'], keys: [], period: true },
    { id: 'subject', name: ['Subject', 'Tema'], keys: ['theme', 'types', 'conduct', 'subject'] },
    { id: 'entities', name: ['People and powers', 'Personas y poderes'], keys: ['party', 'body', 'who', 'usrole'] },
    { id: 'evidence', name: ['Evidence', 'Pruebas'], keys: ['review', 'evidence', 'checked'] },
    { id: 'source', name: ['Source material', 'Material de origen'], keys: ['has'] },
    { id: 'accountability', name: ['Accountability', 'Rendición de cuentas'], keys: ['inquiry', 'legal', 'outcome', 'out'] }
  ];
  var CENTURIES = [[1801, 1900, '19th century', 'Siglo XIX'], [1901, 2000, '20th century', 'Siglo XX'], [2001, null, '21st century', 'Siglo XXI']];
  var ERAS = { 'Ancient': ['Ancient, to 499', 'Antigüedad, hasta 499'], 'Medieval': ['Medieval, 500 to 1499', 'Edad Media, 500 a 1499'], 'Early modern (1500–1799)': ['1500 to 1799', '1500 a 1799'], 'The 1800s': ['The 1800s', 'Los años 1800'], 'World wars (1900–1945)': ['World wars, 1900 to 1945', 'Guerras mundiales, 1900 a 1945'], 'Cold War (1946–1991)': ['Cold War, 1946 to 1991', 'Guerra Fría, 1946 a 1991'], 'Since 1992': ['Since 1992', 'Desde 1992'] };
  var FEW = 7, tab = 'records', opened = { scope: true }, whole = {}, finding = {}, built = false, saving = false, comparing = false, said = '';

  function chosen(k) { return k === 'section' ? [H.state.section || 'history'] : H.state[k]; }
  function title(k) { return T(FACETS[k].name[0], FACETS[k].name[1]); }
  function periodName() {
    var a = H.state.from, b = H.state.to; if (a == null && b == null) return '';
    var c = CENTURIES.find(function (x) { return x[0] === a && x[1] === b; }); if (c) return T(c[2], c[3]);
    var e = H.eras().find(function (x) { return (x.from == null ? null : x.from) === a && (x.to == null ? null : x.to) === b; }); if (e) return T(ERAS[e.name][0], ERAS[e.name][1]);
    return a == null ? T('Until ', 'Hasta ') + H.year(b) : b == null ? T('Since ', 'Desde ') + H.year(a) : a === b ? H.year(a) : H.year(a) + T(' to ', ' a ') + H.year(b);
  }
  // The whole choice in a few words: the name a saved configuration starts with and what the Evidence Vault shows.
  function summary() {
    var out = []; if (H.state.ask || H.state.q) out.push('“' + (H.state.ask || H.state.q) + '”');
    if (H.state.section) out.push(FACETS.section.label(H.state.section));
    Object.keys(FACETS).forEach(function (k) { if (k !== 'section' && chosen(k).length) out.push(chosen(k).map(FACETS[k].label).join(H.joinsAll(k) ? T(' and ', ' y ') : T(' or ', ' o '))); if (k === 'usstate' && periodName()) out.push(periodName()); });
    return out.join(', ') || FACETS.section.label('history');
  }

  /* ---------- The panel ---------- */
  function build() {
    if (built) return; built = true;
    // One bar: the grip (on phones), the two sides and the way out. It lies over the top of the panel, steps aside while the reader scrolls down, and comes back at the first move up.
    var bar = $('filters').querySelector('.filters-head'), tabs = document.createElement('div'); tabs.className = 'research-tabs'; tabs.setAttribute('role', 'tablist'); tabs.setAttribute('aria-labelledby', 'filters-title');
    tabs.innerHTML = '<button type="button" role="tab" id="research-tab-records" aria-controls="research-records" data-research-tab="records">' + esc(T('Records', 'Registros')) + ' <b id="research-n"></b></button><button type="button" role="tab" id="research-tab-filters" aria-controls="research-body" data-research-tab="filters">' + esc(T('Filters', 'Filtros')) + ' <b id="research-on" hidden></b></button>';
    $('close-filters').before(tabs); $('filters-title').classList.add('sr-only'); $('filters').classList.add('is-built');
    var grip = document.createElement('button'); grip.type = 'button'; grip.id = 'research-grip'; grip.className = 'research-grip'; bar.prepend(grip); low(false);
    $('research-body').setAttribute('role', 'tabpanel'); $('research-body').setAttribute('aria-labelledby', 'research-tab-filters');
    $('research-records').setAttribute('role', 'tabpanel'); $('research-records').setAttribute('aria-labelledby', 'research-tab-records');
    $('research-body').innerHTML = '<div id="research-summary" class="research-summary"></div><div id="research-groups"></div><div id="research-compare"></div>';
    var cards = $('topics-open'), head = $('research-records').querySelector('header'), now = document.createElement('div'); now.id = 'research-now'; now.className = 'research-now';
    if (head) { head.querySelector('.oa-theia-search').after(now); now.addEventListener('click', onClick); if (cards) { cards.className = 'topics-pill link'; cards.textContent = T('Topic cards', 'Por tema'); $('oa-list-count').after(cards); } }
    var foot = document.createElement('div'); foot.className = 'research-foot'; foot.innerHTML = '<button type="button" class="primary" id="research-show"></button>'; $('filters').appendChild(foot);
    tabs.addEventListener('click', function (ev) { var b = ev.target.closest('[data-research-tab]'); if (!b) return; if (b.dataset.researchTab === tab) pane().scrollTo({ top: 0 }); else show(b.dataset.researchTab); });
    tabs.addEventListener('keydown', function (ev) { if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft') return; ev.preventDefault(); show(tab === 'filters' ? 'records' : 'filters'); $('research-tab-' + tab).focus(); });
    ['research-body', 'research-records'].forEach(function (id) { $(id).addEventListener('scroll', scrolled, { passive: true }); });
    bar.addEventListener('focusin', function () { away(false); });
    pull(bar, grip);
    // Which record was opened, and how far down the list it stood.
    $('research-records').addEventListener('click', function (ev) { var r = ev.target.closest('[data-record]'); if (r) { r.focus({ preventScroll: true }); left = { id: r.dataset.record, top: $('research-records').scrollTop }; } }, true);
    $('research-show').addEventListener('click', function () { H.close(); H.frame(); });
    $('research-body').addEventListener('change', onChange);
    $('research-body').addEventListener('click', onClick);
    $('research-body').addEventListener('input', function (ev) { var k = ev.target.dataset && ev.target.dataset.find; if (!k) return; finding[k] = ev.target.value; drawFacet(k); });
    $('research-groups').addEventListener('toggle', function (ev) { var d = ev.target; if (!d.dataset || !d.dataset.group || opened[d.dataset.group] === d.open) return; opened[d.dataset.group] = d.open; if (d.open) drawGroup(GROUPS.find(function (g) { return g.id === d.dataset.group; })); }, true);
    $('research-groups').innerHTML = GROUPS.map(function (g) {
      return '<details class="research-group" data-group="' + g.id + '"' + (opened[g.id] ? ' open' : '') + '><summary><span>' + esc(T(g.name[0], g.name[1])) + '</span><small data-group-n="' + g.id + '"></small></summary><div class="research-reset"><button type="button" class="link" data-reset="' + g.id + '" aria-label="' + esc(T('Reset this group: ', 'Restablecer este grupo: ') + T(g.name[0], g.name[1])) + '" hidden>' + esc(T('Reset', 'Restablecer')) + '</button></div>' +
        (g.period ? '<div id="research-period"></div>' : g.keys.map(function (k) { return '<fieldset class="research-facet" data-facet="' + k + '"></fieldset>'; }).join('')) + '</details>';
    }).join('');
  }
  function open(which) {
    build();
    // Filters that hold something open by themselves, so nothing active is out of sight.
    GROUPS.forEach(function (g) { if (active(g)) { opened[g.id] = true; document.querySelector('[data-group="' + g.id + '"]').open = true; } });
    H.ready().then(changed, function () { said = T('Themes, people, institutions and outcomes could not be loaded.', 'No se pudieron cargar los temas, personas, instituciones y resultados.'); changed(); });
    left = null; low(false); show(which || tab); $('research-tab-' + tab).focus({ preventScroll: true });
  }
  function pane() { return $(tab === 'filters' ? 'research-body' : 'research-records'); }
  /* ---------- Room to read ---------- */
  var tops = { filters: 0, records: 0 }, at = 0, left = null, asOf = '';
  function away(on) { $('filters').classList.toggle('is-away', on); }
  function scrolled() {
    if (this.hidden || this !== pane()) return;
    var y = this.scrollTop, end = this.scrollHeight - this.clientHeight, by = y - at;
    if (y < 40) away(false); else if (y > end - 4) { at = y; return; }   // the bounce at the end is not a move up
    else if (by > 8) away(true); else if (by < -8) away(false); else return;
    at = y;
  }
  // On a narrow screen the panel fills the space between the header and the menu. Pulled down, it leaves half of it to the map; pulled down again, it closes.
  function low(on) { document.body.classList.toggle('research-low', on); $('research-grip').setAttribute('aria-label', on ? T('Make the panel larger', 'Ampliar el panel') : T('Make room for the map', 'Dejar espacio al mapa')); if (isOpen()) H.room(); }
  function pull(bar, grip) {
    var from = null, moved = false, panel = $('filters'), isLow = function () { return document.body.classList.contains('research-low'); };
    bar.addEventListener('pointerdown', function (ev) { if (ev.button || window.innerWidth > 700 || ev.target.closest('#close-filters')) return; from = ev.clientY; moved = false; });
    bar.addEventListener('pointermove', function (ev) {
      if (from == null) return; var by = ev.clientY - from; if (!moved && Math.abs(by) < 8) return;
      if (!moved) { moved = true; bar.setPointerCapture(ev.pointerId); panel.classList.add('is-pulled'); }
      panel.style.transform = 'translateY(' + Math.max(isLow() ? -60 : 0, by) + 'px)';
    });
    var drop = function (ev) {
      if (from == null) return; var by = ev.type === 'pointerup' ? ev.clientY - from : 0; from = null; if (!moved) return;
      panel.classList.remove('is-pulled'); panel.style.transform = '';
      if (by > 60) { if (isLow() || by > panel.offsetHeight * .6) H.close(); else low(true); } else if (by < -30 && isLow()) low(false);
    };
    bar.addEventListener('pointerup', drop); bar.addEventListener('pointercancel', drop);
    bar.addEventListener('click', function (ev) { if (moved) { moved = false; ev.stopPropagation(); ev.preventDefault(); } }, true);   // the end of a pull presses nothing
    grip.addEventListener('click', function () { low(!isLow()); });
  }
  // On a phone a record takes the place of the list. Closing it brings the list back, at the same record.
  function wayBack() {
    var story = $('story'); if (isOpen() || !left || !story.querySelector('.close') || story.querySelector('.oa-back-to-group')) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'oa-back-to-group'; b.textContent = '‹ ' + T('Back to the list', 'Volver a la lista');
    b.addEventListener('click', function () { story.querySelector('.close').click(); }); story.prepend(b);
  }
  function back() {
    var was = left; if (!was || isOpen()) return;
    setTimeout(function () {   // whatever closed the record may be opening something else
      if (!$('story').hidden || isOpen() || H.way() || /timeline-open|cluster-open|touring|oax-open|recon-open/.test(document.body.className) || !$('topics').hidden) { left = null; return; }
      H.panel(); tops.records = was.top; show('records').then(function () {
        $('research-records').scrollTop = at = was.top; away(was.top > 40); left = null;
        var row = $('oa-atlas-list-body').querySelector('[data-record="' + CSS.escape(was.id) + '"]'); if (row) row.focus({ preventScroll: true });
      });
    }, 0);
  }
  function show(which) {
    if (!pane().hidden) tops[tab] = pane().scrollTop;
    tab = which; ['filters', 'records'].forEach(function (t) { var on = t === tab, b = $('research-tab-' + t); b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
    $('research-body').hidden = tab !== 'filters'; $('research-records').hidden = tab !== 'records'; $('filters').classList.toggle('is-records', tab === 'records');
    var drawn = window.OAAtlas.list(tab === 'records'); changed(); away(false);
    pane().scrollTop = at = tops[tab]; return drawn;
  }
  function isOpen() { return built && $('filters').classList.contains('open'); }
  function active(g) { return g.keys.reduce(function (n, k) { return n + (k === 'section' ? (H.state.section ? 1 : 0) : chosen(k).length); }, 0) + (g.period && (H.state.from != null || H.state.to != null) ? 1 : 0); }

  var redraw = 0;
  // Called after every change of the map, whoever made it.
  function changed() {
    if (H.way() === 'narrow' && asked) { clearTimeout(redraw); redraw = setTimeout(function () { if (H.way() === 'narrow') narrow(); }, 0); }
    if (window.OAJourneys) window.OAJourneys.changed();
    if (!isOpen()) return;
    $('research-n').textContent = num(H.shown().length);
    $('research-show').textContent = H.state.quiet ? T('Back to the map', 'Volver al mapa') : T('Show ', 'Mostrar ') + records(H.shown().length) + T(' on the map', ' en el mapa');
    var on = H.active(); $('research-on').textContent = on; $('research-on').hidden = !on;
    // Other records: the list starts again at the top. Opening one of them, or moving the map, changes nothing.
    var set = H.hash().replace(/(^#?|&)(at|view|show|borders|color)=[^&]*/g, ''); if (set !== asOf) { asOf = set; tops.records = 0; if (tab === 'records') $('research-records').scrollTop = at = 0; }
    drawNow();
    if (tab !== 'filters') return;
    redrawn(document.activeElement);
  }
  function redrawn(at) {
    var keep = at && $('research-body').contains(at) && (at.id ? '#' + at.id : at.dataset.v != null ? '[data-k="' + at.dataset.k + '"][data-v="' + CSS.escape(at.dataset.v) + '"]' : at.dataset.do ? '[data-do="' + at.dataset.do + '"]' : '');
    drawSummary(); GROUPS.forEach(drawGroup); drawCompare();
    if (keep && !at.isConnected) { var back = $('research-body').querySelector(keep) || $('research-summary').querySelector('button'); if (back) back.focus({ preventScroll: true }); }
  }
  function chip(k, v, text) { return '<button type="button" class="research-chip" data-drop="' + k + '" data-k="chip-' + k + '" data-v="' + esc(v) + '" aria-label="' + esc(T('Remove ', 'Quitar ') + text) + '">' + esc(text) + ' <i aria-hidden="true">×</i></button>'; }
  // Above the list: what is chosen, in one line. Each choice goes with one press; the filters themselves are on the other side.
  var MOST = 4;
  function drawNow() {
    var box = $('research-now'), s = H.state, all = [], had = box && box.contains(document.activeElement); if (!box) return;
    if (s.ask || s.q) all.push(chip('words', '', s.ask || s.q));
    if (s.section) all.push(chip('section', s.section, FACETS.section.label(s.section)));
    if (periodName()) all.push(chip('period', '', periodName()));
    Object.keys(FACETS).forEach(function (k) { if (k !== 'section') chosen(k).forEach(function (v) { all.push(chip(k, v, FACETS[k].label(v))); }); });
    var over = all.length > MOST + 1 ? all.length - MOST : 0;
    var html = all.slice(0, over ? MOST : all.length).join('') + (over ? '<button type="button" class="research-chip is-more" data-do="filters">+' + over + ' ' + esc(T('more', 'más')) + '</button>' : '') +
      (all.length ? '<button type="button" class="link" data-do="clear">' + esc(T('Clear all', 'Borrar todo')) + '</button>' : s.quiet ? '<button type="button" class="link" data-do="all">' + esc(T('Show all of them on the map', 'Mostrarlos todos en el mapa')) + '</button>' : '');
    if (box.innerHTML === html) return; box.innerHTML = html;
    if (had && !box.contains(document.activeElement)) (box.querySelector('button') || $('oa-list-query')).focus({ preventScroll: true });
  }
  function drawSummary() {
    var s = H.state, n = H.result().n, all = H.whole(), pool = all.counts('section').get(s.section || 'history') || 0, rows = [];
    if (s.ask || s.q) rows.push([T('Search', 'Búsqueda'), chip('words', '', s.ask || s.q)]);
    if (s.section) rows.push([title('section'), chip('section', s.section, FACETS.section.label(s.section))]);
    if (periodName()) rows.push([T('Period', 'Período'), chip('period', '', periodName())]);
    Object.keys(FACETS).forEach(function (k) { if (k !== 'section' && chosen(k).length) rows.push([title(k), chosen(k).map(function (v) { return chip(k, v, FACETS[k].label(v)); }).join('<em>' + (H.joinsAll(k) ? T('and', 'y') : T('or', 'o')) + '</em>')]); });
    var busy = s.ask && !n && !H.result().records.length;
    $('research-summary').innerHTML = '<p class="research-count" role="status"><b>' + num(n) + '</b> ' + esc(n === 1 ? T('record matches', 'registro coincide') : T('records match', 'registros coinciden')) + '<span>' + esc(T('of ', 'de ') + num(pool) + T(' in ', ' en ') + FACETS.section.label(s.section || 'history') + (s.section === 'all' ? '' : T(', and ', ', y ') + num(all.n) + T(' in the whole archive', ' en todo el archivo'))) + '</span></p>' +
      (rows.length ? '<dl class="research-active">' + rows.map(function (r) { return '<div><dt>' + esc(r[0]) + '</dt><dd>' + r[1] + '</dd></div>'; }).join('') + '</dl>' + (rows.length > 1 ? '<p class="notes">' + esc(T('A record must match every line.', 'Un registro debe cumplir todas las líneas.')) + '</p>' : '')
        : '<p class="notes">' + esc(T('Choose anything below. The number beside a choice is how many records it leaves, and every other choice follows.', 'Elige lo que quieras abajo. El número junto a cada opción indica cuántos registros deja, y las demás opciones se ajustan.')) + '</p>') +
      (said ? '<p class="notes" role="alert">' + esc(said) + '</p>' : '') +
      '<div class="research-actions">' + (H.canUndo() ? '<button type="button" data-do="undo">' + esc(T('Undo last change', 'Deshacer el último cambio')) + '</button>' : '') + (rows.length ? '<button type="button" data-do="clear">' + esc(T('Clear all', 'Borrar todo')) + '</button>' : '') +
      (H.state.quiet ? '<button type="button" data-do="all">' + esc(T('Show all of them on the map', 'Mostrarlos todos en el mapa')) + '</button>' : '') + '</div>' +
      (n && !busy ? '<div class="research-next"><button type="button" class="link" data-do="vault">' + esc(T('Open in Evidence Vault', 'Abrir en la Bóveda')) + '</button>' + (rows.length ? '<button type="button" class="link" data-do="save" aria-expanded="' + saving + '">' + esc(T('Save', 'Guardar')) + '</button>' : '') + '<button type="button" class="link" data-do="copy">' + esc(T('Copy link', 'Copiar enlace')) + '</button></div>' : '') +
      (saving && rows.length ? '<form class="research-save" id="research-save"><label for="research-name">' + esc(T('Name', 'Nombre')) + '</label><input id="research-name" maxlength="160" value="' + esc(summary()) + '"><button type="submit" class="primary">' + esc(T('Save', 'Guardar')) + '</button><p class="notes">' + esc(T('Every filter is saved, in this browser only.', 'Se guardan todos los filtros, solo en este navegador.')) + '</p></form>' : '') +
      '<p id="research-said" class="notes" role="status"></p>';
    var f = $('research-save'); if (f) f.addEventListener('submit', save);
  }
  function drawGroup(g) {
    var n = active(g); document.querySelector('[data-group-n="' + g.id + '"]').textContent = n ? n + ' ' + (n === 1 ? T('chosen', 'elegido') : T('chosen', 'elegidos')) : '';
    document.querySelector('[data-reset="' + g.id + '"]').hidden = !n;
    if (!opened[g.id]) return;   // a closed group costs nothing
    if (g.period) drawPeriod(); else g.keys.forEach(drawFacet);
  }
  function option(k, v, n, on, kind) {
    return '<label class="research-option' + (on ? ' is-on' : '') + '"><input type="' + kind + '"' + (kind === 'radio' ? ' name="research-' + k + '"' : '') + ' data-k="' + k + '" data-v="' + esc(v) + '"' + (on ? ' checked' : '') + '><span>' + esc(FACETS[k].label(v)) + '</span><b>' + num(n) + '</b></label>';
  }
  function plain(s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function drawFacet(k) {
    var box = document.querySelector('[data-facet="' + k + '"]'), f = FACETS[k], on = chosen(k), counts = H.result().counts(k), rows = [];
    counts.forEach(function (n, v) { if (k !== 'party' || f.part(v) !== 'none') rows.push([v, n]); });
    on.forEach(function (v) { if (!counts.has(v)) rows.push([v, 0]); });
    if (H.facet(k).more && !H.names) { box.hidden = false; box.innerHTML = '<legend>' + esc(title(k)) + '</legend><p class="notes">' + esc(T('Loading…', 'Cargando…')) + '</p>'; return; }
    box.hidden = !rows.length; if (!rows.length) { box.innerHTML = ''; return; }
    var order = k === 'section' ? Object.keys(SECTION) : null, had = box.querySelector('[data-find]'), typing = had && had === document.activeElement && had.selectionStart;
    rows.sort(function (a, b) { return order ? order.indexOf(a[0]) - order.indexOf(b[0]) : (on.indexOf(b[0]) !== -1) - (on.indexOf(a[0]) !== -1) || b[1] - a[1] || f.label(a[0]).localeCompare(f.label(b[0])); });
    var few = f.few || FEW, many = !order && rows.length > few + 1, q = plain(finding[k] || ''), full = whole[k] || !many, seen = function (list) { return q ? list.filter(function (r) { return plain(f.label(r[0])).indexOf(q) !== -1; }) : full ? list : list.slice(0, Math.max(few, on.length)); };
    var draw = function (list) { return seen(list).map(function (r) { return option(k, r[0], r[1], on.indexOf(r[0]) !== -1, k === 'section' ? 'radio' : 'checkbox'); }).join(''); };
    var html = f.parts && H.names && (full || q) ? f.parts.map(function (p) { var list = draw(rows.filter(function (r) { return f.part(r[0]) === p[0]; })); return list ? '<h4>' + esc(T(p[1], p[2])) + '</h4>' + list : ''; }).join('') : draw(rows);
    box.innerHTML = '<legend>' + esc(title(k)) + '</legend>' + (f.note ? '<p class="notes">' + esc(T(f.note[0], f.note[1])) + '</p>' : '') +
      (on.length > 1 && !f.one ? '<div class="research-join" role="group" aria-label="' + esc(T('How these choices combine', 'Cómo se combinan estas opciones')) + '"><button type="button" data-join="any" data-k="' + k + '" data-v="any" aria-pressed="' + !H.joinsAll(k) + '">' + esc(T('Any of these (or)', 'Cualquiera (o)')) + '</button><button type="button" data-join="all" data-k="' + k + '" data-v="all" aria-pressed="' + H.joinsAll(k) + '">' + esc(T('All of these (and)', 'Todas (y)')) + '</button></div>' : '') +
      (f.find && many ? '<input type="search" id="research-find-' + k + '" data-find="' + k + '" value="' + esc(finding[k] || '') + '" placeholder="' + esc(T('Find in this list', 'Buscar en esta lista')) + '" aria-label="' + esc(T('Find in: ', 'Buscar en: ') + title(k)) + '">' : '') +
      '<div class="research-options">' + (html || '<p class="notes">' + esc(T('Nothing in this list has that name.', 'Nada en esta lista tiene ese nombre.')) + '</p>') + '</div>' +
      (many && !q ? '<button type="button" class="link" data-whole="' + k + '" data-k="whole-' + k + '" data-v="">' + esc(full ? T('Show fewer', 'Mostrar menos') : T('Show all ', 'Mostrar los ') + num(rows.length)) + '</button>' : '');
    if (typing != null && typing !== false) { var i = box.querySelector('[data-find]'); if (i) { i.focus({ preventScroll: true }); i.setSelectionRange(typing, typing); } }
  }
  function drawPeriod() {
    var s = H.state, r = H.result(), row = function (a, b, name) { var on = s.from === a && s.to === b, n = r.period(a, b); return n || on ? '<button type="button" class="research-span" aria-pressed="' + on + '" data-span="' + (a == null ? '' : a) + ',' + (b == null ? '' : b) + '" data-k="span" data-v="' + a + ',' + b + '"><span>' + esc(name) + '</span><b>' + num(n) + '</b></button>' : ''; };
    var lim = H.years();
    $('research-period').innerHTML = '<div class="research-years"><label>' + esc(T('From', 'Desde')) + ' <input type="number" id="research-from" inputmode="numeric" value="' + (s.from == null ? '' : s.from) + '" placeholder="' + lim[0] + '"></label><label>' + esc(T('To', 'Hasta')) + ' <input type="number" id="research-to" inputmode="numeric" value="' + (s.to == null ? '' : s.to) + '" placeholder="' + lim[1] + '"></label></div>' +
      '<h4>' + esc(T('Centuries', 'Siglos')) + '</h4>' + CENTURIES.map(function (c) { return row(c[0], c[1], T(c[2], c[3])); }).join('') + '<h4>' + esc(T('Eras', 'Épocas')) + '</h4>' + H.eras().map(function (e) { return row(e.from == null ? null : e.from, e.to == null ? null : e.to, T(ERAS[e.name][0], ERAS[e.name][1])); }).join('') +
      '<p class="notes">' + esc(T('A record counts when any part of it falls in the period.', 'Un registro cuenta cuando alguna parte de él cae en el período.')) + '</p>';
  }
  function drawCompare() {
    var box = $('research-compare'), s = H.state;
    if (s.quiet) { box.innerHTML = ''; return; }
    if (!box.firstChild) { box.innerHTML = '<details class="research-group"' + (comparing ? ' open' : '') + '><summary><span>' + esc(T('Compared with the whole archive', 'Comparado con todo el archivo')) + '</span></summary><div></div></details>'; box.firstChild.addEventListener('toggle', function () { comparing = this.open; drawCompare(); }); }
    if (!comparing) return;
    var mine = H.result(), all = H.whole(), only = window.OAFacets.index(mine.records, H.facets(), function (e) { return [year(e.date.start), year(e.date.end) || year(e.date.start)]; }).run({ values: {} });
    var table = function (name, rows) { return '<table class="research-table"><caption>' + esc(name) + '</caption><thead class="sr-only"><tr><th>' + esc(name) + '</th><th>' + esc(T('Matching', 'Coinciden')) + '</th><th>' + esc(T('In the archive', 'En el archivo')) + '</th></tr></thead><tbody>' + rows.filter(function (r) { return r[2]; }).map(function (r) { return '<tr><th scope="row">' + esc(r[0]) + '</th><td><i aria-hidden="true"><i style="width:' + (r[1] / r[2] * 100).toFixed(1) + '%"></i></i></td><td>' + num(r[1]) + ' ' + esc(T('of', 'de')) + ' ' + num(r[2]) + '</td></tr>'; }).join('') + '</tbody></table>'; };
    var by = function (k, keys) { var a = only.counts(k), b = all.counts(k); return (keys || Array.from(b.keys())).map(function (v) { return [FACETS[k].label(v), a.get(v) || 0, b.get(v) || 0]; }); };
    box.querySelector('details>div').innerHTML = '<p class="notes">' + esc(T('These records are ', 'Estos registros son el ') + (mine.n / all.n * 100).toFixed(mine.n / all.n < .1 ? 1 : 0) + T('% of the archive. Each bar shows how much of a region, era or rating they cover. The archive itself is not complete, so a short bar can mean missing work, not missing history.', ' % del archivo. Cada barra muestra cuánto cubren de una región, época o calificación. El archivo no está completo, así que una barra corta puede indicar trabajo pendiente, no falta de historia.')) + '</p>' +
      table(T('Region', 'Región'), by('region', H.regions())) + table(T('Era', 'Época'), H.eras().map(function (e) { var a = e.from == null ? null : e.from, b = e.to == null ? null : e.to; return [T(ERAS[e.name][0], ERAS[e.name][1]), only.period(a, b), all.period(a, b)]; })) + table(title('evidence'), by('evidence', S.EVIDENCE.map(function (x) { return x[0]; })));
  }
  function year(v) { var m = String(v || '').match(/-?\d{3,4}/); return m ? +m[0] : null; }

  /* ---------- Changes ---------- */
  function onChange(ev) {
    var i = ev.target, k = i.dataset.k, v = i.dataset.v;
    if (i.id === 'research-from' || i.id === 'research-to') {
      var a = $('research-from').value, b = $('research-to').value; a = a === '' ? null : parseInt(a, 10); b = b === '' ? null : parseInt(b, 10);
      if (a != null && b != null && a > b) { if (i.id === 'research-from') b = a; else a = b; } H.period(a, b); return;
    }
    if (!k || !FACETS[k]) return;
    H.choose(k, k === 'section' ? [v] : i.checked ? chosen(k).concat([v]) : chosen(k).filter(function (x) { return x !== v; }));
    if (['region', 'country', 'usstate'].indexOf(k) !== -1 && chosen(k).length && window.innerWidth > 900) H.frame();   // the Earth turns to the place
  }
  function onClick(ev) {
    var b = ev.target.closest('button'); if (!b) return; var d = b.dataset;
    if (d.span != null) { var p = d.span.split(','), on = b.getAttribute('aria-pressed') === 'true'; H.period(on || p[0] === '' ? null : +p[0], on || p[1] === '' ? null : +p[1]); }
    else if (d.join) H.choose(d.k, chosen(d.k), d.join);
    else if (d.whole) { whole[d.whole] = !whole[d.whole]; drawFacet(d.whole); var again = document.querySelector('[data-whole="' + d.whole + '"]'); if (again) again.focus({ preventScroll: true }); }
    else if (d.reset) { var g = GROUPS.find(function (x) { return x.id === d.reset; }); H.clear(g.keys, g.period); }
    else if (d.drop === 'words') { H.state.ask = H.state.q = ''; var q = $('theia-q'); if (q) q.value = ''; H.clear([]); }
    else if (d.drop === 'period') H.clear([], true);
    else if (d.drop === 'section') H.clear(['section']);
    else if (d.drop) H.choose(d.drop, chosen(d.drop).filter(function (x) { return x !== d.v; }));
    else if (d.do === 'filters') { show('filters'); $('research-tab-filters').focus({ preventScroll: true }); }
    else if (d.do === 'undo') H.undo();
    else if (d.do === 'clear') { finding = {}; saving = false; H.clear(); }
    else if (d.do === 'all') { H.everything(); if (window.innerWidth <= 700) low(true); }   // on a phone the map would stay out of sight
    else if (d.do === 'copy') H.copy(b);
    else if (d.do === 'vault') location.href = vault();
    else if (d.do === 'save') { saving = !saving; drawSummary(); var f = $('research-name') || document.querySelector('[data-do=save]'); f.focus(); if (f.select) f.select(); }
  }
  // The Evidence Vault opens the same records. A set too long for an address is left in this browser for it to pick up.
  function vault() {
    var ids = H.shown().map(function (e) { return e.id; }), back = 'atlas.html' + H.hash(), label = summary(), p = new URLSearchParams({ records: ids.join(','), label: label, from: back }), url = 'index.html?' + p.toString().replace(/%2C/g, ',');
    if (new URL(url, document.baseURI).href.length < 3000) return url;
    try { localStorage.setItem('oa-vault-set', JSON.stringify({ ids: ids, label: label, from: back })); } catch (e) { return url; }
    p.set('records', 'stored'); return 'index.html?' + p.toString();
  }
  var saver = null;
  function save(ev) {
    ev.preventDefault(); var name = $('research-name').value.trim() || summary(), line = records(H.shown().length) + T(' on ', ' el ') + new Date().toLocaleDateString(es() ? 'es' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' }), href = 'atlas.html' + H.hash();
    saver = saver || new Promise(function (ok, no) { var own = document.querySelector('script[src*="atlas-research.js"]'), s = document.createElement('script'); s.src = own.getAttribute('src').replace('atlas-research.js', 'web-save.js'); s.onload = ok; s.onerror = function () { saver = null; no(); }; document.head.appendChild(s); });
    saver.then(function () { return window.OAWebSave.add({ href: href, title: name, line: T('Atlas research: ', 'Investigación en el Atlas: ') + line }); }, function () { return false; }).then(function (ok) {
      saving = !ok; drawSummary(); $('research-said').innerHTML = ok ? esc(T('Saved. ', 'Guardado. ')) + '<a href="workspace.html">' + esc(T('See it in the Research Workspace', 'Verlo en el Espacio de investigación')) + '</a>' : esc(T('This browser could not save it. Copy the link instead.', 'Este navegador no pudo guardarlo. Copia el enlace.'));
    });
  }

  /* ---------- The shelf along the bottom: Subject, Place, Journeys, and the questions that follow a choice ---------- */
  function discover(mode) { if (mode !== 'narrow') asked = null; ({ subject: subjects, place: places, journeys: journeys, period: period, narrow: narrow }[mode] || function () {})(); }
  function tile(k, v, text, n, most, extra) {
    return '<button type="button" class="shelf-tile" data-pick="' + k + '" data-v="' + esc(v) + '"' + (extra || '') + '><span>' + esc(text) + '</span><b>' + num(n) + '</b><i style="--part:' + Math.max(3, Math.round(n / most * 100)) + '%" aria-hidden="true"></i></button>';
  }
  function subjects() {
    var box = $('discover-themes'), all = H.whole().counts('section');
    document.querySelectorAll('.subject-cards [data-section]').forEach(function (b) { if (!b.querySelector('small')) { var s = document.createElement('small'); s.textContent = records(all.get(b.dataset.section || 'history') || 0); b.appendChild(s); } });
    if (box.firstChild) return;
    H.ready().then(function () {
      var n = H.whole().counts('theme');
      box.innerHTML = '<h3>' + esc(T('Or a theme across the whole archive', 'O un tema en todo el archivo')) + '</h3><div class="discover-chips">' + H.names.themes.filter(function (t) { return n.get(t[0]) && t[0] !== 'claims'; }).map(function (t) { return '<button type="button" data-theme="' + esc(t[0]) + '">' + esc(T(t[1], t[2])) + ' <small>' + n.get(t[0]) + '</small></button>'; }).join('') + '</div>';
      box.addEventListener('click', function (ev) { var b = ev.target.closest('[data-theme]'); if (!b) return; H.begin({ section: 'all', theme: [b.dataset.theme] }); H.frame(); H.discover('narrow'); });
    }).catch(function () {});
  }
  function places() {
    var box = $('discover-places'), input = $('place-find');
    if (!input) {
      box.innerHTML = '<div><label for="place-find">' + esc(T('Country or U.S. state', 'País o estado de EE. UU.')) + '</label><input type="search" id="place-find" autocomplete="off" placeholder="' + esc(T('Type a name', 'Escribe un nombre')) + '"><div id="place-found" class="discover-found"></div></div><div><h3>' + esc(T('Or a whole region', 'O toda una región')) + '</h3><div id="place-regions" class="shelf-tiles"></div><p class="notes">' + esc(T('You can also turn the Earth and choose a country on it.', 'También puedes girar la Tierra y elegir un país en ella.')) + '</p></div>';
      input = $('place-find'); input.addEventListener('input', found);
      input.addEventListener('keydown', function (ev) { if (ev.key !== 'Enter') return; ev.preventDefault(); var b = $('place-found').querySelector('button'); if (b) b.click(); });
      box.addEventListener('click', function (ev) {
        var r = ev.target.closest('[data-region]'), p = ev.target.closest('[data-place-row]');
        if (r) { H.begin({ region: [r.dataset.region] }); H.frame(); H.discover('narrow'); }
        if (p) H.place({ name: p.dataset.placeRow, kind: p.dataset.kind });
      });
      var n = H.whole().counts('region'), most = Math.max.apply(null, Array.from(n.values()));
      $('place-regions').innerHTML = H.regions().map(function (r) { return tile('region', r, word(r), n.get(r) || 0, most, ' data-region="' + esc(r) + '"'); }).join('');
    }
    input.value = ''; found(); if (window.innerWidth > 900) input.focus({ preventScroll: true });
  }
  function found() {
    var q = plain($('place-find').value.trim()), rows = H.places(), hit = q ? rows.filter(function (r) { return plain(word(r.name)).indexOf(q) !== -1 || plain(r.name).indexOf(q) !== -1; }).sort(function (a, b) { return (plain(word(b.name)).indexOf(q) === 0) - (plain(word(a.name)).indexOf(q) === 0) || b.n - a.n; }).slice(0, 8) : rows.filter(function (r) { return r.kind === 'country'; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 8);
    $('place-found').innerHTML = (q ? '' : '<h3>' + esc(T('Most records', 'Más registros')) + '</h3>') + (hit.length ? '<div>' + hit.map(function (r) { return '<button type="button" data-place-row="' + esc(r.name) + '" data-kind="' + r.kind + '"><span>' + esc(word(r.name)) + (r.kind === 'state' ? ' <i>' + esc(T('U.S. state', 'Estado de EE. UU.')) + '</i>' : r.kind === 'past' ? ' <i>' + esc(T('not on today’s map', 'no está en el mapa actual')) + '</i>' : '') + '</span><small>' + num(r.n) + '</small></button>'; }).join('') + '</div>' : '<p class="notes">' + esc(T('No country or U.S. state on the map has that name.', 'Ningún país ni estado de EE. UU. del mapa tiene ese nombre.')) + '</p>');
  }
  // Journeys and the listing under the timeline are a part of their own, asked for when one of them first opens.
  var shelvesIn = null;
  function shelves() {
    if (!shelvesIn) { shelvesIn = H.part('atlas-journeys').then(function () { window.OAJourneys.start(H); return window.OAJourneys; }); shelvesIn.catch(function () { shelvesIn = null; }); }
    return shelvesIn;
  }
  function journeys() { shelves().then(function (J) { J.journeys(); }, function () { $('journeys').innerHTML = '<p class="notes" role="alert">' + esc(T('The journeys could not be loaded. Close this and open it again.', 'No se pudieron cargar los recorridos. Cierra esto y ábrelo de nuevo.')) + '</p>'; }); }
  function period() { shelves().then(function (J) { J.period(); }, function () {}); }

  // After a choice the shelf asks one more thing at a time. Every question can be skipped, and the records can be shown at any point.
  var QUESTIONS = [['region', 'Where did it happen?', '¿Dónde ocurrió?'], ['country', 'In which country?', '¿En qué país?'], ['period', 'When?', '¿Cuándo?'], ['types', 'What happened?', '¿Qué ocurrió?'], ['theme', 'Which theme?', '¿Qué tema?']], ENOUGH = 12, asked = null;
  function answers(k) {
    var r = H.result(), rows = [];
    if (k === 'period') { H.eras().forEach(function (e) { var a = e.from == null ? null : e.from, b = e.to == null ? null : e.to, n = r.period(a, b); if (n) rows.push([(a == null ? '' : a) + ',' + (b == null ? '' : b), T(ERAS[e.name][0], ERAS[e.name][1]), n]); }); return rows; }
    r.counts(k).forEach(function (n, v) { if (k !== 'country' || H.state.region.length !== 1 || H.within[v] === H.state.region[0]) rows.push([v, FACETS[k].label(v), n]); });
    return rows.sort(function (a, b) { return b[2] - a[2]; });
  }
  function answered(k) { return k === 'period' ? H.state.from != null || H.state.to != null : H.state[k].length || k === 'region' && H.state.country.length; }
  function narrow() {
    asked = asked || {}; var box = $('shelf-narrow'), n = H.result().n, q = null, rows = [], held = box.contains(document.activeElement);
    if (n > ENOUGH) q = QUESTIONS.find(function (x) { if (asked[x[0]] || answered(x[0]) || x[0] === 'theme' && !H.names || x[0] === 'country' && !H.state.region.length) return false; rows = answers(x[0]); return rows.length > 1; });
    if (!H.names) H.ready().then(function () { if (H.way() === 'narrow') narrow(); }).catch(function () {});
    var chip = function (k, v, t) { return '<button type="button" class="research-chip" data-drop="' + k + '" data-v="' + esc(v) + '" aria-label="' + esc(T('Remove ', 'Quitar ') + t) + '">' + esc(t) + ' <i aria-hidden="true">×</i></button>'; }, trail = '<span class="shelf-start">' + esc(FACETS.section.label(H.state.section || 'history')) + '</span>';
    if (periodName()) trail += chip('period', '', periodName());
    Object.keys(FACETS).forEach(function (k) { if (k !== 'section') chosen(k).forEach(function (v) { trail += chip(k, v, FACETS[k].label(v)); }); });
    var most = Math.max.apply(null, rows.map(function (r) { return r[2]; }).concat(1)), few = q && q[0] === 'region' ? 12 : 11;
    box.innerHTML = '<div class="shelf-trail">' + trail + '</div><h2 id="shelf-question" tabindex="-1">' + esc(q ? T(q[1], q[2]) : n ? records(n) : T('Nothing in the archive matches', 'Nada en el archivo coincide')) + (q ? ' <small role="status">' + records(n) + '</small>' : '') + '</h2>' +
      (q ? '<div class="shelf-tiles">' + rows.slice(0, few).map(function (r) { return tile(q[0], r[0], r[1], r[2], most); }).join('') + '</div>' + (rows.length > few ? '<p class="notes">' + esc(T('The most common answers. Every other one is under Research.', 'Las respuestas más frecuentes. Las demás están en Investigar.')) + '</p>' : '')
        : n ? '<div class="shelf-records">' + H.shown().slice(0, 24).map(function (e) { return '<button type="button" data-open="' + esc(e.id) + '"><b>' + esc(e.title) + '</b><small>' + esc(e.date.display || '') + ' · ' + esc(word((e.location || {}).country || '')) + '</small></button>'; }).join('') + '</div>' : '') +
      '<div class="shelf-do">' + (H.canUndo() ? '<button type="button" data-shelf="back">‹ ' + esc(T('Back', 'Atrás')) + '</button>' : '') + (q ? '<button type="button" data-shelf="skip" data-q="' + q[0] + '">' + esc(T('Skip', 'Omitir')) + '</button>' : '') + (n ? '<button type="button" data-shelf="list">' + esc(T('Read the list', 'Leer la lista')) + '</button><button type="button" class="primary" data-shelf="all">' + esc(T('Show ', 'Mostrar ') + records(n)) + '<span class="is-long">' + T(' on the map', ' en el mapa') + '</span></button>' : '') + '</div>';
    if (held) $('shelf-question').focus({ preventScroll: true });
    $('discover').scrollTop = 0;
  }
  function onShelf(ev) {
    var b = ev.target.closest('button'); if (!b) return; var d = b.dataset;
    if (d.open) { H.discover(''); H.open(d.open); }
    if (!b.closest('#shelf-narrow')) return;
    if (d.pick) { if (d.pick === 'period') { var p = d.v.split(','); H.period(p[0] === '' ? null : +p[0], p[1] === '' ? null : +p[1]); } else H.choose(d.pick, [d.v]); H.frame(); narrow(); }
    else if (d.drop === 'period') { H.clear([], true); narrow(); }
    else if (d.drop) { H.choose(d.drop, chosen(d.drop).filter(function (x) { return x !== d.v; })); narrow(); }
    else if (d.shelf === 'skip') { asked[d.q] = true; narrow(); }
    else if (d.shelf === 'back') { var gone = Object.keys(asked).pop(); if (gone) delete asked[gone]; else H.undo(); if (H.state.quiet) H.discover('subject'); else narrow(); }
    else if (d.shelf === 'list') H.list();
    else if (d.shelf === 'all') H.all();
  }
  // Resting on an answer shows on the Earth what it would leave.
  var resting = 0, pressed = '', restsOn = null;   // new answers that arrive under a pointer that has not moved are not a question about them
  function onRest(ev) {
    var b = ev.target.closest && ev.target.closest('[data-pick],.subject-cards [data-section]'), spot = ev.clientX + ',' + ev.clientY;
    if (ev.type === 'pointermove' && (spot === pressed || b === restsOn)) return;
    pressed = ''; restsOn = ev.type === 'pointerleave' ? null : b; clearTimeout(resting);
    resting = setTimeout(function () { if (!H.way()) return; if (!b || !b.isConnected || ev.type === 'pointerleave') H.glimpse(''); else if (b.dataset.pick === 'period') { var p = b.dataset.v.split(','); H.glimpse('period', [p[0] === '' ? null : +p[0], p[1] === '' ? null : +p[1]]); } else if (b.dataset.pick) H.glimpse(b.dataset.pick, b.dataset.v); else H.glimpse('section', b.dataset.section || 'history'); }, 140);
  }
  function wire() {
    var s = $('discover'); s.addEventListener('click', function (ev) { clearTimeout(resting); pressed = ev.clientX + ',' + ev.clientY; restsOn = null; onShelf(ev); });
    if (window.matchMedia('(hover:hover)').matches) { s.addEventListener('pointermove', onRest); s.addEventListener('pointerleave', onRest); }
    s.addEventListener('focusin', function (ev) { if (ev.target.matches(':focus-visible')) onRest(ev); });
  }
  window.OAAtlasResearch = { start: function (host) { H = host; wire(); }, open: open, back: back, wayBack: wayBack, changed: changed, discover: discover, summary: summary, vault: vault };
})();
