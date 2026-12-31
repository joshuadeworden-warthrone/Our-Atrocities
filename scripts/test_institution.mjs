import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const base=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>fs.readFileSync(path.join(base,p),'utf8');
const data=p=>JSON.parse(read('data/'+p+'.json'));
const sandbox=vm.createContext({});
vm.runInContext(read('assets/js/type-icons.js'),sandbox);
vm.runInContext(read('assets/js/atlas-ux.js'),sandbox);
const {cluster,geographicLabels,markerGate,bindMarker,clusterSummary,markerIcon}=sandbox.OAAtlas;
let clock=0;const gate=markerGate(()=>clock);
gate.mark({clientX:50,clientY:100});
assert.equal(gate.blocks({clientX:54,clientY:101}),true,'marker wins over geographic hit');
assert.equal(gate.blocks({clientX:150,clientY:100}),false,'unrelated geography remains clickable');
clock=700;assert.equal(gate.blocks({clientX:50,clientY:100}),false,'marker guard expires');
gate.mark({clientX:5,clientY:5});gate.clear();assert.equal(gate.blocks(),false,'new background gesture clears guard');
const listeners={};bindMarker({addEventListener:(name,fn)=>listeners[name]=fn});
for(const name of ['pointerdown','pointerup','mousedown','mouseup','touchstart','touchend','click']){
 let stopped=false;listeners[name]({clientX:22,clientY:55,stopPropagation(){stopped=true;}});assert.ok(stopped,name+' must not propagate beneath a marker');
}

const record=(id,lat,lng)=>({id,location:{lat,lng}});
const items=[record('a',0,179.6),record('b',0,-179.6),record('c',30,20)];
let result=cluster(items,2,'');
assert.equal(result.clusters.length,1,'dateline cluster');
assert.equal(result.clusters[0].members.length,2);
assert.equal(result.singles.length,1);
assert.equal(cluster(items,.13,'').singles.length,3,'zoom reveal');
assert.equal(cluster(items,2,'a').singles.length,3,'selected marker separated');
// Administrative boundaries are hard constraints even for immediately adjacent points.
const regional=(id,lat,lng,country,state)=>({id,location:{lat,lng,country},_state:state});
const boundary=[regional('a',40,-74,'United States','New York'),regional('b',40,-74.01,'United States','New Jersey'),regional('c',40,-74.02,'United States','New York')];
let bounded=cluster(boundary,4,'','compact');
assert.equal(bounded.clusters.length,1);assert.equal(bounded.clusters[0].members.length,2);assert.equal(bounded.singles[0].id,'b');
assert.equal(cluster([regional('a',45,0,'Example A',''),regional('b',45,0.001,'Example B','')],4,'','compact').clusters.length,0,'country boundaries');
assert.equal(cluster([regional('a',40,-74,'United States',''),regional('b',40,-74.01,'United States','')],4,'','compact').clusters.length,0,'unassigned states conservatively remain separate');
const chain=Array.from({length:8},(_,i)=>regional('chain'+i,0,i*.8,'Example',''));
for(const group of cluster(chain,4,'','compact').clusters){let lons=group.members.map(x=>x.location.lng);assert.ok(Math.max(...lons)-Math.min(...lons)<=2,'complete-link diameter limit');}
const dense=Array.from({length:24},(_,i)=>regional('dense'+i,40,-74+i*.005,'United States','New York'));
const capped=cluster(dense,4,'','compact');
assert.equal(capped.singles.length+capped.clusters.reduce((n,g)=>n+g.members.length,0),24);
assert.ok(capped.clusters.every(g=>g.members.length<=10),'local cluster cap');
const site=Array.from({length:18},(_,i)=>regional('site'+i,40,-74,'United States','New York'));
let colocated=cluster(site.concat(regional('neighbor',40,-74.05,'United States','New York')),4,'','compact');
assert.equal(colocated.clusters.length,1);assert.equal(colocated.clusters[0].members.length,18);assert.ok(colocated.clusters[0].colocated);assert.equal(colocated.singles[0].id,'neighbor');
assert.equal(clusterSummary(site).title,'New York');
console.log('Passed state and country borders, distance diameter, record cap and co-located exceptions.');
assert.equal(geographicLabels([{properties:{name:'Test'},geometry:{type:'Polygon',coordinates:[[[0,0],[2,0],[2,2],[0,2],[0,0]]]}}])[0].lat,1);
const events=data('events'),goodRaw=data('good'),good=Array.isArray(goodRaw)?goodRaw:goodRaw.events,extra=data('expansion'),all=[...events,...good,...extra];
assert.equal(new Set(all.map(e=>e.id)).size,all.length,'unique record identifiers');
for(const e of extra){
 assert.equal(e.status,'review');
 assert.ok(e.review_notes?.length && e.sources?.length && e.location && e.date);
 assert.ok(fs.existsSync(path.join(base,'events',e.id+'.html')));
 assert.ok(e.sources.every(s=>s.url.startsWith('https://')));
}
const valid=all.filter(e=>Number.isFinite(e.location?.lat)&&Number.isFinite(e.location?.lng));
const groups=cluster(valid,2,'');
assert.equal(groups.singles.length+groups.clusters.reduce((n,g)=>n+g.members.length,0),valid.length);
assert.ok(data('collections').length>=10);
assert.ok(data('research-queue').length>=20);
console.log('Passed spatial clustering, zoom and selection, geographic labels, unique records, draft provenance and catalog coverage.');
console.log(all.length+' events, '+extra.length+' research drafts; '+data('collections').length+' collections.');

