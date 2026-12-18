import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const base='http://127.0.0.1:8765/';
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:960},reducedMotion:'reduce'});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
const open=async(path)=>{await page.goto(base+path,{waitUntil:'domcontentloaded'});};
const visible=async(s)=>page.locator(s).first().waitFor({state:'visible',timeout:45000});
try{
 await open('index.html');
 await visible('#oa-atlas-status-text');
 await page.waitForFunction(()=>document.querySelectorAll('.oa-cluster-anchor:not(.behind) .oa-cluster-button').length>0,{},{timeout:45000});
 await page.locator('#oa-atlas-loading').waitFor({state:'hidden',timeout:45000});
 // A visible cluster must win against the underlying polygon/3D object, without any second click.
 const candidates=page.locator('.oa-cluster-anchor:not(.behind) .oa-cluster-button');
 let marker=null;
 for(let i=0;i<await candidates.count();i++){
  const el=candidates.nth(i);
  if(await el.evaluate(b=>{const r=b.getBoundingClientRect();return r.width>0&&r.height>0&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));})){marker=el;break;}
 }
 assert.ok(marker,'a cluster is physically clickable on the 3D globe');
 await marker.click({timeout:10000});await visible('#oa-cluster-tray');
 assert.ok(await page.locator('#story').isHidden(),'a cluster must not open geography or a record behind it');
 await page.waitForFunction(()=>document.querySelectorAll('#oa-cluster-body .oa-record-row').length>1);
 assert.ok(await page.evaluate(()=>{var r=document.querySelector('#oa-cluster-tray').getBoundingClientRect();return r.right<=innerWidth&&r.left>innerWidth/2;}),'cluster inspector is docked at right');
 console.log('Single-click 3D cluster inspector and right docking passed.');
 await page.locator('#oa-cluster-query').fill('zzzzzzzzzzzzzz');
 await page.waitForFunction(()=>document.querySelector('#oa-cluster-body .oa-empty'));
 await page.locator('#oa-cluster-query').fill('');
 await page.locator('#oa-cluster-zoom').click();
 await page.locator('#oa-close-cluster').click();
 await page.locator('[data-view=map]').click();await visible('#oa-flat-map');
 await page.locator('[data-map-action=borders]').click();
 assert.equal(await page.locator('#oa-flat-world').evaluate(e=>e.classList.contains('oa-hide-borders')),true);
 await page.locator('[data-view=list]').click();await visible('#oa-atlas-list');
 await visible('#oa-atlas-list .oa-record-row');
 await visible('#oa-list-query');
 await page.locator('#oa-list-query').fill('zzzzzzzzzzzzzz');
 await page.waitForFunction(()=>document.querySelector('#oa-atlas-list-body .oa-empty'));
 await page.locator('#oa-list-query').fill('');
 await visible('#oa-atlas-list .oa-record-row');
 console.log('Cluster filter, 2D map and list search passed.');
 await open('library.html');
 await visible('.record-card');
 assert.equal(await page.locator('.filter-panel').evaluate(el=>getComputedStyle(el).position),'sticky');
 await page.locator('#library-query').fill('Civil Rights Act of 1964');
 await page.waitForFunction(()=>document.querySelector('#library-count')?.textContent?.includes('record')&&Array.from(document.querySelectorAll('.record-card h3')).some(el=>el.textContent.toLowerCase().includes('civil rights act')));
 await page.locator('#filter-source').selectOption('primary');
 await page.waitForFunction(()=>!document.querySelector('#library-count').textContent.includes('searching')&&document.querySelector('.record-card'));
 await page.locator('.record-card button[data-save]').first().click();
 assert.equal(await page.locator('.record-card button[data-save]').first().getAttribute('aria-pressed'),'true');
 await page.locator('#library-table').click();
 await page.waitForFunction(()=>document.querySelector('#library-results').classList.contains('table-view'));
 console.log('Library query, source filter and save passed.');
 await open('collections.html');await visible('.collection');
 await page.locator('.collection-tabs button[data-collection-group=rights]').click();
 await page.waitForFunction(()=>document.querySelectorAll('.collection-group').length===1);
 await page.locator('.collection').first().click();await visible('#collection-detail');
 console.log('Collection directory and detail passed.');
 await open('people/index.html');await visible('.person');
 assert.equal(await page.evaluate(()=>{const n=document.querySelector('.site-nav');const primary=Array.from(n.children).filter(e=>e.tagName==='A'&&getComputedStyle(e).display!=='none').map(e=>e.href);return Array.from(n.querySelectorAll('details a')).filter(e=>primary.includes(e.href)).length;}),0,'More has no visible primary-link duplicates');
 assert.equal(await page.locator('.person-portrait img').count(),3);
 await page.locator('#people-filter').selectOption('portrait');
 assert.equal(await page.locator('.person').count(),3);
 // Profile must contain the cited real portrait (network availability of the external image is independent).
 await open('people/fred-korematsu.html?view=text');
 await visible('#story h2');
 const warning=page.locator('#ack');if(await warning.isVisible())await warning.click();
 await visible('.oa-person-portrait');
 assert.ok((await page.locator('.oa-person-portrait img').getAttribute('src')).includes('Fred_Korematsu.jpg'));
 await open('now.html');await visible('.record-card');
 assert.equal(await page.locator('#filter-category').inputValue(),'now');
 await open('progress.html');await visible('.record-card');
 assert.equal(await page.locator('#filter-category').inputValue(),'good');
 await page.setViewportSize({width:390,height:844});
 for (const route of ['library.html','collections.html','people/index.html','now.html','progress.html']){
  await open(route);await page.waitForFunction(()=>document.querySelector('main')&&document.querySelector('main').innerText.length>30);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),route+' has horizontal overflow');
 }
 await open('index.html');await visible('#oa-atlas-status-text');
 await page.locator('[data-view=list]').click();await visible('#oa-atlas-list');
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'mobile atlas overflow');
 assert.deepEqual(errors,[],'no uncaught page errors');
 console.log('Passed desktop 3D cluster click, 2D and list fallback, research filtering, saving, collections, portraits, dedicated views and mobile width checks.');
} catch(error){ console.error('Browser smoke test failed at '+page.url()+': '+error.message);console.error('Uncaught page errors:',errors);throw error; } finally {await browser.close();}
