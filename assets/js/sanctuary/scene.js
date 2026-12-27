// The room itself: camera, light, the altar and what stands on it. It knows nothing about buttons; ui.js drives it.
import * as T from 'three';
import { TABLE, reach, top, under } from './state.js';
import { air, rainfall, motes, flicker } from './effects.js';
import { PLACE, TOP } from './places.js';
import { build, drop, cloth, known, look, lid, LID } from './things.js';
import { hall } from './hall.js';

const HALF = ['stone', 'floor', 'plaster', 'wood'];  // The pictures that also come in half the size (scripts/make_sanctuary_textures.py)

const MOST_PIXELS = 6e6, REST = 45e3;  // On its own setting: the most pixels to draw at once, and how long after the last touch the picture slows down to save the battery
const LIGHTS = 4;  // A fixed number of lamps shared by all candles: lighting one never makes the graphics card start over.

// A picture of stone or wood repeats every meter or two, and the eye finds the repeat at once. So each surface is also shaded by where it stands in the room:
// broad lighter and darker stretches, a little warmer here and cooler there, and darker and damper toward the ground. No two stretches of a wall come out alike.
const VARY = `
float vh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(vh(i),vh(i+vec2(1,0)),f.x),mix(vh(i+vec2(0,1)),vh(i+vec2(1,1)),f.x),f.y);}
float v3(vec3 p){return .5*(vn(p.xy+p.z*1.7)+vn(p.yz*1.3+p.x*2.1));}`;
function vary(m, k) {  // k: how strongly. Plaster and planed wood are evener than rough stone.
  m.onBeforeCompile = s => {
    s.vertexShader = 'varying vec3 vAt;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 at=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nat=instanceMatrix*at;\n#endif\nvAt=(modelMatrix*at).xyz;');
    s.fragmentShader = 'varying vec3 vAt;\n' + VARY + '\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
float broad=v3(vAt*.55),mid=v3(vAt*2.3+9.),warm=v3(vAt*.9+31.)-.5,damp=smoothstep(.55,0.,vAt.y)*(.5+.5*mid);
diffuseColor.rgb*=mix(vec3(1.),(.7+.42*broad)*(.86+.28*mid)*(1.-.24*damp)*vec3(1.+.09*warm,1.,1.-.11*warm),${k.toFixed(2)});`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*mix(1.,.86+.22*mid,${k.toFixed(2)})-.16*damp*${k.toFixed(2)},.2,1.);`);
  };
  m.customProgramCacheKey = () => 'vary' + k; m.clone = function () { return vary(T.MeshStandardMaterial.prototype.clone.call(this), k); };  // A place makes paler and darker copies of its stone; each copy keeps this shading.
  return m;
}

