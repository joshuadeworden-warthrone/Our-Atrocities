// Saved work in the Research Workspace: a backup brings over newer work, and two open tabs do not write over each other.
// Run: python3 -m http.server 8765 (repo root), then node scripts/test_workspace_saves.mjs
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
const base=process.env.OA_BASE||'http://127.0.0.1:8765/';
const card=(id,text,why)=>({id,kind:'note',col:'for',text,who:'',why:why||'',record:'',sources:[]});
const board=(id,claim,at,cards)=>({id,question:'Question '+id,claim,at,work:'',records:[],cards:cards||[]});
const file=(classroom,notes)=>({name:'b.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({version:1,saved:{record:['holocaust'],collection:[],source:[]},notes:notes||{},investigations:[],classroom}))});
const browser=await chromium.launch({args:['--no-sandbox']});
const run=async(name,seed,fn)=>{const c=await browser.newContext({viewport:{width:1280,height:900}}),errors=[];c.setDefaultTimeout(10000);c.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
 const open=async h=>{const p=await c.newPage();await p.goto(base+'workspace.html'+(h?'#'+h:''));await p.waitForSelector('.rooms');return p;};
 try{const p=await open();await p.evaluate(s=>{for(const k in s)localStorage[k]=JSON.stringify(s[k]);},seed);await p.reload();await p.waitForSelector('#desk-import',{state:'attached'});await fn(p,open);assert.deepEqual(errors,[]);console.log('Passed '+name);}catch(e){e.message=name+': '+e.message;throw e;}finally{await c.close();}};
// Read from the tab that wrote: the other one may hear of it a moment later.
// The projects are in the browser's larger storage (test_projects.mjs); everything else is in the older one.
const read=(p,k)=>k==='oa-projects'?p.evaluate(()=>OAProjects.saved().then(()=>JSON.parse(OAProjects.dump()))):p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k);
// A browser that has never been here: both kinds of storage are empty.
const empty=p=>p.evaluate(()=>{localStorage.clear();return new Promise(done=>{const r=indexedDB.deleteDatabase('oa-research');r.onsuccess=r.onerror=done;});});
const bring=async(p,f)=>{await p.setInputFiles('#desk-import',f);await p.waitForFunction(()=>/backup/i.test(document.querySelector('#desk-status').textContent));return p.textContent('#desk-status');};
// A real assignment link, made the way the teacher's page makes one.
const link=p=>p.evaluate(()=>OAClassroom.encode({t:'Class work',n:'',d:'',r:['holocaust'],s:[],q:['What happened?','Who knew?'],b:0,k:0,c:''}));
const tests=[
 ['a newer backup replaces older work, and can be undone',{'oa-boards':{aaaa:board('aaaa','old claim',1000),bbbb:board('bbbb','newer here',9000)}},async p=>{
  const said=await bring(p,file({boards:{aaaa:board('aaaa','new claim',5000),bbbb:board('bbbb','stale in the file',5000),cccc:board('cccc','added',5000)},work:{},cases:{},kept:{}}));
  let b=await read(p,'oa-boards');assert.equal(b.aaaa.claim,'new claim');assert.equal(b.bbbb.claim,'newer here');assert.equal(b.cccc.claim,'added');
  assert.match(said,/1 .*updated/i);assert.match(said,/1 .*newer/i);
  await p.click('#undo-import');b=await read(p,'oa-boards');assert.equal(b.aaaa.claim,'old claim');assert.equal(b.cccc,undefined);assert.equal(await read(p,'oa-saved-records'),null);
 }],
 ['a newer case and a newer saved assignment come over',{'oa-cases':{treatment:{first:0,firstWhy:'old reason',at:1000}},'oa-teach-saved':{dddd:{a:{t:'Old title',r:['holocaust'],q:[]},at:1000}}},async p=>{
  await bring(p,file({boards:{},work:{},cases:{treatment:{first:1,firstWhy:'new reason',at:5000}},kept:{dddd:{a:{t:'New title',r:['holocaust'],q:[]},at:5000}}}));
  assert.equal((await read(p,'oa-cases')).treatment.firstWhy,'new reason');assert.equal((await read(p,'oa-teach-saved')).dddd.a.t,'New title');
 }],
 ['two different notes on one record are both kept',{'oa-research-notes':{'record:holocaust':'written here','record:my-lai-massacre':'start'}},async p=>{
  const f=file({},{'record:holocaust':'written there','record:my-lai-massacre':'start, and more'});await bring(p,f);let n=await read(p,'oa-research-notes');
  assert.match(n['record:holocaust'],/written here[\s\S]*written there/);assert.equal(n['record:my-lai-massacre'],'start, and more');
  await bring(p,f);assert.deepEqual(await read(p,'oa-research-notes'),n,'the same file twice adds nothing');
 }],
 ['answers typed after a backup are newer than it, and only looking is not work',{},async(p,open)=>{
  const code=await link(p),w=await open('assignment='+code);await w.waitForSelector('[data-answer="0"]');const id=Object.keys(await read(w,'oa-assignments'))[0],first=(await read(w,'oa-assignments'))[id].at;
  await w.waitForTimeout(20);await w.reload();await w.waitForSelector('[data-answer="0"]');assert.equal((await read(w,'oa-assignments'))[id].at,first,'opening it again');
  await w.fill('[data-answer="0"]','mine');assert((await read(w,'oa-assignments'))[id].at>first,'typing');
 }],
 ['projects and saved people travel in a backup, and a bad file cannot break them',{'oa-projects':{paaaa:{name:'Old name',items:['record:holocaust'],at:1000},pbbbb:{name:'Newer here',items:[],at:9000}}},async p=>{
  const f=file({});const d=JSON.parse(f.buffer);d.people=[{id:'anne-frank',name:'Anne Frank',role:'Diarist',status:'published'},{id:'../x',name:'bad'},{id:'no-name'}];
  d.projects={paaaa:{name:'New name',about:'Why',items:['record:holocaust','person:anne-frank','javascript:alert(1)',7],at:5000},pbbbb:{name:'Stale',items:[],at:5000},'__proto__x':{name:'bad'},pcccc:'bad'};d.notes={'person:anne-frank':'a note'};
  await bring(p,{...f,buffer:Buffer.from(JSON.stringify(d))});const x=await read(p,'oa-projects');
  assert.deepEqual(Object.keys(x).sort(),['paaaa','pbbbb']);assert.equal(x.paaaa.name,'New name');assert.deepEqual(x.paaaa.items,['record:holocaust','person:anne-frank']);assert.equal(x.pbbbb.name,'Newer here');
  assert.deepEqual((await read(p,'oa-saved-people')).map(y=>y.id),['anne-frank']);assert.equal((await read(p,'oa-research-notes'))['person:anne-frank'],'a note');
  await p.click('#undo-import');assert.equal((await read(p,'oa-projects')).paaaa.name,'Old name');assert.equal(await read(p,'oa-saved-people'),null);
 }],
 ['a backup saved here opens whole in an empty browser',{'oa-projects':{paaaa:{name:'Mine',items:['record:holocaust'],at:1000}},'oa-saved-people':[{id:'anne-frank',name:'Anne Frank',status:'published'}],'oa-saved-records':['holocaust']},async p=>{
  const [d]=await Promise.all([p.waitForEvent('download'),p.click('.w-backup [data-desk-action="backup"]')]),buffer=readFileSync(await d.path());await empty(p);await p.reload();await p.waitForSelector('#desk-import',{state:'attached'});
  await bring(p,{name:'b.json',mimeType:'application/json',buffer});assert.equal((await read(p,'oa-projects')).paaaa.name,'Mine');assert.equal((await read(p,'oa-saved-people'))[0].name,'Anne Frank');assert.match(await p.textContent('#w-since'),/Nothing has changed since/,'the file is this browser’s backup');
 }],
 ['a file that is not a backup changes nothing',{'oa-boards':{aaaa:board('aaaa','kept',1000)}},async p=>{
  const before=await p.evaluate(()=>JSON.stringify(localStorage));await p.setInputFiles('#desk-import',{name:'b.json',mimeType:'application/json',buffer:Buffer.from('{"version":1}')});await p.waitForFunction(()=>/Unable/.test(document.querySelector('#desk-status').textContent));assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),before);
 }],
 ['a backup that does not fit changes nothing',{'oa-boards':{aaaa:board('aaaa','kept',1000)}},async p=>{
  await p.evaluate(()=>{localStorage.fill='x'.repeat(5*1024*1024-60000);});const before=await p.evaluate(()=>JSON.stringify(localStorage));
  await bring(p,file({},{'record:holocaust':'y'.repeat(99000)}));assert.match(await p.textContent('#desk-status'),/Unable/);assert.deepEqual(JSON.parse(await p.evaluate(()=>JSON.stringify(localStorage))),JSON.parse(before));
 }],
 ['one board in two tabs keeps both people’s typing',{'oa-boards':{aaaa:board('aaaa','start',1000,[card('eeee','A thought')])}},async(p,open)=>{
  const a=await open('board'),b=await open('board');await a.fill('#board-claim','a long new claim');await b.waitForFunction(()=>document.querySelector('#board-claim').value==='a long new claim');
  await b.locator('#board-claim').press('End');await b.locator('#board-claim').pressSequentially(' plus');assert.equal((await read(b,'oa-boards')).aaaa.claim,'a long new claim plus');
  await a.fill('[data-why]','because');await b.waitForFunction(()=>document.querySelector('[data-why]').value==='because');
  await a.click('[data-drop-card]');await b.waitForFunction(()=>!document.querySelector('.ev-card'));
 }],
 ['each tab stays on the board it shows',{'oa-boards':{aaaa:board('aaaa','claim a',2000),bbbb:board('bbbb','claim b',1000)}},async(p,open)=>{
  const a=await open('board'),b=await open('board');await b.selectOption('#board-pick','bbbb');await a.fill('#board-claim','still board a');
  const x=await read(a,'oa-boards');assert.equal(x.aaaa.claim,'still board a');assert.equal(x.bbbb.claim,'claim b');
 }],
 ['a board deleted in one tab leaves the other',{'oa-boards':{aaaa:board('aaaa','claim a',2000),bbbb:board('bbbb','claim b',1000)}},async(p,open)=>{
  const a=await open('board'),b=await open('board');await a.click('[data-room="drop-board"]');await a.click('[data-room="drop-board"]');await b.waitForFunction(()=>document.querySelector('#board-claim').value==='claim b');
 }],
 ['assignments, cases and notes follow the other tab',{'oa-saved-records':['holocaust']},async(p,open)=>{
  const h='assignment='+await link(p),a=await open(h),b=await open(h);await a.fill('[data-answer="1"]','typed in one');await a.check('[data-read]');await b.waitForFunction(()=>document.querySelector('[data-answer="1"]').value==='typed in one'&&document.querySelector('[data-read]').checked);
  await b.fill('[data-answer="0"]','typed in two');const w=Object.values(await read(b,'oa-assignments'))[0];assert.deepEqual([w.answers[0],w.answers[1]],['typed in two','typed in one']);
  const c=await open('cases/treatment'),d=await open('cases/treatment');await c.fill('[data-case-because="first"]','my reason');await d.waitForFunction(()=>document.querySelector('[data-case-because="first"]').value==='my reason');
  const n=await open(),m=await open();for(const x of [n,m])await x.waitForSelector('[data-note-key]',{state:'attached'});
  const type=(x,t)=>x.evaluate(t=>{const e=document.querySelector('[data-note-key]');e.value=t;e.dispatchEvent(new Event('input',{bubbles:true}));},t);await type(n,'a note');await m.waitForFunction(()=>document.querySelector('[data-note-key]').value==='a note');
 }],
 ['clearing school work clears the other tab too',{},async(p,open)=>{
  const h='assignment='+await link(p),a=await open(h),b=await open('assignments');await a.fill('[data-answer="0"]','private');await b.reload();await b.click('[data-room="clear"]');await b.click('[data-room="clear"]');
  await a.waitForFunction(()=>!document.querySelector('[data-answer]'));assert.equal(await read(b,'oa-assignments'),null);
 }]
];
tests.push(['a teacher’s draft follows the other tab',{},async(p,open)=>{
  const a=await p.context().newPage(),b=await p.context().newPage();for(const x of [a,b]){await x.goto(base+'teachers.html#build');await x.waitForSelector('#b-title');}
  await a.fill('#b-title','My class');await b.waitForFunction(()=>document.querySelector('#b-title').value==='My class');
 }]);
