// The "Verify this" window on a record page: each statement in the record beside the source behind it.
// It only reports what the data holds (docs/evidence-standard.md section 15). A passage appears only when one was copied into
// data/evidence/ or when the statement is itself a quotation; a date appears only when the source's own reading note supports it.
import {existsSync, readFileSync} from 'node:fs';
const root = new URL('../', import.meta.url);
const MARK = /\s*\[(s\d+|c\d+)\]/g, MONTHS = 'January February March April May June July August September October November December'.split(' ');
export const longDate = d => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(d || ''); return m ? `${MONTHS[m[2] - 1]} ${+m[3]}, ${m[1]}` : ''; };

// What we actually did with a source, from its link_status note. Anything unclear counts as not read.
const LIMIT = /landing page|home page only|contents page|summary only|abstract|cut off|could not be loaded|not be loaded|not readable|not been read|not confirmed|not read\b|does(n't| not) (carry|give)|carries no|gives no|no figures|no totals|only\b|catalog record|NOT CITABLE|stopped before|past the part|needs JavaScript|no text layer/i;
export function sourceState(s) {
  const note = String(s.link_status || '').trim(), dates = note.match(/\d{4}-\d\d-\d\d/g), date = longDate(dates ? dates[dates.length - 1] : s.checked);
  if (/^(opened and read|second read|read through .*claims checked|opened; (all .* pages read, )?(charge )?claims checked|executive summary opened and read)/i.test(note) && !/only|no figures|not read|not confirmed|first [\d,]+ characters/i.test(note))
    return {state: 'read', date, checked: /claims? (re)?checked|quote|match|confirm|second read/i.test(note)};
  if (/^(opened|pages \d|abstract opened|landing page|file page|table of contents|catalog record)/i.test(note)) return {state: 'part', date, limited: LIMIT.test(note)};
  return {state: 'unread', tried: /fail|block|could not|refused|unreachable|returned no text|returns? (empty|404)|needs JavaScript|JavaScript app|bot check|did not load|does not load|would not load/i.test(note)};
}

// One entry per sentence, with its own [sN] markers. A wrong split would put a source on the wrong words, so doubtful points are left joined.
const ABBR = /(?:\b(?:Mr|Mrs|Ms|Dr|Prof|Gen|Lt|Col|Sgt|Capt|Maj|Adm|Cpl|Pvt|Sen|Rep|Gov|Rev|Hon|St|Jr|Sr|Inc|Co|Corp|Ltd|No|Nos|vs|v|pp?|Vol|Art|Ch|Sec|Fig|approx|ca?|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec|Mt|Ft|Bros|Dept|Ga|Ala|Miss|Cf|etc|al)|(?:^|[\s(.“"'])[A-Z])\.$/;
const STARTER = /^["“'‘(]?(?:The|In|It|Its|He|She|They|Their|A|An|On|By|At|After|Before|When|This|These|Those|That|But|Many|Most|Some|No|His|Her|From|For|During|Two|One)\b/;
export function sentences(text) {
  const out = [], re = /[.!?][”"’')\]]*(?:\s*\[(?:s|c)\d+\])*\s+(?=["“'‘(]?[A-Z0-9])/g;
  let at = 0, m;
  while ((m = re.exec(text))) {
    const upto = text.slice(at, m.index + 1), rest = text.slice(re.lastIndex), bare = /^[.!?]\s+$/.test(m[0]);
    if (bare && ABBR.test(upto) && !(/\b(?:[A-Z]\.){2,}$/.test(upto) && STARTER.test(rest))) continue;
    out.push(text.slice(at, re.lastIndex).trim()); at = re.lastIndex;
  }
  if (text.slice(at).trim()) out.push(text.slice(at).trim());
  return out;
}
const marks = t => [...new Set([...String(t).matchAll(MARK)].map(m => m[1]))], plain = t => String(t).replace(MARK, '').trim();

// Everything the record states, in reading order: [{title, rows: [{label, text, ids, quote, proof}]}]
export function statements(e, Story) {
  const s = e.sections || {}, good = Story.isGood(e), out = [];
  const group = (title, rows) => { rows = rows.flat(Infinity).filter(r => r && r.text); if (rows.length) out.push({title, rows}); };
  // extra: sources named for the whole item. They stand for a sentence only when the text has no markers of its own.
  const say = (text, extra = [], label = '') => {
    if (!text) return [];
    const ids = extra.filter(Boolean);
    if (ids.length) return [{label, text: plain(text), ids: [...new Set([...marks(text), ...ids])]}];
    return sentences(String(text)).map((x, i) => ({label: i ? '' : label, text: plain(x), ids: marks(x)}));
  };
  const from = x => x.sources_for || x.source_ids || (x.source_id ? [x.source_id] : []);
  const list = (arr, key = 'text') => (arr || []).map(x => typeof x === 'string' ? say(x) : [
    // Mirrors the page: item sources are shown only when the text and its reliability note carry no markers.
    say(x[key] || x.text, /\[(s|c)\d+\]/.test((x[key] || x.text || '') + (x.reliability || '')) ? [] : from(x)), say(x.reliability, [], 'How reliable it is')].flat());
  const file = new URL(`data/evidence/${e.id}.json`, root), proof = e.claim_evidence && existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
  const claims = (sec, item) => (proof ? proof.claims : []).filter(c => c.section === sec && (item == null ? c.item == null : c.item === item));
  const proven = c => ({text: plain(c.text), ids: marks(c.text), proof: c, checked: c.checked || proof.checked});

  const k = e.scale && e.scale.killed;
  if (!good && k && (k.low != null || k.high != null)) group('Killed', [{text: Story.killedText(e) + (k.note ? '. ' + plain(k.note) : ''), ids: marks(k.note || '')}]);
  if (good && Story.amountText(e.scale && e.scale.affected)) { const a = e.scale.affected, note = a.note || '', t = Story.amountText(a); group('Helped', [{text: t + (note && note !== t ? '. ' + plain(note) : ''), ids: marks(note)}]); }
  const rec = e.record || {};
  group('Summary', say(rec.description));
  // "The United States is listed as responsible" only repeats the page's own label, so there is nothing to check.
  if (e.us_role && e.us_role.text && !/^The United States is listed as responsible/.test(e.us_role.text)) group('The U.S. role', say(e.us_role.text, e.us_role.source_ids));
  group('Latest updates', ((e.current && e.current.status && e.current.updates) || []).map(u => say(u.text, [u.source_id], u.date)));
  group('In court', (e.court || []).map(c => say(c.summary, [c.source_id], [c.body, c.case, c.date].filter(Boolean).join(', '))));
  for (const [key, title] of [['what_happened', 'What happened'], ['who_was_affected', good ? 'Who benefited' : 'Who was affected'], ['what_the_records_show', 'What the records show']]) {
    const c = claims(key); group(title, c.length ? c.map(proven) : say(s[key]));
  }
  (e.context || []).forEach(c => c.title && group(c.title, [say(c.text), (c.items || []).map(x => say(x.text, [], x.head)).flat(), (c.groups || []).map(g => g.items.map(x => say(x.text, [], x.head))),
    c.bars ? [c.bars.rows.map(r => ({label: c.bars.title, text: `${r.label}: ${r.value.toLocaleString('en-US')}`, ids: marks(r.text || '')})), say(c.bars.note)] : [],
    c.table ? c.table.rows.map(r => [r.counts, r.again_text, r.out].filter(x => /\[s\d+\]/.test(x || '')).map((x, i) => say(x, [], r.name))) : [], say(c.after)]));
  const a = e.accountability || {};
  group('Warning signs ignored', (a.warnings || []).map(x => [say(x.text, [], [x.who, x.when].filter(Boolean).join(', ')), say(x.then, [], 'What came of it')]));
  if (a.carried) group('How it was carried out', [say(a.carried.intro), a.carried.steps.map(x => say(x.text, [], x.name)).flat()]);
  if (a.failed) group(a.failed.title || 'How the system failed', [say(a.failed.intro), a.failed.steps.map(x => [say(x.had, [], x.name + ': what they had'), say(x.did, [], 'What they did')].flat()).flat()]);
  group(good ? 'What officials said' : 'What those responsible said', (s.what_those_responsible_said || []).map((q, i) => {
    const label = [q.speaker, q.date].filter(Boolean).join(', '), c = claims('what_those_responsible_said', i)[0];
    return !q.quote ? say(q.summary, [q.source_id], label) : c ? [{...proven(c), ids: [q.source_id], label, quote: true}] : [{text: q.quote, ids: [q.source_id].filter(Boolean), label, quote: true}];
  }));
  group('What they said, and what the records show', (a.said || []).map(x => [say(x.said, [], [x.who, x.when].filter(Boolean).join(', ')), say(x.record, [], 'The records show')]));
  group('What happened to those responsible', (a.fates || []).map(x => say(x.text, [], x.name)));
  if (a.after) group('What changed afterward', [a.after.changed.map(x => say(x.text, [], x.when)).flat(), (a.after.never || []).map(t => say(t, [], 'Never put right')).flat(), say(a.after.today, [], 'Protections today')]);
  group(good ? 'Limits and debates' : 'What is disputed', (s.what_is_disputed || []).filter(d => d.question).map(d => (d.positions || []).map((p, i) => say(p.view, [p.source_id], i ? '' : d.question)).flat()));
  // The rated main claims cite sources too (docs/evidence-standard.md section 23); each is a row, labelled with its rating.
  const RATED = {established: 'Established', 'well-documented': 'Well documented', contested: 'Contested', unproven: 'Unproven', disproven: 'Disproven'};
  group('The main claims, rated', (e.key_claims || []).map(c => ({label: 'Rated ' + (RATED[c.label] || c.label), text: c.claim, ids: [...new Set([...(c.evidence || []), ...(c.against || [])].map(x => x.source))]})));
  group('Historical background', say(rec.background));
  group('Where the claim came from', say(rec.origins));
  if (!e.record && e.theory) {
    group('What the record supports', list(e.theory.what_is_supported));
    group('What the record does not support', list(e.theory.what_is_not_supported));
  }
  group(e.record ? 'Each allegation, rated separately' : 'Claim by claim', (e.claims || []).filter(c => c.claim).map(c => say(c.evidence, /\[(s|c)\d+\]/.test(c.evidence || '') ? [] : from(c), 'On the claim: ' + c.claim)));
  group('Documented facts', list(rec.documented_facts));
  group('Evidence offered in support', list(rec.proponent_evidence, 'evidence'));
  group('Evidence against it', list(rec.contradictory_evidence));
  group('Other explanations', list(rec.alternative_explanations));
  group('What has been independently verified', say((rec.inquiry || {}).verified));
  group('Unanswered questions', list(rec.unanswered_questions));
  group('Who exposed it', (e.exposed_by || []).filter(x => x.name).map(x => [say(x.what_they_did, [], x.name), say(x.what_happened_after, [], 'What happened to them')]));
  group('How it came to light', (e.declassified || []).map(d => say(d.what, [d.source_id], d.date)));
  group(e.record ? 'How it developed' : 'Key dates', (e.timeline || []).map(t => say(t.event, [t.source_id], t.date)));
  group('Current evidence assessment', say(rec.assessment));
  return out;
}

// words: the source's own words are here. read: we opened a cited source, no passage saved. unread: cited, not read. none: nothing cited.
export function rowState(row, sources) {
  const cited = row.ids.map(id => sources.find(s => s.id === id)).filter(Boolean), read = cited.some(s => sourceState(s).state === 'read');
  if (row.proof && row.proof.verdict !== 'not-found' && row.proof.evidence.length) return 'words';
  if (row.quote && read) return 'words';
  return !cited.length ? 'none' : read ? 'read' : 'unread';
}
const GROUPS = [['words', 'Source’s words shown'], ['read', 'Source read, no passage saved yet'], ['unread', 'Source cited, not fully read yet'], ['none', 'No source linked yet']];

export function verifyPanel(e, Story) {
  const {esc} = Story, sources = e.sources || [], safe = u => /^https?:\/\//i.test(u || '') ? u : '';
  const groups = statements(e, Story), count = {words: 0, read: 0, unread: 0, none: 0};
  groups.forEach(g => g.rows.forEach(r => { r.state = rowState(r, sources); count[r.state]++; }));
  const total = Object.values(count).reduce((x, y) => x + y, 0), readSources = sources.filter(s => sourceState(s).state === 'read').length;

  const how = s => {
    const st = sourceState(s);
    if (st.state === 'read') return ['yes', `${st.checked ? 'We read this source and checked the record against it' : 'We opened and read this source'}${st.date ? ` on ${st.date}` : ''}.`];
    if (st.state === 'part') return ['part', `We opened this source${st.date ? ` on ${st.date}` : ''} but have not recorded a full read${st.limited ? '. What we could see was limited' : ''}.`];
    return ['no', st.tried ? 'We could not open this source ourselves, so we have not checked it.' : 'We have not read this source yet.'];
  };
  const source = (id, row) => {
    const i = sources.findIndex(s => s.id === id), s = sources[i]; if (!s) return '';
    const [mark, text] = how(s), url = safe(s.url), arch = safe(s.archived_url), found = row.proof ? row.proof.evidence.filter(x => x.source === id) : [];
    const words = found.map(x => `<blockquote class="verify-words"><p>${esc(x.excerpt)}</p><small>${esc(x.locator)}</small></blockquote>`).join('');
    return `<li>${words}<p class="verify-src"><a href="events/${esc(e.id)}.html#src-${esc(e.id)}-${esc(id)}" data-verify-ref="src-${esc(e.id)}-${esc(id)}">Source ${i + 1}</a> <cite>${esc(s.title)}</cite>${s.publisher ? `, ${esc(s.publisher)}` : ''}</p>` +
      `<p class="verify-how is-${mark}">${row.proof ? `Passage compared with this statement on ${longDate(row.checked)}.` : text}</p>` +
      `<p class="verify-links">${url ? `<a href="${esc(url)}" target="_blank" rel="noopener">Open the source ↗</a>` : ''}${arch ? `<a href="${esc(arch)}" target="_blank" rel="noopener">Archived copy ↗</a>` : ''}</p></li>`;
  };
  const row = (r, n, rows) => {
    const cited = r.ids.map(id => source(id, r)).join(''), part = r.proof && r.proof.verdict === 'partly-supported', missing = r.proof && r.proof.verdict === 'not-found';
    const gap = {read: 'No passage has been copied here yet. Open the source to compare it yourself.', unread: 'No passage has been copied here yet, and this statement still needs checking.', none: 'No source is linked to this exact statement yet. The record’s source list may still cover it.'}[r.state];
    return `<li class="verify-row" data-state="${r.state}"${part ? ' data-part' : ''}><div class="verify-claim">${r.label ? `<small>${esc(r.label)}</small>` : ''}<p>${r.quote ? `“${esc(r.text)}”` : esc(r.text)}</p></div><div class="verify-proof">` +
      `<p class="verify-state">${part ? 'Partly supported' : missing ? 'Not found in the source' : r.quote && !r.proof && r.state === 'words' ? 'A direct quotation' : GROUPS.find(g => g[0] === r.state)[1]}</p>` +
      (r.proof && r.proof.note ? `<p class="verify-note">${esc(r.proof.note)}</p>` : '') + (gap ? `<p class="verify-note">${gap}${after(r, n, rows)}</p>` : '') + (cited ? `<ul>${cited}</ul>` : '') + `</div></li>`;
  };
  // Some paragraphs give their source only at the end. Point to it, without claiming it covers the earlier sentence.
  const after = (r, n, rows) => {
    const later = r.state === 'none' && rows.slice(n + 1).find(x => x.ids.length), i = later ? sources.findIndex(s => s.id === later.ids[0]) : -1;
    return i < 0 ? '' : ` The next source given in this section is <a href="events/${esc(e.id)}.html#src-${esc(e.id)}-${esc(later.ids[0])}" data-verify-ref="src-${esc(e.id)}-${esc(later.ids[0])}">Source ${i + 1}</a>.`;
  };
  const filters = `<button type="button" data-verify-show="" aria-pressed="true">All <b>${total}</b></button>` + GROUPS.filter(([k]) => count[k]).map(([k, name]) => `<button type="button" data-verify-show="${k}" aria-pressed="false">${name} <b>${count[k]}</b></button>`).join('');
  return `<dialog id="verify" class="verify" aria-labelledby="verify-title"><div class="verify-head"><div><h2 id="verify-title" tabindex="-1">Verify this record</h2><p>${esc(e.title)}</p></div><button type="button" class="verify-close" aria-label="Close">×</button></div>` +
    `<div class="verify-scroll" tabindex="-1"><p class="verify-lede">Each statement is shown with the source behind it, or a plain note where one is still missing. You don’t have to take our word for any of it.</p>` +
    (e.status === 'published' ? '' : `<p class="verify-draft">This record is still under review. Treat it as a draft.</p>`) +
    `<p class="verify-sum">We have read ${readSources} of this record’s ${sources.length} ${sources.length === 1 ? 'source' : 'sources'}.</p>` +
    `<div class="verify-bar" aria-hidden="true">${GROUPS.filter(([k]) => count[k]).map(([k]) => `<i data-state="${k}" style="flex-grow:${count[k]}"></i>`).join('')}</div>` +
    `<div class="verify-filters" role="group" aria-label="Show statements by how far they are checked">${filters}</div>` +
    `<details class="verify-key"><summary>What these labels mean</summary><dl><dt>Source’s words shown</dt><dd>The passage was copied word for word from the source, or the statement is itself a quotation from a source we read.</dd><dt>Source read, no passage saved yet</dt><dd>We opened and read at least one source given for the statement, on the date shown. The exact passage has not been copied here. The date belongs to the source, not to the single statement.</dd><dt>Source cited, not fully read yet</dt><dd>A source is given, but we have not been able to read it in full.</dd><dt>No source linked yet</dt><dd>The statement has no source of its own yet. That does not make it false. It means you should not rely on it until one is added.</dd></dl></details>` +
    groups.map(g => `<section class="verify-group"><h3>${esc(g.title)}</h3><ol>${g.rows.map(row).join('')}</ol></section>`).join('') +
    `<p class="verify-foot"><a href="methodology.html">How we check records</a></p></div></dialog>`;
}
