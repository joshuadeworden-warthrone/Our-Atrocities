// Theia inside a research project (assets/js/project-theia.js).
// Run: python3 -m http.server 8765 (repo root), then node scripts/test_project_theia.mjs. OA_SHOTS=folder saves pictures.
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.OA_BASE||'http://127.0.0.1:8765/',shots=process.env.OA_SHOTS;if(shots)mkdirSync(shots,{recursive:true});
const PHONE={viewport:{width:390,height:844},isMobile:true,hasTouch:true},T=Date.now()-1e6,YES={'oa-theia-projects':['p1abc']};
const P={p1abc:{name:'My Lai',about:'',items:['record:my-lai-massacre','record:holocaust','record:roma-sinti-genocide'],at:T}};
const PART={questions:[{id:'q111',text:'Who tried to stop the My Lai massacre?',at:T}],scope:'Only 1968, and war crimes',conclusions:[{id:'z111',text:'One crew stepped in.',claims:['c111'],at:T},{id:'z222',text:'Nobody was told.',at:T}],claims:[{id:'c111',text:'A helicopter crew landed.',at:T},{id:'c222',text:'Someone paid.',at:T}],hypotheses:[{id:'h111',text:'Nobody tried',state:'open',at:T},{id:'h222',text:'Atomic bombs fell on Hiroshima',state:'supported',at:T}],
 evidence:[{id:'e111',words:'We <u>landed</u>.',title:'A letter',link:'https://example.org/letter',at:T},{id:'e222',words:'No crew landed.',title:'A trial',at:T},{id:'e333',words:'Words from nowhere.',at:T}],journal:[{id:'j111',text:'SECRET DIARY',at:T}],
 connections:[{id:'k111',from:'e111',to:'c111',kind:'supports',at:T},{id:'k222',from:'e222',to:'c111',kind:'contradicts',at:T},{id:'k333',from:'e333',to:'c222',kind:'verify',at:T},{id:'k444',from:'e222',to:'e111',kind:'derived',at:T}]};
