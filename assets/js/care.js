/* Sensitive content, for visitors who asked for it in the Control Center: graphic pictures stay blurred until they are opened, and the hardest
   pages say what they tell of before they are read. The short script in the menu (LOOK in scripts/build_control_center.py) fetches this file only
   then. What counts as graphic or hardest: data/sensitive.json. A caption, a credit, a fact or a source is never covered for good. */
(function () {
  'use strict';
  var H = document.documentElement, me = document.currentScript, base = new URL('../../', me.src).href, version = new URL(me.src).search, es = H.lang === 'es', READ = 'oa-hard-read';
  try { es = es || JSON.parse(localStorage.getItem('oa-research-language')) === 'es'; } catch (e) { /* English */ }
  var tr = function (a, b) { return es ? b : a; }, has = function (c) { return H.classList.contains(c); };
  var KINDS = {
    sexual: ['sexual violence', 'violencia sexual'], children: ['the killing of children', 'el asesinato de niños'], torture: ['torture or mutilation', 'tortura o mutilación'],
    murder: ['murder', 'asesinato']
  };
  function names(kinds) { var l = kinds.filter(function (k) { return k !== 'picture'; }).map(function (k) { return tr(KINDS[k][0], KINDS[k][1]); }); return l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + tr(' and ', ' y ') + l[l.length - 1]; }
  // "It tells of torture and murder. It shows graphic pictures."
  function tells(kinds) { var n = names(kinds), pic = kinds.indexOf('picture') >= 0; return (n ? tr('It tells of ', 'Trata de ') + n + '. ' : '') + (pic ? tr('It shows graphic pictures.', 'Muestra imágenes gráficas.') : ''); }
  function done() { var x; try { x = JSON.parse(sessionStorage.getItem(READ)); } catch (e) { x = null; } return Array.isArray(x) ? x : []; }

  function start(list) {
    var pictures = {}; list.pictures.forEach(function (p) { pictures[p] = 1; }); list.copies.forEach(function (p) { pictures['cards/' + p] = 1; });
    function graphic(img) {
      var m = /\/assets\/(cards\/)?(?:photos\/)?([^/?#]+?)(?:-small|-tiny)?\.webp/.exec(img.currentSrc || img.src); return !!m && pictures[(m[1] || '') + m[2]] === 1;
    }
    // The way to open a picture stands with its caption. Inside a link or a button the picture only stays blurred: the page it leads to has the button.
    function offer(img) {
      if (img.dataset.care || img.closest('a,button,[role=button]')) return;
      img.dataset.care = 'offered'; var fig = img.closest('figure') || img.parentElement, cap = fig.querySelector('figcaption'), b = document.createElement('button');
      b.type = 'button'; b.className = 'care-show'; b.textContent = tr('Graphic picture. Show it', 'Imagen gráfica. Mostrarla'); b.setAttribute('aria-pressed', 'false');
      function turn() { var on = img.classList.toggle('care-seen'); b.setAttribute('aria-pressed', String(on)); b.textContent = on ? tr('Blur this picture again', 'Difuminar de nuevo la imagen') : tr('Graphic picture. Show it', 'Imagen gráfica. Mostrarla'); }
      b.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); turn(); });
      img.addEventListener('click', function (ev) { if (has('oa-blur') && !img.classList.contains('care-seen')) { ev.preventDefault(); ev.stopPropagation(); turn(); } });
      if (cap) cap.prepend(b); else img.after(b);
    }
    function look(box) {
      var all = box.tagName === 'IMG' ? [box] : box.querySelectorAll ? box.querySelectorAll('img') : [];
      for (var i = 0; i < all.length; i++) { var hard = graphic(all[i]); all[i].classList.toggle('care-hard', hard); if (hard) offer(all[i]); }
      if (!has('oa-warn')) return;
      // On the Atlas a record opens in a panel, whose own note comes first. It says more about the hardest ones.
      var story = document.querySelector('.story[data-story]:not(.record)'), note = story && story.querySelector('.warning'), kinds = story && list.pages['events/' + story.dataset.story];
      if (note && kinds && !note.querySelector('.care-kinds')) { var p = document.createElement('p'); p.className = 'care-kinds'; p.textContent = tells(kinds); note.insertBefore(p, note.querySelector('#ack')); }
    }
    look(document); H.classList.add('oa-care-ready');
    new MutationObserver(function (changes) {
      changes.forEach(function (c) { if (c.type === 'attributes') { if (c.target.tagName === 'IMG') look(c.target); } else c.addedNodes.forEach(function (n) { if (n.nodeType === 1) look(n); }); });
    }).observe(document.body || H, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
    if (has('oa-warn')) warn(list);
  }

  function warn(list) {
    var at = location.href.split(/[?#]/)[0]; if (at.indexOf(base) !== 0) return;
    var page = at.slice(base.length).replace(/\.html$/, ''), kinds = list.pages[page]; if (!kinds || done().indexOf(page) >= 0) return;
    var box = document.createElement('dialog'), title = document.querySelector('main h1') || document.querySelector('h1'); box.className = 'care-note'; box.setAttribute('aria-labelledby', 'care-h'); if (es) box.lang = 'es';
    box.innerHTML = '<h2 id="care-h" tabindex="-1"></h2><p></p><p></p><div><button type="button" value="read"></button><button type="button" value="back"></button></div>';
    var p = box.querySelectorAll('p'), b = box.querySelectorAll('button');
    box.firstChild.textContent = tr('Before you read', 'Antes de leer') + (title ? ': ' + title.textContent.trim() : '');
    p[0].textContent = tr('This is one of the hardest pages here. ', 'Esta es una de las páginas más duras del sitio. ') + tells(kinds);
    p[1].textContent = has('oa-blur') && kinds.indexOf('picture') >= 0 ? tr('They stay blurred until you open them.', 'Quedan difuminadas hasta que las abras.') : tr('You asked for this warning in the Control Center, under Customize.', 'Pediste este aviso en el Centro de control, en Personalizar.');
    b[0].textContent = tr('Read it', 'Leerla'); b[1].textContent = tr('Go back', 'Volver');
    function leave() { if (document.referrer.indexOf(base) === 0 && history.length > 1) history.back(); else location.href = base + 'index.html'; }
    b[0].addEventListener('click', function () {
      try { sessionStorage.setItem(READ, JSON.stringify(done().concat(page).slice(-200))); } catch (e) { /* asked again next time */ }
      box.close(); box.remove(); var ack = document.getElementById('ack'), h = title; if (ack) ack.click(); // The page's own note asks the same, so it is answered too.
      if (!ack && h) { if (!h.hasAttribute('tabindex')) h.tabIndex = -1; h.focus({ preventScroll: true }); }
    });
    b[1].addEventListener('click', leave); box.addEventListener('cancel', function (ev) { ev.preventDefault(); leave(); });
    document.body.append(box); box.showModal(); box.firstChild.focus();
  }

  fetch(base + 'data/care.json' + version).then(function (r) { if (!r.ok) throw r; return r.json(); }).then(function (list) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { start(list); }); else start(list);
  }).catch(function () { H.classList.add('oa-care-failed'); }); // Without the list nothing can be told apart: control-center.css then keeps every photo blurred and opens the page.
})();
