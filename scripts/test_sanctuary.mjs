// The Sanctuary: saved data, every thing on the altar, every place, the doors, privacy, and what happens when 3D or the network fails.
// Run: python3 -m http.server 8765 (repo root), then node scripts/test_sanctuary.mjs   (or name parts: data altar places practice own tarot flame tabs doors layout). The site check runs them in two jobs; add a new part to one of them.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {store,clean,ritual,settle,freeSpot,TYPES,PLACES,OPEN,TABLE,MOST,FIRST,DOES,MOST_STEPS} from '../assets/js/sanctuary/state.js';
import {dayOf} from '../assets/js/sanctuary/flame.js';
import {SIGN} from '../assets/js/sanctuary/symbols.js';
import {CARDS,shuffle,below,whole} from '../assets/js/sanctuary/deck.js';
const DATA=JSON.parse(readFileSync(new URL('../data/sanctuary.json',import.meta.url)));
const base=(process.env.OA_BASE||'http://127.0.0.1:8765/')+'sanctuary.html',want=process.argv.slice(2),TIME=45000;
const text=readFileSync(new URL('../sanctuary.html',import.meta.url),'utf8');
const browser=await chromium.launch({args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=user-gesture-required']});
// Each part gets its own browser profile. Still and simple pictures, because a test machine has no graphics card.
async function visit({state={},size=[1280,760],init,...more}={}){
 const context=await browser.newContext({viewport:{width:size[0],height:size[1]},...more}),page=await context.newPage(),errors=[],away=[];page.setDefaultTimeout(TIME);
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>m.type()==='error'&&errors.push(m.text()));
 page.on('request',r=>{if(!/^(http:\/\/127\.0\.0\.1|blob:|data:)/.test(r.url())||r.method()!=='GET')away.push(r.url());});
 await page.addInitScript(s=>{if(!localStorage.getItem('oa-sanctuary'))localStorage.setItem('oa-sanctuary',s);},JSON.stringify({quality:'low',motion:'still',...state}));if(init)await page.addInitScript(init);
 await page.goto(base);await page.waitForSelector('#s-enter:enabled');
 return {page,errors,away,context,S:()=>page.evaluate(()=>JSON.parse(JSON.stringify(Sanctuary.state))),saved:()=>page.evaluate(async()=>{await new Promise(r=>setTimeout(r,280));return JSON.parse(localStorage.getItem('oa-sanctuary'));}),
  enter:async()=>{await page.click('#s-enter');await page.waitForSelector('#s-stage.is-live:not(.is-changing)');},panel:async n=>{if(await page.getAttribute(`[data-panel=${n}]`,'aria-expanded')!=='true')await page.click(`[data-panel=${n}]`);}};
}
const PARTS={
 async data(){
  const first=clean(null);assert.equal(first.things.length,FIRST.things.length);
  for(const a of first.things)for(const b of first.things)if(a!==b)assert(Math.hypot(a.x-b.x,a.z-b.z)>=TYPES[a.type].r+TYPES[b.type].r-.001,`${a.type} and ${b.type} do not touch on the first altar`);
  const bad=clean({place:'../../x',light:9,volume:'loud',things:[{type:'__proto__'},{type:'constructor'},null,{type:'note',x:1e9,z:NaN,turn:Infinity,text:'a\u202eb\u0000c'.repeat(900)}],saved:[{name:{},things:'no'},7]});
  assert.equal(bad.place,'chamber');assert.equal(bad.light,1);assert.equal(bad.volume,.5);assert.equal(bad.things.length,1);assert(bad.things[0].x<=TABLE.w/2&&bad.things[0].text.length===600&&!/[\u0000\u202e]/.test(bad.things[0].text));assert.equal(bad.saved.length,1);
  // A file cannot bring in a step the page does not know, a practice that claims to be ours, or endless lists.
  const odd=clean({rituals:[{title:'T',kind:'documented',of:'<b>',steps:[{part:'eval',do:'fetch:x',title:7},...Array(90).fill({part:'quiet'})]}],draft:{steps:[],edits:9999},session:{ritual:{steps:[{part:'act'}]},at:99,quiet:7,left:-4,did:['x',0]},notes:[{text:5},3]});
  assert.deepEqual([odd.rituals[0].kind,odd.rituals[0].of,odd.rituals[0].steps.length,odd.rituals[0].steps[0].part,odd.rituals[0].steps[0].do],[undefined,'',MOST_STEPS,'act',undefined]);assert.equal(odd.draft.edits,null);assert.deepEqual([odd.session.at,odd.session.quiet,odd.session.paused,odd.session.did.length],[1,1,true,1]);assert.equal(odd.notes.length,1);assert.equal(clean({session:{ritual:{}}}).session,null);
  assert.equal(clean({things:Array(500).fill({type:'stone'})}).things.length,MOST);
  const list=[];for(let i=0;i<MOST;i++){const type=Object.keys(TYPES)[i%Object.keys(TYPES).length],at=freeSpot(list,type);if(!at)break;list.push({id:'t'+i,type,...at});}
  assert(list.length>=20,'about two dozen things fit');for(let i=0;i<400;i++){const o=list[i%list.length],was={x:o.x,z:o.z};o.x=Math.random()*3-1.5;o.z=Math.random()*2-1;if(!settle(list,o))Object.assign(o,was);assert(Math.abs(o.x)<=TABLE.w/2&&Math.abs(o.z)<=TABLE.d/2);for(const b of list)if(b!==o)assert(Math.hypot(o.x-b.x,o.z-b.z)>=TYPES[o.type].r+TYPES[b.type].r-.002,'nothing ends up inside something else');}
 },
 async altar(){
  const {page,errors,away,S,saved,enter,panel,context}=await visit({state:{things:[]}});await enter();await panel('altar');
  for(const [i,type] of Object.keys(TYPES).entries()){
   await page.click(`.s-add button >> nth=${i}`);let o=(await S()).things.at(-1);assert.equal(o.type,type);assert.equal(await page.locator('.s-things>li').count(),i+1);
   const act=page.locator('.s-things .is-on .s-act');
   if(type==='deck'){await act.click();await page.waitForSelector('.s-peek');assert.equal(await page.textContent('.s-panel h2'),'Cards');await panel('altar');}
   else if(TYPES[type].does&&type!=='bell'){const before=await act.textContent();await act.click();assert.equal((await S()).things.at(-1).on,true);assert.notEqual(await act.textContent(),before);}
   else if(type==='bell'){assert.equal(await page.evaluate(()=>Sanctuary.sound().running),'off','silent until asked');await act.click();assert.notEqual(await page.evaluate(()=>Sanctuary.sound().running),'off');}else assert.equal(await act.count(),0);
   if(TYPES[type].of){const all=TYPES[type].of,pick=page.locator('.s-things .is-on select');assert.equal(await pick.locator('option').count(),all.length);
    for(const of of all){await pick.selectOption(of);o=(await S()).things.at(-1);assert.equal(o.of,of);assert.equal(await page.textContent('.s-things .is-on b'),DATA.which[type][of][0]);assert.equal(await page.evaluate(id=>Sanctuary.room.items.get(id).userData.of,o.id),of,'the model is that one');assert.equal(await page.evaluate(()=>[...Sanctuary.room.items.values()].length),i+1,'and the one before it is gone');
     await page.click('.s-things .is-on button:has-text("About this")');assert.equal(await page.textContent('#s-learn h2'),DATA.learn.find(l=>l.id===`${type}-${of}`).name);assert(await page.locator('#s-learn ol a').count()>=1);await page.keyboard.press('Escape');}}
   if(TYPES[type].colors){await page.locator('.s-things .is-on .s-choice input').nth(2).check();assert.equal((await S()).things.at(-1).color,'red');}
   if(TYPES[type].text){await page.locator('.s-things .is-on').locator('input,textarea').fill('<img src=x onerror=alert(1)> Ana');assert.match((await S()).things.at(-1).text,/Ana$/);}
   o=(await S()).things.at(-1);await page.click('.s-things .is-on [aria-label="Turn right"]');assert.equal((await S()).things.at(-1).turn,o.turn+15);assert.equal(await page.evaluate(()=>document.activeElement.getAttribute('aria-label')),'Turn right','the button keeps its place');
  }
  const o=(await S()).things[0];await page.click('.s-thing-name >> nth=0');await page.click('.s-things .is-on [aria-label=Left]');assert((await S()).things[0].x<o.x,'moves left');
  await page.click('.s-things .is-on button:has-text("Remove")');assert.equal((await S()).things.length,Object.keys(TYPES).length-1);await page.click('.s-toast button');assert.equal((await S()).things[0].id,o.id,'Undo puts it back');
  await page.click('button:has-text("every candle")');assert((await S()).things.filter(t=>TYPES[t.type].does==='light'&&t.type!=='incense').every(t=>!t.on),'puts out every candle');
  await page.click('.s-cloths label:nth-child(5)');await page.click('.s-thing-name >> nth=0');await page.click('.s-things .is-on button:has-text("About this")');assert.equal(await page.textContent('#s-learn h2'),'Candles');assert(await page.locator('#s-learn ol a').count()>=1);await page.keyboard.press('Escape');
  // Two traditions on one altar are named, and the page says that no tradition put them there. One alone needs no such words.
  assert.match(await page.textContent('.s-mixed'),/Buddhism, Daoism\. This is your own arrangement/);
  // What was set up is still there after the page is opened again.
  const kept=await saved();await page.reload();await page.waitForSelector('#s-stage.is-live:not(.is-changing)');const again=await S();const plain=l=>l.map(({id,...o})=>o);assert.deepEqual(plain(again.things),plain(kept.things));assert.equal(again.cloth,'blue');
  // By hand on the picture: a tap chooses, a second tap uses, a drag moves, arrows move, Delete removes.
  await page.evaluate(()=>Sanctuary.room.view('above'));const at=id=>page.evaluate(id=>{const w=Sanctuary.room.where(id);return [w.x,w.y];},id),bowl=again.things.find(t=>t.type==='bowl');
  let [x,y]=await at(bowl.id);await page.mouse.click(x,y);assert.equal(await page.textContent('.s-card h2'),'Offering bowl');await page.waitForTimeout(300);[x,y]=await at(bowl.id);await page.mouse.click(x,y);assert.equal((await S()).things.find(t=>t.id===bowl.id).on,false,'a second tap uses it');
  await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+60,y+30,{steps:4});await page.mouse.up();let now=(await S()).things.find(t=>t.id===bowl.id);assert(Math.hypot(now.x-bowl.x,now.z-bowl.z)>.03,'a drag moves it');
  await page.focus('#s-canvas');await page.keyboard.press('Enter');assert.equal((await S()).things.find(t=>t.id===bowl.id).on,true);await page.keyboard.press('Delete');assert(!(await S()).things.some(t=>t.id===bowl.id));
  assert(!await page.evaluate(()=>document.querySelector('img[src=x]')),'written words stay words');assert.deepEqual(errors,[]);assert.deepEqual(away,[],'nothing is sent anywhere');await context.close();
 },
 async places(){  // What a place uses is counted once it has been drawn, so the count draws it first. On a slow machine that may not have happened yet.
  const {page,errors,S,enter,panel,context}=await visit({state:{things:[{type:'taper',on:true}]}});await enter();await panel('place');
  // The weather comes before the places, and choosing a place does not move the list.
  const list=()=>page.evaluate(()=>{const p=document.querySelector('.s-panel');return document.querySelector('.s-places').getBoundingClientRect().top-p.getBoundingClientRect().top+p.scrollTop;}),top=await list();
  const use=()=>page.evaluate(()=>{Sanctuary.room.frame(.05);return {...Sanctuary.room.gl.info.memory};});let first;
  for(const round of [0,1]){for(const p of PLACES){await page.check(`.s-places input[value=${p}]`,{force:true});await page.waitForFunction(p=>Sanctuary.room.at.name===p&&!document.querySelector('.is-changing'),p);assert.equal((await S()).place,p);assert.equal(await page.locator('[name=weather]').count(),OPEN.includes(p)?3:0);assert.equal(await list(),top,`the list stays put at ${p}`);if(OPEN.includes(p))assert(await page.evaluate(()=>!!(document.querySelector('.s-weather').compareDocumentPosition(document.querySelector('.s-places'))&4)));assert.equal(await page.locator('button:has-text("About this place")').count(),p==='newgrange'?1:0);
    if(!round&&p==='woodland')for(const w of ['rain','mist','clear']){await page.check(`[name=weather][value=${w}]`,{force:true});assert.equal(await page.evaluate(()=>!!Sanctuary.room.weather),w!=='clear');}}
   if(!round)first=await use();}
  const last=await use();assert(last.textures<=first.textures+1&&last.geometries<=first.geometries+2,`the last place is cleaned up: ${JSON.stringify([first,last])}`);
  // A picture that does not arrive leaves the visitor where they were.
  await page.route('**/bark*',r=>r.abort());await page.click('.s-places input[value=woodland]',{force:true});await page.waitForSelector('.s-toast:has-text("did not load")');assert.equal((await S()).place,PLACES.at(-1));
  // A reconstruction says that it is one, what is measured and what is a guess.
  await page.unroute('**/bark*');await page.click('button:has-text("About this place")');assert.equal(await page.textContent('#s-learn .s-kind'),'Reconstruction');assert.match(await page.textContent('#s-learn'),/Our guess/);assert(await page.locator('#s-learn ol a').count()>=3);await page.keyboard.press('Escape');
  await panel('light');for(const s of ['fire','wind','rain','night','none']){await page.check(`[name=sound][value=${s}]`,{force:true});assert.equal(await page.evaluate(()=>Sanctuary.sound().kind),s);}
  await page.locator('.s-range input').first().fill('100');assert.equal((await S()).light,1);for(const v of ['Close up','From above','From the left','In front'])await page.click(`.s-add button:has-text("${v}")`);
  await page.click('.s-mute');assert.equal((await S()).mute,true);assert.deepEqual(errors.filter(e=>!/ERR_FAILED/.test(e)),[]);await context.close();
 },
 // Every practice we offer can be started, paused, picked up after a reload, taken back a step and finished, and gives the visitor's own altar back.
 async practice(){
  const P=JSON.parse(readFileSync(new URL('../data/sanctuary-practices.json',import.meta.url))),plain=l=>l.map(({id,made,...o})=>o),mine=[{type:'stone',x:.2,z:.1},{type:'name',x:-.2,z:0,text:'Rosa'}],half=Math.ceil(P.rituals.length/2);
  const all=async list=>{const {page,S,errors,away,context,panel}=await visit({state:{flat:true,cloth:'blue',things:mine}});await page.click('#s-enter-flat');const own=plain((await S()).things);
   for(const r of list){await panel('practice');if(r.for)await page.click(`.s-panel .s-things button:has-text("${P.traditions.find(t=>t.id===r.for).name}")`);await page.click(`.s-panel .s-things button:has-text("${r.title}")`);
    if(r.for){await page.click('.s-panel button:has-text("Where this comes from")');assert(await page.locator('#s-learn ol a').count()>=2,`${r.id} shows its sources`);await page.keyboard.press('Escape');}
    await page.click('.s-panel .s-act:has-text("Begin")');assert(await page.isHidden('.s-bar'),'nothing else competes with a practice');
    for(const [i,x] of r.steps.entries()){assert.match(await page.textContent('.s-now h2'),new RegExp('^'+x.title.replace(/[?.]/g,'\\$&')));assert.equal(await page.evaluate(()=>document.activeElement.tagName),'H2','each step is announced');
     const verb=x.do?.split(':')[0];if(verb==='write'||verb==='name'){await page.fill('.s-now .s-field input,.s-now .s-field textarea','For '+r.id);const s=await S();assert.equal(s.things.find(o=>o.made&&o.text)?.text,'For '+r.id);assert.equal(s.session.before.things.find(o=>o.text).text,'Rosa');}
     else if(verb){await page.click('.s-now .s-do');const s=await S();if(verb==='light')assert(s.things.some(o=>o.type===x.do.slice(6)&&o.on));if(verb==='place')assert(s.things.some(o=>o.type===x.do.slice(6)));if(verb==='out')assert(!s.things.some(o=>o.on&&TYPES[o.type].does==='light'));if(verb==='fill')assert(s.things.some(o=>o.type==='bowl'&&o.on));}
     assert.equal(await page.locator('.s-clock').count(),x.part==='quiet'?1:0);await page.click('.s-next');}
    await page.click('.s-now .s-act');const s=await S();assert.equal(s.session,null);assert.deepEqual(plain(s.things),own,`${r.id} gives the altar back`);assert.equal(s.cloth,'blue');}
   assert.deepEqual(errors,[]);assert.deepEqual(away,[]);await context.close();};
  // The clock measures real time, so on a slow machine many seconds can pass between two looks at it. Any time that has begun to run counts, not only the first seconds.
  const keep=async()=>{ // Place kept over a pause, a reload and leaving; a reflection; keeping the altar
   const {page,S,saved,enter,panel,errors,context}=await visit({state:{things:mine}});await enter();await panel('practice');await page.click('.s-panel button:has-text("Sitting still")');await page.click('[name=quiet][value="3"]',{force:true});await page.check('.s-tick input');await page.click('.s-panel .s-act:has-text("Begin")');
   await page.click('.s-next');await page.click('.s-next');await page.waitForFunction(()=>/^2:([0-4]\d|5[0-8])$/.test(document.querySelector('.s-clock').textContent));await page.click('[aria-label=Pause]');const left=(await S()).session.left;await page.waitForTimeout(1300);assert.equal((await S()).session.left,left,'a pause stops the clock');
   await saved();await page.reload();await page.waitForSelector('.s-now.is-paused');assert.equal((await S()).session.at,2);assert.equal(await page.evaluate(()=>Sanctuary.sound().running),'off');await page.click('.s-now .s-act');assert.match(await page.textContent('.s-clock'),/^2:/);assert((await S()).session.left<=left,'it goes on from where it stopped');
   await page.evaluate(()=>{Sanctuary.state.session.left=.5;});await page.waitForSelector('.s-time:has-text("The time is up")');assert.notEqual(await page.evaluate(()=>Sanctuary.sound().running),'off','the bell that was asked for');
   await page.click('.s-now button:has-text("Back")');await page.click('.s-next');assert.match(await page.textContent('.s-clock'),/^3:00|^2:/,'the time starts over');await page.click('.s-leave');await page.waitForSelector('#s-app',{state:'hidden'});await page.click('#s-enter');await page.waitForSelector('.s-now.is-paused');await page.click('.s-now .s-act');
   await page.click('.s-next');await page.click('.s-next');await page.fill('.s-now textarea','<i>Quiet</i>');await page.click('button:has-text("Finish and keep")');let s=await S();assert.equal(s.things[0].type,'pillar');assert(!s.things.some(o=>o.made));assert.equal(s.notes[0].text,'<i>Quiet</i>');
   await panel('practice');await page.click('.s-panel button:has-text("Your reflections")');assert.equal(await page.textContent('.s-notes p'),'<i>Quiet</i>');await page.click('.s-notes button');assert.equal((await S()).notes.length,0);await page.click('.s-toast button');assert.equal((await S()).notes.length,1);
   // On the picture, a tap during a practice uses the thing and opens nothing. Ending early is one press.
   await page.click('.s-panel button:has-text("Three thanks")');await page.click('.s-panel .s-act:has-text("Begin")');await page.evaluate(()=>Sanctuary.room.view('above'));await page.waitForTimeout(400);const id=(await S()).things[1].id,[x,y]=await page.evaluate(id=>{const w=Sanctuary.room.where(id);return [w.x,w.y];},id);await page.mouse.click(x,y);assert.equal((await S()).things[1].on,true);assert(await page.isHidden('.s-card'));
   await page.click('[aria-label="End now"]');assert.equal((await S()).session,null);await page.click('.s-toast button:has-text("Keep this altar")');assert.equal((await S()).things.filter(o=>o.type==='taper').length,3);assert.deepEqual(errors,[]);await context.close();};
  await Promise.all([all(P.rituals.slice(0,half)),all(P.rituals.slice(half)),keep()]);
 },
 // The visitor's own practices: written, kept as a draft, saved, changed, copied and deleted.
 async own(){
  const {page,S,saved,panel,errors,context}=await visit({state:{flat:true}});await page.click('#s-enter-flat');await panel('practice');await page.click('.s-panel button:has-text("Make your own")');
  await page.locator('.s-panel input').first().fill('<b>Morning</b>');await page.click('button:has-text("Add a step")');assert.equal(await page.locator('.s-edit>li').count(),4);const last=page.locator('.s-edit>li').last();
  assert.deepEqual(await last.locator('select').nth(1).locator('option').evaluateAll(l=>l.map(o=>o.value)),['',...DOES],'every action can be chosen');await last.locator('select').nth(1).selectOption('ring');await last.locator('input').first().fill('Ring it');await last.locator('.s-tick input').check();
  await page.click('[aria-label="Move up, step 4"]');assert.equal((await S()).draft.steps[2].title,'Ring it');await page.click('[aria-label="Remove, step 1"]');await page.click('.s-toast button');assert.equal((await S()).draft.steps.length,4);
  await saved();await page.reload();await page.waitForSelector('#s-app:not([hidden])');await panel('practice');await page.click('button:has-text("Go on with your draft")');assert.equal(await page.locator('.s-panel input').first().inputValue(),'<b>Morning</b>','the draft is still there');
  await page.click('.s-panel .s-act:has-text("Save")');assert.equal(await page.textContent('.s-view'),'<b>Morning</b>');assert.equal(await page.textContent('.s-panel .s-kind'),'Your own creation');
  await page.click('.s-panel button:has-text("Duplicate")');assert.equal((await S()).rituals.length,2);await page.click('.s-panel button:has-text("Edit")');await page.locator('.s-panel input').first().fill('Dusk');await page.click('.s-panel .s-act:has-text("Save")');assert.deepEqual((await S()).rituals.map(r=>r.title),['<b>Morning</b>','Dusk']);
  await page.click('.s-panel .s-act:has-text("Begin")');for(let i=0;i<4;i++)await page.click('.s-next');await page.click('.s-now .s-act');assert.equal((await S()).session,null);
  await panel('practice');await page.click('.s-panel .s-things button:has-text("Dusk")');await page.click('.s-panel button:has-text("Delete")');assert.equal((await S()).rituals.length,1);
  // A changed copy of a documented practice says that it is the visitor's own.
  await page.click('.s-panel .s-things button:has-text("Buddhism")');await page.click('.s-panel .s-things button:has-text("Loving-kindness")');await page.click('button:has-text("Copy and change")');await page.click('.s-panel .s-act:has-text("Save")');assert.equal(await page.textContent('.s-panel .s-kind'),'Your own creation');assert.match(await page.textContent('.s-panel'),/Changed by you from “Loving-kindness”/);
  await page.click('.s-back');await page.click('button:has-text("Gratitude")');assert.equal((await S()).draft.steps.length,5);assert(!await page.evaluate(()=>document.querySelector('.s-panel b b')),'written words stay words');assert.deepEqual(errors,[]);await context.close();
 },
 // Two tabs, and a tab with older code: nothing that one of them saved is lost, and what was erased stays erased.
 async tabs(){
  let raw=null,full=false;globalThis.localStorage={getItem:()=>raw,setItem:(k,v)=>{if(full)throw new Error('full');raw=v;},removeItem:()=>{raw=null;}};
  const A=store,B=(await import('../assets/js/sanctuary/state.js?second')).store,on=()=>JSON.parse(raw),note=text=>({title:'',when:'',text}),said=()=>on().notes.map(n=>n.text).sort(),start=s=>{raw=JSON.stringify({...clean(null),things:[],...s});for(const x of [A,B]){x.newer=false;x.kept=true;x.load();}};
  // Neither tab has heard from the other when it saves.
  start({notes:[note('old'),note('both')]});A.data.notes.unshift(note('a'));A.data.notes=A.data.notes.filter(n=>n.text!=='old');B.data.notes.unshift(note('b'));B.data.notes.find(n=>n.text==='both').text='both, by b';A.save();B.save();assert.deepEqual(said(),['a','b','both, by b']);A.sync();assert.deepEqual(A.data.notes.map(n=>n.text).sort(),said());
  start({});A.data.things.push(clean({things:[{type:'pillar',x:0,z:0}]}).things[0]);B.data.things.push(clean({things:[{type:'bowl',x:0,z:0}]}).things[0]);B.data.cloth='blue';A.save();B.save();const [p,q]=on().things;assert.equal(on().things.length,2);assert.equal(on().cloth,'blue');assert(Math.hypot(p.x-q.x,p.z-q.z)>=TYPES.pillar.r+TYPES.bowl.r-.002,'and they do not stand in each other');
  // A setting belongs to the tab where it was chosen; the last choice is the one that is saved.
  start({});A.data.sound='rain';A.save();assert.deepEqual(B.sync(),[]);assert.equal(B.data.sound,'none');B.data.notes.push(note('b'));B.save();assert.equal(on().sound,'rain','a tab that did not touch the sound leaves it');
  // A practice numbered in one tab is not overwritten by a draft from the other.
  start({rituals:[{title:'one'},{title:'two'}],draft:{title:'two!',steps:[],edits:1}});A.data.rituals.shift();A.data.draft.edits=0;A.save();B.data.draft.title='two!!';B.save();assert.deepEqual([on().draft.title,on().draft.edits],['two!!',null]);assert.deepEqual(on().rituals.map(r=>r.title),['two']);
  // Older code keeps what it does not know, and stands back from a later version.
  start({journal:[{text:'later'}]});A.data.notes.push(note('a'));A.save();assert.deepEqual(on().journal,[{text:'later'}]);
  raw=JSON.stringify({...on(),v:3});const later=raw;A.data.notes.push(note('lost?'));assert.equal(A.save(),false);assert(A.newer&&!A.kept);assert.equal(raw,later,'nothing is written over it');
  // Things that version 1 would throw away make it stand back, wherever they are kept. Without them it can go on saving.
  const sign={type:'symbol',of:'om',x:0,z:0},v=()=>on().v;start({});A.data.notes.push(note('a'));A.save();assert.equal(v(),1);A.data.things.push(clean({things:[sign]}).things[0]);A.save();assert.equal(v(),2);B.data.notes.push(note('b'));B.save();assert.deepEqual([v(),on().things[0].of,B.data.things[0].of],[2,'om','om']);A.data.things=[];A.save();assert.equal(v(),1);
  start({saved:[{name:'x',things:[sign]}]});A.data.light=0;A.save();assert.equal(v(),2);assert.equal(clean({things:[],session:{ritual:{steps:[{part:'act'}]},before:{things:[sign]}}}).v,2);
  for(const n of [1,2])assert.equal(A.import(JSON.stringify({v:n,things:[sign]})).things[0].of,'om');assert.throws(()=>A.import(JSON.stringify({v:3,things:[]})));A.data.things=[];assert.equal(JSON.parse(A.export()).v,1);
  assert.equal(clean({things:[{type:'symbol',of:'swastika'},{type:'artifact',of:'<b>'}]}).things.map(o=>o.of).join(),'ankh,cone');
  // Erased is erased, also when the other tab saves afterwards. A full browser loses nothing that was already there.
  start({notes:[note('secret')],candles:[{kind:'own',name:'Ana',at:0}]});A.erase();B.data.light=1;B.save();assert(!/secret|Ana/.test(raw));
  start({notes:[note('kept')]});full=true;A.data.notes.push(note('new'));assert.equal(A.save(),false);full=false;B.data.notes.push(note('b'));B.save();assert.equal(A.save(),true);assert.deepEqual(said(),['b','kept','new']);
  start({notes:[note('kept')]});A.import(JSON.stringify({...clean(null),notes:[note('file')]}));B.data.light=0;B.save();assert.deepEqual(said(),['file'],'a file replaces everything');delete globalThis.localStorage;
  // The same in two real tabs, where each shows what the other did.
  const {page:a,context,errors,S,panel}=await visit({state:{flat:true,things:[]}});await a.click('#s-enter-flat');const b=await context.newPage();b.on('pageerror',e=>errors.push(e.message));await b.goto(base+'#inside');await b.waitForSelector('.s-add button');
  await a.click('.s-add button >> nth=0');await b.waitForSelector('.s-things>li');await b.click('.s-add button >> nth=4');await a.waitForFunction(()=>document.querySelectorAll('.s-things>li').length===2);assert.deepEqual((await S()).things.map(o=>o.type),['pillar','bowl']);
  // A practice under way: it goes on in its own tab while the other saves, and ends in both.
  await panel('practice');await a.click('.s-panel button:has-text("Sitting still")');await a.click('.s-panel .s-act:has-text("Begin")');await b.waitForSelector('.s-now.is-paused');await a.click('.s-next');await a.click('.s-next');await b.evaluate(()=>{Sanctuary.state.notes.push({title:'',when:'',text:'from b'});});await b.click('.s-mute');await a.waitForFunction(()=>Sanctuary.state.notes.length===1);
  assert.equal((await S()).session.paused,false);const left=(await S()).session.left;await a.waitForFunction(n=>Sanctuary.state.session.left<n,left);await b.waitForFunction(()=>Sanctuary.state.session.at===2);await b.click('.s-now button:has-text("End now")');await a.waitForFunction(()=>!Sanctuary.state.session&&!document.querySelector('.s-now'));assert.deepEqual((await S()).things.map(o=>o.type),['pillar','bowl'],'the own altar is back in both');
  assert.equal(await b.evaluate(()=>Sanctuary.sound().running),'off');
  // Cards that the other tab has put away or shuffled again, while one of them is being read here.
  await panel('cards');await a.waitForSelector('.s-peek');await a.check('[name=spread][value=three]',{force:true});await a.click('button:has-text("Shuffle the cards")');await a.click('.s-read .s-act');await a.click('.s-tc >> nth=2');await b.waitForSelector('.is-laid>.s-tc');await b.click('.s-read button:has-text("Put away without keeping")');await a.waitForFunction(()=>!Sanctuary.state.table&&document.querySelector('.s-table').hidden);
  // Erasing in one tab clears the other.
  await panel('keep');await a.click('button:has-text("Erase everything")');await a.click('button:has-text("Yes, erase everything")');await b.waitForFunction(()=>!Sanctuary.state.notes.length);await b.click('.s-mute');await b.waitForTimeout(400);assert(!/from b/.test(await b.evaluate(()=>localStorage.getItem('oa-sanctuary'))));
  // A later version saved from another tab.
  await b.evaluate(()=>{const s=JSON.parse(localStorage.getItem('oa-sanctuary'));localStorage.setItem('oa-sanctuary',JSON.stringify({...s,v:3}));});await a.waitForSelector('.s-toast:has-text("Reload this page")');await panel('keep');assert.match(await a.textContent('.s-panel .s-warn'),/Reload this page/);
  assert.deepEqual(errors,[]);await context.close();
 },
 // The cards: chance is fair, no card comes twice, the order stays as it was shuffled, and readings and spreads are kept, opened and thrown away.
 async tarot(){
  const T=JSON.parse(readFileSync(new URL('../data/sanctuary-tarot.json',import.meta.url)));assert.equal(new Set(CARDS).size,78);assert.deepEqual(T.cards.map(c=>c.id),CARDS);
  const N=15600,first={},place=Array(78).fill(0),pair=[0,0];let up=0;
  for(let i=0;i<N;i++){const d=shuffle(true);assert(whole(d),'78 different cards');const a=d[0].slice(0,3);first[a]=(first[a]||0)+1;place[d.findIndex(c=>c.startsWith('m13'))]++;pair[+(d.findIndex(c=>c.startsWith('m00'))<d.findIndex(c=>c.startsWith('m01')))]++;up+=d.filter(c=>!c.endsWith('r')).length;}
  // Chi-squared with 77 degrees of freedom passes 150 less than once in a million fair runs.
  const chi=l=>l.reduce((s,n)=>s+(n-N/78)**2/(N/78),0);assert(chi(CARDS.map(c=>first[c]||0))<150,'every card comes first equally often');assert(chi(place)<150,'one card lands everywhere equally often');assert(Math.abs(pair[0]/N-.5)<.025);assert(Math.abs(up/(N*78)-.5)<.005,'half of the cards are upright');
  assert(shuffle(false).every(c=>!c.endsWith('r')),'reversed cards can be turned off');const queue=[2**32-1,2**32-1,5];assert.equal(below(78,{getRandomValues:b=>{b[0]=queue.shift();}}),5,'uneven values at the top are thrown away');
  // A file cannot bring in a doubled card, a broken pack or a reading that does not fit its spread.
  const sp={places:[{name:'a'},{name:'b'}]},odd=clean({readings:[{spread:sp,cards:[{c:'m01'},{c:'m01r'}]},{spread:sp,cards:[{c:'m01'}]},{spread:sp,cards:[{c:'m99'},{c:'<b>'}]},{spread:sp,cards:[{c:'m01',up:1},{c:'c02r',up:true,own:7}]}],spreads:[{places:[]},{places:Array(40).fill({name:'x'})}],table:{spread:sp,cards:[],stage:'pick',order:Array(78).fill('m01')},tarot:{deck:'x',spread:'../'}});
  assert.equal(odd.readings.length,1);assert.deepEqual(odd.readings[0].cards,[{c:'m01',up:false,own:''},{c:'c02r',up:true,own:''}]);assert.equal(odd.spreads.length,1);assert.equal(odd.spreads[0].places.length,12);assert.equal(odd.table,null);assert.deepEqual([odd.tarot.deck,odd.tarot.spread,odd.tarot.reversed],['smith','one',true]);
  const open=async(state,more)=>{const v=await visit({state:{flat:true,...state},...more});await v.page.click('#s-enter-flat');return v;},cards=async v=>{await v.panel('cards');await v.page.waitForSelector('.s-peek');};
  await Promise.all([(async()=>{ // Every spread, dealt from the top, in both decks
   const v=await open({tarot:{reversed:false}}),{page,S,errors,away}=v;
   for(const [i,s] of T.spreads.entries()){await cards(v);await page.check(`[name=spread][value=${s.id}]`,{force:true});await page.check(`[name=deck][value=${i%2?'line':'smith'}]`,{force:true});await page.click('button:has-text("Shuffle the cards")');const order=(await S()).table.order;assert(whole(order));assert(!order.some(c=>c.endsWith('r')));
    await page.click('.s-read .s-act');let t=(await S()).table;assert.deepEqual(t.cards.map(c=>c.c),order.slice(0,s.places.length),'the cards come off the top');assert(!t.order,'the rest of the pack is gone');assert.equal(await page.locator('.is-laid>.s-tc').count(),s.places.length);assert.equal(await page.locator('.s-fc>*').count(),0,'a face down card is not in the page');assert.match(await page.getAttribute('.s-tc >> nth=0','aria-label'),/face down/);
    const off=await page.evaluate(()=>[...document.querySelectorAll('.is-laid>.s-tc')].map(e=>e.getBoundingClientRect()).filter(r=>r.left<0||r.top<55||r.right>document.querySelector('.s-read').getBoundingClientRect().left+1||r.bottom>innerHeight).length);assert.equal(off,0,`${s.id} fits on the table`);
    if(s.places.length>1)await page.click('button:has-text("Turn them all over")');else await page.click('.s-tc');assert((await S()).table.cards.every(c=>c.up));const id=t.cards[0].c;if(s.places.length>1)await page.click('.s-read .s-thing-name >> nth=0');const c=T.cards.find(c=>c.id===id);assert.equal(await page.textContent('.s-shown h2'),c.name);const said=await page.textContent('.s-read');assert(said.includes(c.think[0])&&said.includes(c.ask)&&said.includes(c.waite[0]));assert(await page.locator(i%2?'.s-pic svg':'.s-pic img').count());
    if(s.places.length>1)await page.click('.s-back');await page.click('.s-read button:has-text("without keeping")');assert.equal((await S()).table,null);assert.equal((await S()).readings.length,0);}
   await page.click('.s-toast button');assert.equal((await S()).table.cards.length,10,'they can be brought back');assert.deepEqual(errors,[]);assert.deepEqual(away,[]);await v.context.close();})(),
  (async()=>{ // Choosing by hand, with a mouse and with keys; over a reload; words; keeping, opening again, deleting
   const v=await open({}),{page,S,saved,errors}=v;await cards(v);await page.fill('.s-panel textarea','<b>What now?</b>');await page.check('[name=spread][value=three]',{force:true});await page.click('button:has-text("Shuffle the cards")');const order=(await S()).table.order;await page.click('button:has-text("Choose the cards yourself")');assert.equal(await page.locator('.is-pick>.s-tc').count(),78);assert.equal(await page.locator('.is-pick>.s-tc[tabindex="0"]').count(),1,'one stop for the Tab key');
   await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowRight');await page.keyboard.press('Enter');assert.equal((await S()).table.cards[0].c,order[2],'the card chosen is the card that lay there');await saved();await page.reload();await page.waitForSelector('.is-pick>.s-tc');assert.deepEqual((await S()).table.order,order,'a reload does not shuffle again');assert.equal((await S()).table.cards.length,1);
   await page.locator('.is-pick>.s-tc').nth(40).click({position:{x:6,y:20}});await page.locator('.is-pick>.s-tc').nth(77).click();let t=(await S()).table;assert.deepEqual(t.cards.map(c=>c.c),[order[2],order[40],order[77]]);assert.equal(t.stage,'laid');
   await page.click('.s-tc >> nth=1');await page.fill('.s-read textarea','<img src=x> mine');await page.click('.s-read button:has-text("Turn the next card")');assert.equal((await S()).table.cards[2].up,true);await page.keyboard.press('Escape');assert.equal(await page.locator('.s-read .s-thing-name').count(),3);await page.click('.s-read .s-thing-name >> nth=0');await page.click('.s-back');await page.fill('.s-read textarea','To remember');await page.click('button:has-text("Keep this reading")');
   const kept=(await saved()).readings;assert.equal(kept.length,1);assert.deepEqual([kept[0].question,kept[0].text,kept[0].cards[1].own,kept[0].cards.map(c=>c.c)],['<b>What now?</b>','To remember','<img src=x> mine',[order[2],order[40],order[77]]]);
   await page.click('button:has-text("Your readings")');assert.equal(await page.textContent('.s-notes b'),'<b>What now?</b>');await page.click('button:has-text("Lay it out again")');assert.equal((await S()).readings.length,0);await page.reload();await page.waitForSelector('.is-laid>.s-tc');await page.click('button:has-text("Keep this reading")');assert.equal((await S()).readings.length,1,'opened, reloaded and put back');
   await page.click('button:has-text("Your readings")');await page.click('.s-notes button:has-text("Delete")');assert.equal((await S()).readings.length,0);await page.click('.s-toast button');assert.equal((await S()).readings.length,1);assert(!await page.locator('img[src=x]').count());assert.deepEqual(errors,[]);await v.context.close();})(),
  (async()=>{ // The visitor's own spread, all 78 cards, and cards that do not arrive
   const v=await open({tarot:{deck:'line'}}),{page,S,errors}=v;await cards(v);await page.click('button:has-text("Make your own spread")');await page.fill('.s-panel>.s-field input','Mine');await page.fill('.s-edit input >> nth=0','Root');await page.click('button:has-text("Add a place")');await page.fill('.s-edit input >> nth=3','Leaf');await page.click('[aria-label="Move up, place 4"]');await page.click('[aria-label="Remove, place 4"]');await page.click('.s-panel .s-act:has-text("Done")');
   await page.click('button:has-text("Shuffle the cards")');await page.click('.s-read .s-act');assert.deepEqual(await page.locator('.s-read .s-thing-name b').allTextContents(),['1. Root','2. Place 2','3. Leaf']);await page.click('button:has-text("Put the cards away")');
   await page.click('button:has-text("Look through all 78")');assert.equal(await page.locator('.s-grid button').count(),78);assert.equal(new Set(await page.locator('.s-grid button').evaluateAll(l=>l.map(e=>e.getAttribute('aria-label')))).size,78);await page.click('.s-grid button >> nth=0');for(let i=1;i<78;i++)await page.click('[aria-label="Next card"]');assert.equal(await page.textContent('.s-panel .s-view'),'King of Pentacles');assert(await page.isDisabled('[aria-label="Next card"]'));
   await page.click('.s-back');await page.click('.s-back');await page.click('button:has-text("Where tarot comes from")');assert(await page.locator('#s-learn ol a').count()>=5);assert.deepEqual(errors,[]);assert.equal((await S()).spreads.length,1);await v.context.close();
   const w=await visit({state:{flat:true}});let cut=true;await w.page.route('**/sanctuary-tarot.json*',r=>cut?r.abort():r.continue());await w.page.route('**/tarot/*.webp',r=>r.abort());await w.page.click('#s-enter-flat');await w.panel('cards');await w.page.waitForSelector('.s-panel .s-warn');cut=false;await w.page.click('.s-panel .s-act');await w.page.waitForSelector('.s-peek');await w.page.click('button:has-text("Shuffle the cards")');await w.page.click('.s-read .s-act');await w.page.click('.s-tc');await w.page.waitForSelector('.s-pic svg');await w.context.close();})(),
  (async()=>{ // In the 3D room, moving, in Spanish: the room rests under the table and comes back after it
   const v=await visit({state:{motion:'moving'},init:()=>localStorage.setItem('oa-research-language','"es"')}),{page,errors}=v;await v.enter();await cards(v);assert.equal(await page.evaluate(()=>Sanctuary.room.running),true);await page.click('button:has-text("Barajar las cartas")');assert.equal(await page.evaluate(()=>Sanctuary.room.running),false);await page.click('.s-read .s-act');await page.click('.s-tc');await page.waitForFunction(()=>getComputedStyle(document.querySelector('.is-up .s-in')).transform.startsWith('matrix3d(-1'));assert(T.cards.some(c=>c.es&&true)&&T.cards.map(c=>c.es).includes(await page.textContent('.s-shown h2')));
   assert.doesNotMatch(await page.evaluate(()=>[...document.querySelectorAll('.s-read button,.s-read label')].map(e=>e.childNodes[0].textContent).join()),/\b(the|card|reading|this)\b/i);await page.click('button:has-text("Recoger sin guardar")');assert.equal(await page.evaluate(()=>Sanctuary.room.running),true);assert(await page.isVisible('.s-bar'));assert.deepEqual(errors,[]);await v.context.close();})()]);
 },
 async doors(){
  const jobs=[];
  jobs.push((async()=>{ // Keep, open, export, import, erase
   const {page,errors,S,saved,panel,context}=await visit({state:{flat:true,things:[{type:'name',text:'Rosa'}]}});assert(!(await page.innerText('body')).includes('Rosa'));await page.click('#s-enter-flat');await panel('keep');
   await page.fill('[name=name]','<b>Mine</b>');await page.click('.s-save .s-act');assert.equal(await page.textContent('.s-saved b'),'<b>Mine</b>');
   const [d]=await Promise.all([page.waitForEvent('download'),page.click('button:has-text("Save a copy")')]);const dir=mkdtempSync(join(tmpdir(),'oa-')),file=join(dir,'mine.json');await d.saveAs(file);assert.equal(JSON.parse(readFileSync(file)).things[0].text,'Rosa');
   await panel('altar');await page.click('button:has-text("Clear the altar")');assert.equal((await S()).things.length,0);await panel('keep');await page.click('.s-saved button:has-text("Open")');assert.equal((await S()).things[0].text,'Rosa');
   await page.click('.s-saved button:has-text("Delete")');assert.equal((await S()).saved.length,0);
   writeFileSync(join(dir,'bad.json'),'{"v":1');await page.setInputFiles('.s-file input',join(dir,'bad.json'));await page.click('.s-ask .s-act');await page.waitForSelector('.s-toast:has-text("not a Sanctuary file")');assert.equal((await S()).things[0].text,'Rosa');
   await page.setInputFiles('.s-file input',file);await page.click('.s-ask .s-act');assert.equal((await S()).saved.length,1,'the file brings everything back');
   await page.click('button:has-text("Erase everything")');await page.click('.s-ask button:has-text("Keep it")');assert.equal((await S()).saved.length,1);await page.click('button:has-text("Erase everything")');await page.click('.s-ask .s-act');await page.waitForTimeout(400);assert(!/Rosa/.test(await page.evaluate(()=>localStorage.getItem('oa-sanctuary')||'')),'erased for good');
   assert.deepEqual(errors.filter(e=>!/WebGL/.test(e)),[]);await context.close();})());
  jobs.push((async()=>{ // No 3D on this device
   const {page,S,context}=await visit({state:{},init:()=>{HTMLCanvasElement.prototype.getContext=new Proxy(HTMLCanvasElement.prototype.getContext,{apply:(f,t,a)=>/webgl/.test(a[0])?null:Reflect.apply(f,t,a)});}});
   await page.click('#s-enter');await page.waitForSelector('.s-warn:has-text("could not open")');await page.click('.s-thing-name >> nth=0');await page.click('.s-things .is-on .s-act');assert.equal((await S()).things[0].on,false);await context.close();})());
  jobs.push((async()=>{ // The back button, Escape, hidden controls, focus and Spanish
   const {page,errors,enter,panel,context}=await visit({state:{},init:()=>localStorage.setItem('oa-research-language','"es"')});assert.equal(await page.textContent('h1'),'El Santuario');await enter();assert.equal(await page.textContent('.s-leave'),'Salir');
   assert(await page.evaluate(()=>[...document.querySelectorAll('[data-out]')].every(e=>e.inert)),'the page behind cannot be reached');await panel('place');assert.match(await page.textContent('.s-panel'),/Bajo las estrellas/);await page.keyboard.press('Escape');assert(await page.isHidden('.s-panel'));
   await page.click('.s-hide');assert(await page.isHidden('.s-bar'));assert(await page.isVisible('.s-leave'),'the way out always shows');await page.keyboard.press('Escape');assert(await page.isVisible('.s-bar'));await page.goBack();await page.waitForSelector('#s-app',{state:'hidden'});assert.equal(await page.evaluate(()=>document.activeElement.id),'s-enter');assert.deepEqual(errors,[]);await context.close();})());
  jobs.push((async()=>{ // Someone else at the same computer does not see a name before they enter
   const {page,context}=await visit({state:{motion:'moving',things:[{type:'name',text:'Rosa'}]}});await page.waitForSelector('#s-stage.is-live');assert(await page.evaluate(()=>[...Sanctuary.room.items.values()].every(g=>g.userData.o.type!=='name')));await context.close();})());
  await Promise.all(jobs);
 },
 // The Eternal Flame: only the dead, nothing counted, nothing sent, and candles that stay where they were put.
 async flame(){
  const D=JSON.parse(readFileSync(new URL('../assets/sanctuary/flame.json',import.meta.url))),day=(on,from)=>{const d=dayOf(on,new Date(from+'T23:30'));return [d.getFullYear(),d.getMonth()+1,d.getDate()].join('-');};
  assert.deepEqual([day('12-29','2026-12-29'),day('12-29','2026-12-30'),day('11-sat4','2026-01-01'),day('11-sat4','2026-11-28'),day('11-sat4','2026-11-29')],['2026-12-29','2027-12-29','2026-11-28','2026-11-28','2027-11-27']);
  for(const d of D.days){assert(!isNaN(dayOf(d.on)),d.name);assert(/^https:\/\//.test(d.source[2])&&d.text&&d.es,d.name);if(d.event)assert(D.events.some(e=>e.id===d.event),d.event);}
  const wall=readFileSync(new URL('../remembrance.html',import.meta.url),'utf8'),names=D.people.map(p=>p.name);assert.equal(new Set(D.people.map(p=>p.id)).size,names.length);for(const p of D.people){assert(p.story.length&&p.line&&/\d/.test(p.years),p.name);assert(wall.includes(p.name.replace(/&/g,'&amp;').replace(/'/g,'&#x27;'))||wall.includes(p.name),`${p.name} is on the Remembrance Wall`);}
  const odd=clean({candles:[{kind:'person',of:'../x'},{kind:'living',of:'a'},{kind:'own',name:'A\u0000'.repeat(300),text:'t'.repeat(9999),at:3},{kind:'lost',at:3},null,...Array(400).fill({kind:'lost'})]}).candles;assert(odd.length<=200&&odd[0].kind==='own'&&odd[0].name.length<=120&&odd[0].text.length<=600&&!/\u0000/.test(odd[0].name));assert.equal(new Set(odd.map(c=>c.at)).size,odd.length,'no two candles stand in one place');
  const lightOne=async(page,kind,pick)=>{await page.click('[data-panel=remember]');if(await page.locator('.s-back').count())await page.click('.s-back');if(!pick)return page.click(`.s-else button >> nth=${kind==='lost'?0:1}`);await page.check(`[name=for][value=${kind}]`,{force:true});await page.click(`.s-panel .s-thing-name:has-text("${pick}")`);};
  await Promise.all([async()=>{
   const {page,errors,away,S,saved,context}=await visit();await page.click('#s-enter-flame');await page.waitForSelector('#s-stage.is-live:not(.is-changing)');assert(page.url().endsWith('#flame'));
   assert.equal(await page.evaluate(()=>Sanctuary.sound().running),'off','silent until asked');
   assert.equal(await page.evaluate(async()=>new Set((await import('./assets/js/sanctuary/hall.js')).SLOTS.map(s=>`${s.r} ${s.a}`)).size),200,'a place of its own for every candle');
   await page.click('[data-panel=remember]');await page.fill('.s-panel [inputmode=search]','anne fr');assert.deepEqual(await page.locator('.s-found b').allTextContents(),['Anne Frank']);await page.click('.s-found button');
   assert.equal(await page.getAttribute('.s-panel a[href^="people/"]','href'),'people/anne-frank.html');await page.fill('.s-panel textarea','<img src=x onerror=alert(1)> She wrote.');await page.click('.s-light');
   assert.equal(await page.textContent('.s-card h2'),'Anne Frank');let c=(await S()).candles;assert.deepEqual([c.length,c[0].kind,c[0].of],[1,'person','anne-frank']);
   await page.waitForFunction(id=>{const w=Sanctuary.room.whereLight(id),b=document.querySelector('.s-card').getBoundingClientRect();return w.x>b.right&&w.x<innerWidth&&w.y>60&&w.y<innerHeight-90;},c[0].id);  // The new candle comes into sight, clear of its card, when the next picture is drawn
   await page.click('.s-card button:has-text("Put out")');assert.equal((await S()).candles.length,0);await page.click('.s-toast button');assert.equal((await S()).candles[0].text,'<img src=x onerror=alert(1)> She wrote.','Undo lights it again');
   await lightOne(page,'event','Wounded Knee');assert.match(await page.getAttribute('.s-panel a[href^="events/"]','href'),/^events\/.+\.html$/);await page.click('.s-light');
   await lightOne(page,'people',D.peoples[0].name);await page.click('.s-light');await lightOne(page,'lost');await page.click('.s-light');await lightOne(page,'own');await page.fill('.s-panel input[type=text]','My grandmother');await page.click('.s-light');
   assert.deepEqual((await S()).candles.map(c=>c.kind),['person','event','people','lost','own']);await page.click('[data-panel=candles]');assert.equal(await page.locator('.s-panel .s-things>li').count(),5);assert.doesNotMatch(await page.textContent('.s-panel'),/\b5\b(?! *min)(?!,)/,'candles are not counted');
   // A lamp on the wall opens the story of the person it stands for.
   await page.click('.s-panel [aria-label=Close]');await page.waitForTimeout(500);const lamp=await page.evaluate(()=>{for(const id of Sanctuary.room.at.hall.all().map(c=>c.id).filter(i=>i.startsWith('person:'))){const w=Sanctuary.room.whereLight(id);if(w.x>300&&w.x<900&&w.y>70&&w.y<300&&document.elementFromPoint(w.x,w.y)?.id==='s-canvas'&&Sanctuary.room.pickLight(w.x,w.y)===id)return [w.x,w.y,id.slice(7)];}});
   assert(lamp,'a lamp is in reach');await page.mouse.click(lamp[0],lamp[1]);assert.equal(await page.textContent('.s-view'),D.people.find(p=>p.id===lamp[2]).name);
   // Silence hides everything else, calls names from the Wall, and stops at once.
   await page.click('[data-panel=silence]');await page.click('.s-panel .s-act');assert([...names,...D.peoples.map(p=>p.name)].includes(await page.textContent('.s-called b')));assert(await page.isHidden('.s-bar.is-hall'));await page.click('.s-hush button');assert.equal(await page.locator('.s-hush').count(),0);assert(await page.isVisible('.s-bar.is-hall'));
   await page.click('[data-panel=silence]');await page.click('.s-panel .s-act');await page.keyboard.press('Escape');assert.equal(await page.locator('.s-hush').count(),0,'Escape ends the silence');assert(await page.isVisible('.s-bar.is-hall'),'and stays in the hall');
   // Back to the altar and away: the candles are still there.
   await page.click('.s-way');await page.waitForSelector('#s-stage.is-live:not(.is-changing)');assert(await page.isVisible('[data-panel=altar]'));assert(page.url().endsWith('#inside'));const kept=(await saved()).candles;await page.goto(base+'#flame');await page.reload();await page.waitForSelector('#s-stage.is-live:not(.is-changing)');const plain=l=>l.map(({id,...c})=>c);assert.deepEqual(plain((await S()).candles),plain(kept));
   assert(!await page.evaluate(()=>document.querySelector('img[src=x]')));assert.deepEqual(errors,[]);assert.deepEqual(away,[],'nothing is sent anywhere');await context.close();
  },async()=>{  // Without 3D, in Spanish, straight to one person, and by the days.
   const {page,errors,context,S}=await visit({state:{flat:true},init:()=>localStorage.setItem('oa-research-language','"es"')});await page.goto(base+'#flame=person:anne-frank');await page.reload();await page.waitForSelector('.s-view');assert.equal(await page.textContent('.s-view'),'Anne Frank');assert.match(await page.textContent('.s-light'),/Encender una vela/);await page.click('.s-light');assert.equal((await S()).candles.length,1);assert.equal(await page.locator('.s-panel .s-things .is-on textarea').count(),1);
   await page.click('[data-panel=days]');assert.equal(await page.locator('.s-days>li').count(),D.days.length);await page.click('.s-days li >> nth=0 >> button');assert.match(await page.textContent('.s-back'),/Todos|Todas/);
   await page.click('[data-panel=silence]');await page.click('.s-panel .s-act');assert(await page.isVisible('.s-hush .s-called'));await page.click('.s-hush button');assert.deepEqual(errors,[]);await context.close();
  },async()=>{  // The names do not load: it says so, and a second try works. The clock runs out by itself.
   const {page,context,S}=await visit({state:{flat:true,candles:[{kind:'lost',at:0}]}});let down=true;await page.route('**/flame.json*',r=>down?r.abort():r.continue());await page.click('#s-enter-flat');await page.click('.s-way');await page.click('[data-panel=remember]');await page.waitForSelector('.s-warn');down=false;await page.click('.s-panel button:has-text("Try again")');await page.waitForSelector('.s-found');
   await page.evaluate(()=>{const real=performance.now.bind(performance),at=real();performance.now=()=>at+(real()-at)*60;});await page.click('[data-panel=silence]');await page.click('.s-panel .s-act');await page.waitForSelector('.s-hush .s-act');assert.equal(await page.textContent('.s-hush h2'),'The time is up');await page.click('.s-hush .s-act');
   // Erasing takes the candles too.
   assert.equal((await S()).candles.length,1);await page.click('.s-way');await page.click('[data-panel=keep]');await page.click('button:has-text("Erase everything")');await page.click('.s-ask .s-act');assert.equal((await S()).candles.length,0);await context.close();
  }].map(f=>f()));
 },
 async layout(){
  await Promise.all([[1440,900],[1024,768],[820,1180],[390,844],[320,600],[844,390]].map(async size=>{
   const {page,errors,panel,context}=await visit({size,state:{flat:true}}),at=size.join('x');
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`no sideways scrolling at ${at}`);
   assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('main h1,main h2,main h3,main p')].filter(e=>e.offsetWidth>1&&e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline').map(e=>e.textContent.slice(0,40))),[],`no text is cut at ${at}`);
   await page.click('#s-enter-flat');
   for(const mode of ['is-flat','']){await page.evaluate(m=>{document.querySelector('#s-app').classList.toggle('is-flat',!!m);},mode);
    for(const n of ['place','altar','keep','light','cards','practice','remember','candles','silence','days']){if(n==='remember'&&await page.isHidden('.s-bar.is-hall'))await page.click('.s-way');await panel(n);if(n==='remember')await page.waitForSelector('.s-found');if(n==='cards')await page.waitForSelector('.s-peek');const bad=await page.evaluate(()=>{const q=s=>document.querySelector('#s-app '+s),r=e=>e.getBoundingClientRect(),out=[],p=q('.s-panel'),hit=(a,b)=>{a=r(a);b=r(b);return a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1;};
      if(p.scrollWidth>p.clientWidth+1)out.push('panel scrolls sideways');for(const s of ['.s-leave','.s-bar']){const b=r(q(s));if(b.left<0||b.right>innerWidth||b.top<0||b.bottom>innerHeight)out.push(s+' is off the screen');}if(hit(q('.s-leave'),p)||hit(q('.s-top>div'),p))out.push('the panel covers the top buttons');
      p.scrollTop=1e6;const last=[...p.querySelectorAll('button,input,p')].filter(e=>e.offsetHeight).at(-1),bar=q('.s-bar');if(last&&hit(last,bar))out.push('the bar covers the end of the panel');for(const e of p.querySelectorAll('button')){const b=r(e);if(b.height<43.5||b.width<30)out.push('small button: '+e.textContent);}return out;});assert.deepEqual(bad,[],`${n} at ${at} ${mode}`);}await page.click('.s-way');}
   // Which symbol it is can be chosen at every size.
   await panel('altar');await page.click('.s-add button:has-text("Religious symbol")');await page.locator('.s-things .is-on select').selectOption('torii');const pick=await page.evaluate(()=>{const p=document.querySelector('.s-panel'),b=document.querySelector('.s-things .is-on select').getBoundingClientRect(),i=document.querySelector('.s-sign').getBoundingClientRect();return b.height>=44&&b.width>=120&&b.right<=innerWidth&&i.width>=40&&p.scrollWidth<=p.clientWidth+1;});assert(pick,`the choice of symbol at ${at}`);
   // The table: nothing leaves the screen, and every button can be pressed.
   await panel('cards');await page.check('[name=spread][value=celtic]',{force:true});await page.click('button:has-text("Shuffle the cards")');
   for(const stage of ['pile','pick','laid','one']){if(stage==='pick')await page.click('button:has-text("Choose the cards yourself")');if(stage==='laid')await page.click('button:has-text("Deal them for me")');if(stage==='one')await page.click('.s-tc >> nth=9');
    const bad=await page.evaluate(()=>{const r=e=>e.getBoundingClientRect(),q=s=>document.querySelector('#s-app '+s),out=[],side=r(q('.s-read')),leave=r(q('.s-leave'));if(q('.s-read').scrollWidth>q('.s-read').clientWidth+1)out.push('the words scroll sideways');for(const e of document.querySelectorAll('.s-tc')){const b=r(e);if(b.left<-1||b.right>innerWidth+1||b.top<leave.bottom-1||b.bottom>innerHeight||(b.right>side.left+1&&b.bottom>side.top+1))out.push('a card leaves the table');if(e.tagName==='BUTTON'&&b.width<24)out.push('a card is too small to press');}for(const e of document.querySelectorAll('.s-read button')){const b=r(e);if(b.height<43.5||b.width<30)out.push('small button: '+e.textContent);}return [...new Set(out)];});assert.deepEqual(bad,[],`the table, ${stage}, at ${at}`);}
   await page.click('.s-back');await page.click('button:has-text("without keeping")');
   // The guide stays on the screen, with its buttons in reach, however long the step is.
   await panel('practice');await page.click('.s-panel button:has-text("Hinduism")');await page.click('.s-panel button:has-text("Offerings at")');await page.click('.s-panel .s-act:has-text("Begin")');for(let i=0;i<4;i++)await page.click('.s-next');
   const off=await page.evaluate(()=>{const g=document.querySelector('.s-now'),b=g.getBoundingClientRect(),l=document.querySelector('.s-leave').getBoundingClientRect(),out=[];if(b.left<0||b.right>innerWidth||b.bottom>innerHeight+1||g.scrollWidth>g.clientWidth+1)out.push('the guide leaves the screen');if(b.top<l.bottom&&b.left<l.right)out.push('the guide covers Leave');for(const e of g.querySelectorAll('button')){const r=e.getBoundingClientRect();if(r.height<43.5||r.width<30)out.push('small button: '+e.textContent);}return out;});assert.deepEqual(off,[],`the guide at ${at}`);
   assert.deepEqual(errors,[]);await context.close();}));
 }
};
try{
 // The page itself: no unknown words, every statement has a source, and the whole history can be read without 3D or scripts.
 const data=DATA;for(const l of data.learn)assert(text.includes(`id="about-${l.id}"`),l.id);assert.deepEqual(Object.keys(data.things),Object.keys(TYPES));assert.deepEqual(Object.keys(data.places),PLACES);for(const k in data.which)assert.deepEqual(Object.keys(data.which[k]),TYPES[k].of);assert.deepEqual(Object.keys(SIGN),TYPES.symbol.of);
 for(const n of want.length?want:Object.keys(PARTS)){const t=Date.now();await PARTS[n]();console.log(`${n} passed (${((Date.now()-t)/1000).toFixed(0)} s)`);}
}finally{await browser.close();}
