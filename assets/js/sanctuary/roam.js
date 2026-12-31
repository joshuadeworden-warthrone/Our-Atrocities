// What a familiar does with its time: where it may walk or fly, and how it gets up, goes, sits down and comes home. familiar.js draws it, and scene.js calls step() for every picture.
// It keeps to the free floor of a place (floor.js) and goes around the altar, the stations and the visitor. During a practice it is at home and quiet, and it is quiet at once when someone turns movement off.
// Nothing here waits for the visitor. It needs no food and no care, it earns nothing, and it is never sad.
import * as T from 'three';
import { FLOOR } from './floor.js';
import { MID, POSTS } from './compass.js';
import { shade } from './effects.js';
import { stand, step as pace, POSTURE, HIGH } from './familiar.js';

const { clamp, smoothstep: edge } = T.MathUtils, lerp = (a, b, k) => a + (b - a) * k, roll = (a, b) => a + Math.random() * (b - a), ease = k => k * k * (3 - 2 * k), pick = a => a[Math.random() * a.length | 0], near = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

// The floor as squares of 10 cm. Nobody comes nearer than a body's width to what stands on it.
const X0 = -2.3, Z0 = -1.65, CELL = .1, NX = 47, NZ = 57, WIDE = .17;
export class Ground {
  constructor(place, boxes, rise) { this.rise = rise ? .012 : 0;
    this.map = FLOOR[place] || '.'.repeat(24 * 29).replace(/\./g, 'K'); this.boxes = [{ min: { x: -.93, z: -.47 }, max: { x: .93, z: .47 } }, ...boxes]; this.shut = new Uint8Array(NX * NZ);
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = X0 + i * CELL, z = Z0 + j * CELL; let no = Math.hypot(x, z - MID) > 1.9 && z > 1.4; for (let a = 0; a < 9 && !no; a++) { const r = a ? WIDE : 0, w = a * Math.PI / 4, px = x + Math.cos(w) * r, pz = z + Math.sin(w) * r; no = this.wall(px, pz); } this.shut[j * NX + i] = +no; }
  }
  wall(x, z) { const i = Math.round((x - X0) / .2), j = Math.round((z - Z0) / .2); return i < 0 || j < 0 || i > 23 || j > 28 || this.map[j * 24 + i] === '#' || this.boxes.some(b => x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z); }
  high(x, z) {  // How high the floor is there. A step becomes a short slope, which a paw does not notice.
    const u = clamp((x - X0) / .2, 0, 22.999), v = clamp((z - Z0) / .2, 0, 27.999), i = u | 0, j = v | 0, at = (a, b) => { const c = this.map[b * 24 + a]; return c === '#' ? null : (c.charCodeAt(0) - 75) * .02; }, q = [at(i, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1)], some = q.find(h => h !== null) ?? 0, [a, b, c, d] = q.map(h => h ?? some);
    return lerp(lerp(a, b, u - i), lerp(c, d, u - i), v - j) + (this.rise && Math.hypot(x, z - MID) < 1.32 ? this.rise : 0); }
  open(x, z, off) { const i = Math.round((x - X0) / CELL), j = Math.round((z - Z0) / CELL); return i >= 0 && j >= 0 && i < NX && j < NZ && !this.shut[j * NX + i] && !(off && Math.hypot(x - off.x, z - off.z) < .42); }
  free(x, z, off, least = 0) { let best = null; for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = X0 + i * CELL, b = Z0 + j * CELL, d = Math.hypot(a - x, b - z); if (d >= least && (!best || d < best.d) && this.open(a, b, off)) best = { x: a, z: b, d }; } return best; }  // The nearest free square
  clear(a, b, off) { const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / .04); for (let i = 0; i <= n; i++) if (!this.open(lerp(a.x, b.x, i / n), lerp(a.z, b.z, i / n), off)) return false; return true; }
  path(from, to, off) {  // The shortest way over free squares, then with as few corners as it can have. Null when there is none.
    const a = this.free(from.x, from.z, off), b = this.free(to.x, to.z, off); if (!a || !b) return null; const id = p => Math.round((p.z - Z0) / CELL) * NX + Math.round((p.x - X0) / CELL), S = id(a), E = id(b), cost = new Float32Array(NX * NZ).fill(1e9), back = new Int32Array(NX * NZ).fill(-1), todo = [[0, S]]; cost[S] = 0; const spot = k => ({ x: X0 + k % NX * CELL, z: Z0 + (k / NX | 0) * CELL }), goal = spot(E);
    while (todo.length) { let m = 0; for (let q = 1; q < todo.length; q++) if (todo[q][0] < todo[m][0]) m = q; const [, k] = todo[m]; todo[m] = todo[todo.length - 1]; todo.pop(); if (k === E) break; const i = k % NX, j = k / NX | 0;
      for (let dj = -1; dj < 2; dj++) for (let di = -1; di < 2; di++) { const u = i + di, v = j + dj; if (!di && !dj || u < 0 || v < 0 || u >= NX || v >= NZ) continue; const n = v * NX + u, p = spot(n); if (!this.open(p.x, p.z, off)) continue; const c = cost[k] + Math.hypot(di, dj) * CELL; if (c < cost[n] - 1e-6) { cost[n] = c; back[n] = k; todo.push([c + Math.hypot(p.x - goal.x, p.z - goal.z), n]); } } }
    if (cost[E] > 1e8) return null; const all = []; for (let k = E; k >= 0; k = back[k]) all.unshift(spot(k)); const way = [all[0]]; let at = 0; while (at < all.length - 1) { let n = all.length - 1; while (n > at + 1 && !this.clear(all[at], all[n], off)) n--; way.push(all[n]); at = n; } return way; }
}

