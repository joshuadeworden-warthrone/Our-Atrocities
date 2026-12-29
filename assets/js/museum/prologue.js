// The Originals opening before a film: from the time wheel, through the golden eye, down to the place where the film begins. Fetched only when somebody presses play.
// It is never in the way: it can be skipped at any moment, and if it cannot start soon the film starts without it.
import { opening, HANDOVER } from '../originals/opening.js';
import { titles, faces } from '../originals/titles.js';

const FADE = 1.6, PATIENCE = globalThis.oaPatience || 12000, STUCK = 1500, HEAVY = 150;   // seconds in which the opening gives way to the film; how long a visitor waits at most; milliseconds after which a sound counts as stuck; milliseconds a picture takes on a device too weak to draw opening and film at once
export async function prologue({ stage, base, version, want, lang, tr, light, volume, sound, film, ready }) {
  const get = async f => (await fetch(`${base}data/originals/${f}.json?v=${version}`)).json(), box = document.createElement('div'); box.className = 'mu-opening is-loading';
  const picture = document.createElement('canvas'), words = document.createElement('canvas'), wait = document.createElement('p'), skip = document.createElement('button');
  picture.setAttribute('role', 'img'); words.setAttribute('aria-hidden', 'true'); wait.textContent = tr('Preparing the opening', 'Preparando la apertura'); wait.className = 'mu-opening-wait'; skip.type = 'button'; skip.className = 'btn mu-opening-skip'; skip.textContent = tr('Skip the opening', 'Saltar la apertura');
  box.append(picture, words, wait, skip); stage.append(box); skip.focus({ preventScroll: true });
  let show, ed, place, t = 0, playing = false, over = false, handed = false, began = 0, last = 0, heard = 0, since = 0, pace = 0, slow = 0, sharp = light ? 1.5 : 1.25, watch, end; const done = new Promise(r => { end = r; }), pen = words.getContext('2d');
  // The film begins under the last picture of the opening, or at once.
  const close = (fast, start = true) => { if (over) return; over = true; playing = false; watch?.disconnect(); document.removeEventListener('visibilitychange', hidden); removeEventListener('keydown', keys, true); box.style.pointerEvents = 'none'; box.style.transition = `opacity ${fast ? .5 : FADE}s linear`; skip.hidden = true;
    if (start) film(); requestAnimationFrame(() => { box.style.opacity = 0; }); const from = sound.volume, t0 = performance.now(), long = fast ? 500 : FADE * 1000;
    const out = now => { const p = Math.min(1, Math.max(0, now - t0) / long);  // a frame can carry a time from before this began
      sound.volume = from * (1 - p); if (!fast && show) { t = Math.min(ed.end, t0t + Math.max(0, now - t0) / 1000); if (pace < HEAVY) draw(); } if (p < 1) return requestAnimationFrame(out); sound.pause(); box.remove(); show?.dispose(); show = null; end(); }, t0t = t; requestAnimationFrame(out); };
  const size = () => { if (!show) return; const w = stage.clientWidth, h = stage.clientHeight, dpr = devicePixelRatio || 1; if (!w || !h) return; show.size(w, h, Math.min(dpr, sharp)); words.width = Math.round(w * Math.min(dpr, 2)); words.height = Math.round(h * Math.min(dpr, 2)); draw(); };
  const draw = () => { show.draw(t); titles(pen, words.width, words.height, t, ed, place, tr('Through the Eye of History', 'A través del ojo de la historia')); };
  function tick(now) {
    if (!playing || over) return; pace = now - last; last = now; if (sound.currentTime !== heard) { heard = sound.currentTime; since = now; }
    if (!sound.paused && now - since > STUCK) { sound.pause(); began = now - t * 1000; }  // a sound that says it plays but stands still must not hold the picture
    if (!sound.paused && sound.readyState > 1) { t = Math.max(t, sound.currentTime); began = now - t * 1000; } else t = Math.max(t, (now - began) / 1000);
    if (!handed && t >= ed.handover) { handed = true; dispatchEvent(new CustomEvent('originals:handover', { detail: { place: place.id, lat: place.lat, lng: place.lng, ...HANDOVER, speed: show.score.speed(ed.handover) } })); }
    if (t >= ed.end - FADE) { t = ed.end - FADE; return close(false); }
    draw(); if (pace > 45) { if ((slow += pace > HEAVY ? 7 : 1) > 20 && sharp > .6) { sharp *= .8; slow = 0; size(); } } else slow = Math.max(0, slow - 1);
    requestAnimationFrame(tick);
  }
  const play = () => { if (over || playing || !show) return; playing = true; last = since = performance.now(); began = last - t * 1000; sound.play().catch(() => {}); box.classList.remove('is-paused'); requestAnimationFrame(tick); };
  const pause = () => { if (over || !playing) return; playing = false; sound.pause(); box.classList.add('is-paused'); };
  const hidden = () => document.hidden ? pause() : play();
  function keys(e) { if (e.ctrlKey || e.metaKey || e.altKey || e.key === 'Tab' || e.key === 'Shift' || e.target.closest?.('input,select,textarea,dialog[open]')) return; const k = e.key.toLowerCase();
    if (e.target.closest?.('button,a,summary') && ['enter', ' '].includes(k)) return; if (!['escape', 'n', 'k', ' '].includes(k)) return; e.preventDefault(); e.stopImmediatePropagation(); if (k === 'escape' || k === 'n') close(true); else playing ? pause() : play(); }
  skip.onclick = e => { e.stopPropagation(); close(true); }; box.onclick = e => { e.stopPropagation(); playing ? pause() : play(); }; addEventListener('keydown', keys, true); document.addEventListener('visibilitychange', hidden);
  picture.addEventListener('webglcontextlost', () => { if (!over) close(true); });
  const late = new Promise((_, no) => setTimeout(() => no(new Error('late')), PATIENCE));
  (async () => {
    try {
      const made = (async () => {
        const [{ editions }, { places }] = await Promise.all([get('editions'), get('places'), faces()]); ed = editions[want.edition]; place = places[want.place]; if (lang === 'es') place = { ...place, ...place.es };
        picture.setAttribute('aria-label', tr(`The opening of Our Atrocities Originals. The camera goes from a wheel of time, through a golden eye, to the Earth and down to ${place.name}.`, `La apertura de Our Atrocities Originals. La cámara va de una rueda del tiempo, a través de un ojo dorado, a la Tierra y hasta ${place.name}.`));
        sound.src = `${base}assets/originals/opening-${want.edition}.mp3?v=${version}`; sound.volume = volume; sound.load();
        const o = await opening({ base, place, edition: ed, light, canvas: picture }); if (over) { o.dispose(); return; } await o.ground.catch(e => { o.dispose(); throw e; }); if (over) { o.dispose(); return; } return o;
      })(); made.catch(() => {});
      show = await Promise.race([made, late]); if (!show) return; if (over) { show.dispose(); show = null; return; }
      watch = new ResizeObserver(size); watch.observe(stage); ready(); size(); box.classList.remove('is-loading'); wait.remove(); if (!document.hidden) play();
    } catch (e) { if (e.message !== 'late') console.warn('The opening could not start here.', e); close(true); }
  })();
  return { done, cancel: () => close(true, false), skip: () => close(true), play, pause, get t() { return t; }, set t(v) { t = v; sound.currentTime = v; began = performance.now() - v * 1000; }, get playing() { return playing; }, get over() { return over; }, edition: () => ed, draw: v => { t = v; draw(); } };
}
