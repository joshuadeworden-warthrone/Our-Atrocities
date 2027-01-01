/* One research project, from the question to a cited report (workspace.html#project/<id>/<part>).
   workspace.js fetches this file and project-room.css the first time a project is opened. Every part reads and writes the one shape in project-shape.js,
   through projects.js, and keeps no copy of its own. docs/project-room.md explains the parts and what the counts mean. */
(function () {
  'use strict';
  window.OAProjectRoom = { create: function (c) {
    var R = c.R, C = c.C, P = c.P, A = c.A, root = c.root, esc = R.esc, tr = R.tr, pid = '', part = 'question', from = '', $ = function (id) { return document.getElementById(id); };
    var list = function (x) { return Array.isArray(x) ? x : []; }, uid = function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }, now = function () { return P.get(pid); };
    var day = function (t) { return t ? new Date(t).toLocaleDateString(tr('en-US', 'es'), { dateStyle: 'long' }) : ''; }, lines = function (t) { return esc(t).replace(/\n/g, '<br>'); }, short = function (t, n) { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1) + '…' : t; };
    var PARTS = [['question', tr('Question', 'Pregunta')], ['ideas', tr('Possible answers', 'Respuestas posibles')], ['sources', tr('Sources', 'Fuentes')], ['evidence', tr('Evidence', 'Evidencia')], ['claims', tr('Claims', 'Afirmaciones')], ['conclusions', tr('Conclusions', 'Conclusiones')], ['board', tr('Board', 'Tablero')], ['theia', tr('Ask Theia', 'Preguntar a Theia')], ['tasks', tr('Tasks', 'Tareas')], ['journal', tr('Journal', 'Diario')], ['report', tr('Report', 'Informe')], ['history', tr('Earlier versions', 'Versiones anteriores')]];
    var STATE = { open: tr('Still open', 'Sigue abierta'), supported: tr('Supported so far', 'Respaldada por ahora'), weakened: tr('Weakened', 'Debilitada'), 'set-aside': tr('Set aside', 'Descartada') };
    // The nine connections: what evidence does for a claim, and how the board says it from either end.
    var KIND = {
      supports: [tr('Supports it', 'La apoya'), tr('Supports', 'Apoya'), tr('Is supported by', 'Recibe apoyo de')], contradicts: [tr('Contradicts it', 'La contradice'), tr('Contradicts', 'Contradice'), tr('Is contradicted by', 'Tiene en contra')],
      qualifies: [tr('Limits it', 'La matiza'), tr('Limits', 'Matiza'), tr('Is limited by', 'Está matizada por')], context: [tr('Gives background', 'Da contexto'), tr('Gives background to', 'Da contexto a'), tr('Has background in', 'Tiene contexto en')],
      derived: [tr('Is derived from it', 'Deriva de ella'), tr('Is derived from', 'Deriva de'), tr('Is the origin of', 'Es el origen de')], references: [tr('Refers to it', 'La menciona'), tr('Refers to', 'Menciona'), tr('Is referred to by', 'La menciona')],
      corroborates: [tr('Independently corroborates it', 'La corrobora de forma independiente'), tr('Independently corroborates', 'Corrobora de forma independiente'), tr('Is independently corroborated by', 'Tiene corroboración independiente de')],
      verify: [tr('May bear on it, requires verification', 'Podría tener relación, requiere verificación'), tr('May bear on', 'Podría tener relación con'), tr('May be affected by', 'Podría depender de')], related: [tr('Potentially related', 'Posiblemente relacionada'), tr('Is potentially related to', 'Posiblemente relacionada con'), tr('Is potentially related to', 'Posiblemente relacionada con')]
    };
    // These two say that something is not known yet, so they never count as evidence and are marked everywhere.
    var UNSURE = { verify: 1, related: 1 }, BACKS = ['supports', 'corroborates'], HOW = Object.keys(KIND).map(function (k) { return [k, KIND[k][0]]; });
    var FIELDS = [['title', tr('Title of the source', 'Título de la fuente'), 500], ['author', tr('Who said or wrote it', 'Quién lo dijo o escribió'), 300], ['date', tr('Date', 'Fecha'), 120], ['page', tr('Page', 'Página'), 120], ['link', tr('Link', 'Enlace'), 1900], ['rights', tr('Rights', 'Derechos'), 1000]];
    var COULD_NOT = tr('This browser could not save the change.', 'Este navegador no pudo guardar el cambio.'), UNNAMED = tr('Untitled project', 'Proyecto sin nombre');

    // The kinds of investigation: what each is for, the parts it does not need, and four first steps.
    var KINDS = {
      event: { name: tr('A historical event', 'Un hecho histórico'), line: tr('What happened, to whom, and who was responsible', 'Qué ocurrió, a quién y quién fue responsable'), without: [], steps: [tr('Write down when and where it happened, and who says so', 'Anotar cuándo y dónde ocurrió, y quién lo dice'), tr('Find accounts from at least two sides', 'Encontrar relatos de al menos dos partes'), tr('Note where the accounts disagree', 'Anotar en qué discrepan los relatos'), tr('Ask whose account is missing', 'Preguntar de quién falta el relato')] },
      claim: { name: tr('Check a claim', 'Comprobar una afirmación'), line: tr('Something you heard or read, and whether it holds up', 'Algo que oyó o leyó, y si se sostiene'), without: ['ideas', 'journal'], steps: [tr('Write the claim exactly as it was made, and who made it', 'Escribir la afirmación tal como se hizo y quién la hizo'), tr('Find the earliest source for it', 'Encontrar su fuente más antigua'), tr('Look for evidence against it', 'Buscar evidencia en contra'), tr('Say what would settle it, if nothing does yet', 'Decir qué la resolvería, si nada lo hace aún')] },
      source: { name: tr('Read one document', 'Leer un documento'), line: tr('Who made it, why, and what it can and cannot show', 'Quién lo hizo, por qué, y qué puede mostrar y qué no'), without: ['ideas'], steps: [tr('Find out who made it, when and for whom', 'Averiguar quién lo hizo, cuándo y para quién'), tr('Pick out the words that matter most', 'Elegir las palabras que más importan'), tr('Check what it says against another source', 'Contrastar lo que dice con otra fuente'), tr('Note what it leaves out', 'Anotar lo que omite')] },
      open: { name: tr('Open-ended', 'Abierta'), line: tr('Every part, in any order', 'Todas las partes, en cualquier orden'), without: [], steps: [] }
    };
    var HOLDS = { ideas: 'hypotheses', journal: 'journal' };
    // A part that the kind does not need is left out, unless it has work in it.
    function shown(p) { var not = p.template ? KINDS[p.template].without : []; return PARTS.filter(function (x) { return not.indexOf(x[0]) < 0 || list(p[HOLDS[x[0]]]).length; }); }
    function kind(k) { set(function (p) { p.template = k; if (!list(p.tasks).length) p.tasks = KINDS[k].steps.map(function (t) { return { id: uid(), text: t, at: Date.now() }; }); }); }

    /* ---------- What the project says about itself ---------- */
    var question = function (p) { var q = list(p.questions); return q.length ? q[q.length - 1].text : ''; };
    var filled = function (p, l) { return list(p[l]).filter(function (x) { return (x.text || '').trim(); }); };
    // The evidence tied to a claim, each with how it bears on it.
    function tied(p, id) { return list(p.connections).filter(function (x) { return x.to === id && KIND[x.kind]; }).map(function (x) { return { tie: x, e: list(p.evidence).find(function (e) { return e.id === x.from; }) }; }).filter(function (x) { return x.e; }); }
    var bears = function (p, id, kind) { return tied(p, id).some(function (x) { return kind === 'supports' ? BACKS.indexOf(x.tie.kind) >= 0 : x.tie.kind === kind; }); }, known = function (p, id) { return tied(p, id).some(function (x) { return !UNSURE[x.tie.kind]; }); };
    var examined = function (p, key) { return list(p.sources).some(function (s) { return s.key === key && s.state === 'examined'; }); };
    // What an evidence card does not say. The archive's own pages have no author, date or page to give.
    function gaps(e) { return /^record:/.test(e.source || '') ? [] : FIELDS.slice(0, 4).filter(function (f) { return !e[f[0]]; }).map(function (f) { return f[1].toLowerCase(); }); }
    var shaky = function (p, x) { var on = list(x.claims).filter(function (id) { return filled(p, 'claims').some(function (y) { return y.id === id; }); }); return !on.length || on.some(function (id) { return !bears(p, id, 'supports') || bears(p, id, 'contradicts'); }); };
    // Counts of real things, each with the part it is found in. Never a score.
    function counts(p) {
      var on = shown(p).map(function (x) { return x[0]; }), claims = filled(p, 'claims'), done = p.items.filter(function (k) { return examined(p, k); }).length;
      return [['sources', tr('Sources examined', 'Fuentes examinadas'), done, true], ['sources', tr('Sources waiting', 'Fuentes en espera'), p.items.length - done],
        ['claims', tr('Claims with no evidence', 'Afirmaciones sin evidencia'), claims.filter(function (x) { return !known(p, x.id); }).length], ['claims', tr('Claims with conflicting evidence', 'Afirmaciones con evidencia en conflicto'), claims.filter(function (x) { return bears(p, x.id, 'supports') && bears(p, x.id, 'contradicts'); }).length],
        ['ideas', tr('Possible answers still open', 'Respuestas posibles abiertas'), filled(p, 'hypotheses').filter(function (x) { return !x.state || x.state === 'open'; }).length], ['evidence', tr('Evidence with details missing', 'Evidencia con datos que faltan'), list(p.evidence).filter(function (e) { return gaps(e).length; }).length],
        ['conclusions', tr('Conclusions to check', 'Conclusiones por comprobar'), filled(p, 'conclusions').filter(function (x) { return shaky(p, x); }).length], ['tasks', tr('Tasks left', 'Tareas pendientes'), filled(p, 'tasks').filter(function (x) { return !x.done; }).length]].filter(function (x) { return on.indexOf(x[0]) >= 0; });
    }

    /* ---------- Changing it ---------- */
    function set(fn) { if ($('desk-status').textContent) c.msg(''); var ok = P.change(pid, fn); if (!ok) c.msg(COULD_NOT); return ok; }
    function add(l, row) { row = Object.assign({ id: uid(), at: Date.now() }, row); set(function (p) { p[l] = list(p[l]).concat(row); }); return row.id; }
    function edit(l, id, fn) { return set(function (p) { var x = list(p[l]).find(function (r) { return r.id === id; }); if (x) fn(x); }); }
    // What pointed at the row goes with it, in one change, so one undo brings all of it back.
    function drop(l, id) {
      if (!set(function (p) { p[l] = list(p[l]).filter(function (r) { return r.id !== id; }); p.connections = list(p.connections).filter(function (r) { return r.from !== id && r.to !== id; }); if (l === 'claims') list(p.conclusions).forEach(function (x) { x.claims = list(x.claims).filter(function (y) { return y !== id; }); }); })) return;
      draw('h2'); if (l === 'connections') return; $('desk-status').innerHTML = tr('Removed.', 'Quitado.') + ' <button type="button">' + tr('Undo', 'Deshacer') + '</button>'; $('desk-status').querySelector('button').addEventListener('click', function () { walk('undo'); });
    }
    function walk(way) { P[way](pid).then(function (did) { if (A.shown() !== 'project') return; draw(); c.msg(did ? way === 'undo' ? tr('Undone.', 'Deshecho.') : tr('Done again.', 'Rehecho.') : way === 'undo' ? tr('There is nothing to undo.', 'No hay nada que deshacer.') : tr('There is nothing to do again.', 'No hay nada que rehacer.')); }); }
    function source(key, o) { set(function (p) { var s = list(p.sources).find(function (x) { return x.key === key; }); if (s) Object.assign(s, o); else p.sources = list(p.sources).concat(Object.assign({ id: uid(), key: key, state: 'waiting', at: Date.now() }, o)); }); }

    // A record found while working: into the project, and onto the shelf.
    function take(id) { if (R.ids('record').indexOf(id) < 0) c.save(id); return P.put(pid, 'record:' + id, true); }

    /* ---------- Pieces of the page ---------- */
    var btn = function (act, text, more, main) { return '<button type="button" class="btn' + (main ? ' primary' : '') + '" data-pr="' + act + '"' + (more || '') + '>' + text + '</button>'; };
    var small = function (act, text, more) { return '<button type="button" class="room-link" data-pr="' + act + '"' + (more || '') + '>' + text + '</button>'; };
    var area = function (path, label, value, rows, max, hint) { return '<label class="pr-field"><span>' + label + '</span><textarea data-pr-f="' + path + '" rows="' + rows + '" maxlength="' + max + '"' + (hint ? ' placeholder="' + esc(hint) + '"' : '') + '>' + esc(value || '') + '</textarea></label>'; };
    var off = function (l, id, what) { var word = l === 'connections' ? tr('Unlink', 'Desenlazar') : tr('Remove', 'Quitar'); return small('drop', word, ' data-l="' + l + '" data-id="' + id + '" aria-label="' + esc(word + ': ' + short(what, 60)) + '"'); };
    var choose = function (name, options, on, more) { return '<select ' + name + (more || '') + '>' + options.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === on ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>'; };
    var none = function (t) { return '<p class="pr-none">' + t + '</p>'; };
    // One box and one button at the top of a list.
    var fresh = function (l, label, hint, button, max) { return '<form class="pr-new" data-pr-add="' + l + '"><label class="pr-field"><span>' + label + '</span><textarea name="text" rows="2" required maxlength="' + max + '" placeholder="' + esc(hint) + '"></textarea></label><button class="btn primary">' + button + '</button></form>'; };
    function thing(key) { var x = c.thing(key); return x || { title: key.slice(key.indexOf(':') + 1), gone: true, kind: '' }; }
    var titled = function (x) { return x.url ? '<a href="' + esc(x.url) + '">' + esc(x.title) + '</a>' : esc(x.title); };
    var stated = function (e) { return [e.title, e.author, e.date, e.page && tr('page ', 'página ') + e.page].filter(Boolean).join(', '); };

    var VIEW = {
      question: function (p) {
        var q = list(p.questions), last = q[q.length - 1];
        return (last ? '<blockquote class="pr-q">' + lines(last.text) + '</blockquote>' : '') +
          '<form class="pr-new" data-pr-ask><label class="pr-field"><span>' + (last ? tr('Change the question', 'Cambiar la pregunta') : tr('What are you trying to find out?', '¿Qué quiere averiguar?')) + '</span><textarea name="text" rows="2" required maxlength="5000">' + esc(last ? last.text : p.about) + '</textarea></label>' +
          (last ? '<label class="pr-field"><span>' + tr('Why does it change?', '¿Por qué cambia?') + '</span><input name="why" maxlength="5000" placeholder="' + tr('Too wide, or the evidence pointed elsewhere', 'Demasiado amplia, o la evidencia apuntaba a otro lugar') + '"></label>' : '') + '<button class="btn primary">' + (last ? tr('Save the new wording', 'Guardar la nueva redacción') : tr('Save the question', 'Guardar la pregunta')) + '</button></form>' +
          (q.length > 1 ? '<section class="pr-was"><h3>' + tr('How the question changed', 'Cómo cambió la pregunta') + '</h3><ol>' + q.slice().reverse().map(function (x, i) { return '<li><small>' + day(x.at) + (i ? '' : ' · ' + tr('now', 'ahora')) + '</small><p>' + lines(x.text) + '</p>' + (x.why ? '<p class="pr-why">' + tr('Why', 'Por qué') + ': ' + lines(x.why) + '</p>' : '') + '</li>'; }).join('') + '</ol></section>' : '') +
          area('scope', tr('What it covers, and what it leaves out', 'Qué abarca y qué deja fuera'), p.scope, 3, 5000, tr('Years, places and people', 'Años, lugares y personas')) + '<label class="pr-field"><span>' + tr('Name of the project', 'Nombre del proyecto') + '</span><input data-pr-f="name" maxlength="120" value="' + esc(p.name) + '"></label>' +
          (p.template ? '<label class="pr-field"><span>' + tr('Kind of investigation', 'Tipo de investigación') + '</span>' + choose('data-pr-kind', Object.keys(KINDS).map(function (k) { return [k, KINDS[k].name]; }), p.template) + '</label>' :
          '<section class="pr-kinds"><h3>' + tr('What kind of investigation is this?', '¿Qué tipo de investigación es?') + '</h3><p class="pr-meta">' + tr('Optional. Each kind shows only the parts it needs and suggests first steps. You can change it later.', 'Opcional. Cada tipo muestra solo las partes que necesita y sugiere primeros pasos. Puede cambiarlo después.') + '</p><div>' + Object.keys(KINDS).map(function (k) { return '<button type="button" data-pr="kind" data-kind="' + k + '"><b>' + KINDS[k].name + '</b><small>' + KINDS[k].line + '</small></button>'; }).join('') + '</div></section>');
      },
      ideas: function (p) {
        return fresh('hypotheses', tr('A possible answer', 'Una respuesta posible'), tr('Write more than one, including one you doubt', 'Escriba más de una, incluida alguna de la que dude'), tr('Add it', 'Añadirla'), 5000) + (list(p.hypotheses).map(function (x) {
          return '<article class="pr-card">' + area('hypotheses:' + x.id + ':text', tr('Possible answer', 'Respuesta posible'), x.text, 2, 5000) + '<label class="pr-field"><span>' + tr('Where it stands', 'En qué punto está') + '</span>' + choose('data-pr-f="hypotheses:' + x.id + ':state"', Object.keys(STATE).map(function (k) { return [k, STATE[k]]; }), x.state || 'open') + '</label>' + area('hypotheses:' + x.id + ':why', tr('What supports it, and what would prove it wrong', 'Qué la apoya y qué la refutaría'), x.why, 2, 5000) + off('hypotheses', x.id, x.text) + '</article>';
        }).join('') || none(tr('Naming several answers early makes it easier to notice evidence against your favorite.', 'Nombrar varias respuestas pronto ayuda a ver la evidencia contra su favorita.')));
      },
      sources: function (p) {
        var rest = c.shelved().filter(function (x) { return p.items.indexOf(x[0]) < 0; }), row = function (k) {
          var x = thing(k), s = list(p.sources).find(function (y) { return y.key === k; }) || {}, on = s.state === 'examined';
          return '<article class="pr-card"><h3>' + titled(x) + '</h3><p class="pr-meta">' + esc(x.gone ? tr('No longer in the archive or on your shelf', 'Ya no está en el archivo ni en su estante') : [x.kind, x.line].filter(Boolean).join(' · ')) + '</p><label class="pr-tick"><input type="checkbox" data-pr-seen="' + esc(k) + '"' + (on ? ' checked' : '') + '> ' + tr('I have examined this', 'Ya lo examiné') + '</label><label class="pr-field"><span>' + tr('What it is good for, and its limits', 'Para qué sirve y qué límites tiene') + '</span><textarea data-pr-note="' + esc(k) + '" rows="2" maxlength="5000">' + esc(s.note || '') + '</textarea></label><div class="pr-do">' + (/^(record|source):/.test(k) && !x.gone ? btn('take', tr('Take evidence from it', 'Tomar evidencia de aquí'), ' data-key="' + esc(k) + '"') : '') + small('out', tr('Take out of the project', 'Sacar del proyecto'), ' data-key="' + esc(k) + '" aria-label="' + esc(tr('Take out of the project', 'Sacar del proyecto') + ': ' + x.title) + '"') + '</div></article>';
        }, wait = p.items.filter(function (k) { return !examined(p, k); }), seen = p.items.filter(function (k) { return examined(p, k); });
        return '<div class="pr-find"><label class="pr-field"><span>' + tr('Find a record in the archive', 'Buscar un registro en el archivo') + '</span><input type="search" id="pr-find" autocomplete="off" placeholder="' + tr('A place, a year, a name', 'Un lugar, un año, un nombre') + '"></label><div id="pr-hits" role="group" aria-label="' + tr('Records found', 'Registros encontrados') + '"></div></div>' +
          (rest.length ? '<details class="pr-more"><summary>' + tr('Add things you already saved', 'Añadir lo que ya guardó') + ' (' + rest.length + ')</summary>' + rest.map(function (x) { return '<label class="pr-tick"><input type="checkbox" data-pr-in="' + esc(x[0]) + '"> ' + esc(x[1]) + '</label>'; }).join('') + '</details>' : '') +
          (p.items.length ? (wait.length ? '<section><h3 class="pr-h">' + tr('Waiting to be examined', 'En espera de examen') + ' (' + wait.length + ')</h3>' + wait.map(row).join('') + '</section>' : '') + (seen.length ? '<section><h3 class="pr-h">' + tr('Examined', 'Examinadas') + ' (' + seen.length + ')</h3>' + seen.map(row).join('') + '</section>' : '') : none(tr('Nothing is in this project yet. Search above. What you add waits here until you have examined it.', 'Aún no hay nada en este proyecto. Busque arriba. Lo que añada esperará aquí hasta que lo examine.')));
      },
      evidence: function (p) {
        var recs = []; p.items.forEach(function (k) { var id = c.recordOf(k); if (id && recs.indexOf(id) < 0) recs.push(id); }); if (recs.indexOf(from) < 0) from = '';
        return (recs.length ? '<label class="pr-field"><span>' + tr('Take a passage from a record in this project', 'Tomar un pasaje de un registro de este proyecto') + '</span>' + choose('id="pr-from"', [['', tr('Choose a record', 'Elija un registro')]].concat(recs.map(function (id) { return [id, c.record(id).title]; })), from) + '</label><div id="pr-lines" class="pr-lines" role="region" aria-label="' + tr('Passages', 'Pasajes') + '"' + (from ? ' tabindex="0"' : '') + '>' + (from ? passages(p) : '') + '</div>' : none(tr('Add a record under Sources, and its passages can be picked here.', 'Añada un registro en Fuentes y aquí podrá elegir sus pasajes.'))) +
          '<details class="pr-more"><summary>' + tr('Write down evidence from somewhere else', 'Anotar evidencia de otro lugar') + '</summary><form class="pr-new" data-pr-own><label class="pr-field"><span>' + tr('The exact words', 'Las palabras exactas') + '</span><textarea name="words" rows="3" required maxlength="20000"></textarea></label><div class="pr-grid">' + FIELDS.map(function (f) { return '<label class="pr-field"><span>' + f[1] + '</span><input name="' + f[0] + '" maxlength="' + f[2] + '"' + (f[0] === 'link' ? ' type="url" pattern="https?://.+" placeholder="https://"' : '') + '></label>'; }).join('') + '</div><button class="btn primary">' + tr('Add this evidence', 'Añadir esta evidencia') + '</button></form></details>' +
          (list(p.evidence).slice().reverse().map(function (e) {
            var g = gaps(e), x = e.source && c.thing(e.source), at = 'evidence:' + e.id + ':';
            return '<article class="pr-card"><blockquote' + (x ? ' lang="en"' : '') + '>' + lines(e.words || '') + '</blockquote><p class="pr-meta">' + (x && x.url ? '<a href="' + esc(x.url) + '">' + esc(stated(e) || x.title) + '</a>' : esc(stated(e))) + (e.link && !x ? ' <a href="' + esc(R.safeURL(e.link)) + '" target="_blank" rel="noopener noreferrer">' + tr('Open the source', 'Abrir la fuente') + '</a>' : '') + (/^record:/.test(e.source || '') ? ' <i>' + tr('The archive’s own words, not a document’s', 'Palabras del archivo, no de un documento') + '</i>' : '') + (g.length ? ' <i>' + tr('Not recorded: ', 'No consta: ') + esc(g.join(', ')) + '</i>' : '') + '</p>' +
              area(at + 'reading', tr('What you think it shows', 'Qué cree que muestra'), e.reading, 2, 10000) + '<details class="pr-more"><summary>' + tr('Details of the source', 'Datos de la fuente') + '</summary><div class="pr-grid">' + FIELDS.map(function (f) { return '<label class="pr-field"><span>' + f[1] + '</span><input data-pr-f="' + at + f[0] + '" maxlength="' + f[2] + '" value="' + esc(e[f[0]] || '') + '" placeholder="' + tr('Not recorded', 'No consta') + '"></label>'; }).join('') + '</div>' + area(at + 'translation', tr('Translation', 'Traducción'), e.translation, 2, 20000) + '</details>' + off('evidence', e.id, e.words) + '</article>';
          }).join('') || none(tr('Evidence is the exact words of a source, with where they came from. Your own reading stays separate.', 'La evidencia son las palabras exactas de una fuente, con su procedencia. Su propia lectura va aparte.')));
      },
      claims: function (p) {
        return fresh('claims', tr('A claim', 'Una afirmación'), tr('One statement your evidence can support', 'Una sola idea que su evidencia pueda apoyar'), tr('Add it', 'Añadirla'), 5000) + (list(p.claims).map(function (x) {
          var t = tied(p, x.id), rest = list(p.evidence).filter(function (e) { return !t.some(function (y) { return y.e.id === e.id; }); });
          return '<article class="pr-card">' + area('claims:' + x.id + ':text', tr('Claim', 'Afirmación'), x.text, 2, 5000) + (t.length ? '<ul class="pr-ties">' + t.map(function (y) { return '<li data-kind="' + y.tie.kind + '">' + choose('data-pr-f="connections:' + y.tie.id + ':kind" aria-label="' + tr('How it bears on the claim', 'Qué relación tiene con la afirmación') + '"', HOW, y.tie.kind) + '<p><q>' + esc(short(y.e.words, 220)) + '</q> <small>' + esc(stated(y.e)) + '</small>' + (UNSURE[y.tie.kind] ? ' <i class="pr-unsure">' + tr('Not established', 'Sin comprobar') + '</i>' : '') + '</p>' + off('connections', y.tie.id, y.e.words) + '</li>'; }).join('') + '</ul>' : '<p class="pr-flag">' + tr('No evidence yet', 'Aún sin evidencia') + '</p>') +
            (rest.length ? '<form class="pr-tie" data-pr-tie="' + x.id + '">' + choose('name="kind" aria-label="' + tr('How it bears on the claim', 'Qué relación tiene con la afirmación') + '"', HOW, 'supports') + choose('name="e" aria-label="' + tr('Evidence', 'Evidencia') + '"', rest.map(function (e) { return [e.id, short(e.words, 90) + (e.title ? ' (' + short(e.title, 50) + ')' : '')]; }), '') + '<button class="btn">' + tr('Link evidence', 'Enlazar evidencia') + '</button></form>' : list(p.evidence).length ? '' : '<p class="pr-meta">' + small('go', tr('Collect some evidence first', 'Reúna primero alguna evidencia'), ' data-to="evidence"') + '</p>') + off('claims', x.id, x.text) + '</article>';
        }).join('') || none(tr('Break your answer into single claims, then link each one to the evidence for it and against it.', 'Divida su respuesta en afirmaciones sencillas y enlace cada una con la evidencia a favor y en contra.')));
      },
      conclusions: function (p) {
        var claims = filled(p, 'claims');
        return fresh('conclusions', tr('A conclusion', 'Una conclusión'), tr('What the claims add up to, and how sure you are', 'Qué suman las afirmaciones y con cuánta seguridad'), tr('Add it', 'Añadirla'), 10000) + (list(p.conclusions).map(function (x) {
          return '<article class="pr-card">' + area('conclusions:' + x.id + ':text', tr('Conclusion', 'Conclusión'), x.text, 3, 10000) + (claims.length ? '<fieldset><legend>' + tr('It rests on', 'Se apoya en') + '</legend>' + claims.map(function (y) { return '<label class="pr-tick"><input type="checkbox" data-pr-rest="' + x.id + '" value="' + y.id + '"' + (list(x.claims).indexOf(y.id) >= 0 ? ' checked' : '') + '> ' + esc(short(y.text, 200)) + '</label>'; }).join('') + '</fieldset>' : '') + '<p class="pr-flag" data-flag="' + x.id + '"' + (shaky(p, x) ? '' : ' hidden') + '>' + doubt(p, x) + '</p>' + off('conclusions', x.id, x.text) + '</article>';
        }).join('') || none(tr('Leave this until your claims have evidence. A conclusion can also say that the evidence does not settle the question.', 'Déjelo hasta que sus afirmaciones tengan evidencia. Una conclusión también puede decir que la evidencia no resuelve la pregunta.')));
      },
      board: function (p) {
        if (board) return board.view(p);
        c.fetchBoard().then(function () { board = board || OAProjectBoard.create({ tr: tr, esc: esc, list: list, uid: uid, short: short, root: root, now: now, set: set, add: add, draw: draw, around: around, area: area, off: off, small: small, choose: choose, none: none, stated: stated, thing: thing, msg: c.msg, walk: walk, fetchCanvas: c.fetchCanvas, fetchViews: c.fetchViews, fetchLand: c.fetchLand, record: c.record, recordOf: c.recordOf, read: R.read, write: R.write, room: function () { var x = panels(); x.off = x.off.length ? [] : ['left', 'right']; arrange(x); }, KIND: KIND, UNSURE: UNSURE, partName: partName, on: function () { return on() && part === 'board'; } }); if (on() && part === 'board') draw('h2'); }, function () { if (on() && part === 'board') $('pr-main').querySelector('.pr-none').textContent = tr('The board could not be loaded. Check your connection and open it again.', 'No se pudo cargar el tablero. Revise su conexión y ábralo otra vez.'); });
        return none(tr('Opening the board…', 'Abriendo el tablero…'));
      },
      theia: function (p) {
        if (theia) return theia.view(p);
        c.fetchTheia().then(function () { theia = theia || OAProjectTheia.create({ R: R, tr: tr, esc: esc, list: list, uid: uid, short: short, root: root, now: now, set: set, add: add, draw: draw, around: around, small: small, stated: stated, thing: thing, tied: tied, known: known, bears: bears, examined: examined, take: take, msg: c.msg, whole: c.whole, record: c.record, recordOf: c.recordOf, read: R.read, write: R.write, KIND: KIND, UNSURE: UNSURE, STATE: STATE, on: function () { return on() && part === 'theia'; } }); if (on() && part === 'theia') draw('h2'); }).catch(function () { if (on() && part === 'theia') $('pr-main').querySelector('.pr-none').textContent = tr('Theia could not be loaded. Check your connection and open this again.', 'No se pudo cargar a Theia. Revise su conexión y abra esto otra vez.'); });
        return none(tr('Calling Theia…', 'Llamando a Theia…'));
      },
      tasks: function (p) {
        var t = list(p.tasks), row = function (x) { return '<li><input type="checkbox" data-pr-done="' + x.id + '"' + (x.done ? ' checked' : '') + ' aria-label="' + esc(tr('Done', 'Hecha') + ': ' + short(x.text, 80)) + '"><input data-pr-f="tasks:' + x.id + ':text" maxlength="2000" aria-label="' + tr('Task', 'Tarea') + '" value="' + esc(x.text || '') + '">' + off('tasks', x.id, x.text) + '</li>'; };
        return '<form class="pr-new is-line" data-pr-add="tasks"><label class="pr-field"><span>' + tr('Something to do', 'Algo por hacer') + '</span><input name="text" required maxlength="2000" placeholder="' + tr('Find the original letter', 'Encontrar la carta original') + '"></label><button class="btn primary">' + tr('Add it', 'Añadirla') + '</button></form>' + (t.length ? '<ul class="pr-tasks">' + t.filter(function (x) { return !x.done; }).concat(t.filter(function (x) { return x.done; })).map(row).join('') + '</ul>' : none(tr('No tasks yet.', 'Aún no hay tareas.')));
      },
      journal: function (p) {
        return fresh('journal', tr('Today', 'Hoy'), tr('What you looked at, what surprised you, what you could not find', 'Qué consultó, qué le sorprendió, qué no pudo encontrar'), tr('Add to the journal', 'Añadir al diario'), 20000) + (list(p.journal).slice().reverse().map(function (x) { return '<article class="pr-card">' + area('journal:' + x.id + ':text', day(x.at), x.text, 3, 20000) + off('journal', x.id, x.text) + '</article>'; }).join('') || none(tr('A line each day makes it possible to explain later how you got here.', 'Una línea cada día permite explicar después cómo llegó hasta aquí.')));
      },
      report: function (p) {
        var open = counts(p).filter(function (x) { return !x[3] && x[2]; });
        return '<p>' + tr('The report puts your question, conclusions, claims and evidence on one page, with every source cited. You can print it, save it as a PDF, or copy it into Word or Google Docs.', 'El informe reúne su pregunta, conclusiones, afirmaciones y evidencia en una página, con todas las fuentes citadas. Puede imprimirlo, guardarlo en PDF o copiarlo en Word o Google Docs.') + '</p><p><a class="btn primary" href="workspace.html#print/project/' + p.id + '">' + tr('Open the report', 'Abrir el informe') + '</a></p>' +
          (open.length ? '<h3 class="pr-h">' + tr('Before you hand it in', 'Antes de entregarlo') + '</h3><ul class="pr-left">' + open.map(function (x) { return '<li>' + small('go', x[1] + ': ' + x[2], ' data-to="' + x[0] + '"') + '</li>'; }).join('') + '</ul>' : '');
      },
      history: function () { return '<p>' + tr('Every change is kept here, in this browser. You can read the project as it was, or bring that version back.', 'Todos los cambios se guardan aquí, en este navegador. Puede leer el proyecto como estaba o recuperar esa versión.') + '</p><div id="pr-past"></div><ol class="pr-log" id="pr-log"></ol>'; }
    };
    var board = null, theia = null, partName = function (x) { return PARTS.find(function (y) { return y[0] === x; })[1]; };
    function doubt(p, x) { return list(x.claims).length ? tr('One of its claims has no supporting evidence, or has evidence against it', 'Una de sus afirmaciones no tiene evidencia a favor, o la tiene en contra') : tr('It rests on no claim yet', 'Aún no se apoya en ninguna afirmación'); }

    /* ---------- Passages from a record ---------- */
    function card(x, id) {
      var s = x.kind === 'quote' && x.sources.length ? c.source(id, x.sources[0]) : null, r = c.record(id);
      return s ? { source: 'source:' + R.sourceId(id, s.id), title: s.title, author: x.who || '', words: x.text, link: s.url } : { source: 'record:' + id, title: r.title, author: 'Our Atrocities', words: x.text };
    }
    function passages(p) {
      var last = '', have = list(p.evidence).map(function (e) { return e.words; }), rows = A.passages(c.record(from)); if (!rows.length) return none(tr('This record could not be loaded. Check your connection and choose it again.', 'No se pudo cargar este registro. Revise su conexión y elíjalo otra vez.'));
      return rows.map(function (x, i) { var h = x.label === last ? '' : '<h3 class="pr-h">' + esc(x.label) + '</h3>', on = have.indexOf(x.text) >= 0; last = x.label; return h + '<div class="pr-line"><p lang="en">' + (x.who ? '<b>' + esc(x.who) + ':</b> ' : '') + (x.kind === 'quote' ? '<q>' + esc(x.text) + '</q>' : esc(x.text)) + '</p><button type="button" class="btn" data-pr="pick" data-i="' + i + '"' + (on ? ' disabled' : '') + ' aria-label="' + esc((on ? tr('Added', 'Añadido') : tr('Add', 'Añadir')) + ': ' + short(x.text, 60)) + '">' + (on ? tr('Added', 'Añadido') : tr('Add', 'Añadir')) + '</button></div>'; }).join('');
    }
    // A record's whole text arrives when it is asked for.
    function choice(id) { from = id; return Promise.resolve(c.whole([id])).then(function () { if (A.shown() === 'project' && part === 'evidence' && from === id) draw('#pr-from'); }); }
    function hits(q) {
      var p = now(), found = q ? A.find(q, 6) : []; $('pr-hits').innerHTML = found.map(function (e) { var on = p.items.indexOf('record:' + e.id) >= 0; return '<div class="pr-line"><p><b>' + esc(e.title) + '</b> <small>' + esc((e.date || {}).display || '') + '</small></p><button type="button" class="btn" data-pr="find" data-id="' + esc(e.id) + '"' + (on ? ' disabled' : '') + ' aria-label="' + esc((on ? tr('Added', 'Añadido') : tr('Add', 'Añadir')) + ': ' + e.title) + '">' + (on ? tr('Added', 'Añadido') : tr('Add', 'Añadir')) + '</button></div>'; }).join('') || (q ? none(tr('No record matches. Try a place, a year or fewer words.', 'Ningún registro coincide. Pruebe un lugar, un año o menos palabras.')) : '');
    }

    /* ---------- Earlier versions ---------- */
    var NAMES = { name: tr('name', 'nombre'), about: tr('description', 'descripción'), scope: tr('what it covers', 'qué abarca'), template: tr('kind of investigation', 'tipo de investigación'), items: tr('sources', 'fuentes'), sources: tr('sources', 'fuentes'), questions: tr('question', 'pregunta'), hypotheses: tr('possible answers', 'respuestas posibles'), evidence: tr('evidence', 'evidencia'), claims: tr('claims', 'afirmaciones'), connections: tr('connections', 'conexiones'), things: tr('cards on the board', 'tarjetas del tablero'), places: tr('layout of the board', 'disposición del tablero'), groups: tr('groups on the board', 'grupos del tablero'), conclusions: tr('conclusions', 'conclusiones'), tasks: tr('tasks', 'tareas'), journal: tr('journal', 'diario') };
    var WHAT = { 'new': tr('Project started', 'Proyecto iniciado'), moved: tr('Project from before versions were kept', 'Proyecto anterior a las versiones'), edit: tr('Changed', 'Cambio en'), undo: tr('Undone', 'Deshecho'), redo: tr('Done again', 'Rehecho') };
    function past() {
      var id = pid; P.history(id).then(function (h) {
        var el = $('pr-log'); if (!el || pid !== id) return; if (!h.length) { el.outerHTML = none(tr('This browser cannot keep earlier versions.', 'Este navegador no puede guardar versiones anteriores.')); return; }
        el.innerHTML = h.slice(0, 100).map(function (x, i) { var parts = x.steps.map(function (s) { return NAMES[s.f || s.l]; }).filter(function (t, n, l) { return t && l.indexOf(t) === n; }), at = new Date(x.at).toLocaleString(tr('en-US', 'es'), { dateStyle: 'medium', timeStyle: 'short' }); return '<li><p>' + WHAT[x.what] + (parts.length ? ': ' + parts.join(', ') : '') + ' <small>' + at + '</small></p>' + (i ? small('see', tr('See it as it was', 'Ver cómo estaba'), ' data-n="' + x.n + '" aria-label="' + esc(tr('See it as it was', 'Ver cómo estaba') + ', ' + at) + '"') : '<small>' + tr('now', 'ahora') + '</small>') + '</li>'; }).join('');
      });
    }
    function see(n, at) { var id = pid; P.version(id, n).then(function (p) { var el = $('pr-past'); if (!p || !el || pid !== id) return; el.innerHTML = '<div class="pr-do"><b>' + esc(at) + '</b>' + btn('back', tr('Bring this version back', 'Recuperar esta versión'), ' data-n="' + n + '"', true) + btn('close', tr('Close', 'Cerrar')) + '</div><article class="paper pr-paper" tabindex="0">' + paper(p, 'mla') + '</article>'; el.querySelector('.btn').focus({ preventScroll: true }); el.scrollIntoView({ block: 'center' }); }); }
    function back(n) { P.version(pid, n).then(function (p) { if (!p || !set(function (x) { Object.keys(x).forEach(function (k) { if (k !== 'id' && k !== 'at') delete x[k]; }); Object.keys(p).forEach(function (k) { if (k !== 'id' && k !== 'at') x[k] = p[k]; }); })) return; draw('h2'); c.msg(tr('That version is back. Nothing was lost: Undo returns to what you had.', 'Esa versión ha vuelto. No se perdió nada: Deshacer regresa a lo que tenía.')); }); }

    /* ---------- The report ---------- */
    // Works on any version of a project. The reader's own words and the quoted words stay apart, and what is missing is said.
    function paper(p, style) {
      var h = function (t) { return '<h2 class="p-part">' + t + '</h2>'; }, cited = {}, works = [], todo = function (t) { return '<p class="p-todo">' + t + '</p>'; };
      var cite = function (e) {
        var x = e.source && c.cite(e.source); if (x && e.title) x.title = e.title; x = x || (e.title || e.link ? { kind: 'source', title: e.title || e.link, by: e.author, url: R.safeURL(e.link) || '' } : null); if (!x) return;
        var k = x.url || x.title; if (!cited[k]) { cited[k] = 1; works.push(C.format(x, style)); }
      };
      var quote = function (y) { cite(y.e); return '<li><b>' + KIND[y.tie.kind][0] + ':</b> ' + (UNSURE[y.tie.kind] ? '<em>' + tr('Not established.', 'Sin comprobar.') + '</em> ' : '') + '“' + lines(y.e.words || '') + '” <small>(' + esc(stated(y.e) || tr('source not recorded', 'fuente no consta')) + ')</small>' + (y.e.translation ? '<br>' + tr('Translation', 'Traducción') + ': ' + lines(y.e.translation) : '') + (y.e.reading ? '<br>' + lines(y.e.reading) : '') + '</li>'; };
      var claims = filled(p, 'claims'), ends = filled(p, 'conclusions'), ideas = filled(p, 'hypotheses'), used = {}, q = question(p) || p.about;
      var body = claims.map(function (x, i) { var t = tied(p, x.id); t.forEach(function (y) { used[y.e.id] = 1; }); return '<section class="p-item"><h3>' + (i + 1) + '. ' + lines(x.text) + '</h3>' + (t.length ? '<ul>' + t.map(quote).join('') + '</ul>' : todo(tr('No evidence is linked to this claim yet.', 'Aún no hay evidencia enlazada a esta afirmación.'))) + '</section>'; }).join('');
      var spare = list(p.evidence).filter(function (e) { return !used[e.id]; }).map(function (e) { cite(e); return '<li>“' + lines(e.words || '') + '” <small>(' + esc(stated(e) || tr('source not recorded', 'fuente no consta')) + ')</small>' + (e.reading ? '<br>' + lines(e.reading) : '') + '</li>'; }).join('');
      var rests = function (x) { var n = claims.map(function (y, i) { return list(x.claims).indexOf(y.id) >= 0 ? i + 1 : 0; }).filter(Boolean); return n.length ? ' <small>(' + (n.length > 1 ? tr('claims ', 'afirmaciones ') : tr('claim ', 'afirmación ')) + n.join(', ') + ')</small>' : ''; };
      works.sort(function (a, b) { return C.plain(a).replace(/^[“"]/, '').localeCompare(C.plain(b).replace(/^[“"]/, '')); });
      return '<p class="p-kicker">' + day(Date.now()) + '</p><h1>' + esc(p.name || UNNAMED) + '</h1>' + (q ? '<p class="p-big">' + lines(q) + '</p>' : '') + (p.scope ? '<p><b>' + tr('What it covers', 'Qué abarca') + ':</b> ' + lines(p.scope) + '</p>' : '') +
        h(tr('Conclusions', 'Conclusiones')) + (ends.map(function (x) { return '<p>' + lines(x.text) + rests(x) + '</p>'; }).join('') || todo(tr('No conclusion yet.', 'Aún sin conclusión.'))) + (claims.length ? h(tr('Claims and evidence', 'Afirmaciones y evidencia')) + body : '') + (spare ? h(tr('Other evidence collected', 'Otra evidencia reunida')) + '<ul>' + spare + '</ul>' : '') +
        links(p) +
        (ideas.length ? h(tr('Answers considered', 'Respuestas consideradas')) + '<ul>' + ideas.map(function (x) { return '<li>' + lines(x.text) + ' <small>(' + STATE[x.state || 'open'].toLowerCase() + ')</small>' + (x.why ? '<br>' + lines(x.why) : '') + '</li>'; }).join('') + '</ul>' : '') +
        (works.length ? h(style === 'mla' ? tr('Works Cited', 'Obras citadas') : style === 'apa' ? tr('References', 'Referencias') : tr('Bibliography', 'Bibliografía')) + works.map(function (w) { return '<p class="p-cite">' + w + '</p>'; }).join('') : '') +
        '<p class="p-foot">' + tr('The claims and conclusions are the researcher’s own, not the archive’s. Open each source and check it before you quote it.', 'Las afirmaciones y conclusiones son de quien investiga, no del archivo. Abra cada fuente y compruébela antes de citarla.') + '</p>';
    }

    // What the board connects, apart from evidence tied to a claim, which the report has already said. What is not established stands on its own.
    function links(p) {
      var q = list(p.questions), name = function (id) { var s = list(p.sources).find(function (x) { return x.id === id; }), r = ['hypotheses', 'claims', 'conclusions', 'evidence', 'things'].map(function (l) { return list(p[l]).find(function (x) { return x.id === id; }); }).find(Boolean); return s ? thing(s.key).title : r ? r.words ? '“' + short(r.words, 160) + '”' : r.text : q.some(function (x) { return x.id === id; }) ? question(p) : ''; };
      var rows = list(p.connections).filter(function (x) { return KIND[x.kind] && name(x.from) && name(x.to) && !(list(p.evidence).some(function (e) { return e.id === x.from; }) && filled(p, 'claims').some(function (y) { return y.id === x.to; })); });
      var say = function (x) { return '<li>' + esc(name(x.from)) + ' <b>' + KIND[x.kind][1].toLowerCase() + '</b> ' + esc(name(x.to)) + (x.note ? '<br>' + lines(x.note) : '') + '</li>'; }, sure = rows.filter(function (x) { return !UNSURE[x.kind]; }), not = rows.filter(function (x) { return UNSURE[x.kind]; }), head = function (t) { return '<h2 class="p-part">' + t + '</h2>'; };
      return (sure.length ? head(tr('Connections', 'Conexiones')) + '<ul>' + sure.map(say).join('') + '</ul>' : '') + (not.length ? head(tr('Not established', 'Sin comprobar')) + '<p class="p-note">' + tr('These are leads to follow, not findings.', 'Son pistas por seguir, no hallazgos.') + '</p><ul>' + not.map(say).join('') + '</ul>' : '');
    }

    /* ---------- The page ---------- */
    var of = function (p) { return { ideas: list(p.hypotheses).length, sources: p.items.length, evidence: list(p.evidence).length, claims: list(p.claims).length, board: list(p.connections).length, conclusions: list(p.conclusions).length, tasks: filled(p, 'tasks').filter(function (x) { return !x.done; }).length, journal: list(p.journal).length }; };
    var href = function (x) { return 'workspace.html#project/' + pid + '/' + x; };
    function around() {
      var p = now(), n = p && of(p); if (!p || !$('pr-parts')) return;
      var on = shown(p); $('pr-part').innerHTML = on.map(function (x) { return '<option value="' + x[0] + '">' + x[1] + '</option>'; }).join(''); $('pr-part').value = part;
      $('pr-parts').innerHTML = on.map(function (x) { return '<li><a href="' + href(x[0]) + '" data-pr-part="' + x[0] + '"' + (x[0] === part ? ' aria-current="page"' : '') + '>' + x[1] + (n[x[0]] ? ' <span>' + n[x[0]] + '</span>' : '') + '</a></li>'; }).join('');
      $('pr-stands').innerHTML = counts(p).map(function (x) { return '<li' + (x[2] ? '' : ' class="is-zero"') + '><a href="' + href(x[0]) + '" data-pr-part="' + x[0] + '"><span>' + x[1] + '</span> <b>' + x[2] + '</b></a></li>'; }).join('');
      $('desk-title').textContent = p.name || UNNAMED; $('desk-lead').textContent = question(p) || p.about || tr('Start with the question you want to answer.', 'Empiece por la pregunta que quiere responder.'); document.title = $('desk-title').textContent + ' | Our Atrocities';
    }
    // focus: what to focus after drawing, found inside the open part.
    function draw(focus) {
      var p = now(); if (!p) { location.hash = 'research'; return; } if (!shown(p).some(function (x) { return x[0] === part; })) part = 'question'; var name = PARTS.find(function (x) { return x[0] === part; })[1];
      $('pr-main').innerHTML = '<h2 tabindex="-1">' + name + '</h2>' + VIEW[part](p); around(); if (part === 'history') past();
      var el = focus && $('pr-main').querySelector(focus); if (el) el.focus({ preventScroll: true });
    }
    function open(x, quiet) { part = x; draw('h2'); if (!quiet) history.pushState(null, '', '#project/' + pid + '/' + x); var box = $('pr-main'); if (box.getBoundingClientRect().top < 0 || box.getBoundingClientRect().top > innerHeight / 2) box.scrollIntoView({ block: 'start' }); }
    /* ---------- The side panels ---------- */
    // {left, right: how wide, in pixels; off: which are folded away}. project-room.css keeps the middle the widest whatever is asked for.
    var PANELS = 'oa-project-panels', WIDE = { left: [150, 190, 340], right: [180, 230, 380] };
    function panels() { var x = R.read(PANELS, {}), out = { off: [] }; if (!x || typeof x !== 'object') x = {}; Object.keys(WIDE).forEach(function (s) { var w = WIDE[s], n = +x[s] || w[1]; out[s] = Math.max(w[0], Math.min(w[2], Math.round(n))); if (Array.isArray(x.off) && x.off.indexOf(s) >= 0) out.off.push(s); }); return out; }
    function arrange(x) {
      var el = root.querySelector('.pr'); if (x) R.write(PANELS, x); x = panels(); if (!el) return;
      Object.keys(WIDE).forEach(function (s) {
        var on = x.off.indexOf(s) < 0, g = el.querySelector('[data-pr-grip=' + s + ']'), b = el.querySelector('[data-pr=fold][data-side=' + s + ']'); el.style.setProperty('--' + s, x[s] + 'px'); el.dataset[s] = on ? 'on' : 'off'; g.setAttribute('aria-valuenow', x[s]);
        b.setAttribute('aria-expanded', String(on)); b.textContent = s === 'left' ? on ? tr('Hide the list', 'Ocultar la lista') : tr('Show the list', 'Mostrar la lista') : on ? tr('Hide this panel', 'Ocultar este panel') : tr('Show where this stands', 'Mostrar en qué punto está');
      });
    }
    function wider(s, n) { var x = panels(); x[s] = n; arrange(x); }
    var grip = function (s) { return '<div class="pr-grip" data-pr-grip="' + s + '" role="separator" tabindex="0" aria-orientation="vertical" aria-valuemin="' + WIDE[s][0] + '" aria-valuemax="' + WIDE[s][2] + '" aria-label="' + (s === 'left' ? tr('Width of the list of parts', 'Ancho de la lista de partes') : tr('Width of the panel on the right', 'Ancho del panel derecho')) + '"></div>'; };
    var fold = function (s) { return '<button type="button" class="pr-fold" data-pr="fold" data-side="' + s + '"></button>'; };
    root.addEventListener('pointerdown', function (ev) {
      var g = ev.target.closest('[data-pr-grip]'); if (!g || ev.button) return; ev.preventDefault(); g.focus({ preventScroll: true }); g.setPointerCapture(ev.pointerId); var s = g.dataset.prGrip, from = ev.clientX, was = panels()[s];
      var move = function (e) { wider(s, was + (s === 'left' ? 1 : -1) * (e.clientX - from)); }, end = function () { g.removeEventListener('pointermove', move); }; g.addEventListener('pointermove', move); g.addEventListener('lostpointercapture', end, { once: true });
    });
    root.addEventListener('keydown', function (ev) {
      var g = ev.target.closest('[data-pr-grip]'); if (!g) return; var s = g.dataset.prGrip, now = panels()[s], w = WIDE[s], n = { ArrowLeft: now + (s === 'left' ? -10 : 10), ArrowRight: now + (s === 'left' ? 10 : -10), Home: w[0], End: w[2] }[ev.key]; if (n == null) return; ev.preventDefault(); wider(s, n);
    });
    // A board from the older Evidence board room becomes a project, once. The board itself stays where it is.
    function fromBoard(id) {
      var b = A.board(id), made = P.list().find(function (p) { return p.board === id; }); if (made || !b) return made ? made.id : '';
      var to = P.add(short(b.question || tr('My evidence board', 'Mi tablero de evidencias'), 120)), at = Date.now(), claim = (b.claim || '').trim() ? uid() : ''; if (!to) { c.msg(COULD_NOT); return ''; }
      P.change(to, function (p) {
        p.board = id; if ((b.question || '').trim()) p.questions = [{ id: uid(), text: b.question, at: at }]; if (claim) p.claims = [{ id: claim, text: b.claim, at: at }];
        p.items = list(b.records).concat(list(b.cards).map(function (x) { return x.record; })).filter(function (r, i, l) { return r && c.record(r) && l.indexOf(r) === i; }).map(function (r) { return 'record:' + r; }); p.evidence = []; p.connections = []; p.journal = [];
        list(b.cards).forEach(function (x) {
          if (x.kind === 'note' || !c.record(x.record)) { p.journal.push({ id: uid(), text: [x.text, x.why].filter(Boolean).join('\n'), at: at }); return; }
          var e = Object.assign(card({ kind: x.kind === 'own' ? 'quote' : x.kind, sources: list(x.sources), who: x.kind === 'own' ? '' : x.who, text: x.text }, x.record), { id: uid(), at: at }); if (x.kind === 'own' && x.who) e.page = x.who; if (x.why) e.reading = x.why;
          p.evidence.push(e); if (claim) p.connections.push({ id: uid(), from: e.id, to: claim, kind: { 'for': 'supports', against: 'contradicts' }[x.col] || 'context', at: at });
        });
      });
      P.get(to).items.forEach(function (k) { var r = k.slice(7); if (R.ids('record').indexOf(r) < 0) c.save(r); }); return to;
    }
    function view(id, x) {
      if (id === 'from') { var to = fromBoard(x); history.replaceState(null, '', to ? '#project/' + to + '/board' : '#research'); if (!to) { location.reload(); return; } id = to; x = 'board'; }
      if (id !== pid) from = ''; pid = id; part = PARTS.some(function (y) { return y[0] === x; }) ? x : 'question'; if (!now()) { location.replace('#research'); return; }
      root.innerHTML = '<div class="pr"><nav class="pr-nav" aria-label="' + tr('Parts of the project', 'Partes del proyecto') + '"><a href="workspace.html#research">← ' + tr('My research', 'Mi investigación') + '</a><ul id="pr-parts"></ul>' + fold('left') + '<label class="pr-field pr-jump"><span>' + tr('Part of the project', 'Parte del proyecto') + '</span>' + choose('id="pr-part"', PARTS, part) + '</label></nav>' + grip('left') + '<section class="pr-main" id="pr-main"></section>' + grip('right') + '<aside class="pr-side"><details' + (matchMedia('(max-width:1000px)').matches ? '' : ' open') + '><summary>' + tr('Where this stands', 'En qué punto está') + '</summary><ul id="pr-stands"></ul></details><div class="pr-do">' + btn('undo', tr('Undo', 'Deshacer')) + btn('redo', tr('Redo', 'Rehacer')) + '</div>' + fold('right') + '</aside></div>'; arrange(); draw();
      if (part === 'evidence' && from) choice(from);
    }
    var on = function () { return A.shown() === 'project'; };
    root.addEventListener('click', function (ev) {
      if (!on()) return; var a = ev.target.closest('[data-pr-part]'), b = ev.target.closest('[data-pr]'), d = b && b.dataset;
      if (a && !ev.ctrlKey && !ev.metaKey && !ev.shiftKey) { ev.preventDefault(); open(a.dataset.prPart); return; } if (!b) return;
      if (d.pr === 'kind') { kind(d.kind); draw('[data-pr-kind]'); c.msg(KINDS[d.kind].steps.length ? tr('First steps are in Tasks.', 'Los primeros pasos están en Tareas.') : ''); }
      else if (d.pr === 'fold') { var pan = panels(); pan.off = pan.off.indexOf(d.side) < 0 ? pan.off.concat(d.side) : pan.off.filter(function (s) { return s !== d.side; }); arrange(pan); }
      else if (d.pr === 'go') open(d.to); else if (d.pr === 'drop') drop(d.l, d.id); else if (d.pr === 'undo' || d.pr === 'redo') walk(d.pr);
      else if (d.pr === 'out') { set(function (p) { p.items = p.items.filter(function (k) { return k !== d.key; }); var gone = list(p.sources).filter(function (s) { return s.key === d.key; }).map(function (s) { return s.id; }); p.sources = list(p.sources).filter(function (s) { return s.key !== d.key; }); p.connections = list(p.connections).filter(function (x) { return gone.indexOf(x.from) < 0 && gone.indexOf(x.to) < 0; }); }); draw('h2'); c.msg(tr('Taken out of this project. It is still on your shelf.', 'Fuera de este proyecto. Sigue en su estante.')); }
      else if (d.pr === 'take') { var id = c.recordOf(d.key); open('evidence'); choice(id); }
      else if (d.pr === 'find') { take(d.id); var q = $('pr-find').value; draw(); $('pr-find').value = q; hits(q.trim()); $('pr-find').focus({ preventScroll: true }); c.msg(tr('Added to the project and to your shelf.', 'Añadido al proyecto y a su estante.')); }
      else if (d.pr === 'pick') { var x = A.passages(c.record(from))[+d.i], top = $('pr-lines').scrollTop; add('evidence', card(x, from)); draw(); $('pr-lines').scrollTop = top; $('pr-lines').focus({ preventScroll: true }); c.msg(tr('Added to your evidence.', 'Añadido a su evidencia.')); }
      else if (d.pr === 'see') see(+d.n, b.parentNode.querySelector('small').textContent); else if (d.pr === 'back') back(+d.n); else if (d.pr === 'close') { $('pr-past').innerHTML = ''; $('pr-main').querySelector('h2').focus({ preventScroll: true }); }
    });
    root.addEventListener('submit', function (ev) {
      if (!on()) return; var f = ev.target, d = f.dataset, text = f.elements.text && f.elements.text.value.trim(); ev.preventDefault();
      if ('prAsk' in d) { if (!text || text === question(now())) return; add('questions', { text: text, why: f.elements.why ? f.elements.why.value.trim() : '' }); draw('h2'); }
      else if (d.prAdd) { if (!text) return; add(d.prAdd, d.prAdd === 'hypotheses' ? { text: text, state: 'open' } : { text: text }); draw('[data-pr-add] [name=text]'); }
      else if (d.prTie) { add('connections', { from: f.elements.e.value, to: d.prTie, kind: f.elements.kind.value }); draw('[data-pr-f="claims:' + d.prTie + ':text"]'); }
      else if ('prOwn' in d) { var o = {}; ['words'].concat(FIELDS.map(function (x) { return x[0]; })).forEach(function (k) { var v = f.elements[k].value.trim(); if (v) o[k] = v; }); if (o.words) { add('evidence', o); draw('h2'); c.msg(tr('Added to your evidence.', 'Añadido a su evidencia.')); } }
    });
    function typed(t) {
      var x = t.dataset.prF.split(':'); if (x.length === 1) set(function (p) { p[x[0]] = t.value; }); else edit(x[0], x[1], function (r) { r[x[2]] = t.value; if (x[2] === 'link' && !t.value) delete r.link; }); around();
    }
    root.addEventListener('input', function (ev) {
      if (!on()) return; var t = ev.target; if (t.dataset.prF && t.tagName !== 'SELECT') typed(t); else if (t.dataset.prNote) source(t.dataset.prNote, { note: t.value }); else if (t.id === 'pr-find') hits(t.value.trim());
    });
    root.addEventListener('change', function (ev) {
      if (!on()) return; var t = ev.target, d = t.dataset;
      if (t.id === 'pr-part') open(t.value); else if ('prKind' in d) { kind(t.value); draw('[data-pr-kind]'); } else if (t.id === 'pr-from') { if (t.value) choice(t.value); else { from = ''; draw('#pr-from'); } }
      else if (d.prF && t.tagName === 'SELECT') { typed(t); if (/^connections/.test(d.prF)) draw('[data-pr-f="' + d.prF + '"]'); }
      else if (d.prSeen) { source(d.prSeen, { state: t.checked ? 'examined' : 'waiting' }); draw('[data-pr-seen="' + CSS.escape(d.prSeen) + '"]'); }
      else if (d.prIn) { P.put(pid, d.prIn, true); draw('h2'); }
      else if (d.prDone) { edit('tasks', d.prDone, function (x) { if (t.checked) x.done = true; else delete x.done; }); draw('[data-pr-done="' + d.prDone + '"]'); }
      else if (d.prRest) { edit('conclusions', d.prRest, function (x) { x.claims = list(x.claims).filter(function (y) { return y !== t.value; }).concat(t.checked ? t.value : []); }); draw('[data-pr-rest="' + d.prRest + '"][value="' + t.value + '"]'); }
    });
    // Another tab changed the project, or a change could not be stored. What is being typed is left alone.
    P.listen(function (x) { if (!on() || !$('pr-main')) return; if (x.failed) c.msg(COULD_NOT); if (!now()) { location.hash = 'research'; return; } if (x.failed || !/^(TEXTAREA|INPUT|SELECT)$/.test(document.activeElement.tagName) || !root.contains(document.activeElement)) draw(); else around(); });
    return { view: view, paper: function (id, style) { var p = P.get(id); return p ? paper(p, style) : ''; } };
  } };
})();
