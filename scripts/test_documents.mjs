// The Historical Document Reader: every page fits every width in both languages and reads whole without scripts; a line and its place on the scan lead to each other;
// zoom works by button, key, wheel and two fingers; a visitor's note is kept, removed, put back, shown in the Research Workspace and carried by its backup; nothing is sent.
// Run: python3 -m http.server 8765 (repo root), then node scripts/test_documents.mjs
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.OA_BASE||'http://127.0.0.1:8765/',at=p=>new URL('../'+p,import.meta.url),list=JSON.parse(readFileSync(at('data/documents.json'))).documents;
const docs=list.map(d=>JSON.parse(readFileSync(at(`data/documents/${d.id}.json`)))),browser=await chromium.launch({executablePath:process.env.OA_CHROMIUM||undefined,args:['--no-sandbox']});
const spanish=()=>localStorage.setItem('oa-research-language','"es"'),still=page=>page.waitForTimeout(80);
const zoomOf=page=>page.evaluate(()=>new DOMMatrix(getComputedStyle(document.querySelector('.rd-sheet.is-on')).transform).a);
// The middle of the lit place, and whether it is on view inside the stage.
const lamp=page=>page.evaluate(()=>{const l=document.querySelector('.rd-lamp.is-on'),s=document.getElementById('rd-stage').getBoundingClientRect();if(!l)return null;const r=l.getBoundingClientRect();return {in:r.left>=s.left-8&&r.right<=s.right+8&&r.top>=s.top-8&&r.bottom<=s.bottom+8,x:r.x+r.width/2,y:r.y+r.height/2};});
async function widths(path,lang){
 const context=await browser.newContext({reducedMotion:'reduce'}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));if(lang==='es')await page.addInitScript(spanish);
 for(const width of [1920,1440,1000,820,390,320]){
  await page.setViewportSize({width,height:844});await page.goto(base+path);
  for(const tab of path==='documents.html'?['']:['read','closer','try','mine']){
   if(tab)await page.click('#tab-'+tab);
   const bad=await page.evaluate(()=>[document.documentElement.scrollWidth>innerWidth?'page':'',...[...document.querySelectorAll('main :is(h1,h2,h3,b,p,button)')].filter(e=>e.offsetParent&&e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline').map(e=>e.textContent)].filter(Boolean));
   assert.deepEqual(bad,[],`${path} ${tab} at ${width} in ${lang}: something runs out of its column`);
  }
 }
 if(lang==='es')assert.equal(await page.evaluate(()=>[...document.querySelectorAll('main [data-es]')].filter(e=>e.textContent!==e.dataset.es&&e.id!=='rd-copy').length),0,`${path}: every text is in Spanish`);
 assert.deepEqual(errors,[]);await context.close();
}
async function reads(d){
 const context=await browser.newContext({viewport:{width:1280,height:800},reducedMotion:'reduce'}),page=await context.newPage(),out=[];page.on('request',r=>{if(!r.url().startsWith(base)&&!r.url().startsWith('data:'))out.push(r.url());});
 const large=[];page.on('request',r=>{if(/assets\/documents\//.test(r.url())&&!/-small/.test(r.url()))large.push(r.url());});
 await page.goto(base+`documents/${d.id}.html`);await still(page);assert.equal(large.length,0,'the large scan waits until someone looks closer');
 // Every line lights its own place, fully on view, and pressing that place finds the line again.
 for(let i=0;i<d.pages.length;i++)for(let n=0;n<d.pages[i].lines.length;n+=4){
  const line=page.locator(`.rd-line[data-page="${i}"][data-n="${n}"]`);await line.click();const l=await lamp(page);assert(l&&l.in,`${d.id} page ${i+1} line ${n+1}: the lit place is on view`);
  await page.evaluate(()=>document.querySelector('.rd-sheet.is-on').parentNode.scrollIntoView({block:'nearest'}));const p=await lamp(page);await page.mouse.click(p.x,p.y);
  assert(await line.evaluate(e=>e.classList.contains('is-lit')),`${d.id} page ${i+1} line ${n+1}: pressing the scan finds the line`);
 }
 assert(large.length>0,'the large scan came');
 for(const b of await page.locator('.rd-means').all()){await b.click();assert(await b.evaluate(e=>e.classList.contains('is-lit')));assert((await lamp(page)).in);}
 await page.click('#tab-closer');for(const b of await page.locator('#closer .rd-ask').all()){await b.click();assert.equal(await b.getAttribute('aria-expanded'),'true');assert((await lamp(page)).in);assert.equal(await page.locator('.rd-say:visible').count(),1);}
 // Reading it yourself: the same words agree, other words are marked, never as a mistake counted.
 await page.click('#tab-try');const ours=await page.evaluate(()=>[...document.querySelectorAll('.rd-line')].find(e=>!/^[-\s\d]*$/.test(e.textContent)).textContent);
 await page.fill('#rd-type',ours.toUpperCase());await page.click('[data-try=compare]');assert.equal(await page.locator('#rd-said mark').count(),0);
 await page.fill('#rd-type','xyz');await page.click('[data-try=compare]');assert(await page.locator('#rd-said mark').count()>0);
 await page.click('[data-try="1"]');assert.equal(await page.inputValue('#rd-type'),'');await page.click('[data-try="0"]');assert.equal(await page.inputValue('#rd-type'),'xyz','what you typed waits for you');
 assert.deepEqual(out,[],'nothing is asked of another site');await context.close();
}
async function zooms(){
 const context=await browser.newContext({viewport:{width:1280,height:800},reducedMotion:'reduce'}),page=await context.newPage();await page.goto(base+`documents/${docs[0].id}.html`);await still(page);
 assert.equal(await zoomOf(page),1);await page.click('[data-do=in]');assert(await zoomOf(page)>1.4);await page.click('[data-do=fit]');assert.equal(await zoomOf(page),1);
 await page.focus('#rd-stage');await page.keyboard.press('+');assert(await zoomOf(page)>1.3);await page.keyboard.press('0');assert.equal(await zoomOf(page),1);
 await page.evaluate(()=>document.querySelector('.rd-desk').scrollIntoView());const s=await page.locator('#rd-stage').boundingBox(),y0=await page.evaluate(()=>scrollY);await page.mouse.move(s.x+200,s.y+200);
 await page.mouse.wheel(0,100);await page.waitForTimeout(150);assert.equal(await zoomOf(page),1,'the plain wheel does not zoom');assert(await page.evaluate(()=>scrollY)>y0,'the plain wheel scrolls the page');
 await page.keyboard.down('Control');await page.mouse.wheel(0,-60);await page.keyboard.up('Control');await still(page);assert(await zoomOf(page)>1.2,'control and wheel zoom');
 await page.click('[data-do=ink]');assert(await page.locator('#rd-stage.is-ink').count());await context.close();
 const phone=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),p=await phone.newPage();await p.goto(base+`documents/${docs[1].id}.html`);await still(p);
 await p.evaluate(()=>document.querySelector('.rd-desk').scrollIntoView({behavior:'instant'}));await still(p);const b=await p.locator('#rd-stage').boundingBox(),cx=b.x+b.width/2,cy=b.y+b.height/2,cdp=await phone.newCDPSession(p),two=(g,type)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:cx-g,y:cy,id:1},{x:cx+g,y:cy,id:2}]});
 await two(20,'touchStart');for(const g of [30,45,60])await two(g,'touchMove');await two(0,'touchEnd');assert(await zoomOf(p)>2,'two fingers zoom');
 // On a phone the scan stays above while the text moves under it.
 await p.locator('.rd-means').nth(6).scrollIntoViewIfNeeded();const top=await p.locator('.rd-scan').boundingBox();assert(top.y>=0&&top.y+top.height<844*.65,'the scan stays on view and leaves room for the text');await phone.close();
}
async function notes(){
 const context=await browser.newContext({viewport:{width:1280,height:900},reducedMotion:'reduce',acceptDownloads:true}),page=await context.newPage(),d=docs[0],kept=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('oa-research-notes')||'{}'));
 await page.goto(base);await page.evaluate(()=>localStorage.setItem('oa-research-notes',JSON.stringify({'record:holocaust':'mine'})));
 await page.goto(base+`documents/${d.id}.html`);await page.click('#tab-mine');await page.click('[data-pin=scan]');await page.click('.rd-sheet.is-on',{position:{x:150,y:200}});
 assert.equal(Object.keys(await kept()).length,1,'an empty note is not kept');await page.keyboard.type('Who is the mistress?');
 const key=Object.keys(await kept()).find(k=>k.startsWith('document:'));assert.match(key,new RegExp(`^document:${d.id}#1,[\\d.]+,[\\d.]+$`));assert.equal((await kept())['record:holocaust'],'mine','other notes are untouched');
 await page.reload();await page.click('#tab-mine');assert.equal(await page.inputValue('#rd-mine textarea'),'Who is the mistress?');assert.equal(await page.locator('.rd-mark.is-own').count(),1);
 await page.click('[data-pin=drop]');assert(!(key in await kept()));await page.click('[data-pin=undo]');assert.equal((await kept())[key],'Who is the mistress?');
 // A note from the keyboard alone: light a line, then put the note on it.
 await page.click('#rd-mine [data-pin=see]');await page.focus('[data-pin=lit]');await page.keyboard.press('Enter');await page.keyboard.type('Second');assert.equal(Object.keys(await kept()).length,3);
 // The workspace
 await page.goto(base+'workspace.html');await page.waitForSelector('#w-documents:not([hidden])');assert.equal(await page.locator('.w-papers li').count(),list.length);
 await page.getByRole('button',{name:/^Notes/}).or(page.getByRole('tab',{name:/^Notes/})).first().click();
 const link=page.locator(`#desk-items a[href="documents/${key.slice(9).replace('#','.html#my-')}"]`);assert.match(await link.textContent(),new RegExp(d.title.en));
 const [file]=await Promise.all([page.waitForEvent('download'),page.locator('[data-desk-action=backup]').first().click()]),saved=readFileSync(await file.path(),'utf8');assert(key in JSON.parse(saved).notes);
 await link.click();await page.waitForSelector('.rd-lamp.is-on');assert(await page.locator('#mine').isVisible(),'a note in the workspace opens at its place');
 await page.goto(base+'workspace.html#print/research');await page.waitForFunction(()=>/Who is the mistress/.test(document.body.innerText));assert.match(await page.locator('#paper').innerText(),new RegExp(d.title.en+', page 1'),'the printed research names the document');await context.close();
 const other=await browser.newContext(),q=await other.newPage();await q.goto(base+'workspace.html');await q.locator('input[type=file]').first().setInputFiles({name:'b.json',mimeType:'application/json',buffer:Buffer.from(saved)});
 await q.waitForFunction(k=>k in JSON.parse(localStorage.getItem('oa-research-notes')||'{}'),key);await other.close();
}
async function bare(d){
 const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}}),page=await context.newPage();await page.goto(base+`documents/${d.id}.html`);
 assert.equal(await page.locator('.rd-sheet:visible').count(),d.pages.length);assert.equal(await page.locator('.rd-line:visible').count(),d.pages.flatMap(p=>p.lines).length);assert.equal(await page.locator('.rd-say:visible').count(),d.notes.length);
 assert.equal(await page.locator('#try:visible,#mine:visible,#rd-bar:visible').count(),0,'nothing that needs scripts is offered');await context.close();
}
try{
 for(const d of docs)assert(readFileSync(at(`events/${d.record}.html`),'utf8').includes(`href="documents/${d.id}.html"`),`${d.record} does not link to ${d.id}`);
 const jobs=[zooms,notes,...docs.flatMap(d=>[()=>reads(d),()=>bare(d)]),...['documents.html',...docs.map(d=>`documents/${d.id}.html`)].flatMap(p=>['en','es'].map(l=>()=>widths(p,l)))];
 const work=async()=>{while(jobs.length)await jobs.shift()();};await Promise.all([work(),work(),work()]);
 console.log(`Document reader: ${docs.length} documents zoom, read, translate and take notes at every width, in both languages`);
}finally{await browser.close();}
