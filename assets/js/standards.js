/* Our standards: standards.html (scripts/build_standards.py). It only puts the page into Spanish when the visitor reads in Spanish. */
(function () {
  'use strict';
  var spanish = false; try { spanish = JSON.parse(localStorage.getItem('oa-research-language') || '"en"') === 'es'; } catch (e) { /* a browser that keeps nothing reads English */ }
  if (!spanish) return;
  document.documentElement.lang = 'es';
  document.querySelectorAll('main [data-es]').forEach(function (el) { el.textContent = el.dataset.es; });
  document.querySelectorAll('main [data-es-label]').forEach(function (el) { el.setAttribute('aria-label', el.dataset.esLabel); });
})();
