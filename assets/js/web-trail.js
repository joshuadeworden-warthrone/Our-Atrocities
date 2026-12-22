/* The money page inside every topic web: "Trace a dollar" (money moving from payer to middleman to result),
   which ends on "Who benefited, who paid". A web with no payment records shows only the second part. topic-webs.js hands over its tools through OAWebTrail.start(kit). */
(function () {
  'use strict';
  var kit, esc, page, NS = 'http://www.w3.org/2000/svg';
  var ROLES = { payer: 'Who pays', middle: 'In between', result: 'The result' };
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)'), small = window.matchMedia('(max-width: 760px)');
  var flow, web, at, timer, frame, playing, pouring, watcher, onward; // the open trail and the step it is on

  function halt() { clearTimeout(timer); cancelAnimationFrame(frame); playing = pouring = false; var c = page && page.querySelector('.tr-coins'); if (c) c.textContent = ''; }
  function close() { if (!page) return; halt(); if (watcher) { watcher.disconnect(); watcher = null; } flow = null; page.hidden = true; page.innerHTML = ''; }

  /* ---------- trace a dollar ---------- */
  function trail(w, id, telling) { // telling: the story plays on through the money and ends on who paid
    close(); web = w; flow = w.flows.filter(function (f) { return f.id === id; })[0] || w.flows[0]; at = 0; page.hidden = false;
    page.innerHTML = '<div class="tr-head"><h2>' + esc(flow.title) + '</h2>' + (w.flows.length > 1 ? '<nav class="tr-pick" aria-label="Choose a money trail">' + w.flows.map(function (f) { return '<a href="#web=' + w.id + '&amp;trail=' + f.id + '"' + (f === flow ? ' aria-current="true"' : '') + '>' + esc(f.title) + '</a>'; }).join('') + '</nav>' : '') + '</div>' +
      '<div class="tr-stage"><svg aria-hidden="true"><g class="tr-pipes"></g><g class="tr-coins"></g></svg><ol>' + flow.steps.map(function (s, i) {
        return '<li class="is-' + s.role + '"><button type="button" data-trail-step="' + i + '"><span class="tr-role">' + ROLES[s.role] + '</span><span class="tr-medal">' + kit.glyph(s.kind) + '</span><b>' + esc(s.name) + '</b>' + (s.amount ? '<strong>' + esc(s.amount) + '</strong>' : '') + '</button></li>'; }).join('') + '</ol></div>' +
      '<div class="tr-bar"><button type="button" class="btn" data-trail-move="-1">Back</button><button type="button" class="btn primary" id="tr-play">Play</button><button type="button" class="btn" data-trail-move="1">Next</button><span id="tr-count"></span></div>' +
      '<div class="tr-seat"><div class="tr-caption" id="tr-caption" aria-live="polite"></div></div>' +
      '<p class="tr-note">The trail shows where records or reporting say the money went. It does not show that everyone along it knew how it would end.</p>' + charts(w) + sides(w);
    show(0); pipes(); threads(); onward = !!telling; if (telling) { window.scrollTo(0, 0); play(); document.getElementById('tr-play').focus({ preventScroll: true }); }
    if (window.ResizeObserver) { watcher = new ResizeObserver(function () { pipes(); threads(); }); watcher.observe(page.querySelector('.tr-stage')); watcher.observe(page.querySelector('.lg')); }
  }
  function pipes() { // the pipe between each pair of points, drawn through the middle of their icons
    if (!flow) return;
    seat(); var svg = page.querySelector('.tr-stage svg'), box = svg.getBoundingClientRect(), g = svg.querySelector('.tr-pipes'), spots = []; if (!box.width) return;
    svg.setAttribute('viewBox', '0 0 ' + box.width + ' ' + box.height); g.textContent = '';
    page.querySelectorAll('.tr-medal').forEach(function (m) { var r = m.getBoundingClientRect(); spots.push([r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top]); });
    spots.slice(1).forEach(function (b, i) {
      var a = spots[i], down = Math.abs(b[1] - a[1]) > Math.abs(b[0] - a[0]), h = (b[0] - a[0]) / 2, p = document.createElementNS(NS, 'path');
      p.setAttribute('d', down ? 'M' + a + 'L' + b : 'M' + a + 'C' + (a[0] + h) + ' ' + a[1] + ' ' + (b[0] - h) + ' ' + b[1] + ' ' + b[0] + ' ' + b[1]); g.appendChild(p);
    });
    mark();
  }
  function mark() {
    page.querySelectorAll('.tr-stage>ol>li').forEach(function (li, i) { li.classList.toggle('is-past', i < at); li.classList.toggle('is-now', i === at); li.firstChild.setAttribute('aria-current', i === at ? 'step' : 'false'); });
    page.querySelectorAll('.tr-pipes path').forEach(function (p, i) { p.classList.toggle('is-full', i < at); });
  }
  function seat() { // on a phone the text sits under its own step, so it is in view while the money moves
    var c = document.getElementById('tr-caption'), li = page.querySelectorAll('.tr-stage>ol>li')[at], home = small.matches ? li : page.querySelector('.tr-seat'); if (c.parentNode !== home) { home.appendChild(c); return true; }
  }
  function show(i) {
    at = i; seat(); mark(); var s = flow.steps[i], last = i === flow.steps.length - 1;
    document.getElementById('tr-caption').innerHTML = '<p class="tw-kind">' + ROLES[s.role] + '</p><h3>' + esc(s.name) + (s.amount ? ' <strong>' + esc(s.amount) + '</strong>' : '') + '</h3><p class="tr-says">' + esc(s.says) + '</p>' + kit.proofLine(s.proof) + '<details><summary>Read the evidence</summary>' + kit.evidence(s.ev) + '</details>' + (s.point ? '<a class="tr-back" href="#web=' + web.id + '&amp;point=' + encodeURIComponent(s.point) + '">See this point in the web</a>' : '') + (last ? '<button type="button" class="btn primary tr-on" data-trail-end>See who benefited, and who paid</button>' : '');
    document.getElementById('tr-count').textContent = 'Step ' + (i + 1) + ' of ' + flow.steps.length;
    page.querySelector('[data-trail-move="-1"]').disabled = i === 0; page.querySelector('[data-trail-move="1"]').disabled = last;
    label(); if (small.matches) { pipes(); if (i) page.querySelectorAll('.tr-stage>ol>li')[i].scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' }); }
  }
  function label() { document.getElementById('tr-play').textContent = playing ? 'Pause' : at === flow.steps.length - 1 ? 'Play again' : 'Play'; }
  function pour(i, done) { // coins run along the pipe from point i to the next one
    var pipe = page.querySelectorAll('.tr-pipes path')[i], layer = page.querySelector('.tr-coins'), COINS = 9, RUN = 1000, GAP = 95; layer.textContent = '';
    if (calm.matches || !pipe) { done(); return; }
    var length = pipe.getTotalLength(), start = null, coins = [];
    for (var n = 0; n < COINS; n++) { var c = document.createElementNS(NS, 'g'); c.innerHTML = '<circle r="10"/><text y="4.5">' + esc(flow.coin) + '</text>'; c.style.opacity = 0; layer.appendChild(c); coins.push(c); }
    (function step(now) {
      start = start || now; var all = true;
      coins.forEach(function (c, n) {
        var t = (now - start - n * GAP) / RUN; if (t < 1) all = false; if (t <= 0 || t >= 1) { c.style.opacity = 0; return; }
        var e = t * t * (3 - 2 * t), p = pipe.getPointAtLength(e * length), q = pipe.getPointAtLength(Math.min(length, e * length + 1)), a = Math.atan2(q.y - p.y, q.x - p.x), sway = Math.sin(t * 9 + n * 2.1) * 6 * Math.sin(t * Math.PI);
        c.style.opacity = Math.min(1, Math.sin(t * Math.PI) * 3); c.setAttribute('transform', 'translate(' + (p.x - Math.sin(a) * sway).toFixed(1) + ' ' + (p.y + Math.cos(a) * sway).toFixed(1) + ')');
      });
      if (all) { layer.textContent = ''; done(); } else frame = requestAnimationFrame(step);
    })(performance.now());
  }
  function next() { if (!playing) return; if (at === flow.steps.length - 1) { halt(); label(); if (onward) toEnd(true); return; } pour(at, function () { if (!playing) return; show(at + 1); rest(); }); }
  function rest() { timer = setTimeout(next, 1500 + flow.steps[at].says.length * 42); } // long enough to read the caption
  function play() { if (playing) { halt(); label(); return; } if (at === flow.steps.length - 1) show(0); playing = true; label(); rest(); }
  function move(i) { var skip = pouring; halt(); if (i === at + 1 && !skip) { pouring = true; pour(at, function () { pouring = false; show(i); }); } else show(i); label(); }

  /* ---------- who benefited, who paid ---------- */
  var AFTER = { tried: 'Put on trial', convicted: 'Convicted', fined: 'Paid a penalty', settled: 'Paid a settlement', repaid: 'Paid compensation', ordered: 'Ordered to stop', finding: 'Officially found', regret: 'Regret, no apology', pardoned: 'Pardoned', undone: 'Freed on appeal', nothing: 'Nobody punished', free: 'Nobody jailed', undecided: 'Not decided yet', unknown: 'Unknown' }; // the list is checked in scripts/build_web.py
  function proof(r) { return '<details><summary>' + { record: 'Official record', reported: 'Reported', alleged: 'Alleged, not decided' }[r.proof] + ': read the evidence</summary>' + kit.evidence(r.ev) + '</details>' + (r.point ? '<a class="tr-back" href="#web=' + web.id + '&amp;point=' + encodeURIComponent(r.point) + '">See it in the web</a>' : ''); }
  function rows(list) { return list.map(function (r) { return '<li>' + (r.figure ? '<strong>' + esc(r.figure) + '</strong>' : '') + '<b>' + esc(r.name) + '</b><p>' + esc(r.says) + '</p>' + proof(r) + '</li>'; }).join(''); }
  function charts(w) { // the sums side by side; each bar opens its own evidence
    return (w.charts || []).length ? '<section class="mc-all" aria-label="The money in charts">' + w.charts.map(function (c) {
      var top = Math.max.apply(null, c.rows.map(function (r) { return r.usd; }));
      return '<section class="mc" aria-labelledby="mc-' + c.id + '"><h3 id="mc-' + c.id + '">' + esc(c.title) + '</h3><p>' + esc(c.says) + '</p><ul>' + c.rows.map(function (r) {
        return '<li><details><summary><span class="mc-name">' + esc(r.name) + (r.note ? '<small>' + esc(r.note) + '</small>' : '') + '</span><span class="mc-bar" aria-hidden="true"><i style="width:' + Math.max(.6, r.usd / top * 100).toFixed(1) + '%"></i></span><b>' + esc(r.figure) + '</b></summary><div class="mc-ev">' + kit.proofLine(r.proof) + kit.evidence(r.ev) + (r.point ? '<a class="tr-back" href="#web=' + web.id + '&amp;point=' + encodeURIComponent(r.point) + '">See it in the web</a>' : '') + '</div></details></li>'; }).join('') + '</ul></section>'; }).join('') + '</section>' : '';
  }
  function sides(w) { // the same layout every time: one number, money on the left, people on the right, then what happened afterward
    var l = w.ledger, top = l[l.headline[0]][l.headline[1]];
    function rest(side) { return l[side].length > 1 ? l[side].filter(function (r) { return r !== top; }) : l[side]; }
    return '<section class="lg-end" id="lg-end" tabindex="-1" aria-labelledby="lg-title"><h2 id="lg-title">Who benefited, who paid</h2>' +
      '<div class="lg-top is-' + l.headline[0] + '"><strong>' + esc(top.figure) + '</strong><div><b>' + esc(top.name) + '</b><p>' + esc(top.says) + '</p>' + proof(top) + '</div></div>' +
      '<div class="lg"><svg aria-hidden="true"></svg><section class="lg-side is-gained"><h3>Who benefited</h3><ul>' + rows(rest('gained')) + '</ul></section><div class="lg-hub"><b>' + esc(w.title) + '</b><span>' + esc(w.when) + '</span></div><section class="lg-side is-paid"><h3>Who paid</h3><ul>' + rows(rest('paid')) + '</ul></section></div>' +
      '<section class="lg-after"><h3>What happened afterward</h3>' + (l.after.length ? '<ul>' + l.after.map(function (r) { return '<li class="is-' + r.is + '"><span class="lg-is">' + AFTER[r.is] + '</span><div><b>' + esc(r.name) + '</b><p>' + esc(r.says) + '</p>' + proof(r) + '</div></li>'; }).join('') + '</ul>' : '<ul><li class="is-unknown"><span class="lg-is">Unknown</span><div><p>The records used in this web do not say whether anyone was punished, or whether anyone was paid back.</p></div></li></ul>') + '</section>' +
      '<p class="tr-note">' + (l.note ? esc(l.note) + ' ' : '') + 'These lists are short on purpose, and none is complete. Someone on the left did not always cause the harm on the right.</p></section>';
  }
  function toEnd(smooth) { var end = document.getElementById('lg-end'); end.focus({ preventScroll: true }); end.scrollIntoView({ block: 'start', behavior: smooth && !calm.matches ? 'smooth' : 'instant' }); }
  function ledger(w, telling) { // on a web with money trails this is the lower half of the same page
    if (w.flows.length) { trail(w, w.flows[0].id); toEnd(); return; }
    close(); web = w; page.hidden = false; page.innerHTML = charts(w) + sides(w);
    threads(); if (telling) toEnd(true); if (window.ResizeObserver) { watcher = new ResizeObserver(threads); watcher.observe(page.querySelector('.lg')); }
  }
  function threads() { // from the web in the middle to every row
    var box = page.querySelector('.lg'); if (!box) return; var svg = box.querySelector('svg'), o = box.getBoundingClientRect(), h = box.querySelector('.lg-hub').getBoundingClientRect(), d = ''; if (!o.width) return;
    svg.setAttribute('viewBox', '0 0 ' + o.width + ' ' + o.height);
    box.querySelectorAll('.lg-side>ul>li').forEach(function (li) {
      var r = li.getBoundingClientRect(), left = li.closest('.is-gained'), x1 = (left ? h.left : h.right) - o.left, y1 = h.top + h.height / 2 - o.top, x2 = (left ? r.right + 10 : r.left - 10) - o.left, y2 = r.top + 24 - o.top, m = (x2 - x1) * .55;
      d += '<path class="' + (left ? 'is-gained' : 'is-paid') + '" d="M' + x1 + ' ' + y1 + 'C' + (x1 + m) + ' ' + y1 + ' ' + (x2 - m) + ' ' + y2 + ' ' + x2 + ' ' + y2 + '"/><circle class="' + (left ? 'is-gained' : 'is-paid') + '" cx="' + x2 + '" cy="' + y2 + '" r="4.5"/>';
    });
    svg.innerHTML = d;
  }

  function start(k) {
    kit = k; esc = k.esc; page = document.getElementById('tw-page');
    page.addEventListener('click', function (e) {
      if (e.target.closest('[data-trail-end]')) { halt(); label(); toEnd(true); return; }
      var b = e.target.closest('#tr-play,[data-trail-move],[data-trail-step]'); if (!b || !flow) return;
      if (b.id === 'tr-play') play(); else if (b.dataset.trailMove) move(at + +b.dataset.trailMove); else move(+b.dataset.trailStep);
    });
    page.addEventListener('toggle', function () { threads(); }, true);
  }
  window.OAWebTrail = { start: start, trail: trail, ledger: ledger, close: close };
})();
