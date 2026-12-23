// The classroom side of the Research Workspace: guides, assignments in a link, the evidence board, handouts and "Cite this page".
// Run: python3 -m http.server 8765 (repo root), then node scripts/test_classroom.mjs. OA_SHOTS=folder saves pictures.
import assert from 'node:assert/strict';
import {readFileSync, mkdirSync} from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.OA_BASE||'http://127.0.0.1:8765/',json=p=>JSON.parse(readFileSync(new URL('../data/'+p+'.json',import.meta.url),'utf8')),shots=process.env.OA_SHOTS;
if(shots)mkdirSync(shots,{recursive:true});
// The guides name only published records and known standards, and every lesson has one.
const good=json('good'),events=[...json('events'),...(good.events||good)],byId=Object.fromEntries(events.map(e=>[e.id,e])),room=json('classroom'),tours=json('tours');
assert.deepEqual(Object.keys(room.guides).sort(),Object.keys(tours).sort());
for(const [k,g] of Object.entries(room.guides)){g.core.forEach(id=>assert.equal(byId[id]?.status,'published',k+' uses '+id));g.standards.forEach(s=>assert(room.standards[s],s));
 const days={};g.plan.forEach(p=>days[p[0]]=(days[p[0]]||0)+p[2]);assert.equal(Object.keys(days).length,g.periods,k+' periods');Object.values(days).forEach(n=>assert.equal(n,45,k+' minutes'));}
