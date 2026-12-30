/* The small web on each event page: its nearest documented links, from data/web-near.json (built by scripts/build_web.py). */
(function () {
  'use strict';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var SPOTS = { 1: [[78, 50]], 2: [[17, 50], [83, 50]], 3: [[17, 28], [83, 28], [50, 79]], 4: [[17, 24], [83, 24], [17, 78], [83, 78]], 5: [[17, 24], [83, 24], [17, 78], [83, 78], [50, 80]], 6: [[17, 24], [83, 24], [17, 78], [83, 78], [50, 80], [50, 13]] };
  var wait;
  function load() { return wait || (wait = fetch('data/web-near.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(function (e) { wait = null; throw e; })); }
  function node(id, name, kind, at, mean) {
    return '<a class="oa-mini-node" style="left:' + at[0] + '%;top:' + at[1] + '%;--k:' + window.OAWebKinds.colours[kind] + '" href="web.html#node=' + encodeURIComponent(id) + '"><i>' + window.OAWebKinds.glyph(kind) + '</i><b>' + esc(name) + '</b>' + (mean ? '<small>' + window.OAWebKinds.means[mean][0] + '</small>' : '') + '</a>';
  }
  function fill(box, data) {
    var id = box.dataset.miniWeb, here = data.near[id]; if (!here) { box.hidden = true; return; }
    var spots = SPOTS[here.p.length] || [], h = '<h3>How this connects</h3>';
    if (here.w) h += '<p class="oa-mini-guides">' + here.w.map(function (w) { return '<a class="btn" href="web.html#web=' + w + '">Open the web: ' + esc(data.webs[w]) + '</a>'; }).join('') + '</p>';
    if (here.p.length) {
      h += '<div class="oa-mini-stage"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' + here.p.map(function (p, i) { var s = spots[i][1] < 20 ? [50, 26] : spots[i]; return '<path d="M50 50Q' + (50 + (s[0] - 50) * .35) + ' ' + s[1] + ' ' + s[0] + ' ' + s[1] + '" stroke="' + window.OAWebKinds.colours[p[2]] + '"' + (p[3] ? ' stroke-dasharray="4 4"' : '') + '/>'; }).join('') + '</svg><span class="oa-mini-hub">This event</span>' + here.p.map(function (p, i) { return node(p[0], p[1], p[2], spots[i], p[4]); }).join('') + '</div>' +
        '<p class="notes">' + (here.p.some(function (p) { return p[3]; }) ? 'Dashed threads come from records still under review. ' : '') + 'The word under each name says what the connection means. It is not proof of guilt, cooperation or cause. <a href="web.html#node=' + encodeURIComponent(id) + '">' + (here.n > here.p.length ? 'See all ' + here.n + ' connections and their evidence' : 'See the evidence for each connection') + '</a></p>';
    }
    box.innerHTML = h;
  }
  function draw(root) {
    var box = root.querySelector('[data-mini-web]'); if (!box) return;
    load().then(function (data) { if (box.isConnected) fill(box, data); }).catch(function (e) { console.warn('Event web unavailable', e); });
  }
  window.OAEventWeb = { draw: draw };
  draw(document);   // a story that opened before this file arrived
})();
