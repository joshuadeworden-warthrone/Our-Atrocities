/* "Be the investigator": short cases built from documents in the records (data/cases.json).
   A student reads what officials said, judges each document, and gives a first answer. More documents then arrive one at a time,
   and the student says where they stand after each. They name what is missing, give a final answer, and only then see what the records show
   beside their own case. Nothing is scored: the judging is theirs, and the reasons are shown.
   classroom.js calls OACases.create() with its helpers. Work is kept in this browser under oa-cases. */
(function () {
  'use strict';
  var TRUST = [['rely', ['Rely on it', 'Confiar']], ['care', ['Use with care', 'Usar con cuidado']], ['doubt', ['Do not rely on it', 'No confiar']]];
  // What makes a document worth more or less. The student ticks what applies; the reveal says how the document held up.
  var SIGNS = [['there', ['They were there', 'Estaba allí']], ['then', ['Made at the time', 'Hecho en su momento']], ['private', ['Not meant for the public', 'No era para el público']], ['gain', ['Something to gain or protect', 'Algo que ganar o proteger']], ['backed', ['Another document backs it up', 'Otro documento lo respalda']]];
  var ROLES = [['officials', 'The officials’ words', 'You read what people in charge said. Your job is to put their side as strongly as it can fairly be put, and then to say where it is weak.'], ['records', 'The paper trail', 'You read files, orders, reports and recordings. Your job is to say what they prove, and what they only suggest.'], ['witnesses', 'The people who spoke up', 'You read what people saw, knew or objected to. Your job is to say how each one knew, and what it cost them or gained them.']];
  window.OACases = { create: function (h) {
    var tr = h.tr, esc = h.esc, KEY = 'oa-cases', $ = h.$;
    var all = function () { return h.map(KEY); };
    var cases = function () { return h.cases(); };
    var has = function (id) { return Object.prototype.hasOwnProperty.call(cases(), id); };
    var work = function (id) { var w = all()[id]; return w && typeof w === 'object' ? w : { trust: {}, why: {}, signs: {}, now: {}, key: [], gaps: [] }; };
    var seen = function (c, w) { return w.done ? c.two.length : Math.min(Math.max(1, +w.seen || 1), c.two.length); };
    var signs = function (w, n) { return h.list((w.signs || {})[n]); };
    function save(id, fn) { var m = all(), w = work(id); fn(w); w.at = Date.now(); m[id] = w; h.keep(KEY, m); return w; }
    var trustName = function (k) { var t = TRUST.find(function (x) { return x[0] === k; }); return t ? tr(t[1][0], t[1][1]) : ''; };
    var docs = function (c) { return c.one.concat(c.two).map(function (d, i) { return { d: d, n: i + 1 }; }); };
    var stage = function (w) { return w.done ? 3 : w.first != null && w.open ? 2 : 1; };
    var cited = function (c, t) { var e = h.record(c.record); return esc(t).replace(/\s*\[(s\d+)\]/g, function (m, s) { var x = h.src(e, s); return x ? ' <a class="case-src" href="' + esc(h.sourceURL(e.id, s)) + '" target="_blank" rel="noopener">' + esc(x.publisher || x.title) + '</a>' : ''; }); };

    function list() {
      h.head(tr('Be the investigator', 'Investigue el caso'), tr('Read what officials said. Decide what you trust. Then open the second folder.', 'Lea lo que dijeron las autoridades. Decida en qué confía. Luego abra la segunda carpeta.'));
      h.root.innerHTML = '<ol class="case-how"><li><b>' + tr('Judge', 'Juzgue') + '</b> ' + tr('Weigh each document. Who made it, and why?', 'Valore cada documento. ¿Quién lo hizo y por qué?') + '</li><li><b>' + tr('Decide', 'Decida') + '</b> ' + tr('Give a first answer. New documents then arrive one at a time.', 'Dé una primera respuesta. Luego llegan documentos nuevos, uno a uno.') + '</li><li><b>' + tr('Check', 'Compruebe') + '</b> ' + tr('Put your case beside what the records show.', 'Compare su caso con lo que muestran los registros.') + '</li></ol>' +
        '<div class="lesson-grid">' + Object.keys(cases()).map(function (id) {
          var c = cases()[id], w = all()[id], s = w ? stage(w) : 0;
          return '<article class="panel lesson"><span class="desk-kicker">' + esc(c.when) + ' · ' + docs(c).length + ' ' + tr('documents', 'documentos') + '</span><h3>' + esc(c.title) + '</h3><p class="lesson-q">' + esc(c.question) + '</p><p class="small">' + esc(c.content) + '</p><div class="lesson-go"><a class="btn primary" href="workspace.html#cases/' + id + '">' + (s === 3 ? tr('See my case', 'Ver mi caso') : s ? tr('Continue', 'Continuar') : tr('Open the case', 'Abrir el caso')) + '</a></div></article>';
        }).join('') + '</div>';
    }

    function exhibit(id, x, w, reveal) {
      var c = cases()[id], d = x.d, e = h.record(c.record), pic = d.photo != null && h.photo(c.record, d.photo), s = pic ? { url: pic.link, title: pic.caption, publisher: pic.credit } : h.src(e, d.s), n = x.n, chosen = (w.trust || {})[n];
      return '<article class="exhibit" data-doc="' + n + '" tabindex="-1"><header><span class="exhibit-n">' + tr('Document', 'Documento') + ' ' + n + ' / ' + docs(c).length + '</span><span>' + esc(d.kind) + '</span></header>' + (pic ? '<img class="exhibit-photo" loading="lazy" src="' + esc(pic.src) + '" alt="' + esc(d.text) + '">' : '') + '<p class="exhibit-text">' + esc(d.text) + '</p><p class="exhibit-by"><b>' + esc(d.by) + '</b><br>' + esc(d.when) + '</p>' +
        (s && (reveal || !d.hide) ? '<p class="small"><a href="' + esc(h.safeURL(s.url)) + '" target="_blank" rel="noopener noreferrer">' + tr('Open the source', 'Abrir la fuente') + ' ↗</a>' + (reveal ? ' ' + esc(s.title) + ', ' + esc(s.publisher || '') : '') + '</p>' : '<p class="small">' + tr('The source opens at the end, because its title gives the answer away.', 'La fuente se abre al final, porque su título revela la respuesta.') + '</p>') +
        (reveal ? '<div class="held"><p class="held-you"><b>' + tr('You said:', 'Usted dijo:') + '</b> ' + (trustName(chosen) || tr('no judgment', 'sin juicio')) + ((w.why || {})[n] ? '. “' + esc(w.why[n]) + '”' : '') + (signs(w, n).length ? '<br><span class="small">' + tr('You noticed: ', 'Usted notó: ') + SIGNS.filter(function (g) { return signs(w, n).indexOf(g[0]) >= 0; }).map(function (g) { return tr(g[1][0], g[1][1]).toLowerCase(); }).join(', ') + '</span>' : '') + '</p><p><b>' + tr('How it held up:', 'Cómo resistió:') + '</b> ' + cited(c, d.held) + '</p></div>' :
          '<fieldset class="signs"><legend>' + tr('Check what applies', 'Marque lo que corresponda') + '</legend>' + SIGNS.map(function (g) { return '<label><input type="checkbox" data-sign="' + n + '" value="' + g[0] + '"' + (signs(w, n).indexOf(g[0]) >= 0 ? ' checked' : '') + '><span>' + tr(g[1][0], g[1][1]) + '</span></label>'; }).join('') + '</fieldset><fieldset class="trust"><legend>' + tr('How far would you trust this?', '¿Cuánto confiaría en esto?') + '</legend>' + TRUST.map(function (t) { return '<label><input type="radio" name="t' + n + '" data-trust="' + n + '" value="' + t[0] + '"' + (chosen === t[0] ? ' checked' : '') + '><span>' + tr(t[1][0], t[1][1]) + '</span></label>'; }).join('') + '</fieldset><label class="exhibit-why">' + tr('Why?', '¿Por qué?') + '<input data-case-why="' + n + '" maxlength="400" value="' + esc((w.why || {})[n] || '') + '" placeholder="' + tr('What did they want people to believe?', '¿Qué querían que la gente creyera?') + '"></label>') + '</article>';
    }
    function choose(c, w, which) {
      var v = w[which];
      return '<fieldset class="case-answer"><legend>' + esc(c.question) + '</legend>' + c.options.map(function (o, i) { return '<label><input type="radio" name="' + which + '" data-case-answer="' + which + '" value="' + i + '"' + (v === i ? ' checked' : '') + '><span>' + esc(o) + '</span></label>'; }).join('') + '</fieldset>' +
        '<label class="case-because">' + tr('Because…', 'Porque…') + '<textarea rows="3" data-case-because="' + which + '" maxlength="2000">' + esc(w[which + 'Why'] || '') + '</textarea></label>';
    }
    // After each new document: has it moved you? The path is shown at the end.
    function stand(c, w, n) {
      return '<fieldset class="stand"><legend>' + tr('After this document, I think', 'Tras este documento, creo que') + '</legend>' + c.options.map(function (o, i) { return '<label><input type="radio" name="now' + n + '" data-case-now="' + n + '" value="' + i + '"' + ((w.now || {})[n] === i ? ' checked' : '') + '><span>' + esc(o) + '</span></label>'; }).join('') + '</fieldset>';
    }
    // The first answer stays on the page as the student left it, so there is something to measure the final answer against.
    var firstSaid = function (c, w) { return '<section class="panel case-first"><h2>' + tr('Your first answer', 'Su primera respuesta') + '</h2><p>' + esc(c.options[w.first]) + (w.firstWhy ? '<br><span class="small">“' + esc(w.firstWhy) + '”</span>' : '') + '</p></section>'; };
    var words = function (c) { return h.list(c.words).length ? '<details class="case-words"><summary>' + tr('Words you may need', 'Palabras útiles') + '</summary><dl>' + c.words.map(function (x) { return '<dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd>'; }).join('') + '</dl></details>' : ''; };
    function timeline(c) {
      var t = h.list(c.timeline); if (!t.length) return '';
      return '<h3>' + tr('When it could have been stopped', 'Cuándo se pudo detener') + '</h3><ol class="case-line">' + t.map(function (x) { return '<li' + (x[2] ? ' class="is-chance"' : '') + '><b>' + esc(x[0]) + '</b><span>' + cited(c, x[1]) + '</span></li>'; }).join('') + '</ol>';
    }
    function path(c, w) {
      var last = w.first, out = [tr('You began with: ', 'Empezó con: ') + c.options[w.first]];
      docs(c).slice(c.one.length).forEach(function (x) { var v = (w.now || {})[x.n]; if (v == null || v === last) return; last = v; out.push(tr('Document ', 'El documento ') + x.n + ' (' + x.d.by + ')' + tr(' moved you to: ', ' le llevó a: ') + c.options[v]); });
      if (w.final !== last) out.push(tr('In the end you chose: ', 'Al final eligió: ') + c.options[w.final]);
      return out;
    }
    // Points about the reasoning, never a score.
    function reasoning(c, w) {
      var all = docs(c), key = h.list(w.key), out = [], judged = all.filter(function (x) { return (w.trust || {})[x.n]; }).length, why = all.filter(function (x) { return ((w.why || {})[x.n] || '').trim(); }).length;
      out.push(tr('You judged ', 'Juzgó ') + judged + tr(' of ', ' de ') + all.length + tr(' documents and gave a reason for ', ' documentos y dio razones para ') + why + '.');
      all.forEach(function (x) { if (key.indexOf(x.n) >= 0 && (w.trust || {})[x.n] === 'doubt') out.push(tr('You leaned on document ', 'Se apoyó en el documento ') + x.n + tr(', but you also said not to rely on it. Which is it?', ', pero también dijo que no era fiable. ¿Cuál de las dos?')); });
      if (!key.length) out.push(tr('You did not name the documents that matter most. Which would you show a jury?', 'No eligió los documentos más importantes. ¿Cuáles mostraría a un jurado?'));
      if (key.length && all.every(function (x) { return key.indexOf(x.n) < 0 || x.d.role === 'officials'; })) out.push(tr('All your key evidence came from officials. What backs it up?', 'Toda su evidencia clave vino de autoridades. ¿Qué la respalda?'));
      if (!(w.finalWhy || '').trim()) out.push(tr('You did not say why. An answer with no reason cannot be checked.', 'No explicó por qué. Una respuesta sin razones no se puede comprobar.'));
      return out;
    }
    function view(id, jump) {
      if (!has(id)) { h.go('cases'); return; }
      var c = cases()[id], w = work(id), at = stage(w), one = docs(c).slice(0, c.one.length), two = docs(c).slice(c.one.length), e = h.record(c.record);
      h.head(c.title, c.question);
      var html = '<p class="case-back"><a href="workspace.html#cases">← ' + tr('All cases', 'Todos los casos') + '</a></p><section class="panel case-scene"><p>' + esc(c.scene) + '</p>' + words(c) + '<p class="small">' + tr('Content note: ', 'Aviso de contenido: ') + esc(c.content) + '</p></section>';
      if (at === 3) {
        html += '<section class="panel case-shows" id="case-3" tabindex="-1"><div class="case-two"><div><h2>' + tr('Your case', 'Su caso') + '</h2><p class="case-verdict">' + esc(c.options[w.final] || '') + '</p>' + (w.finalWhy ? '<p>“' + esc(w.finalWhy) + '”</p>' : '') + '<h3>' + tr('How your thinking moved', 'Cómo cambió su idea') + '</h3><ol class="case-path">' + path(c, w).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol><h3>' + tr('Your reasoning', 'Su razonamiento') + '</h3><ul>' + reasoning(c, w).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' +
          '<div><h2>' + tr('What the records show', 'Qué muestran los registros') + '</h2><p class="case-verdict">' + cited(c, c.shows) + '</p><h3>' + tr('Still argued about', 'Aún se discute') + '</h3><p>' + cited(c, c.open) + '</p><h3>' + tr('The people in this case', 'Las personas de este caso') + '</h3><p>' + cited(c, c.people) + '</p></div></div>' +
          timeline(c) + '<h3>' + tr('What was missing from the file', 'Lo que faltaba en el expediente') + '</h3><dl class="case-gaps">' + h.list(c.gaps).map(function (g, i) { return '<div><dt>' + esc(g.q) + (h.list(w.gaps).indexOf(i) >= 0 ? ' <span class="small">' + tr('You asked for this.', 'Usted lo pidió.') + '</span>' : '') + '</dt><dd>' + (g.found ? cited(c, g.found) : tr('Our record does not answer this. The gap is part of the story.', 'Nuestro registro no lo responde. El vacío es parte de la historia.')) + '</dd></div>'; }).join('') + (w.gap ? '<div><dt>' + tr('You also asked: ', 'También preguntó: ') + esc(w.gap) + '</dt><dd>' + tr('Look for it in the full record. If it is not there, who might have it?', 'Búsquelo en el registro completo. Si no está, ¿quién podría tenerlo?') + '</dd></div>' : '') + '</dl>' +
          '<div class="desk-actions"><a class="btn primary" href="events/' + encodeURIComponent(e.id) + '.html" target="_blank" rel="noopener">' + tr('Read the full record', 'Leer el registro completo') + '</a><button type="button" class="btn" data-case="board" data-id="' + id + '">' + tr('Move my key evidence to a board', 'Llevar mi evidencia clave a un tablero') + '</button><a class="btn" href="workspace.html#print/case/' + id + '">' + tr('Print my case report', 'Imprimir mi informe') + '</a></div></section>';
      }
      html += '<section class="folder"><h2>' + tr('Folder 1: What officials said', 'Carpeta 1: Lo que dijeron las autoridades') + '</h2><div class="exhibits">' + one.map(function (x) { return exhibit(id, x, w, at === 3); }).join('') + '</div></section>';
      if (at === 2) html += firstSaid(c, w);
      if (at === 1) html += '<section class="panel case-step"><h2>' + tr('Your first answer', 'Su primera respuesta') + '</h2>' + choose(c, w, 'first') + (at === 1 ? '<button type="button" class="btn primary" data-case="open" data-id="' + id + '">' + tr('Open the second folder', 'Abrir la segunda carpeta') + '</button>' : '') + '</section>';
      var shownNow = two.slice(0, seen(c, w)), more = two.length - shownNow.length;
      if (at > 1) html += '<section class="folder" id="case-2" tabindex="-1"><h2>' + tr('Folder 2: What else was known', 'Carpeta 2: Qué más se sabía') + '</h2><div class="exhibits">' + shownNow.map(function (x) { return exhibit(id, x, w, at === 3); }).join('') + '</div>' +
        (at === 2 && more ? '<div class="panel case-next">' + stand(c, w, shownNow[shownNow.length - 1].n) + '<button type="button" class="btn primary" data-case="next" data-id="' + id + '">' + tr('Open the next document', 'Abrir el siguiente documento') + '</button><p class="small">' + more + ' ' + (more === 1 ? tr('more to come', 'por llegar') : tr('more to come', 'por llegar')) + '</p></div>' : '') + '</section>';
      if (at === 2 && !more) html += '<section class="panel case-step" id="case-final" tabindex="-1"><fieldset class="case-gap"><legend>' + tr('What is missing from this file? Check what you would ask for.', '¿Qué falta en este expediente? Marque lo que pediría.') + '</legend>' + h.list(c.gaps).map(function (g, i) { return '<label><input type="checkbox" data-case-gap="' + i + '"' + (h.list(w.gaps).indexOf(i) >= 0 ? ' checked' : '') + '><span>' + esc(g.q) + '</span></label>'; }).join('') + '</fieldset><label class="case-because">' + tr('Something else I would ask', 'Otra cosa que preguntaría') + '<input data-case-ask maxlength="300" value="' + esc(w.gap || '') + '"></label></section><section class="panel case-step"><h2>' + tr('Your final answer', 'Su respuesta final') + '</h2><p>' + tr('Has anything changed your mind? You may keep your answer if the evidence holds.', '¿Algo le hizo cambiar de opinión? Puede mantener su respuesta si la evidencia la sostiene.') + '</p>' + choose(c, w, 'final') +
        '<fieldset class="case-key"><legend>' + tr('Which documents matter most? Pick up to three.', '¿Qué documentos importan más? Elija hasta tres.') + '</legend>' + docs(c).map(function (x) { return '<label><input type="checkbox" data-case-key="' + x.n + '"' + (h.list(w.key).indexOf(x.n) >= 0 ? ' checked' : '') + '><span>' + x.n + '. ' + esc(x.d.by) + '</span></label>'; }).join('') + '</fieldset><button type="button" class="btn primary" data-case="done" data-id="' + id + '">' + tr('See what the records show', 'Ver lo que muestran los registros') + '</button></section>';
      if (at > 1 || w.first != null) html += '<p><button type="button" class="room-link" data-case="reset" data-id="' + id + '">' + tr('Start this case over', 'Empezar este caso de nuevo') + '</button></p>';
      h.root.innerHTML = '<div class="case" data-case-id="' + id + '">' + html + '</div>';
      if (jump && $('case-' + at)) { $('case-' + at).focus({ preventScroll: true }); $('case-' + at).scrollIntoView(); }
    }
    var DO = {
      open: function (id) { var w = work(id); if (w.first == null) { h.say(tr('Choose a first answer. You can change it later.', 'Elija una primera respuesta. Podrá cambiarla después.')); h.root.querySelector('[data-case-answer]').focus(); return; } save(id, function (x) { x.open = 1; }); view(id, true); },
      next: function (id) {
        var c = cases()[id], w = work(id), n = c.one.length + seen(c, w);
        if ((w.now || {})[n] == null) { h.say(tr('Say what you think now, then open the next one.', 'Diga qué piensa ahora y abra el siguiente.')); h.root.querySelector('[data-case-now]').focus(); return; }
        save(id, function (x) { x.seen = seen(c, w) + 1; }); view(id);
        var el = h.root.querySelector('[data-doc="' + (n + 1) + '"]'); el.focus({ preventScroll: true }); el.scrollIntoView({ block: 'start' });
      },
      done: function (id) { var w = work(id); if (w.final == null) { h.say(tr('Choose your final answer first.', 'Elija primero su respuesta final.')); h.root.querySelector('[data-case-answer="final"]').focus(); return; } save(id, function (x) { x.done = 1; }); view(id, true); },
      reset: function (id, b) { h.confirm(b, 'case' + id, function () { var m = all(); delete m[id]; h.keep(KEY, m); view(id); }); },
      board: function (id) {
        var c = cases()[id], w = work(id), key = h.list(w.key), pick = docs(c).filter(function (x) { return !key.length || key.indexOf(x.n) >= 0; });
        h.board(c.question, c.options[w.final] || '', c.record, pick.map(function (x) { return { kind: 'record', text: x.d.text, who: x.d.by + ', ' + x.d.when, sources: [x.d.s], why: (w.why || {})[x.n] || '' }; }));
      }
    };
    function listen(root) {
      root.addEventListener('click', function (ev) { var b = ev.target.closest('[data-case]'); if (b) DO[b.dataset.case](b.dataset.id, b); });
      root.addEventListener('input', function (ev) {
        var t = ev.target, box = t.closest('[data-case-id]'); if (!box) return; var id = box.dataset.caseId;
        if (t.dataset.trust) save(id, function (w) { w.trust = w.trust || {}; w.trust[t.dataset.trust] = t.value; });
        else if (t.dataset.sign) save(id, function (w) { w.signs = w.signs || {}; w.signs[t.dataset.sign] = signs(w, t.dataset.sign).filter(function (x) { return x !== t.value; }).concat(t.checked ? t.value : []); });
        else if (t.dataset.caseNow) save(id, function (w) { w.now = w.now || {}; w.now[t.dataset.caseNow] = +t.value; });
        else if (t.dataset.caseGap) save(id, function (w) { var g = +t.dataset.caseGap; w.gaps = h.list(w.gaps).filter(function (x) { return x !== g; }).concat(t.checked ? g : []); });
        else if (t.dataset.caseAsk != null) save(id, function (w) { w.gap = t.value; });
        else if (t.dataset.caseWhy) save(id, function (w) { w.why = w.why || {}; w.why[t.dataset.caseWhy] = t.value; });
        else if (t.dataset.caseAnswer) save(id, function (w) { w[t.dataset.caseAnswer] = +t.value; });
        else if (t.dataset.caseBecause) save(id, function (w) { w[t.dataset.caseBecause + 'Why'] = t.value; });
        else if (t.dataset.caseKey) { var n = +t.dataset.caseKey, now = h.list(work(id).key); if (t.checked && now.length >= 3) { t.checked = false; h.say(tr('Three is the most. Uncheck one to swap it.', 'Tres es el máximo. Quite uno para cambiarlo.')); return; } save(id, function (w) { w.key = now.filter(function (x) { return x !== n; }).concat(t.checked ? n : []); }); }
      });
    }

    // On paper. The report is a student's own work; the case file is for classes without devices, with the answers on the last page.
    function report(id, inner) {
      var c = cases()[id], w = work(id), key = h.list(w.key);
      return (inner ? '<h2>Case report: ' + esc(c.title) + '</h2>' : h.nameRow + '<p class="p-kicker">Case report</p><h1>' + esc(c.title) + '</h1>') + '<p><b>' + esc(c.question) + '</b></p><table><tbody><tr><th scope="row">First answer</th><td>' + (esc(c.options[w.first] || '') || '<span class="p-todo">Not answered</span>') + '<br><small>' + esc(w.firstWhy || '') + '</small></td></tr><tr><th scope="row">Final answer</th><td>' + (esc(c.options[w.final] || '') || '<span class="p-todo">Not answered</span>') + '<br><small>' + esc(w.finalWhy || '') + '</small></td></tr></tbody></table>' + (w.done ? '<h2>How my thinking moved</h2><ol>' + path(c, w).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>' : '') +
        '<h2>How I judged the documents</h2><table><thead><tr><th>Document</th><th>My judgment</th><th>Why</th></tr></thead><tbody>' + docs(c).map(function (x) { var t = TRUST.find(function (y) { return y[0] === (w.trust || {})[x.n]; }); return '<tr><td>' + x.n + '. ' + esc(x.d.by) + ', ' + esc(x.d.when) + (key.indexOf(x.n) >= 0 ? ' <b>(key evidence)</b>' : '') + '</td><td>' + (t ? t[1][0] : '') + '</td><td>' + esc((w.why || {})[x.n] || '') + '</td></tr>'; }).join('') + '</tbody></table>' +
        (inner ? '' : '<h2>What is missing from the file?</h2><ul>' + h.list(w.gaps).map(function (i) { return '<li>' + esc((h.list(c.gaps)[i] || {}).q || '') + '</li>'; }).join('') + (w.gap ? '<li>' + esc(w.gap) + '</li>' : '') + '</ul>' + (h.list(w.gaps).length || w.gap ? '' : h.lines(4)));
    }
    var plain = function (t) { return esc(t).replace(/\s*\[(s\d+)\]/g, ''); };
    function sheet(c, x) {
      var p = x.d.photo != null && h.photo(c.record, x.d.photo);
      return '<div class="p-doc"><p class="p-kicker">Document ' + x.n + ' · ' + esc(x.d.kind) + '</p>' + (p ? '<img src="' + esc(p.src) + '" alt="' + esc(x.d.text) + '">' : '') + '<p class="p-big">' + esc(x.d.text) + '</p><p><small>' + esc(x.d.by) + ' · ' + esc(x.d.when) + '</small></p><p>' + SIGNS.map(function (g) { return '☐ ' + g[1][0]; }).join('&ensp;') + '</p><p><b>Trust it?</b>&ensp;' + TRUST.map(function (t) { return '☐ ' + t[1][0]; }).join('&ensp;') + '</p><p>Why?</p>' + h.lines(2) + '</div>';
    }
    var answer = function (c, t) { return '<div class="p-q"><h2>' + t + '</h2><p>' + esc(c.question) + '</p><p>' + c.options.map(function (o) { return '☐ ' + esc(o); }).join('<br>') + '</p><p>Because:</p>' + h.lines(3) + '</div>'; };
    function teacher(c) {
      var e = h.record(c.record);
      return '<section class="p-break"><p class="p-kicker">For the teacher</p><h1>What the records show</h1><p>' + plain(c.shows) + '</p><p><b>Still argued about.</b> ' + plain(c.open) + '</p><p><b>The people in this case.</b> ' + plain(c.people) + '</p>' + (h.list(c.timeline).length ? '<h2>When it could have been stopped</h2><ul>' + c.timeline.map(function (x) { return '<li><b>' + esc(x[0]) + '.</b> ' + plain(x[1]) + '</li>'; }).join('') + '</ul>' : '') + '<p><b>Content note.</b> ' + esc(c.content) + '. <b>Suggested for</b> ' + esc(c.grades.toLowerCase()) + '. Allow about 45 minutes.</p><h2>How each document held up</h2><ol>' + docs(c).map(function (x) { var s = h.src(e, x.d.s), p = x.d.photo != null && h.photo(c.record, x.d.photo); return '<li><b>' + esc(x.d.by) + '.</b> ' + plain(x.d.held) + ' <small>Source: ' + (p ? esc(p.credit) : esc(s.title) + ', ' + esc(s.publisher || '') + '. ' + esc(h.safeURL(s.url))) + '</small></li>'; }).join('') + '</ol>' +
        '<h2>What was missing from the file</h2><ul>' + h.list(c.gaps).map(function (g) { return '<li><b>' + esc(g.q) + '</b> ' + (g.found ? plain(g.found) : 'Our record does not answer this.') + '</li>'; }).join('') + '</ul>' +
        '<h2>Marking the case</h2><p>Mark the reasoning, not the answer. A student who picked another answer and defended it from the documents has done the work.</p><table class="p-rubric"><thead><tr><th></th><th>Strong</th><th>Getting there</th><th>Not yet</th></tr></thead><tbody>' +
        [['Trust', 'Says who made each document, when, and what they had to gain', 'Judges documents, with few reasons', 'Accepts or rejects them all alike'], ['Evidence', 'Rests on documents that back each other up', 'Rests on one document', 'Gives an opinion only'], ['New evidence', 'Explains why each new document did or did not change the answer', 'Changes the answer without saying why', 'Ignores what does not fit'], ['Gaps', 'Names what is missing and who might have it', 'Names something missing', 'Treats the file as complete']].map(function (r) { return '<tr><th scope="row">' + r[0] + '</th><td>' + r.slice(1).join('</td><td>') + '</td></tr>'; }).join('') + '</tbody></table></section>';
    }
    function file(id) {
      var c = cases()[id], all = docs(c), k = c.one.length;
      return h.nameRow + '<p class="p-kicker">Be the investigator · Folder 1: What officials said</p><h1>' + esc(c.title) + '</h1><p>' + esc(c.scene) + '</p>' + (h.list(c.words).length ? '<p><small>' + c.words.map(function (x) { return '<b>' + esc(x[0]) + '.</b> ' + esc(x[1]); }).join(' ') + '</small></p>' : '') + all.slice(0, k).map(function (x) { return sheet(c, x); }).join('') + answer(c, 'First answer') +
        '<section class="p-break"><p class="p-kicker">Hand these out one at a time, after the first answer</p><h1>Folder 2: What else was known</h1>' + all.slice(k).map(function (x) { return sheet(c, x) + '<p>Has this changed your mind? ☐ No ☐ Yes, because:</p>' + h.lines(1); }).join('') + '<div class="p-q"><h2>What is missing from this file?</h2>' + h.lines(3) + '</div>' + answer(c, 'Final answer') + '</section>' + teacher(c);
    }
    // For a whole class: each team sees only its own documents, then the teams argue the case together.
    function team(id) {
      var c = cases()[id], all = docs(c), roles = ROLES.filter(function (r) { return all.some(function (x) { return x.d.role === r[0]; }); });
      return '<p class="p-kicker">Be the investigator · Team version</p><h1>' + esc(c.title) + '</h1><p class="p-big">' + esc(c.question) + '</p><p>' + esc(c.scene) + '</p><h2>How to run it in 45 minutes</h2><table><thead><tr><th>Time</th><th>Step</th></tr></thead><tbody>' +
        [['5 min', 'Read the scene aloud. Say that these are real people, and share the content note: ' + c.content + '. Everyone writes a first guess.'], ['12 min', 'Split the class into teams. Each team judges only its own documents. The missing evidence team lists what it would need to see.'], ['15 min', 'Hold the hearing. Each team has three minutes to say what its documents prove and how far to trust them. The missing evidence team asks the questions.'], ['8 min', 'Everyone writes a final answer alone, using documents from at least two teams.'], ['5 min', 'Read out what the records show, on the last pages. Talk about what is still argued about.']].map(function (r) { return '<tr><td>' + r[0] + '</td><td>' + esc(r[1]) + '</td></tr>'; }).join('') + '</tbody></table><p>Do not ask students to act out victims or the people who harmed them. Teams speak for documents, not as characters.</p>' +
        roles.map(function (r) { return '<section class="p-break"><p class="p-kicker">Team sheet</p><h1>' + r[1] + '</h1><p>' + r[2] + '</p><p><b>' + esc(c.question) + '</b></p>' + all.filter(function (x) { return x.d.role === r[0]; }).map(function (x) { return sheet(c, x); }).join('') + '<div class="p-q"><h2>What our documents prove</h2>' + h.lines(3) + '</div></section>'; }).join('') +
        '<section class="p-break"><p class="p-kicker">Team sheet</p><h1>The missing evidence</h1><p>Every file has holes. Your job is to work out what is not here, who might have it, and why it might be missing. Then question the other teams.</p><p><b>' + esc(c.question) + '</b></p><p>' + esc(c.scene) + '</p>' + ['Whose voice would you expect to hear, and why might it be missing?', 'What document would settle the question? Who would have it?', 'What will you ask the other teams?'].map(function (q) { return '<div class="p-q"><p><b>' + q + '</b></p>' + h.lines(4) + '</div>'; }).join('') + '</section>' +
        '<section class="p-break">' + h.nameRow + '<h1>' + esc(c.title) + '</h1>' + answer(c, 'First guess') + answer(c, 'Final answer, after the hearing') + '<p>The documents I used:</p>' + h.lines(2) + '</section>' + teacher(c);
    }
    function restore(x) {
      var m = all(); if (!x || typeof x !== 'object') return true;
      Object.keys(x).forEach(function (id) { var w = x[id]; if (!has(id) || m[id] || !w || typeof w !== 'object') return; var c = cases()[id], o = { trust: {}, why: {}, signs: {}, now: {}, gaps: h.list(w.gaps).filter(function (n) { return h.list(c.gaps)[n]; }).slice(0, 9), gap: typeof w.gap === 'string' ? w.gap.slice(0, 300) : '', seen: Math.floor(+w.seen) || 1, key: h.list(w.key).filter(function (n) { return Number.isInteger(n); }).slice(0, 3), at: +w.at || 0 };
        docs(c).forEach(function (d) { if (c.options[(w.now || {})[d.n]]) o.now[d.n] = w.now[d.n]; o.signs[d.n] = signs(w, d.n).filter(function (x) { return SIGNS.some(function (g) { return g[0] === x; }); }); if (trustName((w.trust || {})[d.n])) o.trust[d.n] = w.trust[d.n]; if (typeof (w.why || {})[d.n] === 'string') o.why[d.n] = w.why[d.n].slice(0, 400); });
        ['first', 'final'].forEach(function (k) { if (c.options[w[k]]) o[k] = w[k]; if (typeof w[k + 'Why'] === 'string') o[k + 'Why'] = w[k + 'Why'].slice(0, 2000); });
        if (o.first != null && w.open) o.open = 1; if (o.open && o.final != null && w.done) o.done = 1; m[id] = o; });
      return h.write(KEY, m);
    }
    return { key: KEY, has: has, list: list, view: view, listen: listen, report: report, file: file, team: team, restore: restore, all: all, stage: function (id) { var w = all()[id]; return w ? stage(w) : 0; } };
  } };
})();
