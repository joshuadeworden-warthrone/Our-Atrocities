// The Control Center holds the same list, in the same order, on every page and at every width, and the header fits.
// On phones the main pages and four more also stand in a row under the header that slides sideways.
// Run: python3 -m http.server 8765 & node scripts/test_menu.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.OA_BASE||'http://localhost:8765/';
const MAIN=['Evidence Vault','Atlas of Humanity','Human Cost'],ROW=[...MAIN,'Historical Web','Virtual Museum','Sanctuary','Now'],TRUST=['Methodology','Transparency'];
const GRID=['Research workspace','Research sources','Claims Observatory','Secrets Exposed','Now','Teach This History','Country histories','Historical Web','Thematic collections','Power and Accountability','Celestial Observatory','Sanctuary','Virtual Museum','Belief & Power','Eternal Flame','Stolen Lives','Acts of Humanity','Our Mission'];
const LESS=['Start Here','Gaza timeline','Glossary','Corrections','Report a mistake'];
const person=JSON.parse(fs.readFileSync('data/people.json','utf8')).people[0].id;
const pages=[...fs.readdirSync('.').filter(f=>f.endsWith('.html')&&!['library.html','remembrance.html'].includes(f)),'people/index.html','people/names.html',`people/${person}.html`,'serial-killers/zodiac.html','belief/christianity.html','museum/origins-of-belief.html','museum/galileo.html','history/index.html','history/china.html','events/index.html','events/my-lai-massacre.html'];
const browser=await chromium.launch(),queue=[...pages];let checked=0;
await Promise.all([0,1,2,3].map(async()=>{
 const page=await browser.newPage();
 for(let path;(path=queue.shift());){
  await page.setViewportSize({width:1440,height:900});await page.goto(base+path,{waitUntil:'load'});await page.waitForTimeout(400);
  for(const width of [1440,1280,1181,1180,1024,961,960,700,390,320]){
   await page.setViewportSize({width,height:800});
   const r=await page.evaluate(()=>{const n=document.querySelector('.site-nav,.oa-institution-nav'),shown=e=>getComputedStyle(e).display!=='none',text=q=>Array.from(n.querySelectorAll(q)).filter(shown).map(e=>(e.querySelector('span')||e).textContent);
    const boxes=Array.from(n.parentElement.children).filter(e=>shown(e)&&e.offsetWidth).map(e=>e.getBoundingClientRect()).sort((a,b)=>a.left-b.left),links=Array.from(n.children).filter(shown).map(e=>e.getBoundingClientRect());
    return {main:text(':scope>a'),copies:text('.cc-copy'),grid:text('.cc-group .cc-tile'),trust:text('.cc-trust'),less:text('.cc-less a'),right:Math.max(...links.map(b=>b.right)),oneLine:links.every(b=>Math.abs(b.top+b.height/2-links[0].top-links[0].height/2)<4),overlap:boxes.some((b,i)=>i&&b.left<boxes[i-1].right-1)};});
   const at=`${path} at ${width}px`;
   assert.deepEqual(r.grid,GRID,at+': Control Center');assert.deepEqual(r.trust,TRUST,at+': how we work');assert.deepEqual(r.less,LESS,at+': its foot');
   assert.deepEqual(MAIN.filter(m=>r.main.includes(m)||r.copies.includes(m)),MAIN,at+': main pages');
   assert.equal(r.main.length+r.copies.length,MAIN.length,at+': main pages listed once');
   assert.ok(r.right<=width+1&&r.oneLine&&!r.overlap,at+': header fits '+JSON.stringify(r));checked++;
  }
 }
 await page.close();
}));
const page=await browser.newPage({viewport:{width:390,height:844}});await page.goto(base+'methodology.html');
await page.click('.cc-launch');await page.waitForSelector('.cc[open]');assert.ok(await page.isVisible('.cc-copy[href="atlas.html"]')&&await page.isVisible('.cc-trust[href="transparency.html"]'));
await page.keyboard.press('Escape');assert.equal(await page.locator('.cc').getAttribute('open'),null,'Escape closes the menu');
await page.close();
// Phones: the row of main pages under the header slides sideways, shows part of the next page, starts on the current one and covers nothing.
// It is looked at from the top of the page. The Vault goes to its themes by itself once its records have come (collections.html leads there), so the top is asked for until the page stays.
const rows=[...pages];await Promise.all([0,1,2,3].map(async()=>{
 const page=await browser.newPage({viewport:{width:390,height:800}});
 for(let path;(path=rows.shift());){
  await page.goto(base+path,{waitUntil:'load'});await page.waitForTimeout(300);
  for(const width of [390,320,360,430,650,651,1440]){
   await page.setViewportSize({width,height:800});await page.waitForTimeout(60);
   const at=`${path} row at ${width}px`,r=await page.evaluate(async()=>{for(let k=0;k<20&&(!k||scrollY);k++){scrollTo({top:0,behavior:'instant'});for(let i=0;i<3;i++)await new Promise(requestAnimationFrame);}const n=document.querySelector('.main-row'),b=n.getBoundingClientRect();if(!b.height)return null;
    const d=n.firstChild,bar=document.querySelector('.site-header,.topbar').getBoundingClientRect(),next=(document.querySelector('.oa-mapbar')||document.querySelector('.main-row~:not(script)')).getBoundingClientRect(),c=d.querySelector('[aria-current]'),k=c&&c.getBoundingClientRect();
    return {names:Array.from(d.children,a=>a.textContent),under:Math.abs(b.top-bar.bottom)<1.5,clear:next.top>=b.bottom-1,wide:b.left<=0&&b.right>=innerWidth-1,tall:b.height>=40,slides:d.scrollWidth>d.clientWidth,hint:n.classList.contains('more-right')||n.classList.contains('more-left'),inView:!c||(k.left>=0&&k.right<=innerWidth),page:document.documentElement.scrollWidth<=innerWidth};});
   if(width>650){assert.equal(r,null,at+': hidden');continue;}
   assert.deepEqual(r.names,ROW,at);for(const k of ['under','clear','wide','tall','page'])assert.ok(r[k],`${at}: ${k} ${JSON.stringify(r)}`);
   assert.equal(r.hint,r.slides,at+': fade says there is more');assert.ok(r.inView,at+': current page in view');
  }
 }
 await page.close();
}));
await browser.close();console.log(`Passed: same menu on ${pages.length} pages, ${checked} page and width pairs, and the phone row on every one.`);
