// The exhibition page: the controls around the film, and its three ways of looking (Watch, Explore, Investigate). scripts/build_museum.py wrote the page; without this script it is still a full, readable text.
import { Timeline, clamp, clockText } from './timeline.js';
import { Clock } from './clock.js';
import { Stage } from './stage.js';
import { store } from './store.js';
import { viewer } from './viewer.js';

const R = window.OAResearch, $ = id => document.getElementById(id), all = (q, el = document) => [...el.querySelectorAll(q)], root = $('mu-screen'), base = root.dataset.base;
const lang = () => R.lang(), tr = R.tr, esc = R.esc, id = root.dataset.film, set = store.settings();
const quiet = matchMedia('(prefers-reduced-motion: reduce)'), still = () => set.still ?? (quiet.matches || document.documentElement.classList.contains('oa-reduce-motion'));
const light = () => document.documentElement.classList.contains('oa-lite') || innerWidth < 700;

if (lang() === 'es') all('[data-es]').forEach(el => { el.textContent = el.dataset.es; });
for (const at of ['label', 'placeholder', 'content']) all(`[data-es-${at}]`).forEach(el => { if (lang() === 'es') { el.setAttribute(at === 'label' ? 'aria-label' : at, el.getAttribute(`data-es-${at}`)); if (at === 'label' && el.title) el.title = el.dataset.esLabel; } });
document.documentElement.lang = lang();

const [film, timing] = await Promise.all([fetch(root.dataset.src).then(r => r.json()), fetch(root.dataset.timing).then(r => r.json())]);
let line, mode = 'watch', dirty = true, looping = 0, left = null, shownScene = null, shownShot = null, shownCap = null, shownClaim = null, saved = store.get(id), journey = film.journeys.find(j => j.id === saved.journey) || film.journeys[0], began = false;
const stats = { frames: 0, slow: 0, worst: 0, missing: [], drift: 0, enter: [] };  // read by scripts/test_museum.mjs
const redraw = () => { dirty = true; if (!looping) looping = requestAnimationFrame(loop); };
const ctx = { film, base, lang, still, light, stats, redraw, width: () => stage?.width || root.clientWidth || 1000, flat: () => set.flat || light(), missing: k => { stats.missing.push(k); } };
let stage = null; stage = new Stage($('mu-stage'), ctx);
const clock = new Clock({ soundURL: s => `${base}assets/museum/${id}/${lang()}/${s.id}.mp3?v=${s.words}`, onchange, onnotice: why => { say(why === 'blocked' ? tr('The browser is holding back the sound. The subtitles go on. Press Voice to try again.', 'El navegador retiene el sonido. Los subtítulos siguen. Pulsa Voz para volver a intentarlo.') : tr('The voice could not be loaded. The film goes on with subtitles.', 'No se pudo cargar la voz. La película sigue con subtítulos.')); paint(); } });

