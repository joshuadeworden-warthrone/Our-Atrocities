/* The Historical Literacy Academy. The pages are written whole by scripts/build_academy.py and can be read without this file.
   Here: the language, and a lesson led one step at a time. Answers last until the page is closed (sessionStorage). That a lesson was finished is remembered by learned.js, unless the visitor turns it off. Nothing is sent. */
(function () {
  'use strict';
  var R = window.OAResearch, spanish = R.lang() === 'es', $ = function (id) { return document.getElementById(id); };
  var all = function (sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); };
  var tr = function (en, es) { return spanish ? es : en; };

  if (spanish) {
    document.documentElement.lang = 'es';
    all('main [data-es]').forEach(function (el) { el.textContent = el.dataset.es; });
    all('main [data-es-title]').forEach(function (el) { el.title = el.dataset.esTitle; });
    all('.aca-orig,.aca-ours').forEach(function (el) { el.hidden = false; });
  }

  // The front page: which lessons were finished here, and the switch.
  var L = window.OALearned, box = document.querySelector('[data-learned-box]');
  function marks() {
    var seen = L.all().done, n = 0;
    all('[data-lesson-key]').forEach(function (el) { var x = seen[el.dataset.lessonKey], p = el.querySelector('.aca-done'); if (x) n++; if (p && !x) p.remove(); else if (x && !p) { p = document.createElement('span'); p.className = 'aca-done'; el.appendChild(p); } if (x) p.textContent = tr('Finished ', 'Terminada el ') + L.day(x.at); });
    all('[data-learned-count]').forEach(function (el) { var of = all('[data-lesson-key]', el.closest('section')), m = of.filter(function (x) { return seen[x.dataset.lessonKey]; }).length; el.textContent = m ? tr(m + ' of ' + of.length + ' finished in this browser.', m + ' de ' + of.length + ' terminadas en este navegador.') : ''; });
  }

  var main = document.querySelector('.aca-lesson');
  if (!main) { if (L) { marks(); if (box) L.panel(box, marks); } return; }
  var steps = all('.aca-step'), key = 'oa-academy-' + main.dataset.lesson, dots = all('.aca-dots li');
  var state = { at: -1, picks: {}, done: {} };  // at: -1 the case, 0.. a step, steps.length the end
  try { var kept = JSON.parse(sessionStorage.getItem(key) || 'null'); if (kept && typeof kept.at === 'number' && kept.at <= steps.length) state = { at: kept.at, picks: kept.picks || {}, done: kept.done || {} }; } catch (e) { /* a private window may refuse */ }
  function keep() { try { sessionStorage.setItem(key, JSON.stringify(state)); } catch (e) { /* the lesson works without it */ } }
  var weights = [tr('Little', 'Poco'), tr('Some', 'Algo'), tr('A lot', 'Mucho')];

  // What a step shows once it has an answer.
  function paint(i) {
    var el = steps[i], kind = el.dataset.kind, pick = state.picks[i], done = !!state.done[i], said = el.querySelector('.aca-said'), words = '';
    all('.aca-opt', el).forEach(function (b) {
      var mine = String(pick) === b.dataset.i;
      b.setAttribute('aria-pressed', mine ? 'true' : 'false');
      b.classList.toggle('is-right', mine && (kind === 'weigh' || b.hasAttribute('data-right')));
      b.classList.toggle('is-off', mine && kind === 'choose' && !b.hasAttribute('data-right'));
    });
    all('.aca-part', el).forEach(function (b) {
      var mine = String(pick) === b.dataset.i, right = b.dataset.i === el.dataset.target;
      b.setAttribute('aria-pressed', mine ? 'true' : 'false'); b.classList.toggle('is-right', done && right); b.classList.toggle('is-off', mine && !right);
    });
    if (pick !== undefined) {
      if (kind === 'choose') words = el.querySelectorAll('.aca-reply')[pick].textContent;
      else if (kind === 'mark') words = el.querySelector(done ? '.aca-reply:not(.aca-miss)' : '.aca-miss').textContent;
      else {
        words = el.querySelector('.aca-reply').textContent;
        if (el.dataset.again !== undefined && state.picks[el.dataset.again] !== undefined) {
          var before = weights[state.picks[el.dataset.again]], now = weights[pick];
          words = tr('At the start you said: ' + before + '. Now you say: ' + now + '. ', 'Al principio dijiste: ' + before + '. Ahora dices: ' + now + '. ') + words;
        }
      }
    }
    if (said.textContent !== words) said.textContent = words;
    said.classList.toggle('is-right', done); said.hidden = !words;
    el.classList.toggle('is-done', done);
    if (i === state.at) $('aca-next').disabled = !done;
  }
  function answer(i, n) {
    var el = steps[i], kind = el.dataset.kind;
    state.picks[i] = n;
    if (kind === 'weigh') state.done[i] = 1;
    else if (kind === 'choose') { if (el.querySelectorAll('.aca-opt')[n].hasAttribute('data-right')) state.done[i] = 1; }
    else if (String(n) === el.dataset.target) state.done[i] = 1;
    keep(); paint(i);
  }
  steps.forEach(function (el, i) {
    el.addEventListener('click', function (e) {
      var b = e.target.closest('.aca-opt,.aca-part');
      if (b && !(el.dataset.kind !== 'weigh' && state.done[i])) answer(i, +b.dataset.i);
    });
  });

  function show(move) {
    var at = state.at, n = steps.length, inside = at >= 0 && at < n;
    main.dataset.at = at < 0 ? 'case' : at >= n ? 'end' : 'step';
    $('scene').hidden = at >= 0; $('end').hidden = at < n; $('aca-rail').hidden = $('aca-row').hidden = !inside; $('aca-again').hidden = at < n;
    steps.forEach(function (el, i) { el.classList.toggle('is-on', i === at); });
    dots.forEach(function (d, i) { d.className = i < at || state.done[i] ? 'is-done' : ''; if (i === at) d.classList.add('is-on'); });
    if (inside) {
      $('aca-count').textContent = tr('Step ' + (at + 1) + ' of ' + n, 'Paso ' + (at + 1) + ' de ' + n);
      $('aca-next').textContent = at === n - 1 ? tr('Finish', 'Terminar') : tr('Next', 'Siguiente');
      paint(at);
    }
    $('aca-begin').textContent = Object.keys(state.picks).length ? tr('Continue', 'Continuar') : tr('Begin', 'Empezar');
    if (move) {
      var to = at < 0 ? $('scene-h') : at >= n ? $('learned-h') : steps[at].querySelector('.aca-ask');
      var top = inside ? $('aca-rail') : to;
      top.scrollIntoView({ block: 'start' }); to.focus({ preventScroll: true });
    }
  }
  // The end is reached only through every step. A reload of the end does not count as finishing again.
  var mine = 'academy:' + main.dataset.lesson;
  function folio() { var x = L && L.get(mine), el = $('aca-kept'); if (el) el.textContent = x && state.at >= steps.length ? tr('This lesson is in your portfolio. Finished ', 'Esta lección está en tu portafolio. Terminada el ') + L.day(x.at) + '.' : ''; }
  function go(to) { var was = state.at; state.at = Math.max(-1, Math.min(steps.length, to)); if (L && state.at === steps.length && was < steps.length) L.finish(mine); keep(); folio(); show(true); }
  if (L && box) { L.panel(box, function () { if (L.on() && state.at === steps.length && !L.get(mine) && !forgot) L.finish(mine); forgot = false; folio(); }); box.addEventListener('click', function (ev) { if (ev.target.dataset.learned === 'forget') forgot = true; }, true); }
  var forgot = false; folio();
  $('aca-begin').addEventListener('click', function () { var first = 0; while (first < steps.length - 1 && state.done[first]) first++; go(first); });
  $('aca-next').addEventListener('click', function () { if (state.done[state.at]) go(state.at + 1); });
  $('aca-back').addEventListener('click', function () { go(state.at - 1); });
  $('aca-again').addEventListener('click', function () { state = { at: -1, picks: {}, done: {} }; keep(); steps.forEach(function (el, i) { paint(i); }); show(true); });
  steps.forEach(function (el, i) { paint(i); });
  show(false);
})();
