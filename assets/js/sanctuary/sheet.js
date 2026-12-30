// On a phone a panel is a sheet that comes up from the bottom. It opens tall, so that there is room to read, and can be drawn down to a lower size to see the picture behind it, or away to close it.
// The finger moves the finished sheet and nothing is laid out again until it lets go, so that a slow phone keeps up.
export const PHONE = matchMedia('(max-width:1000px) and (orientation:portrait),(max-width:640px)');
const LOW = .58, SHORT = 480;  // The lower size, as a part of the screen. A window lower than SHORT has only the tall one.
export function sheet({ app, panel, still, t, iconBtn, shut, moved }) {
  const low = new Set(), told = new Set();  // Which panels stand low, and which have stepped down by themselves once. For this visit only.
  let name = null, hold = null, run = null;
  const on = () => PHONE.matches && !app.classList.contains('is-flat') && !panel.hidden, two = () => on() && innerHeight > SHORT;
  const lay = () => app.classList.toggle('is-low', two() && low.has(name));
  // How far the lower size stands below the tall one
  function drop() { const was = app.classList.contains('is-low'); app.classList.remove('is-low'); const a = panel.offsetHeight; app.classList.add('is-low'); const b = panel.offsetHeight; app.classList.toggle('is-low', was); return a - b; }
  function slide(from, to, then) {
    run?.cancel(); panel.style.transform = ''; if (still() || Math.abs(from - to) < 2) return then?.();
    const a = run = panel.animate([{ transform: `translateY(${from}px)` }, { transform: `translateY(${to}px)` }], { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)' }); a.onfinish = () => { if (run === a) { run = null; then?.(); } };
  }
  function set(down, from) {  // from: where the sheet is now, measured from the tall size
    if (!two()) return; const d = drop(), at = from ?? (low.has(name) ? d : 0); down ? low.add(name) : low.delete(name); app.classList.remove('is-low');
    slide(at, down ? d : 0, () => { lay(); moved(); }); const b = panel.querySelector('.s-size'); if (b) b.replaceWith(button());
  }
  const button = (of = name) => { const down = low.has(of), word = t(down ? 'Make this panel taller' : 'Make this panel lower'); return iconBtn(down ? 'collapse' : 'expand', word, () => { set(!low.has(name)); panel.querySelector('.s-size')?.focus({ preventScroll: true }); }, { class: 's-icon s-size' }); };
  const grip = e => e.target.closest('.s-panel>header') && !e.target.closest('button');
  panel.addEventListener('pointerdown', e => { if (!two() || !grip(e) || !e.isPrimary) return; run?.cancel(); const d = drop(); hold = { y: e.clientY, d, at: low.has(name) ? d : 0, now: null, last: e.clientY, when: e.timeStamp, fast: 0 }; panel.setPointerCapture(e.pointerId); });
  panel.addEventListener('pointermove', e => {
    if (!hold || !e.isPrimary) return; const by = e.clientY - hold.y; if (hold.now == null) { if (Math.abs(by) < 6) return; app.classList.remove('is-low'); moved(); }
    hold.fast = (e.clientY - hold.last) / Math.max(1, e.timeStamp - hold.when); hold.last = e.clientY; hold.when = e.timeStamp; hold.now = Math.max(0, hold.at + by); panel.style.transform = `translateY(${hold.now}px)`;
  });
  function release(e) {
    if (!hold || !e.isPrimary) return; const { now, d, at } = hold, fast = e.type === 'pointercancel' || e.timeStamp - hold.when > 80 ? 0 : hold.fast; hold = null; if (now == null) return e.type === 'pointerup' && set(!low.has(name));  // A tap on the top of the sheet changes its size
    const all = panel.offsetHeight, to = now + fast * 160; if (to > (d + all) / 2) return slide(now, all, shut); set(Math.abs(fast) > .45 ? fast > 0 || at === d && now > d : to > d / 2, now);
  }
  panel.addEventListener('pointerup', release); panel.addEventListener('pointercancel', release);
  return {
    button, low: () => app.classList.contains('is-low'),
    // Called after every redraw. A panel that was closed comes up; one that takes the place of another is simply there.
    drawn(now) { const came = now && !name; if (now !== name) { hold = null; run?.cancel(); panel.style.transform = ''; } name = now; if (!hold && !run) lay(); if (came && on()) slide(Math.min(panel.offsetHeight, 420), 0); },
    // Something in the picture has changed. The first time, the sheet steps down so that it can be seen. After that the size is the visitor's own.
    reveal() { if (two() && !low.has(name) && !told.has(name)) { told.add(name); set(true); } },
    raise() { if (two() && low.has(name)) set(false); },
    lift: () => two() ? innerHeight * LOW / 2 : panel.offsetHeight / 2,  // How far the picture moves up: the same for both sizes, so that it stands still while the sheet moves
    hides: () => two() && !low.has(name) && !hold && !run
  };
}
// Short links to the parts of a long panel. They stay under its name while the rest scrolls.
export function jumps(panel, { el, btn, t, still }) {
  const parts = [...panel.querySelectorAll('[data-jump],section:has(>h3)')]; if (parts.length < 3) return null;
  return el('nav', { class: 's-jump', 'aria-label': t('Parts of this panel') }, parts.map(p => btn(p.dataset.jump || p.querySelector('h3').textContent, () => { p.scrollIntoView({ block: 'start', behavior: still() ? 'auto' : 'smooth' }); const h = p.querySelector('h3,legend') || p; h.tabIndex = -1; h.focus({ preventScroll: true }); })));
}
// Rows of choices that go on past the edge: keep how far each was moved, and begin with the chosen one in sight.
export function rows(panel) {
  const list = () => [...panel.querySelectorAll('.s-choice>div')], was = list().map(e => e.scrollLeft);
  return same => { if (!PHONE.matches) return; const now = list(); now.forEach((e, i) => { if (same && now.length === was.length) e.scrollLeft = was[i]; else { const c = e.querySelector('input:checked')?.parentNode; if (c && c.offsetLeft + c.offsetWidth > e.clientWidth - 30) e.scrollLeft = c.offsetLeft - 40; } }); };
}
