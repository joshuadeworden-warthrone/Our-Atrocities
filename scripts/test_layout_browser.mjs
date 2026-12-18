// Layout regression checks for the institutional redesign.
// Run: python3 -m http.server 8765 (repo root), then node scripts/test_layout_browser.mjs
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const base=process.env.OA_BASE||'http://127.0.0.1:8765/';
const browser=await chromium.launch({headless:true,...(process.env.OA_CHROMIUM?{executablePath:process.env.OA_CHROMIUM}:{}),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const failures=[];
const check=(cond,msg)=>{if(!cond)failures.push(msg);console.log((cond?'ok   ':'FAIL ')+msg);};
const box=(page,sel)=>page.$eval(sel,el=>{const r=el.getBoundingClientRect(),s=getComputedStyle(el);return {x:r.left,y:r.top,r:r.right,b:r.bottom,w:r.width,h:r.height,vis:s.visibility,disp:s.display};});
const inside=(b,vw,vh)=>b.x>=-1&&b.y>=-1&&b.r<=vw+1&&b.b<=vh+1&&b.w>0&&b.h>0;
for(const [vw,vh] of [[1280,800],[1000,800],[700,800],[390,844],[360,740],[320,640]]){
  const page=await browser.newPage({viewport:{width:vw,height:vh}});
  await page.goto(base+'index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.Theia&&document.querySelector('#theia'),null,{timeout:30000});
  await page.waitForTimeout(800);
  const tag=`${vw}x${vh}`;
  // Closed filters drawer must not show on screen.
  const f=await box(page,'#filters');
  check(f.vis==='hidden'||f.disp==='none'||f.y>=vh||f.r<=0||f.x>=vw,`${tag} closed Filters drawer is off-screen (y=${Math.round(f.y)} x=${Math.round(f.x)})`);
  // Ask Theia entry point must be fully visible.
  const toggleShown=await page.$eval('#theia-toggle',el=>getComputedStyle(el).display!=='none');
  const entry=toggleShown?'#theia-toggle':'#theia-q';
  const t=await box(page,entry);
  check(inside(t,vw,vh),`${tag} ${entry} inside viewport (x=${Math.round(t.x)}..${Math.round(t.r)})`);
  // Ask a question; the answer panel must be inside the viewport.
  if(toggleShown) await page.click('#theia-toggle');
  await page.fill('#theia-q','tuskegee');await page.press('#theia-q','Enter');
  await page.waitForSelector('#theia-panel:not([hidden])',{timeout:10000});
  const p=await box(page,'#theia-panel');
  check(p.y>=0&&p.y<vh*0.3&&p.x>=0&&p.r<=vw+1,`${tag} Theia panel inside viewport (x=${Math.round(p.x)} y=${Math.round(p.y)} r=${Math.round(p.r)})`);
  if(process.env.OA_SHOTS) await page.screenshot({path:`${process.env.OA_SHOTS}/theia-${tag}.png`});
  await page.keyboard.press('Escape');await page.waitForTimeout(200);
  // Open and close filters; it must show while open and hide again after.
  if(await page.$eval('#theia-panel',el=>!el.hidden)) await page.click('#theia-close');
  await page.click('#toggle-filters');await page.waitForTimeout(500);
  const fo=await box(page,'#filters');
  check(fo.vis!=='hidden'&&fo.disp!=='none'&&fo.y<vh&&fo.x<vw&&fo.r>0,`${tag} open Filters drawer is visible`);
  if(process.env.OA_SHOTS) await page.screenshot({path:`${process.env.OA_SHOTS}/filters-${tag}.png`});
  await page.click('#close-filters');await page.waitForTimeout(500);
  const fc=await box(page,'#filters');
  check(fc.vis==='hidden'||fc.disp==='none'||fc.y>=vh||fc.r<=0||fc.x>=vw,`${tag} Filters drawer hidden after closing (y=${Math.round(fc.y)})`);
  await page.close();
}
// Selected globe label must stack above every neighbouring marker.
{
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  await page.goto(base+'events/abu-ghraib.html',{waitUntil:'domcontentloaded'});
  await page.waitForSelector('.node-anchor.active',{state:'attached',timeout:60000});await page.waitForTimeout(3000);
  const z=await page.$$eval('.node-anchor,.oa-cluster-anchor',els=>{const a=els.find(e=>e.classList.contains('active'));const top=Math.max(...els.filter(e=>e!==a).map(e=>+getComputedStyle(e).zIndex||0));return {active:+getComputedStyle(a).zIndex||0,top};});
  check(z.active>z.top,`selected globe label stacks above other markers (z=${z.active} vs ${z.top})`);
  await page.close();
}
await browser.close();
if(failures.length){console.error(`\n${failures.length} layout check(s) failed`);process.exit(1);}
console.log('\nAll layout checks passed');
