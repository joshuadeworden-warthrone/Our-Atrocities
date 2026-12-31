// Measures the free floor of each place, so that a familiar finds its way and never walks through a wall, a pillar or a step (assets/js/sanctuary/floor.js, used by roam.js).
// Run after the model of a place changes: python3 -m http.server 8765 (repo root), then node scripts/measure_sanctuary_floor.mjs [place ...]. It prints each floor; '#' is where nobody can walk.
import { createRequire } from 'node:module'; import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright'), b = await chromium.launch(), base = process.env.OA_BASE || 'http://127.0.0.1:8765/', out = 'assets/js/sanctuary/floor.js';
const { PLACES } = await import('../assets/js/sanctuary/state.js'), all = process.argv.length > 2 ? process.argv.slice(2) : PLACES, old = existsSync(out) ? (await import('../' + out)).FLOOR : {};
await Promise.all([0, 1, 2].map(async i => { for (const place of all.filter((_, j) => j % 3 === i)) {
  const p = await b.newPage({ viewport: { width: 320, height: 240 } }); await p.addInitScript(place => localStorage.setItem('oa-sanctuary', JSON.stringify({ v: 1, place, quality: 'low', motion: 'still' })), place); await p.goto(base + 'sanctuary.html#inside'); await p.waitForFunction(() => window.Sanctuary?.room?.at && Sanctuary.room.bench, null, { timeout: 90000 });
  old[place] = await p.evaluate(async () => {
    const T = await import('three'), R = Sanctuary.room, box = new T.Box3(), want = new T.Box3(new T.Vector3(-2.6, -.5, -2), new T.Vector3(2.6, 1.2, 4.4)), solid = []; R.scene.updateMatrixWorld(true);
    R.place.traverseVisible(o => { if (o.isMesh && o.material && !o.material.transparent && box.setFromObject(o).intersectsBox(want)) { solid.push(o); for (const m of [o.material].flat()) m.side = T.DoubleSide; } });
    const ray = new T.Raycaster(), hit = (x, y, z, d, far) => { ray.set(new T.Vector3(x, y, z), d); ray.far = far; return ray.intersectObjects(solid, false)[0]; }, down = new T.Vector3(0, -1, 0), ways = [new T.Vector3(1, 0, 0), new T.Vector3(0, 0, 1)]; let s = '';
    for (let j = 0; j < 29; j++) for (let i = 0; i < 24; i++) { const x = -2.3 + i * .2, z = -1.65 + j * .2, h = hit(x, 1.1, z, down, 1.6), y = h ? 1.1 - h.distance : 9, shut = y > .3 || y < -.2 || ways.some(d => hit(x - d.x * .1, .35, z - d.z * .1, d, .2)); s += shut ? '#' : String.fromCharCode(75 + Math.round(y / .02)); }
    return s; });
  console.log(place + '\n' + old[place].match(/.{24}/g).join('\n')); await p.close();
} }));
await b.close();
writeFileSync(out, `// Made by scripts/measure_sanctuary_floor.mjs. Each place from above, 24 by 29 squares of 20 cm: # is where nobody can walk, a letter how high the floor is (K is level with it, each letter 2 cm).\nexport const FLOOR = {\n${PLACES.filter(p => old[p]).map(p => `  ${p}: '${old[p]}'`).join(',\n')}\n};\n`);
