/* The page for teachers (teachers.html). It is separate from the Research Workspace, and no student screen links to it.
   Front: what to choose by time, lessons, cases, the skills chart, handouts, care. Then one page for each lesson (#lesson/us).
   The assignment builder and the printed pages live in classroom.js, which calls OATeachers.create() with its helpers.
   The page's name is written once, in the h1 of teachers.html (Spanish in data-es). */
(function () {
  'use strict';
  window.OATeachers = { create: function (h) {
    var tr = h.tr, esc = h.esc, D = h.data, $ = h.$, root = h.root, h1 = $('desk-title'), NAME = tr(h1.textContent, h1.dataset.es), LEAD = $('desk-lead').textContent;
    var avoid = {}, skill = '';
    var SECTIONS = [['lessons', tr('Lessons', 'Lecciones')], ['investigate', tr('Cases', 'Casos')], ['standards', tr('Standards', 'Estándares')], ['handouts', tr('Handouts', 'Hojas')], ['care', tr('Teaching with care', 'Enseñar con cuidado')]];
    var guide = function (k) { return D.class.guides[k]; }, coverOf = function (k) { return guide(k).cover; };
    var small = function (p) { return esc(p.src.replace(/\.webp$/, '-small.webp')); };
    var spot = function (p) { return (p.at ? 'object-position:' + esc(p.at) + ';' : '') + (p.zoom ? 'transform:scale(' + (+p.zoom) + ');transform-origin:' + esc(p.at || 'center') + ';' : ''); };
    var link = function (hash) { return 'teachers.html#' + hash; };
    var count = function (n, one, many) { return n + ' ' + (n === 1 ? one : many); };
    var classes = function (k) { return count(guide(k).periods, tr('class', 'clase'), tr('classes', 'clases')); };
    var mentioned = function (recs) { return h.mentionsOf(recs).join(', ') || tr('none of the topics we check for', 'ninguno de los temas que buscamos'); };
    // The printed page itself, small. It is a picture of the page, so it is hidden from screen readers and cannot be reached with the keyboard.
    var mini = function (html) { return '<div class="mini" aria-hidden="true" inert><div class="paper">' + html.replace(/ id="[^"]*"/g, '') + '</div></div>'; };
    var sheet = function (hash, title, text, html) { return '<article class="sheet">' + mini(html) + '<h3><a href="' + link(hash) + '">' + title + '</a></h3><p>' + text + '</p></article>'; };

    function bar(on) {
      return '<nav class="t-bar" aria-label="' + tr('On this page', 'En esta página') + '"><div>' + SECTIONS.map(function (s) { return '<a href="' + link(s[0]) + '"' + (s[0] === on ? ' aria-current="true"' : '') + '>' + s[1] + '</a>'; }).join('') + '</div><a class="btn primary" href="' + link('build') + '"' + (on === 'build' ? ' aria-current="page"' : '') + '>' + tr('Make an assignment', 'Crear una tarea') + '</a></nav>';
    }
    function hero(p, title, lead) {
      document.querySelectorAll('.t-photo').forEach(function (x) { x.remove(); }); document.body.classList.toggle('is-lesson', !!p && p !== D.class.hero);
      h.head(title, lead); if (!p) return;
      document.querySelector('.desk-hero').insertAdjacentHTML('beforeend', '<figure class="t-photo"><div><img src="' + esc(p.src) + '" alt="' + esc(p.alt) + '" style="' + spot(p) + '"></div><figcaption>' + esc(p.caption) + ' <a href="' + esc(h.safeURL(p.link)) + '" target="_blank" rel="noopener">' + esc(p.credit) + '</a></figcaption></figure>');
    }

    /* ---------- Lessons ---------- */
    function lessonCards() {
      return h.lessonKeys().filter(function (k) { return !h.mentionsOf(h.coreOf(k)).some(function (m) { return avoid[m]; }) && (!skill || guide(k).standards[skill]); }).map(function (k) {
        var p = coverOf(k);
        return '<article class="t-lesson"><div class="t-pic"><img loading="lazy" src="' + small(p) + '" alt="" style="' + spot(p) + '"><span>' + classes(k) + '</span></div><h3><a href="' + link('lesson/' + k) + '">' + esc(D.tours[k].title) + '</a></h3><p>' + esc(guide(k).question) + '</p><p class="t-in">' + tr('Mentions', 'Menciona') + ' ' + esc(mentioned(h.coreOf(k))) + '</p></article>';
      }).join('') || '<p class="empty">' + tr('No lesson fits all of those choices. Change one to see more.', 'Ninguna lección cumple todo eso. Cambie una opción para ver más.') + '</p>';
    }
    function lessons() {
      var topics = h.mentionsOf([].concat.apply([], h.lessonKeys().map(h.coreOf)));
      return '<section class="t-part" id="lessons"><header><h2>' + tr('Lessons', 'Lecciones') + '</h2><p>' + tr('Each one has a plan, records to read, a quiz with answers and a note for families.', 'Cada una tiene un plan, registros para leer, un cuestionario con respuestas y una nota para las familias.') + '</p></header>' +
        '<div class="t-filter"><fieldset><legend>' + tr('Leave out lessons that mention', 'Excluir lecciones que mencionan') + '</legend>' + topics.map(function (m) { return '<label><input type="checkbox" data-avoid="' + esc(m) + '"' + (avoid[m] ? ' checked' : '') + '><span>' + esc(m) + '</span></label>'; }).join('') + '</fieldset>' +
        '<label class="t-skill">' + tr('Show lessons that practice', 'Mostrar lecciones que practican') + '<select id="t-skill"><option value="">' + tr('any skill', 'cualquier destreza') + '</option>' + Object.keys(D.class.standards).map(function (c) { return '<option value="' + c + '"' + (skill === c ? ' selected' : '') + '>' + esc(D.class.standards[c].plain + ' (' + c + ')') + '</option>'; }).join('') + '</select></label></div>' +
        '<div class="t-lessons" id="lesson-grid">' + lessonCards() + '</div><p class="t-note">' + tr('We find topics by searching the words of each record, so we can miss some. Most lessons describe killing. Read the records yourself before you assign them.', 'Buscamos los temas por palabras en cada registro, así que algo puede escaparse. La mayoría describe muertes. Lea los registros antes de asignarlos.') + '</p></section>';
    }

    /* ---------- Cases: a folder with its first document showing ---------- */
    function cases() {
      return '<section class="t-part" id="investigate"><header><h2>' + tr('Be the investigator', 'Investigue el caso') + '</h2><p>' + tr('Students judge real documents before they learn the answer. Each case takes about one class. Mark the reasoning, not the answer.', 'El alumnado juzga documentos reales antes de saber la respuesta. Cada caso dura una clase. Evalúe el razonamiento, no la respuesta.') + '</p></header><div class="t-cases">' +
        Object.keys(D.cases).map(function (id) { var c = D.cases[id], d = c.one[0];
          return '<article class="t-case"><div class="t-doc"><p>' + esc(d.text).replace(/“[^”]+”/g, '<mark>$&</mark>') + '</p><small>' + esc(d.by) + '<br>' + esc(d.when) + '</small></div><div class="t-folder"><h3>' + esc(c.question) + '</h3><p class="t-what"><b>' + esc(h.record(c.record).title) + '</b></p><p>' + esc(c.content) + '. ' + esc(c.grades) + '.</p><div class="t-go"><button type="button" class="btn" data-room="from-case" data-id="' + id + '">' + tr('Assign it', 'Asignarlo') + '</button><a href="' + link('print/casefile/' + id) + '">' + tr('On paper, with answers', 'En papel, con respuestas') + '</a><a href="' + link('print/team/' + id) + '">' + tr('For teams', 'Por equipos') + '</a><a href="' + link('print/home/' + id) + '">' + tr('Note home', 'Nota a casa') + '</a><a href="workspace.html#cases/' + id + '" target="_blank" rel="noopener">' + tr('Try it yourself', 'Pruébelo') + '</a></div></div></article>'; }).join('').replace(/\.\. /g, '. ') +
        '</div><p class="t-note">' + tr('In the team version each group reads different documents, then the class argues the case together.', 'En la versión por equipos, cada grupo lee documentos distintos y la clase debate el caso.') + ' <a href="' + link('print/standards/cases') + '">' + tr('Standards for the cases', 'Estándares de los casos') + '</a></p></section>';
    }

    /* ---------- Skills: every lesson against every standard ---------- */
    function standards() {
      var S = D.class.standards, all = h.chartData();
      return '<section class="t-part" id="standards"><header><h2>' + tr('Standards', 'Estándares') + '</h2><p>' + tr('Choose a skill to see the lessons that teach it. The skills come from the C3 Framework and Common Core.', 'Elija una destreza para ver las lecciones que la enseñan. Vienen del C3 Framework y de Common Core.') + '</p></header><div class="t-chart"><div class="t-names" aria-hidden="true"><span></span>' + all.map(function (x) { return '<i><b>' + esc(x[0]) + '</b></i>'; }).join('') + '</div>' +
        h.families(function (f, codes) { return '<h3 class="is-' + f[0] + '">' + f[2] + '</h3>' + codes.map(function (c) { var n = all.filter(function (x) { return x[2] !== 'cases' && x[1][c]; }).length;
          return '<button type="button" class="t-row is-' + f[0] + '" data-skill="' + c + '"' + (n ? '' : ' disabled') + '><span>' + esc(S[c].plain) + '<small>' + (n ? count(n, tr('lesson', 'lección'), tr('lessons', 'lecciones')) : tr('cases only', 'solo casos')) + '</small></span>' + all.map(function (x) { return '<i' + (x[1][c] ? ' class="is-on"' : '') + '></i>'; }).join('') + '</button>'; }).join(''); }) +
        '</div><p class="t-note"><a class="btn" href="' + link('print/standards') + '">' + tr('Print the chart', 'Imprimir la tabla') + '</a> ' + tr('Every lesson also has its own list, with the published wording and what to look for.', 'Cada lección tiene su propia lista, con el texto publicado y qué observar.') + '</p></section>';
    }

    /* ---------- Handouts ---------- */
    function picker(kind, recs) {
      return '<form class="hand-pick" data-hand="' + kind + '"><label><span class="oa-sr">' + tr('Record', 'Registro') + '</span><select><option value="">' + tr('Choose a record…', 'Elija un registro…') + '</option>' + recs.slice().sort(function (a, b) { return a.title.localeCompare(b.title); }).map(function (e) { return '<option value="' + esc(e.id) + '">' + esc(e.title) + '</option>'; }).join('') + '</select></label><button class="btn">' + tr('Open', 'Abrir') + '</button></form>';
    }
    function handouts() {
      var e = h.record('gulf-of-tonkin-incident'), one = function (html, title, text, end) { return '<article class="t-hand">' + mini(html) + '<div><h3>' + title + '</h3><p>' + text + '</p>' + end + '</div></article>'; }, open = function (k) { return '<a class="btn" href="' + link('print/' + k) + '">' + tr('Open', 'Abrir') + '</a>'; };
      return '<section class="t-part" id="handouts"><header><h2>' + tr('Handouts', 'Hojas') + '</h2><p>' + tr('For classes without a device for each student. Print them, or save them as a PDF.', 'Para clases sin un dispositivo por estudiante. Imprímalas o guárdelas en PDF.') + '</p></header><div class="t-hands">' +
        one(h.papers.packet(e), tr('Reading copy of any record', 'Copia de lectura de un registro'), tr('The whole account and its sources on paper.', 'El relato completo y sus fuentes en papel.'), picker('packet', h.records)) +
        one(h.papers.said(e), tr('They said, the records show', 'Dijeron, y los registros muestran'), tr('Official statements on the left. Students find what the records show. The answers are on their own page.', 'Declaraciones oficiales a la izquierda. El alumnado busca lo que muestran los registros. Las respuestas van en página aparte.'), picker('said', h.records.filter(function (x) { return h.list(x.accountability && x.accountability.said).length; }))) +
        one(h.papers.source(), tr('Source detective', 'Detective de fuentes'), tr('Who made this source, why, and what can it not tell us?', '¿Quién hizo esta fuente, por qué y qué no puede decirnos?'), open('source')) +
        one(h.papers.organizer(), tr('Evidence organizer', 'Organizador de evidencias'), tr('A paper version of the evidence board.', 'Versión en papel del tablero de evidencias.'), open('organizer')) + '</div></section>';
    }
    function care() {
      var c = D.class.care;
      return '<section class="t-part t-care" id="care"><header><h2>' + esc(c.title) + '</h2><p><a href="' + esc(c.link) + '" target="_blank" rel="noopener">' + esc(c.linkText) + ' ↗</a></p></header><ul>' + c.points.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul></section>';
    }

    function front(section) {
      hero(D.class.hero, NAME, tr(LEAD, 'Lecciones listas, casos para resolver y tareas que se envían con un enlace. Gratis y sin cuentas para estudiantes.'));
      var n = Object.keys(D.cases).length, way = function (hash, time, title, text) { return '<a href="' + link(hash) + '"><span>' + time + '</span><b>' + title + '</b><small>' + text + '</small></a>'; };
      root.innerHTML = '<nav class="t-ways" aria-label="' + tr('Choose by time', 'Elija según el tiempo') + '">' +
        way('investigate', tr('One class', 'Una clase'), tr('Solve a case', 'Resolver un caso'), tr(n + ' cases, on screen or on paper', n + ' casos, en pantalla o en papel')) +
        way('lessons', tr('Two or three classes', 'Dos o tres clases'), tr('Teach a lesson', 'Dar una lección'), tr(h.lessonKeys().length + ' lessons, planned step by step', h.lessonKeys().length + ' lecciones, planificadas paso a paso')) +
        way('build', tr('Homework', 'Para casa'), tr('Make an assignment', 'Crear una tarea'), tr('Pick records and questions, send one link', 'Elija registros y preguntas y envíe un enlace')) + '</nav>' + bar(section) +
        (h.lang === 'es' ? '<p class="room-notice">Las guías y los registros están en inglés por ahora.</p>' : '') + lessons() + cases() + standards() + handouts() + care() +
        '<p class="t-students">' + tr('This page has answer keys. If you are a student, your work is in the', 'Esta página tiene respuestas. Si es estudiante, su trabajo está en el') + ' <a href="workspace.html">' + tr('Research Workspace', 'Espacio de investigación') + '</a>.</p>';
      if (section) jump(section);
    }
    function jump(id) { var s = $(id); if (!s) return; s.scrollIntoView({ block: 'start', behavior: 'instant' }); var t = s.querySelector('h2'); t.tabIndex = -1; t.focus({ preventScroll: true }); }

    /* ---------- One lesson ---------- */
    function lesson(k) {
      var g = guide(k), t = D.tours[k], recs = h.coreOf(k), keys = h.lessonKeys(), i = keys.indexOf(k), days = [], soft = h.gentle(k), next = keys[(i + 1) % keys.length];
      hero(coverOf(k), t.title, g.question);
      g.plan.forEach(function (p) { var d = days[days.length - 1]; if (d && d[0] === p[0]) d[1].push(p); else days.push([p[0], [p]]); });
      root.innerHTML = bar('lessons') + '<div class="t-top"><dl><div><dt>' + tr('Time', 'Tiempo') + '</dt><dd>' + classes(k) + '</dd></div><div><dt>' + tr('Reading level', 'Nivel de lectura') + '</dt><dd>' + h.grade(recs) + '</dd></div><div class="is-wide"><dt>' + tr('What is in it', 'Contenido') + '</dt><dd>' + esc(g.content) + '</dd></div></dl><div class="t-act"><a class="btn primary" href="' + link('print/guide/' + k) + '">' + tr('Open the teacher guide', 'Abrir la guía docente') + '</a><button type="button" class="btn" data-room="from-lesson" data-id="' + k + '">' + tr('Make it an assignment', 'Convertirla en tarea') + '</button>' + (soft.length ? '<button type="button" class="btn" data-room="gentler" data-id="' + k + '">' + tr('Make a gentler version', 'Crear versión más suave') + '</button><p>' + tr('The gentler version leaves out the records with the hardest topics.', 'La versión más suave deja fuera los registros más duros.') + '</p>' : '') + '</div></div>' +
        '<section class="t-part"><header><h2>' + tr('The plan', 'El plan') + '</h2><p>' + tr('Each class is 45 minutes.', 'Cada clase dura 45 minutos.') + '</p></header><div class="t-plan">' + days.map(function (d) { return '<div class="t-day"><h3>' + esc(d[0]) + '</h3><ol>' + d[1].map(function (p) { return '<li style="--min:' + p[2] + '"><b>' + esc(p[1]) + '</b><small>' + p[2] + ' min</small><p>' + esc(p[3]) + '</p></li>'; }).join('') + '</ol></div>'; }).join('') + '</div></section>' +
        '<section class="t-part"><header><h2>' + tr('Ready to print', 'Listo para imprimir') + '</h2></header><div class="t-sheets">' +
          sheet('print/guide/' + k, tr('Teacher guide', 'Guía docente'), tr('Plan, questions and how to mark', 'Plan, preguntas y evaluación'), h.papers.guide(k)) +
          sheet('print/preview/' + k, tr('The hardest parts', 'Lo más duro'), tr('Read this before your class does', 'Léalo antes que su clase'), h.papers.preview(k)) +
          sheet('print/quiz/' + k, tr('Quiz and answers', 'Cuestionario y respuestas'), tr('Answers on their own page', 'Respuestas en página aparte'), h.papers.quiz(k)) +
          sheet('print/home/' + k, tr('Note home', 'Nota a casa'), tr('Tells families what is coming', 'Avisa a las familias'), h.papers.home(k)) +
          sheet('print/standards/' + k, tr('Standards', 'Estándares'), tr('Copy them into your plan', 'Cópielos en su plan'), h.papers.standards(k)) + '</div></section>' +
        '<section class="t-part"><header><h2>' + tr('What students read', 'Lo que lee el alumnado') + '</h2><p>' + tr('The times are for reading the whole record.', 'Los tiempos son para leer el registro completo.') + '</p></header><ul class="t-reads">' + recs.map(function (e) { var m = h.mentions(e); return '<li><div><b>' + h.recordLink(e) + '</b><span>' + esc((e.date || {}).display || '') + '</span></div><span>' + (m.length ? tr('Mentions ', 'Menciona ') + esc(m.join(', ')) : '') + '</span><span>' + h.minutes(e) + ' min</span><a href="' + link('print/packet/' + e.id) + '">' + tr('Paper copy', 'Copia en papel') + '<span class="oa-sr">: ' + esc(e.title) + '</span></a></li>'; }).join('') + '</ul></section>' +
        '<section class="t-part"><header><h2>' + tr('What students practice', 'Lo que practica el alumnado') + '</h2></header><ul class="t-skills">' + h.families(function (f, codes) { return codes.filter(function (c) { return g.standards[c]; }).map(function (c) { return '<li class="is-' + f[0] + '"><b>' + esc(D.class.standards[c].plain) + '</b><span>' + esc(g.standards[c]) + '</span></li>'; }).join(''); }) + '</ul></section>' +
        '<nav class="t-next"><a href="' + link('lessons') + '">← ' + tr('All lessons', 'Todas las lecciones') + '</a><a href="atlas.html#lesson=' + k + '" target="_blank" rel="noopener">' + tr('See the interactive lesson', 'Ver la lección interactiva') + '</a><a href="' + link('lesson/' + next) + '">' + tr('Next: ', 'Siguiente: ') + esc(D.tours[next].title) + ' →</a></nav>';
    }

    root.addEventListener('change', function (ev) { var t = ev.target; if (t.id === 't-skill') skill = t.value; else if (t.dataset.avoid) avoid[t.dataset.avoid] = t.checked; else return; $('lesson-grid').innerHTML = lessonCards(); });
    root.addEventListener('click', function (ev) { var b = ev.target.closest('[data-skill]'); if (!b) return; skill = b.dataset.skill; $('t-skill').value = skill; $('lesson-grid').innerHTML = lessonCards(); if (location.hash === '#lessons') jump('lessons'); else h.go('lessons'); });
    return {
      bar: bar, plain: function (title, lead) { hero(null, title, lead); },
      view: function (p) {
        if (p[0] === 'lesson' && Object.prototype.hasOwnProperty.call(D.class.guides, p[1])) { lesson(p[1]); return 'lesson'; }
        var s = SECTIONS.some(function (x) { return x[0] === p[0]; }) ? p[0] : '';
        // Already on the front page: only move, so nothing the teacher chose is lost.
        if (s && $(s)) { jump(s); root.querySelectorAll('.t-bar [aria-current]').forEach(function (a) { a.removeAttribute('aria-current'); }); root.querySelector('.t-bar a[href$="#' + s + '"]').setAttribute('aria-current', 'true'); return s; }
        front(s); return s;
      }
    };
  } };
})();
