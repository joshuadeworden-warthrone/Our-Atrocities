/* The Evidence Comparison Laboratory. The page is written whole by scripts/build_compare.py and can be read without this file.
   Here: a bench where a visitor sets two accounts side by side, judges them, and only then sees our reading.
   Judgments and the written finding last until the page is closed (sessionStorage); nothing is stored for longer or sent. */
(function () {
  'use strict';
  var R = window.OAResearch, spanish = R.lang() === 'es', $ = function (id) { return document.getElementById(id); };
  var all = function (sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); };
  var tr = function (en, es) { return spanish ? es : en; }, say = function (t) { return spanish ? t.es : t.en; };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  if (spanish) {
    document.documentElement.lang = 'es';
    all('main [data-es]').forEach(function (el) { el.textContent = el.dataset.es; });
    $('cmp-asks').setAttribute('aria-label', $('cmp-asks').dataset.esLabel);
  }
  $('cmp-language').value = spanish ? 'es' : 'en';
  $('cmp-language').addEventListener('change', function () { if (R.write(R.keys.lang, this.value)) location.reload(); });

  var X = JSON.parse($('cmp-data').textContent), ids = X.accounts.map(function (a) { return a.id; }), who = {}, key = 'oa-compare-' + X.id;
  X.accounts.forEach(function (a) { who[a.id] = a; });
  var RELATION = { a: tr('They agree', 'Coinciden'), p: tr('They agree in part', 'Coinciden en parte'), c: tr('They conflict', 'Chocan'), s: tr('One does not say', 'Uno no lo dice') }, SEAM = { a: '=', p: '≈', c: '≠', s: '?' };
  var SURE = [tr('Not sure', 'Con dudas'), tr('Fairly sure', 'Bastante seguro'), tr('Very sure', 'Muy seguro')];
  var state = { q: 0, a: ids[0], b: ids[2] || ids[1], said: {}, text: '', sure: '' };  // said: { "question:first-second": relation }
  try {
    var kept = JSON.parse(sessionStorage.getItem(key) || 'null');
    if (kept && X.questions[kept.q] && who[kept.a] && who[kept.b] && kept.a !== kept.b) state = { q: kept.q, a: kept.a, b: kept.b, said: kept.said || {}, text: String(kept.text || ''), sure: kept.sure === undefined ? '' : kept.sure };
  } catch (e) { /* a private window may refuse */ }
  function keep() { try { sessionStorage.setItem(key, JSON.stringify(state)); } catch (e) { /* the bench works without it */ } }

  // Two accounts always make the same pair, whichever side each one is on.
  function pair(a, b) { return ids.indexOf(a) < ids.indexOf(b) ? a + '-' + b : b + '-' + a; }
  function relation(q, name) {
    var n = 0;
    for (var i = 0; i < ids.length; i++) for (var j = i + 1; j < ids.length; j++, n++) if (ids[i] + '-' + ids[j] === name) return q.pairs[n];
  }
  function judged(q) { return state.said[q.id + ':' + pair(state.a, state.b)]; }
  function marked(p, on) {
    var t = say(p.text), k = say(p.key), at = t.indexOf(k);
    return on && at >= 0 ? esc(t.slice(0, at)) + '<mark>' + esc(k) + '</mark>' + esc(t.slice(at + k.length)) : esc(t);
  }

  function sheet(side, on) {
    var q = X.questions[state.q], id = state[side], other = state[side === 'a' ? 'b' : 'a'], p = q.passages[id], html;
    html = '<label class="cmp-choose"><span class="oa-sr">' + (side === 'a' ? tr('First account', 'Primer relato') : tr('Second account', 'Segundo relato')) + '</span><select data-side="' + side + '" id="cmp-pick-' + side + '">' +
      ids.map(function (i) { return '<option value="' + i + '"' + (i === id ? ' selected' : '') + (i === other ? ' disabled' : '') + '>' + esc(say(who[i].name)) + '</option>'; }).join('') + '</select></label><p class="cmp-who">' + esc(say(who[id].who)) + '</p>';
    if (!p) return html + '<p class="cmp-silent">' + esc(say(X.silent[q.id])) + '</p>';
    html += '<blockquote' + (say(p.text).length > 210 ? ' class="is-long"' : '') + '>' + marked(p, on) + '</blockquote>';
    if (spanish) html += '<details class="cmp-orig"><summary>Original en inglés (traducción nuestra)</summary><p lang="en">' + esc(p.text.en) + '</p></details>';
    return html + '<footer>' + (p.via ? '<p>' + esc(say(p.via)) + '</p>' : '') + '<p><a href="' + esc(X.sources[p.source].url) + '" target="_blank" rel="noopener">' + tr('Open the source', 'Abrir la fuente') + '</a> <span lang="en">' + esc(p.where) + '</span></p></footer>';
  }

  function asks() {
    $('cmp-asks').innerHTML = X.questions.map(function (q, i) {
      var n = Object.keys(state.said).filter(function (k) { return k.split(':')[0] === q.id; }).length;
      return '<button type="button" data-q="' + i + '" aria-pressed="' + (i === state.q) + '">' + esc(say(q.ask)) + (n ? '<small>' + (n === 1 ? tr('1 pair judged', '1 par juzgado') : n + tr(' pairs judged', ' pares juzgados')) + '</small>' : '') + '</button>';
    }).join('');
    $('cmp-n').textContent = tr('Question ' + (state.q + 1) + ' of ', 'Pregunta ' + (state.q + 1) + ' de ') + X.questions.length; $('cmp-now').textContent = say(X.questions[state.q].ask);
    $('cmp-ask').innerHTML = X.questions.map(function (q, i) { return '<option value="' + i + '"' + (i === state.q ? ' selected' : '') + '>' + esc(say(q.ask)) + '</option>'; }).join('');
  }

  function result(q, mine) {
    var name = pair(state.a, state.b), ours = relation(q, name), note = q.notes[name], next = state.q + 1 < X.questions.length;
    return '<p class="cmp-ours">' + (mine === ours ? tr('We read it the same way: ', 'Lo leemos igual: ') : tr('You said: ', 'Dijiste: ') + '<b>' + RELATION[mine].toLowerCase() + '</b>. ' + tr('We read it as: ', 'Nosotros lo leemos así: ')) + '<b>' + RELATION[ours].toLowerCase() + '</b>.' +
      (mine === ours ? '' : ' ' + tr('Look again at the marked words and decide whether we are right.', 'Vuelve a mirar las palabras marcadas y decide si tenemos razón.')) + (note ? ' ' + esc(say(note)) : '') + '</p>' +
      '<div class="cmp-stand"><h3>' + tr('Where all five stand', 'Qué dice cada uno') + '</h3><ul>' + ids.map(function (i) {
        var p = q.passages[i], here = i === state.a || i === state.b;
        return '<li' + (here ? ' class="is-here"' : '') + '><button type="button" data-see="' + i + '"' + (here ? ' disabled' : '') + '><b>' + esc(say(who[i].name)) + '</b><span>' + (p ? esc(say(p.says)) : tr('Does not say', 'No lo dice')) + '</span></button></li>';
      }).join('') + '</ul><p class="cmp-small">' + tr('Choose another account to bring it to the bench.', 'Elige otro relato para traerlo a la mesa.') + '</p></div>' +
      '<div class="cmp-read"><h3>' + tr('What the comparison shows', 'Lo que muestra la comparación') + '</h3><p>' + esc(say(q.shows)) + '</p><p class="cmp-why">' + esc(say(q.why)) + '</p>' +
      (q.claim ? '<p><a href="../events/' + X.record + '.html#rated-' + q.claim + '">' + tr('How this archive rates the claim', 'Cómo califica este archivo la afirmación') + '</a></p>' : '') + '</div>' +
      '<p class="cmp-go"><button type="button" class="btn primary" id="cmp-next">' + (next ? tr('Next question', 'Pregunta siguiente') : tr('Write your finding', 'Escribe tu conclusión')) + '</button></p>';
  }

  function draw() {
    var q = X.questions[state.q], mine = judged(q);
    asks();
    ['a', 'b'].forEach(function (s) { $('cmp-' + s).innerHTML = sheet(s, !!mine); });
    $('cmp-table').dataset.rel = mine ? relation(q, pair(state.a, state.b)) : '';
    $('cmp-seam').textContent = mine ? SEAM[relation(q, pair(state.a, state.b))] : '';
    $('cmp-judge').innerHTML = '<h3 id="cmp-judge-h">' + esc(say(q.ask)) + ' <span>' + tr('How do these two compare?', '¿Cómo se comparan estos dos?') + '</span></h3><div role="group" aria-labelledby="cmp-judge-h">' + 'apcs'.split('').map(function (r) {
      return '<button type="button" data-rel="' + r + '" aria-pressed="' + (mine === r) + '">' + RELATION[r] + '</button>';
    }).join('') + '</div>';
    $('cmp-said').innerHTML = mine ? result(q, mine) : '';
    finding();
  }

  function rows() {
    var out = [];
    X.questions.forEach(function (q) {
      Object.keys(state.said).forEach(function (k) {
        var at = k.split(':'); if (at[0] !== q.id) return;
        var two = at[1].split('-'); if (who[two[0]] && who[two[1]]) out.push({ q: q, a: two[0], b: two[1], mine: state.said[k], ours: relation(q, at[1]) });
      });
    });
    return out;
  }
  function finding() {
    var list = rows(), box = $('cmp-find');
    $('findings').hidden = !list.length; if (!list.length) return;
    if (!$('cmp-text')) {
      box.innerHTML = '<div><p>' + tr('What do you think happened, and what would you still need to see?', '¿Qué crees que ocurrió y qué te faltaría ver todavía?') + '</p><label class="oa-sr" for="cmp-text">' + tr('Your finding', 'Tu conclusión') + '</label><textarea id="cmp-text" rows="7"></textarea>' +
        '<div class="cmp-sure" role="group" aria-label="' + tr('How sure are you?', '¿Qué seguridad tienes?') + '">' + SURE.map(function (t, i) { return '<button type="button" data-sure="' + i + '">' + t + '</button>'; }).join('') + '</div>' +
        '<p class="cmp-go"><button type="button" class="btn primary" id="cmp-copy">' + tr('Copy it with its sources', 'Copiarla con sus fuentes') + '</button> <button type="button" class="btn secondary" id="cmp-again">' + tr('Clear everything', 'Borrar todo') + '</button></p><p class="cmp-small" id="cmp-note" role="status"></p></div><div><h3>' + tr('What you judged', 'Lo que juzgaste') + '</h3><ul id="cmp-rows"></ul></div>';
      $('cmp-text').value = state.text;
      $('cmp-note').textContent = tr('This stays on the page until you close it. It is not saved or sent.', 'Esto permanece en la página hasta que la cierras. No se guarda ni se envía.');
    }
    all('.cmp-sure button').forEach(function (b) { b.setAttribute('aria-pressed', String(state.sure) === b.dataset.sure ? 'true' : 'false'); });
    $('cmp-rows').innerHTML = list.map(function (r) {
      return '<li><b>' + esc(say(r.q.ask)) + '</b><span>' + esc(say(who[r.a].name)) + tr(' and ', ' y ') + esc(say(who[r.b].name)) + ': ' + RELATION[r.mine].toLowerCase() + (r.mine === r.ours ? '' : ' (' + tr('we read: ', 'nosotros leemos: ') + RELATION[r.ours].toLowerCase() + ')') + '</span></li>';
    }).join('');
  }
  function written() {
    var used = {}, out = [say(X.title), ''];
    if (state.text.trim()) out.push(state.text.trim() + (state.sure === '' ? '' : ' (' + SURE[state.sure].toLowerCase() + ')'), '');
    rows().forEach(function (r) {
      out.push(say(r.q.ask), say(who[r.a].name) + tr(' and ', ' y ') + say(who[r.b].name) + ': ' + RELATION[r.mine].toLowerCase());
      [r.a, r.b].forEach(function (i) { var p = r.q.passages[i]; if (p) { used[p.source] = 1; out.push('  ' + say(who[i].name) + ': ' + (spanish ? '«' + p.text.es + '»' : '“' + p.text.en + '”') + ' (' + p.where + ')'); } });
      out.push('');
    });
    out.push(tr('Sources', 'Fuentes'));
    Object.keys(used).forEach(function (s) { out.push(X.sources[s].title + ', ' + X.sources[s].publisher + '. ' + X.sources[s].url); });
    return out.join('\n');
  }

  function toBench() { $('bench').scrollIntoView({ block: 'start' }); }
  function ask(i) { state.q = i; keep(); draw(); }
  $('bench').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.q) { ask(+b.dataset.q); $('cmp-asks').children[state.q].focus(); }
    else if (b.dataset.rel) { state.said[X.questions[state.q].id + ':' + pair(state.a, state.b)] = b.dataset.rel; keep(); draw(); $('cmp-judge').querySelector('[data-rel="' + b.dataset.rel + '"]').focus({ preventScroll: true }); }
    else if (b.dataset.see) { state.b = b.dataset.see; keep(); draw(); $('cmp-table').scrollIntoView({ block: 'center' }); $('cmp-pick-b').focus({ preventScroll: true }); }
    else if (b.id === 'cmp-next') {
      if (state.q + 1 < X.questions.length) { ask(state.q + 1); toBench(); $('bench-h').focus({ preventScroll: true }); }
      else { $('findings').scrollIntoView({ block: 'start' }); $('cmp-text').focus({ preventScroll: true }); }
    }
  });
  $('bench').addEventListener('change', function (e) {
    var s = e.target; if (s.id === 'cmp-ask') { ask(+s.value); return; }
    if (s.dataset.side) { state[s.dataset.side] = s.value; keep(); draw(); $('cmp-pick-' + s.dataset.side).focus({ preventScroll: true }); }
  });
  $('findings').addEventListener('input', function (e) { if (e.target.id === 'cmp-text') { state.text = e.target.value; keep(); } });
  $('findings').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.sure) { state.sure = +b.dataset.sure; keep(); finding(); }
    else if (b.id === 'cmp-copy') {
      var ok = function () { $('cmp-note').textContent = tr('Copied, with every passage you compared and its source.', 'Copiado, con cada pasaje que comparaste y su fuente.'); };
      var no = function () { $('cmp-note').textContent = tr('This browser did not allow copying.', 'Este navegador no permitió copiar.'); };
      if (navigator.clipboard) navigator.clipboard.writeText(written()).then(ok, no); else no();
    } else if (b.id === 'cmp-again') {
      state = { q: 0, a: ids[0], b: ids[2] || ids[1], said: {}, text: '', sure: '' }; $('cmp-find').innerHTML = ''; keep(); draw(); toBench(); $('bench-h').focus({ preventScroll: true });
    }
  });
  $('bench-h').tabIndex = -1; $('bench').hidden = false; draw();
})();
