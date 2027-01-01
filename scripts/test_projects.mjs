// The store under the Research Workspace's projects: one shape, a move from the older storage that can run any number of times, a list of changes, undo, and backups.
// The fixtures were saved by the site as it was before the move (December 31, 2026). Never write them again: add new ones beside them.
// Run: python3 -m http.server 8765 (repo root), then node scripts/test_projects.mjs
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.OA_BASE||'http://127.0.0.1:8765/',fixture=n=>readFileSync(new URL('./fixtures/'+n,import.meta.url),'utf8');
const stored=JSON.parse(fixture('workspace-stored-v1.json')),old=JSON.parse(stored['oa-projects']),[W,J]=Object.keys(old);
const browser=await chromium.launch({args:['--no-sandbox']});
// A bare page with only the two scripts, unless the test opens the workspace itself.
const run=async(name,fn,{seed=stored,init}={})=>{const c=await browser.newContext({viewport:{width:1280,height:900}}),errors=[];c.setDefaultTimeout(10000);c.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
 if(init)await c.addInitScript(init);
 await c.route('**/bare.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><script src="assets/js/project-shape.js"></script><script src="assets/js/projects.js"></script>'}));await c.route('**/blank.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html>'}));
 const open=async()=>{const p=await c.newPage();await p.goto(base+'bare.html');await p.evaluate(()=>OAProjects.ready);return p;};
 const desk=async()=>{const p=await c.newPage();await p.goto(base+'workspace.html');await p.waitForSelector('#desk-import',{state:'attached'});return p;};
 const s=await c.newPage();await s.goto(base+'blank.html');await s.evaluate(s=>{for(const k in s)localStorage[k]=s[k];},seed);
 try{await fn({open,desk,blank:s,context:c});assert.deepEqual(errors,[]);console.log('Passed '+name);}finally{await c.close();}};
