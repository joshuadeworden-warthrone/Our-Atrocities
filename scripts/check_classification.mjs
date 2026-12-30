// Checks how every record is classified (docs/evidence-standard.md section 16). It stops a whole war from being filed as a war crime,
// a disaster from being filed as a covert program, and any finding that the record's own words do not carry.
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read = p => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const page = vm.createContext({}); page.window = page;
for (const f of ['classification', 'story']) vm.runInContext(read(`assets/js/${f}.js`), page, {filename: f});
const {OAClasses: C, OAStory: S} = page, keys = list => new Set(list.map(x => x[0]));
const SUBJECTS = keys(C.SUBJECTS), CONDUCT = keys(C.CONDUCT), LEGAL = keys(C.LEGAL), TYPES = new Set(S.TYPES.map(t => t[0]));

// Records with no specific misconduct to name. Everything else must name at least one act.
const NO_CONDUCT = new Set(['international-criminal-court', 'gaza-war-arms-and-funding', 'yemen-war-us-support']);
const LAWS_OF_WAR = 1863;   // The Lieber Code, the first written laws of war for an army.

// Every string of the record a reader sees, without source markers. An interpretation may also quote the title of a listed source.
const SKIP = new Set(['sources', 'changelog', 'review_notes', 'classification', 'came_out', 'additions']);
const strip = s => s.replace(/\s*\[s\d+\]/g, '').replace(/\s+/g, ' ');
const words = x => typeof x === 'string' ? [strip(x)] : Array.isArray(x) ? x.flatMap(words) : x && typeof x === 'object' ? Object.entries(x).flatMap(([k, v]) => SKIP.has(k) ? [] : words(v)) : [];

export function check(e) {
  const bad = [], c = e.classification, types = [e.type.primary, ...(e.type.secondary || [])], theory = S.isTheory(e), good = S.isGood(e);
  for (const t of types) if (!TYPES.has(t)) bad.push(`unknown category "${t}"`);
  if (!c || !SUBJECTS.has(c.subject)) return [...bad, `needs a classification with a known subject, not "${c && c.subject}"`];
  for (const k of Object.keys(c)) if (!['subject', 'misconduct', 'legal', 'interpretation'].includes(k)) bad.push(`unknown classification field "${k}"`);
  const acts = c.misconduct || [], legal = c.legal || [], views = c.interpretation || [], text = words(e);
  if (theory || c.subject === 'claim') {
    if (c.subject !== 'claim' || e.type.primary !== 'claim' || !theory) bad.push('an unproven or disproven claim has the subject "claim" and the category "claim", and no other record has that subject');
    if (acts.length || legal.length || views.length) bad.push('a claim never lists misconduct, legal findings or interpretation: its verdict and evidence sections say what is supported');
    return bad;
  }
  if (good) return acts.length || legal.length || views.length ? [...bad, 'an act of humanity has a subject only'] : bad;
  const quoted = (where, x) => { if (!x.quote || !text.some(t => t.includes(strip(x.quote)))) bad.push(`${where}: “${x.quote}” is not in the record`); };
  for (const m of acts) { if (!CONDUCT.has(m.kind)) bad.push(`unknown misconduct "${m.kind}"`); quoted(`misconduct ${m.kind}`, m); }
  for (const l of legal) { if (!LEGAL.has(l.status)) bad.push(`unknown legal status "${l.status}"`); if (!l.by) bad.push(`legal ${l.status}: name the court or body`); quoted(`legal ${l.status}`, l); }
  for (const v of views) { if (!v.by) bad.push('interpretation: say whose view it is'); if (!(e.sources || []).some(x => x.title.includes(v.quote))) quoted('interpretation', v); }
  if (!acts.length && c.subject !== 'movement' && !NO_CONDUCT.has(e.id)) bad.push('names no documented misconduct');
  if (types.includes('claim') && acts.some(m => !m.alleged)) bad.push('an allegation under examination cannot also list established misconduct');

  // The rules that keep the map category no broader than the subject.
  if (c.subject === 'war' && e.type.primary === 'war-crime') bad.push('a whole war is not a war crime: use "war", and name the specific crimes as misconduct');
  const end = parseInt(e.date.end || e.date.start, 10);
  if (types.includes('war-crime') && end < LAWS_OF_WAR) bad.push(`"war-crime" is not used before the laws of war were written down (${LAWS_OF_WAR})`);
  if (types.includes('covert-program') && !['program', 'policy', 'institution', 'investigation'].includes(c.subject)) bad.push(`"covert-program" is for secret government programs, not for the subject "${c.subject}"`);
  if (types.includes('covert-program') && e.corporate) bad.push('"covert-program" is for governments, not for a company: use "concealment" or "industrial-disaster"');
  if (e.type.primary === 'genocide' && !legal.length && !views.length) bad.push('"genocide" needs a legal finding or a named historical interpretation');
  return bad;
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  const good = JSON.parse(read('data/good.json')), all = S.merge(JSON.parse(read('data/events.json')), JSON.parse(read('data/expansion.json')), good, null);
  const bad = all.flatMap(e => check(e).map(m => `${e.id}: ${m}`)), es = read('assets/js/prefs.js');
  for (const [, en] of [...C.SUBJECTS, ...C.CONDUCT, ...C.LEGAL]) if (!es.includes(`'${en}': `)) bad.push(`assets/js/prefs.js has no Spanish for "${en}"`);
  // The rules themselves, on records that break them.
  const base = {id: 'x', title: 'A', evidence_strength: 'established', date: {start: '1984', end: '1984'}, sections: {what_happened: 'Gas leaked and people died [s1].'}, type: {primary: 'massacre', secondary: []}};
  const act = [{kind: 'neglect', quote: 'Gas leaked and people died'}];
  const breaks = [
    ['is not a war crime', {type: {primary: 'war-crime'}, classification: {subject: 'war', misconduct: act}}],
    ['for secret government programs', {type: {primary: 'covert-program'}, classification: {subject: 'disaster', misconduct: act}}],
    ['is not in the record', {classification: {subject: 'attack', misconduct: [{kind: 'killing', quote: 'Soldiers shot them'}]}}],
    ['before the laws of war', {date: {start: '1415', end: '1415'}, type: {primary: 'war-crime'}, classification: {subject: 'attack', misconduct: act}}],
    ['needs a legal finding', {type: {primary: 'genocide'}, classification: {subject: 'violence', misconduct: act}}],
    ['never lists misconduct', {evidence_strength: 'unproven', type: {primary: 'claim'}, classification: {subject: 'claim', misconduct: act}}],
    ['needs a classification', {classification: undefined}]];
  for (const [want, change] of breaks) if (!check({...base, ...change}).some(m => m.includes(want))) bad.push(`the check no longer catches: ${want}`);
  if (check({...base, classification: {subject: 'disaster', misconduct: act}}).length) bad.push('the check rejects a correct record');
  if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
  console.log(`Classification: ${all.length} records checked.`);
}
