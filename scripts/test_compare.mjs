// The Evidence Comparison Laboratory: every comparison fits every width in both languages, our reading stays out of sight until the visitor
// has judged, every pair of accounts can be compared, nothing is stored beyond the visit or sent, and the page reads whole without scripts.
// Run: python3 -m http.server 8765 (repo root), then node scripts/test_compare.mjs
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.OA_BASE||'http://127.0.0.1:8765/',dir=new URL('../data/compare/',import.meta.url);
const all=readdirSync(dir).filter(f=>f.endsWith('.json')).map(f=>JSON.parse(readFileSync(new URL(f,dir))));
const browser=await chromium.launch({executablePath:process.env.OA_CHROMIUM||undefined,args:['--no-sandbox']});
try{
 for(const x of all)for(const lang of ['en','es']){
  const context=await browser.newContext({reducedMotion:'reduce',permissions:['clipboard-read','clipboard-write']}),page=await context.newPage(),errors=[],url=`${base}compare/${x.id}.html`;
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.method()!=='GET')errors.push('sent something: '+r.url());});
  if(lang==='es')await page.addInitScript(()=>localStorage.setItem('oa-research-language','"es"'));
  const fits=async where=>{assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`no sideways scrolling ${where} in ${lang}`);
   const cut=await page.evaluate(()=>[...document.querySelectorAll('main :is(h1,h2,h3,b,p,button,dd,blockquote)')].filter(e=>e.offsetParent&&e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline').map(e=>e.textContent));assert.deepEqual(cut,[],`nothing cut ${where} in ${lang}`);};
  for(const width of [1920,1440,1000,820,390,320]){await page.setViewportSize({width,height:844});await page.goto(url);await fits('at '+width);}
  const ids=x.accounts.map(a=>a.id);
  for(const [n,q] of x.questions.entries()){
   await page.selectOption('#cmp-ask',String(n));let k=0;
   for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++,k++){
    await page.evaluate(([a,b])=>{ // through the page's own menus, whatever is chosen now
     const set=(s,v)=>{const e=document.getElementById('cmp-pick-'+s);if(e.value!==v){e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}));}};
     const val=s=>document.getElementById('cmp-pick-'+s).value,free=[...document.querySelectorAll('#cmp-pick-a option')].map(o=>o.value).find(v=>v!==a&&v!==b);
     if(val('b')===a)set('b',free);set('a',a);set('b',b);},[ids[i],ids[j]]);
    assert.equal(await page.locator('#cmp-said > *').count(),0,'our reading waits for the visitor');assert.equal(await page.locator('#bench mark').count(),0,'and so do the marked words');
    await page.click(`#cmp-judge [data-rel="${q.pairs[k]}"]`);
    assert.match(await page.locator('.cmp-ours').textContent(),lang==='es'?/^Lo leemos igual/:/^We read it the same way/);assert.equal(await page.locator('#cmp-table').getAttribute('data-rel'),q.pairs[k]);
    assert.equal(await page.locator('#bench mark').count(),[ids[i],ids[j]].filter(a=>q.passages[a]).length,'the words that matter are marked');
   }
   await fits(`after question ${n+1} at 320`);
  }
  const other='apcs'.split('').find(r=>r!==x.questions.at(-1).pairs.at(-1));await page.click(`#cmp-judge [data-rel="${other}"]`);
  assert.match(await page.locator('.cmp-ours').textContent(),lang==='es'?/^Dijiste/:/^You said/,'another reading is answered, not scored');
  for(const b of await page.locator('#bench button:visible,#findings button:visible,main select:visible').all())assert((await b.boundingBox()).height>=44,'controls are large enough to tap');
  await page.click('#cmp-next');await page.fill('#cmp-text','My finding');await page.click('.cmp-sure [data-sure="1"]');await page.click('#cmp-copy');
  const copied=await page.evaluate(()=>navigator.clipboard.readText());assert(copied.includes('My finding')&&Object.values(x.sources).every(s=>copied.includes(s.url)),'the copy carries the finding and its sources');
  await page.reload();assert.equal(await page.inputValue('#cmp-text'),'My finding','a reload keeps the work');
  assert.equal(await page.evaluate(()=>Object.keys(localStorage).filter(k=>/compare/.test(k)).length),0,'nothing is stored beyond the visit');
  await page.click('#cmp-again');assert(await page.locator('#findings').isHidden());
  if(lang==='es')assert.equal(await page.locator('main [data-es]').evaluateAll(a=>a.filter(e=>e.textContent!==e.dataset.es).length),0,'all in Spanish');
  const dead=await page.evaluate(async()=>{const bad=[];for(const u of new Set([...document.querySelectorAll('main a[href],main img')].map(e=>e.href||e.src).filter(u=>u.startsWith(location.origin))))if(!(await fetch(u)).ok)bad.push(u);return bad;});assert.deepEqual(dead,[]);
  assert.deepEqual(errors,[]);await context.close();
 }
 const plain=await browser.newContext({javaScriptEnabled:false}),p=await plain.newPage();
 for(const x of all){await p.goto(`${base}compare/${x.id}.html`);assert.equal(await p.locator('.cmp-whole blockquote:visible').count(),x.questions.flatMap(q=>Object.values(q.passages)).filter(Boolean).length,'without scripts every passage can be read');}
 await plain.close();
 console.log(`Evidence comparisons: ${all.length} passed in both languages`);
}finally{await browser.close();}
