// The first moment of loading must already be the finished design (the editor, Dec 22: the old header flashed up before the scripts ran).
// Scripts are held back, the page is measured, then they are released and it is measured again: nothing in the frame may move or change its words.
// Run: python3 -m http.server 8765 (repo root), then node scripts/test_first_paint.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.OA_BASE||'http://127.0.0.1:8765/';
const read=f=>{const d=JSON.parse(fs.readFileSync(f,'utf8'));return Array.isArray(d)?d:d.events||d.people;};
const person=read('data/people.json').find(p=>p.content_warning);
const browser=await chromium.launch({headless:true,...(process.env.OA_CHROMIUM?{executablePath:process.env.OA_CHROMIUM}:{}),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const failures=[],check=(ok,msg)=>{if(!ok)failures.push(msg);console.log((ok?'ok   ':'FAIL ')+msg);};
const isScript=/\.m?js(\?|$)/,early=/\/prefs\.js/;   // prefs.js sits in the head and runs before anything is drawn
// What the reader sees of the frame: place and words of each part.
const FRAME=['.topbar','.brand h1','.brand p','.brand-mark','#theia','#theia-toggle','.oa-institution-nav>a','.cc-launch','#open-settings','.oa-mapbar','[data-discover]','#open-about','#toggle-filters','.oa-view-switch','.oa-map-control','.oa-layer-panel','#story'];
const frame=page=>page.evaluate(sels=>{const out={};for(const s of sels)document.querySelectorAll(s).forEach((el,i)=>{
  const r=el.getBoundingClientRect(),shown=r.width>0&&r.height>0&&getComputedStyle(el).visibility!=='hidden';
  const words=/story|topbar|mapbar/.test(s)?'':el.matches('[data-discover]')?(el.querySelector('span')||el).textContent.trim():el.textContent.trim().replace(/\s+/g,' ');
  // The chosen years join the last button of the bar, where nothing stands after it, and the number of filters sits on a corner.
  // The story panel keeps its place; its height may follow its text.
  out[s+'#'+i]=shown?[Math.round(r.x),s==='#story'?'':Math.round(r.y),el.id==='discover-period'?'':Math.round(r.width),s==='#story'?'':Math.round(r.height),s==='.oa-layer-panel'||el.id==='toggle-filters'?'':words].join(' '):'not shown';});
  return out;},FRAME);
// A clean Earth from the first paint on, unless the address asks for records.
const pressed=page=>page.evaluate(()=>document.body.classList.contains('atlas-quiet')?'a clean Earth':'records');
async function held(path,opts={}){
  const context=await browser.newContext({viewport:{width:opts.w||1280,height:opts.h||800},locale:opts.locale||'en-US'});
  const page=await context.newPage();let open;const gate=new Promise(r=>{open=r;});
  await page.route(isScript,async r=>{if(!early.test(r.request().url()))await gate;await r.continue().catch(()=>{});});
  await page.goto(base+path,{waitUntil:'commit'});await page.waitForSelector('.foot',{state:'attached'});await page.waitForTimeout(400);
  return {page,open,done:()=>context.close()};
}
// Asks the page every 100 ms. Playwright's own "visible" waits for animation frames, which the software-drawn globe can hold up for many seconds.
const storyOpen=page=>page.waitForFunction(()=>{const s=document.querySelector('#story[data-story="abu-ghraib"]');return s&&!s.hidden&&s.offsetHeight>0&&getComputedStyle(s).visibility==='visible';},null,{timeout:10000,polling:100}).then(()=>true,()=>false);
const appReady=page=>page.waitForFunction(()=>window.OurAtrocities&&/\d/.test(document.querySelector('#oa-atlas-status-text').textContent),null,{timeout:60000});

const jobs=[];
for(const [w,h] of [[1280,800],[1000,800],[768,1024],[390,844],[320,640]])for(const [path,tab] of [['atlas.html','a clean Earth'],['atlas.html#section=covert','records']])jobs.push(async()=>{
  const tag=`${path} at ${w}`,{page,open,done}=await held(path,{w,h});
  const a=await frame(page),tabA=await pressed(page);
  check(!/Facts & Atrocities/.test(await page.textContent('body')),`${tag}: no old section names`);
  check(a['.oa-mapbar#0']&&a['.oa-mapbar#0']!=='not shown',`${tag}: finished header is in the first paint`);
  check(tabA===tab,`${tag}: first paint shows ${tab} (${tabA})`);
  open();await appReady(page);await page.waitForTimeout(1200);
  const z=await frame(page),moved=Object.keys(z).filter(k=>a[k]!==z[k]);
  check(!moved.length,`${tag}: nothing in the frame changes when scripts finish${moved.map(k=>`\n       ${k}: ${a[k]} -> ${z[k]}`).join('')}`);
  check(await pressed(page)===tab,`${tag}: still ${tab}`);
  await done();
});
// The reading page and Spanish must be right from the start too.
// A personal profile: finished header, name and content note before any other script, and nothing moves afterwards.
for(const w of [1280,390])jobs.push(async()=>{const context=await browser.newContext({viewport:{width:w,height:800}}),page=await context.newPage();
  let open;const gate=new Promise(r=>{open=r;});await page.route(isScript,async r=>{if(!/\/(prefs|profile)\.js/.test(r.request().url()))await gate;await r.continue().catch(()=>{});});
  const look=()=>page.evaluate(()=>['.site-header','.wordmark','.site-nav','.pf-crumbs','.pf-head h1','.pf-go','.pf-note'].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return s+' '+[r.x,r.y,r.width].map(Math.round).join(' ');}).join('|'));
  await page.goto(base+`people/${person.id}.html`,{waitUntil:'commit'});await page.waitForSelector('.footer',{state:'attached'});await page.waitForTimeout(500);
  const a=await look();check(await page.isVisible('.pf-note')&&!await page.isVisible('.pf-text'),`profile at ${w}: the content note is there before the scripts`);
  open();await page.waitForLoadState('load');await page.waitForTimeout(900);const z=await look();check(a===z,`profile at ${w}: nothing moves when scripts finish\n${a===z?'':a+'\n'+z}`);
  await page.click('#ack');check(await page.isVisible('.pf-text')&&!await page.isVisible('.pf-note'),`profile at ${w}: Continue reading opens the story`);await context.close();});
