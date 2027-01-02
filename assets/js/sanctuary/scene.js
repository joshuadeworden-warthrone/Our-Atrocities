// The room itself: camera, light, the altar and what stands on it. It knows nothing about buttons; ui.js drives it.
import * as T from 'three';
import { TABLE, reach, top, under, late } from './state.js';
import { air, rainfall, motes, flicker } from './effects.js';
import { PLACE, TOP } from './places.js';
import { build, drop, cloth, known, look, lid, LID } from './things.js';
import { hall } from './hall.js';
import { MID, AROUND, POSTS, BETWEEN } from './compass.js';
import { shade as hourly, clock, HOUR, FIXED, TINT, FROM, tinted } from './hours.js';

const HALF = ['stone', 'floor', 'plaster', 'wood'];  // The pictures that also come in half the size (scripts/make_sanctuary_textures.py)

const MOST_PIXELS = 6e6, REST = 45e3;  // On its own setting: the most pixels to draw at once, and how long after the last touch the picture slows down to save the battery
const STEPS = [2, 1.6, 1.25, 1, .75];  // On its own setting: how sharp the picture may be, in dots of the picture for each dot of the page. Below 1.25 other things are left out too.
const ALTAR = new T.Box3(new T.Vector3(-1.05, 0, -.5), new T.Vector3(1.05, 1.25, .5));  // Room enough for the altar and what stands on it
const LIGHTS = 4;  // A fixed number of lamps shared by all candles: lighting one never makes the graphics card start over.

// A picture of stone or wood repeats every meter or two, and the eye finds the repeat at once. So each surface is also shaded by where it stands in the room:
// broad lighter and darker stretches, a little warmer here and cooler there, and darker and damper toward the ground. No two stretches of a wall come out alike.
// The cloudiness comes out of a small block of random numbers that is made once: one look into it costs a graphics card far less than working the numbers out for every dot.
const CLOUD = 32, cloud = (() => { let n = 7; const roll = () => (n = n * 16807 % 2147483647) / 2147483647, t = new T.Data3DTexture(Uint8Array.from({ length: CLOUD ** 3 }, () => (roll() + roll()) * 127.5), CLOUD, CLOUD, CLOUD);
  t.format = T.RedFormat; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t; })();
const VARY = `
uniform highp sampler3D uCloud;
float v3(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return texture(uCloud,(i+f+.5)/${CLOUD}.).r;}`;
function vary(m, k) {  // k: how strongly. Plaster and planed wood are evener than rough stone.
  m.onBeforeCompile = s => {
    s.uniforms.uCloud = { value: cloud };
    s.vertexShader = 'varying vec3 vAt;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 at=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nat=instanceMatrix*at;\n#endif\nvAt=(modelMatrix*at).xyz;');
    s.fragmentShader = 'varying vec3 vAt;\n' + VARY + '\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
float broad=v3(vAt*.55),mid=v3(vAt*2.3+9.),warm=v3(vAt*.9+31.)-.5,damp=smoothstep(.55,0.,vAt.y)*(.5+.5*mid);
diffuseColor.rgb*=mix(vec3(1.),(.7+.42*broad)*(.86+.28*mid)*(1.-.24*damp)*vec3(1.+.09*warm,1.,1.-.11*warm),${k.toFixed(2)});`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*mix(1.,.86+.22*mid,${k.toFixed(2)})-.16*damp*${k.toFixed(2)},.2,1.);`);
  };
  m.customProgramCacheKey = () => 'vary' + k; m.clone = function () { return vary(T.MeshStandardMaterial.prototype.clone.call(this), k); };  // A place makes paler and darker copies of its stone; each copy keeps this shading.
  return m;
}

// Every dot of the picture is lit by every lamp in turn. Where a lamp is out, or is too far away, or stands behind the surface, it adds nothing, so its part is skipped. The picture stays exactly the same.
export const SKIPS = (() => { const c = T.ShaderChunk, was = c.lights_fragment_begin; c.lights_fragment_begin = was.replaceAll('RE_Direct( directLight,', 'if ( directLight.visible ) RE_Direct( directLight,').replaceAll('( directLight.visible && receiveShadow )', '( directLight.visible && receiveShadow && dot( geometryNormal, directLight.direction ) > 0.0 )'); return c.lights_fragment_begin !== was; })();

