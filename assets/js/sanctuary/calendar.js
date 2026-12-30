// The calendar: the moon and the seasons, holy days of the traditions the visitor chose, days of remembrance, and their own reminders and pages.
// The sky is worked out by moon.js on the visitor's device and shown by their own clock. The other days come from assets/sanctuary/calendar.json, with how each date is found. ui.js lends it the panel.
import { reminder, EVERY, MOST_REMINDERS, late, newKey } from './state.js';
import { angle, next, season, moon, passes } from './moon.js';
import { dayOf } from './flame.js';
import { t, lang, EN, local } from './words.js';

const FIRST = 2000, LAST = 2050, two = n => String(n).padStart(2, '0'); export const key = d => [d.getFullYear(), two(d.getMonth() + 1), two(d.getDate())].join('-'); const at = k => new Date(k + 'T12:00');
const PHASE = [[0, 'New moon'], [90, 'First quarter'], [180, 'Full moon'], [270, 'Last quarter']], SEASON = [['March equinox', 'Day and night are about equally long everywhere. Spring begins in the northern half of the world and autumn in the southern.'], ['June solstice', 'The longest day in the northern half of the world and the shortest in the southern.'], ['September equinox', 'Day and night are about equally long everywhere. Autumn begins in the northern half of the world and spring in the southern.'], ['December solstice', 'The shortest day in the northern half of the world and the longest in the southern.']];
const SORT = { total: ['Total', 'Eclipse total'], partial: ['Partial', 'Eclipse parcial'], annular: ['Annular', 'Eclipse anular'], hybrid: ['Hybrid', 'Eclipse híbrido'] }, BEST = { north: ['Best seen from the northern half of the world.', 'Se ve mejor desde la mitad norte del mundo.'], south: ['Best seen from the southern half of the world.', 'Se ve mejor desde la mitad sur del mundo.'] };
const OFTEN = { once: 'Once', day: 'Every day', week: 'Every week', weeks: 'Every second week', month: 'Every month', year: 'Every year', new: 'At every new moon', full: 'At every full moon' };

