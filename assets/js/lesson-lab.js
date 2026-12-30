/* Lesson activities: which activity goes with which stop, and the "put in order" and "pick one" widgets.
   Everything is built from the archive's own records (dates, quotations, source tiers), so an activity can
   never say something the event page does not. The globe activity lives in app.js, next to the globe. */
(function () {
  'use strict';
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function yearOf(s) { var m = String(s || '').match(/-?\d{3,4}/); return m ? parseInt(m[0], 10) : null; }
  function stepYear(s) { var d = s.event.date || {}; var y = yearOf(d.start); return y != null ? y : yearOf(d.display); }

  // Same shuffle every time for the same lesson, so a reload does not move the answers.
  function shuffle(list, seed) {
    var h = 2166136261, out = list.slice();
    for (var i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
    for (var k = out.length - 1; k > 0; k--) {
      h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
      var j = h % (k + 1), t = out[k]; out[k] = out[j]; out[j] = t;
    }
    return out;
  }
  function km(a, b) {
    var r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
    var x = Math.pow(Math.sin(dLat / 2), 2) + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.pow(Math.sin(dLng / 2), 2);
    return 12742 * Math.asin(Math.min(1, Math.sqrt(x)));
  }
  function distanceText(d) {
    var round = function (n) { return n < 100 ? Math.round(n) : n < 1000 ? Math.round(n / 10) * 10 : Math.round(n / 100) * 100; };
    return round(d * 0.621371).toLocaleString('en-US') + ' miles (' + round(d).toLocaleString('en-US') + ' km)';
  }

  /* Decide each stop's activities.
     open:  what comes before the reading ("find" on the globe, "guess" the answer, or nothing)
     after: what comes under the reading ("quiz", "source" or nothing)
     check: null, or the first stop covered by a checkpoint placed after this stop */
  function plan(steps) {
    var lastFind = -9, lastCheck = 0, n = steps.length, out = [];
    steps.forEach(function (s, k) {
      var open = null, far = k === 0 || km(steps[k - 1].event.location, s.event.location) >= 800;
      if (far && k - lastFind >= 3) { open = 'find'; lastFind = k; }
      else if (s.q && (k === 0 || out[k - 1].open !== 'guess')) open = 'guess';
      var after = s.q && open !== 'guess' ? 'quiz' : sourceRound(s) ? 'source' : null;
      var chapterEnds = s.chapter ? !steps[k + 1] || steps[k + 1].chapter !== s.chapter : (k + 1) % 5 === 0;
      var check = null;
      if (k === n - 1) check = 0;                                   // the last one covers the whole lesson
      else if (chapterEnds && k + 1 - lastCheck >= 3 && n - 1 - k >= 2) { check = lastCheck; lastCheck = k + 1; }
      out.push({ open: open, after: after, check: check });
    });
    return out;
  }

  // Up to `max` stops that began in different years, spread across the range.
  function orderRound(steps, from, to, max, seed) {
    var pick = function (a) {
      var seen = {}, list = [];
      steps.slice(a, to + 1).forEach(function (s) {
        var y = stepYear(s);
        if (y == null || seen[y] || seen[s.event.id]) return;
        seen[y] = seen[s.event.id] = 1; list.push({ id: s.event.id, title: s.event.title, year: y, date: s.event.date.display });
      });
      return list;
    };
    var pool = pick(from);
    while (pool.length < 3 && from > 0) pool = pick(--from);
    if (pool.length < 3) return null;
    pool.sort(function (a, b) { return a.year - b.year; });
    if (pool.length > max) {
      var all = pool; pool = [];
      for (var i = 0; i < max; i++) pool.push(all[Math.round(i * (all.length - 1) / (max - 1))]);
    }
    var mixed = shuffle(pool, seed), tries = 0;
    while (tries++ < 8 && mixed.every(function (x, i) { return x === pool[i]; })) mixed = shuffle(pool, seed + tries);
    return { answer: pool.map(function (x) { return x.id; }), items: mixed };
  }

  function speakerName(q) { return String(q.speaker || '').split(/,| \(/)[0].replace(/^President /, '').trim(); }
  function surname(n) { return n.split(' ').pop().toLowerCase(); }
  function quotesOf(s) {
    var said = ((s.event.sections || {}).what_those_responsible_said) || [];
    return said.filter(function (q) { return q.quote && q.speaker; });
  }
  function sourceOf(e, id) { return (e.sources || []).find(function (x) { return x.id === id; }); }
  // "Who said it?" Real quotations from the stops just read. The other choices are speakers from the same
  // lesson, nearest in time, so the answer is not given away by the era. `skip` holds event ids already asked.
  function quoteRounds(steps, from, to, max, seed, skip) {
    var voices = [], rounds = [];
    steps.forEach(function (s) {
      quotesOf(s).forEach(function (q) {
        var n = speakerName(q); if (!n || voices.some(function (v) { return surname(v.name) === surname(n); })) return;
        voices.push({ name: n, year: yearOf(q.date) || stepYear(s) || 0 });
      });
    });
    if (voices.length < 3) return [];
    steps.slice(from, to + 1).forEach(function (s) {
      if (skip && skip.indexOf(s.event.id) !== -1) return;
      var q = quotesOf(s).find(function (x) {
        return x.quote.length >= 25 && x.quote.length <= 260 && x.quote.toLowerCase().indexOf(surname(speakerName(x))) === -1;
      });
      if (!q || rounds.some(function (r) { return surname(r.name) === surname(speakerName(q)); })) return;
      var name = speakerName(q), year = yearOf(q.date) || stepYear(s) || 0;
      var near = voices.filter(function (v) { return surname(v.name) !== surname(name); })
        .sort(function (a, b) { return Math.abs(a.year - year) - Math.abs(b.year - year); }).slice(0, 3);
      var others = shuffle(near, seed + s.event.id).slice(0, 2).map(function (v) { return v.name; });
      var options = shuffle([name].concat(others), s.event.id + seed);
      rounds.push({ name: name, quote: q.quote, options: options, answer: options.indexOf(name), speaker: q.speaker, date: q.date || '',
        event: s.event, source: sourceOf(s.event, q.source_id) });
    });
    return shuffle(rounds, seed).slice(0, max);
  }

  // "Which one is the primary record?" One tier-1 source against two that are studies or reference works.
  // Titles that read like records themselves are left out of the wrong answers, so the question stays fair.
  var LOOKS_PRIMARY = /report|act\b|treaty|testimon|hearing|letter|order|transcript|memo|record|judg|resolution|statement|diary|cable|telegram|document|archive|speech|address|court|v\.|case|decision|files?\b|law\b|commission|convention|charter|indictment|verdict|press release|speaks|interview|tapes?\b|recording|classified account/i;
  function sourceRound(s) {
    var list = (s.event.sources || []).filter(function (x) { return x.title && x.url && x.title.length < 150; });
    var right = list.find(function (x) { return x.tier === 1 && !/news|times|post/i.test(x.publisher || ''); });
    var wrong = list.filter(function (x) { return x !== right && x.tier > 1 && right && x.title !== right.title && !LOOKS_PRIMARY.test(x.title); }).slice(0, 2);
    if (!right || wrong.length < 2) return null;
    var options = shuffle([right].concat(wrong), s.event.id);
    return { options: options, answer: options.indexOf(right), right: right };
  }

  /* ---------- Widgets ---------- */
  // Multiple choice. saved = index already chosen, or null.
  function mountChoice(root, o, saved, onDone) {
    var done = saved != null;
    root.innerHTML = '<div class="quiz"><h4>' + esc(o.heading) + '</h4><p>' + esc(o.prompt) + '</p>' +
      (o.quote ? '<blockquote class="lab-quote">' + esc(o.quote) + '</blockquote>' : '') + '<div class="opts">' +
      o.options.map(function (x, k) {
        var cls = done ? (k === o.answer ? 'right' : k === saved ? 'wrong' : '') : '';
        return '<button type="button" data-pick="' + k + '" class="' + cls + '"' + (done ? ' disabled' : '') + '>' + x + '</button>';
      }).join('') + '</div>' +
      (done ? '<p class="feedback" role="status"><b>' + (saved === o.answer ? 'Correct.' : 'Not quite.') + '</b> ' + o.explain + '</p>' : '') + '</div>';
    if (done) return;
    Array.prototype.forEach.call(root.querySelectorAll('[data-pick]'), function (b) {
      b.addEventListener('click', function () {
        var k = parseInt(b.getAttribute('data-pick'), 10);
        mountChoice(root, o, k, onDone); onDone(k);
        var fb = root.querySelector('.feedback'); if (fb) fb.scrollIntoView({ block: 'nearest' });
      });
    });
  }

  // Put events in order: drag the rows, or use the arrow buttons (which also work from the keyboard).
  function mountOrder(root, round, saved, onDone) {
    var byId = {}, tries = 0;
    round.items.forEach(function (x) { byId[x.id] = x; });
    var solved = !!saved, order = solved ? round.answer.slice() : round.items.map(function (x) { return x.id; }), marks = null, note = '';
    if (solved) note = saved.right ? 'In order. Each one is shown with its date.' : 'Here is the order, with dates.';
    function finish(right) { solved = true; order = round.answer.slice(); marks = null; note = right ? 'In order. Each one is shown with its date.' : 'Here is the order, with dates.'; onDone({ right: right, tries: tries }); }
    function move(id, to) {
      var from = order.indexOf(id); if (to < 0 || to >= order.length || to === from) return false;
      order.splice(from, 1); order.splice(to, 0, id); marks = null; note = ''; return true;
    }
    function draw(focusId, dir) {
      root.innerHTML = '<div class="quiz lab-order-box"><h4>Put them in order</h4><p>Which began first? Drag the rows, or use the arrows. Earliest goes on top.</p><ol class="lab-order">' +
        order.map(function (id, k) {
          var x = byId[id], cls = solved ? 'right' : marks ? (marks[k] ? 'right' : 'wrong') : '';
          return '<li data-id="' + esc(id) + '" class="' + cls + '">' + (solved ? '' : '<span class="lab-grip" aria-hidden="true">⠿</span>') +
            '<span class="lab-item">' + esc(x.title) + (solved ? '<small>' + esc(x.date) + '</small>' : '') + '</span>' +
            (solved ? '' : '<span class="lab-arrows"><button type="button" data-move="-1" aria-label="Move earlier: ' + esc(x.title) + '"' + (k ? '' : ' disabled') + '>&#9650;</button>' +
              '<button type="button" data-move="1" aria-label="Move later: ' + esc(x.title) + '"' + (k < order.length - 1 ? '' : ' disabled') + '>&#9660;</button></span>') + '</li>';
        }).join('') + '</ol>' + (solved ? '' : '<p class="lab-row"><button type="button" class="primary" data-check>Check the order</button>' +
          (tries > 1 ? ' <button type="button" class="link" data-reveal>Show the order</button>' : '') + '</p>') +
        '<p class="feedback" role="status">' + esc(note) + '</p></div>';
      if (focusId) {
        var li = Array.prototype.find.call(root.querySelectorAll('li'), function (x) { return x.getAttribute('data-id') === focusId; });
        var b = li && (li.querySelector('[data-move="' + dir + '"]:not([disabled])') || li.querySelector('[data-move]:not([disabled])')); if (b) b.focus({ preventScroll: true });
      }
    }
    draw();
    root.onclick = function (ev) {
      if (solved) return;
      var m = ev.target.closest('[data-move]');
      if (m) { var id = m.closest('li').getAttribute('data-id'), d = parseInt(m.getAttribute('data-move'), 10); if (move(id, order.indexOf(id) + d)) draw(id, d); return; }
      if (ev.target.closest('[data-reveal]')) { finish(false); draw(); return; }
      if (!ev.target.closest('[data-check]')) return;
      tries++;
      marks = order.map(function (x, k) { return x === round.answer[k]; });
      var ok = marks.filter(Boolean).length;
      if (ok === order.length) finish(true); else note = ok + ' of ' + order.length + ' are in the right place. Move the others and check again.';
      draw();
    };
    // Pointer events cover mouse, pen and touch. The grip has touch-action:none so the panel still scrolls elsewhere.
    root.onpointerdown = function (ev) {
      var grip = ev.target.closest('.lab-grip'); if (!grip || solved) return;
      ev.preventDefault();
      var id = grip.closest('li').getAttribute('data-id');
      grip.closest('li').classList.add('dragging');
      var onMove = function (e2) {
        var li = Array.prototype.find.call(root.querySelectorAll('li'), function (x) { var r = x.getBoundingClientRect(); return e2.clientY >= r.top && e2.clientY <= r.bottom; });
        if (!li || li.getAttribute('data-id') === id) return;
        if (move(id, order.indexOf(li.getAttribute('data-id')))) {
          draw(); Array.prototype.forEach.call(root.querySelectorAll('li'), function (x) { x.classList.toggle('dragging', x.getAttribute('data-id') === id); });
        }
      };
      var up = function () {
        document.removeEventListener('pointermove', onMove); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up);
        Array.prototype.forEach.call(root.querySelectorAll('li'), function (x) { x.classList.remove('dragging'); });
      };
      document.addEventListener('pointermove', onMove); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
    };
  }

  globalThis.OALessonLab = { plan: plan, orderRound: orderRound, quoteRounds: quoteRounds, sourceRound: sourceRound, quotesOf: quotesOf, sourceOf: sourceOf,
    mountChoice: mountChoice, mountOrder: mountOrder, km: km, distanceText: distanceText, stepYear: stepYear };
})();