jobs.push(async()=>{const {page,done}=await held('atlas.html',{locale:'es-ES'});
  const t=await page.evaluate(()=>['.oa-institution-nav','.section-btn','.discover','#oa-atlas-loading','#toggle-filters'].map(s=>document.querySelector(s).textContent.trim()).join(' '));
  check(/Bóveda de evidencias/.test(t)&&/Elige un tema/.test(t)&&/Cargando el Atlas/.test(t)&&/Investigar/.test(t)&&!/History|Evidence Vault|Loading|Research/.test(t),`Spanish: first paint is in Spanish (${t.slice(0,90)}…)`);await done();});
// A Vault record page: finished header, title and content note before any script, and nothing moves afterwards.
for(const w of [1280,390])jobs.push(async()=>{const context=await browser.newContext({viewport:{width:w,height:800}}),page=await context.newPage();
  let open;const gate=new Promise(r=>{open=r;});await page.route(isScript,async r=>{if(!/\/(prefs|record)\.js/.test(r.request().url()))await gate;await r.continue().catch(()=>{});});
  const look=()=>page.evaluate(()=>['.site-header','.wordmark','.site-nav','#open-settings','.record-crumbs','.record-head h1','.record-go','.warning','.record-facts'].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return s+' '+[r.x,r.y,r.width].map(Math.round).join(' ');}).join('|'));
  await page.goto(base+'events/abu-ghraib.html',{waitUntil:'commit'});await page.waitForSelector('.record-foot',{state:'attached'});await page.waitForTimeout(500);
  const a=await look();check(await page.isVisible('.warning')&&!await page.isVisible('.record-text'),`record page at ${w}: the content note is there before the scripts`);
  open();await page.waitForLoadState('load');await page.waitForTimeout(900);const z=await look();check(a===z,`record page at ${w}: nothing moves when scripts finish\n${a===z?'':a+'\n'+z}`);await context.close();});