export class Room {
  constructor(canvas, { still, quality, assets, small, modest }) {
    this.small = small; this.modest = modest;  // small: a small screen or a slow line gets pictures of half the size. modest: a device with little memory gets a simpler room.
    this.canvas = canvas; this.assets = assets; this.still = still; this.items = new Map(); this.level = quality; this.places = 0; this.events = new EventTarget();
    const r = this.gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = false;
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(36, 1, .05, 140); this.altar = new T.Group(); this.altar.position.y = TOP; this.scene.add(this.altar);
    this.post = 'altar'; this.posts = {}; this.look = { turn: 0, up: 1.43, far: 2.95 }; this.now = { ...this.look }; this.limit = { turn: .6, near: 1.35, far: 3.4, low: 1.45, high: 1 }; this.shift = { x: 0, y: 0, tx: 0, ty: 0 };
    this.lamps = Array.from({ length: LIGHTS }, (_, i) => { const l = new T.PointLight(0xffa862, 0, 9, 2); if (i < 2) { l.castShadow = !i; l.shadow.mapSize.set(512, 512); l.shadow.bias = -.004; l.shadow.normalBias = .012; l.shadow.radius = 5; l.shadow.camera.near = .04; l.shadow.camera.far = 7; } this.scene.add(l); return l; });
    this.sun = new T.SpotLight(0xffffff, 0, 40, .3, .7, 1.2); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -.0008; this.sun.shadow.normalBias = .02; this.sun.shadow.radius = 4; this.scene.add(this.sun, this.sun.target);
    this.fill = new T.HemisphereLight(0xffffff, 0x222222, 0); this.scene.add(this.fill); this.bounce = new T.PointLight(0xffffff, 0, 12, 1.4); this.bounce.position.set(0, 2.1, 2.6); this.scene.add(this.bounce);
    this.ring = new T.Mesh(new T.RingGeometry(.97, 1, 72).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xf0cf94, transparent: true, opacity: .85, depthWrite: false, side: T.DoubleSide })); this.ring.visible = false; this.ring.position.y = .006; this.altar.add(this.ring);
    // Where a thing that is being moved will stand: a soft warm light on the altar under it
    this.landing = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -6, uniforms: { uFull: { value: 0 } }, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec2 vUv;uniform float uFull;void main(){float d=length(vUv-.5)*2.;float edge=smoothstep(.10,.0,abs(d-.62)),in_=smoothstep(.62,.0,d),out_=smoothstep(1.,.62,d)*step(.62,d);float a=(edge*.7+in_*.5+out_*.55)*uFull;gl_FragColor=vec4(vec3(1.,.76,.42)*a,a);}' })); this.landing.visible = false; this.landing.renderOrder = 2; this.altar.add(this.landing); this.raised = 0;
    this.ray = new T.Raycaster(); this.top = new T.Plane(new T.Vector3(0, 1, 0), -TOP); this.wind = new T.Vector2(); this.push = new T.Vector2();
    this.hour = 'place'; this.reflections(); this.textures = new Map(); this.dim = .5; this.setQuality(quality);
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
    const p = await (name === 'hall' ? hall : PLACE[name] || (await late('rooms')).ROOMS[name])(g, tex, this.rich());
    if (turn !== this.places) { drop(g); return false; }
    this.scene.fog ||= new T.FogExp2(0, .01); await this.ready(g); if (turn !== this.places) { drop(g); return false; }
    this.scene.add(g); if (p.air) g.add(p.air); const came = this.at?.name; this.place = g; this.at = { ...p, name }; this.reflections(); this.altar.visible = !p.hall; this.settle(); for (const x of Object.values(this.posts)) x.group.visible = !p.hall; if (p.hall) this.post = 'altar'; this.toward = this.spotAt = null; if (p.hall) this.remember();
    if (old) { this.scene.remove(old); old.traverse(o => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) { for (const k of ['map', 'normalMap']) if (m[k] && ![...this.textures.values()].includes(m[k])) m[k].dispose(); m.dispose(); } o.isInstancedMesh && o.dispose(); }); }
    for (const [k, t] of this.textures) if (!used.has(k) && had.has(k)) { t.dispose(); this.textures.delete(k); }
    this.aimSun(); this.sun.penumbra = .75;
    this.painted = []; this.halves = []; g.traverse(o => { if (o.userData.dome || o.userData.ridge) this.painted.push(o); if (o.userData.half) this.halves.push(o); }); this.tones = null; this.bounce.color.setHex(p.bounce[0]); this.limit = this.bounds();
    if (p.stars) p.stars.material.uniforms.uPx.value = this.gl.getPixelRatio();
    if (this.post !== 'altar') this.kept = null; else if (p.start && came !== name) { this.look = { ...p.start }; this.now = { ...p.start }; } else if (came === 'hall' && name !== 'hall') { this.view('front'); this.now = { ...this.look }; }
    this.aim({}); this.setWeather(weather); this.setLight(this.dim); this.thin(); this.changed(true);
    return true;
  }
  rich() { return this.level === 'high' || this.level === 'auto' && !this.modest; }  // The full room: dust in the light, beams, all the grass. Balanced and Simple leave these out.
  async ready(g) {  // Let the graphics card prepare the new place beside the old one, so that the page does not stand still meanwhile. It never waits longer than a few seconds.
    if (this.gone || !this.gl.getContext().getExtension('KHR_parallel_shader_compile')) return; let late; const all = [this.gl.compileAsync(g, this.cam, this.scene), !this.place && this.gl.compileAsync(this.altar, this.cam, this.scene)];
    await Promise.race([Promise.all(all).catch(() => {}), new Promise(r => { late = setTimeout(r, 6000); })]); clearTimeout(late);
  }
  // How much of each the visitor wants: 0 is none, .5 as the place has it, 1 twice that.
  breathe(v = this.airs || {}) {
    this.airs = { ...v }; const by = k => (v[k] ?? .5) * 2, at = this.at, much = by('weather'), w = this.weather; if (!at) return; air.draft.value = Math.min(1.2, at.draft * by('draft'));
    if (at.air) { const u = at.air.material.uniforms.uBright; u.value = (at.air.userData.usual ??= u.value) * by('dust'); }
    if (w?.isLineSegments) w.geometry.setDrawRange(0, Math.round(w.geometry.attributes.position.count / 4 * much) * 2); else if (w) w.material.uniforms.uBright.value = (w.userData.usual ??= w.material.uniforms.uBright.value) * much;
    if (this.scene.fog) this.scene.fog.density = this.thick[0] + (this.thick[1] - this.thick[0]) * much; this.thin(); this.changed();
  }
  setWeather(kind) {
    if (this.weather) { drop(this.weather); this.weather = null; }
    if (!this.at?.open) kind = 'clear';
    const [c, thick] = this.at.fog, f = kind === 'mist' ? 1.45 : kind === 'rain' ? 1.5 : 1;
    this.thick = [thick, Math.max(thick * f, kind === 'mist' ? .075 : 0)]; this.scene.fog = new T.FogExp2(c, thick); this.scene.background = new T.Color(c); this.tones = null;
    if (kind === 'rain') this.weather = rainfall(this.rich() ? 1800 : 700);
    if (kind === 'mist') this.weather = motes(this.rich() ? 34 : 14, new T.Box3(new T.Vector3(-5, -.1, -7), new T.Vector3(5, 1.3, 1)), 0x9aa8b8, 2300, .035);
    if (this.weather) this.scene.add(this.weather); this.breathe();
    this.setLight(this.dim); this.changed();
  }
  // The visitor's own light: its color, where it falls from, and how bright the candles are. A place with a real sky, a real sunrise or only a fire keeps its light, and there only the candles change.
  setMood({ tint = 'own', from = 'place', glow = .5, air }) { if (air) this.breathe(air); this.tint = tint; this.from = from; this.glow = .3 + glow * 1.4; if (this.at) { this.aimSun(); this.goal = this.aimed(); if (this.still || !this.running) this.tones = null; this.setLight(this.dim); } }
  aimSun() {
    const p = this.at, [, , at, to, wide] = p.sun, way = !FIXED.includes(p.name) && FROM[this.from]; this.sunward = 1; this.sun.position.copy(at); this.sun.target.position.copy(to); this.sun.angle = wide;
    if (way) { const far = 2.7; this.sun.target.position.set(0, TOP, 0); this.sun.position.set(...way).setLength(far).add(this.sun.target.position); this.sun.angle = .52; this.sunward = 46 / p.sun[1]; }  // Nearer than the place's own light, so that no wall stands in between, and strong enough to be seen beside the candles
    this.sun.target.updateMatrixWorld(); this.gl.shadowMap.needsUpdate = true;
  }
  // The light of the day. place: as the place was built. clock: the hour of the visitor's own clock. The change takes a few seconds, or none when movement is turned off.
  setHour(h) { this.hour = h; if (this.at) { this.goal = this.aimed(); if (this.still || !this.running) this.tones = null; this.setLight(this.dim); } }
  aimed() { const g = this.toned(); if (TINT[this.tint] && !FIXED.includes(this.at.name)) { tinted(g.sun, this.tint, .75); tinted(g.fill, this.tint, .6); } return g; }
  toned() {
    const p = this.at, own = { sun: new T.Color(p.sun[0]), power: p.sun[1], fill: new T.Color(p.fill[0]), ground: new T.Color(p.fill[1]), fk: p.fill[2], fog: new T.Color(p.fog[0]), near: 0 }, d = this.painted?.find(o => o.userData.dome)?.userData.dome; if (d) ['top', 'low', 'glow'].forEach((k, i) => { own[k] = new T.Color(d[i]); });
    if (this.hour === 'place' || FIXED.includes(p.name)) return own; const s = hourly(this.hour === 'clock' ? clock() : HOUR[this.hour]);
    return { sun: s.sun, power: own.power * s.sk, fill: s.fill, ground: s.ground.lerp(own.ground, .5), fk: own.fk * s.fk, fog: p.open ? s.low.clone().lerp(s.top, .12) : own.fog.clone(), near: 1, ...(d ? { top: s.top, low: s.low, glow: s.glow } : {}) };
  }
  paint(k) {  // Move the light some way toward where it is going. Returns true while it still changes.
    const to = this.goal ??= this.aimed(); let now = this.tones, far = 0; if (!now) { now = this.tones = {}; k = 1; for (const [n, v] of Object.entries(to)) now[n] = v.isColor ? v.clone() : v; }
    else for (const [n, v] of Object.entries(to)) if (v.isColor) { now[n].lerp(v, k); far = Math.max(far, Math.abs(now[n].r - v.r), Math.abs(now[n].g - v.g), Math.abs(now[n].b - v.b)); } else { now[n] += (v - now[n]) * k; far = Math.max(far, Math.abs(now[n] - v) / Math.max(1, Math.abs(v))); }
    const b = .16 + this.dim * 1.68; this.sun.color.copy(now.sun); this.sun.intensity = now.power * b * (this.sunward || 1); this.fill.color.copy(now.fill); this.fill.groundColor.copy(now.ground); this.fill.intensity = now.fk * b * ((this.sunward || 1) === 1 ? 1 : .65); this.scene.fog.color.copy(now.fog); this.scene.background.copy(now.fog); this.bounce.color.setHex(this.at.bounce[0]); if (this.at.open) this.bounce.color.lerp(now.fill, now.near * .85);  // What the ground throws back changes with the hour too
    for (const o of this.painted) { const u = o.userData; if (u.dome) { o.material.uniforms.a.value.copy(now.top); o.material.uniforms.b.value.copy(now.low); o.material.uniforms.c.value.copy(now.glow); } else { u.haze?.copy(now.low || now.fog); u.own ??= o.material.color.clone(); o.material.color.copy(u.own).lerp(new T.Color(u.ridge[0]).multiply(now.fill).lerp(now.low || now.fog, .18 + .8 * u.ridge[1]), now.near); } }
    return far > .004;
  }
  setLight(v) { this.dim = v; const k = .16 + v * 1.68, p = this.at; if (!p) return; this.goal = this.aimed(); this.paint(0); this.bounce.intensity = p.bounce[1] * k; this.scene.environmentIntensity = p.env * (.45 + v * 1.1); this.changed(); }
  setQuality(q) {
    this.level = q; const low = q === 'low', full = q === 'high'; this.ratio = this.best = low ? 1 : q === 'balanced' || q === 'auto' && this.modest ? 1.5 : 2; this.fixed = q !== 'auto'; this.plainer = this.capped = this.trying = false; this.first = null; this.good = 0; this.wait = 8;
    // Simple: no shadows from the candles. Balanced and Automatic: the brightest group of candles throws shadows. Full: the two brightest, and finer ones.
    this.gl.setPixelRatio(this.sharp()); this.lamps[0].castShadow = !low; this.thin(); this.lamps[1].castShadow = full; const fine = full ? 1024 : 512, sh = this.lamps[0].shadow; if (sh.mapSize.x !== fine) { sh.mapSize.set(fine, fine); sh.map?.dispose(); sh.map = null; }
    this.changed(true); this.size?.();
  }
  setSurface(kind = 'own') { if (this.surface === kind) return; if (this.lidded) { drop(this.lidded); this.lidded = null; } this.surface = kind; if (kind !== 'own') { this.lidded = lid(kind); this.altar.add(this.lidded); } this.raise(); }
  raise() { const base = this.lidded ? LID : 0; if (this.cloth) this.cloth.position.y = base; this.lift = base + (this.cloth ? .0045 : 0); this.level_(); this.changed(true); }  // Everything stands on the cloth, on the top that was chosen, or on the altar itself.
  level_() { const all = [...this.items.values()].map(g => g.userData.o); for (const g of this.items.values()) { const on = under(all, g.userData.o); g.position.y = this.lift + (on ? top(on) : 0) + (this.held && (g.userData.o.id === this.held || on?.id === this.held) ? this.raised : 0); } this.ring.position.y = this.lift + .003; if (this.lines) this.lines.position.y = this.lift + .002; }  // What stands on a tray or a step is higher up.
  // Fine lines on the altar while someone builds with the grid on, by cells of the same size as the steps things move in
  grid(cell) {
    if (this.lines) { drop(this.lines); this.lines = null; } if (cell) { const p = [], X = TABLE.w / 2, Z = TABLE.d / 2; for (let x = 0; x <= X + .001; x += cell) for (const s of x ? [-1, 1] : [1]) p.push(s * x, 0, -Z, s * x, 0, Z); for (let z = 0; z <= Z + .001; z += cell) for (const s of z ? [-1, 1] : [1]) p.push(-X, 0, s * z, X, 0, s * z);
      this.lines = new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(p, 3)), new T.LineBasicMaterial({ color: 0xf0cf94, transparent: true, opacity: .2, depthWrite: false })); this.altar.add(this.lines); this.level_(); } this.changed(); }
  band(p) {  // Thin strips of light on the altar, as triangles. leave() takes them away.
    const m = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(p, 3)), new T.MeshBasicMaterial({ color: 0xffd58a, transparent: true, opacity: .85, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, toneMapped: false }));
    m.name = 'band'; m.renderOrder = 3; m.position.y = this.lift + .004; this.altar.add(m); this.changed(); m.leave = () => { drop(m); this.changed(); }; return m; }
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

  // The familiar (familiar.js draws it, roam.js says what it does). It is fetched for those who have one with them. f: that one as it is saved, or null.
  async keep(f) {
    const as = f ? [f.kind, this.level === 'high' ? 'high' : this.level === 'low' ? 'low' : 'balanced'].join() : ''; this.friendly = f || null;
    if (as !== this.friendAs) { this.friendAs = as; let g = null; if (as) try { g = await (await late('familiar')).familiar({ kind: f.kind, level: as.split(',')[1], look: f, rest: f.rest }); } catch (e) { if (this.friendAs === as) { this.friendAs = ''; this.events.dispatchEvent(new Event('missing')); } return; }
      if (this.friendAs !== as) { if (g) this.away(g); return; } if (this.friend) this.away(this.friend); this.friend = g; if (g) this.scene.add(g); }
    if (this.friend) { this.friend.userData.dress(this.friendly); this.settle(); } this.changed(true);
  }
  away(g) { g.userData.leave(); drop(g); }
  // The round floor in the middle of the circle (inlay.js). f: what someone chose, or null for the bare floor of the place.
  async pave(f) {
    this.paved = f; if (f && !this.slab) { let made; try { made = (await late('inlay')).inlay(this.small ? 1024 : 2048); } catch (e) { this.events.dispatchEvent(new Event('missing')); return; } if (this.slab || this.gone) return made.userData.leave(); this.scene.add(this.slab = made); f = this.paved; }
    if (this.slab) { if (f) this.slab.userData.dress(f); this.slab.visible = !!f && !this.at?.hall; } this.settle(); this.changed(true);
  }
  settle() { if (this.slab) this.slab.visible = !!this.paved && !this.at?.hall; const g = this.friend; if (!g || !this.at || !this.friendly) return; g.visible = !this.at.hall; if (g.visible) g.userData.place(this.friendly, { place: this.at.name, boxes: Object.values(this.posts).map(p => p.box), rise: this.slab?.visible, narrow: this.cam.aspect < .8, eye: this.cam.position, still: this.still }); }
  greet() { this.friend?.userData.greet(this.cam.position); this.changed(); }
  call() { this.friend?.userData.call(); this.calling = this.post === 'middle'; this.changed(); }  // It comes to where the visitor is. In the middle of the circle the visitor then looks down at it.
  met() { const s = this.friend.userData.life.state; if (this.post !== 'middle') this.calling = false; else if (s.out && !s.moving && Math.hypot(s.x, s.z - MID) < 1.7) { this.calling = false; const a = Math.atan2(-s.x, MID - s.z), n = this.now.turn; this.aim({ turn: n + Math.atan2(Math.sin(a - n), Math.cos(a - n)), up: .9 }); } }
  setThings(list) { for (const id of [...this.items.keys()]) this.remove(id); this.wanted = new Map(); this.look.on = null; list.forEach(o => this.add(o)); }
  add(o) {  // Pieces that few altars have come in a file of their own. What is asked for meanwhile waits for it, unless it is taken away again.
    this.wanted ??= new Map(); if (!known(o.type)) { this.wanted.set(o.id, o); (this.pieces ??= late('pieces').catch(e => { this.pieces = null; throw e; })).then(() => { if (!this.wanted.delete(o.id)) return; this.add(o); if (this.chosen === o.id) this.choose(o.id); }).catch(() => this.events.dispatchEvent(new Event('missing'))); return; }
    const g = build(o); g.userData.o = o; g.userData.seed = Math.random() * 40; g.userData.drawn = () => this.changed(); if (this.counted?.get(o.id)) g.userData.bead?.(this.counted.get(o.id)); this.items.set(o.id, g); this.altar.add(g); this.level_(); this.changed(true); if (this.picked?.has(o.id)) this.select(this.picked);
  }
  remove(id) { this.wanted?.delete(id); if (this.look.on === id) this.near(null); const g = this.items.get(id); if (!g) return; drop(g); this.items.delete(id); if (this.chosen === id) this.choose(null); this.level_(); this.changed(true); }
  sync(o, how) {
    const g = this.items.get(o.id); if (!g) return; const u = g.userData;
    if (u.look !== look(o)) { drop(g); this.items.delete(o.id); this.add(o); if (this.chosen === o.id) this.choose(o.id); return; }  // Another symbol, size or material is another model
    if (how === 'ring') u.act?.(); if (u.on !== o.on) u.set?.(o.on, this.still); if (o.color) u.color?.(o.color); if (how === 'text') u.text?.(o.text);
    g.position.x = o.x; g.position.z = o.z; g.rotation.y = -o.turn * Math.PI / 180; this.level_(); if (this.chosen === o.id) this.choose(o.id); this.halos(); if (this.held) this.land(); u.busy = true; this.changed(true);
  }
  // A thing in the hand is lifted a little, with what stands on it, and the light under it shows where it will stand. Null sets it down.
  hold(id) { const g = id && this.items.get(id); this.held = g ? id : null; this.raised = g ? .035 : 0; this.landing.visible = !!g; this.landing.material.uniforms.uFull.value = +!!g; this.level_(); if (g) this.land(); this.changed(true); }
  land() { const g = this.items.get(this.held); if (!g) return; this.landing.position.set(g.position.x, g.position.y - this.raised + .002, g.position.z); this.landing.scale.setScalar(reach(g.userData.o) * 3.8); if (this.chosen === this.held) this.ring.visible = false; }
  // Several chosen at once each get a ring of their own.
  select(ids) { this.picked = new Set(ids); for (const h of this.rings || []) h.removeFromParent(); this.rings = [...this.picked].map(id => { const h = new T.Mesh(this.ring.geometry, this.ring.material); h.userData = { shared: true, id }; this.altar.add(h); return h; }); this.halos(); this.changed(); }
  halos() { for (const h of this.rings || []) { const g = this.items.get(h.userData.id); h.visible = !!g; if (g) { h.position.set(g.position.x, g.position.y + .003, g.position.z); h.scale.setScalar(reach(g.userData.o) * 1.06); } } }
  // Go up to one thing and look at it closely. Any drag, wheel or key of the visitor's own turns about it; another view, or null, goes back.
  near(id) { const g = id && this.items.get(id), k = this.look; if (!g) { if (k.on) { k.on = null; this.aim({ far: Math.max(this.limit.near, k.far) }); } return; } const b = new T.Box3().setFromObject(g), s = b.getSize(new T.Vector3()); this.tall = Math.min(.42, s.y); this.aim({ turn: 0, up: 1.2 }); k.on = id; k.far = T.MathUtils.clamp(Math.max(s.x, s.y, s.z) * 2.3, .42, 1); if (this.still) this.now = { ...k }; this.changed(); }
  mark(id, n) { (this.counted ??= new Map()).set(id, n); this.items.get(id)?.userData.bead?.(n); this.changed(); }  // Which bead of a string someone has reached
  choose(id) { this.chosen = id; const g = id && this.items.get(id); this.ring.visible = !!g; if (g) { this.ring.position.set(g.position.x, g.position.y + .003, g.position.z); this.ring.scale.setScalar(reach(g.userData.o) * 1.12); } this.changed(); }

  // seat: as if sitting at the altar, which may come closer than the place otherwise lets a visitor stand, and sees more to the sides. film: the slow walk of view('film').
  // Whatever the visitor does with the picture ends both, because aim() is what every drag, wheel and key calls.
  aim(v, keep) { const l = this.limit, k = this.look; if (!keep) { this.film = false; if (v.far !== undefined) k.seat = 0; } Object.assign(k, v); k.turn = T.MathUtils.clamp(k.turn, -l.turn, l.turn); k.up = T.MathUtils.clamp(k.up, l.high * .62, l.low); k.far = T.MathUtils.clamp(k.far || l.far, k.on ? .34 : k.seat ? Math.min(1, l.near) : l.near, k.on ? 1.3 : l.far); if (this.still) this.now = { ...k }; this.changed(); }
  view(name) {
    this.go('altar');
    const l = this.limit; this.look.on = null; this.aim({ seat: 0, ...{ front: { turn: 0, up: 1.43, far: 2.95 }, near: { turn: 0, up: 1.24, far: 1.55 }, above: { turn: 0, up: .64, far: 2.2 }, left: { turn: -9, up: 1.38, far: 2.6 }, right: { turn: 9, up: 1.38, far: 2.6 },
      seat: { turn: 0, up: 1.27, far: 1, seat: 1 }, film: { turn: Math.min(.2, l.turn), up: 1.33, far: Math.min(2.5, l.far) } }[name] }, true);
    this.film = name === 'film'; this.filmed = air.time.value; this.named = name;
  }
  spot() { const { turn, up, far } = this.look; return { turn, up, far }; }  // Where the visitor stands now, to keep
  stand(v) { this.go('altar'); this.near(null); this.aim({ seat: 0, turn: v.turn, up: v.up, far: v.far }); this.named = 'own'; }
  // A slow walk past the altar: the view drifts from side to side and a little nearer and further, never faster than about two degrees a second, and never when movement is turned off.
  stroll(t) { if (!this.film || this.still || this.at?.hall) return; const l = this.limit, s = t - this.filmed, w = Math.min(.24, l.turn * .8), k = this.look; k.seat = 0;
    k.turn = Math.cos(s * .085) * w * (.2 / .24) + Math.sin(s * .031) * w * .2; k.up = T.MathUtils.clamp(1.33 + Math.sin(s * .052) * .06, l.high * .62, l.low); k.far = T.MathUtils.clamp(2.35 + Math.sin(s * .041 + 1) * .35 + .15, l.near, l.far); this.dirty = 3; }
  // The circle. Someone stands in the middle, or at one of the four stations around it (compass.js says where they are). Going from one to another only turns the view: the room and all that is in it stays as it is.
  bounds() { return this.post === 'altar' ? this.at?.views || this.limit : (POSTS[this.post] || BETWEEN).views; }
  go(post) {
    if (this.post === post || this.at?.hall && post !== 'altar') return; const was = this.post, from = this.eye && { ...this.eye, v: this.eye.v.clone() }, k = this.look;
    if (was === 'altar') this.kept = { turn: k.turn, up: k.up, far: k.far, seat: 0 }; k.on = null; this.film = false; this.post = post; this.limit = this.bounds();
    // In the middle the eyes stay where they were turned to, but are lifted from the table.
    this.aim({ seat: 0, ...(post === 'altar' ? this.kept || { turn: 0, up: 1.43, far: 2.95 } : post === 'middle' ? { turn: from ? from.turn : 0, up: BETWEEN.start.up } : POSTS[post].start) }); this.now = { ...this.look };
    if (from && !this.still) { const to = this.eyes(0, 0), d = Math.atan2(Math.sin(to.turn - from.turn), Math.cos(to.turn - from.turn)); this.swing = { from, s: 0, long: .6 + .75 * Math.abs(d) / (Math.PI / 2) }; } else this.swing = null; this.changed(true);
  }
  // While the visitor's book is open, the desk is seen from above behind it. The station stays the one they came from.
  // over: whose table that is, the desk or the table for divination.
  read(on) { on = this.bench && on || null; if ((this.over || null) === on) return; const e = this.eye; if (e && !this.still) this.swing = { from: { ...e, v: e.v.clone() }, s: 0, long: .95 }; this.over = on; this.changed(true); }
  // The tables of the other stations (desk.js, circle.js): made once, after the altar is there, and then part of every place.
  async furnish(say) {
    this.making ??= Promise.all([late('desk'), late('circle')]).then(async ([d, c]) => ({ desk: await d.desk(this, say), ...await c.tables(this) })).catch(e => { this.making = null; throw e; }); const all = await this.making;
    if (!this.bench) { this.posts = all; this.bench = all.desk; for (const [name, p] of Object.entries(all)) { const [x, z] = POSTS[name].at, g = p.group; g.position.set(x, 0, z); g.rotation.y = -POSTS[name].side; g.visible = !this.at?.hall; this.scene.add(g); g.updateMatrixWorld(true); p.box = new T.Box3().setFromObject(g); for (const o of p.items) o.userData.at = o.getWorldPosition(new T.Vector3()); } this.settle(); this.changed(true); }
    this.bench.bind(...say.mine);
  }
  lay(things, plan) { if (this.posts.studio?.lay(things, plan)) this.changed(true); }  // What lies on the workbench of the Ritual Studio, and what is still missing there
  asks(kind) { if (this.posts.signs?.lay(kind)) this.changed(true); }  // What the table for divination is laid with
  heading() { return this.eye ? ((-this.eye.turn * 180 / Math.PI) % 360 + 360) % 360 : 0; }  // Which way the visitor looks: 0 is the altar, 90 to the right of it
  // A drag or an arrow key. At a station the visitor moves around what stands there; in the middle it is the head that turns, and the world follows the hand.
  pan(turn, up, dx, dy) { const s = this.post === 'middle' ? -1 : 1; this.aim({ turn: turn - s * dx, up: up - s * dy }); }
  leave(px, py) { this.shift.tx = px; this.shift.ty = py; if (this.still) { this.shift.x = px; this.shift.y = py; } this.changed(); }  // Keep the altar in the middle of what a panel leaves free

  pick(x, y) { this.point(x, y); if (this.post !== 'altar') { const own = this.posts[this.post]?.pick(this.ray); return own ?? (this.onFriend() ? 'familiar' : this.toward_()); } const hit = this.ray.intersectObjects([...this.items.values()], true).find(h => h.object.visible && !h.object.material.isShaderMaterial && h.object.material.blending !== T.AdditiveBlending); let o = hit?.object; while (o && !o.userData.o) o = o.parent;
    if (o) return o.userData.o.id; if (this.onFriend()) return 'familiar'; const p = this.onTop(x, y); if (!p) return this.toward_();  // Small things are hard to touch, so a near miss counts.
    let best = null; for (const [id, g] of this.items) { const d = Math.hypot(g.position.x - p.x, g.position.z - p.z) - reach(g.userData.o); if (d < .03 && (!best || d < best.d)) best = { id, d }; } return best?.id ?? this.toward_(); }
  onFriend() { return !!this.friend?.visible && !!this.ray.intersectObject(this.friend.userData.body, false)[0]; }
  // Another station that was touched from here, as go:<name>
  toward_() { const v = new T.Vector3(), from = this.ray.ray.origin; let best = null; for (const [name, b] of [['altar', ALTAR], ...Object.entries(this.posts).map(([k, p]) => [k, p.box])]) if (name !== this.post && !b.containsPoint(from) && this.ray.ray.intersectBox(b, v)) { const d = v.distanceTo(from); if (!best || d < best.d) best = { name, d }; } return best && !this.at?.hall ? 'go:' + best.name : null; }
  point(x, y) { const b = this.canvas.getBoundingClientRect(); this.ray.setFromCamera(new T.Vector2((x - b.left) / b.width * 2 - 1, 1 - (y - b.top) / b.height * 2), this.cam); }
  onTop(x, y) { this.point(x, y); const v = new T.Vector3(); return this.ray.ray.intersectPlane(this.top, v) ? { x: v.x, z: v.z } : null; }
  where(id) { const g = this.items.get(id); if (!g) return null; const b = new T.Box3().setFromObject(g), v = new T.Vector3(g.position.x, TOP + .1, g.position.z).project(this.cam), r = this.canvas.getBoundingClientRect(); return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height, b }; }
  edges(id) {  // The box that a thing fills on the page
    const g = this.items.get(id); if (!g) return null; const b = new T.Box3(), v = new T.Vector3(), r = this.canvas.getBoundingClientRect(), out = { l: Infinity, r: -Infinity, t: Infinity, b: -Infinity }; g.traverse(o => { if (o.isMesh && !o.material.isShaderMaterial) b.expandByObject(o); }); if (b.isEmpty()) return null;
    for (let i = 0; i < 8; i++) { v.set(i & 1 ? b.min.x : b.max.x, i & 2 ? b.min.y : b.max.y, i & 4 ? b.min.z : b.max.z).project(this.cam); const x = r.left + (v.x + 1) / 2 * r.width, y = r.top + (1 - v.y) / 2 * r.height; out.l = Math.min(out.l, x); out.r = Math.max(out.r, x); out.t = Math.min(out.t, y); out.b = Math.max(out.b, y); } return out; }
  stir(dx, dy) { if (!this.still) { this.push.x += T.MathUtils.clamp(dx * .0016, -.16, .16); this.push.y += T.MathUtils.clamp(dy * .0008, -.08, .08); } }

  sharp() { const most = this.fixed ? Infinity : Math.sqrt(MOST_PIXELS / Math.max(1, this.canvas.clientWidth * this.canvas.clientHeight)); return Math.min(devicePixelRatio || 1, this.ratio, most); }
  size() { const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (!w || !h) return; this.gl.setPixelRatio(this.sharp()); if (this.at?.stars) this.at.stars.material.uniforms.uPx.value = this.gl.getPixelRatio(); this.gl.setSize(w, h, false); const thin = this.cam.aspect < .8; this.cam.aspect = w / h; if (thin !== w / h < .8) this.settle(); this.cam.fov = this.fov = T.MathUtils.lerp(52, 36, T.MathUtils.smoothstep(w / h, .5, 1.3)); this.changed(); }
  changed(shadows) { this.touched = performance.now(); if (shadows) this.gl.shadowMap.needsUpdate = true; this.dirty = 3; if (this.still && this.running && !this.asked) { this.asked = true; requestAnimationFrame(() => { this.asked = false; if (!this.gone) this.frame(.05); }); } }

  frame(dt) {
    air.time.value += this.still ? 0 : dt; const t = air.time.value, ease = this.still ? 1 : 1 - Math.exp(-dt * 4.5), n = this.now, k = this.look;
    this.stroll(t); n.seat ??= 0; k.seat ??= 0; for (const a of ['turn', 'up', 'far', 'seat']) n[a] += (k[a] - n[a]) * (this.film ? Math.min(ease, 1 - Math.exp(-dt * 1.2)) : ease); this.shift.x += (this.shift.tx - this.shift.x) * ease; this.shift.y += (this.shift.ty - this.shift.y) * ease;
    const e = this.eyes(t, ease), w0 = this.swing; let v = e.v, turn = e.turn, up = e.up;
    if (w0) { w0.s = Math.min(1, w0.s + dt / w0.long); const k = w0.s, q = k * k * k * (k * (k * 6 - 15) + 10), f = w0.from, d = Math.atan2(Math.sin(turn - f.turn), Math.cos(turn - f.turn)); v = f.v.clone().lerp(v, q); turn = f.turn + d * q; up = f.up + (up - f.up) * q; e.wide = f.wide + (e.wide - f.wide) * q; if (k === 1) this.swing = null; else this.dirty = 3; }  // Slow at both ends, and level all the way
    this.eye = { v, turn, up, wide: e.wide }; this.cam.position.copy(v); this.cam.lookAt(v.x - Math.sin(turn) * Math.sin(up), v.y - Math.cos(up), v.z - Math.cos(turn) * Math.sin(up));
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight; this.cam.fov = this.fov + e.wide; if (Math.abs(this.shift.x) + Math.abs(this.shift.y) > .5) this.cam.setViewOffset(w, h, this.shift.x, this.shift.y, w, h); else this.cam.clearViewOffset(); this.cam.updateProjectionMatrix();
    this.push.multiplyScalar(Math.exp(-dt * 2.2)); this.wind.lerp(this.push, 1 - Math.exp(-dt * 5)); const d = air.draft.value, gust = this.still ? 0 : Math.sin(t * .31) * Math.sin(t * .83 + 1); air.wind.value.set(this.wind.x + gust * .1 * d, this.wind.y + Math.cos(t * .47) * .06 * d);
    if (this.at && !this.at.hall) { if (this.hour === 'clock' && t - (this.told ?? -99) > 60) { this.told = t; this.goal = this.aimed(); } if (this.paint(this.still ? 1 : 1 - Math.exp(-dt * .9))) this.dirty = 3; }
    if (this.friend?.visible && !this.still) { const on = this.items.get(this.held || this.chosen); const did = this.friend.userData.step(dt, t, { post: this.post, turn, quiet: !!this.hushed?.(), eye: this.cam.position, thing: on && (this.seen ??= new T.Vector3()).copy(on.position).setY(TOP + on.position.y + .1), dark: 1 - this.dim * .7 }); if (this.calling) this.met(); if (did) this.dirty = 3; if (did > 1) this.gl.shadowMap.needsUpdate = true; }
    if (this.slab?.visible && this.slab.userData.tell(this.paved.way && this.post !== 'middle' ? { altar: 0, desk: Math.PI / 2, studio: Math.PI, signs: -Math.PI / 2 }[this.post] : null, this.paved.way ? this.along?.() ?? null : null, ease)) this.dirty = 3;
    this.burn(dt, t); const out = this.unseen(turn); for (const o of out) o.visible = false; this.gl.render(this.scene, this.cam); for (const o of out) o.visible = true; this.soft(); this.after?.();
  }
  // What stands behind the visitor is not drawn: the half of the hills at their back, a station out of the picture, and one they are standing in (on a narrow screen the altar is seen from where the Ritual Studio is). When the shade is drawn anew, everything is there.
  unseen(turn) {
    if (this.gl.shadowMap.needsUpdate || !this.at || this.at.hall) return []; const c = this.cam, v = c.position, wide = Math.atan(Math.tan(c.fov * Math.PI / 360) * c.aspect) + .4, off = Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn)));
    c.updateMatrixWorld(); const see = (this.sight ??= new T.Frustum()).setFromProjectionMatrix((this.sightOf ??= new T.Matrix4()).multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse));
    const out = this.halves.filter(o => o.visible && (o.userData.half > 0 ? off : Math.PI - off) > Math.PI / 2 + wide);
    for (const [name, p] of Object.entries(this.posts)) if (p.group.visible && name !== (this.over || this.post)) { const b = p.box, inside = !this.swing && v.x > b.min.x - .1 && v.x < b.max.x + .1 && v.z > b.min.z - .1 && v.z < b.max.z + .1; if (inside || !see.intersectsBox(b)) out.push(p.group); }
    return out;
  }
  // Where the eyes are, and which way they look from there. turn: around the room, seen from above, counted from the altar. up: from straight down (0) over level (half of pi).
  eyes(t, ease) {
    const n = this.now, k = this.look, breathe = this.still ? 0 : Math.sin(t * .23) * .006, tan = Math.tan(this.fov * Math.PI / 360) * this.cam.aspect;
    if (this.over === 'floor') { const wide = 24, up = .3, half = Math.tan((this.fov + wide) * Math.PI / 360), back = Math.min(3, 1.42 / Math.min(half, half * this.cam.aspect)); return { v: new T.Vector3(0, Math.cos(up) * back, MID + Math.sin(up) * back), turn: 0, up, wide }; }
    if (this.over) { const d = POSTS[this.over], signs = this.over === 'signs', up = signs ? .24 : .3, back = signs ? Math.max(1.12, .42 / tan) : 1.05; return { v: new T.Vector3(d.at[0] - Math.sin(d.side) * Math.sin(up) * back, d.high + Math.cos(up) * back, d.at[1] + Math.cos(d.side) * Math.sin(up) * back), turn: -d.side, up, wide: 0 }; }
    if (this.post === 'middle') return { v: new T.Vector3(0, BETWEEN.eye, MID), turn: n.turn + breathe, up: n.up, wide: 14 };
    const own = POSTS[this.post], aim = this.aimAt ??= new T.Vector3(); let back, side = 0;
    if (this.post !== 'altar') { back = Math.min(own.most, n.far * Math.max(1, .5 / tan)); side = own.side; aim.set(own.at[0], own.high, own.at[1]); }
    else {
      // Narrow screens step back, so the whole altar stays in view.
      const focus = this.at?.focus; back = n.far * (focus ? Math.min(1.12, Math.max(1, .62 / this.cam.aspect)) : k.on ? Math.max(1, .8 / this.cam.aspect) : Math.max(1, (.98 / 2.95) / tan)); const low = T.MathUtils.smoothstep(back, 1.4, 3); focus ? (this.spotAt ??= focus.clone()).lerp(this.toward || focus, ease) && aim.copy(this.spotAt) : aim.set(0, TOP + .1 + low * .3, 0);
      const at = !focus && k.on && this.items.get(k.on), close = this.closer ??= { k: 0, v: new T.Vector3() }; if (at) close.v.lerp(new T.Vector3(at.position.x, TOP + at.position.y + this.tall * .45, at.position.z), close.k < .02 ? 1 : ease); close.k += ((at ? 1 : 0) - close.k) * ease; if (close.k > .001) aim.lerp(close.v, close.k);
    }
    const turn = n.turn + breathe - side; return { v: new T.Vector3(aim.x + Math.sin(turn) * Math.sin(n.up) * back, aim.y + Math.cos(n.up) * back, aim.z + Math.cos(turn) * Math.sin(n.up) * back), turn, up: n.up, wide: n.seat * 12 };
  }
  soft() {  // The soft shade where things meet (depth.js), for a device that shows the finest step without effort. It goes first when the picture has to get simpler.
    if (this.level !== 'high' && (this.level !== 'auto' || this.modest || this.ratio < this.best)) return;
    if (this.depth) this.depth.draw(this.gl, this.scene, this.cam, .9); else if (this.depth === undefined) { this.depth = null; late('depth').then(m => { this.depth = new m.Depth(); this.changed(); }, () => {}); }
  }
  burn(dt, t) {  // Share the lamps out among the burning candles, nearest ones together.
    const lit = []; let busy = false;
    if (this.at?.hall) { if (this.at.hall.step(this.still ? 1 : dt) && this.still) this.changed(); const all = this.at.hall.lamps(t, this.still); this.lamps.forEach((l, i) => { const s = all[i]; l.distance = 16; l.intensity = s ? s.p * (i ? 1 : .45 + this.dim * 1.1) : 0; if (s) l.position.set(s.x, s.y, s.z); }); return; }
    for (const g of this.items.values()) { const u = g.userData; if (u.step && u.step(this.still ? 1 : dt)) busy = true;
      if (u.power && u.life > 0) { const f = (this.still ? 1 : flicker(t, u.seed, air.draft.value)) * (u.o?.burn || 1); u.beat?.(f); lit.push({ x: g.position.x, y: TOP + g.position.y + u.glow * u.size, z: g.position.z, p: u.power * u.life * f * (this.glow || 1) }); } }
    if (busy && this.still) this.changed();
    // The candles of each station share its light among themselves. The four lamps go to the station someone is at first.
    const groups = [], share_ = (all, first, along) => { const own = [], part = .92 / (1 + all.length * .1); for (const c of all.sort((a, b) => along(a) - along(b))) { const near = own.length && (own.length === LIGHTS || along(c) - along(own.at(-1)) < .3) ? own.at(-1) : null; if (near) { const s = near.p + c.p; for (const a of ['x', 'y', 'z']) near[a] = (near[a] * near.p + c[a] * c.p) / s; near.p = s; } else own.push({ ...c, first }); } for (const o of own) { o.p *= part; groups.push(o); } };
    share_(lit, this.post === 'altar' || this.post === 'middle', c => c.x);
    const goal = this.post === 'altar' && !this.over && !this.swing ? 0 : 1; this.round ??= goal; this.round = this.still ? goal : this.round + Math.sign(goal - this.round) * Math.min(Math.abs(goal - this.round), dt * 1.6);  // From the altar the other stations are out of sight, so their candles light nothing there
    for (const [name, p] of Object.entries(this.posts)) if (p.group.visible) { const own = []; for (const g of p.items) { const u = g.userData, f = this.still ? 1 : flicker(t, u.seed, .4); u.step?.(this.still ? 1 : dt); if (u.power) { u.beat?.(f); if (this.round) own.push({ x: u.at.x, y: u.at.y + u.glow * u.size, z: u.at.z, p: u.power * f * (this.glow || 1) * this.round }); } } share_(own, this.post === name, name === 'studio' ? c => c.x : c => c.z); }
    groups.sort((a, b) => !!b.first - !!a.first || b.p - a.p);
    this.lamps.forEach((l, i) => { l.distance = 9; const s = groups[i]; l.intensity = s ? s.p : 0; if (s) { if (l.castShadow && Math.hypot(l.position.x - s.x, l.position.z - s.z) > .02) this.gl.shadowMap.needsUpdate = true; l.position.set(s.x, s.y + .02, s.z); } });
  }

  start() {
    if (this.running) return; this.running = true; if (this.gone) return; if (this.still) return this.changed(true); this.touched = performance.now(); let last = this.touched, sum = 0, all = [];
    const loop = now => {
      if (!this.running || this.gone) return; this.raf = requestAnimationFrame(loop); const ms = now - last, rest = now - this.touched > REST;
      if (ms < (rest ? 30 : 10)) return;  // A screen that asks for 120 pictures a second gets 60, and half of that when nobody has touched anything for a while
      last = now; if (document.hidden || this.menu?.open) return;  // The room rests behind the open menu, which needs the machine
      const slept = ms > 1500 || ms > 950 && ms < 1100 && this.took < 50;  // A window behind another one is woken about once a second. That is sleep, not a slow device.
      // On its own setting, the picture gets simpler when the device cannot keep up, and finer again when it can. Judged after 70 pictures, or 3 seconds when they come slowly, and before drawing, so that a change of size never shows an empty picture.
      // A few slow pictures among many are a hiccup, such as something loading, so the slowest tenth does not count.
      if (this.fixed || rest || slept) { sum = 0; all = []; } else { sum += ms; all.push(ms); if (all.length >= 70 || sum >= 3000 && all.length >= 4) { const most = all.sort((a, b) => a - b).slice(0, Math.ceil(all.length * .9)); this.judge(most.reduce((a, b) => a + b) / most.length); sum = 0; all = []; } }
      const t = performance.now(); this.frame(slept ? .05 : ms / 1000); this.took = performance.now() - t;  // Real time, so that a slow device shows fewer pictures and not a slower fire
    };
    this.menu = document.querySelector('details.cc'); this.raf = requestAnimationFrame(loop);
  }
  // ms: how long a picture took on average. Fewer dots come first, to reach 60 pictures a second. What costs the look more (shadows, dust, grass) goes only when there would be fewer than about 37.
  judge(ms) {
    const at = this.sharp();
    if (ms > (this.capped ? 37 : at > 1.2 ? 20.5 : 27)) {
      this.good = 0; if (this.trying) { this.trying = false; this.wait = Math.min(200, this.wait * 3); }  // It was too much after all: wait longer before the next try.
      // Some devices never show more than 30 pictures a second, to save the battery. Then fewer dots change nothing, and the visitor gets the full picture back.
      this.first ??= ms; if (!this.capped && at <= 1.2 && ms > 30 && ms < 36 && this.first < 36) { this.capped = true; return this.step(this.best); }
      return this.step(ms > 80 ? .75 : at <= 1.2 && this.ratio > 1 ? 1 : STEPS.find(s => s < at - .04) ?? .75);
    }
    this.trying = false; if (this.ratio >= this.best || ms > 18.5 || ++this.good < this.wait) return;  // Smooth for about ten seconds: try one step finer.
    this.good = 0; this.trying = true; this.step(Math.min(this.best, STEPS.findLast(s => s > this.ratio + .04) ?? this.best));
  }
  step(ratio) {  // One step on the ladder. The same step always gives the same picture, whichever way it was reached.
    this.ratio = ratio; this.size(); const shade = ratio > 1; this.plainer = ratio <= .75; if (this.thin() || this.lamps[0].castShadow !== shade) this.gl.shadowMap.needsUpdate = true; this.lamps[0].castShadow = shade;
  }
  thin() {  // Dust, and half of the grass and leaves
    let other = false; const less = this.ratio <= 1 && !this.fixed; if (this.at?.air) this.at.air.visible = !less && this.airs?.dust !== 0;
    this.place?.traverse(o => { if (!o.isInstancedMesh || (o.userData.full ??= o.count) <= 2000) return; const n = less && this.plainer ? Math.max(2000, o.userData.full >> 1) : o.userData.full; other ||= o.count !== n; o.count = n; }); return other;
  }
  pause() { cancelAnimationFrame(this.raf); }
  stop() { this.running = false; this.pause(); }
  setStill(v) { if (this.still === v) return; const was = this.running; this.stop(); this.still = v; this.settle(); if (was) this.start(); }
}
