/* Historical Reconstruction: play the borders through time, follow one power, read the history of one place, and color
   the land by who ruled it, how it was held or its political system. It draws nothing itself: borders.js draws the map,
   and this file says what to color and which year to show. The data and its limits are described in docs/borders.md. */
(function () {
  'use strict';
  var B = window.OABorders, H = B.hooks(), $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var T = function (s) { return window.OAPrefs && window.OAPrefs.t ? window.OAPrefs.t(s) : s; };
  var turn = false, NOW = new Date().getFullYear(), panel = null, open = false, by = 'power', follow = null, spot = null, today = false, versus = NOW, timer = 0, playing = false;
  var powers = null, regimes = null, cores = [], heldBy = {}, data = B.current(), wantFollow = '';

  /* ---------- What the colors mean ---------- */
  var REGIME = [
    ['Closed autocracy', '#d95926', 'No multiparty elections for the head of government or the parliament.'],
    ['Electoral autocracy', '#e9a27f', 'Elections were held, but they were not free and fair.'],
    ['Electoral democracy', '#8fbbea', 'Free and fair multiparty elections.'],
    ['Liberal democracy', '#2f78cf', 'Free and fair elections, with courts, rights and a parliament that limit the government.']];
  var HOLD = {
    self: ['Ruled itself', '#199e70', 'The source lists it as a state of its own.'],
    part: ['Part of a larger power', '#9085e9', 'A colony, a territory, a mandate or a member of an empire.'],
    occ: ['Military occupation', '#d95926', 'Held by military occupation, or annexed without general recognition.'],
    dis: ['In dispute', '#8a857c', 'Control or status in dispute.']};
  // Some colonies stand in the older source with no ruler. data/borders/powers.json names the power that held them.
  function ruler(p) { return p.ruler || heldBy[p.name] || ''; }
  function held(p) { return p.status || (ruler(p) && cores.indexOf(p.name) === -1 ? 'part' : 'self'); }
  // The rating of a state in one year. The last rated year stands for the years after it, and the panel says so.
  function rating(p, y) {
    if (!regimes || y < regimes.first || held(p) === 'part' || p.status === 'occ') return null;
    var at = Math.min(y, regimes.last), row = (regimes.names[p.name] || []).find(function (r) { return r[0] <= at && r[1] >= at; });
    return row ? row[2] : null;
  }
  function follows(p) { return follow && (follow.names.indexOf(p.ruler || p.name) !== -1 || follow.names.indexOf(p.name) !== -1); }
  function rgba(hex, a) { return 'rgba(' + [1, 3, 5].map(function (i) { return parseInt(hex.substr(i, 2), 16); }).join(',') + ',' + a + ')'; }
  function colors(p) {
    if (follow && !follows(p)) return { globe: 'rgba(120,114,104,.10)', flat: '#2a2825' };
    if (by === 'power') return follow ? { globe: rgba('#e0a458', .58), flat: '#a3743a' } : null;
    var hex;
    if (by === 'hold') hex = HOLD[held(p)][1];
    else {
      var on = B.current(), r = rating(p, on ? on.year : 0);
      hex = r != null ? REGIME[r][1] : '';
      if (!hex) return held(p) === 'self' || p.status === 'dis' ? { globe: 'rgba(120,114,104,.22)', flat: '#3a3733' } : { globe: rgba(HOLD.part[1], .3), flat: '#4b4768' };
    }
    return { globe: rgba(hex, .5), flat: 'color-mix(in srgb,' + hex + ' 62%,#171614)' };
  }
  function paint() { B.paint(by === 'power' && !follow ? null : colors); }

  /* ---------- Words ---------- */
  function area(km) {
    if (!km) return '';
    var say = function (n) { return n >= 1e6 ? (n / 1e6).toFixed(1).replace(/\.0$/, '') + ' ' + T('million') : Math.round(n).toLocaleString('en-US'); };
    var step = Math.pow(10, Math.max(0, Math.floor(Math.log(km * .3861) / Math.LN10) - 1));
    return T('about') + ' ' + say(km) + ' km² (' + say(Math.round(km * .3861 / step) * step) + ' ' + T('square miles') + ')';
  }
  function span(a, b) { return a === b ? B.format(a) : B.format(a) + ' – ' + (b >= NOW ? T('today') : B.format(b)); }
  var SURE = [
    ['Today’s outlines', 'From 1946 the shapes are present-day outlines, grouped by who governed them on each date. Occupied and disputed land is striped, and its note names the sources.'],
    ['Approximate', 'The lines follow the source’s own maps of 1800 to 1945. Many were agreed by treaty, but the source gives no margin of error.'],
    ['Rough', 'Before 1800 most borders were zones, not lines. The lines are drawn soft because no one can say exactly where they ran.'],
    ['A sketch', 'Before 1500 the source draws a new map only every few decades. Read these shapes as areas of influence, not borders.']];

  /* ---------- The panel ---------- */
  function build() {
    panel = document.createElement('aside'); panel.id = 'oa-recon'; panel.className = 'oa-recon'; panel.hidden = true; panel.tabIndex = -1;
    panel.setAttribute('aria-label', T('Historical Reconstruction'));
    panel.innerHTML = '<header><div><h2>' + esc(T('Historical Reconstruction')) + '</h2><p>' + esc(T('How borders, empires and governments changed.')) + '</p></div><button type="button" class="oa-recon-close" aria-label="' + esc(T('Close')) + '">&times;</button></header>' +
      '<div class="oa-recon-body">' +
      '<fieldset class="oa-recon-by"><legend>' + esc(T('Color the map by')) + '</legend>' + [['power', 'Who ruled'], ['hold', 'How it was held'], ['system', 'Political system']].map(function (x) {
        return '<label><input type="radio" name="oa-recon-by" value="' + x[0] + '"><span>' + esc(T(x[1])) + '</span></label>'; }).join('') + '</fieldset><div id="oa-recon-key"></div>' +
      '<section><h3><label for="oa-recon-follow">' + esc(T('Follow an empire or state')) + '</label></h3><select id="oa-recon-follow"><option value="">' + esc(T('Loading…')) + '</option></select><div id="oa-recon-power"></div></section>' +
      '<section><h3>' + esc(T('The history of one place')) + '</h3><div id="oa-recon-place"></div></section>' +
      '<section><h3>' + esc(T('Compare with another year')) + '</h3><div class="oa-recon-with"><label><input type="checkbox" id="oa-recon-today"> ' + esc(T('Draw its borders on top, in blue')) + '</label><label>' + esc(T('Year')) + ' <input type="text" id="oa-recon-year" inputmode="text" autocomplete="off" size="8"></label></div><div id="oa-recon-diff" aria-live="polite"></div></section>' +
      '<section><h3>' + esc(T('Also in the Atlas for this year')) + '</h3><label class="oa-recon-today"><input type="checkbox" id="oa-recon-follow-year"> ' + esc(T('Show them on the map, year by year')) + '</label><div id="oa-recon-also"></div></section>' +
      '<section><h3>' + esc(T('How sure is this map?')) + '</h3><div id="oa-recon-sure"></div>' +
      '' +
      '<label class="oa-recon-today"><input type="checkbox" id="oa-recon-records"> ' + esc(T('Show this site’s records from the year on the map')) + '</label></section>' +
      '<details id="oa-recon-all"><summary>' + esc(T('Everything on this map, as a list')) + '</summary><div></div></details></div>';
    document.querySelector('main').appendChild(panel);
    panel.querySelector('.oa-recon-close').addEventListener('click', function () { close(); $('b-recon').focus(); });
    panel.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') { ev.stopPropagation(); close(); $('b-recon').focus(); } });
    panel.addEventListener('change', function (ev) {
      if (ev.target.name === 'oa-recon-by') { by = ev.target.value; if (by === 'system') needRegimes(); paint(); key(); list(); tell(); }
      if (ev.target.id === 'oa-recon-follow') choose(ev.target.value, true);
      if (ev.target.id === 'oa-recon-records') records(ev.target.checked);
      if (ev.target.id === 'oa-recon-today') { today = ev.target.checked; overlay(); tell(); }
      if (ev.target.id === 'oa-recon-year') { var asked = B.parse(ev.target.value); if (asked != null) { versus = Math.max(B.first, Math.min(NOW, asked)); today = $('oa-recon-today').checked = true; } ev.target.value = B.format(versus); overlay(); tell(); }
      if (ev.target.id === 'oa-recon-follow-year') H.layers().then(function (l) { return l.follow(ev.target.checked); });
    });
    panel.addEventListener('click', function (ev) {
      var b = ev.target.closest('button,[data-chart]'); if (!b) return;
      if (b.dataset.year) { pause(); B.set(+b.dataset.year); }
      else if (b.dataset.also) H.layers().then(function (l) { l.open(b.dataset.also); });
      else if (b.dataset.follow != null) choose(b.dataset.follow, true);
      else if (b.dataset.forget) { spot = null; place(); H.show([]); tell(); }
      else if (b.dataset.read) { pause(); H.read(spot.lng, spot.lat); }
      else if (b.dataset.chart != null) { var r = b.getBoundingClientRect(), s = follow.scale; pause(); B.set(Math.round(s[0] + (s[1] - s[0]) * Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width))) || 1); }
    });
    panel.addEventListener('pointermove', function (ev) {
      var c = ev.target.closest('[data-chart]'), tip = panel.querySelector('.oa-recon-tip'); if (!tip) return;
      tip.hidden = !c; if (!c) return;
      var r = c.getBoundingClientRect(), s = follow.scale, x = Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width)), y = Math.round(s[0] + (s[1] - s[0]) * x) || 1;
      tip.textContent = B.format(y) + ': ' + (area(size(y)) || T('no land recorded')); tip.style.left = Math.round(x * 100) + '%';
    });
    $('oa-recon-all').addEventListener('toggle', list);
    new MutationObserver(function () { if (!$('story').hidden && playing) pause(); }).observe($('story'), { attributes: true, attributeFilter: ['hidden'] });
    new MutationObserver(function () { if (open && document.body.classList.contains('cluster-open')) close(); else if (open && document.body.classList.contains('filters-open')) close(); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    B.json('powers.json').then(function (d) { powers = d; cores = d.cores; heldBy = d.held; options(); if (wantFollow) { choose(wantFollow); wantFollow = ''; } if (by !== 'power') paint(); refresh(); face(); })
      .catch(function () { $('oa-recon-follow').innerHTML = '<option value="">' + esc(T('This list could not be loaded.')) + '</option>'; });
  }
  function needRegimes() {
    if (!regimes) B.json('regimes.json').then(function (d) { regimes = d; if (by === 'system') { paint(); key(); list(); } }).catch(function () { $('oa-recon-key').innerHTML = '<p class="notes">' + esc(T('The ratings could not be loaded. Check your connection and try again.')) + '</p>'; });
  }

  function key() {
    if (!open || !data) return;
    var h = '', y = data.year, row = function (hex, x, n, extra) { return '<li><i style="background:' + hex + '"' + (extra ? ' class="' + extra + '"' : '') + '></i><span><b>' + esc(T(x[0])) + '</b>' + (n != null ? ' <small>' + n + '</small>' : '') + '<br>' + esc(T(x[2])) + '</span></li>'; };
    if (by === 'power') h = '<p class="notes">' + esc(T('Each ruling power has one color, so an empire and its colonies read as one. Striped land was occupied or in dispute.')) + '</p>';
    if (by === 'hold') {
      var c = { self: 0, part: 0, occ: 0, dis: 0 }; data.features.forEach(function (f) { c[held(f.properties)]++; });
      h = '<ul class="oa-recon-key">' + Object.keys(HOLD).filter(function (k) { return c[k]; }).map(function (k) { return row(HOLD[k][1], HOLD[k], c[k], k === 'occ' || k === 'dis' ? 'is-striped' : ''); }).join('') + '</ul>' +
        (y < 1946 ? '<p class="notes">' + esc(T('The source does not mark occupied or disputed land before 1946. We mark only the cases we could check, so many are missing.')) + '</p>' : '');
    }
    if (by === 'system') {
      if (y < 1900) h = '<p>' + esc(T('The ratings start in 1900.')) + ' <button type="button" class="link" data-year="1900">' + esc(T('Go to 1900')) + '</button></p>';
      else if (!regimes) h = '<p class="notes">' + esc(T('Loading…')) + '</p>';
      else {
        var n = [0, 0, 0, 0], part = 0, none = 0;
        data.features.forEach(function (f) { var p = f.properties, r = rating(p, y); if (r != null) n[r]++; else if (held(p) === 'part' || p.status === 'occ') part++; else none++; });
        h = '<ul class="oa-recon-key">' + REGIME.map(function (x, i) { return row(x[1], x, n[i]); }).join('') + row('#5b567d', ['Held by another power', '', 'Part of an empire, or governed from outside. The ruling state’s own rating does not describe life here.'], part) + row('#4a4640', ['Not rated', '', 'The source gives no rating.'], none) + '</ul>' +
          '<p class="notes">' + esc(T('These are judgments by country experts, not facts on the ground. A democracy at home could rule colonies by force.')) + (y > regimes.last ? ' ' + esc(T('The last rated year is')) + ' ' + regimes.last + '.' : '') + ' ' + B.creditHtml(regimes) + '</p>';
      }
    }
    $('oa-recon-key').innerHTML = h;
  }

  /* ---------- Follow one power ---------- */
  function options() {
    var names = Object.keys(powers.names).filter(function (n) { return n !== 'United Nations' && !/ and |,/.test(n); }).sort(function (a, b) { return a.localeCompare(b); });
    $('oa-recon-follow').innerHTML = '<option value="">' + esc(T('Everyone')) + '</option><optgroup label="' + esc(T('Well-known empires and states')) + '">' + powers.powers.map(function (p) { return '<option value="' + p.id + '">' + esc(p.title) + '</option>'; }).join('') + '</optgroup><optgroup label="' + esc(T('Every name in the source')) + '">' + names.map(function (n) { return '<option>' + esc(n) + '</option>'; }).join('') + '</optgroup>';
  }
  function choose(id, jump) {
    if (!powers) { wantFollow = id; return; }
    var g = powers.powers.find(function (p) { return p.id === id; });
    follow = g ? { id: id, title: g.title, names: g.names, note: g.note, land: g.land } : powers.names[id] ? { id: id, title: id, names: [id], note: '', land: powers.names[id] } : null;
    if (follow) {
      var l = follow.land, end = l[l.length - 1]; follow.first = l[0][0]; follow.last = end[1] ? NOW : end[0] - 1;
      follow.top = l.reduce(function (a, b) { return b[1] > a[1] ? b : a; });
      follow.scale = [follow.first, Math.max(follow.last, follow.first + 1)];
    }
    $('oa-recon-follow').value = follow ? follow.id : '';
    paint(); power(); tell();
    if (jump && follow && data && (data.year < follow.first || data.year > follow.last)) { pause(); B.set(follow.first); }
    if (jump) look();
  }
  function size(y) { var a = 0; follow.land.forEach(function (r) { if (r[0] <= y) a = r[1]; }); return a; }
  // Turn the globe to the largest piece of land the power held.
  function look() {
    if (!follow || !data) return;
    var best = null, most = 0;
    data.features.forEach(function (f) { if (follows(f.properties)) f.geometry.coordinates.forEach(function (poly) { var a = measure(poly[0]); if (a > most) { most = a; best = poly[0]; } }); });
    if (!best) return;
    var b = [180, 90, -180, -90]; best.forEach(function (p) { b = [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])]; });
    H.fly((b[1] + b[3]) / 2, (b[0] + b[2]) / 2);
  }
  // A link that names a power or a place, but no view, turns the globe to it once.
  function face() { if (!turn || !data || wantFollow) return; turn = false; if (spot) H.fly(spot.lat, spot.lng); else look(); }
  function measure(ring) {
    for (var t = 0, i = 1, r = Math.PI / 180; i < ring.length; i++) t += (ring[i][0] - ring[i - 1][0]) * r * (Math.sin(ring[i][1] * r) + Math.sin(ring[i - 1][1] * r)) / 2;
    return Math.abs(t) * 40589732;
  }
  function chart() {
    var s = follow.scale, w = 440, h = 84, X = function (y) { return (y - s[0]) / (s[1] - s[0]) * w; }, Y = function (a) { return h - 1 - a / follow.top[1] * (h - 8); }, d = '', last = 0;
    follow.land.forEach(function (r) { d += (d ? 'H' + X(r[0]).toFixed(1) : 'M0 ' + (h - 1)) + 'V' + Y(r[1]).toFixed(1); last = r[1]; });
    if (last) d += 'H' + w;
    var at = Math.min(s[1], Math.max(s[0], data.year));
    return '<div class="oa-recon-chart" data-chart=""><svg viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" role="img" aria-label="' + esc(T('Land held over time')) + '. ' + esc(T('Largest in')) + ' ' + esc(B.format(follow.top[0])) + ': ' + esc(area(follow.top[1])) + '"><path class="is-land" d="' + d + 'V' + (h - 1) + 'Z"/><path class="is-line" d="' + d + '"/><path class="is-now" d="M' + X(at).toFixed(1) + ' 0V' + h + '"/></svg><span class="oa-recon-tip" hidden></span></div>' +
      '<div class="oa-recon-axis"><span>' + esc(B.format(s[0])) + '</span><span>' + esc(follow.last >= NOW ? T('today') : B.format(s[1])) + '</span></div>';
  }
  function power() {
    if (!open) return;
    if (!follow || !data) { $('oa-recon-power').innerHTML = '<p class="notes">' + esc(T('Choose one to light up its land and see how it grew and shrank.')) + '</p>'; return; }
    var y = data.year, now = size(y), go = function (year, words) { return '<button type="button" data-year="' + year + '"' + (year === y ? ' aria-pressed="true"' : '') + '>' + esc(T(words)) + ' <b>' + esc(B.format(year)) + '</b></button>'; };
    $('oa-recon-power').innerHTML = '<p class="oa-recon-figure"><b>' + esc(B.format(y)) + '</b> ' + esc(now ? area(now) : T('no land recorded')) + '</p>' + chart() +
      '<div class="oa-recon-go">' + go(follow.first, 'First') + go(follow.top[0], 'Largest') + (follow.last < NOW ? go(follow.last, 'Last') : '') + '</div>' +
      (follow.note ? '<p class="notes">' + esc(T(follow.note)) + '</p>' : '') +
      '<p class="notes">' + esc(T('Measured on these simplified maps, so the figures are approximate.')) + (follow.names.length > 1 ? ' ' + esc(T('Names counted here:')) + ' ' + esc(follow.names.join(', ')) + '.' : '') + '</p>';
  }

  /* ---------- The history of one place ---------- */
  function choosePlace(lng, lat) { spot = { lng: +lng.toFixed(2), lat: +lat.toFixed(2), rows: [], done: false }; place(); mark(); tell(); history(spot); }
  // Read every period, newest first, so the years a reader knows appear at once and the rest fill in.
  function history(s) {
    B.start().then(function (ix) {
      var jobs = [null].concat(ix.chunks.slice().reverse()), rested = 0;
      var next = function () {
        if (spot !== s) return;
        if (!jobs.length) { s.done = true; place(); return; }
        var c = jobs.shift();
        return B.json(c ? c.file : 'since1946.json').then(function (t) {
          var found = [], cross = crossings(t, s.lng, s.lat);
          t.objects.land.geometries.forEach(function (g) {
            if (!g.arcs || !g.arcs.flat(2).reduce(function (odd, i) { return odd ^ cross[i < 0 ? ~i : i]; }, 0)) return;
            if (c) { var p = g.properties; found.push({ a: Math.max(p.a, c.from), b: Math.min(p.b, c.to), name: p.n, ruler: p.r, status: p.s, note: '' }); }
            else ix.units[g.id].forEach(function (r, i, all) {
              var first = function (x) { return +x[0].slice(0, 4) + (x[0].slice(5) === '01-01' ? 0 : 1); }, a = first(r), b = all[i + 1] ? first(all[i + 1]) - 1 : NOW;
              if (b >= a) found.push({ a: a, b: b, name: r[1], ruler: r[2], status: r[3], note: r[4] });
            });
          });
          s.rows = join(found.concat(s.rows));
          if (performance.now() - rested < 40) return next();
          place(); return new Promise(function (r) { setTimeout(r, 0); }).then(function () { rested = performance.now(); return next(); });
        });
      };
      return next();
    }).catch(function () { if (spot === s) { s.failed = true; place(); } });
  }
  // For every arc, whether a line drawn east from the point crosses it an odd number of times. A shape holds the point
  // when its arcs together are crossed an odd number of times, so no shape has to be put together to find out.
  function crossings(t, lng, lat) {
    var k = t.transform, px = (lng - k.translate[0]) / k.scale[0], py = (lat - k.translate[1]) / k.scale[1];
    return t.arcs.map(function (arc) {
      for (var odd = 0, x = arc[0][0], y = arc[0][1], i = 1; i < arc.length; i++) {
        var a = x + arc[i][0], b = y + arc[i][1];
        if ((y > py) !== (b > py) && px < (a - x) * (py - y) / (b - y) + x) odd ^= 1;
        x = a; y = b;
      }
      return odd;
    });
  }
  function join(rows) {
    rows.sort(function (a, b) { return a.a - b.a; });
    return rows.reduce(function (out, r) {
      var was = out[out.length - 1];
      if (was && was.name === r.name && was.ruler === r.ruler && was.status === r.status && r.a <= was.b + 1) was.b = Math.max(was.b, r.b); else out.push(Object.assign({}, r));
      return out;
    }, []);
  }
  function place() {
    if (!open) return;
    var box = $('oa-recon-place'), y = data ? data.year : 0;
    if (!spot) { box.innerHTML = '<p class="notes">' + esc(T('Choose any spot on the map to see every state recorded there since 500 BCE.')) + '</p>'; return; }
    var keep = box.querySelector('ol'), top = keep ? keep.scrollTop : null, now = spot.rows.find(function (r) { return r.a <= y && r.b >= y; });
    var rows = [], before = null;
    spot.rows.forEach(function (r) { if (before != null && r.a > before + 1) rows.push({ a: before + 1, b: r.a - 1, gap: true }); rows.push(r); before = Math.max(before == null ? -9999 : before, r.b); });
    box.innerHTML = '<p>' + esc(Math.abs(spot.lat).toFixed(1) + '° ' + (spot.lat < 0 ? 'S' : 'N') + ', ' + Math.abs(spot.lng).toFixed(1) + '° ' + (spot.lng < 0 ? 'W' : 'E')) + ' · ' +
      esc(spot.failed ? T('Some years could not be loaded.') : !spot.done ? T('Reading older maps…') : spot.rows.length + ' ' + T(spot.rows.length === 1 ? 'entry in the source' : 'entries in the source')) + '</p>' +
      (rows.length ? '<ol class="oa-recon-spans">' + rows.slice().reverse().map(function (r) {
        var on = r.a <= y && r.b >= y;
        return '<li' + (on ? ' class="is-on"' : '') + '><button type="button" data-year="' + r.a + '"' + (on ? ' aria-current="true"' : '') + '><span>' + esc(span(r.a, r.b)) + '</span><b>' + esc(r.gap ? T('No state is recorded here') : r.name) + '</b>' +
          (ruler(r) ? '<small>' + esc(T('Ruled or held by')) + ' ' + esc(ruler(r)) + '</small>' : '') + (r.status ? '<small class="is-' + r.status + '">' + esc(T(B.status[r.status])) + '</small>' : '') + '</button></li>';
      }).join('') + '</ol>' : spot.done ? '<p>' + esc(T('No state is recorded here')) + '. ' + esc(T('That does not mean nobody lived here. The border data records states, so many nations and peoples are missing from it.')) + '</p>' : '') +
      (now && now.note ? B.noteHtml(now.note) : '') +
      '<p class="notes">' + esc(T('Years are those of the source’s maps. A change may have come some years earlier or later.')) + ' ' + esc(T('Before 1946 the source does not say which land was held by military occupation.')) + '</p><div class="oa-recon-go"><button type="button" data-read="1">' + esc(T('Records and sources here')) + '</button><button type="button" data-forget="1">' + esc(T('Clear')) + '</button></div>';
    var list = box.querySelector('ol'), on = list && list.querySelector('.is-on');
    if (list) { if (top != null) list.scrollTop = top; if (on && (on.offsetTop < list.scrollTop || on.offsetTop + on.offsetHeight > list.scrollTop + list.clientHeight)) list.scrollTop = on.offsetTop - 40; }
  }
  // The land that holds the chosen place in the year on show.
  function mark() { if (!spot || !data) return; var f = B.at(data, spot.lng, spot.lat); H.show(f ? [f] : []); }

  /* ---------- Certainty, today's borders and the list ---------- */
  function sure() {
    var v = B.vague(data.year), all = B.changes(), y = data.year, was = all.filter(function (c) { return c <= y; }).pop(), next = all.find(function (c) { return c > y; });
    $('oa-recon-sure').innerHTML = '<p class="oa-recon-level is-' + v + '"><i aria-hidden="true"></i><b>' + esc(T(SURE[v][0])) + '.</b> ' + esc(T(SURE[v][1])) + '</p>' +
      (y < 1946 ? '<p>' + esc(T('Its authors write that it “does not currently encode possible border uncertainty and territorial disputes”. It shows one version of the past.')) + '</p><p>' + esc(T('The nearest maps in the source are')) + ' ' + esc(B.format(was || B.first)) + (next ? ' ' + esc(T('and')) + ' ' + esc(B.format(next)) : '') + '.</p>' : '') +
      '<p class="notes">' + B.cautions(y) + B.creditHtml(data) + '</p>';
  }
  // The records stand aside while the panel is open, because their markers would cover the land.
  function records(on) { document.body.classList.toggle('oa-recon-records', on); if ($('b-only').checked !== on) $('b-only').click(); }
  function overlay() {
    if (!today) { H.today(null); $('oa-recon-diff').innerHTML = ''; return; }
    var asked = versus; B.year(asked).then(function (d) { if (today && versus === asked) { H.today(d.features); differ(d); } }).catch(function () { $('oa-recon-diff').innerHTML = '<p class="notes">' + esc(T('These borders could not be loaded. Check your connection and try again.')) + '</p>'; });
  }
  // The ruling powers one of the two maps names and the other does not.
  function differ(other) {
    var names = function (d) { var n = {}; d.features.forEach(function (f) { var k = ruler(f.properties) || f.properties.name; if (k) n[k] = 1; }); return n; }, pair = [data, other].sort(function (a, b) { return a.year - b.year; }), sets = pair.map(names);
    var only = function (i) { var list = Object.keys(sets[i]).filter(function (k) { return !sets[1 - i][k]; }).sort(), few = list.slice(0, 12); return '<p><b>' + esc(T('Only on the map of')) + ' ' + esc(B.format(pair[i].year)) + ':</b> ' + (list.length ? esc(few.join(', ')) + (list.length > 12 ? ' ' + esc(T('and')) + ' ' + (list.length - 12) + ' ' + esc(T('more')) : '') : esc(T('none'))) + '.</p>'; };
    $('oa-recon-diff').innerHTML = pair[0].year === pair[1].year ? '<p class="notes">' + esc(T('Both maps show the same year.')) + '</p>' : only(0) + only(1) + '<p class="notes">' + esc(T('These are the names of the ruling powers. A new name is not always a new state.')) + (B.vague(pair[0].year) > 0 ? ' ' + esc(T('Lines that differ a little may only come from different maps.')) : '') + '</p>';
  }
  /* What the layers hold for the year on show. Their list is asked for only while this panel is open. */
  function also() {
    var y = data.year, box = $('oa-recon-also');
    H.layers().then(function (l) { return l.during(y).then(function (d) {
      if (!open || !data || data.year !== y) return;
      var kinds = [['moves', 'Movements of people'], ['sites', 'Archaeological sites'], ['memorials', 'Museums and memorials']], n = kinds.reduce(function (t, k) { return t + d[k[0]].length; }, 0), html;
      html = (n ? kinds.filter(function (k) { return d[k[0]].length; }).map(function (k) {
        return '<h4>' + l.icon(k[0]) + esc(T(k[1])) + '</h4><ul class="oa-recon-also">' + d[k[0]].map(function (m) { return '<li><button type="button" class="link" data-also="' + esc(m.key) + '">' + esc(m.name) + '</button> <small>' + esc(m.when) + '</small></li>'; }).join('') + '</ul>'; }).join('') : '<p>' + esc(T('Nothing in the layers falls in this year. That says how much we have added, not what happened.')) + '</p>'); if (box.oaHtml !== html) box.innerHTML = box.oaHtml = html;
    }); }).catch(function () { if (open) box.innerHTML = '<p class="notes">' + esc(T('This list could not be loaded.')) + '</p>'; });
  }
  function list() {
    var box = $('oa-recon-all'); if (!open || !data || !box.open) return;
    var rows = {}; data.features.forEach(function (f) {
      var p = f.properties, k = ruler(p) || p.name, a = f.geometry.coordinates.reduce(function (t, poly) { return t + measure(poly[0]) - poly.slice(1).reduce(function (h, r) { return h + measure(r); }, 0); }, 0), r = rows[k] = rows[k] || { name: k, size: 0, parts: [], rating: null };
      r.size += a; if (p.name !== k || p.status) r.parts.push(p.name + (p.status ? ' (' + T(HOLD[p.status][0]).toLowerCase() + ')' : '')); if (p.name === k) r.rating = rating(p, data.year);
    });
    var step = function (n) { var s = Math.pow(10, Math.max(0, Math.floor(Math.log(Math.max(1, n)) / Math.LN10) - 1)); return Math.round(n / s) * s; };
    box.lastElementChild.innerHTML = '<ul class="oa-recon-list">' + Object.values(rows).sort(function (a, b) { return b.size - a.size; }).map(function (r) {
      return '<li><button type="button" class="link" data-follow="' + esc(r.name) + '">' + esc(r.name) + '</button> <span>' + esc(area(step(r.size))) + (by === 'system' && r.rating != null ? ' · ' + esc(T(REGIME[r.rating][0])) : '') + '</span>' + (r.parts.length ? '<small>' + esc(T('Also held:')) + ' ' + esc(r.parts.join(', ')) + '</small>' : '') + '</li>'; }).join('') + '</ul>';
  }

  /* ---------- Playing through time ---------- */
  function next(y) {
    if (follow && powers) return (follow.land.find(function (r) { return r[0] > y && r[1]; }) || [])[0];
    if (spot && spot.done && open) return (spot.rows.find(function (r) { return r.a > y; }) || {}).a;
    var gap = y < 1500 ? 25 : y < 1800 ? 10 : y < 1946 ? 4 : 1;
    return B.changes().find(function (c) { return c >= y + gap && c <= NOW; });
  }
  function tick() {
    timer = 0; if (!playing) return;
    var y = next(B.wanted());
    if (y == null) { pause(); return; }
    var start = performance.now();
    B.set(y).then(function (d) { if (!d) { pause(); return; } if (playing) timer = setTimeout(tick, Math.max(350, 1250 - (performance.now() - start))); });
  }
  function buttons() {
    var b = $('b-play'), words = T(playing ? 'Pause' : 'Play through time');
    b.setAttribute('aria-pressed', String(playing)); b.setAttribute('aria-label', words); b.title = words;
    // A new line each second would drown a screen reader.
    $('b-status').setAttribute('aria-live', playing ? 'off' : 'polite');
  }
  function play() {
    if (playing) { pause(); return; }
    playing = true; buttons(); H.still();
    if (next(B.wanted()) == null) B.set(follow ? follow.first : spot && spot.rows[0] ? spot.rows[0].a : 1800).then(function () { timer = setTimeout(tick, 900); });
    else tick();
  }
  function pause() { if (!playing) return; playing = false; clearTimeout(timer); timer = 0; buttons(); }
  document.addEventListener('visibilitychange', function () { if (document.hidden) pause(); });
  ['b-slide', 'b-year', 'b-prev', 'b-next'].forEach(function (id) { $(id).addEventListener(id === 'b-slide' ? 'input' : id === 'b-year' ? 'change' : 'click', pause); });

  /* ---------- Opening, closing and the address ---------- */
  function spec() { return !open ? '' : [by].concat(follow ? ['follow:' + follow.id] : wantFollow ? ['follow:' + wantFollow] : [], spot ? ['place:' + spot.lat + ',' + spot.lng] : [], today ? [versus === NOW ? 'today' : 'with:' + versus] : []).join('~'); }
  function tell() { H.recon(spec()); }
  function refresh() { if (!open || !data) return; key(); power(); place(); sure(); list(); also(); if (today) overlay(); }
  function show(text) {
    if (!panel) build();
    if (!text && open) return;
    if (window.OAAtlas) window.OAAtlas.closeCluster(false);
    if (document.body.classList.contains('filters-open')) $('close-filters').click();
    open = true; panel.hidden = false; document.body.classList.add('recon-open'); $('b-recon').setAttribute('aria-expanded', 'true');
    if (text) {
      var part = String(text).split('~'), get = function (k) { var p = part.find(function (x) { return x.indexOf(k + ':') === 0; }); return p ? p.slice(k.length + 1) : ''; }, at = get('place').split(',').map(Number);
      by = ['power', 'hold', 'system'].indexOf(part[0]) !== -1 ? part[0] : 'power'; today = part.indexOf('today') !== -1 || /^-?\d+$/.test(get('with')); versus = +get('with') || NOW; versus = Math.max(B.first, Math.min(NOW, versus)); follow = null; choose(get('follow')); turn = !/[#&]at=/.test(location.hash);
      if (at.length === 2 && at.every(isFinite) && Math.abs(at[0]) <= 90 && Math.abs(at[1]) <= 180) choosePlace(at[1], at[0]); else spot = null;
    }
    if (by === 'system') needRegimes();
    panel.querySelector('[value=' + by + ']').checked = true; $('oa-recon-today').checked = today; $('oa-recon-year').value = B.format(versus); overlay(); paint(); refresh(); tell(); face();
  }
  function close() {
    if (!open) return;
    pause(); open = false; panel.hidden = true; document.body.classList.remove('recon-open'); $('b-recon').setAttribute('aria-expanded', 'false');
    if (document.body.classList.contains('oa-recon-records')) { records(false); $('oa-recon-records').checked = false; }
    if (window.OALayers) window.OALayers.follow(false); $('oa-recon-follow-year').checked = false;
    follow = null; spot = null; today = false; by = 'power'; B.paint(null); H.show([]); H.today(null); tell();
  }
  document.addEventListener('oa-borders', function (ev) {
    data = ev.detail; if (!data) { close(); return; }
    if (!open) return;
    mark(); refresh(); face();
  });
  window.OARecon = { open: function (s) { if (s) show(s); else close(); }, close: close, toggle: function () { if (open) close(); else { show(); if (innerWidth > 900) panel.focus({ preventScroll: true }); } }, isOpen: function () { return open; }, spec: spec, play: play, place: choosePlace, playing: function () { return playing; } };
})();
