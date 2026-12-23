/* The "Report a mistake" form. It says "sent" only when the delivery service confirms it. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var form = $('report-form'); if (!form) return;
  var button = $('report-submit'), status = $('report-status'), failed = $('report-failed'), sending = false;
  var root = new URL('.', document.baseURI).href;

  /* Only a page of this site may be named in the link that opened the form. */
  function ownPage(value) {
    try { var u = new URL(value, root); return u.href.indexOf(root) === 0 && !/\/report\.html$/.test(u.pathname) ? u.href : ''; } catch (e) { return ''; }
  }
  var asked = new URLSearchParams(location.search);
  var from = asked.get('page') ? ownPage(asked.get('page')) : document.referrer ? ownPage(document.referrer) : '';
  var title = (asked.get('title') || '').slice(0, 150);
  if (from && !$('report-page').value) { $('report-page').value = title || from; $('report-link').value = from; }
  if (from) $('report-back').href = from; else $('report-back').textContent = 'Go to the home page';

  if (!$('report-key').value) { $('report-closed').hidden = false; button.disabled = true; }

  function report() {
    var out = {};
    new FormData(form).forEach(function (v, k) { if (String(v).trim()) out[k] = String(v).trim(); });
    return out;
  }
  function fail(why) {
    $('report-failed-why').textContent = why; failed.hidden = false; status.textContent = ''; failed.focus();
  }
  form.addEventListener('input', function (e) { if (e.target.validity && e.target.validity.valid) e.target.removeAttribute('aria-invalid'); });
  form.addEventListener('invalid', function (e) { e.target.setAttribute('aria-invalid', 'true'); }, true);
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (sending || !$('report-key').value) return;
    var data = report(), stop = new AbortController(), timer = setTimeout(function () { stop.abort(); }, 20000);
    data.subject = 'Mistake reported: ' + data.page.slice(0, 120);
    sending = true; button.disabled = true; failed.hidden = true; status.textContent = 'Sending…';
    fetch(form.action, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data), signal: stop.signal })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok && j.success === true, code: r.status }; }); })
      .then(function (r) {
        if (!r.ok) return fail(r.code === 429 ? 'Too many reports are coming in right now. Please try again in a few minutes.' : 'The delivery service did not accept it.');
        form.hidden = true; $('report-done').hidden = false; $('report-done').focus();
      }, function (err) {
        fail(err && err.name === 'AbortError' ? 'The delivery service took too long to answer, so we can\'t tell whether it arrived.' : 'We could not reach the delivery service. Check your connection.');
      })
      .then(function () { clearTimeout(timer); sending = false; button.disabled = false; });
  });
  $('report-copy').addEventListener('click', function () {
    var d = report(), copy = this;
    /* The name and email stay out, because GitHub is public. */
    var text = ['Page: ' + (d.page || '') + (d.link && d.link !== d.page ? ' (' + d.link + ')' : ''), 'Problem: ' + (d.kind || ''), 'What it should say: ' + (d.detail || ''), 'Source: ' + (d.source || 'none given')].join('\n\n');
    (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { copy.textContent = 'Copied'; }, function () { copy.textContent = 'Copying is blocked. Select the text above instead.'; });
  });
})();
