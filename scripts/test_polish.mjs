// Page width, header, Theia and Atlas interaction checks.
// Run: python3 -m http.server 8765 (repo root), then node scripts/test_polish.mjs
// OA_ONLY=pages or OA_ONLY=atlas runs one half, so the two can run side by side.
import {chromium} from 'playwright';
const base=process.env.OA_BASE||'http://127.0.0.1:8765/',only=process.env.OA_ONLY||'';
const failures=[],check=(ok,msg)=>{if(!ok)failures.push(msg);console.log((ok?'ok   ':'FAIL ')+msg);};
// Playwright hides scrollbars. A page that uses 100vw is only too wide when a scrollbar takes up room, so show them.
const browser=await chromium.launch({headless:true,ignoreDefaultArgs:['--hide-scrollbars'],...(process.env.OA_CHROMIUM?{executablePath:process.env.OA_CHROMIUM}:{}),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const boxes=(page,sels)=>page.evaluate(sels=>sels.map(s=>{const e=[...document.querySelectorAll(s)].find(x=>x.checkVisibility({visibilityProperty:true}));if(!e)return null;const r=e.getBoundingClientRect();return {s,l:r.left,r:r.right,t:r.top,b:r.bottom};}),sels);
const touch=(a,b)=>a&&b&&a.l<b.r-1&&b.l<a.r-1&&a.t<b.b-1&&b.t<a.b-1;

if(only!=='atlas'){
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  for(const path of ['index.html','web.html','web.html#web=world-war-ii','events/index.html','events/my-lai-massacre.html','history/index.html','people/index.html','research.html','teachers.html','now.html','progress.html','glossary.html','collections.html?collection=rights','workspace.html','about.html','power.html','serial-killers.html','serial-killers/harold-shipman.html']){
    await page.goto('about:blank');await page.goto(base+path);if(path.startsWith('web.html'))await page.waitForSelector('#web-stage[data-ready]',{state:'attached'});
    const moved=[];
    for(const width of [1440,1024]){
      await page.setViewportSize({width,height:800});await page.waitForTimeout(120);
      await page.mouse.move(width/2,400);await page.mouse.wheel(300,0);await page.waitForTimeout(150);
      const x=await page.evaluate(()=>scrollX);if(x)moved.push(width+': '+x+'px');
    }
    check(!moved.length,`${path} does not scroll sideways ${moved}`);
  }
  // Every Theia bar: the eye, the gold border, and text large enough that a phone does not zoom in on it.
  await page.setViewportSize({width:390,height:844});
  for(const [path,q] of [['index.html','#library-query'],['people/index.html','#people-query'],['collections.html?collection=rights','#collection-query'],['history/index.html','#ch-q'],['power.html','#pow-q'],['workspace.html','#ask-q'],['glossary.html','#glossary-query'],['web.html','#tw-f2'],['web.html','#web-query'],['now.html','#now-q'],['progress.html','#now-q'],['serial-killers.html','#now-q'],['research.html','#src-q'],['research.html','#now-q'],['events/my-lai-massacre.html','#record-q']]){
    await page.goto(base+path);await page.waitForSelector(q);
    const s=await page.$eval(q,i=>{const w=i.closest('.theia-input-wrap'),eye=w&&w.querySelector('.theia-eye'),mark=document.querySelector('.theia-wordmark'),c=getComputedStyle(i);return {eye:!!eye&&eye.getBoundingClientRect().width>8&&getComputedStyle(eye).backgroundImage!=='none',border:c.borderTopColor,size:parseFloat(c.fontSize),old:!!mark&&!['none','normal'].includes(getComputedStyle(mark,'::before').content)&&getComputedStyle(mark,'::before').display!=='none'};});
    const off=[];
    for(const width of [1440,1200,1024,390]){await page.setViewportSize({width,height:844});await page.waitForTimeout(60);const d=await page.$eval(q,i=>{const e=i.closest('.theia-input-wrap')?.querySelector('.theia-eye')?.getBoundingClientRect(),b=i.getBoundingClientRect();return e?Math.abs(e.top+e.height/2-b.top-b.height/2):99;});if(d>2)off.push(width);}
    check(!off.length,`${path} ${q} has the eye inside the bar ${off}`);
    check(s.eye&&s.border==='rgb(209, 174, 117)'&&s.size>=16&&!s.old,`${path} ${q} is a Theia bar ${JSON.stringify(s)}`);
    await page.evaluate(()=>document.activeElement.blur());await page.keyboard.press('/');
    if(q!=='#web-query'&&path+q!=='research.html#now-q')check(await page.evaluate(q=>document.activeElement===document.querySelector(q),q),`${path} "/" goes to Theia`);
  }
  await page.goto(base+'now.html');await page.fill('#now-q','palistine');check(await page.locator('.now-grid>:not([hidden])').count()>0,'Theia on the Now page reads a typo');
  await page.goto(base+'power.html');await page.fill('#pow-q','linclon');check(await page.locator('.pow-card:visible h3',{hasText:'Lincoln'}).count()>0,'Theia on Power and Accountability reads a typo');
  await page.goto(base+'history/index.html');await page.fill('#ch-q','germnay');check(await page.locator('.ch-row:visible h3',{hasText:'Germany'}).count()>0,'Theia on Country Histories reads a typo');
  // A sideways swipe over the archive map moves the map, not the page or the browser history.
  await page.setViewportSize({width:1280,height:800});await page.goto(base+'web.html');await page.waitForSelector('#web-stage[data-ready]');
  await page.$eval('#web-canvas',c=>c.scrollIntoView({block:'center',behavior:'instant'}));
  await page.waitForFunction(()=>window.OAWeb.still());
  const was=await page.evaluate(()=>window.OAWeb.at('fbi')[0]),c=await page.locator('#web-canvas').boundingBox();
  await page.mouse.move(c.x+c.width/2,c.y+c.height/2);await page.mouse.wheel(120,0);await page.waitForTimeout(300);
  check(Math.abs(was-120-await page.evaluate(()=>window.OAWeb.at('fbi')[0]))<3,'a sideways swipe moves the archive map');
  await page.close();
}

if(only!=='pages'){
  const page=await browser.newPage({viewport:{width:1440,height:900}});page.setDefaultTimeout(30000);
  const open=async()=>{await page.goto('about:blank');await page.goto(base+'atlas.html#from=1992');await page.waitForFunction(()=>document.querySelector('#oa-atlas-loading')?.hidden,null,{timeout:60000});await page.click('[data-view=map]');await page.waitForSelector('#oa-flat-markers [data-record]',{state:'attached'});};
  await open();
  // Header and section bar at every width.
  for(const width of [1440,1100,900,768,700,651,650,412,390,389,375,320]){
    await page.setViewportSize({width,height:800});await page.waitForTimeout(150);
    const head=(await boxes(page,['.brand','#theia-form','#theia-toggle','.oa-institution-nav','#open-settings'])).filter(Boolean),bar=(await boxes(page,['#toggle-filters','#more-btn'])).filter(Boolean),bad=[];
    head.concat(bar).forEach(b=>{if(b.l<-1||b.r>width+1)bad.push(b.s+' off screen');});
    head.forEach((a,i)=>head.slice(i+1).forEach(b=>{if(touch(a,b))bad.push(a.s+' touches '+b.s);}));
    const nav=head.find(b=>b.s==='.oa-institution-nav'),theia=head.find(b=>b.s.startsWith('#theia'));if(nav&&theia&&theia.l>nav.l)bad.push('Theia is out of order');
    check(!bad.length,`${width}px header and section bar ${bad}`);
  }
  await page.setViewportSize({width:1440,height:900});
  // Escape closes Filters and gives the keyboard back to the button; only one panel is open at a time.
  await page.click('#toggle-filters');await page.waitForTimeout(350);
  for(const width of [1440,1100]){await page.setViewportSize({width,height:900});await page.waitForTimeout(150);const [t,f]=await boxes(page,['.timeline','#filters']);check(t&&!touch(t,f),`${width}px Filters do not cover the timeline`);}
  await page.setViewportSize({width:1440,height:900});
  await page.click('#oa-layer-panel summary');await page.waitForTimeout(350);
  check(!await page.$eval('#filters',f=>f.classList.contains('open')),'opening Layers closes Filters');
  await page.click('#toggle-filters');check(!await page.$eval('#oa-layer-panel',d=>d.open),'opening Filters closes Layers');
  await page.keyboard.press('Escape');
  check(await page.evaluate(()=>!document.querySelector('#filters').classList.contains('open')&&!document.body.classList.contains('filters-open')&&document.activeElement.id==='toggle-filters'),'Escape closes Filters');
  // A group of records leaves the timeline usable.
  await page.locator('#oa-flat-markers [data-cluster]').first().dispatchEvent('click');await page.waitForSelector('#oa-cluster-tray:not([hidden])');
  {const [t,f]=await boxes(page,['.timeline','#oa-cluster-tray']);check(t&&!touch(t,f),'a record group does not cover the timeline');}
  await page.keyboard.press('Escape');
  // Browser Back closes a story instead of leaving the Atlas, and steps back through related stories.
  await page.click('#oa-atlas-status-open');
  const rows=page.locator('#oa-atlas-list-body [data-record]');await rows.first().waitFor();const id=await rows.first().getAttribute('data-record');
  await rows.first().click();await page.waitForSelector('#story:not([hidden])');check(page.url().includes('event='+id),'a story is in the address');
  await page.goBack();await page.waitForTimeout(300);
  check(await page.evaluate(()=>/atlas\.html/.test(location.href)&&document.querySelector('#story').hidden),'Back closes the story and stays on the Atlas');
  await page.goForward();await page.waitForTimeout(300);check(await page.$eval('#story',s=>!s.hidden),'Forward opens it again');
  await page.keyboard.press('Escape');await page.waitForTimeout(200);
  await rows.first().click();const n=await page.evaluate(()=>history.length);
  await page.keyboard.press('Escape');check(await page.waitForFunction(id=>document.activeElement.dataset&&document.activeElement.dataset.record===id,id,{timeout:3000}).then(()=>true,()=>false),'closing a story returns the keyboard to its row');
  await rows.nth(1).click();await page.keyboard.press('Escape');check(await page.evaluate(()=>history.length)===n,'closed stories do not pile up in the history');
  // On shorter phones the map buttons and Layers stay above the timeline, and off Browse topics.
  for(const [width,height] of [[390,844],[390,750],[390,664],[375,600],[375,553],[320,500]]){
    await page.setViewportSize({width,height});await open();await page.waitForTimeout(250);
    const [t,f,l,b]=await boxes(page,['.timeline','.oa-map-control','#oa-layer-panel summary','.topics-pill']);
    check(t&&f&&l&&!touch(t,f)&&!touch(t,l)&&!touch(b,f),`${width}x${height} map buttons leave the timeline clear`);
  }
  // The 2D map on a phone is large enough to use.
  await page.setViewportSize({width:390,height:844});await open();await page.waitForTimeout(300);
  const m=await page.evaluate(()=>{const s=document.querySelector('#oa-map-svg').getBoundingClientRect(),r=[...document.querySelectorAll('#oa-flat-markers [data-record] circle,#oa-flat-markers [data-cluster] .oa-flat-cluster')].map(c=>c.getBoundingClientRect().width);return {h:Math.round(s.height),min:Math.round(Math.min(...r))};});
  check(m.h>=300&&m.min>=18,`phone 2D map fills the screen and its markers can be tapped ${JSON.stringify(m)}`);
  await page.close();
}
await browser.close();
if(failures.length){console.error(`${failures.length} failed:\n`+failures.join('\n'));process.exit(1);}
console.log('Passed page width, header, Theia and Atlas interaction checks.');
