/* The portfolio (workspace.html#portfolio): everything a visitor did here, on one page. workspace.js fetches this file and portfolio.css when it is opened.
   It keeps nothing of its own. It reads the projects, the boards, the cases, the assignments, the saved things and the finished lessons where each of them is kept, and links back to them.
   Counts are counts of real things: never a score, a rank or a judgment of what someone knows. docs/portfolio.md explains it. */
(function () {
  'use strict';
  window.OAPortfolio = { create: function (c) {
    var R = c.R, P = c.P, A = c.A, L = window.OALearned, root = c.root, esc = R.esc, tr = R.tr, $ = function (id) { return document.getElementById(id); }, whole = false, names = null, tasks = [], missing = false;
    var list = function (x) { return Array.isArray(x) ? x : []; }, many = function (n, one, more) { return n + ' ' + (n === 1 ? one : more); }, short = function (t, n) { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1) + '…' : t; };
    var day = function (t) { return L.day(t); }, text = function (x) { return x ? tr(x.en, x.es) : ''; }, filled = function (p, l) { return list(p[l]).filter(function (x) { return (x.text || x.words || '').trim(); }); };
    var part = function (id, title, inner) { return '<section id="pf-' + id + '" aria-labelledby="pf-' + id + '-h"><h2 id="pf-' + id + '-h">' + title + '</h2>' + inner + '</section>'; }, none = function (x) { return '<p class="pf-none">' + x + '</p>'; }, rows = function (l) { return '<ul class="pf-rows">' + l.join('') + '</ul>'; }, link = function (href, x) { return '<a href="' + esc(href) + '">' + esc(x) + '</a>'; };
    var name = function (p) { return p.name || tr('Untitled project', 'Proyecto sin nombre'); }, inside = function (p, x) { return 'workspace.html#project/' + p.id + (x ? '/' + x : ''); };

    /* ---------- The lessons ---------- */
    // Their names come from the two lists the lesson pages are written from.
    function fetchNames() {
      var get = function (u) { return fetch(u).then(function (r) { if (!r.ok) throw Error(u); return r.json(); }); };
      return Promise.all([get('data/academy.json'), get('data/observatory/lessons.json'), get('data/missions.json')]).then(function (x) {
        tasks = x[2].practice.map(function (m) { return { key: 'mission:' + m.id, title: text(m.title), href: 'missions/' + m.id + '.html' }; });
        names = x[0].disciplines.map(function (d) { return { title: text(d.title), of: d.from === 'sky' ? x[1].map(function (l) { return { key: 'sky:' + l.id, title: text(l.title), href: 'sky-lessons.html#' + l.id }; }) : x[0].lessons.filter(function (l) { return l.state === 'open' && l.discipline === d.id; }).map(function (l) { return { key: 'academy:' + l.id, title: text(l.title), href: 'academy/' + l.id + '.html' }; }) }; });
      });
    }
    function lessons() {
      if (!names) return none(missing ? tr('The list of lessons could not be loaded. Check your connection and open this page again. What you finished is safe.', 'No se pudo cargar la lista de lecciones. Revise su conexión y abra esta página otra vez. Lo que terminó está a salvo.') : tr('Loading the lessons…', 'Cargando las lecciones…'));
      var done = L.all().done; return '<div class="pf-fields">' + names.map(function (d) { var n = d.of.filter(function (l) { return done[l.key]; }).length; return '<div><h3>' + esc(d.title) + '</h3><p>' + tr(n + ' of ' + d.of.length + ' lessons finished', n + ' de ' + d.of.length + ' lecciones terminadas') + '</p><ul>' + d.of.map(function (l) { var x = done[l.key]; return '<li' + (x ? ' class="is-done"' : '') + '>' + link(l.href, l.title) + (x ? '<small>' + tr('Finished ', 'Terminada el ') + day(x.at) + '</small>' : '') + '</li>'; }).join('') + '</ul></div>'; }).join('') + '</div>';
    }

    // Practice, and called practice wherever it is shown: it was never sent to an archive.
    function missions() {
      var done = L.all().done, all = tasks.filter(function (m) { return done[m.key]; }); if (!names && !missing) return '';
      return all.length ? rows(all.map(function (m) { return '<li><h3>' + link(m.href, m.title) + '</h3><p class="pf-meta">' + tr('Practiced ', 'Practicada el ') + day(done[m.key].at) + '</p></li>'; })) + '<p class="pf-meta">' + tr('These are exercises. Nothing was added to an archive.', 'Son ejercicios. Nada se añadió a ningún archivo.') + '</p>' : none(tr('No mission yet. ', 'Aún no hay misiones. ') + link('missions.html', tr('Practice the work of an archive', 'Practique el trabajo de un archivo')) + '.');
    }

    /* ---------- The work ---------- */
    function projects() {
      var all = P.list().slice().sort(function (x, y) { return y.at - x.at; }); if (!all.length) return none(tr('No project yet. ', 'Aún no hay proyectos. ') + link('workspace.html#research', tr('Start one in My research', 'Empiece uno en Mi investigación')) + '.');
      return rows(all.map(function (p) {
        var q = list(p.questions), n = [[filled(p, 'evidence').length, tr('piece of evidence', 'evidencia'), tr('pieces of evidence', 'evidencias'), 'evidence'], [filled(p, 'claims').length, tr('claim', 'afirmación'), tr('claims', 'afirmaciones'), 'claims'], [filled(p, 'conclusions').length, tr('conclusion', 'conclusión'), tr('conclusions', 'conclusiones'), 'conclusions'], [filled(p, 'journal').length, tr('journal entry', 'entrada del diario'), tr('journal entries', 'entradas del diario'), 'journal']].filter(function (x) { return x[0]; });
        return '<li><h3>' + link(inside(p), name(p)) + '</h3>' + (q.length ? '<p>' + esc(short(q[q.length - 1].text, 220)) + '</p>' : '') + '<p class="pf-meta">' + (n.length ? n.map(function (x) { return link(inside(p, x[3]), many(x[0], x[1], x[2])); }).join(', ') + '. ' : '') + tr('Changed ', 'Cambió el ') + day(p.at) + '</p>' + (n.length ? '<p class="pf-meta">' + '<a href="workspace.html#print/project/' + p.id + '" aria-label="' + esc(tr('Report and bibliography: ', 'Informe y bibliografía: ') + name(p)) + '">' + tr('Report and bibliography', 'Informe y bibliografía') + '</a></p>' : '') + '</li>';
      }));
    }
    function exercises(all) {
      if (!all.length) return none(tr('No case, board or assignment yet. ', 'Aún no hay casos, tableros ni tareas. ') + link('workspace.html#cases', tr('Solve a case', 'Resuelva un caso')) + '.');
      return rows(all.map(function (x) { return '<li><h3>' + (x.board ? '<a href="workspace.html#board" data-pf-board="' + esc(x.board) + '">' + esc(x.title) + '</a>' : link(x.href, x.title)) + '</h3><p class="pf-meta">' + esc(x.kind) + '. ' + (x.done ? tr('Finished', 'Terminado') : esc(x.line)) + (x.at ? '. ' + day(x.at) : '') + '</p></li>'; }));
    }
    function saved() {
      var notes = R.notes(), n = [[R.ids('record').length, tr('record', 'registro'), tr('records', 'registros')], [R.ids('source').length, tr('source', 'fuente'), tr('sources', 'fuentes')], [P.people().length, tr('person', 'persona'), tr('people', 'personas')], [R.ids('collection').length, tr('collection', 'colección'), tr('collections', 'colecciones')], [OAWebSave.list().length, tr('saved search or view', 'búsqueda o vista guardada'), tr('saved searches or views', 'búsquedas o vistas guardadas')], [Object.keys(notes).filter(function (k) { return String(notes[k] || '').trim(); }).length, tr('note', 'nota'), tr('notes', 'notas')]].filter(function (x) { return x[0]; });
      return n.length ? '<p>' + n.map(function (x) { return many(x[0], x[1], x[2]); }).join(', ') + '.</p><p><a href="workspace.html#research">' + tr('Open your shelf', 'Abrir su estante') + '</a>' + (R.ids('record').length + R.ids('source').length ? ' · <a href="workspace.html#print/research">' + tr('Everything with its bibliography, on one page', 'Todo con su bibliografía, en una página') + '</a>' : '') + '</p>' : none(tr('Nothing saved yet.', 'Aún no ha guardado nada.'));
    }

    /* ---------- What was done, by day ---------- */
    function past(all) {
      var out = [], put = function (at, what, href, title, board) { if (at > 0) out.push({ at: at, what: what, href: href, title: title, board: board }); }, done = L.all().done;
      (names || []).forEach(function (d) { d.of.forEach(function (l) { var x = done[l.key]; if (!x) return; put(x.at, tr('Finished the lesson', 'Terminó la lección'), l.href, l.title); if (new Date(x.first).toDateString() !== new Date(x.at).toDateString()) put(x.first, tr('Finished the lesson for the first time', 'Terminó la lección por primera vez'), l.href, l.title); }); });
      tasks.forEach(function (m) { if (done[m.key]) put(done[m.key].at, tr('Practiced the mission', 'Practicó la misión'), m.href, m.title); });
      P.list().forEach(function (p) {
        list(p.questions).forEach(function (x, i) { put(x.at, i ? tr('Changed the question of', 'Cambió la pregunta de') : tr('Asked the question of', 'Planteó la pregunta de'), inside(p, 'question'), name(p)); }); filled(p, 'conclusions').forEach(function (x) { put(x.at, tr('Wrote a conclusion in', 'Escribió una conclusión en'), inside(p, 'conclusions'), name(p)); });
        var by = {}; filled(p, 'evidence').forEach(function (x) { var k = new Date(x.at).toDateString(), y = by[k] = by[k] || { n: 0, at: 0 }; y.n++; y.at = Math.max(y.at, x.at || 0); }); Object.keys(by).forEach(function (k) { put(by[k].at, tr('Collected ' + many(by[k].n, 'piece', 'pieces') + ' of evidence in', 'Reunió ' + many(by[k].n, 'evidencia', 'evidencias') + ' en'), inside(p, 'evidence'), name(p)); });
      });
      all.forEach(function (x) { put(x.at, x.done ? tr('Finished', 'Terminó') : tr('Worked on', 'Trabajó en'), x.href, x.title, x.board); }); c.documents().forEach(function (x) { put(x.at, tr('Opened the document', 'Abrió el documento'), x.href, x.title); });
      return out.sort(function (x, y) { return y.at - x.at; });
    }
    function history(all) {
      var x = past(all), last = ''; if (!x.length) return none(tr('What you do here will be listed by day.', 'Lo que haga aquí aparecerá ordenado por día.'));
      return '<ol class="pf-days">' + x.slice(0, whole ? 500 : 20).map(function (y) { var d = day(y.at), h = d === last ? '' : '<li class="pf-day"><h3>' + d + '</h3></li>'; last = d; return h + '<li>' + y.what + ' ' + (y.board ? '<a href="workspace.html#board" data-pf-board="' + esc(y.board) + '">' + esc(y.title) + '</a>' : link(y.href, y.title)) + '</li>'; }).join('') + '</ol>' + (x.length > 20 && !whole ? '<button type="button" class="btn" data-pf="all">' + tr('Show everything', 'Mostrar todo') + ' (' + x.length + ')</button>' : '');
    }

    /* ---------- The page ---------- */
    function draw() {
      if (A.shown() !== 'portfolio') return; var all = A.recent(true), s = P.since(c.work());
      $('pf').innerHTML = part('lessons', tr('Lessons', 'Lecciones'), lessons() + '<div id="pf-switch"></div>') + part('missions', tr('Practice missions', 'Misiones de práctica'), missions()) + part('projects', tr('Projects and reports', 'Proyectos e informes'), projects()) + part('exercises', tr('Cases, boards and assignments', 'Casos, tableros y tareas'), exercises(all)) + part('saved', tr('Saved things and notes', 'Lo guardado y las notas'), saved()) + part('history', tr('What you did, by day', 'Lo que hizo, por día'), history(all)) +
        part('backup', tr('Keep it', 'Consérvelo'), '<p>' + tr('All of this is in this browser and nowhere else. One backup file holds it.', 'Todo esto está en este navegador y en ningún otro lugar. Una sola copia lo contiene.') + ' ' + (s.at ? tr('Last backup: ', 'Última copia: ') + day(s.at) + '.' : tr('No backup has been saved from this browser yet.', 'Aún no se ha guardado ninguna copia desde este navegador.')) + '</p><p class="pf-do"><button type="button" class="btn primary" data-pf="backup">' + tr('Save a backup file', 'Guardar una copia') + '</button><a href="workspace.html#research">' + tr('Open a backup file in My research', 'Abrir una copia en Mi investigación') + '</a></p>');
      L.panel($('pf-switch'), redraw);
    }
    // The switch keeps its place while the lists beside it follow.
    function redraw() { var box = root.querySelector('#pf-lessons .pf-fields'); if (box) box.outerHTML = lessons(); $('pf-missions').innerHTML = '<h2 id="pf-missions-h">' + tr('Practice missions', 'Misiones de práctica') + '</h2>' + missions(); $('pf-history').innerHTML = '<h2 id="pf-history-h">' + tr('What you did, by day', 'Lo que hizo, por día') + '</h2>' + history(A.recent(true)); }
    function view() {
      whole = false; A.head(tr('Portfolio', 'Portafolio'), tr('What you did here, in one place. It is a record for you, not a certificate.', 'Lo que hizo aquí, en un solo lugar. Es un registro para usted, no un certificado.'));
      root.innerHTML = '<p class="pf-lead">' + tr('What you did here, in one place. It is a record for you, not a certificate.', 'Lo que hizo aquí, en un solo lugar. Es un registro para usted, no un certificado.') + '</p><div class="pf" id="pf"></div>'; draw(); if (!names) fetchNames().then(function () { missing = false; draw(); }, function () { missing = true; draw(); });
    }
    root.addEventListener('click', function (ev) {
      if (A.shown() !== 'portfolio') return; var b = ev.target.closest('[data-pf-board]'), d = ev.target.closest('[data-pf]');
      if (b) { ev.preventDefault(); A.openBoard(b.dataset.pfBoard); } else if (d && d.dataset.pf === 'backup') { c.backup(); draw(); root.querySelector('[data-pf=backup]').focus({ preventScroll: true }); } else if (d) { whole = true; redraw(); $('pf-history').querySelectorAll('.pf-days a')[20].focus({ preventScroll: true }); }
    });
    P.listen(function () { if (A.shown() === 'portfolio') draw(); }); window.addEventListener('storage', function () { draw(); });
    return { view: view };
  } };
})();
