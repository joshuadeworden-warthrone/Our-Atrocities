// Country Histories: the map, the comparison, the list and every country and state page.
// Run: python3 -m http.server 8765 (repo root), then node scripts/test_history.mjs
import {menuLanguage} from './menu_language.mjs';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.OA_BASE||'http://127.0.0.1:8765/',root=new URL('../',import.meta.url);
const files=readdirSync(new URL('history/',root)).filter(f=>f.endsWith('.html')),countries=files.filter(f=>!/^(us-|index)/.test(f));
assert.equal(files.filter(f=>f.startsWith('us-')).length,50);
// Every link and picture inside the section leads to something that exists.
for(const f of files){
 const html=readFileSync(new URL('history/'+f,root),'utf8'),ids=new Set([...html.matchAll(/ id="([^"]+)"/g)].map(m=>m[1]));
 for(const [,to] of html.matchAll(/(?:href|src)="([^"]+)"/g)){
  if(/^https?:/.test(to))continue;assert(!to.includes('/http'),`${f}: ${to}`);
  const [path,hash]=to.replace(/&amp;/g,'&').split('#'),file=path.split('?')[0];
  if(file)assert(existsSync(new URL('history/'+file,root)),`${f}: ${to} exists`);else assert(ids.has(hash),`${f}: #${hash} exists`);
 }
}
const browser=await chromium.launch({args:['--no-sandbox']});
try{
 const errors=[],open=async(width,path)=>{const page=await browser.newPage({viewport:{width,height:844}});page.on('pageerror',e=>errors.push(path+': '+e.message));await page.goto(base+'history/'+path);return page;};
 const fits=page=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
 for(const width of [1920,1366,1000,820,390,320]){
  const page=await open(width,'index.html');
  assert(await fits(page),`index fits at ${width}`);if(width<651){assert.equal(await page.locator('.ch-row:visible').count(),12);await page.click('#ch-more');}assert.equal(await page.locator('.ch-row:visible').count(),countries.length);assert.equal(await page.locator('.ch-tiles a').count(),50);
  assert.equal(await page.locator('main aside').count(),0,'no side panel');
  await page.close();
  for(const f of ['united-states.html','democratic-republic-of-the-congo.html','rwanda.html','haiti.html','us-north-carolina.html']){
   const p=await open(width,f);assert(await fits(p),`${f} fits at ${width}`);
   const cap=await p.locator('.act-caption').count()&&await p.locator('.act-caption').boundingBox();
   if(cap)for(const s of ['.now-lede','.ch-tally a >> nth=-1']){const b=await p.locator('.ch-hero '+s).boundingBox();assert(b.y+b.height<=cap.y+1||b.x+b.width<=cap.x||cap.y+cap.height<=b.y,`${f}: the caption is clear of the words at ${width}`);}
   await p.close();
  }
 }
 const page=await open(1366,'index.html');
 // The map: a country shows its summary first, and its button opens the page.
 assert.match(await page.locator('#ch-read h2').textContent(),/United Kingdom/);
 await page.locator('.ch-map a[data-country="Brazil"] path').click();assert.equal(await page.locator('#ch-read h2').textContent(),'Brazil');assert(await page.locator('.ch-lines path').count()>0);
 await page.click('#ch-read .btn');await page.waitForURL(/history\/brazil\.html/);assert.equal(await page.locator('h1').textContent(),'Brazil');
 // Compare: from a country page, by hand, and from a copied address.
 await page.click('.ch-do a[href*="compare"]');await page.waitForURL(/a=Brazil/);assert.equal(await page.locator('#ch-a').inputValue(),'Brazil');
 await page.selectOption('#ch-b','Rwanda');assert.match(page.url(),/a=Brazil&b=Rwanda#compare/);await page.reload();assert.equal(await page.locator('#ch-b').inputValue(),'Rwanda');
 await page.selectOption('#ch-a','Israel');await page.selectOption('#ch-b','Palestine');assert(await page.locator('.ch-met li').count()>10);
 // Go to a country, a state, or fall back to the list.
 await page.goto(base+'history/index.html');await page.fill('#ch-go','alabama');await page.click('#ch-find button');await page.waitForURL(/us-alabama/);
 await page.goto(base+'history/index.html');await page.fill('#ch-go','japan');await page.click('#ch-find button');await page.waitForURL(/history\/japan/);
 await page.goto(base+'history/index.html');await page.fill('#ch-go','Ottoman');await page.click('#ch-find button');assert.deepEqual(await page.locator('.ch-row:visible h3').allTextContents(),['Palestine', 'Turkey']);
 // The list.
 await page.fill('#ch-q','');await page.click('.ch-all .now-tabs [data-region="Africa"]');assert.equal(await page.locator('.ch-row:visible').count(),Number(await page.locator('.now-tabs [data-region="Africa"] b').textContent()));
 await page.click('.ch-all .now-tabs [data-region=""]');await page.selectOption('#ch-sort','size');assert.equal(await page.locator('.ch-row h3').first().textContent(),'United States');
 await page.fill('#ch-q','zzzz');assert(await page.locator('#ch-none').isVisible());
 await page.goto('about:blank');await page.goto(base+'history/index.html#haiti');assert.equal(await page.locator('.ch-row:visible h3').first().textContent(),'Haiti','an old search link still works');
 // A country page: every dot's card stays on the screen, and a turning point leads to its place in the history.
 await page.goto(base+'history/united-states.html');
 const off=await page.evaluate(()=>[...document.querySelectorAll('.ch-dot .now-tip')].filter(t=>{const r=t.getBoundingClientRect();return r.left<0||r.right>innerWidth;}).length);assert.equal(off,0);
 await page.locator('.ch-turn').first().click();assert.match(page.url(),/#t0$/);
 await page.goto(base+'history/index.html');await menuLanguage(page);await page.waitForFunction(()=>document.querySelector('h1').textContent==='Historias por país');
 const plain=await browser.newPage({javaScriptEnabled:false});await plain.goto(base+'history/index.html');assert.equal(await plain.locator('.ch-row:visible').count(),countries.length,'the list shows without scripts');assert(!await plain.locator('#compare').isVisible());
 assert.deepEqual(errors,[]);console.log(`Passed Country Histories: ${countries.length} countries, 50 states.`);
}finally{await browser.close();}