export const phases = (from, to) => PHASE.flatMap(([goal, name]) => { const out = []; for (let ms = next(from - 1, goal); ms < to; ms = next(ms + 864e5, goal)) out.push({ ms, goal, name }); return out; }).sort((a, b) => a.ms - b.ms);
const day0 = k => Date.UTC(+k.slice(0, 4), k.slice(5, 7) - 1, +k.slice(8)) / 864e5, dayKey = n => new Date(n * 864e5).toISOString().slice(0, 10);
export const plus = (k, n) => dayKey(day0(k) + n), weekday = k => (day0(k) + 4) % 7;
// The days by the rule alone, between two days and both included. A 31st comes on the last day of a shorter month.
export function rule(r, from, to) {
  const D = +r.day.slice(8), M = +r.day.slice(5, 7), out = [], until = r.until && r.until < to ? r.until : to; if (from < r.day) from = r.day; if (from > until) return out;
  if (r.every === 'once') out.push(r.day);
  else if (r.every === 'day') for (let k = from; k <= until; k = plus(k, 1)) out.push(k);
  else if (r.every === 'week' || r.every === 'weeks') { const on = r.on?.length ? r.on : [weekday(r.day)], monday = k => day0(k) - (weekday(k) + 6) % 7, first = monday(r.day); for (let k = from; k <= until; k = plus(k, 1)) if (on.includes(weekday(k)) && (r.every === 'week' || (monday(k) - first) / 7 % 2 === 0)) out.push(k); }
  else if (r.every === 'new' || r.every === 'full') { for (const p of phases(+at(from) - 432e5, +at(until) + 432e5)) if (p.goal === (r.every === 'new' ? 0 : 180)) out.push(key(new Date(p.ms))); }
  else for (let y = +from.slice(0, 4), m = +from.slice(5, 7); `${y}-${two(m)}` <= until.slice(0, 7); m === 12 ? (y++, m = 1) : m++) if (r.every === 'month' || m === M) out.push(`${y}-${two(m)}-${two(Math.min(D, new Date(Date.UTC(y, m, 0)).getUTCDate()))}`);
  return out.filter(k => k >= from && k <= until && !r.skip?.includes(k));
}
// The moment at which a clock in some place shows a day and a time. An hour that is left out in spring counts as the one after it.
const shows = (ms, zone) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(ms).map(x => [x.type, +x.value])); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute); };
export const lag = (ms, zone) => shows(ms, zone) - Math.floor(ms / 6e4) * 6e4;
export function moment(k, time, zone) { if (!zone) return +new Date(`${k}T${time}`); const want = Date.parse(`${k}T${time}Z`), ms = want - lag(want, zone); return want - lag(ms, zone); }
// Every time it comes round, by the clock of this device. raw: the day by its own rule, which another clock may move to the day before or after.
export function turns(r, from, to) {
  if (!r.time) return rule(r, from, to).map(k => ({ day: k, raw: k }));
  return rule(r, r.zone ? plus(from, -1) : from, r.zone ? plus(to, 1) : to).map(k => { const ms = moment(k, r.time, r.zone), d = new Date(ms); return { day: r.zone ? key(d) : k, raw: k, ms }; }).filter(x => x.day >= from && x.day <= to);
}
export const falls = (r, y, m) => turns(r, `${y}-${two(m + 1)}-01`, `${y}-${two(m + 1)}-${two(new Date(y, m + 1, 0).getDate())}`).map(x => x.day);  // The days of one month, m from 0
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
  let D = null, wait = null, failed = false, view = 'month', shown = null, day = null, open = null, form = null, sought = '', far = 1, bring = null, ics = null;
  const way = () => S().calendar.view, base = () => day || (now().startsWith(month()) ? now() : month() + '-01');
  const load = () => { wait ??= fetch(DATA.calendar).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => { D = local(d); }).catch(() => { failed = true; wait = null; }).then(() => { if (ui.inside()) draw(); }); };
  const now = () => key(new Date()), month = () => shown ||= now().slice(0, 7), ym = () => { const [y, m] = month().split('-').map(Number); return [y, m - 1]; };
  const date = (k, how) => at(k).toLocaleDateString(lang, how), clock = ms => new Date(ms).toLocaleTimeString(lang, { hour: 'numeric', minute: '2-digit', timeZoneName: 'short' });
  const off = id => S().calendar.hide.includes(id), panel = () => app.querySelector('.s-panel');
  const go = (where, q = '.s-view') => { view = where; draw(); panel().scrollTop = 0; panel().querySelector(q)?.focus({ preventScroll: true }); };
  const cite = s => s.split(/(\[\d+\])/).map(x => /^\[\d+\]$/.test(x) ? el('sup', {}, x) : x), back = () => btn([icon('leave'), t('The calendar')], () => go('month', 'h2'), { class: 's-link s-back' }), head = text => el('h3', { class: 's-view', tabindex: -1 }, text);

  const hour = ms => new Date(ms).toLocaleTimeString(lang, { hour: 'numeric', minute: '2-digit' }), hours = (r, ms) => r.long ? `${hour(ms)} ${say('to', 'a')} ${hour(ms + r.long * 6e4)}` : hour(ms);
  // Between two days, both included
  function span(from, to) { const out = []; for (let [y, m] = from.split('-').map(Number); `${y}-${two(m)}` <= to.slice(0, 7) && y <= LAST; m === 12 ? (y++, m = 1) : m++) out.push(...events(y, m - 1)); return out.filter(e => e.day >= from && e.day <= to); }

  /* ---------- What happens in a month ---------- */
  function events(y, m) {
    const from = +new Date(y, m, 1), to = +new Date(y, m + 1, 1), pre = `${y}-${two(m + 1)}-`, out = [], put = (d, x) => { if (d?.startsWith(pre)) out.push({ day: d, ...x }); };
    if (!off('moon')) for (const p of phases(from, to)) put(key(new Date(p.ms)), { id: 'moon' + p.goal + p.ms, kind: 'sky', phase: p.goal, name: t(p.name), small: clock(p.ms) });
    if (!off('seasons')) SEASON.forEach(([name, text], k) => { const ms = season(y, k); put(key(new Date(ms)), { id: 'season' + k, kind: 'sky', name: t(name), small: clock(ms), text: t(text) }); });
    if (D) {
      if (!off('eclipses')) for (const [at, of, sort, en, es] of D.eclipses) { const ms = +new Date(at + 'Z'), solar = of === 'sun'; put(key(new Date(ms)), { id: 'eclipse' + at, kind: 'sky', name: `${say(...SORT[sort])} ${solar ? say('eclipse of the sun', 'de sol') : say('eclipse of the moon', 'de luna')}`, small: clock(ms), text: [`${say('Deepest at', 'Es más profundo a las')} ${clock(ms)}. ${say('It can be seen from', 'Se puede ver desde')} ${say(en, es)}, ${say('where the', 'donde')} ${solar ? say('sun is up', 'el sol esté sobre el horizonte') : say('moon is up', 'la luna esté sobre el horizonte')}.`, solar && say('Never look at the sun without special solar viewers.', 'Nunca mires al sol sin gafas especiales para eclipses.')].filter(Boolean).join(' ') }); }
      if (!off('meteors')) for (const [id, en, es, point, rate, best, from] of D.showers) put(key(new Date(passes(y, point))), { id, kind: 'sky', name: `${say(en, es)}, ${say('meteor shower', 'lluvia de estrellas')}`, small: say('Best on the nights around this day', 'Mejor en las noches cercanas a este día'), text: [`${say('Up to about', 'Hasta unas')} ${rate} ${say('meteors an hour under a perfect dark sky. You will see fewer.', 'estrellas fugaces por hora con un cielo oscuro perfecto. Verás menos.')}`, best && say(...BEST[best]), from && `${say('The dust comes from the comet', 'El polvo viene del cometa')} ${from}.`].filter(Boolean).join(' ') });
      const seasons = [0, 1, 2, 3].map(k => key(new Date(season(y, k)))), all = x => [when(x, y, seasons)].flat();
      for (const x of D.days) if (!off(x.for)) for (const d of all(x)) put(d, { id: x.id, kind: 'faith', x, name: nameOf(x), small: nameOf(faith(x.for)) });
      if (!off('remember')) for (const x of D.remember) for (const d of all(x)) put(d, { id: 'r' + x.on, kind: 'memory', x, name: nameOf(x), small: t('Remembrance') });
    }
    if (!off('mine')) for (const r of S().reminders) for (const x of turns(r, pre + '01', pre + two(new Date(y, m + 1, 0).getDate()))) put(x.day, { id: r.id + x.raw, kind: 'mine', r, raw: x.raw, ms: x.ms, name: r.title, small: x.ms ? hours(r, x.ms) : t('Your reminder') });
    if (!off('people')) for (const p of S().people) for (const x of marks(p, y, m)) put(x.day, { id: x.of + p.id, kind: 'person', p, name: p.name, small: x.small });
    if (!off('pages')) for (const p of ui.pages()) put(p.when, { id: 'p' + p.id, kind: 'page', p, name: p.title, small: t('In your journal') });
    const order = ['sky', 'faith', 'memory', 'person', 'mine', 'page']; return out.sort((a, b) => a.day < b.day ? -1 : a.day > b.day ? 1 : order.indexOf(a.kind) - order.indexOf(b.kind) || (a.ms || 0) - (b.ms || 0) || a.name.localeCompare(b.name, lang));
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
  function often(r) {
    const d = k => date(k, { year: 'numeric', month: 'long', day: 'numeric' });
    return [t(OFTEN[r.every]), r.on && r.on.map(n => new Date(2023, 0, 1 + n).toLocaleDateString(lang, { weekday: 'long' })).join(', '), r.until && `${say('until', 'hasta el')} ${d(r.until)}`, r.time && r.zone && `${r.time} ${say('by the clock of', 'según el reloj de')} ${place(r.zone)}`, r.skip && `${r.skip.length} ${say(r.skip.length === 1 ? 'day skipped' : 'days skipped', r.skip.length === 1 ? 'día saltado' : 'días saltados')}`].filter(Boolean).join(', ');
  }
  const place = z => z.replace(/_/g, ' ');
  function more(e) {
    const write = btn(t('Write about this day'), () => ui.write({ when: e.day, title: e.name }), { class: 's-link' }), x = e.x;
    if (e.kind === 'page') return [btn(t('Open the page'), () => e.p.open(), { class: 's-link' })];
    if (e.kind === 'person') return [el('div', { class: 's-row' }, btn(t('Open their page'), () => ui.people(e.p.id), { class: 's-link' }), write)];
    if (e.kind === 'mine') return [e.r.text && el('p', { class: 's-prose s-pre' }, e.r.text), el('p', { class: 's-hint' }, often(e.r)), e.r.with && goes(e.r.with), el('div', { class: 's-row' }, e.r.every !== 'once' && btn(say('Skip this one', 'Saltar esta vez'), () => { const r = e.r, was = r.skip; r.skip = [...(was || []), e.raw].sort(); open = null; save(); draw(); toast(`${date(e.day, { month: 'long', day: 'numeric' })}: ${say('skipped', 'saltado')}`, () => { was ? r.skip = was : delete r.skip; save(); draw(); }); }, { class: 's-link' }), btn(t('Edit'), () => edit(e.r), { class: 's-link' }), btn(t('Delete'), () => { const l = S().reminders, i = l.indexOf(e.r); if (i < 0) return; l.splice(i, 1); open = null; save(); draw(); toast(t('Reminder deleted'), () => { S().reminders.splice(i, 0, e.r); save(); draw(); }); }, { class: 's-link' }), write)];
    if (e.kind === 'memory') return [el('p', { class: 's-prose', lang: EN(x.text) }, x.text), el('div', { class: 's-row' }, x.event && el('a', { class: 's-link', href: `events/${x.event}.html`, target: '_blank' }, t('The full record, with every source')), el('a', { class: 's-link', href: x.source[2], target: '_blank', rel: 'noopener' }, `${t('Source')}: ${x.source[1]}`), write)];
    return [(x?.text || e.text) && el('p', { class: 's-prose', lang: x ? EN(x.text) : null }, x ? cite(x.text) : e.text), x?.eve && el('p', { class: 's-hint' }, `${t('It begins at sunset the evening before')}, ${date(key(new Date(+at(e.day) - 864e5)), { weekday: 'long', month: 'long', day: 'numeric' })}.`), (x?.with || e.phase === 180 && D?.full || e.kind === 'faith' && GUIDES.some(r => r.for === x.for)) && el('div', { class: 's-stack s-with' }, curated(x ? x.with : D.full), e.kind === 'faith' && GUIDES.some(r => r.for === x.for) && btn(`${say('Practices of this tradition', 'Prácticas de esta tradición')}: ${nameOf(faith(x.for))}`, () => ui.go('faith:' + x.for))), el('div', { class: 's-row' }, D && btn(t('How the date is found, and sources'), () => found(e), { class: 's-link' }), write)];
  }
  /* ---------- What a day is for: a practice, an altar, a lesson ---------- */
  let names = null, asked = null;  // The lessons by name, fetched when a day has one or when someone may choose one
  const lessons = () => { names || (asked ??= fetch(DATA.names).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => { names = d.lessons; if (ui.inside()) draw(); }).catch(() => { setTimeout(() => { asked = null; }, 5e3); })); return names || []; };
  const OWN = { ritual: 'rituals', altar: 'saved' }, GUIDES = DATA.practices.rituals, called = o => o.title?.trim() || o.name?.trim() || t('Without a name'), inn = (o) => lang === 'es' && o.es || o.title;
  function what(ref) {  // Its name, or null when it is gone
    const i = ref.indexOf(':'), k = ref.slice(0, i), v = ref.slice(i + 1); if (OWN[k]) { const o = S()[OWN[k]].find(x => x.key === v); return o ? called(o) : null; }
    if (k === 'guide') { const r = GUIDES.find(x => x.id === v); return r ? inn(r) : null; } const l = lessons().find(x => x[0] === v); return l ? l[lang === 'es' ? 2 : 1] : names ? null : say('The lesson', 'La lección');
  }
  const DO = { ritual: ['Prepare the practice', 'Preparar la práctica'], guide: ['Prepare the practice', 'Preparar la práctica'], altar: ['Set out the altar', 'Poner el altar'], lesson: ['Open the lesson', 'Abrir la lección'], entry: ['Read about it', 'Leer sobre ello'] };
  const lead = (ref, name, link) => btn(`${say(...DO[ref.split(':')[0]])} “${name}”`, () => ui.go(ref), { class: link && 's-link', 'data-with': ref });
  const goes = ref => { const n = what(ref); return n ? lead(ref, n, true) : el('p', { class: 's-hint' }, say('What this day was for is no longer here.', 'Aquello a lo que se dedicaba este día ya no está aquí.')); };
  const curated = l => (l || []).map(([ref, en, es]) => lead(ref, say(en, es)));
  function keyed(value) {  // Their own things get the name that stays only when a day points to them
    const [k, i] = value.split('#'); if (!OWN[k] || i === undefined) return value; const o = S()[OWN[k]][+i]; if (!o) return ''; if (!o.key) o.key = newKey(); return `${k}:${o.key}`;
  }
  function purpose(F) {
    const own = (k, label) => S()[OWN[k]].length > 0 && el('optgroup', { label }, S()[OWN[k]].map((o, i) => { const v = o.key ? `${k}:${o.key}` : `${k}#${i}`; return el('option', { value: v, selected: v === F.with }, called(o)); })), some = (label, l) => l.length > 0 && el('optgroup', { label }, l.map(([v, n]) => el('option', { value: v, selected: v === F.with }, n))), gone = F.with && what(F.with) === null;
    const all = lessons(), waits = F.with?.startsWith('lesson:') && !names;
    return el('label', { class: 's-field' }, say('What to do then, if you like', 'Qué hacer entonces, si quieres'), el('select', { name: 'with', onchange: e => { const v = keyed(e.target.value); v ? F.with = v : delete F.with; if (!F.title.trim() && v) { F.title = (what(v) || '').slice(0, 80); draw(); } } }, el('option', { value: '' }, say('Nothing in particular', 'Nada en particular')), (gone || waits) && el('option', { value: F.with, selected: true }, gone ? say('No longer here', 'Ya no está aquí') : what(F.with)),
      own('ritual', t('Made by you')), own('altar', say('Altars you kept', 'Altares que guardaste')), some(say('Guided practices', 'Prácticas guiadas'), GUIDES.map(r => ['guide:' + r.id, inn(r)])), some(say('Lessons', 'Lecciones'), all.map(l => ['lesson:' + l[0], l[lang === 'es' ? 2 : 1]]))));
  }
  const id = e => e.day + e.id;
  // dated: say the day beside each
  const rows = (mine, dated) => el('ul', { class: 's-things' }, mine.map(e => el('li', { class: open === id(e) ? 'is-on' : '' }, el('button', { type: 'button', class: 's-thing-name', 'aria-expanded': String(open === id(e)), onclick: () => { open = open === id(e) ? null : id(e); draw(); } }, el('i', { class: 's-mark is-' + e.kind }, e.phase != null && disc(e.phase)), el('b', {}, e.name), el('span', {}, [dated && date(e.day, { weekday: 'short', month: 'short', day: 'numeric', ...(dated === 'year' && { year: 'numeric' }) }), e.small].filter(Boolean).join(', '))), open === id(e) && el('div', { class: 's-controls' }, more(e)))));
  function list(all) {
    const mine = day ? all.filter(e => e.day === day) : all;
    return el('section', { class: 's-events' }, el('div', { class: 's-row s-between' }, el('h3', {}, day ? date(day, { weekday: 'long', month: 'long', day: 'numeric' }) : t('In this month')), day && btn(t('The whole month'), () => { day = open = null; draw(); }, { class: 's-link' })),
      mine.length ? rows(mine, !day) : el('p', { class: 's-hint' }, t(day ? 'Nothing in this calendar on this day. That does not mean that nobody keeps it.' : 'Nothing in this month with what you chose to show.')));
  }

  /* ---------- Reminders ---------- */
  function edit(r) { form = r ? { ...r, on: [...(r.on || [])], of: r } : { title: '', day: day || now(), every: 'once', text: '', on: [] }; go('remind'); }
  function keep(e) {
    e.preventDefault(); const l = S().reminders, made = reminder(form), i = l.indexOf(form.of); if (!made) return toast(t('A reminder needs a name and a day.')); if (i < 0 && l.length >= MOST_REMINDERS) return toast(t('You can keep 300 reminders. Delete one first.'));
    i < 0 ? l.push(made) : l.splice(i, 1, made); if (off('mine')) S().calendar.hide = S().calendar.hide.filter(x => x !== 'mine'); save(); const [y, m] = made.day.split('-').map(Number); if (y >= FIRST && y <= LAST) { shown = made.day.slice(0, 7); day = falls(made, y, m - 1)[0] || made.day; } open = null; form = null; go('month', 'h2'); toast(t('Your reminder is saved'));
  }

  const loading = () => !D && (failed ? el('div', {}, el('p', { class: 's-warn' }, t('The holy days did not load. The moon and your own days still work.')), btn(t('Try again'), () => { failed = false; load(); draw(); }, { class: 's-link' })) : el('p', { class: 's-hint' }, t('Fetching the holy days')));
  const WAYS = { month: ['Month', 'Mes'], week: ['Week', 'Semana'], day: ['Day', 'Día'], soon: ['Upcoming', 'Próximos'] };
  const ways = () => ui.choice(say('How to look at it', 'Cómo verlo'), 'calendar-view', Object.keys(WAYS).map(k => [k, say(...WAYS[k])]), way(), v => { if (v !== 'month') day ||= base(); if (v === 'soon') far = 1; S().calendar.view = v; open = null; save(); draw(); }, 's-mode s-ways');
  const under = () => el('div', { class: 's-row s-under' }, way() !== 'soon' && btn(t('Today'), () => pick(now()), { class: 's-link' }), btn(t('Choose what to show'), () => go('choose'), { class: 's-link' }), btn(t('Set a reminder'), () => edit(), { class: 's-link' }), btn(t('People you remember'), () => ui.people(), { class: 's-link' }), btn(say('Calendar files', 'Archivos de calendario'), () => go('files'), { class: 's-link' }));
  const FROM = `${FIRST}-01-01`, TO = `${LAST}-12-31`, step = (by, said) => { const k = plus(base(), by); if (k < FROM || k > TO) return; pick(k); live(said()); };
  const move = (by, before, after, name, said) => el('div', { class: 's-when is-plain' }, iconBtn('leave', before, () => step(-by, said)), el('h3', {}, name), iconBtn('next', after, () => step(by, said)));
  const empty = () => el('p', { class: 's-hint' }, t('Nothing in this calendar on this day. That does not mean that nobody keeps it.'));
  // What is coming, day after day, or what someone looks for in the next two years
  function coming() {
    const q = sought.trim().toLocaleLowerCase(lang), from = now(), to = plus(from, q ? 731 : far * 45), all = span(from, to), fold = s => (s || '').toLocaleLowerCase(lang).normalize('NFD').replace(/[\u0300-\u036f]/g, ''), w = fold(q);
    if (q) { const hit = all.filter(e => fold([e.name, e.small, e.r?.text, e.x && (Array.isArray(e.x.text) ? e.x.text.join(' ') : e.x.text)].join(' ')).includes(w)), some = hit.slice(0, 60); return [el('p', { class: 's-hint', role: 'status' }, `${hit.length} ${say(hit.length === 1 ? 'day found in the next two years' : 'days found in the next two years', hit.length === 1 ? 'día encontrado en los próximos dos años' : 'días encontrados en los próximos dos años')}${hit.length > some.length ? `. ${say('These are the first', 'Estos son los primeros')} ${some.length}.` : ''}`), some.length > 0 && rows(some, 'year')]; }
    return [...new Set(all.map(e => e.day))].map(k => el('section', { class: 's-events' }, el('h3', {}, k === from ? t('Today') : date(k, { weekday: 'long', month: 'long', day: 'numeric' })), rows(all.filter(e => e.day === k)))).concat(all.length ? [] : [el('p', { class: 's-hint' }, say('Nothing is coming with what you chose to show.', 'No viene nada con lo que has elegido mostrar.'))], far < 16 ? btn(say('Show more days', 'Mostrar más días'), () => { far *= 2; draw(); }, { class: 's-link' }) : []);
  }

  /* ---------- Files that other calendars read ---------- */
  const tools = () => late('ics').then(m => { ics = m; }), missed = () => toast(say('A part of this page did not load. Try again.', 'Una parte de esta página no se ha cargado. Inténtalo de nuevo.'));
  async function out(all, ring) {
    try { await tools(); } catch (e) { return missed(); } const y = ym()[0], l = S().reminders; if (!all && !l.length) return toast(say('You have no days of your own yet.', 'Todavía no tienes días propios.'));
    const shared = all ? span(`${y}-01-01`, `${y}-12-31`).filter(e => ['sky', 'faith', 'memory'].includes(e.kind)).map(e => ({ day: e.day, title: e.name, text: [e.small, e.x?.eve && t('It begins at sunset the evening before')].filter(Boolean).join('. ') })) : [];
    ui.give(ics.write(all ? [] : l, shared, { ring, name: all ? `${say('Days and moon', 'Días y luna')} ${y}` : say('My days in the Sanctuary', 'Mis días en el Santuario') }), all ? `days-and-moon-${y}.ics` : 'my-days.ics', 'text/calendar');
  }
  async function take(f) {
    try { await tools(); } catch (e) { return missed(); }
    try { if (f.size > 4e6) throw new Error(); bring = ics.read(await f.text(), S().reminders, now()); } catch (e) { bring = null; toast(say('That is not a calendar file, so nothing was changed.', 'Eso no es un archivo de calendario, así que no ha cambiado nada.')); } draw();
  }
  let ring = false;

  const VIEW = {
    month: () => {
      if (way() !== 'month') return VIEW[way()]();
      const [y, m] = ym(), all = events(y, m), k = moon(), select = (label, value, options, pick) => el('select', { 'aria-label': label, onchange: e => pick(+e.target.value) }, options.map(([v, s]) => el('option', { value: v, selected: v === value }, s))), jump = (y, m) => { shown = `${y}-${two(m + 1)}`; day = open = null; draw(); };
      return [ways(),
        el('div', { class: 's-when' }, iconBtn('leave', t('Month before'), () => turn(-1), { disabled: y === FIRST && !m }), select(t('Month'), m, Array.from({ length: 12 }, (_, i) => [i, new Date(2023, i, 1).toLocaleDateString(lang, { month: 'long' })]), v => jump(y, v)), select(t('Year'), y, Array.from({ length: LAST - FIRST + 1 }, (_, i) => [FIRST + i, FIRST + i]), v => jump(v, m)), iconBtn('next', t('Month after'), () => turn(1), { disabled: y === LAST && m === 11 })),
        grid(all),
        under(),
        loading(), list(all),
        D && (y < D.from || y > D.until) && el('p', { class: 's-hint' }, `${t('Holy days that move, such as Easter, Eid or Diwali, are missing here. We have worked them out only for')} ${D.from}–${D.until}.`),
        !off('moon') && el('p', { class: 's-hint' }, `${t('Tonight the moon is')} ${k.lit}% ${t('lit up')}. ${t('Times are by the clock of your device')}, ${Intl.DateTimeFormat().resolvedOptions().timeZone.replace(/_/g, ' ')}. ${t('Moons are drawn as they look from the northern half of the world. In the southern half they are turned around.')}`)];
    },
    week: () => {
      const first = lang === 'es' ? 1 : 0, k = base(), a = plus(k, -((weekday(k) - first + 7) % 7)), z = plus(a, 6), all = span(a, z), said = () => { const k = base(), a = plus(k, -((weekday(k) - first + 7) % 7)); return `${date(a, { month: 'short', day: 'numeric' })} – ${date(plus(a, 6), { month: 'short', day: 'numeric', year: 'numeric' })}`; };
      return [ways(), move(7, say('Week before', 'Semana anterior'), say('Week after', 'Semana siguiente'), said(), said), under(), loading(), el('ol', { class: 's-week' }, Array.from({ length: 7 }, (_, i) => plus(a, i)).map(d => { const mine = all.filter(e => e.day === d); return el('li', { class: d === now() ? 'is-today' : '' }, el('h4', {}, btn([date(d, { weekday: 'long', day: 'numeric' }), d === now() && el('span', {}, ` (${t('Today').toLowerCase()})`)], () => { S().calendar.view = 'day'; save(); pick(d); }, { class: 's-link' })), mine.length ? el('div', { class: 's-events' }, rows(mine)) : el('p', { class: 's-hint' }, say('Nothing', 'Nada'))); }))];
    },
    day: () => {
      const k = base(), all = span(k, k), said = () => date(base(), { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
      return [ways(), move(1, say('Day before', 'Día anterior'), say('Day after', 'Día siguiente'), said(), said), !off('moon') && el('p', { class: 's-hint s-moonday' }, disc(angle(+at(k))), `${say('The moon at noon is', 'A mediodía, la luna está iluminada un')} ${Math.round((1 - Math.cos(angle(+at(k)) * Math.PI / 180)) * 50)}%${say(' lit up.', '.')}`), under(), loading(), all.length ? el('section', { class: 's-events' }, rows(all)) : empty()];
    },
    soon: () => { const box = el('div', { class: 's-coming' }, coming()); return [ways(), el('label', { class: 's-field' }, say('Look for a day', 'Buscar un día'), el('input', { type: 'search', name: 'sought', value: sought, maxlength: 60, autocomplete: 'off', placeholder: say('Easter, full moon, your own words', 'Pascua, luna llena, tus palabras'), oninput: e => { sought = e.target.value; open = null; box.replaceChildren(...coming().filter(Boolean)); } })), under(), loading(), box]; },
    files: () => {
      const y = ym()[0], b = bring;
      return [back(), head(say('Calendar files', 'Archivos de calendario')), el('p', { class: 's-hint' }, say('Google, Apple, Outlook and most other calendars read these files (.ics). A file is a copy: what you change later in one place does not change in the other.', 'Google, Apple, Outlook y casi todos los calendarios leen estos archivos (.ics). Un archivo es una copia: lo que cambies después en un sitio no cambia en el otro.')),
        el('section', { class: 's-files' }, el('h4', { class: 's-kind' }, say('Take them with you', 'Llévatelos')), el('div', { class: 's-stack' }, btn(`${say('My own days', 'Mis propios días')} (${S().reminders.length})`, () => out(false, ring)), btn(`${say('The moon and the days shown here in', 'La luna y los días que se muestran aquí en')} ${y}`, () => out(true, false))),
          el('label', { class: 's-tick' }, el('input', { type: 'checkbox', name: 'ring', checked: ring, onchange: e => { ring = e.target.checked; } }), el('span', {}, say('Ask my other calendar to remind me', 'Pedir a mi otro calendario que me avise'), el('small', {}, say('15 minutes before, or at 9 in the morning for a whole day. We cannot ring your phone from here, but your own calendar can.', '15 minutos antes, o a las 9 de la mañana si es todo el día. Desde aquí no podemos hacer sonar tu teléfono, pero tu calendario sí.')))), el('p', { class: 's-hint' }, say('Your own days are private. Anyone who gets the file can read them.', 'Tus propios días son privados. Quien tenga el archivo puede leerlos.'))),
        el('section', { class: 's-files' }, el('h4', { class: 's-kind' }, say('Bring days in', 'Traer días')), el('label', { class: 's-file' }, say('Open a calendar file', 'Abrir un archivo de calendario'), el('input', { type: 'file', accept: '.ics,text/calendar', onchange: e => { const f = e.target.files[0]; e.target.value = ''; if (f) take(f); } })), el('p', { class: 's-hint' }, say('The file is read on your device and goes nowhere else.', 'El archivo se lee en tu dispositivo y no va a ningún otro sitio.')),
          b && el('div', { class: 's-ask', role: 'group' }, el('p', {}, b.list.length ? `${b.list.length} ${say(b.list.length === 1 ? 'day to bring in.' : 'days to bring in.', b.list.length === 1 ? 'día para traer.' : 'días para traer.')}` : say('There is nothing new to bring in.', 'No hay nada nuevo que traer.')), [[b.over, 'are over and stay out', 'ya han pasado y se quedan fuera'], [b.same, 'are here already', 'ya están aquí'], [b.full, 'do not fit, because you can keep 300', 'no caben, porque puedes guardar 300'], [b.odd, 'could not be read', 'no se han podido leer'], [b.plain, 'come back by a rule we do not have, so only the first day is brought in', 'se repiten con una regla que no tenemos, así que solo se trae el primer día']].filter(([n]) => n).map(([n, en, es]) => el('p', { class: 's-hint' }, `${n} ${say(en, es)}.`)),
            b.list.length > 0 && el('ul', { class: 's-prose' }, b.list.slice(0, 8).map(r => el('li', {}, `${r.title}, ${date(r.day, { year: 'numeric', month: 'short', day: 'numeric' })}${r.every === 'once' ? '' : `, ${often(r).toLowerCase()}`}`)), b.list.length > 8 && el('li', {}, `${say('and', 'y')} ${b.list.length - 8} ${say('more', 'más')}`)),
            b.list.length > 0 && btn(say('Bring them in', 'Traerlos'), () => { const l = S().reminders, was = [...l]; l.push(...b.list); bring = null; save(); S().calendar.view = 'soon'; go('month', 'h2'); toast(`${b.list.length} ${say(b.list.length === 1 ? 'day brought in' : 'days brought in', b.list.length === 1 ? 'día traído' : 'días traídos')}`, () => { S().reminders = was; save(); draw(); }); }, { class: 's-act' }), btn(say('Leave it', 'Dejarlo'), () => { bring = null; draw(); })))];
    },
    choose: () => {
      const tick = (id, label, note) => el('label', { class: 's-tick' }, el('input', { type: 'checkbox', name: 'show-' + id, checked: !off(id), onchange: e => { const h = S().calendar.hide; S().calendar.hide = e.target.checked ? h.filter(x => x !== id) : [...h, id]; save(); draw(); } }), el('span', {}, label, note && el('small', {}, note)));
      const some = D ? T.filter(x => D.faiths[x.id]?.how) : [], none = D ? T.filter(x => D.faiths[x.id]?.none) : [], ids = some.map(x => x.id), full = ids.every(id => !off(id));
      return [back(), head(t('Choose what to show')), el('section', {}, el('h4', { class: 's-kind' }, t('The sky')), tick('moon', t('The moon')), tick('seasons', t('Solstices and equinoxes')), tick('eclipses', say('Eclipses', 'Eclipses')), tick('meteors', say('Meteor showers', 'Lluvias de estrellas'))),
        D ? el('section', {}, el('h4', { class: 's-kind' }, t('Traditions')), some.map(x => tick(x.id, nameOf(x))), btn(t(full ? 'Show none of them' : 'Show all of them'), () => { const h = S().calendar.hide.filter(x => !ids.includes(x)); S().calendar.hide = full ? [...h, ...ids] : h; save(); draw(); }, { class: 's-link' })) : el('p', { class: 's-hint' }, t(failed ? 'The holy days did not load. The moon and your own days still work.' : 'Fetching the holy days')),
        el('section', {}, el('h4', { class: 's-kind' }, t('Other days')), tick('mine', say('Your own reminders', 'Tus recordatorios')), tick('remember', t('Days of remembrance'), t('For people harmed in the events on this site')), tick('people', t('People you remember'), t('Their dates, here and when you enter')), tick('pages', t('Pages in your journal'))),
        none.length > 0 && el('section', {}, el('h3', {}, t('Traditions without dates here')), none.map(x => [el('h4', { class: 's-kind' }, nameOf(x)), el('p', { class: 's-hint', lang: EN(D.faiths[x.id].none) }, D.faiths[x.id].none)])),
        el('p', { class: 's-hint' }, t('What you choose is kept in this browser. We do not see it. Every tradition here keeps more days than we list.'))];
    },
    remind: () => { if (!form) { view = 'month'; return VIEW.month(); } const F = form, set = k => e => { F[k] = e.target.value; }, here = Intl.DateTimeFormat().resolvedOptions().timeZone, again = F.every !== 'once', weekly = /^weeks?$/.test(F.every), first = lang === 'es' ? 1 : 0;
      return [back(), head(t(F.of ? 'Change this reminder' : 'Set a reminder')), el('form', { class: 's-remind', onsubmit: keep }, el('label', { class: 's-field' }, t('What it is for'), el('input', { name: 'title', maxlength: 80, value: F.title, autocomplete: 'off', oninput: set('title') })), el('label', { class: 's-field' }, t('First day'), el('input', { type: 'date', name: 'day', min: FROM, max: TO, value: F.day, oninput: set('day') })), purpose(F),
        el('div', { class: 's-pair' }, el('label', { class: 's-field' }, say('Time, if it has one', 'Hora, si la tiene'), el('input', { type: 'time', name: 'time', value: F.time || '', onchange: e => { e.target.value ? F.time = e.target.value : delete F.time; draw(); } })), F.time && el('label', { class: 's-field' }, say('How long', 'Cuánto dura'), el('select', { name: 'long', onchange: e => { +e.target.value ? F.long = +e.target.value : delete F.long; } }, [...new Set([0, 15, 30, 45, 60, 90, 120, 180, ...(F.long ? [F.long] : [])])].sort((a, b) => a - b).map(n => el('option', { value: n, selected: n === (F.long || 0) }, n ? `${n} min` : say('Not said', 'Sin decir')))))),
        F.time && el('label', { class: 's-tick' }, el('input', { type: 'checkbox', name: 'zone', checked: !!F.zone, onchange: e => { e.target.checked ? F.zone = here : delete F.zone; } }), el('span', {}, `${say('Keep to the clock of', 'Seguir el reloj de')} ${place(F.zone || here)}`, el('small', {}, say('For something that others attend at the same moment. Without this, it is at this time wherever you are.', 'Para algo a lo que otros asisten en el mismo momento. Sin esto, es a esta hora estés donde estés.')))),
        el('label', { class: 's-field' }, t('How often'), el('select', { name: 'every', onchange: e => { F.every = e.target.value; draw(); } }, EVERY.map(v => el('option', { value: v, selected: v === F.every }, t(OFTEN[v]))))),
        weekly && el('fieldset', { class: 's-choice s-weekdays' }, el('legend', {}, say('On these days', 'En estos días')), el('div', {}, [0, 1, 2, 3, 4, 5, 6].map(j => (first + j) % 7).map(n => el('label', {}, el('input', { type: 'checkbox', name: 'on-' + n, checked: F.on.length ? F.on.includes(n) : F.day && weekday(F.day) === n, onchange: e => { const now = new Set(F.on.length ? F.on : [weekday(F.day || dayKey(0))]); e.target.checked ? now.add(n) : now.delete(n); F.on = [...now].sort(); draw(); } }), el('span', {}, new Date(2023, 0, 1 + n).toLocaleDateString(lang, { weekday: 'short' })))))),
        again && el('label', { class: 's-field' }, say('Last day, if it ends', 'Último día, si termina'), el('input', { type: 'date', name: 'until', min: F.day, max: TO, value: F.until || '', oninput: e => { e.target.value ? F.until = e.target.value : delete F.until; } })),
        again && F.skip?.length > 0 && btn(`${say('Bring back the days you skipped', 'Recuperar los días saltados')} (${F.skip.length})`, () => { delete F.skip; draw(); }, { class: 's-link' }),
        el('label', { class: 's-field' }, t('A few words, if you like'), el('textarea', { rows: 3, name: 'text', maxlength: 600, value: F.text, oninput: set('text') })), el('button', { class: 's-act' }, t('Save'))),
        el('p', { class: 's-hint' }, t('You see it in this calendar, and when you enter the Sanctuary on that day. It is saved in this browser. We cannot send you a message or ring your phone.'), ' ', say('With “Calendar files” your own calendar can remind you.', 'Con «Archivos de calendario» puede avisarte tu propio calendario.'))]; }
  };

  return {
    PANELS: { calendar: ['Days and moon', () => { if (!D && !failed) load(); return VIEW[view](); }] },
    due: () => { const d = now(), [y, m] = d.split('-').map(Number); return [...S().reminders.filter(r => falls(r, y, m - 1).includes(d)), ...(off('people') ? [] : S().people.flatMap(p => marks(p, y, m - 1).filter(x => x.day === d).map(x => ({ title: `${p.name} (${x.small.toLowerCase()})` }))))]; },
    plan(ref, title) { day = open = null; const v = keyed(ref); if (!v) return; save(); edit({ title: title.slice(0, 80), day: now(), every: 'once', text: '', with: v }); form.of = null; },
    today() { view = 'month'; if (way() === 'soon') S().calendar.view = 'day'; shown = null; day = now(); open = null; }, moved() { if (form?.of && !S().reminders.includes(form.of)) form.of = null; open = null; },
    reset() { view = 'month'; shown = day = open = form = bring = null; sought = ''; far = 1; failed = false; }, esc() { if (view === 'month') return false; go('month', 'h2'); return true; }
  };
}
