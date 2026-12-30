/* Three tabs of a place's profile: Connections, Exhibits and Geography. Loaded when one of them is first chosen, and each
   reads only its own files. The profile itself is openPlace() in app.js. How it works: docs/atlas-research.md */
(function () {
  'use strict';
  function all(H, list) { return Promise.all(list.map(function (u) { return H.json(u); })); }
  function soft(H, u) { return H.json(u).catch(function () { return null; }); }
  function two(H, v) { return v && typeof v === 'object' ? H.lang(v.en, v.es || v.en) : v || ''; }
  function slug(s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function mine(p) { return p.records.here.concat(p.records.elsewhere, p.records.good, p.records.claims); }

  /* ---------- Connections: the Historical Web, from this place's records ---------- */
  var KINDS = [['person', 'People', 'Personas'], ['government', 'Governments and offices', 'Gobiernos y organismos'], ['organization', 'Institutions and movements', 'Instituciones y movimientos'], ['investigation', 'Investigations', 'Investigaciones'], ['event', 'Events', 'Acontecimientos']];
  var UNDER = { movement: 'organization', corporation: 'organization', military: 'government', outcome: 'investigation', law: 'investigation' };
  function links(p, H) {
    return all(H, ['data/web-near.json', 'data/web.json']).then(function (d) {
      var near = d[0].near, nodes = d[1].nodes, own = nodes.find(function (n) { return n.id === slug(p.name) && n.kind === 'government'; }), seen = {}, webs = {}, L = H.lang, esc = H.esc;
      mine(p).forEach(function (e) {
        var x = near[e.id]; if (!x) return;
        (x.p || []).forEach(function (n) { if (own && n[0] === own.id) return; var s = seen[n[0]] = seen[n[0]] || { id: n[0], name: n[1], kind: UNDER[n[2]] || n[2], n: 0, review: 0, from: [] }; s.n++; if (n[3]) s.review = 1; if (s.from.length < 3) s.from.push(e.title); });
        (x.w || []).forEach(function (w) { webs[w] = (webs[w] || 0) + 1; });
      });
      var rows = Object.keys(seen).map(function (k) { return seen[k]; });
      if (!rows.length && !own) return '<p class="notes">' + esc(L('The Historical Web does not yet hold connections for these records.', 'La Red histórica aún no tiene conexiones para estos registros.')) + '</p><p><a href="web.html">' + esc(L('Open the Historical Web', 'Abrir la Red histórica')) + '</a></p>';
      var h = '<p>' + esc(L('Who and what the records of this place are connected to. A connection is documented; it is not a finding of guilt.', 'Con quién y con qué se relacionan los registros de este lugar. Una conexión está documentada; no es una declaración de culpa.')) + '</p>';
      if (own) h += '<p class="place-links"><a class="place-main" href="web.html#node=' + esc(own.id) + '">' + esc(L('Open ', 'Abrir ') + p.name + L(' in the Historical Web', ' en la Red histórica')) + '</a></p>';
      KINDS.forEach(function (k) {
        var list = rows.filter(function (r) { return r.kind === k[0]; }).sort(function (a, b) { return b.n - a.n || a.name.localeCompare(b.name); }); if (!list.length) return;
        var row = function (r) { return '<li><a href="web.html#node=' + esc(r.id) + '"><b>' + esc(r.name) + '</b><span>' + esc(r.from.join('; ')) + (r.n > r.from.length ? esc(L(' and ', ' y ') + (r.n - r.from.length) + L(' more', ' más')) : '') + '</span>' + (r.review ? '<em>' + esc(L('Connection under review', 'Conexión en revisión')) + '</em>' : '') + '</a></li>'; };
        h += '<h3>' + esc(L(k[1], k[2])) + '</h3><ul class="place-rows">' + list.slice(0, 6).map(row).join('') + '</ul>' + (list.length > 6 ? '<details class="place-more"><summary>' + esc(L('Show ', 'Mostrar ') + (list.length - 6) + L(' more', ' más')) + '</summary><ul class="place-rows">' + list.slice(6).map(row).join('') + '</ul></details>' : '');
      });
      var w = Object.keys(webs).sort(function (a, b) { return webs[b] - webs[a]; });
      if (w.length) h += '<h3>' + esc(L('Subjects drawn as a web', 'Temas dibujados como red')) + '</h3><ul class="place-rows">' + w.map(function (k) { return '<li><a href="web/' + esc(k) + '.html"><b>' + esc(d[0].webs[k] || k) + '</b></a></li>'; }).join('') + '</ul>';
      return h;
    });
  }

  // The map's coasts are simplified, so a harbor can fall in the sea: it belongs to the nearest shore, within about a degree.
  function whose(p, H, x) {
    var list = p.isState ? H.features.states : H.features.countries, on = list.find(function (f) { return H.contains(f, x.lng, x.lat); }), best = 1, lean = Math.cos(x.lat * Math.PI / 180);
    if (on || p.isState && !H.features.countries.some(function (f) { return H.name(f) === 'United States' && H.contains(f, x.lng, x.lat); })) return on;
    list.forEach(function (f) { rings(f).forEach(function (r) { r.forEach(function (c) { var d = Math.hypot((c[0] - x.lng) * lean, c[1] - x.lat); if (d < best) { best = d; on = f; } }); }); });
    return on;
  }

  /* ---------- Exhibits: journeys, films, lessons, memorials and documents that touch this place ---------- */
  function journeys(p, H) {
    var L = H.lang, esc = H.esc, inside = function (x) { return x && (x.country && !p.isState ? x.country === p.name : x.lat != null && whose(p, H, x) === p.f); };
    return Promise.all([soft(H, 'data/atlas/expeditions.json'), soft(H, 'data/atlas/film-places.json'), soft(H, 'data/atlas/layers.json'), soft(H, 'data/documents.json'), soft(H, 'data/atlas/places.json')]).then(function (d) {
      if (!d.some(Boolean)) throw new Error('none loaded');
      var ids = {}, h = ''; mine(p).forEach(function (e) { ids[e.id] = 1; });
      var part = function (name, rows) { if (rows.length) h += '<h3>' + esc(name) + '</h3><ul class="place-rows">' + rows.join('') + '</ul>'; };
      var stops = function (list, film) { var out = []; (list || []).forEach(function (x) { x.stops.forEach(function (s, i) { if (inside(s.close && d[4] ? d[4].places.find(function (c) { return c.id === s.close; }) : s)) out.push('<li><button type="button" data-place-expedition="' + esc(x.id + '.' + (film ? s.id : i)) + '"' + (film ? ' data-film' : '') + '><b>' + esc(two(H, x.title)) + '</b><span>' + esc([two(H, s.name), two(H, s.when)].filter(Boolean).join(', ')) + '</span></button></li>'); }); }); return out; };
      part(L('Expeditions that stop here', 'Expediciones que paran aquí'), stops(d[0] && d[0].expeditions));
      part(L('Documentary scenes set here', 'Escenas de documentales situadas aquí'), stops(d[1] && d[1].films, true));
      part(L('Places to see from close up', 'Lugares para ver de cerca'), (d[4] ? d[4].places : []).filter(inside).map(function (x) { return '<li><a href="' + esc(x.profile) + '"><b>' + esc(x.name) + '</b><span>' + esc(L('Site profile, with pictures from above', 'Perfil del lugar, con imágenes aéreas')) + '</span></a></li>'; }));
      part(L('Lessons with stops here', 'Lecciones con paradas aquí'), H.lessons(ids).map(function (l) { return '<li><button type="button" data-place-lesson="' + esc(l.key) + '"><b>' + esc(l.title) + '</b><span>' + l.n + ' ' + esc(l.n === 1 ? L('stop here', 'parada aquí') : L('stops here', 'paradas aquí')) + '</span></button></li>'; }));
      part(L('Documents to read in full', 'Documentos para leer completos'), (d[3] ? d[3].documents : []).filter(function (x) { return ids[x.record]; }).map(function (x) { return '<li><a href="documents/' + esc(x.id) + '.html"><b>' + esc(two(H, x.title)) + '</b><span>' + esc([two(H, x.who), two(H, x.date)].filter(Boolean).join(', ')) + '</span></a></li>'; }));
      var row = function (x) { return '<li><a href="' + esc(x.source) + '" rel="noopener"><b>' + esc(L(x.name, x.name_es || x.name)) + '</b><span>' + esc(L(x.when, x.when_es || x.when)) + '</span></a></li>'; };
      part(L('Memorials', 'Memoriales'), (d[2] ? d[2].memorials : []).filter(inside).map(row));
      part(L('Archaeological sites', 'Sitios arqueológicos'), (d[2] ? d[2].sites : []).filter(inside).map(row));
      return h ? (/rel="noopener"/.test(h) ? h + '<p class="notes">' + esc(L('Memorials and archaeological sites link to the source used for them. Turn them on in Layers to see them on the map.', 'Los memoriales y sitios arqueológicos enlazan con su fuente. Actívalos en Capas para verlos en el mapa.')) + '</p>' : h)
        : '<p class="notes">' + esc(L('No expedition, documentary, lesson, memorial or document in the archive is set here yet.', 'Ninguna expedición, documental, lección, memorial o documento del archivo está situado aquí todavía.')) + '</p>';
    });
  }

  /* ---------- Geography: where it is now, and whose land it was drawn as before ---------- */
  function rings(f) { var g = f.geometry; return (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).reduce(function (a, poly) { return a.concat(poly); }, []); }
  var corners = null;   // every border point, and the places that share it: neighbors on the map have points in common
  function neighbors(p, H) {
    if (!corners) { var map = new Map(); H.features.countries.forEach(function (f) { rings(f).forEach(function (r) { r.forEach(function (c) { var k = c[0] + ',' + c[1], s = map.get(k); if (!s) map.set(k, s = new Set()); s.add(f); }); }); }); corners = map; }
    var out = new Map(); rings(p.f).forEach(function (r) { r.forEach(function (c) { (corners.get(c[0] + ',' + c[1]) || []).forEach(function (f) { if (f !== p.f) out.set(f, H.name(f)); }); }); });
    return Array.from(out.values()).sort();
  }
  function shapeSize(H, f) {   // square kilometers on the simplified map
    var t = 0, rad = Math.PI / 180; rings(f).forEach(function (r) { var a = 0; for (var i = 0; i < r.length - 1; i++) a += (r[i + 1][0] - r[i][0]) * rad * (2 + Math.sin(r[i][1] * rad) + Math.sin(r[i + 1][1] * rad)); t -= a * 6371 * 6371 / 2; });
    return Math.abs(t);
  }
  function land(p, H) {
    var L = H.lang, esc = H.esc, at = H.label(p.f);
    return soft(H, 'assets/borders/index.json').then(function (b) {
      var near = p.isState ? [] : neighbors(p, H), size = shapeSize(H, p.f), round = Math.pow(10, Math.max(0, Math.floor(Math.log10(size)) - 1)), h = '<h3>' + esc(L('Today', 'Hoy')) + '</h3><dl class="place-facts">';
      h += '<dt>' + esc(L('Region', 'Región')) + '</dt><dd>' + esc(p.isState ? L('United States', 'Estados Unidos') : H.region(p.name) || L('Not placed', 'Sin asignar')) + '</dd>';
      if (at) h += '<dt>' + esc(L('Middle of its largest part', 'Centro de su parte más grande')) + '</dt><dd>' + Math.abs(at.lat).toFixed(0) + '° ' + (at.lat < 0 ? 'S' : 'N') + ', ' + Math.abs(at.lng).toFixed(0) + '° ' + (at.lng < 0 ? L('W', 'O') : 'E') + '</dd>';
      if (size > 2000) h += '<dt>' + esc(L('Area, measured on this map', 'Superficie, medida en este mapa')) + '</dt><dd>' + esc(L('about ', 'unos ') + (Math.round(size / round) * round).toLocaleString(L('en-US', 'es')) + ' km²') + '</dd>';
      h += '</dl>';
      if (near.length) h += '<h3>' + esc(L('Shares a border with', 'Limita con')) + '</h3><p class="place-chips">' + near.map(function (n) { return '<button type="button" data-place-name="' + esc(n) + '">' + esc(n) + '</button>'; }).join('') + '</p>';
      else if (!p.isState) h += '<p class="notes">' + esc(L('It shares no land border on this map.', 'No comparte frontera terrestre en este mapa.')) + '</p>';
      if (b) {
        h += '<h3>' + esc(L('In earlier years', 'En años anteriores')) + '</h3><p>' + esc(L('Draw the borders of another year on the map, with this profile open.', 'Dibuja en el mapa las fronteras de otro año, con este perfil abierto.')) + '</p><p class="place-chips">' + [1500, 1800, 1914, 1938, 1946, 1991].map(function (y) { return '<button type="button" data-place-borders="' + y + '">' + y + '</button>'; }).join('') + '</p>' +
          '<p class="place-links"><button type="button" class="place-main" data-place-recon>' + esc(L('Who held this land, year by year', 'Quién tuvo esta tierra, año por año')) + '</button></p>' +
          '<div class="notes">' + b.cautions.map(function (c) { return '<p>' + esc(c.from < 0 ? L('To ', 'Hasta ') + c.to : c.from + L(' to ', ' a ') + c.to) + ': ' + esc(c.text) + '</p>'; }).join('') + '</div>';
      }
      return h;
    });
  }
  window.OAAtlasCountry = { render: function (tab, p, H) { return tab === 'links' ? links(p, H) : tab === 'journeys' ? journeys(p, H) : land(p, H); } };
})();
