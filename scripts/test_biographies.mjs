// Biographies: every page is written, sourced, reachable and readable on a phone and a computer, in both languages.
// Run: python3 -m http.server 8765 (repo root), then node scripts/test_biographies.mjs
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.OA_BASE||'http://127.0.0.1:8765/',root=new URL('../',import.meta.url);
const portraits=JSON.parse(readFileSync(new URL('data/portraits.json',root)));
const people=JSON.parse(readFileSync(new URL('data/biographies.json',root))).people;
for(const p of people){
 const html=readFileSync(new URL(`biographies/${p.id}.html`,root),'utf8');
 for(const s of p.sources)assert(html.includes(`id="source-${s.id}"`),`${p.id}: source ${s.id} is listed`);
 assert(!/\[s\d+\]|\*\*|undefined|>None</.test(html),`${p.id}: no raw markers`);
 assert(!/wikipedia/i.test(html),`${p.id}: Wikipedia is not cited`);
 assert.equal(html.includes('pf-portrait'),!!portraits[p.id],`${p.id}: a portrait only where we have a real one`);
 assert.equal(html.includes('pf-review'),p.status==='review',`${p.id}: says when it is under review`);
}
const browser=await chromium.launch({args:['--no-sandbox']});
for(const width of [390,1280]){
 const context=await browser.newContext({viewport:{width,height:844}}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const fits=()=>page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth);
 await page.goto(base+'people/index.html');await page.click('.people-more a[href="biographies/index.html"]');await page.waitForURL(/biographies\/index\.html$/);
 assert.equal(await page.locator('.bio-list a').count(),people.length);assert(await fits(),`list at ${width}`);
 for(const p of people){
  await page.goto(base+'biographies/index.html');await page.click(`.bio-list a[href$="${p.id}.html"]`);await page.waitForSelector('.pf-head');
  assert.equal(await page.textContent('h1'),p.name);
  if(p.content_warning){assert(!await page.locator('.pf-text').isVisible(),`${p.id}: the content note comes first`);await page.click('#ack');}
  assert(await page.locator('.pf-text').isVisible());assert(await fits(),`${p.id} at ${width}`);
  assert.equal(await page.locator('.bio-claims li').count(),p.claims.length);
  await page.locator('.pf-part a.ref').first().click();assert.match(page.url(),/#source-s\d+$/);
 }
 await page.evaluate(()=>localStorage.setItem('oa-research-language','"es"'));await page.reload();
 assert.equal(await page.textContent('#claims-h'),'Realidad y leyenda');assert(await fits(),`Spanish at ${width}`);
 assert.deepEqual(errors,[]);await context.close();
}
await browser.close();
console.log(`Biographies: ${people.length} people, two widths, two languages`);
