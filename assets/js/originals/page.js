// The review page: choose an edition, play it, stop anywhere. The sound leads and the picture follows it.
import { opening, HANDOVER } from './opening.js';
import { titles, faces, TRANSITION } from './titles.js';
const $ = id => document.getElementById(id), get = async f => (await fetch(f)).json();
const [{ editions }, { places }] = await Promise.all([get('data/originals/editions.json'), get('data/originals/places.json')]);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, small = Math.min(innerWidth, innerHeight) < 700 || (navigator.deviceMemory || 8) <= 4;
const asked = new URLSearchParams(location.search).get('edition'), sound = new Audio(), words = $('or-words').getContext('2d');
let film, place, ed, t = 0, playing = false, began = 0, passed = false, loud = true, sharp = small ? 1.5 : 1.25, slow = 0, job = 0;

for (const [k, e] of Object.entries(editions)) { const l = document.createElement('label'), i = Object.assign(document.createElement('input'), { type: 'radio', name: 'edition', value: k }), s = document.createElement('span'); s.append(e.name, Object.assign(document.createElement('small'), { textContent: `${e.end} seconds` })); l.append(i, s); $('or-editions').append(l); i.onchange = () => pick(k); }

// With reduced motion there is no camera move: four still pictures, one after the other, through black.
const stills = e => { const at = [[0, e.hero], [.38, e.handover], [.62, e.ground], [.8, e.end - .1]]; return x => { const p = x / e.end; let i = at.length - 1; while (i && p < at[i][0]) i--; const a = at[i][0] * e.end, b = (at[i + 1]?.[0] ?? 1.01) * e.end; return { t: at[i][1], dark: i === 3 ? 0 : Math.max(0, 1 - Math.min((x - a) / .5, (b - x) / .5)) }; }; };

function size() { const b = $('or-stage').getBoundingClientRect(), r = Math.min(devicePixelRatio || 1, sharp); film?.size(Math.round(b.width), Math.round(b.height), r); const w = $('or-words'); w.width = Math.round(b.width * Math.min(devicePixelRatio || 1, 2)); w.height = Math.round(b.height * Math.min(devicePixelRatio || 1, 2)); }
function draw() {
  if (!film) return; let at = t, dark = 0; if (still) ({ t: at, dark } = stills(ed)(t));
  const s = film.draw(at), w = $('or-words'); titles(words, w.width, w.height, at, ed, place); if (dark > 0) { words.fillStyle = `rgba(0,0,0,${dark})`; words.fillRect(0, 0, w.width, w.height); }
  $('or-time').value = t; $('or-clock').textContent = `0:${String(Math.floor(t)).padStart(2, '0')}`;
  // The globe of the Historical Atlas can take over at this instant: same view, same speed.
  if (!passed && at >= ed.handover) { passed = true; dispatchEvent(new CustomEvent('originals:handover', { detail: { place: place.id, lat: place.lat, lng: place.lng, ...HANDOVER, speed: film.score.speed(ed.handover) } })); }
  return s;
}
let last = 0;
function tick(now) {
  if (!playing) return; const lead = loud && !sound.paused && sound.readyState > 1; if (lead) { t = sound.currentTime; began = now - t * 1000; } else t = (now - began) / 1000;
  if (t >= ed.end - .02) { t = ed.end; draw(); stop(); return; }
  draw(); const took = now - last; last = now; if (took > 45 && took < 500) { if (++slow > 20 && sharp > .6) { sharp *= .8; slow = 0; size(); } } else slow = Math.max(0, slow - 1);
  requestAnimationFrame(tick);
}
function play() { if (!film) return; if (t >= ed.end - .05) t = 0; passed = t > ed.handover; playing = true; $('or-start').hidden = true; $('or-play').textContent = 'Pause'; last = performance.now(); began = last - t * 1000; sound.currentTime = t; sound.muted = !loud; sound.play().catch(() => {}); requestAnimationFrame(tick); }
function stop() { playing = false; sound.pause(); $('or-play').textContent = 'Play'; $('or-start').hidden = t > 0 && t < ed.end; $('or-start').querySelector('span').textContent = t >= ed.end ? 'Play again' : 'Play the opening'; }

