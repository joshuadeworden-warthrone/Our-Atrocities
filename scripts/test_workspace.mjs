// The front of the Research Workspace: search, questions, the shelf, comparing, the marked document, citations and the backup.
// Run: python3 -m http.server 8765 (repo root), then node scripts/test_workspace.mjs. OA_SHOTS=folder saves pictures.
import assert from 'node:assert/strict';
import {readFileSync, existsSync, mkdirSync} from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.OA_BASE||'http://127.0.0.1:8765/',root=new URL('../',import.meta.url),json=p=>JSON.parse(readFileSync(new URL('data/'+p+'.json',root),'utf8')),shots=process.env.OA_SHOTS;
if(shots)mkdirSync(shots,{recursive:true});
// The page's own content names published records only, and every picture is ours, credited and described.
const good=json('good'),byId=Object.fromEntries([...json('events'),...(good.events||good)].map(e=>[e.id,e])),W=json('workspace'),cases=json('cases').cases;
const ids=[...W.questions.flatMap(q=>q.records),...W.starters,W.read.record];for(const id of ids)assert.equal(byId[id]?.status,'published',id);
for(const q of W.questions){assert.equal(q.records.length,4,q.id);for(const k of ['q','q_es','look','look_es'])assert(q[k],q.id+' '+k);}
for(const p of [...W.questions.map(q=>q.photo),W.read.photo,...Object.values(W.cards)]){assert(p.alt&&p.credit&&/^https:/.test(p.link),p.src);assert(existsSync(new URL(p.src,root)),p.src);assert(existsSync(new URL(p.src.replace('.webp','-small.webp'),root)),p.src);}
for(const id of Object.keys(W.cards))assert(cases[id],id);
for(const n of W.read.notes){const [l,t,w,h]=n.box;assert(l>=0&&t>=0&&l+w<=100&&t+h<=100);}
const SAVED={'oa-saved-records':['tuskegee-syphilis-study','holocaust','operation-northwoods','my-lai-massacre','trail-of-tears'],'oa-saved-sources':['operation-northwoods:s1'],'oa-saved-collections':['medical'],'oa-research-notes':{'record:holocaust':'<img src=x onerror=window.bad=1> Who kept the lists?'}};
const browser=await chromium.launch({args:['--no-sandbox']});
const run=async(name,opts,seed,fn)=>{const c=await browser.newContext({viewport:{width:1440,height:900},permissions:['clipboard-read','clipboard-write'],...opts});if(seed)await c.addInitScript(s=>{if(!localStorage['oa-seeded']){localStorage['oa-seeded']=1;for(const k in s)localStorage[k]=JSON.stringify(s[k]);}},{...SAVED,...(seed===true?{}:seed)});const page=await c.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 try{await page.goto(base+'workspace.html');await page.waitForSelector('#desk-items>*');await fn(page);assert.deepEqual(errors,[]);console.log('Passed '+name);}catch(e){e.message=name+': '+e.message;throw e;}finally{await c.close();}};
const wide=p=>p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),shot=async(p,n)=>{if(shots)await p.screenshot({path:`${shots}/${n}.png`,fullPage:true});};
try{await Promise.all([
 run('a first visit has a way in and can save from the search',{},false,async p=>{
  assert(await p.locator('#w-again').isHidden());assert.equal(await p.locator('.w-first li').count(),W.starters.length);assert(await p.locator('#w-cite-do').isHidden());await shot(p,'first-visit');
  await p.fill('#ask-q','my lai');await p.waitForSelector('#ask-hits article');assert.match(await p.textContent('#ask-hits article >> nth=0'),/My Lai/);
  await p.locator('#ask-hits [data-oa-save]').first().click();assert.equal(await p.locator('#desk-items .desk-item').count(),1);assert(await p.locator('#ask-hits').isVisible(),'the search stays open');
  assert.match(await p.textContent('.rooms a >> nth=0'),/1/);assert.match(await p.textContent('#w-cites'),/My Lai Massacre/);
  await p.fill('#ask-q','zzzzqqq');await p.waitForFunction(()=>/No record matches/.test(document.querySelector('#ask-hits').textContent));await p.keyboard.press('Escape');assert(await p.locator('#ask-hits').isHidden());
  await p.fill('#ask-q','flint');await p.keyboard.press('Enter');await p.waitForURL(/index\.html\?q=flint/);
 }),
 run('a question opens a board with its records, once',{},false,async p=>{
  await p.click('[data-w-q="3"]');assert.equal(await p.locator('.w-q:visible').count(),1);await p.click('[data-w-ask="3"]');await p.waitForSelector('#board-question');
  assert.equal(await p.inputValue('#board-question'),W.questions[3].q);assert.equal(await p.locator('.find-row').count(),4);
  await p.click('.rooms a >> nth=0');await p.waitForSelector('#w-again a');assert.match(await p.textContent('#w-again'),new RegExp(W.questions[3].q.replace('?','\\?')));
  await p.click('[data-w-q="3"]');await p.click('[data-w-ask="3"]');await p.waitForSelector('#board-question');assert.equal(await p.locator('#board-pick option').count(),1);
  // Pressing anywhere on the page that is not a control does nothing.
  await p.click('#desk-title');
 }),
 run('the shelf sorts, searches, compares and can undo',{},true,async p=>{
  const titles=()=>p.locator('#desk-items h3').allTextContents(),n=SAVED['oa-saved-records'].length;
  assert.equal((await titles())[0],byId['trail-of-tears'].title,'last saved first');assert.equal(await p.locator('.w-strip button').count(),n);assert.equal(await p.locator('#desk-items img[src="x"]').count(),0);assert.equal(await p.evaluate(()=>window.bad),undefined);
  await p.selectOption('#w-sort','title');assert.deepEqual(await titles(),[...await titles()].sort((a,b)=>a.localeCompare(b)));
  await p.fill('#w-find','kept the lists');assert.equal(await p.locator('#desk-items .desk-item').count(),1,'notes are searched');await p.fill('#w-find','');
  await p.click('[data-w-dot="holocaust"]');assert.equal(await p.evaluate(()=>document.activeElement.id),'w-r-holocaust');
  await p.click('[data-w-drop="record"] >> nth=0');assert.equal(await p.locator('#desk-items .desk-item').count(),n-1);await p.click('#desk-status button');assert.equal(await p.locator('#desk-items .desk-item').count(),n);
  await p.click('[data-w="compare"]');assert.equal(await p.locator('.w-compare tbody tr').count(),9);await p.selectOption('[data-w-side="0"]','my-lai-massacre');assert.match(await p.textContent('.w-compare'),/347 to 504/);assert(!/undefined|null|\[object/.test(await p.textContent('.w-compare')));
  assert.deepEqual(await p.$$eval('[data-w-side]',x=>x.map(y=>y.value)),['my-lai-massacre','trail-of-tears',''],'choosing a record that is already shown swaps the two');await p.selectOption('[data-w-side="2"]','holocaust');assert.equal(await p.evaluate(()=>document.querySelector('[data-w-side="2"]').value),'holocaust');await p.selectOption('[data-w-side="2"]','');await p.click('[data-w="compare"]');
  for(const t of ['sources','collections','notes']){await p.click(`[data-desk-tab=${t}]`);assert.equal(await p.locator('#desk-items .desk-item').count(),1,t);}
  await shot(p,'shelf');
 }),
 run('the document, the citations and the backup',{},true,async p=>{
  for(let i=0;i<W.read.notes.length;i++){await p.click(`[data-w-note="${i}"]`);assert.equal(await p.locator('.w-doc i.is-on').count(),1);assert.equal(await p.locator('.w-notes li p:visible').count(),1);}
  for(const f of ['mla','apa','chicago']){await p.selectOption('#workspace-format',f);assert.equal(await p.locator('#w-cites p').count(),6,f);}
  await p.selectOption('#workspace-format','mla');await p.click('[data-desk-action="copy"]');await p.waitForFunction(()=>/copied/i.test(document.querySelector('#desk-status').textContent));assert.match(await p.evaluate(()=>navigator.clipboard.readText()),/The Holocaust/);
  await p.selectOption('#workspace-format','ris');assert.match(await p.textContent('#w-cites'),/TY  - ELEC/);
  const [a]=await Promise.all([p.waitForEvent('download'),p.click('[data-desk-action="download"]')]);assert.equal(a.suggestedFilename(),'our-atrocities-citations.ris');
  const [d]=await Promise.all([p.waitForEvent('download'),p.click('[data-desk-action="backup"]')]);const file=await d.path();
  await p.evaluate(()=>{localStorage.clear();localStorage['oa-seeded']=1;});await p.reload();await p.waitForSelector('.w-first');await p.setInputFiles('#desk-import',{name:'b.json',mimeType:'application/json',buffer:readFileSync(file)});await p.waitForSelector('#desk-items .desk-item');assert.equal(await p.locator('#desk-items .desk-item').count(),5);
 }),
 run('Spanish and every width',{},{'oa-research-language':'es'},async p=>{
  assert.equal(await p.textContent('#desk-title'),'Espacio de investigación');assert.equal(await p.getAttribute('#ask-q','placeholder'),'Un lugar, un año, un nombre');assert.match(await p.textContent('#w-questions'),/¿Por qué no coinciden/);
  for(const w of [320,360,390,700,768,900,1024,1280,1920]){await p.setViewportSize({width:w,height:900});assert(await wide(p)<=0,w+' is too wide');}
  // Another computer's letters can be wider than these. The row of rooms must scroll inside itself, never push the page.
  await p.addStyleTag({content:'.rooms a{letter-spacing:.08em}'});for(const w of [701,740,768,820,900]){await p.setViewportSize({width:w,height:900});assert(await wide(p)<=0,w+' is too wide with wider letters');}
 }),
 run('a phone',{viewport:{width:390,height:844},isMobile:true,hasTouch:true},true,async p=>{
  assert(await wide(p)<=0);await p.locator('[data-w-q="1"]').tap();const q=await p.locator('[data-w-q="1"]').boundingBox(),a=await p.locator('#w-q-1').boundingBox();assert(Math.abs(q.y+q.height-a.y)<4,'the answer opens under its question');await p.locator('[data-w="compare"]').tap();assert(await wide(p)<=0);await shot(p,'phone');
 }),
 run('the search answers, forgives and finds people',{},false,async p=>{
  const ask=async(q,want)=>{await p.fill('#ask-q',q);await p.waitForFunction(w=>new RegExp(w).test(document.querySelector('#ask-hits').textContent),want);};
  await ask('how many people died at my lai','347 to 504');assert.match(await p.textContent('#ask-hits article >> nth=0'),/My Lai/);await shot(p,'search');
  await ask('tuskeegee','Showing results for');assert.match(await p.textContent('#ask-hits article >> nth=0'),/Tuskegee/);
  await ask('peers inquiry','Peers');assert(await p.locator('#ask-hits mark').count(),'the sentence that matched is shown');
  await ask('anne frank','Anne Frank');await p.waitForSelector('[data-w-person="anne-frank"]');await p.click('[data-w-person="anne-frank"]');assert.equal(await p.getAttribute('[data-w-person="anne-frank"]','aria-pressed'),'true');assert.equal(await p.evaluate(()=>document.activeElement.dataset.wPerson),'anne-frank');
  await p.keyboard.press('Escape');await p.fill('#ask-q','');await p.click('[data-desk-tab=people]');assert.match(await p.textContent('#desk-items .desk-item h3'),/Anne Frank/);assert.match(await p.textContent('#w-cites'),/Anne Frank/);
  await p.click('[data-w-drop=person]');assert.equal(await p.locator('#desk-items .desk-item').count(),0);await p.click('#desk-status button');assert.equal(await p.locator('#desk-items .desk-item').count(),1);
  // The evidence board finds what is inside a record, not only its title.
  await p.goto(base+'workspace.html#board');await p.waitForSelector('#find-q');await p.fill('#find-q','hugh thompson helicopter');await p.waitForFunction(()=>/My Lai/.test(document.querySelector('#find-hits').textContent));
 }),
 run('projects hold part of the shelf, and one document gathers it',{},true,async p=>{
  const rows=()=>p.locator('#desk-items .desk-item').count();
  await p.click('[data-w=name]');await p.fill('#w-new-name','<b>Medicine</b>');await p.keyboard.press('Enter');assert.equal(await p.evaluate(()=>document.activeElement.id),'w-p-about');assert.equal(await rows(),0);
  await p.fill('#w-p-about','Who gave consent?');await p.check('.w-many [data-w-put="record:tuskegee-syphilis-study"]');assert.equal(await rows(),1);await p.check('.w-many [data-w-put="record:holocaust"]');assert.equal(await rows(),2);
  assert.equal(await p.locator('#w-cites p').count(),2,'citations follow the project');assert.equal(await p.textContent('[data-desk-tab=notes] span'),'1');
  // Saving while the project is open puts the record in it.
  await p.fill('#ask-q','watergate');await p.waitForSelector('#ask-hits [data-save-key="watergate-cover-up"]');await p.click('#ask-hits [data-save-key="watergate-cover-up"]');await p.fill('#ask-q','');assert.equal(await rows(),3);await shot(p,'project');
  await p.reload();await p.waitForSelector('#desk-items .desk-item');assert.equal(await rows(),3,'the project stays open');
  await p.click('#w-paper a');await p.waitForSelector('#paper h1');const doc=await p.textContent('#paper');assert.equal(await p.textContent('#paper h1'),'<b>Medicine</b>');assert.equal(await p.locator('#paper h1 b').count(),0);
  assert.match(doc,/Who gave consent\?/);assert.match(doc,/Who kept the lists\?/);assert.match(doc,/Works Cited/);assert(!/My Lai/.test(doc));assert(!/undefined|\[object|\[s\d/.test(doc));assert.equal(await p.locator('#paper .p-item').count(),3);await shot(p,'document');
  await p.selectOption('#paper-style','apa');assert.match(await p.textContent('#paper'),/References/);await p.click('.paper-bar a');await p.waitForSelector('#desk-items .desk-item');assert.equal(await rows(),3);
  await p.locator('.w-in summary').first().click();await p.locator('.w-in input').first().click();assert.equal(await rows(),2);
  await p.click('[data-w=drop-project]');assert.equal(await rows(),6,'nothing on the shelf is lost');await p.click('#desk-status button');assert.equal(await rows(),2);
  await p.selectOption('#w-project','');assert.equal(await rows(),6);assert.equal(await p.locator('.w-in input:checked').count(),2);
  await p.click('#w-paper a');await p.waitForSelector('#paper h1');assert.match(await p.textContent('#paper'),/My Lai/);assert.equal(await p.evaluate(()=>window.bad),undefined);
 }),
 run('the reminder to save a backup',{},true,async p=>{
  assert(await p.locator('#w-remind').isVisible());assert.match(await p.textContent('#w-remind'),/only in this browser: 8 things/);assert.match(await p.textContent('#w-since'),/No backup/);await shot(p,'reminder');
  await Promise.all([p.waitForEvent('download'),p.click('#w-remind [data-desk-action=backup]')]);assert(await p.locator('#w-remind').isHidden());assert.match(await p.textContent('#w-since'),/Nothing has changed since/);
  await p.locator('.w-note summary').first().click();await p.locator('.w-note textarea').first().fill('A new thought');assert.match(await p.textContent('#w-since'),/1 thing has changed since/);
  const kept=await p.evaluate(()=>localStorage['oa-last-backup']);assert(!/thought|holocaust/.test(kept),'only fingerprints are kept');
  await p.evaluate(()=>localStorage.removeItem('oa-last-backup'));await p.reload();await p.waitForSelector('#w-remind [data-w=later]');await p.click('[data-w=later]');await p.reload();await p.waitForSelector('#desk-items .desk-item');assert(await p.locator('#w-remind').isHidden(),'quiet for a week');
 }),
 run('an iPhone is told that Safari can delete the work',{userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',viewport:{width:390,height:844},isMobile:true,hasTouch:true},true,async p=>{
  assert.match(await p.textContent('#w-remind'),/seven days/);await p.locator('[data-w=name]').tap();await p.fill('#w-new-name','Phone project');await p.locator('#w-new .primary').tap();assert(await wide(p)<=0);await p.locator('.w-many input').first().check();assert.equal(await p.locator('#desk-items .desk-item').count(),1);await shot(p,'phone-project');
  await p.fill('#ask-q','anne frank');await p.waitForSelector('.ask-people li');assert(await wide(p)<=0);await shot(p,'phone-search');await p.goto(base+'workspace.html#print/research');await p.waitForSelector('#paper h1');assert(await wide(p)<=0);await shot(p,'phone-document');
 }),
 run('the Academy has its place: every open lesson, in both languages, and nothing saved changes',{},true,async p=>{const before=await p.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));await p.waitForSelector('#w-academy .w-lessons a');const open=(await(await fetch(base+'data/academy.json')).json()).lessons.filter(l=>l.state==='open');assert.equal(await p.locator('#w-academy .w-lessons a').count(),open.length);for(const l of open){assert.equal(await p.locator('#w-academy a[href="academy/'+l.id+'.html"] b').textContent(),l.title.en);assert.equal((await fetch(base+'academy/'+l.id+'.html')).status,200,l.id);}assert.equal(await p.locator('#w-academy a[href="academy.html"]').count(),1);assert(await p.evaluate(()=>{const a=document.getElementById('w-academy'),q=document.getElementById('w-questions'),s=document.querySelector('.w-shelf');return q.compareDocumentPosition(a)&4&&a.compareDocumentPosition(s)&4;}),'between the questions and the shelf');assert.equal(await p.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort())),before,'saved work untouched');await p.evaluate(()=>localStorage.setItem('oa-research-language','"es"'));await p.reload();await p.waitForSelector('#w-academy .w-lessons a');assert.equal(await p.locator('#w-academy h2').textContent(),'Academia de Alfabetización Histórica');assert.equal(await p.locator('#w-academy .w-lessons b >> nth=0').textContent(),open[0].title.es);await p.setViewportSize({width:320,height:700});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'fits a small phone');}),
 run('the comparison laboratory has its place beside the Academy, in both languages, and nothing saved changes',{},true,async p=>{
  const before=await p.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));await p.waitForSelector('#w-laboratory .w-cases a');const list=(await(await fetch(base+'data/comparisons.json')).json()).comparisons;assert.equal(await p.locator('#w-laboratory .w-cases a').count(),list.length);
  assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('section[id]')].map(s=>s.id).filter(i=>/w-(academy|laboratory)/.test(i))),['w-academy','w-laboratory']);
  for(const x of list){const a=p.locator('#w-laboratory a[href="compare/'+x.id+'.html"]');assert.equal(await a.locator('b').textContent(),x.title.en);assert.deepEqual(await a.locator('q').allTextContents(),x.front.map(s=>s.words.en));assert.equal((await fetch(base+'compare/'+x.id+'.html')).status,200,x.id);}
  assert(await wide(p)<=0);await shot(p,'laboratory');assert.equal(await p.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort())),before,'saved work untouched');await p.evaluate(()=>localStorage.setItem('oa-research-language','"es"'));await p.reload();await p.waitForFunction(t=>document.querySelector('#w-laboratory b')?.textContent===t,list[0].title.es);assert.match(await p.textContent('#w-laboratory'),/Ponga dos relatos/);
  await p.setViewportSize({width:320,height:700});assert(await wide(p)<=0);await shot(p,'laboratory-phone');
  await p.locator('#w-laboratory .w-cases a').first().click();await p.waitForSelector('.cmp-bench:not([hidden])');assert.match(p.url(),/compare\//);}),
 run('other rooms never show the opening photo',{},false,async p=>{for(const h of ['cases','board','assignments']){await p.goto('about:blank');await p.goto(base+'workspace.html#'+h,{waitUntil:'commit'});await p.waitForSelector('.desk-hero');assert(await p.locator('.w-photo').isHidden(),h);}await p.click('.rooms a >> nth=0');await p.waitForSelector('#w-questions ol');assert(await p.locator('.w-photo').isVisible());})
]);}finally{await browser.close();}
