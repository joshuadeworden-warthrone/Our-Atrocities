// The front of the workspace for new and returning visitors, and the preferences (assets/js/workspace-prefs.js).
// Run: python3 -m http.server 8765 (repo root), then node scripts/test_workspace_front.mjs. OA_SHOTS=folder saves pictures.
import assert from 'node:assert/strict';
import {mkdirSync, readFileSync} from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.OA_BASE||'http://127.0.0.1:8765/',shots=process.env.OA_SHOTS;
if(shots)mkdirSync(shots,{recursive:true});
const NOW=Date.now(),SAVED={
 'oa-saved-records':['holocaust','my-lai-massacre'],
 'oa-projects':{p1abc:{name:'Medicine',about:'Who gave consent?',items:['record:holocaust'],at:NOW-1000},p2abc:{name:'Older project',about:'',items:[],at:NOW-9e6}},
 'oa-boards':{b1abc:{id:'b1abc',question:'<i>Who</i> knew?',claim:'',records:[],cards:[],at:NOW-5000},b2abc:{id:'b2abc',question:'Settled already',claim:'Yes.',records:[],cards:[],at:NOW-6000},b3abc:{id:'b3abc',question:'Who paid?',claim:'',records:[],cards:[],at:NOW-7000}},
 'oa-recent-documents':[{id:'annie-davis-letter',at:NOW-2000},{id:'not-a-document',at:NOW}]};
