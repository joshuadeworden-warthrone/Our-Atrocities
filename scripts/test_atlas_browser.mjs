import fs from 'node:fs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const base='http://127.0.0.1:8765/';
const browser=await chromium.launch({headless:true,...(process.env.OA_CHROMIUM?{executablePath:process.env.OA_CHROMIUM}:{}),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:960},reducedMotion:'reduce'});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
const open=async(path)=>{await page.goto(base+path,{waitUntil:'domcontentloaded'});};
const visible=async(s)=>page.locator(s).first().waitFor({state:'visible',timeout:45000});
try{
 await open('about.html');await visible('.mission-hero h1');
 assert.ok(await page.locator('.mission-statement').textContent().then(t=>t.includes("regardless of who's responsible")));
 assert.equal(await page.locator('.mission-article>section').count(),9);
 assert.ok(await page.locator('#speak-up a[href="https://whistleblower.org/"]').count()===1);
 assert.ok(await page.locator('.mission-sidebar a[href="#support"]').count());
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'About desktop no horizontal overflow');
 await open('atlas.html');
 await visible('#oa-atlas-status-text');
 await page.waitForFunction(()=>document.querySelectorAll('.oa-cluster-anchor:not(.behind) .oa-cluster-button').length>0,{},{timeout:45000});
 await page.locator('#oa-atlas-loading').waitFor({state:'hidden',timeout:45000});
 assert.equal(await page.locator('.oa-map-scope').count(),0,'ornamental Explore label removed');
 await page.locator('#toggle-filters').click();await visible('#filters');
 assert.equal(await page.locator('#filters input[type=search]').count(),0,'no duplicate atlas search input');
 await visible('#theia-q');await page.locator('#close-filters').click();
 await visible('#otd-btn');await page.locator('#otd-btn').click();await visible('#otd');
 if(await page.locator('#otd [data-share-day]').count()){
 await visible('#otd [data-share-day]');
 assert.ok(await page.evaluate(()=>{const panel=document.querySelector('#otd').getBoundingClientRect(),button=document.querySelector('#otd [data-share-day]').getBoundingClientRect();return button.width<panel.width&&button.right<=panel.right&&button.left>=panel.left&&button.height>=36;}),'On This Day share action is compact and fully contained');
 }else assert.ok(await page.locator('#otd .notes').isVisible(),'no dated record: no share action');
 assert.equal(await page.locator('#otd-btn').getAttribute('aria-expanded'),'true');
 await page.locator('#otd [data-close]').click();
 assert.equal(await page.locator('#otd-btn').getAttribute('aria-expanded'),'false');
 assert.ok(await page.locator('.oa-nav-more summary').evaluate(el=>parseFloat(getComputedStyle(el,'::after').width)<parseFloat(getComputedStyle(el).fontSize)*.65),'atlas More chevron proportional');
 // History document cards expose a single-line summary.
 await page.locator('#topics-open').click();await visible('.topic-card .teaser');
 assert.ok(await page.locator('.topic-card .teaser').first().evaluate(el=>el.textContent.endsWith('.')&&getComputedStyle(el).whiteSpace==='nowrap'),'history teaser is one line');
 await page.locator('#topics-close').click();
 console.log('Passed single-search atlas, document summaries, proportional More chevron and On This Day share layout.');
 // A visible cluster must win against the underlying polygon/3D object, without any second click.
 const candidates=page.locator('.oa-cluster-anchor:not(.behind) .oa-cluster-button');
 let marker=null;
 for(let i=0;i<await candidates.count();i++){
  const el=candidates.nth(i);
  if(await el.evaluate(b=>{const r=b.getBoundingClientRect();return r.width>0&&r.height>0&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));})){marker=el;break;}
 }
 assert.ok(marker,'a cluster is physically clickable on the 3D globe');
 // Wheel over a projected HTML marker or side control must operate the globe,
 // not the browser's page zoom. A cancelable wheel event is used for the pinch path.
 const wheelOn=async(el,deltaY,ctrlKey=false)=>el.evaluate((target,{deltaY,ctrlKey})=>{
   const r=target.getBoundingClientRect(),e=new WheelEvent('wheel',{deltaY,ctrlKey,clientX:r.x+r.width/2,clientY:r.y+r.height/2,bubbles:true,cancelable:true});
   target.dispatchEvent(e);return e.defaultPrevented;
 },{deltaY,ctrlKey});
 const zoomCss=()=>page.locator('#globe').evaluate(el=>el.style.getPropertyValue('--zoom'));
 const initialZoom=await zoomCss();
 assert.ok(await wheelOn(page.locator('[data-map-action=labels]'),-120,true),'pinch on side controls is captured');
 await page.waitForFunction(initial=>document.querySelector('#globe').style.getPropertyValue('--zoom')!==initial,initialZoom);
 const afterSide=await zoomCss();
 const single=page.locator('.node-anchor:not(.behind) .node').first();
 await single.waitFor({state:'attached'});
 assert.ok(await wheelOn(single,-120),'wheel on an individual marker is captured');
 await page.waitForFunction(old=>document.querySelector('#globe').style.getPropertyValue('--zoom')!==old,afterSide);
 assert.ok(await wheelOn(marker,120),'wheel on a cluster is captured');
 // Reset the globe and reacquire the visible cluster after zoom changes its grouping.
 await page.locator('[data-map-action=home]').click();await page.waitForTimeout(1500);
 marker=null;
 for(let i=0;i<await candidates.count();i++){const el=candidates.nth(i);if(await el.evaluate(b=>{const r=b.getBoundingClientRect();return r.width&&r.height&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));})){marker=el;break;}}
 assert.ok(marker);
 const markerId=await marker.evaluate(el=>el.parentElement.dataset.markerId);
 marker=page.locator('.oa-cluster-anchor[data-marker-id='+JSON.stringify(markerId)+'] .oa-cluster-button');
 await marker.click({timeout:30000});await visible('#oa-cluster-tray');
 assert.ok(await page.locator('#story').isHidden(),'a cluster must not open geography or a record behind it');
 await page.waitForFunction(()=>document.querySelectorAll('#oa-cluster-body .oa-record-row').length>1);
 assert.ok(await page.evaluate(()=>{var r=document.querySelector('#oa-cluster-tray').getBoundingClientRect();return r.right<=innerWidth&&r.left>innerWidth/2;}),'cluster inspector is docked at right');
 assert.ok(await page.evaluate(()=>document.querySelector('#oa-cluster-tray').clientHeight>innerHeight*.75),'dock uses most of the viewport height');
 assert.equal(await page.locator('#oa-cluster-body').evaluate(el=>getComputedStyle(el).overflowY),'visible','the tray scrolls, not a compressed record list');
 await page.locator('#oa-cluster-expand').click();
 assert.equal(await page.locator('#oa-cluster-expand').getAttribute('aria-pressed'),'true');
 assert.ok(await page.locator('#oa-cluster-tray').evaluate(el=>el.clientWidth>innerWidth*.7),'expanded explorer width');
 await page.locator('#oa-cluster-expand').click();
 console.log('Single-click 3D cluster inspector, full-height scrolling and expanded explorer passed.');
 await page.locator('#oa-cluster-query').fill('zzzzzzzzzzzzzz');
 await page.waitForFunction(()=>document.querySelector('#oa-cluster-body .oa-empty'));
 await page.locator('#oa-cluster-query').fill('');
 await page.locator('#oa-cluster-zoom').click();
 await page.locator('#oa-close-cluster').click();
 await page.locator('[data-view=map]').click();await visible('#oa-flat-map');
 await page.waitForFunction(()=>document.querySelector('#oa-flat-world [data-place-kind=state]'));
 assert.ok(await page.locator('#oa-flat-markers [data-cluster-size]').evaluateAll(nodes=>nodes.every(n=>Number(n.dataset.clusterSize)<=10||n.dataset.colocated==='true')),'2D local cluster cap');
 const mapSvg=page.locator('#oa-map-svg'),view=()=>mapSvg.getAttribute('viewBox');
 const initialView=await view();
 const mapBox=await mapSvg.boundingBox();
 await page.mouse.move(mapBox.x+mapBox.width*.52,mapBox.y+mapBox.height*.55);
 await page.mouse.wheel(0,-400);await page.waitForTimeout(250);
 const zoomedView=await view();assert.ok(Number(zoomedView.split(' ')[2])<Number(initialView.split(' ')[2]),'2D wheel zoom');
 await page.mouse.move(mapBox.x+mapBox.width*.55,mapBox.y+mapBox.height*.5);
 await page.mouse.down();await page.mouse.move(mapBox.x+mapBox.width*.55-80,mapBox.y+mapBox.height*.5+40,{steps:8});await page.mouse.up();
 assert.notEqual(await view(),zoomedView,'2D drag pans the view');
 const draggedView=await view();
 await mapSvg.focus();await page.keyboard.press('ArrowRight');
 assert.notEqual(await view(),draggedView,'keyboard panning');
 assert.ok(await wheelOn(page.locator('[data-map-action=labels]'),-100,true),'2D pinch over side control is captured');
 await page.locator('[data-map-action=home]').click();
 assert.equal(await view(),initialView,'2D reset fits world');
 await page.locator('[data-map-action=borders]').click();
 assert.equal(await page.locator('#oa-flat-world').evaluate(e=>e.classList.contains('oa-hide-borders')),true);
 // Synthetic test geometry, not a claim about any historical boundary.
 await page.locator('#oa-layer-panel summary').click();
 await page.locator('#oa-layer-date').fill('Test fixture');
 await page.locator('#oa-layer-credit').fill('Synthetic regression fixture');
 await page.locator('#oa-layer-file').setInputFiles({name:'fixture.geojson',mimeType:'application/geo+json',buffer:Buffer.from(JSON.stringify({type:'FeatureCollection',features:[{type:'Feature',geometry:{type:'Polygon',coordinates:[[[0,0],[10,0],[10,10],[0,0]]]},properties:{}}]}))});
 await page.locator('#oa-layer-import').click();
 await page.waitForFunction(()=>document.querySelectorAll('#oa-flat-historical path').length===1);
 await page.locator('#oa-layer-density').selectOption('detailed');
 assert.equal(await page.evaluate(()=>OAAtlas.layerOptions().density),'detailed');
 await page.locator('#oa-layer-precision').uncheck();
 assert.ok(await page.evaluate(()=>document.body.classList.contains('oa-hide-precision')));
 await page.locator('#oa-layer-remove').click();
 assert.equal(await page.locator('#oa-flat-historical path').count(),0);
 await page.locator('#oa-layer-close').click();
 await page.locator('[data-view=list]').click();await visible('#oa-atlas-list');
 await visible('#oa-atlas-list .oa-record-row');
 await visible('#oa-list-query');
 await page.locator('#oa-list-query').fill('zzzzzzzzzzzzzz');
 await page.waitForFunction(()=>document.querySelector('#oa-atlas-list-body .oa-empty'));
 await page.locator('#oa-list-query').fill('');
 await visible('#oa-atlas-list .oa-record-row');
 console.log('Cluster filter, 2D map and list search passed.');
 await open('index.html');
 await visible('.record-card');
 async function checkLibraryControls(){
  const result=await page.evaluate(()=>{
   const input=document.querySelector('#library-query').getBoundingClientRect(),eye=document.querySelector('.theia-input-wrap .theia-eye').getBoundingClientRect();
   const select=document.querySelector('.library-language-field select').getBoundingClientRect(),arrow=document.querySelector('.library-language-chevron').getBoundingClientRect();
   return {eye:eye.left>=input.left&&eye.right<=input.right&&eye.top>=input.top&&eye.bottom<=input.bottom,arrow:arrow.left>=select.left&&arrow.right<select.right&&select.right<=innerWidth};
  });
  assert.ok(result.eye,'Theia eye is inside the search input');assert.ok(result.arrow,'language chevron remains inset and visible');
 }
 await checkLibraryControls();
 await visible('.record-card .record-summary');
 assert.ok(await page.locator('.record-card .record-summary').first().evaluate(el=>el.textContent.endsWith('.')&&getComputedStyle(el).whiteSpace==='nowrap'),'single-line catalogue description');
 assert.ok(await page.locator('.site-nav .nav-more summary').evaluate(el=>parseFloat(getComputedStyle(el,'::after').width)<parseFloat(getComputedStyle(el).fontSize)*.65),'research More chevron proportional');
 assert.ok(await page.locator('#library-filters').isHidden(),'filter dialog starts closed');
 await page.locator('#mobile-filters').click();await visible('#library-filters');
 assert.equal(await page.locator('#mobile-filters').getAttribute('aria-expanded'),'true');
 await page.keyboard.press('Escape');await page.locator('#library-filters').waitFor({state:'hidden'});
 await page.waitForFunction(()=>document.querySelector('#mobile-filters').getAttribute('aria-expanded')==='false');
 assert.ok(await page.locator('.record-media').count()>0,'record cards include media or explicit fallback');
 await page.locator('#library-query').fill('Peace Corps');
 await page.waitForFunction(()=>Array.from(document.querySelectorAll('.record-card h3')).some(el=>el.textContent.toLowerCase().includes('peace corps')));
 assert.ok(await page.locator('.record-media-missing').count()>0,'uncatalogued media is labelled');
 await page.locator('#library-query').fill('Civil Rights Act of 1964');
 await page.waitForFunction(()=>document.querySelector('#library-count')?.textContent?.includes('record')&&Array.from(document.querySelectorAll('.record-card h3')).some(el=>el.textContent.toLowerCase().includes('civil rights act')));
 await page.locator('#mobile-filters').click();
 await page.locator('#filter-source').selectOption('primary');
 await page.locator('#library-filter-done').click();
 assert.equal(await page.locator('#library-filter-count').textContent(),'1');
 await page.locator('#library-filters').waitFor({state:'hidden'});
 await page.waitForFunction(()=>!document.querySelector('#library-count').textContent.includes('searching')&&document.querySelector('.record-card'));
 await page.locator('.record-card button[data-save]').first().click();
 assert.equal(await page.locator('.record-card button[data-save]').first().getAttribute('aria-pressed'),'true');
 await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{window.__oaCopied=text;}}}));
 const selectedCard=page.locator('.record-card').first();
 const selectedTitle=await selectedCard.locator('h3').innerText();
 await selectedCard.locator('[data-citation]').click();await page.waitForFunction(()=>!!window.__oaCopied);
 assert.ok(await page.evaluate(title=>window.__oaCopied.includes(title)&&window.__oaCopied.includes('Our Atrocities.')&&window.__oaCopied.includes('/events/'),selectedTitle),'Cite copies the full citation and record URL');
 await page.locator('#library-table').click();
 await page.waitForFunction(()=>document.querySelector('#library-results').classList.contains('table-view'));
 await page.goto(base+'index.html');await visible('.record-card');
 await page.locator('#library-query').fill('Christopher Columbus');
 await page.waitForFunction(()=>document.querySelector('.record-media img')&&Array.from(document.querySelectorAll('.record-card h3')).some(el=>el.textContent.toLowerCase().includes('columbus')));
 assert.ok(await page.locator('.record-media figcaption a').first().getAttribute('href'),'image attribution visible');
 console.log('Library query, filter dialog, image attribution and save passed.');
 await open('collections.html');await visible('.collection');
 async function checkCollectionEye(){
  await visible('.collection-search .theia-eye');assert.ok(await page.evaluate(()=>{const input=document.querySelector('#collection-query').getBoundingClientRect(),eye=document.querySelector('.collection-search .theia-eye').getBoundingClientRect();return eye.width>0&&eye.left>=input.left&&eye.right<=input.right&&eye.top>=input.top&&eye.bottom<=input.bottom;}),'golden Theia eye inside collection input');
 }
 await checkCollectionEye();
 await page.locator('.collection-tabs button[data-collection-group=rights]').click();
 await page.waitForFunction(()=>document.querySelectorAll('.collection-group').length===1);
 await page.locator('.collection').first().click();await visible('#collection-detail');
 await visible('#exhibition-timeline');
 await visible('#exhibition-context');
 await visible('#exhibition-records');await checkCollectionEye();console.log('Passed Theia eye placement on the Collections overview and exhibition.');
 await visible('#exhibition-sources');
 await page.locator('#collection-detail [data-oa-save=collection]').click();
 assert.equal(await page.locator('#collection-detail [data-oa-save=collection]').getAttribute('aria-pressed'),'true');
 let period=page.locator('#exhibition-timeline button[data-period]:not([data-period=""]):not([disabled])').first();
 await period.click();
 assert.equal(await period.getAttribute('aria-pressed'),'true');
 await page.locator('#exhibition-timeline button[data-period=""]').click();assert.equal(await period.getAttribute('aria-pressed'),'false');
 await page.locator('#exhibition-status').selectOption('');
 await visible('#collection-grid .record-card');
 await page.locator('#exhibition-sources a[href^="source.html?"]').first().click();
 await visible('.desk-provenance');
 await page.locator('[data-oa-save=source]').click();
 await page.locator('[data-note-key]').fill('Private test note');
 assert.ok(await page.evaluate(()=>Object.values(OAResearch.notes()).includes('Private test note')));
 const citation=page.waitForEvent('download');
 await page.locator('#source-format').selectOption('ris');
 await page.locator('[data-desk-action=download]').click();
 assert.ok((await citation).suggestedFilename().endsWith('.ris'));
 await open('workspace.html');await visible('#desk-items');
 await page.locator('[data-desk-tab=collections]').click();
 await visible('#desk-items .desk-item');
 await page.locator('[data-desk-tab=notes]').click();await visible('#desk-items textarea');
 assert.equal(await page.locator('#desk-items textarea').first().inputValue(),'Private test note');
 await open('glossary.html');await visible('#glossary-results article');
 await page.locator('#desk-language').selectOption('es');await visible('#glossary-query');
 await page.waitForFunction(()=>document.documentElement.lang==='es');
 await page.locator('#glossary-query').fill('fuente primaria');await page.waitForFunction(()=>document.querySelector('#glossary-results')?.innerText.includes('Fuente primaria'));
 await page.locator('#desk-language').selectOption('en');await page.waitForFunction(()=>document.documentElement.lang==='en');
 console.log('Exhibitions, primary-source viewer, timeline, saved workspace, citation download and bilingual glossary passed.');
 // Human Cost: survivors and victims come first, then those who spoke up; no office holders.
 const readData=n=>JSON.parse(fs.readFileSync('data/'+n+'.json','utf8')),stories=readData('people').people,allLeaders=readData('leaders').leaders,voices=allLeaders.filter(l=>l.spoke_up);
 await open('people/index.html');await visible('.person');
 assert.equal(await page.locator('#people-grid > section').first().getAttribute('id'),'stories');
 assert.equal(await page.locator('#stories .person').count(),stories.length);
 assert.equal(await page.locator('#voices .person').count(),voices.length);
 const exposers=readData('events').flatMap(e=>e.exposed_by||[]);
 assert.ok(await page.locator('#exposed .person').count()<exposers.length,'the exposers start short');
 await page.locator('[data-show-exposed]').click();
 assert.equal(await page.locator('#exposed .person').count(),exposers.length);
 assert.equal(await page.locator('.person').count(),stories.length+voices.length+exposers.length);
 await page.locator('#exposed [data-kind="doctor"]').click();
 assert.equal(await page.locator('#exposed .person').count(),exposers.filter(x=>x.kind==='doctor').length);
 await page.locator('#exposed [data-kind=""]').click();
 // Find a story: one person to begin with, another on request, and a map that filters like the list.
 const begin=await page.locator('#find-preview h3').innerText();await page.locator('[data-another]').click();
 assert.notEqual(await page.locator('#find-preview h3').innerText(),begin);
 await page.locator('.find-dot[data-value="Japan"]').click();assert.ok(page.url().includes('place=Japan'));
 assert.equal(await page.locator('.facet-chip[data-value="Japan"]').getAttribute('aria-pressed'),'true');
 await page.locator('#people-clear').click();
 await page.locator('[data-facet="theme"][data-value="genocide"]').click();
 assert.equal(await page.locator('.person').count(),[...stories,...exposers].filter(p=>p.themes.includes('genocide')).length);
 assert.ok(page.url().includes('theme=genocide'));
 assert.equal(await page.evaluate(()=>{const n=document.querySelector('.site-nav'),shown=e=>getComputedStyle(e).display!=='none',primary=Array.from(n.children).filter(e=>e.tagName==='A'&&shown(e)).map(e=>e.href);return Array.from(n.querySelectorAll('details a')).filter(e=>shown(e)&&primary.includes(e.href)).length;}),0,'More has no visible primary-link duplicates');
 const portraitIds=Object.keys(readData('portraits')),portraitCount=allLeaders.filter(l=>portraitIds.includes(l.id)).length;
 // Links made before the split still open the right people, with their filters.
 for(const [old,want] of [['#presidents','#presidents'],['?role=president,world&sort=bad','role=president%2Cworld'],['?filter=justices','role=justice'],['?has=portrait','has=portrait']]){
  await open('people/index.html'+old);await page.waitForURL(u=>u.pathname.endsWith('/power.html'));await visible('.person');assert.ok(page.url().includes(want),old+' became '+page.url());
 }
 await open('people/index.html?role=story');await visible('.person');assert.ok(page.url().includes('people/index.html'));
 await open('power.html');await visible('.person');
 assert.equal(await page.locator('.person').count(),allLeaders.length-voices.length);
 const hasFacet=page.locator('#people-filters details.facet').filter({has:page.locator('[data-facet="has"]')});
 await hasFacet.locator('summary').click();
 await page.locator('[data-facet="has"][data-value="portrait"]').click();
 assert.equal(await page.locator('.person').count(),portraitCount);
 assert.ok(page.url().includes('has=portrait'),'filters are kept in a shareable link');
 // Tag filters come from data/people-tags.json; a shared link restores them, and every tag points at a real line or source.
 const peopleTags=JSON.parse(fs.readFileSync('data/people-tags.json','utf8'));
 const nobel=Object.keys(peopleTags.assign).filter(id=>peopleTags.assign[id].nobel);
 await open('people/index.html?tag=nobel&sort=name');await visible('.person');
 assert.equal(await page.locator('.person').count(),nobel.length);
 assert.equal(await page.locator('.facet-chip[data-value="nobel"]').getAttribute('aria-pressed'),'true');
 await page.locator('#people-clear').click();
 assert.ok(!page.url().includes('tag='),'Clear all empties the link');
 // Profile must contain the cited real portrait (network availability of the external image is independent).
 await open('people/fred-korematsu.html?view=text');
 await visible('#story h2');
 const warning=page.locator('#ack');if(await warning.isVisible())await warning.click();
 await visible('.oa-person-portrait');
 assert.ok((await page.locator('.oa-person-portrait img').getAttribute('src')).startsWith('assets/photos/fred-korematsu-'));
 await open('events/civil-rights-act-1964.html?view=text');await visible('#story h1');
 const ack=page.locator('#ack');if(await ack.isVisible())await ack.click();
 await visible('.oa-reading-progress');await visible('.oa-citation-coverage summary');
 assert.ok(await page.locator('.oa-reading-progress').getAttribute('aria-valuenow')!==null);
 await page.locator('.oa-citation-coverage summary').click();assert.ok(await page.locator('.oa-citation-coverage p').isVisible());
 await open('transparency.html');await visible('#transparency-content');await page.getByText('Catalogue completeness',{exact:true}).waitFor();
 await open('now.html');await visible('.record-card');
 assert.equal(await page.locator('#filter-category').inputValue(),'now');
 await open('progress.html');await visible('.record-card');
 assert.equal(await page.locator('#filter-category').inputValue(),'good');
 await page.setViewportSize({width:390,height:844});
 for (const route of ['about.html','index.html','collections.html','collections.html?collection=rights','people/index.html','power.html','now.html','progress.html','workspace.html','glossary.html']){
  await open(route);await page.waitForFunction(()=>document.querySelector('main')&&document.querySelector('main').innerText.length>30);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),route+' has horizontal overflow');
 }
 await open('index.html');await visible('.record-card');await checkLibraryControls();
 await open('atlas.html');await visible('#oa-atlas-status-text');
 await page.locator('[data-view=list]').click();await visible('#oa-atlas-list');
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'mobile atlas overflow');
 await page.evaluate(()=>{location.hash='q=Civil%20Rights%20Act&from=all';});
 await page.waitForFunction(()=>document.querySelector('#ask-chip .ask-q')?.textContent.includes('Civil Rights Act'));
 assert.equal(await page.locator('#filters input[type=search]').count(),0);
 assert.deepEqual(errors,[],'no uncaught page errors');
 console.log('Passed desktop 3D cluster click, 2D and list fallback, research filtering, saving, collections, portraits, dedicated views and mobile width checks.');
} catch(error){ console.error('Browser smoke test failed at '+page.url()+': '+error.message);console.error('Uncaught page errors:',errors);throw error; } finally {await browser.close();}
