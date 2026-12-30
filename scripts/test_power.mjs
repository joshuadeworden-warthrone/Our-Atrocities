// Power and Accountability: the wall of portraits, the outcomes, the chart of presidencies, the filter bar and the comparison.
// Run: python3 -m http.server 8765 (repo root), then node scripts/test_power.mjs
import {menuLanguage} from './menu_language.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.OA_BASE||'http://127.0.0.1:8765/';
const json=f=>JSON.parse(readFileSync(new URL('../data/'+f,import.meta.url)));
const leaders=json('leaders.json').leaders,tags=json('people-tags.json').assign,portraits=json('portraits.json'),cfg=json('power-front.json');
const held=leaders.filter(l=>!l.spoke_up),presidents=held.filter(l=>l.kind==='president'),tagged=(l,t)=>tags[l.id]&&tags[l.id][t];
const fates=json('events.json').flatMap(e=>e.accountability&&e.accountability.fates||[]).length;
const browser=await chromium.launch({args:['--no-sandbox']});
const shown=page=>page.locator('.now-card:visible').count();
async function atWidth(width){
 const page=await browser.newPage({viewport:{width,height:844}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'power.html');await page.waitForSelector('#pow-all:visible');
 assert.equal(await page.evaluate(()=>scrollY),0,'the page opens at the top');
 const wide=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
 assert(await wide(),`no sideways scrolling at ${width}`);
 assert.equal(await page.locator('.pow-wall img').count(),held.filter(l=>portraits[l.id]).length);
 assert.equal(await page.locator('.pow-marks i').count(),fates,'one mark for each outcome');
 assert.equal(await page.locator('.pow-ends details li').count(),fates);
 assert.equal(await page.locator('.pow-scroll li').count(),presidents.length);
 assert.equal(await page.locator('.pow-mark').count(),presidents.reduce((n,l)=>n+l.good.length+l.bad.length+(l.faults||[]).length,0),'one mark for each line');
 assert.equal(await page.locator('.pow-ladders>ul>li').count(),cfg.ladders.length);assert.equal(await page.locator('.pow-said li').count(),cfg.said.length);
 if(width>=1000)assert(await page.locator('.pow-scroll').evaluate(e=>e.scrollWidth<=e.clientWidth+1||innerWidth<1300),'every presidency fits without scrolling');
 const box=await page.locator('.now-refine').boundingBox(),grid=await page.locator('.now-grid').boundingBox();
 assert(box.y+box.height<=grid.y&&Math.abs(box.width-grid.width)<2,'the filter bar sits above the cards, at their full width');
 await page.locator('#end-never summary').click();assert(await page.locator('#end-never details li').first().isVisible());assert(await wide());
 assert.equal(await shown(page),12);await page.click('#pow-all');assert.equal(await shown(page),held.length);assert(await wide());
 await page.click('#justices');assert.equal(await shown(page),held.filter(l=>l.kind==='justice').length);assert.match(page.url(),/role=justice/);
 await page.click('#pow-clear');await page.selectOption('#pow-tag','nobel');
 const nobel=held.filter(l=>tagged(l,'nobel')).length,voices=leaders.filter(l=>l.spoke_up&&tagged(l,'nobel')).length;
 assert.equal(await shown(page),nobel);assert.match(await page.locator('#pow-voices').textContent(),new RegExp(`Also ${voices} `));
 await page.click('#pow-voices');assert.equal(await shown(page),voices);assert.match(page.url(),/role=voice/);
 await page.reload();await page.waitForSelector('.now-card:visible');assert.equal(await shown(page),voices,'the address keeps the filters');
 await page.click('#pow-clear');await page.fill('#pow-q','karadzic');assert.match(await page.locator('.now-card:visible h3').first().textContent(),/Karadžić/,'accents do not matter');
 await page.fill('#pow-q','zzzz');assert(await page.locator('.now-none').isVisible());await page.click('#pow-clear');
 // Two people side by side
 for(const i of [0,1])await page.locator('.now-card:visible [data-compare]').nth(i).click();
 await page.click('#pow-open');assert.equal(await page.locator('.pow-col').count(),2);assert(await page.locator('.pow-col .is-good li').first().isVisible());assert(await wide());
 await page.click('.pow-close');await page.click('#pow-drop');assert(!await page.locator('#pow-bar').isVisible());
 assert.deepEqual(errors,[]);await page.close();
}
try{
 for(const pair of [[1920,1440],[1000,820],[390,320]])await Promise.all(pair.map(atWidth));
 const page=await browser.newPage({viewport:{width:1366,height:900}});
 // Pointing at a mark reads it out, and its link reaches that line on the person's page.
 await page.goto(base+'power.html');const mark=page.locator('.pow-mark.is-bad').first();await mark.hover();
 assert((await page.locator('#pow-read').textContent()).includes(await mark.getAttribute('data-line')));
 await mark.click();await page.waitForURL(/people\/.+#line-b0$/);assert(await page.locator(new URL(page.url()).hash).isVisible());
 // Every link to a section of a record leads to one that is there.
 await page.goto(base+'power.html');
 for(const href of new Set(await page.locator('main a[href^="events/"][href*="#"]').evaluateAll(a=>a.map(x=>x.getAttribute('href'))))){
  const [file,id]=href.split('#');assert(readFileSync(new URL('../'+file,import.meta.url),'utf8').includes(`id="${id}"`),href);}
 // Older addresses
 for(const [old,n] of [['?role=president,world&sort=bad',held.filter(l=>['president','world'].includes(l.kind)).length],['?filter=justices',3],['?role=cabinet',held.filter(l=>['cabinet','figure'].includes(l.kind)).length],['?tag=nobel,resigned',held.filter(l=>tagged(l,'nobel')&&tagged(l,'resigned')).length],['#world',held.filter(l=>l.kind==='world').length],['#figures',held.filter(l=>['cabinet','figure'].includes(l.kind)).length]]){
  await page.goto('about:blank');await page.goto(base+'power.html'+old);await page.waitForFunction(()=>/^\d+ p/.test(document.getElementById('pow-count').textContent));
  assert.equal(parseInt(await page.locator('#pow-count').textContent()),n,old);}
 await page.goto(base+'power.html');await menuLanguage(page);await page.waitForFunction(()=>document.querySelector('h1').textContent==='Poder y rendición de cuentas');
 const plain=await browser.newPage({javaScriptEnabled:false});await plain.goto(base+'power.html');assert.equal(await shown(plain),held.length,'everyone shows without scripts');
 console.log('Passed Power and Accountability.');
}finally{await browser.close();}
