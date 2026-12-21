// Historical Web checks. Run: python3 -m http.server 8765 (repo root), then node scripts/test_web_browser.mjs
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.OA_BASE||'http://127.0.0.1:8765/';
const graph=JSON.parse(readFileSync(new URL('../data/web.json',import.meta.url)));
const theories=new Set(['events','expansion','good'].flatMap(f=>JSON.parse(readFileSync(new URL(`../data/${f}.json`,import.meta.url)))).filter(e=>['unproven','disproven'].includes(e.evidence_strength)).map(e=>e.id));
const ids=new Set(graph.nodes.map(n=>n.id));
assert.equal(ids.size,graph.nodes.length,'entry ids are unique');
for(const l of graph.links){
  assert(ids.has(l.a)&&ids.has(l.b)&&l.a!==l.b,`${l.a} -> ${l.b} joins two known entries`);
  assert(!theories.has(l.a)&&!theories.has(l.b),`${l.a} -> ${l.b} does not touch an unproven or disproven claim`);
  assert(l.ev.length&&l.ev.every(v=>v.q&&(v.s.length||l.level==='archive')&&v.s.every(i=>graph.sources[i]?.u)),`${l.a} -> ${l.b} has quoted evidence with sources`);
}
console.log(`Passed evidence rules for ${graph.links.length} links.`);
const browser=await chromium.launch({headless:true,...(process.env.OA_CHROMIUM?{executablePath:process.env.OA_CHROMIUM}:{}),args:['--no-sandbox']});
const open=async(hash,size={width:1280,height:900},extra={})=>{const page=await browser.newPage({viewport:size,...extra});page.errors=[];page.on('pageerror',e=>page.errors.push(e.message));await page.goto(base+'web.html'+hash);await page.waitForSelector('#web-stage[data-ready]');return page;};
try{
  let page=await open('');
  assert.match(await page.textContent('#web-heading'),/\d+ entries, \d+ sourced connections/);
  // Search by keyboard, then read evidence.
  await page.fill('#web-query','cointelpro');await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');
  assert.equal(await page.textContent('#web-panel h2'),'COINTELPRO: FBI campaign against U.S. activist groups');
  const row=page.locator('.web-link',{has:page.locator('summary b',{hasText:'Church Committee'})}).first();await row.locator('> summary').click();
  assert.match(await row.locator('blockquote').first().textContent(),/Book III documented the program/);
  assert(await row.locator('.web-ev a[href^="https://"]').count()>0,'evidence links to its sources');
  // Click a point in the drawing.
  await page.waitForTimeout(800);
  const [x,y]=await page.evaluate(()=>window.OAWeb.at('fbi'));await page.mouse.click(x,y);
  assert.match(await page.textContent('#web-panel h2'),/Federal Bureau of Investigation/);assert.match(page.url(),/node=fbi/);
  await page.goBack();await page.waitForFunction(()=>document.querySelector('#web-panel h2').textContent.startsWith('COINTELPRO'));
  await page.click('#web-back');assert.match(await page.textContent('#web-panel h2'),/Start with a story/);
  // Records under review stay hidden until asked for.
  const count=async()=>Number((await page.textContent('#web-heading')).match(/(\d+) sourced/)[1]);
  const before=await count();await page.click('.web-review');assert(await count()>before,'review toggle adds links');assert.match(page.url(),/review=1/);
  await page.click('[data-kind="government"]');assert(await count()<before*2);await page.click('[data-kind="government"]');
  assert.deepEqual(page.errors,[]);await page.close();console.log('Passed search, evidence, drawing, history and filters.');
  // A route between two entries, each step with evidence; and an honest answer when there is none.
  page=await open('#from=vladimir-putin&to=omar-al-bashir');
  assert.equal(await page.locator('.web-chain > li').count(),5);assert.match(await page.textContent('#web-trace-result'),/does not show that the two ends/);
  await page.fill('#web-from','Boeing Company');await page.fill('#web-to','Mao Zedong');await page.click('#web-trace-form button');
  assert.match(await page.textContent('#web-trace-result'),/No documented route/);await page.close();
  // A record whose only links are under review still opens from its story page.
  page=await open('#node=bhopal-gas-disaster');assert(await page.locator('.web-link').count()>0);await page.close();console.log('Passed traced routes and deep links.');
  for(const [width,height] of [[1000,800],[768,900],[390,844],[320,640]]){
    page=await open('#node=srebrenica-genocide',{width,height});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${width}px has no sideways scroll`);
    const box=await page.locator('#web-canvas').boundingBox();assert(box.width>280*Math.min(1,width/330)&&box.height>220,`${width}px drawing is usable (${Math.round(box.width)}x${Math.round(box.height)})`);
    assert(await page.locator('.web-link').count()>=5);await page.close();
  }
  page=await open('',{width:1280,height:900},{reducedMotion:'reduce'});await page.click('[data-open="holocaust"]');assert.match(await page.textContent('#web-panel h2'),/Holocaust/);await page.close();
  page=await browser.newPage();await page.goto(base+'library.html');assert.equal(await page.locator('.nav-more a[href$="web.html"]').count(),1,'More menu links to the Historical Web');
  await page.goto(base+'people/index.html');assert.equal(await page.locator('.nav-more a').filter({hasText:'Historical Web'}).evaluate(a=>new URL(a.href).pathname.endsWith('/web.html')&&!a.href.includes('/people/')),true);
  console.log('Passed narrow screens, reduced motion and navigation.');
}finally{await browser.close();}
