// The classroom side of the Research Workspace: guides, assignments in a link, the evidence board, handouts and "Cite this page".
// Run: python3 -m http.server 8765 (repo root), then node scripts/test_classroom.mjs. OA_SHOTS=folder saves pictures.
import {menuLanguage} from './menu_language.mjs';
import assert from 'node:assert/strict';
import {readFileSync, mkdirSync} from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.OA_BASE||'http://127.0.0.1:8765/',json=p=>JSON.parse(readFileSync(new URL('../data/'+p+'.json',import.meta.url),'utf8')),shots=process.env.OA_SHOTS;
if(shots)mkdirSync(shots,{recursive:true});
// The guides name only published records and known standards, and every lesson has one.
const good=json('good'),events=[...json('events'),...(good.events||good)],byId=Object.fromEntries(events.map(e=>[e.id,e])),room=json('classroom'),slides=json('slides'),tours=json('tours');
assert.deepEqual(Object.keys(room.guides).sort(),Object.keys(tours).sort());
for(const [k,g] of Object.entries(room.guides)){g.core.forEach(id=>assert.equal(byId[id]?.status,'published',k+' uses '+id));assert(Object.keys(g.standards).length>4);for(const [s,w] of Object.entries(g.standards)){assert(room.standards[s]?.text&&room.standards[s].look,s);for(const [,n] of w.matchAll(/Day (\d)/g))assert(+n<=g.periods,k+' '+w);for(const x of w.split('; ')){const m=x.match(/^Day (\d), (.+)$/);if(m)m[2].split(' and ').forEach(y=>assert(g.plan.some(p=>p[0]==='Day '+m[1]&&p[1]===y),k+': no step '+x));}}
 const days={};g.plan.forEach(p=>days[p[0]]=(days[p[0]]||0)+p[2]);assert.equal(Object.keys(days).length,g.periods,k+' periods');Object.values(days).forEach(n=>assert.equal(n,45,k+' minutes'));}
