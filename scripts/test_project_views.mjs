// The argument, the evidence table, the timeline and the map of a research project (assets/js/project-views.js).
// Run: python3 -m http.server 8765 (repo root), then node scripts/test_project_views.mjs. OA_SHOTS=folder saves pictures.
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.OA_BASE||'http://127.0.0.1:8765/',shots=process.env.OA_SHOTS;if(shots)mkdirSync(shots,{recursive:true});
const PHONE={viewport:{width:390,height:844},isMobile:true,hasTouch:true},T=Date.now()-1e6;
const P={p1abc:{name:'Medicine',about:'',items:['record:my-lai-massacre','record:holocaust','record:hiroshima-nagasaki'],at:T}};
const PART={questions:[{id:'q111',text:'Who knew?',at:T}],conclusions:[{id:'z111',text:'They knew and went on.',claims:['c111'],at:T},{id:'z222',text:'Nobody was told.',at:T}],claims:[{id:'c111',text:'They knew.',at:T},{id:'c222',text:'Someone paid.',at:T}],hypotheses:[{id:'h111',text:'Nobody asked',state:'open',at:T}],
 evidence:[{id:'e111',words:'We <u>knew</u>.',title:'A letter',date:'July 4, 1972',link:'https://example.org/letter',at:T},{id:'e222',words:'Nobody told us.',title:'A trial',at:T},{id:'e333',words:'As the letter says, they knew.',title:'A newspaper',date:'about 1985',at:T}],things:[{id:'t111',kind:'location',text:'A small clinic',at:T},{id:'t222',kind:'event',text:'The hearing',at:T}],
 connections:[{id:'k111',from:'e111',to:'c111',kind:'supports',at:T},{id:'k222',from:'e222',to:'c111',kind:'related',at:T},{id:'k333',from:'e333',to:'e111',kind:'derived',at:T}]};
