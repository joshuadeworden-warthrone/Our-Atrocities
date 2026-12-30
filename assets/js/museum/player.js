// The exhibition page: the controls around the film, and its three ways of looking (Watch, Explore, Investigate). scripts/build_museum.py wrote the page; without this script it is still a full, readable text.
import { Timeline, clamp, clockText } from './timeline.js';
import { Clock } from './clock.js';
import { Stage } from './stage.js';
import { store } from './store.js';
import { viewer } from './viewer.js';
import { Ambience } from './ambience.js';
import { lens as makeLens, SORTS } from './lens.js';
import { ruler } from './ruler.js';

const R = window.OAResearch, $ = id => document.getElementById(id), all = (q, el = document) => [...el.querySelectorAll(q)], root = $('mu-screen'), base = root.dataset.base;
const lang = () => R.lang(), tr = R.tr, esc = R.esc, id = root.dataset.film, set = store.settings();
const quiet = matchMedia('(prefers-reduced-motion: reduce)'), still = () => set.still ?? (quiet.matches || document.documentElement.classList.contains('oa-reduce-motion'));
const light = () => document.documentElement.classList.contains('oa-lite') || innerWidth < 700;

if (lang() === 'es') all('[data-es]').forEach(el => { el.textContent = el.dataset.es; });
for (const at of ['label', 'placeholder', 'content']) all(`[data-es-${at}]`).forEach(el => { if (lang() === 'es') { el.setAttribute(at === 'label' ? 'aria-label' : at, el.getAttribute(`data-es-${at}`)); if (at === 'label' && el.title) el.title = el.dataset.esLabel; } });
document.documentElement.lang = lang();

const [film, timing] = await Promise.all([fetch(root.dataset.src).then(r => r.json()), fetch(root.dataset.timing).then(r => r.json())]);
let line, before = null, resume = false, mode = 'watch', dirty = true, looping = 0, left = null, shownScene = null, shownShot = null, shownCap = null, shownClaim = null, saved = store.get(id), journey = film.journeys.find(j => j.id === saved.journey) || film.journeys[0], began = false;
const stats = { frames: 0, slow: 0, worst: 0, missing: [], drift: 0, enter: [] };  // read by scripts/test_museum.mjs
const redraw = () => { dirty = true; if (!looping) looping = requestAnimationFrame(loop); };
const ctx = { film, base, lang, still, light, stats, redraw, width: () => stage?.width || root.clientWidth || 1000, flat: () => set.flat || document.documentElement.classList.contains('oa-lite'), missing: k => { stats.missing.push(k); }, playing: () => clock.playing && !clock.waiting, rate: () => set.rate,
  drawings: film.drawn ? (await import(`./drawings-${film.drawn}.js`)).DRAWINGS : null };
let stage = null; stage = new Stage($('mu-stage'), ctx);
const clock = new Clock({ soundURL: s => `${base}assets/museum/${id}/${lang()}/${s.id}.mp3?v=${s.words}`, onchange, onnotice: why => { say(why === 'blocked' ? tr('The browser is holding back the sound. The subtitles go on. Press Voice to try again.', 'El navegador retiene el sonido. Los subtítulos siguen. Pulsa Voz para volver a intentarlo.') : tr('The voice could not be loaded. The film goes on with subtitles.', 'No se pudo cargar la voz. La película sigue con subtítulos.')); paint(); } });

const music = new Ambience(); music.on = set.music; music.level = set.musicVolume;
const sound = () => { const c = line && film.chapters.find(c => c.id === line.at(clock.t).scene.data.chapter); clock.playing ? music.play(c) : music.rest(); };

