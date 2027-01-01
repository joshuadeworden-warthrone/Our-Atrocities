// The inside of a research project (assets/js/project-room.js): from a question to a cited report, on a computer and on a phone.
// Run: python3 -m http.server 8765 (repo root), then node scripts/test_project_room.mjs. OA_SHOTS=folder saves pictures.
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.OA_BASE||'http://127.0.0.1:8765/',shots=process.env.OA_SHOTS;if(shots)mkdirSync(shots,{recursive:true});
const PHONE={viewport:{width:390,height:844},isMobile:true,hasTouch:true},T=Date.now()-1e6;
const SAVED={'oa-saved-records':['holocaust','my-lai-massacre'],'oa-projects':{p1abc:{name:'Medicine',about:'Who gave consent?',items:['record:holocaust'],at:T}}};
const FULL={id:'p1abc',name:'<b>Medicine</b>',about:'',items:['record:holocaust','record:my-lai-massacre'],questions:[{id:'q111',text:'Who <i>knew</i>?',at:T}],sources:[{id:'s111',key:'record:holocaust',state:'examined',at:T}],
 evidence:[{id:'e111',words:'We <u>knew</u>.',title:'A letter',at:T},{id:'e222',words:'Nobody told us.',title:'A trial',author:'A witness',date:'1946',page:'12',link:'https://example.org/trial',at:T}],claims:[{id:'c111',text:'They knew.',at:T},{id:'c222',text:'Someone paid.',at:T}],
 connections:[{id:'k111',from:'e111',to:'c111',kind:'supports',at:T},{id:'k222',from:'e222',to:'c111',kind:'contradicts',at:T}],conclusions:[{id:'d111',text:'It is not settled.',claims:['c111'],at:T}],tasks:[{id:'t111',text:'Find the original',at:T}],hypotheses:[{id:'h111',text:'Nobody asked',at:T}]};
