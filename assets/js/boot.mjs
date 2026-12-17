// Load three.js first and share it with globe.gl (which uses window.THREE when present),
// then load the classic scripts in order.
import * as THREE from '../vendor/three/three.module.min.js';
window.THREE = THREE;
// Cache-busting: index.html loads boot.mjs?v=..., and the same version is added to each script.
const VERSION = new URL(import.meta.url).search;
const scripts = ['assets/vendor/globe.gl.min.js', 'assets/vendor/topojson-client.min.js', 'assets/js/icons.js', 'assets/js/app.js', 'assets/js/theia.js'];
(function next(i) {
  if (i >= scripts.length) return;
  const s = document.createElement('script');
  s.src = scripts[i] + VERSION;
  s.onload = () => next(i + 1);
  s.onerror = () => next(i + 1);
  document.body.appendChild(s);
})(0);
