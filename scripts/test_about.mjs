// About Our Mission: its counts match the data, every old address still lands, and it fits every width in both languages.
// Run: python3 -m http.server 8765 (repo root), then node scripts/test_about.mjs
import {menuLanguage} from './menu_language.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.OA_BASE||'http://127.0.0.1:8765/';
const json=f=>JSON.parse(readFileSync(new URL('../data/'+f,import.meta.url)));
const records=['events','expansion','good'].flatMap(f=>json(f+'.json')),cfg=json('about-front.json'),done=records.filter(r=>r.status==='published').length;
const browser=await chromium.launch({args:['--no-sandbox']});
try{
 for(const width of [1920,1440,1100,820,390,320])for(const lang of ['en','es']){
  const page=await browser.newPage({viewport:{width,height:844}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'about.html');
  if(lang==='es'){await menuLanguage(page);await page.waitForFunction(()=>document.querySelector('#why-h').textContent==='Por qué existimos');}
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`no sideways scrolling at ${width} in ${lang}`);
  const cut=await page.evaluate(()=>[...document.querySelectorAll('main h1,main h2,main h3,main b,main p')].filter(e=>e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline').map(e=>e.textContent));
  assert.deepEqual(cut,[],`no words run out of their column at ${width} in ${lang}`);
  assert.deepEqual(errors,[]);await page.close();
 }
 const page=await browser.newPage({viewport:{width:1440,height:900}});await page.goto(base+'about.html');
 assert.match(await page.locator('.abt-statement').textContent(),/regardless of who's responsible/);
 assert.equal(await page.locator('.abt-slogan').textContent(),'Discover history. Examine the evidence. Remember humanity.');
 assert.deepEqual((await page.locator('.abt-facts li b').allTextContents()).map(Number).filter((n,i)=>i!==1),[records.length,done,records.length-done]);
 const off=Number((await page.locator('.abt-off').textContent()).match(/^\d+/)[0]);
 assert.equal(await page.locator('.abt-map svg>circle').count(),records.length-off,'one dot for each record on the map');
 assert.equal(await page.locator('.abt-standard li').count(),cfg.standard.length);assert.equal(await page.locator('.abt-wrong ol>li').count(),cfg.corrections.length);
 assert.equal(await page.locator('#who').count(),cfg.who?1:0,'nothing is said about who runs the site until they have written it');
 for(const id of ['why','scope','principles','method','archive','limits','contribute','speak-up','support'])assert.equal(await page.locator('#'+id).count(),1,'#'+id+' still works');
 assert(await page.locator('#speak-up a[href="https://whistleblower.org/"]').count()===1);
 const dead=await page.evaluate(async()=>{const own=[...new Set([...document.querySelectorAll('main a[href],main img')].map(e=>e.href||e.src).filter(u=>u.startsWith(location.origin)))];const bad=[];for(const u of own){const r=await fetch(u);if(!r.ok)bad.push(u);}return bad;});
 assert.deepEqual(dead,[],'every link and picture on this site opens');
 console.log('Passed About Our Mission.');
}finally{await browser.close();}
