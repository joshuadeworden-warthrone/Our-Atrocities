// Research beside practice: what is known about a tradition, how it is known and what is argued about. It opens in the panel, or over a practice that is
// under way, which waits meanwhile. The words come from Belief & Power, made into assets/sanctuary/research/<id>.json by scripts/build_sanctuary.py.
import { t, EN } from './words.js';

export function research(ui) {
  const { el, btn, iconBtn, say, DATA, draw } = ui, got = {}, bad = new Set();
  const load = id => got[id] ??= fetch(`assets/sanctuary/research/${id}.json?v=${DATA.research[id]}`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => { got[id] = d; bad.delete(id); }).catch(() => { delete got[id]; bad.add(id); }).then(() => { draw(); if (sheet.open && at.id === id) fill(); });
  const cite = s => s.split(/(\s*\[s?\d+\])/).map(x => /^\s*\[s?\d+\]$/.test(x) ? el('sup', {}, x.replace(/[^\d]/g, ' ')) : x), kind = k => say(DATA.kinds[k][0], DATA.kinds[k][1]);
  const TIERS = { 1: 'Primary sources', 2: 'Scholarship and investigations', 3: 'Reference works and press' };
  function body(id) {
    const d = got[id]; if (bad.has(id)) return [el('p', { class: 's-warn' }, t('The research did not load. Check your connection and try again.')), btn(t('Try again'), () => { bad.delete(id); load(id); draw(); }, { class: 's-act' })];
    if (!d || d.then) { load(id); return [el('p', { class: 's-hint' }, t('Opening the research'))]; }
    const part = (p, i) => el('details', { class: 's-old', open: !i }, el('summary', {}, t(p.name)), el('div', { class: 's-prose' }, p.kind && el('p', { class: 's-kind' }, kind(p.kind)), p.text.map(x => el('p', { lang: EN() }, cite(x))), (p.items || []).map(([h, x, label]) => [el('h4', { lang: EN() }, h, label && el('span', { class: 's-proof' }, label)), el('p', { lang: EN() }, cite(x))]), p.links?.length ? el('ul', { lang: EN() }, p.links.map(([u, n]) => el('li', {}, el('a', { href: u, target: '_blank' }, n)))) : null));
    return [el('p', { class: 's-hint' }, t({ full: 'From our full page in Belief & Power, which is still under review.', done: 'From our full page in Belief & Power.', theme: 'From our collection in Belief & Power, which is still under review.', short: 'This is a short account. Our full page on this tradition is not written yet, so its history, its scholars and its disputes are missing here.' }[d.state])),
      ...d.parts.map(part),
      ...[1, 2, 3, 0].map(n => [n, d.sources.filter(s => s[4] === n)]).filter(([, l]) => l.length).map(([n, l]) => el('section', { class: 's-prose' }, el('h4', {}, t(TIERS[n] || 'Sources')), el('ol', { lang: EN() }, l.map(([i, a, b, u]) => el('li', { value: i }, el('a', { href: u, target: '_blank', rel: 'noopener' }, a), ', ' + b))))),
      el('p', { class: 's-prose' }, d.links.map(([u, n], i) => [i ? ', ' : '', el('a', { href: u, target: '_blank' }, n)])), labels()];
  }
  const labels = () => el('details', { class: 's-old' }, el('summary', {}, t('What our labels mean')), el('dl', { class: 's-labels' }, Object.values(DATA.kinds).map(k => [el('dt', {}, say(k[0], k[1])), el('dd', {}, say(k[2], k[3]))])));

  /* ---------- Over a practice ---------- */
  const sheet = document.querySelector('#s-research'); let at = {};
  function fill() { const y = sheet.scrollTop; sheet.replaceChildren(el('header', {}, el('h2', { tabindex: -1, id: 's-research-h' }, at.name), iconBtn('close', t('Back to the practice'), () => sheet.close())), el('p', { class: 's-hint' }, t('Your practice waits where you left it.')), ...at.lead, ...body(at.id), btn(t('Back to the practice'), () => sheet.close(), { class: 's-act' })); sheet.scrollTop = y; }
  function open(id, name, lead = []) { at = { id, name, lead }; fill(); if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; sheet.querySelector('h2').focus(); }
  sheet.addEventListener('click', e => { if (e.target === sheet) sheet.close(); });
  return { body, open };
}
