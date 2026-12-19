/* Claim-level evidence (docs/evidence-standard.md section 11).
   An event with "claim_evidence": true has a file at data/evidence/<event id>.json that stores
   each factual sentence as a claim record linked to the exact passage of the source that backs it.
   After a story renders, enhance() turns those sentences into buttons. Choosing one opens the
   passage, where it sits in the source, the source's tier and reliability note, and links to it.
   The story reads exactly the same before the file loads, without JavaScript, or if it fails. */
(function () {
  'use strict';
  var cache = {};
  var TIER = {
    1: ['Primary record', 'Can establish any fact on its own.'],
    2: ['Investigation or scholarship', 'Can establish facts; numbers need two sources that agree or a stated range.'],
    3: ['Reference', 'Background only; every fact must trace back to a Tier 1 or 2 source.']
  };
  var VERDICT = {
    'supported': 'Supported by the source',
    'partly-supported': 'Partly supported',
    'not-found': 'Not found in the source'
  };
  var MARK = /\s*\[(s\d+)\]/g;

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

  function proofHtml(e, c, panelId, ctx) {
    var srcs = e.sources || [];
    var h = '<div class="oa-proof" id="' + esc(panelId) + '" role="region" tabindex="-1" aria-label="Evidence for this sentence">';
    h += '<div class="oa-proof-head"><span class="oa-proof-verdict v-' + esc(c.verdict || 'supported') + '">' + esc(VERDICT[c.verdict] || VERDICT.supported) + '</span>' +
      '<button type="button" class="oa-proof-close" aria-label="Close evidence">&times;</button></div>';
    h += '<p class="oa-proof-claim">' + esc(plain(c.text)) + '</p>';
    if (c.note) h += '<p class="oa-proof-note">' + esc(c.note) + '</p>';
    (c.evidence || []).forEach(function (ev) {
      var i = srcs.findIndex(function (s) { return s.id === ev.source; });
      var s = srcs[i] || {};
      var tier = TIER[s.tier] || ['Unclassified', ''];
      var url = safeURL(s.url), arch = safeURL(s.archived_url);
      h += '<figure class="oa-proof-item">' +
        '<figcaption><span class="oa-source-tier">Tier ' + esc(s.tier || '—') + ' · ' + esc(tier[0]) + '</span>' +
        '<b>' + esc(s.title || 'Source not found') + '</b>' +
        '<span class="notes">' + esc(s.publisher || '') + (ev.locator ? ' · ' + esc(ev.locator) : '') + '</span></figcaption>' +
        '<blockquote class="oa-proof-excerpt">“' + esc(ev.excerpt) + '”</blockquote>' +
        (ev.shows ? '<p class="oa-proof-shows"><b>What this passage shows:</b> ' + esc(ev.shows) + '</p>' : '') +
        '<p class="oa-proof-reliability"><b>Reliability:</b> ' + esc(s.reliability || tier[1]) + (s.reliability && tier[1] ? ' <span class="notes">Tier ' + esc(s.tier) + ': ' + esc(tier[1]) + '</span>' : '') + '</p>' +
        '<p class="oa-proof-links">' +
        (url ? '<a href="' + esc(passageURL(url, ev.find)) + '" target="_blank" rel="noopener">Open the source at this passage ↗</a>' : '') +
        (arch ? ' · <a href="' + esc(arch) + '" target="_blank" rel="noopener">Archived copy ↗</a>' : '') +
        (i !== -1 ? ' · <a href="#src-' + esc(e.id) + '-' + esc(s.id) + '" data-source-ref="src-' + esc(e.id) + '-' + esc(s.id) + '">Source ' + (i + 1) + ' in the list</a>' : '') +
        '</p></figure>';
    });
    h += '<p class="notes oa-proof-checked">Checked against the source ' + esc(c.checked || ctx.checked || '') + '. Excerpts are copied word for word. <a href="methodology.html">How sentences are checked</a></p>';
    return h + '</div>';
  }

  // Rebuild one section's text with each claim sentence as a button and its citations after it.
  function sectionHtml(e, raw, claims, h) {
    var spans = claims.map(function (c) { return { c: c, at: raw.indexOf(c.text) }; })
      .filter(function (x) { return x.at !== -1; })
      .sort(function (a, b) { return a.at - b.at; });
    var out = '', pos = 0;
    spans.forEach(function (x) {
      if (x.at < pos) return;
      out += h.cited(e, raw.slice(pos, x.at));
      out += '<button type="button" class="oa-claim" data-claim="' + esc(x.c.id) + '" aria-expanded="false">' + esc(plain(x.c.text)) + '</button>';
      out += markers(x.c.text).map(function (sid) { return h.sourceRef(e, sid); }).join('');
      pos = x.at + x.c.text.length;
    });
    return { html: out + h.cited(e, raw.slice(pos)), count: spans.length };
  }

  // One delegated listener pair per story container; it reads whichever story is current.
  var bound = typeof WeakMap === 'function' ? new WeakMap() : null;
  function bind(root) {
    var st = bound && bound.get(root);
    if (st) return st;
    st = { e: null, data: null, byId: {}, open: null };
    st.close = function (focusBack) {
      var o = st.open; if (!o) return;
      if (o.panel.parentNode) o.panel.parentNode.removeChild(o.panel);
      o.btn.setAttribute('aria-expanded', 'false');
      if (focusBack && o.btn.isConnected) o.btn.focus();
      st.open = null;
    };
    root.addEventListener('click', function (ev) {
      var b = ev.target.closest('.oa-claim');
      if (b && root.contains(b) && st.e) {
        var c = st.byId[b.getAttribute('data-claim')]; if (!c) return;
        var same = st.open && st.open.btn === b;
        st.close(false);
        if (same) return;
        var holder = b.closest('.oa-claim-para');
        var tmp = document.createElement('div');
        tmp.innerHTML = proofHtml(st.e, c, 'proof-' + st.e.id + '-' + c.id, st.data);
        var panel = tmp.firstChild;
        holder.parentNode.insertBefore(panel, holder.nextSibling);
        b.setAttribute('aria-expanded', 'true');
        st.open = { btn: b, panel: panel };
        panel.focus({ preventScroll: true });
        if (panel.scrollIntoView) panel.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        return;
      }
      if (ev.target.closest('.oa-proof-close')) st.close(true);
    });
    root.addEventListener('keydown', function (ev) {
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
      if (!root.isConnected || !root.querySelector('[data-claim-section]') || root.getAttribute('data-story') !== storyId) return;
      var byId = {}, linked = 0, partly = 0, first = null;
      data.claims.forEach(function (c) { byId[c.id] = c; });
      Array.prototype.forEach.call(root.querySelectorAll('p[data-claim-section]'), function (p) {
        var k = p.getAttribute('data-claim-section');
        var raw = (e.sections || {})[k]; if (typeof raw !== 'string') return;
        var claims = data.claims.filter(function (c) { return c.section === k && c.item == null; });
        if (!claims.length) return;
        var r = sectionHtml(e, raw, claims, h);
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
        bq.innerHTML = '<button type="button" class="oa-claim oa-claim-quote" data-claim="' + esc(c.id) + '" aria-expanded="false">“' + esc(q) + '”</button>';
        if (cite) bq.appendChild(cite);
        bq.classList.add('oa-claim-para');
        first = first || bq;
      });
      Array.prototype.forEach.call(root.querySelectorAll('.oa-claim'), function (b) {
        var c = byId[b.getAttribute('data-claim')]; if (!c) return;
        linked++; if (c.verdict && c.verdict !== 'supported') partly++;
        b.setAttribute('aria-controls', 'proof-' + e.id + '-' + c.id);
        b.setAttribute('title', 'Show the passage that supports this');
        if (c.verdict && c.verdict !== 'supported') b.classList.add('v-' + c.verdict);
      });
      if (!linked || !first) return;
      var intro = document.createElement('p');
      intro.className = 'notes oa-claim-intro';
      intro.innerHTML = '<b>Sentence-level evidence.</b> Select any underlined sentence to see the exact passage that supports it. ' +
        esc(linked) + ' ' + (linked === 1 ? 'statement is' : 'statements are') + ' linked to their proof' +
        (partly ? ', and ' + esc(partly) + ' ' + (partly === 1 ? 'is' : 'are') + ' marked as only partly supported' : '') + '.';
      var head = first.previousElementSibling;
      first.parentNode.insertBefore(intro, head && head.tagName === 'H3' ? head : first);

      var st = bind(root);
      st.close(false);
      st.e = e; st.data = data; st.byId = byId;
    });
  }

  window.OAClaims = { enhance: enhance, load: load, plain: plain, passageURL: passageURL };
})();
