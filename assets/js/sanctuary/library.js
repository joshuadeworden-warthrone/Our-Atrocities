// The Sanctuary's library, below the door: seven tabs over the entries that scripts/build_sanctuary.py wrote into the page.
// Without this file the page is one long list and every address still works. With it one tab shows at a time, an entry opens when asked,
// and an address such as #about-candle opens its tab and its entry. Nothing here searches: the search of this site is Theia.
import { t } from './words.js';

export function library() {
  const lib = document.querySelector('#library'); if (!lib) return;
  const list = lib.querySelector('.s-tabs'), tabs = [...list.querySelectorAll('a')], ids = tabs.map(a => a.hash.slice(1)), panels = ids.map(id => document.getElementById(id));
  const make = (tag, props, ...inside) => { const e = Object.assign(document.createElement(tag), props); e.append(...inside); return e; };
  list.setAttribute('role', 'tablist'); list.setAttribute('aria-label', t('Parts of the library'));
  tabs.forEach((a, i) => { a.setAttribute('role', 'tab'); a.id = 'tab-' + ids[i]; a.setAttribute('aria-controls', ids[i]); panels[i].setAttribute('role', 'tabpanel'); panels[i].setAttribute('aria-labelledby', a.id); });
  document.documentElement.classList.add('s-tabbed');

  /* ---------- Entries that open ---------- */
  const open = (a, yes) => { a.classList.toggle('is-shut', !yes); const b = a.querySelector('.s-open'); b.setAttribute('aria-expanded', yes); b.textContent = t(yes ? 'Close' : 'Read all'); };
  for (const a of panels.flatMap(p => [...p.querySelectorAll(':scope > article')])) {
    const head = a.querySelector('header'), n = a.querySelectorAll(':scope > footer > ol > li').length, text = a.querySelector(':scope > div'); text.id = a.id + '-text';
    const b = make('button', { type: 'button', className: 's-open' }); b.setAttribute('aria-controls', text.id); b.setAttribute('aria-describedby', a.id + '-name'); head.querySelector('h3').id = a.id + '-name';
    b.addEventListener('click', () => open(a, a.classList.contains('is-shut')));
    a.append(make('p', { className: 's-opens' }, b, n ? make('span', { className: 's-n' }, `${n} ${t(n === 1 ? 'source' : 'sources')}`) : ''));
    if (a.querySelector('.s-en')) head.append(make('p', { className: 's-en-note' }, t('Parts of this entry are only in English.')));  // ui.js marks what it could not put into Spanish
    // Its own address, to copy, and a way to tell us what is wrong with it.
    const id = a.id, link = make('a', { className: 'l-link', href: '#' + id }, t('Link to this entry')), fix = make('a', { href: `report.html?page=${encodeURIComponent('sanctuary.html#' + id)}&title=${encodeURIComponent(head.querySelector('h3').textContent)}` }, t('Review or correct it'));
    a.querySelector(':scope > footer').append(make('p', { className: 's-own' }, link, ' ', fix));
    open(a, false);
  }

  /* ---------- Filters. They only choose among the entries of one tab. ---------- */
  const choose = new Map();
  for (const p of panels) {
    const bar = p.querySelector('.s-filter'), items = [...p.querySelectorAll(':scope > article, :scope > .s-source-list > li')], picks = [...bar.querySelectorAll('button[data-group]')], count = bar.querySelector('.l-count'), all = bar.querySelector('.s-all');
    const pick = g => { let n = 0; for (const x of items) { x.hidden = !!g && !x.dataset.group.split(' ').includes(g); n += !x.hidden; } for (const b of picks) b.setAttribute('aria-pressed', b.dataset.group === g); count.textContent = g ? `${n} ${t('of')} ${items.length}` : ''; };
    for (const b of picks) { if (b.dataset.group && !items.some(x => x.dataset.group.split(' ').includes(b.dataset.group))) b.hidden = true; b.addEventListener('click', () => pick(b.dataset.group)); }
    const mine = items.filter(x => x.localName === 'article'); all.hidden = !mine.length;
    all.addEventListener('click', () => { const yes = all.getAttribute('aria-pressed') !== 'true'; for (const a of mine) open(a, yes); all.setAttribute('aria-pressed', yes); all.textContent = t(yes ? 'Close every entry' : 'Open every entry'); });
    bar.hidden = false; choose.set(p, pick);
  }

  /* ---------- Tabs and addresses ---------- */
  const show = id => panels.forEach((p, i) => { const on = ids[i] === id; p.hidden = !on; tabs[i].setAttribute('aria-selected', on); tabs[i].tabIndex = on ? 0 : -1; });
  const keep = hash => history.replaceState(history.state, '', hash);  // the address changes, and Back still leaves the page
  // #days opens a tab. #about-candle opens the tab of that entry and the entry. #candle-1 does the same and goes to that source.
  // After the browser's own jump. On arrival it jumps once more when the page has loaded, so this waits for that, unless the visitor has begun to move the page.
  const settled = f => { if (document.readyState === 'complete') return setTimeout(f); const moves = ['wheel', 'touchmove', 'keydown']; let moved = false; const own = () => { moved = true; }; moves.forEach(k => addEventListener(k, own, { once: true, passive: true })); addEventListener('load', () => setTimeout(() => { moves.forEach(k => removeEventListener(k, own)); if (!moved) f(); }), { once: true }); };
  const go = hash => {
    const id = hash.slice(1); if (!/^[\w-]+$/.test(id)) return false;
    if (ids.includes(id)) { show(id); settled(() => lib.scrollIntoView()); return true; }  // so that the tabs stay in view
    const e = document.getElementById(id), p = e?.closest('[role=tabpanel]'); if (!p) return false;
    const a = e.closest('article'), row = a || e.closest('li'); show(p.id); if (row?.hidden) choose.get(p)(''); if (a) open(a, true);
    settled(() => e.scrollIntoView()); return true;
  };
  tabs.forEach((a, i) => {
    a.addEventListener('click', e => { e.preventDefault(); show(ids[i]); keep(a.hash); });
    a.addEventListener('keydown', e => { const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key]; if (to === undefined) return; e.preventDefault(); const next = (to + tabs.length) % tabs.length; show(ids[next]); keep(tabs[next].hash); tabs[next].focus(); });
  });
  addEventListener('hashchange', () => go(location.hash));
  // A link to an entry that is already in the address changes nothing in the address, so it is followed here.
  document.querySelector('#main').addEventListener('click', e => {
    const a = e.target.closest('a[href*="#"]'); if (!a || a.target || a.pathname !== location.pathname || e.defaultPrevented) return;
    if (a.classList.contains('l-link')) {  // an entry's own address: put it in the address bar and copy it
      e.preventDefault(); keep(a.hash); const said = t('Link to this entry'), say = x => { a.textContent = t(x); setTimeout(() => { a.textContent = said; }, 2400); };
      (navigator.clipboard ? navigator.clipboard.writeText(a.href) : Promise.reject()).then(() => say('Link copied'), () => say('The address above is its link'));
    } else if (a.hash === location.hash) go(a.hash);
  });
  if (!go(location.hash)) show(ids[0]);
}
