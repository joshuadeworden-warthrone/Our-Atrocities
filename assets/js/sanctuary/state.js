// What the visitor has set up in the Sanctuary. Everything stays in this browser (localStorage) and nothing is sent anywhere.
// clean() is the only way in: saved data and imported files both pass through it, so a damaged or hostile file cannot reach the page.
import { CARDS, whole } from './deck.js';
const KEY = 'oa-sanctuary', V = 4;  // Version 2 knows the things in LATER, version 3 the parts of a practice in EXTRA, version 4 the marks of the journal. See needs().
export const TABLE = { w: 1.9, d: .78 }, MOST = 24, MOST_SAVED = 40;
export const TYPES = {  // r: how much room it takes on the altar, in meters. does: what it can do. text: it carries the visitor's own words. of: which one it is, by its id under "which" in data/sanctuary.json.
  pillar: { r: .055, does: 'light' }, taper: { r: .055, does: 'light' }, lamp: { r: .065, does: 'light' }, incense: { r: .085, does: 'light' }, bowl: { r: .115, does: 'fill' },
  bell: { r: .065, does: 'ring' }, book: { r: .15, does: 'open' }, flowers: { r: .1, colors: ['white', 'gold', 'red'] },
  crystal: { r: .075 }, stone: { r: .06 }, beads: { r: .085 }, note: { r: .085, text: 600 }, name: { r: .1, text: 80 },
  symbol: { r: .08, of: ['ankh', 'crescent', 'cross', 'wheel', 'khanda', 'ninestar', 'om', 'hand', 'pentacle', 'david', 'hammer', 'torii', 'yinyang'] },
  artifact: { r: .085, of: ['cone', 'kiddush', 'lota', 'lamp', 'shell', 'stupa'] }, deck: { r: .085, does: 'cards' }
};
const LATER = ['symbol', 'artifact', 'deck'];  // Things that version 1 of this file does not know and would throw away
export const PLACES = ['chamber', 'ruin', 'woodland', 'sky', 'plain', 'garden', 'temple', 'study', 'newgrange'], OPEN = ['ruin', 'woodland', 'sky', 'garden'], CLOTHS = ['none', 'red', 'black', 'ivory', 'blue', 'green'];
export const SOUNDS = ['none', 'fire', 'wind', 'rain', 'night'], WEATHER = ['clear', 'mist', 'rain'], QUALITY = ['auto', 'low', 'balanced', 'high'];

// A guided practice is a list of steps. The parts and the things a step can do are fixed, so a saved or imported practice can only ask for these.
export const PARTS = ['prepare', 'open', 'words', 'act', 'quiet', 'close'], QUIET = [0, 1, 3, 5, 10, 20], MOST_RITUALS = 40, MOST_STEPS = 20, MOST_NOTES = 200;
export const DOES = ['light:pillar', 'light:taper', 'light:lamp', 'light:incense', 'out', 'fill', 'ring', 'open', 'place:flowers', 'place:stone', 'place:crystal', 'place:beads', 'write', 'name'];

// Meditation. The choices are kept for the next time. pace: seconds in and seconds out. chime: every so many minutes.
export const SITS = [0, 1, 3, 5, 10, 15, 20, 30, 45, 60], PACES = ['none', '3-3', '4-4', '4-6', '5-5'], LOOKS = ['altar', 'circle', 'candle', 'word', 'dark'], HUES = ['gold', 'blue', 'green', 'rose'], CHIMES = [0, 1, 2, 5, 10], GUIDES = ['none', 'body', 'sounds', 'day', 'someone'];

