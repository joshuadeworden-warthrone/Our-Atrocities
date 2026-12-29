/* The Historical Expeditions as pages, expeditions/*.html. They are written whole by scripts/build_expeditions.py; this file only changes them to Spanish. */
(function () {
  'use strict';
  var R = window.OAResearch, spanish = R.lang() === 'es', menu = document.getElementById('ex-language');
  var all = function (sel, fn) { Array.prototype.forEach.call(document.querySelectorAll(sel), fn); };
  if (spanish) {
    document.documentElement.lang = 'es';
    all('main [data-es]', function (el) { el.textContent = el.dataset.es; });
    all('main [data-es-alt]', function (el) { el.alt = el.dataset.esAlt; });
    all('main [data-es-label]', function (el) { el.setAttribute('aria-label', el.dataset.esLabel); });
  }
  menu.value = spanish ? 'es' : 'en';
  menu.addEventListener('change', function () { if (R.write(R.keys.lang, this.value)) location.reload(); });
})();
