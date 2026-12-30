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

const by = all('[data-by]'), cards = all('#mu-cards > li'), more = document.getElementById('mu-more'), url = new URLSearchParams(location.search);
const FIRST = 4, film = c => c.querySelector('a').pathname, few = new Set(cards.filter((c, i) => i - cards.findIndex(x => film(x) === film(c)) < FIRST));  // the first scenes of every film; the rest on request
let whole = few.size === cards.length;
function sift() {
  const short = !whole && by.every(s => !s.value);
  let n = 0; for (const c of cards) { const fits = by.every(s => !s.value || c.dataset[s.dataset.by] === s.value); n += fits; c.hidden = !fits || short && !few.has(c); }
  document.getElementById('mu-more-row').hidden = !short;
  document.getElementById('mu-count').textContent = n + ' ' + (n === 1 ? tr('scene', 'escena') : tr('scenes', 'escenas')); document.getElementById('mu-none').hidden = n > 0;
}
for (const s of by) { const v = url.get(s.dataset.by); if ([...s.options].some(o => o.value === v)) s.value = v; s.addEventListener('change', () => { sift(); const q = new URLSearchParams(by.filter(x => x.value).map(x => [x.dataset.by, x.value])).toString(); history.replaceState(null, '', location.pathname + (q ? '?' + q : '')); }); }
more.addEventListener('click', () => { whole = true; sift(); cards.find(c => !few.has(c)).querySelector('a').focus(); });
sift(); document.body.dataset.ready = 'yes';
