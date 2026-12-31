// What the visitor has set up in the Sanctuary. Everything stays in this browser (localStorage) and nothing is sent anywhere.
// clean() is the only way in: saved data and imported files both pass through it, so a damaged or hostile file cannot reach the page.
import { CARDS, whole } from './deck.js';
const KEY = 'oa-sanctuary', V = 22;  // Version 2 knows the things in LATER, version 3 the parts of a practice in EXTRA, version 4 the marks of the journal, version 5 the things in NEWER and what can be changed about a thing, version 6 the lights of the Celestial Sanctuary, version 7 the things in NEWEST, version 8 a saved altar with its light, and the people someone remembers, version 9 what the builder can do with a practice, version 10 a practice that shows a drawing, and a file with drawings in it, version 11 My Grimoire, and the keys by which its pages name a practice, an altar or a reading, version 12 a page about a lesson, version 13 one about a page of an old book, version 15 a day of the visitor's own with a time, or that comes back in more ways, version 17 the trays, and which material a thing is (STUFF), version 22 the round floor, how high a flame burns, and whether things line up. See needs().
export const TABLE = { w: 1.9, d: .78 }, MOST = 24, MOST_SAVED = 40;
const WAX = ['ivory', 'white', 'gold', 'red', 'blue', 'green', 'black'], METAL = ['brass', 'silver', 'bronze', 'copper'];
// r: how much room it takes on the altar, in meters. does: what it can do. text: it carries the visitor's own words. of: which one it is, by its id under "which" in data/sanctuary.json.
// finish: what it can be made of, the usual one first. holds: what can lie in it. lean: it can lean back or forward. photo: it holds a picture of the visitor's own. fixed: it keeps its size,
// because it follows a real object or stands for a faith. high: other things can stand on it, this far above the altar. more: its shape is in pieces.js, fetched when an altar has one.
export const TYPES = {
  pillar: { r: .055, does: 'light', finish: WAX }, taper: { r: .055, does: 'light', finish: WAX }, lamp: { r: .065, does: 'light' }, incense: { r: .085, does: 'light' }, bowl: { r: .115, does: 'fill', finish: ['silver', 'brass', 'copper', 'clay'] },
  bell: { r: .065, does: 'ring', finish: ['brass', 'silver', 'bronze'] }, book: { r: .15, does: 'open', finish: ['red', 'brown', 'black', 'blue', 'green'] }, flowers: { r: .1, colors: ['white', 'gold', 'red'] },
  crystal: { r: .075, finish: ['clear', 'rose', 'violet', 'smoke'] }, stone: { r: .06, finish: ['gray', 'dark', 'pale', 'red', 'blue'] }, beads: { r: .085, finish: ['wood', 'dark', 'pale'] }, note: { r: .085, text: 600 }, name: { r: .1, text: 80, lean: true },
  symbol: { r: .08, fixed: true, lean: true, of: ['ankh', 'crescent', 'cross', 'wheel', 'khanda', 'ninestar', 'om', 'hand', 'pentacle', 'david', 'hammer', 'torii', 'yinyang'] },
  artifact: { r: .085, fixed: true, of: ['cone', 'kiddush', 'lota', 'lamp', 'shell', 'stupa'] }, deck: { r: .085, fixed: true, does: 'cards' },
  lantern: { r: .08, does: 'light', more: true, finish: ['black', 'brass', 'copper'] }, candelabra: { r: .13, does: 'light', more: true, finish: METAL }, brazier: { r: .13, does: 'light', more: true, finish: ['bronze', 'black', 'copper'] }, memorial: { r: .055, does: 'light', text: 80, more: true, finish: WAX },
  chalice: { r: .06, does: 'fill', more: true, finish: ['silver', 'brass', 'copper', 'glass'] }, plate: { r: .12, more: true, finish: ['clay', 'silver', 'brass', 'wood'], holds: ['none', 'bread', 'fruit', 'grain', 'petals'] }, cauldron: { r: .11, does: 'fill', more: true, finish: ['black', 'bronze', 'copper'] }, singing: { r: .09, does: 'ring', more: true, finish: ['bronze', 'brass', 'silver'] },
  wand: { r: .13, does: 'trace', more: true, finish: ['wood', 'dark', 'pale'] }, athame: { r: .12, does: 'trace', more: true }, broom: { r: .17, does: 'sweep', more: true, finish: ['wood', 'dark', 'pale'] }, mortar: { r: .075, does: 'grind', more: true, finish: ['stone', 'pale', 'bronze', 'wood'], holds: ['none', 'herbs', 'seeds', 'petals'] },
  branch: { r: .13, more: true, finish: ['green', 'silver', 'gold'] }, seashell: { r: .07, more: true, finish: ['pale', 'rose', 'brown'] }, feather: { r: .12, more: true, finish: ['white', 'gray', 'brown', 'black'] }, herbs: { r: .11, more: true, finish: ['green', 'violet', 'silver'] }, seeds: { r: .075, more: true, finish: ['gold', 'red', 'dark', 'white'] }, jar: { r: .05, more: true, holds: ['herbs', 'seeds', 'petals', 'salt', 'none', 'resin', 'gum'] },
  oracle: { r: .085, fixed: true, does: 'oracle', more: true }, runes: { r: .11, does: 'runes', more: true, finish: ['gray', 'pale', 'wood'] }, coins: { r: .07, does: 'iching', more: true }, pendulum: { r: .08, does: 'pendulum', more: true, finish: ['brass', 'silver', 'quartz'] }, mirror: { r: .1, does: 'cover', lean: true, more: true, finish: ['dark', 'silver'] }, key: { r: .07, does: 'key', more: true, finish: ['black', 'brass', 'silver'] },
  armillary: { r: .1, does: 'sky', more: true, finish: METAL }, astrolabe: { r: .085, does: 'sky', lean: true, more: true, finish: METAL }, sundial: { r: .09, does: 'sky', more: true, finish: ['stone', 'brass', 'bronze'] }, moonglobe: { r: .08, does: 'sky', more: true },
  lectern: { r: .15, does: 'study', more: true, finish: ['wood', 'dark', 'pale'] }, scroll: { r: .13, does: 'texts', more: true }, quill: { r: .09, does: 'write', more: true, finish: ['white', 'gray', 'brown', 'black'] },
  frame: { r: .1, text: 80, photo: true, lean: true, more: true, finish: ['brass', 'silver', 'wood', 'black'] }, plaque: { r: .11, text: 120, lean: true, more: true, finish: ['brass', 'bronze', 'stone', 'dark'] },
  tray: { r: .2, high: .012, more: true, finish: ['wood', 'dark', 'brass', 'silver'] }, step: { r: .14, high: .07, more: true, finish: ['stone', 'dark', 'wood', 'pale'] }
};
// A thing can stand for one material of the Apothecary (data/sanctuary-apothecary.json): which thing it then is, how that looks, and its name in both languages.
export const STUFF = {
  rosemary: ['herbs', {}, 'Rosemary', 'Romero'], lavender: ['herbs', { finish: 'violet' }, 'Lavender', 'Lavanda'], tulsi: ['herbs', {}, 'Tulsi', 'Tulsi'], laurel: ['branch', {}, 'Laurel', 'Laurel'], cedar: ['branch', { finish: 'silver' }, 'Cedar', 'Cedro'], sandalwood: ['incense', {}, 'Sandalwood', 'Sándalo'],
  rose: ['flowers', { color: 'red' }, 'Roses', 'Rosas'], marigold: ['flowers', { color: 'gold' }, 'Marigolds', 'Cempasúchil'], lotus: ['flowers', { color: 'white' }, 'Lotus', 'Loto'], amethyst: ['crystal', { finish: 'violet' }, 'Amethyst', 'Amatista'], lapis: ['stone', { finish: 'blue' }, 'Lapis lazuli', 'Lapislázuli'],
  frankincense: ['jar', { holds: 'resin' }, 'Frankincense', 'Olíbano'], myrrh: ['jar', { holds: 'gum' }, 'Myrrh', 'Mirra'], copal: ['jar', { holds: 'resin' }, 'Copal', 'Copal'], 'olive-oil': ['lamp', {}, 'Olive oil lamp', 'Lámpara de aceite de oliva'], salt: ['jar', { holds: 'salt' }, 'Salt', 'Sal'], beeswax: ['pillar', { finish: 'gold' }, 'Beeswax candle', 'Vela de cera de abeja']
};
const LATER = ['symbol', 'artifact', 'deck'];  // Things that version 1 of this file does not know and would throw away
const NEWEST = ['broom', 'mortar', 'jar', 'key'];  // Things that version 6 does not know and would throw away
const NEWER = Object.keys(TYPES).filter(k => TYPES[k].more), CHANGED = ['size', 'lean', 'finish'];  // And what version 4 does not know: these things, and these parts of any thing
// surface: what the top of the altar is made of. own: the top that the place brings.
export const SIZES = [.7, .8, .9, 1, 1.1, 1.2, 1.3, 1.4], BURNS = [.6, 1, 1.4], LEANS = [-20, -10, 0, 10, 20, 30, 40], SURFACES = ['own', 'marble', 'slate', 'oak', 'walnut'], MOST_PHOTO = 60000;
export const PLACES = ['chamber', 'ruin', 'woodland', 'sky', 'plain', 'garden', 'temple', 'study', 'newgrange'], OPEN = ['ruin', 'woodland', 'sky', 'garden'], CLOTHS = ['none', 'red', 'black', 'ivory', 'blue', 'green'];
export const SOUNDS = ['none', 'fire', 'wind', 'rain', 'night', 'stream', 'birds'], WEATHER = ['clear', 'mist', 'rain'], QUALITY = ['auto', 'low', 'balanced', 'high'], HOURS = ['place', 'clock', 'dawn', 'day', 'dusk', 'night'];
// The visitor's own light. tint: the color of the light that falls into the place. from: where it falls from. glow: how bright the candles are, .5 as they were made. mix: several sounds at once, each with its own loudness.
export const TINTS = ['own', 'white', 'warm', 'amber', 'rose', 'violet', 'moon', 'green'], FROMS = ['place', 'left', 'right', 'front', 'back', 'above'];
const mood = m => ({ light: num(m?.light, 0, 1, .5), hour: one(m?.hour, HOURS, 'place'), tint: one(m?.tint, TINTS, 'own'), from: one(m?.from, FROMS, 'place'), glow: num(m?.glow, 0, 1, .5) });
// The round floor in the middle of the circle (inlay.js). fold and seed make the pattern of one's own.
export const FLOOR = { design: ['compass', 'stone', 'petals', 'plants', 'stars', 'moon', 'labyrinth', 'own', 'none'], tone: ['night', 'gray', 'sand', 'red', 'green'], line: ['brass', 'silver', 'copper', 'iron', 'stone'] };
const round = f => ({ ...Object.fromEntries(Object.entries(FLOOR).map(([k, all]) => [k, one(f?.[k], all, all[0])])), rich: Math.round(num(f?.rich, 0, 2, 0)), glow: f?.glow === true, way: f?.way !== false, fold: Math.round(num(f?.fold, 3, 12, 8)), seed: Math.round(num(f?.seed, 1, 99999, 7)) });
// The familiars (company.js, familiar.js, roam.js): a visitor may keep several, each with a look and ways of its own, and one of them at a time is there (`pet`, its key). The first of each list is the one it comes with.
export const COATS = { owl: ['brown', 'gray', 'white'], raven: ['black', 'brown', 'white'] }, FAMILIARS = ['cat', 'owl', 'raven'], MOST_FAMILIARS = 12, HOMES = ['right', 'left', 'desk', 'studio', 'signs'], ACTS = ['natural', 'calm', 'playful'];
export const FURS = ['black', 'gray', 'silver', 'ash', 'brown', 'chocolate', 'ginger', 'cream', 'white'], LOOK = { marks: ['plain', 'tabby', 'spots', 'patches', 'points'], white: ['none', 'paws', 'front', 'lots'], long: ['medium', 'short', 'long'], nose: ['black', 'brick', 'pink'], eye: ['gold', 'amber', 'copper', 'green', 'hazel', 'blue', 'aqua'] }, SHAPE = ['size', 'ears', 'muzzle', 'cheeks', 'build', 'tail'];
export const pet = f => { const kind = one(f?.kind, FAMILIARS, 'cat'), cat = kind === 'cat', step = k => Number.isInteger(f?.[k]) && Math.abs(f[k]) <= 2 ? f[k] : 0, o = { key: isKey(f?.key) ? f.key : newKey(), kind, name: words(f?.name, 40), home: one(f?.home, HOMES, 'right'), act: one(f?.act, ACTS, 'natural'), rest: f?.rest === true, voice: f?.voice === true };
  if (!cat) return { ...o, coat: one(f?.coat, COATS[kind], COATS[kind][0]), eye: one(f?.eye, LOOK.eye, ''), size: step('size') };
  for (const k in LOOK) o[k] = one(f?.[k], LOOK[k], LOOK[k][0]); return { ...o, fur: one(f?.fur, FURS, 'black'), second: one(f?.second, FURS, 'ginger'), other: one(f?.other, LOOK.eye, ''), ...Object.fromEntries(SHAPE.map(k => [k, step(k)])) }; };
