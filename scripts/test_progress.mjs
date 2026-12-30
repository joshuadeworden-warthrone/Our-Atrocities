// Acts of Humanity: its opening picture, the chart of dots, the answers, the people and the filter bar it shares with the Now page.
// Run: python3 -m http.server 8765 (repo root), then node scripts/test_progress.mjs
import {menuLanguage} from './menu_language.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.OA_BASE||'http://127.0.0.1:8765/';
const json=f=>JSON.parse(readFileSync(new URL('../data/'+f,import.meta.url)));
const total=json('good.json').length,cfg=json('progress-front.json');
const browser=await chromium.launch({args:['--no-sandbox']});
const shown=page=>page.locator('.now-card:visible').count();
try{
 for(const width of [1920,1440,1000,820,390,320]){
  const page=await browser.newPage({viewport:{width,height:844}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'progress.html');await page.waitForSelector('#now-all:visible');
  const wide=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
  assert(await wide(),`no sideways scrolling at ${width}`);
  assert.equal(await page.locator('.act-lane .now-pin').count(),total,'one dot for each act');assert.equal(await shown(page),9);
  assert.equal(await page.locator('.act-waits>ol>li').count(),cfg.answered.length);assert.equal(await page.locator('.act-people li').count(),cfg.people.length);
  assert.equal(await page.locator('main aside,main dialog').count(),0,'no side panel');
  const box=await page.locator('.now-refine').boundingBox(),grid=await page.locator('.now-grid').boundingBox();
  assert(box.y+box.height<=grid.y&&Math.abs(box.width-grid.width)<2,'the filter bar sits above the cards, at their full width');
  // The words over the opening picture never touch its caption.
  const [words,caption]=await Promise.all(['.now-note','.act-caption'].map(s=>page.locator(s).first().boundingBox()));
  assert(words.y+words.height<=caption.y+1||words.x+words.width<=caption.x,`the caption is clear of the words at ${width}`);
  await page.click('#now-all');assert.equal(await shown(page),total);assert(await wide());
  await page.click('.now-tabs [data-status="justice"]');
  const tab=Number(await page.locator('.now-tabs [data-status="justice"] b').textContent());
  assert.equal(await shown(page),tab);assert.match(page.url(),/group=justice/);
  await page.selectOption('#now-answers','harm');const harm=Number(await page.locator('.now-tabs [data-status="justice"] b').textContent());assert(harm>0&&harm<tab);
  await page.reload();await page.waitForSelector('.now-card:visible');assert.equal(await shown(page),harm,'the address keeps the filters');
  await page.click('#now-clear');await page.selectOption('#now-sort','oldest');assert.match(await page.locator('.now-card:visible').first().textContent(),/1787/);
  await page.fill('#now-q','thalidomide');assert.equal(await shown(page),1);
  await page.fill('#now-q','zzzz');assert.equal(await page.locator('#now-vault').getAttribute('href'),'index.html?q=zzzz');
  assert.deepEqual(errors,[]);await page.close();
 }
 const page=await browser.newPage({viewport:{width:1366,height:900}});
 // Every dot opens its card, and no card runs off the side of the screen.
 await page.goto(base+'progress.html');
 const off=await page.evaluate(()=>[...document.querySelectorAll('.act-lane .now-tip')].filter(t=>{const r=t.getBoundingClientRect();return r.left<0||r.right>innerWidth;}).map(t=>t.textContent));
 assert.deepEqual(off,[]);
 const pin=page.locator('.act-lane .now-pin').nth(40);await pin.hover();assert.equal(await pin.evaluate(p=>getComputedStyle(p.nextElementSibling).visibility),'visible');
 // The years beside each wait add up.
 for(const [i,n] of [...cfg.answered].sort((a,b)=>a.answer-a.to-b.answer+b.to).entries()){
  const text=await page.locator('.act-wait').nth(i).textContent();assert.match(text,n.answer===n.to?/same year/:new RegExp(`^${n.answer-n.to} years`));}
 // A row's name filters the records, and so does a collection. An act in two collections shows in both.
 await page.click('.act-lanes [data-status="relief"]');await page.waitForFunction(()=>/group=relief/.test(location.search));
 const acts=json('good.json'),held=k=>acts.filter(a=>[a.collection,...a.also_in||[]].includes(k)).length;
 assert.equal(await page.locator('.act-shelf').count(),8);
 for(const k of ['courage','memory']){
  await page.goto(base+'progress.html');await page.click(`.act-shelf[data-status="${k}"]`);await page.waitForFunction(k=>location.search.includes('group='+k),k);
  if(await page.locator('#now-all').isVisible())await page.click('#now-all');assert.equal(await shown(page),held(k));
  assert.equal(await page.locator('.act-about:visible').count(),1);assert.equal(await page.locator('.now-card:visible[data-id="memorial-russia"]').count(),1);}
 // The World Peace Foundation counted 43 campaigns.
 assert.equal(cfg.endings.kinds.reduce((n,k)=>n+k.count,0),43);assert.equal(await page.locator('.act-endings>li').count(),3);
 // From a filtered view to a record and back.
 await page.goto(base+'progress.html?group=science');await page.locator('.now-card:visible h3 a').first().click();await page.waitForURL(/events\//);
 await page.click('#record-back');await page.waitForURL(/progress\.html\?group=science/);
 // Links to the old library view still work.
 for(const [old,now] of [['progress.html?category=covert','index.html?category=covert'],['progress.html?country=Japan','index.html?country=Japan&category=good']]){
  await page.goto('about:blank');await page.goto(base+old,{waitUntil:'commit'});const want=new URL(base+now);
  await page.waitForURL(u=>u.pathname===want.pathname&&[...want.searchParams].every(([k,v])=>u.searchParams.get(k)===v),{timeout:10000,waitUntil:'commit'});}
 await page.goto(base+'progress.html');await menuLanguage(page);await page.waitForFunction(()=>document.querySelector('h1').textContent==='Actos de humanidad');
 const plain=await browser.newPage({javaScriptEnabled:false});await plain.goto(base+'progress.html');assert.equal(await shown(plain),total,'every act shows without scripts');
 console.log('Passed Acts of Humanity.');
}finally{await browser.close();}