// Weeks before the site moves, its pages ask visitors to save a copy. The notice is written the way the build writes it, and is not on the page before then.
const notice=page=>execFileSync('python3',['-B','-c','import sys;sys.path.insert(0,"scripts");import build_pages as b;print(b.moving_notice("ouratrocities.example",sys.argv[1]))',page],{cwd:fileURLToPath(new URL('..',import.meta.url)),encoding:'utf8'}).trim();
const moving=async(c,page,es)=>{await c.route('**/'+page,async r=>{const a=await r.fetch(),t=await a.text();assert.equal(t.includes('moving-note'),false,'no notice without an address');await r.fulfill({response:a,body:t.replace('id="main">','id="main">'+notice(page))});});if(es)await c.addInitScript(()=>{if(location.protocol==='http:')localStorage.setItem('oa-research-language','"es"');});};
const draft={v:1,t:'Unsent',n:'',d:'',r:['holocaust'],s:[],q:['Who knew?'],b:0,k:0,c:''};
tests.push(['the moving notice saves everything, in every room, and the file opens elsewhere',{'oa-boards':{aaaa:board('aaaa','my claim',1000)},'oa-saved-records':['holocaust'],'oa-research-notes':{'record:holocaust':'my note'},'oa-teach-draft':draft},async p=>{
  const c=p.context();await moving(c,'workspace.html');const save=async h=>{await p.goto('about:blank');await p.goto(base+'workspace.html#'+h);await p.waitForSelector('.rooms');const [d]=await Promise.all([p.waitForEvent('download'),p.click('[data-save-copy]')]);assert.match(await p.textContent('#desk-status'),/saved/);return readFileSync(await d.path());};
  const buffer=await save('board');assert.deepEqual(JSON.parse(buffer),JSON.parse(await save('research')));assert.match(await p.textContent('.moving-note'),/moving to ouratrocities\.example/);
  await empty(p);await p.reload();await p.waitForSelector('#desk-import',{state:'attached'});await bring(p,{name:'b.json',mimeType:'application/json',buffer});
  assert.equal((await read(p,'oa-boards')).aaaa.claim,'my claim');assert.deepEqual(await read(p,'oa-saved-records'),['holocaust']);assert.equal((await read(p,'oa-research-notes'))['record:holocaust'],'my note');assert.equal((await read(p,'oa-teach-draft')).t,'Unsent');
  await p.click('#undo-import');assert.equal(await read(p,'oa-teach-draft'),null);
  await p.evaluate(()=>localStorage.setItem('oa-teach-draft',JSON.stringify({t:'Mine',r:[],q:[]})));await bring(p,{name:'b.json',mimeType:'application/json',buffer});assert.equal((await read(p,'oa-teach-draft')).t,'Mine','a draft already here stays');
 }],
 ['the moving notice on the teachers’ page, in Spanish',{},async p=>{
  const c=p.context();await moving(c,'teachers.html',true);const t=await c.newPage();await t.setViewportSize({width:360,height:760});await t.goto(base+'teachers.html');await t.waitForSelector('.t-bar');
  const said=await t.textContent('.moving-note');assert.match(said,/se muda a ouratrocities/);assert.doesNotMatch(said,/\b(the|your|copy|this)\b/i);assert.equal(await t.getAttribute('.moving-note .btn','href'),'workspace.html');assert(await t.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }]);
let failed=0;
try{for(let i=0;i<tests.length;i+=5)for(const r of await Promise.allSettled(tests.slice(i,i+5).map(t=>run(...t))))if(r.status==='rejected'){failed++;console.error('FAILED '+r.reason.message.slice(0,400));}}finally{await browser.close();}
if(failed){process.exitCode=1;console.error(failed+' failed');}