const all=p=>p.evaluate(()=>JSON.parse(JSON.stringify(OAProjects.all())));
const edit=(p,id,o)=>p.evaluate(async([id,o])=>{OAProjects.change(id,x=>Object.assign(x,o));return OAProjects.saved();},[id,o]);
const undo=(p,id)=>p.evaluate(id=>OAProjects.undo(id),id),redo=(p,id)=>p.evaluate(id=>OAProjects.redo(id),id);
const later=(p,ms)=>p.evaluate(ms=>{const n=Date.now.bind(Date);Date.now=()=>n()+ms;},ms);
const backup=(p,f)=>p.setInputFiles('#desk-import',{name:'b.json',mimeType:'application/json',buffer:Buffer.from(typeof f==='string'?f:JSON.stringify(f))});
const said=p=>p.waitForFunction(()=>/backup|newer version/i.test(document.querySelector('#desk-status').textContent)).then(()=>p.textContent('#desk-status'));
const T=[
['work saved on the older site opens unchanged',async({open})=>{assert.deepEqual(await all(await open()),old);}],
['the move can be repeated, and a deleted project does not come back with it',async({open,blank})=>{
 let p=await open();await edit(p,W,{name:'Changed here'});await p.evaluate(async id=>{OAProjects.drop(id);await OAProjects.saved();},J);
 assert.equal(await blank.evaluate(j=>localStorage['oa-projects'].includes(j),J),false,'the words of a deleted project are gone from the older storage too');
 await p.close();await blank.evaluate(s=>{localStorage['oa-projects']=s+' ';},stored['oa-projects']);// the same work again, as if never moved
 for(let i=0;i<2;i++){p=await open();const x=await all(p);assert.deepEqual(Object.keys(x),[W]);assert.equal(x[W].name,'Changed here');await p.close();}
}],
['two tabs that open at once move the work once',async({open})=>{const [a,b]=await Promise.all([open(),open()]);assert.deepEqual(await all(a),old);assert.deepEqual(await all(b),old);assert.equal(await a.evaluate(async id=>(await OAProjects.history(id)).length,W),1);}],
['newer work from a tab still running the older site is taken in, and keeps the newer parts',async({open,blank})=>{
 const p=await open();await edit(p,W,{scope:'1972 to 1974'});const x=structuredClone(old);x[W].name='From the older tab';x[W].at=Date.now()+5000;
 await blank.evaluate(s=>{localStorage['oa-projects']=s;},JSON.stringify(x));await p.waitForFunction(id=>OAProjects.get(id).name==='From the older tab',W);assert.equal((await all(p))[W].scope,'1972 to 1974');
}],
['a project keeps every part of the shape, and drops what does not belong',async({open})=>{
 let p=await open();const full={questions:[{id:'aaaa',text:'Who knew?',why:'',at:5},{id:'bbbb',text:'Who knew first?',why:'Too wide',at:6}],scope:'1972',hypotheses:[{id:'cccc',text:'He knew',state:'open',at:1}],sources:[{id:'dddd',key:'record:holocaust',state:'waiting',at:1}],
  evidence:[{id:'eeee',source:'source:a:s1',title:'T',words:'exact',reading:'mine',at:1}],claims:[{id:'ffff',text:'C',at:1}],connections:[{id:'gggg',from:'eeee',to:'ffff',kind:'supports',at:1}],tasks:[{id:'hhhh',text:'Read',done:true,at:1}],journal:[{id:'iiii',text:'Day',at:1}],conclusions:[{id:'jjjj',text:'So',claims:['ffff'],at:1}]};
 await edit(p,W,{...full,junk:1,evidence:[...full.evidence,{id:'kkkk',link:'javascript:alert(1)',title:'x'},{title:'no id'},7]});await p.close();p=await open();const x=(await all(p))[W];
 for(const k in full)if(k!=='evidence')assert.deepEqual(x[k],full[k],k);assert.equal(x.junk,undefined);assert.deepEqual(x.evidence[0],full.evidence[0]);assert.equal(x.evidence.length,2);assert.equal(x.evidence[1].link,undefined);
}],
['undo and redo walk through the changes, also after the page is opened again',async({open})=>{
 let p=await open();await edit(p,W,{name:'Two'});await edit(p,W,{items:['record:holocaust','record:watergate-cover-up']});await edit(p,W,{tasks:[{id:'aaaa',text:'one'},{id:'bbbb',text:'two'},{id:'cccc',text:'three'}]});
 await edit(p,W,{tasks:[{id:'cccc',text:'three'},{id:'aaaa',text:'ONE'}]});const last=(await all(p))[W];await p.close();p=await open();
 assert(await undo(p,W));assert.deepEqual((await all(p))[W].tasks.map(t=>t.text),['one','two','three']);assert(await undo(p,W));assert(await undo(p,W));assert.deepEqual((await all(p))[W].items,old[W].items);assert(await undo(p,W));assert.equal((await all(p))[W].name,old[W].name);assert.equal(await undo(p,W),false,'the move itself is not undone');
 for(let i=0;i<4;i++)assert(await redo(p,W));const x=(await all(p))[W];assert.deepEqual({...x,at:0},{...last,at:0});assert.equal(await redo(p,W),false);
 await undo(p,W);await edit(p,W,{name:'New way'});assert.equal(await redo(p,W),false,'a new change ends redo');
}],
['any earlier version can be read',async({open})=>{
 const p=await open();await edit(p,W,{name:'Two'});await edit(p,W,{about:'Why'});await edit(p,W,{name:'Three'});const h=await p.evaluate(id=>OAProjects.history(id),W);assert.equal(h.length,4);assert(h[0].at>=h[3].at,'newest first');
 const at=n=>p.evaluate(([id,n])=>OAProjects.version(id,n),[W,n]);assert.equal((await at(h[2].n)).name,'Two');assert.equal((await at(h[2].n)).about,old[W].about);assert.equal((await at(h[3].n)).name,old[W].name);assert.equal((await all(p))[W].name,'Three','reading changes nothing');
}],
['typing is one change, and a pause starts another',async({open})=>{
 const p=await open(),n=()=>p.evaluate(async id=>(await OAProjects.history(id)).length,W);await p.evaluate(async id=>{for(const t of ['a','ab','abc'])OAProjects.change(id,x=>{x.about=t;});await OAProjects.saved();},W);assert.equal(await n(),2);
 await later(p,120000);await edit(p,W,{about:'abcd'});assert.equal(await n(),3);await undo(p,W);assert.equal((await all(p))[W].about,'abc');await undo(p,W);assert.equal((await all(p))[W].about,old[W].about);
}],
['two tabs that change different parts of a project keep both',async({open})=>{
 const a=await open(),b=await open();await Promise.all([edit(a,W,{name:'Name from a'}),edit(b,W,{about:'About from b'}),a.evaluate(id=>{OAProjects.put(id,'record:one',true);return OAProjects.saved();},W),b.evaluate(id=>{OAProjects.put(id,'record:two',true);return OAProjects.saved();},W)]);
 for(const p of [a,b]){await p.waitForFunction(id=>{const x=OAProjects.get(id);return x.name==='Name from a'&&x.about==='About from b'&&x.items.length===3;},W);}
}],
['a change the browser had no time to store is kept, once',async({open,blank})=>{
 // Leaving the page stops unfinished work in the larger storage. Here it never starts, which is the same to the next visit.
 let p=await open();const id=await p.evaluate(w=>{const dead=()=>new Proxy({},{get:(_,k)=>k==='index'?dead:()=>({}),set:()=>true});IDBDatabase.prototype.transaction=()=>({objectStore:dead,abort(){}});
  OAProjects.change(w,x=>{x.about='Last words';x.tasks=[{id:'aaaa',text:'one'}];});OAProjects.change(w,x=>{x.tasks=[...x.tasks,{id:'bbbb',text:'two'}];});return OAProjects.add('Brand new');},W);
 const late=await blank.evaluate(()=>localStorage['oa-projects-late']);await p.close();
 // The second time stands for a page that closed after the change was stored and before it was crossed out.
 for(let i=0;i<2;i++){p=await open();const x=await all(p);assert.equal(x[W].about,'Last words');assert.deepEqual(x[W].tasks.map(t=>t.text),['one','two']);assert.equal(x[id]?.name,'Brand new');
  assert.equal(await p.evaluate(async id=>(await OAProjects.history(id)).length,W),3,'each change is in the history once');assert.equal(await blank.evaluate(()=>localStorage['oa-projects-late']),undefined,'nothing is left waiting');
  await p.close();await blank.evaluate(t=>{localStorage['oa-projects-late']=t;},late);}
}],
['a project deleted just before leaving does not come back',async({open,blank})=>{
 let p=await open();await p.evaluate(w=>{const dead=()=>new Proxy({},{get:(_,k)=>k==='index'?dead:()=>({}),set:()=>true});IDBDatabase.prototype.transaction=()=>({objectStore:dead,abort(){}});OAProjects.change(w,x=>{x.name='Then deleted';});OAProjects.drop(w);},W);await p.close();
 for(let i=0;i<2;i++){p=await open();assert.deepEqual(Object.keys(await all(p)),[J]);assert.equal(await p.evaluate(async id=>(await OAProjects.history(id)).length,W),0,'its history is gone too');assert.equal(await blank.evaluate(()=>localStorage['oa-projects-late']),undefined);await p.close();}
}],
['a deleted project can be put back with its history, and leaves the other tab',async({open})=>{
 const a=await open(),b=await open();await edit(a,W,{name:'Two'});await a.evaluate(id=>{window.was=OAProjects.get(id);OAProjects.drop(id);return OAProjects.saved();},W);await b.waitForFunction(id=>!OAProjects.get(id),W);
 assert.equal(await edit(b,W,{name:'ghost'}),true);assert.equal((await all(b))[W],undefined);
 await a.evaluate(()=>{OAProjects.restore(was);return OAProjects.saved();});await b.waitForFunction(id=>OAProjects.get(id)?.name==='Two',W);assert(await undo(a,W));assert.equal((await all(a))[W].name,old[W].name);
}],
['a browser without the larger storage goes on as before',async({open})=>{let p=await open();assert.deepEqual(await all(p),old);assert.equal(await edit(p,W,{name:'Still here',scope:'s'}),true);await p.close();p=await open();const x=(await all(p))[W];assert.equal(x.name,'Still here');assert.equal(x.scope,'s');},{init:()=>{Object.defineProperty(window,'indexedDB',{value:undefined});}}],
['work that could not be saved is said, and is not shown as if it were',async({desk})=>{
 const p=await desk();await p.selectOption('#w-project',W);await p.evaluate(()=>{const f=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(){const r=f.apply(this,arguments);this.transaction.abort();return r;};});
 await p.fill('#w-p-name','Lost');await p.waitForFunction(()=>/could not save/.test(document.querySelector('#desk-status').textContent));assert.equal((await all(p))[W].name,old[W].name);
}],
['a backup made before the move is restored after it',async({desk})=>{
 const p=await desk(),f=fixture('workspace-backup-v1.json');await backup(p,f);assert.match(await said(p),/Backup merged/);assert.deepEqual(await all(p),JSON.parse(f).projects);assert.equal(await p.evaluate(()=>OAProjects.people()[0].name),'Anne Frank');
 await p.click('#undo-import');await p.waitForFunction(()=>!OAProjects.list().length);
},{seed:{}}],
['an older backup changes only what it knows about',async({desk})=>{
 const p=await desk(),f=JSON.parse(fixture('workspace-backup-v1.json'));await edit(p,W,{scope:'kept',tasks:[{id:'aaaa',text:'kept too'}]});f.projects[W].name='From the file';f.projects[W].at=Date.now()+5000;await backup(p,f);await said(p);
 const x=(await all(p))[W];assert.equal(x.name,'From the file');assert.equal(x.scope,'kept');assert.equal(x.tasks.length,1);
 await p.click('#undo-import');await p.waitForFunction(n=>OAProjects.list().some(x=>x.name===n),old[W].name);assert.equal((await all(p))[W].scope,'kept');
}],
['a backup says its version, and carries every part of a project',async({desk,context})=>{
 const p=await desk();await edit(p,W,{scope:'1972',journal:[{id:'aaaa',text:'Day one',at:3}]});const [d]=await Promise.all([p.waitForEvent('download'),p.click('.w-backup [data-desk-action="backup"]')]),t=readFileSync(await d.path(),'utf8');assert.equal(JSON.parse(t).version,6);const want=await all(p);
 const c=await browser.newContext(),q=await c.newPage();await q.goto(base+'workspace.html');await q.waitForSelector('#desk-import',{state:'attached'});await backup(q,t);await said(q);assert.deepEqual(await all(q),want);await c.close();
}],
['a save that failed earlier does not spoil a backup opened later',async({desk})=>{
 const p=await desk();await p.evaluate(async id=>{const f=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(){const r=f.apply(this,arguments);this.transaction.abort();return r;};OAProjects.change(id,x=>{x.name='Lost';});await new Promise(r=>OAProjects.listen(x=>x.failed&&r()));IDBObjectStore.prototype.put=f;},W);
 const f=JSON.parse(fixture('workspace-backup-v1.json'));await backup(p,f);assert.match(await said(p),/Backup merged/);
}],
['a backup from before the board was added opens with every part',async({desk})=>{const p=await desk(),f=fixture('workspace-backup-v2.json');await backup(p,f);assert.match(await said(p),/Backup merged/);assert.deepEqual((await all(p)).p1abc,JSON.parse(f).projects.p1abc);}],
['a backup from before the canvas was added opens with every part',async({desk})=>{const p=await desk(),f=fixture('workspace-backup-v3.json');await backup(p,f);assert.match(await said(p),/Backup merged/);assert.deepEqual((await all(p)).p1abc,JSON.parse(f).projects.p1abc);}],
['a backup from before cards had dates opens with every part',async({desk})=>{const p=await desk(),f=fixture('workspace-backup-v4.json');await backup(p,f);assert.match(await said(p),/Backup merged/);assert.deepEqual((await all(p)).p1abc,JSON.parse(f).projects.p1abc);}],
['a backup from before finished lessons were kept opens with every part',async({desk})=>{const p=await desk(),f=fixture('workspace-backup-v5.json');await backup(p,f);assert.match(await said(p),/Backup merged/);assert.deepEqual((await all(p)).p1abc,JSON.parse(f).projects.p1abc);assert.equal(await p.evaluate(()=>localStorage['oa-learned']),undefined);}],
['a backup from a later version of the site is refused with the reason',async({desk})=>{const p=await desk(),f=JSON.parse(fixture('workspace-backup-v1.json'));f.version=99;f.projects={};await backup(p,f);assert.match(await said(p),/newer version/);assert.deepEqual(await all(p),old);}],
['the menu still offers the last project',async({open,blank,context})=>{
 let p=await open();await edit(p,J,{name:'Newest work'});await p.close();p=await context.newPage();await p.goto(base+'about.html');const last=()=>p.evaluate(()=>JSON.parse(localStorage['oa-project-last']));assert.equal((await last()).name,'Newest work');
 await p.click('.cc-launch');await p.waitForFunction(()=>/Newest work/.test(document.body.textContent));
}]
];
let failed=0;const only=process.argv[2];
try{for(const t of T.filter(t=>!only||t[0].includes(only)))await run(...t).catch(e=>{failed++;console.error('FAILED '+t[0]+': '+e.message.slice(0,500));});}finally{await browser.close();}
if(failed){process.exitCode=1;console.error(failed+' failed');}
