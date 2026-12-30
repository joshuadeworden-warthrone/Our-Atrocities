// Research Sources: its opening documents, the kinds of proof, the chart of dots and the list of every place we cite.
// Run: python3 -m http.server 8765 (repo root), then node scripts/test_sources.mjs
import {menuLanguage} from './menu_language.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.OA_BASE||'http://127.0.0.1:8765/';
const json=f=>JSON.parse(readFileSync(new URL('../data/'+f,import.meta.url)));
const index=json('source-index.json'),total=Object.keys(index).length,cfg=json('sources-front.json');
const browser=await chromium.launch({args:['--no-sandbox']});
const shown=page=>page.locator('.now-card:visible').count();
try{
 for(const width of [1920,1440,1000,820,390,320]){
  const page=await browser.newPage({viewport:{width,height:844}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'research.html');await page.waitForSelector('#now-all:visible');
  const wide=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
  assert(await wide(),`no sideways scrolling at ${width}`);
  assert.equal(await shown(page),20);assert.equal(await page.locator('.src-proof article').count(),cfg.proof.length);
  // The words of the opening stay inside it, clear of the documents.
  const [hero,intro,wall]=await Promise.all(['.src-hero','.src-page .now-intro','.src-wall'].map(s=>page.locator(s).boundingBox()));
  assert(intro.y>=hero.y&&intro.y+intro.height<=hero.y+hero.height+1,`the words fit the opening at ${width}`);
  assert(intro.x+intro.width<=wall.x||intro.y+intro.height<=wall.y+1,`the documents are clear of the words at ${width}`);
  // One dot for each record that cites the place.
  for(const row of await page.locator('.src-chart>li').all())assert.equal(await row.locator('.now-pin').count(),Number(await row.locator('>b').textContent()));
  await page.fill('#src-q','avalon');await page.click('.src-find button');assert.equal(await shown(page),1);assert.match(page.url(),/q=avalon/);
  const row=page.locator('.now-card:visible');await row.locator('summary').click();await row.locator('.src-cited li').first().waitFor();
  assert.equal(await row.locator('.src-cited li').count(),index['avalon.law.yale.edu'].length);assert(await wide(),`an open row fits at ${width}`);
  await page.click('#now-clear');await page.click('.now-tabs [data-status="court"]');
  const courts=Number(await page.locator('.now-tabs [data-status="court"] b').textContent());
  await page.locator('#now-all').click();assert.equal(await shown(page),courts);assert.match(page.url(),/kind=court/);
  await page.selectOption('#now-used','once');const once=await shown(page);assert(once>0&&once<courts);
  await page.reload();await page.waitForSelector('.now-card:visible');assert.equal(await shown(page),once,'the address keeps the filters');
  await page.click('#now-clear');await page.fill('#now-q','zzzz');assert.equal(await shown(page),0);assert.equal(await page.locator('#now-count').textContent(),'0 places');
  assert.deepEqual(errors,[]);await page.close();
 }
 const page=await browser.newPage();
 await page.goto(base+'research.html?q=densho');await page.waitForFunction(()=>document.querySelector('#now-q').value==='densho');assert.equal(await shown(page),1);
 // A list that fails to load says so, and loads when opened again.
 await page.route('**/source-index.json',r=>r.abort(),{times:1});
 const row=page.locator('.now-card:visible');await row.locator('summary').click();await row.locator('[role=alert]').waitFor();
 await row.locator('summary').click();await row.locator('summary').click();await row.locator('.src-cited li').first().waitFor();
 await page.goto(base+'research.html');await menuLanguage(page);await page.waitForFunction(()=>document.querySelector('h1').textContent==='Fuentes de investigación');
 assert.match(await page.locator('#now-count').textContent(),/sitios$/);
 const plain=await browser.newPage({javaScriptEnabled:false});await plain.goto(base+'research.html');assert.equal(await shown(plain),total,'every place shows without scripts');
 console.log('Research Sources: all checks passed');
}finally{await browser.close();}