const browser=await chromium.launch({args:['--no-sandbox']});
const run=async(name,opts,seed,fn)=>{
 const c=await browser.newContext({viewport:{width:1440,height:900},...opts});c.setDefaultTimeout(15000);
 await c.addInitScript(s=>{if(location.protocol!=='about:'&&!localStorage['oa-seeded']){localStorage['oa-seeded']=1;for(const k in s)localStorage[k]=JSON.stringify(s[k]);}},seed);
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 try{await fn(p,c);assert.deepEqual(errors,[]);console.log('Passed '+name);}catch(e){e.message=name+': '+e.message;throw e;}finally{await c.close();}
};
const open=async(p,hash)=>{await p.goto('about:blank');await p.goto(base+'workspace.html'+hash);await p.waitForSelector(hash.startsWith('#print')?'#paper h1':'.pr-main h2');};
const part=async(p,x)=>{if(await p.locator('#pr-part').isVisible())await p.selectOption('#pr-part',x);else await p.click(`#pr-parts [data-pr-part=${x}]`);};
const get=p=>p.evaluate(()=>OAProjects.saved().then(()=>OAProjects.get('p1abc')));
const wide=p=>p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
const shot=async(p,n)=>{if(shots)await p.screenshot({path:`${shots}/${n}.png`,fullPage:true});};
const stands=p=>p.$$eval('#pr-stands li',x=>x.map(y=>+y.querySelector('b').textContent));
const full=p=>p.evaluate(async x=>{OAProjects.change(x.id,y=>Object.assign(y,x));return OAProjects.saved();},FULL);
const jobs=[
 ...[['computer',{}],['phone',PHONE]].map(([n,o])=>['from a question to a cited report, on a '+n,o,SAVED,async p=>{
  const got=[];p.on('request',r=>got.push(r.url()));await p.goto(base+'workspace.html');await p.waitForSelector('#w-again .w-go a');assert(!got.some(u=>/project-room/.test(u)),'the room is not fetched before a project is opened');
  await p.click('#w-again .w-go a >> nth=0');await p.waitForSelector('.pr-main h2');assert.equal(await p.textContent('#desk-title'),'Medicine');
  assert.equal(await p.inputValue('[data-pr-ask] [name=text]'),'Who gave consent?','what was written before is the first wording');await p.click('[data-pr-ask] .btn');
  await p.fill('[data-pr-ask] [name=text]','Did anyone give consent?');await p.fill('[data-pr-ask] [name=why]','Too narrow');await p.click('[data-pr-ask] .btn');assert.equal(await p.locator('.pr-was li').count(),2);assert.match(await p.textContent('.pr-was'),/Why: Too narrow/);assert.equal(await p.textContent('#desk-lead'),'Did anyone give consent?');
  await p.fill('[data-pr-f=scope]','1939 to 1947');await shot(p,'question-'+n);
  await part(p,'ideas');await p.fill('[data-pr-add] [name=text]','Nobody was asked');await p.click('[data-pr-add] .btn');await p.selectOption('.pr-card select','supported');
  await part(p,'sources');await p.fill('#pr-find','tuskegee');await p.click('#pr-hits [data-id=tuskegee-syphilis-study]');assert.equal(await p.locator('.pr-card').count(),2);assert.equal(await p.evaluate(()=>document.activeElement.id),'pr-find');
  await p.check('[data-pr-seen="record:holocaust"]');assert.match(await p.textContent('.pr-main'),/Examined \(1\)/);await p.fill('[data-pr-note="record:holocaust"]','A summary, not a document');await shot(p,'sources-'+n);
  await p.click('[data-pr=take][data-key="record:tuskegee-syphilis-study"]');await p.waitForSelector('#pr-lines [data-pr=pick]');await p.click('#pr-lines [data-pr=pick] >> nth=0');assert(await p.isDisabled('#pr-lines [data-pr=pick] >> nth=0'));
  await p.click('.pr-more summary >> nth=0');await p.fill('[data-pr-own] [name=words]','The voluntary consent of the human subject is absolutely essential.');await p.fill('[data-pr-own] [name=title]','Trials of War Criminals');await p.fill('[data-pr-own] [name=author]','U.S. military tribunal');await p.fill('[data-pr-own] [name=link]','https://www.loc.gov/item/2011525364/');await p.click('[data-pr-own] .btn');
  assert.equal(await p.locator('.pr-card').count(),2);assert.match(await p.textContent('.pr-card >> nth=0'),/Not recorded: date, page/);await p.fill('.pr-card >> nth=0 >> textarea >> nth=0','The rule came after');await shot(p,'evidence-'+n);
  await part(p,'claims');await p.fill('[data-pr-add] [name=text]','The men were never told');await p.click('[data-pr-add] .btn');assert.match(await p.textContent('.pr-card'),/No evidence yet/);assert.equal((await stands(p))[2],1);
  await p.click('.pr-tie .btn');await p.selectOption('.pr-tie [name=kind]','contradicts');await p.click('.pr-tie .btn');assert.equal(await p.locator('.pr-ties li').count(),2);assert.deepEqual((await stands(p)).slice(2,4),[0,1]);await shot(p,'claims-'+n);await p.selectOption('.pr-ties [data-kind=contradicts] select','context');assert.equal((await stands(p))[3],0);
  await part(p,'conclusions');await p.fill('[data-pr-add] [name=text]','No one gave consent.');await p.click('[data-pr-add] .btn');assert.equal((await stands(p))[6],1);await p.check('[data-pr-rest]');assert.equal((await stands(p))[6],0);assert(await p.locator('.pr-flag').isHidden());
  await part(p,'tasks');await p.fill('[data-pr-add] [name=text]','Find the letter');await p.keyboard.press('Enter');await p.check('[data-pr-done]');await part(p,'journal');await p.fill('[data-pr-add] [name=text]','Read the ruling');await p.click('[data-pr-add] .btn');
  await part(p,'report');assert(await wide(p)<=0);await shot(p,'report-'+n);await p.click('.pr-main .btn.primary');await p.waitForSelector('#paper h1');const t=await p.innerText('#paper');
  for(const x of ['Did anyone give consent?','1939 to 1947','No one gave consent. (claim 1)','The men were never told','The voluntary consent of the human subject','The rule came after','Nobody was asked','Works Cited','loc.gov/item/2011525364'])assert(t.includes(x),x);assert.equal(await p.locator('.p-cite').count(),2);await shot(p,'paper-'+n);
  await p.selectOption('#paper-style','apa');assert.match(await p.innerText('#paper'),/References/);await p.click('.paper-bar a');await p.waitForSelector('.pr-main h2');assert.match(p.url(),/#project\/p1abc\/report$/);
  await p.reload();await p.waitForSelector('.pr-main h2');const x=await get(p);assert.equal(x.journal[0].text,'Read the ruling');assert.equal(x.tasks[0].done,true);assert.equal(x.scope,'1939 to 1947');assert.equal(x.sources[0].note,'A summary, not a document');assert.equal(x.evidence[0].source,'record:tuskegee-syphilis-study');
 }]),
 ['what is taken out can be put back, with what was tied to it',{},SAVED,async p=>{
  await open(p,'#project/p1abc');await full(p);await part(p,'claims');await p.click('.pr-card >> nth=0 >> [data-l=claims]');let x=await get(p);assert.equal(x.claims.length,1);assert.equal(x.connections,undefined);assert.deepEqual(x.conclusions[0].claims,[]);
  await p.click('#desk-status button');await p.waitForFunction(()=>document.querySelectorAll('.pr-card').length===2);x=await get(p);assert.equal(x.connections.length,2);assert.deepEqual(x.conclusions[0].claims,['c111']);
  await p.click('.pr-side [data-pr=redo]');await p.waitForFunction(()=>document.querySelectorAll('.pr-card').length===1);
 }],
 ['an earlier version can be read and brought back',{},SAVED,async p=>{
  await open(p,'#project/p1abc');await full(p);await p.evaluate(()=>{OAProjects.change('p1abc',x=>{x.claims=[];x.name='After';});return OAProjects.saved();});await part(p,'history');await p.waitForSelector('#pr-log li');assert.match(await p.textContent('#pr-log'),/Changed: name, claims/);
  await p.click('#pr-log [data-pr=see] >> nth=0');await p.waitForSelector('.pr-paper');assert.match(await p.innerText('.pr-paper'),/They knew\./);assert.equal((await get(p)).name,'After','reading changes nothing');await shot(p,'history');
  await p.click('[data-pr=back]');await p.waitForFunction(()=>/Nothing was lost/.test(document.querySelector('#desk-status').textContent));assert.equal((await get(p)).claims.length,2);await p.click('.pr-side [data-pr=undo]');await p.waitForFunction(()=>OAProjects.get('p1abc').name==='After');
 }],
 ['the counts are true, each leads to its part, and saved words are never markup',{},SAVED,async p=>{
  await open(p,'#project/p1abc');await full(p);await open(p,'#project/p1abc/claims');assert.deepEqual(await stands(p),[1,1,1,1,1,1,1,1]);await p.click('#pr-stands a >> nth=5');assert.equal(await p.textContent('.pr-main h2'),'Evidence');
  for(const x of ['question','evidence','claims'])  {await part(p,x);assert.equal(await p.locator('.pr-main :is(u,b:not(.pr-kinds b),blockquote i,q i)').count(),0,x);}await open(p,'#print/project/p1abc');assert.equal(await p.locator('#paper :is(u,h1 b)').count(),0);assert.match(await p.innerText('#paper'),/No evidence is linked to this claim yet/);
 }],
 ['the address opens a part, Back returns, and an unknown project goes to the shelf',{},SAVED,async p=>{
  await open(p,'#project/p1abc/tasks');assert.equal(await p.textContent('.pr-main h2'),'Tasks');assert.equal(await p.getAttribute('.rooms [aria-current]','href'),'workspace.html#research');await part(p,'journal');await p.goBack();await p.waitForFunction(()=>document.querySelector('.pr-main h2').textContent==='Tasks');
  for(const h of ['#project/nothing1','#project','#print/project/nothing1']){await p.goto('about:blank');await p.goto(base+'workspace.html'+h);await p.waitForSelector('#w-shelf-bar button');}
 }],
 ['another tab’s change arrives without disturbing what is being typed',{},SAVED,async(p,c)=>{
  await open(p,'#project/p1abc');const q=await c.newPage();await open(q,'#project/p1abc');await p.focus('[data-pr-f=scope]');await p.keyboard.type('Eu');await q.fill('[data-pr-f=name]','Named there');await p.waitForFunction(()=>document.querySelector('#desk-title').textContent==='Named there');await p.keyboard.type('rope');
  assert.equal(await p.inputValue('[data-pr-f=scope]'),'Europe');const x=await get(p);assert.equal(x.scope,'Europe');assert.equal(x.name,'Named there');
 }],
 ['a room that could not be fetched leaves the visitor at the shelf',{},SAVED,async p=>{await p.route('**/project-room.js*',r=>r.abort());await p.goto(base+'workspace.html#project/p1abc');await p.waitForSelector('#w-shelf-bar button');assert.match(await p.textContent('#desk-status'),/could not be loaded/);}],
 ['a kind of investigation shows only the parts it needs, and never hides work',{},SAVED,async p=>{
  const parts=()=>p.$$eval('#pr-parts a',x=>x.map(y=>y.dataset.prPart));await open(p,'#project/p1abc');assert.equal((await parts()).length,12);assert.equal(await p.locator('[data-pr=kind]').count(),4);await shot(p,'kinds');
  await p.click('[data-pr=kind][data-kind=claim]');assert.deepEqual(await parts(),['question','sources','evidence','claims','conclusions','board','theia','tasks','report','history']);let x=await get(p);assert.equal(x.template,'claim');assert.equal(x.tasks.length,4);assert.equal(await p.locator('#pr-stands li').count(),7,'a part that is not shown is not counted');
  await p.selectOption('[data-pr-kind]','source');x=await get(p);assert.equal(x.template,'source');assert.equal(x.tasks.length,4,'the steps are given once');assert((await parts()).includes('journal'));
  await p.evaluate(()=>{OAProjects.change('p1abc',y=>{y.hypotheses=[{id:'h111',text:'Mine'}];});return OAProjects.saved();});await open(p,'#project/p1abc');assert((await parts()).includes('ideas'),'a part with work in it stays');
  await p.selectOption('[data-pr-kind]','open');assert.equal((await parts()).length,12);await open(p,'#project/p1abc/ideas');assert.equal(await p.textContent('.pr-main h2'),'Possible answers');
 }],
 ['the side panels resize, fold away and are remembered, and the middle stays the widest',{},SAVED,async p=>{
  const w=()=>p.$$eval('.pr-nav,.pr-main,.pr-side',x=>x.map(y=>Math.round(y.getBoundingClientRect().width)));await open(p,'#project/p1abc');const a=await w(),g=await p.locator('[data-pr-grip=left]').boundingBox();
  await p.mouse.move(g.x+g.width/2,g.y+60);await p.mouse.down();await p.mouse.move(g.x+g.width/2+50,g.y+60,{steps:4});await p.mouse.up();const b=await w();assert(Math.abs(b[0]-a[0]-50)<4,JSON.stringify([a,b]));
  await p.focus('[data-pr-grip=right]');await p.keyboard.press('ArrowLeft');await p.keyboard.press('ArrowLeft');const c=await w();assert(c[2]>b[2]+15);await open(p,'#project/p1abc');assert.deepEqual(await w(),c,'remembered');
  for(const side of ['left','right']){await p.focus(`[data-pr-grip=${side}]`);await p.keyboard.press(side==='left'?'End':'End');}for(const s of [1001,1200,1920]){await p.setViewportSize({width:s,height:900});const x=await w();assert(x[1]>x[0]&&x[1]>x[2],s+': '+x);assert(await wide(p)<=0);}
  await p.setViewportSize({width:1440,height:900});await p.click('[data-pr=fold][data-side=left]');assert(await p.locator('#pr-parts').isHidden());assert(await p.locator('#pr-part').isVisible());await p.click('[data-pr=fold][data-side=right]');assert(await p.locator('#pr-stands').isHidden());await shot(p,'folded');
  await open(p,'#project/p1abc');assert(await p.locator('#pr-parts').isHidden());await p.click('[data-pr=fold][data-side=left]');await p.click('[data-pr=fold][data-side=right]');assert(await p.locator('#pr-parts').isVisible());assert(await p.locator('#pr-stands').isVisible());
 }],
 ['Spanish, a keyboard, and every width',{},{...SAVED,'oa-research-language':'es'},async p=>{
  await open(p,'#project/p1abc');await full(p);for(const x of ['question','ideas','sources','evidence','claims','conclusions','board','tasks','journal','report','history']){
   await open(p,'#project/p1abc/'+x);const t=await p.innerText('.pr');assert(!/\b(Question|Claims?|Evidence|Undo|Remove|Sources|waiting|Report)\b/.test(t),x+': '+t.slice(0,300));for(const w of [320,390,768,1001,1920]){await p.setViewportSize({width:w,height:800});assert(await wide(p)<=0,x+' at '+w);}
   assert.deepEqual(await p.$$eval('.pr :is(input,textarea,select)',e=>e.filter(y=>!y.labels?.length&&!y.getAttribute('aria-label')).map(y=>y.outerHTML)),[],x+': every box has a name');}
  await open(p,'#project/p1abc/tasks');await p.focus('#pr-parts a >> nth=4');await p.keyboard.press('Enter');assert.equal(await p.evaluate(()=>document.activeElement.textContent),'Afirmaciones');
 }]];
const only=process.argv[2];
try{await Promise.all(jobs.filter(j=>!only||j[0].includes(only)).map(j=>run(...j)));}finally{await browser.close();}
