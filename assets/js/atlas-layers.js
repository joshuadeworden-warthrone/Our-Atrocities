/* Atlas Layers: what the map shows besides the records. Loaded only when the Layers panel opens or a shared link asks for a layer.
   Every mark is a button with its own shape, on a stem that ends on the place itself. The places are in data/atlas/layers.json;
   docs/atlas-in-motion.md ("Atlas Layers") says how it works. */
(function () {
  var host, data, ES = {}, on = { events: true }, byYears = false, photos = null, chosen = [], now = null, opener = null, timer = 0, frame = 0, total = {}, rest = 0;
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function spanish() { return !!(window.OAPrefs && window.OAPrefs.lang() === 'es'); }
  function T(s) { return spanish() && ES[s] || s; }
  function L(o, k) { return spanish() && o[k + '_es'] || o[k]; }
  var GLYPH = {
    memorials: '<path d="M12 3c2 2.6 3 4 3 5.6a3 3 0 0 1-6 0C9 7 10 5.6 12 3zM9.5 13h5v8h-5z"/>',
    sites: '<path d="M4 9l8-5 8 5v1.5H4zM5.5 12h2.6v6H5.5zM10.7 12h2.6v6h-2.6zM15.9 12h2.6v6h-2.6zM4 19.2h16V21H4z"/>',
    good: '<path d="M12 20.5S4 15.5 4 9.6A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 8 2.3c0 5.9-8 10.9-8 10.9z"/>',
    films: '<path d="M7.5 4.5v15l12-7.5z"/>',
    close: '<path d="M12 6C6.5 6 3 12 3 12s3.5 6 9 6 9-6 9-6-3.5-6-9-6zm0 9.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"/>'
  };
  // In the order the panel lists them. rank: which mark stays when there is no room for all.
  var ROWS = [
    { id: 'events', name: 'Historical events', hint: 'The records of the archive, on by default.' },
    { id: 'good', name: 'Acts of humanity and resistance', hint: 'Rescue, relief, rights and justice, beside the events.', rank: 2 },
    { id: 'memorials', name: 'Museums and memorials', hint: 'Places of memory around the world, more of them in North America.', rank: 4 },
    { id: 'sites', name: 'Archaeological sites', hint: 'Early cities, temples and tombs on the World Heritage List.', rank: 3 },
    { id: 'close', name: 'Historical sites from close up', hint: 'Travel from the globe down to the street.', rank: 6 },
    { id: 'photos', name: 'Photographs from the archive', hint: 'Pictures from the records, once you come closer.', rank: 1 },
    { id: 'films', name: 'Original documentaries', hint: 'Scenes of the museum’s films, at the place they speak about.', rank: 5 },
    { id: 'borders', name: 'Civilizations, empires and their borders', hint: 'Opens “Borders by year”. It shows who held the land, not who had a right to it.' }
  ];
  function row(id) { return ROWS.find(function (r) { return r.id === id; }); }
  function mark(id) { return id === 'photos' ? '<i class="oal-key is-photos"></i>' : GLYPH[id] ? '<i class="oal-key is-' + id + '"><svg viewBox="0 0 24 24">' + GLYPH[id] + '</svg></i>' : '<i class="oal-key is-' + id + '"></i>'; }

  /* ---------- What each layer holds ---------- */
  function yearOf(s) { var m = /-?\d{3,4}/.exec(String(s || '')); return m ? +m[0] : null; }
  function fromRecord(kind) {
    return function (e) {
      var d = e.date || {}, a = yearOf(d.start), pic = kind === 'photos' ? photos[e.id] : null;
      return { key: kind + ':' + e.id, kind: kind, id: e.id, lat: e.location.lat, lng: e.location.lng, name: e.title, when: d.display || '', country: e.location.name || e.location.country, from: a, to: yearOf(d.end) || a, pic: pic };
    };
  }
  function placed(e) { return e.location && isFinite(e.location.lat) && isFinite(e.location.lng) && e.location.lat != null; }
  function items(kind) {
    if (kind === 'photos') return photos ? host.shown().filter(function (e) { return placed(e) && photos[e.id]; }).map(fromRecord(kind)) : [];
    if (kind === 'good') { var there = {}; host.shown().forEach(function (e) { there[e.id] = 1; }); return host.good().filter(function (e) { return placed(e) && !there[e.id]; }).map(fromRecord(kind)); }
    if (kind === 'close') return host.places().map(function (p) { return { key: 'close:' + p.id, kind: kind, id: p.id, lat: p.lat, lng: p.lng, name: p.name, when: String(p.year), from: p.year, to: p.year, profile: p.profile }; });
    return (data && data[kind] || []).map(function (p) { return Object.assign({ key: kind + ':' + p.id, kind: kind }, p, { name: L(p, 'name'), when: L(p, 'when'), country: L(p, 'country') }); });
  }
  function inYears(m) {
    if (!byYears) return true;
    var y = host.years(); if (m.from == null) return false;
    return (y.from == null || m.to >= y.from) && (y.to == null || m.from <= y.to);
  }
  var marked = ['good', 'memorials', 'sites', 'close', 'photos', 'films'];

  /* ---------- Where a place is on the screen ---------- */
  function view() {
    var mode = host.mode();
    if (mode === 'map') {
      var svg = $('oa-map-svg'), m = svg && svg.getScreenCTM(), box = svg && svg.getBoundingClientRect(); if (!m || !m.a) return null;
      return { height: 2.3 / host.flat().scale, at: function (p) {
        var x = (p.lng + 180) / .36 * m.a + m.e, y = (90 - p.lat) / .36 * m.d + m.f;
        return x > box.left && x < box.right && y > box.top && y < box.bottom ? { x: x, y: y } : null;
      } };
    }
    var globe = host.globe(); if (mode !== 'globe' || !globe) return null;
    var v = globe.pointOfView(), rad = Math.PI / 180, edge = 1 / (1 + v.altitude) + .02, sin = Math.sin(v.lat * rad), cos = Math.cos(v.lat * rad);
    return { height: v.altitude, at: function (p) {
      if (sin * Math.sin(p.lat * rad) + cos * Math.cos(p.lat * rad) * Math.cos((p.lng - v.lng) * rad) < edge) return null;   // behind the Earth
      var c = globe.getScreenCoords(p.lat, p.lng, 0); return c.x > -20 && c.x < innerWidth + 20 && c.y > 0 && c.y < innerHeight + 40 ? c : null;
    } };
  }
  // The record markers now on the screen. A mark steps aside for them, so both can be seen and pressed.
  function records() {
    return Array.prototype.map.call(document.querySelectorAll(host.mode() === 'map' ? '#oa-flat-markers g[role=button]' : '#globe .node-anchor, #globe .oa-cluster-anchor'), function (el) { return el.getBoundingClientRect(); }).filter(function (r) { return r.width > 6 && r.bottom > 0 && r.top < innerHeight; });
  }
  /* Which marks have room. A mark keeps its size; what does not fit waits until the reader is closer. Marks on one spot stand side by side. */
  function choose() {
    var v = view(), small = innerWidth <= 700, all = [], out = [], taken = [], hidden = 0; total = {};
    if (!v || document.body.classList.contains('oam-site')) { chosen = []; rest = 0; draw(null); return; }
    marked.forEach(function (kind) {
      if (!on[kind]) return; var list = items(kind).filter(inYears); total[kind] = list.length;
      if (kind === 'photos' && v.height > .9) return;
      list.forEach(function (m) { var c = v.at(m); if (c) all.push({ m: m, x: c.x, y: c.y, rank: now && now.key === m.key ? 9 : row(kind).rank }); });
    });
    all.sort(function (a, b) { return b.rank - a.rank || (a.m.key < b.m.key ? -1 : 1); });
    var most = small ? 24 : 50, pictures = small ? 5 : 12, wide = small ? 40 : 34, tall = small ? 46 : 42;
    var busy = all.length ? records() : [];
    all.forEach(function (a) {
      var photo = a.m.kind === 'photos', w = photo ? 74 : wide, h = photo ? 74 : tall, spot = null;
      if (out.length < most && (!photo || pictures > 0)) {
        var alone = !taken.some(function (t) { return Math.abs(t.px - a.x) < 9 && Math.abs(t.py - a.y) < 9; });
        var free = [[0, 0], [w, 0], [-w, 0], [0, 30], [w, 30], [-w, 30]]; if (photo) free = [[0, 16], [0, 40]];   // a picture stands straight above its record, or waits
        free = free.filter(function (d) { return !taken.some(function (t) { return Math.abs(t.x - a.x - d[0]) < (t.w + w) / 2 && a.y - d[1] - h < t.y && a.y - d[1] > t.y - t.h; }); });
        var clear = free.filter(function (d) { var x = a.x + d[0], low = a.y - d[1] - 12, top = low - (h - 14), half = w / 2 - 3; return !busy.some(function (r) { return r.left + 4 < x + half && r.right - 4 > x - half && r.top + 4 < low && r.bottom - 4 > top; }); });
        // Only a mark that shares its spot with another may crowd a record; one that cannot stand over its own spot waits.
        spot = clear[0] || (photo ? null : alone ? free.find(function (d) { return !d[0]; }) : free[0]) || null;
      }
      if (spot == null) { hidden++; return; }
      if (photo) pictures--;
      taken.push({ x: a.x + spot[0], y: a.y - spot[1], px: a.x, py: a.y, w: w, h: h }); a.m.dx = spot[0]; a.m.up = spot[1]; out.push(a.m);
    });
    // From nearby a mark shows its name too, where the name covers nothing.
    if (v.height < .55) {
      var names = [], tiles = taken.map(function (t) { return { left: t.x - t.w / 2, right: t.x + t.w / 2, top: t.y - t.h, bottom: t.y - 10 }; });
      out.forEach(function (m, i) {
        if (m.kind === 'photos') return; var t = taken[i], long = m.name.length * 7, wide = Math.min(150, long) / 2, r = { left: t.px - wide, right: t.px + wide, top: t.py + 6, bottom: t.py + 8 + 15 * Math.ceil(long / 135) };
        m.named = !names.concat(tiles, busy).some(function (o) { return r.left < o.right && r.right > o.left && r.top < o.bottom && r.bottom > o.top; }); if (m.named) names.push(r);
      });
    }
    chosen = out.sort(function (a, b) { return a.lng - b.lng; }); rest = hidden; draw(v);
  }
  function draw(v) {
    var box = $('oal'), have = {}; Array.prototype.forEach.call(box.children, function (el) { have[el.getAttribute('data-key')] = el; });
    chosen.forEach(function (m) {
      var el = have[m.key]; delete have[m.key];
      if (!el) {
        el = document.createElement('button'); el.type = 'button'; el.className = 'oal-mark is-' + m.kind; el.setAttribute('data-key', m.key);
        el.setAttribute('aria-label', m.name + '. ' + T(row(m.kind).name) + '. ' + m.when); el.title = m.name;
        el.innerHTML = '<span class="oal-tile">' + (m.pic ? '<img alt="" decoding="async" src="' + esc(m.pic.src) + '" style="object-position:' + (m.pic.focus || [.5, .5]).map(function (n) { return n * 100 + '%'; }).join(' ') + '">' : '<svg viewBox="0 0 24 24" aria-hidden="true">' + GLYPH[m.kind] + '</svg>') + '</span><span class="oal-stem"></span><span class="oal-name">' + esc(m.name) + '</span>';
        window.OAAtlas.bindMarker(el); el.addEventListener('click', function () { card(el.getAttribute('data-key'), el); });
        box.appendChild(el);
      }
      el.classList.toggle('is-open', !!now && now.key === m.key); el.classList.toggle('is-named', !!m.named);
      var tall = 14 + m.up; el.style.setProperty('--dx', m.dx + 'px'); el.style.setProperty('--up', m.up + 'px'); el.style.setProperty('--lean', Math.atan2(m.dx, tall) + 'rad'); el.style.setProperty('--stem', Math.hypot(m.dx, tall) + 'px'); el._place = m;
    });
    Object.keys(have).forEach(function (k) { if (have[k] !== document.activeElement) have[k].remove(); });
    place(v); list();
  }
  function place(v) {
    Array.prototype.forEach.call($('oal').children, function (el) {
      var c = v && v.at(el._place); el.classList.toggle('is-away', !c);
      if (c) el.style.transform = 'translate(' + c.x.toFixed(1) + 'px,' + c.y.toFixed(1) + 'px)';
    });
  }
  // While the map moves the marks only follow it. Which ones fit is worked out once it rests.
  function moved() {
    if (!marked.some(function (k) { return on[k]; })) return;
    if (!frame) frame = requestAnimationFrame(function () { frame = 0; place(document.body.classList.contains('oam-site') ? null : view()); });
    clearTimeout(timer); timer = setTimeout(choose, 160);
  }

  /* ---------- The panel ---------- */
  function panel() {
    $('oal-panel').innerHTML = '<h3>' + esc(T('What the map shows')) + '</h3>' + ROWS.map(function (r) {
      return '<label class="oal-row"><input type="checkbox" data-layer="' + r.id + '">' + mark(r.id) + '<span><b>' + esc(T(r.name)) + '</b> <em data-count="' + r.id + '"></em><small>' + esc(T(r.hint)) + '</small></span></label>';
    }).join('') + '<label class="oal-row is-years"><input type="checkbox" id="oal-years"><span><b>' + esc(T('Only places from the years on the timeline')) + '</b></span></label>' +
      '<p id="oal-status" class="oa-layer-hint" role="status"></p><div id="oal-list"><button type="button" class="oal-now" aria-expanded="false" aria-controls="oal-places"></button><ul id="oal-places" hidden></ul></div><p class="oa-layer-hint">' + esc(T('The museums, memorials and sites are a first selection, most of them from UNESCO’s World Heritage List. An empty area does not mean that nothing happened there.')) + '</p>';
    $('oal-panel').addEventListener('change', function (ev) {
      var k = ev.target.getAttribute('data-layer'); if (k) turn(k, ev.target.checked); else if (ev.target.id === 'oal-years') { byYears = ev.target.checked; choose(); }
    });
    $('oal-list').addEventListener('click', function (ev) { var b = ev.target.closest('button'); if (b && b.className) { var open = $('oal-places').hidden; $('oal-places').hidden = !open; b.setAttribute('aria-expanded', String(open)); } else if (b) { $('oa-layer-panel').open = false; card(b.getAttribute('data-key'), $('oa-layer-panel').querySelector('summary')); } });
    ticks();
  }
  function ticks() {
    document.querySelectorAll('#oal-panel [data-layer]').forEach(function (i) { var k = i.getAttribute('data-layer'); i.checked = k === 'borders' ? host.borders() != null : !!on[k]; });
    $('oal-years').checked = byYears;
  }
  function list() {
    var v = view(), any = marked.some(function (k) { return on[k]; });
    marked.forEach(function (k) { var el = document.querySelector('[data-count=' + k + ']'); el.textContent = !on[k] || total[k] == null ? '' : !total[k] && byYears ? T('none from these years') : k === 'photos' && v && v.height > .9 ? T('Come closer to see them') : total[k] + (chosen.some(function (m) { return m.kind === k; }) ? '' : ' · ' + T('none in view')); });
    var box = $('oal-list'); box.hidden = !any;
    box.querySelector('.oal-now').textContent = T('In view now') + ': ' + chosen.length + (rest ? ' · ' + rest + ' ' + T('more when you come closer') : '');
    box.querySelector('ul').innerHTML = chosen.map(function (m) { return '<li><button type="button" data-key="' + esc(m.key) + '">' + mark(m.kind) + '<span>' + esc(m.name) + '<small>' + esc(m.when) + '</small></span></button></li>'; }).join('') || '<li class="oa-layer-hint">' + esc(T('Nothing from these layers is in view. Turn the globe or zoom out.')) + '</li>';
  }
  function turn(k, yes) {
    if (k === 'borders') { if ((host.borders() != null) !== yes) host.toggleBorders(); setTimeout(ticks, 0); return Promise.resolve(); }
    on[k] = yes; if (k === 'events') host.events(yes);
    var need = !yes ? null : k === 'photos' && !photos ? get('data/card-photos.json').then(function (d) { var skip = d.skip || {}; photos = {}; Object.keys(d.photos).forEach(function (id) { if (!skip[id]) photos[id] = d.photos[id]; }); }) : k === 'close' ? host.placesReady() : null;
    return Promise.resolve(need).then(function () { $('oal-status').textContent = ''; }, function () { on[k] = false; ticks(); $('oal-status').textContent = T('This layer could not be loaded. Try again.'); }).then(function () {
      if (now && !on[now.kind]) shut(); choose();
    });
  }

  /* ---------- The card of one place ---------- */
  function link(href, text) { return '<a href="' + esc(href) + '"' + (/^https/.test(href) ? ' target="_blank" rel="noopener"' : '') + '>' + esc(text) + '</a>'; }
  function card(key, from) {
    var kind = key.split(':')[0], m = items(kind).find(function (x) { return x.key === key; }), box = $('oal-card'); if (!m) return;
    host.clear(); now = m; opener = from; var body = '', act = '';
    if (m.pic) { var c = host.credit(m.id, m.pic.src); body += '<img class="oal-photo" alt="' + esc(c && c.caption || '') + '" src="' + esc(m.pic.src) + '"><p>' + (c ? esc(c.caption || '') + ' ' + link(c.link, c.credit || T('Picture from the record')) : esc(T('The record names who made the picture and its license.'))) + '</p><p class="oal-small">' + esc(T('It is shown where the record is marked, which may not be where it was taken.')) + '</p>'; }
    if (m.text) body += '<p>' + esc(L(m, 'text')) + '</p>';
    if (m.film) body += '<p>' + esc(T('From the film')) + ' <cite>' + esc(L(m, 'film')) + '</cite>.' + (m.care ? ' ' + esc(L(m, 'care')) : '') + '</p><p class="oal-small">' + esc(T('The film shows this place from far away. The point is approximate.')) + '</p>';
    if (kind === 'close') { body += '<p>' + esc(T('See the city before and after the bombing.')) + '</p>'; act += '<button type="button" class="is-main" data-do="travel">' + esc(T('Travel there')) + '</button>' + (m.profile ? link(m.profile, T('About this place')) : ''); }
    if (m.film) act += '<a class="is-main" href="' + esc(m.link) + '">' + esc(T('Watch this scene')) + '</a>';
    if (kind === 'good' || kind === 'photos') act += '<button type="button" class="is-main" data-record="' + esc(m.id) + '">' + esc(T('Read the record')) + '</button>';
    var more = (m.records || []).map(host.record).filter(Boolean);
    if (more.length) body += '<div class="oal-more"><h3>' + esc(T('In the archive')) + '</h3>' + more.map(function (e) { return '<button type="button" data-record="' + esc(e.id) + '">' + esc(e.title) + '</button>'; }).join('') + '</div>';
    act += '<button type="button" data-do="near">' + esc(T('Go closer')) + '</button>';
    box.innerHTML = '<header><div><p class="oal-kind">' + mark(kind) + esc(T(row(kind).name)) + '</p><h2 id="oal-title">' + esc(m.name) + '</h2><p class="oal-when">' + esc([m.when, m.country].filter(Boolean).join(' · ')) + '</p></div><button type="button" class="oal-x" data-do="close" aria-label="' + esc(T('Close')) + '">×</button></header>' + body + '<div class="oal-do">' + act + '</div>' +
      (m.source ? '<p class="oal-small">' + source(m) + '</p>' : '');
    box.hidden = false; box.scrollTop = 0; document.body.classList.add('oal-open'); box.focus({ preventScroll: true }); reveal(m, box.getBoundingClientRect()); choose();
  }
  // UNESCO's page gives both facts and position. Elsewhere the two can come from different pages, and the card names each.
  function source(m) {
    if (m.listed) return esc(T('On the World Heritage List since')) + ' ' + m.listed + '. ' + esc(T('Position and facts read there on 28 December 2026.')) + ' ' + link(m.source, T('UNESCO page'));
    return esc(T(m.where ? 'Facts' : 'Facts and position')) + ': ' + link(m.source, m.by) + '. ' + (m.where ? esc(T('Position')) + ': ' + link(m.where, m.where_by) + '. ' : '') + esc(T('Read on 28 December 2026.'));
  }
  // The place must stay in sight beside its card.
  function reveal(m, box) {
    var v = view(), c = v && v.at(m), phone = innerWidth <= 700, free = phone ? { left: 10, right: innerWidth - 115, top: 215, bottom: box.top - 15 } : { left: box.right + 25, right: innerWidth - 130, top: 190, bottom: innerHeight - 200 };
    if (!v || c && c.x > free.left && c.x < free.right && c.y > free.top && c.y < free.bottom) return;
    host.show(m, { x: (free.left + free.right) / 2, y: (free.top + Math.max(free.top, free.bottom)) / 2 });
  }
  function shut(quiet) {
    if (!now) return; var key = now.key; now = null; $('oal-card').hidden = true; document.body.classList.remove('oal-open');
    Array.prototype.forEach.call($('oal').children, function (el) { el.classList.remove('is-open'); });
    if (quiet) return;
    var el = opener && opener.isConnected ? opener : document.querySelector('#oal [data-key="' + key + '"]'); if (el) el.focus({ preventScroll: true });
  }
  function act(ev) {
    var b = ev.target.closest('button'), m = now; if (!b || !m) return;
    var d = b.getAttribute('data-do'), id = b.getAttribute('data-record');
    if (id) { shut(true); host.open(id); }
    else if (d === 'close') shut();
    else if (d === 'near') host.near(m);
    else if (d === 'travel') { shut(true); host.travel(m.id); }
  }

  function get(u) { return fetch(u).then(function (r) { if (!r.ok) throw Error(r.status); return r.json(); }); }
  function start(h) {
    host = h;
    return get('data/atlas/layers.json').then(function (d) {
      data = d; ES = d.es;
      var box = document.createElement('div'); box.id = 'oal'; box.className = 'oal'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', T('What the map shows'));
      var c = document.createElement('section'); c.id = 'oal-card'; c.className = 'oal-card'; c.hidden = true; c.tabIndex = -1; c.setAttribute('aria-labelledby', 'oal-title');
      var tools = $('oa-canvas-tools'); tools.parentNode.insertBefore(box, tools); tools.parentNode.insertBefore(c, tools);
      c.addEventListener('click', act);
      document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && now) { ev.stopImmediatePropagation(); shut(); } }, true);
      addEventListener('resize', moved); panel(); choose();
    });
  }
  window.OALayers = {
    start: start, moved: moved, close: function () { shut(true); },
    changed: function () { if (host.borders() != null || byYears || on.photos || on.good) choose(); ticks(); },
    open: function (key) { card(key, null); },
    shown: function () { return chosen.map(function (m) { return m.key; }); },
    // For the shared link: the layers that are on, "noevents" if the records are hidden, "years" if the timeline narrows them.
    share: function () { return marked.filter(function (k) { return on[k]; }).concat(on.events ? [] : ['noevents'], byYears ? ['years'] : []).join('.'); },
    set: function (words) {
      byYears = words.indexOf('years') !== -1;
      return Promise.all(marked.filter(function (k) { return on[k] !== (words.indexOf(k) !== -1); }).map(function (k) { return turn(k, words.indexOf(k) !== -1); }).concat(turn('events', words.indexOf('noevents') === -1))).then(ticks);
    }
  };
})();