/* ---------- One frame ---------- */
function loop(now) {
  looping = 0; const t0 = performance.now(); clock.tick(now); frame(); dirty = false;
  if (clock.playing) { const took = performance.now() - t0; stats.frames++; stats.worst = Math.max(stats.worst, took); if (took > 16) stats.slow++; stats.drift = Math.max(stats.drift, Math.abs(clock.speaks ? clock.drift : 0)); looping = requestAnimationFrame(loop); }
}
function frame() {
  const m = line.at(clock.t), { scene, local, at, i } = m;
  if (shownScene !== scene) enter(scene, i);
  const now = stage.render(line, m, clock.playing);
  if (now && now !== shownShot) { shownShot = now; tag(now.shot); }
  const cap = line.caption(scene, local), text = cap ? cap[2] : '';
  if (text !== shownCap) { shownCap = text; $('mu-caption').firstElementChild.textContent = text; }
  const name = $('mu-name'), o = began && !now?.shot.title ? Math.min(clamp((local - .3) / .6), clamp((4.4 - local) / .7)) : 0; name.style.opacity = o; name.hidden = !o;
  $('mu-filmname').style.opacity = now?.shot.title && began ? clamp((at - now.shot.at) * 5) : 0;
  const claim = scene.data.claims.filter(c => c.line <= at).pop() || null; if (claim !== shownClaim) { shownClaim = claim; evidence(claim); }
  const bar = $('mu-time'); if (document.activeElement !== bar || clock.playing || +bar.value !== clock.t) bar.value = clock.t;
  bar.style.setProperty('--p', clock.t / line.total * 100 + '%'); const said = clockText(clock.t) + ' / ' + clockText(line.total); if ($('mu-clock').textContent !== said) { $('mu-clock').textContent = said; bar.setAttribute('aria-valuetext', `${scene.data.title[lang()]}, ${clockText(clock.t)} ${tr('of', 'de')} ${clockText(line.total)}`); }
  root.classList.toggle('is-waiting', clock.waiting);
  const n = Math.floor(at); all('.mu-line.is-now').forEach(l => { if (l.dataset.mark !== scene.id + '.' + n) l.classList.remove('is-now'); }); document.querySelector(`[data-mark="${scene.id}.${n}"]`)?.classList.add('is-now');
}
function enter(scene, i) {
  const t0 = performance.now(), before = shownScene; shownScene = scene; shownShot = null; const next = line.scenes[i + 1], now = stage.set(scene);
  stage.keep([scene, next]); now.ready.then(() => { stats.enter.push(Math.round(performance.now() - t0)); if (shownScene === scene) redraw(); });
  setTimeout(() => { if (shownScene === scene && began && next) { stage.set(next); clock.prepare(next); } }, before ? 1500 : 3000);  // the next scene, once this one is running
  const d = scene.data, l = lang(), ch = film.chapters.find(c => c.id === d.chapter);
  $('mu-name').innerHTML = `<span>${esc(ch.title[l])}</span><b>${esc(d.title[l])}</b>`;
  $('mu-care').hidden = !d.care; if (d.care) { $('mu-care').firstElementChild.textContent = d.care[l]; $('mu-hide').hidden = !d.shots.some(s => s.sensitive); }
  $('mu-now').innerHTML = `<div><p class="mu-kind">${esc(ch.title[l])} · ${tr('scene', 'escena')} ${scene.n + 1} ${tr('of', 'de')} ${film.scenes.length}</p><h2>${esc(d.title[l])}</h2><p>${esc(d.purpose[l])}</p>${d.related.length ? `<p class="mu-row">${d.related.map(r => `<a href="${base + esc(r[0])}">${esc(r[l === 'es' ? 2 : 1])}</a>`).join(' ')}</p>` : ''}</div>
    <div><h3>${tr('In plain words', 'En palabras sencillas')}</h3><p>${esc(d.plain[l])}</p></div><div><h3>${tr('Go deeper', 'Para profundizar')}</h3><p>${esc(d.deeper[l])} ${cites(d.deeperSrc)}</p></div>`;
  all('[data-go]').forEach(b => { if (b.dataset.go.split('.')[0] === d.id) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
  all('.mu-claims article').forEach(a => { a.classList.toggle('is-here', a.dataset.scene === d.id); });
  $('mu-noclaim').hidden = !!d.claims.length;
  if (began && !saved.seen.includes(d.id)) { saved.seen = [...saved.seen, d.id]; keep(); }
}
const cites = ids => (ids || []).map(k => `<a class="mu-cite" href="${esc(film.sources[k].url)}" target="_blank" rel="noopener" title="${esc(film.sources[k].title)}">${esc(film.sources[k].publisher)}</a>`).join(' ');
const KINDS = { object: tr('Original object', 'Objeto original'), site: tr('Photograph', 'Fotografía'), replica: tr('Replica', 'Réplica'), diagram: tr('Our drawing', 'Nuestro dibujo'), reconstruction: tr('Our reconstruction', 'Nuestra reconstrucción'), map: tr('Map', 'Mapa') };
function facts(shot) {  // what is on the screen, in words
  const l = lang();
  if (shot.type === 'photo') { const p = film.pictures[shot.img]; return { kind: p.kind, title: shot.label?.[l] || '', alt: p.alt[l], credit: `<a href="${esc(p.link)}" target="_blank" rel="noopener">${esc(p.credit)}</a>, ${esc(p.license)}` }; }
  if (shot.type === 'map') return { kind: 'map', title: shot.marks.map(m => m.text[l]).join(', '), alt: tr('A map that moves to ', 'Un mapa que se desplaza hasta ') + shot.marks.map(m => m.text[l]).join(tr(' and ', ' y ')) + '.', credit: 'Natural Earth' };
  const solid = shot.type === 'model' && !ctx.flat(), d = film.drawings[shot.type === 'model' && !solid ? shot.alt : shot.name]; return { kind: d.kind, title: d.title[l], alt: d.alt[l], credit: tr('Our own work', 'Trabajo propio') };
}
function tag(shot) {
  const f = facts(shot), hard = shot.sensitive && !set.hard;
  $('mu-tag').innerHTML = `<b class="is-${f.kind}">${KINDS[f.kind]}</b> <span>${esc(f.title)}</span>`; $('mu-credit').innerHTML = `<b>${esc(f.title)}</b>${tr('Picture', 'Imagen')}: ${f.credit}`; $('mu-tell').textContent = f.alt; $('mu-hidden').hidden = !hard; if (hard) $('mu-hidden').textContent = tr('Picture hidden. It shows: ', 'Imagen oculta. Muestra: ') + f.alt;
}
const STRENGTH = { strong: tr('Strong evidence', 'Pruebas sólidas'), moderate: tr('Good evidence, some doubt', 'Buenas pruebas, alguna duda'), contested: tr('Contested', 'En disputa'), unknown: tr('Unknown', 'Se desconoce') };
const SHORT = { strong: tr('strong', 'sólidas'), moderate: tr('good, some doubt', 'buenas, con dudas'), contested: tr('contested', 'en disputa'), unknown: tr('unknown', 'se desconoce') };
function evidence(c) {
  const b = $('mu-evidence'); b.hidden = !c; if (c) b.innerHTML = `<i class="is-${c.strength}"></i><span><span>${tr('Evidence', 'Pruebas')}: </span>${SHORT[c.strength]}</span>`;
  const n = c && film.scenes.find(s => s.claims.includes(c)).claims.indexOf(c); all('.mu-claims article').forEach(a => a.classList.toggle('is-now', !!c && a.classList.contains('is-here') && +a.dataset.n === n));
}

/* ---------- Moving about ---------- */
function onchange(what) {
  if (what === 'play') { began = true; $('mu-poster').hidden = true; $('mu-end').hidden = true; }
  if (what === 'end') { $('mu-end').hidden = false; saved.mark = null; keep(); if (root.contains(document.activeElement)) $('mu-again').focus(); }
  if (what === 'scene-end') ask();
  if (what === 'pause' || what === 'scene') remember();
  if (what === 'seek' && line) $('mu-end').hidden = true;
  paint(); redraw();
}
const mark = () => line.mark(clock.t);
function remember() { if (began) { saved.mark = mark(); keep(); } }
const keep = () => store.set(id, { mark: saved.mark, journey: journey.id, seen: saved.seen, bookmarks: saved.bookmarks });
function go(to, play) {  // to a mark; a scene outside this journey opens the full film
  $('mu-ask').hidden = true; if (line.index(to.scene) < 0) choose('full', to);
  began = true; $('mu-poster').hidden = true; clock.seek(line.time(to) + .001); remember(); if (play && !clock.playing) clock.play();
}
function step(n) { $('mu-ask').hidden = true; const m = line.at(clock.t), back = n < 0 && m.local > 3 ? 0 : n, s = line.scenes[clamp(m.i + back, 0, line.scenes.length - 1)]; began = true; $('mu-poster').hidden = true; clock.seek(s.start + .001); remember(); }
function toggle() { $('mu-ask').hidden = true; clock.playing ? clock.pause() : (mode !== 'watch' && show('watch', true), clock.play()); }
function choose(j, at) {
  const here = at || (line && mark()); journey = film.journeys.find(x => x.id === j) || film.journeys[0]; line = new Timeline(film, timing, lang(), journey.scenes ? journey : null);
  let t = here ? line.time(here) : 0; if (t === null) { const from = film.scenes.findIndex(s => s.id === here.scene), s = line.scenes.find(x => x.n > from) || line.scenes[0]; t = s.start; }
  shownScene = null; clock.use(line, t); const bar = $('mu-time'); bar.max = line.total;
  $('mu-ticks').innerHTML = line.scenes.map((s, n) => `<i class="${n && s.data.chapter !== line.scenes[n - 1].data.chapter ? 'is-chapter' : ''}" style="left:${s.start / line.total * 100}%"></i>`).join('');
  all('[data-journey]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.journey === journey.id))); $('set-journey').value = journey.id;
}
function ask() {  // after a scene, when the film is shown to a class
  const s = line.at(clock.t).scene, q = film.guide.watch.find(w => w.scene === s.id); $('mu-ask').hidden = false;
  $('mu-ask').innerHTML = `<div><p class="mu-kind">${tr('Pause and talk', 'Pausa para conversar')}</p><p>${esc(q ? q.q[lang()] : tr('What was found? What did people do? What may they have believed?', '¿Qué se encontró? ¿Qué hizo la gente? ¿Qué quizá creían?'))}</p><button type="button" class="btn primary" id="mu-onward">${tr('Next scene', 'Escena siguiente')}</button></div>`;
  $('mu-onward').onclick = () => { step(1); clock.play(); }; $('mu-onward').focus();
}
function show(to, stay) {
  if (to !== mode && to !== 'watch') { left = mark(); if (clock.playing) clock.pause(); }
  if (to !== mode && to === 'watch' && left && !stay) { const d = Math.abs((line.time(left) ?? clock.t) - clock.t); $('mu-return').hidden = d < 2; $('mu-return').textContent = tr('Back to where you were watching, ', 'Volver a donde estabas, ') + clockText(line.time(left) ?? 0); } else $('mu-return').hidden = true;
  mode = to; document.body.dataset.mode = to; all('[role=tab]').forEach(b => { const on = b.dataset.mode === to; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; $(b.getAttribute('aria-controls')).hidden = !on; }); redraw();
}
function paint() {
  const p = clock.playing, b = $('mu-play'); b.setAttribute('aria-label', p ? tr('Pause', 'Pausar') : tr('Play', 'Reproducir')); b.classList.toggle('is-on', p); root.classList.toggle('is-playing', p);
  $('mu-voice').setAttribute('aria-pressed', String(clock.speaks)); $('mu-cc').setAttribute('aria-pressed', String(set.captions)); $('mu-caption').hidden = !set.captions; $('mu-tell').hidden = !set.describe; $('mu-stage').classList.toggle('hide-hard', !set.hard);
}
let timer; function say(text) { $('mu-say').textContent = text; clearTimeout(timer); timer = setTimeout(() => { $('mu-say').textContent = ''; }, 6000); }
const share = () => { const m = mark(); return location.href.split('#')[0] + `#scene=${m.scene}&at=${m.at.toFixed(2)}`; };
function marks() {
  const l = lang(), list = saved.bookmarks; $('mu-marks').innerHTML = list.length ? list.map((b, n) => `<li><button type="button" class="mu-link" data-go="${esc(b.scene)}.${b.at}">${esc(film.scenes.find(s => s.id === b.scene)?.title[l] || '')}, ${tr('line', 'línea')} ${Math.floor(b.at) + 1}</button><button type="button" class="mu-link" data-drop="${n}" aria-label="${tr('Remove this bookmark', 'Quitar este marcador')}">×</button></li>`).join('') : `<li>${tr('None yet. “Bookmark” keeps the moment on the screen.', 'Aún no hay. «Marcar» guarda el momento que está en pantalla.')}</li>`;
}

/* ---------- Controls ---------- */
const save = () => { store.setSettings(set); paint(); redraw(); };
const full = () => document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen ? root.requestFullscreen().catch(() => root.classList.toggle('is-full')) : root.classList.toggle('is-full');  // iPhones have no full screen for pages: fill the window instead
const click = {
  play: toggle, prev: () => step(-1), next: () => step(1), cc: () => { set.captions = !set.captions; save(); }, full, again: () => { clock.seek(0); clock.play(); },
  voice: () => { const on = !clock.speaks; set.voice = on; clock.setVoice(on); save(); },
  evidence: () => { show('investigate'); $('panel-investigate').scrollIntoView({ block: 'nearest', behavior: still() ? 'auto' : 'smooth' }); document.querySelector('.mu-claims .is-now')?.focus({ preventScroll: false }); },
  return: () => { const l = left; left = null; $('mu-return').hidden = true; go(l); }, skip: () => step(1), hide: () => { set.hard = !set.hard; $('set-hard').checked = set.hard; save(); shownShot = null; $('mu-hide').textContent = set.hard ? tr('Hide the picture', 'Ocultar la imagen') : tr('Show the picture', 'Mostrar la imagen'); },
  bookmark: () => { const m = mark(); if (!saved.bookmarks.some(b => b.scene === m.scene && Math.abs(b.at - m.at) < .2)) saved.bookmarks = [...saved.bookmarks, m]; const ok = keep(); marks(); say(ok ? tr('Bookmarked in this browser.', 'Marcado en este navegador.') : tr('This browser does not keep bookmarks.', 'Este navegador no guarda marcadores.')); },
  link: () => { const u = share(); (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(() => say(tr('Link to this moment copied.', 'Enlace a este momento copiado.')), () => prompt(tr('Link to this moment', 'Enlace a este momento'), u)); },
  forget: () => { store.forget(id); saved = store.get(id); marks(); say(tr('Your place and bookmarks were erased from this browser.', 'Se borraron de este navegador tu lugar y tus marcadores.')); },
  class: () => { set.each = clock.stopEach = true; $('set-each').checked = true; root.classList.add('is-class'); full(); clock.play(); },
};
for (const k in click) $('mu-' + k)?.addEventListener('click', click[k]);
$('mu-stage').addEventListener('click', e => { if (began && !e.target.closest('button,a,.mu-ask,.mu-end,.mu-poster')) toggle(); });
$('mu-time').addEventListener('input', e => { began = true; $('mu-poster').hidden = true; $('mu-ask').hidden = true; clock.seek(+e.target.value); });
$('mu-time').addEventListener('change', remember);
document.addEventListener('click', e => {
  const b = e.target.closest('[data-go],[data-journey],[data-object],[data-drop],[data-start]'); if (!b) return;
  if (b.dataset.drop) { saved.bookmarks = saved.bookmarks.filter((_, n) => n !== +b.dataset.drop); keep(); marks(); return; }
  if (b.dataset.object) { e.preventDefault(); if (clock.playing) clock.pause(); look(b.dataset.object, b); return; }
  if (b.dataset.start) { e.preventDefault(); if (b.dataset.start === 'explore') return show('explore'); if (b.dataset.start === 'resume') { clock.play(); return; } choose(b.dataset.start, { scene: film.scenes[0].id, at: 0 }); clock.seek(0); show('watch', true); clock.play(); return; }
  if (b.dataset.journey) { choose(b.dataset.journey); keep(); return; }
  e.preventDefault(); const [s, ...rest] = b.dataset.go.split('.'); go({ scene: s, at: parseFloat(rest.join('.')) || 0 }, mode === 'watch' && !b.closest('.mu-words-panel')); if (mode !== 'investigate' || !b.closest('.mu-claims')) root.scrollIntoView({ block: 'nearest', behavior: still() ? 'auto' : 'smooth' });
});
const tabs = all('[role=tab]'); tabs.forEach((b, n) => { b.addEventListener('click', () => show(b.dataset.mode)); b.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const t = tabs[(n + d + tabs.length) % tabs.length]; t.focus(); show(t.dataset.mode); e.preventDefault(); } }); });
const bind = (name, get, put) => { const el = $('set-' + name), box = el.type === 'checkbox'; if (box) el.checked = get(); else el.value = get(); el.addEventListener('change', () => { put(box ? el.checked : el.value); save(); }); };
bind('rate', () => set.rate, v => { set.rate = +v; clock.setRate(set.rate); }); bind('volume', () => set.volume, v => { set.volume = +v; clock.setVolume(set.volume); });
bind('still', () => still(), v => { set.still = v; }); bind('flat', () => set.flat, v => { set.flat = v; const t = clock.t; stage.keep([]); shownScene = null; clock.seek(t); });
bind('hard', () => set.hard, v => { set.hard = v; shownShot = null; }); bind('each', () => set.each, v => { set.each = clock.stopEach = v; }); bind('describe', () => set.describe, v => { set.describe = v; });
bind('journey', () => journey.id, v => { choose(v); keep(); }); $('set-lang').value = lang(); $('set-lang').addEventListener('change', e => { remember(); if (R.write(R.keys.lang, e.target.value)) location.reload(); });
const keys = { ' ': toggle, k: toggle, j: () => clock.seek(clock.t - 10), l: () => clock.seek(clock.t + 10), n: click.next, p: click.prev, c: click.cc, m: click.voice, f: full, e: () => click.evidence(), b: click.bookmark };
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || look.box?.open || e.target.closest('input:not([type=range]),select,textarea,[contenteditable]')) return;
  if (e.key === 'Escape' && root.classList.contains('is-full')) return root.classList.remove('is-full');
  if (e.key === ' ' && e.target.closest('button,a,summary')) return;
  if (!root.contains(e.target) && e.target !== document.body) return;
  const f = keys[e.key.toLowerCase()]; if (f) { e.preventDefault(); began = true; $('mu-poster').hidden = true; f(); }
});
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) root.classList.remove('is-class'); stage.measure(); redraw(); });
addEventListener('pagehide', remember); document.addEventListener('visibilitychange', () => { if (document.hidden) remember(); else redraw(); });

