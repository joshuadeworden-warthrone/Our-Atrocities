// The front page of the museum: its language, where a visitor left off, and finding a scene by time, region or theme. The page is complete without this script.
import { store } from './store.js';
const R = window.OAResearch, tr = R.tr, all = q => [...document.querySelectorAll(q)], choice = document.getElementById('mu-lang');
if (R.lang() === 'es') { document.documentElement.lang = 'es'; all('[data-es]').forEach(e => { e.textContent = e.dataset.es; }); }
choice.value = R.lang(); choice.addEventListener('change', () => { if (R.write(R.keys.lang, choice.value)) location.reload(); });

for (const film of all('[data-film]')) {  // kept in this browser only
  const was = store.get(film.dataset.film), scene = was.mark && document.querySelector(`#mu-cards a[href$="${CSS.escape(film.dataset.film)}.html#scene=${CSS.escape(was.mark.scene)}"] b`); if (!scene) continue;
  const go = film.querySelector('[data-continue]'); go.href += `#scene=${encodeURIComponent(was.mark.scene)}&at=${(+was.mark.at || 0).toFixed(2)}`; go.textContent = tr('Continue: ', 'Continuar: ') + scene.textContent; go.hidden = false;
  go.classList.add('primary'); film.querySelector('[data-enter]').classList.remove('primary');
}

const by = all('[data-by]'), cards = all('#mu-cards > li'), url = new URLSearchParams(location.search);
function sift() {
  let n = 0; for (const c of cards) { c.hidden = !by.every(s => !s.value || c.dataset[s.dataset.by] === s.value); n += !c.hidden; }
  document.getElementById('mu-count').textContent = n + ' ' + (n === 1 ? tr('scene', 'escena') : tr('scenes', 'escenas')); document.getElementById('mu-none').hidden = n > 0;
}
for (const s of by) { const v = url.get(s.dataset.by); if ([...s.options].some(o => o.value === v)) s.value = v; s.addEventListener('change', () => { sift(); const q = new URLSearchParams(by.filter(x => x.value).map(x => [x.dataset.by, x.value])).toString(); history.replaceState(null, '', location.pathname + (q ? '?' + q : '')); }); }
sift(); document.body.dataset.ready = 'yes';