// Before there could be several, there was one with less to choose. It keeps its look, its name and its place.
const WAS = { black: {}, tabby: { fur: 'ash', marks: 'tabby', eye: 'green' }, ginger: { fur: 'ginger', marks: 'tabby' }, tuxedo: { white: 'front', eye: 'green' } }, earlier = f => FAMILIARS.includes(f?.kind) ? [{ ...f, ...(f.kind === 'cat' && WAS[f.coat]), key: 'firstfriend0', home: f.side, act: 'calm' }] : [];
export const present = s => s.familiars.find(f => f.key === s.pet) || null;
export const moodOf = s => mood(s);
const LOUD = ['place', 'things', 'familiar'], shares = v => Object.fromEntries(LOUD.map(k => [k, num(v?.[k], 0, 1, 1)]));  // How loud each kind of sound is, next to the volume of all of them
const AIR = ['draft', 'dust', 'weather'], airs = v => Object.fromEntries(AIR.map(k => [k, num(v?.[k], 0, 1, .5)]));  // How much the air moves, how much dust is in it, and how strong rain or mist is. .5 is as the place has it.
const mix = v => Object.fromEntries(SOUNDS.slice(1).map(k => [k, num(v?.[k], 0, 1, 0)]).filter(([, n]) => n));

// A guided practice is a list of steps. The parts and the things a step can do are fixed, so a saved or imported practice can only ask for these.
export const PARTS = ['prepare', 'aim', 'open', 'words', 'act', 'read', 'quiet', 'close', 'think'], QUIET = [0, 1, 3, 5, 10, 20], MOST_RITUALS = 40, MOST_STEPS = 20, MOST_NOTES = 200;
export const DOES = ['light:pillar', 'light:taper', 'light:lamp', 'light:incense', 'out', 'fill', 'ring', 'open', 'place:flowers', 'place:stone', 'place:crystal', 'place:beads', 'write', 'name'];

