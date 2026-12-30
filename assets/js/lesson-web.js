/* The web a student builds at the end of a lesson. Data: data/lesson-web-links.json, built and checked by scripts/build_web.py. */
(function () {
  'use strict';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var wait, short = function (name) { return name.split(/: | \(/)[0]; };
  function load() { return wait || (wait = fetch('data/lesson-web-links.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(function (e) { wait = null; throw e; })); }
  function build(root, web, saved, onChange) {
    var K = window.OAWebKinds, n = web.points.length, found = (saved && saved.found || []).filter(function (i) { return web.links[i]; }), shown = !!(saved && saved.shown), first = null, tries = 0, note = '', last = null;
    var at = web.points.map(function (p, i) { var a = -Math.PI / 2 + i * 2 * Math.PI / n; return [50 + Math.cos(a) * 36, 45 + Math.sin(a) * 37]; });
    function item(i) { var l = web.links[i], out = /^https?:/.test(l.ev[0].u); return '<li' + (i === last ? ' class="is-new"' : '') + '><b>' + esc(short(web.points[l.a].name)) + ' and ' + esc(short(web.points[l.b].name)) + '</b><p>' + esc(l.says) + '</p>' + (l.ev[0].q === l.says ? '' : '<blockquote class="lab-quote">' + esc(l.ev[0].q) + '</blockquote>') + '<a href="' + esc(l.ev[0].u) + '" target="_blank" rel="noopener">' + (out ? 'Open the source' : 'Read the record') + '</a></li>'; }
    function draw(focus) {
      var all = found.length === web.links.length, list = shown ? web.links.map(function (l, i) { return i; }) : found;
      root.innerHTML = '<div class="quiz lab-web"><h4>Build the web</h4><p>' + (all ? 'You found every link.' : shown ? 'Here are all the links.' : 'Which of these are linked? Pick one, then pick another.') + ' <b>' + found.length + ' of ' + web.links.length + ' found</b></p><div class="lab-web-stage"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
        list.map(function (i) { var l = web.links[i], a = at[l.a], b = at[l.b]; return '<path pathLength="1" class="' + (i === last ? 'is-new ' : '') + (found.indexOf(i) < 0 ? 'is-told' : '') + '" d="M' + a[0] + ' ' + a[1] + 'Q' + ((a[0] + b[0]) / 2 * .8 + 10) + ' ' + ((a[1] + b[1]) / 2 * .8 + 9) + ' ' + b[0] + ' ' + b[1] + '"/>'; }).join('') + '</svg>' +
        web.points.map(function (p, i) { return '<button type="button" data-lab-point="' + i + '" aria-pressed="' + (first === i) + '" style="left:' + at[i][0].toFixed(1) + '%;top:' + at[i][1].toFixed(1) + '%;--k:' + K.colours[p.kind] + '"><i>' + K.glyph(p.kind) + '</i><b>' + esc(short(p.name)) + '</b></button>'; }).join('') + '</div><p class="feedback" role="status">' + esc(note) + '</p>' +
        (list.length ? '<ul class="lab-web-list">' + list.slice().reverse().map(item).join('') + '</ul>' : '') + (all || shown || tries < 3 ? '' : '<p><button type="button" class="link" data-lab-show>Show the links</button></p>') + '</div>';
      if (focus != null) root.querySelector('[data-lab-point="' + focus + '"]').focus({ preventScroll: true });
    }
    root.addEventListener('click', function (e) {
      if (e.target.closest('[data-lab-show]')) { shown = true; note = ''; last = null; onChange({ found: found, shown: true }); draw(); return; }
      var b = e.target.closest('[data-lab-point]'); if (!b) return; var i = +b.dataset.labPoint; last = null;
      if (first === null) { first = i; note = short(web.points[i].name) + '. Now pick what it links to.'; draw(i); return; }
      if (first === i) { first = null; note = ''; draw(i); return; }
      var hit = web.links.findIndex(function (l) { return (l.a === first && l.b === i) || (l.a === i && l.b === first); }), names = short(web.points[first].name) + ' and ' + short(web.points[i].name); first = null;
      if (hit < 0) { tries++; note = 'This web has no direct documented link between ' + names + '.'; }
      else if (found.indexOf(hit) !== -1) note = 'You already found that one.';
      else { found = found.concat(hit); last = hit; note = 'Linked. The evidence is below.'; onChange({ found: found, shown: shown }); }
      draw(i);
    });
    draw();
  }
  window.OALessonWeb = { mount: function (root, lesson, saved, onChange) { load().then(function (d) { if (d[lesson] && root.isConnected) build(root, d[lesson], saved, onChange); }).catch(function (e) { console.warn('Lesson web unavailable', e); }); } };
})();
