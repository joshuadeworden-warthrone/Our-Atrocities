// The portfolio (assets/js/portfolio.js) and the finished lessons in it (assets/js/learned.js).
// Run: python3 -m http.server 8765 (repo root), then node scripts/test_portfolio.mjs. OA_SHOTS=folder saves pictures.
import assert from 'node:assert/strict';
import {mkdirSync,readFileSync} from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.OA_BASE||'http://127.0.0.1:8765/',shots=process.env.OA_SHOTS;if(shots)mkdirSync(shots,{recursive:true});
const PHONE={viewport:{width:390,height:844},isMobile:true,hasTouch:true},D=864e5,T=Date.now()-40*D;
const LEARNED={done:{'academy:who-is-speaking':{first:T,at:T+30*D},'sky:moon':{first:T+D,at:T+D}}};
const P={p1abc:{name:'Who <u>knew</u>?',about:'',items:['record:my-lai-massacre'],at:T+5*D}},PART={questions:[{id:'q111',text:'Who tried to stop it?',at:T}],evidence:[{id:'e111',words:'We landed.',at:T+D},{id:'e222',words:'We left.',at:T+D}],claims:[{id:'c111',text:'One crew landed.',at:T}],conclusions:[{id:'z111',text:'One crew stepped in.',claims:[],at:T+2*D}]};
const SEED={'oa-projects':P,'oa-learned':LEARNED,'oa-saved-records':['my-lai-massacre'],'oa-research-notes':{'record:my-lai-massacre':'Mine'},'oa-recent-documents':[{id:'annie-davis-letter',at:T+3*D}]};
const browser=await chromium.launch({args:['--no-sandbox']});
const run=async(name,opts,seed,fn)=>{
 const c=await browser.newContext({viewport:{width:1440,height:1000},...opts});c.setDefaultTimeout(15000);
 await c.addInitScript(s=>{if(location.protocol!=='about:'&&!localStorage['oa-seeded']){localStorage['oa-seeded']=1;for(const k in s)localStorage[k]=JSON.stringify(s[k]);}},seed);
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 try{await fn(p);assert.deepEqual(errors,[]);console.log('Passed '+name);}catch(e){e.message=name+': '+e.message;throw e;}finally{await c.close();}
};
const open=async p=>{await p.goto('about:blank');await p.goto(base+'workspace.html#portfolio');await p.waitForSelector('.pf-fields');};
const full=async p=>{await p.goto(base+'workspace.html');await p.waitForFunction(()=>window.OAProjects);await p.evaluate(async x=>{await OAProjects.ready;OAProjects.change('p1abc',y=>Object.assign(y,x));return OAProjects.saved();},PART);await open(p);};
const wide=p=>p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),shot=async(p,n)=>{if(shots)await p.screenshot({path:`${shots}/${n}.png`,fullPage:true});};
const save=async(p,sel)=>{const [d]=await Promise.all([p.waitForEvent('download'),p.click(sel)]);return readFileSync(await d.path(),'utf8');};
const jobs=[
 ...[['computer',{}],['phone',PHONE]].map(([n,o])=>['everything done here is on one page, with a way to each thing, on a '+n,o,SEED,async p=>{
  await full(p);const t=await p.innerText('#pf');assert.match(t,/Historical Intelligence\s+1 of 5 lessons finished[\s\S]*Cosmic Exploration\s+1 of 6 lessons finished/);assert.match(t,/Who <u>knew<\/u>\?\s+Who tried to stop it\?\s+2 pieces of evidence, 1 claim, 1 conclusion/);assert.match(t,/1 record, 1 note\./);assert.match(t,/Report and bibliography/);
  assert.match(t,/Finished the lesson Who is speaking\?[\s\S]*Opened the document [^\n]+[\s\S]*Wrote a conclusion in[\s\S]*Collected 2 pieces of evidence in[\s\S]*Finished the lesson for the first time Who is speaking\?/);assert.match(await p.innerText('.pf-lead'),/not a certificate/);assert.doesNotMatch(t,/%|score|rank|streak|expert/i);assert(await wide(p)<=0);assert.equal(await p.getAttribute('.rooms [aria-current]','href'),'workspace.html#portfolio');await shot(p,'portfolio-'+n);
  const dead=await p.$$eval('#pf a[href]',async a=>{const out=[];for(const u of new Set(a.map(x=>x.href.split('#')[0]))){if(!(await fetch(u)).ok)out.push(u);}return out;});assert.deepEqual(dead,[]);
 }]),
 ['a lesson finished today is in the portfolio next month, and in the backup file',{},{},async p=>{
  const now=new Date();await p.clock.install({time:now});await p.goto(base+'academy/who-is-speaking.html');await p.click('#aca-begin');
  for(let i=+await p.getAttribute('main','data-steps');i--;){const s=p.locator('.aca-step.is-on'),k=await s.getAttribute('data-kind');await s.locator(k==='choose'?'[data-right]':k==='mark'?`.aca-part[data-i="${await s.getAttribute('data-target')}"]`:'.aca-opt').first().click();await p.click('#aca-next');}
  assert.match(await p.textContent('#aca-kept'),/in your portfolio/);await p.clock.setFixedTime(new Date(+now+35*D));await open(p);assert.match(await p.innerText('#pf-lessons'),/1 of 5 lessons finished/);
  const t=await save(p,'[data-pf=backup]'),d=JSON.parse(t);assert.equal(d.version,6);assert.deepEqual(Object.keys(d.learned.done),['academy:who-is-speaking']);assert.match(await p.innerText('#pf-backup'),/Last backup: /);
  const c=await browser.newContext(),q=await c.newPage();await q.goto(base+'workspace.html');await q.waitForSelector('#desk-import',{state:'attached'});await q.clock.setFixedTime(new Date(+now+35*D));const put=async x=>{await q.setInputFiles('#desk-import',{name:'b.json',mimeType:'application/json',buffer:Buffer.from(x)});await q.waitForSelector('#undo-import');};
  await put(t);assert.match(await q.textContent('#desk-status'),/1 item was added/);assert.deepEqual((await q.evaluate(()=>OALearned.all())),d.learned);await q.click('#undo-import');await q.waitForFunction(()=>!localStorage['oa-learned']);
  const bad=JSON.parse(t);bad.learned={done:{'academy:x y':{at:1},'academy:who-is-speaking':{at:'<b>'},'sky:moon':{at:1e99},'sky:north':{at:5}}};await put(JSON.stringify(bad));assert.deepEqual(await q.evaluate(()=>OALearned.all()),{done:{'sky:north':{first:5,at:5}}},'a file is not trusted');await c.close();
 }],
 ['a sky lesson that was finished is kept, and the switch stops it',{},{},async p=>{
  await p.goto(base+'sky-lessons.html');await p.waitForSelector('[data-learned=switch]');const end=id=>p.evaluate(x=>document.getElementById('case-'+x).classList.add('done'),id);await end('moon');await p.waitForSelector('.ls-kept');assert.match(await p.textContent('[data-case=moon]'),/In your portfolio, /);
  await p.uncheck('[data-learned=switch]');await end('north');assert.deepEqual(await p.evaluate(()=>Object.keys(OALearned.all().done)),['sky:moon']);await p.check('[data-learned=switch]');assert.deepEqual(await p.evaluate(()=>Object.keys(OALearned.all().done).sort()),['sky:moon','sky:north']);await open(p);assert.match(await p.innerText('#pf-lessons'),/2 of 6 lessons finished/);
 }],
 ['the list can be deleted here and brought back, and cases and boards are listed',{},{...SEED,'oa-cases':undefined},async p=>{
  await full(p);await p.click('#pf-switch [data-learned=forget]');assert.match(await p.innerText('#pf-lessons'),/0 of 5 lessons/);assert.doesNotMatch(await p.innerText('#pf-history'),/Finished the lesson/);await p.click('[data-learned=undo]');assert.match(await p.innerText('#pf-lessons'),/1 of 5 lessons/);assert.match(await p.innerText('#pf-history'),/Finished the lesson/);
  await p.evaluate(()=>OAClassroom.ask('Who gave the order?',['my-lai-massacre']));await open(p);assert.match(await p.innerText('#pf-exercises'),/Who gave the order\?\s+Evidence board/);await p.click('[data-pf-board]');await p.waitForSelector('#board-question');assert.equal(await p.inputValue('#board-question'),'Who gave the order?');
 }],
 ['a new visitor is told what will be here, and a failed load says so',{},{},async p=>{
  await open(p);assert.match(await p.innerText('#pf'),/No project yet[\s\S]*No case, board or assignment yet[\s\S]*Nothing saved yet[\s\S]*will be listed by day/);await p.goto(base+'workspace.html');await p.waitForSelector('#w-ways');
  await p.route('**/data/academy.json*',r=>r.abort());await p.goto('about:blank');await p.goto(base+'workspace.html#portfolio');await p.waitForFunction(()=>/could not be loaded/.test(document.querySelector('#pf-lessons')?.textContent));
  await p.route('**/portfolio.js*',r=>r.abort());await p.goto('about:blank');await p.goto(base+'workspace.html#portfolio');await p.waitForSelector('#w-shelf-bar button');assert.match(await p.textContent('#desk-status'),/could not be loaded/);
 }],
 ['one finished lesson does not hide the ways to begin',{},{'oa-learned':LEARNED},async p=>{await p.goto(base+'workspace.html');await p.waitForSelector('.w-lessons em');assert(await p.isVisible('#w-ways'));assert.match(await p.textContent('.w-lessons li >> nth=0'),/Finished\. Do it again/);}],
 ['Spanish, every width, and names for every control',{},{...SEED,'oa-research-language':'es'},async p=>{
  await full(p);const t=await p.evaluate(()=>{const x=document.querySelector('#desk-content').cloneNode(true);x.querySelectorAll('.pf-rows h3,.pf-rows h3+p,.pf-days a').forEach(y=>y.remove());return x.textContent;});assert.doesNotMatch(t,/\b(Lessons?|Finished|Projects?|Saved|Nothing|Open|Last|the|Kept|of|Changed|evidence)\b/);
  assert.deepEqual(await p.$$eval('#desk-content :is(input,button)',e=>e.filter(y=>!y.labels?.length&&!y.textContent.trim()).map(y=>y.outerHTML)),[]);for(const w of [320,700,1001,1440]){await p.setViewportSize({width:w,height:800});assert(await wide(p)<=0,'at '+w);}
 }]];
const only=process.argv[2];
try{const r=await Promise.allSettled(jobs.filter(j=>!only||j[0].includes(only)).map(j=>run(...j))),bad=r.filter(x=>x.status==='rejected');bad.forEach(x=>console.error('FAILED '+x.reason.message+'\n'+(x.reason.stack.match(/test_portfolio\.mjs:\d+:\d+/g)||[]).slice(0,2)));if(bad.length)process.exitCode=1;}finally{await browser.close();}
