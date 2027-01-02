// The pages inside Our Mission: they fit every width in both languages, the contribution form adds up and sends nothing, and the Guardian card downloads.
// Run: python3 -m http.server 8765 (repo root), then node scripts/test_mission.mjs
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.OA_BASE||'http://127.0.0.1:8765/',cfg=JSON.parse(readFileSync(new URL('../data/support.json',import.meta.url)));
for(const f of ['about.html','support.html','guardians.html','give-to-humanity.html','funding.html','index.html','atlas.html'])assert(!/ko-fi\.com|buy\.stripe|donate\.stripe|paypal\.(com|me)/i.test(readFileSync(new URL('../'+f,import.meta.url),'utf8')),f+' takes no money while contributions are closed');
const PAGES=['support.html','guardians.html','give-to-humanity.html','funding.html'];
const browser=await chromium.launch({args:['--no-sandbox']});
try{
 await Promise.all(PAGES.map(async path=>{
  for(const lang of ['en','es']){
   const context=await browser.newContext({reducedMotion:'reduce'}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   if(lang==='es')await page.addInitScript(()=>localStorage.setItem('oa-research-language','"es"'));
   for(const width of [1920,1440,1000,820,390,320]){
    await page.setViewportSize({width,height:844});await page.goto(base+path);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${path}: no sideways scrolling at ${width} in ${lang}`);
    const cut=await page.evaluate(()=>[...document.querySelectorAll('main h1,main h2,main h3,main b,main p,main span,main legend,main dd')].filter(e=>e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline'&&!e.closest('.mis-sr,.mis-fire')).map(e=>e.textContent));
    assert.deepEqual(cut,[],`${path}: words run out of their column at ${width} in ${lang}`);
   }
   if(lang==='es')assert.equal(await page.locator('main [data-es]').evaluateAll(a=>a.filter(e=>e.textContent!==e.dataset.es&&!e.closest('.mis-facts')).length),0,path+' is all in Spanish');
   assert.deepEqual(errors,[]);
   const dead=await page.evaluate(async()=>{const own=[...new Set([...document.querySelectorAll('main a[href],main img')].map(e=>e.href||e.src).filter(u=>u.startsWith(location.origin)))];const bad=[];for(const u of own){const r=await fetch(u);if(!r.ok)bad.push(u);const id=new URL(u).hash.slice(1);if(id&&!id.includes('=')&&id!=='flame'&&!new DOMParser().parseFromString(await r.text(),'text/html').getElementById(id))bad.push(u);}return bad;});
   assert.deepEqual(dead,[],path+': every link, place and picture on this site opens');
   const heads=await page.locator('main :is(h1,h2,h3)').evaluateAll(a=>a.map(e=>+e.tagName[1]));assert.equal(heads.filter(n=>n===1).length,1,path+' has one h1');
   assert(heads.every((n,i)=>!i||n<=heads[i-1]+1),path+': no heading level is skipped');
   await context.close();
  }
 }));

 // The form
 const page=await browser.newPage({viewport:{width:1300,height:900}}),sent=[];await page.goto(base+'support.html');
 const sum=async id=>(await page.locator('#sum-'+id).textContent()).trim(),choose=(name,value)=>page.locator(`input[name="${name}"][value="${value}"]`).check({force:true});
 page.on('request',r=>sent.push(r.url()));
 assert.equal(await page.inputValue('#amount'),'5');assert.equal(await sum('total'),'$5 one time');assert.equal(await sum('for'),'General Operating Fund');assert.equal(await sum('name'),'Private');
 assert.deepEqual(await page.locator('.mis-amounts button').allTextContents(),cfg.suggested.map(n=>'$'+n));assert.equal(cfg.suggested[0],5);assert.equal(cfg.suggested[1],10);
 const lit=()=>page.locator('.mis-amounts [aria-pressed=true]').allTextContents();assert.deepEqual(await lit(),['$5']);
 await page.click('.mis-amounts [value="10"]');assert.equal(await sum('total'),'$10 one time');assert.deepEqual(await lit(),['$10']);
 // The slider: every dollar from $1 at first, wider steps after that, and the top is the last suggested amount
 const slid=[];await page.locator('#slide').focus();await page.keyboard.press('Home');
 for(let last='';;){const now=await page.inputValue('#amount');if(now===last)break;slid.push(+now);last=now;assert.equal(await page.getAttribute('#slide','aria-valuetext'),'$'+now);await page.keyboard.press('ArrowRight');}
 assert.deepEqual(slid,[...Array(cfg.slider.singles).keys()].map(n=>n+1).concat(Array.from({length:(cfg.slider.to-cfg.slider.singles)/cfg.slider.step},(_,i)=>cfg.slider.singles+(i+1)*cfg.slider.step)));
 // The two buttons move one dollar anywhere, and stop at one
 await page.fill('#amount','37');await page.click('#more');assert.equal(await page.inputValue('#amount'),'38');await page.fill('#amount','2');await page.click('#less');assert.equal(await page.inputValue('#amount'),'1');assert(await page.locator('#less').isDisabled());
 await choose('when','monthly');assert.match(await sum('total'),/^\$1 every month, until you stop it$/);await choose('when','once');
 for(const [typed,total,wrong] of [['40','$40'],['12.50','$12.50'],['12,50','$12.50'],['$1,000','$1,000'],['0','–',1],['-5','–',1],['abc','–',1],['9999999','–',1],['','–']]){
  await page.fill('#amount',typed);assert.equal((await sum('total')).replace(' one time',''),total,`"${typed}"`);assert.equal(!!(await page.locator('#amount-error').textContent()),!!wrong,`"${typed}" is ${wrong?'':'not '}explained`);
 }
 await page.fill('#amount','5');
 await page.locator('#truth [data-purpose]').click();assert.equal(await sum('for'),'Preserve the Truth','a duty leads to the form with its purpose chosen');
 await page.locator('.mis-more summary').click();await choose('tribute','memory');await page.fill('#tribute-name','<b>Ana</b>');assert.equal(await sum('tribute'),'In memory of <b>Ana</b>','what is typed is only ever shown as words');
 await choose('public','yes');await page.fill('#public-name','Sam');assert.equal(await sum('name'),'Sam');
 // Closed: nothing can be sent, nothing is kept, and the page says so
 assert.equal(cfg.open,false);assert(await page.locator('#give button[type=submit]').isDisabled());assert.match(await page.locator('.mis-closed').textContent(),/not open yet/);
 await page.locator('#public-name').press('Enter');assert.equal(new URL(page.url()).search,'');
 assert.deepEqual(sent.filter(u=>!u.startsWith(base)),[],'nothing goes to anyone else');
 assert.equal(await page.evaluate(()=>/Ana|Sam/.test(JSON.stringify({...localStorage,...sessionStorage})+document.cookie)),false);
 assert.equal(await page.locator('#give input:checked[name=public]').count(),1);
 // The bar shows once the form is out of sight, on every screen, and each amount on it goes back to the form already set
 for(const width of [1300,390]){
  await page.setViewportSize({width,height:844});await page.goto('about:blank');await page.goto(base+'support.html');const bar=page.locator('.mis-bar');await page.waitForTimeout(200);assert(await bar.isHidden());
  await page.locator('#educate h3').scrollIntoViewIfNeeded();await bar.waitFor({state:'visible'});await page.click('.mis-bar [data-amount="10"]');await bar.waitFor({state:'hidden'});assert.equal(await page.inputValue('#amount'),'10');
  await page.waitForFunction(()=>{const r=document.querySelector('#amount').getBoundingClientRect();return r.top>60&&r.bottom<innerHeight;});
 }
 await page.close();

 // The card
 const g=await browser.newPage({viewport:{width:1300,height:900},acceptDownloads:true});await g.goto(base+'guardians.html');assert.deepEqual(await g.locator('.mis-ways a').evaluateAll(a=>a.map(e=>e.getAttribute('href'))),['index.html','people/index.html','research.html','index.html?category=claims','teachers.html','workspace.html']);await g.waitForFunction(()=>document.getElementById('card-art').getContext('2d').getImageData(430,470,1,1).data[0]>0);
 const look=()=>g.evaluate(()=>document.getElementById('card-art').toDataURL().length),before=await look();await g.fill('#card-name','Ana García');await g.selectOption('#card-part','Teacher');assert.notEqual(await look(),before);
 const [file]=await Promise.all([g.waitForEvent('download'),g.click('#card-form button')]);assert.equal(file.suggestedFilename(),'guardian-of-history-card.png');assert.equal(readFileSync(await file.path()).readUInt32BE(16),1600);
 assert.equal(await g.evaluate(()=>JSON.stringify({...localStorage}).includes('Ana')),false,'the name is not kept');
 assert(!/\$|amount/i.test(await g.locator('#card').textContent()),'the card says nothing about money');
 console.log('Passed the Our Mission pages.');
}finally{await browser.close();}
