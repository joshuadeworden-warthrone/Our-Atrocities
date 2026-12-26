// What the visitor has set up in the Sanctuary. Everything stays in this browser (localStorage) and nothing is sent anywhere.
// clean() is the only way in: saved data and imported files both pass through it, so a damaged or hostile file cannot reach the page.
const KEY = 'oa-sanctuary', V = 1;
export const TABLE = { w: 1.9, d: .78 }, MOST = 24, MOST_SAVED = 40;
export const TYPES = {  // r: how much room it takes on the altar, in meters. does: what it can do. text: it carries the visitor's own words.
  pillar: { r: .055, does: 'light' }, taper: { r: .055, does: 'light' }, incense: { r: .085, does: 'light' }, bowl: { r: .115, does: 'fill' },
  bell: { r: .065, does: 'ring' }, book: { r: .15, does: 'open' }, flowers: { r: .1, colors: ['white', 'gold', 'red'] },
  crystal: { r: .075 }, stone: { r: .06 }, note: { r: .085, text: 600 }, name: { r: .1, text: 80 }
};
export const PLACES = ['chamber', 'ruin', 'woodland', 'sky', 'plain'], CLOTHS = ['none', 'red', 'black', 'ivory', 'blue', 'green'];
export const SOUNDS = ['none', 'fire', 'wind', 'rain', 'night'], WEATHER = ['clear', 'mist', 'rain'], QUALITY = ['auto', 'low', 'high'];

const one = (v, list, other) => list.includes(v) ? v : other;
const num = (v, lo, hi, other) => typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : other;
const words = (v, n) => typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '').slice(0, n) : '';
let n = 0;
export const newId = () => 'o' + Date.now().toString(36) + (n++).toString(36);

function thing(o) {
  if (!o || typeof o !== 'object' || !Object.hasOwn(TYPES, o.type)) return null;
  const t = TYPES[o.type], x = TABLE.w / 2 - t.r, z = TABLE.d / 2 - t.r;
  const out = { id: newId(), type: o.type, x: num(o.x, -x, x, 0), z: num(o.z, -z, z, 0), turn: num(o.turn, -360, 360, 0), on: o.on === true };
  if (t.colors) out.color = one(o.color, t.colors, t.colors[0]);
  if (t.text) out.text = words(o.text, t.text);
  return out;
}
const things = list => (Array.isArray(list) ? list : []).slice(0, MOST).map(thing).filter(Boolean);
const altar = a => ({ cloth: one(a?.cloth, CLOTHS, 'red'), things: things(a?.things) });

// The first altar a visitor sees. It is our own arrangement and follows no tradition.
export const FIRST = { cloth: 'red', things: [
  { type: 'pillar', x: -.52, z: -.12, on: true }, { type: 'pillar', x: -.36, z: -.21, on: true }, { type: 'taper', x: .4, z: -.2, on: true }, { type: 'taper', x: .58, z: -.13, on: true },
  { type: 'flowers', x: -.7, z: -.2, color: 'white' }, { type: 'bowl', x: 0, z: -.14, on: true }, { type: 'incense', x: .77, z: .03, on: true },
  { type: 'book', x: -.2, z: .17, turn: 6 }, { type: 'bell', x: .28, z: .14 }, { type: 'stone', x: .5, z: .2 }] };

export function clean(s) {
  s = s && typeof s === 'object' ? s : {};
  return { v: V, place: one(s.place, PLACES, 'chamber'), ...altar(s.things ? s : FIRST),
    light: num(s.light, 0, 1, .5), sound: one(s.sound, SOUNDS, 'none'), volume: num(s.volume, 0, 1, .5), mute: s.mute === true,
    weather: one(s.weather, WEATHER, 'clear'), quality: one(s.quality, QUALITY, 'auto'), motion: one(s.motion, ['auto', 'moving', 'still'], 'auto'), flat: s.flat === true,
    saved: (Array.isArray(s.saved) ? s.saved : []).slice(0, MOST_SAVED).filter(a => a && typeof a === 'object').map(a => ({ id: newId(), name: words(a.name, 60) || 'Altar', when: /^\d{4}-\d\d-\d\d$/.test(a.when) ? a.when : '', place: one(a.place, PLACES, 'chamber'), ...altar(a) })) };
}

export const store = {
  data: null, kept: true,  // kept: false when the browser refuses to save
  load() { let s = null; try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) {} this.data = clean(s); return this.data; },
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.data)); this.kept = true; } catch (e) { this.kept = false; } return this.kept; },
  export() { return JSON.stringify({ about: 'Our Atrocities, the Sanctuary. Your altar and settings.', ...this.data }, null, 1); },
  import(text) {  // Throws when the file is not ours, and then changes nothing.
    if (text.length > 1e6) throw new Error('too big');
    const s = JSON.parse(text);
    if (!s || s.v !== V || !Array.isArray(s.things)) throw new Error('not ours');
    return this.data = clean(s);
  },
  erase() { try { localStorage.removeItem(KEY); } catch (e) {} return this.data = clean(null); }
};

// Keep things on the table and out of each other: the one being moved gives way.
export function settle(list, o) {
  const r = TYPES[o.type].r, X = TABLE.w / 2 - r, Z = TABLE.d / 2 - r, keep = () => { o.x = Math.min(X, Math.max(-X, o.x)); o.z = Math.min(Z, Math.max(-Z, o.z)); };
  const hit = () => list.find(b => b.id !== o.id && Math.hypot(b.x - o.x, b.z - o.z) < r + TYPES[b.type].r - .001);
  keep();
  for (let i = 0; i < 12; i++) {
    const b = hit(); if (!b) return true;
    const d = Math.hypot(o.x - b.x, o.z - b.z) || .001, need = r + TYPES[b.type].r;
    o.x = b.x + (o.x - b.x || .001) / d * need; o.z = b.z + (o.z - b.z) / d * need; keep();
  }
  return !hit();
}
export function freeSpot(list, type) {  // The free place nearest the front and middle, or null when the altar is full.
  const r = TYPES[type].r; let best = null;
  for (let x = -TABLE.w / 2 + r; x <= TABLE.w / 2 - r + .001; x += .04) for (let z = -TABLE.d / 2 + r; z <= TABLE.d / 2 - r + .001; z += .04) {
    if (list.some(b => Math.hypot(b.x - x, b.z - z) < r + TYPES[b.type].r + .01)) continue;
    const far = Math.abs(x) + Math.abs(z - .15);
    if (!best || far < best.far) best = { x, z, far };
  }
  return best && { x: best.x, z: best.z };
}