const one = (v, list, other) => list.includes(v) ? v : other;
const num = (v, lo, hi, other) => typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : other;
const words = (v, n) => typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '').slice(0, n) : '';
// What the journal can put on anything the visitor has kept: a star, a ribbon, the name of a folder, and tags. Only what is set is there.
export const MARKS = ['fav', 'ribbon', 'folder', 'tags'], MOST_TAGS = 12, MOST_FOLDERS = 40;
export const label = (v, n) => words(v, 400).replace(/\s+/g, ' ').trim().slice(0, n).trim();
export const folder = v => label(v, 40), tags = v => { const seen = new Set(); return (Array.isArray(v) ? v : []).slice(0, 60).map(x => label(x, 30)).filter(x => x && !seen.has(x.toLowerCase()) && seen.add(x.toLowerCase())).slice(0, MOST_TAGS); };
const marks = o => { const out = {}, f = folder(o?.folder), l = tags(o?.tags); if (o?.fav === true) out.fav = true; if (o?.ribbon === true) out.ribbon = true; if (f) out.folder = f; if (l.length) out.tags = l; return out; };
let n = 0;
export const newId = () => 'o' + Date.now().toString(36) + (n++).toString(36);

function thing(o) {
  if (!o || typeof o !== 'object' || !Object.hasOwn(TYPES, o.type)) return null;
  const t = TYPES[o.type], x = TABLE.w / 2 - t.r, z = TABLE.d / 2 - t.r;
  const out = { id: newId(), type: o.type, x: num(o.x, -x, x, 0), z: num(o.z, -z, z, 0), turn: num(o.turn, -360, 360, 0), on: o.on === true };
  if (t.colors) out.color = one(o.color, t.colors, t.colors[0]);
  if (t.text) out.text = words(o.text, t.text);
  if (t.of) out.of = one(o.of, t.of, t.of[0]);
  if (o.made === true) out.made = true;  // Set out by the practice under way
  return out;
}
const things = list => (Array.isArray(list) ? list : []).slice(0, MOST).map(thing).filter(Boolean);
const altar = a => ({ cloth: one(a?.cloth, CLOTHS, 'red'), things: things(a?.things) });

const day = v => { const d = /^\d{4}-\d\d-\d\d$/.test(v) && new Date(v + 'T12:00Z'); return d && !isNaN(d) && d.toISOString().startsWith(v) ? v : ''; };  // A day that exists
const ofOurs = v => typeof v === 'string' && /^[a-z]{1,20}$/.test(v) ? v : '';  // The id of a practice or tradition in data/sanctuary-practices.json
function step(s) {
  const out = { part: one(s.part, PARTS, 'act'), title: words(s.title, 80), text: words(s.text, 1200) };
  if (DOES.includes(s.do)) out.do = s.do; if (out.part === 'quiet') out.minutes = 1; if (s.optional === true) out.optional = true;
  if (s.quote) { out.quote = words(s.quote, 400); out.by = words(s.by, 120); } return out;
}
const EXTRA = ['altar', 'safety', 'from', 'moon'];  // What a practice may also have, and versions 1 and 2 would drop
export const bare = a => { const out = altar(a); out.things = out.things.filter(o => !TYPES[o.type].text); return out; };  // An altar without the words written on it
export function ritual(r) {  // of: the practice of ours it started from. An own practice always counts as the visitor's, whatever a file says.
  r = r && typeof r === 'object' ? r : {}; const more = {};  // altar: what is set out for it. safety and from: the visitor's own notes. moon: say where the moon stands.
  if (r.altar && typeof r.altar === 'object') more.altar = bare(r.altar); for (const k of ['safety', 'from']) if (words(r[k], 300)) more[k] = words(r[k], 300); if (r.moon === true) more.moon = true;
  return { id: newId(), title: words(r.title, 80), intention: words(r.intention, 300), for: ofOurs(r.for), of: ofOurs(r.of), steps: (Array.isArray(r.steps) ? r.steps : []).slice(0, MOST_STEPS).filter(s => s && typeof s === 'object').map(step), ...more, ...marks(r) };
}
const sit = v => ({ minutes: one(v?.minutes, SITS, 5), clock: v?.clock !== false, pace: one(v?.pace, PACES, 'none'), tone: v?.tone === true, look: one(v?.look, LOOKS, 'altar'), hue: one(v?.hue, HUES, 'gold'), word: words(v?.word, 60), silent: v?.silent === true, ends: v?.ends !== false, chime: one(v?.chime, CHIMES, 0), sound: one(v?.sound, SOUNDS, 'none'), guide: one(v?.guide, GUIDES, 'none') });
function session(p) {
  if (!p || typeof p !== 'object') return null; const r = ritual(p.ritual); if (!r.steps.length) return null; for (const k of ['altar', 'safety', 'from', ...MARKS]) delete r[k];  // These are for before it begins.
  const sits = p.sit && typeof p.sit === 'object' ? { sit: { past: num(p.sit.past, 0, 864e2, 0), off: p.sit.off === true, ...sit(p.sit) } } : {};
  const quiet = sits.sit ? one(p.quiet, SITS, 5) : one(p.quiet, QUIET, 1), at = Math.round(num(p.at, 0, r.steps.length, 0));
  return { ritual: r, own: p.own === true, at, quiet, left: num(p.left, 0, quiet * 60, quiet * 60), paused: true, bell: p.bell === true, did: (Array.isArray(p.did) ? p.did : []).slice(0, MOST_STEPS).filter(n => Number.isInteger(n) && n >= 0 && n < MOST_STEPS), text: words(p.text, 4000), before: p.before && typeof p.before === 'object' ? altar(p.before) : null, ...sits };
}

