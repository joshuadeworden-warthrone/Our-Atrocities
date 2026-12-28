// The Historical Literacy Academy: both pages fit every width in both languages, a lesson can be worked through from the case to the end,
// a wrong answer never opens the next step, nothing is stored for longer than the visit or sent, and the lesson reads whole without scripts.
// Run: python3 -m http.server 8765 (repo root), then node scripts/test_academy.mjs
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.OA_BASE||'http://127.0.0.1:8765/',course=JSON.parse(readFileSync(new URL('../data/academy.json',import.meta.url)));
const open=course.lessons.filter(m=>m.state==='open'),PAGES=['academy.html',...open.map(m=>`academy/${m.id}.html`)];
const browser=await chromium.launch({executablePath:process.env.OA_CHROMIUM||undefined,args:['--no-sandbox']});
// The best answer of a step: the option, the words to mark, or any weight.
const solve=async page=>{const step=page.locator('.aca-step.is-on'),kind=await step.getAttribute('data-kind');
 if(kind==='choose')await step.locator('.aca-opt[data-right]').click();
 else if(kind==='mark')await step.locator(`.aca-part[data-i="${await step.getAttribute('data-target')}"]`).click();
 else await step.locator('.aca-opt').first().click();};
try{
 for(const path of PAGES)for(const lang of ['en','es']){
  const context=await browser.newContext({reducedMotion:'reduce'}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  if(lang==='es')await page.addInitScript(()=>localStorage.setItem('oa-research-language','"es"'));
  const fits=async where=>{assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${path}: no sideways scrolling ${where} in ${lang}`);
   const cut=await page.evaluate(()=>[...document.querySelectorAll('main :is(h1,h2,h3,b,p,button,dd,figcaption)')].filter(e=>e.offsetParent&&e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline').map(e=>e.textContent));
   assert.deepEqual(cut,[],`${path}: words run out of their column ${where} in ${lang}`);};
  for(const width of [1920,1440,1000,820,390,320]){
   await page.setViewportSize({width,height:844});await page.goto(base+path);await fits('at '+width);
   if(path!=='academy.html'&&(width===1440||width===320)){
    await page.click('#aca-begin');const n=+await page.locator('main').getAttribute('data-steps');
    for(let i=0;i<n;i++){
     assert.match(await page.locator('#aca-count').textContent(),new RegExp(`${i+1}\\D+${n}`),'the count says where you are');
     assert(await page.locator('#aca-next').isDisabled(),`step ${i+1} cannot be passed without an answer`);
     assert.equal(await page.locator('.aca-step:visible').count(),1,'one step is shown at a time');
     const step=page.locator('.aca-step.is-on'),kind=await step.getAttribute('data-kind');
     if(kind==='choose'){await step.locator('.aca-opt:not([data-right])').first().click();assert(await page.locator('#aca-next').isDisabled(),`step ${i+1}: another answer does not open the next step`);assert((await step.locator('.aca-said').textContent()).length>10,'and it is answered in words');assert.equal(await step.locator('.aca-more:visible').count(),0,'what follows the best answer stays out of sight');}
     if(kind==='mark'){const t=await step.getAttribute('data-target');await step.locator(`.aca-part:not([data-i="${t}"])`).first().click();assert(await page.locator('#aca-next').isDisabled());}
     await solve(page);await fits(`on step ${i+1} at ${width}`);
     for(const b of await step.locator('.aca-opt,.aca-part').all()){const box=await b.boundingBox();assert(box.height>=24,'answers are large enough to tap');}
     assert(await page.locator('#aca-next').isEnabled());await page.click('#aca-next');
    }
    assert(await page.locator('#end').isVisible());assert(await page.locator('#learned-h').evaluate(e=>e===document.activeElement),'the end takes the focus');await fits('at the end at '+width);
    // The place is kept through a reload (changing the language reloads), and Start again forgets every answer.
    await page.reload();assert(await page.locator('#end').isVisible(),'a reload keeps the place');
    await page.click('#aca-again');assert(await page.locator('#scene').isVisible());assert.equal(await page.locator('.aca-opt[aria-pressed=true]').count(),0);
    assert.equal(await page.evaluate(()=>Object.keys(localStorage).filter(k=>/academy/.test(k)).length),0,'nothing is stored beyond the visit');
   }
  }
  if(lang==='es'){assert.equal(await page.locator('main [data-es]').evaluateAll(a=>a.filter(e=>e.textContent!==e.dataset.es).length),0,path+' is all in Spanish');
   if(path!=='academy.html')assert(await page.locator('.aca-orig').first().evaluate(e=>!e.hidden),'a translated quotation shows its English original');}
  const dead=await page.evaluate(async()=>{const own=[...new Set([...document.querySelectorAll('main a[href],main img')].map(e=>e.href||e.src).filter(u=>u.startsWith(location.origin)))];const bad=[];for(const u of own){const r=await fetch(u);if(!r.ok){bad.push(u);continue;}const id=new URL(u).hash.slice(1);if(id&&!/workspace\.html$/.test(new URL(u).pathname)&&!id.includes('=')&&!new DOMParser().parseFromString(await r.text(),'text/html').getElementById(id))bad.push(u);}return bad;});
  assert.deepEqual(dead,[],path+': every link, place and picture on this site opens');
  const heads=await page.locator('main :is(h1,h2,h3)').evaluateAll(a=>a.map(e=>+e.tagName[1]));assert.equal(heads.filter(n=>n===1).length,1,path+' has one h1');assert.ok(!/\{q:/.test(await page.content()),path+' has no unfilled quotation');
  assert(heads.every((n,i)=>!i||n<=heads[i-1]+1),path+': no heading level is skipped');
  assert.deepEqual(errors,[]);await context.close();
 }
 // The lessons page says plainly which lessons exist.
 const page=await browser.newPage();await page.goto(base+'academy.html');
 assert.equal(await page.locator('.aca-card a.btn').count(),open.length);assert.equal(await page.locator('.aca-wait').count(),course.lessons.length-open.length,'a lesson that is not written says so');
 await page.close();
 // Without scripts the whole lesson can be read, with the best answers marked.
 const plain=await browser.newContext({javaScriptEnabled:false}),p=await plain.newPage();
 for(const m of open){await p.goto(`${base}academy/${m.id}.html`);const n=await p.locator('.aca-step').count();
  assert.equal(await p.locator('.aca-step:visible').count(),n);assert(await p.locator('.aca-reply').first().isVisible());assert(await p.locator('#learned-h').isVisible());}
 await plain.close();
 console.log(`Academy: ${PAGES.length} pages, ${open.length} lessons worked through in two languages`);
}finally{await browser.close();}
