// The Evidence Vault's record pages: nothing the Atlas shows is missing, and the ways between the Vault, the Atlas and the web all work.
// Run: python3 -m http.server 8765 (repo root), then node scripts/test_record_pages.mjs
import assert from 'node:assert/strict';
import {readFileSync, existsSync, readdirSync} from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.OA_BASE||'http://127.0.0.1:8765/',root=new URL('../',import.meta.url);
const file=p=>readFileSync(new URL(p,root),'utf8'),near=JSON.parse(file('data/web-near.json')).near;
const browser=await chromium.launch({args:['--no-sandbox']});
const at=page=>page.url().replace(base,'');
// OA_ONLY=text runs only the checks whose name has that text.
const quiet=c=>c.route(/wikimedia|loc\.gov/,r=>r.abort());
const run=async(name,opts,fn)=>{if(!name.includes(process.env.OA_ONLY||''))return;const c=await browser.newContext(opts);await quiet(c);const page=await c.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 try{await fn(page,c);assert.deepEqual(errors,[]);console.log('Passed '+name);}catch(e){e.message=name+' at '+page.url()+': '+e.message;throw e;}finally{await c.close();}};
const read=async page=>{if(await page.locator('#ack').isVisible())await page.click('#ack');};
try{
 // Every record, compared with the story the Atlas shows for it.
 await run('every record page holds everything in the Atlas story',{},async page=>{
  // No globe: only the stories matter here, and drawing it would take minutes.
  await page.context().addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(kind,...a){return /webgl/.test(kind)?null:get.call(this,kind,...a);};});
  await page.goto(base+'atlas.html');await page.waitForFunction(()=>window.OurAtrocities&&OurAtrocities.ids().events.length>300);
  await page.waitForFunction(()=>/\d/.test(document.querySelector('#oa-atlas-status-text')?.textContent||''));
  const ids=await page.evaluate(()=>OurAtrocities.ids().events);
  const others=await Promise.all([1,2,3].map(async()=>{const p=await page.context().newPage();await p.goto(base+'atlas.html');await p.waitForFunction(()=>window.OurAtrocities&&/\d/.test(document.querySelector('#oa-atlas-status-text')?.textContent||''));return p;})),pages=[page,...others];
  const stories=Object.assign({},...await Promise.all(pages.map((p,n)=>p.evaluate(async ids=>{const out={};
   const text=n=>{const w=document.createTreeWalker(n,NodeFilter.SHOW_TEXT),t=[];while(w.nextNode()){const s=w.currentNode.nodeValue.replace(/\s+/g,' ').trim();if(s)t.push(s);}return t;};
   for(const id of ids){const ask=()=>{location.hash='from=all&event='+id;};ask();const until=Date.now()+15000;while(!document.querySelector('#story .oa-story-actions a[href="events/'+id+'.html"]')){if(Date.now()>until)throw Error('the Atlas did not open '+id+' '+location.hash+' '+document.querySelector('#story .oa-story-actions a')?.href);await new Promise(r=>setTimeout(r,5));if(!location.hash.endsWith('event='+id))ask();   // the app was still writing the last story's address
    }
    const el=document.querySelector('#story');el.querySelector('#ack')?.click();const copy=el.cloneNode(true);
    // The last two describe the marker and the borders on the globe, so a page with no map leaves them out.
    copy.querySelectorAll('.oa-story-contents,.oa-reading-progress,.oa-mini-web,.oa-claim-intro,.oa-rated-wait,.close,.oa-place-kind,.oa-see-borders').forEach(x=>x.remove());
    out[id]=text(copy);}
   return out;},ids.filter((x,i)=>i%pages.length===n)))));
  const problems=await page.evaluate(async ({stories,near})=>{const bad=[];
   // Said in other words on the record page.
   const reworded=/^(Read the full record|Verify this|Evidence Vault|Full record page|·|Killed|Helped|Recorded review date:.*|Responsible: .*|Done by: .*|Legal record|Primary records?|Archived links?|Source citations|\d+|.* · .*|.*Each has its own marker and full story\.)$/;
   await Promise.all(Object.keys(stories).map(async id=>{
    const doc=new DOMParser().parseFromString(await (await fetch('events/'+id+'.html')).text(),'text/html'),art=doc.querySelector('#story');
    if(!art){bad.push(id+': no record');return;}
    const all=art.textContent.replace(/\s+/g,' ').trim();
    for(const t of stories[id])if(!reworded.test(t)&&!all.includes(t.replace(/ ?↗$/,'')))bad.push(id+': missing "'+t.slice(0,90)+'"');
    const seen=[...doc.querySelectorAll('[id]')].map(x=>x.id);if(new Set(seen).size!==seen.length)bad.push(id+': an id is used twice');
    for(const a of doc.querySelectorAll('.record-menu a,.ref'))if(!doc.getElementById(a.getAttribute('href').split('#')[1]))bad.push(id+': dead link '+a.getAttribute('href'));
    if(!doc.querySelector('.record-go[href="atlas.html#event='+id+'"]'))bad.push(id+': no Atlas button');
    if(!!doc.querySelector('.record-go[href^="web.html#node="]')!==!!near[id])bad.push(id+': the Historical Web button does not match the web');
   }));return bad;},{stories,near});
  const kinds={};for(const p of problems){const k=p.replace(/^[^:]+: /,'');(kinds[k]??=[]).push(p.split(':')[0]);}
  assert.deepEqual(Object.entries(kinds).slice(0,15).map(([k,v])=>`${k} (${v.length}: ${v.slice(0,3)})`),[],problems.length+' problems');
  assert(ids.length>300);
 });
 // Links between files of the site.
 const dead=new Set();for(const id of Object.keys(near).slice(0,60))for(const m of file('events/'+id+'.html').matchAll(/(?:href|src)="([^"#?:]+)[^"]*"/g))if(!/^(https?|\.\.\/)$/.test(m[1])&&!existsSync(new URL(m[1],root)))dead.add(id+' '+m[1]);
 assert.deepEqual([...dead],[]);

 for(const [w,h] of [[1366,850],[390,844]])await run('back to results at '+w,{viewport:{width:w,height:h}},async page=>{
  await page.goto(base+'index.html?category=history&evidence=established&sort=oldest&page=3');await page.waitForSelector('.record-card h3 a');
  const link=page.locator('.record-card h3 a').nth(10),href=await link.getAttribute('href');await link.scrollIntoViewIfNeeded();await page.waitForTimeout(400);
  const list=page.url(),before=(await link.boundingBox()).y;await link.click();await page.waitForURL(u=>u.href.endsWith(href));
  const spot=async()=>{await page.waitForURL(list);await page.waitForSelector('.record-card h3 a');await page.waitForFunction(h=>document.activeElement?.getAttribute('href')===h,href);await page.waitForTimeout(700);return (await page.locator(`.record-card h3 a[href="${href}"]`).boundingBox()).y;};
  assert.equal(await page.textContent('#record-back span:last-child'),'Back to results');await page.click('#record-back');
  assert(Math.abs(await spot()-before)<4,'the same card is in the same place');
  // The browser's own Back button does the same, and the way back survives a second record and a visit to the Atlas.
  await page.locator(`.record-card h3 a[href="${href}"]`).click();await page.waitForSelector('#record-back:visible');await page.goBack();await page.waitForURL(list);await page.waitForTimeout(900);
  assert(Math.abs((await page.locator(`.record-card h3 a[href="${href}"]`).boundingBox()).y-before)<60,'Back button returns to the same place');
  await page.locator(`.record-card h3 a[href="${href}"]`).click();await page.waitForSelector('#record-back:visible');
  await page.evaluate(()=>{const a=document.createElement('a');a.href='events/my-lai-massacre.html';a.id='hop';document.body.prepend(a);a.click();});await page.waitForURL(/my-lai/);
  await page.click('.record-go');await page.waitForURL(/atlas\.html#.*event=my-lai-massacre/);const full=page.locator('#story .oa-story-actions a',{hasText:'Read the full record'});await full.waitFor({timeout:30000});await full.click();
  await page.waitForURL(/events\/my-lai-massacre\.html$/);assert.equal(await page.locator('#record-back').getAttribute('href'),list);
 });
 await run('a typed search comes back as typed',{},async page=>{
  await page.goto(base+'index.html');await page.waitForSelector('.record-card');await page.fill('#library-query','Tuskegee');await page.waitForFunction(()=>/tuskegee/i.test(document.querySelector('.record-card h3')?.textContent||'')&&location.search.includes('Tuskegee'));
  await page.locator('.record-card h3 a').first().click();await page.waitForSelector('#record-back:visible');await page.click('#record-back');await page.waitForSelector('.vault-browsing .record-card');
  assert.equal(await page.inputValue('#library-query'),'Tuskegee');
 });
 await run('a visitor from elsewhere gets no "Back to results", and can search from a record',{},async page=>{
  await page.goto(base+'events/my-lai-massacre.html');assert(await page.locator('#record-back').isHidden());
  await page.fill('#record-q','Bhopal');await page.press('#record-q','Enter');await page.waitForURL(/index\.html\?q=Bhopal/);await page.waitForSelector('.record-card');
 });
 await run('the content note comes before the account',{viewport:{width:390,height:844}},async page=>{
  await page.goto(base+'events/my-lai-massacre.html');assert(await page.locator('.warning').isVisible());assert(await page.locator('.record-text').isHidden());assert(await page.locator('.record-photo').isHidden());
  await page.click('#ack');assert(await page.locator('.record-text').isVisible());assert(await page.locator('.warning').isHidden());
  assert.equal(await page.locator('.record-menu').evaluate(d=>d.open),false);await page.click('.record-menu summary');await page.click('.record-menu a >> text=What is disputed');
  await page.waitForTimeout(900);const top=(await page.locator('#what-is-disputed').boundingBox()).y;assert(top>60&&top<260,'the menu jumps to the section: '+top);assert.match(page.url(),/my-lai-massacre\.html#what-is-disputed$/);
  await page.reload();assert(await page.locator('.record-text').isVisible(),'the note is asked once a visit');
 });
 await run('Verify this',{viewport:{width:1366,height:850}},async page=>{
  // Every source cited in the text is in the window, and nothing claims more than the data holds.
  const bad=await page.goto(base+'about.html').then(()=>page.evaluate(async ids=>{const bad=[];await Promise.all(ids.map(async id=>{
   const doc=new DOMParser().parseFromString(await (await fetch('events/'+id+'.html')).text(),'text/html'),v=doc.querySelector('dialog#verify');if(!v){bad.push(id+': no window');return;}
   const shown=new Set([...v.querySelectorAll('.verify-proof [data-verify-ref]')].map(a=>a.dataset.verifyRef));
   for(const r of doc.querySelectorAll('.record-text a.ref'))if(!shown.has(r.dataset.sourceRef))bad.push(id+': cited but missing '+r.dataset.sourceRef);
   for(const r of v.querySelectorAll('.verify-row')){const s=r.dataset.state,li=r.querySelectorAll('.verify-proof li').length;
    if((s==='none')!==(li===0))bad.push(id+': "'+s+'" with '+li+' sources');
    if(s==='read'&&!r.querySelector('.is-yes'))bad.push(id+': says read, no source was');
    if(s==='unread'&&r.querySelector('.is-yes'))bad.push(id+': says unread, a source was read');
    if(s==='words'&&!r.querySelector('.verify-words')&&!/^“/.test(r.querySelector('.verify-claim p').textContent))bad.push(id+': no words shown');}
   if(!doc.querySelector('.record-actions [data-verify]'))bad.push(id+': no button');}));return bad;},readdirSync(new URL('events/',root)).filter(f=>f.endsWith('.html')&&f!=='index.html').map(f=>f.slice(0,-5))));
  assert.deepEqual(bad.slice(0,15),[],bad.length+' problems');
  // The passages are the ones in the evidence file, word for word.
  const proof=JSON.parse(file('data/evidence/federal-indian-boarding-schools.json')).claims.flatMap(c=>c.evidence.map(x=>x.excerpt.replace(/\s+/g,' ').trim())).sort();
  await page.goto(base+'events/federal-indian-boarding-schools.html');await page.click('.record-actions [data-verify]');assert(await page.locator('#ack').evaluate(x=>x===document.activeElement),'the content note is answered first');assert(await page.locator('#verify').isHidden());
  await page.click('#ack');assert(await page.locator('#verify').isVisible());
  assert.deepEqual((await page.locator('.verify-words p').allTextContents()).map(x=>x.replace(/\s+/g,' ').trim()).sort(),proof);
  await page.keyboard.press('Escape');assert(await page.locator('#verify').isHidden());
  await page.goto(base+'events/tuskegee-syphilis-study.html');await read(page);await page.click('.record-menu [data-verify]');
  const all=await page.locator('.verify-row:visible').count();await page.click('[data-verify-show=none]');const none=await page.locator('.verify-row:visible').count();assert(none>0&&none<all);assert((await page.textContent('[data-verify-show=none]')).endsWith(' '+none));
  await page.click('[data-verify-show=""]');await page.locator('.verify-src a').first().click();assert(await page.locator('#verify').isHidden());assert(await page.evaluate(()=>document.activeElement.id.startsWith('src-')));
  await page.goto('about:blank');await page.goto(base+'events/tuskegee-syphilis-study.html#verify');await page.waitForSelector('#verify[open]');await page.mouse.click(5,400);assert(await page.locator('#verify').isHidden());
  await page.setViewportSize({width:320,height:700});await page.click('.record-actions [data-verify]');assert(await page.locator('.verify-scroll').evaluate(x=>x.scrollWidth<=x.clientWidth+1),'no sideways scrolling');
 });
 await run('without scripts the note comes first and everything is there',{javaScriptEnabled:false},async page=>{
  await page.goto(base+'events/federal-indian-boarding-schools.html');assert(await page.locator('.record-text').isVisible());assert(await page.locator('#ack').isHidden());
  assert(await page.locator('noscript h2').isVisible());
 });
 await run('old addresses',{},async page=>{
  for(const [old,now] of [['events/my-lai-massacre.html?view=text','events/my-lai-massacre.html'],['events/my-lai-massacre.html#from=all&event=my-lai-massacre','events/my-lai-massacre.html'],['events/my-lai-massacre.html#event=mkultra','atlas.html#event=mkultra'],['atlas.html?view=text#event=mkultra','events/mkultra.html'],['events/my-lai-massacre.html#lesson=genocide-law','atlas.html#lesson=genocide-law']]){
   await page.goto('about:blank');await page.goto(base+old,{waitUntil:'commit'});await page.waitForURL(base+now,{waitUntil:'commit',timeout:15000});}
 });
 await run('saving, sharing, sources and the quiz',{permissions:['clipboard-read','clipboard-write'],viewport:{width:1280,height:900}},async page=>{
  await page.addInitScript(()=>{Object.defineProperty(navigator,'share',{value:undefined});});
  await page.goto(base+'events/tuskegee-syphilis-study.html');await read(page);
  await page.click('.record-tools [data-oa-save]');await page.click('[data-share]');assert.match(await page.evaluate(()=>navigator.clipboard.readText()),/\/events\/tuskegee-syphilis-study\.html$/);
  await page.click('[data-card]');await page.waitForSelector('#share-modal img[src]');await page.keyboard.press('Escape');if(await page.locator('#share-modal').isVisible())await page.click('#share-modal .close');
  const ref=page.locator('.record-text a.ref').first();await ref.click();await page.waitForTimeout(700);assert(await page.evaluate(()=>document.activeElement.id.startsWith('src-')));
  await page.locator('.quiz [data-opt]').first().click();await page.waitForSelector('.quiz .feedback');await page.reload();
  assert.equal(await page.locator('.record-tools [data-oa-save]').getAttribute('aria-pressed'),'true');assert(await page.locator('.quiz .feedback').isVisible());
  await page.waitForSelector('.oa-mini-node');assert.equal(await page.locator('.oa-mini-node').count(),near['tuskegee-syphilis-study'].p.length);
  assert((await page.locator('.oa-citation-coverage p').textContent()).includes('distinct source references'));
 });
 await run('Spanish, large text and printing',{viewport:{width:390,height:844}},async page=>{
  await page.addInitScript(()=>localStorage.setItem('oa-prefs',JSON.stringify({lang:'es',text:'xl',contrast:'on'})));
  await page.goto(base+'events/my-lai-massacre.html');await page.waitForFunction(()=>document.querySelector('.record-go span:last-child').textContent==='Verlo en el Atlas');
  assert.equal(await page.locator('html').getAttribute('lang'),'es');await read(page);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'no sideways scrolling');
  await page.click('.settings-btn');assert(await page.locator('#settings').isVisible());await page.click('#settings-done');
  await page.emulateMedia({media:'print'});assert(await page.locator('.record-menu').isHidden());assert(await page.locator('.record-text').isVisible());assert.equal(await page.evaluate(()=>getComputedStyle(document.body).backgroundColor),'rgb(255, 255, 255)');
 });
 await run('no sideways scrolling',{},async page=>{
  for(const w of [320,390,768,1024,1440]){await page.setViewportSize({width:w,height:844});for(const id of ['abu-ghraib','jeffrey-epstein-trafficking','moon-landing-hoax','gaza-war-2023','civil-rights-act-1964'].filter(i=>existsSync(new URL(`events/${i}.html`,root)))){await page.goto(base+`events/${id}.html`);await read(page);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${id} at ${w}`);}}
 });
}finally{await browser.close();}
