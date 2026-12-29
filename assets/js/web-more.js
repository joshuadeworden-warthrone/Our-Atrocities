/* Three extras for the topic webs: the index web, comparing two webs, and saving a web as a picture or a source list.
   topic-webs.js hands over its drawing tools through OAWebMore.start(kit). */
(function () {
  'use strict';
  var kit, esc, data, webs, GOLD = '#d1ae75', colours = window.OAWebKinds.colours;
  var $ = function (id) { return document.getElementById(id); };
  var SHORE = 'https://joshuadeworden-warthrone.github.io/Our-Atrocities/';

  var ICONS = { 'follow-the-money': 'corporation', monopolies: 'corporation', 'who-owns-the-media': 'organization', 'jeffrey-epstein': 'investigation', 'cia-coups': 'government', 'slavery-to-jim-crow': 'law', 'civil-rights-movement': 'movement', 'europe-money': 'corporation', 'revolving-door': 'person' };

  /* ---------- the index: every web as a point ---------- */
  function group(w, war) { return !war ? (/slavery|rights/.test(w.id) ? 'Freedom and rights' : 'Money and power') : war < 1900 ? 'Early wars' : war < 1954 ? 'World wars and Korea' : 'Vietnam to Iraq'; }
  function indexWeb() {
    var started = {}, strands = {}, order = ['Money and power', 'Early wars', 'World wars and Korea', 'Vietnam to Iraq', 'Freedom and rights'];
    data.chain.stops.forEach(function (s) { if (s.web) started[s.web] = s.year; });
    data.webs.forEach(function (w) { var g = group(w, started[w.id]); (strands[g] = strands[g] || []).push({ id: w.id, name: w.title, kind: ICONS[w.id] || 'event', war: !!started[w.id], when: w.when, year: +w.when.slice(0, 4), says: w.question, web: w.id, ev: [] }); });
    return { id: 'all-webs', index: true, title: 'How the webs link', when: data.webs.length + ' webs', question: 'Where does one story run into another?',
      short: 'Each point here is a whole web. A thread means the two webs share a person or event, or that a documented step leads from one to the other. Webs with no thread have no shared point in the archive yet.',
      strands: order.map(function (g) { return { name: g, points: strands[g] }; }),
      ties: data.pairs.map(function (p) { return { a: p.a, b: p.b, says: p.says, pair: p, ev: proofOf(p) }; }) };
  }
  function proofOf(p) { // the quotes behind a link between two webs
    var ev = []; (p.threads || []).forEach(function (i) { ev = ev.concat(data.chain.threads[i].ev); });
    if (!ev.length && p.shared) ev = [webs[p.a].points[p.shared[0].a].ev[0], webs[p.b].points[p.shared[0].b].ev[0]];
    if (!ev.length) ev = webs[p.leads[0][0]].points[p.leads[0][1]].ev.slice(0, 1);
    return ev;
  }
  function pairOf(a, b) { return data.pairs.filter(function (p) { return (p.a === a && p.b === b) || (p.a === b && p.b === a); })[0]; }

  /* ---------- compare ---------- */
  function both(a, b) { // [name, point in a, point in b]
    var p = pairOf(a, b); return p && p.shared ? p.shared.map(function (s) { return p.a === a ? [s.name, s.a, s.b] : [s.name, s.b, s.a]; }) : [];
  }
  function half(w, on, W, H, dx, dy) {
    var plan = kit.radial(w, W, H, function (p) { return on[p.id] ? [132, 44] : [15, 15]; }), at = {}, dim = '', bright = '';
    w.strands.forEach(function (st, i) {
      var k = plan.spokes[i], hub = [W / 2 + dx, H / 2 + dy], knee = [k.x + dx, k.y + dy];
      dim += '<path d="M' + hub + 'L' + knee + '" stroke="' + GOLD + '" stroke-opacity=".32"/>';
      st.points.forEach(function (p) {
        var q = [plan.points[p.id][0] + dx, plan.points[p.id][1] + dy - 19], c = colours[p.kind]; at[p.id] = q;
        var line = '<path d="' + kit.bow(knee, q, .1).d + '" stroke="' + c + '"';
        if (!on[p.id]) { dim += line + ' stroke-opacity=".22"/><circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="4" fill="' + c + '" fill-opacity=".38"><title>' + esc(p.name) + '</title></circle>'; return; }
        bright += line + ' stroke-width="2"/><a href="#web=' + w.id + '&amp;point=' + encodeURIComponent(p.id) + '"><circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="8.5" fill="' + c + '" stroke="#10100f" stroke-width="4"/><text x="' + q[0].toFixed(1) + '" y="' + (q[1] + 25).toFixed(1) + '">' + esc(p.name) + '</text></a>';
      });
    });
    return { at: at, dim: dim + '<circle cx="' + (W / 2 + dx) + '" cy="' + (H / 2 + dy) + '" r="8" fill="#f0dcb0"/>', bright: bright };
  }
  function drawing(a, b, list, tall) {
    var W = tall ? 380 : 590, H = tall ? 400 : 470, on = [{}, {}]; list.forEach(function (s) { on[0][s[1]] = on[1][s[2]] = 1; });
    var one = half(webs[a], on[0], W, H, 0, 0), two = half(webs[b], on[1], W, H, tall ? 0 : W + 40, tall ? H + 30 : 0);
    var ties = list.map(function (s) { var p = one.at[s[1]], q = two.at[s[2]]; return '<path class="tw-bridge" pathLength="1" d="' + kit.bow(p, q, tall ? .12 : -.09).d + '"/>'; }).join('');
    return '<svg viewBox="0 0 ' + (tall ? W : W * 2 + 40) + ' ' + (tall ? H * 2 + 30 : H) + '" fill="none" role="img" aria-label="' + esc(webs[a].title + ' and ' + webs[b].title + ', with ' + list.length + ' shared points joined') + '">' + one.dim + two.dim + ties + one.bright + two.bright + '</svg>';
  }
  function choice(id, value, other) { return '<select id="' + id + '" aria-label="' + (id === 'tw-cmp-a' ? 'First web' : 'Second web') + '">' + data.webs.map(function (w) { return '<option value="' + w.id + '"' + (w.id === value ? ' selected' : '') + (w.id === other ? ' disabled' : '') + '>' + esc(w.title) + '</option>'; }).join('') + '</select>'; }
  function side(w, id) { var p = webs[w].points[id]; return '<div><small>' + esc(webs[w].title) + '</small><b><a href="#web=' + w + '&amp;point=' + encodeURIComponent(id) + '">' + esc(p.name) + '</a></b><p>' + esc(p.says) + '</p><details><summary>Read the evidence</summary>' + kit.evidence(p.ev) + '</details></div>'; }
  function bestFor(id) { // the web that shares the most with this one
    var best = null, most = 0; data.pairs.forEach(function (p) { if (p.a !== id && p.b !== id) return; var n = (p.shared || []).length * 3 + (p.threads || []).length * 2 + (p.leads || []).length; if (n > most) { most = n; best = p.a === id ? p.b : p.a; } });
    return best || data.webs.filter(function (w) { return w.id !== id; })[0].id;
  }
  function compare(a, b) {
    if (!webs[a] || webs[a].chain || webs[a].index) a = 'cia-coups'; if (!webs[b] || webs[b].chain || webs[b].index || a === b) b = bestFor(a);
    var list = both(a, b), pair = pairOf(a, b), box = $('tw-compare'), h, tall = window.matchMedia('(max-width: 760px)').matches;
    var docs = kit.documents(webs[a]).map(function (d) { return [d, kit.documents(webs[b]).filter(function (e) { return e.u === d.u; })[0]]; }).filter(function (x) { return x[1]; });
    var steps = pair ? (pair.threads || []).map(function (i) { var t = data.chain.threads[i]; return '<li><p>' + esc(t.says) + '</p><details><summary>Read the evidence</summary>' + kit.evidence(t.ev) + '</details></li>'; }).concat((pair.leads || []).map(function (l) { var p = webs[l[0]].points[l[1]]; return '<li><p><a href="#web=' + l[0] + '&amp;point=' + encodeURIComponent(l[1]) + '">' + esc(p.name) + '</a> in ' + esc(webs[l[0]].title) + ': ' + esc(p.says) + '</p><details><summary>Read the evidence</summary>' + kit.evidence(p.ev) + '</details></li>'; })) : [];
    h = '<div class="tw-cmp-bar"><a class="btn" href="#">All webs</a><h1>Compare two webs</h1></div><div class="tw-cmp-pick">' + choice('tw-cmp-a', a, b) + '<span>and</span>' + choice('tw-cmp-b', b, a) + '</div><div class="tw-cmp-stage">' + drawing(a, b, list, tall) + '</div>';
    h += '<div class="tw-cmp-text">' + (list.length ? '<h2>' + (list.length === 1 ? 'One point is' : list.length + ' points are') + ' in both</h2><div class="tw-cmp-list">' + list.map(function (s) { return '<article>' + side(a, s[1]) + side(b, s[2]) + '</article>'; }).join('') + '</div>' : '<h2>No point is in both</h2><p>' + (steps.length || docs.length ? 'They still connect in the ways below.' : 'The archive has no documented link between these two. It may have a gap, or there may be none.') + '</p>') +
      (steps.length ? '<h2>One leads to the other</h2><ul class="tw-cmp-steps">' + steps.join('') + '</ul>' : '') +
      (docs.length ? '<h2>Sources both rest on</h2><ul class="tw-cmp-docs">' + docs.map(function (d) { return '<li><a href="' + esc(d[0].u) + '"' + (d[0].local ? '' : ' target="_blank" rel="noopener"') + '>' + esc(d[0].t) + '</a></li>'; }).join('') + '</ul>' : '') + '<p class="tw-note">Sharing a person or event does not show that two stories have one cause or were planned together.</p></div>';
    box.innerHTML = h; box.hidden = false;
    ['tw-cmp-a', 'tw-cmp-b'].forEach(function (id) { $(id).addEventListener('change', function () { history.pushState(null, '', '#compare=' + $('tw-cmp-a').value + ',' + $('tw-cmp-b').value); compare($('tw-cmp-a').value, $('tw-cmp-b').value); $(id).focus(); }); });
    document.title = webs[a].title + ' and ' + webs[b].title + ' | Historical Web | Our Atrocities';
  }

  /* ---------- save ---------- */
  function numbered(w) { // every source once, in the order the points use them
    var docs = kit.documents(w), at = {}, list = [];
    Object.keys(w.points).forEach(function (id) { at[id] = []; docs.forEach(function (d) { if (!d.on[id]) return; var n = list.indexOf(d); if (n < 0) n = list.push(d) - 1; at[id].push(n + 1); }); at[id].sort(function (a, b) { return a - b; }); });
    if (w.chain) w.ties.forEach(function (t) { t.ev.forEach(function (v) { v.s.forEach(function (d) { if (!list.some(function (x) { return x.u === d.u; })) list.push(d); }); }); }); // in the chain of wars the threads carry the sources
    return { at: at, list: list };
  }
  function address(w) { return location.origin.indexOf('127.0.0.1') > 0 || !/^https/.test(location.origin) ? SHORE + 'web.html#web=' + w.id : location.origin + location.pathname + '#web=' + w.id; }
  function full(u) { return /^https?:/.test(u) ? u : address({ id: '' }).replace(/web\.html.*/, '') + u; }
  function stopped(d) { return (d.t + (d.p ? '. ' + d.p : '') + '.').replace(/\.\./g, '.'); }
  function today() { return new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }); }
  function download(blob, name) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000); }
  function saveList(w) {
    var n = numbered(w), PROOF = kit.proof, out = [w.title, w.question, address(w), 'Saved from Our Atrocities on ' + today() + '.', '', 'SOURCES', ''];
    n.list.forEach(function (d, i) { out.push('[' + (i + 1) + '] ' + stopped(d) + ' ' + full(d.u) + (d.a ? ' Saved copy: ' + d.a : '')); });
    out.push('', 'POINTS AND THEIR EVIDENCE');
    w.strands.forEach(function (s) { out.push('', '== ' + s.name + ' =='); s.points.forEach(function (p) { out.push('', p.name + (p.when ? ' (' + p.when + ')' : ''), p.says || ''); if (p.proof) out.push(PROOF[p.proof][0] + '. Sources: ' + n.at[p.id].map(function (x) { return '[' + x + ']'; }).join(' ')); p.ev.forEach(function (v) { out.push('  "' + v.q + '"'); }); }); });
    if (w.ties.length) { out.push('', '== Threads =='); w.ties.forEach(function (t) { out.push('', w.points[t.a].name + ' to ' + w.points[t.b].name, t.says); t.ev.forEach(function (v) { out.push('  "' + v.q + '"' + (v.s && v.s.length && !v.whole ? ' ' + v.s[0].t + '. ' + v.s[0].u : v.rec ? ' ' + v.name + '. ' + full('events/' + v.rec + '.html') : '')); }); }); }
    out.push('', 'A connection is not proof of guilt, coordination or conspiracy.');
    download(new Blob(['\ufeff' + out.join('\r\n')], { type: 'text/plain;charset=utf-8' }), w.id + '-sources.txt');
  }
  function picture(src) { return new Promise(function (done) { var i = new Image(); i.onload = function () { done(i); }; i.onerror = function () { done(null); }; i.src = src; }); }
  function wrap(c, text, width) { var lines = [], line = ''; String(text).split(' ').forEach(function (word) { var next = line ? line + ' ' + word : word; if (line && c.measureText(next).width > width) { lines.push(line); line = word; } else line = next; }); if (line) lines.push(line); return lines; }
  // Only the first family is ours to wait for: a stand-in that this device lacks must not stop the picture.
  function font(size, list) { return document.fonts ? document.fonts.load(size + list.split(',')[0]).catch(function () {}) : null; }
  function savePicture(w) {
    var css = getComputedStyle(document.querySelector('.web-main') || document.body), SERIF = css.getPropertyValue('--serif') || 'Georgia,serif', SANS = css.getPropertyValue('--sans') || 'sans-serif';
    var W = 1800, TOP = 190, n = numbered(w), icons = {}, faces = {}, jobs = [font('600 20px ', SERIF), font('500 16px ', SANS)];
    Object.keys(w.points).forEach(function (id) { var p = w.points[id], k = p.war ? 'war' : p.kind, colour = colour_(p); if (p.face) jobs.push(picture(p.face).then(function (i) { faces[id] = i; })); if (!icons[k + colour]) { icons[k + colour] = true; jobs.push(picture('data:image/svg+xml,' + encodeURIComponent(kit.glyph(k).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" fill="none" stroke="' + colour + '" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" '))).then(function (i) { icons[k + colour] = i; })); } });
    function colour_(p) { return p.hinge ? '#b8aea0' : p.war || w.index ? GOLD : colours[p.kind]; }
    return Promise.all(jobs).then(function () {
      var cv = document.createElement('canvas'), c = cv.getContext('2d'), label = {}, area = 0; cv.width = W;
      var NAME = '600 19px ' + SERIF, SMALL = '500 14px ' + SANS;
      Object.keys(w.points).forEach(function (id) { var p = w.points[id]; c.font = NAME; var l = label[id] = { name: wrap(c, p.name, 165), refs: n.at[id].length ? '[' + n.at[id].slice(0, 4).join(', ') + (n.at[id].length > 4 ? ' +' : '') + ']' : '' }; l.w = Math.max.apply(null, l.name.map(function (t) { return c.measureText(t).width; }).concat(110)); l.h = 58 + l.name.length * 22 + 18 + (p.amount ? 20 : 0); area += (l.w + 14) * (l.h + 10); });
      var H = Math.round(w.chain ? 1000 : Math.max(1050, (area + 90000) / .5 / W)), plan = w.chain ? kit.winding(w, W, H) : kit.radial(w, W, H, function (p) { return [label[p.id].w, label[p.id].h]; });
      c.font = '500 14px ' + SANS;
      var COL = 3, colW = (W - 120 - 40 * (COL - 1)) / COL, notes = n.list.map(function (d, i) { return wrap(c, '[' + (i + 1) + '] ' + stopped(d), colW); });
      var rows = notes.reduce(function (s, l) { return s + l.length * 19 + 7; }, 0), listH = notes.length ? Math.ceil(rows / COL) + 70 : 0, END = TOP + H + 30;
      cv.height = END + listH + 150; c = cv.getContext('2d');
      c.fillStyle = '#0b0b0a'; c.fillRect(0, 0, W, cv.height);
      var glow = c.createRadialGradient(W / 2, TOP + H / 2, 0, W / 2, TOP + H / 2, W * .55); glow.addColorStop(0, '#27241f'); glow.addColorStop(.6, '#171614'); glow.addColorStop(1, '#0b0b0a'); c.fillStyle = glow; c.fillRect(0, TOP, W, H);
      c.textBaseline = 'alphabetic'; c.fillStyle = GOLD; c.font = '600 17px ' + SANS; c.fillText('OUR ATROCITIES  ·  HISTORICAL WEB', 60, 58);
      c.fillStyle = '#f0eee8'; c.font = '600 50px ' + SERIF; c.fillText(w.title, 60, 116); c.fillStyle = '#c7beb1'; c.font = '500 21px ' + SANS; c.fillText(w.question, 60, 154);
      c.save(); c.translate(0, TOP);
      var path = function (d, colour, width, dash, alpha) { c.save(); c.globalAlpha = alpha; c.strokeStyle = colour; c.lineWidth = width; c.setLineDash(dash || []); if (dash && dash[0] < 2) c.lineCap = 'round'; c.stroke(new Path2D(d)); c.restore(); };
      var dash = function (p, wide) { return p === 'reported' ? [wide * 1.6 + 6, wide + 5] : p === 'alleged' ? [.1, Math.max(7, wide * 2.2)] : null; };
      if (!w.chain) w.strands.forEach(function (s, i) { var k = plan.spokes[i]; path('M' + plan.hub.join(' ') + 'L' + k.x + ' ' + k.y, GOLD, 1.8, null, .6); s.points.forEach(function (p) { var q = plan.points[p.id], wide = p.usd ? kit.girth(p) : 1.8; path(kit.bow([k.x, k.y], q, (q[0] - k.x) * (q[1] - k.y) > 0 ? .09 : -.09).d, colour_(p), wide, dash(p.proof, wide), p.usd ? .45 : .75); }); });
      w.ties.forEach(function (t, i) { path(kit.bow(plan.points[t.a], plan.points[t.b], w.chain ? (i % 2 ? .2 : -.2) : .16).d, '#f0dcb0', 1.8, dash(t.proof, 1.8), .7); });
      var tag = function (x, y, text, font, pad) { c.font = font; var wide = c.measureText(text).width + pad * 2; c.fillStyle = '#161513'; c.strokeStyle = '#6f6147'; c.lineWidth = 1.2; c.beginPath(); if (c.roundRect) c.roundRect(x - wide / 2, y - 17, wide, 34, 6); else c.rect(x - wide / 2, y - 17, wide, 34); c.fill(); c.stroke(); c.fillStyle = '#f0dcb0'; c.textAlign = 'center'; c.fillText(text, x, y + 6); };
      c.textAlign = 'center';
      Object.keys(w.points).forEach(function (id) {
        var p = w.points[id], q = plan.points[id], l = label[id], colour = colour_(p), y = q[1] + 45, face = faces[id], icon = icons[(p.war ? 'war' : p.kind) + colour];
        c.fillStyle = '#10100fb8'; c.fillRect(q[0] - l.w / 2 - 4, q[1] + 27, l.w + 8, l.h - 56);
        c.beginPath(); c.arc(q[0], q[1], 24, 0, 7); c.fillStyle = '#161513'; c.fill(); c.lineWidth = 6; c.strokeStyle = '#10100f'; c.stroke();
        if (face) { c.save(); c.beginPath(); c.arc(q[0], q[1], 23, 0, 7); c.clip(); var s = 48 / Math.min(face.width, face.height); c.drawImage(face, q[0] - face.width * s / 2, q[1] - 24 - (face.height * s - 48) * .18, face.width * s, face.height * s); c.restore(); }
        else if (icon && icon !== true) c.drawImage(icon, q[0] - 13, q[1] - 13, 26, 26);
        c.beginPath(); c.arc(q[0], q[1], 24, 0, 7); c.lineWidth = 1.8; c.strokeStyle = colour; c.stroke();
        c.font = NAME; c.fillStyle = '#f0eee8'; l.name.forEach(function (t) { c.fillText(t, q[0], y); y += 22; });
        c.font = SMALL; c.fillStyle = '#c7beb1'; c.fillText([p.when, l.refs].filter(Boolean).join('  '), q[0], y - 3); if (p.amount) { c.fillStyle = '#f0cf93'; c.font = '600 15px ' + SANS; c.fillText(p.amount, q[0], y + 16); }
      });
      if (!w.chain) { w.strands.forEach(function (s, i) { tag(plan.spokes[i].x, plan.spokes[i].y, s.name, '600 16px ' + SANS, 13); }); tag(plan.hub[0], plan.hub[1], w.title, '600 24px ' + SERIF, 24); }
      c.restore(); c.textAlign = 'left';
      if (notes.length) { c.fillStyle = '#f0eee8'; c.font = '600 26px ' + SERIF; c.fillText('Sources', 60, END + 22); c.font = '500 14px ' + SANS; c.fillStyle = '#c7beb1'; var x = 60, y = END + 54, room = END + listH; notes.forEach(function (l) { if (y + l.length * 19 > room + 12 && x + colW + 40 < W - 60) { x += colW + 40; y = END + 54; } l.forEach(function (t) { c.fillText(t, x, y); y += 19; }); y += 7; }); }
      var foot = cv.height - 62; c.strokeStyle = '#443e36'; c.lineWidth = 1; c.beginPath(); c.moveTo(60, foot - 26); c.lineTo(W - 60, foot - 26); c.stroke();
      c.font = '500 16px ' + SANS; c.fillStyle = '#c7beb1'; c.fillText((w.index ? '' : 'Solid line: official record. Dashed: reported. Dotted: alleged. ') + 'A connection is not proof of guilt, coordination or conspiracy.', 60, foot + 4); c.fillStyle = GOLD; c.fillText(address(w) + '  ·  Saved ' + today(), 60, foot + 30);
      return new Promise(function (done, fail) { cv.toBlob(function (b) { if (!b) return fail(new Error('no picture')); download(b, w.id + '.png'); done(); }, 'image/png'); });
    });
  }

  window.OAWebMore = { start: function (k) { kit = k; esc = k.esc; data = k.data; webs = k.webs; }, index: indexWeb, compare: compare, best: bestFor, pair: pairOf, savePicture: savePicture, saveList: saveList };
})();
