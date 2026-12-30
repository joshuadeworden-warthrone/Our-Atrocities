/* Topic webs: the gallery and the guided webs on web.html. Draws data/topics.json, built by scripts/build_web.py.
   Every point and every thread carries quoted evidence, checked by that script. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var safeUrl = function (u) { return /^https?:\/\//i.test(u || '') ? u : ''; };
  var NS = 'http://www.w3.org/2000/svg';
  var GOLD = '#d1ae75';
  var KINDS = window.OAWebKinds.names, COLOURS = window.OAWebKinds.colours;
  var glyph = window.OAWebKinds.glyph;
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)'), narrow = window.matchMedia('(max-width: 1024px)');
  var PROOF = { record: ['Official record', 'A ruling, an official finding or an original document'], reported: ['Reported', 'Reporting, history writing or testimony'], alleged: ['Alleged', 'An accusation that has not been decided'] };
  var SIDES = { finding: 'Official finding', ruling: 'Court ruling', denial: 'Denial', response: 'Their answer' };
  var gallery = $('tw-gallery'), view = $('tw-view'), stage = $('tw-stage'), panel = $('tw-panel'), archive = $('web-archive');
  var MEANS = window.OAWebKinds.means, onMeans = {}, data, webs = {}, web = null, side = null, order = [], picked = null, trace = null, layer = null, off = {}, found = false, grown = null, places = {}, lines = [], size = [0, 0];

  /* ---------- one shape for topic webs and for the chain of wars ---------- */
  function prepare(raw) {
    raw.webs.forEach(function (w) {
      w.points = {}; w.strands.forEach(function (s) { s.points.forEach(function (p) { p.strand = s; w.points[p.id] = p; }); });
      webs[w.id] = w;
    });
    var c = raw.chain;
    c.chain = true; c.ties = c.threads; c.points = {};
    c.strands = [{ name: 'In order of time', points: c.stops.map(function (s) { var p = { id: s.id, name: s.name, when: s.when, kind: 'event', year: s.year, web: s.web, open: s.open, ev: [], hinge: !s.web, war: /[Ww]ar/.test(s.name) }; return p; }) }];
    c.strands[0].points.forEach(function (p) { p.strand = c.strands[0]; c.points[p.id] = p; });
    webs[c.id] = c;
    raw.changes.forEach(function (x) { webs[x.web].points[x.point].changed = x; });
    OAWebMore.start({ esc: esc, data: raw, webs: webs, radial: radial, winding: winding, bow: bow, girth: girth, glyph: glyph, evidence: evidence, documents: documents, proof: PROOF });
    OAWebTrail.start({ esc: esc, glyph: glyph, evidence: evidence, proofLine: proofLine }); OAWebCase.start({ esc: esc, evidence: evidence, proofLine: proofLine });
    var all = OAWebMore.index(); all.points = {}; all.strands.forEach(function (s) { s.points.forEach(function (p) { p.strand = s; all.points[p.id] = p; }); }); webs[all.id] = all;
  }
  function day(d) { var m = 'January February March April May June July August September October November December'.split(' ')[+d.slice(5, 7) - 1]; return m + (d.length > 7 ? ' ' + +d.slice(8) + ',' : '') + ' ' + d.slice(0, 4); }
  function fresh(p) { return p.changed && Date.now() - new Date(p.changed.date + (p.changed.date.length > 7 ? '' : '-15')) < 183 * 864e5; } // "New" for about six months
  function tiesOf(id) { return web.ties.filter(function (t) { return t.a === id || t.b === id; }); }

  /* ---------- layout ---------- */
  function spread(boxes, W, H, fixed) { // push overlapping labels apart, keeping each near its own place
    for (var step = 0; step < 420; step++) {
      var moved = false;
      for (var i = 0; i < boxes.length; i++) {
        var a = boxes[i];
        for (var j = i + 1; j < boxes.length + fixed.length; j++) {
          var b = j < boxes.length ? boxes[j] : fixed[j - boxes.length], held = j >= boxes.length;
          var ox = (a.w + b.w) / 2 + 10 - Math.abs(a.x - b.x), oy = (a.h + b.h) / 2 + 8 - Math.abs(a.y - b.y);
          if (ox <= 0 || oy <= 0) continue;
          moved = true; var part = held ? 1 : .5;
          if (ox < oy) { var dx = (a.x < b.x ? -ox : ox) * part * .6; a.x += dx; if (!held) b.x -= dx; } else { var dy = (a.y < b.y ? -oy : oy) * part * .6; a.y += dy; if (!held) b.y -= dy; }
        }
      }
      boxes.forEach(function (a) { if (step < 200) { a.x += (a.hx - a.x) * .03; a.y += (a.hy - a.y) * .03; } a.x = Math.max(a.w / 2 + 6, Math.min(W - a.w / 2 - 6, a.x)); a.y = Math.max(a.h / 2 + 8, Math.min(H - a.h / 2 - 8, a.y)); });
      if (!moved && step > 40) break;
    }
  }
  function overlap(boxes, held) { var sum = 0, all = boxes.concat(held); boxes.forEach(function (a, i) { all.slice(i + 1).forEach(function (b) { var x = (a.w + b.w) / 2 - Math.abs(a.x - b.x), y = (a.h + b.h) / 2 - Math.abs(a.y - b.y); if (x > 1 && y > 1) sum += x * y; }); }); return sum; }
  function radial(w, W, H, measure) { // a few starting arrangements; the first with no labels touching wins
    var best = null;
    for (var turn = 0; turn < 90; turn++) { var plan = arrange(w, W, H, measure, turn); if (!best || plan.clash < best.clash) best = plan; if (!best.clash) break; }
    return best;
  }
  function arrange(w, W, H, measure, turn) {
    var total = 0, at = -Math.PI / 2, out = { hub: [W / 2, H / 2], points: {}, spokes: [] }, boxes = [];
    w.strands.forEach(function (s) { total += s.points.length + 1.1; });
    at -= (w.strands[0].points.length + 1.1) / total * Math.PI;
    var rx = W / 2, ry = H / 2;
    w.strands.forEach(function (s) {
      var arc = (s.points.length + 1.1) / total * 2 * Math.PI, mid = at + arc / 2, n = s.points.length;
      out.spokes.push({ a: mid, from: at, to: at + arc, x: W / 2 + Math.cos(mid) * rx * .38, y: H / 2 + Math.sin(mid) * ry * .37 });
      s.points.forEach(function (p, i) {
        var a = at + arc * (i + .75) / (n + .5) + Math.sin(i * 7 + turn * 13) * .012 * turn, r = (i + turn) % 2 ? .64 - (turn >> 1) % 3 * .05 : .88 + (turn >> 2) % 4 * .03, m = measure(p);
        var x = W / 2 + Math.cos(a) * rx * r, y = H / 2 + Math.sin(a) * ry * r;
        boxes.push({ id: p.id, x: x, y: y, hx: x, hy: y, w: m[0], h: m[1] });
      });
      at += arc;
    });
    var held = [{ x: W / 2, y: H / 2, w: Math.min(250, W * .25), h: 130 }].concat(out.spokes.map(function (s) { return { x: s.x, y: s.y, w: 122, h: 24 }; }));
    spread(boxes, W, H, held); out.clash = overlap(boxes, held);
    boxes.forEach(function (b) { out.points[b.id] = [b.x, b.y - b.h / 2 + 27]; });
    return out;
  }
  function winding(w, W, H) { // the wars in time order, along a path that turns at each side
    var list = w.strands[0].points, cols = W > 980 ? 5 : W > 760 || W < 500 ? 4 : 3, rows = Math.ceil(list.length / cols), out = { points: {}, path: [] };
    list.forEach(function (p, i) {
      var r = Math.floor(i / cols), c = i % cols, k = r % 2 ? cols - 1 - c : c, inRow = Math.min(cols, list.length - r * cols);
      var x = W * (k + .5) / cols + (r % 2 ? -1 : 1) * W * .012, y = H * (r + .5) / rows - 20 + (c % 2 ? H * .032 : -H * .032) * (inRow > 1 ? 1 : 0);
      if (H > 400) y = Math.max(40, y); out.points[p.id] = [x, y]; out.path.push([x, y]);
    });
    return out;
  }

  /* ---------- drawing ---------- */
  function el(name, attrs, parent) { var n = document.createElementNS(NS, name); Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); }); if (parent) parent.appendChild(n); return n; }
  function silk(svg, plan, W, H) { // decoration only: the rings of a spider's web
    var g = el('g', { 'class': 'tw-silk' }, svg), rays = [], n = plan.spokes.length * 3;
    for (var i = 0; i < n; i++) { var s = plan.spokes[Math.floor(i / 3)]; rays.push(s.from + (s.to - s.from) * (i % 3 + .5) / 3); }
    var cx = W / 2, cy = H / 2, pos = function (a, r) { return [cx + Math.cos(a) * W * .54 * r, cy + Math.sin(a) * H * .56 * r]; };
    rays.forEach(function (a) { var p = pos(a, 1.06); el('path', { d: 'M' + cx + ' ' + cy + 'L' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) }, g); });
    [.2, .32, .44, .57, .7, .83, .96].forEach(function (r) {
      var d = '';
      rays.forEach(function (a, i) { var p = pos(a, r), next = rays[(i + 1) % n] + (i === n - 1 ? 2 * Math.PI : 0), q = pos(next, r), m = pos((a + next) / 2, r * .87); d += (i ? '' : 'M' + p[0].toFixed(1) + ' ' + p[1].toFixed(1)) + 'Q' + m[0].toFixed(1) + ' ' + m[1].toFixed(1) + ' ' + q[0].toFixed(1) + ' ' + q[1].toFixed(1); });
      el('path', { d: d }, g);
    });
  }
  function bow(a, b, bend) { var mx = (a[0] + b[0]) / 2 - (b[1] - a[1]) * bend, my = (a[1] + b[1]) / 2 + (b[0] - a[0]) * bend; return { d: 'M' + a[0].toFixed(1) + ' ' + a[1].toFixed(1) + 'Q' + mx.toFixed(1) + ' ' + my.toFixed(1) + ' ' + b[0].toFixed(1) + ' ' + b[1].toFixed(1), at: function (t) { var u = 1 - t; return [u * u * a[0] + 2 * u * t * mx + t * t * b[0], u * u * a[1] + 2 * u * t * my + t * t * b[1]]; } }; }
  function thread(svg, cls, d, colour, keys, delay, proof) { // solid lines draw themselves in; dashed and dotted ones fade in, because a dash pattern cannot do both
    var a = { 'class': cls + (proof && proof !== 'record' ? ' is-' + proof : ''), d: d, style: '--c:' + colour + ';--d:' + delay + 'ms' }; if (!proof || proof === 'record') a.pathLength = 1;
    var p = el('path', a, svg); lines.push({ node: p, keys: keys, proof: proof }); return p;
  }
  function touch(svg, d, what, id) { var p = el('path', { 'class': 'tw-touch', d: d }, svg); p.dataset[what] = id; } // a wide unseen line, so the thread itself can be clicked
  function girth(p) { return p.usd ? 2 + 2.1 * Math.log(Math.max(1, p.usd)) / Math.LN10 : 0; } // usd is in millions; each tenfold rise adds the same width
  function lay() {
    if (!web) return; var seed = opening(), was = view.classList.contains('is-opening'); view.classList.toggle('is-opening', seed);
    if (!stage.clientWidth && !(narrow.matches && seed)) return; // hidden behind a money trail or the ledger
    var svg = $('tw-svg'), list = $('tw-points'); svg.textContent = ''; lines = [];
    list.querySelectorAll('.tw-knot').forEach(function (k) { k.remove(); });
    if (narrow.matches) { list.querySelectorAll('.tw-point,.tw-strand>h3').forEach(function (b) { b.style.left = b.style.top = ''; }); stage.style.minHeight = ''; until(); unfold(); return; }
    if (seed) { layOpening(svg, list); return; }
    var W = stage.clientWidth, area = 0;
    list.querySelectorAll('.tw-point').forEach(function (b) { area += (b.offsetWidth + 10) * (b.offsetHeight + 8); });
    stage.style.minHeight = Math.round(web.chain ? (W > 760 ? 0 : 6 * 142) : (area + 60000) / .55 / W) + 'px'; // taller when the labels would not fit
    var H = stage.clientHeight; size = [W, H];
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    var buttons = {}; list.querySelectorAll('.tw-point').forEach(function (b) { buttons[b.dataset.point] = b; });
    var plan = web.chain ? winding(web, W, H) : radial(web, W, H, function (p) { return [buttons[p.id].offsetWidth, buttons[p.id].offsetHeight]; });
    places = plan.points;
    var delay = 0;
    if (web.chain) {
      var d = plan.path.map(function (p, i) { if (!i) return 'M' + p[0] + ' ' + p[1]; var q = plan.path[i - 1], out = Math.abs(p[1] - q[1]) > H * .12 && Math.abs(p[0] - q[0]) < W * .1; return out ? 'C' + (q[0] + (q[0] > W / 2 ? 1 : -1) * W * .13) + ' ' + q[1] + ' ' + (p[0] + (p[0] > W / 2 ? 1 : -1) * W * .13) + ' ' + p[1] + ' ' + p[0] + ' ' + p[1] : 'S' + (p[0] + (q[0] < p[0] ? -1 : 1) * W * .06) + ' ' + p[1] + ' ' + p[0] + ' ' + p[1]; }).join('');
      el('path', { 'class': 'tw-river', d: d }, svg);
    } else {
      silk(svg, plan, W, H);
      web.strands.forEach(function (s, i) {
        var spoke = plan.spokes[i], h = list.querySelectorAll('.tw-strand>h3')[i]; h.style.left = spoke.x + 'px'; h.style.top = spoke.y + 'px';
        thread(svg, 'tw-spoke', 'M' + plan.hub.join(' ') + 'L' + spoke.x + ' ' + spoke.y, GOLD, s.points.map(function (p) { return p.id; }), 0); lines[lines.length - 1].spoke = i;
        s.points.forEach(function (p) { delay += 22; var a = [spoke.x, spoke.y], b = places[p.id]; touch(svg, bow(a, b, (b[0] - a[0]) * (b[1] - a[1]) > 0 ? .09 : -.09).d, 'point', p.id); thread(svg, 'tw-thread', bow(a, b, (b[0] - a[0]) * (b[1] - a[1]) > 0 ? .09 : -.09).d, web.index ? GOLD : COLOURS[p.kind], [p.id], delay, p.proof); if (p.usd) { var line = lines[lines.length - 1].node, wide = girth(p); line.style.strokeWidth = wide.toFixed(1) + 'px'; line.classList.add('is-money'); if (p.proof !== 'record') line.style.strokeDasharray = p.proof === 'alleged' ? '1 ' + (wide * 2.2).toFixed(1) : (wide * 1.6 + 4).toFixed(1) + ' ' + (wide + 4).toFixed(1); } });
      });
    }
    var boxes = Object.keys(places).map(function (id) { var p = places[id], w = buttons[id].offsetWidth / 2; return [p[0] - w * .8 - 6, p[1] - 38, p[0] + w * .8 + 6, p[1] - 27 + buttons[id].offsetHeight + 8]; });
    list.querySelectorAll('.tw-strand>h3').forEach(function (h) { var x = h.offsetLeft, y = h.offsetTop, w = h.offsetWidth / 2 + 8, t = h.offsetHeight / 2 + 8; boxes.push([x - w, y - t, x + w, y + t]); });
    web.ties.forEach(function (t, i) {
      var a = places[t.a], b = places[t.b], far = Math.hypot(a[0] - b[0], a[1] - b[1]), away = web.chain ? .2 : ((a[0] + b[0]) / 2 - W / 2) * -(b[1] - a[1]) + ((a[1] + b[1]) / 2 - H / 2) * (b[0] - a[0]) > 0 ? .16 : -.16;
      var below = web.chain && Math.abs(a[0] - b[0]) < W * .1 && far < H * .3; // a war right under another: swing the thread around the label
      var bend = below ? (a[0] > W / 2 ? 1.15 : -1.15) * (b[1] > a[1] ? 1 : -1) * Math.min(1, 120 / far) : web.chain ? (i % 2 ? .2 : -.2) * Math.min(1, 260 / far + .35) : away, c, mid = null;
      var clear = function (m) { return !boxes.some(function (q) { return m[0] > q[0] && m[0] < q[2] && m[1] > q[1] && m[1] < q[3]; }); };
      [bend, bend * 1.8, -bend, bend * 2.8, -bend * 1.8, bend * 4, -bend * 4, bend * 7, -bend * 7].some(function (k) { var way = bow(a, b, k); mid = [.5, .4, .6, .3, .7, .22, .78].map(way.at).find(clear); if (mid || !c) c = way; return mid; }); // the knot must not sit on a name
      thread(svg, 'tw-tie' + (t.means === 'related' ? ' is-related' : ''), c.d, t.means ? MEANS[t.means][3] : '#f0dcb0', [t.a, t.b], 500 + i * 60, t.proof);
      mid = mid || c.at(.5); boxes.push([mid[0] - 20, mid[1] - 20, mid[0] + 20, mid[1] + 20]);
      var k = document.createElement('button'); k.type = 'button'; k.className = 'tw-knot'; k.dataset.tie = i; k.style.left = mid[0] + 'px'; k.style.top = mid[1] + 'px';
      k.setAttribute('aria-label', 'Thread: ' + web.points[t.a].name + ' to ' + web.points[t.b].name + (t.means ? '. ' + MEANS[t.means][0] + '. ' + t.says : '')); if (t.means) { k.style.setProperty('--m', MEANS[t.means][3]); k.title = MEANS[t.means][0] + ': ' + t.says; } list.appendChild(k);
      lines[lines.length - 1].tie = i; touch(svg, c.d, 'tie', i);
    });
    Object.keys(buttons).forEach(function (id) { buttons[id].style.left = places[id][0] + 'px'; buttons[id].style.top = places[id][1] + 'px'; });
    if (was) { lines.forEach(function (l) { l.node.classList.add('is-unseen'); }); list.querySelectorAll('.tw-knot').forEach(function (k) { k.classList.add('is-unseen'); }); } // so that the whole web draws itself in
    light(picked); until(); unfold();
  }

  /* ---------- the opening view: the name in the middle and four key points. A click grows the rest of the web. ---------- */
  function opening() { return !!(grown && !grown.root); }
  function layOpening(svg, list) {
    stage.style.minHeight = ''; stage.classList.add('is-growing', 'is-seed'); // the labels are measured below as they will look
    var tall = web.brief.map(function (b) { return list.querySelector('[data-point="' + b.point + '"]').offsetHeight; }), need = Math.ceil((Math.max(tall[0] + tall[2], tall[1] + tall[3]) - 14) / .81);
    if (need > stage.clientHeight) stage.style.minHeight = need + 'px'; // room for an upper and a lower label on each side
    var W = stage.clientWidth, H = stage.clientHeight, turn = Math.PI / 3, bottoms = []; size = [W, H]; places = {};
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    silk(svg, { spokes: [0, 1, 2, 3, 4, 5].map(function (i) { return { from: i * turn, to: (i + 1) * turn }; }) }, W, H);
    web.brief.forEach(function (b, i) {
      var button = list.querySelector('[data-point="' + b.point + '"]'), side = W < 760 ? .17 : .2, at = [W * (i % 2 ? 1 - side : side), H * (i < 2 ? .19 : .665)], p = web.points[b.point], way;
      // Worked out from sizes, not from where the label is on screen: after a resize it is still gliding from its old place.
      var up = parseFloat(getComputedStyle(button).marginTop) || 0, top = at[1] + up;
      top = Math.min(top, H - 8 - tall[i]); if (i > 1) top = Math.max(top, bottoms[i - 2] + 12); // a long name stays inside, and below the one above it
      bottoms[i] = top + tall[i]; at[1] = top - up;
      button.style.left = at[0] + 'px'; button.style.top = at[1] + 'px';
      places[b.point] = at; way = bow([W / 2, H / 2], at, (i === 0 || i === 3 ? 1 : -1) * .12);
      touch(svg, way.d, 'point', b.point); thread(svg, 'tw-thread is-key', way.d, COLOURS[p.kind], [b.point], 150 + i * 130);
    });
    light(picked); until(); unfold();
  }
  function startGrowing() { grown = { root: false, points: {}, log: [] }; web.brief.forEach(function (b) { grown.points[b.point] = 1; }); }
  function redrawFrom(was) { if (was !== opening()) lay(); else unfold(); }
  function open(ids) { // remembers only what was not open yet, so that Back can undo it
    if (!grown) return; var was = opening(), add = { points: ids.filter(function (id) { return !grown.points[id]; }), root: was };
    if (!add.root && !add.points.length) return;
    grown.log.push(add); grown.root = true; add.points.forEach(function (id) { grown.points[id] = 1; }); stage.querySelectorAll('.is-fresh').forEach(function (n) { n.classList.remove('is-fresh'); }); redrawFrom(was); follow(was);
  }
  function openPoint(ids) { // a point, and everything a documented thread ties it to
    var all = {}; ids.forEach(function (id) { all[id] = 1; tiesOf(id).forEach(function (t) { all[t.a] = all[t.b] = 1; }); }); open(Object.keys(all));
  }
  function shrink() { var last = grown.log.pop(); if (!last) return; last.points.forEach(function (id) { delete grown.points[id]; }); if (last.root) grown.root = false; if (picked) pick(null); redrawFrom(!last.root && opening()); if (last.root) toTop(); }
  function showAll() { if (!grown) return; var was = opening(); grown = null; redrawFrom(was); }
  function toTop() { var by = scroller(), top = view.getBoundingClientRect().top; if (top < 0) by.scrollBy({ top: top - 80, behavior: calm.matches ? 'auto' : 'smooth' }); }
  function unfold() { // show what is open, and draw the lines that have just appeared
    var seen = function (id) { return !grown || !!grown.points[id]; }, seed = opening(), set = function (n, on) { if (!on) n.classList.remove('is-fresh'); else if (n.classList.contains('is-unseen')) n.classList.add('is-fresh'); n.classList.toggle('is-unseen', !on); if (n.tagName === 'BUTTON') n.tabIndex = on ? 0 : -1; };
    stage.classList.toggle('is-growing', !!grown); stage.classList.toggle('is-seed', seed);
    stage.querySelectorAll('.tw-point').forEach(function (b) { var id = b.dataset.point, more = grown && !seed ? tiesOf(id).filter(function (t) { return !seen(t.a) || !seen(t.b); }).length : 0; set(b, seen(id)); if (more) b.dataset.left = '+' + more; else delete b.dataset.left; });
    if (!web.chain) stage.querySelectorAll('.tw-strand>h3').forEach(function (h, i) { set(h, !seed); var b = h.firstChild, left = grown && web.strands[i] ? web.strands[i].points.filter(function (p) { return !seen(p.id); }).length : 0; if (left) b.dataset.left = '+' + left; else delete b.dataset.left; });
    lines.forEach(function (l) { set(l.node, l.spoke !== undefined || l.keys.every(seen)); });
    stage.querySelectorAll('.tw-knot').forEach(function (k) { var t = web.ties[k.dataset.tie]; set(k, seen(t.a) && seen(t.b)); });
    stage.querySelectorAll('.tw-touch').forEach(function (n) { var t = n.dataset.tie !== undefined && web.ties[n.dataset.tie]; n.classList.toggle('is-unseen', t ? !(seen(t.a) && seen(t.b)) : !seen(n.dataset.point)); });
    growBar();
  }
  function scroller() { return document.fullscreenElement || window; }
  function follow(first) { // bring what has just been drawn into view
    if (narrow.matches || !grown) return; var low = 0, mark = first && (picked && picked.point ? stage.querySelector('[data-point="' + picked.point + '"]') : $('tw-hub'));
    if (mark) { var box = stage.getBoundingClientRect(), mid = box.top + (mark === $('tw-hub') ? stage.clientHeight / 2 : places[picked.point][1]); if (mid > window.innerHeight - 150 || mid < 150) scroller().scrollBy({ top: mid - window.innerHeight / 2, behavior: calm.matches ? 'auto' : 'smooth' }); return; }
    stage.querySelectorAll('.tw-point.is-fresh:not(.is-unseen)').forEach(function (b) { low = Math.max(low, b.getBoundingClientRect().bottom); });
    if (low > window.innerHeight - 24) scroller().scrollBy({ top: low - window.innerHeight + 24, behavior: calm.matches ? 'auto' : 'smooth' });
  }
  function growBar() {
    var bar = $('tw-grow'), left = grown ? order.length - Object.keys(grown.points).length : 0, button = function (what, text, main) { return '<button type="button" class="btn' + (main ? ' primary' : '') + '" data-grow="' + what + '">' + text + '</button>'; }; bar.hidden = !web.brief;
    if (grown && !left) { grown = null; unfold(); return; }
    bar.innerHTML = !grown ? button('start', 'Back to the key points') : opening() ? button('all', 'Show the whole web', true) + '<span>' + (narrow.matches ? 'All ' + order.length + ' points, in order.' : 'Four key points of ' + order.length + '. Click one to grow the web.') + '</span>' : button('back', 'Undo') + button('start', 'Key points') + button('all', 'Show the whole web') + '<span>' + left + ' still to find. Click any name to draw what it connects to.</span>';
    if (picked && picked.told) bar.insertAdjacentHTML('beforeend', '<strong class="tw-now">' + picked.told + '</strong>'); // the year the story has reached
  }
  function medal(p) { return '<span class="tw-medal' + (p.face ? ' has-face' : '') + '">' + (p.face ? '<img src="' + esc(p.face) + '" alt="" loading="lazy">' : glyph(p.war ? 'war' : p.kind)) + '</span>'; }
  function drawWeb() {
    var keys = {}; (web.brief || []).forEach(function (b) { keys[b.point] = b.label; });
    order = []; web.strands.forEach(function (s) { s.points.forEach(function (p) { order.push(p.id); }); });
    stage.classList.toggle('is-chain', !!web.chain);
    $('tw-hub').innerHTML = web.chain ? '' : '<button type="button" data-hub><b>' + esc(web.title) + '</b><span>' + esc(web.when) + '</span></button>'; $('tw-hub').hidden = !!web.chain;
    $('tw-points').innerHTML = web.strands.map(function (s) {
      return '<section class="tw-strand"><h3><button type="button" data-strand="' + web.strands.indexOf(s) + '">' + esc(s.name) + '</button></h3>' + s.points.map(function (p) {
        return '<button type="button" class="tw-point' + (p.hinge ? ' is-hinge' : '') + (p.gap ? ' is-unknown' : '') + '" data-point="' + esc(p.id) + '" style="--k:' + (p.hinge ? '#a8b0bd' : p.war || web.index ? GOLD : COLOURS[p.kind]) + '" aria-pressed="false">' + medal(p) + (p.other ? '<i class="tw-side" title="Has another side"></i>' : '') + '<span class="tw-label">' + (keys[p.id] ? '<small class="tw-key">' + esc(keys[p.id]) + '</small>' : '') + '<b>' + esc(p.name) + '</b>' + (p.when ? '<small>' + esc(p.when) + '</small>' : '') + (p.gap ? '<small class="tw-gap">' + esc(p.gap) + '</small>' : '') + (fresh(p) ? '<small class="tw-new">New</small>' : '') + (p.hidden ? '<small class="tw-secret">Secret until ' + p.hidden.to + '</small>' : '') + (p.standing ? '<small class="tw-stand is-' + p.standing.is + '">' + esc(OAWebCase.short(p.standing.is)) + '</small>' : '') + (p.amount ? '<strong class="tw-sum">' + esc(p.amount) + '</strong>' : '') + (p.says ? '<em>' + esc(p.says) + '</em>' : '') + '</span></button>';
      }).join('') + '</section>';
    }).join('');
    setTime(); stage.classList.remove('is-in'); growBar(); lay(); void stage.offsetWidth; stage.classList.add('is-in');
  }
  function light(sel) { // what is selected or pointed at stays bright, and so does everything tied to it
    var on = {}, tie = sel && sel.tie !== undefined ? web.ties[sel.tie] : null;
    if (tie) { on[tie.a] = on[tie.b] = 1; } else if (sel) { on[sel.point] = 1; tiesOf(sel.point).forEach(function (t) { on[t.a] = on[t.b] = 1; }); }
    if (sel === picked && layer && layer.doc !== undefined) sel = { many: documents()[layer.doc].on };
    var path = sel === picked && onRoute(); if (path) { on = path; sel = { many: path }; }
    if (sel && sel.many) { on = sel.many; }
    stage.classList.toggle('is-lit', !!sel);
    stage.querySelectorAll('.tw-point').forEach(function (b) { b.classList.toggle('is-on', !!on[b.dataset.point]); b.setAttribute('aria-pressed', String(!!(picked && picked.point === b.dataset.point))); });
    lines.forEach(function (l) { l.node.classList.toggle('is-on', !!sel && (l.tie !== undefined ? (tie ? l.tie === sel.tie : l.keys.indexOf(sel.point) !== -1) : tie ? l.keys.length === 1 && !!on[l.keys[0]] : sel.many ? l.keys.length === 1 && !!on[l.keys[0]] : l.keys.indexOf(sel.point) !== -1)); });
    stage.querySelectorAll('.tw-knot').forEach(function (k) { var t = web.ties[k.dataset.tie]; k.classList.toggle('is-on', !!sel && (tie ? t === tie : t.a === sel.point || t.b === sel.point)); });
  }

  /* ---------- panel ---------- */
  function sources(list) {
    var tiers = ['', 'Primary record', 'Investigation or scholarship', 'Reference'];
    var rows = list.map(function (s) { var u = safeUrl(s.u), old = safeUrl(s.a); return '<li>' + (u ? '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(s.t) + '</a>' : esc(s.t)) + '<small>' + esc(s.p || '') + (s.r ? ' · ' + tiers[s.r] : '') + (old ? ' · <a href="' + esc(old) + '" target="_blank" rel="noopener">archived copy</a>' : '') + '</small></li>'; }).join('');
    return list.length > 3 ? '<details><summary>' + list.length + ' sources listed on this record</summary><ul>' + rows + '</ul></details>' : '<ul>' + rows + '</ul>';
  }
  function evidence(list) {
    return '<div class="tw-ev">' + list.map(function (v) {
      var from = v.from === 'source' ? 'Quoted from the source, opened ' + esc(v.checked) + '.' : v.from === 'person' ? 'Checked line on the <a href="people/' + esc(v.who) + '.html">page about them</a>.' : 'From the record <a href="events/' + esc(v.rec) + '.html">' + esc(v.name) + '</a>' + (v.review ? ', which is still under review' : '') + (v.whole ? '. That record lists its sources together.' : '.');
      return '<blockquote>' + esc(v.q) + '</blockquote><p>' + (v.date ? 'Dated ' + esc(v.date) + '. ' : '') + (v.page ? '<b>Page ' + esc(v.page) + ' of the document.</b> ' : '') + from + '</p>' + sources(v.s);
    }).join('') + '</div>';
  }
  function proofLine(k) { return '<p class="tw-proof is-' + k + '"><i aria-hidden="true"></i><span><b>' + PROOF[k][0] + '.</b> ' + PROOF[k][1] + '.</span></p>'; }
  function figure(p) { // the document itself, or the picture shown on the record
    var d = p.doc, i = d || p.pic; if (!i) return '';
    return (d ? '<h3>The document itself</h3>' : '') + '<figure class="tw-figure' + (d ? ' is-doc' : '') + '"><button type="button" data-zoom aria-label="Enlarge: ' + esc(i.alt) + '"><img src="' + esc(i.src) + '" alt="' + esc(i.alt) + '" loading="lazy"></button><figcaption>' + (d ? '<b>' + esc(d.title) + '.</b> ' : '') + esc(i.caption) + '<small>' + esc(i.credit) + (safeUrl(i.link) ? ' <a href="' + esc(i.link) + '" target="_blank" rel="noopener">' + (d ? 'Read every page' : 'See the original') + '</a>' : '') + '</small></figcaption></figure>';
  }
  function secret(p) {
    var h = p.hidden; if (!h) return ''; var n = h.to - h.from;
    return '<h3>Hidden, then revealed</h3><div class="tw-hidden"><span>' + h.from + '</span><i></i><span>' + h.to + '</span></div><p>The public found out about ' + n + (n === 1 ? ' year' : ' years') + ' later. ' + esc(h.how) + '</p><details><summary>Read the evidence</summary>' + evidence(h.ev) + '</details>';
  }
  function sides(list) { return list.map(function (o) { return '<div class="tw-other"><b>' + SIDES[o.kind] + '</b><p>' + esc(o.says) + '</p><details><summary>Read the evidence</summary>' + evidence(o.ev) + '</details></div>'; }).join(''); }
  function tieOther(t, a, b) { // what disagrees with a thread: its own other side, then the other side of each end
    if (!t.means) return '';
    var h = (t.other ? sides(t.other) : '') + [a, b].map(function (p) { return p.other ? '<p>About ' + esc(p.name) + ':</p>' + sides(p.other) : ''; }).join('');
    return '<h3>What disagrees with this</h3>' + (h || '<p>We have no ruling, finding or denial on file that disputes this. That can also mean we have not found one.</p>');
  }
  function otherSide(p) {
    if (!p.other) return '';
    return '<h3>The other side</h3>' + sides(p.other) + '<p class="tw-note">Only rulings, official findings and what people said on the record go here. Media opinion does not.</p>';
  }
  /* The sources layer: which documents hold up this web. A record that lists its sources together counts as itself, because it does not say which source backs the sentence. */
  function documents(w) {
    w = w || web; if (w.docs) return w.docs; var by = {};
    Object.keys(w.points).forEach(function (id) {
      w.points[id].ev.forEach(function (v) {
        (v.whole ? [{ t: 'Archive record: ' + (v.name || 'page about them'), u: v.rec ? 'events/' + v.rec + '.html' : 'people/' + v.who + '.html', local: true }] : v.s).forEach(function (s) { var d = by[s.u] = by[s.u] || { t: s.t, p: s.p, u: s.u, a: s.a, r: s.r, local: s.local, on: {} }; d.on[id] = 1; });
      });
    });
    w.docs = Object.keys(by).map(function (k) { var n = 5381, i = 0; for (; i < k.length; i++) n = (n * 33 ^ k.charCodeAt(i)) >>> 0; by[k].key = n.toString(36); return by[k]; }) // a key from the address, so a shared link survives new sources
      .sort(function (a, b) { return Object.keys(b.on).length - Object.keys(a.on).length || (a.r || 9) - (b.r || 9) || (a.t < b.t ? -1 : 1); });
    return w.docs;
  }
  function timeHtml() { // the timeline, in the panel beside the web
    var last = null; return '<p class="tw-kind">Timeline</p><h2>In order of time</h2><p class="tw-says">Every point of this web by date. Choose one to light it up in the web.</p><ol class="tw-docs tw-when-list">' + tale().map(function (id) { var p = web.points[id], y = yearOf(id), head = y && y !== last ? '<strong>' + y + '</strong>' : ''; if (y) last = y; return '<li>' + head + '<button type="button" data-point="' + esc(id) + '"><b>' + esc(p.name) + '</b><span>' + esc((y ? p.when || '' : 'No date given') + '') + '</span></button></li>'; }).join('') + '</ol>';
  }
  function layerHtml() {
    if (layer.time) return timeHtml();
    var list = documents(), one = list[layer.doc], count = function (d) { var n = Object.keys(d.on).length; return n + (n === 1 ? ' point' : ' points'); };
    if (one) return '<p class="tw-kind">Source</p><h2>' + esc(one.t) + '</h2>' + (one.p ? '<p class="tw-when">' + esc(one.p) + '</p>' : '') + '<div class="tw-go"><a class="btn primary" href="' + esc(one.local ? one.u : safeUrl(one.u)) + '"' + (one.local ? '' : ' target="_blank" rel="noopener"') + '>' + (one.local ? 'Read the record' : 'Open the source') + '</a>' + (safeUrl(one.a) ? '<a class="btn" href="' + esc(one.a) + '" target="_blank" rel="noopener">Saved copy</a>' : '') + '<button type="button" class="btn" data-sources>All sources</button></div><h3>' + count(one) + ' of this web ' + (Object.keys(one.on).length === 1 ? 'rests' : 'rest') + ' on it</h3><ul class="tw-ties">' + Object.keys(one.on).map(function (id) { return '<li><button type="button" data-point="' + esc(id) + '"><b>' + esc(web.points[id].name) + '</b><span>' + esc(web.points[id].says) + '</span></button></li>'; }).join('') + '</ul>';
    return '<p class="tw-kind">Sources layer</p><h2>What holds this web up</h2><p class="tw-says">' + list.length + ' sources, with the ones that support the most points first. Choose one to light up everything that rests on it.</p><ol class="tw-docs">' + list.map(function (d, i) { return '<li><button type="button" data-doc="' + i + '"><b>' + esc(d.t) + '</b><span>' + count(d) + (d.r === 1 ? ' · Primary record' : '') + '</span></button></li>'; }).join('') + '</ol>';
  }
  function threads(id) {
    var list = tiesOf(id); if (!list.length) return '';
    return '<h3>Threads from here</h3><ul class="tw-ties">' + list.map(function (t) { var o = web.points[t.a === id ? t.b : t.a]; return '<li><button type="button" data-tie="' + web.ties.indexOf(t) + '"><b>' + esc(o.name) + '</b>' + (t.means ? window.OAWebKinds.chip(t.means) : '') + '<span>' + esc(t.says) + '</span></button></li>'; }).join('') + '</ul>';
  }
  function button(what, text, main, off) { return '<button type="button" class="btn' + (main ? ' primary' : '') + '" ' + what + (off ? ' disabled' : '') + '>' + text + '</button>'; }
  function steps() {
    var all = tale(), i = picked && picked.point ? all.indexOf(picked.point) : -1, end = i === all.length - 1; $('tw-steps').style.setProperty('--at', (i + 1) / all.length);
    if (web.index) return '<span>' + all.length + ' webs</span>';
    if (i < 0) return (web.brief && !picked && web.record ? '<a class="btn" href="events/' + esc(web.record) + '.html">Read the full record</a>' : '<span>' + all.length + ' points</span>') + button('data-play', 'Play the story<small>' + length(all) + '</small>', true);
    return button('data-step="-1"', 'Back', false, !i) + button('data-play', playing ? 'Pause' : 'Play', !end) + '<span>' + (i + 1) + ' of ' + all.length + '</span>' + (end && web.ledger ? '<a class="btn primary" href="#web=' + web.id + esc(money()) + '">' + (web.flows.length ? 'Follow the money' : 'Who paid?') + '</a>' : button('data-step="1"', 'Next', false, end));
  }
  function suggest(name) { // opens a form on GitHub; nothing is published until a person checks it
    return '<p class="tw-suggest"><a href="https://github.com/joshuadeworden-warthrone/Our-Atrocities/issues/new?template=suggest-link.yml&web=' + encodeURIComponent(web.title) + (name ? '&from=' + encodeURIComponent(name) : '') + '" target="_blank" rel="noopener">Suggest a link we missed</a> It needs a source, and a person checks it first.</p>';
  }
  function traceHtml() { // "How are these connected?"
    var a = trace.from, b = trace.to, name = function (e) { return esc(e.name); };
    if (!b) return '<p class="tw-kind">How are these connected?</p><h2>' + name(a) + ' <span>and</span> …</h2><p class="tw-says">Choose a second person, event or company from any web or from the whole archive.</p><div class="web-find" id="tw-second"></div>';
    var head = '<p class="tw-kind">How are these connected?</p><h2>' + name(a) + ' <span>and</span> ' + name(b) + '</h2>', again = '<div class="tw-go"><button type="button" class="btn" data-connect>Try another</button></div>';
    if (!trace.done) return head + '<p class="tw-says">Looking through the archive…</p>';
    if (trace.failed) return head + '<p class="tw-says">The archive could not load. Check your connection and try again.</p>' + again;
    if (OAConnect.same(a.ref, b.ref)) return head + '<p class="tw-says">These are the same entry.</p>' + again;
    var r = trace.route; if (!r) return head + '<p class="tw-says">No documented route joins these two. Links that only run through a whole government are left out, because they say nothing about these two. The archive may also have a gap.</p>' + again + suggest(a.name);
    var stop = function (k) { var n = OAConnect.node(k), ref = (n.refs || []).filter(function (x) { return x.indexOf(web.id + '/') === 0; })[0] || (n.refs || [])[0]; return ref ? '<a class="tw-stop" href="#web=' + ref.split('/')[0] + '&point=' + encodeURIComponent(ref.split('/')[1]) + '">' + esc(n.name) + '</a>' : '<a class="tw-stop" href="' + esc(n.url && !/^web/.test(n.url) ? n.url : 'web.html#node=' + encodeURIComponent(k)) + '">' + esc(n.name) + '</a>'; };
    return head + '<p class="tw-says">' + r.steps.length + (r.steps.length === 1 ? ' documented step.' : ' documented steps.') + ' Each step stands on its own. A chain of steps does not show that the two ends knew of, helped or caused each other.</p>' +
      '<ol class="tw-route"><li>' + stop(r.start) + '</li>' + r.steps.map(function (s) { return '<li><p>' + esc(s.step.says) + '</p>' + (s.step.means ? '<p>' + window.OAWebKinds.chip(s.step.means) + '</p>' : '') + '<details><summary>Read the evidence</summary>' + evidence(s.step.ev.map(function (v) { return v.from ? v : { q: v.q, s: v.s, from: v.who ? 'person' : 'record', who: v.who, rec: v.rec, name: v.rec ? (OAConnect.node(v.rec) || {}).name || 'the archive' : '', review: v.review }; })) + '</details>' + stop(s.node) + '</li>'; }).join('') + '</ol>' + again;
  }
  function find(ref) { return OAConnect.entries().concat(OAConnect.targets()).filter(function (e) { return e.ref === ref; })[0]; }
  function connect(from, to, opened) { // from and to are "web/point" or an archive id
    showAll(); trace = { from: find(from) || { ref: from, name: from }, to: null }; if (to) { trace.to = find(to) || { ref: to, name: '…' }; }
    var mine = trace; renderPanel(); save(!opened);
    OAConnect.ready(webs).then(function () {
      if (trace !== mine) return;
      if (!to) { openSecond(); return; }
      trace.to = find(to) || trace.to; trace.done = true; trace.route = OAConnect.route(from, to); renderPanel(); light(picked);
    }).catch(function (e) { console.error(e); if (trace === mine && to) { trace.done = trace.failed = true; renderPanel(); } });
    if (!to) openSecond();
  }
  function openSecond() {
    var box = $('tw-second'); if (!box) return; var had = box.querySelector('input'), text = had ? had.value : '';
    var input = OAConnect.finder(box, { label: 'Connect to', hint: 'Try Richard Nixon', list: OAConnect.targets, choose: function (e) { connect(trace.from.ref, e.ref); panel.focus({ preventScroll: true }); } });
    input.value = text; input.focus({ preventScroll: true });
  }
  function onRoute() { // the points of this web that the route passes through
    var on = {}; if (!trace || !trace.route) return null;
    [trace.route.start].concat(trace.route.steps.map(function (s) { return s.node; })).forEach(function (k) { (OAConnect.node(k).refs || []).forEach(function (r) { if (r.indexOf(web.id + '/') === 0) on[r.slice(web.id.length + 1)] = 1; }); });
    return on;
  }
  function renderPanel() {
    var h, body = $('tw-body');
    if (trace) h = traceHtml();
    else if (layer) h = layerHtml();
    else if (picked && picked.tie !== undefined) {
      var t = web.ties[picked.tie], a = web.points[t.a], b = web.points[t.b];
      h = '<p class="tw-kind">Why are these connected?</p><h2>' + esc(a.name) + ' <span>to</span> ' + esc(b.name) + '</h2><p class="tw-says">' + esc(t.says) + '</p>' + (t.means ? window.OAWebKinds.why({ means: t.means, who: (t.bears === 'b' ? b : a).name, proof: t.proof, y: t.y }) : '') + (t.pair ? '<div class="tw-go"><a class="btn primary" href="#compare=' + t.a + ',' + t.b + '">Compare these two webs</a></div>' : '') + evidence(t.ev) + tieOther(t, a, b) + '<div class="tw-go">' + [a, b].map(function (p) { return '<button type="button" class="web-linkbtn" data-point="' + esc(p.id) + '">' + esc(p.name) + '</button>'; }).join('') + '</div>';
    } else if (picked) {
      var p = web.points[picked.point], other = p.web && webs[p.web];
      h = '<p class="tw-kind">' + (web.index ? 'Web' : web.chain ? (p.hinge ? 'Turning point' : 'War') : esc(p.strand.name) + ' · ' + (p.gap ? esc(p.gap) : KINDS[p.kind])) + '</p>' + (p.face ? '<img class="tw-face" src="' + esc(p.face) + '" alt="Portrait of ' + esc(p.name) + '">' : '') + '<h2>' + esc(p.name) + '</h2>' + (p.when ? '<p class="tw-when">' + esc(p.when) + '</p>' : '') + (p.amount ? '<p class="tw-amount">' + esc(p.amount) + '</p>' : '') +
        '<p class="tw-says">' + esc(p.says || (other ? other.short : '')) + '</p>' + (p.proof ? proofLine(p.proof) : '') + (p.standing ? OAWebCase.badge(web, p.standing) : '') + (p.changed ? '<div class="tw-changed"><b>What changed, ' + day(p.changed.date) + '</b><p>' + esc(p.changed.says) + '</p></div>' : '') + (p.recheck ? '<div class="tw-changed"><b>Date to watch: ' + day(p.recheck.date) + '</b><p>' + esc(p.recheck.why) + '</p></div>' : '') + '<div class="tw-go">' + (other ? '<button type="button" class="btn primary" data-web="' + esc(other.id) + '">Open the web: ' + esc(other.title) + '</button>' : '') + (p.open ? '<a class="btn" href="events/' + esc(p.open) + '.html">Read the full record</a>' : '') + (p.person ? '<a class="btn" href="people/' + esc(p.person) + '.html">Read about them</a>' : '') + (web.chain || web.index ? '' : '<button type="button" class="btn" data-connect>How is this connected to…</button>') + '</div>' +
        (p.doc ? figure(p) : '') + (p.ev.length ? '<h3>' + (p.gap ? 'How we know it is missing' : 'The evidence') + '</h3>' + evidence(p.ev) : '') + otherSide(p) + secret(p) + threads(p.id) + (p.doc ? '' : figure(p)) + (p.credit ? '<p class="tw-credit">Portrait: ' + esc(p.credit) + '</p>' : '') + suggest(p.name);
    } else {
      var near = {}; order.forEach(function (id) { var w = web.points[id].web; if (w && !web.chain && !web.index) near[w] = 1; });
      h = '<p class="tw-kind">' + esc(web.when) + (web.brief ? ' · The story in 30 seconds' : '') + '</p><h2>' + esc(web.question) + '</h2><p class="tw-says">' + esc(web.short) + '</p>' +
        (web.brief ? '<ul class="tw-brief">' + web.brief.map(function (b) { return '<li><button type="button" data-point="' + esc(b.point) + '"><small>' + esc(b.label) + '</small><span>' + esc(b.says) + '</span></button></li>'; }).join('') + '</ul>' : '') +
        (web.record && !web.brief ? '<div class="tw-go"><a class="btn primary" href="events/' + esc(web.record) + '.html">Read the full record</a></div>' : '') + (web.brief ? '<details class="tw-about"><summary>About this web</summary>' : '') +
        (web.chain || web.index ? '<h3>Threads</h3><ul class="tw-ties">' + web.ties.map(function (t, i) { return '<li><button type="button" data-tie="' + i + '"><b>' + esc(web.points[t.a].name) + ' to ' + esc(web.points[t.b].name) + '</b>' + (t.means ? window.OAWebKinds.chip(t.means) : '') + '<span>' + esc(t.says) + '</span></button></li>'; }).join('') + '</ul>' : '') +
        (Object.keys(near).length ? '<h3>This web leads to</h3><div class="tw-go">' + Object.keys(near).map(function (id) { return '<button type="button" class="web-linkbtn" data-web="' + id + '">' + esc(webs[id].title) + '</button>'; }).join('') + '</div>' : '') +
        (web.left_out ? '<h3>What is left out</h3><p>' + esc(web.left_out) + '</p>' : '') +
        '<p class="tw-credit">' + (web.chain ? 'The faint line only shows time order. A war with no bright thread has no documented link here yet.' : 'The faint rings are decoration. Bright threads say only what their quoted evidence says.') + (web.index ? '' : ' A solid line is an official record, a dashed line was reported, and a dotted line is an accusation.') + (order.some(function (id) { return web.points[id].usd; }) ? ' A thicker thread means more money. Amounts are in the money of their own time and place.' : '') + ' A connection is not proof of guilt or conspiracy.</p>' + suggest('') + (web.brief ? '</details>' : '');
    }
    body.innerHTML = h; $('tw-steps').innerHTML = steps(); panel.scrollTop = 0; body.scrollTop = 0; panel.classList.toggle('is-open', !!(picked || trace || layer));
    $('tw-close').hidden = !(picked || trace || layer); $('tw-steps').hidden = !!(trace || layer); $('tw-sources').setAttribute('aria-pressed', String(!!layer && !layer.time)); $('tw-order').setAttribute('aria-pressed', String(!!layer && !!layer.time)); saveMark();
  }

  function textPage() { // the whole web as plain text: every point and thread, in order, with its evidence
    var more = function (ev) { return '<details><summary>Read the evidence</summary>' + evidence(ev) + '</details>'; };
    $('tw-page').hidden = false; $('tw-page').innerHTML = '<div class="tw-text"><h2>' + esc(web.title) + ', as text</h2><p>' + esc(web.short) + '</p><p>Everything drawn in the web is here in words. A connection is not proof of guilt, cooperation or cause.</p>' + web.strands.map(function (s) {
      return '<section><h3>' + esc(s.name) + '</h3><ul>' + s.points.map(function (p) { return '<li><b><a href="#web=' + web.id + '&amp;point=' + encodeURIComponent(p.id) + '">' + esc(p.name) + '</a></b> <small>' + esc([p.gap || KINDS[p.kind], p.when, p.amount, PROOF[p.proof][0]].filter(Boolean).join(', ')) + '</small><p>' + esc(p.says) + '</p>' + (p.other ? '<p>The other side: ' + p.other.map(function (o) { return SIDES[o.kind] + '. ' + esc(o.says); }).join(' ') + '</p>' : '') + more(p.ev) + '</li>'; }).join('') + '</ul></section>';
    }).join('') + (web.ties.length ? '<section><h3>How the points connect</h3><ul>' + web.ties.map(function (t, i) { return '<li><b><a href="#web=' + web.id + '&amp;thread=' + i + '">' + esc(web.points[t.a].name) + ' to ' + esc(web.points[t.b].name) + '</a></b> <small>' + MEANS[t.means][0] + ': ' + MEANS[t.means][1].toLowerCase() + '. ' + PROOF[t.proof][0] + (t.y ? '. ' + window.OAWebKinds.span(t.y) : '') + '</small><p>' + esc(t.says) + '</p>' + more(t.ev) + '</li>'; }).join('') + '</ul></section>' : '') + '</div>';
  }
  function saveMark() { var b = $('tw-keep'), on = OAWebSave.has(OAWebSave.here()); b.setAttribute('aria-pressed', String(on)); b.textContent = on ? 'Saved to your workspace' : 'Save to your workspace'; }

  /* ---------- time: points dated after the chosen year fade out; undated points always stay ---------- */
  var year = $('tw-year'), playing = null, telling = false; // telling: the story is moving on to the money page
  function yearOf(id) { var p = web.points[id]; return found && p.hidden ? p.hidden.to : p.year || 0; }
  function dated() { return order.map(yearOf).filter(Boolean); }
  function setTime() {
    var years = dated(), lo = Math.min.apply(null, years), hi = Math.max.apply(null, years); stop();
    $('tw-time').hidden = !(hi - lo >= 3) || !!web.index; year.min = lo; year.max = hi; year.value = hi; until();
    var seen = {}; order.forEach(function (id) { seen[web.points[id].kind] = 1; });
    $('tw-kinds').hidden = !!(web.chain || web.index); $('tw-kinds').innerHTML = Object.keys(KINDS).filter(function (k) { return seen[k]; }).map(function (k) { return '<li style="--k:' + COLOURS[k] + '">' + KINDS[k] + '</li>'; }).join('') + (order.some(function (id) { return web.points[id].usd; }) ? '<li class="tw-scale">Thicker: more money</li>' : '') + (order.some(function (id) { return web.points[id].other; }) ? '<li class="tw-two">Has another side</li>' : '');
    $('tw-found').hidden = !order.some(function (id) { return web.points[id].hidden; });
    var has = {}; order.forEach(function (id) { if (web.points[id].proof) has[web.points[id].proof] = 1; }); web.ties.forEach(function (t) { if (t.proof) has[t.proof] = 1; });
    $('tw-proofs').innerHTML = Object.keys(PROOF).filter(function (k) { return has[k]; }).map(function (k) { return '<button type="button" class="is-' + k + '" data-proof="' + k + '" aria-pressed="' + !off[k] + '" title="' + PROOF[k][1] + '"><i aria-hidden="true"></i>' + PROOF[k][0] + '</button>'; }).join('');
    var used = {}; web.ties.forEach(function (t) { if (t.means) used[t.means] = 1; });
    $('tw-means').hidden = !Object.keys(used).length; $('tw-means').innerHTML = '<span>Threads between points</span>' + Object.keys(MEANS).filter(function (k) { return used[k]; }).map(function (k) { return '<button type="button" data-means="' + k + '" aria-pressed="' + !!onMeans[k] + '" title="' + MEANS[k][1] + '">' + window.OAWebKinds.chip(k) + '</button>'; }).join('');
  }
  function meant(t) { return !Object.keys(onMeans).length || !!onMeans[t.means]; }
  function until() {
    var now = +year.value, late = {}, count = 0;
    order.forEach(function (id) { late[id] = yearOf(id) > now; if (off[web.points[id].proof]) late[id] = true; if (!late[id]) count++; });
    stage.querySelectorAll('.tw-point').forEach(function (b) { b.classList.toggle('is-later', late[b.dataset.point]); b.disabled = late[b.dataset.point]; });
    lines.forEach(function (l) { l.node.classList.toggle('is-later', l.tie !== undefined ? !!off[l.proof] || !meant(web.ties[l.tie]) || l.keys.some(function (k) { return late[k]; }) : l.keys.every(function (k) { return late[k]; })); });
    stage.querySelectorAll('.tw-knot').forEach(function (k) { var t = web.ties[k.dataset.tie], hide = !!(late[t.a] || late[t.b] || off[t.proof] || !meant(t)); k.classList.toggle('is-later', hide); k.disabled = hide; });
    $('tw-shown').textContent = now >= +year.max && count === order.length ? now + ', all' : now + ', ' + count + ' of ' + order.length;
  }
  /* ---------- one story: the points in time order, then the money, then who paid ---------- */
  function tale() { // a point without a date comes right after the one before it in its part
    var at = 0, row = web.strands.reduce(function (all, s) { at = 0; return all.concat(s.points.map(function (p) { at = yearOf(p.id) || at; return { id: p.id, y: at }; })); }, []);
    return row.map(function (r, i) { return [r.y, i, r.id]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).map(function (r) { return r[2]; });
  }
  function pause(id) { return 1900 + (web.points[id].name.length + (web.points[id].says || '').length) * 45; } // long enough to read it
  function length(all) { return Math.max(1, Math.round(all.reduce(function (t, id) { return t + pause(id); }, 0) / 6e4)) + ' min'; }
  function money() { return web.flows.length ? '&trail=' + web.flows[0].id : '&ledger=1'; }
  function stop() { if (!playing) return; clearTimeout(playing); playing = null; var b = $('tw-steps').querySelector('[data-play]'); if (b) b.textContent = 'Play'; }
  function tell(i) { // one step: the slider moves to its year, later points fade, and its evidence opens
    var all = tale(), id = all[i], held = document.activeElement, key = $('tw-steps').contains(held) ? held.dataset.play !== undefined ? '[data-play]' : '[data-step="' + held.dataset.step + '"]' : null;
    if (grown) showAll();
    var seen = Math.max.apply(null, [+year.min].concat(all.slice(0, i + 1).map(yearOf))); year.value = i === all.length - 1 ? year.max : seen; until();
    pick({ point: id, told: yearOf(id) || seen }); growBar(); var b = key && $('tw-steps').querySelector(key); if (b && b.disabled) b = $('tw-steps').querySelector('[data-play]'); if (b) b.focus({ preventScroll: true });
    if (narrow.matches) stage.querySelector('[data-point="' + id + '"]').scrollIntoView({ block: 'start', behavior: calm.matches ? 'auto' : 'smooth' });
    else { var y = stage.getBoundingClientRect().top + places[id][1]; if (y < 130 || y > window.innerHeight - 90) scroller().scrollBy({ top: y - window.innerHeight / 2, behavior: calm.matches ? 'auto' : 'smooth' }); }
  }
  function play() {
    var all = tale(), i = picked && picked.point ? all.indexOf(picked.point) : -1; if (i === all.length - 1) i = -1;
    playing = 1; if (i < 0) { tell(0); i = 0; } else tell(i);
    (function wait() { playing = setTimeout(function () {
      if (++i < all.length) { tell(i); wait(); return; }
      stop(); if (web.ledger) { telling = true; history.pushState(null, '', '#web=' + web.id + money()); read(); }
    }, pause(all[i])); $('tw-steps').querySelector('[data-play]').textContent = 'Pause'; })();
  }
  year.addEventListener('input', function () { stop(); until(); });
  $('tw-by').addEventListener('change', function () { found = this.value === 'found'; stage.classList.toggle('is-found', found); pick(null); setTime(); lay(); });
  $('tw-proofs').addEventListener('click', function (e) { var b = e.target.closest('[data-proof]'); if (!b) return; off[b.dataset.proof] = !off[b.dataset.proof]; b.setAttribute('aria-pressed', String(!off[b.dataset.proof])); if (picked || layer) pick(null); until(); });
  $('tw-means').addEventListener('click', function (e) { var b = e.target.closest('[data-means]'); if (!b) return; var k = b.dataset.means; if (onMeans[k]) delete onMeans[k]; else onMeans[k] = 1; b.setAttribute('aria-pressed', String(!!onMeans[k])); if (picked || layer) pick(null); showAll(); until(); });
  $('tw-order').addEventListener('click', function () { if (layer && layer.time) pick(null); else showLayer({ time: true }); });
  $('tw-sources').addEventListener('click', function () { if (layer && !layer.time) pick(null); else showLayer({}); });
  function showLayer(l, opened) { showAll(); layer = l; picked = trace = null; light(null); renderPanel(); save(!opened); }
  /* ---------- state in the address ---------- */
  function hash() { return '#web=' + web.id + (side ? side : trace ? '&from=' + encodeURIComponent(trace.from.ref) + (trace.to ? '&to=' + encodeURIComponent(trace.to.ref) : '') : layer && layer.time ? '&view=time' : layer ? '&source=' + (layer.doc === undefined ? 'all' : documents()[layer.doc].key) : picked ? picked.point ? '&point=' + encodeURIComponent(picked.point) : '&thread=' + picked.tie : ''); }
  function save(push) { history[push ? 'pushState' : 'replaceState'](null, '', location.pathname + location.search + hash()); saveMark(); }
  function pick(sel, push) { picked = sel; trace = layer = null; if (sel && (sel.point ? [sel.point] : [web.ties[sel.tie].a, web.ties[sel.tie].b]).some(function (id) { return off[web.points[id].proof]; })) { off = {}; $('tw-proofs').querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', 'true'); }); until(); } if (sel && +year.value < +year.max) { var ids = sel.point ? [sel.point] : [web.ties[sel.tie].a, web.ties[sel.tie].b]; if (ids.some(function (id) { return yearOf(id) > +year.value; })) { stop(); year.value = year.max; until(); } } if (sel && grown) openPoint(sel.point ? [sel.point] : [web.ties[sel.tie].a, web.ties[sel.tie].b]); light(sel); renderPanel(); save(push); }
  function jump(e) { if (web && e.web === web.id) { pick({ point: e.point }); if (narrow.matches) return; panel.focus({ preventScroll: true }); } else location.hash = '#web=' + e.web + '&point=' + encodeURIComponent(e.point); }
  function go(id) { location.hash = '#web=' + id; }
  function read() {
    var q = new URLSearchParams(location.hash.slice(1)), next = webs[q.get('web')] || null, had = web;
    var point = next && next.points[q.get('point')] ? { point: q.get('point') } : null, tie = q.get('thread');
    picked = point || (next && tie !== null && next.ties[+tie] ? { tie: +tie } : null); web = next; trace = layer = null;
    var two = q.get('compare'); if (two) { web = null; stop(); } if (!web) { side = null; OAWebTrail.close(); }
    gallery.hidden = $('tw-rest').hidden = !!(web || two); view.hidden = !web; archive.hidden = !!(web || two); $('tw-hero').hidden = !!(web || two); $('tw-compare').hidden = !two;
    document.title = (web ? web.title + ' | ' : '') + 'Historical Web | Our Atrocities';
    if (two) { two = two.split(','); OAWebMore.compare(two[0], two[1]); window.scrollTo(0, 0); return; }
    if (!web) { if (had) window.scrollTo(0, 0); return; }
    $('tw-title').textContent = web.title;
    var path = (web.paths || []).filter(function (p) { return p.id === q.get('path'); })[0];
    side = !web.ledger ? null : path ? '&path=' + path.id : web.mentions && q.get('mention') ? '&mention=1' : q.get('text') ? '&text=1' : q.get('ledger') ? '&ledger=1' : q.get('trail') && web.flows.length ? '&trail=' + (web.flows.filter(function (f) { return f.id === q.get('trail'); })[0] || web.flows[0]).id : null;
    view.classList.toggle('has-page', !!side); $('tw-tabs').hidden = !web.ledger;
    if (web.ledger) $('tw-tabs').innerHTML = [['', 'The web', !side]].concat((web.paths || []).map(function (p) { return ['&path=' + p.id, p.tab, side === '&path=' + p.id]; }), web.mentions ? [['&mention=1', 'What a mention means', side === '&mention=1']] : [], web.flows.length ? [['&trail=' + web.flows[0].id, web.mentions ? 'Follow the money' : 'Trace a dollar', /trail|ledger/.test(side)]] : [['&ledger=1', 'Who benefited, who paid', side === '&ledger=1']], [['&text=1', 'Text list', side === '&text=1']]).map(function (t) { return '<a href="#web=' + web.id + esc(t[0]) + '"' + (t[2] ? ' aria-current="page"' : '') + '>' + t[1] + '</a>'; }).join('');
    var tab = $('tw-tabs').querySelector('[aria-current]'); if (tab) $('tw-tabs').scrollLeft = tab.offsetLeft - $('tw-tabs').offsetLeft - 30; // keep the open tab in view on a phone
    OAWebTrail.close(); if (side) { stop(); if (side === '&ledger=1') { if (web !== had) window.scrollTo(0, 0); OAWebTrail.ledger(web, telling); } else if (path) OAWebCase.path(web, path); else if (side === '&mention=1') OAWebCase.mentions(web); else if (side === '&text=1') textPage(); else OAWebTrail.trail(web, side.slice(7), telling); } telling = false;
    if (web !== had) { off = {}; onMeans = {}; found = false; $('tw-by').value = 'happened'; stage.classList.remove('is-found'); $('tw-sources').hidden = !!(web.chain || web.index); $('tw-order').hidden = !!web.index; $('tw-list').hidden = !!web.index; $('tw-compare-go').hidden = !!web.chain; $('tw-compare-go').href = '#compare=' + (web.index ? 'cia-coups,follow-the-money' : web.id + ',' + OAWebMore.best(web.id)); $('tw-share').open = false; if (web.brief && !picked && !q.get('from') && !q.get('source') && !q.get('view')) startGrowing(); else grown = null; drawWeb(); if (side !== '&ledger=1') window.scrollTo(0, 0); }
    if (q.get('from') && find(q.get('from'))) { light(null); connect(q.get('from'), q.get('to'), true); return; }
    if (q.get('view') === 'time' && !web.index) { showLayer({ time: true }, true); return; }
    if (q.get('source') && !web.chain && !web.index) { var n = documents().map(function (d) { return d.key; }).indexOf(q.get('source')); showLayer(n < 0 ? {} : { doc: n }, true); return; }
    if (picked && grown) openPoint(picked.point ? [picked.point] : [web.ties[picked.tie].a, web.ties[picked.tie].b]);
    light(picked); renderPanel();
  }
  $('tw-keep').addEventListener('click', function () {
    var href = OAWebSave.here(), p = picked && picked.point && web.points[picked.point], t = picked && picked.tie !== undefined && web.ties[picked.tie];
    if (OAWebSave.has(href)) OAWebSave.drop(href); else if (!OAWebSave.add({ href: href, title: web.title + (p ? ': ' + p.name : t ? ': ' + web.points[t.a].name + ' and ' + web.points[t.b].name : ''), line: p ? p.says : t ? t.says : web.question || 'Guided web' })) { this.textContent = 'Could not save'; return; }
    saveMark();
  });

  document.addEventListener('click', function (e) {
    if (!web) return; if (playing && !e.target.closest('[data-play]') && view.contains(e.target)) stop();
    var b = e.target.closest('[data-point],[data-tie],[data-strand],[data-hub],[data-grow],[data-web],[data-step],[data-play],[data-connect],[data-doc],[data-sources],[data-zoom]'); if (!b || !view.contains(b)) { if (e.target === stage || e.target.closest('#tw-svg')) pick(null); return; }
    if (b.dataset.grow === 'start') { pick(null); stop(); year.value = year.max; startGrowing(); lay(); toTop(); }
    else if (b.dataset.grow === 'back') shrink();
    else if (b.dataset.grow === 'all') showAll();
    else if (b.dataset.hub !== undefined) { pick(null); if (opening()) open([]); }
    else if (b.dataset.strand !== undefined) { var strand = web.strands[b.dataset.strand], all = {}; if (web.chain) return; if (picked || trace || layer) pick(null); open(strand.points.map(function (p) { return p.id; })); strand.points.forEach(function (p) { all[p.id] = 1; }); light({ many: all }); }
    else if (b.dataset.zoom !== undefined) zoom(b.querySelector('img'));
    else if (b.dataset.doc !== undefined) showLayer({ doc: +b.dataset.doc });
    else if (b.dataset.sources !== undefined) showLayer({});
    else if (b.dataset.connect !== undefined) connect(trace ? trace.from.ref : web.id + '/' + picked.point);
    else if (b.dataset.web) go(b.dataset.web);
    else if (b.dataset.play !== undefined) { if (playing) stop(); else play(); }
    else if (b.dataset.step) { var all = tale(), i = picked && picked.point ? all.indexOf(picked.point) : -1; tell(Math.max(0, Math.min(all.length - 1, i + +b.dataset.step))); }
    else { pick(b.dataset.tie !== undefined ? { tie: +b.dataset.tie } : { point: b.dataset.point }); if (panel.contains(document.activeElement) || !stage.contains(document.activeElement)) panel.focus({ preventScroll: true }); }
  });
  function zoom(img) { var d = $('tw-zoom'), big = d.querySelector('img'); big.src = img.src; big.alt = img.alt; d.showModal(); }
  $('tw-zoom').addEventListener('click', function () { this.close(); });
  [stage, panel].forEach(function (area) { area.addEventListener('pointerover', function (e) { var b = e.target.closest('[data-point],[data-tie]'); if (b && e.pointerType === 'mouse') light(b.dataset.tie !== undefined ? { tie: +b.dataset.tie } : { point: b.dataset.point }); });
  area.addEventListener('pointerout', function (e) { if (e.pointerType === 'mouse' && web) light(picked); }); });
  $('tw-close').addEventListener('click', function () { var id = picked && picked.point; pick(null); var b = id && stage.querySelector('[data-point="' + id + '"]'); if (b) b.focus({ preventScroll: true }); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') stop(); if (e.key === 'Escape' && web && !side && !$('tw-zoom').open && !$('tw-share').open && (picked || trace || layer)) $('tw-close').click(); });
  $('tw-copy').addEventListener('click', function () {
    var b = this, done = function (t) { b.textContent = t; setTimeout(function () { b.textContent = 'Copy link'; }, 1800); };
    if (navigator.clipboard) navigator.clipboard.writeText(location.href).then(function () { done('Copied'); }, function () { done('Copy failed'); }); else done('Copy from the address bar');
  });
  function saver(id, run, label) { $(id).addEventListener('click', function () { var b = this; b.disabled = true; b.textContent = 'Saving…'; Promise.resolve().then(function () { return run(web); }).then(function () { b.textContent = 'Saved'; }, function (e) { console.error(e); b.textContent = 'Could not save'; }).then(function () { setTimeout(function () { b.disabled = false; b.textContent = label; }, 1800); }); }); }
  saver('tw-picture', OAWebMore.savePicture, 'Save as a picture'); saver('tw-list', OAWebMore.saveList, 'Save the source list');
  document.addEventListener('click', function (e) { if (!e.target.closest('#tw-share') || e.target.closest('#tw-sources,#tw-order,#tw-full,#tw-compare-go')) $('tw-share').open = false; });
  $('tw-share').addEventListener('keydown', function (e) { if (e.key === 'Escape' && this.open) { this.open = false; this.firstElementChild.focus(); e.stopPropagation(); } });
  $('tw-full').hidden = !document.fullscreenEnabled;
  $('tw-full').addEventListener('click', function () { if (document.fullscreenElement) document.exitFullscreen(); else view.requestFullscreen(); });
  document.addEventListener('fullscreenchange', function () { $('tw-full').textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen'; });
  // Browsers send both events for one move between addresses. Drawing twice would replace a page the reader is already using.
  var moved = '';
  window.addEventListener('popstate', function () { moved = location.href; read(); });
  window.addEventListener('hashchange', function () { if (moved !== location.href) read(); moved = ''; });

  fetch('data/topics.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (raw) {
    data = raw; prepare(raw); OAConnect.learn(webs);
    OAConnect.finder($('tw-find'), { label: 'Find in this web', hint: 'Ask Theia about this web', list: OAConnect.entries, home: function () { return web && web.id; },
      change: function (found) { if (!web || trace) return; var on = {}; found.forEach(function (e) { if (e.web === web.id) on[e.point] = 1; }); if (Object.keys(on).length) showAll(); light(Object.keys(on).length ? { many: on } : picked); }, choose: jump });
    OAConnect.finder($('tw-find-all'), { label: 'What do you want to connect?', hint: 'Type a person, company or event', list: OAConnect.entries, choose: jump });
    read(); document.documentElement.classList.remove('wf-away'); document.documentElement.dataset.topics = 'ready';
    var redraw = function () { if (web && (narrow.matches || Math.abs(stage.clientWidth - size[0]) > 1 || Math.abs(stage.clientHeight - size[1]) > 1)) lay(); };
    if (window.ResizeObserver) new ResizeObserver(redraw).observe(stage); else window.addEventListener('resize', redraw);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (web) lay(); });
  }).catch(function (e) { console.error(e); gallery.innerHTML = '<p class="panel">The topic webs could not load. Reload the page, or explore the whole archive below.</p>'; });
})();