// Every quote in a case is in its record word for word, every source named exists, and every document can be weighed in class.
const cases=json('cases').cases,media=json('media').events,flat=v=>typeof v==='string'?[v]:v&&typeof v==='object'?Object.values(v).flatMap(flat):[],strip=t=>t.replace(/[“”"‘’']/g,'');
for(const [k,c] of Object.entries(cases)){const e=byId[c.record];assert.equal(e?.status,'published',k);const {changelog,...rest}=e,all=flat(rest).map(strip),ids=new Set(e.sources.map(s=>s.id)),docs=[...c.one,...c.two];
 assert.equal(c.options.length,3);assert(c.options[c.answer]);assert(c.one.length>1&&c.two.length>2&&c.gaps.length>2,k);
 for(const t of [c.shows,c.open,c.people,...c.gaps.map(g=>g.found),...docs.flatMap(d=>[d.text,d.held])]){for(const [,x] of t.matchAll(/“([^”]+)”/g)){const y=strip(x).replace(/[.,]$/,'');assert(all.some(s=>s.includes(y.replace(/^… /,''))),`${k}: not in the record: ${x}`);}for(const [,s] of t.matchAll(/\[(s\d+)\]/g))assert(ids.has(s),`${k}: no source ${s}`);}
 for(const d of docs){assert(ids.has(d.s),k);assert(['officials','records','witnesses'].includes(d.role),k);if(d.photo!=null)assert(media[c.record][d.photo],k);}}
// The skill map for the cases covers the same standards as their list, and only real steps.
assert.deepEqual(Object.keys(room.caseAt).sort(),Object.keys(room.caseStandards).sort());for(const at of Object.values(room.caseAt))assert(at.length&&at.every(i=>room.caseSteps[i]));
const browser=await chromium.launch({args:['--no-sandbox']});
const run=async(name,opts,fn)=>{if(!name.includes(process.env.OA_ONLY||''))return;const c=await browser.newContext({deviceScaleFactor:shots?2:1,permissions:['clipboard-read','clipboard-write'],...opts});await c.route(/wikimedia|loc\.gov/,r=>r.abort());const page=await c.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 try{await fn(page,c);assert.deepEqual(errors,[]);console.log('Passed '+name);}catch(e){e.message=name+' at '+page.url().slice(0,200)+': '+e.message;throw e;}finally{await c.close();}};
const shot=async(page,name,full)=>{if(shots)await page.screenshot({path:`${shots}/${name}.png`,fullPage:!!full});};
// Each address belongs to one page: teachers.html for guides, handouts and the builder, workspace.html for what students do.
const T='teachers.html#',forTeachers=h=>/^(teach|lesson|unit|build|print\/(?!case\/|outline|work))/.test(h);
const open=async(page,h)=>{await page.goto(base+(forTeachers(h)?T+h.replace(/^teach$/,''):'workspace.html#'+h));await page.waitForSelector('.rooms,.t-bar,#paper');};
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
  await open(page,'teach');assert.equal(await page.locator('.t-lesson').count(),9);await shot(page,'classroom-teachers',true);await open(page,'lesson/secrets');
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
  await s.click('.desk-item a');await s.waitForSelector('.work-q');await s.locator('text=Print or save as PDF').click();await s.waitForSelector('#paper');assert.match(await s.textContent('#paper'),/A\. Student[\s\S]*By asking for the record/);
  await s.goto(base+'workspace.html#assignments');await s.click('[data-room="clear"]');await s.click('[data-room="clear"]');assert.equal(await s.evaluate(()=>localStorage.getItem('oa-boards')||localStorage.getItem('oa-assignments')),null);
 });
 await run('broken and hostile assignment links are refused',laptop,async page=>{
  await open(page,'assignment=not-a-link');assert.match(await page.textContent('#desk-content'),/broken or incomplete/);
  const code=await page.evaluate(()=>OAClassroom.encode({t:'<b>x</b>'.repeat(99),q:['<script>window.bad=1</script>',7,null],r:['my-lai-massacre','../evil','constructor'],s:['my-lai-massacre:s1','x:y']}));
  await open(page,'assignment='+code);await page.waitForSelector('.work-q');
  assert.equal(await page.locator('[data-read]').count(),1);assert.equal(await page.locator('.work-q').count(),1);assert.equal(await page.evaluate(()=>window.bad),undefined);
 });
 await run('an investigator case from first folder to report',laptop,async(page,c)=>{
  await open(page,'cases');assert.equal(await page.locator('.lesson').count(),Object.keys(cases).length);await shot(page,'cases');
  await open(page,'cases/treatment');const T=cases.treatment,docs=[...T.one,...T.two],text=()=>page.textContent('#desk-content');
  // Nothing on the page gives the answer away before the end.
  assert.equal(await page.locator('.exhibit').count(),2);assert(!(await text()).includes('Buxtun'));assert(!(await text()).includes('What the records show'));assert.equal(await page.locator('.case-originals').count(),0);assert.equal(await page.locator('.case-cover a,.doc a').count(),0,'a picture link gives the answer away');
  assert.equal(await page.locator('.case-rail [data-n]:disabled').count(),docs.length-1);await page.click('.zoom.is-scan');await page.waitForSelector('#case-zoom[open]');await page.keyboard.press('Escape');assert.equal(await page.locator('#case-zoom[open]').count(),0);await shot(page,'case-start',true);
  await page.click('[data-case="open"]');assert.match(await page.textContent('#desk-status'),/first answer/);
  await page.check('[data-trust="1"][value="doubt"]');await page.check('[data-sign="1"][value="gain"]');await page.fill('[data-case-why="1"]','They needed the men to <b>come</b>.');
  await page.check('[data-case-answer="first"][value="2"]');await page.click('[data-case="open"]');assert.equal(await page.locator('.exhibit').count(),3);
  await page.click('[data-case="next"]');assert.equal(await page.locator('.exhibit').count(),3,'must say where they stand first');
  for(let n=3;n<docs.length;n++){await page.check(`[data-case-now="${n}"][value="${n>3?1:2}"]`);if(n===5)await shot(page,'case-clue',true);await page.click('[data-case="next"]');assert.equal(await page.locator('.exhibit').count(),n+1);}
  assert.equal(await page.locator('[data-case="next"]').count(),0);await page.reload();await page.waitForSelector('#case-final');assert.equal(await page.locator('.exhibit').count(),docs.length);
  await page.check('[data-case-gap="0"]');await page.fill('[data-case-ask]','Who signed the letters?');await page.check('[data-case-answer="final"][value="1"]');await page.fill('[data-case-because="final"]','The memo was private.');
  for(const n of [1,3,5])await page.check(`[data-case-key="${n}"]`);await page.locator('[data-case-key="6"]').click();assert.equal(await page.locator('[data-case-key]:checked').count(),3);
  await page.click('[data-case="done"]');const t=await text();for(const x of [/What the records show/,/Document 4 \([^)]*draft board\) moved you to/,/When it could have been stopped/,/You leaned on document 1/,/You asked for this/,/Who signed the letters/,/come<\/b>/])assert.match(t,x);
  assert.equal(await page.locator('.originals figure').count(),T.originals.length);assert.equal(await page.locator('.trail-draw i').count(),T.two.length+2);await page.click('.case-rail [data-n="4"]');assert.equal(await page.evaluate(()=>document.activeElement.dataset.doc),'4');
  await page.evaluate(()=>scrollTo(0,300));await shot(page,'case-reveal',true);
  await page.click('.case-shows a[href*="print/case/"]');await page.waitForSelector('#paper');assert.match(await page.textContent('#paper'),/How my thinking moved[\s\S]*The memo was private|The memo was private[\s\S]*How my thinking moved/);
  // The backup carries the case; the board takes its key evidence.
  await open(page,'research');const [d]=await Promise.all([page.waitForEvent('download'),page.click('[data-desk-action="backup"]')]);const file=await d.path();
  await page.evaluate(()=>localStorage.clear());await page.reload();await page.waitForSelector('#desk-import');await page.setInputFiles('#desk-import',{name:'b.json',mimeType:'application/json',buffer:readFileSync(file)});await page.waitForFunction(()=>/merged/i.test(document.querySelector('#desk-status').textContent));
  await open(page,'cases/treatment');await page.waitForSelector('.case-shows');assert.match(await text(),/Document 4/);await page.click('[data-case="board"]');await page.waitForSelector('.ev-card');assert.equal(await page.locator('.ev-card').count(),3);
  await page.evaluate(()=>localStorage.clear());
  for(const id of Object.keys(cases)){await open(page,'cases/'+id);assert.equal(await page.locator('.exhibit').count(),cases[id].one.length);for(const k of ['casefile','team','home']){await page.goto(base+'teachers.html#print/'+k+'/'+id);await page.waitForFunction(t=>document.querySelector('#paper h1')&&document.querySelector('#paper').textContent.includes(t),cases[id].title);assert(!/undefined|\[s\d/.test(await page.textContent('#paper')),k+' '+id);}}
  await page.goto(base+'teachers.html#print/team/treatment');await page.waitForFunction(()=>/Team version/.test(document.querySelector('#paper').textContent));assert.equal(await page.locator('#paper .p-doc').count(),docs.length);
  if(shots)await page.pdf({path:shots+'/team.pdf',format:'Letter'});
 });
 await run('a teacher sees what is in a lesson, saves work and assigns a case',laptop,async(page,c)=>{
  await open(page,'teach');const n=await page.locator('.t-lesson').count();await page.check('[data-avoid="torture"]');assert((await page.locator('.t-lesson').count())<n);await page.uncheck('[data-avoid="torture"]');assert.equal(await page.locator('.t-lesson').count(),n);
  await page.selectOption('#t-skill','D2.Civ.14.9-12');assert.equal(await page.locator('.t-lesson').count(),Object.values(room.guides).filter(g=>g.standards['D2.Civ.14.9-12']).length);await page.selectOption('#t-skill','');
  await page.click('[data-skill="D2.Civ.14.9-12"]');await page.waitForFunction(()=>location.hash==='#lessons');assert.equal(await page.inputValue('#t-skill'),'D2.Civ.14.9-12');assert.equal(await page.locator('.t-lesson').count(),2);
  await page.goto(base+'teachers.html#print/standards/secrets');await page.waitForSelector('#paper-band');assert.match(await page.textContent('#paper'),/RH\.11-12\.8/);await page.selectOption('#paper-band','9');await page.waitForFunction(()=>/RH\.9-10\.8/.test(document.querySelector('#paper').textContent));assert(!/undefined/.test(await page.textContent('#paper')));await shot(page,'standards',true);
  for(const k of ['cases','']){await page.goto(base+'teachers.html#print/standards/'+k);await page.waitForFunction(x=>document.querySelector('#paper h1')?.textContent===x,k?'Standards for every case':'Standards chart');assert(!/undefined/.test(await page.textContent('#paper')));await shot(page,'standards-'+(k||'chart'),true);}
  await open(page,'lesson/us');
  const g=page.locator('[data-room="gentler"]').first(),k=await g.getAttribute('data-id');await g.click();await page.waitForSelector('#b-title');const kept=await page.locator('#b-records li').count();assert(kept>1&&kept<room.guides[k].core.length);
  await page.click('[data-room="keep"]');assert.equal(await page.locator('.kept li').count(),1);
  const first=await page.locator('#b-records li b').nth(1).textContent();await page.locator('[data-room="b-up-record"]').first().click();assert.equal(await page.locator('#b-records li b').first().textContent(),first);
  await page.selectOption('#b-choose','1');await page.selectOption('#b-case','tonkin');await shot(page,'builder',true);await page.click('[data-room="copy-link"]');const link=await page.evaluate(()=>navigator.clipboard.readText());
  const s=await c.newPage();await s.goto(link);await s.waitForSelector('.work-q');assert.match(await s.textContent('#desk-content'),/Was there a second attack[\s\S]*Choose any 1/);await s.click('a[href="workspace.html#cases/tonkin"]');await s.waitForSelector('.exhibit');
  for(const k of Object.keys(tours))for(const h of ['preview','home']){await page.goto(base+'teachers.html#print/'+h+'/'+k);await page.waitForFunction(x=>document.querySelector('#paper')&&location.hash.endsWith(x),k);assert(!/undefined|\[s\d/.test(await page.textContent('#paper')),h+' '+k);}
  await page.goto(base+'teachers.html#print/preview/us');await page.waitForFunction(()=>/hardest/.test(document.querySelector('#paper').textContent));await shot(page,'preview',true);await page.goto(base+'teachers.html#print/home/treatment');await page.waitForFunction(()=>/Dear families/.test(document.querySelector('#paper').textContent));await shot(page,'home',true);
 });
 await run('Start here is ready in ten minutes and its slides, papers and link exist',laptop,async(page,c)=>{
  const S=room.start,add=x=>x.reduce((n,y)=>n+y[0],0);assert.equal(add(S.prep),10);assert.equal(add(S.class),45);assert.equal(byId[cases[S.case].record].status,'published');
  await page.goto(base+'teachers.html');await page.click('#begin .btn');await page.waitForFunction(t=>document.querySelector('#desk-title').textContent===t,S.title);assert.equal(await page.locator('.t-steps li').count(),S.prep.length+S.class.length);
  await page.locator('[data-frame]').nth(2).click();assert.match(await page.getAttribute('#film-big','src'),/start-here-3\.webp$/);assert.equal(await page.locator('[data-frame][aria-pressed="true"]').count(),1);
  await page.click('[data-room="from-case"]');await page.waitForSelector('#b-title');
  // Every lesson has a deck, and every deck on the page is a PowerPoint file that is there.
  assert.deepEqual(Object.keys(slides).sort(),['start-here',...Object.keys(tours)].sort());await page.goto('about:blank');await page.goto(base+'teachers.html');await page.waitForSelector('.t-decks a');const files=await page.$$eval('.t-decks a',x=>x.map(a=>a.href));assert.equal(files.length,Object.keys(slides).length);
  for(const f of files){const r=await c.request.get(f);assert.equal(r.status(),200,f);assert.equal((await r.body()).subarray(0,2).toString(),'PK',f);}
  for(const k of Object.keys(slides))for(let n=1;n<7;n++)assert(readFileSync(new URL(`../assets/slides/${k}-${n}.webp`,import.meta.url)).length>1000);
 });
 await run('the letter to principals and parents fits one page in both languages',laptop,async page=>{
  for(const l of ['en','es']){await page.goto(base+'teachers.html#print/letter');await page.waitForSelector('#paper .p-letter');if(l==='es'){await page.goto(base+'teachers.html');await page.waitForSelector('#t-form');await Promise.all([page.waitForEvent('load'),menuLanguage(page)]);await page.goto(base+'teachers.html#print/letter');await page.waitForFunction(()=>/A la dirección/.test(document.querySelector('#paper')?.textContent));}
   const pdf=(await page.pdf({format:'Letter',preferCSSPageSize:true})).toString('latin1');assert.equal((pdf.match(/\/Type\s*\/Page\b/g)||[]).length,1,l);}
 });
 await run('a teacher can say how it went, and is never quoted without asking',phone,async page=>{
  const sent=[];let ok=false;await page.route('https://api.web3forms.com/**',r=>{sent.push(r.request().postDataJSON());return r.fulfill({json:{success:ok}});});
  await page.goto(base+'teachers.html#feedback');await page.waitForSelector('#t-form');assert.match(await page.textContent('#feedback'),/leave out students’ names/);
  await page.click('#t-form .btn');assert.equal(sent.length,0);
  await page.selectOption('[name=lesson]',{index:1});await page.locator('.t-form fieldset label').first().click();await page.fill('[name=worked]','The letter');await page.check('[name=may_quote]');await page.fill('[name=describe_as]','Teacher, Ohio');await page.uncheck('[name=may_quote]');assert(await page.locator('#t-as').isHidden());
  await page.click('#t-form .btn');await page.waitForFunction(()=>/not sent/.test(document.querySelector('#t-sent').textContent));assert.equal(await page.inputValue('[name=worked]'),'The letter');
  ok=true;await page.click('#t-form .btn');await page.waitForSelector('.t-thanks');assert.equal(sent.length,2);assert.equal(sent[1].may_quote,'No');assert(!('describe_as' in sent[1])&&!('email' in sent[1]));assert.equal(sent[1].worked,'The letter');assert(await wide(page)<=0);
 });
 await run('units, openers and support sheets hold together, and a unit becomes an assignment',laptop,async(page,c)=>{
  const kit=json('teaching'),people=Object.fromEntries(json('people').people.map(p=>[p.id,p])),course=json('academy').lessons.filter(l=>l.state==='open').map(l=>l.id);
  assert.deepEqual(Object.keys(kit.openers).sort(),[...course].sort(),'every open Academy lesson is an opener');
  for(const o of Object.values(kit.openers)){assert(o.exit.en&&o.exit.es);o.standards.forEach(s=>assert(room.standards[s],s));}
  for(const u of kit.units){for(const k of ['title','question','when'])assert(u[k].en&&u[k].es,u.id);assert(u.records.length>3&&u.records.length<13,u.id);assert.equal(new Set(u.records).size,u.records.length,u.id);
   u.records.forEach(r=>assert.equal(byId[r]?.status,'published',u.id+' uses '+r));u.lessons.forEach(k=>assert(room.guides[k],k));u.cases.forEach(k=>assert(cases[k],k));u.openers.forEach(k=>assert(kit.openers[k],k));
   u.people.forEach(p=>{assert.equal(people[p.id]?.status,'published',p.id);assert.equal(people[p.id].name,p.name);assert(u.records.includes(people[p.id].event),u.id+' '+p.id);});if(u.cover&&u.cover!=='hero')assert(room.guides[u.cover]);}
  // A hard word is explained only where its lesson's records use it.
  assert.deepEqual(Object.keys(kit.support).sort(),Object.keys(tours).sort());
  for(const [k,s] of Object.entries(kit.support)){const text=room.guides[k].core.map(id=>JSON.stringify(byId[id].sections)).join(' ').toLowerCase();for(const w of s.words){assert(kit.words[w]?.means&&kit.words[w].es,w);assert(text.includes(w.toLowerCase()),k+': '+w);}}
  await page.goto(base+'teachers.html#units');await page.waitForSelector('#units a');assert.equal(await page.locator('#units li').count(),kit.units.length);assert.equal(await page.locator('.t-openers li').count(),course.length);
  for(const u of kit.units){await open(page,'unit/'+u.id);await page.waitForFunction(x=>document.querySelector('#desk-title').textContent===x,u.title.en);assert.equal(await page.locator('[data-unit-record]').count(),u.records.length,u.id);assert(!/undefined|\.\./.test(await page.textContent('#desk-content')),u.id);}
  await open(page,'unit/ww2-us');await page.waitForSelector('[data-unit-record]');await page.click('[data-room="from-unit"]');assert.match(await page.textContent('#desk-status'),/at least one/);
  await page.check('[data-unit-record="japanese-american-incarceration"]');await page.check('[data-unit-record="executive-order-8802"]');await page.click('[data-room="from-unit"]');await page.waitForSelector('#b-title');assert.equal(await page.locator('#b-records li').count(),2);assert.equal(await page.inputValue('#b-title'),'World War II at home and in the Pacific');
  await open(page,'unit/west');await page.locator('[data-unit-record]').first().check();await page.click('[data-room="from-unit"]');assert.match(await page.textContent('[data-room="from-unit"]'),/Replace my draft/);
  for(const l of ['en','es']){await page.evaluate(x=>localStorage.setItem('oa-research-language',JSON.stringify(x)),l);
   for(const id of course){const x=json('academy/'+id);await page.goto('about:blank');await open(page,'print/opener/'+id);await page.waitForSelector('#paper .p-q');const text=await page.textContent('#paper');assert(!/undefined|\{q:|Tap the/.test(text),id);assert.equal(await page.locator('#paper .p-break > ol').first().locator(':scope > li').count(),x.steps.length);
    // The answers stay off the student's pages, and the letter in the key names the best option as it is printed.
    const wrong=await page.evaluate(()=>{const qs=[...document.querySelectorAll('#paper > .p-q')];return [...document.querySelectorAll('.p-break > ol:first-of-type > li')].filter((li,i)=>{const o=qs[i].querySelector('.p-opts');return o&&![...o.children].some(z=>z.textContent===li.querySelector('b').textContent);}).length;});assert.equal(wrong,0,id);
    const right=await page.$$eval('.p-break > ol:first-of-type > li',a=>a.map(z=>/^[A-F]\. /.exec(z.querySelector('b').textContent)?.[0]).filter(Boolean));assert(new Set(right).size>1,id+' has one letter for every answer');}}
  assert.equal(await page.getAttribute('#paper','lang'),'es');await page.evaluate(()=>localStorage.clear());
  for(const k of Object.keys(tours)){await open(page,'print/support/'+k);await page.waitForFunction(x=>document.querySelector('#paper h1')?.textContent===x,tours[k].title);assert.equal(await page.locator('.p-words tbody tr').count(),kit.support[k].words.length);}
  await open(page,'print/opener/none');await page.waitForSelector('.t-bar');
  // Without its file the rest of the page still opens.
  const p2=await c.newPage();await p2.route('**/data/teaching.json',r=>r.abort());await p2.goto(base+'teachers.html');await p2.waitForSelector('.t-lesson');assert.equal(await p2.locator('#units').count(),0);await p2.close();
 });
 await run('students and teachers have separate pages, and old links still arrive',laptop,async page=>{
  // Nothing a student sees leads to the teachers' page. The site menu is the one exception, and it is not part of the workspace.
  for(const h of ['research','cases','cases/treatment','board','assignments']){await open(page,h);await page.waitForFunction(()=>document.querySelector('#desk-content').children.length);assert.equal(await page.locator('main a[href*="teachers.html"],main a[href*="#teach"]').count(),0,h);assert(!/for teachers|teach this history/i.test(await page.textContent('main')),h);}
  assert.equal(await page.locator('.rooms a').count(),4);
  for(const [from,to] of [['workspace.html#teach','teachers.html'],['workspace.html#teach/build','teachers.html#build'],['workspace.html#print/guide/us','teachers.html#print/guide/us'],['teachers.html#cases/tonkin','workspace.html#cases/tonkin'],['teachers.html#board','workspace.html#board']]){await page.goto('about:blank');await page.goto(base+from);await page.waitForURL(base+to);}
  // Families are sent to the records, never to the guide or its answers.
  await open(page,'print/home/us');assert(!/teachers\.html|print\/guide/.test(await page.textContent('#paper')));
  // Every lesson has a page with its own picture, six things to print and a way back from each.
  for(const k of Object.keys(tours)){await open(page,'lesson/'+k);await page.waitForFunction(t=>document.querySelector('#desk-title').textContent===t,tours[k].title);assert.equal(await page.locator('.sheet').count(),6);assert.equal(await page.locator('.t-reads li').count(),room.guides[k].core.length);assert(await page.locator('.t-photo img').evaluate(i=>i.decode().then(()=>i.naturalWidth>300)));assert(!/undefined|\[object/.test(await page.textContent('main')),k);}
  await open(page,'lesson/us');await page.click('.sheet a[href$="print/quiz/us"]');await page.waitForSelector('#paper');await page.click('.paper-bar a');await page.waitForSelector('.t-plan');
 });
 await run('the evidence board from record to outline',laptop,async(page,c)=>{
  await page.goto(base+'events/my-lai-massacre.html');await page.click('.record-board');await page.waitForSelector('.find-line');assert.match(await page.textContent('.find-title'),/My Lai/);
  await page.fill('#board-question','How did the truth about My Lai come out?');await page.fill('#board-claim','It took people inside the Army and the press together.');
  const n=async(t,to)=>{const l=page.locator('.find-line',{hasText:t}).first();await l.locator(`[data-to="${to}"]`).click();};
  await n('Commanders covered up','for');await n('There is not a day','against');await n('Over several hours','context');
  assert.equal(await page.locator('.ev-card').count(),3);assert.equal(await page.locator('.on-board').count(),3);
  await page.locator('.is-for [data-why]').fill('Shows the Army did not tell the public itself.');
  await page.locator('.own-words summary').first().click();await page.selectOption('#own-source','s6');await page.fill('#own-text','Exact words from the letter');await page.fill('#own-page','Page 1');await page.locator('.own-words:has(#own-text) [data-to="for"]').click();
  assert.equal(await page.locator('.is-for .ev-card').count(),2);await page.evaluate(()=>scrollTo(0,360));await shot(page,'classroom-board');
  await page.locator('.is-context [data-move]').selectOption('against');assert.equal(await page.locator('.is-against .ev-card').count(),2);
  await page.locator('.is-against .ev-card').first().dragTo(page.locator('.is-context'));assert.equal(await page.locator('.is-context .ev-card').count(),1);
  await page.reload();await page.waitForSelector('.ev-card');assert.equal(await page.locator('.ev-card').count(),4);assert.match(await page.locator('.is-for [data-why]').first().inputValue(),/did not tell/);
  await page.locator('.is-for .ev-card [data-drop-card]').first().click();assert.equal(await page.locator('.ev-card').count(),3);await page.click('#undo');assert.equal(await page.locator('.ev-card').count(),4);
  await page.locator('.is-for [data-up]').nth(1).click();assert.match(await page.locator('.is-for .ev-card').first().textContent(),/Exact words from the letter/);assert.match(await page.textContent('#board-check'),/of 6/);
  await open(page,'board&add=my-lai-massacre');await page.waitForSelector('#line-q');
  await page.fill('#line-q','Thompson');assert(await page.locator('.find-line:visible').count()<await page.locator('.find-line').count());await page.fill('#line-q','');
  await page.locator('#note-text').evaluate(e=>e.closest('details').open=true);await page.fill('#note-text','Why did it take a year?');await page.locator('details:has(#note-text) [data-to="context"]').click();assert.equal(await page.locator('.ev-card').count(),5);
  await page.click('text=Make my outline');await page.waitForSelector('#paper');const t=await page.textContent('#paper');assert.match(t,/Works Cited/);assert.match(t,/“My Lai Massacre\.” Our Atrocities, 22 Dec\. 2026/);assert.match(t,/Ron Ridenhour/);
  await page.selectOption('#paper-style','apa');await page.waitForFunction(()=>/References/.test(document.querySelector('#paper').textContent));assert.match(await page.textContent('#paper'),/Our Atrocities\. \(2026, December 22\)\. My Lai Massacre\. Retrieved/);await shot(page,'classroom-outline',true);
  await page.click('[data-room="copy-paper"]');await page.waitForFunction(()=>/Copied/.test(document.querySelector('#desk-status').textContent));assert.match(await page.evaluate(()=>navigator.clipboard.readText()),/How did the truth/);
  // The backup in "My research" carries the board, and brings it back.
  await open(page,'research');const [d]=await Promise.all([page.waitForEvent('download'),page.click('[data-desk-action="backup"]')]);const file=await d.path();
  await page.evaluate(()=>localStorage.clear());await page.reload();await page.waitForSelector('#desk-import');await page.setInputFiles('#desk-import',{name:'b.json',mimeType:'application/json',buffer:readFileSync(file)});
  await page.waitForFunction(()=>/merged/i.test(document.querySelector('#desk-status').textContent));await open(page,'board');await page.waitForSelector('.ev-card');assert.equal(await page.locator('.ev-card').count(),5);
 });
 await run('every handout opens and prints alone on white paper',laptop,async page=>{
  // Every standard a lesson lists is marked at one step or more of its plan.
  for(const k of [...Object.keys(tours),'cases']){await page.goto(base+'teachers.html#print/standards/'+k);await page.waitForFunction(n=>document.querySelectorAll('.p-map:not(.p-chart) tbody tr').length===n,Object.keys(k==='cases'?room.caseStandards:room.guides[k].standards).length);assert.equal(await page.locator('.p-map tbody tr:not(:has(.is-on))').count(),0,k);}
  for(const h of [...Object.keys(tours).flatMap(k=>['guide/'+k,'quiz/'+k]),'packet/my-lai-massacre','said/gulf-of-tonkin-incident','source','organizer']){await open(page,'print/'+h);await page.waitForSelector('#paper h1');const t=await page.textContent('#paper');assert(!/undefined|\[object|\[s\d/.test(t),h);}
  if(shots){await page.goto(base+'teachers.html#print/guide/secrets');await page.waitForSelector('#paper');await shot(page,'classroom-guide',true);await page.goto(base+'teachers.html#print/said/gulf-of-tonkin-incident');await page.waitForFunction(()=>/They said, the/.test(document.querySelector('#paper h1').textContent));await shot(page,'classroom-said',true);}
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
  for(const h of ['research','board&add=my-lai-massacre','assignments','teach','build','lesson/us','lesson/secrets','cases','cases/treatment','cases/tonkin','print/guide/us','print/preview/us','print/standards/us','print/standards','print/team/treatment','print/organizer']){await open(page,h);await page.waitForTimeout(150);assert((await wide(page))<=0,h+' is '+await wide(page)+'px too wide');}
  await open(page,'board&add=my-lai-massacre');await page.waitForSelector('.find-line');await page.locator('[data-to="for"]').first().click();await shot(page,'classroom-phone-board');await open(page,'teach');await page.waitForSelector('.t-lesson');await shot(page,'classroom-phone-teachers');
 });
}finally{await browser.close();}