const portraits=data('portraits'),people=data('people').people,leaders=data('leaders').leaders,biographies=data('biographies').people;
for(const [id,p] of Object.entries(portraits)){
 assert.ok(people.some(x=>x.id===id)||biographies.some(x=>x.id===id)||leaders.some(x=>x.id===id)||data('events').some(e=>(e.exposed_by||[]).some(x=>x.id===id)),'portrait refers to a real profile');
 const local=p.src.startsWith('assets/');
 assert.ok((p.src.startsWith('https://')||(local&&fs.existsSync(path.join(base,p.src))))&&p.link.startsWith('https://')&&p.alt&&p.credit&&p.license,'portrait provenance');
}
for(const l of leaders){ // each line sits under one heading only, and every tag points at a line that exists
 const lists={g:l.good,b:l.bad,f:l.faults||[],d:l.disputed||[]},texts=Object.values(lists).flat().map(x=>x.text);
 assert.equal(new Set(texts).size,texts.length,l.id+' repeats a line');
 for(const refs of Object.values(data('people-tags').assign[l.id]||{}))for(const r of refs)assert.ok(r.startsWith('src:')||lists[r[0]]?.[+r.slice(1)],l.id+' tag '+r);
}
for(const name of ['now.html','progress.html','index.html','atlas.html','library.html','people/index.html','power.html','collections.html'])assert.ok(fs.existsSync(path.join(base,name)));
console.log('Passed marker hit priority, suppression expiry, pointer propagation and portrait rights metadata checks.');

