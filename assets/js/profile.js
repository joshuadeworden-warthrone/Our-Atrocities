/* A person's profile (people/<id>.html) and the wall of names (people/names.html). The words are already in the page, written by scripts/build_people.py.
   This adds the content note, the way back, the menu that follows the reader, and Spanish headings. It loads in the head, before anything is drawn. */
(function () {
  'use strict';
  var root = document.documentElement, READ = 'oa-notes-read'; root.classList.add('js');
  var id = decodeURIComponent(location.pathname.split('/').pop().replace(/\.html$/, ''));
  function get() { try { return JSON.parse(sessionStorage.getItem(READ)) || []; } catch (e) { return []; } }
  // These addresses opened the Atlas until December 2026. The old ending is dropped so everyone shares one address.
  if (/[?&]view=text\b/.test(location.search)) try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) {}
  // Saved map addresses still open the map, except the one for this same person.
  if (/^#(.*&)?(event|person|lesson|section|q|from)=/.test(location.hash)) {
    if (location.hash.indexOf('person=' + id) === -1) location.replace('atlas.html' + location.hash);
    else try { history.replaceState(null, '', location.pathname); } catch (e) {}
  }
  window.OAProfileNote = function () { if (get().indexOf(id) !== -1) document.getElementById('profile').classList.add('is-read'); };

  document.addEventListener('DOMContentLoaded', function () {
    var spanish; try { spanish = JSON.parse(localStorage.getItem('oa-research-language')) === 'es'; } catch (e) {}
    if (spanish) { root.lang = 'es'; document.querySelectorAll('[data-es]').forEach(function (el) { el.textContent = el.dataset.es; }); }
    var story = document.getElementById('profile'); if (!story) return;

    var back = document.getElementById('pf-back'), from = document.referrer;
    if (from.indexOf(document.baseURI + 'people/index.html?') === 0) back.href = from;
    if (from.indexOf(document.baseURI + 'people/names.html') === 0) { back.href = 'people/names.html'; back.lastElementChild.textContent = spanish ? 'Muro de nombres' : 'Wall of names'; }

    var ack = document.getElementById('ack');
    if (ack) ack.addEventListener('click', function () {
      story.classList.add('is-read'); try { sessionStorage.setItem(READ, JSON.stringify(get().concat(id))); } catch (e) {}
      var to = location.hash && document.getElementById(location.hash.slice(1));
      if (to) to.scrollIntoView(); else { var text = story.querySelector('.pf-text'); text.tabIndex = -1; text.focus({ preventScroll: true }); }
    });
    // A source number goes to its source. The browser's own jump is kept, so Back returns to the sentence.
    story.addEventListener('click', function (ev) {
      var a = ev.target.closest('a.ref'); if (!a) return;
      var li = document.getElementById(a.hash.slice(1)); if (li) setTimeout(function () { li.focus({ preventScroll: true }); }, 0);
    });
    var lines = [].map.call(story.querySelectorAll('.pf-menu a'), function (a) { return [a, document.getElementById(a.hash.slice(1))]; }), due = false;
    function mark() { due = false; var now = lines[0]; lines.forEach(function (x) { if (x[1].getBoundingClientRect().top <= 160) now = x; }); lines.forEach(function (x) { if (x === now) x[0].setAttribute('aria-current', 'location'); else x[0].removeAttribute('aria-current'); }); }
    addEventListener('scroll', function () { if (!due) { due = true; requestAnimationFrame(mark); } }, { passive: true }); mark();
  });
})();
