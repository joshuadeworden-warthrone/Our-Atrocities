/* Historical Expeditions: one subject followed across the globe, stop by stop. Loaded only when a reader opens one.
   The museum's documentaries use the same way of travelling: their places come from data/atlas/film-places.json, and each leads back to its moment in the film.
   Not a lesson (those teach a collection and ask questions, app.js "Guided tour") and not free exploring: a chosen order of places, the reason
   for going from each to the next, and the evidence at each. Texts and sources: data/atlas/expeditions.json.
   docs/atlas-in-motion.md ("Historical Expeditions") says how it works. */
(function () {
  'use strict';
  var host, all = [], x = null, at = -1, best = 0, leg = 1, flight = 0, frame = 0, before = null, opener = null, small = false, moment = null, pair = 0, gone = 0, shown = null, grown = 0, painted = '', RAD = Math.PI / 180;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var spanish = function () { return !!(window.OAPrefs && window.OAPrefs.lang() === 'es'); };
  var S = function (en, es) { return spanish() ? es : en; }, L = function (t) { return esc(spanish() ? t.es : t.en); };
  var still = function () { return !!(window.OAPrefs && window.OAPrefs.reducedMotion && window.OAPrefs.reducedMotion()); };
  var phone = function () { return innerWidth <= 700; };
  var OUT = function (u) { return /^https/.test(u) ? ' target="_blank" rel="noopener"' : ''; };
  var Y = function (y) { return y < 0 ? -y + S(' BCE', ' a. e. c.') : String(y); }, N = function (n) { return n.toLocaleString(spanish() ? 'es' : 'en'); };
  var km = function (n) { return S('about ', 'unos ') + (n >= 1e6 ? (n / 1e6).toLocaleString(spanish() ? 'es' : 'en') + S(' million', n >= 2e6 ? ' millones de' : ' millón de') : N(n)) + ' km²'; };
  function saved(id, n) { try { if (n == null) return +localStorage.getItem('oa-expedition-' + id) || 0; if (!document.documentElement.classList.contains('oa-no-trace')) localStorage.setItem('oa-expedition-' + id, n); } catch (e) { return 0; } }

  /* ---------- The way between two stops ---------- */
  function vec(p) { var c = Math.cos(p.lat * RAD); return [c * Math.cos(p.lng * RAD), c * Math.sin(p.lng * RAD), Math.sin(p.lat * RAD)]; }
  function apart(a, b) { var u = vec(a), v = vec(b); return Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1] + u[2] * v[2]))); }
  function along(a, b, t) {   // the shortest way over the ground
    var d = apart(a, b); if (d < 1e-6) return { lat: b.lat, lng: b.lng };
    var u = vec(a), v = vec(b), k = Math.sin((1 - t) * d) / Math.sin(d), l = Math.sin(t * d) / Math.sin(d), p = [0, 1, 2].map(function (i) { return k * u[i] + l * v[i]; });
    return { lat: Math.asin(Math.max(-1, Math.min(1, p[2]))) / RAD, lng: Math.atan2(p[1], p[0]) / RAD };
  }
  // Up, over and down again: the farther the next stop, the higher the camera goes. `tick` hears how much of the way is done.
  function fly(to, tick) {
    var my = ++flight, globe = host.globe(), from = globe.pointOfView(), d = apart(from, to), top = Math.min(1.9, .3 + d * .95), seconds = Math.min(6.5, 2.2 + d * 2.4);
    host.hold(); globe.controls().minDistance = globe.getGlobeRadius() * 1.0001;
    return new Promise(function (done) {
      var begun = 0, peak = Math.max(top, from.altitude, to.altitude);
      requestAnimationFrame(function step(now) {
        if (my !== flight) { done(false); return; }
        begun = begun || now; var t = Math.min(1, (now - begun) / 1000 / seconds), e = t * t * (3 - 2 * t), side = Math.max(0, Math.min(1, (t - .1) / .8)); side = side * side * (3 - 2 * side);
        // Heights change by an even factor, which the eye reads as an even climb; the hump is what the distance asks for.
        var flat = from.altitude * Math.pow(to.altitude / from.altitude, e), hump = Math.pow(peak / Math.sqrt(from.altitude * to.altitude), Math.pow(Math.sin(Math.PI * t), 1.2));
        var p = along(from, to, side); globe.pointOfView({ lat: p.lat, lng: p.lng, altitude: Math.min(peak, flat * hump) }, 0); tick(side);
        if (t < 1) requestAnimationFrame(step); else done(true);
      });
    });
  }

  function far(a, b) { var km = apart(a, b) * 6371; return (Math.round(km / 100) * 100).toLocaleString(spanish() ? 'es' : 'en') + ' km'; }
  var wait = function (ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); };
  /* The camera moves. A stop names one with `move`; every one ends over the stop, tells `tick` how much of the way is done, and stops at once when `flight` changes.
     arrive: up, over and down again. compare: first high enough to see the stop and its `other` place together, with the line between them, then down. */
  var MOVES = {
    arrive: function (s, there, tick) { return fly(there, tick); },
    compare: function (s, there, tick) {
      var mid = along(s, s.other, .5); mid.altitude = Math.max(.6, Math.min(3, 1 / Math.cos(Math.min(1.2, apart(s, s.other) / 2 + .22)) - 1 + .5)) * (phone() ? 2.4 : 1); pair = 0;
      return fly(mid, tick).then(function (ok) {
        if (!ok) return false; var my = flight, from = performance.now();
        return new Promise(function (done) { requestAnimationFrame(function step(now) { if (my !== flight) { pair = 1; done(false); return; } pair = Math.max(0, Math.min(1, (now - from) / 1600)); draw(); if (pair < 1) requestAnimationFrame(step); else done(true); }); });
      }).then(function (ok) { var my = flight; return ok && wait(1900).then(function () { return my === flight && fly(there, function () { tick(1); }); }); });
    }
  };

  /* What happens at a stop once the camera is there. A stop has `years` (the borders change from one year to the next; with `follow` the land of one power
     stands out from the rest), `ways` (lines of a documented movement of people grow from `a` to `b`), `counts` (a disc grows with the people counted in a
     city), or more than one; `acts` gives the order if it is not that one. The panel offers the same years as buttons, so nothing
     is only to be seen in motion. */
  var ACTS = {
    years: function (s, go) {
      return s.years.slice(1).reduce(function (before, y) { return before.then(function () { return go() && wait(2600); }).then(function () { return go() && turn(y); }); }, wait(0));
    },
    // From one count to the next. The disc grows in between, but a number is shown only for a year that was counted.
    counts: function (s, go) {
      grown = 0; tally(s, 0);
      return s.counts.slice(1).reduce(function (before, c, i) {
        return before.then(function () { return go() && wait(1100); }).then(function () {
          return go() && new Promise(function (done) { var from = performance.now(); requestAnimationFrame(function step(now) {
            if (!go()) { if (x && x.stops[at] === s) { grown = s.told; draw(); } done(); return; } var t = Math.max(0, Math.min(1, (now - from) / 900)); grown = i + t * t * (3 - 2 * t); if (t === 1) tally(s, i + 1); draw(); if (t < 1) requestAnimationFrame(step); else done();
          }); });
        });
      }, wait(0));
    },
    ways: function (s, go) {
      return new Promise(function (done) { var from = performance.now(); gone = 0; requestAnimationFrame(function step(now) { if (!go()) { gone = 1; draw(); done(); return; } gone = Math.max(0, Math.min(1, (now - from) / 2800)); draw(); if (gone < 1) requestAnimationFrame(step); else done(); }); }).then(function () { return go() && s.years && wait(1200); });
    }
  };
  function tally(s, i) {   // the count the panel and the map name
    document.querySelectorAll('#oax [data-count]').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.count === i)); });
    s.told = i; $('oax-say').textContent = s.counts[i][0] + ': ' + N(s.counts[i][1]) + ' ' + S('people', 'personas');
  }
  // The land of one power stands out: the same two colors as "Follow an empire" in Historical Reconstruction.
  function follow(s) {
    var key = s && s.follow ? s.follow.names.join() : ''; if (key === painted || !window.OABorders) return; painted = key;
    window.OABorders.paint(key ? function (p) { return s.follow.names.indexOf(p.ruler || p.name) !== -1 || s.follow.names.indexOf(p.name) !== -1 ? { globe: 'rgba(224,164,88,.58)', flat: '#a3743a' } : { globe: 'rgba(120,114,104,.10)', flat: '#2a2825' }; } : null);
  }
  function turn(y) {   // to the borders of another year; done once they are on the map, so that on a slow machine every year is still seen for its time
    var asked = shown = y, there = new Promise(function (ok) {
      var over = function () { document.removeEventListener('oa-borders', over); clearTimeout(late); requestAnimationFrame(function () { requestAnimationFrame(ok); }); }, late = setTimeout(over, 8000);
      if (window.OABorders && window.OABorders.wanted() === y) over(); else document.addEventListener('oa-borders', over);
    });
    host.year(y); draw();
    document.querySelectorAll('#oax [data-year]').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.year === asked)); });
    if (x && x.stops[at]) $('oax-say').textContent = S('Borders in', 'Fronteras en') + ' ' + Y(y);
    return there;
  }
  function play(s) {
    if (!s.years && !s.ways && !s.counts) return; if (still()) { gone = 1; draw(); return; }
    var my = flight, go = function () { return x && x.stops[at] === s && my === flight; }; if (s.years && shown !== s.years[0]) turn(s.years[0]); if (s.ways) gone = 0;
    (s.acts || ['years', 'ways', 'counts']).filter(function (k) { return s[k]; }).reduce(function (before, k) { return before.then(function () { return go() && ACTS[k](s, go); }); }, wait(300)).then(function () { if (x && x.stops[at] === s) { gone = 1; draw(); } });
  }

  /* ---------- The journey drawn on the map ---------- */
  function view() {
    if (host.mode() === 'map') {
      var svg = $('oa-map-svg'), m = svg && svg.getScreenCTM(); if (!m || !m.a) return null;
      var see = function (p) { return { x: (p.lng + 180) / .36 * m.a + m.e, y: (90 - p.lat) / .36 * m.d + m.f }; }; see.frame = svg.getBoundingClientRect(); return see;
    }
    var globe = host.globe(); if (host.mode() !== 'globe' || !globe || document.body.classList.contains('oam-site')) return null;
    var v = globe.pointOfView(), edge = 1 / (1 + v.altitude) + .01, here = vec(v);
    return function (p) { var u = vec(p); return here[0] * u[0] + here[1] * u[1] + here[2] * u[2] < edge ? null : globe.getScreenCoords(p.lat, p.lng, 0); };
  }
  function line(see, a, b, upTo) {
    var n = Math.max(6, Math.ceil(apart(a, b) * 26)), d = '', on = false, last = null;
    for (var i = 0; i <= n; i++) {
      var t = Math.min(i / n, upTo), p = along(a, b, t), c = see(p);
      if (c && last && Math.abs(c.x - last.x) > innerWidth * .6) on = false;   // the flat map ends here and goes on at its other side
      if (c) d += (on ? 'L' : 'M') + c.x.toFixed(1) + ' ' + c.y.toFixed(1); on = !!c; last = c; if (t === upTo) break;
    }
    return d;
  }
  function draw() {
    var svg = $('oax-way'), box = $('oax-pins'); if (!x) { svg.innerHTML = ''; box.innerHTML = ''; $('oax-year').hidden = true; return; }
    var see = view(); if (!see) { svg.innerHTML = ''; box.hidden = $('oax-year').hidden = true; return; } box.hidden = false;
    var f = see.frame; svg.style.clipPath = f ? 'inset(' + [f.top, innerWidth - f.right, innerHeight - f.bottom, f.left].map(function (n) { return Math.max(0, n) + 'px'; }).join(' ') + ')' : '';   // the flat map has an edge
    svg.innerHTML = x.line === false ? '' : x.stops.slice(1).map(function (s, i) {
      var past = i + 1 < at || i + 1 === at && leg >= 1, now = i + 1 === at, a = x.stops[i], out = '<path class="oax-ahead" d="' + line(see, a, s, 1) + '"/>';
      if (past || now) { var d = line(see, a, s, past ? 1 : leg); out += '<path class="oax-under" d="' + d + '"/><path class="oax-done" d="' + d + '"/>'; }
      return out;
    }).join('');
    var own = x.stops[at], ends = own && own.other && pair > 0 ? [{ lat: own.other.lat, lng: own.other.lng, html: L(own.other.name) + '<small>' + far(own, own.other) + '</small>' }] : [], put = [];
    if (own && own.other && pair > 0) svg.innerHTML += '<path class="oax-pair" d="' + line(see, own, own.other, pair) + '"/>';
    if (own && own.ways && gone > 0) {
      svg.innerHTML += own.ways.map(function (w) { var d = line(see, spot(w.a), spot(w.b), gone); return '<path class="oax-under" d="' + d + '"/><path class="oax-went" d="' + d + '"/>'; }).join('');
      own.ways.forEach(function (w) { var p = along(spot(w.a), spot(w.b), gone); ends.push({ lat: p.lat, lng: p.lng, html: gone === 1 ? L(w.to) : '' }); });
    }
    if (own && own.counts) { var c0 = see(own); if (c0) svg.innerHTML += '<circle class="oax-city" cx="' + c0.x.toFixed(1) + '" cy="' + c0.y.toFixed(1) + '" r="' + disc(own).toFixed(1) + '"/>'; }
    var me = own && see(own), long = function (html) { return html.replace(/<small>.*/, '').length * 8.4 + 34; }, limit = f ? f.right : innerWidth, flip = !!me && me.x + long(L(own.name)) > limit, taken = me ? [{ left: me.x - (flip ? long(L(own.name)) : 0), right: me.x + (flip ? 0 : long(L(own.name))), y: me.y }] : [];
    box.lastElementChild.innerHTML = ends.map(function (e) {   // a name that would cover another goes to the left of its point, or is left to the panel
      var c = see(e), w = long(e.html); if (!c) return '';
      var place = function (left) { return { left: left ? c.x - w : c.x, right: left ? c.x : c.x + w, y: c.y }; }, fits = function (p) { return p.left > (f ? f.left : 0) && p.right < limit && taken.every(function (t) { return Math.abs(t.y - p.y) > 27 || t.left > p.right || t.right < p.left; }); };
      var left = e.html && !fits(place(false)), name = e.html && (!left || fits(place(true))); if (name) taken.push(place(left));
      return '<div class="oax-twin' + (left ? ' is-left' : '') + '" style="transform:translate(' + c.x.toFixed(1) + 'px,' + c.y.toFixed(1) + 'px)"><i></i>' + (name ? '<span>' + e.html + '</span>' : '') + '</div>';
    }).join('');
    $('oax-year').hidden = !(own && (own.years && shown != null || own.counts)); if (!$('oax-year').hidden) { var o = free(); $('oax-year').textContent = own.counts ? own.counts[own.told][0] + ' · ' + N(own.counts[own.told][1]) + ' ' + S('people', 'personas') : S('Borders in', 'Fronteras en') + ' ' + Y(shown); $('oax-year').style.left = (phone() ? 12 : o.x) + 'px'; $('oax-year').style.top = (phone() ? headerEnd() + 12 : document.querySelector('.oa-mapbar').getBoundingClientRect().top - 40) + 'px'; }
    x.stops.forEach(function (s, i) {
      var b = box.children[i], c = see(s); if (c && f && (c.x < f.left || c.x > f.right || c.y < f.top || c.y > f.bottom)) c = null; b.classList.toggle('is-away', !c); b.classList.toggle('is-here', i === at); b.classList.toggle('is-flip', i === at && flip); b.classList.toggle('is-past', i < at); if (!c) return;
      b.style.transform = 'translate(' + c.x.toFixed(1) + 'px,' + c.y.toFixed(1) + 'px)'; put.push({ b: b, c: c, i: i });
    });
    // Stops close together from this height share one spot: the one the reader is at stays on top, and names that would touch are left out.
    put.sort(function (p, q) { return (q.i === at) - (p.i === at) || p.i - q.i; });
    var said = []; put.forEach(function (p) {
      var hit = said.some(function (o) { return Math.abs(o.x - p.c.x) < 78 && Math.abs(o.y - p.c.y) < 30; }); p.b.classList.toggle('is-mute', hit || p.i !== at && !!(own && own.ways)); p.b.classList.toggle('is-under', said.some(function (o) { return Math.hypot(o.x - p.c.x, o.y - p.c.y) < 20; })); said.push(p.c);
    });
  }
  // The disc's area stands for the number of people. Between two counts its size is in between.
  function disc(s) {
    var i = Math.floor(grown), a = s.counts[i][1], b = (s.counts[i + 1] || s.counts[i])[1], most = Math.max.apply(null, s.counts.map(function (c) { return c[1]; }));
    return Math.min(120, free().room * .24) * Math.sqrt((a + (b - a) * (grown - i)) / most);
  }
  function spot(p) { return { lat: p[0], lng: p[1] }; }
  function moved() { if (x && !frame) frame = requestAnimationFrame(function () { frame = 0; draw(); }); }

  /* ---------- The panel ---------- */
  function strip() {
    return '<ol class="oax-strip">' + x.stops.map(function (s, i) {
      return '<li><button type="button" data-stop="' + i + '" class="' + (i < at || i <= best && i !== at ? 'is-seen' : '') + '"' + (i === at ? ' aria-current="step"' : '') + ' aria-label="' + S('Stop', 'Parada') + ' ' + (i + 1) + ': ' + L(s.name) + '" title="' + L(s.name) + '"><span>' + (i + 1) + '</span></button></li>';
    }).join('') + '</ol>';
  }
  function head(kicker) {
    return '<header class="oax-top"><p class="oax-kicker"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19c6 0 2-7 7-7s1-7 7-7"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="5" r="2"/></svg>' + kicker + '</p>' +
      (at >= 0 ? '<button type="button" class="oax-min" data-do="min" aria-expanded="' + !small + '">' + (small ? S('Read', 'Leer') : S('Map', 'Mapa')) + '</button>' : '') + '<button type="button" class="oax-x" data-do="end" aria-label="' + S('Leave the expedition', 'Salir de la expedición') + '">×</button></header>';
  }
  function notes(t, order) { var ns = (t.src || []).map(function (k) { var n = order.indexOf(k); return (n < 0 ? order.push(k) - 1 : n) + 1; }).sort(function (a, b) { return a - b; }); return ns.length ? '<sup>' + ns.join(', ') + '</sup>' : ''; }
  // The Atlas's menu stands along the bottom, its header at the top.
  function headerEnd() { return Math.max.apply(null, ['.topbar', '.main-row'].map(function (q) { var e = document.querySelector(q); return e ? e.getBoundingClientRect().bottom : 0; })); }
  function paint(html, focus) {
    var p = $('oax'); p.innerHTML = html; p.hidden = false; p.classList.toggle('is-small', small);
    var body = p.querySelector('.oax-body'); if (body) body.scrollTop = 0; host.center();
    var h = p.querySelector('h2'); if (focus && h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
  }
  var pick = function (e) { return '<button type="button" class="oax-pick" data-pick="' + e.id + '"><b>' + L(e.title) + '</b><span>' + L(e.lead) + '</span></button>'; };
  function intro() {
    at = -1; leg = 1; pair = 0; small = false; follow(null);
    if (!x) {
      paint(head(S('Historical Expeditions', 'Expediciones históricas')) + '<div class="oax-body"><h2>' + S('Choose an expedition', 'Elige una expedición') + '</h2>' + all.filter(function (e) { return !e.film; }).map(pick).join('') + '<h3>' + S('Follow a documentary on the globe', 'Sigue un documental en el globo') + '</h3>' + all.filter(function (e) { return e.film; }).map(pick).join('') + '</div>', true); draw(); return;
    }
    pins(); best = saved(x.id);
    paint(head(kind()) + '<div class="oax-body"><h2>' + L(x.title) + '</h2><p class="oax-when">' + L(x.years) + ' · ' + x.stops.length + ' ' + S('stops', 'paradas') + '</p><p class="oax-lead">' + L(x.lead) + '</p><p class="oax-ask">' + L(x.question) + '</p>' +
      '<ol class="oax-list">' + x.stops.map(function (s, i) { return '<li><button type="button" data-stop="' + i + '"><i>' + (i + 1) + '</i><b>' + L(s.name) + '</b><span>' + L(s.when) + '</span></button></li>'; }).join('') + '</ol>' +
      (x.line === false ? '<p class="oax-small">' + S('A line joins two ends of a movement. It is not the route, and its ends are approximate.', 'Una línea une los dos extremos de un movimiento. No es la ruta, y sus extremos son aproximados.') + '</p>' : '') + (x.film ? '<p class="oax-small">' + S('These are the places of the documentary, in its order. The line between them is not a route.', 'Estos son los lugares del documental, en su orden. La línea entre ellos no es una ruta.') + '</p></div>' : (x.line === false ? '' : '<p class="oax-small">' + S('The line on the map shows the order of this journey. It is not the route that people or cargo took.', 'La línea del mapa muestra el orden de este recorrido. No es la ruta que siguieron las personas ni la carga.') + '</p>') +
      '<p class="oax-small">' + S('An expedition follows one subject from place to place. For a course with questions, open the ', 'Una expedición sigue un tema de un lugar a otro. Si buscas un curso con preguntas, abre las ') + '<button type="button" class="oax-link" data-do="lessons">' + S('Lessons', 'Lecciones') + '</button>. ' + S('To look around on your own, close this panel.', 'Para explorar por tu cuenta, cierra este panel.') + '</p></div>') +
      '<footer>' + (best > 0 && best < x.stops.length ? '<button type="button" data-do="start">' + S('Start over', 'Empezar de nuevo') + '</button><button type="button" class="is-main" data-stop="' + best + '">' + S('Continue at stop', 'Seguir en la parada') + ' ' + (best + 1) + '</button>' : '<a href="' + page() + '">' + (x.film ? S('Watch the film', 'Ver la película') : S('Read it as a page', 'Leerla como página')) + '</a><button type="button" class="is-main" data-do="start">' + S('Begin', 'Empezar') + '</button>') + '</footer>', true);
    whole(); draw();
  }
  function kind() { return x.film ? S('Documentary on the globe', 'Documental en el globo') : S('Historical Expedition', 'Expedición histórica'); }
  function page(s) { return (x.film ? 'museum/' : 'expeditions/') + x.id + '.html' + (s ? '#scene=' + s.id + '&at=' + (moment && moment.id === s.id ? moment.line : s.line) : ''); }
  function sources(order) {
    return '<details class="oax-src"><summary>' + (order.length ? S('Sources for this stop', 'Fuentes de esta parada') + ' (' + order.length + ')' : S('About this point on the map', 'Sobre este punto del mapa')) + '</summary><ol>' + order.map(function (k) { var s = x.sources[k]; return '<li><a href="' + esc(s.url) + '"' + OUT(s.url) + '>' + esc(s.title) + '</a>, ' + esc(s.publisher) + '.' + (s.read ? ' ' + S('Read', 'Leída el') + ' ' + s.read + '.' : '') + '</li>'; }).join('') + '</ol>' +
      (x.stops[at].point ? '<p>' + L(x.stops[at].point.text) + (x.stops[at].point.source ? ' <a href="' + esc(x.stops[at].point.source) + '"' + OUT(x.stops[at].point.source) + '>' + esc(x.stops[at].point.by) + '</a>' : '') + '</p>' : '') + '</details>';
  }
  // Years as buttons, each with its number and a bar as long as the number is large.
  function bars(title, rows, kind, say, on) {
    var most = Math.max.apply(null, rows.map(function (r) { return r[1]; }));
    return '<div class="oax-bars" role="group" aria-label="' + title + '"><b>' + title + '</b>' + rows.map(function (r, i) {
      var key = kind === 'year' ? r[0] : i; return '<button type="button" data-' + kind + '="' + key + '" aria-pressed="' + (key === on) + '"><b>' + Y(r[0]) + '</b><i style="width:' + (r[1] / most * 100).toFixed(1) + '%"></i><span>' + say(r[1]) + '</span></button>';
    }).join('') + '</div>';
  }
  function stop(i, focus) {
    var s = x.stops[i], order = [], last = i === x.stops.length - 1;
    var lead = s.lead ? '<p class="oax-from">' + L(s.lead) + notes(s.lead, order) + '</p>' : '';
    var text = s.text.map(function (t) { return '<p>' + L(t) + notes(t, order) + '</p>'; }).join('');
    var pics = (s.pictures || []).map(function (p) {
      return '<figure><a href="' + esc(p.file) + '" target="_blank" rel="noopener" aria-label="' + S('Open the photograph in full', 'Abrir la fotografía completa') + '"><img src="' + esc(p.file) + '" alt="' + L(p.alt) + '" decoding="async"></a><figcaption><b>' + S('Primary evidence', 'Prueba primaria') + '.</b> ' + L(p.caption) + ' ' + L(p.date) + '. <a href="' + esc(p.source) + '"' + OUT(p.source) + '>' + esc(p.credit) + '</a></figcaption></figure>';
    }).join('') + (s.gap ? '<p class="oax-gap">' + L(s.gap) + '</p>' : '');
    if (x.film) pics = '<h3>' + S('In plain words', 'En palabras sencillas') + '</h3><p>' + L(s.note) + '</p>' + (s.care ? '<p class="oax-small">' + L(s.care) + '</p>' : '') + (s.other ? '<p class="oax-gap">' + S('Straight over the ground, it is about ', 'En línea recta sobre el suelo hay unos ') + far(s, s.other) + S(' from here to ', ' de aquí a ') + L(s.other.name) + ', ' + L(s.other.place) + '. <a href="' + esc(s.other.source) + '" target="_blank" rel="noopener">' + esc(s.other.by) + '</a></p>' : '');
    if (s.years) pics += (s.land ? bars(S('Land of ', 'Tierra de: ') + L(s.follow.title), s.land, 'year', function (n) { return n ? km(n) : S('not on the map', 'no está en el mapa'); }, s.years[0]) :
      '<div class="oax-years" role="group" aria-label="' + S('Borders in', 'Fronteras en') + '"><b>' + S('Borders in', 'Fronteras en') + '</b>' + s.years.map(function (y) { return '<button type="button" data-year="' + y + '" aria-pressed="' + (y === s.years[0]) + '">' + Y(y) + '</button>'; }).join('') + '</div>') + '<p class="oax-small">' +
      (s.land ? S('The areas are measured on this map, so they are approximate. ', 'Las superficies se midieron en este mapa, así que son aproximadas. ') : '') +
      S('This map shows who controlled the land, not who had a right to it. Borders: ', 'Este mapa muestra quién controlaba la tierra, no quién tenía derecho a ella. Fronteras: ') + '<a href="https://doi.org/10.1038/s41597-025-04516-9" target="_blank" rel="noopener">Cliopatria</a>' + S(' to 1945, ', ' hasta 1945, ') + '<a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener">Natural Earth</a>' + S(' after.', ' después.') + '</p>';
    if (s.ways) pics += '<p class="oax-gap">' + S('The lines go to: ', 'Las líneas van a: ') + s.ways.map(function (w) { return L(w.to); }).filter(function (n, k, all) { return all.indexOf(n) === k; }).join(', ') + '. ' + S('They are not routes, and their ends are approximate.', 'No son rutas, y sus extremos son aproximados.') + '</p>';
    if (s.counts) pics += bars(S('People counted', 'Personas contadas'), s.counts, 'count', N, s.told) + '<p class="oax-small">' + L(s.counted) + notes(s.counted, order) + ' ' + S('The disc’s area stands for the number of people, not for the size of the city on the ground.', 'La superficie del disco representa el número de personas, no el tamaño de la ciudad sobre el terreno.') + '</p>';
    if ((s.ways || s.years || s.counts) && !still()) pics += '<button type="button" class="oax-link oax-again" data-do="again">' + S('Play it again', 'Verlo otra vez') + '</button>';
    var links = (x.film ? '<a href="' + esc(page(s)) + '"><b>' + (moment && moment.id === s.id ? S('Go back to the film', 'Vuelve a la película') : S('Watch this moment', 'Mira este momento')) + '</b>' + L(x.title) + '</a>' : '') + (s.document ? '<a href="documents/' + s.document.id + '.html"><b>' + S('Primary evidence', 'Prueba primaria') + '</b>' + L(s.document.text) + '</a>' : '') + (s.film ? '<a href="' + esc(s.film.link) + '"><b>' + S('Documentary', 'Documental') + '</b>' + L(s.film.text) + '</a>' : '') +
      (s.record || s.close ? '<button type="button" data-record="' + (s.record || x.record) + '"><b>' + S('Record', 'Registro') + '</b>' + S('Read the full record', 'Lee el registro completo') + '</button>' : '');
    paint(head(S('Stop', 'Parada') + ' ' + (i + 1) + ' ' + S('of', 'de') + ' ' + x.stops.length) + strip() + '<div class="oax-body">' + lead + (x.film ? '<p class="oax-small">' + S('From the documentary ', 'Del documental ') + '<a href="' + esc(page(s)) + '">' + L(x.title) + '</a></p>' : '') + '<p class="oax-when">' + L(s.when) + '</p><h2>' + L(s.name) + '</h2><p class="oax-place">' + L(s.place) + (x.film && s.year == null ? S('. The borders shown are today’s.', '. Las fronteras son las de hoy.') : '') + '</p><h3>' + L(s.title) + '</h3>' + text + (s.note && !x.film ? '<p class="oax-small">' + L(s.note) + '</p>' : '') + pics + (links ? '<div class="oax-links">' + links + '</div>' : '') + sources(order) + '</div>' +
      '<footer><button type="button" data-do="' + (i ? 'back' : 'intro') + '">' + S('Back', 'Atrás') + '</button><button type="button" class="is-main" data-do="' + (last ? 'finish' : 'next') + '">' + (last ? S('Finish', 'Terminar') : S('On to', 'Hacia') + ' ' + L(x.stops[i + 1].name)) + '</button></footer>', focus);
  }
  function finish() {
    ++flight; pair = 0; at = x.stops.length; leg = 1; small = false; best = 0; saved(x.id, 0); follow(null); host.year(before.year);
    if (x.film) {
      paint(head(kind()) + '<div class="oax-body"><h2>' + L(x.question) + '</h2><p class="oax-lead">' + S('That was the last place of this documentary on the globe.', 'Ese era el último lugar de este documental en el globo.') + '</p><div class="oax-links"><a href="' + page() + '"><b>' + S('Watch the film', 'Ver la película') + '</b>' + L(x.title) + '</a></div><h3>' + S('Go further', 'Sigue adelante') + '</h3>' + all.filter(function (e) { return e !== x; }).map(pick).join('') + '</div>' +
        '<footer><button type="button" data-do="copy">' + S('Copy link', 'Copiar enlace') + '</button><button type="button" class="is-main" data-do="end">' + S('Back to the Atlas', 'Volver al Atlas') + '</button></footer>', true);
      whole(); draw(); return;
    }
    paint(head(S('End of the expedition', 'Fin de la expedición')) + '<div class="oax-body"><h2>' + L(x.question) + '</h2><p class="oax-lead">' + L(x.end) + '</p><h3>' + S('Go further', 'Sigue adelante') + '</h3><div class="oax-links">' + x.more.map(function (m) { return '<a href="' + esc(m[0]) + '"><b>' + L(m[1]) + '</b>' + L(m[2]) + '</a>'; }).join('') + '</div>' +
      '<h3>' + S('Ask Theia', 'Pregúntale a Theia') + '</h3><div class="oax-links">' + x.ask.map(function (q) { return '<a href="index.html?q=' + encodeURIComponent(q.en) + '">' + L(q) + '</a>'; }).join('') + '</div><p class="oax-small">' + S('Claude, an AI model, read the sources and wrote these texts. No historian has reviewed them yet. There is no documentary on this subject yet.', 'Claude, un modelo de IA, leyó las fuentes y escribió estos textos. Ningún historiador los ha revisado todavía. Aún no hay un documental sobre este tema.') + '</p></div>' +
      '<footer><button type="button" data-do="copy">' + S('Copy link', 'Copiar enlace') + '</button><button type="button" class="is-main" data-do="end">' + S('Back to the Atlas', 'Volver al Atlas') + '</button></footer>', true);
    whole(); draw();
  }

  /* ---------- Going to a stop ---------- */
  function free() {
    var r = $('oax').getBoundingClientRect(), top = headerEnd(), end = document.querySelector('.oa-mapbar').getBoundingClientRect().top;
    return phone() ? { x: innerWidth / 2, y: (top + r.top) / 2, room: Math.min(innerWidth, r.top - top) } : { x: (r.right + innerWidth) / 2, y: (top + end) / 2, room: Math.min(innerWidth - r.right, end - top) };
  }
  function look(s) { return s.look || s; }   // a stop with lines is seen from over the middle of them
  function whole() {   // all of the journey, as far as one side of the Earth can show it
    if (host.mode() === 'map') { host.flatTo(12, 0, 1); return; }
    var globe = host.globe(); if (!globe || host.mode() !== 'globe') return;
    var s = x.stops[Math.max(0, Math.min(at, x.stops.length - 1))]; host.hold(); globe.controls().minDistance = globe.getGlobeRadius() * 1.0001; globe.pointOfView({ lat: s.lat * .6, lng: s.lng, altitude: phone() ? 2.6 : 1.9 }, still() ? 0 : 1600);
  }
  function flat() { var s = x && x.stops[at]; if (!s || host.mode() !== 'map') return; var f = free(); host.show(look(s), { x: f.x, y: f.y }, { wide: s.wide || 34, room: Math.max(160, f.room) }); }
  function go(i) {
    var s = x.stops[i], forward = i === at + 1 && i > 0, globe = host.globe(), my; if (!s) return;
    host.clear(); at = i; if (!phone()) small = false; best = Math.max(best, i); saved(x.id, best); follow(s); if (s.counts) { s.told = still() ? s.counts.length - 1 : 0; grown = s.told; } host.year(s.year == null ? null : s.year); stop(i, true); my = ++flight; pair = s.other ? 1 : 0; gone = s.ways && still() ? 1 : 0; shown = s.years ? s.year : null;
    if (host.mode() !== 'globe' || !globe) { leg = 1; flat(); draw(); say(s); play(s); return; }
    var there = { lat: look(s).lat, lng: look(s).lng, altitude: s.close ? .3 : s.altitude * (phone() ? s.look ? 2.8 : 1.5 : 1) }, down = function () { if (s.close) window.OAMotion.travel({ place: s.close, borders: false }); };
    if (still()) { leg = 1; host.hold(); globe.controls().minDistance = globe.getGlobeRadius() * 1.0001; if (!s.close) globe.pointOfView(there, 0); draw(); down(); say(s); return; }
    leg = forward ? 0 : 1; document.body.classList.add('oax-flying');
    (MOVES[s.move] || MOVES.arrive)(s, there, function (t) { if (forward) leg = t; moved(); }).then(function (ok) {
      if (!ok && x && at === i) { leg = 1; if (s.other) pair = 1; if (s.ways) gone = 1; }   // stopped on the way: the line is whole all the same
      if (at === i) document.body.classList.remove('oax-flying'); draw(); if (ok && x && at === i) { host.settle(); down(); say(s); play(s); }
    });
  }
  function say(s) { $('oax-say').textContent = S('Arrived at', 'Llegada a') + ' ' + (spanish() ? s.name.es : s.name.en); }
  function pins() {
    $('oax-pins').innerHTML = x.stops.map(function (s, i) { return '<button type="button" tabindex="-1" data-stop="' + i + '"><i>' + (i + 1) + '</i><span>' + L(s.name) + '</span></button>'; }).join('') + '<div></div>';
  }

  /* ---------- Beginning and leaving ---------- */
  function open(id, n, line) {   // n: a stop's number, or the name of a scene of a film, with the line the visitor left
    if ($('oax').hidden) { opener = document.activeElement; before = { year: host.borders(), events: host.eventsOn() }; host.clear(); if (host.mode() === 'list' || !host.globe() && host.mode() === 'globe') host.toMap(); if (before.events) host.records(false); }
    x = id ? all.find(function (e) { return e.id === id; }) || null : null; document.body.classList.add('oax-open'); $('oax-way').style.display = ''; at = -1; moment = null;
    if (x && x.film) { var k = x.stops.findIndex(function (s) { return s.id === n; }); if (k >= 0) { moment = { id: n, line: line || 0 }; n = k + 1; } }
    if (x && n > 0 && x.stops[n - 1]) { pins(); best = saved(x.id); go(n - 1); } else intro();
  }
  function end(quiet) {
    if (!$('oax') || $('oax').hidden) return; flight++; x = null; at = -1; $('oax').hidden = true; document.body.classList.remove('oax-open', 'oax-flying'); $('oax-say').textContent = ''; draw();
    follow(null); host.year(before.year); if (before.events) host.records(true); host.center();
    var globe = host.globe(); if (globe && !quiet && globe.pointOfView().altitude < .2) { var p = globe.pointOfView(); host.hold(); globe.pointOfView({ lat: p.lat, lng: p.lng, altitude: 1.6 }, still() ? 0 : 1500); }
    if (!quiet && opener && opener.isConnected && opener.offsetParent) opener.focus({ preventScroll: true });
  }
  function act(ev) {
    var b = ev.target.closest('button'); if (!b) return; var d = b.dataset.do;
    if (b.dataset.pick) { x = all.find(function (e) { return e.id === b.dataset.pick; }); intro(); }
    else if (b.dataset.stop) go(+b.dataset.stop);
    else if (b.dataset.year) { flight++; gone = 1; turn(+b.dataset.year); }
    else if (b.dataset.count) { flight++; grown = +b.dataset.count; tally(x.stops[at], grown); draw(); }
    else if (b.dataset.record) host.open(b.dataset.record);
    else if (d === 'start') { best = 0; go(0); } else if (d === 'next') go(at + 1); else if (d === 'back') go(at - 1); else if (d === 'again') { flight++; if (x.stops[at].ways) gone = 0; play(x.stops[at]); } else if (d === 'intro') intro(); else if (d === 'finish') finish(); else if (d === 'end') end();
    else if (d === 'lessons') { end(true); host.lessons(); }
    else if (d === 'min') { small = !small; $('oax').classList.toggle('is-small', small); b.setAttribute('aria-expanded', String(!small)); b.textContent = small ? S('Read', 'Leer') : S('Map', 'Mapa'); host.center(); }
    else if (d === 'copy') host.copy(b, link());
  }
  function link() { return location.href.split('#')[0] + (x.film ? '#film=' : '#expedition=') + x.id + (x.film ? x.stops[at] ? '.' + x.stops[at].id : '' : at > 0 && at < x.stops.length ? '.' + (at + 1) : ''); }
  function start(h, version) {
    host = h;
    var get = function (f) { return fetch('data/atlas/' + f + '.json' + version).then(function (r) { if (!r.ok) throw Error('HTTP ' + r.status); return r.json(); }); };
    return Promise.all([get('expeditions'), host.placesReady(), get('film-places')]).then(function (got) {
      var close = {}; host.places().forEach(function (p) { close[p.id] = p; });
      all = got[0].expeditions.concat(got[2].films); all.forEach(function (e) { e.stops.forEach(function (s) { if (s.close) { s.lat = close[s.close].lat; s.lng = close[s.close].lng; } }); });
      var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), pin = document.createElement('div'), p = document.createElement('section'), said = document.createElement('p'), tools = $('oa-canvas-tools');
      svg.id = 'oax-way'; svg.setAttribute('class', 'oax-way'); svg.setAttribute('aria-hidden', 'true'); pin.id = 'oax-pins'; pin.className = 'oax-pins'; pin.setAttribute('aria-hidden', 'true');
      p.id = 'oax'; p.className = 'oax'; p.hidden = true; p.setAttribute('aria-label', S('Historical Expedition', 'Expedición histórica')); said.id = 'oax-say'; var when = document.createElement('p'); when.id = 'oax-year'; when.className = 'oax-year'; when.hidden = true; when.setAttribute('aria-hidden', 'true'); said.className = 'sr-only'; said.setAttribute('role', 'status');
      [svg, pin, when, p, said].forEach(function (el) { tools.parentNode.insertBefore(el, tools); });
      p.addEventListener('click', act); pin.addEventListener('click', act); addEventListener('resize', function () { moved(); });
      // The flat map says nothing when it moves: its window on the world is watched instead. Changing between 3D and 2D stays at the same stop.
      if ($('oa-map-svg')) new MutationObserver(moved).observe($('oa-map-svg'), { attributes: true, attributeFilter: ['viewBox'] });
      tools.addEventListener('click', function (ev) { if (x && ev.target.closest('[data-view]')) { flight++; requestAnimationFrame(function () { if (x) { leg = 1; flat(); draw(); } }); } });
      // The reader's hand on the globe ends the flight, not the expedition.
      ['pointerdown', 'wheel'].forEach(function (k) { $('globe').addEventListener(k, function () { if (x) flight++; }, { passive: true }); });
      document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && !p.hidden && !document.body.classList.contains('story-open') && !document.body.classList.contains('oam-looking')) { ev.stopImmediatePropagation(); end(); } }, true);
    });
  }
  window.OAExpeditions = { start: start, open: open, end: end, moved: moved, active: function () { return !!$('oax') && !$('oax').hidden; }, link: function () { return x ? link() : ''; }, at: function () { return at; }, flying: function () { return document.body.classList.contains('oax-flying'); } };
})();
