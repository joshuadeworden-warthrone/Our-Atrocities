// The Evidence Vault as the home page, and every kind of link shared before the globe moved to atlas.html.
// Run: python3 -m http.server 8765 (repo root), then node scripts/test_vault_front.mjs
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const base=process.env.OA_BASE||'http://127.0.0.1:8765/';
const browser=await chromium.launch({args:['--no-sandbox']});
const at=page=>page.url().replace(base,'');
try{
 for(const width of [1280,820,390,320]){
  const page=await browser.newPage({viewport:{width,height:844}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base);await page.waitForSelector('.record-card');
  assert.equal(await page.locator('.vault-day:visible').count(),1);assert.equal(await page.locator('.vault-door:visible').count(),3);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`no sideways scrolling at ${width}`);
  const first=await page.locator('.vault-day:visible h3').textContent();await page.click('#vault-another');
  assert.equal(await page.locator('.vault-day:visible').count(),1);assert.notEqual(await page.locator('.vault-day:visible h3').textContent(),first);
  await page.click('[data-library-category="claims"]');await page.waitForFunction(()=>location.search.includes('category=claims'));
  assert(await page.locator('.vault-begin').isVisible(),'a category button does not move the page');
  await page.click('[data-library-category=""]');
  await page.fill('#library-query','Tuskegee');await page.waitForSelector('.vault-browsing');
  assert(await page.locator('.vault-begin').isHidden(),'a search shows its results under the search box');
  assert(await page.locator('#library-query').evaluate(e=>e===document.activeElement),'typing is not interrupted');
  await page.waitForFunction(()=>/tuskegee/i.test(document.querySelector('.record-card h3')?.textContent||''));
  await page.click('.vault-home');await page.waitForSelector('.vault-begin',{state:'visible'});assert.equal(at(page),'index.html');
  assert.deepEqual(errors,[]);await page.close();
 }
 const page=await browser.newPage();
 for(const [old,now] of [
  ['#event=my-lai-massacre','atlas.html#event=my-lai-massacre'],['index.html#from=1950&to=1975','atlas.html#from=1950&to=1975'],
  ['#lesson=genocide-law','atlas.html#lesson=genocide-law'],['#lessons','atlas.html#lessons'],['index.html?view=text#event=mkultra','atlas.html?view=text#event=mkultra'],
  ['library.html?category=covert&out=leaked','index.html?category=covert&out=leaked'],['library.html','index.html'],['library.html?q=bhopal','index.html?q=bhopal']]){
  await page.goto('about:blank');await page.goto(base+old,{waitUntil:'commit'});await page.waitForURL(u=>u.href.startsWith(base+now.split('#')[0])&&(!now.includes('#')||u.hash===('#'+now.split('#')[1])),{timeout:15000,waitUntil:'commit'});
 }
 await page.goto('about:blank');await page.goto(base+'#main');await page.waitForTimeout(300);assert(!at(page).startsWith('atlas'),'the skip link stays on the Vault');
 await page.goto(base+'index.html?category=covert');assert(await page.locator('.vault-begin').isHidden(),'a filtered link opens on its results');
 await page.close();console.log('Passed the Vault home page and the old links.');
}finally{await browser.close();}
