/* Claim-level evidence (docs/evidence-standard.md section 11).
   An event with "claim_evidence": true has a file at data/evidence/<event id>.json that stores
   each factual sentence as a claim record linked to the exact passage of the source that backs it.
   After a story renders, enhance() turns those sentences into controls. Choosing one opens an
   evidence label under the paragraph: the passage itself, where it sits in the source, the
   source's tier and reliability, and links to read it in place.
   The story reads exactly the same before the file loads, without JavaScript, or if it fails.
   A link such as events/<id>.html#event=<id>&claim=c4 opens the story with that sentence's evidence showing. */
(function () {
  'use strict';
  var cache = {};
  var TIER = {
    1: ['Primary record', 'A primary record can establish a fact on its own.'],
    2: ['Investigation or scholarship', 'Independent work can establish facts; figures need two agreeing sources or a stated range.'],
    3: ['Reference', 'Reference works are background only; each fact must trace back to a Tier 1 or 2 source.']
  };
  var VERDICT = {
    'supported': 'Supported by the source',
    'partly-supported': 'Partly supported',
    'not-found': 'Not found in the source'
  };
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var MARK = /\s*\[(s\d+)\]/g;
  // A shared link to one sentence's evidence: read once, before the app rewrites the address.
  var wanted = (String(location.hash).match(/[#&]claim=([\w-]+)/) || [])[1] || '';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function plain(text) { return String(text).replace(MARK, '').trim(); }
  function markers(text) {
    var out = [], m; MARK.lastIndex = 0;
    while ((m = MARK.exec(text))) if (out.indexOf(m[1]) === -1) out.push(m[1]);
    return out;
  }
  function longDate(d) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(d || ''));
    return m ? MONTHS[+m[2] - 1] + ' ' + (+m[3]) + ', ' + m[1] : String(d || '');
  }
  function reduced() {
    return document.documentElement.classList.contains('oa-reduce-motion') ||
      !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function load(id) {
    if (!cache[id]) {
      cache[id] = fetch('data/evidence/' + encodeURIComponent(id) + '.json')
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .catch(function () { delete cache[id]; return null; });
    }
    return cache[id];
  }
  // Link straight to the passage where the browser supports text fragments; others open the page.
  function passageURL(url, find) {
    if (!url || !find || /\.pdf($|[?#])/i.test(url)) return url;
    var enc = encodeURIComponent(find).replace(/-/g, '%2D').replace(/,/g, '%2C').replace(/&/g, '%26');
    return url.split('#')[0] + '#:~:text=' + enc;
  }
  function safeURL(u) { return /^https?:\/\//i.test(String(u || '')) ? u : ''; }
  function shareURL(e, c) {
    var m = document.querySelector('meta[name="oa-site"]');
    var base = m && m.content ? m.content : (document.baseURI || location.href).split('#')[0].split('?')[0].replace(/[^/]*$/, '');
    return base + 'events/' + encodeURIComponent(e.id) + '.html#event=' + encodeURIComponent(e.id) + '&claim=' + encodeURIComponent(c.id);
  }

  function itemHtml(e, ev, n, total) {
    var srcs = e.sources || [];
    var i = srcs.findIndex(function (s) { return s.id === ev.source; });
    var s = srcs[i] || {};
    var tier = TIER[s.tier] || ['Unclassified', ''];
    var url = safeURL(s.url), arch = safeURL(s.archived_url);
    var h = '<li class="oa-proof-item">';
    if (total > 1) h += '<p class="oa-proof-count">Passage ' + n + ' of ' + total + '</p>';
    h += '<blockquote class="oa-proof-excerpt"' + (url ? ' cite="' + esc(url) + '"' : '') + '><p>' + esc(ev.excerpt) + '</p></blockquote>';
    h += '<div class="oa-proof-caption">' +
      '<p class="oa-proof-src"><cite>' + esc(s.title || 'Source not found') + '</cite></p>' +
      '<p class="oa-proof-meta">' + esc(s.publisher || '') + (ev.locator ? '<span aria-hidden="true"> · </span><span class="oa-proof-loc">' + esc(ev.locator) + '</span>' : '') + '</p>' +
      '<p class="oa-proof-tier">Tier ' + esc(s.tier || '—') + ' · ' + esc(tier[0]) + '</p></div>';
    h += '<dl class="oa-proof-facts">' +
      (ev.shows ? '<div><dt>What it shows</dt><dd>' + esc(ev.shows) + '</dd></div>' : '') +
      '<div><dt>Reliability</dt><dd>' + esc(s.reliability || tier[1]) + '</dd></div></dl>';
    h += '<p class="oa-proof-links">' +
      (url ? '<a class="oa-proof-open" href="' + esc(passageURL(url, ev.find)) + '" target="_blank" rel="noopener">Read it in the source<span class="oa-visually-hidden"> (opens in a new tab)</span> <span aria-hidden="true">↗</span></a>' : '') +
      (arch ? '<a href="' + esc(arch) + '" target="_blank" rel="noopener">Archived copy<span class="oa-visually-hidden"> (opens in a new tab)</span> <span aria-hidden="true">↗</span></a>' : '') +
      (i !== -1 ? '<a href="#src-' + esc(e.id) + '-' + esc(s.id) + '" data-source-ref="src-' + esc(e.id) + '-' + esc(s.id) + '">Source ' + (i + 1) + ' in the list</a>' : '') +
      '</p>';
    return h + '</li>';
  }

  function proofHtml(e, c, panelId, data) {
    var items = c.evidence || [];
    var v = VERDICT[c.verdict] ? c.verdict : 'supported';
    var h = '<section class="oa-proof v-' + esc(v) + '" id="' + esc(panelId) + '" tabindex="-1" aria-labelledby="' + esc(panelId) + '-title">';
    h += '<header class="oa-proof-head"><div><p class="oa-proof-kicker" id="' + esc(panelId) + '-title">Evidence for this statement</p>' +
      '<p class="oa-proof-verdict"><span class="oa-proof-dot" aria-hidden="true"></span><span>' + esc(VERDICT[v]) + '</span></p></div>' +
      '<button type="button" class="oa-proof-close" aria-label="Close evidence"><span aria-hidden="true">&times;</span></button></header>';
    if (c.note) h += '<p class="oa-proof-note">' + esc(c.note) + '</p>';
    h += '<ol class="oa-proof-items">' + items.map(function (ev, n) { return itemHtml(e, ev, n + 1, items.length); }).join('') + '</ol>';
    h += '<footer class="oa-proof-foot"><p>Checked against the source on ' + esc(longDate(c.checked || data.checked)) + '. Passages are copied word for word.</p>' +
      '<p class="oa-proof-actions"><button type="button" class="oa-proof-share" data-share-claim="' + esc(c.id) + '">Copy link to this evidence</button>' +
      '<a href="methodology.html#sentence-evidence">How statements are checked</a></p></footer>';
    return h + '</section>';
  }

  // Rebuild one section's text with each claim sentence as a control and its citations after it.
  function sectionHtml(e, raw, claims, h, hintId) {
    var spans = claims.map(function (c) { return { c: c, at: raw.indexOf(c.text) }; })
      .filter(function (x) { return x.at !== -1; })
      .sort(function (a, b) { return a.at - b.at; });
    var out = '', pos = 0;
    spans.forEach(function (x) {
      if (x.at < pos) return;
      out += h.cited(e, raw.slice(pos, x.at));
      out += claimLink(e, x.c, esc(plain(x.c.text)), hintId);
      out += markers(x.c.text).map(function (sid) { return h.sourceRef(e, sid); }).join('');
      pos = x.at + x.c.text.length;
    });
    return { html: out + h.cited(e, raw.slice(pos)), count: spans.length };
  }
  // An inline link with a button role: unlike a <button>, it wraps across lines inside the
  // paragraph, so the citation numbers stay on the sentence's last line.
  function claimLink(e, c, inner, hintId) {
    var pid = 'proof-' + e.id + '-' + c.id;
    var v = VERDICT[c.verdict] ? c.verdict : 'supported';
    return '<a href="#' + esc(pid) + '" role="button" class="oa-claim v-' + esc(v) + '" data-claim="' + esc(c.id) +
      '" aria-expanded="false" aria-controls="' + esc(pid) + '" aria-describedby="' + esc(hintId) + '">' + inner + '<span class="oa-claim-glyph" aria-hidden="true"></span></a>';
  }

  // The element that scrolls the story: the panel on the atlas, the window on the text page.
  function scroller(root) {
    var cs = window.getComputedStyle(root);
    return /(auto|scroll)/.test(cs.overflowY) && root.scrollHeight > root.clientHeight ? root : null;
  }

  var bound = typeof WeakMap === 'function' ? new WeakMap() : null;
  function bind(root) {
    var st = bound && bound.get(root);
    if (st) return st;
    st = { e: null, data: null, byId: {}, open: null };
    st.close = function (focusBack) {
      var o = st.open; if (!o) return;
      if (o.panel.parentNode) o.panel.parentNode.removeChild(o.panel);
      o.btn.setAttribute('aria-expanded', 'false');
      o.btn.classList.remove('is-open');
      if (focusBack && o.btn.isConnected) o.btn.focus();
      st.open = null;
    };
    st.show = function (b, opts) {
      var c = st.byId[b.getAttribute('data-claim')]; if (!c || !st.e) return;
      var same = st.open && st.open.btn === b;
      // Keep the chosen sentence still on screen while a panel above it closes.
      var sc = scroller(root), before = b.getBoundingClientRect().top;
      st.close(false);
      var shift = b.getBoundingClientRect().top - before;
      if (shift) { if (sc) sc.scrollTop += shift; else window.scrollBy(0, shift); }
      if (same) return;
      var holder = b.closest('.oa-claim-para');
      var tmp = document.createElement('div');
      tmp.innerHTML = proofHtml(st.e, c, 'proof-' + st.e.id + '-' + c.id, st.data);
      var panel = tmp.firstChild;
      if (!reduced()) panel.classList.add('is-entering');
      holder.parentNode.insertBefore(panel, holder.nextSibling);
      b.setAttribute('aria-expanded', 'true');
      b.classList.add('is-open');
      st.open = { btn: b, panel: panel };
      panel.focus({ preventScroll: true });
      var behavior = reduced() || (opts && opts.instant) ? 'auto' : 'smooth';
      // Bring the label into view without hiding the sentence it belongs to.
      var view = sc ? sc.getBoundingClientRect() : { top: 0, bottom: window.innerHeight };
      var pr = panel.getBoundingClientRect();
      if (opts && opts.reveal) b.scrollIntoView({ block: 'center', behavior: behavior });
      else if (pr.bottom > view.bottom - 12) {
        // Scroll just enough to show the whole label, but never past the point where the
        // sentence it belongs to would leave the top of the view.
        // The label's scroll margin is the height of whatever sticks to the top (header, reading bar).
        var inset = (parseFloat(window.getComputedStyle(panel).scrollMarginTop) || 44) + 12;
        var delta = Math.min(pr.bottom - view.bottom + 24, b.getBoundingClientRect().top - view.top - inset);
        if (delta > 0) { if (sc) sc.scrollBy({ top: delta, behavior: behavior }); else window.scrollBy({ top: delta, behavior: behavior }); }
      }
      if (panel.classList.contains('is-entering')) setTimeout(function () { panel.classList.remove('is-entering'); }, 320);
    };
    root.addEventListener('click', function (ev) {
      var b = ev.target.closest('.oa-claim');
      // Stop here so the site's in-page link handler does not also scroll to the label.
      if (b && root.contains(b)) { ev.preventDefault(); ev.stopPropagation(); st.show(b); return; }
      if (ev.target.closest('.oa-proof-close')) { st.close(true); return; }
      var sh = ev.target.closest('[data-share-claim]');
      if (sh && st.e) {
        var c = st.byId[sh.getAttribute('data-share-claim')]; if (!c) return;
        var url = shareURL(st.e, c), done = function () { sh.textContent = 'Link copied'; setTimeout(function () { if (sh.isConnected) sh.textContent = 'Copy link to this evidence'; }, 2400); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, function () { window.prompt('Copy this link', url); });
        else window.prompt('Copy this link', url);
      }
    });
    root.addEventListener('keydown', function (ev) {
      var b = ev.target.closest && ev.target.closest('.oa-claim');
      // A link answers Enter by itself; a button role should answer Space too.
      if (b && (ev.key === ' ' || ev.key === 'Spacebar')) { ev.preventDefault(); st.show(b); return; }
      var o = st.open;
      if (ev.key === 'Escape' && o && (o.panel.contains(ev.target) || ev.target === o.btn)) {
        ev.stopPropagation(); st.close(true);
      }
    });
    if (bound) bound.set(root, st);
    return st;
  }

  function enhance(e, root, h) {
    if (!e || !e.claim_evidence || !root) return;
    var storyId = e.id;
    load(e.id).then(function (data) {
      if (!data || !Array.isArray(data.claims)) return;
      // The reader may have opened another story while the file loaded.
      if (!root.isConnected || root.getAttribute('data-story') !== storyId || !root.querySelector('[data-claim-section],[data-claim-said]')) return;
      if (root.querySelector('.oa-claim')) return;
      var byId = {}, linked = 0, partly = 0, first = null, hintId = 'oa-claim-hint-' + e.id;
      data.claims.forEach(function (c) { byId[c.id] = c; });
      Array.prototype.forEach.call(root.querySelectorAll('p[data-claim-section]'), function (p) {
        var k = p.getAttribute('data-claim-section');
        var raw = (e.sections || {})[k]; if (typeof raw !== 'string') return;
        var claims = data.claims.filter(function (c) { return c.section === k && c.item == null; });
        if (!claims.length) return;
        var r = sectionHtml(e, raw, claims, h, hintId);
        if (!r.count) return;
        p.innerHTML = r.html; p.classList.add('oa-claim-para');
        first = first || p;
      });
      Array.prototype.forEach.call(root.querySelectorAll('blockquote[data-claim-said]'), function (bq) {
        var idx = Number(bq.getAttribute('data-claim-said'));
        var c = data.claims.find(function (x) { return x.section === 'what_those_responsible_said' && x.item === idx; });
        var q = (((e.sections || {}).what_those_responsible_said || [])[idx] || {}).quote;
        if (!c || !q || c.text !== q) return;
        var cite = bq.querySelector('cite');
        bq.innerHTML = claimLink(e, c, '“' + esc(q) + '”', hintId);
        if (cite) bq.appendChild(cite);
        bq.classList.add('oa-claim-para');
        first = first || bq;
      });
      Array.prototype.forEach.call(root.querySelectorAll('.oa-claim'), function (b) {
        var c = byId[b.getAttribute('data-claim')]; if (!c) return;
        linked++; if (c.verdict && c.verdict !== 'supported') partly++;
      });
      if (!linked || !first) return;
      var intro = document.createElement('div');
      intro.className = 'oa-claim-intro';
      intro.innerHTML = '<p class="oa-claim-intro-title">Sentence-level evidence</p>' +
        '<p><span>Select a linked statement to read the passage in the source that supports it.</span></p>' +
        '<p class="oa-claim-intro-count"><span class="oa-claim-glyph" aria-hidden="true"></span><span>' + esc(linked) + '</span> <span>statements linked to their sources</span>' +
        (partly ? '<span aria-hidden="true"> · </span><span class="oa-claim-intro-partly"><span class="oa-claim-glyph is-partly" aria-hidden="true"></span><span>' + esc(partly) + '</span> <span>partly supported</span></span>' : '') + '</p>' +
        '<span class="oa-visually-hidden" id="' + esc(hintId) + '">Shows the passage from the source that supports this statement.</span>';
      var head = first.previousElementSibling;
      first.parentNode.insertBefore(intro, head && head.tagName === 'H3' ? head : first);

      var st = bind(root);
      st.close(false);
      st.e = e; st.data = data; st.byId = byId;
      if (wanted) {
        var target = root.querySelector('.oa-claim[data-claim="' + wanted.replace(/[^\w-]/g, '') + '"]');
        wanted = '';
        if (target) st.show(target, { reveal: true, instant: true });
      }
    });
  }

  // Main claims with their own ratings (docs/evidence-standard.md, section 22). On a record page the list is already in the
  // page; in the Atlas panel story.js leaves a waiting line, filled here from the same file. h.ratedList is story.js's renderer.
  function openRated(root) {
    var m = /^#(rated-[\w-]+)$/.exec(location.hash); if (!m) return;
    var li = root.querySelector('[id="' + m[1] + '"]'); if (!li) return;
    var d = li.querySelector('details'); if (d) d.open = true;
    li.scrollIntoView({ block: 'start', behavior: reduced() ? 'auto' : 'smooth' }); li.focus({ preventScroll: true });
  }
  function rate(e, root, h) {
    if (!e || !root) return;
    var box = root.querySelector('.oa-rated[data-rated]'); if (!box) return;
    var wait = box.querySelector('.oa-rated-wait');
    if (!wait) { openRated(root); return; }
    if (!e.claim_ratings || !h || !h.ratedList) return;
    load(e.id).then(function (data) {
      if (!root.isConnected || !wait.isConnected || box.getAttribute('data-rated') !== e.id) return;
      var html = data && h.ratedList(e, data.key_claims, data.checked);
      if (!html) { wait.firstChild.textContent = 'The ratings could not be loaded here.'; return; }
      var tmp = document.createElement('div'); tmp.innerHTML = html;
      while (tmp.firstChild) box.insertBefore(tmp.firstChild, wait);
      box.removeChild(wait);
      openRated(root);
    });
  }
  window.addEventListener('hashchange', function () { var root = document.querySelector('[data-story]'); if (root) openRated(root); });

  window.OAClaims = { enhance: enhance, rate: rate, load: load, plain: plain, passageURL: passageURL };
})();
