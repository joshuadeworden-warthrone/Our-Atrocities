/* The Site Profiles, places/*.html. The pages are written whole by scripts/build_places.py and can be read without this file.
   Here: Spanish, and the line between the two aerial photographs, which without scripts stand one above the other. */
(function () {
  'use strict';
  var R = window.OAResearch, spanish = R.lang() === 'es', $ = function (id) { return document.getElementById(id); };
  var all = function (sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); };
  if (spanish) {
    document.documentElement.lang = 'es';
    all('main [data-es]').forEach(function (el) { el.textContent = el.dataset.es; });
    all('main [data-es-alt]').forEach(function (el) { el.alt = el.dataset.esAlt; });
    all('main [data-es-label]').forEach(function (el) { el.setAttribute('aria-label', el.dataset.esLabel); });
  }
  var menu = $('pl-language');
  menu.value = spanish ? 'es' : 'en';
  menu.addEventListener('change', function () { if (R.write(R.keys.lang, this.value)) location.reload(); });

  var lens = $('pl-lens'), line = $('pl-line'), says = spanish ? line.dataset.esSays : line.dataset.says;
  function move() { lens.style.setProperty('--x', line.value + '%'); line.setAttribute('aria-valuetext', says.replace('{n}', line.value)); }
  line.hidden = false; lens.classList.add('is-on'); line.addEventListener('input', move); move();
})();
