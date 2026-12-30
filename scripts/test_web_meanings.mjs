// What the connections on the Historical Web mean, and every way of reading them.
// Run: python3 -m http.server 8765 (repo root), then node scripts/test_web_meanings.mjs
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.OA_BASE||'http://127.0.0.1:8765/',json=p=>JSON.parse(readFileSync(new URL('../data/'+p+'.json',import.meta.url),'utf8'));
const MEANS=['directed','authorized','funded','investigated','exposed','opposed','alleged','related','responsible','harmed'];
const graph=json('web'),topics=json('topics'),near=json('web-near'),byId=Object.fromEntries(graph.nodes.map(n=>[n.id,n]));
// Every connection says what it means, how strong its proof is and where its years come from.
for(const l of graph.links){const at=`${l.a} -> ${l.b}`;
  assert(MEANS.includes(l.means),at+' has a meaning');assert(['record','reported','listed','alleged','grouping'].includes(l.proof),at+' says how strong its proof is');
  assert.equal(l.means==='alleged',l.proof==='alleged',at+': an allegation is marked as one in both places');
  if(l.level==='archive')assert.equal(l.means,'related',at+': our own grouping never says more than related');
  if(l.y)assert(l.y[0]<=l.y[1]&&l.y[1]<=2100,at+' years run forward');
  if(/not a conviction/.test(l.stage||''))assert.notEqual(l.stage,'Conviction');
}
for(const w of topics.webs)for(const t of w.ties){assert(MEANS.includes(t.means),`${w.id}: ${t.says} has a meaning`);if(t.means==='alleged')assert.equal(t.proof,'alleged');}
for(const item of Object.values(near.near))for(const p of item.p)assert(MEANS.includes(p[4]),'the small web on a record page says what each connection means');
console.log(`Passed meanings for ${graph.links.length} connections and ${topics.webs.reduce((n,w)=>n+w.ties.length,0)} threads.`);

