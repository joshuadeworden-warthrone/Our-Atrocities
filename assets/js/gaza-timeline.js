/* The map, charts and year slider on gaza-timeline.html. The words, tables and timeline are already in the page (scripts/build_timeline.py). */
(function () {
  'use strict';
  var D = JSON.parse(document.getElementById('gt-data').textContent), NS = 'http://www.w3.org/2000/svg';
  var $ = function (id) { return document.getElementById(id); };
  var fmt = function (n) { return Number(n).toLocaleString('en-US'); };
  var year = D.years[1], timer = null, picked = null, layers = { s: true, o: true, c: true };
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
  function svg(tag, at, parent, text) { var n = document.createElementNS(NS, tag); for (var k in at) n.setAttribute(k, at[k]); if (text != null) n.textContent = text; if (parent) parent.appendChild(n); return n; }
  function el(tag, cls, text, parent) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; if (parent) parent.appendChild(n); return n; }
  function longDate(iso) { return new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }); }

  /* ---------- Map ---------- */
  var map = $('gt-map'), xs = D.outline.map(function (p) { return p[0]; }), ys = D.outline.map(function (p) { return p[1]; });
  var x0 = Math.min.apply(0, xs) - .03, x1 = Math.max.apply(0, xs) + .03, y0 = Math.min.apply(0, ys) - .03, y1 = Math.max.apply(0, ys) + .03;
  var H = 1000, K = H / (y1 - y0), W = Math.round((x1 - x0) * K * Math.cos(31.95 * Math.PI / 180));
  function X(lng) { return +((lng - x0) / (x1 - x0) * W).toFixed(1); }
  function Y(lat) { return +((y1 - lat) * K).toFixed(1); }
  map.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  svg('path', { d: 'M' + D.outline.map(function (p) { return X(p[0]) + ' ' + Y(p[1]); }).join('L') + 'Z', class: 'm-land' }, map);
  var gs = svg('g', {}, map), go = svg('g', {}, map), gc = svg('g', {}, map), gt = svg('g', { class: 'm-cities' }, map), ring = svg('circle', { r: 17, class: 'm-ring', visibility: 'hidden' }, map);
  var dots = [];
  D.settlements.forEach(function (s) { if (s[1] && s[2] != null) dots.push({ t: 's', y: s[1], lat: s[2], lng: s[3], n: s[0], pop: s[4], node: svg('rect', { x: X(s[3]) - 5, y: Y(s[2]) - 5, width: 10, height: 10, class: 'm-s' }, gs) }); });
  D.outposts.forEach(function (o) { if (o[3] != null) { var x = X(o[4]), y = Y(o[3]); dots.push({ t: 'o', y: o[1], lat: o[3], lng: o[4], n: o[0], farm: o[2], node: svg('path', { d: 'M' + x + ' ' + (y - 7) + 'l6.5 11.5h-13z', class: 'm-o' }, go) }); } });
  D.communities.forEach(function (c, i) { dots.push({ t: 'c', y: +c.date.slice(0, 4), lat: c.lat, lng: c.lng, n: c.name, c: c, i: i, node: svg('circle', { cx: X(c.lng), cy: Y(c.lat), r: 8, class: 'm-c' + (c.k === 'P' ? ' is-part' : '') }, gc) }); });
  D.cities.forEach(function (c) { svg('circle', { cx: X(c[2]), cy: Y(c[1]), r: 3.5 }, gt); svg('text', { x: X(c[2]) + 9, y: Y(c[1]) + 7 }, gt, c[0]); });

  function card(d) {
    var box = $('gt-card'); picked = d; box.textContent = ''; box.hidden = !d;
    if (!d) { ring.setAttribute('visibility', 'hidden'); return; }
    ring.setAttribute('cx', X(d.lng)); ring.setAttribute('cy', Y(d.lat)); ring.setAttribute('visibility', 'visible');
    var close = el('button', 'gt-close', '×', box); close.type = 'button'; close.setAttribute('aria-label', 'Close'); close.addEventListener('click', function () { card(null); });
    var src = { c: 'btselem', s: 'cbs_list', o: 'peacenow_list' }[d.t], from = { c: 'B’Tselem’s list', s: 'Israel’s Central Bureau of Statistics', o: 'Peace Now’s list' }[d.t];
    el('small', 'gt-kind', d.t === 's' ? 'Israeli settlement' : d.t === 'o' ? (d.farm ? 'Israeli farm outpost' : 'Israeli outpost') : 'Displaced Palestinian community', box);
    el('h3', '', d.n, box);
    if (d.c) {
      var c = d.c, who = c.people == null ? '' : c.families + (c.families === 1 ? ' family, ' : ' families, ') + c.people + ' people' + (c.minors == null ? '' : c.minors === 0 ? ', no children listed' : ', ' + c.minors + ' of them children');
      el('p', '', (c.k === 'P' ? 'Some families were forced out by ' : 'The whole community was gone by ') + longDate(c.date) + '.', box);
      el('p', '', who ? who + '.' : 'B’Tselem’s map gives no number of people for this one.', box);
    } else el('p', '', (d.t === 's' ? 'Israel’s statistics bureau gives its founding year as ' : 'Peace Now lists it as set up in ') + d.y + '.', box);
    if (d.pop) el('p', '', fmt(d.pop) + ' people lived there at the end of 2023.', box);
    var p = el('p', 'gt-small', '', box), a = el('a', '', from, p); a.href = D.urls[src]; a.target = '_blank'; a.rel = 'noopener';
    p.appendChild(document.createTextNode(' · Last checked ' + D.checked[src]));
  }
  // The nearest visible mark within reach of the pointer, so small marks are easy to touch. The drawing can be narrower than
  // its box, so the pointer is placed through the drawing's own matrix, not the box.
  function nearest(ev) {
    var m = map.getScreenCTM(), k = 1 / m.a, px = (ev.clientX - m.e) * k, py = (ev.clientY - m.f) * k, best = null, far = Math.max(14, 20 * k);
    dots.forEach(function (d) { if (!layers[d.t] || d.y > year) return; var q = Math.hypot(X(d.lng) - px, Y(d.lat) - py) - (d.t === 'c' ? 2 : 0); if (q < far) { far = q; best = d; } });
    return best;
  }
  var tip = el('div', 'gt-tip', '', document.body); tip.hidden = true; tip.setAttribute('aria-hidden', 'true');
  function showTip(ev, text) { tip.textContent = text; tip.hidden = false; tip.style.left = Math.max(8, Math.min(ev.clientX + 14, innerWidth - tip.offsetWidth - 8)) + 'px'; tip.style.top = Math.max(8, ev.clientY - tip.offsetHeight - 12) + 'px'; }
  map.addEventListener('pointermove', function (ev) { if (ev.pointerType === 'touch') return; var d = nearest(ev); map.style.cursor = d ? 'pointer' : ''; if (d) showTip(ev, d.n + ' · ' + d.y); else tip.hidden = true; });
  map.addEventListener('pointerleave', function () { tip.hidden = true; });
  map.addEventListener('click', function (ev) { card(nearest(ev)); });
  document.querySelectorAll('[data-layer]').forEach(function (b) { b.addEventListener('click', function () { var k = b.getAttribute('data-layer'); layers[k] = !layers[k]; b.setAttribute('aria-pressed', layers[k]); if (picked && !layers[picked.t]) card(null); paint(); }); });

  /* ---------- Charts ---------- */
  var charts = [], FIRST = 2005, LAST = D.years[1], partial = String(D.partial_year.year), upTo = ' (to ' + D.partial_year.through + ')';
  function chart(id, series, max, step, label) {
    var box = $(id), legend = null;
    if (series.length > 1) { legend = el('div', 'gt-legend', '', box); series.forEach(function (s) { var l = el('span', '', '', legend); el('i', s.cls, '', l); l.appendChild(document.createTextNode(s.name)); }); }
    var s = svg('svg', { role: 'img', 'aria-label': label }, box), c = { box: box, s: s };
    c.draw = function () {
      s.textContent = '';
      var w = Math.max(300, box.clientWidth), h = w < 560 ? 250 : 300, L = 44, R = 8, T = 30, B = 28, n = LAST - FIRST + 1, slot = (w - L - R) / n;
      s.setAttribute('viewBox', '0 0 ' + w + ' ' + h); s.setAttribute('height', h);
      var yy = function (v) { return h - B - v / max * (h - T - B); };
      for (var v = 0; v <= max; v += step) { svg('line', { x1: L, x2: w - R, y1: yy(v), y2: yy(v), class: v ? 'c-grid' : 'c-base' }, s); svg('text', { x: L - 8, y: yy(v) + 4, class: 'c-axis', 'text-anchor': 'end' }, s, fmt(v)); }
      // October 7 falls a little over three quarters of the way through 2023.
      var ox = L + (2023 - FIRST + .77) * slot; svg('line', { x1: ox, x2: ox, y1: T - 12, y2: h - B, class: 'c-mark' }, s);
      svg('text', { x: ox - 6, y: T - 16, class: 'c-note', 'text-anchor': 'end' }, s, 'October 7, 2023');
      var every = w < 560 ? 5 : w < 900 ? 3 : 1;
      for (var y = FIRST; y <= LAST; y++) (function (y) {
        var x = L + (y - FIRST) * slot, on = y === year, bw = Math.min(26, slot - 2) / series.length - (series.length > 1 ? 1 : 0), g = svg('g', { class: 'c-year' + (on ? ' is-on' : ''), 'data-y': y }, s);
        svg('rect', { x: x, y: T - 16, width: slot, height: h - T - B + 16, class: 'c-hit' }, g);
        var x2 = x + slot / 2 - (bw * series.length + (series.length > 1 ? series.length - 1 : 0)) / 2;
        series.forEach(function (q, i) {
          var val = q.data[y]; if (val == null) return;
          var top = yy(val), bh = h - B - top, bx = x2 + i * (bw + 1), r = Math.min(4, bw / 2, bh);
          if (bh > 0) svg('path', { d: 'M' + bx + ' ' + (h - B) + 'v' + -(bh - r) + 'q0 ' + -r + ' ' + r + ' ' + -r + 'h' + (bw - 2 * r) + 'q' + r + ' 0 ' + r + ' ' + r + 'v' + (bh - r) + 'z', class: q.cls + (String(y) === partial ? ' is-partial' : '') }, g);
        });
        var toplbl = Math.max.apply(0, series.map(function (q) { return q.data[y] || 0; }));
        if ((on || (w >= 560 && series.length === 1 && y === LAST)) && series.some(function (q) { return q.data[y] != null; })) svg('text', { x: Math.min(w - 26, x + slot / 2), y: yy(toplbl) - 7, class: 'c-val', 'text-anchor': 'middle' }, g, series.map(function (q) { return q.data[y] == null ? '–' : fmt(q.data[y]); }).join(' / '));
        // Labels on a rhythm; the chosen year always shows, and pushes out a neighbor that would touch it.
        var rhythm = (y - FIRST) % every === 0, near = every > 1 && Math.abs(y - year) < (w < 560 ? 4 : 2);
        if (on || (rhythm && !near)) svg('text', { x: Math.max(L + 14, Math.min(w - 16, x + slot / 2)), y: h - 8, class: 'c-axis' + (on ? ' is-on' : ''), 'text-anchor': 'middle' }, g, y);
      })(y);
      var chosen = s.querySelector('.is-on'); if (chosen) s.appendChild(chosen); // its number sits above the bars beside it
    };
    function yOf(ev) { var g = ev.target.closest && ev.target.closest('[data-y]'); return g ? +g.getAttribute('data-y') : 0; }
    s.addEventListener('click', function (ev) { var y = yOf(ev); if (y) { stop(); set(y); } });
    s.addEventListener('pointermove', function (ev) {
      var y = yOf(ev); if (!y || ev.pointerType === 'touch') { tip.hidden = true; return; }
      showTip(ev, y + (String(y) === partial ? upTo : '') + ': ' + series.map(function (q) { return q.data[y] == null ? 'no UN count' : fmt(q.data[y]) + ' ' + q.unit; }).join('; ') + (y === 2023 && series.length === 1 ? ' (' + D.attacks_2023[0] + ' before October 7, ' + D.attacks_2023[1] + ' from then on)' : ''));
    });
    s.addEventListener('pointerleave', function () { tip.hidden = true; });
    charts.push(c);
  }
  chart('gt-attacks', [{ name: 'Settler attacks', unit: 'attacks', cls: 'c-attacks', data: D.attacks }], 2500, 500, 'Settler attacks rose from 117 in 2006 to 1,836 in 2025 and 2,321 by October 31, 2026. All values are in the table below.');
  chart('gt-killed', [{ name: 'Palestinians killed by Israeli forces or settlers', unit: 'Palestinians', cls: 'c-pal', data: D.killed_palestinians }, { name: 'Israelis killed by Palestinians', unit: 'Israelis', cls: 'c-isr', data: D.killed_israelis }], 600, 200, 'People killed in the West Bank by year. All values are in the table below.');

  /* ---------- The chosen year ---------- */
  function stat(dl, value, name, note, src) {
    var d = el('div', '', '', dl); el('dt', '', name, d); el('dd', '', value, d);
    el('small', '', (note ? note + ' ' : '') + 'Last checked ' + D.checked[src] + '.', d);
  }
  function stats() {
    var dl = $('gt-stats'), by = function (list) { return list.filter(function (x) { return x[1] && x[1] <= year; }).length; };
    dl.textContent = '';
    stat(dl, fmt(by(D.settlements)), 'Settlements', 'On Israel’s official list for 2023, founded by ' + year + (year > 2023 ? '. Newer ones are missing.' : '.'), 'cbs_list');
    stat(dl, fmt(by(D.outposts)), 'Outposts', 'On Peace Now’s list, set up by ' + year + '.', 'peacenow_list');
    var py = Object.keys(D.settler_population).map(Number).filter(function (y) { return y <= year; }).pop();
    stat(dl, py ? fmt(D.settler_population[py]) : 'No count', 'Settlers', py ? 'Israeli government count for ' + py + ', without East Jerusalem.' : 'The first count is for 1972.', 'cbs_pop');
    var gone = D.communities.filter(function (c) { return c.k !== 'P' && +c.date.slice(0, 4) <= year; });
    stat(dl, year < 2018 ? 'No count' : fmt(gone.length), 'Palestinian communities emptied', year < 2018 ? 'The map’s first dated one is in 2018.' : 'In B’Tselem’s records, by the end of ' + (year === 2026 ? 'November 2026' : year) + '.', 'btselem');
    var a = D.attacks[year]; stat(dl, a == null ? 'No count' : fmt(a), 'Settler attacks that year', a == null ? 'The UN count starts in 2006.' : 'Counted by the UN' + (String(year) === partial ? ', to ' + D.partial_year.through : '') + '.', 'ocha');
    var p = D.displaced_by_settlers[year]; if (p) stat(dl, fmt(p), 'People displaced that year by settler violence and access limits', 'Counted by the UN' + (String(year) === partial ? ', to ' + D.partial_year.through : '') + '.', 'ocha');
  }
  function events() {
    var box = $('gt-year-events'), all = [].slice.call(document.querySelectorAll('#gt-line li')); box.textContent = '';
    var list = all.filter(function (li) { return +li.getAttribute('data-year') === year; }), head = 'What happened in ' + year;
    all.forEach(function (li) { li.classList.toggle('is-year', +li.getAttribute('data-year') === year); });
    if (!list.length) { var before = all.filter(function (li) { return +li.getAttribute('data-year') < year; }).sort(function (a, b) { return b.getAttribute('data-year') - a.getAttribute('data-year'); }); list = before.slice(0, 1); head = 'Nothing on the timeline for ' + year + '. The last event before it'; }
    el('h3', '', head, box); var ul = el('ul', '', '', box);
    list.forEach(function (li) { var it = el('li', '', '', ul), b = el('button', '', li.querySelector('h4').textContent, it); b.type = 'button'; b.addEventListener('click', function () { filter(''); li.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' }); }); var p = li.querySelector('p').cloneNode(true); p.querySelectorAll('.gt-ref').forEach(function (a) { a.remove(); }); el('p', '', p.textContent.replace(/\s+([.,])/g, '$1'), it); });
  }
  function paint() {
    dots.forEach(function (d) { d.node.setAttribute('visibility', layers[d.t] && d.y <= year ? 'visible' : 'hidden'); d.node.classList.toggle('is-new', d.y === year); });
    if (picked && picked.y > year) card(null);
  }
  function set(y, quiet) {
    year = Math.max(D.years[0], Math.min(D.years[1], y)); $('gt-year').value = year; $('gt-year-out').textContent = year;
    paint(); stats(); events(); charts.forEach(function (c) { c.draw(); });
    if (!quiet) try { history.replaceState(history.state, '', location.pathname + '#year=' + year); } catch (e) {}
  }
  function stop() { if (timer) clearInterval(timer); timer = null; $('gt-play').textContent = 'Play'; $('gt-play').setAttribute('aria-pressed', 'false'); }
  $('gt-year').addEventListener('input', function () { stop(); set(+this.value); });
  $('gt-play').addEventListener('click', function () {
    if (timer) { stop(); return; }
    if (year >= D.years[1]) set(D.years[0]);
    this.textContent = 'Pause'; this.setAttribute('aria-pressed', 'true');
    timer = setInterval(function () { set(year + 1, true); if (year >= D.years[1]) { stop(); set(year); } }, 420);
  });
  // Scroll to the map itself: the slider sticks to the top, so it always counts as in view.
  function toMap() { document.querySelector('.gt-mapbox').scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' }); }
  document.querySelectorAll('#gt-line [data-year] button').forEach(function (b) { b.addEventListener('click', function () { stop(); set(+b.getAttribute('data-year')); toMap(); }); });
  document.querySelectorAll('[data-show]').forEach(function (b) { b.addEventListener('click', function () {
    stop(); var d = dots.filter(function (x) { return x.i === +b.getAttribute('data-show'); })[0];
    if (!layers.c) document.querySelector('[data-layer=c]').click(); if (d.y > year) set(d.y); card(d); toMap(); $('gt-card').focus({ preventScroll: true });
  }); });
  function filter(id) {
    document.querySelectorAll('[data-record]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-record') === id); });
    document.querySelectorAll('#gt-line li').forEach(function (li) { li.hidden = !!id && li.getAttribute('data-records').split(' ').indexOf(id) === -1; });
    document.querySelectorAll('.gt-chapter').forEach(function (s) { s.hidden = !s.querySelector('li:not([hidden])'); });
  }
  document.querySelectorAll('[data-record]').forEach(function (b) { b.addEventListener('click', function () { filter(b.getAttribute('data-record')); }); });
  function fromHash() { var m = /year=(\d{4})/.exec(location.hash); return m ? +m[1] : D.years[1]; }
  window.addEventListener('hashchange', function () { set(fromHash(), true); });
  var wide = 0; window.addEventListener('resize', function () { if (wide !== innerWidth) { wide = innerWidth; charts.forEach(function (c) { c.draw(); }); } });
  set(fromHash(), true);
})();
