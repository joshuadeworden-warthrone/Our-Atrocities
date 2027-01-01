// Preservation Missions (scripts/build_missions.py, assets/js/missions.js) and the science projects on observatory.html.
// Run: python3 -m http.server 8765 (repo root), then node scripts/test_missions.mjs [part of a name]. OA_SHOTS=folder saves pictures.
import assert from 'node:assert/strict';
import {mkdirSync,readFileSync} from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.OA_BASE||'http://127.0.0.1:8765/',shots=process.env.OA_SHOTS,want=process.argv[2]||'';if(shots)mkdirSync(shots,{recursive:true});
const D=JSON.parse(readFileSync(new URL('../data/missions.json',import.meta.url),'utf8')),LETTER=JSON.parse(readFileSync(new URL('../data/documents/annie-davis-letter.json',import.meta.url),'utf8')).pages[0].lines.map(l=>l.t);
const PHONE={viewport:{width:390,height:844},isMobile:true,hasTouch:true},ES={'oa-research-language':'es'};
const browser=await chromium.launch({args:['--no-sandbox']});
const run=async(name,opts,seed,fn)=>{
 if(!name.includes(want))return;const c=await browser.newContext({viewport:{width:1440,height:1000},...opts});c.setDefaultTimeout(15000);
 await c.addInitScript(s=>{if(location.protocol!=='about:'&&!localStorage['oa-seeded']){localStorage['oa-seeded']=1;for(const k in s)localStorage[k]=JSON.stringify(s[k]);}},seed);
 const p=await c.newPage(),errors=[],out=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(!r.url().startsWith(base)&&/^http/.test(r.url())||r.method()!=='GET')out.push(r.url());});
 try{await fn(p);assert.deepEqual(errors,[]);assert.deepEqual(out,[],'nothing is sent');console.log('Passed '+name);}catch(e){e.message=name+': '+e.message;throw e;}finally{await c.close();}
};
const wide=p=>p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),shot=async(p,n)=>{if(shots)await p.screenshot({path:`${shots}/${n}.png`,fullPage:true});};
const go=(p,id)=>p.goto(base+`missions/${id}.html`),done=p=>p.evaluate(()=>Object.keys(OALearned.all().done));
const save=async p=>{const [d]=await Promise.all([p.waitForEvent('download'),p.click('#ms-save')]);return [d.suggestedFilename(),readFileSync(await d.path(),'utf8')];};
const jobs=[
 ...[['computer, in English',{},{}],['phone, in Spanish',PHONE,ES]].map(([n,o,seed])=>['practice and real projects never look alike, on a '+n,o,seed,async p=>{
  const es=seed===ES;await p.goto(base+'missions.html');assert.equal(await p.locator('.ms-card').count(),D.practice.length);assert.equal(await p.locator('.ms-real').count(),D.history.length);
  for(const t of await p.locator('.ms-card').allInnerTexts())assert.match(t,es?/PRÁCTICA/i:/PRACTICE/i);for(const t of await p.locator('.ms-real').allInnerTexts()){assert.match(t,es?/Proyecto real, dirigido por otros/:/Real project, run by others/);assert.match(t,es?/Comprobado el \d+ de \w+ de 202\d/:/Checked on \w+ \d+, 202\d/);}
  assert.equal(await p.locator('.ms-real .ms-stamp,.ms-card .ms-kind').count(),0);assert(await wide(p)<=0);await shot(p,'missions-'+(es?'phone':'computer'));
  for(const m of D.practice){await go(p,m.id);assert.match(await p.innerText('.ms-top'),es?/Nada de lo que escribas aquí se añade a ningún archivo/:/Nothing you write here is added to any archive/);assert.equal(await p.locator('.ms-facts dt').count(),7);assert.equal(await p.isVisible('#ours'),false);assert(await wide(p)<=0,m.id);const t=await p.innerText('main');assert(t.includes(es?m.goal.es:m.goal.en));assert(!t.includes(es?m.goal.en:m.goal.es));}
 }]),
 ['a letter is copied, compared, kept and saved as practice',{},{},async p=>{
  await go(p,'copy-a-letter');await p.click('[type=submit]');assert.match(await p.textContent('#ms-say'),/Write something first/);assert.deepEqual(await done(p),[]);
  await p.fill('textarea',LETTER.join('\n'));await p.check('[name=check-0]');await p.click('[type=submit]');assert.match(await p.textContent('#ms-told'),/every word the same way/);assert.equal(await p.locator('#ours mark').count(),0);assert.equal(await p.locator('.ms-slips li:visible').count(),0);assert.deepEqual(await done(p),['mission:copy-a-letter']);
  await p.fill('textarea',LETTER.join('\n').replace('wont',"won’t").replace('oblidge','oblige').replace('eastern','[illegible]')+'\n<img src=x onerror=window.bad=1>');await p.click('[type=submit]');assert.deepEqual(await p.locator('#ours mark').allTextContents(),['eastern','oblidge.']);assert.equal(await p.locator('.ms-slips li:visible').count(),2);assert.match(await p.textContent('#ms-told'),/You marked 1 word as illegible/);assert.doesNotMatch(await p.innerText('#ours'),/%|score|\d+ of \d+/i);assert.equal(await p.evaluate(()=>window.bad),undefined);await shot(p,'mission-letter');
  const [name,text]=await save(p);assert.equal(name,'practice-copy-a-letter.txt');assert.match(text,/^PRACTICE\. This is an exercise, not a contribution to any archive\./);assert.match(text,/\[x\] I kept her spelling[\s\S]*\[ \] I marked[\s\S]*4662543/);assert(text.includes('[illegible] shore'));
  await p.reload();assert(await p.isVisible('#ours'));assert.match(await p.inputValue('textarea'),/oblige\./);assert(await p.isChecked('[name=check-0]'));
  await p.click('#ms-again');assert.match(await p.inputValue('textarea'),/oblige/,'the first press only asks');await p.click('#ms-again');assert.equal(await p.inputValue('textarea'),'');assert.equal(await p.isVisible('#ours'),false);await p.reload();assert.equal(await p.inputValue('textarea'),'');
 }],
 ['a catalog entry and a description stand beside ours',PHONE,{},async p=>{
  await go(p,'describe-a-document');await p.fill('[name=who]','Roosevelt');await p.click('[type=submit]');assert.equal(await p.textContent('[data-mine=who]'),'Roosevelt');assert.equal(await p.textContent('[data-mine=date]'),'Nothing yet');assert.match(await p.innerText('#ours'),/February 19, 1942[\s\S]*never says who will be removed/);assert(await wide(p)<=0);
  await go(p,'describe-a-picture');await p.fill('textarea','A photo of a crowd');await p.click('[type=submit]');assert.match(await p.textContent('#ms-told'),/already says that it is an image/);await p.fill('textarea','A crowd at a gate');await p.click('[type=submit]');assert.match(await p.textContent('#ms-told'),/no single right description/);
 }],
 ['the portfolio lists it as practice, and the switch and the backup cover it',{},{},async p=>{
  await go(p,'describe-a-picture');await p.uncheck('[data-learned=switch]');await p.fill('textarea','A crowd');await p.click('[type=submit]');assert.deepEqual(await done(p),[]);assert.match(await p.textContent('#ms-kept'),/keeps no record/);await p.check('[data-learned=switch]');await p.click('[type=submit]');assert.deepEqual(await done(p),['mission:describe-a-picture']);
  await p.goto(base+'workspace.html#portfolio');await p.waitForSelector('#pf-missions li');assert.match(await p.innerText('#pf-missions'),/Describe a picture in words[\s\S]*Practiced [\s\S]*These are exercises\. Nothing was added to an archive/);assert.match(await p.innerText('#pf-history'),/Practiced the mission Describe a picture in words/);
  const [d]=await Promise.all([p.waitForEvent('download'),p.click('[data-pf=backup]')]);assert(JSON.parse(readFileSync(await d.path(),'utf8')).learned.done['mission:describe-a-picture']);
  await p.goto(base+'missions.html');assert.match(await p.innerText('[data-lesson-key="mission:describe-a-picture"]'),/Practiced /);
 }],
 ['the Observatory leads to real science, and the Academy to the missions',{},{},async p=>{
  await p.goto(base+'observatory.html');assert.equal(await p.locator('#real-science .ms-real').count(),D.science.length);assert.match(await p.innerText('#real-science'),/We are not part of them/);for(const a of await p.locator('.ms-real a').all()){assert.equal(await a.getAttribute('target'),'_blank');assert.match(await a.getAttribute('href'),/^https:/);}
  await p.goto(base+'academy.html');assert.equal(await p.locator('main a[href="missions.html"]').count(),1);assert.equal(await p.locator('header a[href*="missions"]').count(),0,'no new item in the menu');
 }],
 ['without scripts the original, the steps and our version can be read',{javaScriptEnabled:false},{},async p=>{await go(p,'copy-a-letter');const t=await p.innerText('main');assert.match(t,/and oblidge\./);assert.match(t,/Never fill a gap/);assert(await p.isVisible('.ms-scan img'));}],
];
try{for(const j of jobs)await run(...j);}finally{await browser.close();}
