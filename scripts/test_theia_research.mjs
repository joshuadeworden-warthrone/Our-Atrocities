// Theia as a researcher: exact searches, dates, other names, cited answers, sources, and the rest of the site.
// Run: node scripts/test_theia_research.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const base=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),read=p=>fs.readFileSync(path.resolve(base,p),'utf8'),json=p=>JSON.parse(read(p));
const asked=[],sandbox={console,URLSearchParams,setTimeout,clearTimeout,document:{readyState:'complete',getElementById:()=>null,addEventListener(){}},fetch:async u=>{asked.push(u);return {ok:true,json:async()=>json(u)};}};
sandbox.window=sandbox;vm.createContext(sandbox);
// 1. Private work stays private: the search has no way to read what a visitor saved, and asks only for the site's own files.
for(const f of ['theia.js','theia-research.js']){
 const code=read('assets/js/'+f).replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm,'');
 for(const store of ['localStorage','sessionStorage','indexedDB','document.cookie'])assert.ok(!code.includes(store),`${f} does not touch ${store}`);
 vm.runInContext(read('assets/js/'+f),sandbox);
}
const {Theia}=sandbox,index=json('data/theia-index.json'),events=new Map();for(const e of index.events.concat(json('data/expansion.json')))if(!events.has(e.id))events.set(e.id,e);
const ask=q=>Theia.research(q),ids=async q=>Array.from((await ask(q)).ids),text=e=>JSON.stringify(e).toLowerCase(),plain=s=>s.replace(/\s*\[s\d+\]/g,'').replace(/\s+/g,' ').trim();
// 2. Exact searches keep their word.
let got=await ids('"bad blood"');assert.ok(got.length);for(const id of got)assert.ok(text(events.get(id)).includes('bad blood'),id);
got=await ids('Tulsa OR Rosewood');for(const id of ['tulsa-race-massacre','rosewood-massacre'])assert.ok(got.includes(id));
const war=await ids('massacre'),noWar=await ids('massacre NOT war');assert.ok(noWar.length&&noWar.length<war.length);
for(const id of noWar)assert.ok(!/\bwars?\b/i.test(plain([events.get(id).title,...Object.values(events.get(id).sections||{}).filter(x=>typeof x==='string')].join(' '))),`${id} does not mention war`);
got=await ids('source:"National Archives" slavery');assert.ok(got.length);for(const id of got)assert.ok(events.get(id).sources.some(s=>/national.*archives|archives.*national/i.test(s.title+' '+s.publisher+' '+s.url)),id);
assert.deepEqual(await ids('"My Lai" AND zebra'),[]);
let a=await ask('massacre NOT war');for(const s of a.sources)assert.ok(!/\bwars?\b/i.test(s.title),s.title);for(const s of a.sections)assert.ok(!/\bwars?\b/i.test(s.name),s.name);
a=await ask('Tulsa OR Rosewood');assert.ok(a.sources.some(s=>/tulsa/i.test(s.title))&&a.sources.some(s=>/rosewood/i.test(s.title)));
// 3. Ranges of years, however they are written.
for(const q of ['genocide 1900..1950','genocide 1900-1950','genocide from 1900 to 1950']){got=await ids(q);assert.ok(got.includes('armenian-genocide'),q);for(const id of got){const d=events.get(id).date,s=parseInt(d.start),e=parseInt(d.end||d.start);assert.ok(s<=1950&&e>=1900,`${q}: ${id}`);}}
// 4. Every other name in data/theia-names.json leads to its record, and other scripts and languages do too.
for(const [q,id] of [['Medz Yeghern','armenian-genocide'],['Shoah','holocaust'],['南京大屠杀','nanjing-massacre'],['Rape of Nanking','nanjing-massacre']])assert.equal((await ids(q))[0],id,q);
const given=json('data/theia-names.json');for(const id of Object.keys(given.records||{}))assert.ok(events.has(id),`theia-names.json: no record "${id}"`);
assert.ok(!(await ask('Galileo')).corrected,'a name another part of the site uses is not taken for a mistake');
// 5. Answers are the archive's own sentences, and each mark of a source is really in the record.
let quoted=0;
for(const q of ['why did the tuskegee study end','who exposed the my lai massacre','why did the CIA overthrow Mossadegh','was the holodomor a genocide','who paid reparations to japanese americans','when did the armenian genocide start']){
 const r=await ask(q);assert.ok(r.question.kind,q);
 for(const x of r.question.quotes){quoted++;const e=events.get(x.record.id),said=x.parts.map(p=>p.text).join('').trim();assert.ok(plain(Object.values(e.sections).map(v=>typeof v==='string'?v:JSON.stringify(v)).join(' ')).replace(/\\"/g,'"').includes(plain(said).slice(0,60)),`${q}: "${said}" is in ${e.id}`);for(const c of x.cites)assert.ok(e.sources.some(s=>s.id===c.id),`${e.id} has source ${c.id}`);}
}
assert.ok(quoted>=2,'questions are answered with sentences');
// A record that is about the question but holds no one sentence for it is quoted from its start, and says so.
for(const [q,id] of [['how did the holodomor start','holodomor'],['what caused the rwandan genocide','rwanda-genocide-tutsi'],['why did the CIA overthrow Mossadegh','operation-ajax-iran-1953']]){const r=await ask(q);assert.equal(r.question.short,'near',q);assert.equal(r.question.near.record.id,id);assert.ok(plain(events.get(id).sections.what_happened).startsWith(plain(r.question.near.told[0].text).slice(0,60)));}
a=await ask('who exposed the tuskegee study');assert.equal(a.fact.kind,'exposed');assert.ok(a.fact.told.length);
a=await ask('did the CIA kill JFK');assert.equal(a.fact.strength,events.get(a.fact.id).evidence_strength,'a claim comes with its rating, not a yes or no');
// 6. When the records do not answer, Theia says so and quotes nothing.
for(const q of ['who killed Olof Palme','why did the dinosaurs die','who invented the telephone']){const r=await ask(q);assert.ok(r.question.short,q);assert.equal(r.question.quotes.length,0,q);assert.equal(r.fact,null,q);}
assert.equal((await ask('Tuskegee')).question.kind,'','a plain word is not a question');
// 7. Sources are found one by one, each with the records that cite it; matches explain themselves; related records are real.
a=await ask('Tuskegee');assert.ok(a.sources.length>5);
for(const s of a.sources)for(const b of s.by)assert.ok(fs.existsSync(path.resolve(base,b.url)),b.url);
assert.deepEqual(Array.from(a.why('tuskegee-syphilis-study'),w=>w.in),['title']);assert.ok(a.related.list.every(r=>events.has(r.id)&&!a.ids.slice(0,8).includes(r.id)));
// 8. The rest of the site: every page and every place on a page exists, and nothing private is listed.
const pages=json('data/theia-pages.json'),html=new Map();
for(const p of pages){
 const [file,hash]=p.url.split('#'),at=file.split('?')[0];
 if(!html.has(at)){assert.ok(fs.existsSync(path.resolve(base,at)),`${p.name}: ${at}`);html.set(at,read(at));}
 if(hash&&/^t\d+$/.test(hash))assert.ok(html.get(at).includes(`id="${hash}"`),`${p.url} is on its page`);
}
for(const kind of ['history','turn','web','topic','glossary','theme','lesson','page'])assert.ok(pages.some(p=>p.in===kind),kind);
assert.ok(!pages.some(p=>/altar|journal|saved|backup/i.test(p.url)),'no private page is searched');
assert.equal((await ask('oklahoma city bombing')).named.name,'The Oklahoma City bombing');
assert.ok((await ask('Galileo')).sections.length);
assert.ok(asked.every(u=>/^(?:\.\/)?data\/[\w-]+\.json$/.test(u)),'only the site\'s own data files are read: '+[...new Set(asked)]);
console.log(`Theia research passed: ${pages.length} pages, ${quoted} quoted sentences.`);
