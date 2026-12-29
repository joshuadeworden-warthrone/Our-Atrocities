// Initialize the research interface before expensive graphics. The atlas's list and
// library remain available when WebGL, textures, or the 3D library fail.
const VERSION = '?v=20270306a';
// A page saved by the browser before the header moved into atlas.html has no frame for these scripts. Fetch the current page once.
if (!document.getElementById('oa-canvas-tools')) {
  let tried = true; try { tried = sessionStorage.getItem('oa-refetched') === VERSION; sessionStorage.setItem('oa-refetched', VERSION); } catch (e) {}
  if (!tried) { try { await fetch(location.href, {cache: 'reload'}); location.reload(); await new Promise(() => {}); } catch (e) {} }
}
// Library files never change under the same name, so they carry no version. That way they match the preload links in
// atlas.html; a different address would download them twice.
const at = (src) => src.startsWith('assets/vendor/') ? src : src + VERSION;
const load = (src) => new Promise(resolve => {
  const s = document.createElement('script'); s.src = at(src);
  s.onload = () => resolve(true); s.onerror = () => resolve(false);
  document.body.appendChild(s);
});
// Ask for every script at once. They still run one after another, in the order below, but nobody waits for each trip.
for (const name of ['shared-navigation', 'theia', 'research-tools', 'map-places', 'type-icons', 'atlas-ux', 'borders', 'textures', 'atlas-motion', 'icons', 'claim-evidence', 'share-cards', 'cite', 'accountability', 'classification', 'lesson-lab', 'story', 'atlas-facets', 'app']) {
  const l = document.createElement('link'); l.rel = 'preload'; l.as = 'script'; l.href = at(`assets/js/${name}.js`); document.head.appendChild(l);
}
await load('assets/js/shared-navigation.js');
await load('assets/js/theia.js');
await load('assets/js/research-tools.js');
await load('assets/js/map-places.js');
await load('assets/js/type-icons.js');
if (!await load('assets/js/atlas-ux.js')) window.OAFail?.();
try { window.THREE = await import('../vendor/three/three.module.min.js'); } catch(e) { console.warn('3D engine unavailable', e); }
await Promise.all([load('assets/vendor/globe.gl.min.js'), load('assets/vendor/topojson-client.min.js')]);
await load('assets/js/borders.js');
await load('assets/js/textures.js');
await load('assets/js/atlas-motion.js');
if (window.THREE) await load('assets/js/icons.js');
await load('assets/js/claim-evidence.js');
await load('assets/js/share-cards.js');
await load('assets/js/cite.js');
await load('assets/js/accountability.js');
await load('assets/js/classification.js');
await load('assets/js/lesson-lab.js');
if (!await load('assets/js/story.js') || !await load('assets/js/atlas-facets.js') || !await load('assets/js/app.js')) { if (window.OAAtlas) window.OAAtlasReady = false; window.OAFail?.(); }
// The small web on an event page comes last, so it never delays the story.
load('assets/js/web-kinds.js').then(() => { load('assets/js/event-web.js'); load('assets/js/lesson-web.js'); });