// What the builder adds to that. deed: 'verb:thing', where the thing can do what the verb asks. The rest is only ever one of these.
const LIT = Object.keys(TYPES).filter(k => TYPES[k].does === 'light'), USED = Object.keys(TYPES).filter(k => ['fill', 'ring', 'open', 'trace', 'sweep', 'grind'].includes(TYPES[k].does)), PUT = Object.keys(TYPES).filter(k => !TYPES[k].text && !TYPES[k].of);
export const DEEDS = { light: LIT, dim: LIT, use: USED, place: PUT, symbol: TYPES.symbol.of, take: Object.keys(TYPES).filter(k => !TYPES[k].of) }, ALONE = ['card', 'moon', 'keep'];
export const shows = v => typeof v === 'string' && /^show:[a-z0-9]{12}$/.test(v) && v.slice(5);  // One of the visitor's own drawings, by its key in drawing.js
export const deed = v => { if (DOES.includes(v) || ALONE.includes(v) || shows(v)) return true; const [verb, what] = typeof v === 'string' ? v.split(':') : []; return Object.hasOwn(DEEDS, verb || '') && DEEDS[verb].includes(what) && v === `${verb}:${what}`; };
export const SORTS = ['ritual', 'spell', 'prayer', 'meditation', 'remembrance', 'divination', 'season', 'ceremony'], TIMES = [0, 1, 2, 3, 5, 10, 15, 20, 30], VIEWS = ['front', 'near', 'above', 'left', 'right', 'seat'], WHENS = ['new', 'full', 'morning', 'evening'], MAKERS = ['simple', 'standard', 'advanced'], MOST_PATHS = 4, MOST_BLOCKS = 20;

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
export const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join('');
const isKey = v => typeof v === 'string' && /^[a-z0-9]{12}$/.test(v), keyed = o => isKey(o?.key) ? { key: o.key } : {};  // A name that stays, for what a page of My Grimoire points to
const lone = l => { const used = new Set(); for (const o of l) if (o.key) used.has(o.key) ? delete o.key : used.add(o.key); return l; };  // No two things with one key

