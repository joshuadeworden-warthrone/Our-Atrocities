// Draws the pictures of the places, for the chooser and the front of the Sanctuary, from the 3D rooms themselves with the altar of a first visit.
// Run after a place changes: python3 -m http.server 8765 (repo root), then node scripts/draw_sanctuary_places.mjs ruin sky ... Writes assets/sanctuary/place-<name>.webp; look at each new picture before committing it.
import {writeFileSync} from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.OA_BASE||'http://127.0.0.1:8765/',browser=await chromium.launch({args:['--no-sandbox']});
for(const place of process.argv.slice(2)){
  const page=await browser.newPage({viewport:{width:1600,height:900}});page.on('pageerror',e=>{console.error(place,e.message);process.exitCode=1;});
  await page.addInitScript(place=>localStorage.setItem('oa-sanctuary',JSON.stringify({v:1,place,quality:'full',motion:'moving'})),place);
  await page.goto(base+'sanctuary.html#inside');await page.waitForSelector('#s-stage canvas');await page.addStyleTag({content:'body *{visibility:hidden!important}#s-stage canvas{visibility:visible!important;outline:0!important}'});await page.waitForTimeout(24000);
  const png=await page.screenshot({timeout:90000}),url=await page.evaluate(async b=>{const i=await createImageBitmap(await(await fetch('data:image/png;base64,'+b)).blob()),c=document.createElement('canvas');c.width=i.width;c.height=i.height;c.getContext('2d').drawImage(i,0,0);return c.toDataURL('image/webp',.8);},png.toString('base64'));
  writeFileSync(`assets/sanctuary/place-${place}.webp`,Buffer.from(url.split(',')[1],'base64'));console.log(place,url.length*.75|0,'bytes');await page.close();
}
await browser.close();
