/* The evidence board, assignments, teacher guides and printable handouts. Two pages use this file: the Research Workspace
   for students (workspace.html) and the page for teachers (teachers.html, with assets/js/teachers.js).
   There are no accounts and no server. A teacher's assignment travels inside its own link, and a student's work stays in their browser.
   Words that arrive in a link were not written by this archive, so they are always escaped, capped and labeled as the sender's.
   Teacher guides are in data/classroom.json. research-desk.js loads the records and calls OAClassroom.start(). */
(function () {
  'use strict';
  var R = window.OAResearch, C = window.OACite, esc = R.esc, tr = R.tr;
  var KEY = { boards: 'oa-boards', work: 'oa-assignments', draft: 'oa-teach-draft', kept: 'oa-teach-saved', active: 'oa-board-open' };
  var LIMIT = { records: 12, questions: 20, sources: 20, line: 600, note: 2000, title: 160 };
  var ctx, root, K, byId = Object.create(null), D = { tours: {}, learning: {}, class: { guides: {}, standards: {}, care: { points: [] } }, cases: {}, media: {} };
  var $ = function (id) { return document.getElementById(id); };
  var list = function (x) { return Array.isArray(x) ? x : []; };
  var clip = function (s, n) { return typeof s === 'string' ? s.trim().slice(0, n) : ''; };
  function say(t) { ctx.msg(t); }
  function map(k) { var v = R.read(k, {}); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; }
  function keep(k, v) { if (!R.write(k, v)) { say(tr('This browser could not save your work. Print or copy it before you leave.', 'Este navegador no pudo guardar su trabajo. Imprímalo o cópielo antes de salir.')); return false; } return true; }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  // 2009-08-19 reads as August 19, 2009.
  var day = function (d) { return /^\d{4}-\d\d-\d\d$/.test(d || '') ? new Date(d + 'T12:00:00').toLocaleDateString(R.lang() === 'es' ? 'es' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : d; };

  /* ---------- Sentences and their sources ---------- */
  // A full stop after one of these does not end a sentence.
  var SHORT = /(?:^|[\s(“"'‘])(?:Lt|Col|Maj|Gen|Capt|Sgt|Cpl|Pvt|Brig|Cmdr|Adm|Dr|Mr|Mrs|Ms|St|Rev|Prof|Rep|Sen|Gov|Pres|Jr|Sr|No|Nos|vs|v|Inc|Co|Corp|Ltd|Vol|pp|p|Art|Sec|Ft|Mt|Jan|Feb|Mar|Apr|Aug|Sept|Sep|Oct|Nov|Dec|Pub|Stat|al|ca|c|[A-Z]|(?:[A-Z]\.)+[A-Z])\.$/;
  function sentences(text) {
    var out = [], from = 0, re = /[.!?]["'”’)\]]*((?:\s*\[s\d+\])*)(?=\s+["“'‘(]?[A-Z0-9À-Ý]|\s*$)/g, m, s = String(text || '');
    while ((m = re.exec(s))) {
      if (!m[1] && SHORT.test(s.slice(from, m.index + 1)) && m.index + m[0].length < s.trim().length) continue;
      out.push(s.slice(from, m.index + m[0].length).trim()); from = m.index + m[0].length;
    }
    if (s.slice(from).trim()) out.push(s.slice(from).trim());
    return out;
  }
  var bare = function (t) { return String(t || '').replace(/\s*\[s\d+\]/g, '').trim(); };
  function marks(e, t) { var a = []; String(t).replace(/\[(s\d+)\]/g, function (m, id) { if (a.indexOf(id) < 0 && src(e, id)) a.push(id); return m; }); return a; }
  function src(e, id) { return list(e && e.sources).find(function (s) { return s.id === id; }); }
  // Everything in a record a student can pick up, with the sources that stand beside each sentence.
  function passages(e) {
    if (e.light) return [];
    var s = e.sections || {}, out = [], ids = function (x) { return x && src(e, x) ? [x] : []; };
    var prose = function (label, t) { sentences(t).forEach(function (x) { out.push({ label: label, kind: 'record', text: bare(x), sources: marks(e, x) }); }); };
    prose(tr('What happened', 'Qué ocurrió'), s.what_happened); prose(tr('Who was affected', 'Quiénes fueron afectados'), s.who_was_affected); prose(tr('What the records show', 'Qué muestran los registros'), s.what_the_records_show);
    list(s.what_those_responsible_said).forEach(function (q) {
      var who = [q.speaker, day(q.date)].filter(Boolean).join(', '), found = ids(q.source_id).concat(marks(e, q.quote || q.summary));
      if (q.quote) out.push({ label: tr('What those responsible said', 'Qué dijeron los responsables'), kind: 'quote', who: who, text: bare(q.quote), sources: found });
      else if (q.summary) out.push({ label: tr('What those responsible said', 'Qué dijeron los responsables'), kind: 'record', who: who, text: bare(q.summary), sources: found });
    });
    list(e.accountability && e.accountability.said).forEach(function (x) {
      out.push({ label: tr('What they said', 'Qué dijeron'), kind: 'record', who: [x.who, x.when].filter(Boolean).join(', '), text: bare(x.said), sources: marks(e, x.said) });
      out.push({ label: tr('What the records show', 'Qué muestran los registros'), kind: 'record', text: bare(x.record), sources: marks(e, x.record) });
    });
    list(s.what_is_disputed).forEach(function (d) {
      if (typeof d === 'string') { out.push({ label: tr('What is disputed', 'Qué se discute'), kind: 'record', text: bare(d), sources: marks(e, d) }); return; }
      list(d.positions).forEach(function (p) { var t = typeof p === 'string' ? p : p.view || p.text; if (t) out.push({ label: tr('What is disputed', 'Qué se discute') + ': ' + (d.question || ''), kind: 'record', text: bare(t), sources: ids(p.source_id).concat(marks(e, t)) }); });
    });
    return out.filter(function (p) { return p.text; });
  }
  var disputes = function (e) { return list(e.sections && e.sections.what_is_disputed).map(function (d) { return typeof d === 'object' && d.question; }).filter(Boolean); };

  /* ---------- What is in a record, for teachers ---------- */
  // Found by searching the record's own words, so a teacher knows what to look for. It does not replace reading the record.
  var MENTIONS = [[/\brap(?:e|es|ed|ing|ists?)\b|\bsexual/i, 'sexual violence', 'violencia sexual'], [/\btortur|waterboard/i, 'torture', 'tortura'], [/\bsuicid/i, 'suicide', 'suicidio'], [/\b(?:child|children|infants?|babies|toddlers?|schoolchildren)\b/i, 'children', 'niños'], [/\bstarv|\bfamine/i, 'starvation', 'hambre'], [/\bbehead|\bmutilat|\bdismember|\bburned alive/i, 'graphic injuries', 'heridas explícitas']];
  function wordsOf(e) {
    if (e._words == null) { var out = [], walk = function (v) { if (typeof v === 'string') out.push(v); else if (v && typeof v === 'object') Object.keys(v).forEach(function (k) { if (k !== 'source_id' && k !== 'outcome') walk(v[k]); }); }; walk(e.sections); walk(e.accountability); walk(e.exposed_by); e._words = bare(out.join(' ')); }
    return e._words;
  }
  function mentions(e) { var t = wordsOf(e); return MENTIONS.filter(function (m) { return m[0].test(t); }).map(function (m) { return tr(m[1], m[2]); }); }
  var minutes = function (e) { return Math.max(1, Math.round(wordsOf(e).split(/\s+/).length / 180)); };
  // Flesch-Kincaid: sentence length and syllables. Names and legal terms push it up, so it is shown as a band.
  function grade(recs) {
    var t = recs.map(function (e) { var x = e.sections || {}; return [x.what_happened, x.who_was_affected, x.what_the_records_show].filter(Boolean).join(' '); }).join(' '), sent = sentences(t).length || 1, words = bare(t).match(/[A-Za-zÀ-ÿ’']+/g) || ['a'];
    var syl = words.reduce(function (n, w) { var g = w.toLowerCase().replace(/(?:[^laeiouy]es|[^laeiouytd]ed|[^laeiouy]e)$/, '').match(/[aeiouyà-ÿ]{1,2}/g); return n + (g ? g.length : 1); }, 0);
    var g = 0.39 * words.length / sent + 11.8 * syl / words.length - 15.59;
    return g < 9 ? tr('Middle school', 'Secundaria básica') : g < 13 ? tr('High school', 'Secundaria superior') : tr('College', 'Universidad');
  }
  function photos(e) { var n = list(D.media[e.id]).length; return n ? n + ' ' + (n === 1 ? tr('photo', 'foto') : tr('photos', 'fotos')) : tr('none', 'ninguna'); }
  function mentionsOf(recs) { var seen = {}; recs.forEach(function (e) { mentions(e).forEach(function (m) { seen[m] = (seen[m] || 0) + 1; }); }); return Object.keys(seen); }

  /* ---------- Finding a record ---------- */
  var index;
  function find(q, n) {
    index = index || ctx.records.map(function (e) { return { name: e.title, find: [e.title, (e.location || {}).country, (e.date || {}).display, (e.type || {}).primary].join(' '), e: e }; });
    var hits = window.Theia ? window.Theia.rankList(q, index).items : index.filter(function (i) { return i.find.toLowerCase().indexOf(q.toLowerCase()) >= 0; });
    return hits.slice(0, n).map(function (i) { return i.e; });
  }
  function facts(e) {
    return esc((e.date || {}).display || '') + (e.content_warning ? ' · <span class="room-flag">' + tr('Describes killing or abuse', 'Describe muertes o abusos') + '</span>' : '') +
      (e.status === 'published' ? '' : ' · <span class="room-flag is-review">' + tr('Still under review', 'Aún en revisión') + '</span>');
  }
  var recordLink = function (e, text) { return '<a href="events/' + encodeURIComponent(e.id) + '.html" target="_blank" rel="noopener">' + esc(text || e.title) + '</a>'; };

  /* ---------- Assignments that travel in a link ---------- */
  function clean(a) {
    if (!a || typeof a !== 'object') return null;
    var recs = list(a.r).filter(function (id) { return typeof id === 'string' && byId[id]; }).filter(function (x, i, l) { return l.indexOf(x) === i; }).slice(0, LIMIT.records);
    return { v: 1, t: clip(a.t, LIMIT.title), n: clip(a.n, LIMIT.note), d: clip(a.d, 60), r: recs,
      q: list(a.q).map(function (q) { return clip(q, LIMIT.line); }).filter(Boolean).slice(0, LIMIT.questions),
      c: K.has(a.c) ? a.c : '', k: Math.min(Math.max(0, Math.floor(+a.k) || 0), recs.length),
      s: list(a.s).filter(function (k) { if (typeof k !== 'string') return false; var p = k.split(':'); return recs.indexOf(p[0]) >= 0 && src(byId[p[0]], p[1]); }).slice(0, LIMIT.sources), b: a.b ? 1 : 0 };
  }
  function encode(a) { var bytes = new TextEncoder().encode(JSON.stringify(a)), s = ''; bytes.forEach(function (b) { s += String.fromCharCode(b); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function decode(code) {
    try {
      if (code.length > 60000) return null;
      var s = atob(code.replace(/-/g, '+').replace(/_/g, '/')), bytes = Uint8Array.from(s, function (c) { return c.charCodeAt(0); });
      var a = clean(JSON.parse(new TextDecoder().decode(bytes))); return a && (a.r.length || a.q.length || a.c) ? a : null;
    } catch (e) { return null; }
  }
  function idOf(code) { var h = 5381; for (var i = 0; i < code.length; i++) h = (h * 33 ^ code.charCodeAt(i)) >>> 0; return h.toString(36) + code.length.toString(36); }
  var linkOf = function (a) { return new URL('workspace.html', location.href).href + '#assignment=' + encode(a); };

  /* ---------- Rooms ---------- */
  var ROOMS = [
    ['research', tr('My research', 'Mi investigación'), function () { return R.ids('record').length + R.ids('source').length + R.ids('collection').length; }],
    ['cases', tr('Investigate', 'Investigar'), function () { return Object.keys(D.cases).length; }],
    ['board', tr('Evidence board', 'Tablero de evidencias'), function () { return list(current().cards).length; }],
    ['assignments', tr('Assignments', 'Tareas'), function () { return Object.keys(map(KEY.work)).length; }],
    ['portfolio', tr('Portfolio', 'Portafolio'), function () { return 0; }]
  ];
  // What each number counts, for a reader who cannot see where it sits.
  var COUNTS = { research: tr('saved', 'guardados'), cases: tr('cases', 'casos'), board: tr('cards', 'tarjetas'), assignments: tr('assignments', 'tareas'), portfolio: '' };
  function rooms(on) {
    return '<nav class="rooms" aria-label="' + tr('Workspace sections', 'Secciones del espacio') + '">' + ROOMS.map(function (r) { return '<a href="workspace.html#' + r[0] + '"' + (r[0] === on ? ' aria-current="page"' : '') + '><b>' + r[1] + '</b><span' + (r[2]() ? '' : ' hidden') + '>' + r[2]() + '<span class="oa-sr"> ' + COUNTS[r[0]] + '</span></span></a>'; }).join('') + '</nav>';
  }
  var brow = document.querySelector('.desk-hero .eyebrow'), browText = brow ? brow.textContent : '';
  function eyebrow() { if (brow) brow.textContent = browText; }
  function head(title, lead) { $('desk-title').textContent = title; $('desk-lead').textContent = lead; document.title = title + ' | Our Atrocities'; }
  var shown = '';
  // Teacher pages and student pages have their own addresses. A link to the wrong one moves over, so old links keep working.
  var TEACH = document.body.classList.contains('teachers'), T;
  var FOR_STUDENTS = ['research', 'project', 'cases', 'board', 'assignments', 'assignment', 'portfolio'], STUDENT_PAPER = ['case', 'outline', 'work', 'research', 'project'];
  function elsewhere(first, p) {
    var student = first === 'print' ? STUDENT_PAPER.indexOf(p[1]) >= 0 : FOR_STUDENTS.indexOf(first) >= 0;
    if (TEACH ? !student : first !== 'teach' && (first !== 'print' || student)) return false;
    location.replace(TEACH ? 'workspace.html' + location.hash : 'teachers.html' + (first === 'print' ? location.hash : p[1] === 'build' ? '#build' : '')); return true;
  }
  // The records whose whole text a room may use: what is saved, what is on a board, in an assignment or in a case that was begun, and what the address names.
  function needs(h) {
    var out = R.ids('record').concat(R.ids('source').map(function (k) { return k.split(':')[0]; })), b = boards(), w = map(KEY.work), k = K.all(), add = /&add=([^&]+)/.exec(h), one = /^assignment=(.+)$/.exec(h), a;
    Object.keys(b).forEach(function (id) { out = out.concat(list(b[id].records), list(b[id].cards).map(function (c) { return c && c.record; })); });
    Object.keys(w).map(function (id) { return String(w[id] && w[id].code || ''); }).concat(one ? one[1] : []).forEach(function (c) { if ((a = decode(c))) out = out.concat(a.r); });
    Object.keys(D.cases).forEach(function (id) { if (k[id] || /^(print\/)?cases?(\/|$)/.test(h)) out.push(D.cases[id].record); }); if (add) out.push(add[1]);
    // An open project: what is in it, and the records its evidence came from.
    var open = /^(?:print\/)?project\/([^/]+)/.exec(h), pr = open && window.OAProjects && OAProjects.get(open[1]); if (pr) out = out.concat(pr.items.concat(list(pr.evidence).map(function (x) { return x.source || ''; })).filter(function (x) { return /^(record|source):/.test(x); }).map(function (x) { return x.split(':')[1]; }));
    return out;
  }
  function route(ev) {
    var h = decodeURIComponent(location.hash.slice(1)), p = h.split('/'), slot = $('rooms'), first = p[0].split('&')[0].split('=')[0];
    if (elsewhere(first, p)) return;
    var here = location.hash, wait = ctx.whole && ctx.whole(needs(h)) || ctx.fetchRoom && ctx.fetchRoom(p); if (wait) { wait.then(function () { if (location.hash === here) route(ev); }); return; }
    document.body.classList.remove('is-paper', 'is-case', 'has-cover'); document.querySelectorAll('.case-cover').forEach(function (x) { x.remove(); }); eyebrow();
    if (TEACH) {
      slot.innerHTML = ''; root.className = 'room-teach'; var jumped = false;
      if (first === 'print') { shown = 'print'; root.className = 'room-paper'; paper(p.slice(1)); }
      else if (first === 'build') { shown = 'build'; buildView(); }
      else { shown = 'teach'; jumped = ['', 'lesson'].indexOf(T.view(p)) < 0; }
      if (ev && !jumped) { window.scrollTo(0, 0); if (first !== 'print') { $('desk-title').tabIndex = -1; $('desk-title').focus({ preventScroll: true }); } }
      return;
    }
    var room = first === 'assignment' ? 'assignments' : first === 'project' && ctx.room() ? 'project' : first === 'portfolio' && !ctx.portfolio() ? 'research' : ROOMS.some(function (r) { return r[0] === first; }) ? first : first === 'print' ? '' : 'research';
    document.documentElement.dataset.deskRoom = room || 'print'; slot.innerHTML = room ? rooms(room === 'project' ? 'research' : room) : ''; root.className = room ? 'room-' + room : 'room-paper'; shown = room || 'print';
    if (first === 'print') paper(p.slice(1));
    else if (room === 'board') { var add = /&add=([^&]+)/.exec(h); boardView(add && add[1]); }
    else if (room === 'project') ctx.room().view(p[1], p[2]);
    else if (room === 'portfolio') ctx.portfolio().view();
    else if (room === 'cases') p[1] ? K.view(p[1]) : K.list();
    else if (first === 'assignment') openAssignment(location.hash.slice('#assignment='.length));
    else if (room === 'assignments') assignmentList();
    else ctx.research();
    if (ev) { window.scrollTo(0, 0); var t = $('desk-title'); if (room) { t.tabIndex = -1; t.focus({ preventScroll: true }); } }
  }
  var go = function (h) { if (location.hash === '#' + h) route(true); else location.hash = h; };

  /* ---------- Evidence board ---------- */
  var COLS = [['for', tr('Supports my claim', 'Apoya mi afirmación')], ['against', tr('Challenges my claim', 'Cuestiona mi afirmación')], ['context', tr('Background', 'Contexto')]];
  var SHORTCOL = { 'for': tr('Supports', 'Apoya'), against: tr('Challenges', 'Cuestiona'), context: tr('Background', 'Contexto') };
  var picked = '', query = '', lineQ = '', gone = null;
  // The board this tab shows. Another tab may open a different one, so the last one opened anywhere is only where a new tab starts.
  var openId = '';
  function boards() { return map(KEY.boards); }
  function show(id) { openId = id; return R.write(KEY.active, id); }
  function current() {
    var all = boards(), id = all[openId] ? openId : R.read(KEY.active, '');
    if (!all[id]) id = Object.keys(all).sort(function (a, b) { return (all[b].at || 0) - (all[a].at || 0); })[0];
    openId = id || openId || uid();
    return all[openId] || { id: openId, question: '', claim: '', cards: [], records: [] };
  }
  function store(b) { var all = boards(); b.at = Date.now(); all[b.id] = b; return keep(KEY.boards, all) && show(b.id); }
  function newBoard(question, records, work) { var b = { id: uid(), question: question || '', claim: '', cards: [], records: records || [], work: work || '' }; store(b); return b; }
  function sourceLine(card) {
    var e = byId[card.record]; if (!e) return '';
    var s = list(card.sources).map(function (id) { return src(e, id); }).filter(Boolean);
    return '<p class="card-from">' + recordLink(e) + (s.length ? s.map(function (x) { return '<a href="' + esc(R.sourceURL(e.id, x.id)) + '" target="_blank" rel="noopener">' + tr('Source', 'Fuente') + ': ' + esc(x.title) + '</a>'; }).join('') : '<span>' + tr('No source is marked beside this sentence. Look in the record’s source list.', 'Esta oración no tiene una fuente marcada. Consulte la lista de fuentes del registro.') + '</span>') + '</p>';
  }
  var KIND = { quote: tr('Their words', 'Sus palabras'), record: tr('From the record', 'Del registro'), own: tr('From a source I read', 'De una fuente que leí'), note: tr('My own thinking', 'Mi propia idea') };
  function cardHtml(c) {
    return '<article class="ev-card" draggable="true" data-card="' + esc(c.id) + '"><span class="desk-kicker">' + KIND[c.kind] + '</span><blockquote>' + (c.kind === 'record' || c.kind === 'note' ? esc(c.text) : '“' + esc(c.text) + '”') + '</blockquote>' + (c.who ? '<p class="card-who">' + esc(c.who) + '</p>' : '') + sourceLine(c) +
      '<label class="card-why">' + tr('Why it matters', 'Por qué importa') + '<textarea rows="2" data-why placeholder="' + tr('What does this prove, and what does it not prove?', '¿Qué demuestra y qué no?') + '">' + esc(c.why || '') + '</textarea></label>' +
      '<div class="card-tools"><label><span class="oa-sr">' + tr('Move to', 'Mover a') + '</span><select data-move>' + COLS.map(function (k) { return '<option value="' + k[0] + '"' + (k[0] === c.col ? ' selected' : '') + '>' + SHORTCOL[k[0]] + '</option>'; }).join('') + '</select></label><button type="button" class="room-link" data-up title="' + tr('Move this card up', 'Subir esta tarjeta') + '">' + tr('Up', 'Subir') + '</button><button type="button" class="room-link" data-drop-card>' + tr('Remove', 'Quitar') + '</button></div></article>';
  }
  function boardNames(b) { var all = boards(); return Object.keys(all).map(function (id) { return '<option value="' + esc(id) + '"' + (id === b.id ? ' selected' : '') + '>' + esc((all[id].question || tr('Untitled board', 'Tablero sin título')).slice(0, 70)) + '</option>'; }).join(''); }
  function boardView(add) {
    var b = current(), ids = Object.keys(boards()); boardView.id = b.id;
    if (add && byId[add]) { picked = add; query = ''; if (list(b.records).indexOf(add) < 0) { b.records = list(b.records).concat(add); store(b); } history.replaceState(null, '', location.href.split('#')[0] + '#board'); }
    head(tr('Evidence board', 'Tablero de evidencias'), tr('Pick sentences and quotes from the records, sort them, and turn them into an outline with citations.', 'Elija oraciones y citas de los registros, ordénelas y conviértalas en un esquema con citas.'));
    root.innerHTML = '<div class="room-bar">' + (ids.length ? '<label>' + tr('Board', 'Tablero') + ' <select id="board-pick">' + boardNames(b) + '</select></label>' : '<span class="small">' + tr('Your board is saved in this browser as you work.', 'Su tablero se guarda en este navegador mientras trabaja.') + '</span>') +
      '<div class="desk-actions"><button type="button" class="btn" data-room="new-board">' + tr('New board', 'Nuevo tablero') + '</button>' + (ids.length ? '<button type="button" class="btn" data-room="drop-board">' + tr('Delete this board', 'Eliminar este tablero') + '</button>' + (ctx.room ? '<a class="btn" href="workspace.html#project/from/' + b.id + '">' + tr('Open as a project', 'Abrir como proyecto') + '</a>' : '') : '') + '<a class="btn primary" href="workspace.html#print/outline">' + tr('Make my outline', 'Crear mi esquema') + '</a></div></div>' +
      '<section class="panel board-claim"><label>' + tr('My question', 'Mi pregunta') + '<input id="board-question" maxlength="' + LIMIT.line + '" value="' + esc(b.question) + '" placeholder="' + tr('What are you trying to find out?', '¿Qué quiere averiguar?') + '"></label><label>' + tr('My claim', 'Mi afirmación') + '<textarea id="board-claim" rows="2" placeholder="' + tr('Your answer so far. You can change it as the evidence changes.', 'Su respuesta hasta ahora. Puede cambiarla con la evidencia.') + '">' + esc(b.claim) + '</textarea></label></section>' +
      '<div id="board-check"></div><div class="board-grid"><section class="panel board-find" aria-labelledby="find-h"><h2 id="find-h">' + tr('Find evidence', 'Buscar evidencia') + '</h2><div id="finder"></div></section><div class="board-cols" id="board-cols"></div></div>';
    finder(); columns();
    $('board-question').addEventListener('input', function () { var x = current(); x.question = this.value; store(x); checkBoard(); });
    $('board-claim').addEventListener('input', function () { var x = current(); x.claim = this.value; store(x); checkBoard(); });
    if ($('board-pick')) $('board-pick').addEventListener('change', function () { show(this.value); picked = ''; boardView(); });
  }
  // The cards and where they stand, without the reasons written on them.
  var layout = function (b) { return JSON.stringify(b.cards.map(function (c) { return [c.id, c.col, c.text]; })); };
  function columns() {
    var b = current(); columns.is = layout(b);
    $('board-cols').innerHTML = COLS.map(function (k) {
      var cards = b.cards.filter(function (c) { return c.col === k[0]; });
      return '<section class="board-col is-' + k[0] + '" data-col="' + k[0] + '"><h2>' + k[1] + ' <small>' + cards.length + '</small></h2>' + (cards.map(cardHtml).join('') || '<p class="col-empty">' + (k[0] === 'against' ? tr('Strong arguments face the evidence against them. Look for at least one.', 'Un buen argumento enfrenta la evidencia en contra. Busque al menos una.') : tr('Nothing here yet.', 'Aún no hay nada.')) + '</p>') + '</section>';
    }).join('');
    checkBoard();
  }
  // What a careful reader would ask of this argument. It counts; it does not judge the writing.
  function checkBoard() {
    var b = current(), ev = b.cards.filter(function (c) { return c.kind !== 'note' && c.col !== 'context'; }), used = {}, first = 0;
    ev.forEach(function (c) { list(c.sources).forEach(function (id) { var x = src(byId[c.record], id); if (x) { used[c.record + ':' + id] = 1; if (x.tier === 1) first++; } }); });
    var rows = [[b.question.trim() && b.claim.trim(), tr('A question and a claim', 'Una pregunta y una afirmación')], [ev.filter(function (c) { return c.col === 'for'; }).length > 1, tr('Two pieces of evidence for it', 'Dos evidencias a favor')], [Object.keys(used).length > 1, tr('More than one source', 'Más de una fuente')], [first, tr('A primary source', 'Una fuente primaria')], [ev.some(function (c) { return c.col === 'against'; }), tr('Something that challenges it', 'Algo que la cuestione')], [ev.length && ev.every(function (c) { return (c.why || '').trim(); }), tr('A reason written on every card', 'Una razón en cada tarjeta')]];
    var n = rows.filter(function (x) { return x[0]; }).length, el = $('board-check'); if (!el) return;
    el.innerHTML = '<div class="check-line"><b>' + tr('Is my argument ready?', '¿Está listo mi argumento?') + ' ' + n + ' ' + tr('of', 'de') + ' ' + rows.length + '</b><ul>' + rows.map(function (x) { return '<li class="' + (x[0] ? 'is-on' : '') + '"><span aria-hidden="true">' + (x[0] ? '✓' : '○') + '</span>' + x[1] + '<span class="oa-sr"> ' + (x[0] ? tr('done', 'listo') : tr('still to do', 'pendiente')) + '</span></li>'; }).join('') + '</ul></div>';
  }
  var addButtons = function (i) { return '<div class="pick-to" role="group" aria-label="' + tr('Add this to', 'Añadir a') + '">' + COLS.map(function (k) { return '<button type="button" data-pick="' + i + '" data-to="' + k[0] + '">' + SHORTCOL[k[0]] + '</button>'; }).join('') + '</div>'; };
  function noteBox() { return '<details class="own-words"><summary>' + tr('Add a note of my own', 'Añadir una nota propia') + '</summary><label>' + tr('My note', 'Mi nota') + '<textarea id="note-text" rows="3"></textarea></label>' + addButtons('note') + '</details>'; }
  function finder() {
    var b = current(), el = $('finder'), e = byId[picked];
    if (!e) {
      var near = list(b.records).concat(R.ids('record')).filter(function (id, i, l) { return byId[id] && l.indexOf(id) === i; }).map(function (id) { return byId[id]; });
      el.innerHTML = '<label class="room-search">' + tr('Search the records', 'Buscar en los registros') + '<input type="search" id="find-q" value="' + esc(query) + '" placeholder="' + tr('My Lai, Watergate, 1942…', 'My Lai, Watergate, 1942…') + '"></label><div id="find-hits"></div>' + noteBox();
      // The full search of the archive answers a moment later; until then the titles that match are shown.
      var draw = function () {
        var was = query; rows(query ? find(query, 8) : near.slice(0, 12));
        if (was && window.Theia && Theia.ask) Theia.ask(was).then(function (a) { if (was === query && !picked && $('find-hits')) rows(a.ids.filter(function (x) { return byId[x]; }).slice(0, 8).map(function (x) { return byId[x]; })); }, function () {});
      };
      var rows = function (hits) {
        $('find-hits').innerHTML = (query ? '' : near.length ? '<h3>' + tr('For this board and saved', 'De este tablero y guardados') + '</h3>' : '<p class="small">' + tr('Search for an event, or save records from the Evidence Vault and they will wait here.', 'Busque un hecho o guarde registros de la Bóveda y aparecerán aquí.') + '</p>') +
          (hits.map(function (x) { return '<button type="button" class="find-row" data-record="' + esc(x.id) + '"><b>' + esc(x.title) + '</b><span>' + facts(x) + '</span></button>'; }).join('') || (query ? '<p class="small">' + tr('No record matches that search.', 'Ningún registro coincide.') + '</p>' : ''));
      };
      draw(); $('find-q').addEventListener('input', function () { query = this.value.trim(); draw(); });
      return;
    }
    var rows = passages(e), used = b.cards.filter(function (c) { return c.record === e.id; }).map(function (c) { return c.text; }), last = '';
    el.innerHTML = '<button type="button" class="room-link" data-room="other-record">← ' + tr('Choose another record', 'Elegir otro registro') + '</button><h3 class="find-title">' + recordLink(e) + '</h3><p class="small">' + facts(e) + '</p>' +
      '<label class="room-search">' + tr('Find a word in this record', 'Buscar una palabra en este registro') + '<input type="search" id="line-q" value="' + esc(lineQ) + '"></label><div class="find-list" tabindex="0" role="region" aria-label="' + tr('Sentences in this record', 'Oraciones de este registro') + '">' + rows.map(function (p, i) {
        var h = p.label !== last ? '<h4>' + esc(p.label) + '</h4>' : ''; last = p.label;
        var on = used.indexOf(p.text) >= 0;
        return h + '<div class="find-line' + (on ? ' is-used' : '') + '"><p>' + (p.kind === 'quote' ? '“' + esc(p.text) + '”' : esc(p.text)) + '</p>' + (p.who ? '<small>' + esc(p.who) + '</small>' : '') + '<small>' + (p.sources.length ? p.sources.length + ' ' + (p.sources.length === 1 ? tr('source marked', 'fuente marcada') : tr('sources marked', 'fuentes marcadas')) : tr('No source marked here', 'Sin fuente marcada')) + '</small>' + (on ? '<span class="on-board">' + tr('On your board', 'En su tablero') + '</span>' : addButtons(i)) + '</div>';
      }).join('') + (e.light ? '<p class="empty">' + tr('This record could not be loaded. Check your connection and refresh the page.', 'No se pudo cargar este registro. Revise su conexión y actualice la página.') + '</p>' : '') + '</div>' + (e.light ? '' :
      '<details class="own-words"><summary>' + tr('Add a quote from a source I read', 'Añadir una cita de una fuente que leí') + '</summary><label>' + tr('Source', 'Fuente') + '<select id="own-source">' + list(e.sources).map(function (s) { return '<option value="' + esc(s.id) + '">' + esc(s.title) + '</option>'; }).join('') + '</select></label><p class="small"><a id="own-open" target="_blank" rel="noopener noreferrer">' + tr('Open this source ↗', 'Abrir esta fuente ↗') + '</a></p><label>' + tr('Exact words', 'Palabras exactas') + '<textarea id="own-text" rows="3"></textarea></label><label>' + tr('Page or section', 'Página o sección') + '<input id="own-page" maxlength="80"></label>' + addButtons('own') + '</details>');
    el.insertAdjacentHTML('beforeend', noteBox());
    var pick = $('own-source'); if (!pick) return; var link = function () { var s = src(e, pick.value); $('own-open').href = s ? R.safeURL(s.url) : ''; }; pick.addEventListener('change', link); link();
    var sift = function () { var q = lineQ.trim().toLowerCase(); el.querySelectorAll('.find-line').forEach(function (x) { x.hidden = !!q && x.textContent.toLowerCase().indexOf(q) < 0; }); el.querySelectorAll('.find-list h4').forEach(function (x) { var y = x.nextElementSibling, on = false; while (y && y.tagName !== 'H4') { on = on || !y.hidden; y = y.nextElementSibling; } x.hidden = !on; }); };
    $('line-q').addEventListener('input', function () { lineQ = this.value; sift(); }); sift();
  }
  function addCard(i, col) {
    var b = current(), e = byId[picked], c;
    if (i === 'note') {
      var own = clip($('note-text').value, 3000); if (!own) { say(tr('Write your note first.', 'Escriba primero su nota.')); $('note-text').focus(); return; }
      b.cards.push({ id: uid(), kind: 'note', col: col, text: own, who: '', why: '', record: '', sources: [] }); if (store(b)) { columns(); finder(); say(tr('Added to your board.', 'Añadido a su tablero.')); } return;
    }
    if (i === 'own') {
      var t = clip($('own-text').value, 3000); if (!t) { say(tr('Paste the exact words first.', 'Pegue primero las palabras exactas.')); $('own-text').focus(); return; }
      c = { kind: 'own', text: t, who: clip($('own-page').value, 80), sources: [$('own-source').value] };
    } else { var p = passages(e)[+i]; c = { kind: p.kind, text: p.text, who: p.who || '', sources: p.sources }; }
    c.id = uid(); c.col = col; c.record = e.id; c.why = '';
    b.cards.push(c); if (list(b.records).indexOf(e.id) < 0) b.records = list(b.records).concat(e.id);
    if (!store(b)) return;
    var keepAt = root.querySelector('.find-list').scrollTop; columns(); finder(); root.querySelector('.find-list').scrollTop = keepAt;
    say(tr('Added to your board.', 'Añadido a su tablero.'));
  }
  function moveCard(id, col) { var b = current(), c = b.cards.find(function (x) { return x.id === id; }); if (!c || c.col === col) return; c.col = col; b.cards = b.cards.filter(function (x) { return x !== c; }).concat(c); store(b); columns(); }

  /* ---------- A student's assignment ---------- */
  function openAssignment(code) {
    var a = decode(code);
    if (!a) { head(tr('Assignment', 'Tarea'), ''); root.innerHTML = '<p class="empty">' + tr('This assignment link is broken or incomplete. Ask for it again and open the whole link.', 'Este enlace está roto o incompleto. Pídalo de nuevo y abra el enlace completo.') + '</p>'; return; }
    var id = idOf(code), all = map(KEY.work), w = all[id] || { answers: {}, read: [], name: '' };
    w.code = code; if (!all[id]) w.at = Date.now(); all[id] = w; keep(KEY.work, all);
    var save = function (fn) { var m = map(KEY.work); fn(m[id] = m[id] || w); m[id].at = Date.now(); keep(KEY.work, m); count(); };
    head(a.t || tr('Assignment', 'Tarea'), [a.d && tr('Due: ', 'Entrega: ') + a.d, a.r.length + ' ' + (a.r.length === 1 ? tr('record', 'registro') : tr('records', 'registros')), a.q.length + ' ' + (a.q.length === 1 ? tr('question', 'pregunta') : tr('questions', 'preguntas'))].filter(Boolean).join(' · '));
    var step = 0, part = function (title, body) { return '<section class="panel work-part"><h2><span aria-hidden="true">' + (++step) + '</span>' + title + '</h2>' + body + '</section>'; };
    root.innerHTML = '<p class="room-notice">' + tr('The title, instructions and questions here were written by the person who made this link, not by Our Atrocities.', 'El título, las instrucciones y las preguntas son de quien creó este enlace, no de Our Atrocities.') + '</p>' +
      (a.n ? '<section class="panel work-note"><h2>' + tr('Instructions', 'Instrucciones') + '</h2><p>' + esc(a.n).replace(/\n/g, '<br>') + '</p></section>' : '') +
      (a.c ? part(tr('Solve the case', 'Resuelva el caso'), '<p>' + esc(D.cases[a.c].question) + '</p><a class="btn" href="workspace.html#cases/' + a.c + '">' + [tr('Open the case', 'Abrir el caso'), tr('Continue the case', 'Continuar el caso'), tr('Continue the case', 'Continuar el caso'), tr('Finished. See my case', 'Terminado. Ver mi caso')][K.stage(a.c)] + '</a><p class="small">' + tr('Your case report is added to your work when you print or copy it. Come back here from Assignments.', 'Su informe se añade a su trabajo al imprimirlo o copiarlo. Vuelva aquí desde Tareas.') + '</p>') : '') +
      (a.r.length ? part(tr('Read', 'Lea'), (a.k && a.k < a.r.length ? '<p><b>' + tr('Choose any', 'Elija') + ' ' + a.k + '.</b></p>' : '') + '<ul class="work-list">' + a.r.map(function (r) { var e = byId[r]; return '<li><label><input type="checkbox" data-read="' + esc(r) + '"' + (list(w.read).indexOf(r) >= 0 ? ' checked' : '') + '><span class="oa-sr">' + tr('I have read', 'He leído') + ' ' + esc(e.title) + '</span></label><div><b>' + recordLink(e) + '</b><span class="small">' + facts(e) + '</span></div></li>'; }).join('') + '</ul><p class="small">' + tr('Some records describe killing or abuse. If you would rather not read one, ask your teacher for another.', 'Algunos registros describen muertes o abusos. Si prefiere no leer alguno, pida otro a su docente.') + '</p>') : '') +
      (a.s.length ? part(tr('Open these sources', 'Abra estas fuentes'), '<ul class="work-list">' + a.s.map(function (k) { var p = k.split(':'), e = byId[p[0]], s = src(e, p[1]); return '<li><div><b><a href="' + esc(R.sourceURL(p[0], p[1])) + '" target="_blank" rel="noopener">' + esc(s.title) + '</a></b><span class="small">' + esc(s.publisher || '') + ' · ' + esc(e.title) + '</span></div></li>'; }).join('') + '</ul>') : '') +
      (a.b ? part(tr('Build your evidence board', 'Arme su tablero de evidencias'), '<p>' + tr('Collect sentences and quotes that support your answer, and at least one that challenges it.', 'Reúna oraciones y citas que apoyen su respuesta y al menos una que la cuestione.') + '</p><button type="button" class="btn" data-room="work-board">' + (w.board && boards()[w.board] ? tr('Open my board', 'Abrir mi tablero') : tr('Start my board', 'Empezar mi tablero')) + '</button>') : '') +
      (a.q.length ? part(tr('Answer', 'Responda'), '<p class="small" id="work-count"></p>' + a.q.map(function (q, i) { return '<label class="work-q"><span>' + (i + 1) + '. ' + esc(q) + '</span><textarea rows="4" data-answer="' + i + '">' + esc((w.answers || {})[i] || '') + '</textarea></label>'; }).join('')) : '') +
      part(tr('Hand it in', 'Entregue'), '<label class="work-name">' + tr('Your name', 'Su nombre') + '<input id="work-name" maxlength="80" autocomplete="off" value="' + esc(w.name || '') + '"></label><div class="desk-actions"><a class="btn primary" href="workspace.html#print/work/' + id + '">' + tr('Print or save as PDF', 'Imprimir o guardar en PDF') + '</a><button type="button" class="btn" data-room="copy-work" data-id="' + id + '">' + tr('Copy everything', 'Copiar todo') + '</button></div><p class="small">' + tr('Copy everything to paste your work into Google Docs, Word or your class page. Nothing is sent to us or to your teacher from here.', 'Copie todo para pegarlo en Google Docs, Word o la página de su clase. Desde aquí no se envía nada, ni a nosotros ni a su docente.') + '</p>');
    function count() { var el = $('work-count'); if (el) { var x = map(KEY.work)[id] || w, n = a.q.filter(function (q, i) { return ((x.answers || {})[i] || '').trim(); }).length; el.textContent = n + ' ' + tr('of', 'de') + ' ' + a.q.length + ' ' + tr('answered. Your answers are saved in this browser.', 'respondidas. Sus respuestas se guardan en este navegador.'); } }
    count();
    root.oninput = function (ev) {
      if (shown !== 'assignments') return; var t = ev.target;
      if (t.dataset.answer != null) save(function (x) { x.answers = x.answers || {}; x.answers[t.dataset.answer] = t.value; });
      else if (t.id === 'work-name') save(function (x) { x.name = t.value; });
      else if (t.dataset.read) save(function (x) { x.read = list(x.read).filter(function (r) { return r !== t.dataset.read; }).concat(t.checked ? t.dataset.read : []); });
    };
    openAssignment.now = { id: id, a: a, count: count };
  }
  function assignmentList() {
    var all = map(KEY.work), ids = Object.keys(all).sort(function (a, b) { return (all[b].at || 0) - (all[a].at || 0); });
    head(tr('Assignments', 'Tareas'), tr('Open the link your teacher gave you. Your work stays in this browser, with no account.', 'Abra el enlace que le dio su docente. Su trabajo queda en este navegador, sin cuenta.'));
    root.innerHTML = '<section class="panel"><form id="paste-link" class="paste-link"><label>' + tr('Paste an assignment link', 'Pegue el enlace de una tarea') + '<input id="paste-url" type="text" autocomplete="off" placeholder="https://…#assignment=…"></label><button class="btn primary">' + tr('Open', 'Abrir') + '</button></form></section>' +
      '<section class="panel" id="desk-items">' + (ids.map(function (id) { var w = all[id], a = decode(String(w.code || '')); if (!a) return ''; var n = a.q.filter(function (q, i) { return ((w.answers || {})[i] || '').trim(); }).length;
        return '<article class="desk-item"><div><h3><a href="workspace.html#assignment=' + esc(w.code) + '">' + esc(a.t || tr('Assignment', 'Tarea')) + '</a></h3><p class="small">' + (a.d ? esc(tr('Due: ', 'Entrega: ') + a.d) + ' · ' : '') + n + ' ' + tr('of', 'de') + ' ' + a.q.length + ' ' + tr('answered', 'respondidas') + '</p></div><button type="button" class="btn" data-room="drop-work" data-id="' + esc(id) + '">' + tr('Remove', 'Quitar') + '</button></article>'; }).join('') || '<p class="empty">' + tr('No assignments on this device yet.', 'Aún no hay tareas en este dispositivo.') + '</p>') + '</section>' +
      '<section class="panel room-clear"><h2>' + tr('Using a shared computer?', '¿Usa una computadora compartida?') + '</h2><p>' + tr('Print or copy your work, then clear it so the next person cannot read it. This removes your assignments, cases and evidence boards. Saved records and notes stay. Finished lessons can be deleted in your portfolio.', 'Imprima o copie su trabajo y luego bórrelo para que nadie más lo lea. Se eliminan sus tareas, casos y tableros. Los registros y notas guardados permanecen. Las lecciones terminadas se borran en su portafolio.') + '</p><button type="button" class="btn" data-room="clear">' + tr('Clear my school work', 'Borrar mi trabajo escolar') + '</button></section>';
    $('paste-link').addEventListener('submit', function (ev) { ev.preventDefault(); var m = /#assignment=([A-Za-z0-9_-]+)/.exec($('paste-url').value); if (m && decode(m[1])) location.hash = 'assignment=' + m[1]; else say(tr('That does not look like a full assignment link.', 'Ese no parece un enlace completo de tarea.')); });
  }

  /* ---------- For teachers ---------- */
  var lessonKeys = function () { return Object.keys(D.tours).filter(function (k) { return D.class.guides[k]; }).sort(function (a, b) { return D.tours[a].order - D.tours[b].order; }); };
  // The gentler version keeps the lesson's question and leaves out records that mention the hardest topics. It is offered only where two or more records are left.
  var HARD = [0, 1, 2, 5];
  function gentle(k) { var all = coreOf(k), out = all.filter(function (e) { return !HARD.some(function (i) { return MENTIONS[i][0].test(wordsOf(e)); }); }); return out.length > 1 && out.length < all.length ? out : []; }
  var coreOf = function (k) { return D.class.guides[k].core.map(function (id) { return byId[id]; }).filter(Boolean); };

  /* ---------- Assignment builder ---------- */
  var ASK = [
    'Which source in these records do you trust most? Who made it, when, and why?',
    'What did officials say at the time? What do the records show?',
    'Where do the sources disagree? Which side has the stronger evidence, and why?',
    'Whose voices are missing from these records? Where could you look for them?',
    'What changed afterward, and what did not?',
    'Answer the question your teacher gave you in one paragraph. Use two pieces of evidence and cite them.'
  ];
  function draft() { return clean(R.read(KEY.draft, {})) || clean({}); }
  function put(a) { keep(KEY.draft, a); }
  function fromLesson(k, only) { var g = D.class.guides[k]; put(clean({ t: D.tours[k].title, r: only || g.core, q: [g.question].concat(g.discuss), b: 1 })); go('build'); }
  function ideas(a) {
    var out = [];
    a.r.forEach(function (id) { var e = byId[id], l = D.learning[id]; if (l && l.reflect) out.push([e.title, l.reflect]); disputes(e).forEach(function (q) { out.push([e.title, 'Read “What is disputed.” ' + q + ' Give the evidence on each side.']); }); });
    ASK.forEach(function (q) { out.push([tr('Any record', 'Cualquier registro'), q]); });
    return out.filter(function (x) { return a.q.indexOf(x[1]) < 0; });
  }
  function buildView() {
    T.plain(tr('Make an assignment', 'Crear una tarea'), tr('Choose records and questions, then share one link or print it. Students need no account.', 'Elija registros y preguntas y comparta un enlace o imprímalo. El alumnado no necesita cuenta.'));
    var a = draft();
    root.innerHTML = T.bar('build') + '<div class="build-grid"><div class="build-steps">' +
      '<div id="b-kept"></div><section class="panel build-top"><label>' + tr('Title', 'Título') + '<input id="b-title" maxlength="' + LIMIT.title + '" value="' + esc(a.t) + '"></label><label>' + tr('Due', 'Entrega') + '<input id="b-due" maxlength="60" value="' + esc(a.d) + '" placeholder="' + tr('Friday, or January 15', 'Viernes, o 15 de enero') + '"></label><label class="is-wide">' + tr('Instructions', 'Instrucciones') + '<textarea id="b-note" rows="3" maxlength="' + LIMIT.note + '">' + esc(a.n) + '</textarea></label></section>' +
      '<section class="panel"><h2>' + tr('Case to solve', 'Caso para resolver') + '</h2><label>' + tr('Students judge the documents before they learn the answer.', 'El alumnado juzga los documentos antes de saber la respuesta.') + '<select id="b-case"><option value="">' + tr('No case', 'Sin caso') + '</option>' + Object.keys(D.cases).map(function (id) { return '<option value="' + id + '"' + (a.c === id ? ' selected' : '') + '>' + esc(D.cases[id].title + ' (' + byId[D.cases[id].record].title + ')') + '</option>'; }).join('') + '</select></label></section><section class="panel"><h2>' + tr('Records to read', 'Registros para leer') + '</h2><div id="b-records"></div></section><section class="panel"><h2>' + tr('Questions', 'Preguntas') + '</h2><div id="b-questions"></div></section><section class="panel"><h2>' + tr('Sources to open', 'Fuentes para abrir') + '</h2><div id="b-sources"></div></section>' +
      '<section class="panel"><label class="b-check"><input type="checkbox" id="b-board"' + (a.b ? ' checked' : '') + '><span><b>' + tr('Ask for an evidence board', 'Pedir un tablero de evidencias') + '</b> ' + tr('Students sort evidence for and against their answer before they write.', 'El alumnado ordena evidencias a favor y en contra antes de escribir.') + '</span></label></section></div>' +
      '<aside class="panel build-share" id="b-share"></aside></div>';
    [['b-title', 't'], ['b-due', 'd'], ['b-note', 'n']].forEach(function (x) { $(x[0]).addEventListener('input', function () { var d = draft(); d[x[1]] = this.value; put(d); shareBox(); }); });
    $('b-case').addEventListener('change', function () { var d = draft(); d.c = this.value; put(d); shareBox(); });
    $('b-board').addEventListener('change', function () { var d = draft(); d.b = this.checked ? 1 : 0; put(d); shareBox(); });
    buildParts();
  }
  function buildParts() {
    var a = draft(); keptBox();
    $('b-records').innerHTML = '<ul class="work-list">' + a.r.map(function (id, i) { var e = byId[id], m = mentions(e); return '<li><div><b>' + recordLink(e) + '</b><span class="small">' + facts(e) + '<br>' + minutes(e) + ' min · ' + grade([e]) + (m.length ? ' · ' + tr('Mentions ', 'Menciona ') + esc(m.join(', ')) : '') + '</span></div>' + (i ? '<button type="button" class="room-link" data-room="b-up-record" data-id="' + esc(id) + '">' + tr('Up', 'Subir') + '<span class="oa-sr"> ' + esc(e.title) + '</span></button>' : '') + '<button type="button" class="room-link" data-room="b-drop-record" data-id="' + esc(id) + '">' + tr('Remove', 'Quitar') + '<span class="oa-sr"> ' + esc(e.title) + '</span></button></li>'; }).join('') + '</ul>' +
      (a.r.length > 1 ? '<label class="b-choose">' + tr('Students read', 'El alumnado lee') + '<select id="b-choose"><option value="0">' + tr('all of them', 'todos') + '</option>' + a.r.slice(1).map(function (x, i) { return '<option value="' + (i + 1) + '"' + (a.k === i + 1 ? ' selected' : '') + '>' + tr('any ', 'cualquiera: ') + (i + 1) + '</option>'; }).join('') + '</select></label><p class="small">' + tr('A choice lets a student skip a record that is too hard to read about, without saying why.', 'Poder elegir permite evitar un tema demasiado duro sin dar explicaciones.') + '</p>' : '') +
      (a.r.length < LIMIT.records ? '<label class="room-search">' + tr('Add a record', 'Añadir un registro') + '<input type="search" id="b-find" placeholder="' + tr('Search by event, country or year', 'Buscar por hecho, país o año') + '"></label><div id="b-hits"></div>' : '<p class="small">' + tr('Twelve records is the most one assignment can hold.', 'Una tarea admite hasta doce registros.') + '</p>');
    if ($('b-choose')) $('b-choose').addEventListener('change', function () { var d = draft(); d.k = +this.value; put(d); shareBox(); });
    var saved = R.ids('record').filter(function (id) { return byId[id] && a.r.indexOf(id) < 0; }).slice(0, 6).map(function (id) { return byId[id]; });
    var hits = function (q) { $('b-hits').innerHTML = (q ? find(q, 8).filter(function (e) { return a.r.indexOf(e.id) < 0; }).slice(0, 6) : saved).map(function (e) { return '<button type="button" class="find-row" data-room="b-add-record" data-id="' + esc(e.id) + '"><b>' + esc(e.title) + '</b><span>' + facts(e) + '</span></button>'; }).join('') || (q ? '<p class="small">' + tr('No other record matches.', 'Ningún otro registro coincide.') + '</p>' : ''); };
    if ($('b-find')) { hits(''); $('b-find').addEventListener('input', function () { hits(this.value.trim()); }); }
    $('b-questions').innerHTML = '<ol class="b-qs">' + a.q.map(function (q, i) { return '<li><textarea rows="2" data-bq="' + i + '" maxlength="' + LIMIT.line + '" aria-label="' + tr('Question', 'Pregunta') + ' ' + (i + 1) + '">' + esc(q) + '</textarea>' + (i ? '<button type="button" class="room-link" data-room="b-up-q" data-id="' + i + '">' + tr('Up', 'Subir') + '</button> ' : '') + '<button type="button" class="room-link" data-room="b-drop-q" data-id="' + i + '">' + tr('Remove', 'Quitar') + '</button></li>'; }).join('') + '</ol>' +
      '<form id="b-own" class="paste-link"><label>' + tr('Write your own question', 'Escriba su propia pregunta') + '<input id="b-own-q" maxlength="' + LIMIT.line + '"></label><button class="btn">' + tr('Add', 'Añadir') + '</button></form><details class="b-ideas"' + (a.q.length ? '' : ' open') + '><summary>' + tr('Suggested questions', 'Preguntas sugeridas') + '</summary>' + ideas(a).map(function (x) { return '<button type="button" class="find-row" data-room="b-add-q" data-id="' + esc(x[1]) + '"><b>' + esc(x[1]) + '</b><span>' + esc(x[0]) + '</span></button>'; }).join('') + '</details>';
    $('b-own').addEventListener('submit', function (ev) { ev.preventDefault(); change(function (d) { d.q.push($('b-own-q').value); }); $('b-own-q').focus(); });
    root.querySelectorAll('[data-bq]').forEach(function (t) { t.addEventListener('input', function () { var d = draft(); d.q = typed(); put(clean(d)); shareBox(); }); });
    $('b-sources').innerHTML = a.r.map(function (id) { var e = byId[id]; return '<details><summary>' + esc(e.title) + ' <small>' + a.s.filter(function (k) { return k.split(':')[0] === id; }).length + ' / ' + list(e.sources).length + '</small></summary>' + list(e.sources).map(function (s) { var k = id + ':' + s.id; return '<label class="b-check"><input type="checkbox" data-bs="' + esc(k) + '"' + (a.s.indexOf(k) >= 0 ? ' checked' : '') + '><span><b>' + esc(s.title) + '</b> ' + (s.tier === 1 ? tr('Primary record', 'Registro primario') : esc(s.publisher || '')) + ' · <a href="' + esc(R.safeURL(s.url)) + '" target="_blank" rel="noopener noreferrer">' + tr('Check it first ↗', 'Revíselo antes ↗') + '</a></span></label>'; }).join('') + '</details>'; }).join('') || '<p class="small">' + tr('Add a record to see its sources.', 'Añada un registro para ver sus fuentes.') + '</p>';
    root.querySelectorAll('[data-bs]').forEach(function (c) { c.addEventListener('change', function () { var d = draft(); d.s = d.s.filter(function (k) { return k !== c.dataset.bs; }).concat(c.checked ? c.dataset.bs : []); put(clean(d)); var m = c.closest('details').querySelector('summary small'), id = c.dataset.bs.split(':')[0]; m.textContent = draft().s.filter(function (k) { return k.split(':')[0] === id; }).length + ' / ' + list(byId[id].sources).length; shareBox(); }); });
    shareBox();
  }
  var typed = function () { return [].map.call(root.querySelectorAll('[data-bq]'), function (t) { return t.value; }); };
  // Assignments a teacher keeps for another class or another year. They stay in this browser.
  function keptBox() {
    var m = map(KEY.kept), ids = Object.keys(m).sort(function (a, b) { return m[b].at - m[a].at; }), el = $('b-kept');
    el.innerHTML = ids.length ? '<details class="panel kept"><summary>' + tr('My saved assignments', 'Mis tareas guardadas') + ' (' + ids.length + ')</summary><ul class="work-list">' + ids.map(function (id) { var a = m[id].a; return '<li><div><b>' + esc(a.t || tr('Untitled', 'Sin título')) + '</b><span class="small">' + a.r.length + ' ' + tr('records', 'registros') + ' · ' + a.q.length + ' ' + tr('questions', 'preguntas') + '</span></div><button type="button" class="room-link" data-room="kept-open" data-id="' + esc(id) + '">' + tr('Open a copy', 'Abrir una copia') + '</button><button type="button" class="room-link" data-room="kept-drop" data-id="' + esc(id) + '">' + tr('Delete', 'Eliminar') + '</button></li>'; }).join('') + '</ul></details>' : '';
  }
  function change(fn) { var d = draft(); fn(d); put(clean(d)); buildParts(); }
  function shareBox() {
    var a = draft(), el = $('b-share'), ready = a.r.length || a.q.length || a.c, time = a.r.map(function (id) { return minutes(byId[id]); }).sort(function (x, y) { return x - y; }), read = (a.k ? time.slice(0, a.k) : time).reduce(function (x, y) { return x + y; }, 0), all = mentionsOf(a.r.map(function (id) { return byId[id]; })), warn = a.r.filter(function (id) { return byId[id].content_warning; }).length, review = a.r.filter(function (id) { return byId[id].status !== 'published'; }).length;
    el.innerHTML = '<h2>' + tr('Share it', 'Compártala') + '</h2><p>' + a.r.length + ' ' + (a.r.length === 1 ? tr('record', 'registro') : tr('records', 'registros')) + ' · ' + a.q.length + ' ' + (a.q.length === 1 ? tr('question', 'pregunta') : tr('questions', 'preguntas')) + ' · ' + a.s.length + ' ' + (a.s.length === 1 ? tr('source', 'fuente') : tr('sources', 'fuentes')) + '</p>' +
      '<p>' + (a.k ? tr('Reading: at least ', 'Lectura: al menos ') : tr('Reading: about ', 'Lectura: unos ')) + read + ' ' + (read === 1 ? tr('minute', 'minuto') : tr('minutes', 'minutos')) + (a.c ? '. ' + tr('The case adds about one class.', 'El caso añade una clase.') : '') + '</p>' + (warn ? '<p class="room-notice">' + tr('Records that describe killing or abuse: ', 'Registros que describen muertes o abusos: ') + warn + '. ' + (all.length ? tr('They mention ', 'Mencionan ') + esc(all.join(', ')) + '. ' : '') + tr('Read them first and tell students what is coming.', 'Léalos antes y avise al alumnado.') + '</p>' : '') + (review ? '<p class="room-notice">' + tr('Records still under review: ', 'Registros aún en revisión: ') + review + '. ' + tr('Facts in them may change.', 'Sus datos pueden cambiar.') + '</p>' : '') +
      (ready ? '<div class="share-go"><button type="button" class="btn primary" data-room="copy-link">' + tr('Copy student link', 'Copiar enlace para estudiantes') + '</button><a class="btn" href="' + esc(linkOf(a)) + '" target="_blank" rel="noopener">' + tr('See it as a student', 'Verla como estudiante') + '</a><a class="btn" href="teachers.html#print/assignment">' + tr('Print it', 'Imprimirla') + '</a><button type="button" class="btn" data-room="qr">' + tr('Show a code to scan', 'Mostrar código QR') + '</button><button type="button" class="btn" data-room="keep">' + tr('Save for later', 'Guardar para después') + '</button></div><div id="b-qr"></div><p class="small">' + tr('The whole assignment is inside the link. If you change something, send the new link. Do not put student names in it.', 'La tarea completa va dentro del enlace. Si cambia algo, envíe el enlace nuevo. No incluya nombres de estudiantes.') + '</p>' : '<p class="small">' + tr('Add a record or a question to get a link.', 'Añada un registro o una pregunta para obtener el enlace.') + '</p>') +
      '<button type="button" class="room-link" data-room="b-reset">' + tr('Start over', 'Empezar de nuevo') + '</button>';
  }
  var qrLib;
  function qr(text) {
    qrLib = qrLib || new Promise(function (ok, no) { var s = document.createElement('script'); s.src = 'assets/vendor/qrcode-generator/qrcode.js'; s.onload = function () { ok(window.qrcode); }; s.onerror = no; document.head.appendChild(s); });
    return qrLib.then(function (make) { var c = make(0, 'L'); c.addData(text); c.make(); return c.createSvgTag({ cellSize: 4, margin: 16, scalable: true }); });
  }

  /* ---------- Handouts: one white page, shown on screen as it will print ---------- */
  var lines = function (n) { return '<div class="lines" aria-hidden="true">' + new Array(n + 1).join('<i></i>') + '</div>'; };
  var nameRow = '<div class="p-name"><span>Name</span><span>Date</span></div>';
  var pageUrl = function (path) { return C.siteUrl(path).replace(/^https?:\/\//, ''); };
  function works(cards, style) {
    var seen = {}, out = [];
    var add = function (k, x) { if (!seen[k]) { seen[k] = 1; out.push(C.format(x, style)); } };
    cards.forEach(function (c) {
      var e = byId[c.record]; if (!e) return;
      if (c.kind !== 'own') add(e.id, { title: e.title, url: C.siteUrl('events/' + e.id + '.html'), date: changed(e) });
      list(c.sources).forEach(function (id) { var s = src(e, id); if (s) add(s.url || e.id + id, { kind: 'source', title: s.title, by: s.publisher, url: R.safeURL(s.url) }); });
    });
    return out.sort(function (a, b) { return C.plain(a).replace(/^[“‘"]/, '').localeCompare(C.plain(b).replace(/^[“‘"]/, '')); });
  }
  function changed(e) { return list(e.changelog).map(function (c) { return c.date || ''; }).sort().pop() || ''; }
  function outline(b, style) {
    var items = function (col) { return b.cards.filter(function (c) { return c.col === col; }).map(function (c) { var e = byId[c.record], s = list(c.sources).map(function (id) { return src(e, id); }).filter(Boolean);
      return '<li><p>' + (c.kind === 'record' || c.kind === 'note' ? esc(c.text) : '“' + esc(c.text) + '”') + (e ? ' <small>(' + esc([c.who, e.title, s[0] && s[0].publisher].filter(Boolean).join('; ')) + ')</small>' : ' <small>(my own note)</small>') + '</p>' + (c.why ? '<p><b>Why it matters:</b> ' + esc(c.why) + '</p>' : '') + '</li>'; }).join(''); };
    var sec = function (h, col, none) { var x = items(col); return '<h2>' + h + '</h2>' + (x ? '<ol>' + x + '</ol>' : '<p class="p-todo">' + none + '</p>'); }, cites = works(b.cards, style);
    return '<h1>' + esc(b.question || 'My outline') + '</h1><h2>Claim</h2><p>' + (esc(b.claim) || '<span class="p-todo">Write your answer to the question here.</span>') + '</p>' + sec('Background', 'context', 'No background yet.') + sec('Evidence that supports the claim', 'for', 'No supporting evidence yet.') + sec('Evidence that challenges the claim', 'against', 'None yet. What would someone who disagrees point to?') +
      '<h2>Conclusion</h2><p class="p-todo">What does the evidence add up to, and what is still unknown?</p><h2>' + (style === 'mla' ? 'Works Cited' : style === 'apa' ? 'References' : 'Bibliography') + '</h2>' + (cites.length ? cites.map(function (c) { return '<p class="p-cite">' + c + '</p>'; }).join('') : '<p class="p-todo">Your sources will be listed here.</p>') +
      '<p class="p-foot">Before you hand this in: open each source, check the quote, and add the author and date if the source gives them. Our Atrocities lists a publisher for every source, but not always its author or date.</p>';
  }
  function workPaper(w, a, style) {
    var b = w.board && boards()[w.board];
    return '<div class="p-name"><span>Name: ' + esc(w.name || '') + '</span><span>Date: ' + esc(new Date().toLocaleDateString('en-US')) + '</span></div><h1>' + esc(a.t || 'Assignment') + '</h1>' + a.q.map(function (q, i) { return '<h2>' + (i + 1) + '. ' + esc(q) + '</h2><p>' + (esc((w.answers || {})[i] || '').replace(/\n/g, '<br>') || '<span class="p-todo">Not answered</span>') + '</p>'; }).join('') + (a.c && K.stage(a.c) ? '<hr>' + K.report(a.c, true) : '') + (b && b.cards.length ? '<hr>' + outline(b, style) : '');
  }
  function assignmentPaper(a, code) {
    return nameRow + '<h1>' + esc(a.t || 'Assignment') + '</h1>' + (a.d ? '<p><b>Due:</b> ' + esc(a.d) + '</p>' : '') + (a.n ? '<p>' + esc(a.n).replace(/\n/g, '<br>') + '</p>' : '') + (code ? '<figure class="p-qr">' + code + '<figcaption>Scan to open this assignment</figcaption></figure>' : '') +
      (a.c ? '<h2>Solve the case</h2><p>' + esc(D.cases[a.c].title) + ': ' + esc(D.cases[a.c].question) + '<br><small>' + esc(pageUrl('workspace.html#cases/' + a.c)) + '</small></p>' : '') + (a.r.length ? '<h2>Read' + (a.k && a.k < a.r.length ? ': choose any ' + a.k : '') + '</h2><ul>' + a.r.map(function (id) { return '<li><b>' + esc(byId[id].title) + '</b><br><small>' + esc(pageUrl('events/' + id + '.html')) + '</small></li>'; }).join('') + '</ul>' : '') +
      (a.s.length ? '<h2>Open these sources</h2><ul>' + a.s.map(function (k) { var p = k.split(':'), s = src(byId[p[0]], p[1]); return '<li>' + esc(s.title) + ', ' + esc(s.publisher || '') + '<br><small>' + esc(R.safeURL(s.url)) + '</small></li>'; }).join('') + '</ul>' : '') +
      (a.q.length ? '<h2>Answer</h2>' + a.q.map(function (q, i) { return '<div class="p-q"><p><b>' + (i + 1) + '.</b> ' + esc(q) + '</p>' + lines(4) + '</div>'; }).join('') : '');
  }
  // Standards for a lesson plan: the published wording, where students practice it, and what to look for. The wording is copied exactly; the rest is ours.
  var band = function () { return R.read('oa-grade-band', '11') === '9' ? '9' : '11'; };
  var code = function (c, b) { return b === '9' ? c.replace('.11-12.', '.9-10.') : c; };
  var has9 = function (c) { return c.indexOf('D2') === 0 || !!D.class.standards[c].g9; };
  // Three families, each with its own mark, so a teacher can find reading or writing at a glance. The mark is never the only sign: the name is beside it.
  var FAMILY = [['c3', /^D2/, 'History and civics', 'C3 Framework, grades 9 to 12'], ['rh', /^RH/, 'Reading', ''], ['wh', /^WHST/, 'Writing', '']];
  var family = function (c) { return FAMILY.find(function (f) { return f[1].test(c); }); };
  var inFamilies = function (codes, fn) { return FAMILY.map(function (f) { var own = codes.filter(function (c) { return f[1].test(c); }); return own.length ? fn(f, own) : ''; }).join(''); };
  var shownIn = function (codes) { return codes.filter(function (c) { return band() !== '9' || has9(c); }); };
  // Which steps of a lesson plan practice a standard, read from its own "Day 1, Read; final task" line.
  function lessonSteps(g) {
    var steps = g.plan.map(function (p) { return { day: p[0], name: p[1], min: p[2] }; }), text = Object.keys(g.standards).map(function (c) { return g.standards[c]; }).join(' ');
    if (/discussion question/i.test(text)) steps.push({ day: 'Any time', name: 'Discussion questions', talk: 1 });
    if (/final task/i.test(text)) steps.push({ day: 'After', name: 'Final task', task: 1 });
    return { steps: steps, on: function (c, s) { return g.standards[c].split('; ').some(function (w) { var m = /^(Day \d), (.+)$/.exec(w); return m ? m[1] === s.day && m[2].split(' and ').indexOf(s.name) >= 0 : s.talk ? /discussion question/i.test(w) : s.task ? /final task/i.test(w) : false; }); } };
  }
  function skillMap(map, plan) {
    var S = D.class.standards, b = band(), days = [], codes = shownIn(Object.keys(map));
    plan.steps.forEach(function (s) { var d = days[days.length - 1]; if (d && d[0] === (s.day || '')) d[1]++; else days.push([s.day || '', 1]); });
    return '<h2>Where each skill is practiced</h2><table class="p-map"><thead>' + (days.length > 1 ? '<tr class="p-map-days"><td></td>' + days.map(function (d) { return '<th scope="colgroup" colspan="' + d[1] + '">' + esc(d[0]) + '</th>'; }).join('') + '</tr>' : '') + '<tr><th scope="col">Skill</th>' + plan.steps.map(function (s) { return '<th scope="col">' + esc(s.name) + (s.min ? '<small>' + s.min + ' min</small>' : '') + '</th>'; }).join('') + '</tr></thead><tbody>' +
      codes.map(function (c) { return '<tr class="is-' + family(c)[0] + '"><th scope="row">' + esc(S[c].plain) + '<small>' + esc(code(c, b)) + '</small></th>' + plan.steps.map(function (s, i) { return plan.on(c, s, i) ? '<td class="is-on">●</td>' : '<td></td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>';
  }
  function standardsTable(map, plan) {
    var S = D.class.standards, L = D.class.standardsLinks, b = band(), grades = 'Common Core, grades ' + (b === '9' ? '9 and 10' : '11 and 12');
    var row = function (c) { var s = S[c], rh = c.indexOf('D2') !== 0; return '<tr class="is-' + family(c)[0] + '"><td><b>' + esc(code(c, b)) + '</b></td><td data-label="What it says"><b>' + esc(s.plain) + '</b><br>' + esc(rh && b === '9' ? s.g9 : s.text) + '</td><td data-label="Where students do it">' + esc(map[c]) + '</td><td data-label="What to look for">' + esc(b === '9' && s.look9 || s.look) + '</td></tr>'; };
    return skillMap(map, plan) + '<h2>Standards, ready for a lesson plan</h2><table class="p-standards"><thead><tr><th>Code</th><th>What it says</th><th>Where students do it</th><th>What to look for</th></tr></thead><tbody>' + inFamilies(shownIn(Object.keys(map)), function (f, codes) { return '<tr class="p-family is-' + f[0] + '"><th scope="rowgroup" colspan="4">' + f[2] + ' <small>' + (f[3] || grades) + '</small></th></tr>' + codes.map(row).join(''); }) + '</tbody></table>' +
      '<p class="p-foot">The bold line in “What it says” is our short version. Below it is the published wording, from the <a href="' + esc(L.C3) + '">C3 Framework</a> and the Common Core pages for <a href="' + esc(b === '9' ? L.RH9 : L.RH) + '">reading</a> and <a href="' + esc(b === '9' ? L.WHST9 : L.WHST) + '">writing</a>. We made the matches, and neither publisher has reviewed them. If your state has its own standards, search its list for the same skill. Common Core State Standards © Copyright 2010 National Governors Association Center for Best Practices and Council of Chief State School Officers. All rights reserved.</p>';
  }
  var casePlan = function () { return { steps: D.class.caseSteps.map(function (n) { return { name: n }; }), on: function (c, s, i) { return D.class.caseAt[c].indexOf(i) >= 0; } }; };
  var numbers = function (xs) { return '<ul class="p-facts">' + xs.map(function (x) { return '<li><b>' + x[0] + '</b> ' + x[1] + '</li>'; }).join('') + '</ul>'; };
  // Every lesson and the investigator cases against every standard, for planning a unit.
  function chartData() { return lessonKeys().map(function (k) { return [D.tours[k].title.split(':')[0], D.class.guides[k].standards, k]; }).concat([['Be the investigator', D.class.caseStandards, 'cases']]); }
  function chartPaper() {
    var S = D.class.standards, b = band(), all = chartData();
    return '<p class="p-kicker">For planning a unit</p><h1>Standards chart</h1><p>Which lessons practice which skill. Choose a lesson’s name to see where in the lesson it happens and what to look for.</p><table class="p-map p-chart"><thead><tr><th scope="col">Skill</th>' + all.map(function (x) { return '<th scope="col"><a href="teachers.html#print/standards/' + x[2] + '">' + esc(x[0]) + '</a></th>'; }).join('') + '</tr></thead><tbody>' +
      inFamilies(shownIn(Object.keys(S)), function (f, codes) { return '<tr class="p-family is-' + f[0] + '"><th scope="rowgroup" colspan="' + (all.length + 1) + '">' + f[2] + '</th></tr>' + codes.map(function (c) { return '<tr class="is-' + f[0] + '"><th scope="row">' + esc(S[c].plain) + '<small>' + esc(code(c, b)) + '</small></th>' + all.map(function (x) { return x[1][c] ? '<td class="is-on">●</td>' : '<td></td>'; }).join('') + '</tr>'; }).join(''); }) + '</tbody></table>';
  }
  // A day of 45 minutes, drawn to scale.
  function dayBars(g) { var days = {}; g.plan.forEach(function (p) { (days[p[0]] = days[p[0]] || []).push(p); }); return '<div class="p-days" aria-hidden="true">' + Object.keys(days).map(function (d) { return '<div><b>' + esc(d) + '</b>' + days[d].map(function (p) { return '<span style="flex:' + p[2] + '">' + esc(p[1]) + '<small>' + p[2] + ' min</small></span>'; }).join('') + '</div>'; }).join('') + '</div>'; }
  function guidePaper(k) {
    var t = D.tours[k], g = D.class.guides[k], seen = '';
    return '<p class="p-kicker">Teacher guide · High school · ' + g.periods + ' class periods of 45 minutes</p><h1>' + esc(t.title) + '</h1><p class="p-big">' + esc(g.question) + '</p>' + numbers([[g.periods, 'class periods'], [g.core.length, 'core records'], [shownIn(Object.keys(g.standards)).length, 'standards'], [grade(coreOf(k)), 'reading level']]) +
      '<div class="p-two"><section><h2>Students will</h2><ul>' + g.aims.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></section><section><h2>Content note</h2><p>' + esc(g.content) + '</p></section></div>' +
      '<h2>Core records</h2><ul>' + g.core.map(function (id) { var e = byId[id]; return '<li><b>' + recordLink(e) + '</b>, ' + esc((e.date || {}).display || '') + ' <span class="p-screen">(<a href="teachers.html#print/packet/' + id + '">reading copy</a>)</span></li>'; }).join('') + '</ul><h2>What is in each record</h2><table><thead><tr><th>Record</th><th>Its words mention</th><th>Photos</th><th>Reading level</th><th>Time</th></tr></thead><tbody>' + coreOf(k).map(function (e) { return '<tr><td style="white-space:normal">' + esc(e.title) + '</td><td>' + esc(mentions(e).join(', ') || 'none of the topics we check for') + '</td><td>' + photos(e) + '</td><td>' + grade([e]) + '</td><td>' + minutes(e) + ' min</td></tr>'; }).join('') + '</tbody></table><p class="p-foot">We found these by searching the record’s words for sexual violence, torture, suicide, children, starvation and graphic injuries. Most records also describe killing. The <a href="teachers.html#print/preview/' + k + '">hardest parts</a> page lists each photo and passage. Reading level comes from sentence and word length, so treat it as a guide.</p><p>The interactive lesson has ' + t.steps.length + ' stops. These ' + g.core.length + ' are enough for the plan below.</p>' +
      '<h2>Lesson plan</h2>' + dayBars(g) + '<table><thead><tr><th>When</th><th>Step</th><th>What happens</th></tr></thead><tbody>' + g.plan.map(function (p) { var d = p[0] === seen ? '' : p[0]; seen = p[0]; return '<tr' + (d ? ' class="is-day"' : '') + '><td>' + esc(d) + '</td><td><b>' + esc(p[1]) + '</b><br>' + p[2] + ' min</td><td>' + esc(p[3]) + '</td></tr>'; }).join('') + '</tbody></table>' +
      '<h2>Discussion questions</h2><ol>' + g.discuss.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol><h2>Final task</h2><p>' + esc(g.assess) + '</p><h2>Marking the final task</h2><table class="p-rubric"><thead><tr><th></th><th>Strong</th><th>Getting there</th><th>Not yet</th></tr></thead><tbody>' +
        [['Claim', 'Answers the question clearly and can be argued', 'Answers part of the question', 'Restates the question or gives only an opinion'], ['Evidence', 'Accurate, specific and from more than one source', 'Accurate but general, or from one source', 'Missing or not accurate'], ['Reasoning', 'Explains how each piece of evidence supports the claim', 'Explains some of it', 'Lists facts without linking them'], ['Doubt', 'Names what is disputed or unknown and deals with it fairly', 'Mentions another view', 'Leaves it out'], ['Citation', 'Every fact and quote can be traced', 'Most can', 'Few or none can']].map(function (r) { return '<tr>' + r.map(function (c, i) { return i ? '<td>' + c + '</td>' : '<th scope="row">' + c + '</th>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>' +
      '<h2>Go further</h2><p>' + esc(g.extend) + '</p>' + standardsTable(g.standards, lessonSteps(g)) +
      '<h2>' + esc(D.class.care.title) + '</h2><ul>' + D.class.care.points.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
  }
  // What a teacher should see before a class does: every photo described, and the sentences that name the hardest topics, word for word.
  function previewPaper(k) {
    var t = D.tours[k], g = gentle(k);
    return '<p class="p-kicker">For the teacher only</p><h1>The hardest parts of this lesson</h1><p class="p-big">' + esc(t.title) + '</p><p>Read this before you assign the lesson. It lists the photos in each core record and the sentences that mention sexual violence, torture, suicide, starvation, graphic injuries or children. It is found by searching for words, so it can miss things.</p>' +
      (g.length ? '<p class="p-note"><b>A gentler version is possible.</b> It keeps the question and uses only ' + g.map(function (e) { return esc(e.title); }).join('; ') + '. Choose “Make a gentler version” on the lesson’s page.</p>' : '<p class="p-note"><b>There is no gentler version of this lesson.</b> Too few of its records avoid these topics. An investigator case may suit your class better.</p>') +
      coreOf(k).map(function (e) {
        var s = e.sections || {}, rows = [];
        [s.what_happened, s.who_was_affected, s.what_the_records_show].concat(list(e.accountability && e.accountability.warnings).map(function (x) { return x.text; }), list(((e.accountability || {}).carried || {}).steps).map(function (x) { return x.text; }), list(((e.accountability || {}).failed || {}).steps).map(function (x) { return x.did; })).forEach(function (x) { sentences(x || '').forEach(function (y) { var m = MENTIONS.filter(function (z) { return z[0].test(y); }).map(function (z) { return z[1]; }); if (m.length) rows.push([m.join(', '), bare(y)]); }); });
        var pics = list(D.media[e.id]);
        return '<h2>' + recordLink(e) + '</h2>' + (pics.length ? '<p><b>Photos:</b></p><ul>' + pics.map(function (x) { return '<li>' + esc(x.caption || x.alt || '') + '</li>'; }).join('') + '</ul>' : '<p><b>Photos:</b> none</p>') + (rows.length ? '<table><thead><tr><th>Mentions</th><th>The sentence in the record</th></tr></thead><tbody>' + rows.map(function (x) { return '<tr><td style="white-space:normal">' + esc(x[0]) + '</td><td>' + esc(x[1]) + '</td></tr>'; }).join('') + '</tbody></table>' : '<p>None of the sentences we search mention these topics.</p>');
      }).join('');
  }
  // A letter for families. The teacher fills in the rest by hand; nothing is typed into the site or sent anywhere.
  function homePaper(id) {
    var c = K.has(id) && D.cases[id], g = c ? null : D.class.guides[id], title = c ? c.title : D.tours[id].title, recs = c ? [byId[c.record]] : coreOf(id), m = mentionsOf(recs);
    return '<p>' + tr('Date', 'Fecha') + ': ______________________</p><h1>' + tr('What we are studying next', 'Lo que vamos a estudiar') + '</h1><p>' + tr('Dear families,', 'Estimadas familias:') + '</p><p>' + tr('Our class is about to study ', 'Nuestra clase va a estudiar ') + '<b>' + esc(title) + '</b>. ' + tr('Students will work on this question: ', 'El alumnado trabajará esta pregunta: ') + '<b>' + esc(c ? c.question : g.question) + '</b></p>' +
      '<p>' + tr('We will read documents and records about real events, and learn how to tell which sources to trust. The records are:', 'Leeremos documentos y registros sobre hechos reales y aprenderemos a decidir en qué fuentes confiar. Los registros son:') + '</p><ul>' + recs.map(function (e) { return '<li>' + esc(e.title) + '<br><small>' + esc(pageUrl('events/' + e.id + '.html')) + '</small></li>'; }).join('') + '</ul>' +
      '<p>' + tr('This is hard history. ', 'Es una historia dura. ') + (c ? tr('The documents we read in class cover this: ', 'Los documentos que leeremos en clase tratan esto: ') + esc(c.content) + '. ' : '') + (m.length ? tr('The full records also mention ', 'Los registros completos también mencionan ') + esc(m.join(', ')) + '. ' : '') + tr('Students may step out or ask for a different reading at any time, and do not have to say why.', 'El alumnado puede salir o pedir otra lectura en cualquier momento, sin explicar por qué.') + '</p>' +
      '<p>' + tr('You can read every record yourself at the addresses above.', 'Puede leer todos los registros en las direcciones de arriba.') + '</p><p>' + tr('If this subject touches your family, or if you would like another reading for your student, please tell me before', 'Si este tema toca a su familia, o si prefiere otra lectura para su estudiante, avíseme antes del') + ' ______________________.</p><p>' + tr('Thank you,', 'Gracias,') + '</p>' + lines(1) + '<p>' + tr('Teacher', 'Docente') + '</p>';
  }
  var lessonStandards = function (id) { return '<p class="p-kicker">For your lesson plan</p><h1>Standards: ' + esc(D.tours[id].title) + '</h1><p class="p-big">' + esc(D.class.guides[id].question) + '</p><h2>Students will</h2><ul>' + D.class.guides[id].aims.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' + standardsTable(D.class.guides[id].standards, lessonSteps(D.class.guides[id])); };
  function quizPaper(k) {
    var t = D.tours[k], qs = t.steps.map(function (s) { var e = byId[s.event]; return { title: e ? e.title : s.title, q: s.quiz || ((D.learning[s.event] || {}).question) }; }).filter(function (x) { return x.q; }), L = 'ABCDEF';
    return nameRow + '<h1>' + esc(t.title) + '</h1><p class="p-kicker">Quiz</p>' + qs.map(function (x, i) { return '<div class="p-q"><p><b>' + (i + 1) + '. ' + esc(x.title) + '.</b> ' + esc(x.q.prompt) + '</p><ul class="p-opts">' + x.q.options.map(function (o, n) { return '<li>' + L[n] + '. ' + esc(o) + '</li>'; }).join('') + '</ul></div>'; }).join('') +
      '<section class="p-break"><p class="p-kicker">For the teacher</p><h1>Answer key</h1><ol>' + qs.map(function (x) { return '<li><b>' + L[x.q.answer] + '.</b> ' + esc(x.q.options[x.q.answer]) + (x.q.explain ? ' <small>' + esc(x.q.explain) + '</small>' : '') + '</li>'; }).join('') + '</ol></section>';
  }
  function packetPaper(e) {
    var n = {}; list(e.sources).forEach(function (s, i) { n[s.id] = i + 1; });
    var t = function (x) { return esc(x).replace(/\s*\[(s\d+)\]/g, function (m, id) { return n[id] ? '<sup>' + n[id] + '</sup>' : ''; }); }, sup = function (id) { return n[id] ? '<sup>' + n[id] + '</sup>' : ''; }, s = e.sections || {}, l = D.learning[e.id];
    return '<p class="p-kicker">Reading copy</p><h1>' + esc(e.title) + '</h1><p>' + esc((e.date || {}).display || '') + ' · ' + esc((e.location || {}).name || '') + '</p>' + (e.content_warning ? '<p class="p-note"><b>Content note.</b> This account describes killing or abuse in factual detail.</p>' : '') + (e.status === 'published' ? '' : '<p class="p-note"><b>Under review.</b> Facts in this record are still being checked.</p>') +
      '<h2>What happened</h2><p>' + t(s.what_happened) + '</p><h2>Who was affected</h2><p>' + t(s.who_was_affected) + '</p><h2>What the records show</h2><p>' + t(s.what_the_records_show) + '</p>' +
      (list(s.what_those_responsible_said).length ? '<h2>What those responsible said</h2>' + s.what_those_responsible_said.map(function (q) { return '<blockquote>' + (q.quote ? '“' + t(q.quote) + '”' : t(q.summary)) + sup(q.source_id) + '<br><small>' + esc([q.speaker, day(q.date)].filter(Boolean).join(', ')) + '</small></blockquote>'; }).join('') : '') +
      (list(s.what_is_disputed).length ? '<h2>What is disputed</h2>' + s.what_is_disputed.map(function (d) { return typeof d === 'string' ? '<p>' + t(d) + '</p>' : '<p><b>' + esc(d.question || '') + '</b></p><ul>' + list(d.positions).map(function (p) { return '<li>' + t(p.view || p.text || p) + sup(p.source_id) + '</li>'; }).join('') + '</ul>'; }).join('') : '') +
      (l && l.reflect ? '<h2>Think about it</h2><p>' + esc(l.reflect) + '</p>' + lines(5) : '') + '<h2>Sources</h2><ol class="p-src">' + list(e.sources).map(function (x) { return '<li>' + esc(x.title) + ', ' + esc(x.publisher || '') + '. ' + esc(R.safeURL(x.url)) + '</li>'; }).join('') + '</ol><p class="p-foot">This copy leaves out some parts of the full record: ' + esc(pageUrl('events/' + e.id + '.html')) + '</p>';
  }
  function saidPaper(e) {
    var rows = list(e.accountability && e.accountability.said);
    return nameRow + '<h1>They said, the records show</h1><p>' + esc(e.title) + ' · ' + esc(pageUrl('events/' + e.id + '.html')) + '</p><p>Read each statement. Then use the record to find what the evidence shows.</p>' + rows.map(function (x) { return '<div class="p-said"><section><h2>They said</h2><p>' + esc(bare(x.said)) + '</p><small>' + esc([x.who, x.when].filter(Boolean).join(', ')) + '</small></section><section><h2>The records show</h2>' + lines(4) + '</section></div>'; }).join('') +
      '<div class="p-q"><p><b>How do you know?</b> Name the source you used and who made it.</p>' + lines(2) + '</div><div class="p-q"><p><b>Lie, mistake or something else?</b> What evidence would you need to be sure?</p>' + lines(3) + '</div>' +
      '<section class="p-break"><p class="p-kicker">For the teacher</p><h1>What the records show</h1><ol>' + rows.map(function (x) { return '<li>' + esc(bare(x.record)) + ' <small>' + marks(e, x.record).map(function (id) { return esc(src(e, id).title); }).join('; ') + '</small></li>'; }).join('') + '</ol></section>';
  }
  // For a principal or a parent who asks. Every sentence about the site must be true of it: check it against methodology.html before changing it.
  function letterPaper() {
    var li = function (xs) { return '<ul>' + xs.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>'; };
    return '<div class="p-letter"><p>' + tr('Date', 'Fecha') + ': ______________________</p><h1>' + tr('About the history our class is studying', 'Sobre la historia que estudia nuestra clase') + '</h1><p>' + tr('To our principal and families,', 'A la dirección y a las familias:') + '</p><p>' + tr('Our class is studying real events in which governments, armies, companies or groups did serious harm to people. We use Our Atrocities, a free public archive. This letter explains why, and how the archive checks its facts.', 'Nuestra clase estudia hechos reales en los que gobiernos, ejércitos, empresas o grupos causaron graves daños a personas. Usamos Our Atrocities, un archivo público y gratuito. Esta carta explica por qué y cómo comprueba sus datos.') + '</p>' +
      '<h2>' + tr('Why we teach it', 'Por qué lo enseñamos') + '</h2>' + li([tr('Students learn to judge evidence: who made a document, why, and what it leaves out. These are skills in the C3 Framework for social studies and in Common Core.', 'El alumnado aprende a juzgar pruebas: quién hizo un documento, por qué y qué omite. Son destrezas del C3 Framework y de Common Core.'), tr('They see how the truth came out, through courts, reporters, survivors and people who spoke up.', 'Ve cómo salió a la luz la verdad: por tribunales, periodistas, sobrevivientes y personas que hablaron.')]) +
      '<h2>' + tr('How the archive checks its facts', 'Cómo comprueba sus datos el archivo') + '</h2>' + li([tr('Every record lists its sources, so anyone can open them and check.', 'Cada registro incluye sus fuentes para que cualquiera las consulte.'), tr('The same standard applies whichever government or group was responsible.', 'Se aplica la misma norma sin importar qué gobierno o grupo fue responsable.'), tr('A record stays marked “under review” until its facts have been checked against its sources. The main records in every lesson have passed that check.', 'Un registro sigue “en revisión” hasta comprobar sus datos con las fuentes. Los registros principales de cada lección ya pasaron esa revisión.'), tr('Where sources disagree, the record says so.', 'Donde las fuentes discrepan, el registro lo dice.'), tr('Anyone can report a mistake, and corrections are listed in public.', 'Cualquiera puede avisar de un error, y las correcciones son públicas.')]) + '<p>' + tr('The archive is independent. No school board or textbook publisher has reviewed its lessons, so I read the material myself before we use it.', 'El archivo es independiente. Ningún consejo escolar ni editorial ha revisado sus lecciones, así que leo el material antes de usarlo.') + '</p>' +
      '<h2>' + tr('What this means in class', 'Qué significa en clase') + '</h2>' + li([tr('I tell students what is coming. Anyone may step out or ask for another reading without giving a reason.', 'Aviso de lo que viene. Cualquiera puede salir o pedir otra lectura sin dar explicaciones.'), tr('We do not act out these events, and no student is asked to speak for a community.', 'No representamos estos hechos ni pedimos a nadie que hable por una comunidad.'), tr('I grade how students use evidence, not the opinion they reach.', 'Evalúo cómo usan las pruebas, no la opinión a la que llegan.'), tr('Students need no account, and what they write on the site stays on their own device.', 'No se necesita cuenta, y lo que escriben en el sitio se queda en su dispositivo.')]) +
      '<p>' + tr('You can read everything at ', 'Puede leerlo todo en ') + esc(pageUrl('')) + '. ' + tr('Please talk to me if you have a question or a worry.', 'Hable conmigo si tiene una pregunta o una inquietud.') + '</p>' + lines(1) + '<p>' + tr('Teacher, and how to reach me', 'Docente y cómo contactarme') + 'p></div>';
  }
  var SHEETS = {
    letter: letterPaper,
    source: function () { return nameRow + '<h1>Source detective</h1><p>Source: ______________________________________________________________</p>' + [['Who made it?', 'A person, an office, a court, a newspaper?', 3], ['When, compared with the event?', 'On the day, months later, or many years later?', 2], ['Who was it for, and why was it made?', 'To report, to persuade, to defend, to remember?', 3], ['What does it say?', 'Copy one sentence exactly.', 4], ['What can it not tell us?', 'What did the maker not see, or leave out?', 3], ['Does another source agree?', 'Name one that agrees or disagrees, and how.', 4], ['How far do you trust it for your question?', 'Give a reason.', 3]].map(function (x) { return '<div class="p-q"><p><b>' + x[0] + '</b> ' + x[1] + '</p>' + lines(x[2]) + '</div>'; }).join(''); },
    organizer: function () { return nameRow + '<h1>Evidence organizer</h1><div class="p-q"><p><b>My question</b></p>' + lines(2) + '</div><div class="p-q"><p><b>My claim</b></p>' + lines(3) + '</div>' + ['Evidence that supports my claim', 'More evidence that supports my claim', 'Evidence that challenges my claim'].map(function (h) { return '<div class="p-said"><section><h2>' + h + '</h2>' + lines(4) + '<small>Source:</small></section><section><h2>Why it matters</h2>' + lines(4) + '</section></div>'; }).join('') + '<div class="p-q"><p><b>My conclusion, and what is still unknown</b></p>' + lines(5) + '</div>'; }
  };
  function paper(p) {
    var kind = p[0], id = p[1], e = byId[id], html = '', back = '', style = R.read('oa-cite-style', 'mla'), cites = false, w;
    if (!C.styles.some(function (s) { return s[0] === style; })) style = 'mla';
    var own = function (o) { return Object.prototype.hasOwnProperty.call(o, id); };
    if (kind === 'guide' && own(D.class.guides)) html = guidePaper(id);
    else if (kind === 'quiz' && own(D.tours)) html = quizPaper(id);
    else if (kind === 'packet' && e) html = packetPaper(e);
    else if (kind === 'said' && e && list(e.accountability && e.accountability.said).length) html = saidPaper(e);
    else if (Object.prototype.hasOwnProperty.call(SHEETS, kind)) html = SHEETS[kind]();
    else if (kind === 'casefile' && K.has(id)) html = K.file(id);
    else if (kind === 'team' && K.has(id)) html = K.team(id);
    else if (kind === 'standards') { if (id === 'cases') html = '<p class="p-kicker">Be the investigator</p><h1>Standards for every case</h1><p>Each case asks for the same work, so these fit all ' + Object.keys(D.cases).length + '. Use “Copy for a document” to paste them into your lesson plan.</p>' + standardsTable(D.class.caseStandards, casePlan()); else if (own(D.class.guides)) html = lessonStandards(id); else html = chartPaper(); }
    else if (kind === 'home' && (own(D.class.guides) || K.has(id))) html = homePaper(id);
    else if (kind === 'preview' && own(D.class.guides)) html = previewPaper(id);
    else if (kind === 'case' && K.has(id)) { html = K.report(id); back = 'cases/' + id; }
    else if (kind === 'assignment') { html = assignmentPaper(draft()); back = 'build'; }
    else if (kind === 'research' && ctx.paper) { html = ctx.paper(id || '', style); back = 'research'; cites = true; }
    else if (kind === 'project' && ctx.room && ctx.room()) { html = ctx.room().paper(id, style); back = 'project/' + id + '/report'; cites = true; }
    else if (kind === 'outline') { html = outline(current(), style); back = 'board'; cites = true; }
    else if (kind === 'work' && (w = map(KEY.work)[id]) && decode(String(w.code))) { html = workPaper(w, decode(w.code), style); back = 'assignment=' + w.code; cites = !!w.board; }
    else if (TEACH) html = T.paper(kind, id) || '';
    if (!html) { go(TEACH ? 'lessons' : 'research'); return; }
    if (TEACH) T.plain('', '');
    if (!back && TEACH) back = kind === 'opener' ? 'openers' : { guide: 1, quiz: 1, preview: 1, home: 1, standards: 1, support: 1 }[kind] && own(D.class.guides) ? 'lesson/' + id : kind === 'standards' && !id ? 'standards' : id === D.class.start.case ? 'start' : K.has(id) || id === 'cases' ? 'investigate' : 'handouts';
    var title = C.plain((/<h1>(.*?)<\/h1>/.exec(html) || ['', ''])[1]);
    head(title, ''); document.body.classList.add('is-paper');
    root.innerHTML = '<div class="paper-bar"><a class="btn" href="' + (TEACH ? 'teachers' : 'workspace') + '.html#' + back + '">← ' + tr('Back', 'Volver') + '</a><div class="desk-actions">' + (kind === 'standards' || kind === 'guide' ? '<label class="paper-style">' + tr('Grades', 'Grados') + '<select id="paper-band"><option value="9">9, 10</option><option value="11"' + (band() === '11' ? ' selected' : '') + '>11, 12</option></select></label>' : '') + (cites ? '<label class="paper-style">' + tr('Citation style', 'Estilo de cita') + '<select id="paper-style">' + C.styles.map(function (s) { return '<option value="' + s[0] + '"' + (s[0] === style ? ' selected' : '') + '>' + s[1] + '</option>'; }).join('') + '</select></label>' : '') +
      '<button type="button" class="btn" data-room="copy-paper">' + tr('Copy for a document', 'Copiar para un documento') + '</button><button type="button" class="btn primary" data-room="print">' + tr('Print or save as PDF', 'Imprimir o guardar en PDF') + '</button></div></div><article class="paper" lang="' + (kind === 'research' || kind === 'project' ? R.lang() : TEACH ? T.paperLang(kind) : 'en') + '" id="paper">' + html + '<p class="p-site">Our Atrocities · ' + esc(pageUrl('')) + '</p></article>';
    if ($('paper-band')) $('paper-band').addEventListener('change', function () { R.write('oa-grade-band', this.value); paper(p); });
    if ($('paper-style')) $('paper-style').addEventListener('change', function () { R.write('oa-cite-style', this.value); paper(p); });
    // A phone reads a code easily only while the link is short enough.
    if (kind === 'assignment') { var a = draft(), link = linkOf(a); if (link.length < 1300) qr(link).then(function (svg) { if (shown === 'print' && $('paper')) $('paper').querySelector('h1').insertAdjacentHTML('afterend', '<figure class="p-qr">' + svg + '<figcaption>Scan to open this assignment</figcaption></figure>'); }, function () {}); }
  }
  function copied(p) { p.then(function () { say(tr('Copied. Paste it into your document.', 'Copiado. Péguelo en su documento.')); }, function () { say(tr('This browser blocked copying. Use Print instead.', 'Este navegador bloqueó la copia. Use Imprimir.')); }); }
  function forDoc(html) { var d = document.createElement('div'); d.innerHTML = html; d.querySelectorAll('.lines,svg,.p-qr,.p-screen').forEach(function (x) { x.remove(); }); d.querySelectorAll('a[href]').forEach(function (a) { a.href = a.href; a.removeAttribute('target'); }); return d.innerHTML; }

  function undoLine() { $('desk-status').innerHTML = tr('Card removed.', 'Tarjeta quitada.') + ' <button type="button" class="room-link" id="undo">' + tr('Undo', 'Deshacer') + '</button>'; $('undo').addEventListener('click', function () { var all = boards(), x = gone && all[gone.board]; if (!x) return; x.cards.splice(gone.at, 0, gone.card); gone = null; store(x); if (shown === 'board') { columns(); if (picked) finder(); } say(tr('Card restored.', 'Tarjeta recuperada.')); }); }

  /* ---------- Clicks ---------- */
  var sure = '';
  function confirmFirst(b, key, fn) { if (sure === key) { sure = ''; fn(); } else { sure = key; b.textContent = tr('Press again to confirm', 'Pulse otra vez para confirmar'); } }
  function drop(k, id) { var m = map(k); delete m[id]; keep(k, m); }
  var DO = {
    'new-board': function () { newBoard(); picked = ''; boardView(); $('board-question').focus(); },
    'drop-board': function (b) { confirmFirst(b, 'board', function () { drop(KEY.boards, current().id); picked = ''; boardView(); }); },
    'other-record': function () { picked = ''; finder(); $('find-q').focus(); },
    'work-board': function () { var o = openAssignment.now, m = map(KEY.work), w = m[o.id]; if (w.board && boards()[w.board]) show(w.board); else { w.board = newBoard(o.a.q[0] || o.a.t, o.a.r, o.id).id; w.at = Date.now(); keep(KEY.work, m); } picked = ''; go('board'); },
    'copy-work': function (b) { var w = map(KEY.work)[b.dataset.id]; copied(C.copy(forDoc(workPaper(w, decode(w.code), R.read('oa-cite-style', 'mla'))))); },
    'drop-work': function (b) { confirmFirst(b, b.dataset.id, function () { drop(KEY.work, b.dataset.id); assignmentList(); }); },
    'clear': function (b) { confirmFirst(b, 'clear', function () { [KEY.boards, KEY.work, KEY.active, K.key].forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} }); picked = openId = ''; assignmentList(); say(tr('Your school work was cleared from this browser.', 'Su trabajo escolar se borró de este navegador.')); }); },
    'from-lesson': function (b) { var d = draft(); if (d.r.length || d.q.length || d.n || d.c) confirmLesson(b); else fromLesson(b.dataset.id); },
    'b-add-record': function (b) { change(function (d) { d.r.push(b.dataset.id); }); if ($('b-find')) $('b-find').focus(); },
    'b-drop-record': function (b) { change(function (d) { d.r = d.r.filter(function (x) { return x !== b.dataset.id; }); }); },
    'b-add-q': function (b) { change(function (d) { d.q.push(b.dataset.id); }); root.querySelector('.b-ideas').open = true; },
    'b-drop-q': function (b) { change(function (d) { d.q = typed().filter(function (q, i) { return i !== +b.dataset.id; }); }); },
    'b-up-record': function (b) { change(function (d) { var i = d.r.indexOf(b.dataset.id); d.r.splice(i - 1, 0, d.r.splice(i, 1)[0]); }); },
    'b-up-q': function (b) { change(function (d) { var i = +b.dataset.id; d.q = typed(); d.q.splice(i - 1, 0, d.q.splice(i, 1)[0]); }); },
    'keep': function () { var m = map(KEY.kept); m[uid()] = { a: draft(), at: Date.now() }; if (keep(KEY.kept, m)) { keptBox(); say(tr('Saved in this browser. Find it at the top of this page.', 'Guardada en este navegador. Está al principio de esta página.')); } },
    'kept-open': function (b) { var a = map(KEY.kept)[b.dataset.id].a, d = draft(), open = function () { put(clean(a)); buildView(); say(tr('Copy opened. Your saved one is unchanged.', 'Copia abierta. La guardada no cambia.')); }; if (d.r.length || d.q.length || d.c) confirmFirst(b, 'open' + b.dataset.id, open); else open(); if (sure) b.textContent = tr('Replace my draft?', '¿Reemplazar mi borrador?'); },
    'kept-drop': function (b) { confirmFirst(b, 'kept' + b.dataset.id, function () { drop(KEY.kept, b.dataset.id); keptBox(); }); },
    'gentler': function (b) { var d = draft(), make = function () { fromLesson(b.dataset.id, gentle(b.dataset.id).map(function (e) { return e.id; })); say(tr('Gentler version ready. It leaves out the records with the hardest topics.', 'Versión más suave lista. Deja fuera los registros más duros.')); }; if (d.r.length || d.q.length || d.n || d.c) confirmFirst(b, 'gentle' + b.dataset.id, make); else make(); if (sure) b.textContent = tr('Replace my draft?', '¿Reemplazar mi borrador?'); },
    'from-case': function (b) { var c = D.cases[b.dataset.id], d = draft(), make = function () { put(clean({ t: c.title, c: b.dataset.id, q: ['Which document changed your mind, or came closest? Explain why.', 'What document would you still want to find? Who might have it?'] })); go('build'); }; if (d.r.length || d.q.length || d.n || d.c) confirmFirst(b, 'case' + b.dataset.id, make); else make(); if (sure) b.textContent = tr('Replace my draft?', '¿Reemplazar mi borrador?'); },
    'from-unit': function (b) {
      var r = [].map.call(root.querySelectorAll('[data-unit-record]:checked'), function (x) { return x.dataset.unitRecord; }), d = draft(), u = T.unit(b.dataset.id);
      if (!r.length) { say(tr('Tick at least one record first.', 'Marque primero al menos un registro.')); return; }
      var make = function () { put(clean({ t: u.title, r: r, q: [u.question], b: 1 })); go('build'); };
      if (d.r.length || d.q.length || d.n || d.c) confirmFirst(b, 'unit' + b.dataset.id + r.join(), make); else make(); if (sure) b.textContent = tr('Replace my draft?', '¿Reemplazar mi borrador?');
    },
    'b-reset': function (b) { confirmFirst(b, 'reset', function () { put(clean({})); buildView(); }); },
    'copy-link': function () { var l = linkOf(draft()); (navigator.clipboard ? navigator.clipboard.writeText(l) : Promise.reject()).then(function () { say(tr('Student link copied.', 'Enlace copiado.')); }, function () { $('b-qr').innerHTML = '<textarea readonly rows="4" aria-label="' + tr('Student link', 'Enlace para estudiantes') + '">' + esc(l) + '</textarea>'; $('b-qr').firstChild.select(); }); },
    'qr': function () { var l = linkOf(draft()); if (l.length > 2300) { $('b-qr').innerHTML = '<p class="small">' + tr('This assignment is too long for a code that phones can read. Share the link instead, or shorten the instructions.', 'La tarea es demasiado larga para un código legible. Comparta el enlace o acorte las instrucciones.') + '</p>'; return; } qr(l).then(function (svg) { $('b-qr').innerHTML = '<div class="qr">' + svg + '</div>'; }, function () { say(tr('The code could not be drawn.', 'No se pudo crear el código.')); }); },
    'copy-paper': function () { copied(C.copy(forDoc($('paper').innerHTML))); },
    'print': function () { window.print(); }
  };
  // Starting from a lesson replaces the assignment being written, so it asks once.
  function confirmLesson(b) { confirmFirst(b, 'lesson' + b.dataset.id, function () { fromLesson(b.dataset.id); }); if (sure) b.textContent = tr('Replace my draft?', '¿Reemplazar mi borrador?'); }
  function listen() {
    root.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-room]'); if (b) { DO[b.dataset.room](b); return; }
      if ((b = ev.target.closest('[data-record]'))) { var pick = b.dataset.record, on = current().id; Promise.resolve(ctx.whole && ctx.whole([pick])).then(function () { if (shown !== 'board' || current().id !== on) return; picked = pick; lineQ = ''; finder(); root.querySelector('.find-list').focus({ preventScroll: true }); }); return; }
      if ((b = ev.target.closest('[data-pick]'))) { addCard(b.dataset.pick, b.dataset.to); return; }
      if ((b = ev.target.closest('[data-drop-card]'))) { var x = current(), id = b.closest('[data-card]').dataset.card; gone = { board: x.id, at: x.cards.findIndex(function (c) { return c.id === id; }) }; gone.card = x.cards.splice(gone.at, 1)[0]; store(x); columns(); if (picked) finder(); undoLine(); return; }
      if ((b = ev.target.closest('[data-up]'))) { var y = current(), me = b.closest('[data-card]').dataset.card, i = y.cards.findIndex(function (c) { return c.id === me; }), j = i - 1; while (j >= 0 && y.cards[j].col !== y.cards[i].col) j--; if (j < 0) { say(tr('This card is already first.', 'Esta tarjeta ya es la primera.')); return; } y.cards.splice(j, 0, y.cards.splice(i, 1)[0]); store(y); columns(); var up = root.querySelector('[data-card="' + me + '"] [data-up]'); if (up) up.focus(); }
    });
    root.addEventListener('input', function (ev) { if (!ev.target.matches('[data-why]')) return; var b = current(), id = ev.target.closest('[data-card]').dataset.card, c = b.cards.find(function (x) { return x.id === id; }); c.why = ev.target.value.slice(0, 3000); store(b); });
    root.addEventListener('change', function (ev) { if (ev.target.matches('[data-move]')) moveCard(ev.target.closest('[data-card]').dataset.card, ev.target.value); });
    root.addEventListener('submit', function (ev) { var f = ev.target.closest('[data-hand]'); if (!f) return; ev.preventDefault(); var v = f.querySelector('select').value; if (v) go('print/' + f.dataset.hand + '/' + v); else say(tr('Choose a record first.', 'Elija primero un registro.')); });
    var held = '';
    root.addEventListener('dragstart', function (ev) { var c = ev.target.closest && ev.target.closest('[data-card]'); if (!c || ev.target.closest('textarea')) return; held = c.dataset.card; ev.dataTransfer.effectAllowed = 'move'; ev.dataTransfer.setData('text/plain', held); });
    root.addEventListener('dragover', function (ev) { if (held && ev.target.closest('[data-col]')) ev.preventDefault(); });
    root.addEventListener('drop', function (ev) { var c = ev.target.closest('[data-col]'); if (held && c) { ev.preventDefault(); moveCard(held, c.dataset.col); } held = ''; });
    root.addEventListener('dragend', function () { held = ''; });
    window.addEventListener('hashchange', route);
  }

  /* ---------- For the front of the workspace ---------- */
  // Unfinished work, newest first: boards with something on them, cases that are open, assignments with an answer missing.
  // Begun and not finished, for the front page. whole: the finished ones too, for the portfolio.
  function recent(whole) {
    var out = [], b = boards(), w = map(KEY.work), k = K.all();
    Object.keys(b).forEach(function (id) { var x = b[id], n = list(x.cards).length; if (n || x.question || x.claim) out.push({ kind: tr('Evidence board', 'Tablero de evidencias'), title: x.question || tr('Untitled board', 'Tablero sin título'), asks: x.claim ? '' : x.question || '', line: n ? n + ' ' + (n === 1 ? tr('piece of evidence', 'evidencia') : tr('pieces of evidence', 'evidencias')) + (x.claim ? '' : tr('. No claim yet', '. Aún sin afirmación')) : tr('No evidence on it yet', 'Aún sin evidencias'), href: 'workspace.html#board', board: id, at: x.at || 0 }); });
    Object.keys(k).forEach(function (id) { if (!K.has(id) || k[id].done && !whole) return; out.push({ done: !!k[id].done, kind: tr('Case', 'Caso'), title: D.cases[id].title, line: D.cases[id].question, href: 'workspace.html#cases/' + id, at: k[id].at || 0 }); });
    Object.keys(w).forEach(function (id) { var a = decode(String(w[id].code || '')); if (!a) return; var n = a.q.filter(function (q, i) { return ((w[id].answers || {})[i] || '').trim(); }).length; var all = a.q.length > 0 && n === a.q.length; if (all && !whole) return; out.push({ done: all, kind: tr('Assignment', 'Tarea'), title: a.t || tr('Assignment', 'Tarea'), line: (a.q.length ? n + ' ' + tr('of', 'de') + ' ' + a.q.length + ' ' + tr('answered', 'respondidas') : '') + (a.d ? (a.q.length ? '. ' : '') + tr('Due: ', 'Entrega: ') + a.d : ''), href: 'workspace.html#assignment=' + w[id].code, at: w[id].at || 0 }); });
    return out.sort(function (x, y) { return y.at - x.at; });
  }
  function ask(question, records) { var all = boards(), id = Object.keys(all).find(function (x) { return all[x].question === question; }); if (id) show(id); else newBoard(question, records); picked = ''; go('board'); }
  function refreshRooms() { if (!TEACH && shown && shown !== 'print') $('rooms').innerHTML = rooms(shown === 'project' ? 'research' : shown); }

  /* ---------- The same page open in two tabs ---------- */
  // Each tab shows what the other one saved, so neither writes old words over new ones. Nothing is written here.
  function setTo(el, v) { if (el && el.value !== v) el.value = v; }
  function syncBoard() {
    var b = current(); if (b.id !== boardView.id) { picked = ''; boardView(); return; }
    setTo($('board-question'), b.question); setTo($('board-claim'), b.claim); if ($('board-pick')) $('board-pick').innerHTML = boardNames(b);
    if (columns.is !== layout(b)) { columns(); return; }
    b.cards.forEach(function (c) { setTo(root.querySelector('[data-card="' + c.id + '"] [data-why]'), c.why || ''); }); checkBoard();
  }
  function syncWork() {
    if (!$('work-name') && !root.querySelector('.work-part')) { if (!$('paste-url').value) assignmentList(); return; }
    var x = map(KEY.work)[openAssignment.now.id]; if (!x) { go('assignments'); return; }
    root.querySelectorAll('[data-answer]').forEach(function (t) { setTo(t, (x.answers || {})[t.dataset.answer] || ''); }); setTo($('work-name'), x.name || '');
    root.querySelectorAll('[data-read]').forEach(function (t) { t.checked = list(x.read).indexOf(t.dataset.read) >= 0; }); openAssignment.now.count();
  }
  // With no key, everything may have changed: the storage was cleared, or the page came back from the browser's memory.
  function sync(k) {
    var is = function (x) { return !k || k === x; };
    if (shown === 'board' && is(KEY.boards)) syncBoard();
    else if (shown === 'assignments' && is(KEY.work)) syncWork();
    else if (shown === 'cases' && is(K.key)) K.sync(location.hash.split('/')[1]);
    else if (shown === 'build' && is(KEY.draft)) buildView();
    else if (shown === 'build' && k === KEY.kept) keptBox();
  }

  /* ---------- Backup, shared with "My research" ---------- */
  function backup() { return { boards: map(KEY.boards), work: map(KEY.work), cases: K.all(), kept: map(KEY.kept), draft: draft() }; }
  // What to do with one thing from a backup: the newer of the two stays. n counts what happened, so the page can say so.
  function take(mine, at, n) { var was = mine && +mine.at || 0; if (!mine || was < at) { n[mine ? 'updated' : 'added']++; return true; } if (was > at) n.kept++; return false; }
  function restore(d) {
    var n = { added: 0, updated: 0, kept: 0 }; if (!d || typeof d !== 'object') return n;
    var boardsIn = d.boards && typeof d.boards === 'object' ? d.boards : {}, workIn = d.work && typeof d.work === 'object' ? d.work : {}, b = map(KEY.boards), w = map(KEY.work);
    var ok = function (id) { return /^[a-z0-9]{4,30}$/.test(id); }, str = function (x, n) { return typeof x === 'string' ? x.slice(0, n) : ''; };
    Object.keys(boardsIn).forEach(function (id) { var x = boardsIn[id]; if (!ok(id) || !x || typeof x !== 'object' || !take(b[id], +x.at || 0, n)) return;
      b[id] = { id: id, question: str(x.question, LIMIT.line), claim: str(x.claim, 5000), at: +x.at || 0, work: str(x.work, 40), records: list(x.records).filter(function (r) { return byId[r]; }), cards: list(x.cards).filter(function (c) { return c && ok(c.id) && KIND[c.kind] && COLS.some(function (k) { return k[0] === c.col; }); }).map(function (c) { return { id: c.id, kind: c.kind, col: c.col, text: str(c.text, 3000), who: str(c.who, 300), why: str(c.why, 3000), record: str(c.record, 200), sources: list(c.sources).filter(function (s) { return typeof s === 'string'; }) }; }) }; });
    Object.keys(workIn).forEach(function (id) { var x = workIn[id]; if (!ok(id) || !x || !decode(str(x.code, 60001)) || !take(w[id], +x.at || 0, n)) return; var a = {}; Object.keys(x.answers || {}).forEach(function (q) { if (/^\d+$/.test(q)) a[q] = str(x.answers[q], 20000); }); w[id] = { code: x.code, answers: a, read: list(x.read).filter(function (r) { return byId[r]; }), name: str(x.name, 80), at: +x.at || 0, board: ok(x.board) ? x.board : '' }; });
    var kept = map(KEY.kept); Object.keys(d.kept && typeof d.kept === 'object' ? d.kept : {}).forEach(function (id) { var a = ok(id) && d.kept[id] && clean(d.kept[id].a); if (a && take(kept[id], +d.kept[id].at || 0, n)) kept[id] = { a: a, at: +d.kept[id].at || 0 }; });
    // A teacher's unsaved draft carries no date, so it only fills an empty one.
    var used = function (a) { return a && (a.t || a.n || a.d || a.r.length || a.q.length || a.c); }, came = d.draft && typeof d.draft === 'object' ? clean(d.draft) : null, fill = used(came) && !used(draft()); if (fill) n.added++;
    return R.write(KEY.boards, b) && R.write(KEY.work, w) && R.write(KEY.kept, kept) && (!fill || R.write(KEY.draft, came)) && K.restore(d.cases, n) && n;
  }

  function start(c) {
    // The teachers' page waits for its units and openers too. They were asked for when its scripts ran.
    if (TEACH && c.kit === undefined) { (window.OATeachKit ? window.OATeachKit.ready : Promise.resolve(null)).then(function (k) { c.kit = k; start(c); }); return; }
    ctx = c; root = c.root; c.records.forEach(function (e) { byId[e.id] = e; });
    D.tours = c.tours || {}; D.learning = (c.learning || {}).events || {}; D.class = c.classroom || D.class;
    D.cases = (c.cases || {}).cases || {}; D.media = (c.media || {}).events || {}; D.slides = c.slides || {}; Object.keys(D.cases).forEach(function (id) { if (!byId[D.cases[id].record]) delete D.cases[id]; });
    K = window.OACases.create({ tr: tr, esc: esc, $: $, root: root, list: list, map: map, keep: keep, take: take, write: R.write, say: say, go: go, head: head, src: src, lines: lines, nameRow: nameRow, confirm: confirmFirst, safeURL: R.safeURL, sourceURL: R.sourceURL, cases: function () { return D.cases; }, card: function (id) { var x = c.workspace && c.workspace.cards || {}; return x[id]; }, photo: function (id, i) { return list(D.media[id])[i]; }, record: function (id) { return byId[id]; },
      board: function (question, claim, record, cards) { var b = newBoard(question, [record]); b.claim = claim; b.cards = cards.map(function (x) { return Object.assign({ id: uid(), col: 'for', record: record }, x); }); store(b); picked = record; go('board'); say(tr('Your evidence is on a new board. Sort each card into the right column.', 'Su evidencia está en un tablero nuevo. Ordene cada tarjeta en su columna.')); } });
    if (TEACH) T = window.OATeachers.create({ kit: c.kit, lines: lines, pageUrl: pageUrl, code: function (x) { return code(x, band()); }, tr: tr, esc: esc, $: $, root: root, list: list, data: D, lang: R.lang(), go: go, head: head, safeURL: R.safeURL, records: ctx.records, record: function (id) { return byId[id]; }, recordLink: recordLink,
      lessonKeys: lessonKeys, coreOf: coreOf, gentle: gentle, mentions: mentions, mentionsOf: mentionsOf, minutes: minutes, grade: grade, chartData: chartData, families: function (fn) { return inFamilies(shownIn(Object.keys(D.class.standards)), fn); },
      papers: { guide: guidePaper, preview: previewPaper, quiz: quizPaper, home: homePaper, standards: lessonStandards, packet: packetPaper, said: saidPaper, source: SHEETS.source, organizer: SHEETS.organizer, letter: letterPaper, casefile: K.file, team: K.team } });
    K.listen(root); listen(); route();
    window.addEventListener('storage', function (ev) { var wait = c.whole && c.whole(needs('')); if (wait) wait.then(function () { sync(ev.key); }); else sync(ev.key); }); window.addEventListener('pageshow', function (ev) { if (ev.persisted) sync(); });
  }
  window.OAClassroom = { start: start, needs: needs, shown: function () { return shown; }, backup: backup, restore: restore, keys: function () { return [KEY.boards, KEY.work, KEY.kept, KEY.draft, KEY.active, K.key]; }, sentences: sentences, passages: passages, head: head, encode: encode, recent: recent, board: function (id) { return boards()[id]; }, ask: ask, find: find, refreshRooms: refreshRooms, openBoard: function (id) { if (boards()[id]) show(id); picked = ''; go('board'); } };
})();
