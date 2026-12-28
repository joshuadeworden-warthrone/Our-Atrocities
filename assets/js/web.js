/* Historical Web: draws data/web.json (built by scripts/build_web.py).
   Every thread carries its own evidence. The panel and lists repeat the whole drawing as text. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var fold = function (s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); };
  var safeUrl = function (u) { return /^https?:\/\//i.test(u || '') ? u : ''; };
  var KINDS = {
    event: ['Events', 'Event', '#d9776a'], person: ['People', 'Person', '#f0e4cc'], government: ['Governments and powers', 'Government or power', '#d1ae75'],
    military: ['Military', 'Military', '#a7936b'], organization: ['Organizations', 'Organization', '#83a9c9'], corporation: ['Corporations', 'Corporation', '#b394c4'],
    movement: ['Movements and armed groups', 'Movement or armed group', '#d99a5b'], law: ['Laws and policies', 'Law or policy', '#8fb89d'],
    investigation: ['Investigations and courts', 'Investigation or court', '#7fc4bd'], outcome: ['Apology and redress', 'Apology or redress', '#c3d58c']
  };
  var ORDER = Object.keys(KINDS), SHORT = { event: 'Events', person: 'People', government: 'Governments', military: 'Military', organization: 'Organizations', corporation: 'Companies', movement: 'Movements', law: 'Laws', investigation: 'Courts and inquiries', outcome: 'Redress' };
  var OK = window.OAWebKinds, MEANS = OK.means, MEAN_ORDER = Object.keys(MEANS), PROOF = OK.proof, GROUPS_FROM = 25;
  // A record is laid out like the site's own diagram: the record in the middle, and six branches around it.
  var BRANCHES = {
    people: ['People', -.95, -.72], laws: ['Laws', 0, -.94], institutions: ['Institutions', .95, -.72], documents: ['Documents', -.95, .66],
    consequences: ['Consequences', 0, .8], accountability: ['Accountability', .95, .66], events: ['Related events', 1.28, -.03]
  };
  // Read from the other end, "investigated" is "investigated by". Without this, an agency that was investigated would look like the investigator.
  var PASSIVE = { directed: 'Directed by', authorized: 'Authorized by', funded: 'Funded by', investigated: 'Investigated by', exposed: 'Exposed by', opposed: 'Opposed by', alleged: 'Allegations about it', responsible: 'Named responsible for it', harmed: 'Harmed or targeted by it' };
  var SENSES = []; MEAN_ORDER.forEach(function (k) { SENSES.push(k); if (PASSIVE[k]) SENSES.push(k + '-by'); });
  var ERAS = [[-9999, 1499, 'Before 1500'], [1500, 1799, '1500 to 1799'], [1800, 1899, '1800 to 1899'], [1900, 1945, '1900 to 1945'], [1946, 1989, '1946 to 1989'], [1990, 2009, '1990 to 2009'], [2010, 9999, '2010 to today']];
  var LEVELS = {
    statement: 'Quoted from the archive record', checked: 'Checked statement from a page about a person',
    record: 'From the record’s own entry; its sources are listed together', archive: 'Editorial grouping, not a historical claim'
  };
  var STARTS = [['church-committee-and-fisa', 'One Senate inquiry and the secret programs it documented', 'The Church Committee'], ['srebrenica-genocide', 'A genocide, two international courts and the men convicted'],
    ['my-lai-massacre', 'The massacre, the cover-up inquiry and who was held to account'], ['holocaust', 'From the crime to the Nuremberg courtroom'],
    ['stolen-generations', 'Child removal, a national inquiry and an apology'], ['us-supreme-court', 'Rulings that upheld injustice, and rulings that ended it']];
  var MAX_RING = 56, PANEL_CAP = 30;
  var stage = $('web-stage'), canvas = $('web-canvas'), ctx = canvas.getContext('2d'), panel = $('web-panel'), tip = $('web-tip');
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var graph, byId = {}, touching = {}, off = {}, showReview = false, focusId = null, trail = null, hover = null;
  var path = null, picking = null; // path: the traced route, lit on the map. picking: the ends chosen so far on the map
  var EXAMPLES = [['martin-luther-king-jr', 'church-committee-and-fisa', 'Martin Luther King Jr. and the Church Committee'], ['vladimir-putin', 'omar-al-bashir', 'Vladimir Putin and Omar al-Bashir'], ['hiroshima-nagasaki', 'brown-v-board-and-little-rock', 'Hiroshima and Little Rock']];
  var details = {}, onMeans = {}, onProof = {}, years = null, mode = 'map', group_ = null, pair = null, hot = null; // group_: the open branch. pair: the two ends of the connection being read. hot: a connection pointed at in the timeline or list
  var shown = [], shownLinks = [], cam = { x: 0, y: 0, k: 1 }, home = { x: 0, y: 0, k: 1 }, W = 0, H = 0, ratio = 1, frame = 0, tween = null, hidden = 0;

  function linkOn(l) { return (showReview || !l.review) && !off[byId[l.a].kind] && !off[byId[l.b].kind] && (!some(onMeans) || onMeans[l.means]) && (!some(onProof) || onProof[l.proof]) && (!years || (l.y && l.y[1] >= years[0] && l.y[0] <= years[1])); }
  function sense(l, id) { return l.means === 'related' || bearer(l).id === id ? l.means : l.means + '-by'; }
  function base(k) { return k.replace(/-by$/, ''); }
  function senseName(k) { return base(k) === k ? MEANS[k][0] : PASSIVE[base(k)]; }
  function some(o) { return Object.keys(o).length > 0; }
  function sifted() { return some(onMeans) || some(onProof) || !!years; }
  function isRecord(n) { return /^events\//.test(n.url || ''); }
  function bearer(l) { return byId[l.bears === 'b' ? l.b : l.a]; } // the entry that the meaning describes
  function linksOf(id) { return (touching[id] || []).filter(linkOn); }
  function other(l, id) { return byId[l.a === id ? l.b : l.a]; }
  function plural(n, one, many) { return n.toLocaleString() + ' ' + (n === 1 ? one : many); }

  /* ---------- shapes: each kind has a shape as well as a colour ---------- */
  function shapePath(c, kind, x, y, r) {
    c.beginPath();
    var poly = function (n, turn, k) { for (var i = 0; i < n; i++) { var a = turn + i * 2 * Math.PI / n; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r * k, y + Math.sin(a) * r * k); } c.closePath(); };
    if (kind === 'government') c.rect(x - r * .88, y - r * .88, r * 1.76, r * 1.76);
    else if (kind === 'organization') poly(4, 0, 1.2);
    else if (kind === 'corporation') poly(6, 0, 1.1);
    else if (kind === 'movement') poly(3, -Math.PI / 2, 1.3);
    else if (kind === 'military') poly(3, Math.PI / 2, 1.3);
    else if (kind === 'law') c.rect(x - r * 1.25, y - r * .62, r * 2.5, r * 1.24);
    else if (kind === 'investigation') { for (var i = 0; i < 10; i++) { var q = i % 2 ? .55 : 1.3, a = -Math.PI / 2 + i * Math.PI / 5; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r * q, y + Math.sin(a) * r * q); } c.closePath(); }
    else if (kind === 'outcome') { var t = r * .42, o = r * 1.12; [[-t, -o], [t, -o], [t, -t], [o, -t], [o, t], [t, t], [t, o], [-t, o], [-t, t], [-o, t], [-o, -t], [-t, -t]].forEach(function (p, i) { c[i ? 'lineTo' : 'moveTo'](x + p[0], y + p[1]); }); c.closePath(); }
    else c.arc(x, y, r, 0, Math.PI * 2);
  }
  function icon(kind) {
    var col = KINDS[kind][2], s = {
      government: '<rect x="2" y="2" width="10" height="10"/>', organization: '<path d="M7 0l7 7-7 7-7-7z"/>', corporation: '<path d="M0 7l3.5-6h7L14 7l-3.5 6h-7z"/>',
      movement: '<path d="M7 1l7 12H0z"/>', military: '<path d="M7 13L0 1h14z"/>', law: '<rect x="0" y="3.5" width="14" height="7"/>',
      investigation: '<path d="M7 0l1.9 4.6 5 .4-3.8 3.2 1.2 4.9L7 10.4l-4.3 2.7 1.2-4.9L.1 5l5-.4z"/>', outcome: '<path d="M5 0h4v5h5v4H9v5H5V9H0V5h5z"/>',
      person: '<circle cx="7" cy="7" r="4.8" fill="none" stroke="' + col + '" stroke-width="2.6"/>', event: '<circle cx="7" cy="7" r="6"/>'
    }[kind];
    return '<svg viewBox="0 0 14 14" fill="' + col + '" aria-hidden="true">' + s + '</svg>';
  }

  /* ---------- layout ---------- */
  // Finds a place for every entry: they push each other apart while each connection pulls its two ends together. It is pure
  // arithmetic (d: how many connections each entry has, s: pairs of entries), so it runs beside the page, in a worker, and
  // the page keeps answering. On a phone it takes more than a second. The same input always gives the same map.
  function settle(d, s) {
    var seed = 41, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, i, j;
    var pts = d.map(function (n, k) { var a = k * 2.39996, r = 24 * Math.sqrt(k + 1); return { x: Math.cos(a) * r + rnd(), y: Math.sin(a) * r + rnd(), vx: 0, vy: 0, d: n }; });
    var springs = s.map(function (l) { return [pts[l[0]], pts[l[1]]]; });
    for (var step = 0, heat = 1; step < 170; step++, heat *= .977) {
      for (i = 0; i < pts.length; i++) for (j = i + 1; j < pts.length; j++) {
        var p = pts[i], q = pts[j], dx = q.x - p.x, dy = q.y - p.y, d2 = dx * dx + dy * dy + 30;
        if (d2 > 90000) continue;
        var f = heat * 620 / d2; p.vx -= dx * f * .1; p.vy -= dy * f * .1; q.vx += dx * f * .1; q.vy += dy * f * .1;
      }
      springs.forEach(function (s) {
        var ax = s[1].x - s[0].x, ay = s[1].y - s[0].y, len = Math.sqrt(ax * ax + ay * ay) || 1, big = Math.max(s[0].d, s[1].d);
        var want = 34 + Math.min(150, big * 1.5), pull = heat * (len - want) / len / Math.min(s[0].d, s[1].d) * .5, share = s[0].d / (s[0].d + s[1].d);
        s[0].vx += ax * pull * (1 - share); s[0].vy += ay * pull * (1 - share); s[1].vx -= ax * pull * share; s[1].vy -= ay * pull * share;
      });
      pts.forEach(function (p) { p.vx -= p.x * .012 * heat; p.vy -= p.y * .019 * heat; p.x += p.vx; p.y += p.vy; p.vx *= .62; p.vy *= .62; });
    }
    return pts.map(function (p) { return [p.x, p.y]; });
  }
  var settled = {}, helper = null, asked = 0, working = false, whole = [0, 0];
  // Calls back with the places: at once when they are known already, or when no worker can be had.
  function places(d, s, back) {
    var key = d.join() + '|' + s.join(), here = function () { back(settled[key] = settle(d, s)); };
    if (settled[key]) { back(settled[key]); return; }
    try { if (!helper) helper = new Worker(URL.createObjectURL(new Blob(['var settle=' + settle + ';onmessage=function(e){postMessage([e.data[0],settle(e.data[1],e.data[2])]);};'], { type: 'text/javascript' }))); } catch (e) { here(); return; }
    var turn = asked;
    helper.onmessage = function (e) { if (e.data[0] === asked) back(settled[key] = e.data[1]); };
    helper.onerror = function () { if (turn === asked) here(); };
    helper.postMessage([turn, d, s]);
  }
  function layoutWhole(done) {
    var links = graph.links.filter(linkOn), deg = {}, at = {};
    links.forEach(function (l) { deg[l.a] = (deg[l.a] || 0) + 1; deg[l.b] = (deg[l.b] || 0) + 1; });
    var nodes = graph.nodes.filter(function (n) { return deg[n.id]; }), d = nodes.map(function (n, k) { at[n.id] = k; return deg[n.id]; });
    whole = [nodes.length, links.length]; heading(); // the count answers at once, while the places are being worked out
    places(d, links.map(function (l) { return [at[l.a], at[l.b]]; }), function (xy) {
      done(function () {
        shown = nodes; shownLinks = links; hidden = 0;
        nodes.forEach(function (n, k) { n.tx = xy[k][0]; n.ty = xy[k][1]; n.r = 3.8 + Math.min(11, Math.sqrt(d[k]) * 1.3); n.d = d[k]; });
      });
    });
  }
  /* ---------- branches: groups of entries that open with a click ---------- */
  function branchOf(l, id) {
    var o = other(l, id), n = byId[id];
    if (isRecord(n)) return o.kind === 'person' ? 'people' : o.kind === 'law' ? 'laws' : o.kind === 'investigation' || o.kind === 'outcome' || (l.means === 'investigated' && bearer(l) === o) ? 'accountability' : o.kind === 'event' ? 'events' : 'institutions';
    return sense(l, id);
  }
  function eraOf(l) { for (var i = 0; i < ERAS.length; i++) if (l.y && l.y[0] <= ERAS[i][1]) return i; return ERAS.length; }
  function inGroup(l, id) { if (!group_) return true; var g = group_.split('.'); return branchOf(l, id) === g[0] && (g.length < 2 || eraOf(l) === +g[1]); }
  function names(list, id) { var on = {}; list.forEach(function (l) { on[other(l, id).id] = 1; }); return Object.keys(on); }
  function groupsOf(id) { // null when every entry fits on the map by itself
    var n = byId[id], all = linksOf(id).filter(function (l) { return inGroup(l, id); }), out = [], by = {}, make = function (key, name, list, at) { var who = names(list, id); return { id: '+' + key, group: key, kind: 'group', name: name, count: who.length, links: list, few: who.slice(0, 2).map(function (x) { return byId[x].name; }), at: at }; };
    if (isRecord(n) && !group_) {
      var d = details[id] || {};
      all.forEach(function (l) { var k = branchOf(l, id); (by[k] = by[k] || []).push(l); });
      Object.keys(BRANCHES).forEach(function (k) {
        if (k === 'events' && !by[k]) return;
        var g = make(k, BRANCHES[k][0], by[k] || [], BRANCHES[k]), more = k === 'documents' ? d.s : k === 'consequences' ? d.c : k === 'accountability' ? d.f : null;
        if (k === 'accountability') g.also = (d.f || []).length; else if (more) { g.count = more.length; }
        if (!g.few.length && more) g.few = more.slice(0, 2).map(function (x) { return k === 'documents' ? graph.sources[x].t : k === 'accountability' ? x[0].split(',')[0] : x[1]; });
        g.count += g.also || 0; out.push(g);
      });
      return out;
    }
    if (names(all, id).length < GROUPS_FROM || (group_ && group_.indexOf('.') > 0)) return null;
    if (group_) { all.forEach(function (l) { var k = eraOf(l); (by[k] = by[k] || []).push(l); }); Object.keys(by).forEach(function (k) { out.push(make(group_ + '.' + k, k < ERAS.length ? ERAS[k][2] : 'No year given', by[k])); }); }
    else { all.forEach(function (l) { var k = sense(l, id); (by[k] = by[k] || []).push(l); }); SENSES.forEach(function (k) { if (by[k]) out.push(make(k, senseName(k), by[k])); }); }
    return out.length > 1 ? out : null;
  }
  function groupName() { if (!group_) return ''; var g = group_.split('.'), top = isRecord(byId[focusId]) ? BRANCHES[g[0]][0] : senseName(g[0]); return top + (g.length > 1 ? ', ' + (ERAS[g[1]] ? ERAS[g[1]][2] : 'no year given') : ''); }
  function layoutGroups(list) {
    var centre = byId[focusId], small = W < 600, rx = Math.min(W * (small ? .3 : .33), 430), ry = Math.max(60, H / 2 - (small ? 52 : 78));
    list.forEach(function (g, i) {
      var a = -Math.PI / 2 + i * 2 * Math.PI / list.length, at = g.at ? [g.at[1], g.at[2]] : [Math.cos(a), Math.sin(a) * .85];
      if (small && g.group === 'events') at = [1.05, 0];
      if (!small && Math.abs(at[0]) < .05 && at[1] < 0) at = [at[0], at[1] * .86]; // its words stand above it, clear of the line
      g.tx = at[0] * rx; g.ty = at[1] * ry; g.r = small ? 21 : 30; g.side = 0; byId[g.id] = g;
    });
    centre.tx = 0; centre.ty = 0; centre.r = small ? 15 : 20; centre.side = 0;
    shown = list.concat([centre]); hidden = 0;
    shownLinks = list.map(function (g) { return { a: focusId, b: g.id, spoke: true, empty: !g.count, means: g.links.length && !isRecord(centre) && !group_ ? g.links[0].means : null, level: 'record' }; });
  }
  function layoutFocus() {
    var bunch = groupsOf(focusId); if (bunch) { layoutGroups(bunch); return; }
    var centre = byId[focusId], seen = {}, list = [], first = {};
    linksOf(focusId).filter(function (l) { return inGroup(l, focusId); }).forEach(function (l) { var o = other(l, focusId), m = SENSES.indexOf(sense(l, focusId)); first[o.id] = first[o.id] === undefined ? m : Math.min(first[o.id], m); });
    linksOf(focusId).filter(function (l) { return inGroup(l, focusId); }).forEach(function (l) { var o = other(l, focusId); if (!seen[o.id]) { seen[o.id] = l.level === 'record' ? 1 : 3; list.push(o); } else seen[o.id] = Math.max(seen[o.id], l.level === 'record' ? 1 : 3); });
    list.sort(function (a, b) { return seen[b.id] - seen[a.id] || (touching[b.id].length - touching[a.id].length) || a.name.localeCompare(b.name); });
    var room = Math.min(MAX_RING, Math.max(12, Math.floor((H - 70) / 19) * 2)), keep = list.slice(0, room);
    hidden = list.length - keep.length;
    keep.sort(function (a, b) { return first[a.id] - first[b.id] || a.name.localeCompare(b.name); });
    var right = keep.slice(0, Math.ceil(keep.length / 2)), left = keep.slice(right.length);
    var rx = Math.min(W * (W < 600 ? .17 : .22), 270), half = Math.max(60, H / 2 - 38);
    var place = function (side, sign) {
      var span = Math.min(half, side.length * 27);
      side.forEach(function (n, i) { var y = side.length === 1 ? 0 : -span + 2 * span * i / (side.length - 1); n.tx = sign * rx * (.62 + .38 * Math.sqrt(Math.max(0, 1 - Math.pow(y / (half * 1.08), 2)))); n.ty = y; n.side = sign; n.r = 5.5; });
    };
    if (keep.length > 2 && keep.length <= 12 && W >= 600) { // few enough to spread around the whole circle
      keep.forEach(function (n, i) { var a = -Math.PI / 2 + (i + .5) * 2 * Math.PI / keep.length, c = Math.cos(a), v = Math.sin(a); n.tx = c * Math.min(W * .27, 330); n.ty = v * half * .82; n.r = 7; n.side = Math.abs(c) < .3 ? 0 : c > 0 ? 1 : -1; n.up = v < 0; });
    } else { place(right, 1); place(left, -1); }
    centre.tx = 0; centre.ty = 0; centre.r = 15; centre.side = 0;
    shown = keep.concat([centre]);
    var on = {}; shown.forEach(function (n) { on[n.id] = 1; });
    shownLinks = graph.links.filter(function (l) { return on[l.a] && on[l.b] && linkOn(l); });
  }
  function fitCamera() {
    if (focusId) { home = { x: 0, y: 0, k: 1 }; return; }
    var xs = shown.map(function (n) { return n.tx; }).sort(function (a, b) { return a - b; }), ys = shown.map(function (n) { return n.ty; }).sort(function (a, b) { return a - b; });
    if (!xs.length) return;
    var w = xs[xs.length - 1] - xs[0] + 70, h = ys[ys.length - 1] - ys[0] + 60;
    home = { x: (xs[0] + xs[xs.length - 1]) / 2, y: (ys[0] + ys[ys.length - 1]) / 2, k: Math.min(W / w, H / h) };
  }
  function relayout(animate) {
    asked++; working = !focusId;
    if (focusId) { arrange(animate, layoutFocus); return; }
    layoutWhole(function (put) { working = false; arrange(animate, put); });
  }
  function arrange(animate, put) {
    var before = {}; shown.forEach(function (n) { before[n.id] = [n.x, n.y, cam.k]; });
    var from = cam;
    put();
    fitCamera();
    var go = animate && !calm.matches && Object.keys(before).length;
    shown.forEach(function (n) {
      var b = before[n.id];
      n.fx = b ? (b[0] - from.x) * from.k / home.k + home.x : (focusId ? 0 : n.tx); n.fy = b ? (b[1] - from.y) * from.k / home.k + home.y : (focusId ? 0 : n.ty);
      n.x = go ? n.fx : n.tx; n.y = go ? n.fy : n.ty;
    });
    cam = { x: home.x, y: home.y, k: home.k };
    tween = go ? performance.now() : null; hover = null; tip.hidden = true;
    if (path && !focusId) { var lit = shown.filter(function (n) { return path.on[n.id]; }); if (lit.length) lookAt(lit); }
    draw(); heading(); stage.dataset.ready = 'true';
  }

  /* ---------- drawing ---------- */
  function sx(x) { return (x - cam.x) * cam.k + W / 2; }
  function sy(y) { return (y - cam.y) * cam.k + H / 2; }
  function radius(n) { return focusId ? n.r * Math.min(1.4, cam.k) : Math.max(1.7, n.r * Math.min(1.5, Math.max(.6, cam.k))); }
  function draw() { if (!frame) frame = requestAnimationFrame(paint); }
  function same(l, m) { return (l.a === m.a && l.b === m.b) || (l.a === m.b && l.b === m.a); }
  function curve(l) { // start, control point and end of a connection on screen
    var a = byId[l.a], b = byId[l.b], x1 = sx(a.x), y1 = sy(a.y), x2 = sx(b.x), y2 = sy(b.y), mx = (x1 + x2) / 2, my = (y1 + y2) / 2, bend = .11;
    if (l.spoke) return [x1, y1, mx, my, x2, y2];
    if (focusId && l.a !== focusId && l.b !== focusId) return [x1, y1, mx + (sx(0) - mx) * .55, my + (sy(0) - my) * .25, x2, y2];
    if (focusId) return [x1, y1, mx, my + (y2 - y1) * .16, x2, y2];
    return [x1, y1, mx - (y2 - y1) * bend, my + (x2 - x1) * bend, x2, y2];
  }
  function clip(text, width) { if (ctx.measureText(text).width <= width) return text; while (text.length > 3 && ctx.measureText(text + '…').width > width) text = text.slice(0, -1); return text.trim() + '…'; }
  function paint(now) {
    frame = 0; var e = 1;
    if (tween !== null) { var t = Math.max(0, Math.min(1, (now - tween) / 620)); e = 1 - Math.pow(1 - t, 3); shown.forEach(function (n) { n.x = n.fx + (n.tx - n.fx) * e; n.y = n.fy + (n.ty - n.fy) * e; }); if (t < 1) draw(); else tween = null; }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0); ctx.clearRect(0, 0, W, H);
    var near = {}, lit = hover || (focusId && byId[focusId]);
    if (hot) { near[hot.a] = near[hot.b] = 1; }
    if (hover) { near[hover.id] = 1; shownLinks.forEach(function (l) { if (l.a === hover.id) near[l.b] = 1; if (l.b === hover.id) near[l.a] = 1; }); }
    var lane = path && !focusId && !hover ? path : null; if (lane) near = lane.on;
    shownLinks.forEach(function (l) {
      var c = curve(l), own = hot ? same(l, hot) : pair && !lane && !hover ? same(l, { a: pair[0], b: pair[1] }) : lane ? lane.links.indexOf(l) !== -1 : lit && (l.a === lit.id || l.b === lit.id), a = byId[l.a], b = byId[l.b];
      var spoke = focusId && (l.a === focusId || l.b === focusId), quiet = l.means === 'related' || l.means === 'alleged' || l.level === 'archive';
      ctx.globalAlpha = l.spoke ? (l.empty ? .3 : .85) : own ? 1 : lane ? .08 : hover || hot || pair ? .13 : focusId ? (spoke ? .75 : .2) : a.d > 60 || b.d > 60 ? .16 : .72; // an entry linked to almost everything would hide every other pattern
      ctx.strokeStyle = l.means ? MEANS[l.means][3] : '#AB956B'; ctx.lineWidth = own && !l.spoke ? (quiet ? 1.8 : 2.4) : l.spoke ? 1.6 : quiet ? .8 : (l.level === 'statement' || l.level === 'checked') ? 1.2 : .7;
      ctx.setLineDash(l.empty ? [3, 5] : l.review ? [8, 3, 1, 3] : l.level === 'archive' ? [1.5, 8] : l.proof === 'alleged' ? [1.5, 4] : l.proof === 'reported' ? [6, 4] : []);
      ctx.beginPath(); ctx.moveTo(c[0], c[1]); ctx.quadraticCurveTo(c[2], c[3], c[4], c[5]); ctx.stroke();
    });
    ctx.setLineDash([]);
    shown.forEach(function (n) {
      var x = sx(n.x), y = sy(n.y), r = radius(n), col = n.group ? '#B99A66' : KINDS[n.kind][2], dim = (hover || lane || hot) && !near[n.id] && !n.group;
      if (n.group) { disc(n, x, y, r); return; }
      if (x < -40 || y < -40 || x > W + 40 || y > H + 40) return;
      if (!dim && (r > 6 || n === hover || lane)) { ctx.globalAlpha = n === hover || n.id === focusId ? .3 : .13; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r * 2.1, 0, 7); ctx.fill(); }
      ctx.globalAlpha = dim ? .22 : 1; shapePath(ctx, n.kind, x, y, r);
      if (n.kind === 'person') { ctx.fillStyle = '#0e0e0d'; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = Math.max(1.2, r * .36); ctx.stroke(); }
      else { ctx.fillStyle = col; ctx.fill(); }
    });
    labels(near, lane); ctx.globalAlpha = 1;
  }
  function disc(g, x, y, r) { // a branch: how many entries it holds
    ctx.globalAlpha = g.count ? 1 : .6; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = '#1a1916'; ctx.fill(); ctx.setLineDash(g.count ? [] : [3, 4]); ctx.lineWidth = g === hover ? 2.6 : 1.5; ctx.strokeStyle = g === hover ? '#ecc987' : MEANS[base(g.group)] ? MEANS[base(g.group)][3] : '#97896D'; ctx.stroke(); ctx.setLineDash([]);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#f3f0e9'; ctx.font = '500 ' + Math.round(r * .72) + 'px "Source Serif 4",Georgia,serif'; ctx.fillText(g.count, x, y + 1);
  }
  function labels(near, lane) {
    ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#0a0a09';
    var write = function (text, x, y, align, alpha) { ctx.textAlign = align; ctx.globalAlpha = alpha * .9; ctx.lineWidth = 4; ctx.strokeText(text, x, y); ctx.globalAlpha = alpha; ctx.fillStyle = '#f3f0e9'; ctx.fillText(text, x, y); };
    if (focusId) {
      shown.forEach(function (n) {
        if (n.id === focusId) return;
        if (n.group) {
          var gx = sx(n.x), lines = W < 600 ? 0 : n.count ? Math.min(2, n.few.length) : 1, above = n.ty < byId[focusId].ty - 20 && Math.abs(n.tx) < 20, gy = above ? sy(n.y) - radius(n) - 14 - lines * 17 : sy(n.y) + radius(n) + (W < 600 ? 13 : 16), room = W < 600 ? W * .3 : 210; ctx.font = '600 ' + (W < 600 ? 12.5 : 15) + 'px Inter,system-ui,sans-serif'; gx = Math.max(room / 2 + 4, Math.min(W - room / 2 - 4, gx)); write(clip(n.name, room), gx, gy, 'center', n.count ? 1 : .75);
          if (W >= 600) { ctx.font = '13px Inter,system-ui,sans-serif'; if (n.count) n.few.slice(0, 2).forEach(function (t, i) { write(clip(t, room), gx, gy + 18 + i * 17, 'center', .72); }); else write('None recorded here', gx, gy + 18, 'center', .72); }
          return;
        }
        var x = sx(n.x) + n.side * (radius(n) + 9), space = (n.side > 0 ? W - x : x) - 8;
        ctx.font = (n === hover ? '600 ' : '') + (W < 600 ? 12 : 13) + 'px Inter,system-ui,sans-serif';
        if (!n.side) write(clip(n.name, W * .25), Math.max(W * .13, Math.min(W * .87, x - 9)), sy(n.y) + (n.up ? -1 : 1) * (radius(n) + 14), 'center', hover && !near[n.id] ? .35 : 1);
        else if (space > 26) write(clip(n.name, space), x, sy(n.y), n.side > 0 ? 'left' : 'right', hover && !near[n.id] ? .35 : 1);
      });
      var c = byId[focusId]; ctx.font = '500 ' + (W < 600 ? 16 : 20) + 'px "Source Serif 4",Georgia,serif';
      var name = clip(c.name, Math.min(W * .42, 340)), wide = ctx.measureText(name).width, cy = sy(c.y) + radius(c) + 24;
      ctx.globalAlpha = .82; ctx.fillStyle = '#0e0e0d'; ctx.fillRect(sx(c.x) - wide / 2 - 9, cy - 15, wide + 18, 30);
      write(name, sx(c.x), cy, 'center', 1); return;
    }
    var used = [], pick = shown.slice().sort(function (a, b) { return (b === hover) - (a === hover) || !!near[b.id] - !!near[a.id] || b.d - a.d; });
    var limit = hover ? 40 : Math.round(20 * Math.min(6, cam.k / home.k) * Math.min(1, W / 800));
    if (lane) limit = 40;
    for (var i = 0, count = 0; i < pick.length && count < limit; i++) {
      var n = pick[i]; if ((hover || lane) && !near[n.id]) break;
      var x = sx(n.x), y = sy(n.y), size = Math.min(17, 13 + n.r * .28); if (x < 0 || x > W || y < 0 || y > H) continue;
      ctx.font = '500 ' + size + 'px "Source Serif 4",Georgia,serif';
      var text = clip(n.name.replace(/ \([^)]*\)$|(?<=\S{4}.*): .*$/g, ''), 230), w = ctx.measureText(text).width, r = radius(n), flip = x + r + 6 + w > W - 4, left = flip ? x - r - 6 - w : x + r + 6;
      if (left < 2) continue;
      var box = [left - 4, y - size * .75, left + w + 4, y + size * .75];
      if (used.some(function (u) { return u[0] < box[2] && u[2] > box[0] && u[1] < box[3] && u[3] > box[1]; })) continue;
      used.push(box); count++; ctx.globalAlpha = .74; ctx.fillStyle = '#0e0e0d'; ctx.fillRect(left - 3, box[1], w + 6, box[3] - box[1]); write(text, left, y, 'left', 1);
    }
  }
  function resize() {
    var r = canvas.getBoundingClientRect(); if (!r.width || !r.height || (Math.abs(r.width - W) < 1 && Math.abs(r.height - H) < 1)) return;
    W = r.width; H = r.height; ratio = Math.min(2, window.devicePixelRatio || 1); canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio);
    if (!graph) return;
    if (focusId) relayout(false); else { fitCamera(); cam = { x: home.x, y: home.y, k: home.k }; if (path) lookAt(shown.filter(function (n) { return path.on[n.id]; })); draw(); }
  }

  /* ---------- pointer ---------- */
  function hit(x, y) {
    var best = null, dist = 1e9;
    shown.forEach(function (n) {
      var dx = Math.abs(sx(n.x) - x), dy = Math.abs(sy(n.y) - y), d = Math.sqrt(dx * dx + dy * dy), reach = radius(n) + 9;
      if (focusId && n.side && dy < 10 && (x - sx(n.x)) * n.side > 0) { ctx.font = '13px Inter,system-ui,sans-serif'; if (dx < Math.min(ctx.measureText(n.name).width + 22, W)) d = Math.min(d, dy); }
      if (d < reach && d < dist) { best = n; dist = d; }
    });
    return best;
  }
  var touches = {}, drag = null, pinch = 0;
  function local(e) { var r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  function zoomAt(f, x, y) { var k = Math.max(home.k * .6, Math.min(home.k * 9, cam.k * f)), wx = (x - W / 2) / cam.k + cam.x, wy = (y - H / 2) / cam.k + cam.y; cam.k = k; cam.x = wx - (x - W / 2) / k; cam.y = wy - (y - H / 2) / k; draw(); }
  canvas.addEventListener('pointerdown', function (e) { touches[e.pointerId] = local(e); canvas.setPointerCapture(e.pointerId); var p = local(e); drag = Object.keys(touches).length === 1 ? { x: p[0], y: p[1], cx: cam.x, cy: cam.y, moved: false } : null; pinch = 0; });
  canvas.addEventListener('pointermove', function (e) {
    var p = local(e);
    if (touches[e.pointerId]) touches[e.pointerId] = p;
    var ids = Object.keys(touches);
    if (ids.length === 2) { var a = touches[ids[0]], b = touches[ids[1]], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoomAt(d / pinch, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pinch = d; return; }
    if (drag) { if (Math.hypot(p[0] - drag.x, p[1] - drag.y) > 5) drag.moved = true; if (drag.moved) { cam.x = drag.cx - (p[0] - drag.x) / cam.k; cam.y = drag.cy - (p[1] - drag.y) / cam.k; canvas.classList.add('is-drag'); tip.hidden = true; draw(); } return; }
    var n = hit(p[0], p[1]), line = !n && !picking && hitLine(p[0], p[1]); canvas.classList.toggle('is-over', !!n || !!line);
    if (n !== hover || (line || null) !== hot) { hover = n; hot = line || null; draw(); }
    if (line) { tip.innerHTML = OK.chip(line.means) + '<span>' + esc(phrase(line)) + '</span><em>Click to see why</em>'; place(p); return; }
    if (!n || n.id === focusId) { tip.hidden = true; return; }
    if (n.group) { tip.innerHTML = '<b>' + esc(n.name) + '</b><span>' + (n.count ? n.count + '. Click to open' : 'None recorded here yet') + '</span>'; place(p); return; }
    var rel = focusId ? linksOf(focusId).filter(function (l) { return other(l, focusId) === n; }) : [];
    tip.innerHTML = '<b>' + esc(n.name) + '</b>' + (rel.length ? OK.chip(rel[0].means) : '') + '<span>' + (rel.length ? esc(phrase(rel[0])) : esc(KINDS[n.kind][1]) + ' · ' + plural(linksOf(n.id).length, 'connection', 'connections')) + '</span>';
    place(p);
  });
  function place(p) {
    tip.hidden = false; var top = canvas.offsetTop;
    tip.style.left = Math.max(6, Math.min(W - tip.offsetWidth - 6, p[0] + 16)) + 'px'; tip.style.top = Math.max(top + 4, Math.min(top + H - tip.offsetHeight - 6, top + p[1] + 16)) + 'px';
  }
  function hitLine(x, y) { // the connection nearest the pointer, within a few pixels
    var best = null, dist = 5.5;
    shownLinks.forEach(function (l) {
      if (l.spoke || (path && !focusId && path.links.indexOf(l) < 0)) return; var c = curve(l), px = c[0], py = c[1];
      if (Math.min(c[0], c[2], c[4]) > x + 8 || Math.max(c[0], c[2], c[4]) < x - 8 || Math.min(c[1], c[3], c[5]) > y + 8 || Math.max(c[1], c[3], c[5]) < y - 8) return;
      for (var i = 1; i <= 16; i++) { var t = i / 16, u = 1 - t, qx = u * u * c[0] + 2 * u * t * c[2] + t * t * c[4], qy = u * u * c[1] + 2 * u * t * c[3] + t * t * c[5], vx = qx - px, vy = qy - py, k = Math.max(0, Math.min(1, ((x - px) * vx + (y - py) * vy) / (vx * vx + vy * vy || 1))), d = Math.hypot(px + vx * k - x, py + vy * k - y); if (d < dist) { dist = d; best = l; } px = qx; py = qy; }
    });
    return best;
  }
  function release(e) { var d = drag, one = Object.keys(touches).length === 1; delete touches[e.pointerId]; canvas.classList.remove('is-drag'); drag = null; pinch = 0; if (e.type === 'pointerup' && d && one && !d.moved) { var n = hit(d.x, d.y); if (n && picking) { if (!n.group) pickEnd(n.id); } else if (n && n.group) openGroup(n.group); else if (n && n.id !== focusId) open(n.id, true); else if (!n && !picking) { var l = hitLine(d.x, d.y); if (l) read(l); } } }
  canvas.addEventListener('pointerup', release); canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('pointerleave', function () { if (!drag && (hover || hot)) { hover = hot = null; draw(); } tip.hidden = true; });
  // Plain scrolling moves the page; Ctrl or Command with the wheel (and trackpad pinch) zooms. A sideways swipe moves the map,
  // so it cannot push the page sideways or send the browser back a page.
  canvas.addEventListener('wheel', function (e) { if (!e.ctrlKey && !e.metaKey) { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); cam.x += e.deltaX * (e.deltaMode ? 16 : 1) / cam.k; tip.hidden = true; draw(); } return; } e.preventDefault(); var p = local(e); zoomAt(Math.exp(-e.deltaY * .004), p[0], p[1]); }, { passive: false });
  $('web-in').addEventListener('click', function () { zoomAt(1.45, W / 2, H / 2); });
  $('web-out').addEventListener('click', function () { zoomAt(1 / 1.45, W / 2, H / 2); });
  $('web-fit').addEventListener('click', function () { cam = { x: home.x, y: home.y, k: home.k }; draw(); });
  $('web-back').addEventListener('click', function () { if (pair) { pair = null; renderPanel(); draw(); heading(); record(true); } else if (focusId && group_) openGroup(group_.indexOf('.') > 0 ? group_.split('.')[0] : null); else { if (!focusId) clearPath(); open(null); } });
  function openGroup(g) { group_ = g; pair = null; relayout(true); renderPanel(); record(true); }
  function read(l) { pair = [l.a, l.b]; hot = null; renderPanel(); draw(); heading(); record(true); panel.focus({ preventScroll: true }); if (window.matchMedia('(max-width: 980px)').matches) panel.scrollIntoView({ block: 'start', behavior: calm.matches ? 'auto' : 'smooth' }); }

  /* ---------- evidence panel ---------- */
  function phrase(l) { return l.level === 'checked' ? byId[l.a].name + ', on ' + byId[l.b].name + ': ' + l.ev[0].q : byId[l.a].name + ' ' + l.rel + ' ' + byId[l.b].name; }
  function sentence(l, id) { // the entry being read is plain; the entry it leads to is bold
    if (l.level === 'checked') { var t = l.ev[0].q; if (!id) return '<b>' + esc(byId[l.a].name) + '</b><span>, on ' + esc(byId[l.b].name) + ': ' + esc(t) + '</span>'; var o = l.a === id ? l.b : l.a; return '<b>' + esc(byId[o].name) + '</b>' + '<span>: ' + esc(t.length > 130 ? t.slice(0, 126).replace(/\s+\S*$/, '') + '…' : t) + '</span>'; }
    var name = function (x) { return x === id ? '<span>' + esc(byId[x].name) + '</span>' : '<b>' + esc(byId[x].name) + '</b>'; };
    return name(l.a) + ' <span>' + esc(l.rel) + '</span> ' + name(l.b);
  }
  function sourceItem(i) {
    var s = graph.sources[i], url = safeUrl(s.u), old = safeUrl(s.a);
    return '<li>' + (url ? '<a href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(s.t) + '</a>' : esc(s.t)) + '<small>' + esc(s.p || '') + (s.r ? ' · ' + ['', 'Primary record', 'Investigation or scholarship', 'Reference'][s.r] : '') + (old ? ' · <a href="' + esc(old) + '" target="_blank" rel="noopener">archived copy</a>' : '') + '</small></li>';
  }
  function evidence(l) {
    return l.ev.map(function (v) {
      var h = v.s.length > 4 ? '<details><summary>' + v.s.length + ' sources listed on this record</summary><ul>' + v.s.map(sourceItem).join('') + '</ul></details>' : v.s.length ? '<ul>' + v.s.map(sourceItem).join('') + '</ul>' : '';
      return '<blockquote>' + esc(v.q) + '</blockquote><p>' + esc(LEVELS[l.level]) + (v.whole && l.level !== 'record' ? '. The record lists its sources together; this sentence does not yet have its own citation.' : '.') + '</p>' + h;
    }).join('');
  }
  function views(rows) { return rows.map(function (d) { return '<li><b>' + esc(d.q) + '</b><ul>' + d.v.map(function (v) { return '<li>' + esc(v[0]) + v.slice(1).map(function (i) { var s = graph.sources[i], u = safeUrl(s.u); return ' <small>' + (u ? '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(s.t) + '</a>' : esc(s.t)) + '</small>'; }).join('') + '</li>'; }).join('') + '</ul></li>'; }).join(''); }
  // Evidence that points the other way. A dispute belongs to the record, so the reader is told it may not be about this connection.
  function against(l) {
    var recs = [], h = ''; l.ev.map(function (v) { return v.rec; }).concat([l.a, l.b]).forEach(function (r) { if (r && details[r] && recs.indexOf(r) < 0) recs.push(r); });
    if (l.stage === 'Conviction later overturned') h += '<p>The conviction was later overturned.</p>';
    if (l.ev.some(function (v) { return v.disputed; })) h += '<p>Our page about ' + esc(byId[l.a].name) + ' lists this line under what is mixed or disputed.</p>';
    recs.forEach(function (r) { if (details[r].d) h += '<p>Questions still disputed in the record “' + esc(byId[r] ? byId[r].name : r) + '”. They may be about the event, not this connection.</p><ul class="web-views">' + views(details[r].d) + '</ul>'; });
    var said = (l.said || []).map(function (s) { var u = safeUrl(graph.sources[s.s].u); return '<div class="web-said"><blockquote>' + esc(s.q) + '</blockquote><p>' + esc(s.who) + (s.date ? ', ' + esc(s.date) : '') + (u ? '. <a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(graph.sources[s.s].t) + '</a>' : '') + '</p></div>'; }).join('');
    return (said ? '<h4>What they said on the record</h4>' + said : '') + '<h4>What disagrees with this</h4>' + (h || '<p>The records behind this connection list no dispute about it. That can also mean we have not found one.</p>');
  }
  function reasons(l) { return OK.why({ means: l.means, who: bearer(l).name, proof: l.proof, y: l.y, about: l.about }) + (l.stage && l.proof === 'reported' ? '<p class="web-def">For the ' + esc(l.stage.split(',')[0].toLowerCase()) + ', we cite accounts of it, not the original paper.</p>' : '') + evidence(l) + against(l); }
  function linkRow(l, id) {
    var o = id && other(l, id), rec = l.ev[0].rec;
    return '<details class="web-link"><summary>' + sentence(l, id) + (id && !(l.y && !l.about) && !l.stage && !l.review ? '' : '<br>') + (id ? '' : OK.chip(l.means)) + (l.y && !l.about ? '<span class="web-chip">' + OK.span(l.y) + '</span>' : '') + (l.stage ? '<span class="web-chip is-stage">' + esc(l.stage) + '</span>' : '') + (l.review ? '<span class="web-chip is-review">Record under review</span>' : '') + '</summary><div class="web-ev"><h4>Why are these connected?</h4>' + reasons(l) +
      '<div class="web-go">' + (o ? '<button type="button" class="web-linkbtn" data-open="' + esc(o.id) + '">Follow to ' + esc(o.name) + '</button>' : '') + (rec && rec !== id ? '<a href="events/' + esc(rec) + '.html">Read the full record</a>' : '') + '</div></div></details>';
  }
  function rowsOf(list, id, k) { return list.filter(function (l) { return sense(l, id) === k; }).sort(function (a, b) { return (a.level === 'record') - (b.level === 'record') || other(a, id).name.localeCompare(other(b, id).name); }); }
  function group(list, id) {
    return SENSES.map(function (k) {
      var rows = rowsOf(list, id, k), m = MEANS[base(k)]; if (!rows.length) return '';
      return '<h3><span class="web-mean" style="--m:' + m[3] + '"><i class="is-' + base(k) + '" aria-hidden="true"></i>' + senseName(k) + '</span> <small>' + rows.length + '</small></h3><p class="web-def">' + MEANS[base(k)][0] + ' means: ' + m[1].charAt(0).toLowerCase() + m[1].slice(1) + '.</p><div>' + rows.slice(0, PANEL_CAP).map(function (l) { return linkRow(l, id); }).join('') + '</div>' + (rows.length > PANEL_CAP ? '<button type="button" class="btn web-more" data-more="' + k + '">Show all ' + rows.length + '</button>' : '');
    }).join('');
  }
  // What the archive holds about one person or institution, counted from its own connections.
  function profile(n, list) {
    var count = {}, lo = null, hi = null, ended = list.filter(function (l) { return l.stage && bearer(l) === n && !/^(investigated)$/.test(l.means); });
    list.forEach(function (l) { var k = sense(l, n.id); count[k] = (count[k] || 0) + 1; if (l.y) { lo = lo === null ? l.y[0] : Math.min(lo, l.y[0]); hi = hi === null ? l.y[1] : Math.max(hi, l.y[1]); } }); hi = Math.min(hi, new Date().getFullYear());
    var plain = fold(n.name.replace(/\s*\([^)]*\)/g, '')), webs = {}; (window.OAConnect ? OAConnect.entries() : []).forEach(function (e) { if (e.person === n.id || (e.kind === n.kind && fold(e.name) === plain)) webs[e.web] = e; });
    var most = Math.max.apply(null, SENSES.map(function (k) { return count[k] || 0; }));
    return '<section class="web-profile" aria-label="Profile"><h3>In this archive</h3><ul class="web-bars">' + SENSES.filter(function (k) { return count[k]; }).map(function (k) { return '<li style="--m:' + MEANS[base(k)][3] + ';--w:' + Math.max(4, 100 * count[k] / most) + '%"><span>' + senseName(k) + '</span><i aria-hidden="true"></i><b>' + count[k] + '</b></li>'; }).join('') + '</ul>' + (lo !== null ? '<p>Its records run from ' + lo + ' to ' + hi + '. These are the years of the records, not of the ' + (n.kind === 'person' ? 'person' : 'institution') + '.</p>' : '') +
      (ended.length ? '<h4>Outcomes on record</h4><ul class="web-ends">' + ended.map(function (l) { return '<li><b>' + esc(l.stage) + '</b> ' + esc(other(l, n.id).name) + (l.y && !l.about ? ', ' + OK.span(l.y) : '') + '</li>'; }).join('') + '</ul>' : '') +
      (Object.keys(webs).length ? '<h4>Guided webs</h4><p>' + Object.keys(webs).map(function (w) { return '<a href="web.html#web=' + w + '&amp;point=' + encodeURIComponent(webs[w].point) + '">' + esc(webs[w].where) + '</a>'; }).join(' ') + '</p>' : '') + '</section>';
  }
  function branchHtml(n) { // the branches whose entries are not points on the map
    var d = details[n.id] || {}, k = group_, h = '', rows = function (x) { return '<ul class="web-facts">' + x.map(function (r) { return '<li><b>' + esc(r[0]) + '</b><p>' + esc(r[1]) + '</p>' + (r.length > 2 ? '<ul>' + r.slice(2).map(sourceItem).join('') + '</ul>' : '') + '</li>'; }).join('') + '</ul>'; };
    if (k === 'documents') h = '<p class="web-def">Every source this record rests on. First-hand records are marked “Primary record”.</p><div class="web-ev"><ul>' + (d.s || []).map(sourceItem).join('') + '</ul></div>';
    if (k === 'consequences') h = d.c ? '<p class="web-def">What changed afterward, by the sources. That one thing came after another does not prove it was caused by it.</p>' + rows(d.c) : '';
    if (k === 'accountability' && d.f) h = '<h3>What happened to those responsible</h3>' + rows(d.f);
    return h;
  }
  function renderPanel() {
    save_(); if (mode !== 'map') side_();
    if (pair) {
      var a = byId[pair[0]], b = byId[pair[1]], both = graph.links.filter(function (l) { return same(l, { a: a.id, b: b.id }); });
      panel.innerHTML = '<p class="web-kind">Why are these connected?</p><h2>' + esc(a.name) + ' <span>and</span> ' + esc(b.name) + '</h2>' + both.map(function (l) { return '<div class="web-ev is-open"><p class="web-says">' + esc(phrase(l)) + (/[.!?]$/.test(phrase(l)) ? '' : '.') + '</p>' + (l.stage ? '<span class="web-chip is-stage">' + esc(l.stage) + '</span>' : '') + (l.review ? '<span class="web-chip is-review">Record under review</span>' : '') + reasons(l) + '</div>'; }).join('') +
        '<div class="web-actions">' + [a, b].map(function (n) { return '<button type="button" class="btn" data-open="' + esc(n.id) + '">Open ' + esc(n.name.length > 44 ? n.name.slice(0, 40).replace(/\s+\S*$/, '') + '…' : n.name) + '</button>'; }).join('') + '</div>';
      panel.scrollTop = 0; return;
    }
    if (!focusId && path) { panel.innerHTML = '<h2>The path, step by step</h2><p class="web-about">Open any step to read its quote and sources.</p>' + chain(trail[0], path.steps); panel.scrollTop = 0; return; }
    if (!focusId) {
      panel.innerHTML = '<h2>Start with a story</h2><p class="web-about">Or click any point to see what it links to, or any line to see why it is there.</p><ul class="web-starts">' + STARTS.filter(function (s) { return byId[s[0]]; }).map(function (s) { return '<li><button type="button" data-open="' + s[0] + '">' + icon(byId[s[0]].kind) + '<b>' + esc(s[2] || byId[s[0]].name) + '</b><span>' + esc(s[1]) + '</span></button></li>'; }).join('') + '</ul>'; return;
    }
    var n = byId[focusId], all = linksOf(n.id), list = all.filter(function (l) { return inGroup(l, n.id); }), held = touching[n.id].filter(function (l) { return l.review; }).length, extra = group_ && isRecord(n) ? branchHtml(n) : '', d = details[n.id] || {};
    panel.innerHTML = '<p class="web-kind">' + icon(n.kind) + esc(KINDS[n.kind][1]) + (n.status === 'review' ? ' · Record under review' : '') + '</p><h2>' + esc(n.name) + '</h2><p class="web-about">' + esc(n.about || '') + '</p><div class="web-actions">' +
      (n.url ? '<a class="btn primary" href="' + esc(n.url) + '">Read the full record</a>' : '') + '<button type="button" class="btn" data-trace="' + esc(n.id) + '">Trace from here</button></div>' + (group_ ? '<h3 class="web-branch">' + esc(groupName()) + '</h3>' : !isRecord(n) ? profile(n, all) : '') + extra +
      (list.length ? group(list, n.id) : extra ? '' : group_ ? '<p class="web-about">Nothing is recorded here yet. That is a gap in this archive. It does not show that there was none.</p>' : '<p class="muted">No connections match the current settings.</p>') +
      (!group_ && d.d ? '<h3>What is still disputed</h3><ul class="web-views">' + views(d.d) + '</ul>' : '') +
      (!showReview && held ? '<p class="web-about" style="margin-top:18px">' + plural(held, 'more connection comes', 'more connections come') + ' from records under review. <button type="button" class="web-linkbtn" data-review>Show them</button></p>' : '');
    panel.scrollTop = 0;
  }
  function heading() {
    $('web-back').hidden = !focusId && !path && !pair; $('web-back').textContent = pair || (focusId && group_) ? 'Back' : 'Whole web';
    if (pair && !picking) { $('web-heading').textContent = 'One connection, and the evidence for it'; return; }
    if (picking) { $('web-heading').textContent = picking.length ? 'From ' + byId[picking[0]].name + '. Now choose the second point.' : 'Choose the first point.'; return; }
    if (path && !focusId) { $('web-heading').textContent = 'The path you traced'; return; }
    $('web-heading').textContent = focusId && shown.some(function (n) { return n.group; }) ? (group_ ? groupName() + '. ' : '') + 'Click a branch to open it.' : focusId && group_ ? groupName() + ', ' + plural(shown.length - 1, 'entry on the map', 'entries on the map') : focusId ? (hidden ? 'Showing ' + (shown.length - 1) + ' of ' + (shown.length - 1 + hidden) + ' connected entries. The panel lists all.' : plural(shown.length - 1, 'connected entry', 'connected entries')) : plural(whole[0], 'entry', 'entries') + ', ' + plural(whole[1], 'sourced connection', 'sourced connections') + (sifted() ? ' that match' : '') + '. Click any point or line.';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-open],[data-trace],[data-more],[data-review],[data-link]'); if (!b) return;
    if (b.dataset.link) { read(graph.links[+b.dataset.link]); return; }
    if (b.dataset.open) { open(b.dataset.open, true); if (!b.closest('.web-layout')) stage.scrollIntoView({ block: 'start', behavior: calm.matches ? 'auto' : 'smooth' }); panel.focus({ preventScroll: true }); }
    else if (b.dataset.trace) { $('web-from').value = byId[b.dataset.trace].name; $('web-to').value = ''; $('web-trace').scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' }); $('web-to').focus({ preventScroll: true }); }
    else if (b.dataset.more) { var k = b.dataset.more, box = b.previousElementSibling, rows = rowsOf(linksOf(focusId).filter(function (l) { return inGroup(l, focusId); }), focusId, k); box.innerHTML = rows.map(function (l) { return linkRow(l, focusId); }).join(''); b.remove(); var first = box.querySelector('summary'); if (first) first.focus(); }
    else setReview(true);
  });

  /* ---------- state in the address ---------- */
  function address() { var q = []; if (focusId) q.push('node=' + encodeURIComponent(focusId)); if (trail) q.push('from=' + encodeURIComponent(trail[0]), 'to=' + encodeURIComponent(trail[1])); if (showReview) q.push('review=1');
    if (focusId && group_) q.push('group=' + group_); if (pair) q.push('link=' + encodeURIComponent(pair.join('~'))); if (some(onMeans)) q.push('means=' + Object.keys(onMeans).join(',')); if (some(onProof)) q.push('proof=' + Object.keys(onProof).join(',')); if (years) q.push('years=' + years.join('to'));
    var hide = ORDER.filter(function (k) { return off[k]; }); if (hide.length) q.push('hide=' + hide.join(',')); if (mode !== 'map') q.push('view=' + mode); return '#' + q.join('&'); }
  function record(push) { var url = location.pathname + location.search + (address() === '#' ? '' : address()); history[push ? 'pushState' : 'replaceState'](null, '', url); save_(); }
  function open(id, push) {
    if (id && !byId[id]) id = null;
    if (id && !linksOf(id).length && !showReview && touching[id].some(function (l) { return l.review; })) { showReview = true; legend(); index(); }
    focusId = id; group_ = pair = null; relayout(true); renderPanel(); document.title = (id ? byId[id].name + ' | ' : '') + 'Historical Web | Our Atrocities'; record(push !== undefined || id === null);
  }
  function setReview(on) { showReview = on; legend(); index(); relayout(true); renderPanel(); record(false); }
  function readAddress(first) {
    var q = new URLSearchParams(location.hash.slice(1)); if (q.get('web')) { stage.dataset.ready = 'true'; return; } // a topic web is open: assets/js/topic-webs.js
    var id = q.get('node'); showReview = q.get('review') === '1'; trail = byId[q.get('from')] && byId[q.get('to')] ? [q.get('from'), q.get('to')] : null;
    var pick = function (name, from) { var on = {}; (q.get(name) || '').split(',').forEach(function (k) { if (Object.prototype.hasOwnProperty.call(from, k)) on[k] = 1; }); return on; }, y = /^(-?\d+)to(-?\d+)$/.exec(q.get('years') || ''), two = (q.get('link') || '').split('~'), g = (q.get('group') || '').split('.');
    onMeans = pick('means', MEANS); onProof = pick('proof', PROOF); off = pick('hide', KINDS); years = y ? [+y[1], +y[2]] : null; mode = { time: 1, list: 1 }[q.get('view')] ? q.get('view') : 'map';
    focusId = byId[id] ? id : null; if (focusId && !linksOf(focusId).length && !sifted()) showReview = true;
    pair = graph.links.some(function (l) { return same(l, { a: two[0], b: two[1] }); }) ? two : null;
    group_ = focusId && Object.prototype.hasOwnProperty.call(isRecord(byId[focusId]) ? BRANCHES : Object.assign({}, MEANS, SENSES.reduce(function (o, k) { o[k] = 1; return o; }, {})), g[0]) && (g.length === 1 || /^\d$/.test(g[1])) ? g.join('.') : null; sift(); modes();
    path = null; legend(); index(); relayout(!first); renderPanel();
    if (trail) { $('web-from').value = byId[trail[0]].name; $('web-to').value = byId[trail[1]].name; trace(); }
  }
  window.addEventListener('popstate', function () { readAddress(false); });

  /* ---------- filters, search, list ---------- */
  function legend() {
    $('web-legend').innerHTML = ORDER.map(function (k) { return '<button type="button" data-kind="' + k + '" aria-pressed="' + !off[k] + '" title="' + (off[k] ? 'Show ' : 'Hide ') + KINDS[k][0].toLowerCase() + '">' + icon(k) + SHORT[k] + '</button>'; }).join('') + (ORDER.some(function (k) { return off[k]; }) ? '<button type="button" class="web-allkinds" data-kind="all">Show all</button>' : '') + '<button type="button" class="web-review" aria-pressed="' + showReview + '" title="Links from records that are still being checked">Under review</button>';
  }
  $('web-legend').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; var k = b.dataset.kind;
    if (k) { if (k === 'all') { off = {}; k = ORDER[0]; } else off[k] = !off[k]; record(false); legend(); index(); relayout(true); renderPanel(); $('web-legend').querySelector('[data-kind="' + k + '"]').focus(); } else { setReview(!showReview); $('web-legend').querySelector('.web-review').focus(); }
  });
  /* ---------- sift: what a connection means, how strong its evidence is, and when. The first choice shows only that one. ---------- */
  function sift() {
    var line = function (k) { return '<svg viewBox="0 0 34 6" aria-hidden="true"><path d="M1 3h32" stroke-dasharray="' + ({ reported: '6 4', alleged: '1.500 4', grouping: '1.500 8' }[k] || '') + '" stroke-width="' + (k === 'listed' ? 1 : 2) + '"/></svg>'; };
    $('web-means').innerHTML = MEAN_ORDER.map(function (k) { return '<button type="button" data-means="' + k + '" aria-pressed="' + !!onMeans[k] + '" style="--m:' + MEANS[k][3] + '"><i class="is-' + k + '" aria-hidden="true"></i><b>' + MEANS[k][0] + '</b><span>' + MEANS[k][1] + '</span></button>'; }).join('');
    $('web-proof').innerHTML = Object.keys(PROOF).map(function (k) { return '<button type="button" data-prove="' + k + '" aria-pressed="' + !!onProof[k] + '" title="' + PROOF[k][1] + '">' + line(k) + PROOF[k][0] + '</button>'; }).join('');
    $('web-y1').value = years && years[0] > -9999 ? years[0] : ''; $('web-y2').value = years && years[1] < 9999 ? years[1] : ''; $('web-clear-sift').hidden = !sifted(); $('web-sift').classList.toggle('is-sifted', sifted());
  }
  function resift(push) { group_ = pair = null; sift(); index(); relayout(true); renderPanel(); if (trail) trace(); record(push); }
  $('web-sift').addEventListener('click', function (e) {
    var b = e.target.closest('[data-means],[data-prove],#web-clear-sift'); if (!b) return; var k = b.dataset.means || b.dataset.prove, on = b.dataset.means ? onMeans : onProof;
    if (!k) { onMeans = {}; onProof = {}; years = null; } else if (on[k]) delete on[k]; else on[k] = 1;
    resift(true); var again = k ? $('web-sift').querySelector(b.dataset.means ? '[data-means="' + k + '"]' : '[data-prove="' + k + '"]') : $('web-means').firstChild; again.focus({ preventScroll: true });
  });
  $('web-years').addEventListener('change', function () { var a = parseInt($('web-y1').value, 10), b = parseInt($('web-y2').value, 10); a = isNaN(a) ? -9999 : a; b = isNaN(b) ? 9999 : b; years = a === -9999 && b === 9999 ? null : [Math.min(a, b), Math.max(a, b)]; resift(true); });

  /* ---------- the same connections as a timeline beside the map, or as a plain list instead of it ---------- */
  function now_() { return focusId ? linksOf(focusId).filter(function (l) { return inGroup(l, focusId); }) : path ? path.links : graph.links.filter(linkOn); }
  function row(l, lo, wide) {
    var y = l.y, bar = y && wide ? '<i class="web-span" style="left:' + (100 * (y[0] - lo) / wide).toFixed(1) + '%;width:' + (100 * (y[1] - y[0]) / wide).toFixed(1) + '%;--m:' + MEANS[l.means][3] + '"></i>' : '';
    var text = phrase(l); return '<li><button type="button" data-link="' + graph.links.indexOf(l) + '"><b>' + (y ? OK.span(y) : 'No year') + (l.about ? ' <small>event</small>' : '') + '</b>' + (wide ? '<span class="web-track" aria-hidden="true">' + bar + '</span>' : '') + OK.chip(l.means) + '<span>' + esc(text) + '</span><small>' + PROOF[l.proof][0] + (l.stage ? '. ' + esc(l.stage) : '') + (l.review ? '. Record under review' : '') + '</small></button></li>';
  }
  function early(a, b) { return (a.y ? a.y[0] : 1e5) - (b.y ? b.y[0] : 1e5) || (a.y ? a.y[1] : 0) - (b.y ? b.y[1] : 0) || phrase(a).localeCompare(phrase(b)); }
  function side_() {
    var list = now_().slice().sort(early), box = $('web-side'), h; if (mode === 'map') { box.innerHTML = ''; return; }
    if (mode === 'time') {
      var ys = list.filter(function (l) { return l.y; }), lo = ys.length ? ys[0].y[0] : 0, hi = ys.reduce(function (m, l) { return Math.max(m, l.y[1]); }, lo), most = 0, by = {};
      if (list.length <= 60) h = '<ol class="web-line">' + list.map(function (l) { return row(l, lo, hi - lo); }).join('') + '</ol>';
      else { list.forEach(function (l) { var k = eraOf(l); (by[k] = by[k] || []).push(l); most = Math.max(most, by[k].length); }); h = Object.keys(by).map(function (k) { return '<details class="web-era" data-era="' + k + '"><summary><b>' + (ERAS[k] ? ERAS[k][2] : 'No year given') + '</b><i style="width:' + (100 * by[k].length / most * .5).toFixed(1) + '%" aria-hidden="true"></i><small>' + by[k].length + '</small></summary><ol class="web-line"></ol></details>'; }).join(''); }
      h = '<h3>In order of time</h3><p class="web-def">“Event” means the years are those of the event, because no source here dates the connection.</p>' + h; box.eras = by;
    } else h = '<h3>Every connection as text</h3><p class="web-def">The same ' + plural(list.length, 'connection', 'connections') + ' as the map, grouped by what they mean. Choose one to read its evidence.</p>' + MEAN_ORDER.map(function (k) { var rows = list.filter(function (l) { return l.means === k; }); return rows.length ? '<section><h4>' + MEANS[k][0] + ' <small>' + rows.length + '</small></h4><p class="web-def">' + MEANS[k][1] + '. ' + MEANS[k][2] + '</p><ul class="web-line">' + rows.map(function (l) { return row(l); }).join('') + '</ul></section>' : ''; }).join('');
    var held = box.scrollTop, was = box.dataset.of, of = mode + focusId + group_ + list.length; box.innerHTML = list.length ? h : '<p class="web-def">No connections match the current settings.</p>'; box.dataset.of = of; box.scrollTop = was === of ? held : 0;
  }
  $('web-side').addEventListener('toggle', function (e) { var d = e.target, k = d.dataset && d.dataset.era; if (!k || !d.open || d.querySelector('li')) return; var rows = this.eras[k], ys = rows.filter(function (l) { return l.y; }), lo = ys.length ? ys[0].y[0] : 0, hi = ys.reduce(function (m, l) { return Math.max(m, l.y[1]); }, lo); d.querySelector('ol').innerHTML = rows.map(function (l) { return row(l, lo, hi - lo); }).join(''); }, true);
  ['pointerover', 'focusin'].forEach(function (t) { $('web-side').addEventListener(t, function (e) { var b = e.target.closest('[data-link]'), l = b ? graph.links[+b.dataset.link] : null; if (l !== hot && mode === 'time') { hot = l; draw(); } }); });
  ['pointerleave', 'focusout'].forEach(function (t) { $('web-side').addEventListener(t, function () { if (hot) { hot = null; draw(); } }); });
  function modes() { stage.dataset.mode = mode; $('web-modes').querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.mode === mode)); }); $('web-side').hidden = mode === 'map'; }
  $('web-modes').addEventListener('click', function (e) { var b = e.target.closest('[data-mode]'); if (!b) return; mode = b.dataset.mode; modes(); side_(); resize(); record(false); });

  /* ---------- save this view for the Research Workspace ---------- */
  function save_() { var b = $('web-save'), on = OAWebSave.has(OAWebSave.here()); b.setAttribute('aria-pressed', String(on)); b.textContent = on ? 'Saved' : 'Save'; if (!on) $('web-saved').textContent = ''; }
  $('web-save').addEventListener('click', function () {
    var href = OAWebSave.here(), say = $('web-saved'); if (OAWebSave.has(href)) { OAWebSave.drop(href); save_(); return; }
    var title = pair ? byId[pair[0]].name + ' and ' + byId[pair[1]].name : focusId ? byId[focusId].name + (group_ ? ': ' + groupName() : '') : trail ? byId[trail[0]].name + ' to ' + byId[trail[1]].name : 'The whole archive';
    var line = [pair ? 'Why they are connected' : trail && !focusId ? 'A traced path' : plural(now_().length, 'connection', 'connections')].concat(some(onMeans) ? [Object.keys(onMeans).map(function (k) { return MEANS[k][0]; }).join(', ')] : [], some(onProof) ? [Object.keys(onProof).map(function (k) { return PROOF[k][0]; }).join(', ')] : [], years ? [(years[0] > -9999 ? 'from ' + years[0] : '') + (years[1] < 9999 ? ' up to ' + years[1] : '')] : []).join('. ');
    var ok = OAWebSave.add({ href: href, title: title, line: line.trim() }); save_(); say.innerHTML = ok ? 'Saved in this browser. <a href="workspace.html#investigations">See your investigations</a>' : 'This browser could not save it.';
  });

  /* ---------- a directory of institutions ---------- */
  function directory() {
    var KIND = ['organization', 'corporation', 'military', 'investigation', 'government', 'movement'], NAME = { investigation: 'Courts and inquiries' };
    $('web-directory').innerHTML = KIND.map(function (k, i) {
      var set = graph.nodes.filter(function (n) { return n.kind === k && !isRecord(n); }).sort(function (a, b) { return a.name.localeCompare(b.name); }); if (!set.length) return '';
      return '<details' + (i ? '' : ' open') + '><summary>' + icon(k) + (NAME[k] || KINDS[k][0]) + ' <small>' + set.length + '</small></summary><ul>' + set.map(function (n) { var c = {}; touching[n.id].forEach(function (l) { var k = sense(l, n.id); c[k] = (c[k] || 0) + 1; }); return '<li><button type="button" data-open="' + esc(n.id) + '"><b>' + esc(n.name) + '</b>' + (/^Named in archive records/.test(n.about) ? '' : '<span>' + esc(n.about) + '</span>') + '<small>' + SENSES.filter(function (m) { return c[m]; }).map(function (m) { return senseName(m) + ' ' + c[m]; }).join(', ') + '</small></button></li>'; }).join('') + '</ul></details>';
    }).join('');
  }
  // Theia runs all three boxes here: find an entry, and the two ends of a trace.
  var entries = [];
  function entry(text) { return window.Theia.rankList(text, entries, function (e) { return Math.min(10, touching[e.ref].length); }).items[0]; }
  function wireBoxes() {
    entries = graph.nodes.map(function (n) { return { ref: n.id, name: n.name, find: n.about || '', kind: n.kind }; });
    var opt = function (choose) { return { list: function () { return entries; }, max: 6, icon: function (e) { return icon(e.kind); }, small: function (e) { return KINDS[e.kind][1]; }, choose: choose }; };
    OAConnect.wire($('web-query'), $('web-suggest'), opt(function (e) { open(e.ref, true); panel.focus({ preventScroll: true }); }));
    [['web-from', 'web-to'], ['web-to', null]].forEach(function (x) { OAConnect.wire($(x[0]), $(x[0] + '-list'), opt(function (e) { var from = $('web-from'), to = $('web-to'); $(x[0]).value = e.name; if (x[1] && !to.value) to.focus(); else if (from.value && to.value) { var a = chosen(from), b = chosen(to); if (a && b && a !== b) follow(a.id, b.id); } })); });
  }
  function index() {
    var list = graph.nodes.filter(function (n) { return linksOf(n.id).length; });
    $('web-index').innerHTML = ORDER.map(function (k) { var set = list.filter(function (n) { return n.kind === k; }).sort(function (a, b) { return a.name.localeCompare(b.name); }); return set.length ? '<h3>' + KINDS[k][0] + '</h3><ul>' + set.map(function (n) { return '<li><button type="button" class="web-linkbtn" data-open="' + esc(n.id) + '">' + esc(n.name) + '</button> <span class="muted">' + linksOf(n.id).length + '</span></li>'; }).join('') + '</ul>' : ''; }).join('');
  }

  /* ---------- trace: cheapest route, where very connected entries cost more to pass through ---------- */
  function route(from, to) {
    var cost = {}, via = {}, done = {}, open_ = [from]; cost[from] = 0;
    while (open_.length) {
      open_.sort(function (a, b) { return cost[a] - cost[b]; }); var id = open_.shift(); if (done[id]) continue; done[id] = 1; if (id === to) break;
      var toll = id === from ? 0 : touching[id].length > 60 ? 7 : byId[id].kind === 'government' ? 2 : 0;
      linksOf(id).forEach(function (l) { var o = other(l, id).id, c = cost[id] + 1 + toll; if (cost[o] === undefined || c < cost[o]) { cost[o] = c; via[o] = l; open_.push(o); } });
    }
    if (cost[to] === undefined) return null;
    var steps = [], at = to; while (at !== from) { steps.unshift([via[at], at]); at = other(via[at], at).id; } return steps;
  }
  function chain(from, steps) {
    return '<ol class="web-chain"><li><button type="button" class="web-linkbtn" data-open="' + esc(from) + '">' + esc(byId[from].name) + '</button>' + steps.map(function (s) { return linkRow(s[0], null) + '</li><li><button type="button" class="web-linkbtn" data-open="' + esc(s[1]) + '">' + esc(byId[s[1]].name) + '</button>'; }).join('') + '</li></ol>';
  }
  function through(steps) { // the entries between the two ends, as words
    var mid = steps.slice(0, -1).map(function (s) { return byId[s[1]].name; });
    return mid.length ? ' through ' + (mid.length > 1 ? mid.slice(0, -1).join(', ') + ' and ' : '') + mid[mid.length - 1] : ' directly';
  }
  function trace() {
    var from = trail[0], to = trail[1], out = $('web-trace-result'), steps = route(from, to), names = esc(byId[from].name) + ' and ' + esc(byId[to].name);
    picking = null; $('web-pick').setAttribute('aria-pressed', 'false'); path = null;
    if (!steps) { out.innerHTML = '<p class="web-answer">No documented route joins ' + names + '.</p><p class="muted">' + (showReview ? '' : '<button type="button" class="web-linkbtn" data-review>Include records under review</button> and trace again. ') + 'The archive may have a gap. This is not evidence that no connection exists.</p>'; draw(); heading(); return; }
    var on = {}; on[from] = 1; steps.forEach(function (s) { on[s[1]] = 1; }); path = { on: on, links: steps.map(function (s) { return s[0]; }), steps: steps };
    var broad = steps.slice(0, -1).filter(function (s) { return byId[s[1]].kind === 'government'; })[0];
    out.innerHTML = '<p class="web-answer">The records link <b>' + esc(byId[from].name) + '</b> and <b>' + esc(byId[to].name) + '</b>' + esc(through(steps)) + '.</p>' + (broad ? '<p class="web-weak">This is a weak link: it runs through ' + esc(byId[broad[1]].name) + ', which connects to almost everything.</p>' : '') +
      '<p class="muted">' + plural(steps.length, 'documented step', 'documented steps') + '. Each step stands on its own. A chain of steps does not show that the two ends knew of, helped or caused each other. <button type="button" class="web-linkbtn" id="web-clear">Clear the path</button></p>';
    if (!focusId) { var kept = shown.filter(function (n) { return on[n.id]; }); if (kept.length) lookAt(kept); renderPanel(); }
    if (mode !== 'map') side_(); draw(); heading();
  }
  function lookAt(list) { // move the map so these entries fill it
    var xs = list.map(function (n) { return n.tx; }), ys = list.map(function (n) { return n.ty; }), x0 = Math.min.apply(0, xs), x1 = Math.max.apply(0, xs), y0 = Math.min.apply(0, ys), y1 = Math.max.apply(0, ys);
    cam = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, k: Math.max(home.k, Math.min(home.k * 5, (W - Math.min(320, W * .4)) / Math.max(1, x1 - x0), (H - 120) / Math.max(1, y1 - y0))) };
  }
  function clearPath() { trail = path = null; $('web-from').value = $('web-to').value = ''; $('web-trace-result').innerHTML = ''; renderPanel(); cam = { x: home.x, y: home.y, k: home.k }; draw(); heading(); record(false); }
  function follow(a, b) { // trace two entries, and light the path on the whole map
    trail = [a, b]; $('web-from').value = byId[a].name; $('web-to').value = byId[b].name; pair = null; if (focusId) { focusId = group_ = null; relayout(false); renderPanel(); }
    trace(); record(true);
  }
  function pickEnd(id) {
    if (!picking.length) { picking = [id]; $('web-from').value = byId[id].name; heading(); }
    else if (picking[0] !== id) follow(picking[0], id);
  }
  $('web-pick').addEventListener('click', function () {
    var on = !picking; if (on) { clearPath(); if (focusId) open(null); } picking = on ? [] : null; this.setAttribute('aria-pressed', String(on)); heading();
    if (on) { stage.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' }); }
  });
  $('web-swap').addEventListener('click', function () { var a = $('web-from').value; $('web-from').value = $('web-to').value; $('web-to').value = a; if (trail) follow(trail[1], trail[0]); });
  $('web-examples').addEventListener('click', function (e) { var b = e.target.closest('[data-ex]'); if (b) { var x = EXAMPLES[+b.dataset.ex]; follow(x[0], x[1]); } });
  $('web-trace-result').addEventListener('click', function (e) { if (e.target.id === 'web-clear') { clearPath(); $('web-from').focus({ preventScroll: true }); } });
  function chosen(input) { var exact = graph.nodes.find(function (n) { return fold(n.name) === fold(input.value.trim()); }) || byId[(entry(input.value) || {}).ref]; if (exact) input.value = exact.name; return exact; }
  $('web-trace-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var a = chosen($('web-from')), b = chosen($('web-to')), out = $('web-trace-result');
    if (!a || !b) { out.innerHTML = '<p>No entry matches “' + esc((a ? $('web-to') : $('web-from')).value) + '”. Choose a name from the suggestions.</p>'; return; }
    if (a === b) { out.innerHTML = '<p>Choose two different entries.</p>'; return; }
    follow(a.id, b.id);
  });

  var load = function (u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); };
  Promise.all([load('data/web.json'), load('data/web-details.json')]).then(function (x) {
    var g = x[0]; details = x[1].records; graph = g; g.nodes.forEach(function (n) { byId[n.id] = n; touching[n.id] = []; });
    g.links.forEach(function (l) { touching[l.a].push(l); touching[l.b].push(l); });
    wireBoxes(); $('web-examples').innerHTML = 'Or try ' + EXAMPLES.map(function (x, i) { return byId[x[0]] && byId[x[1]] ? '<button type="button" data-ex="' + i + '">' + esc(x[2]) + '</button>' : ''; }).join('');
    legend(); directory(); resize(); readAddress(true);
    if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas); else window.addEventListener('resize', resize);
    window.OAWeb = { route: route, graph: g, still: function () { return tween === null && !frame && !working; }, at: function (id) { var n = byId[id], r = canvas.getBoundingClientRect(); return [r.left + sx(n.tx), r.top + sy(n.ty)]; } };
  }).catch(function (e) { console.error(e); $('web-heading').textContent = 'The web could not load.'; panel.innerHTML = '<h2>The web could not load</h2><p class="web-about">Check your connection and reload the page. Every record is still in the <a href="index.html">Evidence Vault</a>.</p>'; });
})();
