/* The lessons a visitor finished: in the Historical Literacy Academy (academy.js), in Sky Lessons (sky-learned.js), the practice missions (missions.js, 'mission:<id>') and in the portfolio (portfolio.js).
   Only the lesson and two dates are kept, in this browser and in the workspace's backup file; never an answer. The visitor can turn it off and delete the list. docs/academy.md explains it. */
(function () {
  'use strict';
  var KEY = 'oa-learned', LESSON = /^(academy|sky|mission):[a-z0-9-]{1,60}$/, R = window.OAResearch, tr = function (en, es) { return R.lang() === 'es' ? es : en; };
  var plain = function (x) { return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; };
  // {off: true while nothing new is to be remembered, done: {'academy:who-is-speaking': {first, at}}}. What is stored may have been changed by hand or come from a file.
  function clean(x) {
    x = plain(x); var d = plain(x.done), out = { done: {} }, top = Date.now() + 864e5; if (x.off === true) out.off = true;
    Object.keys(d).filter(function (k) { return LESSON.test(k); }).slice(0, 500).forEach(function (k) { var at = +plain(d[k]).at, first = +plain(d[k]).first; if (at > 0 && at < top) out.done[k] = { first: first > 0 && first <= at ? first : at, at: at }; }); return out;
  }
  function all() { return clean(R.read(KEY, {})); }
  function put(x) { return R.write(KEY, x); }
  function finish(k) { var x = all(), now = Date.now(); if (x.off || document.documentElement.classList.contains('oa-no-trace') || !LESSON.test(k)) return false; x.done[k] = { first: x.done[k] ? x.done[k].first : now, at: now }; return put(x); }
  function turn(on) { var x = all(); if (on) delete x.off; else x.off = true; return put(x); }
  function forget() { var x = all(); x.done = {}; return put(x); }
  var day = function (t) { return new Date(t).toLocaleDateString(tr('en-US', 'es'), { dateStyle: 'long' }); };
  // A lesson in both keeps its earliest and its latest day. The switch follows the file only where nothing was chosen here.
  function merge(theirs, n) {
    if (!theirs || typeof theirs !== 'object') return true; var fresh = R.read(KEY, null) === null, x = all(), y = clean(theirs); if (fresh && y.off) x.off = true;
    Object.keys(y.done).forEach(function (k) { var a = x.done[k], b = y.done[k]; if (!a) { x.done[k] = b; n.added++; } else { a.first = Math.min(a.first, b.first); a.at = Math.max(a.at, b.at); } }); return fresh && !y.off && !Object.keys(x.done).length || put(x);
  }

  // The switch, in whatever holds it. changed() is called after every change.
  function panel(box, changed) {
    var x = all(), n = Object.keys(x.done).length; box.classList.add('learned');
    box.innerHTML = '<label><input type="checkbox" data-learned="switch"' + (x.off ? '' : ' checked') + '> <span>' + tr('Remember the lessons and practice missions I finish', 'Recordar las lecciones y las misiones de práctica que termino') + '</span></label><p>' + (x.off ? tr('Nothing new is kept.', 'No se guarda nada nuevo.') : tr('Only the name and the date are kept, in this browser. Your answers are not, and nothing is sent.', 'Solo se guardan el nombre y la fecha, en este navegador. Las respuestas no, y no se envía nada.')) + '</p>' +
      (n ? '<button type="button" data-learned="forget">' + tr('Delete the list', 'Borrar la lista') + ' (' + n + ')</button>' : '') + '<p role="status"></p>';
    if (box.dataset.learnedOn) return; box.dataset.learnedOn = '1';
    var say = function (t) { box.querySelector('[role=status]').textContent = t; }, no = tr('This browser could not save the change.', 'Este navegador no pudo guardar el cambio.');
    var again = function (ok, t, focus) { panel(box, changed); if (changed) changed(); box.querySelector(focus).focus({ preventScroll: true }); say(ok ? t : no); };
    box.addEventListener('change', function (ev) { if (ev.target.dataset.learned === 'switch') { var on = ev.target.checked; again(turn(on), '', '[data-learned=switch]'); } });
    box.addEventListener('click', function (ev) {
      var d = ev.target.dataset.learned; if (d === 'undo') { again(put(before), tr('Put back.', 'Restaurado.'), '[data-learned=switch]'); return; } if (d !== 'forget') return;
      before = all(); var ok = forget(); again(ok, tr('The list is deleted.', 'La lista se borró.'), '[data-learned=switch]'); if (ok) box.querySelector('[role=status]').insertAdjacentHTML('beforeend', ' <button type="button" data-learned="undo">' + tr('Undo', 'Deshacer') + '</button>');
    });
  }
  var before = null;
  window.OALearned = { key: KEY, all: all, on: function () { return !all().off; }, get: function (k) { return all().done[k] || null; }, finish: finish, merge: merge, panel: panel, day: day };
})();