const browser=await chromium.launch({args:['--no-sandbox']});
const run=async(name,opts,fn)=>{if(!name.includes(process.env.OA_ONLY||''))return;const c=await browser.newContext({deviceScaleFactor:shots?2:1,permissions:['clipboard-read','clipboard-write'],...opts});await c.route(/wikimedia|loc\.gov/,r=>r.abort());const page=await c.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 try{await fn(page,c);assert.deepEqual(errors,[]);console.log('Passed '+name);}catch(e){e.message=name+' at '+page.url().slice(0,200)+': '+e.message;throw e;}finally{await c.close();}};
const shot=async(page,name,full)=>{if(shots)await page.screenshot({path:`${shots}/${name}.png`,fullPage:!!full});};
const open=async(page,h)=>{await page.goto(base+'workspace.html#'+h);await page.waitForSelector('.rooms,.paper');};
const laptop={viewport:{width:1440,height:900}},phone={viewport:{width:390,height:844},isMobile:true,hasTouch:true};
const wide=page=>page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
try{
 await run('sentences keep their sources and are not cut at abbreviations',laptop,async page=>{
  await open(page,'research');
  const r=await page.evaluate(()=>OAClassroom.sentences("Only Lt. William Calley was convicted. [s2] U.S. troops left on Dec. 4. He said 'no.' [s3] It ended."));
  assert.deepEqual(r,['Only Lt. William Calley was convicted. [s2]','U.S. troops left on Dec. 4.',"He said 'no.' [s3]",'It ended.']);
  // Every word of every record survives the split, and every source named beside a passage exists.
  const bad=await page.evaluate(async()=>{const es=await (await fetch('data/events.json')).json(),out=[];for(const e of es){for(const k of ['what_happened','who_was_affected','what_the_records_show']){const t=e.sections[k]||'';if(OAClassroom.sentences(t).join(' ').replace(/\s+/g,'')!==t.replace(/\s+/g,''))out.push(e.id+' '+k);}for(const p of OAClassroom.passages(e))for(const s of p.sources)if(!e.sources.some(x=>x.id===s))out.push(e.id+' '+s);}return out;});
  assert.deepEqual(bad,[]);
 });
 await run('a teacher builds an assignment and a student answers it',laptop,async(page,c)=>{
  await open(page,'teach');assert.equal(await page.locator('.lesson').count(),9);await shot(page,'classroom-teachers',true);
  await page.click('[data-room="from-lesson"][data-id="secrets"]');await page.waitForSelector('#b-title');
  assert.equal(await page.inputValue('#b-title'),tours.secrets.title);
  await page.fill('#b-due','Friday');await page.fill('#b-note','Read two records.\n<img src=x onerror=alert(1)>');
  await page.fill('#b-find','my lai');await page.click('#b-hits .find-row >> nth=0');assert.equal(await page.locator('#b-records li').count(),6);
  await page.click('[data-room="b-drop-q"][data-id="1"]');assert.equal(await page.locator('.b-qs li').count(),4);
  await page.locator('#b-sources summary').first().click();await page.locator('[data-bs]').first().check();
  await page.click('[data-room="qr"]');await page.waitForSelector('.qr svg');await page.evaluate(()=>scrollTo(0,370));await shot(page,'classroom-builder');
  await page.click('[data-room="copy-link"]');const link=await page.evaluate(()=>navigator.clipboard.readText());assert.match(link,/#assignment=[\w-]+$/);
  const s=await c.newPage();await s.goto(link);await s.waitForSelector('.work-q');
  assert.equal(await s.locator('.work-note img').count(),0);assert.equal(await s.locator('.work-q').count(),4);assert.match(await s.locator('.room-notice').textContent(),/not by Our Atrocities/);
  await s.locator('[data-answer="0"]').fill('By asking for the record.');await s.fill('#work-name','A. Student');await shot(s,'classroom-assignment');
  await s.reload();await s.waitForSelector('.work-q');assert.equal(await s.locator('[data-answer="0"]').inputValue(),'By asking for the record.');
  await s.click('[data-room="work-board"]');await s.waitForSelector('#board-question');assert.equal(await s.inputValue('#board-question'),room.guides.secrets.question);
  await s.goto(base+'workspace.html#assignments');await s.waitForSelector('.desk-item');assert.match(await s.locator('.desk-item').textContent(),/1 of 4/);
  await s.click('.desk-item a');await s.waitForSelector('.work-q');await s.locator('text=Print or save as PDF').click();await s.waitForSelector('.paper');assert.match(await s.textContent('.paper'),/A\. Student[\s\S]*By asking for the record/);
  await s.goto(base+'workspace.html#assignments');await s.click('[data-room="clear"]');await s.click('[data-room="clear"]');assert.equal(await s.evaluate(()=>localStorage.getItem('oa-boards')||localStorage.getItem('oa-assignments')),null);
 });
 await run('broken and hostile assignment links are refused',laptop,async page=>{
  await open(page,'assignment=not-a-link');assert.match(await page.textContent('#desk-content'),/broken or incomplete/);
  const code=await page.evaluate(()=>OAClassroom.encode({t:'<b>x</b>'.repeat(99),q:['<script>window.bad=1</script>',7,null],r:['my-lai-massacre','../evil','constructor'],s:['my-lai-massacre:s1','x:y']}));
  await open(page,'assignment='+code);await page.waitForSelector('.work-q');
  assert.equal(await page.locator('[data-read]').count(),1);assert.equal(await page.locator('.work-q').count(),1);assert.equal(await page.evaluate(()=>window.bad),undefined);
 });
 await run('the evidence board from record to outline',laptop,async(page,c)=>{
  await page.goto(base+'events/my-lai-massacre.html');await page.click('.record-board');await page.waitForSelector('.find-line');assert.match(await page.textContent('.find-title'),/My Lai/);
  await page.fill('#board-question','How did the truth about My Lai come out?');await page.fill('#board-claim','It took people inside the Army and the press together.');
  const n=async(t,to)=>{const l=page.locator('.find-line',{hasText:t}).first();await l.locator(`[data-to="${to}"]`).click();};
  await n('Commanders covered up','for');await n('There is not a day','against');await n('Over several hours','context');
  assert.equal(await page.locator('.ev-card').count(),3);assert.equal(await page.locator('.on-board').count(),3);
  await page.locator('.is-for [data-why]').fill('Shows the Army did not tell the public itself.');
  await page.click('.own-words summary');await page.selectOption('#own-source','s6');await page.fill('#own-text','Exact words from the letter');await page.fill('#own-page','Page 1');await page.click('.own-words [data-to="for"]');
  assert.equal(await page.locator('.is-for .ev-card').count(),2);await page.evaluate(()=>scrollTo(0,360));await shot(page,'classroom-board');
  await page.locator('.is-context [data-move]').selectOption('against');assert.equal(await page.locator('.is-against .ev-card').count(),2);
  await page.locator('.is-against .ev-card').first().dragTo(page.locator('.is-context'));assert.equal(await page.locator('.is-context .ev-card').count(),1);
  await page.reload();await page.waitForSelector('.ev-card');assert.equal(await page.locator('.ev-card').count(),4);assert.match(await page.locator('.is-for [data-why]').first().inputValue(),/did not tell/);
  await page.click('text=Make my outline');await page.waitForSelector('.paper');const t=await page.textContent('.paper');assert.match(t,/Works Cited/);assert.match(t,/“My Lai Massacre\.” Our Atrocities, 22 Dec\. 2026/);assert.match(t,/Ron Ridenhour/);
  await page.selectOption('#paper-style','apa');await page.waitForFunction(()=>/References/.test(document.querySelector('.paper').textContent));assert.match(await page.textContent('.paper'),/Our Atrocities\. \(2026, December 22\)\. My Lai Massacre\. Retrieved/);await shot(page,'classroom-outline',true);
  await page.click('[data-room="copy-paper"]');await page.waitForFunction(()=>/Copied/.test(document.querySelector('#desk-status').textContent));assert.match(await page.evaluate(()=>navigator.clipboard.readText()),/How did the truth/);
  // The backup in "My research" carries the board, and brings it back.
  await open(page,'research');const [d]=await Promise.all([page.waitForEvent('download'),page.click('[data-desk-action="backup"]')]);const file=await d.path();
  await page.evaluate(()=>localStorage.clear());await page.reload();await page.waitForSelector('#desk-import');await page.setInputFiles('#desk-import',{name:'b.json',mimeType:'application/json',buffer:readFileSync(file)});
  await page.waitForFunction(()=>/merged/i.test(document.querySelector('#desk-status').textContent));await open(page,'board');await page.waitForSelector('.ev-card');assert.equal(await page.locator('.ev-card').count(),4);
 });
 await run('every handout opens and prints alone on white paper',laptop,async page=>{
  for(const h of [...Object.keys(tours).flatMap(k=>['guide/'+k,'quiz/'+k]),'packet/my-lai-massacre','said/gulf-of-tonkin-incident','source','organizer']){await open(page,'print/'+h);await page.waitForSelector('.paper h1');const t=await page.textContent('.paper');assert(!/undefined|\[object|\[s\d/.test(t),h);}
  if(shots){await page.goto(base+'workspace.html#print/guide/secrets');await page.waitForSelector('.paper');await shot(page,'classroom-guide',true);await page.goto(base+'workspace.html#print/said/gulf-of-tonkin-incident');await page.waitForFunction(()=>/They said, the/.test(document.querySelector('.paper h1').textContent));await shot(page,'classroom-said',true);}
  await page.emulateMedia({media:'print'});for(const s of ['.site-header','.footer','.paper-bar'])assert.equal(await page.locator(s).isVisible(),false,s);assert.equal(await page.evaluate(()=>getComputedStyle(document.body).backgroundColor),'rgb(255, 255, 255)');
  if(shots)await page.pdf({path:shots+'/said.pdf',format:'Letter'});
 });
 await run('Cite this page on records, histories and people',laptop,async page=>{
  for(const [p,m] of [['events/my-lai-massacre.html',/“My Lai Massacre\.” Our Atrocities, 22 Dec\. 2026, .*events\/my-lai-massacre\.html\. Accessed/],['history/france.html',/history\/france\.html/],['people/richard-nixon.html',/people\/richard-nixon\.html/]]){
   await page.goto(base+p);if(await page.locator('#ack').count())await page.click('#ack');await page.click('[data-cite-title]');assert.match(await page.textContent('#oa-cite-mla'),m);assert.match(await page.textContent('#oa-cite-chicago'),/^Our Atrocities\. “/);
   if(/my-lai/.test(p)){await page.waitForTimeout(300);await shot(page,'cite-this-page');}
   await page.click('[data-cite-copy="mla"]');await page.waitForFunction(()=>/copied/.test(document.querySelector('.oa-cite-status').textContent));assert.match(await page.evaluate(()=>navigator.clipboard.readText()),m);await page.click('[data-cite-close]');assert.equal(await page.locator('.oa-cite').isVisible(),false);}
 });
 await run('nothing runs off a phone screen',phone,async page=>{
  for(const h of ['research','board&add=my-lai-massacre','assignments','teach','teach/build','print/guide/us','print/organizer']){await open(page,h);await page.waitForTimeout(150);assert((await wide(page))<=0,h+' is '+await wide(page)+'px too wide');}
  await open(page,'board&add=my-lai-massacre');await page.waitForSelector('.find-line');await page.locator('[data-to="for"]').first().click();await shot(page,'classroom-phone-board');await open(page,'teach');await page.waitForSelector('.lesson');await shot(page,'classroom-phone-teachers');
 });
}finally{await browser.close();}
