// Moving pictures: a short archival or documentary clip that keeps to the film's clock. The clip is always silent, because the narrator is speaking.
// shot.clip names an entry in the film's `clips`; shot.in is the second of the clip to begin at. A still from the clip stands in until it can play, where it cannot, and when the camera is to be kept still.
import { clamp } from './timeline.js';

export function footage(shot, ctx) {
  const clip = ctx.film.clips[shot.clip], el = document.createElement('div'), video = document.createElement('video'), still = new Image(); el.className = 'mu-footage';
  still.alt = ''; still.src = ctx.base + clip.still; Object.assign(video, { muted: true, playsInline: true, preload: 'auto', disablePictureInPicture: true }); video.setAttribute('playsinline', ''); video.tabIndex = -1;
  for (const [file, type] of clip.files) video.append(Object.assign(document.createElement('source'), { src: ctx.base + file, type }));
  el.append(still, video); let good = false, gone = false;
  const fail = () => { if (gone) return; good = false; video.hidden = true; ctx.missing(shot.clip); };
  video.lastChild.addEventListener('error', fail); video.addEventListener('loadeddata', () => { good = true; ctx.redraw(); });
  return {
    el, ready: still.decode().catch(() => { el.classList.add('is-missing'); ctx.missing(shot.clip); }),
    render({ still: quiet, since }) {
      const want = clamp((shot.in || 0) + since, 0, Math.max(0, (video.duration || 1e4) - .08)), run = ctx.playing() && !quiet; video.hidden = !good || quiet; if (!good || quiet) { if (!video.paused) video.pause(); return; }
      if (run && video.paused) video.play().catch(() => {}); else if (!run && !video.paused) video.pause();
      video.playbackRate = ctx.rate(); if (Math.abs(video.currentTime - want) > (run ? .35 : .04) && !video.seeking) video.currentTime = want;  // the clip follows, and never leads
    },
    rest() { if (!video.paused) video.pause(); },
    dispose() { gone = true; video.pause(); video.querySelectorAll('source').forEach(s => s.remove()); video.removeAttribute('src'); video.load(); still.src = ''; },
  };
}
