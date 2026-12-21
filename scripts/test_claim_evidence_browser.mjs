// Real-browser checks for sentence-level evidence on desktop and phone widths: placement, keyboard,
// focus, screen reader roles, shared links, reduced motion and high contrast.
// Run: python3 -m http.server 8765 (repo root), then node scripts/test_claim_evidence_browser.mjs
// Set OA_SHOTS=<folder> to also save screenshots of each state.
import {chromium as pw} from 'playwright';
import fs from 'node:fs';
const B=process.env.OA_BASE||'http://127.0.0.1:8765/';
let b;const launch=async()=>{b=await pw.launch({headless:true,...(process.env.OA_CHROMIUM?{executablePath:process.env.OA_CHROMIUM}:{}),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});};
const out=process.env.OA_SHOTS?process.env.OA_SHOTS.replace(/\/?$/,'/'):'';if(out)fs.mkdirSync(out,{recursive:true});
const fails=[];const check=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails.push(m);};
async function open(name,vw,vh,path,opt={}){
  if(b) await b.close().catch(()=>{}); await launch();
  const ctx=await b.newContext({viewport:{width:vw,height:vh},deviceScaleFactor:opt.dsf||2,hasTouch:!!opt.touch,reducedMotion:opt.reduced?'reduce':'no-preference'});
  // Light quality skips the 3D globe, which is slow in software rendering and not under test here.
  await ctx.addInitScript(p=>localStorage.setItem('oa-prefs',JSON.stringify(p)),Object.assign({quality:'lite'},opt.prefs||{}));
  const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))p.errs.push(m.text())});
  await p.goto(B+path,{waitUntil:'domcontentloaded'});
  await p.waitForSelector('#story:not([hidden])',{timeout:40000});
  // The static story shows before the app starts, so wait for the app: a content note or the linked statements.
  await p.waitForSelector('#ack, .oa-claim',{timeout:40000});if(await p.$('#ack'))await p.click('#ack');
  await p.waitForSelector('.oa-claim',{timeout:15000});
  await p.waitForTimeout(700);
  return {ctx,p};
}
const shot=async(p,sel,path)=>{if(!out)return;try{await p.$eval(sel,el=>el.scrollIntoView({block:'start'}));await p.waitForTimeout(500);const bb=await (await p.$(sel)).boundingBox();const vh=p.viewportSize().height;const y=Math.max(0,bb.y-8);await p.screenshot({path,timeout:15000,clip:{x:Math.max(0,bb.x-8),y,width:bb.width+16,height:Math.max(50,Math.min(bb.height+16,vh-y))}});}catch(e){console.log('     (screenshot skipped)');}};
const inView=async(p,sel)=>p.$eval(sel,el=>{const r=el.getBoundingClientRect();const s=document.getElementById('story');const sc=getComputedStyle(s).overflowY!=='visible'&&s.scrollHeight>s.clientHeight?s.getBoundingClientRect():{top:0,bottom:innerHeight};return {top:r.top-sc.top,bottom:sc.bottom-r.bottom,h:r.height,vh:sc.bottom-sc.top};});
const which=process.argv[2]||'all';
// Desktop atlas
if(which==='all'||which==='desktop'){
const {ctx,p}=await open('desktop',1280,800,'index.html#event=federal-indian-boarding-schools');
check((await p.$$('.oa-claim')).length===7,'desktop: 7 statements linked');
const sameLine=await p.$eval('.oa-claim[data-claim="c1"]',a=>{const r=a.getClientRects();const last=r[r.length-1];const ref=a.nextElementSibling.getBoundingClientRect();return Math.abs(ref.top-last.top)<8;});
check(sameLine,'desktop: citation numbers stay on the sentence line');
check(await p.$eval('.oa-claim[data-claim="c2"] .oa-claim-glyph',g=>getComputedStyle(g).display!=='none'),'marking: evidence seal shows after the statement');
check(await p.$eval('.oa-claim[data-claim="c2"]',a=>getComputedStyle(a).textDecorationLine==='none'),'marking: no underline under the statement');
await (await p.$('.oa-claim-intro')).scrollIntoViewIfNeeded();await p.waitForTimeout(300);
if(out)await p.screenshot({path:out+'desktop-intro.png',timeout:15000}).catch(()=>console.log('     (screenshot skipped)'));
await p.click('.oa-claim[data-claim="c4"]');await p.waitForTimeout(700);
check(await p.$eval('.oa-claim[data-claim="c4"]',a=>a.getAttribute('aria-expanded'))==='true','desktop: aria-expanded true');
const pv=await inView(p,'.oa-proof');const sv=await inView(p,'.oa-claim[data-claim="c4"]');
await p.waitForTimeout(900);const sv2=await inView(p,'.oa-claim[data-claim="c4"]');check(sv2.top>20&&sv2.top<sv2.vh-30,'desktop: sentence still visible after opening ('+Math.round(sv2.top)+')');
check(pv.top<pv.vh,'desktop: panel visible');
if(out)await p.screenshot({path:out+'desktop-panel.png',timeout:15000}).catch(()=>console.log('     (screenshot skipped)'));
await shot(p,'.oa-proof',out+'desktop-panel-label.png');
// switch to a statement further down and back up
const before=await p.$eval('.oa-claim[data-claim="c5"]',a=>a.getBoundingClientRect().top);
await p.click('.oa-claim[data-claim="c5"]');await p.waitForTimeout(700);
check((await p.$$('.oa-proof')).length===1,'desktop: one panel at a time');
await p.click('.oa-claim[data-claim="c1"]');await p.waitForTimeout(700);
await shot(p,'.oa-proof',out+'desktop-panel-partly.png');
// keyboard
await p.keyboard.press('Escape');await p.waitForTimeout(200);
check(!(await p.$('.oa-proof')),'keyboard: Escape closes');
check(await p.evaluate(()=>document.activeElement.dataset.claim)==='c1','keyboard: focus returns to statement');
check(await p.evaluate(()=>!document.getElementById('story').hidden),'keyboard: Escape does not close the story');
await p.keyboard.press('Tab');await p.keyboard.press('Tab');await p.keyboard.press('Tab');
const f=await p.evaluate(()=>document.activeElement.className+' '+(document.activeElement.dataset.claim||''));
check(/oa-claim/.test(f),'keyboard: Tab moves through the statements');
await p.focus('.oa-claim[data-claim="c3"]');await p.keyboard.press(' ');await p.waitForTimeout(400);
check(!!(await p.$('#proof-federal-indian-boarding-schools-c3')),'keyboard: Space opens');
check(await p.evaluate(()=>document.activeElement.id)==='proof-federal-indian-boarding-schools-c3','keyboard: focus moves into the label');
await p.keyboard.press('Tab');const t1=await p.evaluate(()=>document.activeElement.className);check(/oa-proof-close/.test(t1),'keyboard: Tab reaches the close button');
await p.keyboard.press('Enter');await p.waitForTimeout(200);check(!(await p.$('.oa-proof')),'keyboard: close button closes');
await p.focus('.oa-claim[data-claim="c3"]');await p.keyboard.press('Enter');await p.waitForTimeout(300);
check(!!(await p.$('.oa-proof')),'keyboard: Enter opens');
check(await p.evaluate(()=>location.hash.indexOf('proof-')===-1),'no hash change from the link');
const a11y=await p.$eval('.oa-claim[data-claim="c3"]',a=>({role:a.getAttribute('role'),expanded:a.getAttribute('aria-expanded'),controls:!!document.getElementById(a.getAttribute('aria-controls')),hint:(document.getElementById(a.getAttribute('aria-describedby'))||{}).textContent||''}));
check(a11y.role==='button'&&a11y.expanded==='true'&&a11y.controls&&/supports this statement/.test(a11y.hint),'screen reader: button role, expanded state, controlled label and hint');
const region=await p.$eval('.oa-proof',el=>({name:el.getAttribute('aria-labelledby'),text:document.getElementById(el.getAttribute('aria-labelledby')).textContent}));
check(region.text==='Evidence for this statement','screen reader: label region is named');
// quote claim
await p.click('.oa-claim[data-claim="c7"]');await p.waitForTimeout(600);
check(await p.$eval('.oa-proof',el=>el.previousElementSibling.tagName)==='BLOCKQUOTE','quote: label sits after the quote');
await shot(p,'.oa-proof',out+'desktop-panel-quote.png');
check(p.errs.length===0,'desktop: no page errors '+p.errs.join('|'));
await ctx.close();}
if(which==='all'||which==='phone'){
for(const [path,tag] of [['events/federal-indian-boarding-schools.html?view=text','phone-text'],['index.html#event=federal-indian-boarding-schools','phone-atlas']]){
const {ctx,p}=await open(tag,390,844,path,{touch:true,prefs:{quality:'lite'}});
check((await p.$$('.oa-claim')).length===7,tag+': 7 statements');
await (await p.$('.oa-claim-intro')).scrollIntoViewIfNeeded();await p.waitForTimeout(300);
if(out)await p.screenshot({path:out+tag+'-intro.png',timeout:15000}).catch(()=>console.log('     (screenshot skipped)'));
await p.tap('.oa-claim[data-claim="c4"]');await p.waitForTimeout(800);
const sv=await inView(p,'.oa-claim[data-claim="c4"]');check(sv.top>0,tag+': sentence still visible ('+Math.round(sv.top)+')');
if(out)await p.screenshot({path:out+tag+'-panel.png',timeout:15000}).catch(()=>console.log('     (screenshot skipped)'));
const w=await p.$eval('.oa-proof',el=>{const r=el.getBoundingClientRect();return [r.left,r.right,innerWidth,el.scrollWidth,el.clientWidth];});
check(w[0]>=0&&w[1]<=w[2]&&w[3]<=w[4]+1,tag+': label fits the screen '+w.join(','));
const close=await p.$eval('.oa-proof-close',el=>{const r=el.getBoundingClientRect();return [r.width,r.height];});check(close[0]>=40&&close[1]>=40,tag+': close target at least 40px');
await p.tap('.oa-claim[data-claim="c1"]');await p.waitForTimeout(800);
if(out)await p.screenshot({path:out+tag+'-panel-partly.png',timeout:15000}).catch(()=>console.log('     (screenshot skipped)'));
check(p.errs.length===0,tag+': no page errors '+p.errs.join('|'));
await ctx.close();}}
if(which==='all'||which==='extra'){
// Deep link, reduced motion, Spanish, large text, contrast
const {ctx,p}=await open('deep',1280,800,'events/federal-indian-boarding-schools.html#event=federal-indian-boarding-schools&claim=c4',{reduced:true});
await p.waitForTimeout(600);
check(!!(await p.$('#proof-federal-indian-boarding-schools-c4')),'deep link opens that statement');
check(!(await p.$('.oa-proof.is-entering')),'reduced motion: no entrance animation');
if(out)await p.screenshot({path:out+'deeplink.png',timeout:15000}).catch(()=>console.log('     (screenshot skipped)'));
await ctx.close();
const es=await open('es',1280,800,'index.html#event=federal-indian-boarding-schools',{prefs:{lang:'es'}});
await es.p.click('.oa-claim[data-claim="c1"]');await es.p.waitForTimeout(800);
check(/Pruebas de esta afirmación/.test(await es.p.$eval('.oa-proof',el=>el.textContent)),'Spanish: label headings translated');
await shot(es.p,'.oa-proof',out+'es-panel.png');
await es.ctx.close();
const hc=await open('hc',1280,800,'index.html#event=federal-indian-boarding-schools',{prefs:{contrast:'on',text:'large'}});
await hc.p.click('.oa-claim[data-claim="c4"]');await hc.p.waitForTimeout(800);
await shot(hc.p,'.oa-proof',out+'contrast-large-panel.png');
check(hc.p.errs.length===0,'contrast: no errors');
await hc.ctx.close();
}
await b.close().catch(()=>{});
console.log(fails.length?'FAILURES: '+fails.length:'all passed');
process.exit(fails.length?1:0);
