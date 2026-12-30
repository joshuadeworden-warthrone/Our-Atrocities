/* Two shelves of the Atlas: Journeys (lessons, expeditions and documentaries to follow on the globe) and what can be listed under the
   timeline. Loaded when one of them first opens. app.js hands over everything it needs (researchHost). docs/atlas-research.md says more. */
(function () {
  'use strict';
  var H, $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var es = function () { return !!(window.OAPrefs && window.OAPrefs.lang() === 'es'); };
  function T(en, sp) { return es() ? sp : en; }
  function L(o) { return o ? T(o.en, o.es) : ''; }
  function word(s) { return window.OAPrefs && window.OAPrefs.t ? window.OAPrefs.t(s) : s; }
  function num(n) { return Number(n).toLocaleString(es() ? 'es' : 'en-US'); }
  function icon(name) { var u = document.querySelector('#discover-subject use'); return '<svg class="ico" aria-hidden="true"><use href="' + u.getAttribute('href').replace(/#.*/, '#' + name) + '"/></svg>'; }

  /* ---------- Journeys ---------- */
  var KINDS = [['all', 'Everything', 'Todo'], ['lesson', 'Lessons', 'Lecciones'], ['trip', 'Expeditions', 'Expediciones'], ['film', 'Documentaries', 'Documentales']];
  var list = null, tab = 'all', open = null, coming = null;
  function saved(id) { try { return +localStorage.getItem('oa-expedition-' + id) || 0; } catch (e) { return 0; } }
  // The stop where the reader left an expedition. The store counts from nought, and nought is also a journey not begun or finished.
  function reached(id, n) { var s = saved(id); return s ? Math.min(n, s + 1) : 0; }
  function ready() {
    if (!coming) {
      coming = Promise.all([H.lessons(), H.expeditions()]).then(function (got) {
        var close = {}; H.closeUps().forEach(function (p) { close[p.id] = p; });
        list = got[1].filter(function (x) { return !x.film; }).map(trip).concat(got[0].map(lesson), got[1].filter(function (x) { return x.film; }).map(trip));
        function trip(x) {
          var pic = JSON.stringify(x.stops).match(/assets\/expeditions\/[\w-]+\.webp/), at = reached(x.id, x.stops.length), n = x.stops.length;
          return { id: x.id, kind: x.film ? 'film' : 'trip', title: L(x.title), blurb: L(x.lead), years: L(x.years), ask: L(x.question), n: n, at: at, done: false, page: (x.film ? 'museum/' : 'expeditions/') + x.id + '.html', ends: x.line === false, cover: pic && { src: pic[0] },
            stops: x.stops.map(function (s) { var c = s.close && close[s.close] || s; return { title: L(s.name), when: L(s.when) || '', lat: c.lat, lng: c.lng }; }) };
        }
      });
      coming.catch(function () { coming = null; });
    }
    return coming;
  }
  function lesson(l) { return { id: l.key, kind: 'lesson', title: word(l.title), blurb: l.blurb, learn: l.learn, chapters: l.chapters, n: l.n, at: l.at, done: l.done, minutes: Math.max(5, l.n * 2), cover: l.cover && { src: l.cover.src.replace(/^(assets\/photos\/.+)\.webp$/, '$1-small.webp') }, stops: l.stops }; }
  function kindName(j) { return j.kind === 'lesson' ? T('Lesson', 'Lección') : j.kind === 'trip' ? T('Expedition', 'Expedición') : T('Documentary', 'Documental'); }
  function facts(j) { return j.n + ' ' + T('stops', 'paradas') + (j.minutes ? T(', about ', ', unos ') + j.minutes + ' min' : j.years ? ', ' + j.years : ''); }
  // The land of the world and the way between the stops, cut to the part of the Earth the journey crosses.
  var landPath = null;
  function land() {
    if (landPath != null) return landPath;
    var out = '';
    H.land().forEach(function (f) {
      var g = f.geometry; (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).forEach(function (poly) {
        var last = null, d = ''; poly[0].forEach(function (p) { var x = Math.round((p[0] + 180) * 2), y = Math.round((90 - p[1]) * 2); if (last && Math.abs(last[0] - x) + Math.abs(last[1] - y) < 2) return; d += (d ? last && Math.abs(last[0] - x) > 360 ? 'M' : 'L' : 'M') + x + ' ' + y; last = [x, y]; });
        if (d.length > 24) out += d + 'z';
      });
    });
    return landPath = out;
  }
  function route(j) {
    var p = j.stops.filter(function (s) { return s.lat != null; }).map(function (s) { return [(s.lng + 180) * 2, (90 - s.lat) * 2]; }); if (!p.length) return '';
    var xs = p.map(function (q) { return q[0]; }), ys = p.map(function (q) { return q[1]; }), a = Math.min.apply(null, xs), b = Math.max.apply(null, xs), c = Math.min.apply(null, ys), d = Math.max.apply(null, ys);
    var w = Math.max(90, (b - a) * 1.25, (d - c) * 1.35 * 1.7), h = w / 1.7, x = Math.max(0, Math.min(720 - Math.min(w, 720), (a + b - w) / 2)), y = (c + d - h) / 2, u = w / 300;
    return '<svg class="jo-map" viewBox="' + [x, y, w, h].map(function (n) { return n.toFixed(1); }).join(' ') + '" role="img" aria-label="' + esc(T('The stops on a flat map', 'Las paradas en un mapa plano')) + '"><path class="is-land" d="' + land() + '"/><path class="is-way" pathLength="1" stroke-width="' + (1.5 * u).toFixed(2) + '" d="M' + p.map(function (q) { return q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join('L') + '"/>' +
      p.map(function (q, i) { return '<circle data-at="' + i + '" cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="' + (3.6 * u).toFixed(2) + '" stroke-width="' + u.toFixed(2) + '"/>'; }).join('') + '</svg>';
  }
  function bar(j) { return j.at && !j.done ? '<i class="jo-bar" aria-hidden="true"><i style="width:' + Math.round(j.at / j.n * 100) + '%"></i></i>' : ''; }
  function card(j) {
    var state = j.done ? T('Finished', 'Terminado') : j.at ? T('At stop ', 'En la parada ') + j.at + T(' of ', ' de ') + j.n : '';
    return '<button type="button" class="jo-card" data-journey="' + j.kind + ':' + esc(j.id) + '">' + '<span class="jo-pic">' + (j.cover ? '<img src="' + esc(j.cover.src) + '" alt="" loading="lazy" decoding="async" onerror="this.remove()">' : route(j)) + (state ? '<em>' + esc(state) + '</em>' : '') + bar(j) + '</span>' +
      '<span class="jo-words"><small class="is-' + j.kind + '">' + esc(kindName(j)) + '</small><b>' + esc(j.title) + '</b><span>' + esc(facts(j)) + '</span></span></button>';
  }
  function draw(focus) {
    var box = $('journeys'); if (!list) return;
    if (open) { sheet(open, focus); return; }
    H.preview(null); box.classList.remove('is-sheet'); $('discover').classList.remove('is-sheet');
    var begun = list.filter(function (j) { return j.at && !j.done; }), rows = list.filter(function (j) { return tab === 'all' || j.kind === tab; });
    if (tab === 'all') rows = begun.concat(rows.filter(function (j) { return begun.indexOf(j) === -1; }));
    box.innerHTML = '<div class="jo-tabs" role="tablist" aria-label="' + esc(T('Kinds of journey', 'Tipos de recorrido')) + '">' + KINDS.map(function (k) {
      var n = list.filter(function (j) { return k[0] === 'all' || j.kind === k[0]; }).length;
      return '<button type="button" role="tab" id="jo-tab-' + k[0] + '" aria-controls="jo-list" aria-selected="' + (tab === k[0]) + '" tabindex="' + (tab === k[0] ? 0 : -1) + '" data-jo-tab="' + k[0] + '">' + esc(T(k[1], k[2])) + ' <small>' + n + '</small></button>';
    }).join('') + '</div><div id="jo-list" class="jo-list" role="tabpanel" aria-labelledby="jo-tab-' + tab + '">' + rows.map(card).join('') + '</div>';
    if (focus) { var b = box.querySelector(typeof focus === 'string' ? '[data-journey="' + focus + '"]' : '[aria-selected=true]'); if (b) b.focus({ preventScroll: typeof focus !== 'string' }); }
  }
  // One journey: what it is, where it goes, and one plain way to begin.
  function sheet(j, focus) {
    var box = $('journeys'), go = j.done ? T('Go through it again', 'Hacerlo otra vez') : j.at ? T('Continue at stop ', 'Continuar en la parada ') + Math.min(j.n, j.at) : j.kind === 'lesson' ? T('Start the lesson', 'Empezar la lección') : j.kind === 'trip' ? T('Start the expedition', 'Empezar la expedición') : T('Follow it on the globe', 'Seguirlo en el globo'), chapter = '';
    box.classList.add('is-sheet'); $('discover').classList.add('is-sheet');
    box.innerHTML = '<article class="jo-sheet"><header><button type="button" class="jo-back" data-jo="back">' + icon('left') + esc(T('All journeys', 'Todos los recorridos')) + '</button></header>' +
      '<div class="jo-look">' + (j.cover ? '<img src="' + esc(j.cover.src) + '" alt="" onerror="this.remove()">' : '') + route(j) + '</div>' +
      '<div class="jo-about"><p class="jo-kind">' + esc(kindName(j)) + ', ' + esc(facts(j)) + '</p><h3 id="jo-title" tabindex="-1">' + esc(j.title) + '</h3><p>' + esc(j.blurb) + '</p>' + (j.ask ? '<p class="jo-ask">' + esc(j.ask) + '</p>' : '') +
      (j.learn && j.learn.length ? '<h4>' + esc(T('What you will learn', 'Qué aprenderás')) + '</h4><ul>' + j.learn.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') + bar(j) +
      '<div class="jo-do"><button type="button" class="primary" data-jo="go">' + esc(go) + '</button>' + (j.at && !j.done ? '<button type="button" data-jo="again">' + esc(T('Start over', 'Empezar de nuevo')) + '</button>' : '') +
      (j.kind === 'lesson' ? '<button type="button" data-jo="sheet">' + icon('print') + esc(T('Worksheet', 'Hoja de trabajo')) + '</button><button type="button" data-jo="link">' + icon('link') + '<span>' + esc(T('Copy link', 'Copiar enlace')) + '</span></button>' : '<a href="' + esc(j.page) + '">' + icon(j.kind === 'film' ? 'play' : 'transcript') + esc(j.kind === 'film' ? T('Watch the film', 'Ver la película') : T('Read it as a page', 'Leerla como página')) + '</a>') + '</div>' + (j.kind === 'lesson' ? '' : '<p class="notes">' + esc(j.kind === 'film' ? T('These are the places of the documentary, in its order. The line between them is not a route.', 'Estos son los lugares del documental, en su orden. La línea entre ellos no es una ruta.') : j.ends ? T('A line joins two ends of a movement. It is not the route, and its ends are approximate.', 'Una línea une los dos extremos de un movimiento. No es la ruta, y sus extremos son aproximados.') : T('The line on the map shows the order of this journey. It is not the route that people or cargo took.', 'La línea del mapa muestra el orden de este recorrido. No es la ruta que siguieron las personas ni la carga.')) + '</p>') + '<p id="jo-said" class="notes" role="status"></p></div>' +
      '<div class="jo-stops"><h4>' + esc(T('The stops', 'Las paradas')) + '</h4><ol>' + j.stops.map(function (s, i) {
        var head = s.chapter && s.chapter !== chapter ? '<li class="jo-chapter">' + esc(chapter = s.chapter) + '</li>' : '';
        return head + '<li data-stop="' + i + '"' + (i < j.at ? ' class="is-seen"' : '') + '><i>' + (i + 1) + '</i><span>' + esc(s.title) + (s.when ? '<small>' + esc(s.when) + '</small>' : '') + '</span></li>';
      }).join('') + '</ol></div></article>';
    $('discover').scrollTop = 0; H.preview(j.stops); if (focus) $('jo-title').focus({ preventScroll: true });
  }
  function onJourney(ev) {
    var b = ev.target.closest('button'); if (!b) return; var d = b.dataset, j = open;
    if (d.joTab) { tab = d.joTab; draw(true); }
    else if (d.journey) { open = list.find(function (x) { return x.kind + ':' + x.id === d.journey; }); draw(true); }
    else if (d.jo === 'back') { open = null; draw(j.kind + ':' + j.id); }
    else if (d.jo === 'go' || d.jo === 'again') { open = null; H.preview(null); if (j.kind === 'lesson') H.lesson(j.id, d.jo === 'again' || j.done); else H.expedition(j.id, d.jo === 'again' ? 1 : j.at || 1); }
    else if (d.jo === 'link') H.lessonLink(j.id, b.querySelector('span'));
    else if (d.jo === 'sheet' && !H.worksheet(j.id)) $('jo-said').textContent = T('Your browser stopped the new page. Allow pop-ups for this site, then press it again.', 'El navegador bloqueó la página nueva. Permite las ventanas emergentes de este sitio y vuelve a pulsar.');
  }
  // Pointing at a stop lights it on the small map.
  function onPoint(ev) { var li = ev.target.closest('[data-stop]'), map = $('journeys').querySelector('.jo-map'); if (map) map.querySelectorAll('circle').forEach(function (c) { c.classList.toggle('on', !!li && c.dataset.at === li.dataset.stop); }); }
  function journeys() {
    var asked = H.journeyTab(); open = null;
    ready().then(function () {
      if (H.way() !== 'journeys') return;
      if (asked) { tab = 'lesson'; var key = asked.split(':')[1]; open = key && list.find(function (j) { return j.id === key; }) || null; }
      // How far the reader is may have changed since the last look.
      H.lessons().then(function (now) { list = list.map(function (j) { if (j.kind !== 'lesson') { j.at = reached(j.id, j.n); return j; } return lesson(now.find(function (l) { return l.key === j.id; })); }); if (H.way() === 'journeys') draw(!!asked); });
    }, function () { $('journeys').innerHTML = '<p class="notes" role="alert">' + esc(T('The journeys could not be loaded. Close this and open it again.', 'No se pudieron cargar los recorridos. Cierra esto y ábrelo de nuevo.')) + '</p>'; });
  }

  /* ---------- Under the timeline ---------- */
  // Spans of years that go by a name. A press chooses the years and nothing else, and the page says so.
  var NAMED = [
    [1095, 1291, 'The Crusades', 'Las Cruzadas'], [1206, 1368, 'The Mongol Empire', 'El Imperio mongol'], [1492, 1600, 'Conquest of the Americas', 'La conquista de América'], [1501, 1867, 'The Atlantic slave trade', 'La trata atlántica'],
    [1765, 1804, 'Revolutions in America, France and Haiti', 'Revoluciones en América, Francia y Haití'], [1830, 1890, 'Removal and war in the American West', 'Expulsión y guerra en el Oeste de EE. UU.'], [1861, 1877, 'U.S. Civil War and Reconstruction', 'Guerra de Secesión y Reconstrucción'], [1881, 1914, 'The partition of Africa', 'El reparto de África'],
    [1914, 1918, 'The First World War', 'La Primera Guerra Mundial'], [1919, 1938, 'Between the world wars', 'Entre las guerras mundiales'], [1939, 1945, 'The Second World War', 'La Segunda Guerra Mundial'], [1945, 1975, 'The end of empires', 'El fin de los imperios'],
    [1948, 1994, 'Apartheid in South Africa', 'El apartheid en Sudáfrica'], [1954, 1968, 'The U.S. civil rights movement', 'El movimiento por los derechos civiles en EE. UU.'], [1955, 1975, 'The Vietnam War', 'La guerra de Vietnam'], [1991, 1999, 'The wars in Yugoslavia', 'Las guerras en Yugoslavia'], [2001, 2021, 'The war on terror', 'La guerra contra el terrorismo'], [2020, null, 'Since 2020', 'Desde 2020']
  ];
  var MAPS = [[117, 'The Roman Empire at its widest', 'El Imperio romano en su mayor extensión'], [1279, 'The Mongol empires', 'Los imperios mongoles'], [1492, 'The year Columbus crossed the Atlantic', 'El año en que Colón cruzó el Atlántico'], [1914, 'The year the First World War began', 'El año en que empezó la Primera Guerra Mundial'], [1938, 'The year before the Second World War', 'El año anterior a la Segunda Guerra Mundial'], [1946, 'The year after it ended', 'El año posterior a su final'], [1989, 'The last years of the Soviet Union', 'Los últimos años de la Unión Soviética']];
  var drawn = '', later = 0;
  function count() { return H.state.quiet ? H.whole() : H.result(); }
  function spans() {
    var last = Math.floor(H.years()[1] / 10) * 10, out = [[null, 1499, T('Before 1500', 'Antes de 1500')], [1500, 1599, T('1500s', 'Siglo XVI')], [1600, 1699, T('1600s', 'Siglo XVII')], [1700, 1799, T('1700s', 'Siglo XVIII')]];
    for (var y = 1800; y <= last; y += 10) out.push([y, y === last ? null : y + 9, String(y) + (es() ? '' : 's')]); return out;
  }
  function span(a, b) { return (a == null ? '' : a) + ',' + (b == null ? '' : b); }
  function period() {
    var box = $('t-more'), r = count(), s = H.state, on = function (a, b) { return !s.quiet && s.from === a && s.to === b; }, sig = [s.quiet, s.from, s.to, H.shown().length, es()].join('|'); if (sig === drawn && box.firstChild) return; drawn = sig;
    var held = box.contains(document.activeElement) && document.activeElement.dataset.span, tens = spans().map(function (d) { return d.concat(r.period(d[0], d[1])); }), most = Math.max.apply(null, tens.map(function (d) { return d[3]; })), chosen = !s.quiet && (s.from != null || s.to != null), shown = H.shown();
    box.innerHTML = (chosen ? '<section><h3>' + esc(T('Records from these years', 'Registros de estos años')) + '</h3><div class="shelf-records">' + shown.slice(0, 8).map(function (e) { return '<button type="button" data-open="' + esc(e.id) + '"><b>' + esc(e.title) + '</b><small>' + esc(e.date.display || '') + ', ' + esc(word((e.location || {}).country || '')) + '</small></button>'; }).join('') + '</div>' + (shown.length > 8 ? '<button type="button" class="t-list" data-t="list">' + esc(T('Read all ', 'Leer los ') + num(shown.length)) + '</button>' : shown.length ? '' : '<p class="notes">' + esc(T('Nothing in the archive matches these years yet.', 'Todavía no hay nada en el archivo de estos años.')) + '</p>') + '</section>' : '') +
      '<section><h3>' + esc(T('Well-known periods', 'Períodos conocidos')) + '</h3><p class="notes">' + esc(T('Each one chooses its years. You see everything the archive holds from then, anywhere in the world.', 'Cada uno elige sus años. Verás todo lo que el archivo tiene de entonces, en cualquier lugar del mundo.')) + '</p><div class="t-named">' + NAMED.map(function (n) {
        var c = r.period(n[0], n[1]); return '<button type="button" data-span="' + span(n[0], n[1]) + '" aria-pressed="' + on(n[0], n[1]) + '"' + (c ? '' : ' disabled') + '><b>' + esc(T(n[2], n[3])) + '</b><span>' + (n[1] == null ? T('to today', 'hasta hoy') : n[0] + '–' + n[1]) + '</span><small>' + num(c) + '</small></button>';
      }).join('') + '</div></section>' +
      '<section><h3>' + esc(T('Decade by decade', 'Década a década')) + '</h3><div class="t-tens">' + tens.map(function (d) { return '<button type="button" data-span="' + span(d[0], d[1]) + '" aria-pressed="' + on(d[0], d[1]) + '" aria-label="' + esc(d[2] + ': ' + d[3] + ' ' + T('records', 'registros')) + '"' + (d[3] ? '' : ' disabled') + '><small>' + num(d[3]) + '</small><i style="height:' + Math.max(3, Math.round(d[3] / most * 62)) + 'px"></i><span>' + esc(d[2]) + '</span></button>'; }).join('') + '</div></section>' +
      '<section><h3>' + esc(T('The map as it was', 'El mapa como era')) + '</h3><div class="t-maps">' + MAPS.map(function (m) { return '<button type="button" data-borders="' + m[0] + '"><b>' + m[0] + '</b><span>' + esc(T(m[1], m[2])) + '</span></button>'; }).join('') + '</div></section>';
    if (held) { var b = box.querySelector('[data-span="' + held + '"]'); if (b) b.focus({ preventScroll: true }); }
  }
  function onPeriod(ev) {
    var b = ev.target.closest('button'); if (!b) return; var d = b.dataset;
    if (d.span) { if (b.getAttribute('aria-pressed') === 'true') H.period(null, null); else { var p = d.span.split(','); H.period(p[0] === '' ? null : +p[0], p[1] === '' ? null : +p[1]); } clearTimeout(later); period(); $('timeline').scrollTop = 0; }
    else if (d.open) { H.discover(''); H.open(d.open); }
    else if (d.t === 'list') H.list();
    else if (d.borders) H.borders(+d.borders);
  }
  window.OAJourneys = {
    start: function (h) {
      H = h; var box = $('journeys'); box.addEventListener('click', onJourney); box.addEventListener('pointerover', onPoint);
      box.addEventListener('keydown', function (ev) {
        if (ev.key === 'Escape' && open) { ev.stopPropagation(); var j = open; open = null; draw(j.kind + ':' + j.id); return; }
        if (!ev.target.closest('[role=tab]') || ['ArrowRight', 'ArrowLeft', 'Home', 'End'].indexOf(ev.key) === -1) return; ev.preventDefault();
        var k = KINDS.map(function (x) { return x[0]; }), i = k.indexOf(tab); tab = k[ev.key === 'Home' ? 0 : ev.key === 'End' ? k.length - 1 : (i + (ev.key === 'ArrowRight' ? 1 : k.length - 1)) % k.length]; draw(true);
      });
      $('t-more').addEventListener('click', onPeriod);
    },
    journeys: journeys, period: period,
    // A hand on the timeline changes the years many times a second. The listing follows once it rests.
    changed: function () { if (document.body.classList.contains('timeline-open')) { clearTimeout(later); later = setTimeout(period, 160); } }
  };
})();