// Where each can be at home: behind a corner of the altar, or beside another station. It sits up high, on a stone or a perch, where it is seen over what stands there.
export const HOMES = ['left', 'right', 'desk', 'studio', 'signs'];
export function homeOf(kind, home, narrow) {
  const s = home === 'left' || home === 'signs' ? -1 : 1, k = { cat: 0, owl: 1, raven: 2 }[kind]; if (home === 'left' || home === 'right') return { x: s * (narrow ? .87 : .98), z: [-.62, -.6, -.58][k], yaw: -s * [.42, .3, .85][k] };
  const [x, z] = home === 'studio' ? [1.18, 3.78] : [s * 1.85, 1.38]; return { x, z, yaw: Math.atan2(-x, MID - z) + (k === 2 ? .6 : 0), else: true };
}
const ACT = { calm: { stay: [70, 160], out: 1, far: .5, sleep: .5, trot: 0, follow: 0 }, natural: { stay: [28, 65], out: 2, far: .8, sleep: .25, trot: .15, follow: .45 }, playful: { stay: [10, 26], out: 3, far: 1, sleep: .06, trot: .65, follow: .85 } };

export function live(pet) {
  const { kind, g, figures, shared, load } = pet, cat = kind === 'cat', k = { cat: 0, owl: 1, raven: 2 }[kind], most = [.95, 1.9, 1.15][k], blob = shade(.16, .3), perches = []; blob.visible = false; pet.room.add(blob);
  const pos = new T.Vector3(), look = { x: 0, y: 0, z: 0 }, go = { x: 0, y: 0, z: 0 }, eye = new T.Vector3(0, 1.4, 2.9), me = { f: null, ground: null, home: null, seat: null, yaw: 0, tilt: 0, on: '', settled: true, moving: false }; let script = null, now = null, thing = null, visit = null, came = null, quiet = false, still = false, t = 0, facing = 0, stuck = false;
  let next = 1, blink = roll(2, 5), shut = 0, tail = 0, flick = roll(2, 6), fluff = 0, shake = roll(18, 40), open = .8, purr = 0, phase = 0, bend = 0, lift = 0, hold = 0, dirty = false, wings = 0;
  const posture = JSON.parse(JSON.stringify({ high: 0, pitch: 0, tail: 0, ...POSTURE.stand })), fig = () => figures[me.on] || Object.values(figures)[0], act = () => ACT[me.f.act] || ACT.natural;

  // --- One body at a time -------------------------------------------------------------------------------------------------
  const show = n => { for (const [name, f] of Object.entries(figures)) { f.g.visible = name === n; f.own.uShow.value = 1; } me.on = n; dirty = true; };
  function* turnInto(n, s = .45) { if (me.on === n || !figures[n]) return; const a = fig(), b = figures[n]; b.g.visible = true; for (let q = 0; q < 1;) { q = Math.min(1, q + (yield) / s); const e = Math.max(.001, ease(q)); a.own.uShow.value = -e; b.own.uShow.value = e; } show(n); }
  function* hold_(s) { while (s > 0) s -= yield; }
  function* pose(name, s = .8) { const to = { high: 0, pitch: 0, tail: 0, ...POSTURE[name] }, from = JSON.parse(JSON.stringify(posture)); for (let q = 0; q < 1;) { q = Math.min(1, q + (yield) / s); const e = ease(q); for (const a of ['high', 'pitch', 'tail']) posture[a] = lerp(from[a], to[a], e); posture.feet = to.feet.map((f, i) => f.map((v, j) => lerp(from.feet[i][j] || 0, v || 0, e))); for (const i of name === 'stand' ? [0, 3] : [1, 2]) posture.feet[i][0] += Math.sin(q * Math.PI) * .012; } }
  function* sitDown() { yield* pose('sit', .9); yield* turnInto('cat'); }
  function* getUp() {  // From whatever it was doing to all four feet
    if (me.on === 'rest') { open = 0; hold = 0; const w = 1.2; for (let s = w; s > 0;) { s -= yield; open = lerp(0, .8, 1 - s / w); } Object.assign(posture, JSON.parse(JSON.stringify({ tail: 0, pitch: 0, ...POSTURE.lie }))); yield* turnInto('walk', .6); yield* pose('stand', .9); if (Math.random() < .6) yield* stretch(); }
    else if (me.on === 'cat') { Object.assign(posture, JSON.parse(JSON.stringify(POSTURE.sit))); yield* turnInto('walk'); yield* pose('stand', .7); } else yield* pose('stand', .7); }
  function* curlUp() { shut = 4; if (me.on === 'cat') yield* getUp(); yield* pose('lie', 1.4); go.x = go.y = go.z = 0; hold = 1; yield* hold_(1); yield* turnInto('rest', .9); }
  function* stretch() { yield* pose('stretch', 1); yield* hold_(1.1); yield* pose('stand', .9); }
  function* groom() { const s = pick([-1, 1]); hold = 1; for (let n = 2 + Math.random() * 3 | 0; n--;) { go.x = s * .55; go.y = .42; go.z = s * .2; yield* hold_(.7); for (let q = 0; q < 2.2;) { q += yield; go.y = .42 + Math.sin(q * 7.5) * .09; } go.x = s * .1; go.y = .05; go.z = 0; yield* hold_(roll(.6, 1.6)); } hold = 0; }

  // --- On its feet ----------------------------------------------------------------------------------------------------------
  const visitor = () => ({ x: eye.x, z: eye.z });
  function* walk(to, fast) {  // Along free floor to a place there. False when no way leads to it, or when it has to go home.
    if (me.on !== 'walk' || posture.high < -.01 || posture.pitch) yield* getUp(); const way = me.ground.path(pos, to, visitor()); if (!way) return false; let v = 0; const top = fast ? .82 : .4, was = quiet; me.moving = true; let i = 1; if (way.length < 2) { me.moving = false; return true; }
    while (i < way.length) {
      const dt = yield, p = way[i], dx = p.x - pos.x, dz = p.z - pos.z, d = Math.hypot(dx, dz), want = Math.atan2(dx, dz), off = near(me.yaw, want), last = i === way.length - 1, slow = last ? Math.min(1, .25 + d * 2.2) : 1, n = way[i + 1], corner = n ? clamp(.35 + d * 1.6 + Math.max(0, Math.cos(near(want, Math.atan2(n.x - p.x, n.z - p.z)))) * .6, 0, 1) : 1;
      const most_ = 2.6 * dt, turn = clamp(off * Math.min(1, dt * 5), -most_, most_); me.yaw += turn; bend = lerp(bend, clamp(-off * .5, -.5, .5), 1 - Math.exp(-dt * 6)); v = lerp(v, top * slow * corner * Math.max(0, Math.cos(clamp(off, -1.5, 1.5))) ** 2, 1 - Math.exp(-dt * 4));
      const go_ = Math.min(d, v * dt); if (d > 1e-4) { pos.x += dx / d * go_; pos.z += dz / d * go_; } if (d < .035) i++;
      const foot = Math.max(v, Math.abs(turn) / dt * .1), beat = pace(figures.walk, phase, foot, { high: posture.high }); phase += dt * beat * (foot < .03 ? 0 : 1); hold = Math.max(hold, 0);
      lift = lerp(lift, me.ground.high(pos.x, pos.z), 1 - Math.exp(-dt * 9)); pos.y = lift; if (!was && quiet) break; }
    // The feet come to stand one after the other
    for (let q = 0; q < .3;) { const dt = yield; q += dt; pace(figures.walk, phase, Math.max(.02, v * (1 - q / .3)), { high: posture.high }); phase += dt * .5; } bend = 0; me.moving = false; Object.assign(posture, JSON.parse(JSON.stringify({ high: 0, pitch: 0, tail: 0, ...POSTURE.stand }))); return i >= way.length; }
  function* face(yaw) { while (Math.abs(near(me.yaw, yaw)) > .06) { const dt = yield, d = clamp(near(me.yaw, yaw) * Math.min(1, dt * 4), -1.9 * dt, 1.9 * dt); me.yaw += d; me.moving = true; pace(figures.walk, phase, .13); phase += dt * 1.1; } me.moving = false; }
  function* leap(to, high, s = .62) {  // To or from the stone: it crouches, springs, and lands on its front feet
    yield* face(Math.atan2(to.x - pos.x, to.z - pos.z)); const from = pos.clone(), up = high > from.y; for (let q = 0; q < 1;) { q = Math.min(1, q + (yield) / .34); posture.high = -.05 * ease(q); posture.pitch = (up ? -.3 : .32) * ease(q); }
    me.moving = true; for (let q = 0; q < 1;) { q = Math.min(1, q + (yield) / s); const e = up ? 1 - (1 - q) ** 1.7 : q; pos.x = lerp(from.x, to.x, q); pos.z = lerp(from.z, to.z, q); pos.y = up ? lerp(from.y, high, e) + Math.sin(q * Math.PI) * .12 : lerp(from.y, high, q * q) + Math.sin(q * Math.PI) * .07; posture.pitch = up ? lerp(-.75, .1, q) : lerp(.1, .62, q); posture.high = Math.sin(q * Math.PI) * .02; const a = Math.sin(q * Math.PI); posture.feet = [[.02 * a, .08 + .075 * a, .5 * a], [.02 * a, .08 + .06 * a, .5 * a], [.01 * a, -.143 - .06 * a, .4 * a], [.01 * a, -.143 - .05 * a, .4 * a]]; }
    lift = high; me.moving = false; posture.pitch *= .5; posture.high = -.05; yield* pose('stand', .3); }
  const atHome = () => Math.hypot(pos.x - me.home.x, pos.z - me.home.z) < .02 && !me.out;
  function* leave() { if (!atHome()) { yield* getUp(); return true; } const to = me.ground.free(me.home.x, me.home.z, visitor(), .42); if (!to) return false; yield* getUp(); me.out = true; yield* leap(to, me.ground.high(to.x, to.z)); return true; }
  function* goHome() { if (atHome()) return; stuck = true; if (me.on !== 'walk') yield* getUp(); const h = me.home, by = me.ground.free(h.x, h.z, visitor(), .42); if (!by) return; if (!(yield* walk(by, me.f.act === 'playful' && Math.random() < .5)) && !quiet) return; if (Math.hypot(pos.x - by.x, pos.z - by.z) > .06) { if (!(yield* walk(by))) return; }
    stuck = false; yield* leap(h, me.home.top); pos.set(h.x, me.home.top, h.z); me.out = false; yield* face(h.yaw); me.yaw = h.yaw; yield* sitDown(); }

  // --- What it feels like doing ---------------------------------------------------------------------------------------------
  const spots = () => [[1.3, .75], [-1.3, .75], [1.2, -.75], [-1.2, -.75], [0, -.82], [1.25, 1.35], [-1.25, 1.35], [1.2, 3.3], [-1.2, 3.3], [.5, 1.15], [-.5, 1.15], [0, 3.35]].map(([x, z]) => me.ground.free(x, z, visitor())).filter(p => p && Math.hypot(p.x - pos.x, p.z - pos.z) > .5);
  const byVisitor = () => { const d = visit && visit !== 'middle' ? POSTS[visit].side : 0, a = visit === 'altar' ? [.95 * (me.home.x < 0 ? -1 : 1), .85] : visit === 'middle' ? [-Math.sin(facing) * 1.3, MID - Math.cos(facing) * 1.3] : [Math.sin(d) * .85 + Math.cos(d) * .55, MID - Math.cos(d) * .85 + Math.sin(d) * .55]; return me.ground.free(a[0], a[1], visitor()); };
  function* linger(long) { yield* face(Math.atan2(eye.x - pos.x, eye.z - pos.z) + roll(-.5, .5)); const r = Math.random(); if (r < .22) yield* stretch(); if (r < .3) { yield* pose('lie', 1.3); yield* wait(long); return; } yield* sitDown(); if (r > .75) yield* groom(); yield* wait(long); }
  function* wait(s) { const q = quiet, v = came; while (s > 0 && quiet === q && came === v) s -= yield; }
  function* cats() {
    while (true) {
      yield; if (stuck) { stuck = false; yield* hold_(2); }  // When no way leads home, it waits and tries again
      if (quiet || me.f.rest) { if (!atHome()) yield* goHome(); if (stuck) continue; if (me.f.rest && me.on !== 'rest') yield* curlUp(); while (quiet || me.f.rest) { if (!me.f.rest && me.on === 'rest') break; yield; } if (me.on === 'rest' && !me.f.rest) { yield* getUp(); yield* sitDown(); } continue; }
      if (!figures.walk || !figures.cat) { yield; continue; }
      const a = act(); if (came) { const c = came; came = null; if (c.call && visit === 'altar') { if (atHome()) { if (me.on === 'rest') { yield* getUp(); yield* sitDown(); } } else yield* goHome(); toEyes(eye); next = 8; yield* wait(6); continue; } if (c.call || Math.random() < a.follow) { yield* leave(); const p = byVisitor(); if (p) { yield* walk(p, c.call || Math.random() < a.trot); if (!quiet) { yield* face(Math.atan2(eye.x - pos.x, eye.z - pos.z)); yield* sitDown(); toEyes(eye); yield* wait(roll(9, 22)); } } continue; } }
      if (atHome()) { if (me.on === 'rest') { yield* getUp(); yield* sitDown(); } yield* wait(roll(...a.stay) * .5); if (came || quiet) continue; const r = Math.random(); if (r < a.sleep) { yield* curlUp(); yield* wait(roll(40, 110)); continue; } if (r < a.sleep + .3) yield* groom(); yield* wait(roll(...a.stay) * .5); if (came || quiet) continue; if (!(yield* leave())) { yield* hold_(2); continue; } }
      for (let n = 1 + Math.random() * a.out | 0; n > 0 && !quiet && !came; n--) { const all = spots(); if (!all.length) break; if (yield* walk(pick(all), Math.random() < a.trot)) if (!quiet && !came) yield* linger(roll(6, 20)); if (me.on !== 'walk' || posture.high < -.01) yield* getUp(); }
      if (!came) yield* goHome(); } }

  // --- Wings ----------------------------------------------------------------------------------------------------------------
  // The way through the air is one high curve over the free floor, never through what stands on it. An owl glides and hardly beats its wings; a raven rows.
  function* fly(to, yaw, high) {
    const w = figures[kind].wings, from = pos.clone(), end = new T.Vector3(to.x, high, to.z), far = Math.hypot(end.x - from.x, end.z - from.z), over = Math.max(from.y, end.y) + (k === 1 ? .3 : .42) + (across(from, end) ? .42 : 0), long = Math.max(1.1, far / (k === 1 ? 1.25 : 1.5) + .5), go_ = Math.atan2(end.x - from.x, end.z - from.z); if (far < .05) return;
    while (Math.abs(near(me.yaw, go_)) > .25) { const dt = yield; me.yaw += clamp(near(me.yaw, go_) * Math.min(1, dt * 8), -5 * dt, 5 * dt); dirty = true; } me.moving = true; for (let q = 0; q < 1;) { q = Math.min(1, q + (yield) / .22); me.tilt = .35 * w.top * q; wings = ease(q); pos.y = from.y - .012 * Math.sin(q * Math.PI); }
    let beat = 0; for (let q = 0; q < 1;) { const dt = yield; q = Math.min(1, q + dt / long); const e = q < .5 ? 2 * q * q * .55 + q * .45 : 1 - (2 * (1 - q) ** 2 * .55 + (1 - q) * .45), h = Math.sin(Math.PI * Math.min(1, e)) ** .8; pos.x = lerp(from.x, end.x, e); pos.z = lerp(from.z, end.z, e); pos.y = lerp(from.y, end.y, e) + (over - Math.max(from.y, end.y)) * h + (from.y < end.y ? .1 : .14) * Math.sin(Math.PI * e);
      me.yaw += near(me.yaw, q > .82 ? yaw : go_) * Math.min(1, dt * (q > .82 ? 7 : 5)); me.tilt = q < .72 ? lerp(me.tilt, w.top, 1 - Math.exp(-dt * 6)) : lerp(me.tilt, -.18, 1 - Math.exp(-dt * 7)); const work = q < .3 || q > .74 ? 1 : k === 1 ? .22 : .7; beat += dt * (k === 1 ? 3.1 : 4.2) * (.55 + .45 * work) * Math.PI * 2; w.beat(Math.sin(beat) * (.18 + .62 * work) + .16, Math.sin(beat - .9) * (.12 + .5 * work), q > .8 ? 1 : 0); wings = 1; }
    pos.copy(end); for (let q = 0; q < 1;) { q = Math.min(1, q + (yield) / .3); wings = 1 - ease(q); me.tilt = lerp(-.18, 0, q); w.beat(.5 * (1 - q), .2, 1); } wings = 0; me.tilt = 0; me.yaw = yaw; lift = pos.y; me.moving = false; fluff = .5; dirty = true; }
  const across = (a, b) => { for (let i = 1; i < 12; i++) { const x = lerp(a.x, b.x, i / 12), z = lerp(a.z, b.z, i / 12); if (Math.abs(x) < 1.1 && Math.abs(z) < .6) return true; } return false; };
  function* hop(to) { const from = pos.clone(), d = Math.hypot(to.x - pos.x, to.z - pos.z), n = Math.max(1, Math.round(d / .16)), yaw = Math.atan2(to.x - pos.x, to.z - pos.z); for (let q = 0; q < 1;) { q = Math.min(1, q + (yield) * 6); me.yaw += near(me.yaw, yaw) * q; } for (let i = 0; i < n; i++) { for (let q = 0; q < 1;) { q = Math.min(1, q + (yield) / .2); const e = (i + q) / n; pos.x = lerp(from.x, to.x, e); pos.z = lerp(from.z, to.z, e); pos.y = me.ground.high(pos.x, pos.z) + Math.sin(q * Math.PI) * .05; me.tilt = Math.sin(q * Math.PI) * .16; } yield* hold_(roll(.05, .5)); } me.tilt = 0; dirty = true; }
  function* ruffle() { fluff = 1; yield* hold_(1.2); }
  function* preen() { const s = pick([-1, 1]); hold = 1; for (let n = 2 + Math.random() * 3 | 0; n--;) { go.x = s * roll(1.1, 1.5) * (k === 1 ? 1.1 : .8); go.y = .4; go.z = s * .3; fluff = .4; yield* hold_(roll(.8, 1.7)); go.y = .25; yield* hold_(.3); } hold = 0; }
  function* birds() {
    while (true) { yield; const h = me.home, seats = [{ x: h.x, z: h.z, yaw: h.yaw, top: h.top }, ...perches];
      if (quiet || me.f.rest) { if (me.out) { yield* fly(h, h.yaw, h.top); me.out = false; } while (quiet || me.f.rest) yield; continue; }
      const a = act(); yield* wait(came ? .4 : roll(...a.stay) * (me.out ? .5 : .8)); if (quiet || me.f.rest) continue;
      if (came) { const c = came; came = null; if (!c.call && Math.random() > a.follow) continue; if (k === 1 || visit === 'altar') { const s = seats.filter(s => Math.hypot(s.x - pos.x, s.z - pos.z) > .1).sort((p, q) => Math.hypot(p.x - eye.x, p.z - eye.z) - Math.hypot(q.x - eye.x, q.z - eye.z))[0]; if (s) { yield* fly(s, s.yaw, s.top); me.out = s !== seats[0]; } } else { const p = byVisitor(); if (p) { yield* fly(p, Math.atan2(eye.x - p.x, eye.z - p.z), me.ground.high(p.x, p.z)); me.out = true; } } toEyes(eye); continue; }
      const r = Math.random(); if (r < .3) { yield* preen(); continue; } if (r < .42) { yield* ruffle(); continue; }
      if (me.out && Math.random() < .6) { yield* fly(h, h.yaw, h.top); me.out = false; continue; }
      if (k === 2 && r > .72) { const all = spots(); let p = all.length && pick(all); if (p) { yield* fly(p, me.yaw, me.ground.high(p.x, p.z)); me.out = true; for (let n = 2 + Math.random() * 3 | 0; n-- && !quiet && !came;) { yield* wait(roll(.6, 2.5)); const q = me.ground.free(pos.x + roll(-.5, .5), pos.z + roll(-.5, .5), visitor()); if (q && me.ground.clear(pos, q, visitor())) yield* hop(q); go.y = .3; yield* hold_(.5); } } continue; }
      const s = pick(seats.filter(s => Math.hypot(s.x - pos.x, s.z - pos.z) > .1)); if (s) { yield* fly(s, s.yaw, s.top); me.out = s !== seats[0]; } } }

  // --- Eyes -----------------------------------------------------------------------------------------------------------------
  const head = () => fig().own.uPivot.value, local = v => g.worldToLocal(v.clone()).sub(head()), aside = (a, v) => { if (k < 2 || !v) return a; const p = local(v), b = Math.atan2(p.x, p.z), d = a - b; return Math.abs(d) < .62 ? b + (Math.abs(d) > .01 ? Math.sign(d) : b > 0 ? -1 : 1) * .72 : a; };  // A raven's eyes are at the sides: it never turns its bill straight at what it looks at
  const toEyes = (v, top = most) => { const p = local(v), a = aside(Math.atan2(p.x, p.z), v), u = Math.atan2(p.y - .05, Math.hypot(p.x, p.z)); go.x = clamp(a, -top, top); go.y = clamp(-u, me.on === 'cat' || k ? -.4 : -.6, .35); };
  const settle = () => { g.position.copy(pos); g.rotation.set(0, me.yaw, 0); const f = fig(); if (k) f.g.rotation.x = me.tilt; g.updateMatrixWorld(true); for (const [n, b] of Object.entries(figures)) { b.look(look.x, look.y - (n === 'walk' ? posture.pitch * .85 : 0) - (k ? me.tilt * .8 : 0), look.z); b.own.uMove.value.copy(b.own.uMove.value); b.sink(b.own.uMove.value.z); } const floor = me.ground ? me.ground.high(pos.x, pos.z) : 0, up = pos.y - floor; blob.visible = g.visible && (cat ? me.on === 'walk' || !!me.out : !!me.out && up < .4 || wings > .1) && up < 1.6; blob.position.set(pos.x, floor + .004, pos.z); blob.rotation.y = me.yaw; blob.scale.set((cat ? .3 : .3 + wings * .5) * (1 + up * .4), 1, (cat && me.on === 'walk' ? .74 : .4) * (1 + up * .3)); if (figures[kind]?.wings) figures[kind].wings.open(wings, shared); };
  // Home at once, awake or asleep: at the start, when a place changes, and whenever movement is off
  const reset = () => { script = null; me.out = false; me.moving = false; wings = 0; me.tilt = 0; pos.set(me.home.x, me.home.top, me.home.z); me.yaw = me.home.yaw; lift = pos.y; Object.assign(posture, JSON.parse(JSON.stringify({ high: 0, pitch: 0, tail: 0, ...POSTURE.stand }))); show(cat ? me.f.rest && figures.rest ? 'rest' : figures.cat ? 'cat' : 'rest' : kind); hold = 0; go.x = go.y = go.z = 0; Object.assign(look, go); g.position.copy(pos); g.rotation.y = me.yaw; g.updateMatrixWorld(true); open = me.f.rest ? 0 : .8; shared.uEye.value.x = open; const m = fig().own.uMove.value; m.set(0, 0, k && me.f.rest ? 1 : 0, k && me.f.rest ? .35 : 0); if (!me.f.rest) { toEyes(eye, .5); Object.assign(look, go); } settle(); };

  return {
    get body() { return fig().body; }, get state() { return { x: pos.x, y: pos.y, z: pos.z, yaw: me.yaw, on: me.on, out: !!me.out, moving: me.moving, wings }; }, ground: () => me.ground,
    // f: the familiar as it is saved. room: { place, boxes, narrow, eye, still }.
    place(f, room) {
      const key = [f.key, f.home, room.place, room.narrow, room.boxes.length, !!room.rise].join(); eye.copy(room.eye); const rested = me.f && me.f.rest !== f.rest; still = room.still; me.f = f;
      if (key !== me.key) { me.key = key; me.ground = new Ground(room.place, room.boxes, room.rise); const h = homeOf(kind, f.home, room.narrow); if (h.else && !me.ground.open(h.x, h.z)) { const p = me.ground.free(h.x, h.z); if (p) { h.x = p.x; h.z = p.z; } } h.top = HIGH[kind] + (h.else ? me.ground.high(h.x, h.z) : 0); me.home = h; pet.seats(h);
        perches.length = 0; if (!cat && !h.else) perches.push({ x: -h.x, z: h.z, yaw: -h.yaw, top: h.top }); else if (!cat) for (const s of ['left', 'right']) { const o = homeOf(kind, s, room.narrow); perches.push({ ...o, top: HIGH[kind] }); } pet.others(perches); const wide = cat ? .2 : .13; me.ground = new Ground(room.place, [...room.boxes, ...[h, ...perches].map(p => ({ min: { x: p.x - wide, z: p.z - wide }, max: { x: p.x + wide, z: p.z + wide } }))], room.rise); reset(); }
      else if (still || rested && (still || cat && !figures.walk)) reset();
      if (!still) for (const n of cat ? ['cat', 'rest', 'walk'] : []) if (!figures[n]) load(n); },
    // Called for every picture. Gives back 2 when its shadow has to be drawn anew, 1 while it is going somewhere, 0 otherwise.
    step(dt, time, w) {
      t = time; dt = Math.min(dt, .1); eye.copy(w.eye); thing = w.thing; facing = w.turn || 0; if (w.post !== visit) { if (visit && !me.f.rest) came = { post: w.post }; visit = w.post; } if (quiet !== w.quiet) quiet = w.quiet; dirty = false;
      script ??= (cat ? cats : birds)(); if (!now) { now = script; now.next(); } else if (now !== script) { now = script; now.next(); } now.next(dt);
      const f = fig(), u = f.own.uMove.value, asleep = me.on === 'rest' || k && me.f.rest && !me.out; shared.uEye.value.y = lerp(shared.uEye.value.y, w.dark, 1 - Math.exp(-dt * 1.5)); u.x = Math.sin(t * (k === 0 ? (asleep ? 1.5 : 2.1) : 1.7)) * (asleep ? 1.25 : .8);
      if (asleep) { if (k) { u.w = lerp(u.w, .35, 1 - Math.exp(-dt)); u.z = lerp(u.z, 1, 1 - Math.exp(-dt)); go.x = go.y = go.z = 0; } if ((flick -= dt) < 0) { flick = roll(9, 26); tail = 1; } tail *= Math.exp(-dt * 1.6); u.y = Math.sin(t * 5) * tail * .3; if (!hold || k) shared.uEye.value.x = lerp(shared.uEye.value.x, purr > 0 ? .45 : 0, 1 - Math.exp(-dt * 3)); else shared.uEye.value.x = purr > 0 ? .45 : 0; purr -= dt; if (!k) { look.x = look.y = look.z = 0; } }
      else {
        if (k) u.z = lerp(u.z, 0, 1 - Math.exp(-dt * 4)); if (me.moving && !hold) { go.x = k ? 0 : clamp(-bend * 1.2, -.5, .5); go.y = k ? 0 : .06; go.z = 0; next = .5; }
        else if (!hold && (next -= dt) < 0) { const r = Math.random(); next = [roll(5, 15), roll(4, 13), roll(1.6, 7)][k]; go.z = 0; if (thing && r < (quiet ? .2 : .4)) toEyes(thing); else if (r < .68) toEyes(eye); else { go.x = clamp(aside(roll(-most, most) * .75, eye), -most, most); go.y = roll(-.14, .2); } if (k && Math.random() < .3) go.z = roll(-.42, .42) * (k === 2 ? 1 : .7); }
        const e = 1 - Math.exp(-dt * [hold ? 6 : 2.6, 7, 15][k]); for (const a of ['x', 'y', 'z']) look[a] = lerp(look[a], go[a], e);  // A cat turns slowly; birds turn at once and then hold still
        if ((blink -= dt) < 0) { blink = roll(3, 11); shut = [1.1, .42, .16][k]; } shut -= dt; open = lerp(open, shut > 0 ? 0 : .8, 1 - Math.exp(-dt * [7, 16, 40][k])); shared.uEye.value.x = open;
        if (!k) { const up = me.on === 'walk'; if ((flick -= dt) < 0) { flick = roll(4, 15); tail = roll(.5, 1); } tail *= Math.exp(-dt * .5); u.y = lerp(u.y, me.moving ? Math.sin(phase * Math.PI * 2) * .22 : Math.sin(t * 2.1) * tail, 1 - Math.exp(-dt * 5)); u.w = lerp(u.w, up ? posture.tail + (me.moving ? me.f.act === 'playful' ? 1 : .35 : 0) : 0, 1 - Math.exp(-dt * 4)); f.own.uTail.value.y = lerp(f.own.uTail.value.y, up ? bend : 0, 1 - Math.exp(-dt * 6)); }
        else { if ((shake -= dt) < 0) { shake = roll(25, 70); fluff = 1; } fluff *= Math.exp(-dt * 1.1); u.w = lerp(u.w, wings > .1 ? 0 : fluff > .05 ? fluff * (.8 + .2 * Math.sin(t * 38)) : 0, 1 - Math.exp(-dt * 9)); } }
      if (cat && figures.walk && !me.moving && figures.walk.g.visible) stand(figures.walk, posture); if (cat && figures.walk && me.moving && posture.pitch) stand(figures.walk, posture);
      if (figures.walk) figures.walk.own.uTail.value.x = shared.uTail.value.x; settle(); const settled = !me.moving; if (settled !== me.settled) { me.settled = settled; dirty = true; } if (k) f.own && (fig().body.castShadow = !me.moving); return dirty ? 2 : me.moving || wings ? 1 : 0; },
    greet(at) { eye.copy(at); purr = 4; if (still) return; if (me.f.rest) { tail = 1; flick = 6; return; } toEyes(at); go.z = k === 2 ? .3 : 0; next = 5; blink = k ? 1.2 : .9; if (k) { fluff = .8; shake = 40; } },  // When someone touches it: it looks up. That is all.
    call() { if (!still && !me.f.rest) came = { call: true, post: visit }; },
    now(what) { if (cat && figures[what]) { script = (function* () { me.out = true; yield* (what === 'walk' ? getUp() : hold_(.1)); while (true) yield; })(); } },
    drop() { blob.removeFromParent(); }
  };
}
