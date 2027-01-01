/* Preservation Missions. The pages are written whole by scripts/build_missions.py and can be read without this file.
   Here: the language, the visitor's own work beside ours, and a file of it. The work lasts until the tab is closed (sessionStorage) and is never sent.
   That a mission was finished is remembered by learned.js, unless the visitor turns it off. The file says PRACTICE on its first line: nobody may take it for a contribution. docs/missions.md */
(function () {
  'use strict';
  var R = window.OAResearch, L = window.OALearned, spanish = R.lang() === 'es', $ = function (id) { return document.getElementById(id); }, esc = R.esc;
  var all = function (sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); }, tr = function (en, es) { return spanish ? es : en; };
  if (spanish) {
    document.documentElement.lang = 'es'; all('main [data-es]').forEach(function (el) { el.textContent = el.dataset.es; });
    all('main [data-es-label]').forEach(function (el) { el.setAttribute('aria-label', el.dataset.esLabel); }); all('main [data-es-alt]').forEach(function (el) { el.alt = el.dataset.esAlt; });
  }
  var box = document.querySelector('[data-learned-box]'), main = document.querySelector('main[data-mission]');
  function marks() { var done = L.all().done; all('[data-lesson-key]').forEach(function (el) { var x = done[el.dataset.lessonKey], p = el.querySelector('.aca-done'); if (p) p.remove(); if (x) el.insertAdjacentHTML('beforeend', '<span class="aca-done">' + tr('Practiced ', 'Practicada el ') + L.day(x.at) + '</span>'); }); }
  if (!main) { marks(); L.panel(box, marks); return; }

  var form = $('ms-form'), ours = $('ours'), key = 'oa-mission-' + main.dataset.mission, inputs = all('textarea,input', form), fields = inputs.filter(function (i) { return i.type !== 'checkbox'; }), shown = false;
  main.classList.add('is-ready'); ours.hidden = true; $('ms-save').hidden = $('ms-again').hidden = false;
  function keep() { var x = { shown: shown, v: {} }; inputs.forEach(function (i) { x.v[i.name] = i.type === 'checkbox' ? i.checked : i.value; }); try { sessionStorage.setItem(key, JSON.stringify(x)); } catch (e) { /* a private window may refuse; the page works without it */ } }

  // The words of ours that the visitor read in another way, in order, as in the document reader. Capitals and marks are not counted as a different reading.
  var bare = function (w) { return w.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, ''); };
  function differing(a, b) {
    var A = a.map(bare), B = b.map(bare), t = [], i, j, same = {};
    for (i = a.length; i >= 0; i--) { t[i] = []; for (j = b.length; j >= 0; j--) t[i][j] = i === a.length || j === b.length ? 0 : A[i] === B[j] ? 1 + t[i + 1][j + 1] : Math.max(t[i + 1][j], t[i][j + 1]); }
    for (i = j = 0; i < a.length && j < b.length;) { if (A[i] === B[j]) { same[i++] = 1; j++; } else if (t[i + 1][j] >= t[i][j + 1]) i++; else j++; }
    return a.map(function (w, n) { return !same[n] && A[n] !== ''; });
  }
  function transcript() {
    var f = fields[0], el = document.querySelector('[data-ours="text"]'), lines = el.dataset.plain ? el.dataset.plain.split('\n') : el.innerHTML.split(/<br\s*\/?>/i).map(function (l) { var d = document.createElement('i'); d.innerHTML = l; return d.textContent; }); el.dataset.plain = lines.join('\n');
    var a = lines.join(' ').split(/\s+/), b = f.value.split(/\s+/).filter(Boolean), off = differing(a, b), n = 0, lost = off.filter(Boolean).length, blind = (f.value.match(/\[illegible\]/gi) || []).length;
    el.innerHTML = lines.map(function (l) { return l.split(/\s+/).map(function (w) { return off[n++] ? '<mark>' + esc(w) + '</mark>' : esc(w); }).join(' '); }).join('<br>');
    var theirs = b.map(function (w) { return w.toLowerCase().replace(/’/g, "'").replace(/^[^a-z]+|[^a-z]+$/g, ''); }); all('.ms-slips li').forEach(function (li) { li.hidden = theirs.indexOf(li.dataset.theirs) < 0; });
    return (lost ? tr('The marked words are missing from your copy or read differently. Look at the page again: which reading fits the ink?', 'Las palabras marcadas faltan en tu copia o las leíste de otra manera. Mira otra vez la página: ¿qué lectura encaja con la tinta?') : tr('You and we read every word the same way.', 'Tú y nosotros leemos igual todas las palabras.')) + (blind ? ' ' + tr('You marked ' + blind + (blind === 1 ? ' word' : ' words') + ' as illegible. That is good practice: a gap you admit can be filled later.', 'Marcaste ' + blind + (blind === 1 ? ' palabra' : ' palabras') + ' como ilegible. Es una buena práctica: un hueco reconocido puede completarse después.') : '');
  }
  function described() {
    var t = fields[0].value.trim(), say = []; if (/^(an? |the |una? |la |el )?(image|picture|photo|photograph|imagen|foto|fotografía) (of|showing|de|que)\b/i.test(t)) say.push(tr('A screen reader already says that it is an image, so you can leave out the first words.', 'El lector de pantalla ya dice que es una imagen, así que puedes quitar las primeras palabras.'));
    if (t.length > 500) say.push(tr('This is long to listen to. Could the first sentence stand alone?', 'Es largo para escucharlo. ¿Bastaría con la primera frase?')); return say.join(' ') || tr('There is no single right description. Ask what each one tells a listener that the other leaves out.', 'No hay una única descripción correcta. Pregúntate qué le dice cada una a quien escucha y qué omite la otra.');
  }
  function compare(again) {
    shown = true; all('[data-mine]').forEach(function (el) { el.textContent = form.elements[el.dataset.mine].value.trim() || tr('Nothing yet', 'Nada todavía'); el.parentNode.hidden = false; });
    $('ms-told').textContent = main.dataset.kind === 'transcribe' ? transcript() : main.dataset.kind === 'describe' ? described() : tr('Compare line by line. The notes say where each fact stands.', 'Compara línea por línea. Las notas dicen dónde está cada dato.');
    ours.hidden = false; if (!again) { L.finish('mission:' + main.dataset.mission); $('ours-h').focus({ preventScroll: true }); ours.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'start' }); } kept(); keep();
  }
  function kept() { var x = L.get('mission:' + main.dataset.mission); $('ms-kept').innerHTML = x ? esc(tr('You practiced this on ', 'Practicaste esto el ') + L.day(x.at)) + '. <a href="../workspace.html#portfolio">' + tr('It is in your portfolio', 'Está en tu portafolio') + '</a>.' : tr('This browser keeps no record of this mission.', 'Este navegador no guarda ningún registro de esta misión.'); }

  function file() {
    var text = function (el) { return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; }, out = [tr('PRACTICE. This is an exercise, not a contribution to any archive.', 'PRÁCTICA. Esto es un ejercicio, no una contribución a ningún archivo.'), '', text(document.querySelector('h1')), tr('Our Atrocities, Preservation Missions, ', 'Our Atrocities, Misiones de conservación, ') + L.day(Date.now()), ''];
    fields.forEach(function (i) { out.push(text(i.parentNode.querySelector('span')).toUpperCase(), i.value.trim() || tr('(nothing written)', '(sin escribir)'), ''); });
    out.push(tr('MY OWN CHECKS', 'MI REVISIÓN')); all('.ms-checks label').forEach(function (l) { out.push((l.querySelector('input').checked ? '[x] ' : '[ ] ') + text(l)); }); out.push('', tr('THE ORIGINAL', 'EL ORIGINAL'), text($('ms-cite')), document.querySelector('.ms-facts dd a').href, '');
    R.download(out.join('\r\n'), 'practice-' + main.dataset.mission + '.txt', 'text/plain;charset=utf-8');
  }
  form.addEventListener('input', keep); form.addEventListener('change', keep);
  form.addEventListener('submit', function (ev) {
    ev.preventDefault(); var say = $('ms-say'); say.textContent = ''; if (!fields.some(function (i) { return i.value.trim(); })) { say.textContent = tr('Write something first. Your own try is the exercise.', 'Escribe algo primero. El ejercicio es tu propio intento.'); fields[0].focus(); return; } compare();
  });
  $('ms-save').addEventListener('click', file);
  $('ms-again').addEventListener('click', function () { if (this.dataset.sure) { form.reset(); shown = false; ours.hidden = true; try { sessionStorage.removeItem(key); } catch (e) { /* nothing was kept */ } delete this.dataset.sure; this.textContent = tr('Start again', 'Empezar de nuevo'); fields[0].focus(); } else { this.dataset.sure = '1'; this.textContent = tr('Clear what I wrote', 'Borrar lo que escribí'); } });
  $('ms-again').addEventListener('blur', function () { delete this.dataset.sure; this.textContent = tr('Start again', 'Empezar de nuevo'); });
  L.panel(box, kept);
  try { var was = JSON.parse(sessionStorage.getItem(key) || 'null'); if (was && was.v) { inputs.forEach(function (i) { var v = was.v[i.name]; if (i.type === 'checkbox') i.checked = v === true; else if (typeof v === 'string') i.value = v; }); if (was.shown) compare(true); } } catch (e) { /* begin empty */ }
})();
