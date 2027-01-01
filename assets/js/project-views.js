/* More ways to see the board of one project: the argument, the evidence table, the timeline and the map. docs/project-board.md explains them.
   project-board.js fetches this file the first time one of them is opened. t: the helpers of project-room.js. b: what the outline lends (cards, ties, kind).
   They keep nothing of their own. Each draws the same rows as the outline, so a change in one is a change in all. */
(function () {
  'use strict';
  window.OAProjectViews = { create: function (t, b) {
    var tr = t.tr, esc = t.esc, list = t.list, root = t.root, $ = function (id) { return document.getElementById(id); }, land = null, told = {};
    var filled = function (p, l) { return list(p[l]).filter(function (x) { return (x.text || '').trim(); }); };
    var go = function (id, text, n) { return '<button type="button" class="pb-name" data-pb="go" data-id="' + esc(id) + '">' + esc(t.short(text, n || 200)) + '</button>'; }, unsure = function (k) { return t.UNSURE[k] ? ' <i class="pr-unsure">' + tr('Not established', 'Sin comprobar') + '</i>' : ''; }, none = function (x) { return '<p class="pv-gap">' + x + '</p>'; };

    /* ---------- The argument ---------- */
    // From the question down to the exact words and the page they came from. What is missing is said where it is missing.
    function passage(e, kind, note) {
      told[e.id] = 1; var x = e.source && t.thing(e.source), url = x ? x.url : e.link, from = t.stated(e) || (x ? x.title : '');
      return '<li data-kind="' + (kind || '') + '"><p>' + (kind ? '<b>' + t.KIND[kind][0] + ':</b> ' : '') + '“' + go(e.id, e.words || '') + '”' + unsure(kind) + '</p><small>' + (from ? esc(from) : tr('Source not recorded', 'Fuente no consta')) + (url ? ' · <a href="' + esc(url) + '">' + tr('Open the source', 'Abrir la fuente') + '</a>' : '') + '</small>' + (note ? '<small>' + esc(note) + '</small>' : '') + '</li>';
    }
    // What is tied to a card, with the evidence written out in full.
    function under(p, id, but) {
      var all = b.cards(p); return b.ties(p, id).filter(function (x) { return !x.out && but.indexOf(x.other) < 0; }).map(function (x) {
        var e = list(p.evidence).find(function (y) { return y.id === x.other; }), o = all.find(function (y) { return y.id === x.other; }); if (e) return passage(e, x.tie.kind, x.tie.note);
        return o ? '<li data-kind="' + x.tie.kind + '"><p><b>' + t.KIND[x.tie.kind][0] + ':</b> ' + go(o.id, o.text) + ' <small>(' + b.kind(o.kind).toLowerCase() + ')</small>' + unsure(x.tie.kind) + '</p></li>' : '';
      }).join('');
    }
    function argument(p) {
      var q = list(p.questions), claims = filled(p, 'claims'), used = {}; told = {};
      var claim = function (x) { used[x.id] = 1; var u = under(p, x.id, []); return '<li class="pv-claim"><p>' + go(x.id, x.text) + '</p>' + (u ? '<ul>' + u + '</ul>' : none(tr('No evidence is tied to this claim yet.', 'Aún no hay evidencia enlazada a esta afirmación.'))) + '</li>'; };
      var ends = filled(p, 'conclusions').map(function (x) {
        var on = claims.filter(function (y) { return list(x.claims).indexOf(y.id) >= 0 || b.ties(p, x.id).some(function (z) { return z.other === y.id; }); }), rest = under(p, x.id, on.map(function (y) { return y.id; }));
        return '<li class="pv-end"><p>' + go(x.id, x.text) + '</p>' + (on.length || rest ? '<ul>' + on.map(claim).join('') + rest + '</ul>' : none(tr('This conclusion rests on no claim yet.', 'Esta conclusión aún no se apoya en ninguna afirmación.'))) + '</li>';
      }).join('');
      var part = function (h, x) { return x ? '<h3 class="pr-h">' + h + '</h3><ul class="pv-tree">' + x + '</ul>' : ''; }, left = claims.filter(function (x) { return !used[x.id]; }).map(claim).join('');
      var ideas = filled(p, 'hypotheses').map(function (x) { var u = under(p, x.id, []); return '<li class="pv-claim"><p>' + go(x.id, x.text) + '</p>' + (u ? '<ul>' + u + '</ul>' : none(tr('Nothing is tied to this answer yet.', 'Aún no hay nada enlazado a esta respuesta.'))) + '</li>'; }).join('');
      var spare = list(p.evidence).filter(function (e) { return (e.words || '').trim() && !told[e.id]; }).map(function (e) { return passage(e); }).join('');
      return (q.length ? '<p class="pv-ask">' + go(q[q.length - 1].id, q[q.length - 1].text, 400) + '</p>' : none(tr('There is no question yet.', 'Aún no hay pregunta.'))) + (ends ? part(tr('Conclusions', 'Conclusiones'), ends) : none(tr('There is no conclusion yet.', 'Aún no hay conclusión.'))) + part(tr('Claims that no conclusion rests on', 'Afirmaciones en las que no se apoya ninguna conclusión'), left) + part(tr('Possible answers', 'Respuestas posibles'), ideas) + part(tr('Evidence that bears on no claim yet', 'Evidencia que aún no toca ninguna afirmación'), spare);
    }

    /* ---------- The evidence table ---------- */
    function table(p) {
      var rows = list(p.evidence).filter(function (e) { return (e.words || '').trim(); }), cols = filled(p, 'claims').map(function (x) { return [x, tr('Claim', 'Afirmación')]; }).concat(filled(p, 'hypotheses').map(function (x) { return [x, tr('Possible answer', 'Respuesta posible')]; }));
      if (!rows.length || !cols.length) return none(tr('The table sets evidence against claims and possible answers. It needs at least one of each.', 'La tabla contrasta la evidencia con las afirmaciones y las respuestas posibles. Necesita al menos una de cada.'));
      var ways = [['', '—']].concat(Object.keys(t.KIND).map(function (k) { return [k, t.KIND[k][1] + (t.UNSURE[k] ? ' (' + tr('not established', 'sin comprobar') + ')' : '')]; })), between = function (e, x) { return list(p.connections).filter(function (y) { return y.from === e && y.to === x; }); };
      var count = function (x, k) { return rows.filter(function (e) { return between(e.id, x.id).some(function (y) { return k.indexOf(y.kind) >= 0; }); }).length; };
      // Evidence that comes from other evidence is not a second witness, so its row says so.
      var copy = function (e) { var x = list(p.connections).find(function (y) { return y.from === e.id && y.kind === 'derived' && rows.some(function (r) { return r.id === y.to; }); }); return x ? '<small class="pv-copy">' + tr('Derived from other evidence here, so it is not a second witness', 'Deriva de otra evidencia de aquí, así que no es un segundo testigo') + '</small>' : ''; };
      return '<div class="pv-scroll" tabindex="0" role="region" aria-label="' + tr('Evidence table', 'Tabla de evidencia') + '"><table class="pv-table"><thead><tr><th scope="col">' + tr('Evidence', 'Evidencia') + '</th>' + cols.map(function (x) { return '<th scope="col"><small>' + x[1] + '</small>' + go(x[0].id, x[0].text, 120) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        rows.map(function (e, i) { return '<tr><th scope="row">' + go(e.id, e.words, 140) + '<small>' + esc(t.stated(e) || tr('Source not recorded', 'Fuente no consta')) + '</small>' + copy(e) + '</th>' + cols.map(function (x) { var y = between(e.id, x[0].id), k = y.length ? y[0].kind : ''; return '<td data-kind="' + k + '">' + t.choose('data-pv-cell="' + e.id + ':' + x[0].id + '" aria-label="' + esc(tr('Evidence ', 'Evidencia ') + (i + 1) + ', ' + t.short(x[0].text, 80)) + '"', ways, k) + unsure(k) + (y.length > 1 ? '<small>+ ' + y.slice(1).map(function (z) { return t.KIND[z.kind] ? t.KIND[z.kind][1].toLowerCase() : ''; }).join(', ') + '</small>' : '') + '</td>'; }).join('') + '</tr>'; }).join('') +
        '</tbody><tfoot><tr><th scope="row">' + tr('For and against', 'A favor y en contra') + '</th>' + cols.map(function (x) { return '<td>' + count(x[0], ['supports', 'corroborates']) + tr(' for, ', ' a favor, ') + count(x[0], ['contradicts']) + tr(' against', ' en contra') + '</td>'; }).join('') + '</tr></tfoot></table></div><p class="pr-meta">' + tr('The counts show how much was collected, not how strong it is.', 'Las cifras muestran cuánto se reunió, no su solidez.') + '</p>';
    }
    function cell(el) {
      var x = el.dataset.pvCell.split(':'), side = $('pv').querySelector('.pv-scroll').scrollLeft; t.set(function (p) {
        var l = list(p.connections), old = l.find(function (y) { return y.from === x[0] && y.to === x[1]; });
        if (!el.value) p.connections = l.filter(function (y) { return y !== old; }); else if (old) { old.kind = el.value; var seen = {}; p.connections = l.filter(function (y) { if (y.from !== x[0] || y.to !== x[1]) return true; var was = seen[y.kind]; seen[y.kind] = 1; return !was; }); } else p.connections = l.concat({ id: t.uid(), from: x[0], to: x[1], kind: el.value, at: Date.now() });
      }); t.draw('[data-pv-cell="' + el.dataset.pvCell + '"]'); $('pv').querySelector('.pv-scroll').scrollLeft = side;
    }

    /* ---------- The timeline ---------- */
    var MONTHS = ['jan|ene', 'feb', 'mar', 'apr|abr', 'may', 'jun', 'jul', 'aug|ago', 'sep', 'oct', 'nov', 'dec|dic'];
    // The first year in a date that a person typed, with its month and day where they can be told. 0 when there is none: nothing is guessed.
    function when(s) {
      s = String(s || '').toLowerCase(); var m = /\b(\d{4})-(\d\d)(?:-(\d\d))?\b/.exec(s); if (m && +m[2] > 0 && +m[2] < 13) return { y: +m[1], n: +m[1] + (+m[2] - 1) / 12 + (+m[3] || 0) / 400 };
      m = /\b(\d{3,4})(?=s?\b)/.exec(s); if (!m) return null; var y = +m[1], i = MONTHS.findIndex(function (x) { return new RegExp('(^|[^a-zñ])(' + x + ')').test(s.slice(0, m.index)); }), d = /\b(\d{1,2})\b/.exec(s.slice(0, m.index)); return { y: y, n: y + (i < 0 ? 0 : i / 12 + (d ? Math.min(31, +d[1]) : 0) / 400) };
    }
    function timeline(p) {
      var all = b.cards(p), rows = [], left = []; all.forEach(function (x) {
        var id = x.key && t.recordOf(x.key), r = /^record:/.test(x.key || '') && t.record(id), own = x.kind === 'quotation' || x.l === 'things' && (x.kind === 'event' || x.kind === 'document'); if (!r && !own) return;
        var s = r ? r.date.start : x.row.date, d = when(s), y = { c: x, d: d, text: r ? r.date.display : s, end: r ? when(r.date.end) : null, own: !r }; if (d) rows.push(y); else left.push(y);
      }); rows.sort(function (x, y) { return x.d.n - y.d.n; });
      if (!rows.length && !left.length) return none(tr('Nothing here has a date yet. Add a record, an event or a piece of evidence to the project.', 'Aún no hay nada con fecha. Añada al proyecto un registro, un hecho o una evidencia.'));
      var date = function (x) { var l = x.c.l; return '<label class="pr-field pv-date"><span>' + tr('Date', 'Fecha') + '</span><input data-pr-f="' + l + ':' + x.c.id + ':date" maxlength="120" value="' + esc(x.text || '') + '" placeholder="' + tr('For example, July 1972', 'Por ejemplo, julio de 1972') + '"></label>'; };
      var li = function (x) { var n = b.ties(p, x.c.id).length; return '<li data-of="' + x.c.kind + '">' + (x.d ? '<b class="pv-year">' + x.d.y + '</b>' : '') + '<div><small>' + (x.c.kind === 'quotation' || x.c.kind === 'document' && x.own ? tr('When it was written or said', 'Cuándo se escribió o se dijo') : b.kind(x.c.kind)) + (x.d ? ': ' + esc(x.text) : '') + '</small><p>' + go(x.c.id, x.c.text) + '</p>' + (x.c.line && !x.c.key ? '<small>' + esc(t.short(x.c.line, 160)) + '</small>' : '') + (n ? '<small>' + (n === 1 ? tr('1 connection', '1 conexión') : n + tr(' connections', ' conexiones')) + '</small>' : '') + (x.own ? x.d ? '<details><summary>' + tr('Change the date', 'Cambiar la fecha') + '</summary>' + date(x) + '</details>' : date(x) : '') + '</div></li>'; };
      // A long silence is part of a history, so it is said. It is counted from the end of what came before.
      var out = '', last = 0; rows.forEach(function (x) { var gap = last ? x.d.y - last : 0; if (gap >= 10) out += '<li class="pv-wait">' + gap + tr(' years with nothing in this project', ' años sin nada en este proyecto') + '</li>'; out += li(x); last = Math.max(last, x.end ? x.end.y : x.d.y); });
      return (rows.length ? '<ol class="pv-time">' + out + '</ol>' : '') + (left.length ? '<h3 class="pr-h">' + tr('Without a date', 'Sin fecha') + ' (' + left.length + ')</h3><p class="pr-meta">' + tr('Write the date the source gives. If it gives none, leave it empty.', 'Escriba la fecha que da la fuente. Si no da ninguna, déjela vacía.') + '</p><ul class="pv-time is-left">' + left.map(li).join('') + '</ul>' : '');
    }

    /* ---------- The map ---------- */
    function spots(p) {
      var out = [], seen = {}; p.items.forEach(function (k) { var id = t.recordOf(k), r = id && t.record(id), l = r && r.location; if (!l || typeof l.lat !== 'number' || typeof l.lng !== 'number' || seen[id]) return; seen[id] = 1; out.push({ id: id, key: k, r: r, l: l, wide: ['exact', 'city'].indexOf(l.precision) < 0 }); });
      return out.sort(function (x, y) { return String(x.l.country).localeCompare(y.l.country) || String(x.r.date.start).localeCompare(y.r.date.start); });
    }
    function map(p) {
      var s = spots(p), own = list(p.things).filter(function (x) { return x.kind === 'location'; }), all = b.cards(p); if (!s.length && !own.length) return none(tr('Nothing here has a place yet. Add a record from the archive to the project.', 'Aún no hay nada con lugar. Añada al proyecto un registro del archivo.'));
      Promise.resolve().then(draw); var country = '', body = s.map(function (x, i) { var c = all.find(function (y) { return y.key === x.key; }), h = x.l.country !== country ? '<li class="pv-land">' + esc(country = x.l.country) + '</li>' : ''; return h + '<li id="pv-at-' + (i + 1) + '"><b class="pv-year">' + (i + 1) + '</b><div><p>' + go(c ? c.id : x.key, x.r.title) + '</p><small>' + esc(x.l.name) + '</small><small>' + esc(x.r.date.display) + '</small>' + (x.wide ? '<small>' + tr('The mark stands for a wider area.', 'La marca representa un área más amplia.') + '</small>' : '') + '<a class="room-link" href="atlas.html#event=' + encodeURIComponent(x.id) + '">' + tr('See it in the Atlas', 'Verlo en el Atlas') + '</a></div></li>'; }).join('');
      return (s.length ? '<div class="pv-map" id="pv-map" aria-hidden="true"></div><ol class="pv-time pv-places">' + body + '</ol>' : '') + (own.length ? '<h3 class="pr-h">' + tr('Places you added, which have no position on the map', 'Lugares que usted añadió, sin posición en el mapa') + '</h3><ul class="pv-time is-left">' + own.map(function (x) { return '<li><div><p>' + go(x.id, x.text) + '</p>' + (x.note ? '<small>' + esc(t.short(x.note, 200)) + '</small>' : '') + '</div></li>'; }).join('') + '</ul>' : '');
    }
    // The list says everything that the map shows, so a map that could not be fetched is only left out.
    function draw() {
      if (!$('pv-map')) return; land = land || t.fetchLand().catch(function (e) { land = null; throw e; });
      land.then(function (shapes) {
        var el = $('pv-map'); if (!el) return; var s = spots(t.now()); if (!s.length) return; var xs = s.map(function (x) { return x.l.lng; }), ys = s.map(function (x) { return -x.l.lat; }), lo = Math.min.apply(null, xs), hi = Math.max.apply(null, xs), up = Math.min.apply(null, ys), dn = Math.max.apply(null, ys);
        var w = Math.min(360, Math.max(64, (hi - lo) * 1.35, (dn - up) * 1.5 * 2)), h = w / 2, x0 = Math.max(-180, Math.min(180 - w, (lo + hi) / 2 - w / 2)), y0 = Math.max(-90, Math.min(90 - h, (up + dn) / 2 - h / 2)), u = w / 900, marks = [];
        s.forEach(function (x, i) { var near = marks.find(function (m) { return Math.hypot(m.x - x.l.lng, m.y + x.l.lat) < 26 * u; }); if (near) { near.n.push(i + 1); near.wide = near.wide && x.wide; } else marks.push({ x: x.l.lng, y: -x.l.lat, n: [i + 1], wide: x.wide }); });
        var ring = function (r) { var d = '', last = null; r.forEach(function (c) { d += (last === null || Math.abs(c[0] - last) > 180 ? 'M' : 'L') + c[0].toFixed(1) + ' ' + (-c[1]).toFixed(1); last = c[0]; }); return d; };
        el.innerHTML = '<svg viewBox="' + [x0, y0, w, h].join(' ') + '"><path d="' + shapes.map(function (f) { var g = f.geometry; return (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).map(function (c) { return c.map(ring).join(''); }).join(''); }).join('') + '" fill="#26231d" stroke="#4d4636" stroke-width="' + u + '"/>' +
          marks.map(function (m) { var say = m.n.length > 3 ? m.n.slice(0, 2).join(', ') + '…' : m.n.join(', '), r = (say.length > 2 ? 9 + say.length * 3.6 : 14) * u; return '<g data-pv-at="' + m.n[0] + '" style="cursor:pointer"><rect x="' + (m.x - r) + '" y="' + (m.y - 14 * u) + '" width="' + 2 * r + '" height="' + 28 * u + '" rx="' + 14 * u + '" fill="' + (m.wide ? '#17130c' : '#d9b36c') + '" stroke="#d9b36c" stroke-width="' + 2 * u + '"' + (m.wide ? ' stroke-dasharray="' + 4 * u + ' ' + 3 * u + '"' : '') + '/><text x="' + m.x + '" y="' + (m.y + 5 * u) + '" text-anchor="middle" font-size="' + 14 * u + '" font-weight="700" font-family="Inter,system-ui,sans-serif" fill="' + (m.wide ? '#f1d4a8' : '#17130c') + '">' + say + '</text></g>'; }).join('') + '</svg>';
      }).catch(function () { var el = $('pv-map'); if (el) el.remove(); });
    }

    var VIEW = { argument: argument, table: table, timeline: timeline, map: map };
    root.addEventListener('change', function (ev) {
      if (!t.on() || !$('pv')) return; if (ev.target.dataset.pvCell) cell(ev.target);
      else if (/:date$/.test(ev.target.dataset.prF || '')) { var id = ev.target.dataset.prF.split(':')[1]; t.draw('[data-pb=go][data-id="' + id + '"]'); }
    });
    root.addEventListener('click', function (ev) { var x = ev.target.closest('[data-pv-at]'), li = x && $('pv-at-' + x.dataset.pvAt); if (li) { li.scrollIntoView({ block: 'center' }); li.querySelector('button').focus({ preventScroll: true }); } });
    return { view: function (way, p) { return '<div id="pv">' + VIEW[way](p) + '</div>'; } };
  } };
})();
