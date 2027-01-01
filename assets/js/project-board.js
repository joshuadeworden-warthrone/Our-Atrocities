/* The board of one project, as an outline: every card of the project, what it is connected to, and how. docs/project-board.md explains it.
   project-room.js fetches this file the first time a board is opened, and gives it the helpers it uses (t).
   A card is a row that the project already has, so a change here shows in every other part. Only people, institutions, places, events and documents
   that the archive does not hold are kept for the board itself (things in project-shape.js). */
(function () {
  'use strict';
  window.OAProjectBoard = { create: function (t) {
    var tr = t.tr, esc = t.esc, list = t.list, root = t.root, picked = '', only = '', words = '', loose = false, canvas = null, views = null, WAY = 'oa-board-view', $ = function (id) { return document.getElementById(id); };
    // The ten kinds of card, in the order the outline shows them.
    var KINDS = [['question', tr('Question', 'Pregunta'), tr('Questions', 'Preguntas')], ['hypothesis', tr('Possible answer', 'Respuesta posible'), tr('Possible answers', 'Respuestas posibles')], ['claim', tr('Claim', 'Afirmación'), tr('Claims', 'Afirmaciones')], ['finding', tr('Conclusion', 'Conclusión'), tr('Conclusions', 'Conclusiones')], ['quotation', tr('Quotation', 'Cita'), tr('Quotations', 'Citas')],
      ['document', tr('Document', 'Documento'), tr('Documents', 'Documentos')], ['event', tr('Event', 'Hecho'), tr('Events', 'Hechos')], ['person', tr('Person', 'Persona'), tr('People', 'Personas')], ['institution', tr('Institution', 'Institución'), tr('Institutions', 'Instituciones')], ['location', tr('Place', 'Lugar'), tr('Places', 'Lugares')]];
    // Cards that are written in another part, with the list they are in and the part's name in the address.
    var OWN = { question: ['questions', 'question'], hypothesis: ['hypotheses', 'ideas'], claim: ['claims', 'claims'], finding: ['conclusions', 'conclusions'], quotation: ['evidence', 'evidence'] }, ITEM = { record: 'event', source: 'document', person: 'person', collection: 'document', web: 'document' };
    var nameOf = function (k) { return KINDS.find(function (x) { return x[0] === k; }); };

    // Every card: {id, kind, l: its list, text, line, url}. Something saved has no id of its own until it is connected; then it takes that of its row in sources.
    function cards(p) {
      var out = [], put = function (kind, l, rows, text, line) { rows.forEach(function (r) { if ((text(r) || '').trim()) out.push({ id: r.id, kind: kind, l: l, text: text(r), line: line ? line(r) : '', row: r }); }); }, say = function (r) { return r.text; };
      put('question', 'questions', list(p.questions).slice(-1), say); put('hypothesis', 'hypotheses', list(p.hypotheses), say); put('claim', 'claims', list(p.claims), say); put('finding', 'conclusions', list(p.conclusions), say); put('quotation', 'evidence', list(p.evidence), function (r) { return r.words; }, t.stated);
      p.items.forEach(function (key) { var x = t.thing(key), s = list(p.sources).find(function (y) { return y.key === key; }); out.push({ id: s ? s.id : key, key: key, kind: ITEM[key.split(':')[0]], l: 'items', text: x.title, line: [x.kind, x.line].filter(Boolean).join(' · '), url: x.url }); });
      list(p.things).forEach(function (r) { out.push({ id: r.id, kind: r.kind || 'document', l: 'things', text: r.text || tr('Unnamed', 'Sin nombre'), line: r.note, row: r }); }); return out;
    }
    // An earlier wording of the question keeps its connections: they belong to the question there is now.
    function ends(p, x) { var q = list(p.questions), last = q.length ? q[q.length - 1].id : ''; return [x.from, x.to].map(function (i) { return last && q.some(function (r) { return r.id === i; }) ? last : i; }); }
    function ties(p, id) { return list(p.connections).filter(function (x) { return t.KIND[x.kind] && ends(p, x).indexOf(id) >= 0; }).map(function (x) { var e = ends(p, x); return { tie: x, out: e[0] === id, other: e[0] === id ? e[1] : e[0] }; }); }

    function line(x, all) {
      var o = all.find(function (y) { return y.id === x.other; }); if (!o) return ''; var k = x.tie.kind;
      return '<li data-kind="' + k + '"><p><b>' + t.KIND[k][x.out ? 1 : 2] + '</b> ' + button(o, true) + (t.UNSURE[k] ? ' <i class="pr-unsure">' + tr('Not established', 'Sin comprobar') + '</i>' : '') + '</p>' + (x.tie.note ? '<small>' + esc(x.tie.note) + '</small>' : '') + t.off('connections', x.tie.id, o.text) + '</li>';
    }
    var button = function (x, far) { return '<button type="button" class="pb-name" data-pb="' + (far ? 'go' : 'open') + '" data-id="' + esc(x.id) + '"' + (far ? '' : ' aria-expanded="' + (picked === x.id) + '"') + '>' + esc(t.short(x.text, far ? 110 : 240)) + (far ? ' <small>(' + nameOf(x.kind)[1].toLowerCase() + ')</small>' : '') + '</button>'; };
    function inside(p, x, all, laid) {
      var rest = all.filter(function (y) { return y.id !== x.id; }), mine = all.filter(function (y) { return y.l === x.l && (x.l !== 'things' || y.kind === x.kind); }), at = mine.indexOf(x), own = OWN[x.kind];
      return '<div class="pb-in">' + (x.l === 'things' ? t.area('things:' + x.id + ':text', nameOf(x.kind)[1], x.row.text, 1, 500) + (x.kind === 'event' || x.kind === 'document' ? t.area('things:' + x.id + ':date', tr('Date', 'Fecha'), x.row.date, 1, 120) : '') + t.area('things:' + x.id + ':note', tr('What matters about it here', 'Qué importa aquí'), x.row.note, 2, 5000) : '') +
        (rest.length ? '<form class="pb-tie" data-pb-tie="' + esc(x.id) + '"><p>' + tr('Connect this card', 'Conectar esta tarjeta') + '</p><label class="pr-field"><span>' + tr('How', 'Cómo') + '</span>' + t.choose('name="kind"', Object.keys(t.KIND).map(function (k) { return [k, t.KIND[k][1]]; }), 'supports') + '</label><label class="pr-field"><span>' + tr('To which card', 'Con qué tarjeta') + '</span><select name="to">' + KINDS.map(function (k) { var r = rest.filter(function (y) { return y.kind === k[0]; }); return r.length ? '<optgroup label="' + k[2] + '">' + r.map(function (y) { return '<option value="' + esc(y.id) + '">' + esc(t.short(y.text, 90)) + '</option>'; }).join('') + '</optgroup>' : ''; }).join('') + '</select></label><label class="pr-field"><span>' + tr('Why (optional)', 'Por qué (opcional)') + '</span><input name="note" maxlength="5000"></label><button class="btn">' + tr('Connect', 'Conectar') + '</button></form>' : '') +
        '<div class="pr-do">' + (at > 0 && !laid ? t.small('none', tr('Move up', 'Subir'), ' data-pb="up" data-id="' + esc(x.id) + '"') : '') + (at < mine.length - 1 && at >= 0 && !laid ? t.small('none', tr('Move down', 'Bajar'), ' data-pb="down" data-id="' + esc(x.id) + '"') : '') + (own ? t.small('go', tr('Edit it under ', 'Editarla en ') + t.partName(own[1]), ' data-to="' + own[1] + '"') : x.url ? '<a href="' + esc(x.url) + '">' + tr('Open it', 'Abrir') + '</a>' : x.l === 'things' ? t.off('things', x.id, x.text) : '') + '</div></div>';
    }
    function outline(p) {
      var all = cards(p), q = words.toLowerCase(), hit = all.filter(function (x) { return (!only || x.kind === only) && (!q || (x.text + ' ' + (x.line || '')).toLowerCase().indexOf(q) >= 0) && (!loose || !ties(p, x.id).length); });
      if (!all.some(function (x) { return x.id === picked; })) picked = ''; if (!all.length) return t.none(tr('Nothing is on the board yet. Add a card here, or work in the other parts: everything you write there is a card too.', 'Aún no hay nada en el tablero. Añada una tarjeta aquí o trabaje en las otras partes: todo lo que escriba allí también es una tarjeta.'));
      if (!hit.length) return t.none(tr('No card matches.', 'Ninguna tarjeta coincide.'));
      return KINDS.map(function (k) {
        var rows = hit.filter(function (x) { return x.kind === k[0]; }); return rows.length ? '<section><h3 class="pr-h">' + k[2] + ' (' + rows.length + ')</h3><ul class="pb-cards">' + rows.map(function (x) { var l = ties(p, x.id); return '<li class="pb-card" data-card="' + esc(x.id) + '" data-of="' + x.kind + '">' + button(x) + (x.line ? '<p class="pr-meta">' + esc(t.short(x.line, 200)) + '</p>' : '') + (l.length ? '<ul class="pb-ties">' + l.map(function (y) { return line(y, all); }).join('') + '</ul>' : '') + (picked === x.id ? inside(p, x, all) : '') + '</li>'; }).join('') + '</ul></section>' : '';
      }).join('');
    }
    // The ways to see the board. The first two hold the cards themselves, and a card pressed in another way opens in one of these.
    var WAYS = [['canvas', tr('Canvas', 'Lienzo')], ['outline', tr('Outline', 'Esquema')], ['argument', tr('Argument', 'Argumento')], ['table', tr('Evidence table', 'Tabla de evidencia')], ['timeline', tr('Timeline', 'Cronología')], ['map', tr('Map', 'Mapa')]], home = '';
    // A wide screen starts with the canvas and a narrow one with the outline. What the reader chose is kept for every project.
    function start() { return home || (matchMedia('(min-width:1001px)').matches ? 'canvas' : 'outline'); }
    function way() { var x = t.read(WAY, ''); return WAYS.some(function (y) { return y[0] === x; }) ? x : start(); }
    function fetchViews() {
      t.fetchViews().then(function () { views = views || OAProjectViews.create(t, { cards: cards, ties: ties, kind: function (k) { return nameOf(k)[1]; } }); if (t.on()) t.draw(); }, failed);
      return t.none(tr('Opening…', 'Abriendo…'));
    }
    function failed() { if (!t.on()) return; t.write(WAY, 'outline'); t.draw(); t.msg(tr('That view could not be loaded, so this is the outline. Check your connection and try again.', 'No se pudo cargar esa vista, así que este es el esquema. Revise su conexión e inténtelo otra vez.')); }
    function fetchCanvas() {
      t.fetchCanvas().then(function () { canvas = canvas || OAProjectCanvas.create(t, { cards: cards, ties: ties, ends: ends, line: line, inside: inside, kind: function (k) { return nameOf(k)[1]; }, pick: function (id) { picked = id; } }); if (t.on() && way() === 'canvas') { t.draw(); if (picked) canvas.show(picked); } }, failed);
      return t.none(tr('Opening the canvas…', 'Abriendo el lienzo…'));
    }
    function view(p) {
      var now = way(), big = now === 'canvas', bar = '<div class="pb-ways" role="group" aria-label="' + tr('How to see the board', 'Cómo ver el tablero') + '">' + WAYS.map(function (x) { return '<button type="button" class="btn" data-pb-way="' + x[0] + '" aria-pressed="' + (x[0] === now) + '">' + x[1] + '</button>'; }).join('') + '</div>';
      if (big || now === 'outline') home = now; else return bar + (views ? views.view(now, p) : fetchViews());
      return bar + '<form class="pr-new pb-add" data-pb-add><label class="pr-field"><span>' + tr('New card', 'Tarjeta nueva') + '</span>' + t.choose('name="kind"', KINDS.filter(function (k) { return k[0] !== 'question'; }).map(function (k) { return [k[0], k[1]]; }), 'person') + '</label><label class="pr-field"><span>' + tr('Name or words', 'Nombre o palabras') + '</span><input name="text" required maxlength="500"></label><button class="btn primary">' + tr('Add it', 'Añadirla') + '</button></form>' + (big ? canvas ? canvas.view() : fetchCanvas() :
        '<div class="pb-sift"><label class="pr-field"><span>' + tr('Show', 'Mostrar') + '</span>' + t.choose('id="pb-only"', [['', tr('Every kind of card', 'Todas las tarjetas')]].concat(KINDS.map(function (k) { return [k[0], k[2]]; })), only) + '</label><label class="pr-field"><span>' + tr('Search the board', 'Buscar en el tablero') + '</span><input type="search" id="pb-find" value="' + esc(words) + '"></label><label class="pr-tick"><input type="checkbox" id="pb-loose"' + (loose ? ' checked' : '') + '> ' + tr('Only cards with no connection', 'Solo tarjetas sin conexión') + '</label></div><div id="pb-list">' + outline(p) + '</div>');
    }
    function again(focus) { if (!$('pb-list')) { if (canvas) canvas.show(picked); return; } $('pb-list').innerHTML = outline(t.now()); var el = focus && $('pb-list').querySelector(focus); if (el) { el.focus({ preventScroll: true }); el.scrollIntoView({ block: 'nearest' }); } }
    var card = function (id, inner) { return '[data-card="' + CSS.escape(id) + '"] ' + (inner || '.pb-name'); };

    /* ---------- Changes ---------- */
    // Something saved gets its row in sources when it is first connected, and the connection points at that.
    function real(p, id) { if (!/:/.test(id)) return id; var s = list(p.sources).find(function (x) { return x.key === id; }); if (!s) { s = { id: t.uid(), key: id, state: 'waiting', at: Date.now() }; p.sources = list(p.sources).concat(s); } return s.id; }
    function connect(from, to, kind, note) {
      var end = from, old = list(t.now().connections).length; t.set(function (p) { var a = real(p, from), b = real(p, to); end = a; if (a === b || list(p.connections).some(function (x) { return x.from === a && x.to === b && x.kind === kind; })) return; var row = { id: t.uid(), from: a, to: b, kind: kind, at: Date.now() }; if (note) row.note = note; p.connections = list(p.connections).concat(row); });
      picked = end; t.around(); again(card(end)); if (list(t.now().connections).length === old) t.msg(tr('These two are already connected this way.', 'Estas dos ya están conectadas así.'));
    }
    function move(id, by) {
      var x = cards(t.now()).find(function (y) { return y.id === id; }); if (!x) return;
      t.set(function (p) { var rows = p[x.l], is = function (r) { return x.l === 'items' ? r === x.key : r.id === id; }, like = function (r) { return x.l !== 'things' || r.kind === x.row.kind; }, i = rows.findIndex(is), j = i + by; while (rows[j] && !like(rows[j])) j += by; if (!rows[j]) return; rows.splice(j, 0, rows.splice(i, 1)[0]); });
      again(card(id, '[data-pb=' + (by < 0 ? 'up' : 'down') + ']')); if (document.activeElement === document.body) again(card(id));
    }
    root.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-pb]'), w = ev.target.closest('[data-pb-way]'); if (!t.on()) return; if (w) { w = w.dataset.pbWay; t.write(WAY, w); t.draw('[data-pb-way=' + w + ']'); if (w === 'canvas' && picked && canvas) canvas.show(picked); return; } if (!b) return; var id = b.dataset.id, d = b.dataset.pb;
      if (d === 'open') { picked = picked === id ? '' : id; again(card(id)); } else if (d === 'go') { only = words = ''; loose = false; picked = id; if (['canvas', 'outline'].indexOf(way()) < 0) t.write(WAY, start()); t.draw(); again(card(id)); } else if (d === 'up' || d === 'down') move(id, d === 'up' ? -1 : 1);
    });
    root.addEventListener('submit', function (ev) {
      var f = ev.target, e = f.elements; if (!t.on()) return;
      if (f.dataset.pbTie) { ev.preventDefault(); connect(f.dataset.pbTie, e.to.value, e.kind.value, e.note.value.trim()); }
      else if ('pbAdd' in f.dataset) {
        ev.preventDefault(); var k = e.kind.value, text = e.text.value.trim(), own = OWN[k]; if (!text) return;
        picked = t.add(own ? own[0] : 'things', k === 'quotation' ? { words: text } : k === 'hypothesis' ? { text: text, state: 'open' } : own ? { text: text } : { kind: k, text: text }); only = words = ''; loose = false; if (canvas && !$('pb-list')) { canvas.fresh(picked); t.draw(); again(); } else t.draw(card(picked)); root.querySelector('[data-pb-add] [name=kind]').value = k;
      }
    });
    root.addEventListener('input', function (ev) { if (t.on() && ev.target.id === 'pb-find') { words = ev.target.value.trim(); again(); } });
    root.addEventListener('change', function (ev) { if (!t.on()) return; if (ev.target.id === 'pb-only') { only = ev.target.value; again(); } else if (ev.target.id === 'pb-loose') { loose = ev.target.checked; again(); } });
    return { view: view, cards: cards, ties: ties, kind: function (k) { return nameOf(k)[1]; } };
  } };
})();