// Tarot. A spread is a list of places. A reading keeps the cards that were drawn, never a chance to draw them again.
export const DECKS = ['smith', 'line'], MOST_PLACES = 12, MOST_SPREADS = 20, MOST_READINGS = 100;
const list = (v, most) => (Array.isArray(v) ? v : []).slice(0, most).filter(x => x && typeof x === 'object');
const code = v => typeof v === 'string' && CARDS.includes(v.slice(0, 3)) && /^...r?$/.test(v) ? v : null;
export const spread = s => ({ id: newId(), name: words(s?.name, 60), of: ofOurs(s?.of), places: list(s?.places, MOST_PLACES).map(p => ({ name: words(p.name, 60) })) });
export function reading(r) {
  if (!r || typeof r !== 'object') return null; const s = spread(r.spread), used = new Set(), cards = [];
  for (const c of list(r.cards, s.places.length)) { const v = code(c.c); if (!v || used.has(v.slice(0, 3))) return null; used.add(v.slice(0, 3)); cards.push({ c: v, up: c.up === true, own: words(c.own, 1000) }); }
  return s.places.length ? { id: newId(), when: day(r.when), spread: s, deck: one(r.deck, DECKS, 'smith'), question: words(r.question, 300), cards, text: words(r.text, 4000), ...marks(r) } : null;
}
const left = r => r.away === true ? { away: true } : {};  // Left lying while the visitor is at the altar
function table(r) {  // The reading on the table: still in the pile, being chosen, or laid out
  const out = reading(r); if (!out) return null; const n = out.spread.places.length;
  if (out.cards.length === n) return { ...out, stage: 'laid', kept: r.kept === true, ...left(r) };
  if (!whole(r.order) || out.cards.some(c => !r.order.includes(c.c))) return null;
  return { ...out, stage: one(r.stage, ['pile', 'pick'], 'pile'), order: [...r.order], kept: false, ...left(r) };
}

// The other ways of asking. got: what came, as numbers, in the order it came. Oracle cards and runes: which of the 24, and open says which are turned over.
// I Ching: six lines from the bottom up, each 6 to 9. Geomancy: the dots in each of the sixteen lines. Everything else is worked out from these.
export const CASTS = ['oracle', 'runes', 'iching', 'geomancy'], WAYS = ['coins', 'yarrow'], MOST_CASTS = 100;
const every = (v, lo, hi) => Array.isArray(v) && v.length <= 16 && v.every(n => Number.isInteger(n) && n >= lo && n <= hi);
export const done = c => c.kind === 'iching' ? c.got.length === 6 : c.kind === 'geomancy' || c.open.every(Boolean);
export function cast(c) {
  const kind = one(c?.kind, CASTS, null), g = c?.got; if (!kind) return null;
  const out = { id: newId(), kind, when: day(c.when), question: words(c.question, 300), got: [], text: words(c.text, 4000), kept: c.kept === true, ...left(c), ...marks(c) };
  if (kind === 'iching') { if (!every(g, 6, 9) || g.length > 6) return null; out.way = one(c.way, WAYS, 'coins'); }
  else if (kind === 'geomancy') { if (!every(g, 9, 16) || g.length !== 16) return null; }
  else { if (!every(g, 0, 23) || ![1, 3].includes(g.length) || new Set(g).size !== g.length) return null; out.open = g.map((_, i) => c.open?.[i] === true); }
  out.got = [...g]; return out;
}

