/* The landing page of the Historical Web: pointing at a thread lights it and shows the sentence and source behind it.
   The page itself is written by scripts/build_web_front.py, so everything on it is a plain link without this file. */
(function () {
  'use strict';
  function board(root, says) {
    if (!root || !says) return;
    var threads = [].slice.call(root.querySelectorAll('svg a[data-says]')), nodes = [].slice.call(root.querySelectorAll('[data-node]')), lit = null;
    function show(a) {
      if (a === lit) return;
      lit = a; var ends = a.dataset.ends.split(' '), box = a.closest('.wf-side') || root;
      threads.forEach(function (t) { t.classList.toggle('is-lit', t === a); });
      nodes.forEach(function (n) { n.classList.toggle('is-lit', box.contains(n) && ends.indexOf(n.dataset.node) !== -1); });
      var b = says.querySelector('b'), link = says.querySelector('a');
      b.firstChild.nodeValue = a.dataset.a + ' '; b.lastChild.nodeValue = a.dataset.b;
      says.querySelector(':scope > span').textContent = a.dataset.says;
      link.textContent = a.dataset.by; link.href = a.getAttribute('href');
    }
    threads.forEach(function (a) { a.addEventListener('pointerenter', function () { show(a); }); });
    nodes.forEach(function (n) {
      var box = n.closest('.wf-side') || root, own = threads.filter(function (a) { return box.contains(a) && a.dataset.ends.split(' ').indexOf(n.dataset.node) !== -1; });
      ['pointerenter', 'focusin'].forEach(function (what) { n.addEventListener(what, function () { if (own.length && own.indexOf(lit) === -1) show(own[0]); }); });
    });
    var first = threads.filter(function (a) { return a.classList.contains('is-lit'); })[0];
    if (first) show(first);
  }
  board(document.querySelector('.wf-wall'), document.querySelector('.wf-said'));
  board(document.querySelector('.wf-line'), document.querySelector('.wf-line-said'));
})();
