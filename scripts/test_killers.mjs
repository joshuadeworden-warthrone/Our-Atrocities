// The Serial Killers section: opening picture, filters, the four counts and the case pages.
// Run: python3 -m http.server 8765 (repo root), then node scripts/test_killers.mjs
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
  await page.waitForSelector('#sk-name.is-on');const lit=await page.evaluate(()=>{const n=document.getElementById('sk-name').getBoundingClientRect(),s=document.querySelector('.sk-sky').getBoundingClientRect(),w=document.querySelector('.sk-hero .now-note').getBoundingClientRect();return n.left>=0&&n.right<=innerWidth&&n.top>=s.top&&n.bottom<=s.bottom&&(n.left>w.right||n.top>w.bottom||n.bottom<w.top);});
  assert(lit,`the lit name fits at ${width}`);
  const seen=await page.evaluate(()=>{const s=document.querySelector('.sk-hero').getBoundingClientRect();return [...document.querySelectorAll('.sk-lights i')].filter(i=>{const r=i.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=s.top&&r.bottom<=s.bottom;}).length;});
  assert(seen>200&&(await page.locator('.sk-hero .now-note').textContent()).includes(`${seen} people`),`every light the page counts can be seen at ${width}: ${seen}`);
  await page.click('#now-all');assert.equal(await shown(page),cases.length);assert(await wide(page));
  await page.click('.now-tabs [data-status="medical"]');assert.equal(await shown(page),cases.filter(c=>c.kind==='medical').length);assert.match(page.url(),/kind=medical/);
  await page.selectOption('#now-place','Germany');assert.equal(await shown(page),1);
  await page.reload();await page.waitForSelector('.sk-card:visible');assert.equal(await shown(page),1,'the address keeps the filters');
  await page.click('#now-clear');await page.selectOption('#now-outcome','unidentified');assert.equal(await shown(page),cases.filter(c=>c.outcome==='unidentified').length);
  await page.click('#now-clear');await page.fill('#now-q','Konerak');assert.equal(await page.locator('.sk-card:visible h3').first().textContent(),'The Dahmer case','a victim\u2019s name finds the case');
  assert.deepEqual(errors,[]);await page.close();
 }));
 const page=await browser.newPage({viewport:{width:1366,height:900}});
 await page.goto(base+'serial-killers.html');
 const sorts=await page.locator('#now-sort option').allTextContents();assert.deepEqual(sorts,['Earliest first','Latest first','Name A\u2013Z'],'no ranking by number of victims');
 const starts=await page.locator('.sk-card').evaluateAll(l=>l.map(c=>c.dataset.id));
 await page.selectOption('#now-sort','latest');assert.equal(await page.locator('.sk-card').first().getAttribute('data-id'),starts.at(-1));
 assert.equal(await page.locator('.sk-page main img,.sk-card img').count(),0,'no portraits of killers');
 for(const c of cases){
  await page.setViewportSize({width:c.start%2?1366:360,height:850});
  await page.goto(base+`serial-killers/${c.id}.html`);assert(await wide(page),c.id+' fits');
  const order=await page.locator('main h2').allTextContents();assert.equal(order[0],'The people who were killed',c.id+': victims first');
  assert.equal(await page.locator('.sk-count').count(),4);
  const broken=await page.evaluate(()=>[...document.querySelectorAll('.sk-ref')].filter(a=>!document.getElementById(a.hash.slice(1))).length);assert.equal(broken,0,c.id+': every citation has its source');
  for(const [k,v] of Object.entries(c.counts))if(v.n)assert.equal(await page.locator(`.sk-count .sk-dots.is-${k} circle`).count(),v.n,c.id+' '+k+': one mark for each person');
 }
 await page.goto(base+'serial-killers.html');await page.selectOption('#now-language','es');await page.waitForFunction(()=>document.querySelector('h1').textContent==='Asesinos en serie');
 const plain=await browser.newPage({javaScriptEnabled:false});await plain.goto(base+'serial-killers.html');assert.equal(await shown(plain),cases.length,'every case shows without scripts');
 console.log('Passed the Serial Killers section.');
}finally{await browser.close();}
