// A short session for today (a question, someone to remember, a quiet moment), and the people the visitor remembers, with their own dates.
// Every part can be passed over and one press ends it. Nothing is counted, no day is missed, and nobody is asked to come back.
// The file is fetched only when it is needed, so its words are here in both languages and not in spanish.js.
import { person, candle, entry, freeSpot, clean, MOST, MOST_PEOPLE, MOST_ENTRIES } from './state.js';
import { shrink } from './altar.js';
import { marks, key } from './calendar.js';
import { dayOf } from './flame.js';
import { t, lang, EN, local } from './words.js';

const say = (en, es) => lang === 'es' ? es : en;
// Our own questions. They come from no tradition, ask for no belief, and have no right answer.
export const ASKS = [
  ['What do you want to remember about today?', '¿Qué quieres recordar de hoy?'], ['Who taught you something you still use?', '¿Quién te enseñó algo que aún usas?'], ['What have you changed your mind about?', '¿Sobre qué has cambiado de opinión?'],
  ['What is something small that went well?', '¿Qué cosa pequeña salió bien?'], ['Whose name would you like to say out loud?', '¿Qué nombre te gustaría decir en voz alta?'], ['What do you know only because someone wrote it down?', '¿Qué sabes solo porque alguien lo escribió?'],
  ['What are you carrying that you could put down for an hour?', '¿Qué llevas encima que podrías dejar por una hora?'], ['Which story from your family should not be lost?', '¿Qué historia de tu familia no debería perderse?'], ['What did you find hard to believe until you saw the evidence?', '¿Qué te costó creer hasta que viste las pruebas?'],
  ['When did someone stand up for you?', '¿Cuándo dio alguien la cara por ti?'], ['What would you like to understand better?', '¿Qué te gustaría entender mejor?'], ['What place do you go back to in your mind?', '¿A qué lugar vuelves con la mente?'],
  ['Who is missing from the stories you were told?', '¿Quién falta en las historias que te contaron?'], ['What does a good day look like for you?', '¿Cómo es un buen día para ti?'], ['What is worth being slow about?', '¿Qué merece hacerse despacio?'],
  ['What would you tell yourself ten years ago?', '¿Qué te dirías a ti hace diez años?'], ['Which question do you keep coming back to?', '¿A qué pregunta vuelves siempre?'], ['What have you been given that you never asked for?', '¿Qué te han dado que nunca pediste?'],
  ['Who do you think of when you hear a certain song?', '¿En quién piensas al oír cierta canción?'], ['What would you like to forgive, if you could?', '¿Qué te gustaría perdonar, si pudieras?'], ['What did you notice on your way here?', '¿En qué te fijaste al venir hasta aquí?'],
  ['Which object would you save, and why?', '¿Qué objeto salvarías, y por qué?'], ['What are you glad to have refused?', '¿Qué te alegras de haber rechazado?'], ['Who would you like to thank?', '¿A quién te gustaría dar las gracias?'],
  ['What is a promise you have kept?', '¿Qué promesa has cumplido?'], ['What do you hope someone will remember about you?', '¿Qué esperas que alguien recuerde de ti?'], ['When were you last surprised by kindness?', '¿Cuándo te sorprendió por última vez la bondad?'],
  ['What would you ask someone who lived a thousand years ago?', '¿Qué le preguntarías a alguien que vivió hace mil años?'], ['What helps you when you are afraid?', '¿Qué te ayuda cuando tienes miedo?'], ['What can wait until tomorrow?', '¿Qué puede esperar hasta mañana?'], ['What is still unfinished, and is that all right?', '¿Qué sigue sin terminar, y está bien así?']];
const dayNumber = d => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5), round = (list, n) => list[((n % list.length) + list.length) % list.length];
export function dated(d) {  // A date as far as it is known, or nothing
  if (!d.month) return d.year ? String(d.year) : ''; const how = { month: 'long', ...(d.day && { day: 'numeric' }), ...(d.year && { year: 'numeric' }) }, x = new Date(2000, d.month - 1, d.day || 1); if (d.year) x.setFullYear(d.year); return x.toLocaleDateString(lang, how);
}
export const lived = p => { const a = dated(p.born), b = dated(p.died); return [a && `${say('born', 'nació')} ${a}`, b && `${say('died', 'murió')} ${b}`].filter(Boolean).join(', '); };

