// Looking around with a mouse, fingers, a wheel or the keys, for pages that show one sky (Sky Through Time). The Living Sky has its own hands in app.js, because there every touch can also choose a star.
import { rad } from './frames.js';

export function eye(view, scene, { moved, wake = () => {} }) {  // moved(): the person has turned the view, so stop following
  const fingers = new Map(), look = () => scene.look; let pinch = 0;
  const zoom = by => { look().fov *= by; look().clean(); wake(); }, turn = (az, alt) => { const k = look(); k.az += az / Math.max(.17, Math.cos(k.alt * rad)); k.alt += alt; k.clean(); moved(); wake(); };
  view.addEventListener('pointerdown', e => { if (e.button) return; view.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; });
  view.addEventListener('pointermove', e => {
    const old = fingers.get(e.pointerId); if (!old) return; const p = [e.clientX, e.clientY]; fingers.set(e.pointerId, p);
    if (fingers.size === 2) { const [a, b] = [...fingers.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch && g) zoom(pinch / g); pinch = g; return; }
    if (p[0] !== old[0] || p[1] !== old[1]) turn(-(p[0] - old[0]) / look().pixels, (p[1] - old[1]) / look().pixels);
  });
  for (const t of ['pointerup', 'pointercancel']) view.addEventListener(t, e => { fingers.delete(e.pointerId); pinch = 0; });
  // On a phone one finger scrolls the page past the sky only from outside it; two fingers and Safari's gesture change the sky and never the size of the page
  view.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaMode ? e.deltaY * 24 : e.deltaY)) * (e.ctrlKey ? .011 : .0028))); }, { passive: false });
  let grip = 1; for (const t of ['gesturestart', 'gesturechange', 'gestureend']) view.addEventListener(t, e => { e.preventDefault(); if (!fingers.size && t === 'gesturechange') zoom(grip / e.scale); grip = t === 'gesturestart' ? 1 : e.scale; }, { passive: false });
  view.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return; const s = look().fov * (e.shiftKey ? .3 : .09), way = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, s], ArrowDown: [0, -s] }[e.key];
    if (way) turn(...way); else if (e.key === '+' || e.key === '=') zoom(.8); else if (e.key === '-' || e.key === '_') zoom(1.25); else return; e.preventDefault();
  });
  return { zoom };
}
