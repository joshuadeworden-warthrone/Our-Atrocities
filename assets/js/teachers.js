/* The page for teachers (teachers.html). It is separate from the Research Workspace, and no student screen links to it.
   Front: what to choose by time, lessons, cases, the skills chart, handouts, care. Then one page for each lesson (#lesson/us).
   The assignment builder and the printed pages live in classroom.js, which calls OATeachers.create() with its helpers.
   The page's name is written once, in the h1 of teachers.html (Spanish in data-es). */
(function () {
  'use strict';
  window.OATeachers = { create: function (h) {
    var tr = h.tr, esc = h.esc, D = h.data, $ = h.$, root = h.root, h1 = $('desk-title'), NAME = tr(h1.textContent, h1.dataset.es), LEAD = $('desk-lead').textContent;
    var kit = h.kit ? window.OATeachKit.create(Object.assign({ bar: function (on) { return bar(on); }, classes: function (k) { return classes(k); } }, h), h.kit) : null;
    var avoid = {}, skill = '';
    var SECTIONS = [['begin', tr('Start here', 'Empiece aquí')], ['units', tr('Units', 'Unidades')], ['lessons', tr('Lessons', 'Lecciones')], ['openers', tr('Openers', 'Inicios')], ['investigate', tr('Cases', 'Casos')], ['slides', tr('Slides', 'Diapositivas')], ['standards', tr('Standards', 'Estándares')], ['handouts', tr('Handouts', 'Hojas')], ['care', tr('Care', 'Cuidado')]].filter(function (s) { return kit || ['units', 'openers'].indexOf(s[0]) < 0; });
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
      // The front page's own picture stands in teachers.html already, so it is showing before this script runs.
      var first = document.querySelector('.t-photo[data-first]'), keep = first && p === D.class.hero && first.querySelector('img').getAttribute('src') === p.src;
      document.querySelectorAll('.t-photo').forEach(function (x) { if (x !== first || !keep) x.remove(); }); document.body.classList.toggle('is-lesson', !!p && p !== D.class.hero);
      h.head(title, lead); if (!p || keep) return;
      document.querySelector('.desk-hero').insertAdjacentHTML('beforeend', '<figure class="t-photo"><div><img src="' + esc(p.src) + '" alt="' + esc(p.alt) + '" style="' + spot(p) + '"></div><figcaption>' + esc(p.caption) + ' <a href="' + esc(h.safeURL(p.link)) + '" target="_blank" rel="noopener">' + esc(p.credit) + '</a></figcaption></figure>');
    }

    /* ---------- Lessons ---------- */
    function lessonCards() {
      return h.lessonKeys().filter(function (k) { return !h.mentionsOf(h.coreOf(k)).some(function (m) { return avoid[m]; }) && (!skill || guide(k).standards[skill]); }).map(function (k) {
        var p = coverOf(k);
        return '<article class="t-lesson"><img loading="lazy" src="' + esc(p.src) + '" alt="" style="' + spot(p) + '"><div><span>' + classes(k) + '</span><h3><a href="' + link('lesson/' + k) + '">' + esc(D.tours[k].title) + '</a></h3><p>' + esc(guide(k).question) + '</p><p class="t-in">' + tr('Mentions', 'Menciona') + ' ' + esc(mentioned(h.coreOf(k))) + '</p></div></article>';
      }).join('') || '<p class="empty">' + tr('No lesson fits all of those choices. Change one to see more.', 'Ninguna lección cumple todo eso. Cambie una opción para ver más.') + '</p>';
    }
    function lessons() {
      var topics = h.mentionsOf([].concat.apply([], h.lessonKeys().map(h.coreOf)));
      return '<section class="t-part" id="lessons"><header><h2>' + tr('Lessons', 'Lecciones') + '</h2><p>' + tr('Each one has a plan, records to read, slides, a quiz with answers and a note for families.', 'Cada una tiene un plan, registros para leer, diapositivas, un cuestionario con respuestas y una nota para las familias.') + '</p></header>' +
        '<div class="t-filter"><fieldset><legend>' + tr('Leave out lessons that mention', 'Excluir lecciones que mencionan') + '</legend>' + topics.map(function (m) { return '<label><input type="checkbox" data-avoid="' + esc(m) + '"' + (avoid[m] ? ' checked' : '') + '><span>' + esc(m) + '</span></label>'; }).join('') + '</fieldset>' +
        '<label class="t-skill">' + tr('Show lessons that practice', 'Mostrar lecciones que practican') + '<select id="t-skill"><option value="">' + tr('any skill', 'cualquier destreza') + '</option>' + Object.keys(D.class.standards).map(function (c) { return '<option value="' + c + '"' + (skill === c ? ' selected' : '') + '>' + esc(D.class.standards[c].plain + ' (' + c + ')') + '</option>'; }).join('') + '</select></label></div>' +
        '<div class="t-lessons" id="lesson-grid">' + lessonCards() + '</div><p class="t-note">' + tr('We find topics by searching the words of each record, so we can miss some. Most lessons describe killing. Read the records yourself before you assign them.', 'Buscamos los temas por palabras en cada registro, así que algo puede escaparse. La mayoría describe muertes. Lea los registros antes de asignarlos.') + '</p></section>';
    }

    /* ---------- A film from the Virtual Museum, with its own study guide (scripts/build_museum.py) ---------- */
    function museum() {
      return '<section class="t-part" id="museum"><header><h2>' + tr('A film to watch together', 'Una película para ver en clase') + '</h2><p>' + tr('“Humanity: The Origins of Belief” takes 11 minutes, or 6 for the highlights. It can stop after each scene with a question. The study guide has aims, tasks and standards.', '«La humanidad: los orígenes de la creencia» dura 11 minutos, o 6 si elige lo esencial. Puede detenerse tras cada escena con una pregunta. La guía de estudio tiene objetivos, tareas y estándares.') + '</p></header>' +
        '<p><a class="btn primary" href="museum/origins-of-belief.html#guide">' + tr('Open the film and its guide', 'Abrir la película y su guía') + '</a></p></section>';
    }

    /* ---------- Cases: a folder with its first document showing ---------- */
    function cases() {
      return '<section class="t-part bleed is-desk" id="investigate"><header><h2>' + tr('Be the investigator', 'Investigue el caso') + '</h2><p>' + tr('Students judge real documents before they learn the answer. Each case takes about one class. Mark the reasoning, not the answer.', 'El alumnado juzga documentos reales antes de saber la respuesta. Cada caso dura una clase. Evalúe el razonamiento, no la respuesta.') + '</p></header><div class="t-cases">' +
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
      var e = h.record('gulf-of-tonkin-incident'), one = function (html, title, text, end) { return '<article class="t-hand">' + mini(html) + '<h3>' + title + '</h3><p>' + text + '</p>' + end + '</article>'; }, open = function (k) { return '<a class="btn" href="' + link('print/' + k) + '">' + tr('Open', 'Abrir') + '</a>'; };
      return '<section class="t-part bleed is-paperband" id="handouts"><header><h2>' + tr('Handouts', 'Hojas') + '</h2><p>' + tr('Print them, or save them as a PDF. None of them needs a screen in class.', 'Imprímalas o guárdelas en PDF. Ninguna necesita pantalla en clase.') + '</p></header><div class="t-hands">' +
        one(h.papers.letter(), tr('Letter to principals and parents', 'Carta a la dirección y las familias'), tr('One page on why you teach this and how the facts are checked.', 'Una página sobre por qué se enseña y cómo se comprueban los datos.'), open('letter')) +
        one(h.papers.packet(e), tr('Any record, on paper', 'Un registro en papel'), tr('The whole account and its sources.', 'El relato completo y sus fuentes.'), picker('packet', h.records)) +
        one(h.papers.said(e), tr('They said, the records show', 'Dijeron, y los registros muestran'), tr('Students check official statements. Answers on their own page.', 'El alumnado comprueba declaraciones oficiales. Respuestas en página aparte.'), picker('said', h.records.filter(function (x) { return h.list(x.accountability && x.accountability.said).length; }))) +
        one(h.papers.source(), tr('Source detective', 'Detective de fuentes'), tr('Who made this source, why, and what can it not tell us?', '¿Quién hizo esta fuente, por qué y qué no puede decirnos?'), open('source')) +
        one(h.papers.organizer(), tr('Evidence organizer', 'Organizador de evidencias'), tr('A paper version of the evidence board.', 'Versión en papel del tablero de evidencias.'), open('organizer')) + '</div></section>';
    }

    /* ---------- Slides ---------- */
    var deck = function (k) { return 'assets/slides/' + k + '.pptx'; }, still = function (k, n) { return 'assets/slides/' + k + '-' + n + '.webp'; };
    var DECKS = function () { return ['start-here'].concat(h.lessonKeys()).filter(function (k) { return D.slides[k]; }); };
    var deckName = function (k) { return k === 'start-here' ? tr('Start here', 'Empiece aquí') + ': ' + D.class.start.title : D.tours[k].title; };
    var deckSize = function (k) { return D.slides[k].slides + ' ' + tr('slides', 'diapositivas') + ', ' + D.slides[k].mb + ' MB'; };
    // One large slide and the others small beside it. Choosing a small one shows it large.
    function film(k) {
      if (!D.slides[k]) return '';
      return '<section class="t-part"><header><h2>' + tr('Slides you can edit', 'Diapositivas editables') + '</h2><p>' + tr('A PowerPoint file that also opens in Google Slides and Keynote. Your notes are under each slide.', 'Un archivo de PowerPoint que también se abre en Google Slides y Keynote. Las notas están bajo cada diapositiva.') + '</p></header><div class="t-film"><figure><img id="film-big" src="' + still(k, 1) + '" width="960" height="540" alt="' + tr('Slide preview', 'Vista previa') + ' 1"></figure><div class="t-frames">' + [1, 2, 3, 4, 5, 6].map(function (n) { return '<button type="button" data-frame="' + still(k, n) + '" aria-pressed="' + (n === 1) + '"><img loading="lazy" src="' + still(k, n) + '" width="960" height="540" alt="' + tr('Show slide preview', 'Mostrar vista previa') + ' ' + n + '"></button>'; }).join('') + '</div><p class="t-get"><a class="btn primary" href="' + deck(k) + '" download>' + tr('Download the slides', 'Descargar las diapositivas') + '</a><span>' + deckSize(k) + '</span></p></div></section>';
    }
    function slides() {
      return '<section class="t-part bleed is-stage" id="slides"><header><h2>' + tr('Slides for every lesson', 'Diapositivas para cada lección') + '</h2><p>' + tr('Change anything. They are PowerPoint files, and they also open in Google Slides and Keynote.', 'Cambie lo que quiera. Son archivos de PowerPoint y también se abren en Google Slides y Keynote.') + '</p></header><div class="t-wall" aria-hidden="true">' + [['start-here', 3], ['secrets', 5], ['native-nations', 4], ['whistleblowers', 1], ['genocide-law', 2]].map(function (x) { return '<img loading="lazy" src="' + still(x[0], x[1]) + '" width="960" height="540" alt="">'; }).join('') + '</div><ul class="t-decks">' + DECKS().map(function (k) { return '<li><a href="' + deck(k) + '" download>' + esc(deckName(k)) + '</a><span>' + deckSize(k) + '</span></li>'; }).join('') + '</ul></section>';
    }

    /* ---------- Start here: one class, ready with ten minutes to prepare ---------- */
    var sum = function (xs) { return xs.reduce(function (n, x) { return n + x[0]; }, 0); };
    function begin() {
      var S = D.class.start, c = D.cases[S.case], a = c.one[0].scan;
      return '<section class="t-part bleed is-paperband t-begin" id="begin"><div class="t-desk"><img class="t-letter" loading="lazy" src="' + esc(a.src) + '" alt="' + esc(a.alt) + '"><img class="t-snap" loading="lazy" src="' + small(c.cover) + '" alt="' + esc(c.cover.alt) + '"></div><div class="t-about"><h2>' + tr('Start here', 'Empiece aquí') + '</h2><p class="t-big">' + tr('Ten minutes to prepare. One class to teach.', 'Diez minutos para prepararla. Una clase para darla.') + '</p><p>' + esc(S.lead) + '</p><div class="t-min">' + S.class.map(function (x) { return '<span style="flex:' + x[0] + '"><b>' + x[0] + '</b>' + esc(x[1]) + '</span>'; }).join('') + '</div><div class="t-act2"><a class="btn t-dark" href="' + link('start') + '">' + tr('Open the lesson', 'Abrir la lección') + '</a><a href="' + deck('start-here') + '" download>' + tr('Download the slides', 'Descargar las diapositivas') + '</a></div><p class="t-credit">' + esc(a.caption) + ' ' + esc(a.credit) + '. ' + esc(c.cover.caption) + ' ' + esc(c.cover.credit) + '.</p></div></section>';
    }
    function start() {
      var S = D.class.start, id = S.case, c = D.cases[id], steps = function (xs) { return '<ol class="t-steps">' + xs.map(function (x) { return '<li><span class="t-dial" style="--p:' + x[0] / 45 + '"><b>' + x[0] + '</b>min</span><div><h3>' + esc(x[1]) + '</h3><p>' + esc(x[2]) + '</p></div></li>'; }).join('') + '</ol>'; };
      hero(c.cover, S.title, c.question);
      root.innerHTML = bar('begin') + '<section class="t-part t-two"><header><h2>' + tr('Get ready: ' + sum(S.prep) + ' minutes', 'Prepárese: ' + sum(S.prep) + ' minutos') + '</h2><p>' + esc(S.lead) + '</p></header>' + steps(S.prep) + '</section>' +
        '<section class="t-part"><header><h2>' + tr('What you need', 'Lo que necesita') + '</h2></header><div class="t-sheets is-four">' + sheet('print/casefile/' + id, tr('Paper version', 'Versión en papel'), tr('All eight documents, with the answer on the last page', 'Los ocho documentos, con la respuesta al final'), h.papers.casefile(id)) + sheet('print/team/' + id, tr('Team version', 'Versión por equipos'), tr('Each group reads different documents', 'Cada grupo lee documentos distintos'), h.papers.team(id)) + sheet('print/home/' + id, tr('Note home', 'Nota a casa'), tr('Tells families what is coming', 'Avisa a las familias'), h.papers.home(id)) + sheet('print/letter', tr('Letter to principals and parents', 'Carta a la dirección y las familias'), tr('Why you teach this, on one page', 'Por qué se enseña, en una página'), h.papers.letter()) + '</div><p class="t-note"><button type="button" class="btn" data-room="from-case" data-id="' + id + '">' + tr('Make the student link', 'Crear el enlace para estudiantes') + '</button> ' + tr('Students work through the same documents on their own screens.', 'El alumnado trabaja los mismos documentos en su pantalla.') + '</p></section>' + film('start-here') +
        '<section class="t-part t-two"><header><h2>' + tr('In class: ' + sum(S.class) + ' minutes', 'En clase: ' + sum(S.class) + ' minutos') + '</h2><p>' + tr('The slides follow these steps in the same order.', 'Las diapositivas siguen estos pasos en el mismo orden.') + '</p></header>' + steps(S.class) + '</section>' +
        '<section class="t-part bleed is-paperband t-say"><h2>' + tr('Say this before you begin', 'Diga esto antes de empezar') + '</h2>' + S.say.map(function (x) { return '<p>“' + esc(x) + '”</p>'; }).join('') + '</section><section class="t-part"><details class="t-answer"><summary>' + tr('The answer, for you', 'La respuesta, para usted') + '</summary><p>' + esc(c.shows.replace(/\s*\[s\d+\]/g, '')) + '</p><p>' + esc(c.open.replace(/\s*\[s\d+\]/g, '')) + '</p><p>' + h.recordLink(h.record(c.record), tr('Read the full record and its sources', 'Leer el registro completo y sus fuentes')) + '</p></details></section>' + told() + '<nav class="t-next"><a href="' + link('lessons') + '">' + tr('See all lessons', 'Ver todas las lecciones') + ' →</a></nav>';
    }
    var told = function () { return '<p class="t-students">' + tr('Did you teach this?', '¿Dio esta clase?') + ' <a href="' + link('feedback') + '">' + tr('Tell us how it went', 'Cuéntenos cómo fue') + '</a>.</p>'; };

    /* ---------- How did it go? ---------- */
    // Sent only when the teacher presses Send. Their words are never shown on the site unless they tick the box, and never with a name.
    function feedback() {
      var opt = function (x) { return '<option>' + esc(x) + '</option>'; }, o = ' <small>' + tr('Optional', 'Opcional') + '</small>';
      return '<section class="t-part t-care" id="feedback"><header><h2>' + tr('How did it go?', '¿Cómo fue?') + '</h2><p>' + tr('If you taught something from this page, tell us what happened. We use it to fix the lessons.', 'Si usó algo de esta página, cuéntenos qué pasó. Lo usamos para mejorar las lecciones.') + '</p><p>' + tr('Please leave out students’ names and anything that could identify them.', 'No incluya nombres de estudiantes ni nada que los identifique.') + '</p></header><div><form id="t-form" class="t-form"><input type="checkbox" name="botcheck" hidden tabindex="-1" autocomplete="off" aria-hidden="true">' +
        '<label>' + tr('What did you teach?', '¿Qué enseñó?') + '<select name="lesson" required><option value="">' + tr('Choose one', 'Elija una') + '</option>' + opt('Start here: ' + D.class.start.title) + h.lessonKeys().map(function (k) { return opt('Lesson: ' + D.tours[k].title); }).join('') + Object.keys(D.cases).map(function (id) { return opt('Case: ' + D.cases[id].title); }).join('') + opt('Something else') + '</select></label>' +
        '<fieldset><legend>' + tr('Would you teach it again?', '¿Lo volvería a enseñar?') + '</legend>' + [['Yes', 'Sí'], ['Yes, with changes', 'Sí, con cambios'], ['No', 'No']].map(function (x) { return '<label><input type="radio" name="again" value="' + x[0] + '" required><span>' + tr(x[0], x[1]) + '</span></label>'; }).join('') + '</fieldset>' +
        '<label>' + tr('What worked?', '¿Qué funcionó?') + o + '<textarea name="worked" rows="3" maxlength="3000"></textarea></label><label>' + tr('What got in the way?', '¿Qué dificultó la clase?') + o + '<textarea name="problems" rows="3" maxlength="3000"></textarea></label><label>' + tr('Your email, if you want a reply', 'Su correo, si quiere respuesta') + o + '<input type="email" name="email" maxlength="200" autocomplete="email"></label>' +
        '<label class="b-check"><input type="checkbox" name="may_quote" value="Yes"><span>' + tr('You may quote my words on this page, without my name', 'Pueden citar mis palabras en esta página, sin mi nombre') + '</span></label><label id="t-as" hidden>' + tr('How should we describe you? Not your name.', '¿Cómo le describimos? Sin su nombre.') + '<input name="describe_as" maxlength="100" placeholder="' + tr('History teacher, Ohio', 'Docente de historia, Ohio') + '"></label><button class="btn primary">' + tr('Send', 'Enviar') + '</button><p id="t-sent" role="status"></p></form></div></section>';
    }
    function send(f) {
      var F = D.class.feedback, out = { access_key: F.key, subject: 'Teach This History: how a lesson went' }, b = f.querySelector('button'), say = function (t) { $('t-sent').textContent = t; }, stop = new AbortController(), timer = setTimeout(function () { stop.abort(); }, 20000);
      new FormData(f).forEach(function (v, k) { if (String(v).trim()) out[k] = String(v).trim(); });
      if (!out.may_quote) { out.may_quote = 'No'; delete out.describe_as; }
      b.disabled = true; say(tr('Sending…', 'Enviando…'));
      fetch(F.action, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(out), signal: stop.signal })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || j.success !== true) throw Error(); }); })
        .then(function () { f.outerHTML = '<p class="t-thanks" id="t-sent" role="status" tabindex="-1">' + tr('Thank you. We got it, and we will read it.', 'Gracias. Lo recibimos y lo leeremos.') + '</p>'; $('t-sent').focus(); }, function () { b.disabled = false; say(tr('It was not sent. What you wrote is still here, so please try again.', 'No se envió. Lo que escribió sigue aquí; inténtelo de nuevo.')); })
        .then(function () { clearTimeout(timer); });
    }
    function care() {
      var c = D.class.care;
      return '<section class="t-part t-care" id="care"><header><h2>' + esc(c.title) + '</h2><p><a href="' + esc(c.link) + '" target="_blank" rel="noopener">' + esc(c.linkText) + ' ↗</a></p></header><ul>' + c.points.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul></section>';
    }

    function front(section) {
      hero(D.class.hero, NAME, tr(LEAD, 'Lecciones listas, casos para resolver y tareas que se envían con un enlace. Gratis y sin cuentas para estudiantes.'));
      var n = Object.keys(D.cases).length, way = function (hash, time, title, text) { return '<a href="' + link(hash) + '"><span>' + time + '</span><b>' + title + '</b><small>' + text + '</small></a>'; };
      root.innerHTML = '<nav class="t-ways" aria-label="' + tr('Choose by time', 'Elija según el tiempo') + '">' +
        (kit ? way('openers', tr('Twelve minutes', 'Doce minutos'), tr('Open the class', 'Empezar la clase'), tr(kit.count + ' openers, on screen or on paper', kit.count + ' inicios, en pantalla o en papel')) : '') +
        way('investigate', tr('One class', 'Una clase'), tr('Solve a case', 'Resolver un caso'), tr(n + ' cases, on screen or on paper', n + ' casos, en pantalla o en papel')) +
        way('lessons', tr('Two or three classes', 'Dos o tres clases'), tr('Teach a lesson', 'Dar una lección'), tr(h.lessonKeys().length + ' lessons, planned step by step', h.lessonKeys().length + ' lecciones, planificadas paso a paso')) +
        way('build', tr('Homework', 'Para casa'), tr('Make an assignment', 'Crear una tarea'), tr('Pick records and questions, send one link', 'Elija registros y preguntas y envíe un enlace')) + '</nav>' + bar(section) + begin() + (kit ? kit.units() : '') +
        (h.lang === 'es' ? '<p class="room-notice">Las guías y los registros están en inglés por ahora.</p>' : '') + lessons() + museum() + (kit ? kit.openers() : '') + cases() + slides() + standards() + handouts() + care() + feedback() +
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
        film(k) + '<section class="t-part"><header><h2>' + tr('Ready to print', 'Listo para imprimir') + '</h2></header><div class="t-sheets">' +
          sheet('print/guide/' + k, tr('Teacher guide', 'Guía docente'), tr('Plan, questions and how to mark', 'Plan, preguntas y evaluación'), h.papers.guide(k)) +
          sheet('print/preview/' + k, tr('The hardest parts', 'Lo más duro'), tr('Read this before your class does', 'Léalo antes que su clase'), h.papers.preview(k)) +
          sheet('print/quiz/' + k, tr('Quiz and answers', 'Cuestionario y respuestas'), tr('Answers on their own page', 'Respuestas en página aparte'), h.papers.quiz(k)) +
          sheet('print/home/' + k, tr('Note home', 'Nota a casa'), tr('Tells families what is coming', 'Avisa a las familias'), h.papers.home(k)) +
          sheet('print/standards/' + k, tr('Standards', 'Estándares'), tr('Copy them into your plan', 'Cópielos en su plan'), h.papers.standards(k)) +
          (kit ? sheet('print/support/' + k, tr('Support sheet', 'Hoja de apoyo'), tr('Hard words, sentence starters and an exit question', 'Palabras difíciles, inicios de frase y pregunta final'), kit.support(k)) : '') + '</div></section>' +
        '<section class="t-part"><header><h2>' + tr('What students read', 'Lo que lee el alumnado') + '</h2><p>' + tr('The times are for reading the whole record.', 'Los tiempos son para leer el registro completo.') + '</p></header><ul class="t-reads">' + recs.map(function (e) { var m = h.mentions(e); return '<li><div><b>' + h.recordLink(e) + '</b><span>' + esc((e.date || {}).display || '') + '</span></div><span>' + (m.length ? tr('Mentions ', 'Menciona ') + esc(m.join(', ')) : '') + '</span><span>' + h.minutes(e) + ' min</span><a href="' + link('print/packet/' + e.id) + '">' + tr('Paper copy', 'Copia en papel') + '<span class="oa-sr">: ' + esc(e.title) + '</span></a></li>'; }).join('') + '</ul></section>' +
        '<section class="t-part"><header><h2>' + tr('What students practice', 'Lo que practica el alumnado') + '</h2></header><ul class="t-skills">' + h.families(function (f, codes) { return codes.filter(function (c) { return g.standards[c]; }).map(function (c) { return '<li class="is-' + f[0] + '"><b>' + esc(D.class.standards[c].plain) + '</b><span>' + esc(g.standards[c]) + '</span></li>'; }).join(''); }) + '</ul></section>' +
        told() + '<nav class="t-next"><a href="' + link('lessons') + '">← ' + tr('All lessons', 'Todas las lecciones') + '</a><a href="atlas.html#lesson=' + k + '" target="_blank" rel="noopener">' + tr('See the interactive lesson', 'Ver la lección interactiva') + '</a><a href="' + link('lesson/' + next) + '">' + tr('Next: ', 'Siguiente: ') + esc(D.tours[next].title) + ' →</a></nav>';
    }

    root.addEventListener('change', function (ev) { var t = ev.target; if (t.id === 't-skill') skill = t.value; else if (t.dataset.avoid) avoid[t.dataset.avoid] = t.checked; else return; $('lesson-grid').innerHTML = lessonCards(); });
    root.addEventListener('submit', function (ev) { if (ev.target.id === 't-form') { ev.preventDefault(); send(ev.target); } });
    root.addEventListener('change', function (ev) { if (ev.target.name === 'may_quote') $('t-as').hidden = !ev.target.checked; });
    root.addEventListener('click', function (ev) { var f = ev.target.closest('[data-frame]'); if (!f) return; $('film-big').src = f.dataset.frame; $('film-big').alt = f.querySelector('img').alt.replace(tr('Show slide preview', 'Mostrar vista previa'), tr('Slide preview', 'Vista previa')); root.querySelectorAll('[data-frame]').forEach(function (x) { x.setAttribute('aria-pressed', x === f); }); });
    root.addEventListener('click', function (ev) { var b = ev.target.closest('[data-skill]'); if (!b) return; skill = b.dataset.skill; $('t-skill').value = skill; $('lesson-grid').innerHTML = lessonCards(); if (location.hash === '#lessons') jump('lessons'); else h.go('lessons'); });
    function unit(u) {
      hero(u.cover === 'hero' ? Object.assign({}, D.class.hero) : u.cover ? coverOf(u.cover) : null, kit.text(u.title), kit.text(u.question));
      root.innerHTML = kit.unitPage(u);
    }
    return {
      paper: function (kind, id) { return kit && kit.paper(kind, id); }, paperLang: function (kind) { return kit ? kit.languageOf(kind) : 'en'; },
      unit: function (id) { var u = kit.unit(id); return { title: kit.text(u.title), question: kit.text(u.question) }; },
      bar: bar, plain: function (title, lead) { hero(null, title, lead); },
      view: function (p) {
        if (p[0] === 'lesson' && Object.prototype.hasOwnProperty.call(D.class.guides, p[1])) { lesson(p[1]); return 'lesson'; }
        if (p[0] === 'unit' && kit && kit.unit(p[1])) { unit(kit.unit(p[1])); return 'lesson'; }
        if (p[0] === 'start') { start(); return 'lesson'; }
        var s = p[0] === 'feedback' || SECTIONS.some(function (x) { return x[0] === p[0]; }) ? p[0] : '';
        // Already on the front page: only move, so nothing the teacher chose is lost.
        if (s && $(s)) { jump(s); root.querySelectorAll('.t-bar [aria-current]').forEach(function (a) { a.removeAttribute('aria-current'); }); var on = root.querySelector('.t-bar a[href$="#' + s + '"]'); if (on) on.setAttribute('aria-current', 'true'); return s; }
        front(s); return s;
      }
    };
  } };
})();