const browser=await chromium.launch({args:['--no-sandbox']});
const run=async(name,opts,seed,fn)=>{
 const c=await browser.newContext({viewport:{width:1440,height:1000},...opts});c.setDefaultTimeout(15000);
 await c.addInitScript(s=>{if(location.protocol!=='about:'&&!localStorage['oa-seeded']){localStorage['oa-seeded']=1;for(const k in s)localStorage[k]=JSON.stringify(s[k]);}},{'oa-projects':P,...seed});
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 try{await fn(p);assert.deepEqual(errors,[]);console.log('Passed '+name);}catch(e){e.message=name+': '+e.message;throw e;}finally{await c.close();}
};
const open=async(p,wait='.pt-may')=>{await p.goto('about:blank');await p.goto(base+'workspace.html#project/p1abc/theia');await p.waitForSelector(wait);};
const full=async(p,part=PART)=>{await p.goto(base+'workspace.html');await p.waitForFunction(()=>window.OAProjects);await p.evaluate(async x=>{await OAProjects.ready;OAProjects.change('p1abc',y=>Object.assign(y,x));return OAProjects.saved();},part);await open(p);};
const get=p=>p.evaluate(()=>OAProjects.saved().then(()=>OAProjects.get('p1abc')));
const said=async p=>{await p.waitForFunction(()=>{const x=document.querySelector('#pt-answer');return x&&x.innerHTML&&!x.hasAttribute('aria-busy');});return p.innerText('#pt-answer');};
const job=async(p,k)=>{await p.click(`[data-pt-job=${k}]`);return said(p);},ask=async(p,q)=>{await p.fill('[data-pt-ask] [name=q]',q);await p.press('[data-pt-ask] [name=q]','Enter');return said(p);};
const wide=p=>p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),shot=async(p,n)=>{if(shots)await p.locator('.pr').screenshot({path:`${shots}/${n}.png`});};
const jobs=[
 ['she reads a project only while the reader allows it, and nothing leaves the browser',{},{},async p=>{
  const sent=[];p.on('request',r=>{if(!r.url().startsWith(base)||r.method()!=='GET')sent.push(r.url());});await full(p);sent.length=0;assert.equal(await p.locator('[data-pt-job]').count(),0);assert.match(await p.innerText('.pt-may'),/not your journal or your tasks[\s\S]*nothing is sent anywhere/);assert.equal(await p.locator('[data-pt-whole]').count(),0);await shot(p,'ask-first');
  assert.match(await ask(p,'Who exposed the My Lai massacre?'),/Looked in the whole archive[\s\S]*Hugh Thompson/);assert(await p.locator('#pt-answer .theia-fact a[href*="my-lai"]').count());
  await p.click('[data-pt=allow]');assert.equal(await p.locator('[data-pt-job]').count(),9);assert.equal(await p.evaluate(()=>document.activeElement.dataset.pt),'stop');assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage['oa-theia-projects'])),['p1abc']);for(const k of ['related','links','compare','bare','open','context','dispute','terms','outline'])assert.doesNotMatch(await job(p,k),/SECRET DIARY/);
  await open(p);assert.equal(await p.locator('[data-pt-job]').count(),9,'it is kept');await p.click('[data-pt=stop]');assert.equal(await p.locator('[data-pt-job]').count(),0);assert.equal(await p.innerText('#pt-answer'),'');assert.deepEqual(sent,[]);
  assert(!JSON.stringify(await p.evaluate(()=>OAProjects.dump())).includes('theia'),'the choice is not in a backup');
 }],
 ...[['computer',{}],['phone',PHONE]].map(([n,o])=>['related records say why, and go into the project, on a '+n,o,YES,async p=>{
  await full(p);assert.match(await job(p,'related'),/Listed as related in Holocaust|Listed as related in The Holocaust/);assert(await p.locator('#pt-answer .pt-rows>li').count()>=2);assert.match(await p.innerText('#pt-answer'),/Hiroshima[\s\S]*Found for “Atomic bombs/);assert.doesNotMatch(await p.innerText('#pt-answer'),/Found for “(Someone paid|Nobody tried)/,'one common word is not a reason');await p.waitForFunction(()=>document.querySelector('#pt-answer').getBoundingClientRect().top<innerHeight*.7);assert.equal(await p.$$eval('#pt-answer .pt-rows>li',x=>x.filter(y=>!y.querySelector('a[href]')||!y.querySelector('.pt-why')).length),0,'each has a link and a reason');assert(await wide(p)<=0);await shot(p,'related-'+n);
  const b=p.locator('[data-pt=add]').first(),id=await b.getAttribute('data-id');await b.click();assert((await get(p)).items.includes('record:'+id));assert.match(await p.innerText('#pt-answer'),/Added\. It is under Sources/);assert.match(await p.textContent('#pr-stands'),/Sources waiting\s*4/);await job(p,'related');assert.equal(await p.locator(`[data-pt=add][data-id="${id}"]`).count(),0);
 }]),
 ['connections are offered as not established, and the reader puts them on the board',{},YES,async p=>{
  await full(p);assert.match(await job(p,'links'),/Holocaust[\s\S]*and[\s\S]*The archive lists them as related[\s\S]*does not show that one event led to the other/);assert.equal(await p.locator('#pt-answer .pt-rows>li').count(),1,'My Lai shares nothing with the others');await shot(p,'links');await p.click('[data-pt=tie]');
  const x=await get(p),t=x.connections.at(-1);assert.equal(t.kind,'related');assert.match(t.note,/The archive lists them/);assert.deepEqual([t.from,t.to].map(id=>x.sources.find(s=>s.id===id).key).sort(),['record:holocaust','record:roma-sinti-genocide']);assert.match(await job(p,'links'),/They are connected on your board/);assert.equal(await p.locator('[data-pt=tie]').count(),0);
 }],
 ['gaps, open questions and disagreement come from the project and the records, each with a way to them',{},YES,async p=>{
  await full(p);let t=await job(p,'bare');assert.match(t,/Claims with no evidence\s+Someone paid\.[\s\S]*rest on no claim\s+Nobody was told\.[\s\S]*Quotations with no source\s+“Words from nowhere\.”/);assert.doesNotMatch(t,/One crew|landed/);await shot(p,'bare');
  t=await job(p,'open');assert.match(t,/Nobody tried[\s\S]*Evidence that points both ways\s+A helicopter crew landed\.[\s\S]*Words from nowhere\. may bear on Someone paid\.[\s\S]*Sources waiting to be examined/);assert.doesNotMatch(t,/has no conclusion yet/);
  t=await job(p,'dispute');assert.match(t,/In your own evidence\s+A helicopter crew landed\.[\s\S]*Was justice done\?[\s\S]*following orders/);assert(await p.locator('#pt-answer .pt-view a[href]').count()>2);assert.doesNotMatch(t,/\[s\d/);await shot(p,'dispute');
  await job(p,'bare');await p.click('#pt-answer [data-to=claims]');assert.match(await p.textContent('.pr-main h2'),/Claims/);
 }],
 ['sources are compared, and she says what she cannot know',{},YES,async p=>{
  await full(p);const t=await job(p,'compare');assert.match(t,/\d+ sources\. \d+ are marked as primary/);assert.match(t,/The same publisher/);assert.match(t,/“No crew landed\.” is derived from “We <u>landed<\/u>\.”/);assert.match(t,/one origin that nobody has recorded/);assert(!/undefined/.test(t));await shot(p,'compare');
  assert.match(await job(p,'context'),/My Lai[\s\S]*U\.S\. soldiers entered[\s\S]*only the records that this archive holds/);assert(await p.locator('#pt-answer .pt-rows a[href]').count()>2);await shot(p,'context');
  assert.match(await job(p,'terms'),/^Explain the terms\s+War crimes/);assert.equal(await p.locator('#pt-answer>.pt-rows>li').count(),1);
 }],
 ['the outline is the reader’s own words in order, and goes to the journal',{},YES,async p=>{
  await full(p);const t=await job(p,'outline');assert.match(t,/QUESTION\s+Who tried[\s\S]*CONCLUSIONS\s+- One crew stepped in\.\s+- A helicopter crew landed\.\s+- Supports it: “We <u>landed<\/u>\.” \(A letter\)\s+- Contradicts it[\s\S]*- Nobody was told\.\s+\[Rests on no claim yet\][\s\S]*OTHER CLAIMS\s+- Someone paid\.\s+- [^\n]*\(not established\)[\s\S]*ANSWERS CONSIDERED/);await shot(p,'outline');
  await p.click('[data-pt=journal]');const j=(await get(p)).journal;assert.equal(j.length,2);assert.match(j[1].text,/^QUESTION/);
 }],
 ['a question keeps to the project’s records until the reader widens it, and no answer is said',{},YES,async p=>{
  await full(p);assert.match(await ask(p,'Who exposed the My Lai massacre?'),/Looked in the records in this project[\s\S]*Hugh Thompson/);await shot(p,'question');let t=await ask(p,'Hiroshima atomic bomb');assert.doesNotMatch(t,/Atomic Bombings of/);await p.check('[data-pt-whole]');t=await said(p);assert.match(t,/Looked in the whole archive[\s\S]*Hiroshima/);
  assert.match(await ask(p,'zzqqxv blorptang'),/no answer|does not have enough/i);const x=await p.evaluate(()=>document.querySelector('#pt-answer').innerHTML);assert(!/<script|undefined/.test(x));await ask(p,'<img src=x onerror=boom()>');assert.equal(await p.locator('#pt-answer img').count(),0);
 }],
 ['an empty project says what each task needs, and a failed load says so',{},{'oa-projects':{p1abc:{name:'Empty',about:'',items:[],at:T}},...YES},async p=>{
  await p.route('**/project-theia.js*',r=>r.abort());await p.goto(base+'workspace.html#project/p1abc/theia');await p.waitForFunction(()=>/could not be loaded/.test(document.querySelector('#pr-main')?.textContent));await p.unroute('**/project-theia.js*');await open(p);
  for(const [k,t] of [['related',/Write a question/],['links',/at least two records/],['compare',/no source to compare/],['bare',/no claim, conclusion or quotation/],['open',/Nothing in this project/],['context',/Add a record/],['dispute',/Add a record/],['terms',/No word in this project/],['outline',/nothing to arrange/]])assert.match(await job(p,k),t);
  await p.route('**/glossary.json*',r=>r.abort());await open(p);assert.match(await job(p,'terms'),/could not load/);await p.unroute('**/glossary.json*');assert.match(await job(p,'terms'),/No word/,'it tries again');
 }],
 ['Spanish, every width, and names for every control',{},{'oa-research-language':'es',...YES},async p=>{
  await full(p);assert(await p.evaluate(()=>[...document.querySelectorAll('.pt-jobs b')].every(b=>b.textContent)));
  for(const k of ['related','links','compare','bare','open','context','dispute','terms','outline']){await job(p,k);const t=await p.evaluate(()=>{const x=document.querySelector('#pr-main').cloneNode(true);x.querySelectorAll('[lang=en],a,pre').forEach(y=>y.remove());return x.textContent;});assert(!/\b(Claims?|Supports?|Evidence|Sources?|The|Listed|Found|Open|Add|Looked|Your|this)\b/.test(t.replace(/“[^”]*”/g,'')),k+': '+(t.replace(/“[^”]*”/g,'').match(/.{60}\b(Claims?|Supports?|Evidence|Sources?|The|Listed|Found|Open|Add|Looked|Your|this)\b.{60}/)||[t])[0]);
   assert.deepEqual(await p.$$eval('#pr-main :is(input,select,button)',e=>e.filter(y=>!y.labels?.length&&!y.getAttribute('aria-label')&&!y.textContent.trim()).map(y=>y.outerHTML)),[]);for(const w of [320,1001]){await p.setViewportSize({width:w,height:800});assert(await wide(p)<=0,k+' at '+w);}}
  assert.match(await ask(p,'¿Quién denunció la masacre de My Lai?'),/Buscó en los registros de este proyecto[\s\S]*Hugh Thompson/);
 }]];
const only=process.argv[2];
try{const r=await Promise.allSettled(jobs.filter(j=>!only||j[0].includes(only)).map(j=>run(...j))),bad=r.filter(x=>x.status==='rejected');bad.forEach(x=>console.error('FAILED '+x.reason.message+'\n'+(x.reason.stack.match(/test_project_theia\.mjs:\d+:\d+/g)||[]).slice(0,2)));if(bad.length)process.exitCode=1;}finally{await browser.close();}
