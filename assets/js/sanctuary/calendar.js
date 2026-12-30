// The calendar: the moon and the seasons, holy days of the traditions the visitor chose, days of remembrance, and their own reminders and pages.
// The sky is worked out by moon.js on the visitor's device and shown by their own clock. The other days come from assets/sanctuary/calendar.json, with how each date is found. ui.js lends it the panel.
import { reminder, EVERY, MOST_REMINDERS } from './state.js';
import { angle, next, season, moon } from './moon.js';
import { dayOf } from './flame.js';
import { t, lang, EN, local } from './words.js';

const FIRST = 2000, LAST = 2050, two = n => String(n).padStart(2, '0'); export const key = d => [d.getFullYear(), two(d.getMonth() + 1), two(d.getDate())].join('-'); const at = k => new Date(k + 'T12:00');
const PHASE = [[0, 'New moon'], [90, 'First quarter'], [180, 'Full moon'], [270, 'Last quarter']], SEASON = [['March equinox', 'Day and night are about equally long everywhere. Spring begins in the northern half of the world and autumn in the southern.'], ['June solstice', 'The longest day in the northern half of the world and the shortest in the southern.'], ['September equinox', 'Day and night are about equally long everywhere. Autumn begins in the northern half of the world and spring in the southern.'], ['December solstice', 'The shortest day in the northern half of the world and the longest in the southern.']];
const OFTEN = { once: 'Once', month: 'Every month', year: 'Every year', new: 'At every new moon', full: 'At every full moon' };

export const phases = (from, to) => PHASE.flatMap(([goal, name]) => { const out = []; for (let ms = next(from - 1, goal); ms < to; ms = next(ms + 864e5, goal)) out.push({ ms, goal, name }); return out; }).sort((a, b) => a.ms - b.ms);
export function falls(r, y, m) {  // The days of one month on which a reminder comes round, m from 0. A 31st comes on the last day of a shorter month.
  const from = +new Date(y, m, 1), to = +new Date(y, m + 1, 1), last = new Date(y, m + 1, 0).getDate(), [Y, M, D] = r.day.split('-').map(Number);
  const days = r.every === 'new' || r.every === 'full' ? phases(from, to).filter(p => p.goal === (r.every === 'new' ? 0 : 180)).map(p => key(new Date(p.ms))) : r.every === 'month' || (M === m + 1 && (r.every === 'year' || Y === y)) ? [`${y}-${two(m + 1)}-${two(Math.min(D, last))}`] : [];
  return days.filter(d => d >= r.day);
}
// The dates of someone the visitor remembers, in one month. The 29th of February comes on the 28th in a year without one.
export function marks(p, y, m) {
  const last = new Date(y, m + 1, 0).getDate(); return [['born', 'Born on this day'], ['died', 'Died on this day']].filter(([k]) => p[k].day && p[k].month === m + 1 && y >= p[k].year).map(([k, text]) => ({ day: `${y}-${two(m + 1)}-${two(Math.min(p[k].day, last))}`, small: p[k].year && p[k].year < y ? `${t(text)}, ${p[k].year}` : t(text), of: k }));
}
export function when(x, y, seasons = [0, 1, 2, 3].map(k => key(new Date(season(y, k))))) {  // The day of a year on which something from the list falls, or null when it has not been worked out
  if (x.on) return x.on.startsWith('season:') ? seasons[+x.on.slice(7)] : key(dayOf(x.on, new Date(y, 0, 1)));
  return x.dates.filter(d => d.startsWith(y + '-'));
}

