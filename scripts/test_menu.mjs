// The More menu is the same list, in the same order, on every page and at every width, and the header fits.
// Run: python3 -m http.server 8765 & node scripts/test_menu.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.OA_BASE||'http://localhost:8765/';
const MAIN=['Evidence Vault','Atlas of Humanity','Historical Web','Human Cost','Now'];
const MORE=['Research workspace','Acts of Humanity','Power and Accountability','Serial Killers','Country histories','Thematic collections','Teach This History','Methodology','Transparency','Research sources','About Our Mission'];
const person=JSON.parse(fs.readFileSync('data/people.json','utf8')).people[0].id;
const pages=[...fs.readdirSync('.').filter(f=>f.endsWith('.html')&&f!=='library.html'),'people/index.html',`people/${person}.html`,'serial-killers/zodiac.html','history/index.html','history/china.html','events/index.html','events/my-lai-massacre.html'];
const browser=await chromium.launch(),queue=[...pages];let checked=0;
await Promise.all([0,1,2,3].map(async()=>{
 const page=await browser.newPage();
 for(let path;(path=queue.shift());){
  await page.setViewportSize({width:1440,height:900});await page.goto(base+path,{waitUntil:'load'});await page.waitForTimeout(400);
  for(const width of [1440,1280,1181,1180,1024,961,960,700,390,320]){
   await page.setViewportSize({width,height:800});
   const r=await page.evaluate(()=>{const n=document.querySelector('.site-nav,.oa-institution-nav'),shown=e=>getComputedStyle(e).display!=='none',text=q=>Array.from(n.querySelectorAll(q)).filter(shown).map(e=>e.textContent);
    const boxes=Array.from(n.parentElement.children).filter(e=>shown(e)&&e.offsetWidth).map(e=>e.getBoundingClientRect()).sort((a,b)=>a.left-b.left),links=Array.from(n.children).filter(shown).map(e=>e.getBoundingClientRect());
    return {main:text(':scope>a'),copies:text('details a.nav-main'),more:text('details a:not(.nav-main)'),right:Math.max(...links.map(b=>b.right)),oneLine:links.every(b=>Math.abs(b.top+b.height/2-links[0].top-links[0].height/2)<4),overlap:boxes.some((b,i)=>i&&b.left<boxes[i-1].right-1)};});
   const at=`${path} at ${width}px`;
   assert.deepEqual(r.more,MORE,at+': More list');
   assert.deepEqual(r.main.length?r.main:r.copies,MAIN,at+': main pages');
   assert.ok(!(r.main.length&&r.copies.length),at+': main pages listed once');
   assert.ok(r.right<=width+1&&r.oneLine&&!r.overlap,at+': header fits '+JSON.stringify(r));checked++;
  }
 }
 await page.close();
}));
const page=await browser.newPage({viewport:{width:390,height:844}});await page.goto(base+'methodology.html');
await page.click('.nav-more summary');assert.ok(await page.isVisible('.nav-more a.nav-main[href="now.html"]'));
await page.keyboard.press('Escape');assert.equal(await page.locator('.nav-more').getAttribute('open'),null,'Escape closes the menu');
await browser.close();console.log(`Passed: same menu on ${pages.length} pages, ${checked} page and width pairs.`);