export class Room {
  constructor(canvas, { still, quality, assets, small, modest }) {
    this.small = small; this.modest = modest;  // small: a small screen or a slow line gets pictures of half the size. modest: a device with little memory gets a simpler room.
    this.canvas = canvas; this.assets = assets; this.still = still; this.items = new Map(); this.level = quality; this.places = 0; this.events = new EventTarget();
    const r = this.gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = false;
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(36, 1, .05, 140); this.altar = new T.Group(); this.altar.position.y = TOP; this.scene.add(this.altar);
    this.look = { turn: 0, up: 1.43, far: 2.95 }; this.now = { ...this.look }; this.limit = { turn: .6, near: 1.35, far: 3.4, low: 1.45, high: 1 }; this.shift = { x: 0, y: 0, tx: 0, ty: 0 };
    this.lamps = Array.from({ length: LIGHTS }, (_, i) => { const l = new T.PointLight(0xffa862, 0, 9, 2); if (i < 2) { l.castShadow = !i; l.shadow.mapSize.set(512, 512); l.shadow.bias = -.004; l.shadow.normalBias = .012; l.shadow.radius = 5; l.shadow.camera.near = .04; l.shadow.camera.far = 7; } this.scene.add(l); return l; });
    this.sun = new T.SpotLight(0xffffff, 0, 40, .3, .7, 1.2); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -.0008; this.sun.shadow.normalBias = .02; this.sun.shadow.radius = 4; this.scene.add(this.sun, this.sun.target);
    this.fill = new T.HemisphereLight(0xffffff, 0x222222, 0); this.scene.add(this.fill); this.bounce = new T.PointLight(0xffffff, 0, 12, 1.4); this.bounce.position.set(0, 2.1, 2.6); this.scene.add(this.bounce);
    this.ring = new T.Mesh(new T.RingGeometry(.97, 1, 72).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xf0cf94, transparent: true, opacity: .85, depthWrite: false, side: T.DoubleSide })); this.ring.visible = false; this.ring.position.y = .006; this.altar.add(this.ring);
    this.ray = new T.Raycaster(); this.top = new T.Plane(new T.Vector3(0, 1, 0), -TOP); this.wind = new T.Vector2(); this.push = new T.Vector2();
    this.reflections(); this.textures = new Map(); this.dim = .5; this.setQuality(quality);
    // A phone takes the graphics card away from pages it has put aside, and gives it back later. three.js then loads everything again, except what was drawn on the card itself.
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.gone = true; this.pause(); this.events.dispatchEvent(new Event('lost')); });
    canvas.addEventListener('webglcontextrestored', () => { this.gone = false; this.reflections(); this.changed(true); if (this.running) { this.running = false; this.start(); } this.events.dispatchEvent(new Event('back')); });
    this.onSize = () => this.size(); this.sizer = new ResizeObserver(this.onSize); this.sizer.observe(canvas); this.size();
  }

  reflections(p = this.at) {  // What metal, glass and water mirror: the place itself in a few broad strokes (its sky or ceiling, the side its light comes from, its floor) and the warm lights of the altar.
    const s = new T.Scene(), glow = (c, i, x, y, z, w, h) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    const sky = new T.Color(p ? p.fill[0] : 0x9db4dd), ground = new T.Color(p ? p.fill[1] : 0x4a3524), dark = new T.Color(p ? p.fog[0] : 0x15110e).lerp(new T.Color(0x15110e), p?.open ? .35 : .8);
    s.add(new T.Mesh(new T.SphereGeometry(12, 24, 12), new T.MeshBasicMaterial({ color: dark, side: T.BackSide })));
    glow(0xffa65a, 9, -4, 2, 3, 1.3, 2.2); glow(0xffb56e, 7, 4.5, 1.6, 2, 1, 2); glow(0xffc48a, 4, 0, 1.2, 6, 2.4, .8); glow(sky, p?.open ? 2.2 : 1.5, 1, 7, -1, 7, 5); glow(ground, 1.6, 0, -5, 0, 9, 9);
    if (p) { const from = p.sun[2].clone().sub(p.sun[3]).normalize().multiplyScalar(8); glow(p.sun[0], 5.5, from.x, from.y, from.z, 2.6, 2.6); }
    const g = new T.PMREMGenerator(this.gl), t = g.fromScene(s, .035); this.mirrored?.dispose(); this.mirrored = t; this.scene.environment = t.texture; g.dispose(); s.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });  // The one before is given back, so changing places many times holds no more than one.
  }

  async tex(name, more) {
    const one = async (file, color) => {
      const key = file; if (this.textures.has(key)) return this.textures.get(key); const half = (this.small && this.level !== 'high' || this.level === 'low') && HALF.includes(name) ? '-half' : '';
      const t = await new T.TextureLoader().loadAsync(`${this.assets}${file}${half}.webp`); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = Math.min(8, this.gl.capabilities.getMaxAnisotropy()); if (color) t.colorSpace = T.SRGBColorSpace; this.textures.set(key, t); return t;
    };
    const [map, normalMap] = await Promise.all([one(name, true), one(name + '-n')]);
    return vary(new T.MeshStandardMaterial({ map, normalMap, ...more }), name === 'plaster' || name === 'wood' ? .4 : 1);
  }

  async setPlace(name, weather = 'clear') {  // Resolves true when shown, false when another choice overtook it. Rejects when a picture did not load.
    const turn = ++this.places, g = new T.Group(), old = this.place, had = new Set(this.textures.keys()), used = new Set();
    const tex = (n, more) => { used.add(n); used.add(n + '-n'); return this.tex(n, more); };
    const p = await (name === 'hall' ? hall : PLACE[name] || (await import('./rooms.js')).ROOMS[name])(g, tex, this.rich());
    if (turn !== this.places) { drop(g); return false; }
    this.scene.fog ||= new T.FogExp2(0, .01); await this.ready(g); if (turn !== this.places) { drop(g); return false; }
    this.scene.add(g); if (p.air) g.add(p.air); const came = this.at?.name; this.place = g; this.at = { ...p, name }; this.reflections(); this.altar.visible = !p.hall; this.toward = this.spotAt = null; if (p.hall) this.remember();
    if (old) { this.scene.remove(old); old.traverse(o => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) { for (const k of ['map', 'normalMap']) if (m[k] && ![...this.textures.values()].includes(m[k])) m[k].dispose(); m.dispose(); } o.isInstancedMesh && o.dispose(); }); }
    for (const [k, t] of this.textures) if (!used.has(k) && had.has(k)) { t.dispose(); this.textures.delete(k); }
    const [c, power, from, to, wide] = p.sun; this.sun.color.setHex(c); this.sun.userData.power = power; this.sun.position.copy(from); this.sun.target.position.copy(to); this.sun.angle = wide; this.sun.penumbra = .75;
    this.fill.color.setHex(p.fill[0]); this.fill.groundColor.setHex(p.fill[1]); this.bounce.color.setHex(p.bounce[0]); this.limit = p.views; air.draft.value = p.draft;
    if (p.stars) p.stars.material.uniforms.uPx.value = this.gl.getPixelRatio();
    if (p.start && came !== name) { this.look = { ...p.start }; this.now = { ...p.start }; } else if (came === 'hall' && name !== 'hall') { this.view('front'); this.now = { ...this.look }; }
    this.aim({}); this.setWeather(weather); this.setLight(this.dim); this.thin(); this.changed(true);
    return true;
  }
  rich() { return this.level === 'high' || this.level === 'auto' && !this.modest; }  // The full room: dust in the light, beams, all the grass. Balanced and Simple leave these out.
  async ready(g) {  // Let the graphics card prepare the new place beside the old one, so that the page does not stand still meanwhile. It never waits longer than a few seconds.
    if (this.gone || !this.gl.getContext().getExtension('KHR_parallel_shader_compile')) return; let late; const all = [this.gl.compileAsync(g, this.cam, this.scene), !this.place && this.gl.compileAsync(this.altar, this.cam, this.scene)];
    await Promise.race([Promise.all(all).catch(() => {}), new Promise(r => { late = setTimeout(r, 6000); })]); clearTimeout(late);
  }
  setWeather(kind) {
    if (this.weather) { drop(this.weather); this.weather = null; }
    if (!this.at?.open) kind = 'clear';
    const [c, thick] = this.at.fog, f = kind === 'mist' ? 1.45 : kind === 'rain' ? 1.5 : 1;
    this.scene.fog = new T.FogExp2(c, Math.max(thick * f, kind === 'mist' ? .075 : 0)); this.scene.background = new T.Color(c);
    if (kind === 'rain') this.weather = rainfall(this.rich() ? 900 : 350);
    if (kind === 'mist') this.weather = motes(this.rich() ? 34 : 14, new T.Box3(new T.Vector3(-5, -.1, -7), new T.Vector3(5, 1.3, 1)), 0x9aa8b8, 2300, .035);
    if (this.weather) this.scene.add(this.weather);
    this.setLight(this.dim); this.changed();
  }
  setLight(v) { this.dim = v; const k = .16 + v * 1.68, p = this.at; if (!p) return; this.sun.intensity = this.sun.userData.power * k; this.fill.intensity = p.fill[2] * k; this.bounce.intensity = p.bounce[1] * k; this.scene.environmentIntensity = p.env * (.45 + v * 1.1); this.changed(); }
  setQuality(q) {
    this.level = q; const low = q === 'low', full = q === 'high'; this.ratio = low ? 1 : q === 'balanced' || q === 'auto' && this.modest ? 1.5 : 2; this.fixed = q !== 'auto';
    // Simple: no shadows from the candles. Balanced and Automatic: the brightest group of candles throws shadows. Full: the two brightest, and finer ones.
    this.gl.setPixelRatio(this.sharp()); this.lamps[0].castShadow = !low; this.lamps[1].castShadow = full; const fine = full ? 1024 : 512, sh = this.lamps[0].shadow; if (sh.mapSize.x !== fine) { sh.mapSize.set(fine, fine); sh.map?.dispose(); sh.map = null; }
    this.changed(true); this.size?.();
  }
  setSurface(kind = 'own') { if (this.surface === kind) return; if (this.lidded) { drop(this.lidded); this.lidded = null; } this.surface = kind; if (kind !== 'own') { this.lidded = lid(kind); this.altar.add(this.lidded); } this.raise(); }
  raise() { const base = this.lidded ? LID : 0; if (this.cloth) this.cloth.position.y = base; this.lift = base + (this.cloth ? .0045 : 0); this.level_(); this.changed(true); }  // Everything stands on the cloth, on the top that was chosen, or on the altar itself.
  level_() { const all = [...this.items.values()].map(g => g.userData.o); for (const g of this.items.values()) { const on = under(all, g.userData.o); g.position.y = this.lift + (on ? top(on) : 0); } this.ring.position.y = this.lift + .003; if (this.lines) this.lines.position.y = this.lift + .002; }  // What stands on a tray or a step is higher up.
  // Fine lines on the altar while someone builds with the grid on, by cells of the same size as the steps things move in
  grid(cell) {
    if (this.lines) { drop(this.lines); this.lines = null; } if (cell) { const p = [], X = TABLE.w / 2, Z = TABLE.d / 2; for (let x = 0; x <= X + .001; x += cell) for (const s of x ? [-1, 1] : [1]) p.push(s * x, 0, -Z, s * x, 0, Z); for (let z = 0; z <= Z + .001; z += cell) for (const s of z ? [-1, 1] : [1]) p.push(-X, 0, s * z, X, 0, s * z);
      this.lines = new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(p, 3)), new T.LineBasicMaterial({ color: 0xf0cf94, transparent: true, opacity: .2, depthWrite: false })); this.altar.add(this.lines); this.level_(); } this.changed(); }
  setCloth(kind) { if (this.cloth) { this.cloth.userData.maps.forEach(t => t.dispose()); drop(this.cloth); } this.cloth = cloth(kind); if (this.cloth) this.altar.add(this.cloth); this.raise(); }

  // The hall of the Eternal Flame: its lamps, the visitor's candles, and which one is being looked at
  setMemory(people, candles, now) { this.memory = { people, candles }; if (this.at?.hall) { if (this.memory.shown !== people) { this.at.hall.people(people); this.memory.shown = people; } this.at.hall.candles(candles, now); this.changed(); } }
  remember() { if (!this.memory) return; this.at.hall.people(this.memory.people); this.memory.shown = this.memory.people; this.at.hall.candles(this.memory.candles, true); }
  regard(id, near) {  // near: go up to it, so that it stands in the middle with the fire beside it
    const hall = this.at?.hall, c = hall?.hold(id); if (!hall) return; if (c && near) { const wide = this.cam.aspect > 1.1; this.toward = c.v.clone().setY(c.v.y + .42).lerp(this.at.focus, wide ? .5 : .26); this.aim({ turn: T.MathUtils.clamp(c.v.x * .1, -.3, .3), up: 1.4, far: wide ? 4.5 : 3.3 }); }
    else if (!c && this.toward) { this.toward = null; this.aim(this.at.start); } this.changed(); }
  pickLight(x, y) {  // The light nearest to the finger, within reach of it
    if (!this.at?.hall) return null; const b = this.canvas.getBoundingClientRect(), v = new T.Vector3(); let best = null;
    for (const c of this.at.hall.all()) { v.copy(c.v); v.y += (c.tall || .08) + .03; const near = v.distanceTo(this.cam.position); v.project(this.cam); if (v.z > 1) continue; const d = Math.hypot(b.left + (v.x + 1) / 2 * b.width - x, b.top + (1 - v.y) / 2 * b.height - y); if (d < Math.max(16, 90 / near) && (!best || d < best.d)) best = { id: c.id, d }; } return best?.id ?? null; }
  whereLight(id) { const c = this.at?.hall?.all().find(c => c.id === id); if (!c) return null; const v = c.v.clone(); v.y += (c.tall || .08) + .03; v.project(this.cam); const b = this.canvas.getBoundingClientRect(); return { x: b.left + (v.x + 1) / 2 * b.width, y: b.top + (1 - v.y) / 2 * b.height }; }

  setThings(list) { for (const id of [...this.items.keys()]) this.remove(id); this.wanted = new Map(); this.look.on = null; list.forEach(o => this.add(o)); }
  add(o) {  // Pieces that few altars have come in a file of their own. What is asked for meanwhile waits for it, unless it is taken away again.
    this.wanted ??= new Map(); if (!known(o.type)) { this.wanted.set(o.id, o); (this.pieces ??= import('./pieces.js').catch(e => { this.pieces = null; throw e; })).then(() => { if (!this.wanted.delete(o.id)) return; this.add(o); if (this.chosen === o.id) this.choose(o.id); }).catch(() => this.events.dispatchEvent(new Event('missing'))); return; }
    const g = build(o); g.userData.o = o; g.userData.seed = Math.random() * 40; g.userData.drawn = () => this.changed(); if (this.counted?.get(o.id)) g.userData.bead?.(this.counted.get(o.id)); this.items.set(o.id, g); this.altar.add(g); this.level_(); this.changed(true); if (this.picked?.has(o.id)) this.select(this.picked);
  }
  remove(id) { this.wanted?.delete(id); if (this.look.on === id) this.near(null); const g = this.items.get(id); if (!g) return; drop(g); this.items.delete(id); if (this.chosen === id) this.choose(null); this.level_(); this.changed(true); }
  sync(o, how) {
    const g = this.items.get(o.id); if (!g) return; const u = g.userData;
    if (u.look !== look(o)) { drop(g); this.items.delete(o.id); this.add(o); if (this.chosen === o.id) this.choose(o.id); return; }  // Another symbol, size or material is another model
    if (how === 'ring') u.act?.(); if (u.on !== o.on) u.set?.(o.on, this.still); if (o.color) u.color?.(o.color); if (how === 'text') u.text?.(o.text);
    g.position.x = o.x; g.position.z = o.z; g.rotation.y = -o.turn * Math.PI / 180; this.level_(); if (this.chosen === o.id) this.choose(o.id); this.halos(); u.busy = true; this.changed(true);
  }
  // Several chosen at once each get a ring of their own.
  select(ids) { this.picked = new Set(ids); for (const h of this.rings || []) h.removeFromParent(); this.rings = [...this.picked].map(id => { const h = new T.Mesh(this.ring.geometry, this.ring.material); h.userData = { shared: true, id }; this.altar.add(h); return h; }); this.halos(); this.changed(); }
  halos() { for (const h of this.rings || []) { const g = this.items.get(h.userData.id); h.visible = !!g; if (g) { h.position.set(g.position.x, g.position.y + .003, g.position.z); h.scale.setScalar(reach(g.userData.o) * 1.06); } } }
  // Go up to one thing and look at it closely. Any drag, wheel or key of the visitor's own turns about it; another view, or null, goes back.
  near(id) { const g = id && this.items.get(id), k = this.look; if (!g) { if (k.on) { k.on = null; this.aim({ far: Math.max(this.limit.near, k.far) }); } return; } const b = new T.Box3().setFromObject(g), s = b.getSize(new T.Vector3()); this.tall = Math.min(.42, s.y); this.aim({ turn: 0, up: 1.2 }); k.on = id; k.far = T.MathUtils.clamp(Math.max(s.x, s.y, s.z) * 2.3, .42, 1); if (this.still) this.now = { ...k }; this.changed(); }
  mark(id, n) { (this.counted ??= new Map()).set(id, n); this.items.get(id)?.userData.bead?.(n); this.changed(); }  // Which bead of a string someone has reached
  choose(id) { this.chosen = id; const g = id && this.items.get(id); this.ring.visible = !!g; if (g) { this.ring.position.set(g.position.x, g.position.y + .003, g.position.z); this.ring.scale.setScalar(reach(g.userData.o) * 1.12); } this.changed(); }

  // seat: as if sitting at the altar, which may come closer than the place otherwise lets a visitor stand, and sees more to the sides. film: the slow walk of view('film').
  // Whatever the visitor does with the picture ends both, because aim() is what every drag, wheel and key calls.
  aim(v, keep) { const l = this.limit, k = this.look; if (!keep) { this.film = false; if (v.far !== undefined) k.seat = 0; } Object.assign(k, v); k.turn = T.MathUtils.clamp(k.turn, -l.turn, l.turn); k.up = T.MathUtils.clamp(k.up, l.high * .62, l.low); k.far = T.MathUtils.clamp(k.far, k.on ? .34 : k.seat ? Math.min(1, l.near) : l.near, k.on ? 1.3 : l.far); if (this.still) this.now = { ...k }; this.changed(); }
  view(name) {
    const l = this.limit; this.look.on = null; this.aim({ seat: 0, ...{ front: { turn: 0, up: 1.43, far: 2.95 }, near: { turn: 0, up: 1.24, far: 1.55 }, above: { turn: 0, up: .64, far: 2.2 }, left: { turn: -9, up: 1.38, far: 2.6 }, right: { turn: 9, up: 1.38, far: 2.6 },
      seat: { turn: 0, up: 1.27, far: 1, seat: 1 }, film: { turn: Math.min(.2, l.turn), up: 1.33, far: Math.min(2.5, l.far) } }[name] }, true);
    this.film = name === 'film'; this.filmed = air.time.value; this.named = name;
  }
  // A slow walk past the altar: the view drifts from side to side and a little nearer and further, never faster than about two degrees a second, and never when movement is turned off.
  stroll(t) { if (!this.film || this.still || this.at?.hall) return; const l = this.limit, s = t - this.filmed, w = Math.min(.24, l.turn * .8), k = this.look; k.seat = 0;
    k.turn = Math.cos(s * .085) * w * (.2 / .24) + Math.sin(s * .031) * w * .2; k.up = T.MathUtils.clamp(1.33 + Math.sin(s * .052) * .06, l.high * .62, l.low); k.far = T.MathUtils.clamp(2.35 + Math.sin(s * .041 + 1) * .35 + .15, l.near, l.far); this.dirty = 3; }
  leave(px, py) { this.shift.tx = px; this.shift.ty = py; if (this.still) { this.shift.x = px; this.shift.y = py; } this.changed(); }  // Keep the altar in the middle of what a panel leaves free

  pick(x, y) { this.point(x, y); const hit = this.ray.intersectObjects([...this.items.values()], true).find(h => h.object.visible && !h.object.material.isShaderMaterial && h.object.material.blending !== T.AdditiveBlending); let o = hit?.object; while (o && !o.userData.o) o = o.parent;
    if (o) return o.userData.o.id; const p = this.onTop(x, y); if (!p) return null;  // Small things are hard to touch, so a near miss counts.
    let best = null; for (const [id, g] of this.items) { const d = Math.hypot(g.position.x - p.x, g.position.z - p.z) - reach(g.userData.o); if (d < .03 && (!best || d < best.d)) best = { id, d }; } return best?.id ?? null; }
  point(x, y) { const b = this.canvas.getBoundingClientRect(); this.ray.setFromCamera(new T.Vector2((x - b.left) / b.width * 2 - 1, 1 - (y - b.top) / b.height * 2), this.cam); }
  onTop(x, y) { this.point(x, y); const v = new T.Vector3(); return this.ray.ray.intersectPlane(this.top, v) ? { x: v.x, z: v.z } : null; }
  where(id) { const g = this.items.get(id); if (!g) return null; const b = new T.Box3().setFromObject(g), v = new T.Vector3(g.position.x, TOP + .1, g.position.z).project(this.cam), r = this.canvas.getBoundingClientRect(); return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height, b }; }
  stir(dx, dy) { if (!this.still) { this.push.x += T.MathUtils.clamp(dx * .0016, -.16, .16); this.push.y += T.MathUtils.clamp(dy * .0008, -.08, .08); } }

  sharp() { const most = this.fixed ? Infinity : Math.sqrt(MOST_PIXELS / Math.max(1, this.canvas.clientWidth * this.canvas.clientHeight)); return Math.min(devicePixelRatio || 1, this.ratio, most); }
  size() { const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (!w || !h) return; this.gl.setPixelRatio(this.sharp()); if (this.at?.stars) this.at.stars.material.uniforms.uPx.value = this.gl.getPixelRatio(); this.gl.setSize(w, h, false); this.cam.aspect = w / h; this.cam.fov = this.fov = T.MathUtils.lerp(52, 36, T.MathUtils.smoothstep(w / h, .5, 1.3)); this.changed(); }
  changed(shadows) { this.touched = performance.now(); if (shadows) this.gl.shadowMap.needsUpdate = true; this.dirty = 3; if (this.still && this.running && !this.asked) { this.asked = true; requestAnimationFrame(() => { this.asked = false; if (!this.gone) this.frame(.05); }); } }

  frame(dt) {
    air.time.value += this.still ? 0 : dt; const t = air.time.value, ease = this.still ? 1 : 1 - Math.exp(-dt * 4.5), n = this.now, k = this.look;
    this.stroll(t); n.seat ??= 0; k.seat ??= 0; for (const a of ['turn', 'up', 'far', 'seat']) n[a] += (k[a] - n[a]) * (this.film ? Math.min(ease, 1 - Math.exp(-dt * 1.2)) : ease); this.shift.x += (this.shift.tx - this.shift.x) * ease; this.shift.y += (this.shift.ty - this.shift.y) * ease;
    // Narrow screens step back, so the whole altar stays in view.
    const focus = this.at?.focus, back = n.far * (focus ? Math.min(1.12, Math.max(1, .62 / this.cam.aspect)) : k.on ? Math.max(1, .8 / this.cam.aspect) : Math.max(1, .98 / (Math.tan(this.cam.fov * Math.PI / 360) * this.cam.aspect * 2.95))), breathe = this.still ? 0 : Math.sin(t * .23) * .006, up = n.up;
    const aim = this.aimAt ??= new T.Vector3(), low = T.MathUtils.smoothstep(back, 1.4, 3); focus ? (this.spotAt ??= focus.clone()).lerp(this.toward || focus, ease) && aim.copy(this.spotAt) : aim.set(0, TOP + .1 + low * .3, 0);
    const at = !focus && k.on && this.items.get(k.on), close = this.closer ??= { k: 0, v: new T.Vector3() }; if (at) close.v.lerp(new T.Vector3(at.position.x, TOP + at.position.y + this.tall * .45, at.position.z), close.k < .02 ? 1 : ease); close.k += ((at ? 1 : 0) - close.k) * ease; if (close.k > .001) aim.lerp(close.v, close.k);
    this.cam.position.set(aim.x + Math.sin(n.turn + breathe) * Math.sin(up) * back, aim.y + Math.cos(up) * back, aim.z + Math.cos(n.turn + breathe) * Math.sin(up) * back); this.cam.lookAt(aim);
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight; this.cam.fov = this.fov + n.seat * 12; if (Math.abs(this.shift.x) + Math.abs(this.shift.y) > .5) this.cam.setViewOffset(w, h, this.shift.x, this.shift.y, w, h); else this.cam.clearViewOffset(); this.cam.updateProjectionMatrix();
    this.push.multiplyScalar(Math.exp(-dt * 2.2)); this.wind.lerp(this.push, 1 - Math.exp(-dt * 5)); const d = air.draft.value, gust = this.still ? 0 : Math.sin(t * .31) * Math.sin(t * .83 + 1); air.wind.value.set(this.wind.x + gust * .1 * d, this.wind.y + Math.cos(t * .47) * .06 * d);
    this.burn(dt, t); this.gl.render(this.scene, this.cam);
  }
  burn(dt, t) {  // Share the lamps out among the burning candles, nearest ones together.
    const lit = []; let busy = false;
    if (this.at?.hall) { if (this.at.hall.step(this.still ? 1 : dt) && this.still) this.changed(); const all = this.at.hall.lamps(t, this.still); this.lamps.forEach((l, i) => { const s = all[i]; l.distance = 16; l.intensity = s ? s.p * (i ? 1 : .45 + this.dim * 1.1) : 0; if (s) l.position.set(s.x, s.y, s.z); }); return; }
    for (const g of this.items.values()) { const u = g.userData; if (u.step && u.step(this.still ? 1 : dt)) busy = true;
      if (u.power && u.life > 0) { const f = this.still ? 1 : flicker(t, u.seed, air.draft.value); u.beat?.(f); lit.push({ x: g.position.x, y: TOP + g.position.y + u.glow * u.size, z: g.position.z, p: u.power * u.life * f }); } }
    if (busy && this.still) this.changed();
    const groups = []; for (const c of lit.sort((a, b) => a.x - b.x)) { const near = groups.length && (groups.length === LIGHTS || c.x - groups.at(-1).x < .3) ? groups.at(-1) : null; if (near) { const s = near.p + c.p; for (const a of ['x', 'y', 'z']) near[a] = (near[a] * near.p + c[a] * c.p) / s; near.p = s; } else groups.push({ ...c }); }
    groups.sort((a, b) => b.p - a.p); const share = .92 / (1 + lit.length * .1);
    this.lamps.forEach((l, i) => { l.distance = 9; const s = groups[i]; l.intensity = s ? s.p * share : 0; if (s) { if (l.castShadow && Math.hypot(l.position.x - s.x, l.position.z - s.z) > .02) this.gl.shadowMap.needsUpdate = true; l.position.set(s.x, s.y + .02, s.z); } });
  }

  start() {
    if (this.running) return; this.running = true; if (this.gone) return; if (this.still) return this.changed(true); this.touched = performance.now(); let last = this.touched, sum = 0, n = 0;
    const loop = now => {
      if (!this.running || this.gone) return; this.raf = requestAnimationFrame(loop); const ms = now - last, rest = now - this.touched > REST;
      if (ms < (rest ? 30 : 10)) return;  // A screen that asks for 120 pictures a second gets 60, and half of that when nobody has touched anything for a while
      last = now; if (document.hidden) return; const slept = ms > 1500; this.frame(slept ? .05 : ms / 1000);  // Real time, so that a slow device shows fewer pictures and not a slower fire
      // On its own setting, the picture gets simpler when the device cannot keep up: after 70 pictures, or 3 seconds when they come slowly.
      if (this.fixed || rest || slept) { sum = n = 0; return; } sum += ms; if (++n < 70 && (sum < 3000 || n < 4)) return; if (sum / n > 27) this.simpler(sum / n > 80); sum = n = 0;
    };
    this.raf = requestAnimationFrame(loop);
  }
  simpler(much) {  // First fewer pixels, then no moving shadows and no dust, then half of the grass and leaves. much: go straight to the last.
    if (this.ratio > .75) { this.ratio = much ? .75 : this.ratio > 1.5 ? 1.5 : this.ratio > 1 ? 1 : .75; this.size(); }
    if (this.ratio > 1) return; const was = this.lamps[0].castShadow; this.lamps[0].castShadow = false; this.plainer = this.ratio <= .75; if (this.thin() || was) this.gl.shadowMap.needsUpdate = true;
  }
  thin() { let less = false; if (this.ratio > 1 || this.fixed) return less; if (this.at?.air) this.at.air.visible = false; if (this.plainer) this.place?.traverse(o => { if (o.isInstancedMesh && o.count > 2000) { o.count = Math.max(2000, o.count >> 1); less = true; } }); return less; }
  pause() { cancelAnimationFrame(this.raf); }
  stop() { this.running = false; this.pause(); }
  setStill(v) { if (this.still === v) return; const was = this.running; this.stop(); this.still = v; if (was) this.start(); }
}
