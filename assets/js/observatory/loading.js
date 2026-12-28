// What stands in the sky's place until the sky is there. The picture itself is in the page (loading() in scripts/build_observatory.py), so it shows before any script has arrived; this file only counts.
const box = document.querySelector('.ob-load'); let all = 1, got = 0;  // the one more is the first picture, which is drawn after everything has arrived
const show = () => box?.style.setProperty('--got', got / all);
export const follow = p => { all++; p.then(() => { got++; show(); }, () => {}); return p; };
export function opened(stage) {  // only when the first picture has been drawn, so that nobody is shown an empty sky
  requestAnimationFrame(() => requestAnimationFrame(() => { got = all; show(); stage.classList.add('ready'); stage.classList.remove('loading', 'slow'); }));
}
export const failed = stage => stage.classList.remove('loading', 'slow');
