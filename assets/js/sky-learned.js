/* Sky Lessons: remembers which ones were finished (learned.js), and shows it in the list of lessons. observatory/sky-lessons.js marks a lesson's case as done; this file only watches for that,
   so the sky's own files, and the stamp they give to every page of the Observatory, stay as they are. */
(function () {
  'use strict';
  var L = window.OALearned, box = document.querySelector('[data-learned-box]'), es = window.OAResearch.lang() === 'es', forgot = false; if (!L || !box) return;
  function marks() {
    document.querySelectorAll('.tt-rail [data-case]').forEach(function (a) { var x = L.get('sky:' + a.dataset.case), el = a.querySelector('.ls-kept'); if (!x) { if (el) el.remove(); return; } if (!el) { el = document.createElement('span'); el.className = 'ls-kept'; a.appendChild(el); } el.textContent = (es ? 'En tu portafolio, ' : 'In your portfolio, ') + L.day(x.at); });
  }
  document.querySelectorAll('.tt-case').forEach(function (el) {
    var was = false; new MutationObserver(function () { var now = el.classList.contains('done'); if (now && !was && L.finish('sky:' + el.id.slice(5))) marks(); was = now; }).observe(el, { attributes: true, attributeFilter: ['class'] });
  });
  // Turned on after a lesson was finished on this visit: it counts too. Deleting the list does not bring it back.
  box.addEventListener('click', function (ev) { if (ev.target.dataset.learned === 'forget') forgot = true; }, true);
  L.panel(box, function () { if (L.on() && !forgot) document.querySelectorAll('.tt-case.done').forEach(function (el) { var k = 'sky:' + el.id.slice(5); if (!L.get(k)) L.finish(k); }); forgot = false; marks(); });
  marks();
})();
