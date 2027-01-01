/* Three parts of the page for teachers (teachers.html): units, twelve-minute openers and support sheets.
   Their content is data/teaching.json. An opener is an Academy lesson (data/academy/) put on paper, so its words are written once.
   teachers.js calls OATeachKit.create() with its helpers. docs/classroom.md has the rules. */
(function () {
  'use strict';
  var get = function (path) { return fetch(path).then(function (r) { if (!r.ok) throw Error(path); return r.json(); }); };
  // Asked for as soon as the script runs, so the page does not wait for it later. Without it the rest of the page still works.
  var ready = Promise.all([get('data/teaching.json'), get('data/academy.json')]).then(function (x) { return { kit: x[0], course: x[1] }; }, function () { return null; });

  window.OATeachKit = { ready: ready, create: function (h, data) {
    var K = data.kit, tr = h.tr, esc = h.esc, D = h.data, es = h.lang === 'es', own = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
    var t = function (x) { return esc(x[es ? 'es' : 'en']); }, link = function (hash) { return 'teachers.html#' + hash; };
    var OPEN = data.course.lessons.filter(function (l) { return l.state === 'open' && own(K.openers, l.id); }), opener = function (id) { return OPEN.find(function (l) { return l.id === id; }); };
    var units = K.units, unitOf = function (id) { return units.find(function (u) { return u.id === id; }); };
    var recordsOf = function (u) { return u.records.map(h.record).filter(Boolean); };
    var nameRow = '<div class="p-name"><span>' + tr('Name', 'Nombre') + '</span><span>' + tr('Date', 'Fecha') + '</span></div>';
    var L = 'ABCDEF';

    /* ---------- Units: start from what the class is studying ---------- */
    function unitList() {
      var group = function (key, title) {
        return '<div><h3>' + title + '</h3><ul>' + units.filter(function (u) { return u.group === key; }).map(function (u) {
          return '<li><a href="' + link('unit/' + u.id) + '"><span>' + t(u.when) + '</span><b>' + t(u.title) + '</b></a></li>'; }).join('') + '</ul></div>';
      };
      return '<section class="t-part" id="units"><header><h2>' + tr('What are you teaching?', '¿Qué está enseñando?') + '</h2><p>' + tr('Choose your unit. You get the lessons, cases, openers and records that fit it.', 'Elija su unidad. Verá las lecciones, los casos, los inicios de clase y los registros que encajan.') + '</p></header><div class="t-units">' +
        group('us', tr('U.S. history', 'Historia de Estados Unidos')) + '<div>' + group('world', tr('World history', 'Historia mundial')) + group('skills', tr('Civics and media literacy', 'Educación cívica y mediática')) + '</div></div></section>';
    }
    function unitPage(u) {
      var recs = recordsOf(u), i = units.indexOf(u), next = units[(i + 1) % units.length], row = function (href, kind, title, text, out) { return '<li><a href="' + href + '"' + (out ? ' target="_blank" rel="noopener"' : '') + '><span>' + kind + '</span><b>' + title + '</b><small>' + text + '</small></a></li>'; };
      var SITE = { government: ['government.html', tr('Who runs the U.S. government', 'Quién dirige el gobierno de Estados Unidos'), tr('The three branches and how each one checks the others', 'Los tres poderes y cómo se controlan entre sí')], cia: ['cia.html', tr('The CIA', 'La CIA'), tr('Who runs it, who can check it, and its record', 'Quién la dirige, quién la controla y su historial')], dhs: ['dhs.html', tr('Homeland Security and ICE', 'Seguridad Nacional e ICE'), tr('Who runs them, and what the records show', 'Quién los dirige y qué muestran los registros')] };
      var ways = u.openers.map(opener).filter(Boolean).map(function (l) { return row(link('print/opener/' + l.id), l.minutes + ' min', t(l.title), t(l.learn)); })
        .concat(u.cases.filter(function (id) { return own(D.cases, id); }).map(function (id) { var c = D.cases[id]; return row(link('print/casefile/' + id), tr('One class', 'Una clase'), esc(c.question), esc(c.content.replace(/\.$/, '')) + '. ' + esc(c.grades)); }))
        .concat(u.lessons.slice().sort(function (a, b) { return D.class.guides[a].periods - D.class.guides[b].periods; }).map(function (k) { return row(link('lesson/' + k), h.classes(k), esc(D.tours[k].title), esc(D.class.guides[k].question)); }));
      return h.bar('units') + '<section class="t-part"><header><h2>' + tr('Ready to teach', 'Listo para clase') + '</h2><p>' + tr('Shortest first. Openers and cases open as a printable page with answers.', 'De menor a mayor duración. Los inicios y los casos se abren como página para imprimir, con respuestas.') + '</p></header><ul class="t-fit">' + ways.join('') + '</ul></section>' +
        '<section class="t-part"><header><h2>' + tr('Records for this unit', 'Registros para esta unidad') + '</h2><p>' + tr('Tick the ones you want. Then make one link for your students.', 'Marque los que quiera. Después cree un solo enlace para el alumnado.') + '</p></header><ul class="t-reads is-pick">' + recs.map(function (e) { var m = h.mentions(e); return '<li><label><input type="checkbox" data-unit-record="' + esc(e.id) + '"><span class="oa-sr">' + tr('Use this record: ', 'Usar este registro: ') + esc(e.title) + '</span></label><div><b>' + h.recordLink(e) + '</b><span>' + esc((e.date || {}).display || '') + '</span></div><span>' + (m.length ? tr('Mentions ', 'Menciona ') + esc(m.join(', ')) : '') + '</span><span>' + h.minutes(e) + ' min</span><a href="' + link('print/packet/' + e.id) + '">' + tr('Paper copy', 'Copia en papel') + '<span class="oa-sr">: ' + esc(e.title) + '</span></a></li>'; }).join('') + '</ul>' +
        '<p class="t-note"><button type="button" class="btn primary" data-room="from-unit" data-id="' + u.id + '">' + tr('Make an assignment with these', 'Crear una tarea con estos') + '</button>' + tr('We find topics by searching for words, so we can miss some. Read a record yourself before you assign it.', 'Buscamos los temas por palabras, así que algo puede escaparse. Lea cada registro antes de asignarlo.') + '</p></section>' +
        (u.people.length ? '<section class="t-part"><header><h2>' + tr('People to meet', 'Personas que conocer') + '</h2><p>' + tr('Real people from these events. Each page tells one life, with sources.', 'Personas reales de estos hechos. Cada página cuenta una vida, con fuentes.') + '</p></header><ul class="t-people">' + u.people.map(function (p) { return '<li><a href="people/' + esc(p.id) + '.html" target="_blank" rel="noopener">' + esc(p.name) + '</a></li>'; }).join('') + '</ul></section>' : '') +
        (u.pages.length ? '<section class="t-part"><header><h2>' + tr('Also on this site', 'También en este sitio') + '</h2></header><ul class="t-fit">' + u.pages.map(function (k) { var s = SITE[k]; return row(s[0], tr('Page', 'Página'), s[1], s[2], true); }).join('') + '</ul></section>' : '') +
        '<nav class="t-next"><a href="' + link('units') + '">← ' + tr('All units', 'Todas las unidades') + '</a><a href="' + link('unit/' + next.id) + '">' + tr('Next: ', 'Siguiente: ') + t(next.title) + ' →</a></nav>';
    }

    /* ---------- Openers: the Academy's lessons, for the first minutes of a class ---------- */
    function openerList() {
      return '<section class="t-part" id="openers"><header><h2>' + tr('Twelve-minute openers', 'Inicios de clase de doce minutos') + '</h2><p>' + tr('One real case, one thinking skill. Show it on the screen, or print a student sheet with answers for you.', 'Un caso real y una destreza de pensamiento. Muéstrelo en pantalla o imprima una hoja con las respuestas para usted.') + '</p></header><ol class="t-openers">' + OPEN.map(function (l) {
        return '<li><span>' + t(l.skill) + '</span><h3>' + t(l.title) + '</h3><p>' + t(l.learn) + '</p><div><a href="' + link('print/opener/' + l.id) + '">' + tr('Print it, with answers', 'Imprimir, con respuestas') + '<span class="oa-sr">: ' + t(l.title) + '</span></a><a href="academy/' + l.id + '.html" target="_blank" rel="noopener">' + tr('Open on screen', 'Abrir en pantalla') + '<span class="oa-sr">: ' + t(l.title) + '</span></a></div></li>'; }).join('') + '</ol></section>';
    }
    // The words of a passage, with […] where words were left out, as on the lesson's own page.
    function words(p) { return p.parts.map(function (x, i) { return (i && p.gap === i ? '[…] ' : '') + t(x); }).join(' '); }
    function openerPaper(id, x) {
      var l = opener(id), o = K.openers[id], e = h.record(x.record), S = D.class.standards;
      var fill = function (s) { return esc(s[es ? 'es' : 'en']).replace(/\{q:([\w-]+)\}/g, function (m, k) { return (es ? '«' : '“') + words(x.passages[k]) + (es ? '»' : '”'); }); };
      var quote = function (k) { var p = x.passages[k]; return '<blockquote>' + words(p) + '<br><small>' + t(p.who) + '</small></blockquote>'; };
      // On a screen a student taps the words. On paper they underline them.
      var ask = function (s) { return fill(s.ask).replace(/^Tap /, 'Underline ').replace(/^Toca /, 'Subraya '); };
      // The best answer is often second in the lesson, which a class would notice on a page of seven questions. So each question starts its list at another place.
      var order = function (s, n) { var c = s.options.length, by = (n * 2 + id.length) % c; return s.options.slice(by).concat(s.options.slice(0, by)); };
      var body = x.steps.map(function (s, n) {
        return '<div class="p-q"><p>' + fill(s.say) + '</p>' + (s.passage ? quote(s.passage) : '') + '<p><b>' + (n + 1) + '. ' + ask(s) + '</b></p>' +
          (s.kind === 'choose' ? '<ul class="p-opts">' + order(s, n).map(function (a, i) { return '<li>' + L[i] + '. ' + fill(a.text) + '</li>'; }).join('') + '</ul>' : s.kind === 'weigh' ? '<p>' + tr('A lot &nbsp;&nbsp;·&nbsp;&nbsp; Some &nbsp;&nbsp;·&nbsp;&nbsp; Very little. &nbsp;Why?', 'Mucho &nbsp;&nbsp;·&nbsp;&nbsp; Algo &nbsp;&nbsp;·&nbsp;&nbsp; Muy poco. &nbsp;¿Por qué?') + '</p>' + h.lines(2) : '') + '</div>'; }).join('');
      var key = x.steps.map(function (s, n) {
        var out = '';
        if (s.kind === 'choose') { var a = order(s, n), r = a.findIndex(function (y) { return y.right; }); out = '<b>' + L[r] + '. ' + fill(a[r].text) + '</b><br>' + fill(a[r].reply) + a.map(function (y, i) { return i === r ? '' : '<br><small>' + tr('If they chose ', 'Si eligen ') + L[i] + ': ' + fill(y.reply) + '</small>'; }).join(''); }
        else if (s.kind === 'mark') out = '<b>' + t(x.passages[s.passage].parts[s.target]) + '</b><br>' + fill(s.reply);
        else out = '<b>' + tr('No right answer. Ask for reasons.', 'No hay respuesta correcta. Pida razones.') + '</b><br>' + fill(s.reply);
        return '<li>' + out + (s.then ? '<br>' + tr('Then read this aloud:', 'Después lea esto en voz alta:') + quote(s.then) : '') + (s.after ? (s.then ? '' : '<br>') + fill(s.after) : '') + '</li>'; }).join('');
      return nameRow + '<h1>' + t(l.title) + '</h1><p class="p-big">' + t(l.learn) + '</p>' + x.scene.map(function (s) { return '<p>' + fill(s) + '</p>'; }).join('') + '<div class="p-note"><b>' + tr('Three questions to keep asking', 'Tres preguntas que conviene repetir') + '</b><ol>' + x.questions.map(function (q) { return '<li>' + fill(q) + '</li>'; }).join('') + '</ol></div>' + body +
        '<div class="p-q"><p><b>' + tr('Before you leave', 'Antes de salir') + '.</b> ' + t(o.exit) + '</p>' + h.lines(3) + '</div>' +
        '<section class="p-break"><p class="p-kicker">' + tr('For the teacher', 'Para docentes') + '</p><h1>' + tr('Answers and notes', 'Respuestas y notas') + '</h1><p>' + l.minutes + ' ' + tr('minutes', 'minutos') + '. ' + t(x.content) + '. ' + tr('Students can do the same lesson on a screen: ', 'El alumnado puede hacer la misma lección en pantalla: ') + esc(h.pageUrl('academy/' + id + '.html')) + '</p><ol>' + key + '</ol>' +
        '<h2>' + tr('What students should take away', 'Lo que el alumnado debe recordar') + '</h2><ul>' + x.learned.map(function (y) { return '<li><b>' + fill(y[0]) + '</b> ' + fill(y[1]) + '</li>'; }).join('') + '</ul>' +
        '<h2>' + tr('What this lesson leaves out', 'Lo que esta lección deja fuera') + '</h2><ul>' + x.doubt.map(function (y) { return '<li>' + fill(y) + '</li>'; }).join('') + '</ul>' +
        '<h2>' + tr('Standards it practices', 'Estándares que practica') + '</h2><ul>' + o.standards.map(function (c) { return '<li><b>' + esc(h.code(c)) + '</b> ' + esc(S[c].plain) + '. <small>' + tr('Look for: ', 'Observe: ') + esc(S[c].look) + '</small></li>'; }).join('') + '</ul>' +
        '<h2>' + tr('Where the quotations come from', 'De dónde vienen las citas') + '</h2><ul class="p-src">' + Object.keys(x.uses).map(function (y) { return e && h.list(e.sources).find(function (s) { return s.id === y; }); }).filter(Boolean).map(function (s) { return '<li>' + esc(s.title) + ', ' + esc(s.publisher || '') + '. ' + esc(h.safeURL(s.url)) + '</li>'; }).join('') + '</ul>' + (es ? '<p>Las citas en español son traducción nuestra. El original en inglés está en la lección en pantalla y en cada fuente.</p>' : '') + '</section>';
    }
    var loaded = {};
    // Gives the page, or null when there is none. A lesson that is not here yet is fetched, and the page is drawn again when it arrives.
    function paper(kind, id) {
      if (kind === 'support' && own(K.support, id)) return supportPaper(id);
      if (kind !== 'opener' || !opener(id)) return null;
      if (loaded[id]) return openerPaper(id, loaded[id]);
      var here = location.hash;
      get('data/academy/' + id + '.json').then(function (x) { loaded[id] = x; if (location.hash === here) h.go(here.slice(1)); }, function () { var p = h.$('paper'); if (p && location.hash === here) p.innerHTML = '<p role="alert">' + tr('This page could not be loaded. Check your connection and refresh.', 'No se pudo cargar esta página. Revise su conexión y actualice.') + '</p>'; });
      return '<h1>' + t(opener(id).title) + '</h1><p role="status">' + tr('Loading…', 'Cargando…') + '</p>';
    }

    /* ---------- Support sheets: words, ways to start a sentence and an exit question ---------- */
    function supportPaper(k) {
      var s = K.support[k], g = D.class.guides[k], both = function (x) { return '<b>' + esc(x.en) + '</b><br><small lang="es">' + esc(x.es) + '</small>'; };
      return nameRow + '<h1>' + esc(D.tours[k].title) + '</h1><p class="p-big">' + esc(g.question) + '</p><h2>Words you will meet</h2><table class="p-words"><thead><tr><th>Word</th><th>What it means here</th><th>My own words, or a drawing</th></tr></thead><tbody>' + s.words.map(function (w) { var x = K.words[w]; return '<tr><td><b>' + esc(w) + '</b><br><small lang="es">' + esc(x.es) + '</small></td><td>' + esc(x.means) + '</td><td></td></tr>'; }).join('') + '</tbody></table>' +
        '<h2>Ways to start a sentence</h2><table class="p-starters"><tbody>' + K.starters.map(function (x) { return '<tr><th scope="row">' + both(x[0]) + '</th><td>' + x[1].map(function (y) { return esc(y.en) + '<br><small lang="es">' + esc(y.es) + '</small>'; }).join('<br>') + '</td></tr>'; }).join('') + '</tbody></table>' +
        '<section class="p-break"><p class="p-kicker">Exit ticket</p>' + nameRow + '<p class="p-big">' + esc(s.exit.en) + '</p><p><small lang="es">' + esc(s.exit.es) + '</small></p>' + h.lines(6) + '<p><b>One thing I still want to know:</b> <small lang="es">Algo que todavía quiero saber:</small></p>' + h.lines(2) + '</section>';
    }

    return { units: unitList, openers: openerList, paper: paper, support: supportPaper, languageOf: function (kind) { return kind === 'opener' && es ? 'es' : 'en'; }, count: OPEN.length,
      unit: function (id) { return unitOf(id); }, unitPage: unitPage, text: function (x) { return x[es ? 'es' : 'en']; } };
  } };
})();