// The Eternal Flame. A candle is for someone in the archive (of: their id), or for someone only the visitor knows. at: where it stands in the hall.
export const FOR = ['person', 'event', 'people', 'lost', 'own'], MOST_CANDLES = 200;
function candles(v) {
  const used = new Set(), out = [];
  for (const c of list(v, MOST_CANDLES)) { const kind = one(c.kind, FOR, null), of = typeof c.of === 'string' && /^[a-z0-9-]{1,80}$/.test(c.of) ? c.of : ''; if (!kind || (['person', 'event', 'people'].includes(kind) && !of)) continue;
    let at = Number.isInteger(c.at) && c.at >= 0 && c.at < MOST_CANDLES && !used.has(c.at) ? c.at : 0; while (used.has(at)) at++; used.add(at); out.push({ id: newId(), kind, of, name: words(c.name, 120), text: words(c.text, 600), when: day(c.when), at }); }
  return out;
}
export const candle = (all, c) => { if (all.length >= MOST_CANDLES) return null; const used = new Set(all.map(x => x.at)); let at = 0; while (used.has(at)) at++; return candles([{ ...c, at }])[0] || null; };

// The journal. A page has a key of its own that stays, so that a page someone is writing is found again after another tab has saved.
export const KINDS = ['reflection', 'prayer', 'intention', 'spellwork', 'dream', 'research', 'excerpt', 'symbol', 'note'], MOST_ENTRIES = 1000, LONGEST = 20000;
export const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join('');
export const entry = e => ({ id: newId(), key: typeof e.key === 'string' && /^[a-z0-9]{12}$/.test(e.key) ? e.key : newKey(), kind: one(e.kind, KINDS, 'note'), title: words(e.title, 120), when: day(e.when), text: words(e.text, LONGEST), source: words(e.source, 300), ...marks(e) });
function entries(v) { const used = new Set(); return list(v, MOST_ENTRIES).map(entry).map(e => { while (used.has(e.key)) e.key = newKey(); used.add(e.key); return e; }); }
function folders(v) { const seen = new Set(); return list(v, MOST_FOLDERS).map(f => ({ id: newId(), name: folder(f.name) })).filter(f => f.name && !seen.has(f.name) && seen.add(f.name)); }
// The visitor's own days in the calendar. every: once, or again each month, each year, or at each new or full moon.
export const EVERY = ['once', 'month', 'year', 'new', 'full'], MOST_REMINDERS = 100;
export function reminder(r) { const d = day(r?.day), title = words(r?.title, 80).trim(); return d && title ? { id: newId(), title, day: d, every: one(r.every, EVERY, 'once'), text: words(r.text, 600) } : null; }

// The first altar a visitor sees. It is our own arrangement and follows no tradition.
export const FIRST = { cloth: 'red', things: [
  { type: 'pillar', x: -.52, z: -.12, on: true }, { type: 'pillar', x: -.36, z: -.21, on: true }, { type: 'taper', x: .4, z: -.2, on: true }, { type: 'taper', x: .58, z: -.13, on: true },
  { type: 'flowers', x: -.7, z: -.2, color: 'white' }, { type: 'bowl', x: 0, z: -.14, on: true }, { type: 'incense', x: .77, z: .03, on: true },
  { type: 'book', x: -.2, z: .17, turn: 6 }, { type: 'bell', x: .28, z: .14 }, { type: 'stone', x: .5, z: .2 }] };

