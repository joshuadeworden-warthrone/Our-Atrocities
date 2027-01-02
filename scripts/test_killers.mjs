// The Stolen Lives section: opening picture, filters, the four counts and the case pages.
// Run: python3 -m http.server 8765 (repo root), then node scripts/test_killers.mjs
import {menuLanguage} from './menu_language.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.OA_BASE||'http://127.0.0.1:8765/';
const {cases}=JSON.parse(readFileSync(new URL('../data/serial-killers.json',import.meta.url)));
const browser=await chromium.launch({args:['--no-sandbox']}),shown=page=>page.locator('.sk-card:visible').count();
const wide=page=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
try{
 await Promise.all([1440,1000,820,390,320].map(async width=>{
  const page=await browser.newPage({viewport:{width,height:844}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'serial-killers.html');await page.waitForSelector('#now-all:visible');
  assert(await wide(page),`no sideways scrolling at ${width}`);assert.equal(await shown(page),9);
  await page.waitForSelector('#sk-name.is-on');const lit=await page.evaluate(()=>{const n=document.getElementById('sk-name').getBoundingClientRect(),s=document.querySelector('.sk-lights').getBoundingClientRect(),w=document.querySelector('.sk-hero .now-intro').getBoundingClientRect(),f=document.querySelector('.is-lit').getBoundingClientRect();return n.left>=0&&n.right<=innerWidth&&n.bottom<=s.top+30&&(n.left>=w.right||n.top>=w.bottom)&&f.left<innerWidth&&f.right>0&&w.bottom<=s.top+30;});
  assert(lit,`the lit name fits at ${width}`);
  const seen=await page.evaluate(()=>{const s=document.querySelector('.sk-hero').getBoundingClientRect();return [...document.querySelectorAll('.sk-lights i')].filter(i=>{const r=i.getBoundingClientRect();const x=r.left+r.width/2,y=r.top+r.height*.3;return x>=0&&x<=innerWidth&&y>=s.top&&y<=s.bottom;}).length;});
  assert(seen>300&&(await page.locator('.sk-hero .now-note').textContent()).includes(`${seen} people`),`every candle the page counts can be seen at ${width}: ${seen}`);
  await page.click('#now-all');assert.equal(await shown(page),cases.length);assert(await wide(page));
  await page.click('.now-tabs [data-status="medical"]');assert.equal(await shown(page),cases.filter(c=>c.kind==='medical').length);assert.match(page.url(),/kind=medical/);
  await page.selectOption('#now-place','Germany');assert.equal(await shown(page),1);
  await page.reload();await page.waitForSelector('.sk-card:visible');assert.equal(await shown(page),1,'the address keeps the filters');
  await page.click('#now-clear');await page.selectOption('#now-outcome','unidentified');assert.equal(await shown(page),cases.filter(c=>c.outcome==='unidentified').length);
  await page.click('#now-clear');await page.fill('#now-q','Konerak');assert.equal(await page.locator('.sk-card:visible h3').first().textContent(),'The Dahmer case','a victim\u2019s name finds the case');
  await page.click('#now-clear');await page.selectOption('#now-how','silent');assert.equal(await shown(page),cases.filter(c=>(c.how||[]).some(h=>h.why==='silent')).length,'a case with several reasons is found by each');
  assert.deepEqual(errors,[]);await page.close();
 }));
 const page=await browser.newPage({viewport:{width:1366,height:900}});
 await page.goto(base+'serial-killers.html');
 // The wall holds every name, and a bright name opens that person's story beside it.
 assert.equal(await page.locator('#sk-wall li').count(),cases.flatMap(c=>c.victims).length);const told=cases.flatMap(c=>c.victims.filter(v=>v.life));assert.equal(await page.locator('#sk-wall .has-life').count(),told.length);
 await page.click('#sk-wall a:text-is("Tryphina Mogotsi")');await page.waitForFunction(()=>document.querySelector('#sk-life h3').textContent.startsWith('Tryphina Mogotsi'));assert.match(await page.textContent('#sk-life p'),/Kids Haven/);assert.match(await page.locator('#sk-life>a').getAttribute('href'),/moses-sithole/);assert.equal(await page.locator('#sk-wall [aria-current]').textContent(),'Tryphina Mogotsi');
 for(let i=0;i<6;i++){const was=await page.textContent('#sk-life h3');await page.click('#sk-another');await page.waitForFunction(w=>document.querySelector('#sk-life h3').textContent!==w,was);}assert.match(page.url(),/serial-killers\.html$/,'no life failed to open');
 // One case at a time in the four numbers, and how long each case went on.
 assert.equal(await page.locator('.sk-rows>li:visible').count(),1);await page.selectOption('#sk-which','henry-lee-lucas');assert.equal(await page.locator('.sk-rows>li:visible .is-claimed circle').count(),600);await page.click('[data-step="1"]');assert.equal(await page.locator('.sk-rows>li:visible h3').textContent(),'The Kemper case');
 assert.equal(await page.locator('.sk-spans li').count(),21);
 await page.setViewportSize({width:390,height:844});assert((await page.locator('.sk-rows>li:visible dt').first().boundingBox()).width>20,'on a phone each number says what it is');await page.setViewportSize({width:1366,height:900});
 assert.equal((await page.locator('h1').textContent()).trim(),'Stolen Lives Serial Killers and the People They Killed');
 assert.deepEqual((await page.locator('main h2').allTextContents()).slice(0,5),['Names Before Killers','The Eternal Flame','The cases','Unheard','The Warnings Missed']);
 assert.equal(await page.locator('.sk-unheard li').count(),6);assert.equal(await page.locator('.sk-unheard li .sk-ref').count()>5,true,'every quote has its source');
 for(const row of await page.locator('.sk-went>ol>li').all()){const n=+await row.locator('b').textContent();assert.equal(await row.locator('.is-on').count(),n);assert(n>0);}
 const sorts=await page.locator('#now-sort option').allTextContents();assert.deepEqual(sorts,['Earliest first','Latest first','Name A\u2013Z'],'no ranking by number of victims');
 const starts=await page.locator('.sk-card').evaluateAll(l=>l.map(c=>c.dataset.id));
 await page.selectOption('#now-sort','latest');assert.equal(await page.locator('.sk-card').first().getAttribute('data-id'),starts.at(-1));
 assert.equal(await page.locator('.sk-page main img,.sk-card img').count(),0,'no portraits of killers');assert.equal(await page.locator('.sk-page img').count(),1,'the one picture is the hall of the Eternal Flame');assert.equal(await page.locator('.sk-page a[href="sanctuary.html#flame"]').count(),2,'the way into the Eternal Flame is here');
 for(const c of cases){
  await page.setViewportSize({width:c.start%2?1366:360,height:850});
  await page.goto(base+`serial-killers/${c.id}.html`);assert(await wide(page),c.id+' fits');
  const order=await page.locator('main h2').allTextContents();assert.equal(order[0],'The people who were killed',c.id+': victims first');
  assert.equal(await page.locator('.sk-count').count(),4);
  assert.equal(await page.locator('.sk-told li').count(),c.victims.filter(v=>v.life).length,c.id+': every life is told');
  assert.equal(await page.locator('.sk-people .sk-told li,.sk-people .sk-named li').count(),c.victims.length+(c.unnamed||0),c.id+': nobody is left out');
  assert.equal(await page.locator('.sk-reason p').count(),(c.how||[]).length);
  const card=await page.evaluate(()=>document.getElementById('sk-card').textContent);for(const v of c.victims)assert(!card.includes(v.name)||c.summary.includes(v.name),c.id+': no victim is named on the share card');
  const broken=await page.evaluate(()=>[...document.querySelectorAll('.sk-ref')].filter(a=>!document.getElementById(a.hash.slice(1))).length);assert.equal(broken,0,c.id+': every citation has its source');
  for(const [k,v] of Object.entries(c.counts))if(v.n)assert.equal(await page.locator(`.sk-count .sk-dots.is-${k} circle`).count(),v.n,c.id+' '+k+': one mark for each person');
 }
 await page.goto(base+'serial-killers.html');await menuLanguage(page);await page.waitForFunction(()=>document.querySelector('h1').textContent.startsWith('Vidas robadas'));
 // The share window, on a case page that has no site.css.
 for(const width of [1366,360]){
  await page.setViewportSize({width,height:800});await page.goto(base+'serial-killers/stephen-port.html');await page.click('#sk-share');await page.waitForSelector('#share-modal img[src]');
  assert.equal(await page.locator('#share-modal h2').textContent(),'Share this case');assert(await wide(page));
  for(const shape of ['story','feed','link']){await page.locator(`#share-modal input[value="${shape}"]`).check({force:true});await page.waitForSelector('#share-modal [data-do="save"]:not([disabled])');}
  await page.keyboard.press('Escape');assert(await page.locator('#share-modal').isHidden());assert.equal(await page.evaluate(()=>document.activeElement.id),'sk-share');
 }
 // Theia: a case is found by its name, another name for it, a typo or a victim, and an ordinary search is left alone.
 await page.goto(base+'index.html');await page.waitForFunction(()=>window.Theia);const ask=q=>page.evaluate(q=>Theia.cases(q).then(l=>l.map(c=>c.id)),q);
 for(const [q,id] of [['Shipman','harold-shipman'],['jack the ripper','whitechapel-1888'],['Chikatillo','andrei-chikatilo'],['Konerak Sinthasomphone','jeffrey-dahmer'],['murders in Bowraville','bowraville']])assert.equal((await ask(q))[0],id,q);
 for(const q of ['serial killers','Stolen Lives'])assert.equal((await ask(q)).length,cases.length,q);assert.deepEqual((await ask('serial killers in Canada')).sort(),cases.filter(c=>c.country==='Canada').map(c=>c.id).sort());
 for(const q of ['Canada','Germany','Holocaust','Vietnam War','massacre','young','park','Emmett Till'])assert.deepEqual(await ask(q),[],q);
 await page.goto(base+'index.html?q=Bowraville');await page.waitForSelector('#library-cases li');assert.match(await page.locator('#library-cases a').first().getAttribute('href'),/bowraville/);
 await page.fill('#library-query','holocaust');await page.waitForFunction(()=>document.getElementById('library-cases').hidden);
 // The Evidence Vault's own Stolen Lives filter: cases only, never counted as records.
 await page.evaluate(()=>localStorage.clear());
 for(const width of [1366,360]){
  await page.setViewportSize({width,height:900});await page.goto(base+'index.html');await page.waitForSelector('.record-card');const records=await page.textContent('#library-count');assert.equal(await page.locator('.murder-card').count(),0);
  await page.click('[data-library-category="killers"]');await page.waitForSelector('.murder-card');assert.equal(await page.textContent('#library-count'),cases.length+' cases');assert(await wide(page));assert.match(page.url(),/category=killers/);
  await page.click('#library-case [data-case="medical"]');assert.equal(await page.textContent('#library-count'),cases.filter(c=>c.kind==='medical').length+' cases');
  await page.goto(base+'index.html?category=killers&how=ignored&country=Canada');await page.waitForSelector('.murder-card');assert.equal(await page.locator('.murder-card').count(),cases.filter(c=>c.country==='Canada'&&(c.how||[]).some(h=>h.why==='ignored')).length);
  await page.goto(base+'index.html?category=killers&q=Konerak');await page.waitForSelector('.murder-card');assert.equal(await page.locator('.murder-card').count(),1);assert.match(await page.locator('.murder-card h3 a').getAttribute('href'),/jeffrey-dahmer/);
  await page.click('.vault-home');await page.waitForSelector('.record-card:not(.murder-card)');assert.equal(await page.textContent('#library-count'),records,'the records are counted as before');
 }
 const plain=await browser.newPage({javaScriptEnabled:false});await plain.goto(base+'serial-killers.html');assert.equal(await shown(plain),cases.length,'every case shows without scripts');
 console.log('Passed the Stolen Lives section.');
}finally{await browser.close();}
