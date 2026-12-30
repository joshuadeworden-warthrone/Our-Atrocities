/* A subject page of the Historical Knowledge Network (scripts/build_network.py): its language, and saving a page, a document or a claim.
   What is saved goes through web-save.js, so it stands in the Research Workspace beside saved webs and film claims, and in the visitor's backup file. */
(function () {
  'use strict';
  var R = window.OAResearch, W = window.OAWebSave, ES = R.lang() === 'es', $ = function (id) { return document.getElementById(id); };
  function all(q) { return [].slice.call(document.querySelectorAll(q)); }
  function tr(en, es) { return ES ? es : en; }
  if (ES) {
    document.documentElement.lang = 'es';
    all('[data-es]').forEach(function (e) { e.textContent = e.getAttribute('data-es'); if (e.lang === 'en') e.lang = 'es'; });
    all('[data-es-label]').forEach(function (e) { e.setAttribute('aria-label', e.getAttribute('data-es-label')); });
    all('[data-es-alt]').forEach(function (e) { e.alt = e.getAttribute('data-es-alt'); });
  }
  $('kn-lang').value = tr('en', 'es');
  $('kn-lang').addEventListener('change', function (e) { if (R.write(R.keys.lang, e.target.value)) location.reload(); });

  function draw(b) {
    var on = W.has(b.dataset.href);
    b.setAttribute('aria-pressed', String(on)); b.textContent = on ? tr('Saved', 'Guardado') : b.dataset.word;
    b.setAttribute('aria-label', b.textContent + ': ' + title(b));
  }
  function title(b) { return b.dataset[tr('titleEn', 'titleEs')]; }
  function say(text, link) {
    var box = $('kn-said'), a; box.textContent = text;
    if (link) { a = document.createElement('a'); a.href = '../workspace.html#investigations'; a.textContent = tr('Open your workspace', 'Abrir tu espacio'); box.append(' ', a); }
    clearTimeout(say.wait); say.wait = setTimeout(function () { if (!box.contains(document.activeElement)) box.textContent = ''; }, 9000);
  }
  if (W) all('.kn-save').forEach(function (b) {
    b.dataset.word = b.textContent; b.hidden = false; draw(b);
    b.addEventListener('click', function () {
      if (W.has(b.dataset.href)) { W.drop(b.dataset.href); say(tr('Taken out of your workspace.', 'Quitado de tu espacio.')); }
      else if (W.add({ href: b.dataset.href, title: title(b), line: b.dataset[tr('lineEn', 'lineEs')] }) && W.has(b.dataset.href)) say(tr('Saved in this browser.', 'Guardado en este navegador.'), true);
      else say(tr('This browser does not keep it.', 'Este navegador no lo guarda.'));
      draw(b);
    });
  });
  document.documentElement.dataset.network = 'ready';
})();
