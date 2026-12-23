/* "Cite this page": MLA, APA and Chicago citations for any page of the site, and the same styles for the sources behind a record.
   A button needs only data-cite-title, data-cite-path and data-cite-date (the day the page last changed). The Research Workspace
   uses the same functions for a student's works cited list. */
(function () {
  'use strict';
  var SITE = 'Our Atrocities', me = document.currentScript, here = me ? me.src : '';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  function es() { try { return JSON.parse(localStorage.getItem('oa-research-language') || '"en"') === 'es'; } catch (e) { return false; } }
  function tr(a, b) { return es() ? b : a; }
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var MLA = ['Jan.', 'Feb.', 'Mar.', 'Apr.', 'May', 'June', 'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.'];
  function parts(d) { var m = /^(\d{4})-(\d\d)-(\d\d)/.exec(d || ''); return m ? [+m[1], +m[2] - 1, +m[3]] : null; }
  function today() { var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  function dayMla(d) { var p = parts(d); return p ? p[2] + ' ' + MLA[p[1]] + ' ' + p[0] : ''; }
  function dayUs(d) { var p = parts(d); return p ? MONTHS[p[1]] + ' ' + p[2] + ', ' + p[0] : ''; }
  function dayApa(d) { var p = parts(d); return p ? p[0] + ', ' + MONTHS[p[1]] + ' ' + p[2] : 'n.d.'; }
  // A title that ends in its own mark does not get a second one.
  function stop(s) { s = String(s || '').trim(); return /[.?!…]["”’]?$/.test(s) ? s : s + '.'; }
  function inner(s) { return String(s || '').replace(/“/g, '‘').replace(/”/g, '’').replace(/"([^"]*)"/g, '‘$1’'); }

  // item: {title, url, date, by, kind: 'page' or 'source'}. Returns HTML, so the italics survive pasting into a document.
  // For a source, the archive knows the publisher but not always the author or date. The citation says so rather than guessing.
  function format(item, style, seen) {
    var page = item.kind !== 'source', by = page ? SITE : item.by || '', t = esc(inner(item.title)), url = esc(item.url || ''), on = seen || today();
    if (style === 'apa') return (by ? esc(stop(by)) + ' ' : '<i>' + esc(stop(item.title)) + '</i> ') + '(' + (page ? dayApa(item.date) : 'n.d.') + '). ' + (by ? '<i>' + esc(stop(item.title)) + '</i> ' : '') + 'Retrieved ' + dayUs(on) + ', from ' + url;
    if (style === 'chicago') return (by ? esc(stop(by)) + ' ' : '') + '“' + stop(t) + '” ' + (page && item.date ? 'Last modified ' + dayUs(item.date) + '. ' : 'Accessed ' + dayUs(on) + '. ') + url + '.';
    return '“' + stop(t) + '” ' + (by ? '<i>' + esc(by) + '</i>, ' : '') + (page && item.date ? dayMla(item.date) + ', ' : '') + url.replace(/^https?:\/\//, '') + '. Accessed ' + dayMla(on) + '.';
  }
  function plain(html) { var d = document.createElement('div'); d.innerHTML = html; return d.textContent; }
  // Copies with italics for a word processor, and as plain text for everything else.
  function copy(html) {
    var text = plain(html.replace(/<\/(p|li|h\d|blockquote|tr)>/g, '\n$&').replace(/<br>/g, '\n'));
    if (window.ClipboardItem && navigator.clipboard && navigator.clipboard.write) {
      return navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([text], { type: 'text/plain' }) })])
        .catch(function () { return navigator.clipboard.writeText(text); });
    }
    return navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject(Error('no clipboard'));
  }
  var STYLES = [['mla', 'MLA 9'], ['apa', 'APA 7'], ['chicago', 'Chicago']];
  function siteUrl(path) { var m = document.querySelector('meta[name="oa-site"]'), c = document.querySelector('link[rel="canonical"]'); return (m ? m.content : here ? new URL('../../', here).href : c ? new URL('/', c.href).href : '') + path; }

  var box;
  function open(b) {
    var item = { kind: 'page', title: b.dataset.citeTitle, date: b.dataset.citeDate, url: siteUrl(b.dataset.citePath) };
    if (!box) {
      var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = here.replace('/js/cite.js', '/css/cite.css'); document.head.appendChild(l);
      box = document.createElement('dialog'); box.className = 'oa-cite'; box.setAttribute('aria-labelledby', 'oa-cite-title'); document.body.appendChild(box);
      box.addEventListener('click', function (ev) {
        if (ev.target === box || ev.target.closest('[data-cite-close]')) { box.close(); return; }
        var c = ev.target.closest('[data-cite-copy]'); if (!c) return;
        var say = function (t) { box.querySelector('[role=status]').textContent = t; };
        copy(box.querySelector('#oa-cite-' + c.dataset.citeCopy).innerHTML).then(function () { say(tr('Citation copied.', 'Cita copiada.')); }, function () { say(tr('Select the text and copy it.', 'Seleccione el texto y cópielo.')); });
      });
    }
    box.innerHTML = '<div class="oa-cite-in"><header><h2 id="oa-cite-title">' + tr('Cite this page', 'Citar esta página') + '</h2><button type="button" data-cite-close aria-label="' + tr('Close', 'Cerrar') + '">×</button></header>' +
      STYLES.map(function (s) { return '<section><div><h3>' + s[1] + '</h3><button type="button" data-cite-copy="' + s[0] + '" aria-label="' + tr('Copy', 'Copiar') + ' ' + s[1] + '">' + tr('Copy', 'Copiar') + '</button></div><p id="oa-cite-' + s[0] + '">' + format(item, s[0]) + '</p></section>'; }).join('') +
      '<p class="oa-cite-note">' + tr('Using a fact or a quote from this page? Open the numbered source beside it and cite that source too.', '¿Usa un dato o una cita de esta página? Abra la fuente numerada que la acompaña y cítela también.') + '</p><p role="status" class="oa-cite-status"></p></div>';
    box.showModal();
  }
  document.addEventListener('click', function (ev) { var b = ev.target.closest && ev.target.closest('[data-cite-title]'); if (b) { ev.preventDefault(); open(b); } });
  window.OACite = { format: format, copy: copy, plain: plain, styles: STYLES, today: today, siteUrl: siteUrl };
})();
