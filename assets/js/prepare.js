/* Prepare a contribution (missions/prepare.html): a correction, a source, a transcription or a translation, written and checked here and saved as a plain text file.
   Nothing is sent from this page, and it never says that something was. What is written lasts until the tab is closed (sessionStorage).
   The file can be saved at any time, but it lists what is still open, so whoever receives it can see. docs/missions.md */
(function () {
  'use strict';
  var R = window.OAResearch, spanish = R.lang() === 'es', $ = function (id) { return document.getElementById(id); }, KEY = 'oa-prepare', LIMIT = 5000;
  var all = function (sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); }, tr = function (en, es) { return spanish ? es : en; };
  if (spanish) { document.documentElement.lang = 'es'; all('main [data-es]').forEach(function (el) { el.textContent = el.dataset.es; }); }
  var form = $('pr-form'), sections = all('.pr-form'), picks = all('[name=kind]'), boxes = all('[data-f],#pr-name', form), checks = all('[data-check]'), link = '', line = function (el) { return el.textContent.replace(/\s+/g, ' ').trim(); };
  var kind = function () { return picks.find(function (r) { return r.checked; }).value; }, section = function () { return sections.find(function (s) { return s.dataset.kind === kind(); }); }, fields = function () { return all('[data-f]', section()); };
  var get = function (f) { var el = section().querySelector('[data-f="' + f + '"]'); return el ? el.value.trim() : ''; }, label = function (el) { return line(document.querySelector('label[for="' + el.id + '"]')); };
  var said = function (el) { return el.tagName === 'SELECT' ? (el.value === '' ? '' : line(el.options[el.selectedIndex])) : el.value.trim(); };

  // What is still open, in the order of the page. Each is a plain sentence, and it goes into the file as it stands here.
  function open() {
    var out = [], put = function (t, el) { out.push({ text: t, at: el }); }, body = '';
    fields().forEach(function (el) {
      var v = said(el); body += ' ' + v; if (!v && 'need' in el.dataset) put(tr('Not answered: ', 'Sin responder: ') + label(el), el);
      if (v && 'link' in el.dataset && !(/^https?:\/\/[^\s/]+\.[^\s]+$/i.test(v) && R.safeURL(v))) put(tr('The link is not complete. It should begin with https://', 'El enlace no está completo. Debe empezar con https://'), el);
    });
    var at = function (f) { return section().querySelector('[data-f="' + f + '"]'); };
    if (kind() === 'correction' && get('now') && get('now') === get('should')) put(tr('The old words and the new words are the same.', 'Las palabras de antes y las nuevas son iguales.'), at('should'));
    if (at('rights') && (get('rights') === '' || get('rights') === '2')) put(tr('Nobody has confirmed that the words may be copied. Find out before you send them.', 'Nadie ha confirmado que las palabras puedan copiarse. Averígualo antes de enviarlas.'), at('rights'));
    if (kind() === 'translation' && get('how') === '2') put(tr('No one who knows both languages has checked this translation.', 'Nadie que conozca los dos idiomas ha revisado esta traducción.'), at('how'));
    if (kind() === 'translation' && get('words') && get('words') === get('into')) put(tr('The original and the translation are the same.', 'El original y la traducción son iguales.'), at('into'));
    if (/[^\s@]+@[^\s@]+\.[a-z]{2,}/i.test(body)) put(tr('There is an email address in the text. Take it out unless it belongs to the document.', 'Hay una dirección de correo en el texto. Quítala, salvo que forme parte del documento.'), fields().find(function (el) { return /[^\s@]+@[^\s@]+\.[a-z]{2,}/i.test(el.value); }));
    checks.forEach(function (c) { if (!c.checked) put(tr('Not confirmed: ', 'Sin confirmar: ') + line(c.parentNode), c); }); return out;
  }
  function goTo() {
    var item = section().querySelector('[data-page]'), to = item && link && item.value.trim() === item.dataset.title ? '?page=' + encodeURIComponent(link) + '&title=' + encodeURIComponent(item.dataset.title) : ''; $('pr-report').href = '../report.html' + to;
  }
  var drawn = null;
  function draw() {
    var k = kind(), list = open(), now = k + '|' + list.map(function (o) { return o.text; }).join('|'); sections.forEach(function (s) { s.hidden = s.dataset.kind !== k; }); goTo();
    if (now === drawn) return; drawn = now; $('pr-open').innerHTML = '';  // leaving a field also draws: a list built again then would swallow the press that left it
    list.forEach(function (o) { var li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.textContent = o.text; b.addEventListener('click', function () { o.at.focus(); }); li.appendChild(b); $('pr-open').appendChild(li); });
    if (!list.length) $('pr-open').innerHTML = '<li class="is-clear">' + tr('Nothing. It is ready to send.', 'Nada. Está lista para enviar.') + '</li>';
  }
  function text() {
    var list = open(), out = [tr('PREPARED CONTRIBUTION: ', 'CONTRIBUCIÓN PREPARADA: ') + line(section().querySelector('h2')).toUpperCase(), tr('Nobody has reviewed this yet.', 'Nadie ha revisado esto todavía.'), tr('Prepared on ', 'Preparada el ') + new Date().toLocaleDateString(tr('en-US', 'es'), { dateStyle: 'long' }) + tr(' with Our Atrocities.', ' con Our Atrocities.'), ''];
    fields().forEach(function (el) { out.push(label(el).toUpperCase(), said(el) || tr('(not answered)', '(sin responder)')); if ('page' in el.dataset && link && el.value.trim() === el.dataset.title) out.push(link); out.push(''); });
    out.push(tr('CONFIRMED BY WHOEVER PREPARED IT', 'CONFIRMADO POR QUIEN LA PREPARÓ')); checks.forEach(function (c) { out.push((c.checked ? '[x] ' : '[ ] ') + line(c.parentNode)); });
    out.push('', tr('STILL OPEN', 'QUEDA ABIERTO')); out = out.concat(list.length ? list.map(function (o) { return '- ' + o.text; }) : [tr('Nothing', 'Nada')]); if ($('pr-name').value.trim()) out.push('', tr('CREDIT', 'CRÉDITO'), $('pr-name').value.trim()); return out.join('\n') + '\n';
  }
  function keep() { var x = { kind: kind(), link: link, v: {}, c: checks.map(function (c) { return c.checked; }) }; boxes.forEach(function (b) { x.v[b.id] = b.value; if (b.dataset.title) x.title = b.dataset.title; }); try { sessionStorage.setItem(KEY, JSON.stringify(x)); } catch (e) { /* a private window may refuse; the page works without it */ } }
  var empty = function () { return !fields().some(function (el) { return el.value.trim(); }); }, say = function (t) { $('pr-say').textContent = t; }, first = function () { say(tr('Write something first.', 'Escribe algo primero.')); fields()[0].focus(); };
  function left() { var n = open().length; return n ? ' ' + tr('It lists ' + (n === 1 ? 'one point that is' : n + ' points that are') + ' still open.', 'Incluye ' + (n === 1 ? 'un punto que sigue abierto' : n + ' puntos que siguen abiertos') + '.') : ''; }

  form.addEventListener('input', function () { say(''); draw(); keep(); }); form.addEventListener('change', function () { draw(); keep(); });
  form.addEventListener('submit', function (ev) { ev.preventDefault(); if (empty()) { first(); return; } R.download(text().replace(/\n/g, '\r\n'), kind() + '-' + new Date().toISOString().slice(0, 10) + '.txt', 'text/plain;charset=utf-8'); say(tr('The file is saved on this device. Nothing was sent.', 'El archivo se guardó en este dispositivo. No se envió nada.') + left()); });
  $('pr-copy').addEventListener('click', function () {
    if (empty()) { first(); return; } var t = text(), long = t.length > LIMIT ? ' ' + tr('It is longer than our report form can hold.', 'Es más largo de lo que admite nuestro formulario.') : '';
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { say(tr('Copied. Nothing was sent.', 'Copiado. No se envió nada.') + long + left()); }, function () { say(tr('Copying is blocked in this browser. Save the file instead.', 'Este navegador no permite copiar. Guarda el archivo.')); });
  });
  var clear = $('pr-clear'), calm = function () { delete clear.dataset.sure; clear.textContent = tr('Start again', 'Empezar de nuevo'); }; clear.addEventListener('blur', calm);
  clear.addEventListener('click', function () { if (!clear.dataset.sure) { clear.dataset.sure = '1'; clear.textContent = tr('Clear everything I wrote', 'Borrar todo lo que escribí'); return; } var k = kind(); form.reset(); picks.forEach(function (r) { r.checked = r.value === k; }); link = ''; try { sessionStorage.removeItem(KEY); } catch (e) { /* nothing was kept */ } calm(); draw(); fields()[0].focus(); });

  // Begin: what this tab still holds, then what the link that opened the page says. Only a page of this site may be named in it.
  try { var was = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (was && was.v) { picks.forEach(function (r) { if (r.value === was.kind) picks.forEach(function (q) { q.checked = q === r; }); }); boxes.forEach(function (b) { if (typeof was.v[b.id] === 'string') b.value = was.v[b.id]; }); checks.forEach(function (c, i) { c.checked = !!(was.c || [])[i]; }); link = typeof was.link === 'string' ? was.link : ''; if (was.title) all('[data-page]').forEach(function (b) { b.dataset.title = String(was.title); }); } } catch (e) { /* begin empty */ }
  var asked = new URLSearchParams(location.search), want = asked.get('kind'), root = new URL('../', location.href).href; picks.forEach(function (r) { if (r.value === want) picks.forEach(function (q) { q.checked = q === r; }); });
  try { var page = asked.get('page') ? new URL(asked.get('page'), root) : null; if (page && page.href.indexOf(root) === 0) { link = page.href; all('[data-page]').forEach(function (b) { if (!b.value) b.value = b.dataset.title = (asked.get('title') || link).slice(0, 150); }); } } catch (e) { /* not a page */ }
  draw();
})();