// A refresh of the Atlas with a story open returns to the globe, so the story must not appear for a moment first.
jobs.push(async()=>{const context=await browser.newContext({viewport:{width:1280,height:800}}),page=await context.newPage();
  let hold=false,open;const gate=new Promise(r=>{open=r;});
  await page.route(isScript,async r=>{if(hold&&!early.test(r.request().url()))await gate;await r.continue().catch(()=>{});});
  await page.goto(base+`atlas.html#person=${person.id}`,{waitUntil:'commit'});await page.waitForSelector('.foot',{state:'attached'});hold=true;
  await page.reload({waitUntil:'commit'});await page.waitForSelector('.foot',{state:'attached'});await page.waitForTimeout(300);
  check(!await page.isVisible('#story'),'refresh: the story does not flash before the globe');
  open();await appReady(page);await page.waitForFunction(()=>!document.documentElement.classList.contains('oa-fresh'),null,{timeout:60000});check(!await page.isVisible('#story')&&/atlas\.html/.test(page.url()),'refresh: ends on the globe');
  await page.evaluate(()=>window.OurAtrocities.openStory?window.OurAtrocities.openStory('abu-ghraib'):(location.hash='event=abu-ghraib'));
  check(await storyOpen(page),'refresh: a story can still be opened afterwards');await context.close();});
// The map redraws while a story link is being followed: the link must win. The page used to write its own address over it.
jobs.push(async()=>{const context=await browser.newContext({viewport:{width:1280,height:800}}),page=await context.newPage();
  await page.goto(base+'atlas.html',{waitUntil:'commit'});await appReady(page);
  await page.evaluate(()=>{location.hash='event=abu-ghraib';document.querySelector('#t-from').dispatchEvent(new Event('input',{bubbles:true}));});
  check(await storyOpen(page),'a story link opens even if the map redraws at that moment');await context.close();});
// Scripts that never arrive: the page still says what happened and leads somewhere.
for(const [name,re] of [['no script arrives',/\.m?js(\?|$)/],['the starting script fails',/boot\.mjs/],['the atlas script fails',/atlas-ux\.js/],['the app script fails',/\/app\.js/]])jobs.push(async()=>{
  const context=await browser.newContext({viewport:{width:390,height:844}}),page=await context.newPage();await page.route(re,r=>r.abort());
  await page.goto(base+'atlas.html',{waitUntil:'commit'});
  const ok=await page.waitForFunction(()=>{const l=document.querySelector('#oa-atlas-loading');return l&&l.offsetHeight&&!l.querySelector('.oa-loader-ring')&&/unavailable|did not/i.test(l.textContent)&&l.querySelector('a[href="index.html"]')&&l.querySelector('a[href="events/index.html"]');},null,{timeout:12000}).then(()=>true,()=>false);
  check(ok,`${name}: the Atlas says so and links to the Vault and the event list`);
  // The menu opens at once, but where the globe is still starting a slow machine draws nothing for five seconds or more, so this waits as long as the check above.
  await page.click('.cc-launch');await page.waitForSelector('.cc[open]',{timeout:12000});// Where the menu's own script arrived its groups are folded, and a tap opens one; where it did not, everything stands open.
  const web=await page.waitForFunction(()=>{const a=document.querySelector('.cc-panel a[href="web.html"]');if(a.offsetHeight)return true;a.closest('.cc-group').querySelector('.cc-fold')?.click();return false;},null,{timeout:12000,polling:300}).then(()=>true,()=>false);check(web&&await page.isVisible('.cc-panel a[href="people/index.html"]'),`${name}: the phone menu still reaches every section`);
  await context.close();});
jobs.push(async()=>{const context=await browser.newContext({javaScriptEnabled:false}),page=await context.newPage();
  await page.goto(base+`people/${person.id}.html`);check(await page.locator('.pf-part p').first().isVisible()&&!await page.locator('#ack').isVisible(),'JavaScript off: the story is readable, with no button that does nothing');await context.close();});

// Four at a time keeps the run short without starving the software renderer.
const only=process.env.OA_ONLY?jobs.slice(...process.env.OA_ONLY.split(',').map(Number)):jobs;
await Promise.all([0,1,2,3].map(async()=>{let j;while((j=only.shift()))try{await j();}catch(e){check(false,e.message.split('\n')[0]);}}));
await browser.close();
assert.equal(failures.length,0,`${failures.length} first-paint checks failed`);
console.log('Passed first-paint checks.');