/* ---------- One frame ---------- */
function loop(now) {
  looping = 0; const t0 = performance.now(); clock.tick(now); frame(); dirty = false;
  if (clock.playing) { const took = performance.now() - t0; stats.frames++; stats.worst = Math.max(stats.worst, took); if (took > 16) stats.slow++; stats.drift = Math.max(stats.drift, Math.abs(clock.speaks ? clock.drift : 0)); looping = requestAnimationFrame(loop); }
}
function frame() {
  const m = line.at(clock.t), { scene, local, at, i } = m;
  if (shownScene !== scene) { told = ''; enter(scene, i); }
  const now = set.audio ? stage.shot(line, m) : stage.render(line, m, clock.playing);
  if (now && now !== shownShot) { shownShot = now; tag(now.shot); if (clock.playing && set.describe) tell(scene, now.shot); }
  const cap = line.caption(scene, local), text = cap ? cap[2] : '';
  if (text !== shownCap) { shownCap = text; $('mu-caption').firstElementChild.textContent = text; }
  const name = $('mu-name'), o = began && !now?.shot.title ? Math.min(clamp((local - .3) / .6), clamp((4.4 - local) / .7)) : 0; name.style.opacity = o; name.hidden = !o;
  $('mu-filmname').style.opacity = now?.shot.title && began ? clamp((at - now.shot.at) * 5) : 0;
  const claim = scene.data.claims.filter(c => c.line <= at).pop() || null; if (claim !== shownClaim) { shownClaim = claim; evidence(claim); }
  looking.follow(m, claim, now?.shot);
  const bar = $('mu-time'); if (document.activeElement !== bar || clock.playing || +bar.value !== clock.t) bar.value = clock.t;
  bar.style.setProperty('--p', clock.t / line.total * 100 + '%'); $('mu-frame').style.setProperty('--through', (clock.t / line.total).toFixed(4)); const said = clockText(clock.t) + ' / ' + clockText(line.total); if ($('mu-clock').textContent !== said) { $('mu-clock').textContent = $('mu-dock-time').textContent = said; place(); bar.setAttribute('aria-valuetext', `${scene.data.title[lang()]}, ${clockText(clock.t)} ${tr('of', 'de')} ${clockText(line.total)}`); }
  root.classList.toggle('is-waiting', clock.waiting);
  const n = Math.floor(at); all('.mu-line.is-now').forEach(l => { if (l.dataset.mark !== scene.id + '.' + n) l.classList.remove('is-now'); }); document.querySelector(`[data-mark="${scene.id}.${n}"]`)?.classList.add('is-now');
}
function enter(scene, i) {
  const t0 = performance.now(), before = shownScene; shownScene = scene; shownShot = null; const next = line.scenes[i + 1], now = set.audio ? { ready: Promise.resolve() } : stage.set(scene);
  stage.keep(set.audio ? [] : [scene, next]); if (clock.playing) sound(); now.ready.then(() => { stats.enter.push(Math.round(performance.now() - t0)); if (shownScene === scene) redraw(); });
  setTimeout(() => { if (shownScene === scene && began && next) { if (!set.audio) stage.set(next); clock.prepare(next); } }, before ? 1500 : 3000);  // the next scene, once this one is running
  const d = scene.data, l = lang(), ch = film.chapters.find(c => c.id === d.chapter);
  $('mu-name').innerHTML = `<span>${esc(ch.title[l])}</span><b>${esc(d.title[l])}</b>${ruler(d.when, l, film.scenes.filter(s => s.when && s !== d).map(s => s.when), film.ruler)}`; $('mu-dock-name').textContent = d.title[l]; $('mu-where').textContent = `${tr('Scene', 'Escena')} ${i + 1} ${tr('of', 'de')} ${line.scenes.length} · ${d.title[l]}`;
  if ('mediaSession' in navigator && window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({ title: d.title[l], artist: film.title[l], album: tr('The Virtual Museum', 'El Museo Virtual'), artwork: [{ src: base + thumb(d), type: 'image/webp' }] });
  $('mu-care').hidden = !d.care; if (d.care) { $('mu-care').firstElementChild.textContent = d.care[l]; $('mu-hide').hidden = !d.shots.some(s => s.sensitive); }
  $('mu-now').innerHTML = `<div><p class="mu-kind">${esc(ch.title[l])} · ${tr('scene', 'escena')} ${scene.n + 1} ${tr('of', 'de')} ${film.scenes.length}</p><h2>${esc(d.title[l])}</h2><p>${esc(d.purpose[l])}</p>${d.related.length ? `<p class="mu-row">${d.related.map(r => `<a href="${base + esc(r[0])}">${esc(r[l === 'es' ? 2 : 1])}</a>`).join(' ')}</p>` : ''}</div>
    <div><h3>${tr('In plain words', 'En palabras sencillas')}</h3><p>${esc(d.plain[l])}</p></div><div><h3>${tr('Go deeper', 'Para profundizar')}</h3><p>${esc(d.deeper[l])} ${cites(d.deeperSrc)}</p></div>`;
  all('[data-go]').forEach(b => { if (b.dataset.go.split('.')[0] === d.id) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
  all('.mu-claims article').forEach(a => { a.classList.toggle('is-here', a.dataset.scene === d.id); });
  $('mu-noclaim').hidden = !!d.claims.length; const g = d.globe, way = $('mu-globe'); way.hidden = !g; if (g) { way.lastElementChild.textContent = g.name[l] + tr(' on the globe', ' en el globo'); way.href = globeAt(d, 0); }
  if (began && !saved.seen.includes(d.id)) { saved.seen = [...saved.seen, d.id]; keep(); }
}
// The Historical Atlas opens over the place of this scene, and leads back to the line the visitor left.
const globeAt = (d, at) => `${base}atlas.html#film=${film.id}.${d.id}.${Math.floor(at)}`;
const thumb = d => { if (d.thumb) return d.thumb; const x = d.shots.find(s => s.type === 'photo' && !s.sensitive), p = film.pictures[x ? x.img : film.poster]; return (p.files.find(f => f[1] <= 480) || p.files[p.files.length - 1])[0]; };
const cites = ids => (ids || []).map(k => `<a class="mu-cite" href="${esc(film.sources[k].url)}" target="_blank" rel="noopener" title="${esc(film.sources[k].title)}">${esc(film.sources[k].publisher)}</a>`).join(' ');
const KINDS = { object: tr('Original object', 'Objeto original'), site: tr('Photograph', 'Fotografía'), replica: tr('Replica', 'Réplica'), diagram: tr('Our drawing', 'Nuestro dibujo'), reconstruction: tr('Interpretation: our reconstruction', 'Interpretación: nuestra reconstrucción'), artwork: tr('Interpretation: later artwork', 'Interpretación: obra posterior'), map: tr('Map', 'Mapa'), footage: tr('Film footage', 'Imágenes filmadas') };
function facts(shot) {  // what is on the screen, in words
  const l = lang();
  if (shot.type === 'photo') { const p = film.pictures[shot.img]; return { kind: p.kind, title: shot.label?.[l] || '', alt: p.alt[l], credit: `<a href="${esc(p.link)}" target="_blank" rel="noopener">${esc(p.credit)}</a>, ${esc(p.license)}` }; }
  if (shot.type === 'footage') { const c = film.clips[shot.clip]; return { kind: c.kind, title: shot.label?.[l] || '', alt: c.alt[l], credit: `<a href="${esc(c.link)}" target="_blank" rel="noopener">${esc(c.credit)}</a>, ${esc(c.license)}` }; }
  if (shot.type === 'map') return { kind: 'map', title: shot.marks.map(m => m.text[l]).join(', '), alt: tr('A map that moves to ', 'Un mapa que se desplaza hasta ') + shot.marks.map(m => m.text[l]).join(tr(' and ', ' y ')) + '.', credit: 'Natural Earth' };
  const solid = ['model', 'sky'].includes(shot.type) && !ctx.flat(), d = film.drawings[['model', 'sky'].includes(shot.type) && !solid ? shot.alt : shot.name]; return { kind: d.kind, title: d.title[l], alt: d.alt[l], credit: tr('Our own work', 'Trabajo propio'), src: d.src, guess: d.guess?.[l] };
}
function tag(shot) {
  const f = facts(shot), hard = shot.sensitive && !set.hard, thing = shot.type === 'photo' && !hard && film.objects.find(o => o.img === shot.img), near = $('mu-closer');
  near.hidden = !thing || !began; if (thing) { near.dataset.object = thing.id; near.setAttribute('aria-label', tr('Look closer: ', 'Mirar de cerca: ') + thing.title[lang()]); }
  $('mu-tag').innerHTML = `<b class="is-${f.kind}">${KINDS[f.kind]}</b> <span>${esc(f.title)}</span>`; $('mu-credit').innerHTML = `<b>${esc(f.title)}</b>${tr('Picture', 'Imagen')}: ${f.credit}`; $('mu-tell').textContent = f.alt; $('mu-hidden').hidden = !hard; if (hard) $('mu-hidden').textContent = tr('Picture hidden. It shows: ', 'Imagen oculta. Muestra: ') + f.alt;
}
/* ---------- The pictures, described aloud ---------- */
// The film waits while a second voice says what is on the screen, and goes on by itself. Each picture is described once in a scene. Where the recording is missing the words are still shown under the film.
const teller = new Audio(); let told = '';
const telling = shot => shot.type === 'photo' ? shot.img : shot.type === 'footage' ? shot.clip : shot.type === 'map' ? null : ['model', 'sky'].includes(shot.type) && ctx.flat() ? shot.alt : shot.name;
function tell(scene, shot) {
  const k = telling(shot), n = k && timing.told?.[lang()]?.[k], key = scene.id + ' ' + k; if (!n || told.includes(key + '|') || shot.sensitive && !set.hard) return;
  told += key + '|'; clock.wait(true); teller.muted = false; teller.src = `${base}assets/museum/${id}/${lang()}/told/${n.file}.mp3?v=${n.words}`; teller.volume = set.volume; teller.playbackRate = set.rate; teller.play().catch(() => clock.wait(false)); root.classList.add('is-telling');
}
// Phones let a sound start by itself only after it was started once by a touch, so the first touch starts it unheard.
addEventListener('click', () => { const first = set.describe && !teller.src && Object.values(timing.told?.[lang()] || {})[0]; if (!first) return; teller.src = `${base}assets/museum/${id}/${lang()}/told/${first.file}.mp3?v=${first.words}`; teller.muted = true; teller.play().then(() => clock.waits || teller.pause(), () => {}); });
function hush() { if (!clock.waits) return; teller.pause(); clock.wait(false); root.classList.remove('is-telling'); }
for (const k of ['ended', 'error']) teller.addEventListener(k, () => { clock.wait(false); root.classList.remove('is-telling'); });

const STRENGTH = { strong: tr('Strong evidence', 'Pruebas sólidas'), moderate: tr('Good evidence, some doubt', 'Buenas pruebas, alguna duda'), contested: tr('Contested', 'En disputa'), weak: tr('Weak evidence', 'Pruebas débiles'), unknown: tr('Unknown', 'Se desconoce') };
const SHORT = { strong: tr('strong', 'sólidas'), moderate: tr('good, some doubt', 'buenas, con dudas'), contested: tr('contested', 'en disputa'), weak: tr('weak', 'débiles'), unknown: tr('unknown', 'se desconoce') };
function evidence(c) {
  const b = $('mu-evidence'); b.hidden = !c; if (c) b.innerHTML = `<i class="is-${c.strength}"></i><span><span>${tr('Evidence', 'Pruebas')}: </span>${SHORT[c.strength]}</span>`;
  const n = c && film.scenes.find(s => s.claims.includes(c)).claims.indexOf(c); all('.mu-claims article').forEach(a => a.classList.toggle('is-now', !!c && a.classList.contains('is-here') && +a.dataset.n === n));
}

/* ---------- The Evidence Lens, and what is kept from it ---------- */
const claimLink = (scene, n) => `museum/${id}.html#scene=${scene}&at=${film.scenes.find(s => s.id === scene).claims[n].line}&claim=${n}`, W = window.OAWebSave;
const looking = makeLens($('mu-lens'), { film, base, lang, tr, esc, strength: STRENGTH, facts, kinds: KINDS, theia: c => `${base}index.html#ask=${encodeURIComponent(c.text[lang()])}`,
  saved: (s, n) => !!W && W.has(claimLink(s, n)),
  save: (s, n, c) => { const href = claimLink(s, n); if (!W) return say(tr('Saving is not available here.', 'Aquí no se puede guardar.')); if (W.has(href)) { W.drop(href); return say(tr('Taken out of your workspace.', 'Quitada de tu espacio.')); }
    say(W.add({ href, title: c.text[lang()], line: `${SORTS[c.sort][lang() === 'es' ? 1 : 0]}. ${film.title[lang()]}` }) ? tr('Saved. You will find it in the Research Workspace, under investigations.', 'Guardada. La encontrarás en el Espacio de investigación, en investigaciones.') : tr('This browser does not keep it.', 'Este navegador no lo guarda.')); } });
$('mu-lens').addEventListener('mu-redraw', () => redraw());

/* ---------- Moving about ---------- */
function onchange(what) {
  if (what === 'play') { before?.cancel(); began = true; $('mu-poster').hidden = true; $('mu-end').hidden = true; }
  if (what === 'end') { $('mu-end').hidden = false; saved.mark = null; keep(); if (root.contains(document.activeElement)) $('mu-again').focus(); }
  if (what === 'scene-end') ask();
  if (what === 'pause') root.classList.remove('is-quiet');
  if (what === 'seek' || what === 'pause') hush();
  if (what === 'pause' || what === 'scene') remember();
  if (what === 'seek' && line) { before?.cancel(); $('mu-end').hidden = true; }
  if (['play', 'pause', 'end', 'scene-end'].includes(what)) sound(); if (what === 'play') { resume = false; awake(); }
  paint(); redraw();
}
const mark = () => line.mark(clock.t);
$('mu-globe').addEventListener('click', () => { const m = mark(), d = film.scenes.find(s => s.id === m.scene); if (d?.globe) $('mu-globe').href = globeAt(d, m.at); keep(); });
function remember() { if (began) { saved.mark = mark(); keep(); } }
const keep = () => store.set(id, { mark: saved.mark, journey: journey.id, seen: saved.seen, bookmarks: saved.bookmarks });
function go(to, play) {  // to a mark; a scene outside this journey opens the full film
  before?.cancel();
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
  if (to !== 'watch') before?.cancel();
  if (to !== mode && to !== 'watch') { if (mode === 'watch') { left = mark(); resume = clock.playing; } if (clock.playing) clock.pause(); }
  const back = to === 'watch' && mode !== 'watch' && !stay && resume;
  if (to !== mode && to === 'watch' && left && !stay) { const d = Math.abs((line.time(left) ?? clock.t) - clock.t); $('mu-return').hidden = d < 2; $('mu-return').textContent = tr('Back to where you were watching, ', 'Volver a donde estabas, ') + clockText(line.time(left) ?? 0); } else $('mu-return').hidden = true;
  $('mu-sources').setAttribute('aria-expanded', String(to === 'investigate' && looking.about === 'sources')); mode = to; document.body.dataset.mode = to; all('[role=tab]').forEach(b => { const on = b.dataset.mode === to; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; $(b.getAttribute('aria-controls')).hidden = !on; }); $('mu-lens').hidden = to !== 'investigate'; root.classList.toggle('has-lens', to === 'investigate'); stage.measure(); redraw();
  if (back && $('mu-return').hidden) { resume = false; clock.play(); }  // on from the very same place
}
// Opens the drawer beside the film without stopping it
function beside(what) { const on = clock.playing; looking.turn(what); show('investigate'); if (on && !clock.playing) { left = null; clock.play(); } frame(); $('mu-lens').querySelector('.mu-lens-close').focus({ preventScroll: true }); }
function paint() {
  const p = clock.playing, b = $('mu-play'); b.setAttribute('aria-label', p ? tr('Pause', 'Pausar') : tr('Play', 'Reproducir')); b.classList.toggle('is-on', p); root.classList.toggle('is-playing', p); const k = $('mu-dock-play'); k.classList.toggle('is-on', p); k.setAttribute('aria-label', b.getAttribute('aria-label')); $('mu-music').setAttribute('aria-pressed', String(set.music)); $('mu-audio').setAttribute('aria-pressed', String(set.audio)); root.classList.toggle('is-audio', set.audio); if ('mediaSession' in navigator) navigator.mediaSession.playbackState = p ? 'playing' : 'paused';
  $('mu-voice').setAttribute('aria-pressed', String(clock.speaks)); $('mu-cc').setAttribute('aria-pressed', String(set.captions)); $('mu-caption').hidden = !set.captions; $('mu-tell').hidden = !set.describe; $('mu-stage').classList.toggle('hide-hard', !set.hard);
}
/* ---------- The Originals opening, before the whole film ---------- */
// Only before the full film, and only where it can be seen: not with the camera kept still, sound only, drawings instead of 3D, or a light connection. The film never waits for it long.
const overture = new Audio();
async function first() {
  if (before) return; if (!film.opening || !set.opening || still() || set.audio || set.describe || ctx.flat()) return clock.play();
  // This press is what lets a phone play sound: use it for the opening's sound and for the voice that comes after.
  music.start(); music.rest(); const voice = clock.el.src; overture.muted = true; overture.src = voice; overture.play().then(() => { if (overture.src === voice) overture.pause(); }, () => {}).finally(() => { overture.muted = !set.music; });
  if (clock.speaks) { const el = clock.el; el.muted = true; el.play().then(() => { if (!clock.playing) { el.pause(); clock.setTime(clock.t); } }, () => {}).finally(() => { el.muted = false; }); }
  root.classList.add('is-opening'); let gone = false; before = { cancel() { gone = true; before = null; root.classList.remove('is-opening'); } }; const mine = before;
  const start = () => { if (before === mine) before = null; root.classList.remove('is-opening'); if (!gone) { root.focus({ preventScroll: true }); clock.play(); } };
  try {
    const { prologue } = await import('./prologue.js'); if (gone) return;
    const p = await prologue({ stage: $('mu-stage'), base, version: root.dataset.opening, want: film.opening, lang: lang(), tr, light: light(), volume: set.music ? set.volume : 0, sound: overture, ready: () => { $('mu-poster').hidden = true; }, film: start });
    mine.cancel = () => { gone = true; if (before === mine) before = null; root.classList.remove('is-opening'); p.cancel(); }; if (gone) p.cancel(); mine.show = p;
  } catch { start(); }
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
  evidence: () => { looking.turn('claims'); show('investigate'); $('mu-lens').querySelector('.mu-lens-close').focus({ preventScroll: true }); }, unlens: () => { show('watch'); (looking.about === 'sources' ? $('mu-sources') : $('tab-watch')).focus({ preventScroll: true }); },
  sources: () => { if (mode === 'investigate' && looking.about === 'sources') return click.unlens(); beside('sources'); }, 'sources-too': () => { beside('sources'); $('mu-lens').scrollIntoView({ block: 'nearest', behavior: still() ? 'auto' : 'smooth' }); },
  music: () => { set.music = !set.music; music.turn(set.music); save(); }, 'dock-play': () => { $('mu-ask').hidden = true; clock.playing ? clock.pause() : clock.play(); }, 'dock-back': () => { root.scrollIntoView({ block: 'start', behavior: still() ? 'auto' : 'smooth' }); $('mu-play').focus({ preventScroll: true }); },
  audio: () => { set.audio = !set.audio; save(); shownScene = null; shownShot = null; stage.measure(); redraw(); say(set.audio ? tr('Sound only. The pictures are not loaded.', 'Solo sonido. Las imágenes no se cargan.') : tr('With pictures again.', 'De nuevo con imágenes.')); },
  help: () => $('mu-keys').showModal(), 'keys-close': () => $('mu-keys').close(),
  return: () => { const l = left; left = null; $('mu-return').hidden = true; go(l); }, skip: () => step(1), hide: () => { set.hard = !set.hard; $('set-hard').checked = set.hard; save(); shownShot = null; $('mu-hide').textContent = set.hard ? tr('Hide the picture', 'Ocultar la imagen') : tr('Show the picture', 'Mostrar la imagen'); },
  bookmark: () => { const m = mark(); if (!saved.bookmarks.some(b => b.scene === m.scene && Math.abs(b.at - m.at) < .2)) saved.bookmarks = [...saved.bookmarks, m]; const ok = keep(); marks(); say(ok ? tr('Bookmarked in this browser.', 'Marcado en este navegador.') : tr('This browser does not keep bookmarks.', 'Este navegador no guarda marcadores.')); },
  link: () => { const u = share(); (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(() => say(tr('Link to this moment copied.', 'Enlace a este momento copiado.')), () => prompt(tr('Link to this moment', 'Enlace a este momento'), u)); },
  forget: () => { store.forget(id); saved = store.get(id); marks(); say(tr('Your place and bookmarks were erased from this browser.', 'Se borraron de este navegador tu lugar y tus marcadores.')); },
  class: () => { set.each = clock.stopEach = true; $('set-each').checked = true; root.classList.add('is-class'); full(); clock.play(); },
};
for (const k in click) $('mu-' + k)?.addEventListener('click', click[k]);
let touch = null, swiped = 0;  // on a touch screen a stroke across the picture goes to the next or the last scene; up and down still moves the page
$('mu-stage').addEventListener('touchstart', e => { touch = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
$('mu-stage').addEventListener('touchend', e => { if (!touch || !began) return; const x = e.changedTouches[0].clientX - touch[0], y = e.changedTouches[0].clientY - touch[1]; touch = null; if (Math.abs(x) > 60 && Math.abs(x) > 2 * Math.abs(y)) { swiped = performance.now(); step(x < 0 ? 1 : -1); } }, { passive: true });
let slept = false; root.addEventListener('pointerdown', e => { slept = e.pointerType === 'touch' && root.classList.contains('is-quiet'); }, true);
$('mu-stage').addEventListener('click', e => { if (performance.now() - swiped < 500 || slept) return; if (began && !e.target.closest('button,a,.mu-ask,.mu-end,.mu-poster')) toggle(); });
$('mu-time').addEventListener('input', e => { began = true; $('mu-poster').hidden = true; $('mu-ask').hidden = true; clock.seek(+e.target.value); });
$('mu-time').addEventListener('change', remember);
document.addEventListener('click', e => {
  const b = e.target.closest('[data-go],[data-journey],[data-object],[data-drop],[data-start]'); if (!b) return;
  if (b.dataset.drop) { saved.bookmarks = saved.bookmarks.filter((_, n) => n !== +b.dataset.drop); keep(); marks(); return; }
  if (b.dataset.object) { e.preventDefault(); if (clock.playing) clock.pause(); look(b.dataset.object, b); return; }
  if (b.dataset.start) { e.preventDefault(); if (b.dataset.start === 'explore') return show('explore'); if (b.dataset.start === 'resume') { clock.play(); return; } if (b.dataset.start === 'described') { set.describe = true; $('set-describe').checked = true; save(); } choose(b.dataset.start === 'described' ? 'full' : b.dataset.start, { scene: film.scenes[0].id, at: 0 }); clock.seek(0); show('watch', true); b.dataset.start === 'full' ? first() : clock.play(); return; }
  if (b.dataset.journey) { choose(b.dataset.journey); keep(); return; }
  e.preventDefault(); const [s, ...rest] = b.dataset.go.split('.'); go({ scene: s, at: parseFloat(rest.join('.')) || 0 }, mode === 'watch' && !b.closest('.mu-words-panel')); if (mode !== 'investigate' || !b.closest('.mu-claims')) root.scrollIntoView({ block: 'nearest', behavior: still() ? 'auto' : 'smooth' });
});
const tabs = all('[role=tab]'); tabs.forEach((b, n) => { b.addEventListener('click', () => show(b.dataset.mode)); b.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const t = tabs[(n + d + tabs.length) % tabs.length]; t.focus(); show(t.dataset.mode); e.preventDefault(); } }); });
const bind = (name, get, put) => { const el = $('set-' + name), box = el.type === 'checkbox'; if (box) el.checked = get(); else el.value = get(); el.addEventListener('change', () => { put(box ? el.checked : el.value); save(); }); };
bind('rate', () => set.rate, v => { set.rate = +v; clock.setRate(set.rate); }); bind('volume', () => set.volume, v => { set.volume = +v; clock.setVolume(set.volume); });
bind('music', () => set.musicVolume, v => { set.musicVolume = +v; music.loud(+v); }); bind('still', () => still(), v => { set.still = v; }); bind('flat', () => set.flat, v => { set.flat = v; const t = clock.t; stage.keep([]); shownScene = null; clock.seek(t); });
bind('hard', () => set.hard, v => { set.hard = v; shownShot = null; }); bind('each', () => set.each, v => { set.each = clock.stopEach = v; }); if (film.opening) bind('opening', () => set.opening, v => { set.opening = v; }); bind('describe', () => set.describe, v => { set.describe = v; });
bind('journey', () => journey.id, v => { choose(v); keep(); }); $('set-lang').value = lang(); $('set-lang').addEventListener('change', e => { remember(); if (R.write(R.keys.lang, e.target.value)) location.reload(); });
const keys = { ' ': toggle, k: toggle, j: () => clock.seek(clock.t - 10), l: () => clock.seek(clock.t + 10), n: click.next, p: click.prev, c: click.cc, m: click.voice, f: full, e: () => click.evidence(), b: click.bookmark, o: click.sources, d: () => { set.describe = !set.describe; $('set-describe').checked = set.describe; save(); say(set.describe ? tr('The pictures are described aloud.', 'Las imágenes se describen en voz alta.') : tr('Descriptions off.', 'Descripciones desactivadas.')); }, '?': click.help, a: click.audio, s: click.music };
for (let n = 0; n < 10; n++) keys[n] = () => { const c = film.chapters[n - 1], s = c && line.scenes.find(x => x.data.chapter === c.id); if (s) { clock.seek(s.start + .001); remember(); } };  // 1 to 9: the chapters
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || look.box?.open || $('mu-keys').open || e.target.closest('input:not([type=range]),select,textarea,[contenteditable]')) return;
  if (e.key === 'Escape' && root.classList.contains('is-full')) return root.classList.remove('is-full');
  if (e.key === 'Escape') { const d = e.target.closest('details[open]') || $('mu-chapters'); if (d.open) { d.open = false; return d.querySelector('summary').focus(); } if (mode === 'investigate') return click.unlens(); }
  if (e.key === ' ' && e.target.closest('button,a,summary')) return;
  if (!root.contains(e.target) && e.target !== document.body) return;
  const f = keys[e.key.toLowerCase()]; if (f) { e.preventDefault(); began = true; $('mu-poster').hidden = true; f(); }
});
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) root.classList.remove('is-class'); stage.measure(); redraw(); });
addEventListener('pagehide', remember); document.addEventListener('visibilitychange', () => { if (document.hidden) remember(); else redraw(); });

