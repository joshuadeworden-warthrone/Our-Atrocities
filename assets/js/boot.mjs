// Initialize the research interface before expensive graphics. The atlas's list and
// library remain available when WebGL, textures, or the 3D library fail.
const VERSION = '?v=20261227b';
const css = document.createElement('link');
css.rel = 'stylesheet'; css.href = 'assets/css/institution.css' + VERSION;
const olderCss = document.querySelector('link[href^="assets/css/institution.css"]');
if (olderCss) olderCss.href = css.href; else document.head.appendChild(css);
const load = (src) => new Promise(resolve => {
  const s = document.createElement('script'); s.src = src + VERSION;
  s.onload = () => resolve(true); s.onerror = () => resolve(false);
  document.body.appendChild(s);
});
await load('assets/js/shared-navigation.js');
await load('assets/js/theia.js');
await load('assets/js/research-tools.js');
await load('assets/js/atlas-ux.js');
try { window.THREE = await import('../vendor/three/three.module.min.js'); } catch(e) { console.warn('3D engine unavailable', e); }
await Promise.all([load('assets/vendor/globe.gl.min.js'), load('assets/vendor/topojson-client.min.js')]);
if (window.THREE) await load('assets/js/icons.js');
await load('assets/js/claim-evidence.js');
await load('assets/js/share-cards.js');
await load('assets/js/cite.js');
await load('assets/js/accountability.js');
await load('assets/js/lesson-lab.js');
await load('assets/js/story.js');
await load('assets/js/app.js');
// The small web on an event page comes last, so it never delays the story.
load('assets/js/web-kinds.js').then(() => { load('assets/js/event-web.js'); load('assets/js/lesson-web.js'); });
