// Who Runs the U.S. Government: every name, its sources, the tables on a phone, and Spanish.
// Run: python3 -m http.server 8765 (repo root), then node scripts/test_government.mjs
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
import {menuLanguage} from './menu_language.mjs';
const base=process.env.OA_BASE||'http://127.0.0.1:8765/';
const data=JSON.parse(readFileSync(new URL('../data/government.json',import.meta.url)));
const browser=await chromium.launch({args:['--no-sandbox']});
async function atWidth(width){
 const page=await browser.newPage({viewport:{width,height:844}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'government.html');
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`no sideways scrolling at ${width}`);
 assert.equal(await page.locator('.gov-tops>li').count(),3);
 assert.equal(await page.locator('.is-departments>li').count(),15);
 assert.equal(await page.locator('.is-justices>li').count(),9);
 assert.equal(await page.locator('.gov-change tbody tr').count(),data.change.rows.length);
 assert.equal(await page.locator('.gov-sources ol li').count(),data.sources.length);
 // Every number leads to a source, and the first ones a reader meets are the lowest.
 const cited=await page.locator('.gov-ref a').evaluateAll(a=>a.map(x=>x.hash));
 for(const h of new Set(cited))assert.equal(await page.locator(h).count(),1,h);
 assert.equal(cited[0],'#source-1');
 const last=page.locator('.gov-public .gov-ref a').last();await last.click();
 assert(await page.locator(await last.getAttribute('href')).isVisible(),'a number opens the list at its source');
 await page.locator('.gov-remove summary').click();assert.equal(await page.locator('.gov-line li:visible').count(),18);
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 assert.deepEqual(errors,[]);await page.close();
}
try{
 await Promise.all([1440,820,320].map(atWidth));
 const page=await browser.newPage({viewport:{width:1366,height:900}});
 await page.goto(base+'government.html#source-5');assert(await page.locator('#source-5').isVisible(),'an address can name a source');
 await page.goto(base+'power.html');await page.click('.pow-beside a[href="government.html"]');await page.waitForURL(/government\.html$/);
 await menuLanguage(page);await page.waitForFunction(()=>document.querySelector('h1').textContent==='Quién dirige el gobierno de Estados Unidos');
 assert.equal(await page.locator('main [data-es]').evaluateAll(a=>a.filter(x=>x.textContent!==x.dataset.es).length),0);
 if(process.env.SHOT)await page.screenshot({path:process.env.SHOT,fullPage:true});
 const plain=await browser.newPage({javaScriptEnabled:false});await plain.goto(base+'government.html');assert(await plain.locator('#checks').isVisible());
 console.log('Passed Who Runs the U.S. Government.');
}finally{await browser.close();}