const browser=await chromium.launch({headless:true,...(process.env.OA_CHROMIUM?{executablePath:process.env.OA_CHROMIUM}:{}),args:['--no-sandbox']});
const run=async(name,hash,size,fn)=>{const c=await browser.newContext({viewport:size}),page=await c.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{await page.goto(base+'web.html'+hash);await page.waitForSelector('#web-stage[data-ready]',{state:'attached'});await page.waitForSelector('html[data-topics=ready]');await fn(page);assert.deepEqual(errors,[]);console.log('Passed '+name);}catch(e){e.message=name+': '+e.message;throw e;}finally{await c.close();}};
const desk={width:1440,height:900},phone={width:390,height:844},fits=p=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
const links=p=>p.textContent('#web-heading').then(t=>+t.replace(/,/g,'').match(/(\d+) sourced/)[1]);
const open=graph.links.filter(l=>!l.review);
try{
 await run('filters by meaning, proof and year','',desk,async p=>{
  assert.equal(await p.locator('#web-means button').count(),MEANS.length);assert.match(await p.textContent('#web-sift'),/guilt, cooperation or cause|not proof/i);
  await p.click('[data-means="funded"]');assert.equal(await links(p),open.filter(l=>l.means==='funded').length);
  await p.click('[data-means="exposed"]');assert.equal(await links(p),open.filter(l=>['funded','exposed'].includes(l.means)).length);
  await p.click('[data-prove="record"]');const want=open.filter(l=>['funded','exposed'].includes(l.means)&&l.proof==='record').length;assert.equal(await links(p),want);
  await p.reload();await p.waitForSelector('#web-stage[data-ready]');assert.equal(await links(p),want,'the filters are part of the address');
  await p.click('#web-clear-sift');assert.equal(await links(p),open.length);
  await p.fill('#web-y1','1960');await p.fill('#web-y2','1969');await p.locator('#web-y2').blur();assert.equal(await links(p),open.filter(l=>l.y&&l.y[0]<=1969&&l.y[1]>=1960).length);
 });
 await run('a record opens as six branches','#node=my-lai-massacre',desk,async p=>{
  for(const g of ['people','laws','institutions','documents','consequences','accountability'])assert(await p.evaluate(k=>!!OAWeb.at('+'+k),g),g+' is drawn');
  const panel=await p.textContent('#web-panel');assert.match(panel,/Exposed by/);assert.match(panel,/Investigated by/,'read from the event, the inquiry is the investigator');
  await p.goto(base+'web.html#node=my-lai-massacre&group=documents');await p.waitForFunction(()=>/Documents/.test(document.querySelector('#web-panel').textContent));assert(await p.locator('#web-panel a[href^="https://"]').count()>5);
 });
 await run('why are these connected','#link=william-calley~my-lai-massacre',desk,async p=>{
  const t=await p.textContent('#web-panel');for(const x of [/Why are these connected\?/,/What it means/,/When/,/1971/,/How strong/,/What it does not show/,/What disagrees with this/])assert.match(t,x);assert(await p.locator('#web-panel blockquote').count()>0);
 });
 await run('institution profile, the map and its timeline','#node=cia&view=time',desk,async p=>{
  assert.match(await p.textContent('.web-profile'),/In this archive.*Directed/s);const n=graph.links.filter(l=>!l.review&&(l.a==='cia'||l.b==='cia')).length;
  assert.equal(await p.locator('#web-side [data-link]').count(),n);const years=await p.locator('#web-side [data-link]>b').allTextContents();const first=years.map(y=>parseInt(y,10)).filter(y=>!isNaN(y));assert.deepEqual(first,[...first].sort((a,b)=>a-b),'in order of time');
  assert(await p.locator('#web-canvas').isVisible(),'the map stays beside it');await p.locator('#web-side [data-link]').first().click();assert.match(await p.textContent('#web-panel'),/Why are these connected\?/);
  assert(await p.locator('#web-directory [data-open="cia"], #web-directory a[href*="cia"]').count()>0,'the list of institutions has it');
 });
 await run('the text list holds everything the map draws','#view=list',desk,async p=>{
  assert(await p.locator('#web-canvas').isHidden());assert.match(await p.textContent('#web-side'),new RegExp('The same '+open.length+' connections'));
  await p.click('[data-means="opposed"]');const n=open.filter(l=>l.means==='opposed').length;assert.equal(await p.locator('#web-side [data-link]').count(),n);
  await p.locator('#web-side [data-link]').first().focus();await p.keyboard.press('Enter');assert.match(await p.textContent('#web-panel'),/Why are these connected\?/,'it opens from the keyboard');
 });
 await run('large groups open in steps','#node=united-states',desk,async p=>{
  assert(await p.evaluate(()=>!!OAWeb.at('+responsible')));await p.evaluate(()=>document.querySelector('#web-stage').scrollIntoView({block:'center',behavior:'instant'}));await p.waitForFunction(()=>OAWeb.still());await p.waitForTimeout(300);
  await p.mouse.click(...await p.evaluate(()=>OAWeb.at('+responsible')));await p.waitForFunction(()=>location.hash.includes('group=responsible'));await p.click('#web-back');await p.waitForFunction(()=>!location.hash.includes('group='));
 });
 await run('guided webs say the same','#web=cia-coups&thread=1',desk,async p=>{
  const t=await p.textContent('#tw-body');for(const x of [/Why are these connected\?/,/Authorized/,/What it does not show/,/What disagrees with this/])assert.match(t,x);
  await p.click('.tw-tabs a:has-text("Text list")');await p.waitForSelector('.tw-text');const w=topics.webs.find(x=>x.id==='cia-coups');assert.equal(await p.locator('.tw-text a[href*="point="]').count()>=w.strands.reduce((n,s)=>n+s.points.length,0),true);assert(await p.locator('.tw-text a[href*="thread="]').count()>=w.ties.length);
 });
 await run('an investigation is saved, noted, carried in the backup and removed','#node=cia&means=directed',desk,async p=>{
  await p.click('#web-save');assert.equal(await p.textContent('#web-save'),'Saved');await p.click('#web-saved a');await p.waitForSelector('#desk-items article');
  assert.match(await p.textContent('#desk-items'),/Central Intelligence Agency/);await p.click('#desk-items .w-note summary');await p.fill('#desk-items textarea','Compare with the Church Committee');
  const [file]=await Promise.all([p.waitForEvent('download'),p.click('[data-desk-action="backup"]')]);const saved=JSON.parse(readFileSync(await file.path(),'utf8'));assert.equal(saved.investigations[0].href,'web.html#node=cia&means=directed');
  await p.click('[data-w-drop="web"]');assert.equal(await p.locator('#desk-items article').count(),0);await p.click('#desk-status button');assert.equal(await p.locator('#desk-items article').count(),1,'Undo puts it back');
  await p.evaluate(()=>localStorage.clear());saved.investigations.push({href:'javascript:alert(1)',title:'x'},{href:'https://example.com/',title:'y'});await p.setInputFiles('#desk-import',{name:'b.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(saved))});
  await p.waitForFunction(()=>/Backup merged/.test(document.querySelector('#desk-status').textContent));const kept=await p.evaluate(()=>OAWebSave.list());assert.equal(kept.length,1,'only views of our own web are restored');
  await p.click('[data-desk-tab="investigations"]');await p.click('#desk-items h3 a');await p.waitForSelector('#web-stage[data-ready]');assert.match(await p.textContent('#web-panel h2'),/Central Intelligence/);
 });
 for(const size of [phone,{width:320,height:640},{width:1000,height:800}])for(const h of ['#node=my-lai-massacre','#node=cia&view=time','#view=list&means=funded','#web=cia-coups&text=1'])
  await run(`${size.width}px ${h}`,h,size,async p=>{assert(await fits(p),'no sideways scroll');if(/view=time|node=my/.test(h)){const [c,l]=await p.evaluate(()=>['#web-canvas','#web-legend'].map(q=>document.querySelector(q).getBoundingClientRect()));assert(c.height>220&&l.top>=c.bottom-1,'the map and its key do not overlap');}});
}finally{await browser.close();}
