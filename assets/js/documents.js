/* The Historical Document Reader. Pages are written whole by scripts/build_documents.py and can be read without this file.
   Here: the language, zooming into the scan, the light that joins a line of text to its place on the paper, reading it yourself, and the visitor's own notes.
   Own notes are ordinary workspace notes (oa-research-notes) under document:<id>#<page>,<x>,<y>, so the workspace backup already carries them. Nothing is sent. */
(function () {
  'use strict';
  var R = window.OAResearch, spanish = R.lang() === 'es', $ = function (id) { return document.getElementById(id); };
  var all = function (sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); };
  var tr = function (en, es) { return spanish ? es : en; }, esc = R.esc;

  if (spanish) {
    document.documentElement.lang = 'es';
    all('main [data-es]').forEach(function (el) { el.textContent = el.dataset.es; });
    all('main [data-es-label]').forEach(function (el) { el.setAttribute('aria-label', el.dataset.esLabel); if (el.title) el.title = el.dataset.esLabel; });
    all('main [data-es-alt]').forEach(function (el) { el.alt = el.dataset.esAlt; });
  }

  var main = document.querySelector('main[data-doc]');
  if (!main) return;
  var doc = main.dataset.doc, stage = $('rd-stage'), hint = $('rd-hint'), sheets = all('.rd-sheet'), lines = all('.rd-line');
  var at = 0, k = 1, x = 0, y = 0, most = 6, fit = { w: 1, h: 1 }, room = { w: 1, h: 1 }, lit = null, tab = 'read', placing = false;
  var boxOf = function (el) { return el.dataset.box.split(' ').map(Number); };
  function say(text) { hint.textContent = text || ''; }

  /* The scan. A sheet is laid out to fit the stage whole; k, x and y then move it. */
  function measure() {
    var s = sheets[at], w = Number(s.style.getPropertyValue('--w')), h = Number(s.style.getPropertyValue('--h'));
    room = { w: stage.clientWidth, h: stage.clientHeight };
    var f = Math.min((room.w - 16) / w, (room.h - 16) / h);
    fit = { w: w * f, h: h * f }; most = Math.max(4, 1.6 * w / fit.w);
    s.style.width = fit.w + 'px'; s.style.height = fit.h + 'px';
  }
  function draw() {
    k = Math.min(most, Math.max(1, k));
    var hold = function (v, size, space) { return size <= space ? (space - size) / 2 : Math.min(24, Math.max(space - size - 24, v)); };
    x = hold(x, fit.w * k, room.w); y = hold(y, fit.h * k, room.h);
    var s = sheets[at], img = s.querySelector('img');
    s.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + k.toFixed(4) + ')';
    s.style.setProperty('--inv', 1 / k);
    stage.classList.toggle('is-close', k > 1.01);
    all('[data-do=out],[data-do=fit]').forEach(function (b) { b.disabled = k <= 1.01; });
    document.querySelector('[data-do=in]').disabled = k >= most - .01;
    // The large scan is fetched only once someone looks closer than the small one can show.
    if (img.dataset.large && fit.w * k * (window.devicePixelRatio || 1) > 1000) {
      var big = new Image(), src = img.dataset.large; img.removeAttribute('data-large');
      big.onload = function () { img.src = src; }; big.onerror = function () { img.dataset.large = src; }; big.src = src;
    }
  }
  function glide(on) { stage.classList.toggle('is-gliding', on); }
  function zoom(times, px, py) {
    if (px === undefined) { px = room.w / 2; py = room.h / 2; }
    var next = Math.min(most, Math.max(1, k * times)), r = next / k;
    x = px - (px - x) * r; y = py - (py - y) * r; k = next; draw();
  }
  function show(i) {
    if (i === at && sheets[i].classList.contains('is-on')) return;
    at = i; k = 1; x = y = 0;
    sheets.forEach(function (s, n) { s.classList.toggle('is-on', n === i); s.querySelector('img').loading = n === i ? 'eager' : 'lazy'; });
    all('[data-go]').forEach(function (b) { b.setAttribute('aria-pressed', Number(b.dataset.go) === i ? 'true' : 'false'); });
    glide(false); measure(); draw(); marks();
  }
  function closeOn(b) {
    k = Math.min((tab === 'read' || tab === 'try' ? .94 : .84) * room.w / (b[2] / 100 * fit.w), .7 * room.h / (b[3] / 100 * fit.h), most, 5); k = Math.max(1, k);
    x = room.w / 2 - (b[0] + b[2] / 2) / 100 * fit.w * k; y = room.h / 2 - (b[1] + b[3] / 2) / 100 * fit.h * k;
    glide(true); draw();
  }

  /* The reading light: one place on the paper stays bright and the rest dims. */
  function light(page, b, els) {
    all('.is-lit').forEach(function (el) { el.classList.remove('is-lit'); el.removeAttribute('aria-current'); });
    if (!b) { lit = null; all('.rd-lamp').forEach(function (l) { l.classList.remove('is-on'); }); tellLit(); return; }
    show(page);
    var s = sheets[page], lamp = s.querySelector('.rd-lamp'), up = Math.min(.5, b[3] * .12);
    all('.rd-lamp').forEach(function (l) { l.classList.toggle('is-on', l === lamp); });
    lamp.style.left = (b[0] - .6) + '%'; lamp.style.top = (b[1] - up) + '%'; lamp.style.width = (b[2] + 1.2) + '%'; lamp.style.height = (b[3] + 2 * up) + '%';
    (els || []).forEach(function (el) { el.classList.add('is-lit'); el.setAttribute('aria-current', 'true'); });
    lit = { page: page, box: b }; closeOn(b); tellLit();
    // The light may be below the fold while the heading is still on view: bring the scan up.
    var r = stage.getBoundingClientRect(), low = r.top + room.h * .7 - innerHeight; if (low > 0) scrollBy({ top: r.top - (parseFloat(main.style.getPropertyValue('--under')) || 0), behavior: calm() });
  }
  function around(els) {
    var bs = els.map(boxOf), l = Math.min.apply(0, bs.map(function (b) { return b[0]; })), t = Math.min.apply(0, bs.map(function (b) { return b[1]; }));
    return [l, t, Math.max.apply(0, bs.map(function (b) { return b[0] + b[2]; })) - l, Math.max.apply(0, bs.map(function (b) { return b[1] + b[3]; })) - t];
  }
  function calm() { return matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'; }
  function reveal(el) {
    var r = el.getBoundingClientRect(), s = document.querySelector('.rd-scan').getBoundingClientRect(), top = s.right > r.left && s.left < r.right ? Math.max(0, s.bottom) : 90;
    if (r.top < top + 8 || r.bottom > innerHeight - 20) scrollBy({ top: r.top - top - (innerHeight - top) * .3, behavior: calm() });
  }
  function lineAt(page, px, py) {
    var best = null, near = 1.2;
    lines.forEach(function (l) {
      if (Number(l.dataset.page) !== page) return;
      var b = boxOf(l), dx = Math.max(b[0] - px, 0, px - b[0] - b[2]), dy = Math.max(b[1] - py, 0, py - b[1] - b[3]), mid = Math.abs(py - b[1] - b[3] / 2) / 100;
      if (dx < 3 && dy + mid < near) { near = dy + mid; best = l; }
    });
    return best;
  }

  /* Fingers, mouse, wheel and keys on the scan */
  var down = {}, moved = 0, span = 0;
  function where(e) { var r = stage.getBoundingClientRect(); return { x: e.clientX - r.left - stage.clientLeft, y: e.clientY - r.top - stage.clientTop }; }
  function pair() { var p = Object.keys(down).map(function (i) { return down[i]; }); return { d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y), x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2 }; }
  stage.addEventListener('pointerdown', function (e) {
    if (e.button || e.target.closest('.rd-mark')) return;
    if (!Object.keys(down).length) moved = 0;
    down[e.pointerId] = where(e); glide(false);
    if (Object.keys(down).length === 2) { span = pair(); moved = 99; }
    try { stage.setPointerCapture(e.pointerId); } catch (x) { /* the finger is already up */ }
  });
  stage.addEventListener('pointermove', function (e) {
    var was = down[e.pointerId]; if (!was) return;
    var now = where(e), n = Object.keys(down).length;
    down[e.pointerId] = now;
    if (n === 2) { var p = pair(); x += p.x - span.x; y += p.y - span.y; zoom(p.d / (span.d || 1), p.x, p.y); span = p; return; }
    if (n > 2) return;
    moved += Math.hypot(now.x - was.x, now.y - was.y);
    if (moved > 6 && k > 1.01) { x += now.x - was.x; y += now.y - was.y; draw(); }
  });
  stage.addEventListener('pointerup', function (e) {
    if (!down[e.pointerId]) return;
    delete down[e.pointerId];
    if (moved > 6 || Object.keys(down).length) return;
    var p = where(e), px = (p.x - x) / (fit.w * k) * 100, py = (p.y - y) / (fit.h * k) * 100;
    if (px < 0 || py < 0 || px > 100 || py > 100) { light(); return; }
    if (placing) { place(at, px, py); return; }
    var l = lineAt(at, px, py);
    if (!l) { light(); return; }
    if (tab === 'try') { tryLine(tries.indexOf(l)); return; }
    if (tab === 'closer') open('read');
    light(at, boxOf(l), [l]); if (tab === 'read') reveal(l);
  });
  stage.addEventListener('pointercancel', function (e) { delete down[e.pointerId]; });
  stage.addEventListener('wheel', function (e) {
    if (e.ctrlKey || e.metaKey) { e.preventDefault(); glide(false); var p = where(e); zoom(Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) / 120), p.x, p.y); return; }
    if (k <= 1.01) return;
    var bx = x, by = y; glide(false); x -= e.deltaX; y -= e.deltaY * (e.deltaMode ? 16 : 1); draw();
    if (Math.abs(x - bx) > .5 || Math.abs(y - by) > .5) e.preventDefault();  // at the edge of the paper the page scrolls on
  }, { passive: false });
  stage.addEventListener('keydown', function (e) {
    if (e.target !== stage || e.ctrlKey || e.metaKey || e.altKey) return;
    var step = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[e.key];
    glide(true);
    if (step && k > 1.01) { x += step[0]; y += step[1]; draw(); }
    else if (e.key === '+' || e.key === '=') zoom(1.4); else if (e.key === '-') zoom(1 / 1.4);
    else if (e.key === '0') { k = 1; draw(); } else if (e.key === 'Escape') { placing = false; stage.classList.remove('is-placing'); say(''); light(); } else return;
    e.preventDefault();
  });

  /* Tabs */
  function open(name) {
    tab = name; placing = false; stage.classList.remove('is-placing'); say('');
    all('#rd-tabs [role=tab]').forEach(function (b) { var on = b.id === 'tab-' + name; b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; $(b.getAttribute('aria-controls')).hidden = !on; });
    marks();
    if (name === 'try' && !tryNow) tryLine(0, true);
    if (name === 'mine') mine();
  }
  $('rd-tabs').addEventListener('click', function (e) { var b = e.target.closest('[role=tab]'); if (!b) return; light(); open(b.id.slice(4)); if (tab === 'try') tryLine(tries.indexOf(tryNow), true); });
  $('rd-tabs').addEventListener('keydown', function (e) {
    var t = all('[role=tab]', this), i = t.indexOf(document.activeElement), to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: t.length - 1 }[e.key];
    if (to === undefined || i < 0) return;
    e.preventDefault(); to = t[(to + t.length) % t.length]; to.focus(); to.click();
  });

  /* Marks on the paper: our questions, or the visitor's notes */
  function marks() {
    all('.rd-mark').forEach(function (m) { m.remove(); });
    var add = function (page, px, py, text, act, own) {
      if (page !== at) return;
      var m = document.createElement('button'); m.type = 'button'; m.tabIndex = -1; m.className = 'rd-mark' + (own ? ' is-own' : ''); m.style.left = px + '%'; m.style.top = py + '%'; m.textContent = text;
      m.setAttribute('aria-label', (own ? tr('Your note ', 'Su nota ') : tr('Question ', 'Pregunta ')) + text); m.addEventListener('click', act); sheets[at].appendChild(m);
    };
    if (tab === 'closer') all('.rd-ask').forEach(function (b, n) { var o = boxOf(b); add(Number(b.dataset.page), Math.max(2.5, o[0] - 1.5), o[1] + o[3] / 2, String(n + 1), function () { ask(b, true); reveal(b); }); });
    if (tab === 'mine') pins().forEach(function (p, n) { add(p.page, p.x, p.y, String(n + 1), function () { var t = all('#rd-mine textarea')[n]; if (t) { t.focus(); reveal(t); } }, true); });
  }

  /* Look closer: the question first, the answer when it is asked for */
  function ask(b, on) {
    all('.rd-ask').forEach(function (o) { var yes = o === b && on; o.setAttribute('aria-expanded', yes ? 'true' : 'false'); $(o.getAttribute('aria-controls')).hidden = !yes; });
    if (b && on) light(Number(b.dataset.page), boxOf(b), [b]); else light();
  }

  /* Read it yourself */
  var tries = lines.filter(function (l) { return !/^[-\s\d]*$/.test(l.textContent); }), tryNow = null, typed = {};
  var plain = function (w) { return w.toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[^a-z0-9]/g, ''); };
  function tryLine(n, quiet) {
    if (n < 0) return;
    tryNow = tries[n]; var kept = typed[n] || { text: '' }, ours = tryNow.textContent;
    $('rd-try').innerHTML = '<p class="rd-count">' + tr('Line ', 'Línea ') + (n + 1) + tr(' of ', ' de ') + tries.length + '</p><label class="rd-field"><span>' + tr('What does it say?', '¿Qué dice?') + '</span><textarea rows="2" lang="' + tryNow.lang + '" spellcheck="false" autocapitalize="off" autocomplete="off" id="rd-type"></textarea></label><p class="rd-go"><button type="button" class="btn primary" data-try="compare">' + tr('Compare with our reading', 'Comparar con nuestra lectura') + '</button></p><div id="rd-said" aria-live="polite"></div><p class="rd-go rd-step"><button type="button" class="btn secondary" data-try="' + (n - 1) + '"' + (n ? '' : ' disabled') + '>' + tr('Line before', 'Línea anterior') + '</button><button type="button" class="btn secondary" data-try="' + (n + 1) + '"' + (n < tries.length - 1 ? '' : ' disabled') + '>' + tr('Next line', 'Línea siguiente') + '</button></p>';
    var field = $('rd-type'); field.value = kept.text; field.addEventListener('input', function () { typed[n] = { text: this.value }; });
    if (kept.shown) compare(kept.text, ours);
    light(Number(tryNow.dataset.page), boxOf(tryNow), []); if (!quiet) field.focus({ preventScroll: true });
  }
  function compare(theirs, ours) {
    var a = ours.split(/\s+/), b = theirs.split(/\s+/).filter(Boolean), A = a.map(plain), B = b.map(plain), t = [], i, j, same = {};
    for (i = a.length; i >= 0; i--) { t[i] = []; for (j = b.length; j >= 0; j--) t[i][j] = i === a.length || j === b.length ? 0 : A[i] === B[j] ? 1 + t[i + 1][j + 1] : Math.max(t[i + 1][j], t[i][j + 1]); }
    for (i = j = 0; i < a.length && j < b.length;) { if (A[i] === B[j]) { same[i++] = 1; j++; } else if (t[i + 1][j] >= t[i][j + 1]) i++; else j++; }
    var off = a.filter(function (w, n) { return !same[n] && A[n]; }).length, extra = b.length > Object.keys(same).length;
    $('rd-said').innerHTML = '<p class="rd-ours" lang="' + tryNow.lang + '">' + a.map(function (w, n) { return b.length && !same[n] && A[n] ? '<mark>' + esc(w) + '</mark>' : esc(w); }).join(' ') + '</p><p>' +
      (!b.length ? tr('This is our reading. Can you follow it on the scan, letter by letter?', 'Esta es nuestra lectura. ¿Puede seguirla en la imagen, letra por letra?') : !off && !extra ? tr('You and we read this line the same way.', 'Usted y nosotros leemos igual esta línea.') : off ? tr('The marked words are where we read something else. Look at the scan again: which reading fits the ink?', 'Las palabras marcadas son las que leemos de otra manera. Mire otra vez la imagen: ¿qué lectura encaja con la tinta?') : tr('You read more words than we do here. Look at the scan again: are they on this line?', 'Usted lee aquí más palabras que nosotros. Mire otra vez la imagen: ¿están en esta línea?')) + '</p>';
  }

  /* The visitor's own notes */
  var draft = null, gone = null, stem = 'document:' + doc + '#';
  function pins() {
    var n = R.notes(), out = Object.keys(n).filter(function (i) { return i.indexOf(stem) === 0; }).map(function (i) { var p = i.slice(stem.length).split(',').map(Number); return { key: i, page: p[0] - 1, x: p[1], y: p[2], text: n[i] }; });
    if (draft && !n[draft.key]) out.push(draft);
    return out.filter(function (p) { return sheets[p.page] && p.x >= 0 && p.x <= 100 && p.y >= 0 && p.y <= 100; }).sort(function (a, b) { return a.page - b.page || a.y - b.y || a.x - b.x; });
  }
  function place(page, px, py) {
    placing = false; stage.classList.remove('is-placing'); say('');
    var key = stem + (page + 1) + ',' + px.toFixed(1) + ',' + py.toFixed(1);
    draft = { key: key, page: page, x: Number(px.toFixed(1)), y: Number(py.toFixed(1)), text: '' }; gone = null; mine();
    var t = document.querySelector('#rd-mine textarea[data-key="' + key + '"]'); if (t) { t.focus({ preventScroll: true }); reveal(t); }
  }
  function mine() {
    var list = pins();
    $('rd-mine').innerHTML = '<p class="rd-go"><button type="button" class="btn primary" data-pin="scan">' + tr('Choose a place on the scan', 'Elegir un lugar en la imagen') + '</button><button type="button" class="btn secondary" data-pin="lit" hidden>' + tr('Put it on the lit line', 'Ponerla en la línea iluminada') + '</button></p>' +
      (gone ? '<p class="rd-gone">' + tr('Note removed.', 'Nota eliminada.') + ' <button type="button" class="rd-link" data-pin="undo">' + tr('Put it back', 'Recuperarla') + '</button></p>' : '') +
      (list.length ? '<ol class="rd-pins">' + list.map(function (p, n) { return '<li><button type="button" class="rd-ask" data-pin="see" data-n="' + n + '"><i aria-hidden="true">' + (n + 1) + '</i>' + esc(all('[data-go]')[p.page].textContent) + '</button><textarea rows="3" data-key="' + esc(p.key) + '" aria-label="' + tr('Your note ', 'Su nota ') + (n + 1) + '" placeholder="' + tr('What do you notice here?', '¿Qué observa aquí?') + '">' + esc(p.text) + '</textarea><button type="button" class="rd-link" data-pin="drop" data-n="' + n + '">' + tr('Remove', 'Eliminar') + '</button></li>'; }).join('') + '</ol><p class="rd-small"><a href="../workspace.html">' + tr('See all your notes in the Research Workspace', 'Ver todas sus notas en el Espacio de investigación') + '</a></p>'
        : gone ? '' : '<p class="rd-empty">' + tr('No notes yet. A crossed-out word, a stamp or a name you want to look up is a good place to start.', 'Todavía no hay notas. Una palabra tachada, un sello o un nombre que quiera buscar es un buen comienzo.') + '</p>');
    marks(); tellLit();
  }
  function tellLit() { var b = document.querySelector('[data-pin=lit]'); if (b) b.hidden = !lit; }
  $('rd-mine').addEventListener('input', function (e) {
    var key = e.target.dataset.key; if (!key) return;
    say(R.setNote(key, e.target.value) ? tr('Saved in this browser.', 'Guardada en este navegador.') : tr('This browser would not save the note. Copy it before you leave.', 'Este navegador no guardó la nota. Cópiela antes de salir.'));
    if (!e.target.value) draft = pins().concat(draft || []).find(function (p) { return p.key === key; }) || Object.assign({ key: key, text: '' }, spot(key)); // an emptied note keeps its place until the page is left
  });
  function spot(key) { var p = key.slice(stem.length).split(',').map(Number); return { page: p[0] - 1, x: p[1], y: p[2] }; }
  function seePin(p) { light(p.page, [Math.max(0, p.x - 14), Math.max(0, p.y - 3), Math.min(28, 114 - p.x), 6], []); }

  main.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || b.classList.contains('rd-mark')) return;
    var d = b.dataset;
    if (b.classList.contains('rd-line')) { if (b.classList.contains('is-lit')) light(); else light(Number(d.page), boxOf(b), [b]); }
    else if (b.classList.contains('rd-means')) {
      if (b.classList.contains('is-lit')) { light(); return; }
      var its = lines.filter(function (l) { return l.dataset.page === d.page && Number(l.dataset.n) >= Number(d.from) && Number(l.dataset.n) <= Number(d.to); });
      light(Number(d.page), around(its), its.concat(b));
    }
    else if (d.box) ask(b, b.getAttribute('aria-expanded') !== 'true');
    else if (d.go) { light(); show(Number(d.go)); if (tab === 'read') { var h = document.querySelector('.rd-pagename[data-page="' + d.go + '"]'); if (h) reveal(h); } }
    else if (d.show) { all('[data-show]', b.parentNode).forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); }); document.querySelector('.rd-words').dataset.show = d.show; }
    else if (d.do) {
      glide(true);
      if (d.do === 'in') zoom(1.5); else if (d.do === 'out') zoom(1 / 1.5); else if (d.do === 'fit') { light(); k = 1; draw(); }
      else if (d.do === 'ink') b.setAttribute('aria-pressed', stage.classList.toggle('is-ink') ? 'true' : 'false');
    }
    else if (d.try === 'compare') { var n = tries.indexOf(tryNow); typed[n] = { text: $('rd-type').value, shown: true }; compare(typed[n].text, tryNow.textContent); }
    else if (d.try) tryLine(Number(d.try));
    else if (d.pin === 'scan') { placing = true; stage.classList.add('is-placing'); say(tr('Press the place on the scan where the note belongs.', 'Pulse el lugar de la imagen donde va la nota.')); }
    else if (d.pin === 'lit') place(lit.page, lit.box[0], lit.box[1] + lit.box[3] / 2);
    else if (d.pin === 'see') seePin(pins()[d.n]);
    else if (d.pin === 'drop') { gone = pins()[d.n]; if (draft && draft.key === gone.key) draft = null; R.setNote(gone.key, ''); if (!gone.text) gone = null; light(); mine(); var u = document.querySelector('[data-pin=undo]') || document.querySelector('[data-pin=scan]'); u.focus({ preventScroll: true }); }
    else if (d.pin === 'undo') { R.setNote(gone.key, gone.text); gone = null; mine(); document.querySelector('[data-pin=scan]').focus({ preventScroll: true }); }
    else if (b.id === 'rd-copy') navigator.clipboard.writeText($('rd-cite').textContent).then(function () { b.textContent = tr('Copied', 'Copiada'); setTimeout(function () { b.textContent = tr('Copy the citation', 'Copiar la cita'); }, 2500); }, function () { getSelection().selectAllChildren($('rd-cite')); });
  });

  /* The visitor's preferences, chosen in the Research Workspace (workspace-prefs.js): a light page for the words, and whether to remember that this document was opened. */
  function choices() { var x = R.read('oa-desk-prefs', {}); return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; }
  (function () {
    var side = document.querySelector('.rd-side'), b = document.createElement('button'), paint = function () { var on = choices().paper === true; side.classList.toggle('is-paper', on); b.setAttribute('aria-pressed', String(on)); };
    b.type = 'button'; b.className = 'rd-link rd-paper'; b.dataset.do = 'paper'; b.textContent = tr('Light page', 'Página clara'); side.prepend(b); paint();
    b.addEventListener('click', function (ev) { ev.stopPropagation(); var x = choices(); x.paper = x.paper !== true; if (!R.write('oa-desk-prefs', x)) say(tr('This browser could not save the change.', 'Este navegador no pudo guardar el cambio.')); paint(); });
    if (choices().recent !== false && !document.documentElement.classList.contains('oa-no-trace')) { var old = R.read('oa-recent-documents', []); R.write('oa-recent-documents', [{ id: doc, at: Date.now() }].concat((Array.isArray(old) ? old : []).filter(function (p) { return p && p.id !== doc; })).slice(0, 12)); }
  })();

  /* Begin */
  sheets.forEach(function (s) { var l = document.createElement('i'); l.className = 'rd-lamp'; l.setAttribute('aria-hidden', 'true'); s.appendChild(l); });
  main.classList.add('is-ready'); stage.tabIndex = 0; stage.setAttribute('role', 'group');
  stage.setAttribute('aria-label', tr('Scan of the document. Plus and minus zoom, the arrow keys move, 0 shows the whole page.', 'Imagen del documento. Más y menos acercan y alejan, las flechas mueven y 0 muestra la página entera.'));
  all('#rd-bar,#rd-tabs,.rd-show').forEach(function (el) { el.hidden = false; }); $('rd-copy').hidden = !navigator.clipboard;
  if (sheets.length < 2) document.querySelector('.rd-pager').hidden = true;
  all('#rd-tabs [role=tab]').forEach(function (b) { var p = $(b.getAttribute('aria-controls')); p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', b.id); });
  var bar = document.querySelector('.site-header'), under = function () { main.style.setProperty('--under', (bar && getComputedStyle(bar).position === 'sticky' ? bar.offsetHeight : 0) + 'px'); };
  under(); if (bar) new ResizeObserver(under).observe(bar);
  ask(null, false); show(0); open('read');
  var again; new ResizeObserver(function () { cancelAnimationFrame(again); again = requestAnimationFrame(function () { if (stage.clientWidth === room.w && stage.clientHeight === room.h) return; glide(false); measure(); if (lit) closeOn(lit.box); else draw(); }); }).observe(stage);
  // A note opened from the workspace: #my-<page>,<x>,<y>
  function arrive() { var m = /^#my-([\d.,]+)$/.exec(location.hash), p = m && pins().find(function (q) { return q.key === stem + m[1]; }); if (p) { open('mine'); seePin(p); } }
  arrive(); window.addEventListener('hashchange', arrive);
})();