// An open tab that still runs version 1 would drop the things in LATER as soon as it saves an altar. So what holds one of them is marked as version 2, which makes that tab stand back
// and ask to be loaded again. The same goes for version 3 and a practice with something in EXTRA. Everything else stays version 1, so that such a tab can go on saving.
// Version 4 is for a mark of the journal on something that older versions know. Pages, folders and reminders have keys of their own, which every version leaves alone.
const marked = o => !!o && MARKS.some(k => o[k]);
const needs = s => [...['saved', 'rituals', 'notes', 'readings', 'casts'].flatMap(k => s[k] || []), s.draft, s.table, s.cast].some(marked) ? 4 : [...(s.rituals || []), s.draft, s.session?.ritual].some(r => r && EXTRA.some(k => r[k])) ? 3 : [s.things, s.session?.before?.things, ...(s.saved || []).map(a => a.things)].flat().some(o => LATER.includes(o?.type)) ? 2 : 1;

export function clean(s) { const out = cleaned(s); out.v = needs(out); return out; }
function cleaned(s) {
  s = s && typeof s === 'object' ? s : {};
  return { v: 1, place: one(s.place, PLACES, 'chamber'), ...altar(s.things ? s : FIRST),
    light: num(s.light, 0, 1, .5), sound: one(s.sound, SOUNDS, 'none'), volume: num(s.volume, 0, 1, .5), mute: s.mute === true,
    weather: one(s.weather, WEATHER, 'clear'), quality: one(s.quality, QUALITY, 'auto'), motion: one(s.motion, ['auto', 'moving', 'still'], 'auto'), flat: s.flat === true,
    saved: (Array.isArray(s.saved) ? s.saved : []).slice(0, MOST_SAVED).filter(a => a && typeof a === 'object').map(a => ({ id: newId(), name: words(a.name, 60) || 'Altar', when: day(a.when), place: one(a.place, PLACES, 'chamber'), ...altar(a), ...marks(a) })),
    rituals: (Array.isArray(s.rituals) ? s.rituals : []).slice(0, MOST_RITUALS).map(ritual), draft: s.draft && typeof s.draft === 'object' ? { ...ritual(s.draft), edits: Number.isInteger(s.draft.edits) && s.draft.edits >= 0 && s.draft.edits < MOST_RITUALS ? s.draft.edits : null } : null,
    session: session(s.session), notes: (Array.isArray(s.notes) ? s.notes : []).slice(0, MOST_NOTES).filter(n => n && typeof n === 'object').map(n => ({ id: newId(), title: words(n.title, 80), when: day(n.when), text: words(n.text, 4000), ...marks(n) })),
    tarot: { deck: one(s.tarot?.deck, DECKS, 'smith'), reversed: s.tarot?.reversed !== false, spread: typeof s.tarot?.spread === 'string' && /^[a-z]{1,20}$/.test(s.tarot.spread) ? s.tarot.spread : 'one', question: words(s.tarot?.question, 300), view: one(s.tarot?.view, ['angle', 'above'], 'angle') },
    spreads: list(s.spreads, MOST_SPREADS).map(spread).filter(x => x.places.length), readings: list(s.readings, MOST_READINGS).map(reading).filter(r => r && r.cards.length === r.spread.places.length), table: table(s.table),
    candles: candles(s.candles), cast: cast(s.cast), casts: list(s.casts, MOST_CASTS).map(cast).filter(c => c && done(c)),
    entries: entries(s.entries), folders: folders(s.folders), reminders: list(s.reminders, MOST_REMINDERS).map(reminder).filter(Boolean),
    calendar: { hide: [...new Set((Array.isArray(s.calendar?.hide) ? s.calendar.hide : []).slice(0, 60).filter(ofOurs))] }, copied: day(s.copied), sit: sit(s.sit) };
}

