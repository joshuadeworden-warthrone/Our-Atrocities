// The timeline of belief: every moment is on it once, the filters, the size, the journeys, the keyboard and the list without a script.
// Run: python3 -m http.server 8765 (repo root), then node scripts/test_belief_timeline.mjs
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
const base=(process.env.OA_BASE||'http://127.0.0.1:8765/')+'belief/timeline.html',read=f=>JSON.parse(readFileSync(new URL('../data/'+f,import.meta.url)));
const data=read('belief.json'),extra=read('belief-timeline.json'),total=data.profiles.reduce((n,p)=>n+p.chronology.length+p.parts.flatMap(x=>x.chapters||[]).length,0);
const browser=await chromium.launch({args:['--no-sandbox']});
const open=async(o={},hash='',init)=>{const page=await browser.newPage({viewport:{width:1366,height:900},reducedMotion:'reduce',...o}),errors=[];page.on('pageerror',e=>errors.push(e.message));if(init)await page.addInitScript(init);await page.goto(base+hash);return {page,errors,marks:()=>page.locator('.bt-lane a').count(),card:()=>page.textContent('.bt-now .bp-moment h3')};};
const jobs=[
 async()=>{  // Filters, lanes and size
  const {page,errors,marks,card}=await open();await page.waitForSelector('.bt-lane');assert.equal(await marks(),total);assert.equal(await page.locator('.bt-lane').count(),data.profiles.length);
  // Nothing lies on top of something else in a lane
  assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('.bt-lane')].flatMap(l=>{const r=[...l.querySelectorAll('a')].map(a=>[a.offsetLeft,a.offsetTop,a.offsetLeft+a.offsetWidth,a.title]);return r.filter((a,i)=>r.some((b,j)=>j>i&&a[1]===b[1]&&a[0]<b[2]-2&&b[0]<a[2]-2)).map(a=>a[3]);})),[]);
  await page.selectOption('[name=kind]','dark');const dark=data.profiles.flatMap(p=>p.parts.flatMap(x=>x.chapters||[])).length;assert.equal(await marks(),dark);assert.equal(await page.evaluate(()=>[...document.querySelectorAll('#list li')].filter(l=>!l.hidden).length),dark,'the list follows');
  await page.selectOption('[name=where]','latin-america');assert(await page.locator('.bt-lane a[title*="Maya books"]').count());assert(!await page.locator('.bt-lane a[title*="Old Believers"]').count());
  await page.selectOption('[name=kind]','');await page.selectOption('[name=where]','');await page.selectOption('[name=lanes]','where');assert(await marks()>total,'a moment in two parts of the world is in both lanes');await page.selectOption('[name=lanes]','of');
  await page.click('.bt-of summary');await page.click('[data-all=""]');assert.equal(await marks(),0);assert.match(await page.textContent('.bt-count'),/Nothing fits/);await page.check('[name=of][value=lakota]');await page.check('[name=of][value=shinto]');assert.equal(await page.locator('.bt-lane').count(),2);await page.click('[data-all="1"]');await page.keyboard.press('Escape');
  const wide=()=>page.evaluate(()=>document.querySelector('.bt-strip').offsetWidth),was=await wide();await page.click('[data-zoom=in]');assert(await wide()>was*1.5);await page.click('[data-era="5"]');assert.equal(await page.getAttribute('[data-era="5"]','aria-pressed'),'true');
  const seen=await page.evaluate(()=>{const b=document.querySelector('.bt-scroll').getBoundingClientRect();return [...document.querySelectorAll('.bt-axis span')].filter(s=>{const r=s.getBoundingClientRect();return r.left>=b.left-1&&r.right<=b.right;}).map(s=>s.textContent);});assert(seen.includes('1900')&&!seen.includes('1500'),seen.join());
  // One moment, and what else happened then
  await page.click('[data-era="0"]');await page.click('.bt-lane a[title*="Christians killed at Najran"]');assert.equal(await card(),'Christians killed at Najran');assert.match(page.url(),/#judaism-christians-killed-at-najran$/);assert.match(await page.textContent('.bt-same'),/does not mean because/);const next=await page.textContent('.bt-same button b');await page.click('.bt-same button');assert.equal(await card(),next);
  assert.deepEqual(errors,[]);await page.close();
 },
 async()=>{  // Journeys and playing
  const {page,errors,marks,card}=await open();
  for(const j of extra.journeys){await page.click(`[data-journey=${j.id}]`);assert.equal(await marks(),j.stops.length,j.id);assert.equal((await card()).replace(/’/g,"'"),j.stops[0].split(':').slice(1).join(':').replace(/’/g,"'"));assert(page.url().endsWith('#journey='+j.id));}
  const last=extra.journeys.at(-1);await page.click('[data-step="1"]');assert.match(await page.textContent('.bt-count'),new RegExp(`2 of ${last.stops.length}`));
  await page.clock.install();await page.click('[data-play]');assert.equal(await page.textContent('[data-play]'),'Pause');await page.clock.runFor(8100);assert.match(await page.textContent('.bt-count'),/3 of/);await page.selectOption('[name=pace]','4');await page.clock.runFor(4100);assert.match(await page.textContent('.bt-count'),/4 of/);await page.click('[data-play]');await page.clock.runFor(30000);assert.match(await page.textContent('.bt-count'),/4 of/,'it stays where it was paused');await page.click('[data-play]');await page.clock.runFor(60000);assert.equal(await page.textContent('[data-play]'),'Play','it stops at the end');
  await page.click('[data-leave]');assert.equal(await marks(),total);assert.deepEqual(errors,[]);await page.close();
 },
 async()=>{  // Addresses and the keyboard
  let v=await open({},'#of=shinto');assert.equal(await v.page.locator('.bt-lane').count(),1);await v.page.close();
  v=await open({},'#lakota-wounded-knee');assert.equal(await v.card(),'Wounded Knee');const {page}=v;await page.focus('.bt-lane a[tabindex="0"]');await page.keyboard.press('ArrowRight');const a=await v.card();assert.notEqual(a,'Wounded Knee');await page.keyboard.press('ArrowLeft');assert.equal(await v.card(),'Wounded Knee');await page.keyboard.press('ArrowDown');assert.match(await page.textContent('.bt-now .bp-tags'),/humanism/i);
  assert.equal(await page.locator('.bt-lane a[tabindex="0"]').count(),1,'the lanes are one stop for the Tab key');assert.deepEqual(v.errors,[]);await page.close();
 },
 async()=>{  // Without a script the whole list is open
  const page=await browser.newPage({javaScriptEnabled:false});await page.goto(base);assert(await page.isHidden('#lanes')&&await page.isHidden('#journeys'));assert.equal(await page.locator('#list li:visible').count(),total);await page.close();
 },
 ...[[390,844],[320,568],[820,1100]].map(([width,height])=>async()=>{  // Nothing sticks out, and a finger can hit everything
  const {page,errors}=await open({viewport:{width,height}},'',()=>localStorage.setItem('oa-research-language','"es"'));await page.waitForSelector('.bt-lane');assert.match(await page.textContent('h1'),/línea del tiempo/);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`sideways at ${width}`);await page.click('[data-journey=throne-and-altar]');assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('.bt-page button,.bt-page select,.bt-of summary')].filter(e=>e.offsetHeight&&e.offsetHeight<43).map(e=>e.textContent)),[]);assert.deepEqual(errors,[]);await page.close();
 })];
try{await Promise.all(jobs.map(j=>j()));console.log(`The timeline of belief passed: ${total} moments, ${extra.journeys.length} journeys`);}finally{await browser.close();}
