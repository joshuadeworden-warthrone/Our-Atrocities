// The counting behind the Atlas's research filters, checked against a plain, slow count over the real archive. No browser.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import '../assets/js/atlas-facets.js';
const read = (f) => JSON.parse(fs.readFileSync(new URL('../data/' + f, import.meta.url)));
const extra = read('atlas/research.json').records, records = [...read('events-list.json'), ...read('good.json')].filter((e, i, l) => l.findIndex((x) => x.id === e.id) === i);
const year = (s) => { const m = /-?\d{3,4}/.exec(s || ''); return m ? +m[0] : null; }, years = (e) => { const a = year(e.date.start); return [a, year(e.date.end) || a]; };
const facets = { country: (e) => String(e.location.country || '').split(/\s*;\s*/).filter(Boolean), type: (e) => [e.type.primary, ...(e.type.secondary || [])], evidence: (e) => [e.evidence_strength],
  party: (e) => (e.responsible || []).map((r) => r.party), theme: (e) => extra[e.id]?.theme || [], has: (e) => extra[e.id]?.has || [] };
const ix = OAFacets.index(records, Object.entries(facets).map(([k, of]) => ({ k, of })), years);
const slow = (q) => records.filter((e) => {
  for (const k in q.values) { const own = facets[k](e), want = q.values[k]; if (want.length && !(q.every?.[k] ? want.every((v) => own.includes(v)) : want.some((v) => own.includes(v)))) return false; }
  const [a, b] = years(e); return !(q.from != null && b != null && b < q.from) && !(q.to != null && a != null && a > q.to);
});
const ids = (l) => l.map((e) => e.id).join();
const cases = [{ values: {} }, { values: { country: ['United States'] } }, { values: { country: ['United States', 'Japan'] } }, { values: { country: ['United States', 'Japan'] }, every: { country: true } },
  { values: { theme: ['repression'], country: ['Chile', 'Argentina', 'Brazil'] }, from: 1901, to: 2000 }, { values: { type: ['massacre', 'war'], evidence: ['established'] }, every: { type: true }, to: 1899 },
  { values: { has: ['said', 'photo'] }, every: { has: true }, from: 1946 }, { values: { country: ['Atlantis'] } }];
for (const q of cases) {
  const r = ix.run(q), want = slow(q); assert.equal(ids(r.records), ids(want), JSON.stringify(q)); assert.equal(r.n, want.length);
  // The number beside an option is exactly what choosing it gives.
  for (const k in facets) {
    const have = q.values[k] || [], counts = r.counts(k);
    for (const [v, n] of counts) {
      const values = q.every?.[k] ? [...new Set([...have, v])] : [v];
      assert.equal(n, slow({ ...q, values: { ...q.values, [k]: values } }).length, `${k}=${v} in ${JSON.stringify(q)}`);
    }
  }
  assert.equal(r.period(1901, 2000), slow({ ...q, from: 1901, to: 2000 }).length);
}
// Every record of the index is a record of the archive, and the example the filters were asked for has an answer.
for (const id in extra) assert.ok(records.some((e) => e.id === id) || read('expansion.json').some((e) => e.id === id), id + ' is not a record');
assert.ok(slow(cases[4]).length > 3, 'political repression in South America in the 20th century');
const t = performance.now(); for (let i = 0; i < 200; i++) { const r = ix.run(cases[4 + i % 3]); for (const k in facets) r.counts(k); }
const each = (performance.now() - t) / 200; console.log(`Passed ${cases.length} combinations and every count beside them. One change with all counts: ${each.toFixed(2)} ms.`);
assert.ok(each < 8, 'a change of filters stays well inside one frame');