// The same visitor may have the Sanctuary open in several tabs, and one of them may run an older copy of this file. So a tab never writes its whole
// memory over what is saved: it writes the parts that it changed and leaves the rest as it finds it, parts that it does not know included.
// Give a new kind of data its own key at the top level. Raise V only when an older copy of this file must stop saving, and let needs() say when that is.
const LISTS = ['saved', 'rituals', 'notes', 'spreads', 'readings', 'candles', 'casts', 'entries', 'folders', 'reminders'], SINGLE = ['draft', 'tarot', 'table', 'cast', 'calendar', 'copied'], ALTAR = ['things', 'cloth', 'session'];  // What tabs share as it happens. The other keys are settings, and each tab keeps its own until it is opened again.
const LIMIT = { saved: MOST_SAVED, rituals: MOST_RITUALS, notes: MOST_NOTES, spreads: MOST_SPREADS, readings: MOST_READINGS, candles: MOST_CANDLES, casts: MOST_CASTS, entries: MOST_ENTRIES, folders: MOST_FOLDERS, reminders: MOST_REMINDERS };
export const BIGGEST = 2e7;  // The largest file we open. A browser keeps about five million characters, so our own files are always smaller.
export const plain = v => JSON.stringify(v, (k, x) => k === 'id' ? undefined : x);  // Ids are made anew in every tab, so they never count as a change.
const parts = s => Object.fromEntries(Object.entries(clean(s)).map(([k, v]) => [k, plain(v)]));
function blend(base, mine, theirs) {  // Their list, without what this tab removed and with what it added. Something changed in both tabs is kept twice, never lost.
  const gone = base.map(plain), added = mine.filter(o => { const i = gone.indexOf(plain(o)); if (i >= 0) gone.splice(i, 1); return i < 0; });
  const rest = theirs.filter(o => { const i = gone.indexOf(plain(o)); if (i >= 0) gone.splice(i, 1); return i < 0; });
  return added.includes(mine[0]) ? [...added, ...rest] : [...rest, ...added];
}