/* ---------- The bar of time: what waits at the place under the pointer, and the chapters ---------- */
const bar = $('mu-time'), peek = $('mu-peek'); let peeked = null;
function look_(x) {  // x: along the bar, 0 to 1
  const m = line.at(clamp(x) * line.total), d = m.scene.data; if (peeked !== d) { peeked = d; peek.innerHTML = `<img src="${base + thumb(d)}" alt=""><b>${esc(d.title[lang()])}</b><span></span>`; }
  peek.lastChild.textContent = clockText(clamp(x) * line.total); peek.hidden = false; const w = bar.clientWidth, half = peek.offsetWidth / 2; peek.style.left = clamp(x * w, half, w - half) + 'px';
}
bar.addEventListener('pointermove', e => { const r = bar.getBoundingClientRect(); look_((e.clientX - r.left - 8) / (r.width - 16)); });
for (const k of ['pointerleave', 'pointercancel', 'blur']) bar.addEventListener(k, () => { peek.hidden = true; }); bar.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') peek.hidden = true; });
function chapters() {
  $('mu-chapter-list').innerHTML = film.chapters.map(c => { const own = line.scenes.filter(s => s.data.chapter === c.id); return own.length ? `<li><b>${esc(c.title[lang()])}</b><ol>${own.map(s => `<li><button type="button" data-go="${esc(s.id)}.0"${shownScene === s ? ' aria-current="true"' : ''}><span>${esc(s.data.title[lang()])}</span><i>${clockText(s.start)}</i></button></li>`).join('')}</ol></li>` : ''; }).join('');
}
$('mu-chapters').addEventListener('toggle', () => { if ($('mu-chapters').open) { chapters(); $('mu-chapter-list').querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' }); } });
$('mu-chapter-list').addEventListener('click', e => { if (e.target.closest('[data-go]')) $('mu-chapters').open = false; });
document.addEventListener('pointerdown', e => { for (const d of all('.mu-bar details[open]')) if (!d.contains(e.target)) d.open = false; });

/* ---------- Cinema: while the film runs, the controls leave after three quiet seconds; a thin line keeps the place ---------- */
let rest;
const awake = () => { root.classList.remove('is-quiet'); clearTimeout(rest); rest = setTimeout(() => { if (clock.playing && !set.audio && !root.querySelector('.mu-bar details[open]') && !root.querySelector('.mu-bar :focus-visible')) root.classList.add('is-quiet'); }, 3000); };
for (const k of ['pointermove', 'pointerdown', 'focusin']) root.addEventListener(k, awake);
addEventListener('keydown', awake);  // the keys work from anywhere on the page

/* ---------- The small player, while the film itself is out of sight ---------- */
new IntersectionObserver(([x]) => { $('mu-dock').hidden = !began || x.isIntersecting; }, { rootMargin: '-80px 0px 0px 0px' }).observe(root);

/* ---------- The keys and the lock screen of a phone or computer ---------- */
if ('mediaSession' in navigator) for (const [k, f] of [['play', () => clock.play()], ['pause', () => clock.pause()], ['previoustrack', () => step(-1)], ['nexttrack', () => step(1)], ['seekbackward', () => clock.seek(clock.t - 10)], ['seekforward', () => clock.seek(clock.t + 10)], ['seekto', e => clock.seek(e.seekTime)]]) try { navigator.mediaSession.setActionHandler(k, f); } catch { /* a browser that does not know this one */ }
function place() { try { navigator.mediaSession?.setPositionState?.({ duration: line.total, position: Math.min(clock.t, line.total), playbackRate: set.rate }); } catch { /* not every browser has it */ } }

/* ---------- Check what you remember: optional, and nobody is told ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-answer]'); if (!b) return; const box = b.closest('.mu-check-one'), c = film.checks[+box.dataset.check], n = +b.dataset.answer, l = lang();
  all('[data-answer]', box).forEach((x, i) => { x.classList.toggle('is-right', i === c.right); x.classList.toggle('is-wrong', i === n && n !== c.right); x.setAttribute('aria-pressed', String(i === n)); });
  box.querySelector('.mu-why').innerHTML = `<b>${n === c.right ? tr('Yes.', 'Sí.') : tr('Not quite.', 'No del todo.')}</b> ${n === c.right ? '' : esc(tr('The answer: ', 'La respuesta: ') + c.options[c.right][l] + '. ')}${esc(c.why[l])} <button type="button" class="mu-link" data-go="${esc(c.scene)}.${c.at}">${tr('See that part of the film', 'Ver esa parte de la película')}</button>`;
});

/* ---------- Files to take away, written when they are asked for ---------- */
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-take]'); if (!b) return;
  try { const { takehome, hand } = await import('./takehome.js'); hand(takehome({ film, timing, lang, tr, esc, facts, kinds: KINDS, page: location.origin + location.pathname })[b.dataset.take](), id); say(tr('The file is ready.', 'El archivo está listo.')); } catch { say(tr('The file could not be made.', 'No se pudo crear el archivo.')); }
});