// A photograph is a small picture inside the text itself, never an address, so that opening a file cannot fetch anything.
export const picture = v => typeof v === 'string' && v.length <= MOST_PHOTO && /^data:image\/(?:jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(v);
function thing(o) {
  if (!o || typeof o !== 'object' || !Object.hasOwn(TYPES, o.type)) return null;
  const t = TYPES[o.type], x = TABLE.w / 2 - t.r, z = TABLE.d / 2 - t.r;
  const out = { id: newId(), type: o.type, x: num(o.x, -x, x, 0), z: num(o.z, -z, z, 0), turn: num(o.turn, -360, 360, 0), on: o.on === true };
  if (t.colors) out.color = one(o.color, t.colors, t.colors[0]);
  if (t.text) out.text = words(o.text, t.text);
  if (t.of) out.of = one(o.of, t.of, t.of[0]);
  if (t.holds) out.holds = one(o.holds, t.holds, t.holds[0]);
  if (t.photo && picture(o.photo)) out.photo = o.photo;
  if (t.finish && t.finish.indexOf(o.finish) > 0) out.finish = o.finish;  // These three are there only when they are not the usual.
  if (!t.fixed && SIZES.includes(o.size) && o.size !== 1) out.size = o.size;
  if (t.does === 'light' && BURNS.includes(o.burn) && o.burn !== 1) out.burn = o.burn;
  if (t.lean && LEANS.includes(o.lean) && o.lean) out.lean = o.lean;
  if (o.made === true) out.made = true;  // Set out by the practice under way
  // stuff: the material it stands for. kit: which thing of a tray it is, so that the tray knows it while it stands on the altar. as: what a practice asks for and this takes the place of.
  if (Object.hasOwn(STUFF, o.stuff || '') && STUFF[o.stuff][0] === o.type) out.stuff = o.stuff; if (isKey(o.kit)) out.kit = o.kit; if (deed(o.as)) out.as = o.as;
  return out;
}
const things = list => (Array.isArray(list) ? list : []).slice(0, MOST).map(thing).filter(Boolean);
const altar = a => { const out = { cloth: one(a?.cloth, CLOTHS, 'red'), things: things(a?.things) }; if (SURFACES.indexOf(a?.surface) > 0) out.surface = a.surface; return out; };

const day = v => { const d = /^\d{4}-\d\d-\d\d$/.test(v) && new Date(v + 'T12:00Z'); return d && !isNaN(d) && d.toISOString().startsWith(v) ? v : ''; };  // A day that exists
// Where a practice happens, or how the room changes at one step. Only what was chosen is there; the rest stays as the visitor has it.
export function setting(v) {
  const out = {}; if (!v || typeof v !== 'object') return out; if (PLACES.includes(v.place)) out.place = v.place; if (WEATHER.includes(v.weather)) out.weather = v.weather; if (HOURS.includes(v.hour)) out.hour = v.hour;
  if (typeof v.light === 'number' && isFinite(v.light)) out.light = num(v.light, 0, 1, .5); if (SOUNDS.includes(v.sound)) out.sound = v.sound; if (VIEWS.includes(v.view)) out.view = v.view; return out;
}
const ofOurs = v => typeof v === 'string' && /^[a-z]{1,20}$/.test(v) ? v : '';  // The id of a practice or tradition in data/sanctuary-practices.json
function step(s) {
  const out = { part: one(s.part, PARTS, 'act'), title: words(s.title, 80), text: words(s.text, 1200) };
  // time: its own minutes, 0 for no clock. paths: what can be chosen here. only: it belongs to one of those. when: only at such a moment. room: how the place changes. block: the name of a group of steps.
  if (TIMES.includes(s.time)) out.time = s.time; const paths = [...new Set((Array.isArray(s.paths) ? s.paths : []).slice(0, 40).map(p => label(p, 40)).filter(Boolean))].slice(0, MOST_PATHS); if (paths.length) out.paths = paths; if (label(s.only, 40)) out.only = label(s.only, 40); if (WHENS.includes(s.when)) out.when = s.when; if (label(s.block, 40)) out.block = label(s.block, 40); const room = setting(s.room); if (Object.keys(room).length) out.room = room;
  if (deed(s.do)) out.do = s.do; if (out.part === 'quiet') out.minutes = 1; if (s.optional === true) out.optional = true;
  if (s.quote) { out.quote = words(s.quote, 400); out.by = words(s.by, 120); } return out;
}
// The Workbench: what was read last, bookmarks, the size of the text and whether a page has the whole width. The names of entries are checked where they are shown.
const key_ = v => typeof v === 'string' && /^(about|faith|stuff):[a-z0-9-]{1,60}$/.test(v), deskOf = d => ({ last: key_(d?.last) ? d.last : '', kept: [...new Set((Array.isArray(d?.kept) ? d.kept : []).filter(k => key_(k) || /^entry:[a-z0-9-]{1,60}$/.test(k)))].slice(0, 200), size: Math.round(num(d?.size, 0, 3, 1)), wide: d?.wide === true, night: d?.night === true });
export const block = b => { const name = label(b?.name, 40), steps = list(b?.steps, MOST_STEPS).map(step); return name && steps.length ? { id: newId(), name, steps, ...keyed(b) } : null; };  // Steps kept to be used again
const EXTRA = ['altar', 'safety', 'from', 'moon'];  // What a practice may also have, and versions 1 and 2 would drop
export const bare = a => { const out = altar(a); out.things = out.things.filter(o => !TYPES[o.type].text); return out; };  // An altar without the words written on it
export function ritual(r) {  // of: the practice of ours it started from. An own practice always counts as the visitor's, whatever a file says.
  r = r && typeof r === 'object' ? r : {}; const more = {};  // altar: what is set out for it. safety and from: the visitor's own notes. moon: say where the moon stands.
  if (r.altar && typeof r.altar === 'object') more.altar = bare(r.altar); for (const k of ['safety', 'from']) if (words(r[k], 300)) more[k] = words(r[k], 300); if (r.moon === true) more.moon = true; if (SORTS.includes(r.sort)) more.sort = r.sort; const room = setting(r.room); if (Object.keys(room).length) more.room = room;
  return { id: newId(), title: words(r.title, 80), intention: words(r.intention, 300), for: ofOurs(r.for), of: ofOurs(r.of), steps: (Array.isArray(r.steps) ? r.steps : []).slice(0, MOST_STEPS).filter(s => s && typeof s === 'object').map(step), ...more, ...marks(r), ...keyed(r) };
}
const sit = v => ({ minutes: one(v?.minutes, SITS, 5), clock: v?.clock !== false, pace: one(v?.pace, PACES, 'none'), tone: v?.tone === true, look: one(v?.look, LOOKS, 'altar'), hue: one(v?.hue, HUES, 'gold'), word: words(v?.word, 60), silent: v?.silent === true, ends: v?.ends !== false, chime: one(v?.chime, CHIMES, 0), sound: one(v?.sound, SOUNDS, 'none'), guide: one(v?.guide, GUIDES, 'none') });
// How long a step has a clock, in minutes: its own time, or for a quiet step the one chosen before it began.
export const lasts = (s, quiet) => !s ? 0 : s.time ?? (s.part === 'quiet' ? quiet : 0);
function session(p) {
  if (!p || typeof p !== 'object') return null; const r = ritual(p.ritual); if (!r.steps.length) return null; for (const k of ['altar', 'safety', 'from', ...MARKS]) delete r[k];  // These are for before it begins.
  const sits = p.sit && typeof p.sit === 'object' ? { sit: { past: num(p.sit.past, 0, 864e2, 0), off: p.sit.off === true, ...sit(p.sit) } } : {};
  const quiet = sits.sit ? one(p.quiet, SITS, 5) : one(p.quiet, QUIET, 1), at = Math.round(num(p.at, 0, r.steps.length, 0)), long = p.calm === true ? 0 : lasts(r.steps[at], quiet) * 60, more = {};
  // took: which ways were chosen. drew: cards that were drawn, never to be drawn again. home: the place and light to come back to. trial: only being tried out.
  const took = [...new Set((Array.isArray(p.took) ? p.took : []).slice(0, MOST_STEPS * MOST_PATHS).map(v => label(v, 40)).filter(Boolean))], drew = list(p.drew, MOST_STEPS).filter(d => Number.isInteger(d.at) && d.at >= 0 && d.at < MOST_STEPS && code(d.c)).map(d => ({ at: d.at, c: d.c })); if (took.length) more.took = took; if (drew.length) more.drew = drew; if (p.trial === true) more.trial = true; if (p.hush === true) more.hush = true;
  if (p.home && typeof p.home === 'object') more.home = { place: one(p.home.place, PLACES, 'chamber'), weather: one(p.home.weather, WEATHER, 'clear'), hour: one(p.home.hour, HOURS, 'place'), light: num(p.home.light, 0, 1, .5), sound: one(p.home.sound, [...SOUNDS, 'mix'], 'none') };
  const seen = [...new Set((Array.isArray(p.seen) ? p.seen : []).slice(0, MOST_STEPS))].filter(n => Number.isInteger(n) && n >= 0 && n < MOST_STEPS); if (seen.length) more.seen = seen; if (p.all === true) more.all = true; if (p.calm === true) more.calm = true;  // seen: steps that were read or ticked. all: every step at once. calm: without its clocks.
  return { ritual: r, own: p.own === true, at, quiet, left: num(p.left, 0, long, long), paused: true, bell: p.bell === true, did: (Array.isArray(p.did) ? p.did : []).slice(0, MOST_STEPS).filter(n => Number.isInteger(n) && n >= 0 && n < MOST_STEPS), text: words(p.text, 4000), before: p.before && typeof p.before === 'object' ? altar(p.before) : null, ...sits, ...more };
}

// A practice that was put aside (director.js): how far it came, and the altar it was done at. Without an altar it changes nothing there.
export const MOST_ASIDE = 6;
const asided = a => { const s = session({ ...a.session, before: null }); return s && !s.sit && !s.trial ? { id: newId(), key: isKey(a.key) ? a.key : newKey(), when: day(a.when), session: s, ...(a.altar && typeof a.altar === 'object' && { altar: altar(a.altar) }) } : null; };

// Tarot. A spread is a list of places. A reading keeps the cards that were drawn, never a chance to draw them again.
export const DECKS = ['smith', 'line'], MOST_PLACES = 12, MOST_SPREADS = 20, MOST_READINGS = 100;
const list = (v, most) => (Array.isArray(v) ? v : []).slice(0, most).filter(x => x && typeof x === 'object');
const code = v => typeof v === 'string' && CARDS.includes(v.slice(0, 3)) && /^...r?$/.test(v) ? v : null;
export const spread = s => ({ id: newId(), name: words(s?.name, 60), of: ofOurs(s?.of), places: list(s?.places, MOST_PLACES).map(p => ({ name: words(p.name, 60) })), ...keyed(s) });
export function reading(r) {
  if (!r || typeof r !== 'object') return null; const s = spread(r.spread), used = new Set(), cards = [];
  for (const c of list(r.cards, s.places.length)) { const v = code(c.c); if (!v || used.has(v.slice(0, 3))) return null; used.add(v.slice(0, 3)); cards.push({ c: v, up: c.up === true, own: words(c.own, 1000) }); }
  return s.places.length ? { id: newId(), when: day(r.when), spread: s, deck: one(r.deck, DECKS, 'smith'), question: words(r.question, 300), cards, text: words(r.text, 4000), ...marks(r), ...keyed(r) } : null;
}
const left = r => r.away === true ? { away: true } : {};  // Left lying while the visitor is at the altar
function table(r) {  // The reading on the table: still in the pile, being chosen, or laid out
  const out = reading(r); if (!out) return null; const n = out.spread.places.length;
  if (out.cards.length === n) return { ...out, stage: 'laid', kept: r.kept === true, ...left(r) };
  if (!whole(r.order) || out.cards.some(c => !r.order.includes(c.c))) return null;
  return { ...out, stage: one(r.stage, ['pile', 'pick'], 'pile'), order: [...r.order], kept: false, ...left(r) };
}

// The other ways of asking. got: what came, as numbers, in the order it came. Oracle cards and runes: which of the 24, and open says which are turned over.
// Scrying: what was looked into, 0 a dark mirror and 1 a bowl of water. I Ching: six lines from the bottom up, each 6 to 9. Geomancy: the dots in each of the sixteen lines. Everything else is worked out from these.
export const CASTS = ['oracle', 'runes', 'iching', 'geomancy', 'scrying'], WAYS = ['coins', 'yarrow'], MOST_CASTS = 100;
const every = (v, lo, hi) => Array.isArray(v) && v.length <= 16 && v.every(n => Number.isInteger(n) && n >= lo && n <= hi);
export const done = c => c.kind === 'iching' ? c.got.length === 6 : c.kind === 'geomancy' || c.kind === 'scrying' || c.open.every(Boolean);
export function cast(c) {
  const kind = one(c?.kind, CASTS, null), g = c?.got; if (!kind) return null;
  const out = { id: newId(), kind, when: day(c.when), question: words(c.question, 300), got: [], text: words(c.text, 4000), kept: c.kept === true, ...left(c), ...marks(c), ...keyed(c) };
  if (kind === 'iching') { if (!every(g, 6, 9) || g.length > 6) return null; out.way = one(c.way, WAYS, 'coins'); }
  else if (kind === 'scrying') { if (!every(g, 0, 1) || g.length !== 1) return null; }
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
export const KINDS = ['reflection', 'prayer', 'intention', 'spellwork', 'dream', 'research', 'excerpt', 'symbol', 'note', 'gratitude', 'noticed', 'writing'], MOST_ENTRIES = 1000, LONGEST = 20000;
export const entry = e => ({ id: newId(), key: isKey(e.key) ? e.key : newKey(), kind: one(e.kind, KINDS, 'note'), title: words(e.title, 120), when: day(e.when), text: words(e.text, LONGEST), source: words(e.source, 300), ...marks(e), ...linked(e.links) });
const linked = v => { const l = refs(v, MOST_LINKS); return l.length ? { links: l } : {}; };  // What a page of the journal is connected with. Only pages that have it carry the list
const entries = v => apiece(list(v, MOST_ENTRIES).map(entry));
function apiece(l) { const used = new Set(); return l.map(e => { while (used.has(e.key)) e.key = newKey(); used.add(e.key); return e; }); }
function folders(v) { const seen = new Set(); return list(v, MOST_FOLDERS).map(f => ({ id: newId(), name: folder(f.name) })).filter(f => f.name && !seen.has(f.name) && seen.add(f.name)); }
// My Grimoire (grimoire.js). A leaf is a page of the visitor's own, or, with of, what they noted about something that is kept elsewhere. links: what it is connected with. rows: a table of what stands for what, and who says so.
// of and links only name things (REF), so nothing is there twice and a thing that has changed is seen as it is now.
export const SECTIONS = ['ritual', 'spell', 'symbol', 'picture', 'match', 'pattern', 'oracle', 'study', 'mold', 'set', 'watch', 'script'], MOST_LEAVES = 1000, MOST_CHAPTERS = 60, MOST_LINKS = 60, MOST_ROWS = 80;
const REF = /^(?:(?:ritual|altar|reading|cast|block|spread|drawing|leaf):[a-z0-9]{12}|(?:about|faith|event|doc|lesson|page|entry|stuff):[a-z0-9-]{1,100})$/, refs = (v, most) => [...new Set((Array.isArray(v) ? v : []).slice(0, 400).filter(isRef))].slice(0, most);
const slug = v => typeof v === 'string' && /^[a-z0-9-]{1,60}$/.test(v) ? v : '';  // A lesson of the Learning Grimoire (lessons.js), by its id
export const isRef = v => typeof v === 'string' && REF.test(v);
export const leaf = l => ({ id: newId(), key: isKey(l.key) ? l.key : newKey(), kind: one(l.kind, SECTIONS, 'study'), of: isRef(l.of) && !l.of.startsWith('leaf:') ? l.of : '', title: words(l.title, 120), text: words(l.text, LONGEST), source: words(l.source, 300), when: day(l.when), chapter: isKey(l.chapter) ? l.chapter : '', links: refs(l.links, MOST_LINKS), rows: (Array.isArray(l.rows) ? l.rows : []).slice(0, MOST_ROWS).filter(Array.isArray).map(r => [words(r[0], 80), words(r[1], 200), words(r[2], 200)]), ...marks(l) });
function chapters(v) { const used = new Set(); return list(v, MOST_CHAPTERS).map(c => ({ id: newId(), key: isKey(c.key) ? c.key : newKey(), name: label(c.name, 60) })).filter(c => c.name && !used.has(c.key) && used.add(c.key)); }
// How My Grimoire is bound (binder.js draws it). Each has the usual one first. art: the key of one of the visitor's drawings, for the emblem "own". title: null is the name we give it, "" is no title at all.
export const BOUND = {
  hide: ['calf', 'goat', 'vellum', 'linen', 'velvet', 'wood'], color: ['oxblood', 'black', 'brown', 'tan', 'green', 'blue', 'plum', 'gray', 'ivory', 'rust'], wear: ['new', 'handled', 'old'], frame: ['corners', 'none', 'rule', 'panel', 'knot', 'vine', 'stars', 'rays'],
  emblem: ['compass', 'none', 'sun', 'moon', 'star', 'eye', 'tree', 'key', 'flame', 'moth', 'own'], print: ['pressed', 'inlaid'], metal: ['gold', 'silver', 'copper', 'blind'], fittings: ['gold', 'silver', 'copper', 'iron'], corners: ['none', 'plain', 'pierced', 'scroll'], clasp: ['none', 'one', 'two'], spine: ['four', 'none', 'three', 'five'], edge: ['plain', 'gold', 'red', 'sprinkled'],
  letters: ['capitals', 'italic', 'plain'], hand: ['book', 'clear', 'slant'], lines: ['none', 'ruled', 'dotted'], paper: ['cream', 'white', 'parchment', 'gray'], border: ['double', 'none', 'thin', 'corners', 'vine'], ink: ['brown', 'black', 'blue', 'green', 'red', 'violet'], accent: ['red', 'blue', 'green', 'gold', 'plum'], divider: ['line', 'diamond', 'leaf', 'star'], ribbon: ['red', 'gold', 'blue', 'green', 'black', 'ivory']
};
export const dressed = c => ['paper', 'border', 'ink', 'accent', 'divider', 'ribbon', 'hand', 'lines'].map(k => `is-${k}-${c[k]}`).join(' ');  // The pages of the book, for sanctuary-grimoire.css
export const bound = c => ({ ...Object.fromEntries(Object.entries(BOUND).map(([k, l]) => [k, one(c?.[k], l, l[0])])), art: isKey(c?.art) ? c.art : '', title: typeof c?.title === 'string' ? label(c.title, 40) : null, by: label(c?.by, 40) });
export const kept = c => ({ key: newKey(), cover: bound(c) });
export const MOST_COVERS = 12;  // Bindings the visitor keeps to change back to
const covers = v => apiece(list(v, MOST_COVERS).map(c => ({ key: isKey(c.key) ? c.key : newKey(), cover: bound(c.cover) })));
// The visitor's own days in the calendar. every: once, or again and again; weeks is every second week. Only what was chosen is there of the rest:
// on: the days of the week, 0 for Sunday. until: the last day it may fall on. skip: days on which it does not. time and long: when it begins, and for how many minutes. zone: the place whose clock the time follows; without it, the clock of the device.
export const EVERY = ['once', 'day', 'week', 'weeks', 'month', 'year', 'new', 'full'], MOST_REMINDERS = 300, MOST_SKIPS = 200, CALENDARS = ['month', 'week', 'day', 'soon'];
// with: what the day is for, one of their own practices or altars, a guided practice or a lesson.
const WITH = /^(?:(?:ritual|altar):[a-z0-9]{12}|(?:guide|lesson):[a-z0-9-]{1,60})$/;
// The trays (apothecary.js). A tray is round and holds things as they lie on it, measured from its middle. Each keeps its place there while it stands on the altar, where the same kit marks it.
// of: the practice it is for.
export const TRAY = .256, MOST_TRAYS = 12, MOST_ON_TRAY = 12, FORS = /^(?:guide:[a-z0-9-]{1,60}|ritual:[a-z0-9]{12})$/;
export const trayed = t => { const used = new Set(), all = things(t?.things).filter(o => !TYPES[o.type].high).slice(0, MOST_ON_TRAY); for (const o of all) { while (!o.kit || used.has(o.kit)) o.kit = newKey(); used.add(o.kit); delete o.made; const far = Math.hypot(o.x, o.z), most = Math.max(0, TRAY - TYPES[o.type].r * (o.size || 1)); if (far > most) { o.x *= most / far; o.z *= most / far; } } return { id: newId(), key: isKey(t?.key) ? t.key : newKey(), name: label(t?.name, 40), of: FORS.test(t?.of) ? t.of : '', things: all }; };
export const zoned = z => { if (typeof z !== 'string' || !/^[A-Za-z0-9_+\-/]{2,40}$/.test(z)) return false; try { new Intl.DateTimeFormat('en', { timeZone: z }); return true; } catch (e) { return false; } };
export function reminder(r) {
  const d = day(r?.day), title = words(r?.title, 80).trim(); if (!d || !title) return null; const out = { id: newId(), title, day: d, every: one(r.every, EVERY, 'once'), text: words(r.text, 600) };
  const days = [...new Set((Array.isArray(r.on) ? r.on : []).filter(n => Number.isInteger(n) && n >= 0 && n < 7))].sort(), last = day(r.until), skip = [...new Set((Array.isArray(r.skip) ? r.skip : []).slice(0, 1000).map(day).filter(k => k >= d))].sort().slice(-MOST_SKIPS);
  if (days.length && /^weeks?$/.test(out.every)) out.on = days; if (out.every !== 'once') { if (last && last >= d) out.until = last; if (skip.length) out.skip = skip; }
  if (typeof r.time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(r.time)) { out.time = r.time; if (Number.isFinite(r.long) && r.long >= 1) out.long = Math.round(num(r.long, 1, 1440, 60)); if (zoned(r.zone)) out.zone = r.zone; } if (typeof r.with === 'string' && WITH.test(r.with)) out.with = r.with; return out;
}
const richer = r => !!r && (['day', 'week', 'weeks'].includes(r.every) || ['on', 'until', 'skip', 'time'].some(k => r[k] !== undefined));

// The lights of the Celestial Sanctuary (celestial-sanctuary.html): a star whose light set out when someone was here, or when something happened.
// star: its number in the Hipparcos catalogue. of: a record of the archive, or nothing when only the visitor knows. A year below 1 is written as astronomers do. month and day are 0 when they are not known.
export const MOST_LIGHTS = 200;
// A place to stand that the visitor chose: how far around the altar, how high and how near. Each place in the Sanctuary still keeps its own limits (scene.js).
export const MOST_SPOTS = 6;
const spot = v => [v?.turn, v?.up, v?.far].every(Number.isFinite) ? { id: newId(), name: label(v.name, 40), turn: num(v.turn, -3.2, 3.2, 0), up: num(v.up, .3, 1.7, 1.43), far: num(v.far, .5, 9, 2.95) } : null;
export function light(l) {
  const whole = (v, a, b) => Number.isInteger(v) && v >= a && v <= b ? v : 0, star = whole(l?.star, 1, 130000), year = Number.isInteger(l?.year) && l.year >= -3000 && l.year <= 3000 ? l.year : null; if (!star || year === null) return null;
  const month = whole(l.month, 1, 12), of = typeof l.of === 'string' && /^[a-z0-9-]{1,80}$/.test(l.of) ? l.of : ''; return { id: newId(), star, of, name: words(l.name, 120), text: words(l.text, 600), year, month, day: month ? whole(l.day, 1, 31) : 0, when: day(l.when) };
}

// The people someone remembers, who are nobody's business but theirs. Any part of a date may be missing: 0 is a part that is not known.
export const MOST_PEOPLE = 40;
const date = d => { const whole = (v, b) => Number.isInteger(v) && v >= 1 && v <= b ? v : 0, month = whole(d?.month, 12); return { year: whole(d?.year, 2100), month, day: month ? whole(d?.day, [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1]) : 0 }; };
export function person(p) { const name = words(p?.name, 80).trim(); return name ? { id: newId(), name, born: date(p.born), died: date(p.died), text: words(p.text, 1200), ...(picture(p.photo) && { photo: p.photo }) } : null; }

// The first altar a visitor sees. It is our own arrangement and follows no tradition.
export const FIRST = { cloth: 'red', things: [
  { type: 'pillar', x: -.52, z: -.12, on: true }, { type: 'pillar', x: -.36, z: -.21, on: true }, { type: 'taper', x: .4, z: -.2, on: true }, { type: 'taper', x: .58, z: -.13, on: true },
  { type: 'flowers', x: -.7, z: -.2, color: 'white' }, { type: 'bowl', x: 0, z: -.14, on: true }, { type: 'incense', x: .77, z: .03, on: true },
  { type: 'book', x: -.2, z: .17, turn: 6 }, { type: 'bell', x: .28, z: .14 }, { type: 'stone', x: .5, z: .2 }] };

// An open tab that still runs version 1 would drop the things in LATER as soon as it saves an altar. So what holds one of them is marked as version 2, which makes that tab stand back
// and ask to be loaded again. The same goes for version 3 and a practice with something in EXTRA. Everything else stays version 1, so that such a tab can go on saving.
// Version 4 is for a mark of the journal on something that older versions know. Pages, folders, reminders and lights have keys of their own, which every version leaves alone. A file with lights says version 6, because opening a file replaces everything.
const KEYED = ['rituals', 'saved', 'readings', 'casts', 'blocks', 'spreads'], marked = o => !!o && MARKS.some(k => o[k]);
const newer = a => !!a && ((a.surface || 'own') !== 'own' || (a.things || []).some(o => NEWER.includes(o.type) || CHANGED.some(k => o[k] != null)));
const newest = a => !!a && (a.things || []).some(o => NEWEST.includes(o.type));
const built = r => !!r && (r.sort || r.room || (r.steps || []).some(x => ['aim', 'read', 'think'].includes(x.part) || ['time', 'paths', 'only', 'when', 'block', 'room'].some(k => x[k] !== undefined) || x.do && !DOES.includes(x.do)));
const shown = r => (r?.steps || []).some(x => shows(x.do)), about = (s, k) => (s.leaves || []).some(l => [l.of, ...(l.links || [])].some(r => r?.startsWith?.(k))), holds = (s, f) => [s, s.session?.before, ...(s.saved || []), ...(s.rituals || []).map(r => r.altar), s.draft?.altar].some(a => a?.things?.some(f)), needs = s => s.floor && JSON.stringify(round(s.floor)) !== JSON.stringify(round()) || s.loose || holds(s, o => o.burn) ? 22 : (s.familiars || []).length ? 21 : s.cast?.kind === 'scrying' || (s.casts || []).some(c => c.kind === 'scrying') ? 20 : (s.covers || []).length || (s.cover?.hand || 'book') !== 'book' || (s.cover?.lines || 'none') !== 'none' || (s.entries || []).some(e => e.links || KINDS.indexOf(e.kind) > 8) ? 19 : (s.aside || []).length ? 18 : (s.trays || []).length || holds(s, o => o.stuff) || about(s, 'stuff:') || (s.desk?.kept || []).some(r => r.startsWith('stuff:')) ? 17 : (s.reminders || []).some(r => r?.with) ? 16 : (s.reminders || []).some(richer) ? 15 : about(s, 'entry:') || (s.desk?.kept || []).some(r => r.startsWith('entry:')) ? 14 : about(s, 'page:') ? 13 : about(s, 'lesson:') ? 12 : KEYED.some(k => (s[k] || []).some(o => o.key)) ? 11 : [...(s.rituals || []), s.draft, s.session?.ritual, ...(s.blocks || [])].some(shown) ? 10 : [...(s.rituals || []), s.draft, s.session?.ritual].some(built) ? 9 : (s.saved || []).some(a => a.mood) ? 8 : [s, s.session?.before, ...(s.saved || []), ...(s.rituals || []).map(r => r.altar), s.draft?.altar].some(newest) ? 7 : [s, s.session?.before, ...(s.saved || []), ...(s.rituals || []).map(r => r.altar), s.draft?.altar].some(newer) ? 5 : [...['saved', 'rituals', 'notes', 'readings', 'casts'].flatMap(k => s[k] || []), s.draft, s.table, s.cast].some(marked) ? 4 : [...(s.rituals || []), s.draft, s.session?.ritual].some(r => r && EXTRA.some(k => r[k])) ? 3 : [s.things, s.session?.before?.things, ...(s.saved || []).map(a => a.things)].flat().some(o => LATER.includes(o?.type)) ? 2 : 1;

export function clean(s) { const out = cleaned(s); out.v = needs(out); return out; }
const friends = s => { const old = !Array.isArray(s.familiars), all = apiece((old ? earlier(s.familiar) : list(s.familiars, MOST_FAMILIARS)).map(pet)); return { familiars: all, pet: old && all[0] ? all[0].key : all.some(f => f.key === s.pet) ? s.pet : '' }; };
function cleaned(s) {
  s = s && typeof s === 'object' ? s : {};
  return { v: 1, place: one(s.place, PLACES, 'chamber'), surface: 'own', ...altar(s.things ? s : FIRST),
    ...mood(s), sound: one(s.sound, [...SOUNDS, 'mix'], 'none'), mix: mix(s.mix), volume: num(s.volume, 0, 1, .5), loud: shares(s.loud), air: airs(s.air), mute: s.mute === true,
    weather: one(s.weather, WEATHER, 'clear'), quality: one(s.quality, QUALITY, 'auto'), motion: one(s.motion, ['auto', 'moving', 'still'], 'auto'), flat: s.flat === true, direct: s.direct === true,
    saved: lone((Array.isArray(s.saved) ? s.saved : []).slice(0, MOST_SAVED).filter(a => a && typeof a === 'object').map(a => ({ id: newId(), name: words(a.name, 60) || 'Altar', when: day(a.when), place: one(a.place, PLACES, 'chamber'), ...altar(a), ...(a.mood && typeof a.mood === 'object' && { mood: mood(a.mood) }), ...marks(a), ...keyed(a) }))),
    desk: deskOf(s.desk), maker: one(s.maker, MAKERS, 'simple'), blocks: lone(list(s.blocks, MOST_BLOCKS).map(block).filter(Boolean)),
    rituals: lone((Array.isArray(s.rituals) ? s.rituals : []).slice(0, MOST_RITUALS).map(ritual)), draft: s.draft && typeof s.draft === 'object' ? { ...ritual(s.draft), edits: Number.isInteger(s.draft.edits) && s.draft.edits >= 0 && s.draft.edits < MOST_RITUALS ? s.draft.edits : null } : null,
    session: session(s.session), notes: (Array.isArray(s.notes) ? s.notes : []).slice(0, MOST_NOTES).filter(n => n && typeof n === 'object').map(n => ({ id: newId(), title: words(n.title, 80), when: day(n.when), text: words(n.text, 4000), ...marks(n) })),
    tarot: { deck: one(s.tarot?.deck, DECKS, 'smith'), reversed: s.tarot?.reversed !== false, spread: typeof s.tarot?.spread === 'string' && /^[a-z]{1,20}$/.test(s.tarot.spread) ? s.tarot.spread : 'one', question: words(s.tarot?.question, 300), view: one(s.tarot?.view, ['angle', 'above'], 'angle') },
    spreads: lone(list(s.spreads, MOST_SPREADS).map(spread).filter(x => x.places.length)), readings: lone(list(s.readings, MOST_READINGS).map(reading).filter(r => r && r.cards.length === r.spread.places.length)), table: table(s.table),
    candles: candles(s.candles), cast: cast(s.cast), casts: lone(list(s.casts, MOST_CASTS).map(cast).filter(c => c && done(c))),
    entries: entries(s.entries), folders: folders(s.folders), reminders: list(s.reminders, MOST_REMINDERS).map(reminder).filter(Boolean), lights: list(s.lights, MOST_LIGHTS).map(light).filter(Boolean), people: list(s.people, MOST_PEOPLE).map(person).filter(Boolean), spots: list(s.spots, MOST_SPOTS).map(spot).filter(Boolean),
    leaves: apiece(list(s.leaves, MOST_LEAVES).map(leaf)), chapters: chapters(s.chapters), book: { last: refs(s.book?.last, 6) }, learn: { last: slug(s.learn?.last), read: [...new Set((Array.isArray(s.learn?.read) ? s.learn.read : []).slice(0, 300).map(slug).filter(Boolean))] }, books: { last: slug(s.books?.last), marks: refs(s.books?.marks, 300).filter(r => r.startsWith('page:')), far: s.books?.far === true },
    calendar: { hide: [...new Set((Array.isArray(s.calendar?.hide) ? s.calendar.hide : []).slice(0, 60).filter(ofOurs))], view: one(s.calendar?.view, CALENDARS, 'month') }, copied: day(s.copied), hints: ['desk', 'studio', 'signs'].filter(k => Array.isArray(s.hints) && s.hints.includes(k)), sit: sit(s.sit), ...friends(s), floor: round(s.floor), ...(s.loose === true && { loose: true }), cover: bound(s.cover), covers: covers(s.covers), trays: apiece(list(s.trays, MOST_TRAYS).map(trayed)), aside: apiece(list(s.aside, MOST_ASIDE).map(asided).filter(Boolean)), tray: isKey(s.tray) ? s.tray : '' };
}

// The same visitor may have the Sanctuary open in several tabs, and one of them may run an older copy of this file. So a tab never writes its whole
// memory over what is saved: it writes the parts that it changed and leaves the rest as it finds it, parts that it does not know included.
// Give a new kind of data its own key at the top level. Raise V only when an older copy of this file must stop saving, and let needs() say when that is.
const LISTS = ['saved', 'rituals', 'notes', 'spreads', 'readings', 'candles', 'casts', 'entries', 'folders', 'reminders', 'lights', 'people', 'blocks', 'leaves', 'chapters', 'spots', 'trays', 'aside', 'covers', 'familiars'], SINGLE = ['draft', 'tarot', 'table', 'cast', 'calendar', 'copied', 'desk', 'book', 'learn', 'books', 'pet', 'cover', 'tray'], ALTAR = ['things', 'cloth', 'surface', 'session'];  // What tabs share as it happens. The other keys are settings, and each tab keeps its own until it is opened again.
const LIMIT = { saved: MOST_SAVED, rituals: MOST_RITUALS, notes: MOST_NOTES, spreads: MOST_SPREADS, readings: MOST_READINGS, candles: MOST_CANDLES, casts: MOST_CASTS, entries: MOST_ENTRIES, folders: MOST_FOLDERS, reminders: MOST_REMINDERS, lights: MOST_LIGHTS, people: MOST_PEOPLE, blocks: MOST_BLOCKS, leaves: MOST_LEAVES, chapters: MOST_CHAPTERS, spots: MOST_SPOTS, trays: MOST_TRAYS, aside: MOST_ASIDE, covers: MOST_COVERS, familiars: MOST_FAMILIARS };
export const BIGGEST = 7e7;  // The largest file we open. The browser keeps about five million characters of this and forty million of drawings, so our own files are always smaller.
export const plain = v => JSON.stringify(v, (k, x) => k === 'id' ? undefined : x);  // Ids are made anew in every tab, so they never count as a change.
const parts = s => Object.fromEntries(Object.entries(clean(s)).map(([k, v]) => [k, plain(v)]));
function blend(base, mine, theirs) {  // Their list, without what this tab removed and with what it added. Something changed in both tabs is kept twice, never lost.
  const gone = base.map(plain), added = mine.filter(o => { const i = gone.indexOf(plain(o)); if (i >= 0) gone.splice(i, 1); return i < 0; });
  const rest = theirs.filter(o => { const i = gone.indexOf(plain(o)); if (i >= 0) gone.splice(i, 1); return i < 0; });
  return added.includes(mine[0]) ? [...added, ...rest] : [...rest, ...added];
}

export const store = {
  data: null, kept: true, newer: false, fresh: false,  // fresh: nothing was saved here when the page was opened. kept: false when the browser refuses to save. newer: what is saved comes from a later version of this page, so this tab must not touch it.
  passing: new Set(),  // Settings that are only for this visit
  pass(k, on = true) { on ? this.passing.add(k) : this.passing.delete(k); },
  seen: null, base: null,  // The saved text this tab read or wrote last, and what each part was then
  read() { let raw = null, s = null; try { raw = localStorage.getItem(KEY); s = JSON.parse(raw); } catch (e) {} if (!s || typeof s !== 'object' || Array.isArray(s)) s = null; this.newer = s?.v > V; if (this.newer) this.kept = false; return [raw, s]; },
  load() { const [raw, s] = this.read(); this.fresh = raw === null; this.data = clean(s); this.base = parts(this.data); this.seen = raw; return this.data; },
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
      else if (!D.session && !theirs.session) { const all = blend(old('things'), D.things, theirs.things).slice(0, MOST); all.forEach(o => settle(all, o)); take('things', all); for (const k of ['cloth', 'surface']) if (!me(k)) take(k, theirs[k]); }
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
  // A file says version 4 or more when it holds something that an older copy of this page would drop while opening it.
  export(drawn) { const D = this.data; return JSON.stringify({ about: 'Our Atrocities, the Sanctuary. Your altar, practices, readings, journal, reminders, candles, lights, the people you remember and settings.', ...D, v: D.leaves.length || D.chapters.length ? Math.max(11, needs(D)) : D.people.length ? Math.max(8, needs(D)) : D.lights.length ? Math.max(6, needs(D)) : D.entries.length || D.folders.length || D.reminders.length ? Math.max(4, needs(D)) : needs(D), ...(drawn && { v: D.leaves.length || D.chapters.length ? Math.max(11, needs(D)) : Math.max(10, needs(D)), ...drawn }) }, null, 1); },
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
    const D = this.data, was = {}, same = o => plain({ ...o, at: 0 }), next = {}, moved = {}; let added = 0;
    // The same practice may be here under another key, or without one. The pages in the file then point to ours.
    const KIND = { rituals: 'ritual', saved: 'altar', readings: 'reading', casts: 'cast', blocks: 'block', spreads: 'spread' }, keyless = o => plain({ ...o, key: undefined });
    for (const k of KEYED) for (const o of from[k]) { const x = D[k].find(y => keyless(y) === keyless(o)); if (!x) continue; if (!o.key); else if (!x.key) x.key = o.key; else if (x.key !== o.key) moved[`${KIND[k]}:${o.key}`] = `${KIND[k]}:${x.key}`; if (x.key) o.key = x.key; }
    for (const l of from.leaves) { l.of = moved[l.of] || l.of; l.links = l.links.map(r => moved[r] || r); } for (const r of from.reminders) if (moved[r.with]) r.with = moved[r.with]; for (const x of from.trays) x.of = moved[x.of] || x.of;
    for (const k of LISTS) { const here = new Set(D[k].map(same)), more = from[k].filter(o => !here.has(same(o))); if (D[k].length + more.length > LIMIT[k]) throw new Error('full'); if (more.length) { next[k] = clean({ [k]: [...D[k], ...more] })[k]; if (k !== 'folders' && k !== 'chapters') added += next[k].length - D[k].length; } }
    for (const k in next) { was[k] = D[k]; D[k] = next[k]; }  // What is new goes to the end, so the numbers of the practices stay.
    if (Object.keys(next).length && !this.save()) { Object.assign(D, was); throw new Error('full'); }
    return added;
  },
  erase() { try { localStorage.removeItem(KEY); } catch (e) {} this.newer = false; this.kept = true; this.seen = null; this.data = clean(null); this.base = parts(this.data); return this.data; }
};

// How much room a thing takes, and how it may stand on a tray or a stone step. Something small enough stands on it when its middle is far enough in; anything else stays beside it.
export const reach = o => TYPES[o.type].r * (o.size || 1), top = o => (TYPES[o.type].high || 0) * (o.size || 1);
const deep = (base, o) => reach(base) - reach(o), fits = (base, o) => !!TYPES[base.type].high && !TYPES[o.type].high && deep(base, o) >= 0;
export const under = (list, o) => list.find(b => b.id !== o.id && fits(b, o) && Math.hypot(b.x - o.x, b.z - o.z) <= deep(b, o) + .002) || null;  // What it stands on, or null
export const riders = (list, base) => TYPES[base.type].high ? list.filter(o => under([base], o)) : [];
const apart = (a, b) => under([a], b) || under([b], a) ? 0 : reach(a) + reach(b);
export const touching = (a, b) => Math.hypot(a.x - b.x, a.z - b.z) < apart(a, b) - .002;

// Keep things on the table and out of each other: the one being moved gives way.
export function settle(list, o) {
  const r = reach(o), X = TABLE.w / 2 - r, Z = TABLE.d / 2 - r, keep = () => { o.x = Math.min(X, Math.max(-X, o.x)); o.z = Math.min(Z, Math.max(-Z, o.z)); };
  const hit = () => list.find(b => b.id !== o.id && Math.hypot(b.x - o.x, b.z - o.z) < apart(o, b) - .001);
  keep();
  for (let i = 0; i < 12; i++) {
    const b = hit(); if (!b) return true;
    const d = Math.hypot(o.x - b.x, o.z - b.z) || .001, on = fits(b, o) && d < reach(b), need = on ? deep(b, o) : r + reach(b);  // Let go over a tray, it goes onto the tray.
    o.x = b.x + (o.x - b.x || .001) / d * need; o.z = b.z + (o.z - b.z) / d * need; keep();
  }
  return !hit();
}
// Move one thing, and with it whatever stands on it. Gives false, and changes nothing, when there is no room.
export function carry(list, o, x, z) {
  const load = riders(list, o), was = [o, ...load].map(a => [a, a.x, a.z]), rest = list.filter(a => !load.includes(a)); o.x = x; o.z = z;
  const ok = settle(rest, o); if (ok) for (const [a, ax, az] of was.slice(1)) { a.x = ax + o.x - was[0][1]; a.z = az + o.z - was[0][2]; }
  if (ok && was.every(([a]) => !list.some(b => b !== a && touching(a, b)))) return true;
  for (const [a, ax, az] of was) { a.x = ax; a.z = az; } return false;
}
const inside = o => Math.abs(o.x) <= TABLE.w / 2 - reach(o) + .001 && Math.abs(o.z) <= TABLE.d / 2 - reach(o) + .001;
// Put several things in new places at once: to is [[thing, x, z]]. All of them move, or none.
export function shift(list, to) {
  const was = to.map(([o]) => [o, o.x, o.z]); for (const [o, x, z] of to) { o.x = x; o.z = z; }
  if (to.every(([o]) => inside(o) && !list.some(b => b !== o && touching(o, b)))) return true;
  for (const [o, x, z] of was) { o.x = x; o.z = z; } return false;
}
export function freeSpot(list, type, near = { x: 0, z: .15 }, size = 1) {  // The free place nearest the front and middle, or nearest the one asked for. Null when the altar is full.
  const me = { id: null, type, size }, r = reach(me); let best = null;
  for (let x = -TABLE.w / 2 + r; x <= TABLE.w / 2 - r + .001; x += .04) for (let z = -TABLE.d / 2 + r; z <= TABLE.d / 2 - r + .001; z += .04) {
    if (list.some(b => Math.hypot(b.x - x, b.z - z) < r + reach(b) + .01)) continue;
    const far = Math.abs(x - near.x) + Math.abs(z - near.z);
    if (!best || far < best.far) best = { x, z, far };
  }
  return best && { x: best.x, z: best.z };
}

// One altar as a file of its own, to give to someone or bring back later. Written words and photographs stay out of it.
const wordless = a => { const out = altar(a); for (const o of out.things) { if (o.text) o.text = ''; delete o.photo; delete o.kit; delete o.as; } return out; };
export const altarFile = (s, name) => JSON.stringify({ about: 'Our Atrocities, the Sanctuary. One altar, without written words or photographs.', altarOnly: true, v: V, name: words(name, 60), place: s.place, ...wordless(s) }, null, 1);
export function altarFrom(text) {  // Throws when the file is not one of these
  if (text.length > BIGGEST) throw new Error('too big');
  const a = JSON.parse(text); if (!a || a.altarOnly !== true || !(a.v >= 1 && a.v <= V) || !Array.isArray(a.things)) throw new Error('not ours');
  return { name: words(a.name, 60), place: one(a.place, PLACES, 'chamber'), surface: 'own', ...wordless(a) };
}

// A part of the page that is fetched when it is needed. Many browsers remember a file that did not arrive and never ask for it again, so after a failure the next try has another address.
const missed = {};
export function late(name) {
  const file = `./${name}.js`, n = missed[name]; let from = file; if (n) { from = new URL(import.meta.resolve(file)); from.searchParams.set('again', n); from = from.href; }
  return import(from).catch(e => { missed[name] = (n || 0) + 1; throw e; });
}
