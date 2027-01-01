/* The board of one project, as a canvas: the same cards and connections as the outline (project-board.js), laid out by hand. docs/project-board.md explains it.
   project-board.js fetches this file the first time a canvas is opened. t: the helpers of project-room.js. b: what the outline lends (cards, ties, line, inside, pick, join).
   Everything is one drawing (SVG), so the picture that can be saved is the same drawing. Only where a card lies and its group are kept here (places and groups in project-shape.js). */
(function () {
  'use strict';
  window.OAProjectCanvas = { create: function (t, b) {
    var tr = t.tr, esc = t.esc, list = t.list, root = t.root, $ = function (id) { return document.getElementById(id); };
    var W = 230, GAP = 40, DOWN = 84, STEP = 10, SITE = ['"Source Serif 4",Georgia,serif', 'Inter,system-ui,sans-serif'], PLAIN = ['Georgia,serif', 'Arial,sans-serif'];
    // eye: what part of the board is seen (x, y: its corner; k: how large). sel: the chosen cards. tie, group: a chosen connection or group.
    var eye = null, of = '', sel = [], tie = '', group = '', words = '', several = false, spot = {}, pos = {}, all = [], ink = null, touch = {}, drag = null, refocus = false, seen = null, cur = '', index = {}, count = {};

    /* ---------- Where the cards lie ---------- */
    function lines(text, font) {
      ink = ink || document.createElement('canvas').getContext('2d'); ink.font = '500 16px ' + font; var out = [], row = '', max = W - 30, wide = function (x) { return ink.measureText(x).width > max; };
      String(text).split(/\s+/).filter(Boolean).forEach(function (w) { if (!wide(row ? row + ' ' + w : w)) { row = row ? row + ' ' + w : w; return; } if (row) out.push(row); while (wide(w) && out.length < 5) { var n = w.length; while (n > 1 && wide(w.slice(0, n))) n--; out.push(w.slice(0, n)); w = w.slice(n); } row = w; });
      if (row) out.push(row); if (out.length > 4) { out = out.slice(0, 4); while (out[3] && wide(out[3] + '…')) out[3] = out[3].slice(0, -1); out[3] += '…'; } return out;
    }
    function size(x, font) { x.lines = lines(t.short(x.text, 400), font); x.h = 42 + x.lines.length * 20; }
    // The question on top, and under it what answers it, what is claimed and what was found. A card stands near those it is connected to.
    var ROW = { question: 0, finding: 1, hypothesis: 1, claim: 2, quotation: 3, document: 4, event: 4, person: 4, institution: 4, location: 4 };
    function tidy(p, cards, x0, y0) {
      var out = {}, rows = [[], [], [], [], []], parts = [], rank = {}, y = y0, per = Math.max(3, Math.ceil(Math.sqrt(cards.length * .6))); cards.forEach(function (c) { rows[ROW[c.kind]].push(c); });
      rows.filter(function (r) { return r.length; }).forEach(function (r) {
        var near = function (c) { var n = b.ties(p, c.id).map(function (l) { return rank[l.other]; }).filter(function (v) { return v != null; }); return n.length ? n.reduce(function (m, v) { return m + v; }, 0) / n.length : 1e6; };
        r = r.map(function (c, i) { return [near(c), i, c]; }).sort(function (m, n) { return m[0] - n[0] || m[1] - n[1]; }).map(function (c) { return c[2]; }); r.forEach(function (c, i) { rank[c.id] = i / r.length; });
        for (var i = 0; i < r.length; i += per) parts.push([r.slice(i, i + per), i + per < r.length ? 34 : DOWN]);
      });
      var wide = function (r) { return r.length * (W + GAP) - GAP; }, most = Math.max.apply(null, parts.map(function (r) { return wide(r[0]); }).concat(0));
      parts.forEach(function (r) { var x = x0 + (most - wide(r[0])) / 2; r[0].forEach(function (c) { out[c.id] = { x: snap(x), y: snap(y) }; x += W + GAP; }); y += Math.max.apply(null, r[0].map(function (c) { return c.h; })) + r[1]; }); return { at: out, low: y - DOWN };
    }
    var snap = function (n) { return Math.round(n / STEP) * STEP; };
    function box(ids) { var r = ids.filter(function (i) { return pos[i]; }).map(function (i) { return [pos[i].x, pos[i].y, pos[i].x + W, pos[i].y + card(i).h]; }); if (!r.length) return null; var m = function (n, f) { return f.apply(null, r.map(function (y) { return y[n]; })); }; return { x: m(0, Math.min), y: m(1, Math.min), r: m(2, Math.max), b: m(3, Math.max) }; }
    var card = function (id) { return index[id]; }, members = function (g) { return all.filter(function (x) { return pos[x.id].group === g; }).map(function (x) { return x.id; }); };
    // What a place says: the id of a card, of an earlier wording of the question, or the key of something saved that has no connection yet.
    function place(p, x) { var q = x.kind === 'question' ? list(p.questions).map(function (y) { return y.id; }) : [x.id, x.key]; return list(p.places).find(function (y) { return y.card && q.indexOf(y.card) >= 0; }); }
    function read(p, font) {
      all = b.cards(p); index = {}; count = {}; all.forEach(function (x) { index[x.id] = x; size(x, font || SITE[0]); }); list(p.connections).forEach(function (x) { if (t.KIND[x.kind]) b.ends(p, x).filter(function (i, n, l) { return l.indexOf(i) === n; }).forEach(function (i) { count[i] = (count[i] || 0) + 1; }); }); var was = pos; pos = {}; var groups = list(p.groups).map(function (g) { return g.id; }), left = [];
      all.forEach(function (x) { var y = place(p, x); if (y) pos[x.id] = { x: y.x || 0, y: y.y || 0, group: groups.indexOf(y.group) >= 0 ? y.group : '' }; else if (spot[x.id]) pos[x.id] = spot[x.id]; else left.push(x); });
      if (left.length) { var now = box(Object.keys(pos)), fresh = tidy(p, left, now ? now.x : 0, now ? now.b + 60 : 0).at; left.forEach(function (x) { pos[x.id] = Object.assign({ group: '' }, fresh[x.id]); }); }
      sel = sel.filter(card); if (tie && !list(p.connections).some(function (x) { return x.id === tie; })) tie = ''; if (group && groups.indexOf(group) < 0) group = ''; return was;
    }
    // Every card's place is stored with the first move, so that what was not touched stays where it was seen.
    function save(more) {
      return t.set(function (p) {
        if (more) more(p); var rows = all.map(function (x) { var y = place(p, x), at = pos[x.id], out = { id: y ? y.id : t.uid(), card: x.id.indexOf(':') < 0 ? x.id : x.key, x: at.x, y: at.y }; if (at.group) out.group = at.group; return out; });
        p.places = rows; p.groups = list(p.groups).filter(function (g) { return rows.some(function (r) { return r.group === g.id; }); });
      });
    }

    /* ---------- The drawing ---------- */
    var LINE = { supports: ['#7f9f8b', ''], corroborates: ['#7f9f8b', ''], contradicts: ['#cf8070', '9 5'], verify: ['#e7c27c', '2 6'], related: ['#e7c27c', '2 6'] }, SIDE = { quotation: '#c9c0b3', document: '#c9c0b3', event: '#7f9f8b', person: '#7f9f8b', institution: '#7f9f8b', location: '#7f9f8b' };
    // Where the line from the middle of a card leaves the card.
    function edge(id, to) { var a = pos[id], h = card(id).h, cx = a.x + W / 2, cy = a.y + h / 2, dx = to[0] - cx, dy = to[1] - cy, s = Math.min(dx ? (W / 2 + 5) / Math.abs(dx) : 1e9, dy ? (h / 2 + 5) / Math.abs(dy) : 1e9, 1); return [cx + dx * s, cy + dy * s]; }
    function wires(p, f) {
      var twice = {}, said = all.map(function (c) { return [pos[c.id].x, pos[c.id].y, pos[c.id].x + W, pos[c.id].y + c.h]; }), ids = list(p.questions), last = ids.length ? ids[ids.length - 1].id : '', now = function (x) { return ids.some(function (q) { return q.id === x; }) ? last : x; };
      return list(p.connections).map(function (x) {
        var a = now(x.from), z = now(x.to); if (!t.KIND[x.kind] || !pos[a] || !pos[z] || a === z) return ''; var pair = [a, z].sort().join(), n = twice[pair] = (twice[pair] || 0) + 1, L = LINE[x.kind] || ['#b79a6b', ''], on = tie === x.id;
        var mid = function (i) { return [pos[i].x + W / 2, pos[i].y + card(i).h / 2]; }, m = mid(a), o = mid(z), far = Math.hypot(o[0] - m[0], o[1] - m[1]) || 1, bend = (n % 2 ? 1 : -1) * Math.floor(n / 2) * 46 * (a < z ? 1 : -1), c = [(m[0] + o[0]) / 2 - (o[1] - m[1]) / far * bend, (m[1] + o[1]) / 2 + (o[0] - m[0]) / far * bend], s = edge(a, c), e = edge(z, c);
        var turn = Math.atan2(e[1] - c[1], e[0] - c[0]) * 180 / Math.PI, d = 'M' + s.map(Math.round).join(' ') + 'Q' + c.map(Math.round).join(' ') + ' ' + e.map(Math.round).join(' '), say = t.KIND[x.kind][1] + (t.UNSURE[x.kind] ? ' · ' + tr('not established', 'sin comprobar') : ''), half = say.length * 3.2 + 4, spots = [.5, .4, .6, .3, .7, .2, .8, .12, .88].map(function (u) { var v = 1 - u; return [0, 1].map(function (i) { return v * v * s[i] + 2 * u * v * c[i] + u * u * e[i]; }); });
        // The label stands where no card and no other label covers it.
        var at = spots.find(function (o) { return !said.some(function (r) { return o[0] - half < r[2] && o[0] + half > r[0] && o[1] - 9 < r[3] && o[1] + 9 > r[1]; }); }) || spots[0]; said.push([at[0] - half, at[1] - 9, at[0] + half, at[1] + 9]);
        return '<g data-tie="' + x.id + '" style="cursor:pointer"><path d="' + d + '" fill="none" stroke="#000" stroke-opacity="0" stroke-width="16"/><path d="' + d + '" fill="none" stroke="' + (on ? '#f1d4a8' : L[0]) + '" stroke-width="' + (on ? 3.5 : 2) + '"' + (L[1] ? ' stroke-dasharray="' + L[1] + '" stroke-linecap="round"' : '') + '/><path d="M0 0L-10 5L-10 -5Z" fill="' + (on ? '#f1d4a8' : L[0]) + '" transform="translate(' + e.map(Math.round).join(' ') + ') rotate(' + Math.round(turn) + ')"/><text x="' + Math.round(at[0]) + '" y="' + Math.round(at[1] + 4) + '" text-anchor="middle" font-family="' + esc(f[1]) + '" font-size="12" fill="' + (on ? '#f1d4a8' : '#e6ddcf') + '" stroke="#0c0c0b" stroke-width="5" stroke-linejoin="round" paint-order="stroke">' + esc(say) + '</text></g>';
      }).join('');
    }
    function frames(p, f) {
      return list(p.groups).map(function (g) { var r = box(members(g.id)); if (!r) return ''; var on = group === g.id; return '<g data-group="' + g.id + '" style="cursor:move"><rect x="' + (r.x - 18) + '" y="' + (r.y - 44) + '" width="' + (r.r - r.x + 36) + '" height="' + (r.b - r.y + 62) + '" rx="14" fill="#d9b36c" fill-opacity=".05" stroke="' + (on ? '#f1d4a8' : '#8d7a5b') + '" stroke-width="' + (on ? 2.5 : 1.2) + '"/><text x="' + (r.x - 4) + '" y="' + (r.y - 20) + '" font-family="' + esc(f[1]) + '" font-size="14" font-weight="600" fill="#f1d4a8">' + esc(t.short(g.text || tr('Group', 'Grupo'), 50)) + '</text></g>'; }).join('');
    }
    function faces(p, f, still) {
      var q = words.toLowerCase(), tab = cur && card(cur) ? cur : sel.length ? sel[sel.length - 1] : all.length ? all[0].id : '';
      return all.map(function (x) {
        var at = pos[x.id], on = sel.indexOf(x.id) >= 0, n = count[x.id] || 0, faint = !still && q && !hit(x, q), name = b.kind(x.kind);
        return '<g' + (still ? '' : ' data-at="' + esc(x.id) + '" role="button" tabindex="' + (x.id === tab ? 0 : -1) + '" aria-pressed="' + on + '" aria-label="' + esc(name + ': ' + t.short(x.text, 200) + '. ' + (n === 1 ? tr('1 connection', '1 conexión') : n + tr(' connections', ' conexiones')) + (at.group ? '. ' + tr('Group: ', 'Grupo: ') + groupName(p, at.group) : '')) + '"') + ' transform="translate(' + at.x + ' ' + at.y + ')"' + (faint ? ' opacity=".22"' : '') + '>' +
          '<rect width="' + W + '" height="' + x.h + '" rx="9" fill="#1a1815" stroke="' + (on ? '#f1d4a8' : '#4b4437') + '" stroke-width="' + (on ? 2.5 : 1) + '"/><rect y="8" width="4" height="' + (x.h - 16) + '" rx="2" fill="' + (SIDE[x.kind] || '#d9b36c') + '"/><text x="16" y="22" font-family="' + esc(f[1]) + '" font-size="12" fill="#c9b48f">' + esc(name) + '</text>' +
          x.lines.map(function (l, i) { return '<text x="16" y="' + (44 + i * 20) + '" font-family="' + esc(f[0]) + '" font-size="16" font-weight="500" fill="#f6f1e7">' + esc(l) + '</text>'; }).join('') + (!still && on && sel.length === 1 && all.length > 1 ? '<circle data-from="' + esc(x.id) + '" cx="' + W + '" cy="' + x.h / 2 + '" r="11" fill="#d9b36c" stroke="#0c0c0b" stroke-width="3" style="cursor:crosshair"/><path d="M' + (W - 4) + ' ' + x.h / 2 + 'h8m-4 -4v8" stroke="#17130c" stroke-width="2" pointer-events="none"/>' : '') + '</g>';
      }).join('');
    }
    var groupName = function (p, g) { var x = list(p.groups).find(function (y) { return y.id === g; }); return x && x.text || tr('unnamed', 'sin nombre'); }, hit = function (x, q) { return (x.text + ' ' + (x.line || '')).toLowerCase().indexOf(q) >= 0; };
    function stage() {
      var el = $('pc-stage'); if (!el) return; var p = t.now(), w = el.clientWidth, h = el.clientHeight, had = el.contains(document.activeElement) || refocus; refocus = false; if (!w) return; if (!eye) { fit(w, h); var top = box(Object.keys(pos)); if (eye.k < .6 && top) eye = { k: .6, x: (top.x + top.r) / 2 - w / 1.2, y: top.y - 60 }; }
      el.innerHTML = '<svg width="' + w + '" height="' + h + '" role="group" aria-label="' + tr('The cards of the board', 'Las tarjetas del tablero') + '"><g transform="scale(' + eye.k + ') translate(' + -eye.x + ' ' + -eye.y + ')">' + frames(p, SITE) + wires(p, SITE) + faces(p, SITE) + (drag && drag.to ? '<path d="M' + (pos[drag.link].x + W) + ' ' + (pos[drag.link].y + card(drag.link).h / 2) + 'L' + drag.to.join(' ') + '" stroke="#f1d4a8" stroke-width="2" stroke-dasharray="4 4" pointer-events="none"/>' : '') + '</g></svg>' + small(w, h);
      if (had) focus(); $('pc-size').textContent = Math.round(eye.k * 100) + '%';
    }
    // While cards are dragged, the other cards stay as they are drawn.
    function glide(ids) {
      var g = $('pc-stage').querySelector('svg > g'), p = t.now(), made = document.createElementNS('http://www.w3.org/2000/svg', 'g'); ids.forEach(function (i) { var c = g.querySelector('[data-at="' + CSS.escape(i) + '"]'); if (c) c.setAttribute('transform', 'translate(' + pos[i].x + ' ' + pos[i].y + ')'); });
      g.querySelectorAll(':scope > [data-tie],:scope > [data-group]').forEach(function (x) { x.remove(); }); made.innerHTML = frames(p, SITE) + wires(p, SITE); while (made.lastChild) g.insertBefore(made.lastChild, g.firstChild);
    }
    function focus() { var x = $('pc-stage').querySelector('[data-at][tabindex="0"]'); if (x) x.focus({ preventScroll: true }); }
    // The small map: where the part that is seen lies. It is only for a pointer; the keyboard goes from card to card.
    function small(w, h) {
      var r = box(Object.keys(pos)); if (!r || w < 480) return ''; var v = { x: eye.x, y: eye.y, r: eye.x + w / eye.k, b: eye.y + h / eye.k }, x = Math.min(r.x, v.x), y = Math.min(r.y, v.y), R = Math.max(r.r, v.r), B = Math.max(r.b, v.b); if (v.x <= r.x && v.y <= r.y && v.r >= r.r && v.b >= r.b) return '';
      return '<svg id="pc-map" aria-hidden="true" viewBox="' + [x, y, R - x, B - y].map(Math.round).join(' ') + '">' + all.map(function (c) { return '<rect x="' + pos[c.id].x + '" y="' + pos[c.id].y + '" width="' + W + '" height="' + c.h + '" fill="' + (sel.indexOf(c.id) >= 0 ? '#f1d4a8' : '#8d7a5b') + '"/>'; }).join('') + '<rect x="' + v.x + '" y="' + v.y + '" width="' + (v.r - v.x) + '" height="' + (v.b - v.y) + '" fill="#f1d4a8" fill-opacity=".08" stroke="#f1d4a8" vector-effect="non-scaling-stroke"/></svg>';
    }
    function fit(w, h) { var r = box(Object.keys(pos)); if (!r) { eye = { x: 0, y: 0, k: 1 }; return; } var k = Math.max(.3, Math.min(1, w / (r.r - r.x + 80), h / (r.b - r.y + 120))); eye = { k: k, x: (r.x + r.r) / 2 - w / k / 2, y: (r.y + r.b) / 2 - h / k / 2 - 10 / k }; }
    function zoom(by, px, py) { var el = $('pc-stage'), k = Math.max(.25, Math.min(2, eye.k * by)); if (px == null) { px = el.clientWidth / 2; py = el.clientHeight / 2; } eye = { k: k, x: eye.x + px / eye.k - px / k, y: eye.y + py / eye.k - py / k }; stage(); }
    function reveal(id) { var el = $('pc-stage'), a = pos[id]; if (!a || !el || !eye) return; var w = el.clientWidth / eye.k, h = el.clientHeight / eye.k; if (a.x < eye.x + 10) eye.x = a.x - 30; if (a.x + W > eye.x + w - 10) eye.x = a.x + W + 30 - w; if (a.y < eye.y + 10) eye.y = a.y - 50; if (a.y + card(id).h > eye.y + h - 10) eye.y = a.y + card(id).h + 30 - h; }

    /* ---------- The side panel: what was chosen ---------- */
    var press = function (act, text, more) { return '<button type="button" class="btn" data-pc="' + act + '"' + (more || '') + '>' + text + '</button>'; };
    function side() {
      var el = $('pc-side'); if (!el) return; var p = t.now(), h = '', x;
      if (tie) { x = list(p.connections).find(function (y) { return y.id === tie; }); var end = b.ends(p, x).map(card); h = '<h3>' + tr('Connection', 'Conexión') + '</h3><p>' + esc(t.short(end[0].text, 140)) + ' <b>' + t.KIND[x.kind][1].toLowerCase() + '</b> ' + esc(t.short(end[1].text, 140)) + (t.UNSURE[x.kind] ? ' <i class="pr-unsure">' + tr('Not established', 'Sin comprobar') + '</i>' : '') + '</p><label class="pr-field"><span>' + tr('How', 'Cómo') + '</span>' + t.choose('data-pr-f="connections:' + tie + ':kind"', Object.keys(t.KIND).map(function (k) { return [k, t.KIND[k][1]]; }), x.kind) + '</label>' + t.area('connections:' + tie + ':note', tr('Why', 'Por qué'), x.note, 2, 5000) + t.off('connections', tie, end[1].text); }
      else if (group) { x = list(p.groups).find(function (y) { return y.id === group; }); h = '<h3>' + tr('Group', 'Grupo') + '</h3>' + t.area('groups:' + group + ':text', tr('Its name', 'Su nombre'), x.text, 1, 200) + '<p class="pr-meta">' + members(group).length + ' ' + tr('cards. Removing the group leaves them on the board.', 'tarjetas. Quitar el grupo las deja en el tablero.') + '</p>' + t.off('groups', group, x.text || tr('Group', 'Grupo')); }
      else if (sel.length > 1) h = '<h3>' + sel.length + ' ' + tr('cards chosen', 'tarjetas elegidas') + '</h3><div class="pr-do">' + press('group', tr('Make them a group', 'Agruparlas')) + press('left', tr('Line up on the left', 'Alinear a la izquierda')) + press('top', tr('Line up at the top', 'Alinear arriba')) + (sel.length > 2 ? press('even', tr('Space them evenly', 'Espaciar por igual')) : '') + press('none', tr('Choose none', 'No elegir ninguna')) + '</div>';
      else if (sel.length) { x = card(sel[0]); var l = b.ties(p, x.id); h = '<h3>' + esc(t.short(x.text, 240)) + '</h3><p class="pr-meta">' + b.kind(x.kind) + (x.line ? ' · ' + esc(t.short(x.line, 200)) : '') + '</p>' + (l.length ? '<ul class="pb-ties">' + l.map(function (y) { return b.line(y, all); }).join('') + '</ul>' : '') + b.inside(p, x, all, true); }
      else h = '<p class="pr-meta">' + tr('Choose a card to see what it is connected to. Drag a card to move it. Drag its round handle to another card to connect the two.', 'Elija una tarjeta para ver con qué está conectada. Arrástrela para moverla. Arrastre su punto redondo hasta otra tarjeta para conectar las dos.') + '</p><details><summary>' + tr('With a keyboard', 'Con el teclado') + '</summary><ul class="pc-keys"><li>' + [tr('Arrow keys: go to the next card that way', 'Flechas: ir a la tarjeta siguiente en esa dirección'), tr('Enter: open the card beside the canvas. Escape: back to the card', 'Intro: abrir la tarjeta junto al lienzo. Escape: volver a la tarjeta'), tr('Shift and an arrow: move the chosen cards', 'Mayús y una flecha: mover las tarjetas elegidas'), tr('Space: choose several cards', 'Espacio: elegir varias tarjetas'), tr('Plus, minus and zero: larger, smaller, see everything', 'Más, menos y cero: ampliar, reducir, ver todo')].join('</li><li>') + '</li></ul></details>';
      el.innerHTML = h;
    }
    function paint() { if (!$('pc-stage')) return; if (of !== t.now().id) { of = t.now().id; eye = null; sel = []; cur = ''; tie = group = words = ''; spot = {}; } read(t.now()); stage(); side(); if (window.ResizeObserver) { if (seen) seen.disconnect(); seen = new ResizeObserver(function () { stage(); }); seen.observe($('pc-stage')); } }
    function choose(ids, o) { sel = ids; tie = o && o.tie || ''; group = o && o.group || ''; if (ids.length === 1) cur = ids[0]; b.pick(ids.length === 1 ? ids[0] : ''); stage(); side(); }
    // The card that the outline's forms have just added or connected.
    function show(id) { if (!$('pc-stage')) return; if (of !== t.now().id) paint(); sel = id ? [id] : []; cur = id || cur; tie = group = ''; read(t.now()); if (id) reveal(id); stage(); side(); if (id) focus(); }
    // A new card comes where the reader is looking, on the first free spot.
    function fresh(id) { var el = $('pc-stage'); if (!el || !eye) return; var x = snap(eye.x + el.clientWidth / eye.k / 2 - W / 2), y = snap(eye.y + el.clientHeight / eye.k / 2 - 40), busy = function () { return Object.keys(pos).some(function (i) { return card(i) && Math.abs(pos[i].x - x) < W + 10 && y < pos[i].y + card(i).h + 10 && pos[i].y < y + 120; }); }, n = 0; while (busy() && n++ < 60) y += 40; spot[id] = { x: x, y: y, group: '' }; }
    function view() {
      Promise.resolve().then(paint);
      return '<div class="pc"><div class="pc-tools"><div class="pc-zoom" role="group" aria-label="' + tr('Size', 'Tamaño') + '">' + press('out', '−', ' aria-label="' + tr('Smaller', 'Reducir') + '"') + '<span id="pc-size">100%</span>' + press('in', '+', ' aria-label="' + tr('Larger', 'Ampliar') + '"') + '</div>' + press('fit', tr('See everything', 'Ver todo')) + press('tidy', tr('Tidy up', 'Ordenar')) + press('several', tr('Choose several', 'Elegir varias'), ' aria-pressed="' + several + '"') + press('room', tr('More room', 'Más espacio')) + press('picture', tr('Save as a picture', 'Guardar como imagen')) + '<input type="search" id="pc-find" aria-label="' + tr('Find a card', 'Buscar una tarjeta') + '" placeholder="' + tr('Find a card', 'Buscar una tarjeta') + '" value="' + esc(words) + '"></div><div class="pc-both"><div id="pc-stage"></div><div id="pc-side"></div></div></div>';
    }

    /* ---------- Changes ---------- */
    function shift(ids, dx, dy) { ids.forEach(function (i) { pos[i].x += dx; pos[i].y += dy; }); }
    function act(d) {
      var el = $('pc-stage'), p = t.now(), r, ids;
      if (d === 'in' || d === 'out') zoom(d === 'in' ? 1.25 : .8); else if (d === 'fit') { fit(el.clientWidth, el.clientHeight); stage(); } else if (d === 'room') { t.room(); el.scrollIntoView({ block: 'center' }); } else if (d === 'none') { choose([]); focus(); } else if (d === 'picture') picture();
      else if (d === 'several') { several = !several; root.querySelector('[data-pc=several]').setAttribute('aria-pressed', several); }
      else if (d === 'tidy') {
        if (!all.length) return; var free = all.filter(function (x) { return !pos[x.id].group; }), put = function (o) { Object.keys(o.at).forEach(function (i) { Object.assign(pos[i], o.at[i]); }); return o.low; }, low = free.length ? put(tidy(p, free, 0, 0)) : 0;
        list(p.groups).forEach(function (g) { var m = members(g.id).map(card); if (m.length) low = put(tidy(p, m, 0, low + 90)); }); save(); fit(el.clientWidth, el.clientHeight); stage(); t.msg(tr('Tidied up. Undo brings your own layout back.', 'Ordenado. Deshacer recupera su propia disposición.'));
      } else if (d === 'group') { var g = { id: t.uid(), text: tr('New group', 'Grupo nuevo') }; ids = sel; ids.forEach(function (i) { pos[i].group = g.id; }); save(function (x) { x.groups = list(x.groups).concat(g); }); choose([], { group: g.id }); var f = $('pc-side').querySelector('textarea'); if (f) f.select(); }
      else if (d === 'left' || d === 'top' || d === 'even') {
        r = box(sel); var flat = r.r - r.x > r.b - r.y, k = d === 'even' ? flat ? 'x' : 'y' : d === 'left' ? 'x' : 'y', long = function (i) { return k === 'x' ? W : card(i).h; }; ids = sel.slice().sort(function (a, c) { return pos[a][k] - pos[c][k]; });
        if (d === 'even') { var room = Math.max(20, ((k === 'x' ? r.r - r.x : r.b - r.y) - ids.reduce(function (n, i) { return n + long(i); }, 0)) / (ids.length - 1)), at = r[k]; ids.forEach(function (i) { pos[i][k] = Math.round(at); at += long(i) + room; }); } else ids.forEach(function (i) { pos[i][k] = r[k]; });
        save(); stage();
      }
    }
    // The same drawing with letters that every computer has, because a saved picture cannot fetch the site's own.
    function picture() {
      var p = t.now(); if (!all.length) { t.msg(tr('There is nothing on the board yet.', 'Aún no hay nada en el tablero.')); return; } var keep = [sel, tie, group]; sel = []; tie = group = ''; read(p, PLAIN[0]);
      var r = box(Object.keys(pos)), x = r.x - 50, y = r.y - 120, w = Math.max(560, r.r - r.x + 100), h = r.b - y + 80, k = Math.min(2, 8000 / w, 8000 / h), says = function (s, a, n, c) { return '<text x="' + (x + 50) + '" y="' + a + '" font-family="' + PLAIN[n > 20 ? 0 : 1] + '" font-size="' + n + '" fill="' + c + '">' + esc(s) + '</text>'; };
      var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + Math.round(w * k) + '" height="' + Math.round(h * k) + '" viewBox="' + [x, y, w, h].join(' ') + '"><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="#0c0c0b"/>' + says(t.short(p.name, 60), y + 48, 26, '#f6f1e7') + frames(p, PLAIN) + wires(p, PLAIN) + faces(p, PLAIN, true) + says(tr('Dotted lines are not established. The claims are the researcher’s own. Our Atrocities, ', 'Las líneas de puntos están sin comprobar. Las afirmaciones son de quien investiga. Our Atrocities, ') + new Date().toLocaleDateString(tr('en-US', 'es'), { dateStyle: 'long' }), y + h - 24, 12, '#bab1a3') + '</svg>';
      sel = keep[0]; tie = keep[1]; group = keep[2]; read(p); stage(); var bad = function () { t.msg(tr('The picture could not be made in this browser.', 'No se pudo crear la imagen en este navegador.')); }, im = new Image(), url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
      im.onerror = function () { URL.revokeObjectURL(url); bad(); }; im.onload = function () {
        var c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); URL.revokeObjectURL(url);
        c.toBlob(function (f) { if (!f) { bad(); return; } var a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = (p.name || 'board').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 60) + '-board.png'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 9000); t.msg(tr('The picture is saved.', 'La imagen está guardada.')); }, 'image/png');
      }; im.src = url;
    }

    /* ---------- Pointer and keyboard ---------- */
    function at(ev) { var r = $('pc-stage').getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; }
    var fingers = function () { return Object.keys(touch).map(function (i) { return touch[i]; }); }, spread = function (f) { return [Math.hypot(f[0][0] - f[1][0], f[0][1] - f[1][1]), (f[0][0] + f[1][0]) / 2, (f[0][1] + f[1][1]) / 2]; };
    root.addEventListener('pointerdown', function (ev) {
      var el = ev.target.closest && ev.target.closest('#pc-stage'); if (!el || !t.on() || ev.button) return; var q = at(ev), map = ev.target.closest('#pc-map'), to = ev.target, get = function (k) { var x = to.closest('[data-' + k + ']'); return x ? x.dataset[k] : ''; };
      if (map) { ev.preventDefault(); var m = map.getScreenCTM().inverse(), c = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m); eye.x = c.x - el.clientWidth / eye.k / 2; eye.y = c.y - el.clientHeight / eye.k / 2; stage(); return; }
      touch[ev.pointerId] = q; el.setPointerCapture(ev.pointerId); ev.preventDefault(); if (fingers().length === 2) { if (drag && drag.was) undrag(); drag = { pinch: spread(fingers()), eye: eye }; return; } if (fingers().length > 2) return;
      var id = get('at'), g = get('group'), w = get('tie'), link = get('from'), more = several || ev.shiftKey || ev.ctrlKey || ev.metaKey; drag = { from: q, eye: eye };
      if (link) { drag.link = link; return; }
      if (id) { cur = id; if (more) choose(sel.indexOf(id) >= 0 ? sel.filter(function (i) { return i !== id; }) : sel.concat(id)); else if (sel.indexOf(id) < 0) choose([id]); else drag.one = id; drag.move = sel.indexOf(id) >= 0 ? sel.slice() : []; focus(); }
      else if (w) { choose([], { tie: w }); drag.move = []; } else if (g) { choose([], { group: g }); drag.move = members(g); } else drag.clear = !more;
      if (drag.move) drag.was = drag.move.map(function (i) { return [pos[i].x, pos[i].y]; });
    });
    function undrag() { drag.move.forEach(function (i, n) { pos[i].x = drag.was[n][0]; pos[i].y = drag.was[n][1]; }); }
    root.addEventListener('pointermove', function (ev) {
      if (!drag || !touch[ev.pointerId] || !$('pc-stage')) return; var q = touch[ev.pointerId] = at(ev), f = fingers();
      if (drag.pinch) { if (f.length < 2) return; var s = spread(f), e = drag.eye, k = Math.max(.25, Math.min(2, e.k * s[0] / (drag.pinch[0] || 1))); eye = { k: k, x: e.x + drag.pinch[1] / e.k - s[1] / k, y: e.y + drag.pinch[2] / e.k - s[2] / k }; stage(); return; }
      var dx = q[0] - drag.from[0], dy = q[1] - drag.from[1]; if (!drag.on && Math.hypot(dx, dy) < 5) return; drag.on = true;
      if (drag.link) drag.to = [eye.x + q[0] / eye.k, eye.y + q[1] / eye.k]; if (drag.move) drag.move.forEach(function (i, n) { pos[i].x = snap(drag.was[n][0] + dx / eye.k); pos[i].y = snap(drag.was[n][1] + dy / eye.k); }); if (drag.move) { glide(drag.move); return; } if (!drag.link) eye = { k: eye.k, x: drag.eye.x - dx / eye.k, y: drag.eye.y - dy / eye.k };
      stage();
    });
    function end(ev) {
      if (!touch[ev.pointerId]) return; delete touch[ev.pointerId]; if (!drag) return; var d = drag; if (d.pinch) { if (!fingers().length) drag = null; return; } if (!$('pc-stage')) { drag = null; return; }
      if (ev.type === 'pointercancel') { if (d.was) undrag(); drag = null; stage(); return; } drag = null;
      if (d.link) { var x = document.elementFromPoint(ev.clientX, ev.clientY), to = x && x.closest('[data-at]'); stage(); if (to && to.dataset.at !== d.link) { var s = $('pc-side').querySelector('.pb-tie [name=to]'); s.value = to.dataset.at; $('pc-side').querySelector('.pb-tie [name=kind]').focus(); t.msg(tr('Say how the two are connected, then press Connect.', 'Diga cómo se conectan y pulse Conectar.')); } return; }
      if (d.on && d.move && d.move.length) { save(); stage(); } else if (!d.on && d.one) choose([d.one]); else if (!d.on && d.clear) choose([]);
    }
    root.addEventListener('pointerup', end); root.addEventListener('pointercancel', end);
    root.addEventListener('wheel', function (ev) { if (!(ev.ctrlKey || ev.metaKey) || !t.on() || !ev.target.closest('#pc-stage')) return; ev.preventDefault(); var q = at(ev); zoom(Math.exp(-Math.max(-60, Math.min(60, ev.deltaY)) / 150), q[0], q[1]); }, { passive: false });
    root.addEventListener('click', function (ev) { var x = ev.target.closest('[data-pc]'); if (x && t.on()) act(x.dataset.pc); });
    root.addEventListener('input', function (ev) { if (!t.on() || !$('pc-stage')) return; if (ev.target.id === 'pc-find') { words = ev.target.value.trim(); stage(); } });
    root.addEventListener('change', function (ev) { if (t.on() && $('pc-stage') && ev.target.closest('#pc-side') && ev.target.tagName === 'TEXTAREA') { read(t.now()); stage(); } });
    root.addEventListener('keydown', function (ev) {
      if (!t.on() || !$('pc-stage')) return; var k = ev.key, c = ev.target.closest('[data-at]'), by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
      if (ev.target.id === 'pc-find' && k === 'Enter') { var q = words.toLowerCase(), found = q ? all.filter(function (x) { return hit(x, q); }) : []; if (!found.length) { t.msg(tr('No card matches.', 'Ninguna tarjeta coincide.')); return; } var n = found.findIndex(function (x) { return x.id === sel[0]; }), x = found[(n + 1) % found.length]; choose([x.id]); reveal(x.id); stage(); t.msg((n + 1) % found.length + 1 + tr(' of ', ' de ') + found.length + ': ' + t.short(x.text, 80)); return; }
      if (k === 'Escape' && ev.target.closest('#pc-side')) { focus(); return; } if (!c) return; var id = c.dataset.at;
      if ((ev.ctrlKey || ev.metaKey) && k.toLowerCase() === 'z') { ev.preventDefault(); refocus = true; t.walk(ev.shiftKey ? 'redo' : 'undo'); return; } if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
      if (by && ev.shiftKey) { if (sel.indexOf(id) < 0) sel = [id]; shift(sel, by[0] * 2 * STEP, by[1] * 2 * STEP); save(); reveal(id); stage(); }
      else if (by) { var a = pos[id], best = null, low = 1e9; all.forEach(function (y) { var z = pos[y.id], dx = z.x - a.x, dy = z.y + y.h / 2 - a.y - card(id).h / 2, on = dx * by[0] + dy * by[1], off = Math.abs(by[0] ? dy : dx); if (y.id === id || on < 5) return; if (on + off * 2 < low) { low = on + off * 2; best = y.id; } }); if (best) { cur = best; reveal(best); if (several) stage(); else choose([best]); } }
      else if (k === 'Enter') { if (sel.length !== 1 || sel[0] !== id) choose([id]); var f = $('pc-side').querySelector('button,select,textarea,input,a'); if (f) f.focus(); } else if (k === ' ') { if (several && sel.indexOf(id) >= 0) choose(sel.filter(function (i) { return i !== id; })); else choose(sel.indexOf(id) < 0 ? (several ? sel : []).concat(id) : sel); if (!several) act('several'); } else if (k === 'Escape') { if (several) act('several'); choose([]); } else if (k === '+' || k === '=') zoom(1.25); else if (k === '-') zoom(.8); else if (k === '0') act('fit'); else return;
      ev.preventDefault();
    });
    return { view: view, show: show, fresh: fresh };
  } };
})();
