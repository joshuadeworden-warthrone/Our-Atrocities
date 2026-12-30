// The language of the page. The Spanish of the controls is in spanish.js.
let ES = {};
export let lang = 'en';
export const speak = l => { lang = l === 'es' ? 'es' : 'en'; };
export const controls = all => { ES = all; };
// The long texts come from data/sanctuary-es.json, where the English is the key. local() puts the Spanish into what was fetched, and leaves in English what has no Spanish yet.
let long = {}; const made = new Set();
export const learn = all => { long = all; for (const x of Object.values(all)) made.add(x); };
export const local = x => lang !== 'es' ? x : typeof x === 'string' ? Object.hasOwn(long, x) ? long[x] : x : Array.isArray(x) ? x.map(local) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, local(v)])) : x;
export const EN = x => lang === 'es' && !made.has(x) ? 'en' : null;  // For the lang of a text that we may have only in English, so that a screen reader reads it with an English voice
export const t = s => lang === 'es' && ES[s] || s;