export function today(ui) {
  const { el, btn, iconBtn, choice, DATA, app, save, toast, draw, live } = ui, S = ui.state;
  let F = null, wait = null, lost = false;
  const names = () => wait ??= fetch(DATA.flame).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => { F = local(d); lost = false; }).catch(() => { lost = true; wait = null; }).then(() => { if (on() || F) draw(); });
  const all = () => S().people, now = () => key(new Date()), show = () => app.querySelector('.s-now h2')?.focus({ preventScroll: true });
  const face = p => p.photo && el('img', { class: 'r-face', src: p.photo, alt: '' });

  /* ---------- A candle, and the altar ---------- */
  function light(c, name) {
    const made = candle(S().candles, { ...c, when: now() }); if (!made) { toast(say('The steps in the hall are full. Put a candle out there to make room.', 'Los escalones de la sala están llenos. Apaga allí una vela para hacer sitio.')); return false; }
    S().candles.push(made); save(); toast(`${t('A candle is burning for')} ${name}. ${say('It stands in the hall of the Eternal Flame.', 'Está en la sala de la llama eterna.')}`, () => { const l = S().candles, i = l.indexOf(made); if (i >= 0) l.splice(i, 1); save(); draw(); }); return true;
  }
  const lightFor = p => light({ kind: 'own', name: p.name, text: '' }, p.name);
  function setOut(p, type) {
    const spot = S().things.length < MOST && freeSpot(S().things, type); if (!spot) return toast(t('The altar is full. Remove something first.'));
    const o = clean({ things: [{ type, ...spot, text: p.name, ...(type === 'frame' && p.photo && { photo: p.photo }) }] }).things[0]; ui.add(o); draw(); toast(`${ui.called(o)}: ${p.name}. ${t('added')}, ${ui.spot(o)}`);
  }

  /* ---------- The people ---------- */
  let view = { at: 'list' }, open = null, form = null, sure = null;
  const go = (at, q = '.s-view') => { view = { at }; draw(); const p = app.querySelector('.s-panel'); p.scrollTop = 0; p.querySelector(q)?.focus({ preventScroll: true }); };
  const edit = p => { form = p ? { ...p, born: { ...p.born }, died: { ...p.died }, of: p } : { name: '', born: { year: 0, month: 0, day: 0 }, died: { year: 0, month: 0, day: 0 }, text: '' }; go('form'); };
  function keep(e) {
    e.preventDefault(); const made = person(form), i = all().indexOf(form.of); if (!made) { toast(say('It needs a name. Any name you use is fine.', 'Falta un nombre. Vale el que tú uses.')); return app.querySelector('.r-form input')?.focus(); }
    if (i < 0 && all().length >= MOST_PEOPLE) return toast(say('You can keep 40 people here.', 'Aquí caben 40 personas.')); i < 0 ? all().push(made) : all().splice(i, 1, made); save(); open = made.id; form = null; go('list', 'h2'); toast(`${made.name}: ${t('saved')}`);
  }
  function drop(p) { const i = all().indexOf(p); if (i < 0) return; all().splice(i, 1); open = sure = null; save(); draw(); app.querySelector('.s-panel h2')?.focus({ preventScroll: true }); toast(`${p.name}: ${t('removed')}`, () => { all().splice(i, 0, p); save(); draw(); }); }
  const month = i => new Date(2023, i, 1).toLocaleDateString(lang, { month: 'long' });
  const when = (label, name, d) => el('fieldset', { class: 'r-date' }, el('legend', {}, label), el('div', {},
    el('label', {}, say('Day', 'Día'), el('select', { name: name + '-day', onchange: e => { d.day = +e.target.value; } }, [el('option', { value: 0 }, '?'), ...Array.from({ length: 31 }, (_, i) => el('option', { value: i + 1, selected: d.day === i + 1 }, i + 1))])),
    el('label', {}, t('Month'), el('select', { name: name + '-month', onchange: e => { d.month = +e.target.value; } }, [el('option', { value: 0 }, '?'), ...Array.from({ length: 12 }, (_, i) => el('option', { value: i + 1, selected: d.month === i + 1 }, month(i)))])),
    el('label', {}, t('Year'), el('input', { name: name + '-year', inputmode: 'numeric', maxlength: 4, size: 4, autocomplete: 'off', value: d.year || '', oninput: e => { d.year = +e.target.value.replace(/\D/g, '') || 0; } }))));
  async function photo(file) { try { const url = await shrink(file); if (!form) return; form.photo = url; draw(); } catch (e) { toast(t('That picture could not be opened, so nothing was changed.')); } }
  const VIEW = {
    list: () => [el('p', { class: 's-hint' }, say('People of your own, with the dates that matter to you. Their days appear in the calendar here, and when you enter on that day.', 'Personas tuyas, con las fechas que te importan. Sus días aparecen aquí en el calendario, y cuando entras ese día.')),
      all().length ? el('ul', { class: 's-things r-people' }, all().map(p => { const is = open === p.id; return el('li', { class: is ? 'is-on' : '' }, el('button', { type: 'button', class: 's-thing-name', 'aria-expanded': String(is), onclick: () => { open = is ? null : p.id; sure = null; draw(); } }, face(p), el('b', {}, p.name), el('span', {}, lived(p))), is && el('div', { class: 's-controls' },
        p.text && el('p', { class: 's-prose s-pre' }, p.text),
        el('div', { class: 's-stack' }, btn(say('A quiet moment for them', 'Un momento de calma por esta persona'), () => moment(p), { class: 's-act' }), btn(say('Light a candle for them', 'Encender una vela por esta persona'), () => lightFor(p)), btn(say('Set a picture frame on your altar', 'Poner un marco en tu altar'), () => setOut(p, 'frame')), btn(say('Set a memorial candle on your altar', 'Poner una vela conmemorativa en tu altar'), () => setOut(p, 'memorial'))),
        el('div', { class: 's-row' }, btn(t('Edit'), () => edit(p), { class: 's-link' }), btn(t('Delete'), () => { sure = p.id; draw(); app.querySelector('.s-ask .s-act')?.focus(); }, { class: 's-link' })),
        sure === p.id && ui.ask(`${say('Remove this page and its dates?', '¿Quitar esta página y sus fechas?')} ${p.name}`, say('Yes, remove it', 'Sí, quitarla'), t('Keep it'), () => drop(p), () => { sure = null; draw(); }))); })) : el('p', { class: 's-hint' }, say('Nobody yet.', 'Nadie todavía.')),
      el('div', { class: 's-stack' }, btn(say('Add someone', 'Añadir a alguien'), () => edit(), { class: all().length ? '' : 's-act' })),
      el('p', { class: 's-hint' }, say('Only this browser has these pages. They are not sent to us, not searched by Theia, and never appear on the site’s own memorial wall. They are not locked, so anyone who uses this browser could open them.', 'Solo este navegador tiene estas páginas. No se nos envían, Theia no las busca y nunca aparecen en el muro conmemorativo del sitio. No están cerradas con llave, así que cualquiera que use este navegador podría abrirlas.'))],
    form: () => { if (!form) { view = { at: 'list' }; return VIEW.list(); } const f = form; return [btn([ui.icon('leave'), t('People you remember')], () => { form = null; go('list', 'h2'); }, { class: 's-link s-back' }), el('h3', { class: 's-view', tabindex: -1 }, f.of ? say('Change this page', 'Cambiar esta página') : say('Someone you remember', 'Alguien a quien recuerdas')),
      el('form', { class: 's-remind r-form', onsubmit: keep }, el('label', { class: 's-field' }, t('Name'), el('input', { name: 'who', maxlength: 80, autocomplete: 'off', value: f.name, oninput: e => { f.name = e.target.value; } })),
        when(say('Born, if you know', 'Nació, si lo sabes'), 'born', f.born), when(say('Died, if you know', 'Murió, si lo sabes'), 'died', f.died),
        el('label', { class: 's-field' }, t('A few words, if you like'), el('textarea', { name: 'words', rows: 4, maxlength: 1200, oninput: e => { f.text = e.target.value; }, value: f.text })),
        el('div', { class: 's-row r-photo' }, face(f), el('label', { class: 's-file' }, f.photo ? say('Choose another photograph', 'Elegir otra fotografía') : say('Add a photograph', 'Añadir una fotografía'), el('input', { type: 'file', accept: 'image/*', onchange: e => { const x = e.target.files[0]; e.target.value = ''; if (x) photo(x); } })), f.photo && btn(say('Take it out', 'Quitarla'), () => { delete f.photo; draw(); }, { class: 's-link' })),
        el('button', { class: 's-act' }, t('Save'))), el('p', { class: 's-hint' }, say('Leave out whatever you do not know. A day and a month are enough for it to come round each year.', 'Deja fuera lo que no sepas. Con el día y el mes basta para que vuelva cada año.'))]; }
  };

  /* ---------- The session ---------- */
  let at = null, steps = [], ask = 0, turn = 0, text = '', page = null, own = null, long = 60, left = 60, clock = null, last = 0;
  const on = () => at !== null;
  function whom() {  // Someone of the visitor's own whose day it is, then a day that people keep together, then one of the people in this archive, a different one each day
    const list = [], d = new Date(); if (own) return [{ own }];
    for (const p of all()) { const m = marks(p, d.getFullYear(), d.getMonth()).find(x => x.day === now()); if (m) list.push({ own: p, why: m.small }); }
    if (F) { for (const x of F.days) if (key(dayOf(x.on)) === now()) list.push({ day: x, event: F.events.find(e => e.id === x.event) }); list.push(...[...F.people].sort((a, b) => a.id < b.id ? -1 : 1).map((_, i, l) => ({ person: round(l, dayNumber(d) * 7 + i) }))); }
    return list;
  }
  function step(n) { at = n; if (steps[n] === 'quiet') left = long; tick(); draw(); show(); }
  function begin(kinds, p) { steps = kinds; own = p || null; ask = dayNumber(new Date()); turn = 0; text = ''; page = null; if (!own) names(); step(0); }
  const moment = p => { ui.close(); begin(['who', 'quiet', 'end'], p); };
  function write() {  // What was written goes to the journal, once, as a page like any other
    const words = text.trim(), l = S().entries, i = page ? l.findIndex(x => x.key === page) : -1; if (!words) return; const title = say(...round(ASKS, ask)), e = entry({ ...(i >= 0 ? l[i] : {}), kind: 'reflection', title, when: now(), text: words });
    if (i >= 0) l.splice(i, 1, e); else { if (l.length >= MOST_ENTRIES) return toast(say('Your journal is full, so this page was not kept.', 'Tu diario está lleno, así que esta página no se guardó.')); l.unshift(e); } page = e.key; save();
  }
  function end() { if (!on()) return; write(); at = null; own = null; clearInterval(clock); draw(); ui.home(); }
  const time = n => `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, '0')}`;
  function tick() {  // By the real time that passes. It waits while someone reads.
    clearInterval(clock); if (!on() || steps[at] !== 'quiet' || !long) return; last = performance.now();
    clock = setInterval(() => { const n = performance.now(); if (!ui.reading()) left = Math.max(0, left - (n - last) / 1000); last = n; const c = app.querySelector('.s-now .s-clock'); if (c) c.textContent = time(Math.ceil(left)); if (!left) { clearInterval(clock); draw(); live(t('The time is up. Stay as long as you like.')); } }, 1000);
  }
  const foot = (label = t('Next')) => el('div', { class: 's-steps' }, at > 0 && btn(t('Back'), () => { write(); step(at - 1); }, { class: 's-link' }), btn(label, () => { write(); step(at + 1); }, { class: 's-act s-next' }));
  const STEP = {
    ask: () => [el('h2', { tabindex: -1 }, say(...round(ASKS, ask))), el('label', { class: 's-field' }, say('Write a few lines, or only think about it', 'Escribe unas líneas, o solo piénsalo'), el('textarea', { rows: 4, maxlength: 4000, value: text, oninput: e => { text = e.target.value; } }), el('small', {}, say('What you write is kept in your journal, in this browser only.', 'Lo que escribas se guarda en tu diario, solo en este navegador.'))),
      !text && el('div', { class: 's-row' }, btn(say('Another question', 'Otra pregunta'), () => { if (app.querySelector('.s-now textarea')?.value) return; ask++; draw(); show(); }, { class: 's-link' })), foot(t('Next, or skip'))],
    who: () => { const l = whom(), x = l.length && round(l, turn); if (!x) return [el('h2', { tabindex: -1 }, say('Someone to remember', 'Alguien a quien recordar')), el('p', { class: lost ? 's-warn' : 's-hint' }, t(lost ? 'The names did not load. Check your connection and try again.' : 'Opening the names')), lost && btn(t('Try again'), () => { lost = false; names(); draw(); }), foot(t('Next, or skip'))];
      const other = l.length > 1 && btn(say('Someone else', 'Otra persona'), () => { turn++; draw(); show(); }, { class: 's-link' });
      if (x.own) { const p = x.own; return [el('h2', { tabindex: -1 }, p.name), el('p', { class: 's-kind' }, x.why || lived(p)), el('div', { class: 'r-who' }, face(p), p.text && el('p', { class: 's-say s-pre' }, p.text)), el('div', { class: 's-row' }, btn(say('Light a candle for them', 'Encender una vela por esta persona'), () => lightFor(p), { class: 's-do' }), other), foot(t('Next, or skip'))]; }
      const p = x.person, e = x.event, name = p ? p.name : say(x.day.name, x.day.es), id = p ? 'person:' + p.id : e && 'event:' + e.id;
      return [el('h2', { tabindex: -1 }, name), el('p', { class: 's-kind' }, p ? p.years : t('Today')), el('p', { class: 's-say', lang: EN(p ? p.line : x.day.text) }, p ? p.line : x.day.text), !p && el('p', { class: 's-hint' }, el('a', { href: x.day.source[2], target: '_blank', rel: 'noopener' }, x.day.source[1])),
        el('div', { class: 's-row' }, btn(p ? say('Light a candle for them', 'Encender una vela por esta persona') : t('Light a candle'), () => light(p ? { kind: 'person', of: p.id, name: p.name } : e ? { kind: 'event', of: e.id, name: e.name } : { kind: 'lost' }, p ? p.name : e ? e.name : t('Everyone whose name is lost')), { class: 's-do' }), id && el('a', { class: 's-link', href: p ? `people/${p.page || p.id}.html` : `events/${e.id}.html`, target: '_blank' }, t(p ? 'Read their story' : 'What happened')), other), foot(t('Next, or skip'))]; },
    quiet: () => [el('h2', { tabindex: -1 }, own ? `${say('A quiet moment for', 'Un momento de calma por')} ${own.name}` : say('A quiet moment', 'Un momento de calma')), el('p', { class: 's-say' }, say('Look at a flame, or close your eyes. There is nothing you have to do.', 'Mira una llama o cierra los ojos. No tienes que hacer nada.')),
      long > 0 && el('p', { class: 's-time' }, el('span', { class: 's-clock', role: 'timer' }, time(Math.ceil(left))), !left && el('span', {}, t('The time is up. Stay as long as you like.'))), choice(t('How long'), 'day-long', [1, 3, 5, 0].map(n => [String(n), n ? `${n} min` : t('No timer')]), String(long / 60), v => { long = left = v * 60; tick(); draw(); }), foot(!long || !left ? t('Next') : t('Next, or skip'))],
    end: () => [el('h2', { tabindex: -1 }, own ? say('That is the end', 'Eso es todo') : say('That is all for today', 'Eso es todo por hoy')), el('p', { class: 's-hint' }, [page && say('Your page is in your journal.', 'Tu página está en tu diario.'), say('We keep no record of whether you come. There is nothing to catch up on.', 'No anotamos si vienes. No hay nada pendiente.')].filter(Boolean).join(' ')),
      el('div', { class: 's-steps' }, page && btn(t('Your journal'), () => { end(); ui.journal(); }, { class: 's-link' }), !own && btn(t('People you remember'), () => { end(); ui.open('people'); }, { class: 's-link' }), btn(t('Finish'), end, { class: 's-act s-next' }))]
  };
  const card = () => on() ? el('section', { class: `s-now is-welcome is-today d-at-${steps[at]}`, 'aria-label': own ? say('A quiet moment', 'Un momento de calma') : say('A session for today', 'Una sesión para hoy') }, el('header', {}, el('p', {}, steps[at] === 'end' ? '' : `${at + 1} ${t('of')} ${steps.length - 1}`), iconBtn('close', t('End now'), end)), STEP[steps[at]]().filter(Boolean)) : null;

  return { on, card, timing: () => on() && steps[at] === 'quiet' && long > 0 && left > 0, begin: () => begin(['ask', 'who', 'quiet', 'end']), panel: () => VIEW[view.at](), show(id) { view = { at: 'list' }; open = id || null; },
    esc() { if (on()) { end(); return true; } return false; }, back() { if (view.at === 'list') return false; form = null; go('list', 'h2'); return true; }, reset() { if (on()) { write(); at = null; own = null; clearInterval(clock); } view = { at: 'list' }; open = form = sure = null; }, moved() { if (form?.of && !all().includes(form.of)) form.of = null; } };
}
