// The Now page: its map, updates, dates, court cases and the filter bar over the records.
// Run: python3 -m http.server 8765 (repo root), then node scripts/test_now.mjs
import {menuLanguage} from './menu_language.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.OA_BASE||'http://127.0.0.1:8765/';
const json=f=>JSON.parse(readFileSync(new URL('../data/'+f,import.meta.url)));
const patches=json('current-patches.json'),good=json('good.json');
const total=[...json('events.json'),...(good.events||good)].filter(e=>(patches[e.id]?.current||e.current)?.status).length;
const browser=await chromium.launch({args:['--no-sandbox']});
const shown=page=>page.locator('.now-card:visible').count();
try{
 for(const width of [1440,1000,820,390,320]){
  const page=await browser.newPage({viewport:{width,height:844}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'now.html');await page.waitForSelector('#now-all:visible');
  const wide=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
  assert(await wide(),`no sideways scrolling at ${width}`);
  assert.equal(await page.locator('.now-pin').count(),total);assert.equal(await shown(page),9);
  assert.equal(await page.locator('.now-page aside,.now-page dialog').count(),0,'no side panel');
  const box=await page.locator('.now-refine').boundingBox(),grid=await page.locator('.now-grid').boundingBox();
  assert(box.y+box.height<=grid.y&&Math.abs(box.width-grid.width)<2,'the filter bar sits above the cards, at their full width');
  await page.click('#now-all');assert.equal(await shown(page),total);assert(await wide());
  await page.click('.now-tabs [data-status="in-court"]');
  const tab=Number(await page.locator('.now-tabs [data-status="in-court"] b').textContent());
  assert.equal(await shown(page),tab);assert.match(page.url(),/status=in-court/);
  await page.selectOption('#now-region','Asia');const asia=await shown(page);assert(asia>0&&asia<tab);
  await page.reload();await page.waitForSelector('.now-card:visible');assert.equal(await shown(page),asia,'the address keeps the filters');
  await page.click('#now-clear');await page.fill('#now-q','rohingya');assert.equal(await page.locator('.now-card:visible h3').first().textContent(),'Rohingya genocide');
  await page.fill('#now-q','zzzz');assert(await page.locator('#now-vault').isVisible());assert.equal(await page.locator('#now-vault').getAttribute('href'),'index.html?q=zzzz');
  assert.deepEqual(errors,[]);await page.close();
 }
 const page=await browser.newPage({viewport:{width:1366,height:900}});
 // A mark opens its card, and no card is cut off by the edge of the map.
 await page.goto(base+'now.html');
 for(const pin of await page.locator('.now-pin').all()){
  await pin.hover();const tip=await pin.evaluate(p=>{const r=p.nextElementSibling.getBoundingClientRect(),h=document.querySelector('.now-hero').getBoundingClientRect();return {ok:r.left>=0&&r.right<=innerWidth&&r.top>=h.top-1&&r.bottom<=h.bottom+1,seen:getComputedStyle(p.nextElementSibling).visibility};});
  assert(tip.ok&&tip.seen==='visible','map card fits: '+await pin.getAttribute('aria-label'));
 }
 // Dates that have passed hide themselves.
 await page.clock.setFixedTime(new Date('2027-05-15T12:00:00'));await page.reload();await page.waitForSelector('#now-all:visible');
 assert.equal(await page.locator('.now-next li:visible').count(),json('now-front.json').next.filter(n=>n.until>='2027-05-15').length);
 // From a filtered view to a record and back.
 await page.goto(base+'now.html?status=recent');await page.locator('.now-card:visible h3 a').first().click();await page.waitForURL(/events\//);
 await page.click('#record-back');await page.waitForURL(/now\.html\?status=recent/);
 // Links to the old library view still work.
 for(const [old,now] of [['now.html?category=covert','index.html?category=covert'],['now.html?country=Sudan','index.html?country=Sudan&category=now'],['now.html?category=now&sort=updates','now.html']]){
  await page.goto('about:blank');await page.goto(base+old,{waitUntil:'commit'});const want=new URL(base+now);
  await page.waitForURL(u=>u.pathname===want.pathname&&[...want.searchParams].every(([k,v])=>u.searchParams.get(k)===v),{timeout:10000,waitUntil:'commit'});}
 await page.goto(base+'now.html');await menuLanguage(page);await page.waitForFunction(()=>document.querySelector('h1').textContent==='Ahora');
 const plain=await browser.newPage({javaScriptEnabled:false});await plain.goto(base+'now.html');assert.equal(await shown(plain),total,'every record shows without scripts');
 console.log('Passed the Now page.');
}finally{await browser.close();}
