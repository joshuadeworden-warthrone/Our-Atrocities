/* A record page in the Evidence Vault (events/<id>.html). The words are already in the page, written by scripts/render_records.mjs.
   This file adds what needs a browser: the way back to the results, the content note, saving, sharing, sentence evidence and the quiz.
   It loads in the head, so the first two are settled before anything is drawn. */
(function () {
  'use strict';
  var root = document.documentElement; root.classList.add('js');
  // The width of a scrollbar that takes room (Windows, Linux), so a full-width picture ends at the scrollbar, not under it.
  var gutter = function () { root.style.setProperty('--sbw', Math.max(0, innerWidth - root.clientWidth) + 'px'); };
  document.addEventListener('DOMContentLoaded', gutter); addEventListener('load', gutter); addEventListener('resize', gutter);
  var KEY = 'oa-vault-return', READ = 'oa-notes-read';
  var store = { get: function (k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch (e) { return null; } }, set: function (k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  var id = decodeURIComponent(location.pathname.split('/').pop().replace(/\.html$/, ''));
  var wantsClaim = /[#&]claim=/.test(location.hash);

  // These addresses opened the Atlas until December 2026. One that asks for something else on the Atlas still goes there.
  var old = new URLSearchParams(location.hash.slice(1));
  if (/=/.test(location.hash) && (old.get('event') || id) !== id || ['person', 'lesson', 'ask', 'q'].some(function (k) { return old.has(k); }) && !old.get('event')) { location.replace(new URL('atlas.html', document.baseURI) + location.hash); return; }
  // One plain address for each record, whichever link brought the reader here.
  function plainAddress() { try { history.replaceState(history.state, '', location.pathname + (/=/.test(location.hash) ? '' : location.hash)); } catch (e) {} }
  if (location.search || (/=/.test(location.hash) && !wantsClaim)) plainAddress();

  /* ---------- Back to results ---------- */
  // research-ui.js remembers the Vault's address and the card that was opened. The way back stays while the reader moves between
  // records or visits the Atlas and returns; arriving from another site drops it.
  window.OARecordBack = function () {
    var a = document.getElementById('record-back'), site = document.baseURI, from = document.referrer, saved = store.get(KEY);
    if (from.indexOf(site) !== 0) { try { sessionStorage.removeItem(KEY); } catch (e) {} return; }
    var page = from.slice(site.length).split(/[?#]/)[0], isList = /^(index\.html|now\.html|progress\.html|collections\.html)?$/.test(page);
    var to = saved && saved.url || (isList ? from : '');
    if (page === 'collections.html') { to = from; saved = null; }
    if (!to || to.indexOf(site) !== 0) return;
    a.href = to; a.hidden = false;
    a.lastElementChild.textContent = /collections\.html/.test(to) ? 'Back to the theme' : /\?./.test(to) || /now\.html|progress\.html/.test(to) ? 'Back to results' : 'Back to the Vault';
    a.addEventListener('click', function () { if (saved) { saved.back = true; store.set(KEY, saved); } });
  };

  /* ---------- Content note ---------- */
  // Once read, the note stays read for this visit, so coming back to a record does not ask again.
  window.OARecordNote = function () { if ((store.get(READ) || []).indexOf(id) !== -1) document.getElementById('story').classList.add('is-read'); };

  document.addEventListener('DOMContentLoaded', function () {
    var el = document.getElementById('story'), data = JSON.parse(document.getElementById('record-data').textContent);
    var learning = {}; learning[id] = data.learning || {};
    var S = window.OAStory.create({ events: [data], people: [], media: {}, learning: learning, page: true }), R = window.OAResearch;
    var still = function () { return root.classList.contains('oa-reduce-motion'); };
    var on = function (sel, fn) { var b = el.querySelector(sel); if (b) b.addEventListener('click', function () { fn(b); }); };

    // What this device remembers: saved records, quiz answers and notes.
    if (R.saved('record', id)) el.querySelectorAll('[data-oa-save="record"]').forEach(function (b) { b.setAttribute('aria-pressed', 'true'); b.textContent = R.tr('Saved ✓', 'Guardado ✓'); });
    if (R.lang() === 'es') el.querySelectorAll('.oa-outs').forEach(function (x) { x.innerHTML = R.outTags(data); });
    if (data.learning) {
      var quiz = el.querySelector('.quiz'), note = el.querySelector('#story-note');
      if (quiz && S.study.answers[id] != null) { var tmp = document.createElement('div'); tmp.innerHTML = S.quizHtml(data); quiz.replaceWith(tmp.firstChild); }
      if (note) note.value = S.study.notes[id] || '';
      S.bindLearning(data, el);
    }
    on('[data-share]', function (b) { S.share({ id: id, title: data.card.title }, b); });
    on('[data-card]', function () { if (window.OACards) window.OACards.open(data.card); });
    on('[data-print]', function () { window.print(); });

    function open() { return !el.classList.contains('is-noted') || el.classList.contains('is-read'); }
    function begin() {
      if (window.OAClaims && data.claim_evidence) window.OAClaims.enhance(data, el, { cited: S.cited, sourceRef: S.sourceRef });
      if (window.OAClaims && window.OAClaims.rate) window.OAClaims.rate(data, el, null);
      if (wantsClaim) { wantsClaim = false; plainAddress(); }
      update();
    }
    // "Verify this": every statement beside its source. The words are already in the page (scripts/verify_panel.mjs).
    var verify = document.getElementById('verify'), waiting = false;
    function openVerify() {
      // The window repeats the account, so a content note is still answered first.
      if (!open()) { waiting = true; var ack = document.getElementById('ack'); ack.scrollIntoView({ block: 'center' }); ack.focus({ preventScroll: true }); return; }
      waiting = false; if (!verify.open) verify.showModal(); root.classList.add('is-verifying');
      verify.querySelector('h2').focus({ preventScroll: true });
    }
    document.querySelectorAll('[data-verify]').forEach(function (a) { a.addEventListener('click', function (ev) { if (ev.ctrlKey || ev.metaKey || ev.shiftKey) return; ev.preventDefault(); ev.stopPropagation(); openVerify(); }); });
    verify.addEventListener('close', function () { root.classList.remove('is-verifying'); if (location.hash === '#verify') try { history.replaceState(history.state, '', location.pathname); } catch (e) {} });
    verify.addEventListener('click', function (ev) {
      if (ev.target === verify || ev.target.closest('.verify-close')) { verify.close(); return; }
      var src = ev.target.closest('[data-verify-ref]'), show = ev.target.closest('[data-verify-show]');
      if (src) { ev.preventDefault(); ev.stopPropagation(); verify.close(); var li = document.getElementById(src.dataset.verifyRef); li.scrollIntoView({ block: 'center' }); li.focus({ preventScroll: true }); li.classList.add('flash'); setTimeout(function () { li.classList.remove('flash'); }, 1500); return; }
      if (!show) return;
      var want = show.dataset.verifyShow;
      verify.querySelectorAll('[data-verify-show]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === show)); });
      verify.querySelectorAll('.verify-row').forEach(function (r) { r.hidden = !!want && r.dataset.state !== want; });
      verify.querySelectorAll('.verify-group').forEach(function (g) { g.hidden = !g.querySelector('.verify-row:not([hidden])'); });
    });
    on('#ack', function () {
      el.classList.add('is-read'); store.set(READ, (store.get(READ) || []).concat(id)); begin(); if (waiting) { openVerify(); return; }
      var target = location.hash && document.getElementById(location.hash.slice(1)), first = el.querySelector('.record-text h3') || el.querySelector('.record-text');
      if (target) target.scrollIntoView(); else { first.setAttribute('tabindex', '-1'); first.focus({ preventScroll: true }); }
    });

    // The menu marks the section being read, and the line under the header shows how far along it is.
    var meter = el.querySelector('.oa-reading-progress'), body = el.querySelector('.record-text');
    var lines = [].map.call(el.querySelectorAll('.record-menu li a'), function (a) { return [a, document.getElementById(a.hash.slice(1))]; }).filter(function (x) { return x[1]; });
    function update() {
      if (!open()) return;
      var box = body.getBoundingClientRect(), pct = Math.round(100 * Math.max(0, Math.min(1, (innerHeight - box.top) / Math.max(1, box.height)))), current = lines[0];
      meter.setAttribute('aria-valuenow', pct); meter.firstElementChild.style.width = pct + '%'; meter.lastElementChild.textContent = pct + '% through article';
      lines.forEach(function (x) { if (x[1].getBoundingClientRect().top <= 140) current = x; });
      keepPlace(current && current !== lines[0] ? current[1].id : '', pct);
      lines.forEach(function (x) { if (x === current) x[0].setAttribute('aria-current', 'location'); else x[0].removeAttribute('aria-current'); });
    }
    // Where the reader stopped, so the Control Center can offer to go on. One record, in this browser only, and nothing at all when they
    // turned those suggestions off. Reading to the end clears it.
    var LAST = 'oa-last-read', kept = '';
    function keepPlace(at, pct) {
      if (!at || kept === (pct > 97 ? 'done' : at)) return;
      var own = R.read('oa-control-center', {}), was = R.read(LAST, null);
      if (own && own.suggest === false) return;
      if (pct > 97) { kept = 'done'; if (was && was.id === id) try { localStorage.removeItem(LAST); } catch (e) {} return; }
      kept = at; R.write(LAST, { id: id, title: data.card.title, at: at, when: Date.now() });
    }
    var due = false;
    function soon() { if (!due) { due = true; requestAnimationFrame(function () { due = false; update(); }); } }
    window.addEventListener('scroll', soon, { passive: true }); window.addEventListener('resize', soon);
    var menu = el.querySelector('.record-menu'), narrow = window.matchMedia('(max-width:900px)');
    menu.addEventListener('click', function (ev) { if (ev.target.closest('a') && narrow.matches) menu.open = false; });
    narrow.addEventListener('change', function () { menu.open = !narrow.matches; });

    // <base href> would send a plain "#..." link to the site's front page, so links inside this page are followed here.
    document.addEventListener('click', function (ev) {
      var a = ev.target.closest && ev.target.closest('a[href^="#"],a[data-source-ref]'); if (!a || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
      var target = document.getElementById(a.hash.slice(1)); if (!target) return;
      ev.preventDefault(); target.scrollIntoView({ block: 'center', behavior: still() ? 'auto' : 'smooth' }); target.focus({ preventScroll: true });
      target.classList.add('flash'); setTimeout(function () { target.classList.remove('flash'); }, 1500);
    });

    // Counts where citations sit in the text. It says nothing about whether they are right.
    var refs = {}, linked = 0, unlinked = 0;
    [].forEach.call(body.children, function (n) { if (n.matches('p:not(.notes):not(.meta)') && n.textContent.trim().length > 42) { if (n.querySelector('[data-source-ref]')) linked++; else unlinked++; } });
    body.querySelectorAll('[data-source-ref]').forEach(function (r) { refs[r.dataset.sourceRef] = 1; });
    el.querySelector('.oa-citation-coverage p').textContent = Object.keys(refs).length + ' distinct source references appear in the article sections. ' + linked + ' narrative paragraphs contain an inline reference; ' + unlinked + ' do not. These counts measure placement of existing links only, not accuracy, corroboration or completeness. A paragraph without a link may need editorial review.';

    // Paper shows everything that is folded away on screen, and nothing the reader has not agreed to see.
    var folded = [];
    window.addEventListener('beforeprint', function () { folded = [].filter.call(el.querySelectorAll('details:not([open]):not(.record-menu)'), function (d) { d.open = true; return true; }); });
    window.addEventListener('afterprint', function () { folded.forEach(function (d) { d.open = false; }); folded = []; });
    if (open()) begin();
    if (location.hash === '#verify') openVerify();
  });
})();