/* ---------- Search in the words of the film ---------- */
const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
$('mu-find').addEventListener('input', e => {
  const q = plain(e.target.value.trim()); let n = 0;
  all('.mu-script section').forEach(s => { let any = false; all('.mu-line', s).forEach(l => { const hit = !q || plain(l.textContent).includes(q); l.hidden = !hit; any ||= hit; if (hit) n++; }); s.hidden = !any; });
  $('mu-found').textContent = q ? n + ' ' + (n === 1 ? tr('line', 'línea') : tr('lines', 'líneas')) : '';
});

/* ---------- Objects ---------- */
const box = viewer({ film, base, lang, tr, esc, open: { film: o => go({ scene: o.scene, at: o.at }), object: o => look(o), claim: (s, n) => { go({ scene: s, at: film.scenes.find(x => x.id === s).claims[n].line }); show('investigate'); frame(); looking.pick(s, n); root.scrollIntoView({ block: 'start' }); }, closed: () => { if (/object=/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search); look.from?.focus(); look.from = null; } } });
function look(o, from) { if (from) look.from = from; if (box.show(o)) history.replaceState(null, '', '#object=' + o); }
look.box = box;

/* ---------- Links to a moment ---------- */
function follow() {
  const h = new URLSearchParams(location.hash.slice(1)); let done = false;
  if (h.get('journey') && film.journeys.some(j => j.id === h.get('journey'))) choose(h.get('journey'));
  if (film.scenes.some(s => s.id === h.get('scene'))) { go({ scene: h.get('scene'), at: clamp(parseFloat(h.get('at')) || 0, 0, 99) }); done = true; }
  if (['watch', 'explore', 'investigate'].includes(h.get('mode'))) show(h.get('mode'));
  if (h.get('claim') && done) { show('investigate'); frame(); looking.pick(h.get('scene'), +h.get('claim') || 0); }
  if (h.get('object')) look(h.get('object'));
  const part = location.hash.length > 1 ? $(location.hash.slice(1)) : null, fold = part?.closest('details') || part?.querySelector('details'); if (fold) { fold.open = true; part.scrollIntoView(); done = true; }  // #guide, #script, #source-…
  return done;
}
clock.voice = set.voice; clock.rate = set.rate; clock.setRate(set.rate); clock.setVolume(set.volume); clock.stopEach = set.each;
choose(journey.id, saved.mark || { scene: film.scenes[0].id, at: 0 }); marks(); paint(); show('watch', true);
if (!follow() && saved.mark && clock.t > 5) { const b = $('mu-resume'); b.hidden = false; b.querySelector('span').textContent = clockText(clock.t); }
addEventListener('hashchange', follow); document.body.dataset.ready = 'yes';
window.oaMuseum = { music, looking, clock, stage, stats, film, get line() { return line; }, get before() { return before?.show; }, mark, go, frame: () => frame(), show };
