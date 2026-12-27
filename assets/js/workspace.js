/* The front of the Research Workspace (workspace.html, "My research"): search, questions to start from, unfinished work,
   the shelf of saved records, how to read a document, citations and the backup file.
   research-desk.js loads the records and calls OAWorkspace.create(). The other rooms are in classroom.js and cases.js.
   The questions, the marked document and the case pictures are in data/workspace.json. Nothing here leaves the browser. */
(function () {
  'use strict';
  window.OAWorkspace = { create: function (c) {
    var R = window.OAResearch, C = window.OACite, A = window.OAClassroom, esc = R.esc, tr = R.tr, root = c.root, W = c.data || {};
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
    function hits(q) {
      var el = $('ask-hits'), found = q ? A.find(q, 6) : [];
      el.hidden = !q;
      el.innerHTML = !q ? '' : found.map(function (e) {
        return '<article><div class="w-thumb">' + picture(e.id) + '</div><div><h2><a href="' + R.recordURL(e.id) + '">' + esc(e.title) + '</a></h2><p>' + esc(when(e)) + ' ' + review(e) + '</p></div><div class="w-do">' + boardLink(e.id) + R.saveButton('record', e.id, tr('Save', 'Guardar')) + '</div></article>';
      }).join('') + (found.length ? '<p class="ask-all"><a href="index.html?q=' + encodeURIComponent(q) + '">' + tr('See every match in the Evidence Vault', 'Ver todo en la Bóveda de evidencias') + '</a></p>' : '<p class="ask-all">' + tr('No record matches. Try a place, a year or fewer words.', 'Ningún registro coincide. Pruebe un lugar, un año o menos palabras.') + '</p>');
      $('ask-said').textContent = q ? many(found.length, tr('record shown', 'registro mostrado'), tr('records shown', 'registros mostrados')) : '';
    }

    /* ---------- Unfinished work ---------- */
    function again() {
      var x = A.recent().slice(0, 3);
      $('w-again').hidden = !x.length;
      $('w-again').innerHTML = x.length ? '<h2>' + tr('Pick up where you left off', 'Continúe donde lo dejó') + '</h2><ul>' + x.map(function (y) {
        return '<li><a href="' + esc(y.href) + '"' + (y.board ? ' data-w-board="' + esc(y.board) + '"' : '') + '><span>' + esc(y.kind) + '</span><b>' + esc(y.title) + '</b><small>' + esc(y.line) + '</small></a></li>';
      }).join('') + '</ul>' : '';
    }

    /* ---------- Questions ---------- */
    function questions() {
      var Q = list(W.questions); if (!Q.length) { $('w-questions').hidden = true; return; }
      $('w-questions').innerHTML = '<header><h2>' + tr('Start with a question', 'Empiece con una pregunta') + '</h2><p>' + tr('Each one opens an evidence board with four records ready to read.', 'Cada una abre un tablero de evidencias con cuatro registros listos para leer.') + '</p></header><ol style="--n:' + Q.length + '">' + Q.map(function (q, i) {
        var on = i === open, p = q.photo;
        return '<li><button type="button" data-w-q="' + i + '" aria-expanded="' + on + '" aria-controls="w-q-' + i + '">' + esc(es(q, 'q')) + '</button><div class="w-q" id="w-q-' + i + '"' + (on ? '' : ' hidden') + '><figure><div class="w-pic"><img src="' + esc(p.src) + '" alt="' + esc(p.alt) + '" loading="lazy" style="object-position:' + esc(p.at || '50% 40%') + ';transform:scale(' + (+p.zoom || 1) + ')"></div><figcaption>' + esc(p.caption) + ' <a href="' + esc(R.safeURL(p.link)) + '" target="_blank" rel="noopener noreferrer">' + esc(p.credit) + '</a></figcaption></figure><div><p class="w-look"><b>' + tr('Look for', 'Busque') + '</b> ' + esc(es(q, 'look')) + '</p><ul>' + q.records.map(function (id) { var e = byId[id]; return e ? '<li><a href="' + R.recordURL(id) + '">' + esc(e.title) + '</a><span>' + esc(when(e)) + '</span></li>' : ''; }).join('') + '</ul><button type="button" class="btn primary" data-w-ask="' + i + '">' + tr('Start this question', 'Empezar esta pregunta') + '</button></div></div></li>';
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
      return '<details class="w-note"><summary>' + (t ? '<span>' + tr('Note', 'Nota') + ':</span> ' + esc(t.replace(/\s+/g, ' ').slice(0, 90)) + (t.length > 90 ? '…' : '') : tr('Add a note', 'Añadir una nota')) + '</summary>' + c.noteBox(key).replace('<textarea ', '<textarea aria-label="' + esc(tr('Notes on', 'Notas sobre') + ' ' + label) + '" ') + '</details>';
    }
    // Saved most recently first, unless the reader asks for another order.
    function savedRecords() {
      var x = R.ids('record').reverse().map(function (id) { return byId[id] || { id: id, gone: true, title: id }; }).filter(function (e) { return match([e.title, where(e), when(e), R.notes()['record:' + e.id] || ''].join(' ')); });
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
      var all = R.ids('record').filter(function (id) { return byId[id]; }).reverse();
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
      if (tab === 'notes') return '<p class="empty">' + tr('Notes you write on a saved record or source gather here.', 'Las notas que escriba sobre un registro o una fuente se reúnen aquí.') + '</p>';
      if (tab === 'sources') return '<p class="empty">' + tr('Open any source in a record and press “Save to workspace”.', 'Abra cualquier fuente de un registro y pulse «Guardar».') + '</p>';
      if (tab === 'collections') return '<p class="empty"><a href="index.html#themes">' + tr('Browse the Evidence Vault by theme', 'Explore la Bóveda de evidencias por tema') + '</a> ' + tr('and save the ones you want to come back to.', 'y guarde las que quiera volver a ver.') + '</p>';
      if (tab === 'investigations') return '<p class="empty"><a href="web.html">' + tr('Open the Historical Web', 'Abrir la Red histórica') + '</a> ' + tr('and press “Save” on a map, a path or a single connection. It opens here again exactly as you left it.', 'y pulse «Save» en un mapa, un recorrido o una conexión. Aquí se vuelve a abrir tal como lo dejó.') + '</p>';
      return '<div class="w-first"><div><h3>' + tr('Your shelf is empty', 'Su estante está vacío') + '</h3><p>' + tr('Press “Save to workspace” on any record in the archive and it waits here, with room for your notes. Or begin with one of these.', 'Pulse «Guardar» en cualquier registro y le esperará aquí, con espacio para sus notas. O empiece con uno de estos.') + '</p><p><a href="index.html">' + tr('Open the Evidence Vault', 'Abrir la Bóveda de evidencias') + '</a> <a href="atlas.html">' + tr('Explore the globe', 'Explorar el globo') + '</a></p></div><ul>' + list(W.starters).map(function (id) { var e = byId[id]; return e ? '<li><div class="w-thumb">' + picture(id) + '</div><h4><a href="' + R.recordURL(id) + '">' + esc(e.title) + '</a></h4><p>' + esc(when(e)) + '</p>' + R.saveButton('record', id, tr('Save to workspace', 'Guardar')) + '</li>' : ''; }).join('') + '</ul></div>';
    }
    function items() {
      var html = '', n = R.notes(), more = '';
      if (tab === 'records') { var rows = savedRecords(); if (compare && R.ids('record').filter(function (id) { return byId[id]; }).length > 1) html = sideBySide(); else { html = strip(rows) + rows.slice(0, limit).map(recordRow).join(''); if (rows.length > limit) more = '<button type="button" class="btn w-more" data-w="more">' + tr('Show', 'Mostrar') + ' ' + (rows.length - limit) + ' ' + tr('more', 'más') + '</button>'; } }
      if (tab === 'collections') html = R.ids('collection').map(function (id) { return c.collections.find(function (x) { return x.id === id; }); }).filter(function (x) { return x && match(x.title + ' ' + x.description); }).map(function (x) { return '<article class="desk-item"><div class="w-what"><h3><a href="collections.html?collection=' + encodeURIComponent(x.id) + '">' + esc(x.title) + '</a></h3><p>' + esc(x.description) + '</p>' + noteFold('collection:' + x.id, x.title) + '</div><div class="w-do">' + dropButton('collection', x.id) + '</div></article>'; }).join('');
      if (tab === 'sources') html = R.ids('source').reverse().map(function (id) { var p = c.sources.get(id); if (!p) return match(id) ? '<article class="desk-item is-gone"><p>' + esc(id) + '. ' + tr('This source is no longer in the archive.', 'Esta fuente ya no está en el archivo.') + '</p>' + dropButton('source', id) + '</article>' : ''; var s = p.source, e = p.record; return match([s.title, s.publisher, e.title].join(' ')) ? '<article class="desk-item"><div class="w-what"><h3><a href="' + R.sourceURL(e.id, s.id) + '">' + esc(s.title || tr('Untitled source', 'Fuente sin título')) + '</a></h3><p>' + [s.publisher, s.tier === 1 ? tr('First-hand', 'De primera mano') : ''].filter(Boolean).map(esc).join(' · ') + '</p><p>' + tr('From', 'De') + ' <a href="' + R.recordURL(e.id) + '">' + esc(e.title) + '</a></p>' + noteFold('source:' + id, s.title || '') + '</div><div class="w-do">' + boardLink(e.id) + dropButton('source', id) + '</div></article>' : ''; }).join('');
      if (tab === 'investigations') html = OAWebSave.list().reverse().filter(function (x) { return match([x.title, x.line, n['web:' + x.href] || ''].join(' ')); }).map(function (x) {
        return '<article class="desk-item"><div class="w-what"><h3><a href="' + esc(x.href) + '">' + esc(x.title) + '</a></h3><p>' + esc(x.line) + '</p>' + (x.at ? '<p>' + tr('Saved', 'Guardado') + ' ' + new Date(x.at + 'T12:00').toLocaleDateString(tr('en-US', 'es'), { dateStyle: 'long' }) + '</p>' : '') + noteFold('web:' + x.href, x.title) + '</div><div class="w-do"><a href="' + esc(x.href) + '">' + tr('Open in the Historical Web', 'Abrir en la Red histórica') + '</a>' + dropButton('web', x.href) + '</div></article>';
      }).join('');
      if (tab === 'notes') html = Object.keys(n).map(function (k) { var kind = k.split(':')[0], id = k.slice(kind.length + 1), x = kind === 'web' ? OAWebSave.list().find(function (y) { return y.href === id; }) : kind === 'record' ? byId[id] : kind === 'collection' ? c.collections.find(function (y) { return y.id === id; }) : (c.sources.get(id) || {}).source, name = x && x.title || id, link = kind === 'web' ? id : kind === 'record' ? R.recordURL(id) : kind === 'collection' ? 'collections.html?collection=' + encodeURIComponent(id) : x ? R.sourceURL(id.split(':')[0], id.slice(id.indexOf(':') + 1)) : ''; return match(name + ' ' + n[k]) ? '<article class="desk-item"><div class="w-what"><h3>' + (x ? '<a href="' + esc(link) + '">' + esc(name) + '</a>' : esc(name)) + '</h3>' + c.noteBox(k) + '</div></article>' : ''; }).join('');
      $('desk-items').innerHTML = html ? html + more : emptyShelf();
    }
    function shelf() {
      var n = { records: R.ids('record').length, sources: R.ids('source').length, collections: R.ids('collection').length, investigations: OAWebSave.list().length, notes: Object.keys(R.notes()).length }, any = n.records + n.sources + n.collections + n.investigations + n.notes;
      var tabs = [['records', tr('Records', 'Registros')], ['sources', tr('Sources', 'Fuentes')], ['collections', tr('Collections', 'Colecciones')], ['investigations', tr('Investigations', 'Investigaciones')], ['notes', tr('Notes', 'Notas')]];
      $('w-shelf-bar').innerHTML = '<div role="group" class="w-tabs" aria-label="' + tr('What to show', 'Qué mostrar') + '">' + tabs.map(function (t) { return '<button type="button" data-desk-tab="' + t[0] + '" aria-pressed="' + (tab === t[0]) + '">' + t[1] + ' <span>' + n[t[0]] + '</span></button>'; }).join('') + '</div>' +
        (any ? '<div class="w-sift"><input type="search" id="w-find" value="' + esc(find) + '" aria-label="' + tr('Search what you saved', 'Buscar en lo guardado') + '" placeholder="' + tr('Search what you saved', 'Buscar en lo guardado') + '">' + (tab === 'records' && n.records > 1 ? '<label class="w-sort"' + (compare ? ' hidden' : '') + '><span class="oa-sr">' + tr('Order', 'Orden') + '</span><select id="w-sort">' + [['saved', tr('Last saved first', 'Últimos guardados')], ['year', tr('Oldest event first', 'Hecho más antiguo')], ['title', tr('A to Z', 'De la A a la Z')]].map(function (o) { return '<option value="' + o[0] + '"' + (sort === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label><button type="button" class="btn" data-w="compare" aria-pressed="' + compare + '">' + tr('Compare side by side', 'Comparar lado a lado') + '</button>' : '') + '</div>' : '');
      items();
    }

    /* ---------- Reading a document ---------- */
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
    function toCite() {
      return R.ids('record').map(function (id) { var e = byId[id]; if (!e) return null; var log = list(e.changelog); return { files: R.recordItem(e), page: { kind: 'page', title: e.title, date: log.length ? log[log.length - 1].date : '', url: C.siteUrl(R.recordURL(id)) } }; })
        .concat(R.ids('source').map(function (id) { var p = c.sources.get(id), s = p && p.source; return p && { files: R.sourceItem(p.record, s), page: { kind: 'source', title: s.title, by: s.publisher, url: s.url } }; })).filter(Boolean);
    }
    function cited(style) { return toCite().map(function (x) { return C.format(x.page, style); }).sort(function (a, b) { return C.plain(a).replace(/^[“"]/, '').localeCompare(C.plain(b).replace(/^[“"]/, '')); }); }
    function preview() {
      var f = $('workspace-format').value, x = toCite(), el = $('w-cites'); $('w-cite-do').hidden = !x.length;
      if (!x.length) { el.innerHTML = '<p class="w-blank">' + tr('Save a record or a source and its citation is written here for you.', 'Guarde un registro o una fuente y su cita se escribirá aquí.') + '</p>'; return; }
      el.innerHTML = STYLES.indexOf(f) >= 0 ? cited(f).map(function (h) { return '<p>' + h + '</p>'; }).join('') : '<pre>' + esc(R.cite(x.map(function (y) { return y.files; }), f)) + '</pre>';
    }
    function carry() {
      var style = R.read('oa-cite-style', 'mla'), names = C.styles.concat([['plain', tr('With dates checked', 'Con fechas de revisión')], ['bibtex', 'BibTeX'], ['ris', 'RIS (Zotero, EndNote)']]); if (!names.some(function (s) { return s[0] === style; })) style = 'mla';
      $('w-carry').innerHTML = '<section class="w-cite"><header><h2>' + tr('Your citations, written for you', 'Sus citas, ya escritas') + '</h2><label><span class="oa-sr">' + tr('Citation style', 'Estilo de cita') + '</span><select id="workspace-format">' + names.map(function (s) { return '<option value="' + s[0] + '"' + (s[0] === style ? ' selected' : '') + '>' + s[1] + '</option>'; }).join('') + '</select></label></header><div id="w-cites" class="w-cites" tabindex="0" role="region" aria-label="' + tr('Citations', 'Citas') + '"></div><div class="desk-actions" id="w-cite-do"><button type="button" class="btn primary" data-desk-action="copy">' + tr('Copy them all', 'Copiar todas') + '</button><button type="button" class="btn" data-desk-action="download">' + tr('Download', 'Descargar') + '</button></div></section>' +
        '<section class="w-backup"><h2>' + tr('Keep your work safe', 'Proteja su trabajo') + '</h2><p>' + tr('Everything here is stored in this browser and nowhere else. We cannot see it, and we cannot bring it back if the browser is cleared.', 'Todo se guarda en este navegador y en ningún otro lugar. No podemos verlo ni recuperarlo si se borran los datos del navegador.') + '</p><p>' + tr('A backup file holds your records, notes, boards, cases and assignments. Open it on another computer to carry on there.', 'Una copia guarda sus registros, notas, tableros, casos y tareas. Ábrala en otra computadora para continuar allí.') + '</p><div class="desk-actions"><button type="button" class="btn primary" data-desk-action="backup">' + tr('Save a backup file', 'Guardar una copia') + '</button><label class="btn desk-file">' + tr('Open a backup file', 'Abrir una copia') + '<input type="file" id="desk-import" accept="application/json,.json"></label></div><p>' + tr('On a shared computer, save a backup and then', 'En una computadora compartida, guarde una copia y luego') + ' <a href="workspace.html#assignments">' + tr('clear your school work', 'borre su trabajo escolar') + '</a>.</p></section>';
      preview();
      $('desk-import').addEventListener('change', function () { c.importFile(this.files[0]); });
    }
    function saveCopy() { R.download(JSON.stringify({ version: 1, saved: { record: R.ids('record'), collection: R.ids('collection'), source: R.ids('source') }, investigations: OAWebSave.list(), notes: R.notes(), classroom: A.backup() }, null, 2), 'our-atrocities-workspace.json', 'application/json'); c.msg(tr('Backup file saved.', 'Copia guardada.')); }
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
      var web = kind === 'web', before = web ? OAWebSave.list() : R.ids(kind), st = $('desk-status'); if (web ? !OAWebSave.drop(id) : R.toggle(kind, id) === null) { c.msg(tr('This browser could not save the change.', 'Este navegador no pudo guardar el cambio.')); return; }
      changed(); st.innerHTML = tr('Removed from your shelf.', 'Quitado de su estante.') + ' <button type="button">' + tr('Undo', 'Deshacer') + '</button>';
      st.querySelector('button').addEventListener('click', function () { if (web) OAWebSave.write(before); else R.write(R.keys[kind], before); changed(); c.msg(tr('Put back.', 'Restaurado.')); });
      $('w-shelf-bar').querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
    }
    function changed() { A.refreshRooms(); if (here()) { shelf(); preview(); } }
    var clear; new MutationObserver(function () { clearTimeout(clear); if ($('desk-status').textContent) clear = setTimeout(function () { $('desk-status').textContent = ''; }, 10000); }).observe($('desk-status'), { childList: true, characterData: true, subtree: true });
    var here = function () { return A.shown() === 'research'; };
    function render() {
      $('desk-title').textContent = tr('Research Workspace', 'Espacio de investigación'); document.title = $('desk-title').textContent + ' | Our Atrocities';
      $('desk-lead').textContent = tr('Find the evidence. Question it. Build your own case.', 'Encuentre la evidencia. Cuestiónela. Arme su propio caso.');
      root.innerHTML = '<section class="w-again" id="w-again"></section><section class="w-questions" id="w-questions"></section><section class="w-shelf"><header><h2>' + tr('Your shelf', 'Su estante') + '</h2></header><div class="w-bar" id="w-shelf-bar"></div><div id="desk-items"></div></section><section class="w-read" id="w-read"></section><div class="w-carry" id="w-carry"></div><nav class="w-next" aria-label="' + tr('More help with research', 'Más ayuda para investigar') + '">' +
        [['research.html', tr('Where to look next', 'Dónde seguir buscando'), tr('Archives, courts and collections outside this site', 'Archivos, tribunales y colecciones fuera de este sitio')], ['methodology.html', tr('How we grade sources', 'Cómo valoramos las fuentes'), tr('What counts as first-hand, and what does not', 'Qué cuenta como primera mano y qué no')], ['glossary.html', tr('Words you will meet', 'Palabras que encontrará'), tr('Research and legal terms in plain language', 'Términos de investigación y derecho en lenguaje claro')]].map(function (x) { return '<a href="' + x[0] + '"><b>' + x[1] + '</b><span>' + x[2] + '</span></a>'; }).join('') + '</nav>';
      if (/^#investigations/.test(location.hash)) tab = 'investigations'; // the link the Historical Web gives after saving
      again(); questions(); shelf(); reading(); carry();
      if (tab === 'investigations') root.querySelector('.w-shelf').scrollIntoView();
    }
    root.addEventListener('click', function (ev) {
      if (!here()) return; var b;
      if ((b = ev.target.closest('[data-desk-tab]'))) { tab = b.dataset.deskTab; limit = 12; shelf(); $('w-shelf-bar').querySelector('[data-desk-tab="' + tab + '"]').focus(); }
      else if ((b = ev.target.closest('[data-desk-action]'))) carryOut(b.dataset.deskAction);
      else if ((b = ev.target.closest('[data-w-drop]'))) dropped(b.dataset.wDrop, b.dataset.id);
      else if ((b = ev.target.closest('[data-w-board]'))) { ev.preventDefault(); A.openBoard(b.dataset.wBoard); }
      else if ((b = ev.target.closest('[data-w-q]'))) showQuestion(+b.dataset.wQ);
      else if ((b = ev.target.closest('[data-w-ask]'))) { var q = W.questions[+b.dataset.wAsk]; A.ask(es(q, 'q'), q.records.filter(function (id) { return byId[id]; })); }
      else if ((b = ev.target.closest('[data-w-note]'))) showNote(+b.dataset.wNote);
      else if ((b = ev.target.closest('[data-w-dot]'))) { var id = b.dataset.wDot; if (!$('w-r-' + id)) { limit = 1e4; items(); } $('w-r-' + id).scrollIntoView({ block: 'center' }); $('w-r-' + id).focus({ preventScroll: true }); }
      else if ((b = ev.target.closest('[data-w]'))) { if (b.dataset.w === 'more') { limit = 1e4; items(); } else { compare = !compare; shelf(); $('w-shelf-bar').querySelector('[data-w="compare"]').focus(); } }
    });
    root.addEventListener('input', function (ev) { if (here() && ev.target.id === 'w-find') { find = ev.target.value.trim(); items(); } });
    root.addEventListener('change', function (ev) {
      if (!here()) return; var t = ev.target;
      if (t.id === 'w-sort') { sort = t.value; items(); }
      else if (t.id === 'workspace-format') { if (STYLES.indexOf(t.value) >= 0) R.write('oa-cite-style', t.value); preview(); }
      else if (t.dataset.wSide) { var i = +t.dataset.wSide, was = sides[i], other = sides.indexOf(t.value); if (t.value) { if (other >= 0 && was) sides[other] = was; if (other < 0 || was) sides[i] = t.value; } else sides.splice(i, 1); items(); root.querySelector('[data-w-side="' + i + '"]').focus(); }
    });
    // The notice that the site is moving (scripts/build_pages.py) stands above every room.
    var copy = document.querySelector('[data-save-copy]'); if (copy) copy.addEventListener('click', saveCopy);
    // Saving from the search keeps the reader's place: only the shelf, the citations and the counts are drawn again.
    document.addEventListener('oa-workspace-change', changed);

    /* ---------- The opening is written in workspace.html, so it is there before the records are ---------- */
    if (R.lang() === 'es') document.querySelectorAll('[data-es]').forEach(function (el) { if (el.id !== 'desk-title' && el.id !== 'desk-lead') { if (el.placeholder) el.placeholder = el.dataset.es; else el.textContent = el.dataset.es; } });
    var q = $('ask-q'), form = $('desk-ask'), wait;
    q.addEventListener('input', function () { clearTimeout(wait); wait = setTimeout(function () { hits(q.value.trim()); }, 120); });
    form.addEventListener('submit', function (ev) { ev.preventDefault(); if (q.value.trim()) location.href = 'index.html?q=' + encodeURIComponent(q.value.trim()); });
    form.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') { q.value = ''; hits(''); q.focus(); } });
    form.addEventListener('click', function (ev) { var b = ev.target.closest('[data-ask]'); if (b) { q.value = b.textContent; hits(q.value); q.focus(); } });
    if (q.value.trim()) hits(q.value.trim());
    return { render: render };
  } };
})();