async function pick(k) {
  const mine = ++job; ed = editions[k]; t = 0; stop(); document.querySelector(`input[value=${k}]`).checked = true; $('or-time').max = ed.end; $('or-stage').classList.toggle('tall', ed.shape === '9:16'); sound.src = `assets/originals/opening-${k}.mp3`; sound.preload = 'auto';
  const next = Object.values(places).find(p => p.editions.includes(k)); tell(ed, next); $('or-start').hidden = true; $('or-wait').hidden = false; $('or-wait').textContent = 'Loading the Earth';
  try {
    if (!film || next !== place) { film?.dispose(); film = null; const old = $('or-picture'), c = old.cloneNode(); old.replaceWith(c); await faces(); const made = await opening({ place: next, edition: ed, light: small, canvas: c }); if (mine !== job) { made.dispose(); return; } film = made; place = next; } else film.set(ed);
    size(); t = still ? 0 : ed.hero; draw(); await film.ground; if (mine !== job) return; draw(); t = 0; $('or-time').value = 0; $('or-clock').textContent = '0:00'; $('or-wait').hidden = true; $('or-start').hidden = false;
  } catch (e) { console.error(e); $('or-wait').textContent = 'The opening could not start here. It needs WebGL. The description below says what it shows.'; }
}
function tell(e, p) {
  $('or-tell').textContent = `${e.use}. The narration can begin at ${e.voice} seconds.`; const put = (list, rows) => list.replaceChildren(...rows.map(r => { const l = document.createElement('li'); r instanceof Node ? l.append(r) : l.textContent = r; return l; }));
  put($('or-described'), [`Close to the time wheel. Each stroke is ten years. The strokes of the century of ${p.year} pass by.`, 'The camera draws back. The Earth turns inside the wheel.', 'The whole golden eye, lit by its torch.', `${TRANSITION}: the camera goes through the eye and down to ${p.name}.`, ...(p.history.length ? p.history.map(h => `The ground becomes a photograph or plan from the time: ${h.caption}.`) : [`${p.name} as it is today, from a satellite.`])]);
  const link = (a, b, u) => { const s = document.createDocumentFragment(), l = Object.assign(document.createElement('a'), { href: u, textContent: a }); s.append(l, b); return s; };
  put($('or-sources'), ['The Earth: NASA Blue Marble, public domain.', link(p.ground.title, `. ${p.ground.credit}. ${p.ground.license}. ${p.ground.changes}.`, p.ground.link), ...(p.pictures ? [link(p.pictures.title, `. ${p.pictures.maker}, ${p.pictures.date}. ${p.pictures.license}. ${p.pictures.via}. ${p.pictures.note || ''} ${p.pictures.fit || ''}`, p.pictures.link)] : []), 'The sound was composed for Our Atrocities and is computed. It contains no recording.']);
}
$('or-start').onclick = play; $('or-play').onclick = () => playing ? stop() : play(); $('or-picture').parentNode.addEventListener('click', e => { if (e.target.tagName === 'CANVAS') playing ? stop() : play(); });
$('or-time').oninput = e => { const was = playing; if (was) stop(); t = +e.target.value; passed = t > ed.handover; $('or-start').hidden = true; draw(); };
$('or-sound').onclick = e => { loud = !loud; sound.muted = !loud; e.target.setAttribute('aria-pressed', loud); e.target.textContent = loud ? 'Sound on' : 'Sound off'; };
$('or-full').onclick = () => document.fullscreenElement ? document.exitFullscreen() : $('or-stage').requestFullscreen?.(); addEventListener('resize', () => { size(); draw(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && playing) stop(); });
if (still) $('or-full').closest('.or-bar').previousElementSibling.dataset.still = '1';
pick(editions[asked] ? asked : 'standard');