const PHONE={viewport:{width:390,height:844},isMobile:true,hasTouch:true};
const browser=await chromium.launch({args:['--no-sandbox']});
const run=async(name,opts,seed,fn)=>{
 const c=await browser.newContext({viewport:{width:1440,height:900},...opts});
 if(seed)await c.addInitScript(s=>{if(location.protocol!=='about:'&&!localStorage['oa-seeded']){localStorage['oa-seeded']=1;for(const k in s)localStorage[k]=JSON.stringify(s[k]);}},seed);
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 try{await fn(p);assert.deepEqual(errors,[]);console.log('Passed '+name);}catch(e){e.message=name+': '+e.message;throw e;}finally{await c.close();}
};
const open=async(p,hash='')=>{await p.goto('about:blank');await p.goto(base+'workspace.html'+hash);await p.waitForSelector('.rooms a');};
const ready=p=>p.waitForSelector('#desk-items>*');
const wide=p=>p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
const shot=async(p,n,full=false)=>{if(shots)await p.screenshot({path:`${shots}/${n}.png`,fullPage:full});};
const prefs=async p=>{await p.click('#desk-prefs');await p.waitForSelector('#w-prefs[open]');};
const attr=(p,k)=>p.evaluate(k=>document.documentElement.dataset[k]||'',k);
try{await Promise.all([
 run('a new visitor sees three choices and the introduction',{},null,async p=>{
  await open(p);await ready(p);assert.equal(await p.locator('#w-ways li:visible').count(),3);assert(await p.locator('.w-photo').isVisible());assert(await p.locator('#w-again').isHidden());
  assert.equal(await p.getAttribute('#w-ways a >> nth=0','href'),'academy.html');assert.equal(await p.getAttribute('#w-ways a >> nth=1','href'),'index.html');await shot(p,'new',true);
  await p.click('#w-ways button');assert.equal(await p.evaluate(()=>document.activeElement.dataset.wQ),'0','the first choice goes to the questions');
 }),
 ...[['computer',{}],['phone',PHONE]].map(([n,o])=>run('a returning visitor is one press from their work, on a '+n,o,SAVED,async p=>{
  await open(p);await ready(p);assert(await p.locator('.w-photo').isHidden(),'no repeated introduction');assert(await p.locator('#w-ways').isHidden());
  const first=p.locator('#w-again .w-go a').first(),box=await first.boundingBox();assert(box.y>=0&&box.y+box.height<=p.viewportSize().height,'the work is on the first screen: '+JSON.stringify(box));await shot(p,'back-'+n);await shot(p,'back-full-'+n,true);
  assert.match(await first.textContent(),/Medicine/);assert(await wide(p)<=0);
  assert.deepEqual(await p.$$eval('#w-again section',x=>x.map(y=>y.dataset.part)),['documents','questions','projects','saved']);
  assert.equal(await p.locator('[data-part=documents] li').count(),1,'an unknown document is left out');assert.equal(await p.getAttribute('[data-part=documents] a','href'),'documents/annie-davis-letter.html');
  const q=await p.textContent('[data-part=questions]');assert.match(q,/Who paid\?/);assert(!/Settled already/.test(q),'a question with an answer is not unresolved');
  assert.equal(await p.locator('#w-again i').count(),0,'saved words are never markup');
  await first.click();assert.equal(await p.inputValue('#w-project'),'p1abc');await p.waitForFunction(()=>{const r=document.querySelector('#w-project').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight;}); // the project comes onto the screen
 })),
 run('a returning visitor can still start something new',{},SAVED,async p=>{
  await open(p);await ready(p);await p.click('[data-w=new]');assert.equal(await p.locator('#w-ways li:visible').count(),3);assert.equal(await p.getAttribute('[data-w=new]','aria-expanded'),'true');
  await p.click('[data-w=new]');assert(await p.locator('#w-ways').isHidden());
 }),
 run('preferences are remembered by themselves',{},SAVED,async p=>{
  await open(p);await ready(p);await prefs(p);await shot(p,'prefs');
  await p.check('#w-prefs [name=spacing][value=compact]');await p.check('#w-prefs [name=layout][value=stack]');await p.uncheck('#w-prefs [name=tool][value=academy]');await p.check('#w-prefs [name=text][value=large]');await p.check('#w-prefs [name=motion][value=reduced]');await p.check('#w-prefs [name=contrast]');await p.check('#w-prefs [name=first][value=board]');
  await p.keyboard.press('Escape');assert.equal(await p.evaluate(()=>document.activeElement.id),'desk-prefs');
  await open(p);assert.equal(await p.getAttribute('.rooms a[aria-current]','href'),'workspace.html#board','the chosen room opens first');
  await open(p,'#research');await ready(p);assert.equal(await p.getAttribute('.rooms a[aria-current]','href'),'workspace.html#research','an address that names a room wins');
  assert.equal(await attr(p,'deskSpacing'),'compact');assert.equal(await attr(p,'deskLayout'),'stack');await p.waitForSelector('#w-laboratory a');assert(await p.locator('#w-academy').isHidden());
  assert.deepEqual(await p.evaluate(()=>['oa-text-large','oa-reduce-motion','oa-contrast'].map(c=>document.documentElement.classList.contains(c))),[true,true,true]);assert(await wide(p)<=0);await shot(p,'chosen',true);
  assert.deepEqual(await p.evaluate(()=>{const x=JSON.parse(localStorage['oa-prefs']);return [x.lang,x.text,x.motion,x.contrast];}),['en','large','reduced','on'],'shared with the Atlas and the records');
  await prefs(p);await p.click('#w-prefs [data-pref=reset]');assert.equal(await attr(p,'deskSpacing'),'comfortable');assert.equal(await p.isChecked('#w-prefs [name=tool][value=academy]'),true);assert.equal(await p.evaluate(()=>document.documentElement.classList.contains('oa-text-large')),false);
 }),
 run('a setting elsewhere is kept, and damaged settings do no harm',{},{'oa-prefs':{lang:'es',quality:'lite',text:'xl'},'oa-desk-prefs':{first:'javascript:1',hide:'x',spacing:7}},async p=>{
  await open(p);await ready(p);assert.equal(await p.getAttribute('.rooms a[aria-current]','href'),'workspace.html#research');assert.equal(await attr(p,'deskSpacing'),'comfortable');
  await prefs(p);assert.equal(await p.isChecked('#w-prefs [name=text][value=xl]'),true);await p.check('#w-prefs [name=contrast]');
  const x=await p.evaluate(()=>JSON.parse(localStorage['oa-prefs']));assert.deepEqual([x.lang,x.quality,x.text,x.contrast],['es','lite','xl','on']);
 }),
 run('keyboard shortcuts work, stay out of the way of typing and can be turned off',{},SAVED,async p=>{
  const room=()=>p.getAttribute('.rooms a[aria-current]','href');
  await open(p);await ready(p);await p.keyboard.press('3');await p.waitForSelector('#board-question');assert.match(await room(),/#board/);
  await p.focus('#board-question');await p.keyboard.type('1');assert.match(await room(),/#board/);await p.evaluate(()=>document.activeElement.blur());
  await p.keyboard.press('n');await p.waitForSelector('#w-new-name');assert.equal(await p.evaluate(()=>document.activeElement.id),'w-new-name');assert.equal(await p.inputValue('#w-new-name'),'','the letter is not typed into the box');await p.evaluate(()=>document.activeElement.blur());
  await p.keyboard.press('Control+2');assert.match(await room(),/#research/);
  await p.keyboard.press('?');await p.waitForSelector('#w-prefs[open]');await p.keyboard.press('2');assert.match(await room(),/#research/,'not while a window is open');
  await p.uncheck('#w-prefs [name=keys]');await p.keyboard.press('Escape');await p.keyboard.press('3');await p.keyboard.press('?');assert.match(await room(),/#research/);assert.equal(await p.locator('#w-prefs[open]').count(),0);
 }),
 run('documents that were opened are remembered, unless the visitor says no',{},null,async p=>{
  const kept=()=>p.evaluate(()=>JSON.parse(localStorage['oa-recent-documents']||'[]').map(x=>x.id));
  for(const d of ['annie-davis-letter','executive-order-9066','annie-davis-letter']){await p.goto(base+'documents/'+d+'.html');await p.waitForSelector('main.is-ready, .is-ready');}
  assert.deepEqual(await kept(),['annie-davis-letter','executive-order-9066'],'newest first, each once');
  await open(p);await ready(p);assert.equal(await p.locator('[data-part=documents] li').count(),2);await prefs(p);await p.uncheck('#w-prefs [name=recent]');assert.deepEqual(await kept(),[],'turning it off forgets them');
  await p.goto(base+'documents/annie-davis-letter.html');await p.waitForSelector('.is-ready');assert.deepEqual(await kept(),[]);
 }),
 run('light reading for documents, set here or in the reader',{},null,async p=>{
  await open(p);await ready(p);await prefs(p);await p.check('#w-prefs [name=paper]');await p.goto(base+'documents/annie-davis-letter.html');await p.waitForSelector('.is-ready');
  const lum=()=>p.evaluate(()=>{const v=getComputedStyle(document.querySelector('.rd-side')).backgroundColor.match(/[\d.]+/g).map(Number);return v[0];});
  assert(await lum()>200,'paper');assert.equal(await p.getAttribute('[data-do=paper]','aria-pressed'),'true');await shot(p,'reader-light');
  await p.click('[data-do=paper]');assert.equal(await p.evaluate(()=>JSON.parse(localStorage['oa-desk-prefs']).paper),false);assert(await lum()<60,'dark again');
 }),
 run('a backup carries the preferences, and never replaces ones already chosen',{},{...SAVED,'oa-desk-prefs':{spacing:'compact',hide:['academy']}},async p=>{
  await open(p);await ready(p);const [d]=await Promise.all([p.waitForEvent('download'),p.click('[data-desk-action=backup] >> nth=0')]),file=readFileSync(await d.path());
  const load=async()=>{await p.setInputFiles('#desk-import',{name:'b.json',mimeType:'application/json',buffer:file});await p.waitForFunction(()=>/Backup merged/.test(document.querySelector('#desk-status').textContent));};
  const empty=async s=>{await p.evaluate(async s=>{localStorage.clear();localStorage['oa-seeded']=1;if(s)localStorage['oa-desk-prefs']=s;for(const x of await indexedDB.databases())await new Promise(r=>{const q=indexedDB.deleteDatabase(x.name);q.onsuccess=q.onerror=r;});},s);await open(p);await ready(p);};
  await empty('');await load();assert.equal(await attr(p,'deskSpacing'),'compact');assert.equal(await attr(p,'deskHide'),'academy');
  await empty('{"spacing":"comfortable"}');await load();assert.equal(await attr(p,'deskSpacing'),'comfortable');
 }),
 run('records come whole only when they are needed',{},{...SAVED,'oa-saved-sources':['operation-northwoods:s1']},async p=>{
  const got=[];p.on('request',r=>{const m=/data\/(events\.json|records\/[^?]+)/.exec(r.url());if(m)got.push(m[1]);});
  await open(p);await ready(p);assert(!got.includes('events.json'),'the whole archive is not fetched');assert.deepEqual([...new Set(got)].sort(),['records/holocaust.json','records/my-lai-massacre.json','records/operation-northwoods.json']);
  assert(!/n\.d\./.test(await p.textContent('#w-cites')));await p.click('[data-desk-tab=sources]');assert.equal(await p.locator('#desk-items .desk-item:not(.is-gone)').count(),1,'a saved source keeps its title');
  // A record used for the first time arrives before its sentences are shown.
  await p.fill('#ask-q','tuskegee');await p.waitForSelector('#ask-hits a[href*="add=tuskegee-syphilis-study"]');await p.click('#ask-hits a[href*="add=tuskegee-syphilis-study"]');await p.waitForSelector('.find-line');assert(got.includes('records/tuskegee-syphilis-study.json'));
  const full=JSON.parse(readFileSync(new URL('../data/records/tuskegee-syphilis-study.json',import.meta.url),'utf8')),last=full.sections.what_happened.trim().slice(-40).replace(/\s*\[s\d+\]/g,'').slice(-25);assert((await p.textContent('.find-list')).includes(last),'to the last sentence');
  await p.click('[data-room=other-record]');await p.fill('#find-q','watergate');await p.waitForSelector('[data-record=watergate-cover-up]');await p.click('[data-record=watergate-cover-up]');await p.waitForSelector('.find-line');assert(await p.locator('.find-line').count()>8);
  for(const h of ['cases/'+Object.keys(JSON.parse(readFileSync(new URL('../data/cases.json',import.meta.url),'utf8')).cases)[0],'print/research','board','assignments']){await open(p,'#'+h).catch(()=>p.waitForSelector('#paper h1'));}
  assert(!got.includes('events.json'));
 }),
 run('a record that cannot be fetched is never shown cut short',{},SAVED,async p=>{
  await p.route('**/data/records/**',r=>r.abort());await p.route('**/data/events.json*',r=>r.abort());await open(p,'#board&add=holocaust');await p.waitForSelector('.find-title');
  assert.equal(await p.locator('.find-line').count(),0);assert.match(await p.textContent('.find-list'),/could not be loaded/);
 }),
 run('Spanish, and every width',{},{...SAVED,'oa-research-language':'es'},async p=>{
  await open(p);await ready(p);assert.match(await p.textContent('#w-again'),/Continuar mi investigación/);assert.equal(await p.textContent('#desk-prefs'),'Preferencias');await prefs(p);assert(!/Spacing|Shortcuts|Layout/.test(await p.textContent('#w-prefs')));
  for(const w of [320,390,768,1024,1920]){await p.setViewportSize({width:w,height:800});assert(await wide(p)<=0,w+' is too wide');assert(await p.locator('#w-prefs').evaluate(d=>d.scrollWidth<=d.clientWidth+1),w+' dialog');}await p.setViewportSize({width:390,height:800});await shot(p,'prefs-phone');
 })
]);}finally{await browser.close();}