/* ---------- Search in the words of the film ---------- */
const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
$('mu-find').addEventListener('input', e => {
  const q = plain(e.target.value.trim()); let n = 0;
  all('.mu-script section').forEach(s => { let any = false; all('.mu-line', s).forEach(l => { const hit = !q || plain(l.textContent).includes(q); l.hidden = !hit; any ||= hit; if (hit) n++; }); s.hidden = !any; });
  $('mu-found').textContent = q ? n + ' ' + (n === 1 ? tr('line', 'línea') : tr('lines', 'líneas')) : '';
});

/* ---------- Objects ---------- */
const box = viewer({ film, base, lang, tr, esc, open: { film: o => go({ scene: o.scene, at: o.at }), object: o => look(o), closed: () => { if (/object=/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search); look.from?.focus(); look.from = null; } } });
function look(o, from) { if (from) look.from = from; if (box.show(o)) history.replaceState(null, '', '#object=' + o); }
look.box = box;

/* ---------- Links to a moment ---------- */
function follow() {
  const h = new URLSearchParams(location.hash.slice(1)); let done = false;
  if (h.get('journey') && film.journeys.some(j => j.id === h.get('journey'))) choose(h.get('journey'));
  if (film.scenes.some(s => s.id === h.get('scene'))) { go({ scene: h.get('scene'), at: clamp(parseFloat(h.get('at')) || 0, 0, 99) }); done = true; }
  if (['watch', 'explore', 'investigate'].includes(h.get('mode'))) show(h.get('mode'));
  if (h.get('object')) look(h.get('object'));
  const part = location.hash.length > 1 ? $(location.hash.slice(1)) : null, fold = part?.closest('details') || part?.querySelector('details'); if (fold) { fold.open = true; part.scrollIntoView(); done = true; }  // #guide, #script, #source-…
  return done;
}
clock.voice = set.voice; clock.rate = set.rate; clock.setRate(set.rate); clock.setVolume(set.volume); clock.stopEach = set.each;
choose(journey.id, saved.mark || { scene: film.scenes[0].id, at: 0 }); marks(); paint(); show('watch', true);
if (!follow() && saved.mark && clock.t > 5) { const b = $('mu-resume'); b.hidden = false; b.querySelector('span').textContent = clockText(clock.t); }
addEventListener('hashchange', follow); document.body.dataset.ready = 'yes';
window.oaMuseum = { clock, stage, stats, film, get line() { return line; }, mark, go, frame: () => frame(), show };
