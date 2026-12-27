// What the instruments of the sky show: where the sun and the moon stand today, worked out on the visitor's device. Astronomy only, and nothing about what it means.
import { sun, moon, next, season, angle } from './moon.js';
import { t, lang } from './words.js';

const rad = Math.PI / 180, TILT = 23.4365 * rad, DAY = 864e5;
export const lean = ms => Math.asin(Math.sin(TILT) * Math.sin(sun(ms) * rad)) / rad;  // How far north of the equator the sun stands, in degrees
export function ahead(ms) {  // Minutes that a sundial is ahead of an even clock at its own place; below zero it is behind. Meeus, chapter 28.
  const T = (ms / DAY + 2440587.5 - 2451545) / 36525, l = sun(ms) * rad, even = 280.46646 + 36000.76983 * T - .0057183, up = Math.atan2(Math.cos(TILT) * Math.sin(l), Math.cos(l)) / rad; return (((even - up) % 360 + 540) % 360 - 180) * 4;
}
export const noon = (ms, north) => 90 - Math.abs(north - lean(ms));  // How high the sun stands when it is highest, in degrees. Below zero it does not rise.
export function light(ms, north) { const c = (Math.sin(-.833 * rad) - Math.sin(north * rad) * Math.sin(lean(ms) * rad)) / (Math.cos(north * rad) * Math.cos(lean(ms) * rad)); return c <= -1 ? 24 : c >= 1 ? 0 : Math.acos(c) / rad / 7.5; }  // Hours from sunrise to sunset
export function turning(ms) { const y = new Date(ms).getUTCFullYear(); return [[y, 0], [y, 1], [y, 2], [y, 3], [y + 1, 0]].map(([a, k]) => ({ k, on: season(a, k) })).find(x => x.on > ms); }

const NAME = { armillary: 'The sun on its yearly path', astrolabe: 'How high the sun stands', sundial: 'Sundial and clock', moonglobe: 'The moon tonight' }, TURN = ['March equinox', 'June solstice', 'September equinox', 'December solstice'];
let north = 40;  // Only for this visit. We do not ask where anyone is.
export function almanac(type, { el, btn, iconBtn, range, dialog, about, calendar }) {
  const ms = Date.now(), d = dialog, day = x => new Date(x).toLocaleDateString(lang, { dateStyle: 'long' }), num = (n, k = 0) => n.toLocaleString(lang, { maximumFractionDigits: k, minimumFractionDigits: k }), facts = rows => el('dl', { class: 'c-facts' }, rows.map(([a, b]) => el('div', {}, el('dt', {}, t(a)), el('dd', {}, b))));
  const turn = turning(ms), S = 'http://www.w3.org/2000/svg', body = {
    armillary: () => [facts([['Along its path since the March equinox', `${num(sun(ms))}° ${t('of')} 360°`], ['What comes next', `${t(TURN[turn.k])}, ${day(turn.on)}`], ['North or south of the equator', `${num(Math.abs(lean(ms)), 1)}° ${t(lean(ms) < 0 ? 'south' : 'north')}`]]), el('p', {}, t('On the model, the small golden bead stands where the sun is on this path today. The rings show the sky as it seems to turn about the earth. In truth the earth turns, and goes round the sun.'))],
    astrolabe: () => { const out = el('div', { 'aria-live': 'polite' }), fill = () => { const h = noon(ms, north), l = light(ms, north); out.replaceChildren(facts([['Where', `${num(Math.abs(north))}° ${t(north < 0 ? 'south' : 'north')}`], ['Highest today', h > 0 ? `${num(h)}° ${t('above the horizon')}` : t('It does not rise today.')], ['From sunrise to sunset', l === 24 ? t('It does not set today.') : l ? `${Math.floor(l)} h ${Math.round(l % 1 * 60)} min` : t('It does not rise today.')]])); }; fill();
      return [el('label', { class: 's-range' }, t('How far north or south'), el('input', { type: 'range', min: -80, max: 80, step: 1, value: north, oninput: e => { north = +e.target.value; fill(); } })), out, el('p', {}, t('An astrolabe answers questions like these with a turning map of the stars. We do not ask where you are, and what you set here is not kept.'))]; },
    sundial: () => { const m = ahead(ms); return [facts([['Today', Math.abs(m) < .5 ? t('A sundial and an even clock agree.') : `${t('A sundial is')} ${num(Math.abs(m))} ${t('min')} ${t(m > 0 ? 'ahead of an even clock.' : 'behind an even clock.')}`], ['What comes next', `${t(TURN[turn.k])}, ${day(turn.on)}`]]), el('p', {}, t('The earth goes round the sun faster in January than in July, and its axis leans. So the time from one noon to the next is not always 24 hours. Your clock also follows a time zone and maybe summer time, which a sundial knows nothing about.')), el('p', {}, t('The hour lines on this one are worked out for 40 degrees north.'))]; },
    moonglobe: () => { const m = moon(new Date(ms)), a = angle(ms) * rad, k = Math.cos(a), s = document.createElementNS(S, 'svg'), put = (tag, at) => { const e = document.createElementNS(S, tag); for (const x in at) e.setAttribute(x, at[x]); s.append(e); }, wax = Math.sin(a) >= 0; s.setAttribute('viewBox', '-52 -52 104 104'); s.setAttribute('class', 'c-moon'); s.setAttribute('aria-hidden', 'true');
      put('circle', { r: 50, class: 'is-dark' }); put('path', { d: `M0-50A50 50 0 0 ${wax ? 1 : 0} 0 50A${Math.abs(k) * 50} 50 0 0 ${wax === k > 0 ? 0 : 1} 0-50Z` });
      return [s, facts([['Now', `${t({ new: 'New moon', full: 'Full moon', waxing: 'Waxing', waning: 'Waning' }[m.phase])}, ${m.lit}% ${t('lit')}`], ['Next new moon', day(next(ms, 0))], ['Next full moon', day(next(ms, 180))]]), el('p', {}, t('Drawn as it is seen from the northern half of the earth. From the southern half it is the other way round.'))]; }
  };
  d.replaceChildren(el('header', {}, el('h2', { tabindex: -1, id: 's-learn-h' }, t(NAME[type])), iconBtn('close', t('Close'), () => d.close())), el('p', { class: 's-kind' }, t('Astronomy')), ...body[type](), el('div', { class: 's-row' }, btn(t('About this'), () => { d.close(); about(); }, { class: 's-link' }), btn(t('Open the calendar'), () => { d.close(); calendar(); }, { class: 's-link' })));
  d.showModal(); d.querySelector('h2').focus();
}
