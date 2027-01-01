/* The front of the Research Workspace (workspace.html, "My research"): search, questions to start from, unfinished work,
   the shelf of saved records, how to read a document, citations and the backup file.
   research-desk.js loads the records and calls OAWorkspace.create(). The other rooms are in classroom.js and cases.js.
   The questions, the marked document and the case pictures are in data/workspace.json. Nothing here leaves the browser. */
(function () {
  'use strict';
  var OWN = document.currentScript.src;
  window.OAWorkspace = { create: function (c) {
    var R = window.OAResearch, C = window.OACite, P = window.OAProjects, A = window.OAClassroom, V = window.OADesk, esc = R.esc, tr = R.tr, root = c.root, W = c.data || {};
    var $ = function (id) { return document.getElementById(id); };
    var list = function (x) { return Array.isArray(x) ? x : []; };
    var es = function (o, k) { return tr(o[k], o[k + '_es'] || o[k]); };
    var byId = Object.create(null); c.records.forEach(function (e) { byId[e.id] = e; });
    var media = (c.media || {}).events || {};
    var tab = 'records', find = '', sort = 'saved', compare = false, sides = [], open = 0, note = 0, limit = 12;
    var small = function (src) { return /^assets\/photos\/.*\.webp$/.test(src) ? src.replace(/\.webp$/, '-small.webp') : src; };
    var picture = function (id) { var p = list(media[id])[0]; return p ? '<img src="' + esc(small(p.src)) + '" alt="" loading="lazy">' : ''; };
    var firstHand = function (e) { return list(e.sources).filter(function (s) { return s.tier === 1; }).length; };
    var many = function (n, one, more) { return n + ' ' + (n === 1 ? one : more); };
    var when = function (e) { return (e.date || {}).display || ''; };
    var where = function (e) { return (e.location || {}).country || ''; };
    var review = function (e) { return e.status === 'published' ? '' : '<span class="w-review">' + tr('Still under review', 'Aún en revisión') + '</span>'; };
    var STRENGTH = { established: tr('Established', 'Establecido'), 'well-documented': tr('Well documented', 'Bien documentado'), contested: tr('Contested', 'En disputa'), unproven: tr('Unproven', 'No probado'), disproven: tr('Disproven', 'Desmentido') };
    var boardLink = function (id, text) { return '<a href="workspace.html#board&amp;add=' + encodeURIComponent(id) + '">' + (text || tr('Use on my board', 'Usar en mi tablero')) + '</a>'; };

    var dropButton = function (kind, id) { return '<button type="button" class="btn" data-w-drop="' + kind + '" data-id="' + esc(id) + '">' + tr('Remove', 'Quitar') + '</button>'; };

    /* ---------- Search ---------- */
    // The same search as the Evidence Vault, so a question, a misspelling or a detail inside a record finds it here too.
    var asked = 0, folk = {};
    function hits(q) {
      var turn = ++asked, el = $('ask-hits'), draw = function (a) { if (turn === asked) answer(q, a); };
      if (!q) { el.hidden = true; el.innerHTML = ''; $('ask-said').textContent = ''; return; }
      if (!window.Theia || !Theia.ask) { draw(byTitle(q)); return; }
      if (el.hidden) { el.hidden = false; el.innerHTML = '<p class="ask-all">' + tr('Searching…', 'Buscando…') + '</p>'; }
      Theia.ask(q).then(draw, function () { draw(byTitle(q)); });
    }
    function byTitle(q) { return { ids: A.find(q, 50).map(function (e) { return e.id; }), people: [], reading: [], missing: [], passage: function () { return null; } }; }
    function personButton(p) { var on = P.hasPerson(p.id); return '<button type="button" class="btn" data-w-person="' + esc(p.id) + '" aria-pressed="' + on + '" aria-label="' + esc((on ? tr('Saved', 'Guardado') : tr('Save', 'Guardar')) + ': ' + p.name) + '">' + (on ? tr('Saved ✓', 'Guardado ✓') : tr('Save', 'Guardar')) + '</button>'; }
    function answer(q, a) {
      var ids = a.ids.filter(function (id) { return byId[id]; }), found = ids.slice(0, 6).map(function (id) { return byId[id]; }), said = R.answer(a), who = a.people.slice(0, 3), all = 'index.html?q=' + encodeURIComponent(q);
      who.forEach(function (p) { folk[p.id] = p; });
      var none = a.missing.length ? tr('No record matches. Nothing in this archive mentions', 'Ningún registro coincide. Nada en este archivo menciona') + ' <b>' + a.missing.map(esc).join(', ') + '</b>.' : tr('No record matches.', 'Ningún registro coincide.');
      $('ask-hits').innerHTML = said.fact + (said.lines.length ? '<p class="theia-read">' + said.lines.join(' ') + '</p>' : '') +
        (who.length ? '<ul class="ask-people" aria-label="' + tr('People', 'Personas') + '">' + who.map(function (p) { return '<li><div><a href="' + esc(p.url) + '">' + esc(p.name) + '</a><span>' + esc(p.role || p.life || '') + (p.status === 'published' ? '' : ' <i class="w-review">' + tr('Still under review', 'Aún en revisión') + '</i>') + '</span></div>' + personButton(p) + '</li>'; }).join('') + '</ul>' : '') +
        found.map(function (e) {
          return '<article><div class="w-thumb">' + picture(e.id) + '</div><div><h2><a href="' + R.recordURL(e.id) + '">' + esc(e.title) + '</a></h2><p>' + esc(when(e)) + ' ' + review(e) + '</p>' + R.passage(a.passage(e.id)) + '</div><div class="w-do">' + boardLink(e.id) + R.saveButton('record', e.id, tr('Save', 'Guardar')) + '</div></article>';
        }).join('') + (found.length ? '<p class="ask-all"><a href="' + all + '">' + (ids.length > found.length ? tr('See all ' + ids.length + ' matches in the Evidence Vault', 'Ver las ' + ids.length + ' coincidencias en la Bóveda de evidencias') : tr('Open this search in the Evidence Vault', 'Abrir esta búsqueda en la Bóveda de evidencias')) + '</a></p>' : '<p class="ask-all">' + none + ' ' + tr('Try a place, a year or fewer words.', 'Pruebe un lugar, un año o menos palabras.') + '</p>');
      $('ask-said').textContent = many(found.length, tr('record shown', 'registro mostrado'), tr('records shown', 'registros mostrados')) + (who.length ? ', ' + many(who.length, tr('person', 'persona'), tr('people', 'personas')) : '') + (a.corrected ? '. ' + tr('Showing results for', 'Resultados para') + ' ' + a.corrected : '');
    }

    /* ---------- Projects ---------- */
    // With a project open, the shelf, the comparison, the citations and the document hold only what is in it.
    var opened = '', naming = false, SEEN = 'oa-project-open';
    try { opened = sessionStorage.getItem(SEEN) || ''; } catch (e) {}
    function project() { return opened ? P.get(opened) : null; }
    function openProject(id) { opened = id; naming = false; limit = 12; try { sessionStorage.setItem(SEEN, id); } catch (e) {} projects(); shelf(); preview(); }
    var within = function (kind, only) { var p = only === undefined ? project() : only; return function (id) { return !p || p.items.indexOf(kind + ':' + id) >= 0; }; };
    function kept(kind, only) { return R.ids(kind).filter(within(kind, only)); }
    function keptPeople(only) { var on = within('person', only); return P.people().filter(function (x) { return on(x.id); }); }
    function keptWebs(only) { var on = within('web', only); return OAWebSave.list().filter(function (x) { return on(x.href); }); }
    // Everything on the shelf as [key, name], whatever project is open.
    function shelved() {
      return R.ids('record').reverse().map(function (id) { return ['record:' + id, (byId[id] || {}).title]; }).concat(R.ids('source').map(function (id) { return ['source:' + id, ((c.sources.get(id) || {}).source || {}).title]; }), P.people().map(function (x) { return ['person:' + x.id, x.name]; }),
        R.ids('collection').map(function (id) { return ['collection:' + id, (c.collections.find(function (x) { return x.id === id; }) || {}).title]; }), OAWebSave.list().map(function (x) { return ['web:' + x.href, x.title]; })).filter(function (x) { return x[1]; });
    }
    function projects() {
      var x = P.list(), p = project(), el = $('w-projects'); if (opened && !p) opened = '';
      if (!x.length && !shelved().length) { el.innerHTML = ''; return; }
      el.innerHTML = '<div class="w-pick">' + (x.length ? '<label>' + tr('Show', 'Mostrar') + ' <select id="w-project"><option value="">' + tr('Everything I saved', 'Todo lo guardado') + '</option>' + x.map(function (y) { return '<option value="' + y.id + '"' + (y.id === opened ? ' selected' : '') + '>' + esc(y.name || tr('Untitled project', 'Proyecto sin nombre')) + '</option>'; }).join('') + '</select></label>' : '<p>' + tr('Working on more than one thing? Keep each in its own project.', '¿Trabaja en más de un tema? Guarde cada uno en su propio proyecto.') + '</p>') +
        (naming ? '<form id="w-new"><label><span class="oa-sr">' + tr('Name of the project', 'Nombre del proyecto') + '</span><input id="w-new-name" maxlength="120" required placeholder="' + tr('Name of the project', 'Nombre del proyecto') + '"></label><button class="btn primary">' + tr('Create', 'Crear') + '</button><button type="button" class="btn" data-w="unname">' + tr('Cancel', 'Cancelar') + '</button></form>' : '<button type="button" class="btn" data-w="name">' + tr('New project', 'Nuevo proyecto') + '</button>') + '</div>' +
        (p ? '<div class="w-project"><p><a class="btn primary" href="workspace.html#project/' + p.id + '">' + tr('Open the project', 'Abrir el proyecto') + '</a> ' + tr('Its question, evidence, claims and report.', 'Su pregunta, evidencia, afirmaciones e informe.') + '</p><label>' + tr('Name', 'Nombre') + '<input id="w-p-name" maxlength="120" value="' + esc(p.name) + '"></label><label>' + tr('What are you trying to find out?', '¿Qué quiere averiguar?') + '<textarea id="w-p-about" rows="2" maxlength="5000">' + esc(p.about) + '</textarea></label>' + addMany(p) + '<p>' + tr('What you save from the search above goes into this project while it is open.', 'Lo que guarde desde el buscador de arriba entra en este proyecto mientras esté abierto.') + ' <button type="button" class="room-link" data-w="drop-project">' + tr('Delete this project', 'Eliminar este proyecto') + '</button></p></div>' : '');
    }
    function addMany(p) {
      var rest = shelved().filter(function (x) { return p.items.indexOf(x[0]) < 0; }); if (!rest.length) return '';
      return '<details class="w-many"' + (p.items.length ? '' : ' open') + '><summary>' + tr('Add things you already saved', 'Añadir lo que ya guardó') + ' (' + rest.length + ')</summary><div>' + rest.map(function (x) { return '<label><input type="checkbox" data-w-put="' + esc(x[0]) + '" data-in="' + p.id + '"> ' + esc(x[1]) + '</label>'; }).join('') + '</div></details>';
    }
    // On each saved thing: which projects it is in.
    function inProjects(key, label) {
      var x = P.list(); if (!x.length) return '';
      return '<details class="w-note w-in"><summary>' + belongs(key) + '</summary><div role="group" aria-label="' + esc(tr('Projects for', 'Proyectos de') + ' ' + label) + '">' + x.map(function (p) { return '<label><input type="checkbox" data-w-put="' + esc(key) + '" data-in="' + p.id + '"' + (p.items.indexOf(key) >= 0 ? ' checked' : '') + '> ' + esc(p.name || tr('Untitled project', 'Proyecto sin nombre')) + '</label>'; }).join('') + '</div></details>';
    }
    function belongs(key) { var on = P.list().filter(function (p) { return p.items.indexOf(key) >= 0; }); return on.length ? '<span>' + (on.length === 1 ? tr('Project', 'Proyecto') : tr('Projects', 'Proyectos')) + ':</span> ' + on.map(function (p) { return esc(p.name || tr('Untitled project', 'Proyecto sin nombre')); }).join(', ') : tr('Put in a project', 'Poner en un proyecto'); }
    function putIn(box) {
      var key = box.dataset.wPut, id = box.dataset.in, on = box.checked;
      if (!P.put(id, key, on)) { box.checked = !on; c.msg(tr('This browser could not save the change.', 'Este navegador no pudo guardar el cambio.')); return; }
      if (box.closest('.w-many')) { shelf(); preview(); return; }
      if (id === opened && !on) { projects(); shelf(); preview(); c.msg(tr('Taken out of this project. It is still on your shelf.', 'Fuera de este proyecto. Sigue en su estante.')); $('w-shelf-bar').querySelector('[aria-pressed="true"]').focus({ preventScroll: true }); return; }
      box.closest('details').querySelector('summary').innerHTML = belongs(key); safety();
    }
    function dropProject() {
      var p = project(), st = $('desk-status'); if (!p || !P.drop(p.id)) return;
      openProject(''); st.innerHTML = tr('Project deleted. Everything in it is still on your shelf.', 'Proyecto eliminado. Todo lo que contenía sigue en su estante.') + ' <button type="button">' + tr('Undo', 'Deshacer') + '</button>';
      st.querySelector('button').addEventListener('click', function () { P.restore(p); openProject(p.id); c.msg(tr('Put back.', 'Restaurado.')); }); $('w-projects').querySelector('[data-w="name"]').focus({ preventScroll: true });
    }

    /* ---------- A returning visitor's work ---------- */
    // Newest first: what was open last, then the documents, the questions with no answer yet, the projects and what was saved last. A part with nothing in it is not shown.
    var asks = function (p) { return p.conclusions && p.conclusions.length ? '' : p.questions && p.questions.length ? p.questions[p.questions.length - 1].text : p.about || ''; };
    var nameOf = function (p) { return p.name || tr('Untitled project', 'Proyecto sin nombre'); };
    function back() { return !!(Object.keys(work()).some(function (k) { return !/^learned /.test(k); }) || V.papers().length); }
    function entry(y) { return '<a href="' + esc(y.href) + '"' + (y.board ? ' data-w-board="' + esc(y.board) + '"' : '') + (y.project ? ' data-w-open="' + esc(y.project) + '"' : '') + '>'; }
    function again() {
      var own = P.list().sort(function (a, b) { return b.at - a.at; }), entries = own.map(function (p) { return { kind: tr('Project', 'Proyecto'), title: nameOf(p), line: asks(p) || many(p.items.length, tr('thing in it', 'elemento'), tr('things in it', 'elementos')), asks: asks(p), href: 'workspace.html#project/' + p.id, project: p.id, at: p.at }; });
      var x = A.recent().concat(entries).sort(function (a, b) { return b.at - a.at; }), go = x.slice(0, 3), saved = R.ids('record').reverse().map(function (id) { return byId[id]; }).filter(Boolean).slice(0, 3);
      var part = function (id, title, rows, more) { return rows.length ? '<section data-part="' + id + '"><h3>' + title + '</h3><ul>' + rows.map(function (r) { return '<li>' + r[0] + '<b>' + esc(r[1]) + '</b>' + (r[2] ? '<small>' + esc(r[2]) + '</small>' : '') + '</a></li>'; }).join('') + '</ul>' + (more || '') + '</section>' : ''; };
      var seen = V.papers().map(function (d) { return papers.find(function (p) { return p.id === d.id; }); }).filter(Boolean).slice(0, 3);
      var parts = part('documents', tr('Recent documents', 'Documentos recientes'), seen.map(function (d) { return ['<a href="documents/' + esc(d.id) + '.html">', tr(d.title.en, d.title.es), tr(d.date.en, d.date.es)]; })) +
        part('questions', tr('Unresolved questions', 'Preguntas sin resolver'), x.filter(function (y) { return y.asks && go.indexOf(y) < 0; }).slice(0, 4).map(function (y) { return [entry(y), y.asks, y.project ? y.title : y.kind]; })) +
        part('projects', tr('Projects', 'Proyectos'), entries.slice(0, 4).map(function (y) { return [entry(y), y.title, '']; })) +
        part('saved', tr('Saved evidence', 'Evidencia guardada'), saved.map(function (e) { return ['<a href="' + R.recordURL(e.id) + '">', e.title, when(e)]; }), '<button type="button" class="room-link" data-w="shelf">' + tr('See everything I saved', 'Ver todo lo guardado') + '</button>');
      $('w-again').hidden = !back(); if (!back()) { $('w-again').innerHTML = ''; return; }
      $('w-again').innerHTML = '<header><h2>' + (go.length ? tr('Continue my investigation', 'Continuar mi investigación') : tr('Welcome back', 'Le damos la bienvenida de nuevo')) + '</h2><button type="button" class="room-link" data-w="new" aria-controls="w-ways" aria-expanded="' + !$('w-ways').hidden + '">' + tr('Start something new', 'Empezar algo nuevo') + '</button></header>' +
        (go.length ? '<ul class="w-go">' + go.map(function (y) { return '<li>' + entry(y) + '<span>' + esc(y.kind) + '</span><b>' + esc(y.title) + '</b><small>' + esc(y.line) + '</small></a></li>'; }).join('') + '</ul>' : '') + (parts ? '<div class="w-parts">' + parts + '</div>' : '');
    }
    // The three ways in. A new visitor sees them first; a returning one finds them behind "Start something new".
    function ways() {
      var say = function (t, s) { return '<b>' + t + '</b><small>' + s + '</small>'; };
      $('w-ways').innerHTML = '<h2>' + tr('Where would you like to begin?', '¿Por dónde quiere empezar?') + '</h2><ul><li><button type="button" data-w="ask">' + say(tr('Investigate a question', 'Investigar una pregunta'), tr('Pick a question and weigh four records against each other.', 'Elija una pregunta y compare cuatro registros.')) + '</button></li><li><a href="academy.html">' +
        say(tr('Learn how to do research', 'Aprender a investigar'), tr('Short lessons, each with real evidence.', 'Lecciones breves, cada una con evidencia real.')) + '</a></li><li><a href="index.html">' + say(tr('Explore historical evidence', 'Explorar la evidencia histórica'), tr('Every record in the archive, with its sources.', 'Todos los registros del archivo, con sus fuentes.')) + '</a></li></ul>';
    }

    /* ---------- Questions ---------- */
    function questions() {
      var Q = list(W.questions); if (!Q.length) { $('w-questions').hidden = true; return; }
      $('w-questions').innerHTML = '<header><h2>' + tr('Start with a question', 'Empiece con una pregunta') + '</h2><p>' + tr('Each one opens an evidence board with four records ready to read.', 'Cada una abre un tablero de evidencias con cuatro registros listos para leer.') + '</p></header><ol style="--n:' + Q.length + '">' + Q.map(function (q, i) {
        var on = i === open, p = q.photo;
        return '<li><button type="button" data-w-q="' + i + '" aria-expanded="' + on + '" aria-controls="w-q-' + i + '">' + esc(es(q, 'q')) + '</button><div class="w-q" id="w-q-' + i + '"' + (on ? '' : ' hidden') + '><figure><div class="w-pic"><picture><source media="(max-width:480px)" srcset="' + esc(small(p.src)) + '"><img src="' + esc(p.src) + '" alt="' + esc(p.alt) + '" loading="lazy" style="object-position:' + esc(p.at || '50% 40%') + ';transform:scale(' + (+p.zoom || 1) + ')"></picture></div><figcaption>' + esc(p.caption) + ' <a href="' + esc(R.safeURL(p.link)) + '" target="_blank" rel="noopener noreferrer">' + esc(p.credit) + '</a></figcaption></figure><div><p class="w-look"><b>' + tr('Look for', 'Busque') + '</b> ' + esc(es(q, 'look')) + '</p><ul>' + q.records.map(function (id) { var e = byId[id]; return e ? '<li><a href="' + R.recordURL(id) + '">' + esc(e.title) + '</a><span>' + esc(when(e)) + '</span></li>' : ''; }).join('') + '</ul><button type="button" class="btn primary" data-w-ask="' + i + '">' + tr('Start this question', 'Empezar esta pregunta') + '</button></div></div></li>';
      }).join('') + '</ol>';
    }
    function showQuestion(i) {
      open = i;
      $('w-questions').querySelectorAll('[data-w-q]').forEach(function (b, n) { b.setAttribute('aria-expanded', String(n === i)); $('w-q-' + n).hidden = n !== i; });
    }

    /* ---------- The shelf ---------- */
    var match = function (t) { return !find || t.toLowerCase().indexOf(find.toLowerCase()) >= 0; };
    function noteFold(key, label) {
      var t = R.notes()[key] || '';
      return '<details class="w-note"><summary>' + (t ? '<span>' + tr('Note', 'Nota') + ':</span> ' + esc(t.replace(/\s+/g, ' ').slice(0, 90)) + (t.length > 90 ? '…' : '') : tr('Add a note', 'Añadir una nota')) + '</summary>' + c.noteBox(key).replace('<textarea ', '<textarea aria-label="' + esc(tr('Notes on', 'Notas sobre') + ' ' + label) + '" ') + '</details>' + inProjects(key, label);
    }
    // Saved most recently first, unless the reader asks for another order.
    function savedRecords() {
      var x = kept('record').reverse().map(function (id) { return byId[id] || { id: id, gone: true, title: id }; }).filter(function (e) { return match([e.title, where(e), when(e), R.notes()['record:' + e.id] || ''].join(' ')); });
      if (sort === 'title') x.sort(function (a, b) { return a.title.localeCompare(b.title); });
      if (sort === 'year') x.sort(function (a, b) { return (R.startYear(a) == null ? 1e9 : R.startYear(a)) - (R.startYear(b) == null ? 1e9 : R.startYear(b)); });
      return x;
    }
    function recordRow(e) {
      if (e.gone) return '<article class="desk-item is-gone"><p>' + esc(e.id) + '. ' + tr('This record is no longer in the archive.', 'Este registro ya no está en el archivo.') + '</p>' + dropButton('record', e.id) + '</article>';
      var n = firstHand(e);
      return '<article class="desk-item" id="w-r-' + esc(e.id) + '" tabindex="-1"><a class="w-thumb" href="' + R.recordURL(e.id) + '" tabindex="-1" aria-hidden="true">' + picture(e.id) + '</a><div class="w-what"><h3><a href="' + R.recordURL(e.id) + '">' + esc(e.title) + '</a></h3><p>' + [when(e), where(e)].filter(Boolean).map(esc).join(' · ') + ' ' + review(e) + '</p><p>' + many(list(e.sources).length, tr('source', 'fuente'), tr('sources', 'fuentes')) + (n ? ', ' + n + ' ' + tr('first-hand', 'de primera mano') : '') + '</p>' + noteFold('record:' + e.id, e.title) + '</div><div class="w-do">' + boardLink(e.id) + '<a href="atlas.html#event=' + encodeURIComponent(e.id) + '">' + tr('See it on the globe', 'Ver en el globo') + '</a>' + dropButton('record', e.id) + '</div></article>';
    }
    // Saved records along one line of years. Dots that would touch move to the next row up.
    function strip(rows) {
      var x = rows.filter(function (e) { return !e.gone && R.startYear(e) != null; }).map(function (e) { return { e: e, y: R.startYear(e) }; }).sort(function (a, b) { return a.y - b.y; });
      if (x.length < 3 || x[0].y === x[x.length - 1].y) return '';
      var from = x[0].y, span = x[x.length - 1].y - from, ends = [], year = function (y) { return y < 0 ? -y + ' ' + tr('BCE', 'a. C.') : y; };
      x.forEach(function (d) { d.at = (d.y - from) / span * 100; d.row = 0; while (ends[d.row] != null && d.at - ends[d.row] < 2.6) d.row++; ends[d.row] = d.at; });
      return '<figure class="w-strip" style="--rows:' + ends.length + '"><figcaption>' + tr('Your records in time', 'Sus registros en el tiempo') + '</figcaption><ol>' + x.map(function (d) { return '<li style="--at:' + d.at.toFixed(2) + '%;--row:' + d.row + '"><button type="button" data-w-dot="' + esc(d.e.id) + '" aria-label="' + esc(year(d.y) + ', ' + d.e.title) + '"></button><span class="' + (d.at > 60 ? 'is-left' : '') + '" aria-hidden="true"><b>' + year(d.y) + '</b> ' + esc(d.e.title) + '</span></li>'; }).join('') + '</ol><p aria-hidden="true"><span>' + year(from) + '</span><span>' + year(from + span) + '</span></p></figure>';
    }
    // The same questions asked of two or three saved records.
    function sideBySide() {
      var all = kept('record').filter(function (id) { return byId[id]; }).reverse();
      sides = sides.filter(function (id, i, l) { return all.indexOf(id) >= 0 && l.indexOf(id) === i; }); all.forEach(function (id) { if (sides.length < 2 && sides.indexOf(id) < 0) sides.push(id); });
      var none = '<span class="w-none">' + tr('Not in the record', 'No consta') + '</span>', num = function (n) { return Number(n).toLocaleString(tr('en-US', 'es')); };
      var amount = function (s) { return s && typeof s === 'object' && s.low != null ? '<b class="w-num">' + num(s.low) + (s.high != null && s.high !== s.low ? tr(' to ', ' a ') + num(s.high) : '') + '</b>' + (s.note ? '<small>' + esc(s.note) + '</small>' : '') : s && typeof s === 'object' && s.note ? esc(s.note) : typeof s === 'string' ? esc(s) : ''; };
      var bullets = function (x) { return x.length ? '<ul>' + x.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' : ''; };
      var ROWS = [
        [tr('When', 'Cuándo'), function (e) { return esc(when(e)); }], [tr('Where', 'Dónde'), function (e) { return esc([(e.location || {}).name, where(e)].filter(function (t, i, l) { return t && l.indexOf(t) === i; }).join(', ')); }],
        [tr('Who was responsible', 'Quién fue responsable'), function (e) { return bullets(list(e.responsible).map(function (r) { return [r.party, r.unit].filter(Boolean).join(': '); })); }],
        [tr('People killed', 'Personas muertas'), function (e) { return amount((e.scale || {}).killed); }],
        [tr('People affected', 'Personas afectadas'), function (e) { return amount((e.scale || {}).affected); }],
        [tr('How strong the evidence is', 'Solidez de la evidencia'), function (e) { return esc(STRENGTH[e.evidence_strength] || ''); }],
        [tr('Sources', 'Fuentes'), function (e) { return many(list(e.sources).length, tr('source', 'fuente'), tr('sources', 'fuentes')) + ', ' + firstHand(e) + ' ' + tr('first-hand', 'de primera mano'); }],
        [tr('Still in dispute', 'Aún en disputa'), function (e) { return bullets(list((e.sections || {}).what_is_disputed).map(function (d) { return d && d.question; }).filter(Boolean)); }],
        [tr('How it came out', 'Cómo salió a la luz'), function (e) { return R.outTags(e, ''); }]];
      var pick = function (i) { return '<select data-w-side="' + i + '" aria-label="' + tr('Record', 'Registro') + ' ' + (i + 1) + '">' + (i > 1 ? '<option value="">' + tr('Add a third record', 'Añadir un tercer registro') + '</option>' : '') + all.map(function (id) { return '<option value="' + esc(id) + '"' + (sides[i] === id ? ' selected' : '') + '>' + esc(byId[id].title) + '</option>'; }).join('') + '</select>'; };
      var cols = all.length > 2 ? 3 : 2;
      return '<div class="w-compare" tabindex="0" role="region" aria-label="' + tr('Side by side', 'Lado a lado') + '"><table><thead><tr><td></td>' + [0, 1, 2].slice(0, cols).map(function (i) { return '<th scope="col">' + pick(i) + (sides[i] ? '<a href="' + R.recordURL(sides[i]) + '">' + tr('Read the record', 'Leer el registro') + '</a>' : '') + '</th>'; }).join('') + '</tr></thead><tbody>' + ROWS.map(function (r) { return '<tr><th scope="row">' + r[0] + '</th>' + [0, 1, 2].slice(0, cols).map(function (i) { return '<td>' + (sides[i] ? r[1](byId[sides[i]]) || none : '') + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
    }
    function emptyShelf() {
      if (find) return '<p class="empty">' + tr('Nothing you saved matches that.', 'Nada de lo guardado coincide.') + '</p>';
      if (project()) return '<p class="empty">' + (shelved().length ? tr('Nothing of this kind is in the project yet. Add it from the list above, or save something new.', 'Aún no hay nada de este tipo en el proyecto. Añádalo desde la lista de arriba o guarde algo nuevo.') : tr('Search above and save what you find. It goes into this project.', 'Busque arriba y guarde lo que encuentre. Entrará en este proyecto.')) + '</p>';
      if (tab === 'people') return '<p class="empty">' + tr('Search a name at the top of this page and press “Save” beside the person.', 'Busque un nombre al principio de esta página y pulse «Guardar» junto a la persona.') + ' <a href="people/index.html">' + tr('Browse Human Cost', 'Explorar Costo humano') + '</a></p>';
      if (tab === 'notes') return '<p class="empty">' + tr('Notes you write on a saved record or source gather here.', 'Las notas que escriba sobre un registro o una fuente se reúnen aquí.') + '</p>';
      if (tab === 'sources') return '<p class="empty">' + tr('Open any source in a record and press “Save to workspace”.', 'Abra cualquier fuente de un registro y pulse «Guardar».') + '</p>';
      if (tab === 'collections') return '<p class="empty"><a href="index.html#themes">' + tr('Browse the Evidence Vault by theme', 'Explore la Bóveda de evidencias por tema') + '</a> ' + tr('and save the ones you want to come back to.', 'y guarde las que quiera volver a ver.') + '</p>';
      if (tab === 'investigations') return '<p class="empty"><a href="web.html">' + tr('Open the Historical Web', 'Abrir la Red histórica') + '</a> ' + tr('and press “Save” on a map, a path or a single connection. It opens here again exactly as you left it.', 'y pulse «Save» en un mapa, un recorrido o una conexión. Aquí se vuelve a abrir tal como lo dejó.') + '</p>';
      return '<div class="w-first"><div><h3>' + tr('Your shelf is empty', 'Su estante está vacío') + '</h3><p>' + tr('Press “Save to workspace” on any record in the archive and it waits here, with room for your notes. Or begin with one of these.', 'Pulse «Guardar» en cualquier registro y le esperará aquí, con espacio para sus notas. O empiece con uno de estos.') + '</p><p><a href="index.html">' + tr('Open the Evidence Vault', 'Abrir la Bóveda de evidencias') + '</a> <a href="atlas.html">' + tr('Explore the globe', 'Explorar el globo') + '</a></p></div><ul>' + list(W.starters).map(function (id) { var e = byId[id]; return e ? '<li><div class="w-thumb">' + picture(id) + '</div><h4><a href="' + R.recordURL(id) + '">' + esc(e.title) + '</a></h4><p>' + esc(when(e)) + '</p>' + R.saveButton('record', id, tr('Save to workspace', 'Guardar')) + '</li>' : ''; }).join('') + '</ul></div>';
    }
    function items() {
      var html = '', n = R.notes(), more = '';
      if (tab === 'records') { var rows = savedRecords(); if (compare && kept('record').filter(function (id) { return byId[id]; }).length > 1) html = sideBySide(); else { html = strip(rows) + rows.slice(0, limit).map(recordRow).join(''); if (rows.length > limit) more = '<button type="button" class="btn w-more" data-w="more">' + tr('Show', 'Mostrar') + ' ' + (rows.length - limit) + ' ' + tr('more', 'más') + '</button>'; } }
      if (tab === 'collections') html = kept('collection').map(function (id) { return c.collections.find(function (x) { return x.id === id; }); }).filter(function (x) { return x && match(x.title + ' ' + x.description); }).map(function (x) { return '<article class="desk-item"><div class="w-what"><h3><a href="collections.html?collection=' + encodeURIComponent(x.id) + '">' + esc(x.title) + '</a></h3><p>' + esc(x.description) + '</p>' + noteFold('collection:' + x.id, x.title) + '</div><div class="w-do">' + dropButton('collection', x.id) + '</div></article>'; }).join('');
      if (tab === 'sources') html = kept('source').reverse().map(function (id) { var p = c.sources.get(id); if (!p) return match(id) ? '<article class="desk-item is-gone"><p>' + esc(id) + '. ' + tr('This source is no longer in the archive.', 'Esta fuente ya no está en el archivo.') + '</p>' + dropButton('source', id) + '</article>' : ''; var s = p.source, e = p.record; return match([s.title, s.publisher, e.title].join(' ')) ? '<article class="desk-item"><div class="w-what"><h3><a href="' + R.sourceURL(e.id, s.id) + '">' + esc(s.title || tr('Untitled source', 'Fuente sin título')) + '</a></h3><p>' + [s.publisher, s.tier === 1 ? tr('First-hand', 'De primera mano') : ''].filter(Boolean).map(esc).join(' · ') + '</p><p>' + tr('From', 'De') + ' <a href="' + R.recordURL(e.id) + '">' + esc(e.title) + '</a></p>' + noteFold('source:' + id, s.title || '') + '</div><div class="w-do">' + boardLink(e.id) + dropButton('source', id) + '</div></article>' : ''; }).join('');
      if (tab === 'people') html = keptPeople().reverse().filter(function (x) { return match([x.name, x.role, x.life, n['person:' + x.id] || ''].join(' ')); }).map(function (x) { return '<article class="desk-item"><div class="w-what"><h3><a href="' + personURL(x.id) + '">' + esc(x.name) + '</a></h3><p>' + [x.role, x.life].filter(Boolean).map(esc).join(' · ') + ' ' + review(x) + '</p>' + noteFold('person:' + x.id, x.name) + '</div><div class="w-do">' + dropButton('person', x.id) + '</div></article>'; }).join('');
      if (tab === 'investigations') html = keptWebs().reverse().filter(function (x) { return match([x.title, x.line, n['web:' + x.href] || ''].join(' ')); }).map(function (x) {
        return '<article class="desk-item"><div class="w-what"><h3><a href="' + esc(x.href) + '">' + esc(x.title) + '</a></h3><p>' + esc(x.line) + '</p>' + (x.at ? '<p>' + tr('Saved', 'Guardado') + ' ' + new Date(x.at + 'T12:00').toLocaleDateString(tr('en-US', 'es'), { dateStyle: 'long' }) + '</p>' : '') + noteFold('web:' + x.href, x.title) + '</div><div class="w-do"><a href="' + esc(x.href) + '">' + (/^atlas/.test(x.href) ? tr('Open in the Atlas', 'Abrir en el Atlas') : tr('Open in the Historical Web', 'Abrir en la Red histórica')) + '</a>' + dropButton('web', x.href) + '</div></article>';
      }).join('');
      if (tab === 'notes') html = keptNotes().map(function (k) { var kind = k.split(':')[0], id = k.slice(kind.length + 1), x = kind === 'web' ? OAWebSave.list().find(function (y) { return y.href === id; }) : kind === 'person' ? P.people().map(function (y) { return { id: y.id, title: y.name }; }).find(function (y) { return y.id === id; }) : kind === 'record' ? byId[id] : kind === 'collection' ? c.collections.find(function (y) { return y.id === id; }) : kind === 'document' ? paperOf(id) : (c.sources.get(id) || {}).source, name = x && x.title || id, link = kind === 'web' ? id : kind === 'person' ? personURL(id) : kind === 'record' ? R.recordURL(id) : kind === 'collection' ? 'collections.html?collection=' + encodeURIComponent(id) : kind === 'document' ? paperURL(id) : x ? R.sourceURL(id.split(':')[0], id.slice(id.indexOf(':') + 1)) : ''; return match(name + ' ' + n[k]) ? '<article class="desk-item"><div class="w-what"><h3>' + (x ? '<a href="' + esc(link) + '">' + esc(name) + '</a>' : esc(name)) + '</h3>' + c.noteBox(k) + '</div></article>' : ''; }).join('');
      $('desk-items').innerHTML = html ? html + more : emptyShelf();
    }
    var personURL = function (id) { return 'people/' + encodeURIComponent(id) + '.html'; };
    function keptNotes(only) { var p = only === undefined ? project() : only; return Object.keys(R.notes()).filter(function (k) { return !p || p.items.indexOf(k) >= 0; }); }
    function shelf() {
      var n = { records: kept('record').length, sources: kept('source').length, people: keptPeople().length, collections: kept('collection').length, investigations: keptWebs().length, notes: keptNotes().length }, any = n.records + n.people + n.sources + n.collections + n.investigations + n.notes;
      var tabs = [['records', tr('Records', 'Registros')], ['sources', tr('Sources', 'Fuentes')], ['people', tr('People', 'Personas')], ['collections', tr('Collections', 'Colecciones')], ['investigations', tr('Investigations', 'Investigaciones')], ['notes', tr('Notes', 'Notas')]];
      $('w-shelf-bar').innerHTML = '<div role="group" class="w-tabs" aria-label="' + tr('What to show', 'Qué mostrar') + '">' + tabs.map(function (t) { return '<button type="button" data-desk-tab="' + t[0] + '" aria-pressed="' + (tab === t[0]) + '">' + t[1] + ' <span>' + n[t[0]] + '</span></button>'; }).join('') + '</div>' +
        (any ? '<div class="w-sift"><input type="search" id="w-find" value="' + esc(find) + '" aria-label="' + tr('Search what you saved', 'Buscar en lo guardado') + '" placeholder="' + tr('Search what you saved', 'Buscar en lo guardado') + '">' + (tab === 'records' && n.records > 1 ? '<label class="w-sort"' + (compare ? ' hidden' : '') + '><span class="oa-sr">' + tr('Order', 'Orden') + '</span><select id="w-sort">' + [['saved', tr('Last saved first', 'Últimos guardados')], ['year', tr('Oldest event first', 'Hecho más antiguo')], ['title', tr('A to Z', 'De la A a la Z')]].map(function (o) { return '<option value="' + o[0] + '"' + (sort === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label><button type="button" class="btn" data-w="compare" aria-pressed="' + compare + '">' + tr('Compare side by side', 'Comparar lado a lado') + '</button>' : '') + '</div>' : '');
      items(); safety();
      $('w-paper').innerHTML = any ? '<a class="btn" href="workspace.html#print/research' + (opened ? '/' + opened : '') + '">' + tr('Make one document of this', 'Reunir todo en un documento') + '</a><span>' + tr('Records, notes and citations together, to print or to paste into Word or Google Docs.', 'Registros, notas y citas juntos, para imprimir o pegar en Word o Google Docs.') + '</span>' : '';
    }

    /* ---------- Reading a document ---------- */
    // The Historical Literacy Academy's place here: its open lessons, read from the Academy's own list (data/academy.json), so a new lesson shows without a change to this file.
    var lessons = null;
    function academy() {
      if (!lessons) { fetch('data/academy.json').then(function (r) { return r.ok ? r.json() : null; }).then(function (d) { if (d && d.lessons) { lessons = d.lessons; if ($('w-academy')) academy(); } }, function () {}); return; }
      var open = lessons.filter(function (l) { return l.state === 'open'; }), rest = lessons.length - open.length; if (!open.length) return;
      $('w-academy').innerHTML = '<header><h2>' + tr('Historical Literacy Academy', 'Academia de Alfabetización Histórica') + '</h2><p>' + tr('Short lessons in how to question a source. Each one uses real evidence from one record.', 'Lecciones breves sobre cómo cuestionar una fuente. Cada una usa evidencia real de un registro.') + '</p></header><ol class="w-lessons">' + open.map(function (l) {
        return '<li><a href="academy/' + esc(l.id) + '.html"><i aria-hidden="true">' + (lessons.indexOf(l) + 1) + '</i><span>' + tr('Lesson ', 'Lección ') + (lessons.indexOf(l) + 1) + ' · ' + esc(tr(l.skill.en, l.skill.es)) + (l.minutes ? ' · ' + l.minutes + ' min' : '') + '</span><b>' + esc(tr(l.title.en, l.title.es)) + '</b><small>' + esc(tr(l.learn.en, l.learn.es)) + '</small><em>' + (OALearned.get('academy:' + l.id) ? tr('Finished. Do it again', 'Terminada. Hacerla otra vez') : tr('Start the lesson', 'Empezar la lección')) + '</em></a></li>';
      }).join('') + '</ol><p class="w-lessons-all"><a href="academy.html">' + tr('See all ' + lessons.length + ' lessons', 'Ver las ' + lessons.length + ' lecciones') + '</a>' + (rest ? '<span>' + tr(rest + ' more are being written.', 'Otras ' + rest + ' se están escribiendo.') + '</span>' : '') + '</p>';
      $('w-academy').hidden = false;
    }
    // The Historical Document Reader's place here, from its own list (data/documents.json). A note on a document is kept under document:<id>#<page>,<x>,<y>.
    var papers = c.papers && c.papers.documents || [];
    function paperOf(id) { var x = papers.find(function (d) { return d.id === id.split('#')[0]; }); return x ? { id: id, title: tr(x.title.en, x.title.es) + ', ' + tr('page ', 'página ') + (parseInt(id.split('#')[1], 10) || 1) } : null; }
    function paperURL(id) { return 'documents/' + encodeURIComponent(id.split('#')[0]) + '.html#my-' + encodeURIComponent(id.split('#')[1] || '').replace(/%2C/g, ','); }
    function documents() {
      if (!papers.length) return;
      $('w-documents').innerHTML = '<header><h2>' + tr('Read the papers themselves', 'Lea los propios papeles') + '</h2><p>' + tr('Original letters, orders and transcripts you can zoom into, follow line by line and mark with your own notes.', 'Cartas, órdenes y transcripciones originales que puede ampliar, seguir línea por línea y marcar con sus notas.') + '</p></header><ul class="w-papers">' + papers.map(function (d) {
        return '<li><a href="documents/' + esc(d.id) + '.html"><img src="' + esc(d.small) + '" alt="" loading="lazy" decoding="async"><span><b>' + esc(tr(d.title.en, d.title.es)) + '</b><small>' + esc(tr(d.date.en, d.date.es)) + '</small></span></a></li>';
      }).join('') + '</ul><p class="w-lessons-all"><a href="documents.html">' + tr('Open the Historical Document Reader', 'Abrir el Lector de documentos históricos') + '</a></p>';
      $('w-documents').hidden = false;
    }
    // The Evidence Comparison Laboratory's place here, from its own list (data/comparisons.json, written by scripts/build_compare.py).
    var comparisons = null;
    function laboratory() {
      if (!comparisons) { fetch('data/comparisons.json').then(function (r) { return r.ok ? r.json() : null; }).then(function (d) { if (d && d.comparisons) { comparisons = d.comparisons; if ($('w-laboratory')) laboratory(); } }, function () {}); return; }
      if (!comparisons.length) return;
      $('w-laboratory').innerHTML = '<header><h2>' + tr('Evidence Comparison Laboratory', 'Laboratorio de comparación de pruebas') + '</h2><p>' + tr('Set two accounts of the same event side by side and judge where they agree and where they conflict.', 'Ponga dos relatos del mismo hecho lado a lado y juzgue dónde coinciden y dónde chocan.') + '</p></header><ul class="w-cases">' + comparisons.map(function (x) {
        return '<li><a href="compare/' + esc(x.id) + '.html"><span class="w-sheets">' + x.front.map(function (s) { return '<span><q>' + esc(tr(s.words.en, s.words.es)) + '</q> <small>' + esc(tr(s.name.en, s.name.es)) + '</small></span>'; }).join(' ') + '</span><span class="w-case"><b>' + esc(tr(x.title.en, x.title.es)) + '</b> <strong>' + esc(tr(x.ask.en, x.ask.es)) + '</strong> <small>' + tr(x.accounts + ' accounts, ' + x.questions + ' questions', x.accounts + ' relatos, ' + x.questions + ' preguntas') + '</small> <em>' + tr('Compare the accounts', 'Comparar los relatos') + '</em></span></a></li>';
      }).join('') + '</ul>';
      $('w-laboratory').hidden = false;
    }
    function reading() {
      var D = W.read; if (!D || !byId[D.record]) { $('w-read').hidden = true; return; }
      $('w-read').innerHTML = '<header><h2>' + tr('Read a document like an investigator', 'Lea un documento como quien investiga') + '</h2><p>' + tr('Six questions to ask of any paper. Press one to see where this page answers it.', 'Seis preguntas para cualquier papel. Pulse una para ver dónde responde esta página.') + '</p></header><div class="w-doc"><figure><div><img src="' + esc(D.photo.src) + '" alt="' + esc(D.photo.alt) + '" loading="lazy" width="885" height="1200">' + D.notes.map(function (n, i) { return '<i data-w-box="' + i + '" class="' + (i === note ? 'is-on' : '') + '" style="left:' + n.box[0] + '%;top:' + n.box[1] + '%;width:' + n.box[2] + '%;height:' + n.box[3] + '%"><b aria-hidden="true">' + (i + 1) + '</b></i>'; }).join('') + '</div><figcaption>' + esc(D.photo.caption) + ' <a href="' + esc(R.safeURL(D.photo.link)) + '" target="_blank" rel="noopener noreferrer">' + esc(D.photo.credit) + '</a></figcaption></figure><div class="w-notes"><ol>' + D.notes.map(function (n, i) { return '<li><button type="button" data-w-note="' + i + '" aria-expanded="' + (i === note) + '" aria-controls="w-n-' + i + '"><span aria-hidden="true">' + (i + 1) + '</span>' + esc(es(n, 'ask')) + '</button><p id="w-n-' + i + '"' + (i === note ? '' : ' hidden') + '>' + esc(es(n, 'see')) + '</p></li>'; }).join('') + '</ol><p class="w-try"><a class="btn primary" href="workspace.html#cases">' + tr('Try it on a real case', 'Pruébelo en un caso real') + '</a><a href="' + R.recordURL(D.record) + '">' + tr('Read the record on this plan', 'Leer el registro de este plan') + '</a></p></div></div>';
    }
    function showNote(i) {
      note = i;
      $('w-read').querySelectorAll('[data-w-note]').forEach(function (b, n) { b.setAttribute('aria-expanded', String(n === i)); $('w-n-' + n).hidden = n !== i; });
      $('w-read').querySelectorAll('[data-w-box]').forEach(function (b, n) { b.classList.toggle('is-on', n === i); });
    }

    /* ---------- Citations and the backup file ---------- */
    var STYLES = ['mla', 'apa', 'chicago'];
    function toCite(only) {
      return kept('record', only).map(function (id) { var e = byId[id]; if (!e) return null; var log = list(e.changelog); return { files: R.recordItem(e), page: { kind: 'page', title: e.title, date: log.length ? log[log.length - 1].date : '', url: C.siteUrl(R.recordURL(id)) } }; })
        .concat(keptPeople(only).map(function (x) { var url = C.siteUrl(personURL(x.id)); return { files: { id: 'person-' + x.id, title: x.name, publisher: 'Our Atrocities', url: url, date: '', checked: '', kind: 'record', status: x.status }, page: { kind: 'page', title: x.name, date: '', url: url } }; }))
        .concat(kept('source', only).map(function (id) { var p = c.sources.get(id), s = p && p.source; return p && { files: R.sourceItem(p.record, s), page: { kind: 'source', title: s.title, by: s.publisher, url: s.url } }; })).filter(Boolean);
    }
    function cited(style, only) { return toCite(only).map(function (x) { return C.format(x.page, style); }).sort(function (a, b) { return C.plain(a).replace(/^[“"]/, '').localeCompare(C.plain(b).replace(/^[“"]/, '')); }); }
    function preview() {
      var f = $('workspace-format').value, x = toCite(), el = $('w-cites'); $('w-cite-do').hidden = !x.length;
      if (!x.length) { el.innerHTML = '<p class="w-blank">' + tr('Save a record or a source and its citation is written here for you.', 'Guarde un registro o una fuente y su cita se escribirá aquí.') + '</p>'; return; }
      el.innerHTML = STYLES.indexOf(f) >= 0 ? cited(f).map(function (h) { return '<p>' + h + '</p>'; }).join('') : '<pre>' + esc(R.cite(x.map(function (y) { return y.files; }), f)) + '</pre>';
    }
    function carry() {
      var style = R.read('oa-cite-style', 'mla'), names = C.styles.concat([['plain', tr('With dates checked', 'Con fechas de revisión')], ['bibtex', 'BibTeX'], ['ris', 'RIS (Zotero, EndNote)']]); if (!names.some(function (s) { return s[0] === style; })) style = 'mla';
      $('w-carry').innerHTML = '<section class="w-cite"><header><h2>' + tr('Your citations, written for you', 'Sus citas, ya escritas') + '</h2><label><span class="oa-sr">' + tr('Citation style', 'Estilo de cita') + '</span><select id="workspace-format">' + names.map(function (s) { return '<option value="' + s[0] + '"' + (s[0] === style ? ' selected' : '') + '>' + s[1] + '</option>'; }).join('') + '</select></label></header><div id="w-cites" class="w-cites" tabindex="0" role="region" aria-label="' + tr('Citations', 'Citas') + '"></div><div class="desk-actions" id="w-cite-do"><button type="button" class="btn primary" data-desk-action="copy">' + tr('Copy them all', 'Copiar todas') + '</button><button type="button" class="btn" data-desk-action="download">' + tr('Download', 'Descargar') + '</button></div></section>' +
        '<section class="w-backup"><h2>' + tr('Keep your work safe', 'Proteja su trabajo') + '</h2><p>' + tr('Everything here is stored in this browser and nowhere else. We cannot see it, and we cannot bring it back if the browser is cleared.', 'Todo se guarda en este navegador y en ningún otro lugar. No podemos verlo ni recuperarlo si se borran los datos del navegador.') + '</p><p id="w-since" class="w-since"></p><p>' + tr('A backup file holds your records, people, projects, notes, boards, cases, assignments and finished lessons. Open it on another computer to carry on there.', 'Una copia guarda sus registros, personas, proyectos, notas, tableros, casos, tareas y lecciones terminadas. Ábrala en otra computadora para continuar allí.') + '</p><div class="desk-actions"><button type="button" class="btn primary" data-desk-action="backup">' + tr('Save a backup file', 'Guardar una copia') + '</button><label class="btn desk-file">' + tr('Open a backup file', 'Abrir una copia') + '<input type="file" id="desk-import" accept="application/json,.json"></label></div><p>' + tr('On a shared computer, save a backup and then', 'En una computadora compartida, guarde una copia y luego') + ' <a href="workspace.html#assignments">' + tr('clear your school work', 'borre su trabajo escolar') + '</a>.</p></section>';
      preview(); safety();
      $('desk-import').addEventListener('change', function () { c.importFile(this.files[0]); });
    }
    function saveCopy() { R.download(JSON.stringify({ version: P.backup, saved: { record: R.ids('record'), collection: R.ids('collection'), source: R.ids('source') }, people: P.people(), projects: P.all(), investigations: OAWebSave.list(), notes: R.notes(), classroom: A.backup(), learned: OALearned.all(), preferences: V.out() }, null, 2), 'our-atrocities-workspace.json', 'application/json'); P.backedUp(work()); if (here()) safety(); c.msg(tr('Backup file saved.', 'Copia guardada.')); }

    /* ---------- What a backup would miss ---------- */
    // Everything the reader made here, one entry for each thing.
    function work() {
      var out = {}, n = R.notes(), b = A.backup(), all = P.all(), each = function (kind, x, used) { Object.keys(x || {}).forEach(function (id) { if (!used || used(x[id])) out[kind + ' ' + id] = x[id]; }); };
      ['record', 'source', 'collection'].forEach(function (k) { R.ids(k).forEach(function (id) { out[k + ' ' + id] = 1; }); });
      P.people().forEach(function (x) { out['person ' + x.id] = 1; }); OAWebSave.list().forEach(function (x) { out['web ' + x.href] = 1; });
      each('note', n); each('project', all); each('work', b.work); each('case', b.cases); each('lesson', b.kept); each('learned', OALearned.all().done);
      each('board', b.boards, function (x) { return x.question || x.claim || list(x.cards).length; });
      return out;
    }
    // Safari deletes what a site stored after seven days of use without a visit (webkit.org/tracking-prevention). Every browser on an iPhone or iPad is built on it.
    var webkit = /iPhone|iPad|iPod/.test(navigator.userAgent) || /Macintosh.*Version\/[\d.]+.*Safari/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
    function safety() {
      var total = Object.keys(work()).length, s = P.since(work()), el = $('w-since'), top = $('w-remind'), moving = document.querySelector('.moving-note');
      var things = many(s.changed, tr('thing has', 'elemento ha'), tr('things have', 'elementos han')), day = s.at ? new Date(s.at).toLocaleDateString(tr('en-US', 'es'), { dateStyle: 'long' }) : '';
      var apple = webkit ? ' ' + tr('Safari, and any browser on an iPhone or iPad, can delete it after seven days of use without a visit to this site.', 'Safari, y cualquier navegador en un iPhone o iPad, puede borrarlo tras siete días de uso sin visitar este sitio.') : '';
      if (el) { el.hidden = !total && !s.at; el.textContent = (s.at ? tr('Last backup from this browser: ', 'Última copia desde este navegador: ') + day + '. ' + (s.changed ? things + ' ' + tr('changed since.', 'cambiado desde entonces.') : tr('Nothing has changed since.', 'Nada ha cambiado desde entonces.')) : tr('No backup has been saved from this browser yet.', 'Aún no se ha guardado ninguna copia desde este navegador.')) + apple; }
      if (!top) return;
      var due = s.changed >= (webkit ? 3 : 5) && (!s.at || Date.now() - s.at > 7 * 864e5) && !s.snoozed && !(moving && moving.offsetParent);
      if (!due) { top.hidden = true; top.innerHTML = ''; return; }
      top.hidden = false; if (top.innerHTML) { $('w-remind-n').textContent = remindLine(s, things, day) + apple; return; }
      top.innerHTML = '<p id="w-remind-n"></p><div class="desk-actions"><button type="button" class="btn primary" data-desk-action="backup">' + tr('Save a backup file', 'Guardar una copia') + '</button><button type="button" class="btn" data-w="later">' + tr('Remind me in a week', 'Recordármelo en una semana') + '</button></div>';
      $('w-remind-n').textContent = remindLine(s, things, day) + apple;
    }
    function remindLine(s, things, day) { return s.at ? things + ' ' + tr('changed since your last backup on ', 'cambiado desde su última copia, del ') + day + '.' : tr('Your work is only in this browser: ', 'Su trabajo está solo en este navegador: ') + many(s.changed, tr('thing', 'elemento'), tr('things', 'elementos')) + tr(', with no backup.', ', sin ninguna copia.'); }

    /* ---------- One document ---------- */
    // Everything on the shelf, or in one project, on the white page that classroom.js prints. The archive's words and the reader's are kept apart.
    function paper(id, style) {
      var p = id ? P.get(id) : null; if (id && !p) return '';
      var N = R.notes(), mine = function (key) { return N[key] ? '<p><b>' + tr('My notes', 'Mis notas') + '</b></p><blockquote>' + esc(N[key]).replace(/\n/g, '<br>') + '</blockquote>' : ''; };
      var flag = function (e) { return e.status === 'published' ? '' : '<p class="p-note">' + tr('This page of the archive is still under review. Check it against its sources before you rely on it.', 'Esta página del archivo aún está en revisión. Compruébela con sus fuentes antes de usarla.') + '</p>'; };
      var bare = function (t) { return String(t || '').replace(/\s*\[s\d+\]/g, ''); }, part = function (title, rows) { return rows.length ? '<h2 class="p-part">' + title + '</h2>' + rows.join('') : ''; }, item = function (title, inner) { return '<section class="p-item"><h3>' + title + '</h3>' + inner + '</section>'; };
      var order = kept('record', p).filter(function (x) { return byId[x]; }).sort(function (a, b) { return (R.startYear(byId[a]) == null ? 1e9 : R.startYear(byId[a])) - (R.startYear(byId[b]) == null ? 1e9 : R.startYear(byId[b])); });
      var records = order.map(function (x) {
        var e = byId[x], s = e.sections || {}, open = list(s.what_is_disputed).map(function (d) { return d && d.question; }).filter(Boolean);
        return item(esc(e.title), '<p><small>' + [when(e), where(e), STRENGTH[e.evidence_strength] ? tr('Evidence', 'Evidencia') + ': ' + STRENGTH[e.evidence_strength].toLowerCase() : ''].filter(Boolean).map(esc).join(' · ') + '</small></p>' + flag(e) + (typeof s.what_happened === 'string' ? '<p lang="en">' + esc(A.sentences(bare(s.what_happened)).slice(0, 3).join(' ')) + '</p>' : '') + (open.length ? '<p lang="en"><b>' + tr('Still in dispute', 'Aún en disputa') + ':</b> ' + open.map(esc).join(' · ') + '</p>' : '') + mine('record:' + x));
      });
      var sources = kept('source', p).map(function (x) { var y = c.sources.get(x); return y ? item(esc(y.source.title || tr('Untitled source', 'Fuente sin título')), '<p><small>' + [y.source.publisher, tr('from the record', 'del registro') + ' ' + y.record.title].filter(Boolean).map(esc).join(' · ') + '</small></p>' + mine('source:' + x)) : ''; }).filter(Boolean);
      var folk = keptPeople(p).map(function (x) { return item(esc(x.name), '<p><small>' + [x.role, x.life].filter(Boolean).map(esc).join(' · ') + '</small></p>' + flag(x) + mine('person:' + x.id)); });
      var other = kept('collection', p).map(function (x) { var y = c.collections.find(function (z) { return z.id === x; }); return y ? item(esc(y.title), '<p>' + esc(y.description) + '</p>' + mine('collection:' + x)) : ''; }).filter(Boolean);
      var webs = keptWebs(p).map(function (x) { return item(esc(x.title), '<p>' + esc(x.line) + '<br><small>' + esc(C.siteUrl(x.href)) + '</small></p>' + mine('web:' + x.href)); });
      var marked = p ? [] : Object.keys(N).filter(function (k) { return k.indexOf('document:') === 0; }).map(function (k) { var y = paperOf(k.slice(9)); return item(esc(y ? y.title : k.slice(9)), mine(k)); });
      var works = cited(style, p); if (!records.length && !sources.length && !folk.length && !other.length && !webs.length && !marked.length && !p) return '';
      return '<p class="p-kicker">' + new Date().toLocaleDateString(tr('en-US', 'es'), { dateStyle: 'long' }) + '</p><h1>' + esc(p ? p.name || tr('Untitled project', 'Proyecto sin nombre') : tr('My research', 'Mi investigación')) + '</h1>' + (p && p.about ? '<p class="p-big">' + esc(p.about).replace(/\n/g, '<br>') + '</p>' : '') +
        part(tr('Records', 'Registros'), records) + part(tr('People', 'Personas'), folk) + part(tr('Sources', 'Fuentes'), sources) + part(tr('Collections', 'Colecciones'), other) + part(tr('Investigations', 'Investigaciones'), webs) + part(tr('Documents', 'Documentos'), marked) +
        (works.length ? '<h2 class="p-part">' + (style === 'mla' ? tr('Works Cited', 'Obras citadas') : style === 'apa' ? tr('References', 'Referencias') : tr('Bibliography', 'Bibliografía')) + '</h2>' + works.map(function (w) { return '<p class="p-cite">' + w + '</p>'; }).join('') : '') +
        '<p class="p-foot">' + tr('The summaries are the archive’s words, shortened. The notes are yours. Open each source and check it before you quote it.', 'Los resúmenes son palabras del archivo, abreviadas. Las notas son suyas. Abra cada fuente y compruébela antes de citarla.') + '</p>';
    }
    function carryOut(action) {
      if (action === 'backup') { saveCopy(); return; }
      var f = $('workspace-format').value;
      if (STYLES.indexOf(f) < 0) { c.exportFiles(toCite().map(function (x) { return x.files; }), f, action === 'download'); return; }
      var html = cited(f).map(function (h) { return '<p>' + h + '</p>'; }).join('');
      if (action === 'download') { R.download(cited(f).map(C.plain).join('\n\n'), 'our-atrocities-citations.txt'); c.msg(tr('Citation file prepared.', 'Archivo de citas preparado.')); }
      else C.copy(html).then(function () { c.msg(tr('Citations copied. Paste them into your document.', 'Citas copiadas. Péguelas en su documento.')); }, function () { c.msg(tr('This browser blocked copying. Use Download instead.', 'Este navegador bloqueó la copia. Use Descargar.')); });
    }

    /* ---------- The page ---------- */
    // Taking something off the shelf keeps its note, and Undo puts it back in the same place.
    function dropped(kind, id) {
      var web = kind === 'web', one = kind === 'person', before = web ? OAWebSave.list() : one ? P.people() : R.ids(kind), st = $('desk-status'); if (web ? !OAWebSave.drop(id) : one ? !P.dropPerson(id) : R.toggle(kind, id) === null) { c.msg(tr('This browser could not save the change.', 'Este navegador no pudo guardar el cambio.')); return; }
      changed(); st.innerHTML = tr('Removed from your shelf.', 'Quitado de su estante.') + ' <button type="button">' + tr('Undo', 'Deshacer') + '</button>';
      st.querySelector('button').addEventListener('click', function () { if (web) OAWebSave.write(before); else if (one) P.writePeople(before); else R.write(R.keys[kind], before); changed(); c.msg(tr('Put back.', 'Restaurado.')); });
      $('w-shelf-bar').querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
    }
    function changed() { A.refreshRooms(); if (here()) { projects(); shelf(); preview(); } }
    /* ---------- The inside of a project ---------- */
    // project-room.js and its styles are fetched the first time a project is opened, so the front of the workspace stays light.
    var inside = null, tried = false;
    function room() { return inside; }
    function add(tag, o, on) { return new Promise(function (done, fail) { var el = document.createElement(tag); el.onload = done; el.onerror = function () { el.remove(); fail(); }; Object.assign(el, o); on.appendChild(el); }); }
    function at(x) { return OWN.replace('js/workspace.js', x); }
    // Answers null when there is nothing to wait for. p: the parts of the address.
    var folio = null;
    function portfolio() { return folio; }
    function fetchFolio() {
      if (folio || tried) { tried = false; return null; }
      return Promise.all([add('link', { rel: 'stylesheet', href: at('css/portfolio.css') }, document.head), add('script', { src: at('js/portfolio.js') }, document.body)]).then(function () {
        folio = folio || OAPortfolio.create({ R: R, P: P, A: A, root: root, work: work, backup: saveCopy, documents: function () { return V.papers().map(function (d) { var x = papers.find(function (p) { return p.id === d.id; }); return x && { at: d.at, title: tr(x.title.en, x.title.es), href: 'documents/' + x.id + '.html' }; }).filter(Boolean); } });
      }).catch(function () { tried = true; c.msg(tr('The portfolio could not be loaded. Check your connection and refresh the page.', 'No se pudo cargar el portafolio. Revise su conexión y actualice la página.')); });
    }
    function fetchRoom(p) {
      if (p[0] === 'portfolio') return fetchFolio();
      if (inside || tried || (p[0] === 'print' ? p[1] : p[0]) !== 'project') { tried = false; return null; }
      return Promise.all([add('link', { rel: 'stylesheet', href: at('css/project-room.css') }, document.head), add('script', { src: at('js/project-room.js') }, document.body)]).then(function () {
        inside = inside || OAProjectRoom.create({ R: R, C: C, P: P, A: A, root: root, msg: c.msg, whole: c.whole, fetchBoard: function () { return window.OAProjectBoard ? Promise.resolve() : add('script', { src: at('js/project-board.js') }, document.body); }, fetchCanvas: function () { return window.OAProjectCanvas ? Promise.resolve() : add('script', { src: at('js/project-canvas.js') }, document.body); }, fetchViews: function () { return window.OAProjectViews ? Promise.resolve() : add('script', { src: at('js/project-views.js') }, document.body); }, fetchTheia: function () { return Promise.all([window.OAProjectTheia ? 0 : add('script', { src: at('js/project-theia.js') }, document.body), window.Theia.research ? 0 : add('script', { src: at('js/theia-research.js') }, document.body)]); },
          fetchLand: function () { return Promise.all([fetch('assets/vendor/countries-110m.json').then(function (r) { if (!r.ok) throw Error('map'); return r.json(); }), window.topojson ? 0 : add('script', { src: 'assets/vendor/topojson-client.min.js' }, document.body)]).then(function (x) { return topojson.feature(x[0], x[0].objects.countries).features; }); }, shelved: shelved, thing: thing, cite: citeOf, record: function (id) { return byId[id]; }, source: function (id, s) { return (c.sources.get(R.sourceId(id, s)) || {}).source; },
          recordOf: function (k) { var id = /^(record|source):/.test(k) ? k.split(':')[1] : ''; return byId[id] ? id : ''; }, save: function (id) { R.toggle('record', id); A.refreshRooms(); } });
      }).catch(function () { tried = true; c.msg(tr('The project could not be loaded. Check your connection and refresh the page.', 'No se pudo cargar el proyecto. Revise su conexión y actualice la página.')); });
    }
    // What a key in a project stands for: its title, its page here, its kind and one line about it.
    function thing(key) {
      var kind = key.split(':')[0], id = key.slice(kind.length + 1), x;
      if (kind === 'record') return (x = byId[id]) && { title: x.title, url: R.recordURL(id), kind: tr('Record', 'Registro'), line: when(x) };
      if (kind === 'source') return (x = c.sources.get(id)) && { title: x.source.title || tr('Untitled source', 'Fuente sin título'), url: R.sourceURL(x.record.id, x.source.id), kind: tr('Source', 'Fuente'), line: x.source.publisher || x.record.title };
      if (kind === 'person') return (x = P.people().find(function (y) { return y.id === id; })) && { title: x.name, url: personURL(id), kind: tr('Person', 'Persona'), line: x.role };
      if (kind === 'collection') return (x = c.collections.find(function (y) { return y.id === id; })) && { title: x.title, url: 'collections.html?collection=' + encodeURIComponent(id), kind: tr('Collection', 'Colección'), line: '' };
      return (x = OAWebSave.list().find(function (y) { return y.href === id; })) && { title: x.title, url: x.href, kind: tr('Investigation', 'Investigación'), line: x.line };
    }
    // The same key as an item for cite.js.
    function citeOf(key) {
      var id = key.slice(key.indexOf(':') + 1), e = /^record:/.test(key) && byId[id], s = /^source:/.test(key) && (c.sources.get(id) || {}).source, log = e ? list(e.changelog) : [];
      return e ? { kind: 'page', title: e.title, date: log.length ? log[log.length - 1].date : '', url: C.siteUrl(R.recordURL(id)) } : s ? { kind: 'source', title: s.title, by: s.publisher, url: R.safeURL(s.url) } : null;
    }
    var clear; new MutationObserver(function () { clearTimeout(clear); if ($('desk-status').textContent) clear = setTimeout(function () { $('desk-status').textContent = ''; }, 10000); }).observe($('desk-status'), { childList: true, characterData: true, subtree: true });
    var here = function () { return A.shown() === 'research'; };
    function render() {
      $('desk-title').textContent = tr('Research Workspace', 'Espacio de investigación'); document.title = $('desk-title').textContent + ' | Our Atrocities';
      $('desk-lead').textContent = tr('Find the evidence. Question it. Build your own case.', 'Encuentre la evidencia. Cuestiónela. Arme su propio caso.');
      var old = back();
      if (old) document.documentElement.dataset.deskVisit = 'back'; else delete document.documentElement.dataset.deskVisit;
      root.innerHTML = '<section class="w-again" id="w-again"></section><section class="w-ways" id="w-ways"' + (old ? ' hidden' : '') + '></section><section class="w-remind" id="w-remind" hidden aria-label="' + tr('Backup', 'Copia de seguridad') + '"></section><section class="w-questions" id="w-questions"></section><section class="w-academy" id="w-academy" hidden></section><section class="w-academy w-laboratory" id="w-laboratory" hidden></section><section class="w-shelf"><header><h2>' + tr('Your shelf', 'Su estante') + '</h2></header><div id="w-projects"></div><div class="w-bar" id="w-shelf-bar"></div><div id="desk-items"></div><p class="w-paper" id="w-paper"></p></section><section class="w-read" id="w-read"></section><section class="w-academy w-documents" id="w-documents" hidden></section><div class="w-carry" id="w-carry"></div><nav class="w-next" aria-label="' + tr('More help with research', 'Más ayuda para investigar') + '">' +
        [['research.html', tr('Where to look next', 'Dónde seguir buscando'), tr('Archives, courts and collections outside this site', 'Archivos, tribunales y colecciones fuera de este sitio')], ['methodology.html', tr('How we grade sources', 'Cómo valoramos las fuentes'), tr('What counts as first-hand, and what does not', 'Qué cuenta como primera mano y qué no')], ['glossary.html', tr('Words you will meet', 'Palabras que encontrará'), tr('Research and legal terms in plain language', 'Términos de investigación y derecho en lenguaje claro')]].map(function (x) { return '<a href="' + x[0] + '"><b>' + x[1] + '</b><span>' + x[2] + '</span></a>'; }).join('') + '</nav>';
      if (/^#investigations/.test(location.hash)) tab = 'investigations'; // the link the Historical Web gives after saving
      ways(); again(); questions(); academy(); laboratory(); projects(); shelf(); reading(); documents(); carry();
      if (tab === 'investigations') root.querySelector('.w-shelf').scrollIntoView();
    }
    function show(el, focus) { el.scrollIntoView({ block: 'start' }); if (focus) focus.focus({ preventScroll: true }); }
    var DO = {
      'new': function () { var w = $('w-ways'), b = root.querySelector('[data-w="new"]'); w.hidden = !w.hidden; b.setAttribute('aria-expanded', String(!w.hidden)); },
      ask: function () { var on = V.desk().hide.indexOf('questions') < 0 && $('w-questions').querySelector('[data-w-q]'); if (on) show($('w-questions'), on); else show($('desk-ask'), $('ask-q')); },
      shelf: function () { openProject(''); show(root.querySelector('.w-shelf'), $('w-shelf-bar').querySelector('button')); },
      name: function () { naming = true; projects(); $('w-new-name').focus(); },
      unname: function () { naming = false; projects(); $('w-projects').querySelector('[data-w="name"]').focus(); },
      'drop-project': dropProject,
      later: function () { P.later(7); safety(); c.msg(tr('We will remind you in a week.', 'Se lo recordaremos en una semana.')); $('desk-title').tabIndex = -1; $('desk-title').focus({ preventScroll: true }); }
    };
    root.addEventListener('submit', function (ev) {
      if (ev.target.id !== 'w-new') return; ev.preventDefault(); var name = $('w-new-name').value.trim(); if (!name) return;
      var id = P.add(name); if (!id) { c.msg(tr('This browser could not save another project.', 'Este navegador no pudo guardar otro proyecto.')); return; }
      openProject(id); $('w-p-about').focus();
    });
    root.addEventListener('click', function (ev) {
      if (!here()) return; var b;
      if ((b = ev.target.closest('[data-desk-tab]'))) { tab = b.dataset.deskTab; limit = 12; shelf(); $('w-shelf-bar').querySelector('[data-desk-tab="' + tab + '"]').focus(); }
      else if ((b = ev.target.closest('[data-desk-action]'))) carryOut(b.dataset.deskAction);
      else if ((b = ev.target.closest('[data-w-drop]'))) dropped(b.dataset.wDrop, b.dataset.id);
      else if ((b = ev.target.closest('[data-w-open]'))) { openProject(b.dataset.wOpen); }
      else if ((b = ev.target.closest('[data-w-board]'))) { ev.preventDefault(); A.openBoard(b.dataset.wBoard); }
      else if ((b = ev.target.closest('[data-w-q]'))) showQuestion(+b.dataset.wQ);
      else if ((b = ev.target.closest('[data-w-ask]'))) { var q = W.questions[+b.dataset.wAsk]; A.ask(es(q, 'q'), q.records.filter(function (id) { return byId[id]; })); }
      else if ((b = ev.target.closest('[data-w-note]'))) showNote(+b.dataset.wNote);
      else if ((b = ev.target.closest('[data-w-dot]'))) { var id = b.dataset.wDot; if (!$('w-r-' + id)) { limit = 1e4; items(); } $('w-r-' + id).scrollIntoView({ block: 'center' }); $('w-r-' + id).focus({ preventScroll: true }); }
      else if ((b = ev.target.closest('[data-w]')) && DO[b.dataset.w]) DO[b.dataset.w]();
      else if (b) { if (b.dataset.w === 'more') { limit = 1e4; items(); } else { compare = !compare; shelf(); $('w-shelf-bar').querySelector('[data-w="compare"]').focus(); } }
    });
    root.addEventListener('input', function (ev) { if (!here()) return; var t = ev.target;
      if (t.id === 'w-find') { find = t.value.trim(); items(); }
      else if (t.id === 'w-p-name' || t.id === 'w-p-about') { if (!P.change(opened, function (p) { p[t.id === 'w-p-name' ? 'name' : 'about'] = t.value; })) c.msg(tr('This browser could not save the change.', 'Este navegador no pudo guardar el cambio.')); else { if (t.id === 'w-p-name') $('w-project').selectedOptions[0].textContent = t.value || tr('Untitled project', 'Proyecto sin nombre'); safety(); } }
      else if (t.dataset.noteKey) safety();
    });
    root.addEventListener('change', function (ev) {
      if (!here()) return; var t = ev.target;
      if (t.id === 'w-project') { openProject(t.value); $('w-project').focus(); }
      else if (t.dataset.wPut) putIn(t);
      else if (t.id === 'w-sort') { sort = t.value; items(); }
      else if (t.id === 'workspace-format') { if (STYLES.indexOf(t.value) >= 0) R.write('oa-cite-style', t.value); preview(); }
      else if (t.dataset.wSide) { var i = +t.dataset.wSide, was = sides[i], other = sides.indexOf(t.value); if (t.value) { if (other >= 0 && was) sides[other] = was; if (other < 0 || was) sides[i] = t.value; } else sides.splice(i, 1); items(); root.querySelector('[data-w-side="' + i + '"]').focus(); }
    });
    V.apply();
    V.listen({
      go: function (room) { location.hash = room; },
      project: function () { var on = function () { DO.name(); $('w-projects').scrollIntoView({ block: 'center' }); }; if (here()) on(); else { window.addEventListener('hashchange', function () { setTimeout(on); }, { once: true }); location.hash = 'research'; } },
      changed: function () { if (here()) again(); }, failed: function () { c.msg(tr('This browser could not save the change.', 'Este navegador no pudo guardar el cambio.')); }
    });
    // The notice that the site is moving (scripts/build_pages.py) stands above every room.
    var copy = document.querySelector('[data-save-copy]'); if (copy) copy.addEventListener('click', saveCopy);
    // Saving from the search keeps the reader's place: only the shelf, the citations and the counts are drawn again.
    document.addEventListener('oa-workspace-change', function (ev) {
      var d = ev.detail || {}; if (d.on && project()) P.put(opened, d.kind + ':' + d.id, true);
      // Ask the browser not to clear this site when space runs low. Firefox would put up a question, so it is left alone there.
      if (d.on && navigator.storage && navigator.storage.persist && !/Firefox/.test(navigator.userAgent)) navigator.storage.persist().catch(function () {});
      changed(); var more = d.on && c.whole(A.needs('')); if (more) more.then(changed);
    });
    // A project that could not be stored goes back to what is stored, and another tab may have changed one.
    P.listen(function (x) { if (x.failed) c.msg(tr('This browser could not save the change.', 'Este navegador no pudo guardar el cambio.')); if (here() && $('w-projects') && (x.failed || !$('w-projects').contains(document.activeElement))) { projects(); shelf(); } });
    // Another tab may have changed the people.
    window.addEventListener('storage', function (ev) { if (here() && (!ev.key || P.keys.indexOf(ev.key) >= 0) && !$('w-projects').contains(document.activeElement)) { projects(); shelf(); } });

    /* ---------- The opening is written in workspace.html, so it is there before the records are ---------- */
    if (R.lang() === 'es') document.querySelectorAll('[data-es]').forEach(function (el) { if (el.id !== 'desk-title' && el.id !== 'desk-lead') { if (el.placeholder) el.placeholder = el.dataset.es; else el.textContent = el.dataset.es; } });
    var q = $('ask-q'), form = $('desk-ask'), wait;
    q.addEventListener('input', function () { clearTimeout(wait); wait = setTimeout(function () { hits(q.value.trim()); }, 120); });
    form.addEventListener('submit', function (ev) { ev.preventDefault(); if (q.value.trim()) location.href = 'index.html?q=' + encodeURIComponent(q.value.trim()); });
    form.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') { q.value = ''; hits(''); q.focus(); } });
    form.addEventListener('click', function (ev) { var b = ev.target.closest('[data-ask]'); if (b) { q.value = b.textContent; hits(q.value); q.focus(); } });
    // The search file is fetched when the reader reaches for the box, so the first answer comes quickly.
    q.addEventListener('focus', function () { if (window.Theia && Theia.people) Theia.people('').catch(function () {}); }, { once: true });
    form.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-w-person]'), p = b && folk[b.dataset.wPerson]; if (!p) return;
      var on = !P.hasPerson(p.id); if (!(on ? P.addPerson(p) : P.dropPerson(p.id))) { c.msg(tr('This browser could not save the change.', 'Este navegador no pudo guardar el cambio.')); return; }
      b.outerHTML = personButton(p); form.querySelector('[data-w-person="' + p.id + '"]').focus();
      document.dispatchEvent(new CustomEvent('oa-workspace-change', { detail: { kind: 'person', id: p.id, on: on } }));
    });
    if (q.value.trim()) hits(q.value.trim());
    return { render: render, paper: paper, work: work, room: room, portfolio: portfolio, fetchRoom: fetchRoom };
  } };
})();
