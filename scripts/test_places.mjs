// The Site Profiles: both pages fit every width in both languages, the line between the photographs moves by hand and by key, every link and
// picture on this site opens, the pages read whole without scripts, and the Atlas and the record lead to them.
// Run: python3 -m http.server 8765 (repo root), then node scripts/test_places.mjs
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.OA_BASE||'http://127.0.0.1:8765/',json=f=>JSON.parse(readFileSync(new URL('../data/atlas/'+f,import.meta.url)));
const profiles=json('profiles.json').places,places=json('places.json').places,ids=Object.keys(profiles);
for(const p of places)assert.equal(!!p.profile,ids.includes(p.id),p.id+': the Atlas links to a profile exactly when there is one');
const browser=await chromium.launch({executablePath:process.env.OA_CHROMIUM||undefined,args:['--no-sandbox']});
try{
 for(const id of ids)for(const lang of ['en','es']){
  const path=`places/${id}.html`,context=await browser.newContext({reducedMotion:'reduce'}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  if(lang==='es')await page.addInitScript(()=>localStorage.setItem('oa-research-language','"es"'));
  for(const width of [1920,1440,1000,820,390,320]){
   await page.setViewportSize({width,height:844});await page.goto(base+path);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${path}: no sideways scrolling at ${width} in ${lang}`);
   const cut=await page.evaluate(()=>[...document.querySelectorAll('main :is(h1,h2,h3,b,p,a,button,dt,dd,figcaption)')].filter(e=>e.offsetParent&&getComputedStyle(e).display!=='inline'&&e.scrollWidth>e.clientWidth+1).map(e=>e.textContent.slice(0,40)));
   assert.deepEqual(cut,[],`${path}: words run out of their column at ${width} in ${lang}`);
   // The two names over the photographs never touch, and the numbered spots stay on the photographs.
   const [a,b]=await Promise.all(['.pl-before figcaption','.pl-after figcaption'].map(s=>page.locator(s).boundingBox()));assert(a.x+a.width<=b.x,`${path}: the two names overlap at ${width}`);
   const lens=await page.locator('#pl-lens').boundingBox();for(const d of await page.locator('.pl-dots li').all()){const q=await d.boundingBox();assert(q.x>=lens.x&&q.x+q.width<=lens.x+lens.width&&q.y>=lens.y&&q.y+q.height<=lens.y+lens.height,'a spot lies off the photographs');}
  }
  assert.equal(await page.locator('.pl-dots li').count(),await page.locator('.pl-spots li').count());
  // The line: by key, and by dragging.
  const line=page.locator('#pl-line'),at=()=>page.locator('#pl-lens').evaluate(e=>e.style.getPropertyValue('--x'));
  await page.setViewportSize({width:1200,height:900});await line.scrollIntoViewIfNeeded();await line.focus();await page.keyboard.press('Home');assert.equal(await at(),'0%');await page.keyboard.press('ArrowRight');assert.equal(await at(),'1%');
  assert.match(await line.getAttribute('aria-valuetext'),lang==='es'?/antes/:/before/);
  const box=await line.boundingBox(),y=Math.max(box.y,0)+60;await page.mouse.move(box.x+box.width*.3,y);await page.mouse.down();await page.mouse.move(box.x+box.width*.7,y,{steps:4});await page.mouse.up();
  assert(Math.abs(parseFloat(await at())-70)<=2,'the line follows the hand: '+await at());
  if(lang==='es')assert.equal(await page.locator('main [data-es]').evaluateAll(a=>a.filter(e=>e.textContent!==e.dataset.es).length),0,path+' is all in Spanish');
  const dead=await page.evaluate(async()=>{const bad=[];for(const u of new Set([...document.querySelectorAll('main a[href],main img')].map(e=>(e.href||e.src)).filter(u=>u.startsWith(location.origin)))){const [f,h]=u.split('#');const r=await fetch(f);
   if(!r.ok)bad.push(u);else if(h&&!/=/.test(h)&&f===location.href.split('#')[0]&&!document.getElementById(h))bad.push(u);}return bad;});
  assert.deepEqual(dead,[],path+': every link and picture on this site opens');
  const heads=await page.locator('main :is(h1,h2,h3)').evaluateAll(a=>a.map(e=>+e.tagName[1]));assert.equal(heads.filter(n=>n===1).length,1);assert(heads.every((n,i)=>!i||n<=heads[i-1]+1),path+': no heading level is skipped');
  assert.deepEqual(errors,[]);await context.close();
 }
 // Without scripts both photographs stand whole, and nothing asks to be moved.
 const plain=await browser.newContext({javaScriptEnabled:false}),still=await plain.newPage();
 for(const id of ids){await still.goto(base+`places/${id}.html`);const [a,b]=await Promise.all(['.pl-before','.pl-after'].map(s=>still.locator(s).boundingBox()));assert(b.y>=a.y+a.height,'the photographs stand one above the other');assert(!await still.locator('#pl-line').isVisible());}
 await plain.close();
 const record=await browser.newPage();
 for(const p of places.filter(p=>p.profile)){await record.goto(base+`events/${p.record}.html`);assert(await record.locator(`main a[href="${p.profile}"]`).first().isVisible(),'the record leads to '+p.profile);}
 console.log(`Site Profiles: ${ids.length} pages pass in both languages`);
}finally{await browser.close();}