export const store = {
  data: null, kept: true, newer: false,  // kept: false when the browser refuses to save. newer: what is saved comes from a later version of this page, so this tab must not touch it.
  passing: new Set(),  // Settings that are only for this visit
  pass(k, on = true) { on ? this.passing.add(k) : this.passing.delete(k); },
  seen: null, base: null,  // The saved text this tab read or wrote last, and what each part was then
  read() { let raw = null, s = null; try { raw = localStorage.getItem(KEY); s = JSON.parse(raw); } catch (e) {} if (!s || typeof s !== 'object' || Array.isArray(s)) s = null; this.newer = s?.v > V; if (this.newer) this.kept = false; return [raw, s]; },
  load() { const [raw, s] = this.read(); this.data = clean(s); this.base = parts(this.data); this.seen = raw; return this.data; },
  sync() {  // Take in what another tab has saved since. Returns the names of the parts that changed here.
    const [raw, s] = this.read(); if (raw === this.seen || this.newer) return []; this.seen = raw;
    const D = this.data, B = this.base, theirs = clean(s), T = parts(theirs), M = parts(D), they = k => T[k] !== B[k], quiet = v => v.replace(/"(?:left|past)":[\d.]+,/g, ''), me = k => quiet(M[k]) !== quiet(B[k]), old = k => JSON.parse(B[k]), got = [];
    // A clock that runs on is not a change: a practice ended in another tab ends here too.
    const take = (k, v) => { D[k] = v; if (plain(v) !== M[k]) got.push(k); };
    for (const k of LISTS) if (they(k)) take(k, me(k) ? clean({ [k]: blend(old(k), D[k], theirs[k]) })[k] : theirs[k]);
    for (const k of SINGLE) if (they(k) && !me(k)) take(k, theirs[k]);
    if (they('rituals') && (me('rituals') || me('draft')) && D.draft) D.draft.edits = null;  // The numbers of the practices have moved, so the draft becomes a new one.
    if (ALTAR.some(they)) {  // The altar and the practice under way belong together.
      if (!ALTAR.some(me)) ALTAR.forEach(k => take(k, theirs[k]));
      else if (!D.session && !theirs.session) { const all = blend(old('things'), D.things, theirs.things).slice(0, MOST); all.forEach(o => settle(all, o)); take('things', all); if (!me('cloth')) take('cloth', theirs.cloth); }
    }
    for (const k of [...LISTS, ...SINGLE, ...ALTAR]) B[k] = T[k];
    return got;
  },
  write(s) { try { const text = JSON.stringify(s); localStorage.setItem(KEY, text); this.seen = text; this.kept = true; } catch (e) { this.kept = false; } return this.kept; },
  save() {
    this.sync(); const [, s] = this.read(); if (this.newer) return false;
    const now = parts(this.data), mine = Object.keys(now).filter(k => !this.passing.has(k) && (!s || !Object.hasOwn(s, k) || now[k] !== this.base[k]));
    this.data.v = needs(this.data);
    if (this.write({ ...s, ...Object.fromEntries(mine.map(k => [k, this.data[k]])), v: this.data.v })) for (const k of mine) this.base[k] = now[k];
    return this.kept;
  },
  // A file says version 4 when it holds something that an older copy of this page would drop while opening it.
  export() { const D = this.data; return JSON.stringify({ about: 'Our Atrocities, the Sanctuary. Your altar, practices, readings, journal, reminders, candles and settings.', ...D, v: D.entries.length || D.folders.length || D.reminders.length ? V : needs(D) }, null, 1); },
  check(text) {  // Throws when the file is not ours
    if (text.length > BIGGEST) throw new Error('too big');
    const s = JSON.parse(text); if (!s || !(s.v >= 1 && s.v <= V) || !Array.isArray(s.things)) throw new Error('not ours'); return clean(s);
  },
  import(text) {  // Throws when the file is not ours, and then changes nothing.
    this.data = this.check(text); this.read(); if (!this.newer && this.write(this.data)) this.base = parts(this.data);  // A file replaces everything
    return this.data;
  },
  merge(text) {  // Adds what the file has and this browser lacks. The altar on the table and the settings stay. Throws, and changes nothing, when it is not ours or does not fit.
    const from = this.check(text); this.sync(); if (this.newer) throw new Error('newer');
    const D = this.data, was = {}, same = o => plain({ ...o, at: 0 }), next = {}; let added = 0;
    for (const k of LISTS) { const here = new Set(D[k].map(same)), more = from[k].filter(o => !here.has(same(o))); if (D[k].length + more.length > LIMIT[k]) throw new Error('full'); if (more.length) { next[k] = clean({ [k]: [...D[k], ...more] })[k]; if (k !== 'folders') added += next[k].length - D[k].length; } }
    for (const k in next) { was[k] = D[k]; D[k] = next[k]; }  // What is new goes to the end, so the numbers of the practices stay.
    if (Object.keys(next).length && !this.save()) { Object.assign(D, was); throw new Error('full'); }
    return added;
  },
  erase() { try { localStorage.removeItem(KEY); } catch (e) {} this.newer = false; this.kept = true; this.seen = null; this.data = clean(null); this.base = parts(this.data); return this.data; }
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
export function freeSpot(list, type, near = { x: 0, z: .15 }) {  // The free place nearest the front and middle, or nearest the one asked for. Null when the altar is full.
  const r = TYPES[type].r; let best = null;
  for (let x = -TABLE.w / 2 + r; x <= TABLE.w / 2 - r + .001; x += .04) for (let z = -TABLE.d / 2 + r; z <= TABLE.d / 2 - r + .001; z += .04) {
    if (list.some(b => Math.hypot(b.x - x, b.z - z) < r + TYPES[b.type].r + .01)) continue;
    const far = Math.abs(x - near.x) + Math.abs(z - near.z);
    if (!best || far < best.far) best = { x, z, far };
  }
  return best && { x: best.x, z: best.z };
}
