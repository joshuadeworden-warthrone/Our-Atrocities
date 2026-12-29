// The archive's totals and the research agenda agree with the records themselves. Needs no server.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
const base=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),read=f=>fs.readFileSync(path.join(base,f),'utf8'),data=n=>JSON.parse(read(`data/${n}.json`));
const page=vm.createContext({});page.window=page;
for(const f of ['type-icons','atlas-ux','research-tools','accountability','classification','story'])vm.runInContext(read(`assets/js/${f}.js`),page,{filename:f});
const Story=page.OAStory;

// 1. One set of totals: the file, the records as every page joins them, and the Evidence Vault's front page.
const records=Story.merge(data('events'),data('expansion'),data('good'),data('current-patches')),sources=records.flatMap(e=>e.sources||[]);
const stats=data('archive-stats');
assert.deepEqual(stats,{records:records.length,published:records.filter(e=>e.status==='published').length,citations:sources.length,archived_citations:sources.filter(s=>s.archived_url).length,primary_citations:sources.filter(s=>s.tier===1).length},'data/archive-stats.json is out of date: run python3 scripts/build_pages.py');
const front=/<!-- counts:start -->(.*?)<!-- counts:end -->/s.exec(read('index.html'))[1],shown=[...front.matchAll(/<b>([\d,]+)<\/b>/g)].map(m=>+m[1].replace(/,/g,''));
assert.deepEqual(shown,[stats.records,stats.citations,stats.primary_citations,stats.published,stats.records-stats.published],'the Evidence Vault front page shows other totals: run python3 scripts/build_pages.py');

// 2. The research agenda knows what the archive already holds.
const byId=new Map(records.map(e=>[e.id,e])),queue=data('research-queue');
const SMALL=new Set('and the for its with under into from over case state response history rights human act women war crisis violence'.split(' '));
const words=t=>new Set(t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().split(/[^a-z0-9]+/).filter(w=>w.length>2&&!SMALL.has(w)));
for(const q of queue){
  const linked=[...(q.records||[]),...(q.related||[])];
  for(const id of linked)assert.ok(byId.has(id),`research agenda, "${q.title}": there is no record called ${id}`);
  assert.equal(q.status,q.records?.length?'in-archive':'candidate',`research agenda, "${q.title}": status and records disagree`);
  if(q.records)continue;
  // Two shared words with a record's title usually mean the subject has arrived. Name the record under "records" (it covers the
  // subject), "related" (it covers part of it) or "not_the_same" (a different subject).
  const mine=words(q.title);
  for(const e of records){const both=[...words(e.title)].filter(w=>mine.has(w));
    assert.ok(both.length<2||linked.includes(e.id)||(q.not_the_same||[]).includes(e.id),`research agenda, "${q.title}" looks like the record "${e.title}" (${e.id}). Link it in data/research-queue.json`);}
}
console.log(`Passed archive totals (${stats.records} records, ${stats.citations} citations) and research agenda (${queue.filter(q=>q.records).length} of ${queue.length} subjects in the archive).`);