export function calendar(ui) {
  const { el, btn, icon, iconBtn, DATA, app, state, save, toast, draw, learn, say, live } = ui, S = () => state(), T = DATA.practices.traditions, faith = id => T.find(x => x.id === id), nameOf = x => say(x.name, x.es);
  let D = null, wait = null, failed = false, view = 'month', shown = null, day = null, open = null, form = null;
  const load = () => { wait ??= fetch(DATA.calendar).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => { D = local(d); }).catch(() => { failed = true; wait = null; }).then(() => { if (ui.inside()) draw(); }); };
  const now = () => key(new Date()), month = () => shown ||= now().slice(0, 7), ym = () => { const [y, m] = month().split('-').map(Number); return [y, m - 1]; };
  const date = (k, how) => at(k).toLocaleDateString(lang, how), clock = ms => new Date(ms).toLocaleTimeString(lang, { hour: 'numeric', minute: '2-digit', timeZoneName: 'short' });
  const off = id => S().calendar.hide.includes(id), panel = () => app.querySelector('.s-panel');
  const go = (where, q = '.s-view') => { view = where; draw(); panel().scrollTop = 0; panel().querySelector(q)?.focus({ preventScroll: true }); };
  const cite = s => s.split(/(\[\d+\])/).map(x => /^\[\d+\]$/.test(x) ? el('sup', {}, x) : x), back = () => btn([icon('leave'), t('The calendar')], () => go('month', 'h2'), { class: 's-link s-back' }), head = text => el('h3', { class: 's-view', tabindex: -1 }, text);

  /* ---------- What happens in a month ---------- */
  function events(y, m) {
    const from = +new Date(y, m, 1), to = +new Date(y, m + 1, 1), pre = `${y}-${two(m + 1)}-`, out = [], put = (d, x) => { if (d?.startsWith(pre)) out.push({ day: d, ...x }); };
    if (!off('moon')) for (const p of phases(from, to)) put(key(new Date(p.ms)), { id: 'moon' + p.goal + p.ms, kind: 'sky', phase: p.goal, name: t(p.name), small: clock(p.ms) });
    if (!off('seasons')) SEASON.forEach(([name, text], k) => { const ms = season(y, k); put(key(new Date(ms)), { id: 'season' + k, kind: 'sky', name: t(name), small: clock(ms), text: t(text) }); });
    if (D) {
      const seasons = [0, 1, 2, 3].map(k => key(new Date(season(y, k)))), all = x => [when(x, y, seasons)].flat();
      for (const x of D.days) if (!off(x.for)) for (const d of all(x)) put(d, { id: x.id, kind: 'faith', x, name: nameOf(x), small: nameOf(faith(x.for)) });
      if (!off('remember')) for (const x of D.remember) for (const d of all(x)) put(d, { id: 'r' + x.on, kind: 'memory', x, name: nameOf(x), small: t('Remembrance') });
    }
    for (const r of S().reminders) for (const d of falls(r, y, m)) put(d, { id: r.id, kind: 'mine', r, name: r.title, small: t('Your reminder') });
    if (!off('people')) for (const p of S().people) for (const x of marks(p, y, m)) put(x.day, { id: x.of + p.id, kind: 'person', p, name: p.name, small: x.small });
    if (!off('pages')) for (const p of ui.pages()) put(p.when, { id: 'p' + p.id, kind: 'page', p, name: p.title, small: t('In your journal') });
    const order = ['sky', 'faith', 'memory', 'person', 'mine', 'page']; return out.sort((a, b) => a.day < b.day ? -1 : a.day > b.day ? 1 : order.indexOf(a.kind) - order.indexOf(b.kind) || a.name.localeCompare(b.name, lang));
  }
  function disc(a) {  // The moon as it is lit at that angle, seen from the northern half of the world
    const N = 'http://www.w3.org/2000/svg', s = document.createElementNS(N, 'svg'), put = (tag, o) => { const e = document.createElementNS(N, tag); for (const k in o) e.setAttribute(k, o[k]); s.append(e); }, b = a > 180 ? 360 - a : a, x = Math.abs(Math.cos(b * Math.PI / 180)) * 9;
    s.setAttribute('viewBox', '-10 -10 20 20'); s.setAttribute('class', 's-disc'); s.setAttribute('aria-hidden', 'true'); put('circle', { r: 9, class: 'is-dark' }); put('path', { d: `M0-9A9 9 0 0 1 0 9A${x.toFixed(2)} 9 0 0 ${b < 90 ? 0 : 1} 0-9Z`, class: 'is-lit', ...(a > 180 && { transform: 'scale(-1 1)' }) }); return s;
  }

  /* ---------- The month ---------- */
  function turn(by) { const [y, m] = ym(), d = new Date(y, m + by, 1); if (d.getFullYear() < FIRST || d.getFullYear() > LAST) return; shown = key(d).slice(0, 7); day = open = null; draw(); live(title()); }
  const title = () => date(month() + '-01', { month: 'long', year: 'numeric' });
  function pick(k, focus) { if (k < `${FIRST}-01-01` || k > `${LAST}-12-31`) return; shown = k.slice(0, 7); day = k; open = null; draw(); if (focus) panel().querySelector(`[data-day="${k}"]`)?.focus(); }
  function grid(all) {
    const [y, m] = ym(), first = lang === 'es' ? 1 : 0, lead = (new Date(y, m, 1).getDay() - first + 7) % 7, n = new Date(y, m + 1, 0).getDate(), today = now(), on = day || (today.startsWith(month()) ? today : month() + '-01'), rows = [];
    const cell = i => { const d = i - lead + 1; if (d < 1 || d > n) return el('td', {}); const k = `${month()}-${two(d)}`, list = all.filter(e => e.day === k), kinds = [...new Set(list.map(e => e.kind))].filter(x => x !== 'sky');
      return el('td', { role: 'gridcell', 'aria-selected': String(k === day) }, el('button', { type: 'button', 'data-day': k, tabindex: k === on ? 0 : -1, class: [k === today && 'is-today', k === day && 'is-on'].filter(Boolean).join(' '), 'aria-current': k === today && 'date', 'aria-label': [date(k, { weekday: 'long', month: 'long', day: 'numeric' }), ...list.map(e => e.name)].join(', '), onclick: () => k === day ? (day = open = null, draw()) : pick(k) }, el('span', {}, d), !off('moon') && disc(angle(+new Date(y, m, d, 12))), el('span', { class: 's-dots' }, kinds.map(x => el('i', { class: 'is-' + x })))));
    };
    for (let i = 0; i < lead + n; i += 7) rows.push(el('tr', {}, [0, 1, 2, 3, 4, 5, 6].map(j => cell(i + j))));
    const name = (j, weekday) => new Date(2023, 0, 1 + first + j).toLocaleDateString(lang, { weekday });
    return el('table', { class: 's-month', role: 'grid', 'aria-label': title(), onkeydown: e => {
      const k = e.target.dataset?.day, d = k && at(k), by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]; if (!d || e.ctrlKey || e.metaKey || e.altKey) return;
      if (by) d.setDate(d.getDate() + by); else if (e.key === 'Home') d.setDate(d.getDate() - (d.getDay() - first + 7) % 7); else if (e.key === 'End') d.setDate(d.getDate() + 6 - (d.getDay() - first + 7) % 7); else if (e.key === 'PageUp' || e.key === 'PageDown') { const was = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + (e.key === 'PageUp' ? -1 : 1)); d.setDate(Math.min(was, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); } else return;
      e.preventDefault(); pick(key(d), true);
    } }, el('thead', {}, el('tr', {}, [0, 1, 2, 3, 4, 5, 6].map(j => el('th', { scope: 'col', abbr: name(j, 'long') }, name(j, 'short').replace('.', '').slice(0, 3))))), el('tbody', {}, rows));
  }
  function found(e) {  // How the date is found, with every source of that tradition
    if (e.kind === 'sky') return learn({ name: 'Moon and sun', es: 'La luna y el sol', kind: 'astronomy', text: D.sky.text, heading: t('Astronomy and meaning'), here: D.sky.here, sources: D.sky.sources, links: [] });
    const F = D.faiths[e.x.for], f = faith(e.x.for); learn({ name: `${e.x.name}`, es: e.x.es, kind: 'contemporary', text: [e.x.text, F.how], heading: t('How far to trust it'), here: e.x.rule ? `${t('We worked these dates out in advance, for')} ${D.from}–${D.until}. ${t('No one from this community has checked them yet. Ask the people you would celebrate with.')}` : t('No one from this community has checked this list yet. Ask the people you would celebrate with.'), sources: F.sources, links: [[`sanctuary.html#about-days-${f.id}`, nameOf(f)]] });
  }
  function more(e) {
    const write = btn(t('Write about this day'), () => ui.write({ when: e.day, title: e.name }), { class: 's-link' }), x = e.x;
    if (e.kind === 'page') return [btn(t('Open the page'), () => e.p.open(), { class: 's-link' })];
    if (e.kind === 'person') return [el('div', { class: 's-row' }, btn(t('Open their page'), () => ui.people(e.p.id), { class: 's-link' }), write)];
    if (e.kind === 'mine') return [e.r.text && el('p', { class: 's-prose s-pre' }, e.r.text), el('p', { class: 's-hint' }, t(OFTEN[e.r.every])), el('div', { class: 's-row' }, btn(t('Edit'), () => edit(e.r), { class: 's-link' }), btn(t('Delete'), () => { const l = S().reminders, i = l.indexOf(e.r); if (i < 0) return; l.splice(i, 1); open = null; save(); draw(); toast(t('Reminder deleted'), () => { S().reminders.splice(i, 0, e.r); save(); draw(); }); }, { class: 's-link' }), write)];
    if (e.kind === 'memory') return [el('p', { class: 's-prose', lang: EN(x.text) }, x.text), el('div', { class: 's-row' }, x.event && el('a', { class: 's-link', href: `events/${x.event}.html`, target: '_blank' }, t('The full record, with every source')), el('a', { class: 's-link', href: x.source[2], target: '_blank', rel: 'noopener' }, `${t('Source')}: ${x.source[1]}`), write)];
    return [(x?.text || e.text) && el('p', { class: 's-prose', lang: x ? EN(x.text) : null }, x ? cite(x.text) : e.text), x?.eve && el('p', { class: 's-hint' }, `${t('It begins at sunset the evening before')}, ${date(key(new Date(+at(e.day) - 864e5)), { weekday: 'long', month: 'long', day: 'numeric' })}.`), el('div', { class: 's-row' }, D && btn(t('How the date is found, and sources'), () => found(e), { class: 's-link' }), write)];
  }
  function list(all) {
    const mine = day ? all.filter(e => e.day === day) : all, id = e => e.day + e.id;
    return el('section', { class: 's-events' }, el('div', { class: 's-row s-between' }, el('h3', {}, day ? date(day, { weekday: 'long', month: 'long', day: 'numeric' }) : t('In this month')), day && btn(t('The whole month'), () => { day = open = null; draw(); }, { class: 's-link' })),
      mine.length ? el('ul', { class: 's-things' }, mine.map(e => el('li', { class: open === id(e) ? 'is-on' : '' }, el('button', { type: 'button', class: 's-thing-name', 'aria-expanded': String(open === id(e)), onclick: () => { open = open === id(e) ? null : id(e); draw(); } }, el('i', { class: 's-mark is-' + e.kind }, e.phase != null && disc(e.phase)), el('b', {}, e.name), el('span', {}, [!day && date(e.day, { weekday: 'short', month: 'short', day: 'numeric' }), e.small].filter(Boolean).join(', '))), open === id(e) && el('div', { class: 's-controls' }, more(e))))) : el('p', { class: 's-hint' }, t(day ? 'Nothing in this calendar on this day. That does not mean that nobody keeps it.' : 'Nothing in this month with what you chose to show.')));
  }

  /* ---------- Reminders ---------- */
  function edit(r) { form = r ? { ...r, of: r } : { title: '', day: day || now(), every: 'once', text: '' }; go('remind'); }
  function keep(e) {
    e.preventDefault(); const l = S().reminders, made = reminder(form), i = l.indexOf(form.of); if (!made) return toast(t('A reminder needs a name and a day.')); if (i < 0 && l.length >= MOST_REMINDERS) return toast(t('You can keep 100 reminders. Delete one first.'));
    i < 0 ? l.push(made) : l.splice(i, 1, made); save(); const [y, m] = made.day.split('-').map(Number); if (y >= FIRST && y <= LAST) { shown = made.day.slice(0, 7); day = falls(made, y, m - 1)[0] || null; } open = null; form = null; go('month', 'h2'); toast(t('Your reminder is saved'));
  }

  const VIEW = {
    month: () => {
      const [y, m] = ym(), all = events(y, m), k = moon(), select = (label, value, options, pick) => el('select', { 'aria-label': label, onchange: e => pick(+e.target.value) }, options.map(([v, s]) => el('option', { value: v, selected: v === value }, s))), jump = (y, m) => { shown = `${y}-${two(m + 1)}`; day = open = null; draw(); };
      return [
        el('div', { class: 's-when' }, iconBtn('leave', t('Month before'), () => turn(-1), { disabled: y === FIRST && !m }), select(t('Month'), m, Array.from({ length: 12 }, (_, i) => [i, new Date(2023, i, 1).toLocaleDateString(lang, { month: 'long' })]), v => jump(y, v)), select(t('Year'), y, Array.from({ length: LAST - FIRST + 1 }, (_, i) => [FIRST + i, FIRST + i]), v => jump(v, m)), iconBtn('next', t('Month after'), () => turn(1), { disabled: y === LAST && m === 11 })),
        grid(all),
        el('div', { class: 's-row s-under' }, btn(t('Today'), () => pick(now()), { class: 's-link' }), btn(t('Choose what to show'), () => go('choose'), { class: 's-link' }), btn(t('Set a reminder'), () => edit(), { class: 's-link' }), btn(t('People you remember'), () => ui.people(), { class: 's-link' })),
        !D && (failed ? el('div', {}, el('p', { class: 's-warn' }, t('The holy days did not load. The moon and your own days still work.')), btn(t('Try again'), () => { failed = false; load(); draw(); }, { class: 's-link' })) : el('p', { class: 's-hint' }, t('Fetching the holy days'))),
        list(all),
        D && (y < D.from || y > D.until) && el('p', { class: 's-hint' }, `${t('Holy days that move, such as Easter, Eid or Diwali, are missing here. We have worked them out only for')} ${D.from}–${D.until}.`),
        !off('moon') && el('p', { class: 's-hint' }, `${t('Tonight the moon is')} ${k.lit}% ${t('lit up')}. ${t('Times are by the clock of your device')}, ${Intl.DateTimeFormat().resolvedOptions().timeZone.replace(/_/g, ' ')}. ${t('Moons are drawn as they look from the northern half of the world. In the southern half they are turned around.')}`)];
    },
    choose: () => {
      const tick = (id, label, note) => el('label', { class: 's-tick' }, el('input', { type: 'checkbox', name: 'show-' + id, checked: !off(id), onchange: e => { const h = S().calendar.hide; S().calendar.hide = e.target.checked ? h.filter(x => x !== id) : [...h, id]; save(); draw(); } }), el('span', {}, label, note && el('small', {}, note)));
      const some = D ? T.filter(x => D.faiths[x.id]?.how) : [], none = D ? T.filter(x => D.faiths[x.id]?.none) : [], ids = some.map(x => x.id), full = ids.every(id => !off(id));
      return [back(), head(t('Choose what to show')), el('section', {}, el('h4', { class: 's-kind' }, t('The sky')), tick('moon', t('The moon')), tick('seasons', t('Solstices and equinoxes'))),
        D ? el('section', {}, el('h4', { class: 's-kind' }, t('Traditions')), some.map(x => tick(x.id, nameOf(x))), btn(t(full ? 'Show none of them' : 'Show all of them'), () => { const h = S().calendar.hide.filter(x => !ids.includes(x)); S().calendar.hide = full ? [...h, ...ids] : h; save(); draw(); }, { class: 's-link' })) : el('p', { class: 's-hint' }, t(failed ? 'The holy days did not load. The moon and your own days still work.' : 'Fetching the holy days')),
        el('section', {}, el('h4', { class: 's-kind' }, t('Other days')), tick('remember', t('Days of remembrance'), t('For people harmed in the events on this site')), tick('people', t('People you remember'), t('Their dates, here and when you enter')), tick('pages', t('Pages in your journal'))),
        none.length > 0 && el('section', {}, el('h3', {}, t('Traditions without dates here')), none.map(x => [el('h4', { class: 's-kind' }, nameOf(x)), el('p', { class: 's-hint', lang: EN(D.faiths[x.id].none) }, D.faiths[x.id].none)])),
        el('p', { class: 's-hint' }, t('What you choose is kept in this browser. We do not see it. Every tradition here keeps more days than we list.'))];
    },
    remind: () => { if (!form) { view = 'month'; return VIEW.month(); } const F = form, set = k => e => { F[k] = e.target.value; };
      return [back(), head(t(F.of ? 'Change this reminder' : 'Set a reminder')), el('form', { class: 's-remind', onsubmit: keep }, el('label', { class: 's-field' }, t('What it is for'), el('input', { name: 'title', maxlength: 80, value: F.title, autocomplete: 'off', oninput: set('title') })), el('label', { class: 's-field' }, t('First day'), el('input', { type: 'date', name: 'day', min: `${FIRST}-01-01`, max: `${LAST}-12-31`, value: F.day, oninput: set('day') })),
        el('label', { class: 's-field' }, t('How often'), el('select', { name: 'every', onchange: set('every') }, EVERY.map(v => el('option', { value: v, selected: v === F.every }, t(OFTEN[v]))))), el('label', { class: 's-field' }, t('A few words, if you like'), el('textarea', { rows: 3, name: 'text', maxlength: 600, value: F.text, oninput: set('text') })), el('button', { class: 's-act' }, t('Save'))),
        el('p', { class: 's-hint' }, t('You see it in this calendar, and when you enter the Sanctuary on that day. It is saved in this browser. We cannot send you a message or ring your phone.'))]; }
  };

  return {
    PANELS: { calendar: ['Days and moon', () => { if (!D && !failed) load(); return VIEW[view](); }] },
    due: () => { const d = now(), [y, m] = d.split('-').map(Number); return [...S().reminders.filter(r => falls(r, y, m - 1).includes(d)), ...(off('people') ? [] : S().people.flatMap(p => marks(p, y, m - 1).filter(x => x.day === d).map(x => ({ title: `${p.name} (${x.small.toLowerCase()})` }))))]; },
    today() { view = 'month'; shown = null; day = now(); open = null; }, moved() { if (form?.of && !S().reminders.includes(form.of)) form.of = null; open = null; },
    reset() { view = 'month'; shown = day = open = form = null; failed = false; }, esc() { if (view === 'month') return false; go('month', 'h2'); return true; }
  };
}