const summary=clusterSummary([{location:{country:'Canada'},status:'published'},{location:{country:'United States'},status:'review'}]);
assert.equal(summary.title,'Canada & United States');assert.equal(summary.published,1);
// Every type of event has its own drawn icon, no two alike, and anything unproven shows the question mark.
const typeIcons=sandbox.OATypeIcons,typeList=[...read('assets/js/story.js').split('var TYPES = [')[1].split('];')[0].matchAll(/\['([\w-]+)'/g)].map(m=>m[1]);
assert.ok(typeList.length>20);
for(const t of typeList){assert.ok(typeIcons.has(t),'an icon for '+t);assert.ok(typeIcons.parts(t).flat().every(d=>/^[MLCZ\d.\s-]+$/.test(d)),t+' uses only the commands the 3D icons can read');}
assert.equal(new Set(typeList.map(t=>typeIcons.svg(t))).size,typeList.length,'no two types share an icon');
assert.equal(markerIcon({type:{primary:'war'},evidence_strength:'disproven'}),typeIcons.svg('claim'));
assert.notEqual(markerIcon({type:{primary:'rights-law'}}),markerIcon({type:{primary:'repression'}}));
const fakeDoc={readyState:'complete',getElementById:()=>null};
const synthetic=[{id:'alpha',title:'Civic education archive',location:{country:'Canada',name:'Ottawa',lat:45,lng:-75},date:{start:'1964',display:'1964'},type:{primary:'rights-law'},status:'published',sources:[{publisher:'Example Archive'}]},
{id:'beta',title:'Civic education library',location:{country:'France',name:'Paris',lat:49,lng:2},date:{start:'1964',display:'1964'},type:{primary:'rights-law'},status:'review'}];
const scopeVM=vm.createContext({window:{},document:fakeDoc,fetch:async p=>({ok:true,json:async()=>p.includes('theia-index')?{events:synthetic,people:[],states:[],aliases:{}}:[]})});
vm.runInContext(read('assets/js/theia.js'),scopeVM);
const theia=scopeVM.window.Theia;
assert.deepEqual(Array.from(await theia.searchScoped('Civic education',['beta'])),['beta']);
assert.deepEqual(Array.from(await theia.searchScoped('verified only',['alpha','beta'])),['alpha']);
assert.deepEqual(Array.from(await theia.searchScoped('Europe',['alpha','beta'])),['beta']);
assert.deepEqual(Array.from(await theia.searchScoped('Example Archive',['alpha','beta'])),['alpha']);
assert.ok(theia.matchText('education','Civic education archive'));
console.log('Passed cluster inspector metadata, category symbols and scoped Theia query, geography, status and source matching.');

// Research roadmap primitives use synthetic fixtures, never invented historical data.
const fixture={type:'FeatureCollection',features:[{type:'Feature',properties:{name:'Test'},geometry:{type:'Polygon',coordinates:[[[0,0],[2,0],[2,2],[0,2],[0,0]]]}}]};
assert.equal(sandbox.OAAtlas.parseHistorical(fixture).length,1);
assert.throws(()=>sandbox.OAAtlas.parseHistorical({type:'FeatureCollection',features:[{geometry:{type:'Point',coordinates:[1,2]}}]}));
assert.throws(()=>sandbox.OAAtlas.parseHistorical({type:'FeatureCollection',features:[{geometry:{type:'Polygon',coordinates:[[[0,0],[181,0],[1,1],[0,0]]]}}]}));
const kv=new Map();const researchContext=vm.createContext({localStorage:{getItem:k=>kv.get(k)||null,setItem:(k,v)=>kv.set(k,v)}});
vm.runInContext(read('assets/js/research-tools.js'),researchContext);
const R=researchContext.OAResearch;
assert.equal(R.precision({location:{precision:'exact'}}).exact,true);
assert.equal(R.precision({location:{precision:'representative'}}).exact,false);
assert.ok(all.every(e=>typeof R.describeRecord(e)==='string'&&R.describeRecord(e).trim().length>15&&!/[\r\n]/.test(R.describeRecord(e))&&R.describeRecord(e).endsWith('.')),'every record has a single-sentence catalogue scope');
assert.match(R.describeRecord({evidence_strength:'unproven',type:{primary:'war-crime'}}),/unproven historical claim/);
assert.match(R.describeRecord({evidence_strength:'disproven',type:{primary:'war-crime'}}),/not supported/);
assert.match(R.describeRecord({evidence_strength:'contested',type:{primary:'war-crime'}}),/disputed/);
assert.match(R.describeRecord({id:'civil-rights-act-1964',evidence_strength:'established',type:{primary:'rights-law'}}),/discrimination/);
const lines=all.map(e=>R.summaryLine(e));
assert.ok(lines.every(t=>t.length>15&&t.length<=230&&!/^(Examines|Reviews an|Explains why)/.test(t)&&!/\[s\d/.test(t)),'every card says what happened, in the words of its record');
assert.equal(new Set(lines).size,lines.length,'no two cards read the same');
console.log('Passed short record scopes and claim qualifications.');
assert.equal(R.toggle('collection','test'),true);assert.equal(R.saved('collection','test'),true);
assert.equal(R.toggle('collection','test'),false);
assert.equal(R.setNote('record:test','Research note'),true);assert.equal(R.notes()['record:test'],'Research note');
assert.equal(R.sourceURL('a b','s1'),'source.html?record=a%20b&source=s1');
assert.equal(R.safeURL('javascript:alert(1)'),'');
const example={id:'test',title:'Example source',publisher:'Archive',url:'https://example.com',date:'1940',kind:'source'};
assert.match(R.cite([example],'bibtex'),/@misc/);assert.match(R.cite([example],'ris'),/TY  - ELEC/);assert.match(R.cite([example],'plain'),/Example source/);
assert.ok(data('collections').every(c=>data('collection-guides')[c.id]?.questions?.length>=3));
// A theme may name records one by one. A name that is not a record would go unseen.
const known=new Set(['events','expansion','good'].flatMap(f=>{const d=data(f);return (Array.isArray(d)?d:d.events).map(e=>e.id);}));
for(const c of data('collections'))for(const id of [...(c.records||[]),...(c.except||[])])assert.ok(known.has(id),`theme ${c.id} names ${id}, which is not a record`);
assert.ok(data('glossary').every(t=>t.term&&t.definition&&t.definition_es&&t.source));
console.log('Passed historical overlay validation, geographic precision, citation formats, local workspace and exhibition guide coverage.');

// Screen-space separation never edits the supplied map coordinates.
const overlapPoints=[{id:'cluster',x:200,y:200,r:22,priority:2},{id:'node',x:200,y:200,r:16,priority:1},{id:'other',x:205,y:200,r:16,priority:1}];
const offsets=sandbox.OAAtlas.separateMarkers(overlapPoints,{left:0,top:0,right:500,bottom:500});
assert.equal(offsets.get('cluster').dx,0);
assert.ok(Math.hypot(offsets.get('node').dx,offsets.get('node').dy)>=42,'overlapping marker separated');
assert.ok(Math.hypot(offsets.get('other').dx,offsets.get('other').dy)<=100);
assert.equal(overlapPoints[1].x,200);
const dated={type:'FeatureCollection',features:[
 {...fixture.features[0],properties:{startdate:'1900-01-01',enddate:'1949-12-31'}},
 {...fixture.features[0],properties:{startdate:'1950-01-01',enddate:'2000-12-31'}}
]};
assert.equal(sandbox.OAAtlas.selectHistoricalDate(dated,'1940-01-01').features.length,1);
assert.equal(sandbox.OAAtlas.selectHistoricalDate(dated,'1950-01-01').features[0].properties.startdate,'1950-01-01');
assert.throws(()=>sandbox.OAAtlas.selectHistoricalDate(dated,'1950'));
assert.throws(()=>sandbox.OAAtlas.selectHistoricalDate(dated,'1850-01-01'));
assert.ok(all.filter(R.hasSpecificDescription).length>=100,'expanded individually written catalogue scopes');
assert.ok(Object.keys(data('media').events).length>=106,'expanded real source media catalogue');
console.log('Passed collision separation, date-filtered historical geometry, expanded record descriptions and image catalogue.');
assert.match(read('events/agent-orange.html'),/events\/vietnam-war\.html"><span style="[^"]+" aria-hidden="true"><svg class="oa-type-icon"/,'links between record pages show the drawn icons');
console.log('Passed drawn icons on the record pages.');