const browser=await chromium.launch({args:['--no-sandbox']});
const run=async(name,opts,seed,fn)=>{
 const c=await browser.newContext({viewport:{width:1440,height:1000},...opts});c.setDefaultTimeout(15000);
 await c.addInitScript(s=>{if(location.protocol!=='about:'&&!localStorage['oa-seeded']){localStorage['oa-seeded']=1;for(const k in s)localStorage[k]=JSON.stringify(s[k]);}},{'oa-projects':P,'oa-board-view':'argument',...seed});
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 try{await fn(p);assert.deepEqual(errors,[]);console.log('Passed '+name);}catch(e){e.message=name+': '+e.message;throw e;}finally{await c.close();}
};
const open=async(p,wait='#pv')=>{await p.goto('about:blank');await p.goto(base+'workspace.html#project/p1abc/board');await p.waitForSelector(wait);};
const full=async p=>{await p.goto(base+'workspace.html');await p.waitForFunction(()=>window.OAProjects);await p.evaluate(async x=>{await OAProjects.ready;OAProjects.change('p1abc',y=>Object.assign(y,x));return OAProjects.saved();},PART);await open(p);};
const get=p=>p.evaluate(()=>OAProjects.saved().then(()=>OAProjects.get('p1abc')));
const way=(p,w)=>p.click(`[data-pb-way=${w}]`),wide=p=>p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),shot=async(p,n)=>{if(shots)await p.locator('.pr').screenshot({path:`${shots}/${n}.png`});};
const jobs=[
 ...[['computer',{}],['phone',PHONE]].map(([n,o])=>['each conclusion is followed back to a passage and its source, on a '+n,o,{},async p=>{
  await full(p);const t=await p.innerText('#pv');assert.match(t,/Who knew\?[\s\S]*They knew and went on\.[\s\S]*They knew\.[\s\S]*Supports it: “We <u>knew<\/u>\.”[\s\S]*A letter, July 4, 1972 · Open the source/);assert.equal(await p.getAttribute('.pv-end .pv-claim a','href'),'https://example.org/letter');
  assert.match(t,/Potentially related: “Nobody told us\.” Not established/);assert.match(t,/Nobody was told\.\s+This conclusion rests on no claim yet\./);assert.match(t,/Claims that no conclusion rests on\s+Someone paid\.\s+No evidence is tied/);assert.match(t,/Evidence that bears on no claim yet\s+“As the letter says/);assert(await wide(p)<=0);await shot(p,'argument-'+n);
  await p.click('.pv-end .pv-claim li [data-pb=go]');if(n==='phone'){await p.waitForSelector('#pb-list');assert.equal(await p.getAttribute('[data-card=e111] .pb-name','aria-expanded'),'true');}else{await p.waitForSelector('#pc-stage');await p.waitForFunction(()=>document.querySelector('[data-at=e111][aria-pressed=true]'));}
 }]),
 ['the evidence table changes the same connections as every other view',{},{},async p=>{
  await full(p);await way(p,'table');assert.equal(await p.locator('.pv-table tbody tr').count(),3);assert.equal(await p.locator('.pv-table thead th').count(),4);assert.match(await p.textContent('.pv-table tbody tr:nth-child(3)'),/not a second witness/);assert.match(await p.textContent('.pv-table tfoot td'),/1 for, 0 against/,'what is not established is not counted');
  assert.match(await p.textContent('td[data-kind=related] .pr-unsure'),/Not established/);await p.selectOption('[data-pv-cell="e222:c111"]','contradicts');let x=await get(p);assert.deepEqual(x.connections.map(y=>[y.id,y.kind]),[['k111','supports'],['k222','contradicts'],['k333','derived']]);assert.match(await p.textContent('.pv-table tfoot td'),/1 for, 1 against/);assert.equal(await p.evaluate(()=>document.activeElement.dataset.pvCell),'e222:c111');
  await p.selectOption('[data-pv-cell="e333:h111"]','qualifies');await p.selectOption('[data-pv-cell="e111:c111"]','');x=await get(p);assert.deepEqual(x.connections.map(y=>y.from+y.to),['e222c111','e333e111','e333h111']);await shot(p,'table');
  await way(p,'outline');assert.match(await p.textContent('[data-card=h111]'),/Is limited by As the letter says/);await way(p,'canvas');await p.waitForSelector('[data-tie=k222]');assert.match(await p.textContent('[data-tie=k222]'),/Contradicts/);await way(p,'argument');assert.match(await p.innerText('#pv'),/Contradicts it: “Nobody told us/);
  await p.click('.pr-side [data-pr=undo]');await p.waitForFunction(()=>/Undone/.test(document.querySelector('#desk-status').textContent));assert.equal((await get(p)).connections.length,4);
 }],
 ['the timeline puts things in order, says long gaps, and takes a missing date',{},{},async p=>{
  await full(p);await way(p,'timeline');const years=()=>p.$$eval('ol.pv-time .pv-year',x=>x.map(y=>+y.textContent)),y=await years();assert.deepEqual(y,[...y].sort((a,b)=>a-b));assert.deepEqual(y.slice(-3),[1968,1972,1985]);assert.match(await p.textContent('ol.pv-time'),/When it was written or said: July 4, 1972/);assert.match(await p.textContent('ol.pv-time'),/13 years with nothing in this project/);
  assert.match(await p.textContent('.is-left'),/The hearing/);assert.equal(await p.locator('.is-left li').count(),2);await p.fill('[data-pr-f="things:t222:date"]','March 1973');await p.press('[data-pr-f="things:t222:date"]','Tab');assert.equal((await get(p)).things[1].date,'March 1973');assert.deepEqual((await years()).slice(-3),[1972,1973,1985]);assert.equal(await p.evaluate(()=>document.activeElement.dataset.id),'t222');
  await p.fill('[data-pr-f="evidence:e222:date"]','that summer');await p.press('[data-pr-f="evidence:e222:date"]','Tab');assert.equal(await p.locator('.is-left li').count(),1,'a date with no year is kept and not guessed');await shot(p,'timeline');
 }],
 ['the map shows where the records are, and leads to the Atlas',{},{},async p=>{
  await full(p);await way(p,'map');await p.waitForSelector('#pv-map svg');const n=await p.locator('.pv-places li:not(.pv-land)').count();assert.equal(n,3);assert.equal((await p.$$eval('#pv-map text',x=>x.map(y=>y.textContent).join(', '))).split(', ').length,3);assert.deepEqual(await p.$$eval('.pv-places a',x=>x.map(y=>y.getAttribute('href')).sort()),['atlas.html#event=hiroshima-nagasaki','atlas.html#event=holocaust','atlas.html#event=my-lai-massacre']);assert.match(await p.textContent('.is-left'),/A small clinic/);
  const b=await p.$$eval('#pv-map g rect',x=>{const m=document.querySelector('#pv-map').getBoundingClientRect();return x.every(y=>{const r=y.getBoundingClientRect();return r.left>=m.left&&r.right<=m.right&&r.top>=m.top&&r.bottom<=m.bottom;});});assert(b,'every mark is on the map');await shot(p,'map');
  await p.route('**/countries-110m.json',r=>r.abort());await open(p);await p.waitForFunction(()=>!document.querySelector('#pv-map'));assert.equal(await p.locator('.pv-places li:not(.pv-land)').count(),3,'the list is there without the map');
 }],
 ['an empty project says what each view needs, and a view that could not be fetched leaves the outline',{},{'oa-projects':{p1abc:{name:'Empty',about:'',items:[],at:T}},'oa-board-view':'outline'},async p=>{
  const got=[];p.on('request',r=>got.push(r.url()));await open(p,'#pb-list');assert(!got.some(u=>/project-views|110m/.test(u)));await p.route('**/project-views.js*',r=>r.abort());await way(p,'table');await p.waitForFunction(()=>/could not be loaded/.test(document.querySelector('#desk-status').textContent));await p.waitForSelector('#pb-list');await p.unroute('**/project-views.js*');
  for(const [w,t] of [['argument',/no question yet/],['table',/at least one of each/],['timeline',/has a date yet/],['map',/has a place yet/]]){await way(p,w);await p.waitForSelector('#pv');assert.match(await p.textContent('#pv'),t);}
 }],
 ['Spanish, every width, and names for every control',{},{'oa-research-language':'es'},async p=>{
  await full(p);for(const v of ['argument','table','timeline','map']){await way(p,v);const t=await p.innerText('.pr-main');assert(!/\b(Claims?|Supports?|Evidence|Timeline|Map|Argument|years?|Date|Open|See|for|against|Place)\b/.test(t),t.slice(0,900));assert.deepEqual(await p.$$eval('#pv :is(input,select,button)',e=>e.filter(y=>!y.labels?.length&&!y.getAttribute('aria-label')&&!y.textContent.trim()).map(y=>y.outerHTML)),[]);for(const w of [320,768,1001,1440]){await p.setViewportSize({width:w,height:800});assert(await wide(p)<=0,v+' at '+w);}}
 }]];
const only=process.argv[2];
try{const r=await Promise.allSettled(jobs.filter(j=>!only||j[0].includes(only)).map(j=>run(...j))),bad=r.filter(x=>x.status==='rejected');bad.forEach(x=>console.error('FAILED '+x.reason.message+'\n'+(x.reason.stack.match(/test_project_views\.mjs:\d+:\d+/g)||[]).slice(0,2)));if(bad.length)process.exitCode=1;}finally{await browser.close();}
