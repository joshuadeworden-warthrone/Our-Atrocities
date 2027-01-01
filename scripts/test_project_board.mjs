// The board of a research project, as an outline (assets/js/project-board.js).
// Run: python3 -m http.server 8765 (repo root), then node scripts/test_project_board.mjs. OA_SHOTS=folder saves pictures.
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.OA_BASE||'http://127.0.0.1:8765/',shots=process.env.OA_SHOTS;if(shots)mkdirSync(shots,{recursive:true});
const PHONE={viewport:{width:390,height:844},isMobile:true,hasTouch:true},T=Date.now()-1e6;
const P={p1abc:{name:'Medicine',about:'',items:['record:holocaust','record:my-lai-massacre'],at:T}};
const PART={questions:[{id:'q000',text:'Who knew first?',at:T},{id:'q111',text:'Who knew?',at:T}],evidence:[{id:'e111',words:'We <u>knew</u>.',title:'A letter',at:T},{id:'e222',words:'Nobody told us.',title:'A trial',at:T}],claims:[{id:'c111',text:'They knew.',at:T},{id:'c222',text:'Someone paid.',at:T}],connections:[{id:'k111',from:'e111',to:'c111',kind:'supports',at:T},{id:'k000',from:'c111',to:'q000',kind:'context',at:T}]};
const BOARD={b1abc:{id:'b1abc',question:'Who paid?',claim:'The state paid.',at:T,records:['holocaust'],cards:[{id:'c1aa',kind:'record',col:'for',text:'From the record.',who:'',why:'It names the office',record:'holocaust',sources:[]},{id:'c2aa',kind:'record',col:'against',text:'Another line.',who:'',why:'',record:'holocaust',sources:[]},{id:'c3aa',kind:'note',col:'context',text:'My hunch',who:'',why:'',record:'',sources:[]}]}};
const browser=await chromium.launch({args:['--no-sandbox']});
const run=async(name,opts,seed,fn)=>{
 const c=await browser.newContext({viewport:{width:1440,height:900},...opts});c.setDefaultTimeout(15000);
 await c.addInitScript(s=>{if(location.protocol!=='about:'&&!localStorage['oa-seeded']){localStorage['oa-seeded']=1;for(const k in s)localStorage[k]=JSON.stringify(s[k]);}},{'oa-board-view':'outline',...seed});
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 try{await fn(p);assert.deepEqual(errors,[]);console.log('Passed '+name);}catch(e){e.message=name+': '+e.message;throw e;}finally{await c.close();}
};
const open=async(p,hash='#project/p1abc/board')=>{await p.goto('about:blank');await p.goto(base+'workspace.html'+hash);await p.waitForSelector(hash.startsWith('#print')?'#paper h1':hash.endsWith('/board')?'#pb-list':'.pr-main h2');};
const full=async p=>{await open(p);await p.evaluate(async x=>{OAProjects.change('p1abc',y=>Object.assign(y,x));return OAProjects.saved();},PART);await open(p);};
const get=p=>p.evaluate(()=>OAProjects.saved().then(()=>OAProjects.get('p1abc')));
const wide=p=>p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
const shot=async(p,n)=>{if(shots)await p.screenshot({path:`${shots}/${n}.png`,fullPage:true});};
const add=async(p,kind,text)=>{await p.selectOption('[data-pb-add] [name=kind]',kind);await p.fill('[data-pb-add] [name=text]',text);await p.click('[data-pb-add] .btn');};
const join=async(p,to,kind,note='')=>{await p.selectOption('.pb-tie [name=kind]',kind);await p.selectOption('.pb-tie [name=to]',{label:to});await p.fill('.pb-tie [name=note]',note);await p.click('.pb-tie .btn');};
const jobs=[
 ...[['computer',{}],['phone',PHONE]].map(([n,o])=>['cards are added, connected and found, on a '+n,o,{'oa-projects':P},async p=>{
  await full(p);assert.deepEqual(await p.$$eval('#pb-list .pr-h',x=>x.map(y=>y.textContent)),['Questions (1)','Claims (2)','Quotations (2)','Events (2)']);assert.equal(await p.locator('#pb-list u').count(),0,'saved words are never markup');
  assert.match(await p.textContent('[data-card=c111]'),/Is supported by We <u>knew<\/u>\./);assert.match(await p.textContent('[data-card=q111]'),/Has background in They knew\./,'a connection stays when the question is worded again');
  await add(p,'institution','Public Health Service');assert.equal(await p.locator('.pb-in').count(),1,'a new card opens');await p.fill('.pb-in textarea >> nth=1','Ran the study');
  await join(p,'They knew.','corroborates');await join(p,'The Holocaust','related','Same doctors?');let x=await get(p);assert.deepEqual(x.things.map(y=>[y.kind,y.text,y.note]),[['institution','Public Health Service','Ran the study']]);
  const k=x.connections.slice(-1)[0],s=x.sources.find(y=>y.id===k.to);assert.equal(s.key,'record:holocaust');assert.equal(k.note,'Same doctors?');assert.match(await p.textContent('.pb-card:has(.pb-in)'),/Is potentially related to The Holocaust \(event\).*Not established/);
  await join(p,'They knew.','corroborates');assert.equal((await get(p)).connections.length,4,'not twice');assert.match(await p.textContent('#desk-status'),/already connected/);assert(await wide(p)<=0);await shot(p,'board-'+n);
  await p.check('#pb-loose');assert.deepEqual(await p.$$eval('.pb-card',x=>x.map(y=>y.dataset.card)),['c222','e222','record:my-lai-massacre']);await p.uncheck('#pb-loose');await p.fill('#pb-find','nobody');assert.equal(await p.locator('.pb-card').count(),1);await p.fill('#pb-find','');await p.selectOption('#pb-only','claim');assert.equal(await p.locator('.pb-card').count(),2);
  await p.click('[data-card=c111] [data-pb=go] >> nth=0');assert.equal(await p.evaluate(()=>document.activeElement.closest('.pb-card').dataset.card),'e111','following a connection opens the other card');
 }]),
 ['cards move without dragging, and everything can be undone',{},{'oa-projects':P},async p=>{
  await full(p);await p.click('[data-card=c222] .pb-name');await p.click('[data-card=c222] [data-pb=up]');assert.deepEqual((await get(p)).claims.map(x=>x.id),['c222','c111']);assert.equal(await p.evaluate(()=>document.activeElement.closest('.pb-card').dataset.card),'c222');
  await add(p,'person','A witness');await join(p,'Who knew?','verify');await p.click('.pb-in [data-l=things]');let x=await get(p);assert.equal(x.things,undefined);assert.equal(x.connections.length,2);await p.click('#desk-status button');await p.waitForFunction(()=>/A witness/.test(document.querySelector('#pb-list').textContent));assert.equal((await get(p)).connections.length,3);
  await p.click('[data-card=e111] [data-l=connections]');assert.equal((await get(p)).connections.length,2);
 }],
 ['only a keyboard',{},{'oa-projects':P},async p=>{
  await full(p);await p.focus('[data-card=e222] .pb-name');await p.keyboard.press('Enter');assert.equal(await p.getAttribute('[data-card=e222] .pb-name','aria-expanded'),'true');await p.keyboard.press('Tab');assert.equal(await p.evaluate(()=>document.activeElement.name),'kind');await p.keyboard.press('Tab');await p.keyboard.press('Tab');await p.keyboard.type('Because');await p.keyboard.press('Enter');const x=(await get(p)).connections.slice(-1)[0];assert.equal(x.from,'e222');assert.equal(x.note,'Because');assert.equal(await p.evaluate(()=>document.activeElement.className),'pb-name');
 }],
 ['what is not established never counts as evidence, and the report says so',{},{'oa-projects':P},async p=>{
  await full(p);await p.evaluate(()=>{OAProjects.change('p1abc',y=>{y.things=[{id:'t111',kind:'person',text:'Dr. X'}];y.connections.push({id:'k222',from:'e222',to:'c222',kind:'related'},{id:'k333',from:'t111',to:'c111',kind:'verify',note:'Check the payroll'},{id:'k444',from:'c222',to:'c111',kind:'derived'});});return OAProjects.saved();});
  await open(p,'#project/p1abc/claims');assert.equal(await p.textContent('#pr-stands li:nth-child(3) b'),'1');assert.match(await p.textContent('.pr-ties [data-kind=related]'),/Not established/);
  await open(p,'#print/project/p1abc');const t=await p.innerText('#paper');assert.match(t,/Potentially related: Not established\./);assert.match(t,/Connections\s+They knew\. gives background to Who knew\?\s+Someone paid\. is derived from They knew\./);assert.match(t,/Not established\s+These are leads to follow, not findings\.\s+Dr\. X may bear on They knew\.\s+Check the payroll/);
 }],
 ['an older evidence board becomes a project, once, and stays where it was',{},{'oa-boards':BOARD},async p=>{
  await p.goto(base+'workspace.html#board');await p.click('a[href$="#project/from/b1abc"]');await p.waitForSelector('#pb-list');assert.match(p.url(),/#project\/p[a-z0-9]+\/board$/);const url=p.url();
  const x=await p.evaluate(()=>OAProjects.saved().then(()=>OAProjects.list()));assert.equal(x.length,1);assert.equal(x[0].name,'Who paid?');assert.equal(x[0].claims[0].text,'The state paid.');assert.deepEqual(x[0].connections.map(y=>y.kind),['supports','contradicts']);assert.equal(x[0].evidence[0].reading,'It names the office');assert.equal(x[0].evidence[0].source,'record:holocaust');assert.equal(x[0].journal[0].text,'My hunch');
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage['oa-boards']).b1abc.cards.length),3);await p.goto('about:blank');await p.goto(base+'workspace.html#project/from/b1abc');await p.waitForSelector('#pb-list');assert.equal(p.url(),url);
  await p.goto('about:blank');await p.goto(base+'workspace.html#project/from/zzzz');await p.waitForSelector('#w-shelf-bar button');
 }],
 ['a board that could not be fetched says so, and is fetched only when opened',{},{'oa-projects':P},async p=>{
  const got=[];p.on('request',r=>got.push(r.url()));await open(p,'#project/p1abc/claims');assert(!got.some(u=>/project-board/.test(u)));await p.route('**/project-board.js*',r=>r.abort());await p.click('[data-pr-part=board]');await p.waitForFunction(()=>/could not be loaded/.test(document.querySelector('.pr-main').textContent));await p.unroute('**/project-board.js*');await p.click('[data-pr-part=claims]');await p.click('[data-pr-part=board]');await p.waitForSelector('#pb-list');
 }],
 ['Spanish, and every width',{},{'oa-projects':P,'oa-research-language':'es'},async p=>{
  await full(p);await p.click('[data-card=c111] .pb-name');const t=await p.innerText('.pr-main');assert(!/\b(Claims?|Quotations?|Supports?|Connect|Move|Show|Board|Events?|Why|Edit)\b/.test(t),t.slice(0,600));for(const w of [320,390,768,1001,1920]){await p.setViewportSize({width:w,height:800});assert(await wide(p)<=0,'at '+w);}
  assert.deepEqual(await p.$$eval('.pr-main :is(input,textarea,select)',e=>e.filter(y=>!y.labels?.length&&!y.getAttribute('aria-label')).map(y=>y.outerHTML)),[]);
 }]];
const only=process.argv[2];
try{await Promise.all(jobs.filter(j=>!only||j[0].includes(only)).map(j=>run(...j)));}finally{await browser.close();}
