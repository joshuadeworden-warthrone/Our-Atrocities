// The Celestial Observatory: the sky answers to finger, mouse and keys, tells its date and place, finds things, plays, keeps its choices only in the browser, and still
// works without a graphics card, without 3D, without a network and without JavaScript. And the film that is played on it shows its skies.
// Whether the sky is right is another question: scripts/check_sky.mjs.
// Run: node scripts/test_observatory.mjs   (or name parts: move keys touch find when time layers moments trust fail spanish film sanctuary through sacred discovery laboratory beyond celestial codex opening seeing unsure)
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync,existsSync,statSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {extname,join,normalize} from 'node:path';
import {chromium} from 'playwright';
const root=new URL('../',import.meta.url),read=p=>readFileSync(new URL(p,root),'utf8'),want=process.argv.slice(2),TIME=+process.env.OA_TIMEOUT||30000;
const KINDS={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2','.mp3':'audio/mpeg'},home=fileURLToPath(root);
const server=createServer((q,r)=>{const file=join(home,normalize(decodeURIComponent(q.url.split('?')[0])));if(!file.startsWith(home)||!existsSync(file)||!statSync(file).isFile()){r.writeHead(404);return r.end();}
 const data=readFileSync(file),head={'Content-Type':KINDS[extname(file)]||'application/octet-stream','Accept-Ranges':'bytes'},m=/^bytes=(\d+)-(\d*)$/.exec(q.headers.range||'');if(!m){r.writeHead(200,{...head,'Content-Length':data.length});return r.end(data);}
 const a=+m[1],b=Math.min(m[2]?+m[2]:Infinity,data.length-1);r.writeHead(206,{...head,'Content-Length':b-a+1,'Content-Range':`bytes ${a}-${b}/${data.length}`});r.end(data.subarray(a,b+1));});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}/`;
const browser=await chromium.launch({args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
async function visit({hash='',lang='en',size=[1000,700],init,routes,path='observatory.html',kept,fails=false,...more}={}){
 const context=await browser.newContext({viewport:{width:size[0],height:size[1]},timezoneId:'Europe/Rome',...more}),page=await context.newPage(),errors=[],away=[];page.setDefaultTimeout(TIME);
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>m.type()==='error'&&errors.push(m.text()));
 page.on('request',r=>{if(!r.url().startsWith(base)&&!/^(blob|data):/.test(r.url())||r.method()!=='GET')away.push(r.url());});
 await page.addInitScript(([l,k])=>{if(!localStorage.getItem('oa-research-language'))localStorage.setItem('oa-research-language',JSON.stringify(l));if(k&&!localStorage.getItem('oa-observatory'))localStorage.setItem('oa-observatory',JSON.stringify(k));},[lang,kept]);
 if(init)await page.addInitScript(init);if(routes)await routes(page);
 await page.goto(base+path+hash);if(path==='observatory.html'&&!fails&&more.javaScriptEnabled!==false){await page.waitForSelector('body[data-ready]');await page.evaluate(async()=>{const s=document.querySelector('script[type=module][src*="observatory/app.js"]').src;globalThis.sky=await import(s);});}
 return {page,context,errors,away,look:()=>page.evaluate(()=>({az:sky.scene.look.az,alt:sky.scene.look.alt,fov:sky.scene.look.fov})),d:()=>page.evaluate(()=>sky.S.d),card:()=>page.evaluate(()=>sky.S.card&&sky.S.card.type+':'+sky.S.card.id),
  // the eye has come to rest: the same view four times in a row, so that a glide which has not begun yet is not taken for rest
  still:async()=>{await page.evaluate(()=>{globalThis.__was=null;globalThis.__same=0;});await page.waitForFunction(()=>{const k=sky.scene.look,now=[k.az,k.alt,k.fov],was=globalThis.__was;globalThis.__was=now;globalThis.__same=was&&now.every((x,i)=>Math.abs(x-was[i])<.002)?globalThis.__same+1:0;return globalThis.__same>=3;},null,{polling:200});},
  // words that change with the next picture
  says:(id,re)=>page.waitForFunction(([id,re])=>new RegExp(re).test(document.getElementById(id).textContent),[id,re.source]).catch(async()=>assert.match(await page.textContent('#'+id),re)),
  until:(f,a)=>page.waitForFunction(f,a),close:async()=>{if(!fails)assert.deepEqual(errors,[],'no errors on the page');assert.deepEqual(away,[],'nothing is sent or fetched outside this site');await context.close();}};
}
const near=(a,b,by,why)=>assert.ok(Math.abs(a-b)<=by,`${why}: ${a} and ${b}`),turn=(a,b)=>Math.abs((a-b+540)%360-180);
// How bright the picture is, read from a screenshot, because a WebGL canvas is empty when it is asked later
const light=async(page,where)=>{const png=(await page.locator(where).screenshot()).toString('base64');return page.evaluate(async b=>{const i=new Image();i.src='data:image/png;base64,'+b;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d');x.drawImage(i,0,0);const d=x.getImageData(0,0,c.width,c.height).data;let sum=0,most=0,dots=0;for(let k=0;k<d.length;k+=4){const v=(d[k]+d[k+1]+d[k+2])/3;sum+=v;if(v>most)most=v;if(v>110)dots++;}return {mean:sum/d.length*4,most,dots};},png);};

const parts={
 // Nobody is shown an empty sky: on every moving page a picture stands in its place from the first moment, counts what has arrived, says when it is slow, and goes only once the sky is drawn
 async opening(){
  for(const [path,stage,file] of [['observatory.html','ob-stage','stars.json'],['sky-through-time.html','tt-stage','stars.json'],['sacred-sky.html','tt-stage','sacred.json'],['age-of-discovery.html','tt-stage','benches.json'],['beyond-earth.html','tt-stage','far-galaxies.bin'],['celestial-sanctuary.html','cs-stage','lights.json']]){
   let free;const gate=new Promise(r=>free=r),es=path==='sacred-sky.html',v=await visit({path,fails:true,lang:es?'es':'en',init:es?()=>{const set=window.setTimeout;window.setTimeout=(f,t,...a)=>set(f,t===10000?50:t,...a);}:undefined,routes:p=>p.route(new RegExp(file.replace('.','\\.')),async r=>{await gate;await r.continue().catch(()=>{});})}),p=v.page;
   const got=()=>p.evaluate(()=>+getComputedStyle(document.querySelector('.ob-load')).getPropertyValue('--got')||0);await p.waitForSelector('.ob-load',{state:'visible'});await p.waitForFunction(()=>+getComputedStyle(document.querySelector('.ob-load')).getPropertyValue('--got')>0);const part=await got();assert.ok(part>0&&part<1,`${path}: ${part} has arrived`);
   assert.match(await p.textContent('.ob-load b'),es?/^Abriendo el cielo$/:/^(Opening|Computing|Setting|Placing) /);if(es)await p.waitForSelector('.ob-load-slow',{state:'visible'});else assert.ok(!await p.isVisible('.ob-load-slow'));
   assert.ok(!await p.evaluate(id=>document.getElementById(id).classList.contains('ready'),stage));free();await p.waitForSelector(`#${stage}.ready:not(.loading)`);await p.waitForSelector('.ob-load',{state:'hidden'});assert.equal(await got(),1,path);assert.deepEqual(v.errors,[],path);await v.close();}
  const v=await visit({path:'sky-through-time.html',fails:true,routes:p=>p.route(/stars\.json/,r=>r.abort())}),p=v.page;await p.waitForSelector('body[data-failed]');await p.waitForSelector('.ob-load',{state:'hidden'});assert.ok(await p.isVisible('#tt-status'),'a sky that cannot come says so');await v.close();
  const n=await visit({fails:true,javaScriptEnabled:false});assert.ok(!await n.page.isVisible('.ob-load'),'without JavaScript nothing pretends to load');await n.close();
 },
 // A line that stays says what is in view, its names can be pressed, and it can be turned off for good
 async seeing(){
  const v=await visit({kept:{place:{en:'Cairo',es:'El Cairo',lat:30.04,lon:31.24,zone:'Africa/Cairo'}}}),p=v.page;await p.evaluate(()=>{sky.setTime(9500.2);sky.scene.look.az=180;sky.scene.look.alt=30;});await p.waitForSelector('#ob-view-has button');
  await p.evaluate(()=>{const s=sky.scene,o=s.data.figs.find(f=>f.id==='Ori'),u=s.seen(o.at);s.look.az=Math.atan2(u[0],u[1])*180/Math.PI;s.look.alt=Math.asin(u[2])*180/Math.PI;s.look.fov=45;});
  const up=await p.evaluate(()=>sky.scene.look.alt>10);assert.ok(up,'Orion is up');await v.says('ob-view-has',/Orion constellation/);await v.says('ob-view-is',/^Full night, looking (south|east|west|northeast|southeast|southwest)/);assert.match(await p.textContent('#ob-view-has'),/(Rigel|Betelgeuse) star/);
  await p.click('#ob-view-has button:has-text("Orion")');assert.equal(await v.card(),'figure:Ori');await p.click('#ob-shut');await p.evaluate(()=>{sky.scene.look.fov=3;sky.setTime(sky.S.d);});await v.says('ob-view-is',/close up: a piece of sky 3\.0° wide/);
  await p.click('#ob-layers');await p.uncheck('[data-layer=kinds]');await p.waitForSelector('#ob-seeing',{state:'hidden'});await p.reload();await p.waitForSelector('body[data-ready]');await p.waitForTimeout(500);assert.ok(!await p.isVisible('#ob-seeing'),'the choice is kept');await v.close();
  const s=await visit({lang:'es',size:[390,780],hasTouch:true});await s.says('ob-view-is',/mirando (al|hacia)/);const box=await s.page.locator('#ob-seeing').boundingBox();assert.ok(box.x>=0&&box.x+box.width<=390,'it fits a phone');await s.close();
 },
 // How unsure an old sky is stands in the sky and beside its numbers; a recent sky has no such mark
 async unsure(){
  const v=await visit({hash:'#moment=babylon-eclipse'}),p=v.page;await v.until(()=>sky.S.d<-7e5);await v.still();await p.evaluate(()=>{sky.scene.look.fov=20;sky.setTime(sky.S.d);});await v.until(()=>sky.scene.doubtful===true);await p.click('#ob-cap-shut');await v.says('ob-view-old',/± [45] min/);
  await p.evaluate(()=>{sky.setTime(9000);});await v.until(()=>!sky.scene.doubtful);await p.waitForSelector('#ob-view-old',{state:'hidden'});await v.close();
  const t=await visit({path:'sky-through-time.html',hash:'#assyria'}),q=t.page;await q.waitForSelector('body[data-ready]');assert.match(await q.textContent('#tt-basis'),/possibility 1 of 3\. The sky agrees with the record\./);await t.says('tt-numbers',/Sun covered96%9\d% to 9\d%, as the clock is unsure/);const deep=(await q.textContent('.tt-deep dd')).match(/^(\d+)% to (\d+)%$/);assert.ok(deep&&+deep[1]<96&&+deep[2]>96,'the best number lies between the ends: '+deep);
  await q.click('[data-case="carolina"],[data-case]:has-text("1831")');await t.says('tt-basis',/possibility 1 of/);assert.equal(await q.locator('.tt-range:not(:empty)').count(),0,'a clock that is known to the second needs no range');await t.close();
 },
 // The Celestial Codex: every record can be opened, says which kind of knowledge is which, numbers its sources and leads to places that exist; the list searches and keeps the order of the light; all of it can be read without JavaScript
 async codex(){
  const d=JSON.parse(read('data/observatory/codex.json')),v=await visit({path:'celestial-codex.html'}),p=v.page;await p.waitForSelector('html[data-codex]');
  assert.equal(await p.locator('.cx-list li').count(),d.records.length,'every record stands in the list');
  const far=await p.$$eval('.cx-list',l=>l.map(x=>[...x.children].map(y=>+y.dataset.far)));for(const list of far)assert.deepEqual(list,[...list].sort((a,b)=>a-b),'nearer light first');
  assert.match(await p.textContent('[data-body=moon] [data-age]'),/^1\.[1-4] seconds$/);assert.match(await p.textContent('[data-body=sun] [data-age]'),/^8 minutes$/);
  await p.fill('#cx-q','seven sisters');assert.deepEqual(await p.$$eval('.cx-list li:not([hidden]) a',a=>a.map(x=>x.getAttribute('href'))),['codex/pleiades.html']);
  await p.fill('#cx-q','zzz');assert.ok(await p.isVisible('#cx-none'));await p.fill('#cx-q','jupiter');await p.click('.cx-list li:not([hidden]) a');await p.waitForSelector('html[data-codex]');assert.match(p.url(),/codex\/jupiter\.html$/);await v.close();
  for(const r of d.records){
   const w=await visit({path:`codex/${r.id}.html`,lang:'es',size:[390,800],kept:{place:{en:'New York',es:'Nueva York',lat:40.71,lon:-74.01,zone:'America/New_York'}}}),q=w.page;await q.waitForSelector('html[data-codex]');
   assert.equal((await q.textContent('h1')).trim(),r.name.es);assert.ok(await q.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${r.id} fits a phone`);
   for(const k of ['facts','seen','told','found','now','open','sources'])assert.ok(await q.isVisible('#'+k),`${r.id} has ${k}`);
   assert.ok(await q.evaluate(()=>[...document.querySelectorAll('.cx-src a')].every(a=>document.querySelector(a.hash))&&[...document.querySelectorAll('.cx-sources li')].every(l=>document.querySelector(`.cx-src a[href="#${l.id}"]`))),`${r.id}: every number has its source and every source is used`);
   if(r.id==='halley')assert.equal(await q.textContent('#cx-where'),'');else assert.match(await q.textContent('#cx-where'),/^Desde Nueva York,/);
   for(const u of await q.$$eval('main a[href]',a=>a.map(x=>x.getAttribute('href')).filter(h=>!/^(https?:|#)/.test(h)))){const f=new URL(u,'http://x/codex/').pathname.slice(1);assert.ok(existsSync(join(home,f)),`${r.id} leads to ${f}`);}
   await w.close();}
  const x=await visit({path:'codex/crab.html',javaScriptEnabled:false});assert.match(await x.page.textContent('main'),/About 6,500 years is how old its light is/);await x.close();
  // each link into the sky finds its thing, and the Living Sky leads back to the record
  const s=await visit(),t=s.page;for(const r of d.records.filter(r=>r.see)){await t.evaluate(h=>{location.hash=h;},'see='+encodeURIComponent(r.see));await t.waitForFunction(id=>document.querySelector(`#ob-more a[href="codex/${id}.html"]`),r.id,{timeout:8000}).catch(()=>assert.fail(`the sky does not lead back to ${r.id}`));}await s.close();
 },
 // The Celestial Sanctuary: a light is found for a year, kept, changed, removed and brought back, all in this browser alone; a quiet time begins and ends; and the page can be read without the sky
 async celestial(){
  const NOW=()=>{const T=Date.UTC(2026,11,28,1),from=Date.now(),D=Date;globalThis.Date=class extends D{constructor(...a){a.length?super(...a):super(T+D.now()-from);}static now(){return T+D.now()-from;}};};
  const open=async(o={})=>{const v=await visit({path:'celestial-sanctuary.html',reducedMotion:'reduce',init:NOW,kept:{place:{en:'New York'}},...o});if(!o.fails)await v.page.waitForSelector('body[data-ready]');return v;},saved=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('oa-sanctuary')));
  let v=await open({kept:{place:{en:'New York',es:'Nueva York',lat:40.71,lon:-74.01,zone:'America/New_York'}}}),{page}=v;await v.says('cs-when',/^Now, 20:0/);assert.equal(await saved(page),null,'nothing is saved by looking');const l=await light(page,'#cs-stage');assert.ok(l.dots>60,'stars '+JSON.stringify(l));
  // what is missing or wrong is said, and nothing goes into the address
  const ask=async(o)=>{for(const [k,x] of Object.entries(o))k==='month'?await page.selectOption('#cs-f-month',x):await page.fill('#cs-f-'+k,x);await page.click('#cs-form .cs-go');};
  await page.click('#cs-remember');assert.equal(await page.evaluate(()=>document.activeElement.textContent),'Whose light?');await ask({name:'<b>Rosa</b>'});await v.says('cs-f-error',/A year is all/);assert.equal(await page.evaluate(()=>document.activeElement.id),'cs-f-year');await ask({year:'1968',month:'2',day:'30'});await v.says('cs-f-error',/no such day/);await ask({year:'2031',day:''});await v.says('cs-f-error',/not come yet/);
  await ask({year:'1968',month:'4',day:'4',text:'Two\nlines'});await v.says('cs-star',/^Sheratan$/);await v.says('cs-light',/59 years, give or take less than a year.*around 1968\./);await v.says('cs-stands',/up in the \w+ now/);assert.equal(await page.locator('#cs-found b').count(),0,'words stay words');assert.equal(await page.evaluate(()=>celestialSanctuary.scene.data.byStar.get(celestialSanctuary.ring).name),'Sheratan');assert.equal(await saved(page),null,'nor by asking');
  await page.click('#cs-more button');const other=await page.textContent('#cs-star');assert.notEqual(other,'Sheratan');await page.click('#cs-keep');await v.says('cs-count',/\(1\)/);let s=(await saved(page)).lights;assert.deepEqual([s.length,s[0].name,s[0].year,s[0].month,s[0].day,s[0].text,s[0].when],[1,'<b>Rosa</b>',1968,4,4,'Two\nlines','2026-12-27']);assert.ok(await page.isHidden('#cs-keep'));
  // the sky of that night, and back
  await page.click('#cs-day');await v.says('cs-when',/^April 5, 1968, 00:0/);await page.click('#cs-back');await v.says('cs-when',/^Now/);
  // kept: after a reload it is there, it can be changed, removed and brought back
  await page.reload();await page.waitForSelector('body[data-ready]');await page.click('#cs-kept');assert.equal(await page.textContent('.cs-light b'),'<b>Rosa</b>');await page.click('.cs-light');assert.equal(await page.evaluate(()=>celestialSanctuary.scene.data.names.find(n=>n.i===celestialSanctuary.ring).hip),s[0].star);
  await page.click('#cs-lights button:has-text("Change")');await ask({name:'Rosa'});await v.says('cs-star',new RegExp('^'+other+'$'));await page.click('#cs-keep');s=(await saved(page)).lights;assert.deepEqual([s.length,s[0].name],[1,'Rosa']);await page.click('#cs-kept');await page.click('#cs-lights button:has-text("Remove")');assert.equal((await saved(page)).lights.length,0);assert.equal(await page.evaluate(()=>document.activeElement.id),'cs-undo');await page.click('#cs-undo');assert.equal((await saved(page)).lights.length,1);
  // too near, too far, and a record of the archive, which has an address of its own
  await page.click('#cs-remember');await page.click('#cs-again').catch(()=>{});await ask({year:'2021'});await v.says('cs-light',/on its way.*around 2030/);await page.click('#cs-again');await ask({year:'800'});await v.says('cs-star',/Too long ago/);assert.ok(await page.isHidden('#cs-keep'));await page.click('#cs-again');
  await page.fill('#cs-f-q','my lai');await page.click('#cs-hits button');await v.says('cs-for',/My Lai.*March 16, 1968/);assert.equal(await page.getAttribute('#cs-record','href'),'events/my-lai-massacre.html');assert.ok(existsSync(join(home,'events/my-lai-massacre.html')));await page.click('#cs-day');await v.says('cs-stands',/sky over S/);assert.ok(!/Rosa|1968/.test(page.url()),'nothing written goes into the address');
  await page.keyboard.press('Escape');assert.equal(await page.locator('.cs-sheet:visible').count(),0);assert.equal(await page.evaluate(()=>document.activeElement.id),'cs-remember');await page.click('#cs-back');
  // sitting: the rest of the page steps back, a star speaks, Escape ends it
  await page.click('#cs-sit');await page.click('.cs-choice label:has([value=night]) >> nth=0');await page.click('#cs-sit-form .cs-go');assert.ok(await page.isHidden('.cs-bar'));const from=await page.evaluate(()=>celestialSanctuary.S.d);await v.says('cs-line',/light tonight left around \d{4}\./);assert.ok(await page.evaluate(d=>celestialSanctuary.S.d>d+.005,from),'the night passes');await page.keyboard.press('Escape');await page.waitForSelector('.cs-bar:visible');assert.equal(await page.evaluate(()=>celestialSanctuary.S.sit),null);
  await page.click('#cs-sit');await page.click('#cs-sit-form .cs-go');await page.evaluate(()=>{celestialSanctuary.S.sit.past=299.8;});await v.says('cs-line',/That was 5 minutes/);await v.close();
  // on a phone, in Spanish, by day: the coming night, and nothing wider than the screen
  v=await open({size:[390,844],lang:'es',hasTouch:true,hash:'#event=my-lai-massacre',kept:{place:{en:'Auckland',es:'Auckland',lat:-36.85,lon:174.76,zone:'Pacific/Auckland'}}});await v.says('cs-light',/Su luz ha viajado/);await v.says('cs-stands',/Desde Auckland/);assert.ok(await v.page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));const box=await v.page.locator('#cs-view').boundingBox(),sh=await v.page.locator('#cs-sheet-remember').boundingBox();assert.ok(box.y+box.height<=sh.y+2,'the sky stays in view above the sheet');await v.close();
  // when the browser refuses to save, that is said and nothing is shown as kept
  v=await open();await v.page.evaluate(()=>{Storage.prototype.setItem=()=>{throw new Error('full');};});await v.page.click('#cs-remember');await v.page.fill('#cs-f-year','1990');await v.page.click('#cs-form .cs-go');await v.page.click('#cs-keep');await v.says('cs-note',/did not let us save/);assert.equal(await v.page.textContent('#cs-count'),'');await v.close();
  // without data, and without a script
  v=await open({fails:true,routes:p=>p.route('**/lights.json*',r=>r.abort())});await v.page.waitForSelector('body[data-failed]');assert.ok(await v.page.isVisible('#cs-status'));assert.ok(await v.page.isVisible('.cs-stars'));await v.close();
  v=await open({fails:true,javaScriptEnabled:false});assert.ok(await v.page.locator('.cs-stars tbody tr').count()>15);assert.ok(await v.page.isHidden('.cs-bar'));await v.close();
 },
 // Age of Discovery: a bench is chosen, set, run and dragged; all ten draw in every setting; and the texts stand without data or script
 async discovery(){
  const path='age-of-discovery.html',open=async(o={})=>{const v=await visit({path,reducedMotion:'reduce',...o});if(!o.fails)await v.page.waitForSelector('body[data-ready]');return v;},S=p=>p.evaluate(()=>({bench:ageOfDiscovery.S.bench.id,choice:ageOfDiscovery.S.choice?.id,v:ageOfDiscovery.S.v}));
  let v=await open(),{page}=v;assert.equal((await S(page)).bench,'shadow');await v.says('tt-at',/^June 26, 240 BCE, 09:30/);assert.equal(await page.locator('.tt-case:visible').count(),1);
  // to noon with the keys, then Syene: the sun stands overhead
  await page.focus('#tt-slide');for(let i=0;i<150;i++)await page.keyboard.press('ArrowRight');await v.says('tt-numbers',/one 48th/);await page.click('#ad-choices [data-choice=syene]');await v.says('tt-numbers',/almost none/);assert.equal(await page.getAttribute('#ad-choices [data-choice=syene]','aria-pressed'),'true');assert.match(await page.textContent('#tt-tell'),/Shadow: 0\.4/);
  // it runs, it can be dragged, and the arrows move the instrument itself
  await page.click('[data-case=venus]');assert.equal(new URL(page.url()).hash,'#venus');await page.click('#tt-play');await page.waitForFunction(()=>ageOfDiscovery.S.v>4);await page.click('#tt-play');const box=await page.locator('#tt-view').boundingBox(),was=(await S(page)).v,x=box.x+box.width/3,y=box.y+box.height/2;
  await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+box.width/3,y,{steps:5});await page.mouse.up();near((await S(page)).v-was,50,3,'a drag over a third of the picture');await page.focus('#tt-view');const mid=(await S(page)).v;await page.keyboard.press('ArrowLeft');assert.ok((await S(page)).v<mid);
  // the sextant gives a latitude only when the sun touches the sea
  await page.click('[data-case=sextant]');await v.says('tt-numbers',/not yet/);await page.evaluate(()=>ageOfDiscovery.setTo(50.12));await v.says('tt-numbers',/18\.3° north/);
  // every bench draws at both ends and in the middle of its slider, in every setting
  const sweep=async p=>{for(const [id,from,to,choices] of await p.evaluate(()=>ageOfDiscovery.list.map(b=>[b.id,b.slide.from,b.slide.to,b.choices.map(c=>c.id)]))){await p.click(`[data-case=${id}]`);for(const c of choices.length?choices:[null])for(const at of [from,(from+to)/2,to]){if(c)await p.click(`#ad-choices [data-choice=${c}]`);await p.evaluate(at=>ageOfDiscovery.setTo(at),at);await p.waitForTimeout(60);const bad=await p.evaluate(()=>/NaN|undefined|Infinity/.exec(document.querySelector('#tt-view svg').outerHTML)?.[0]||/NaN|undefined|Infinity|∞/.exec(document.getElementById('tt-numbers').textContent+document.getElementById('tt-at').textContent)?.[0]||'');assert.equal(bad,'',`${id} ${c} at ${at}`);}assert.equal(await p.locator('.tt-case:visible').getAttribute('id'),'case-'+id);}};await sweep(page);await v.close();
  // on a phone, in Spanish, nothing is wider than the screen
  v=await open({size:[390,844],lang:'es',hasTouch:true,hash:'#leavitt'});assert.equal((await S(v.page)).bench,'leavitt');await v.says('tt-at',/^Estrella 842/);await sweep(v.page);assert.ok(await v.page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await v.close();
  // without data, and without a script, every discovery can still be read
  v=await open({fails:true,routes:p=>p.route('**/benches.json*',r=>r.abort())});await v.page.waitForSelector('body[data-failed]');assert.ok(await v.page.isVisible('#tt-status'));assert.equal(await v.page.locator('.tt-case:visible').count(),10);await v.close();
  v=await open({fails:true,javaScriptEnabled:false});assert.equal(await v.page.locator('.tt-case:visible').count(),10);await v.close();
 },
 // The Sky Laboratory: guess, change, solve, and read the answer; every experiment at the ends of all its sliders; readable when nothing moves
 async laboratory(){
  const path='sky-laboratory.html',open=async(o={})=>{const v=await visit({path,reducedMotion:'reduce',...o});if(!o.fails)await v.page.waitForSelector('body[data-ready]');return v;},shown=p=>p.locator('.tt-case:visible'),answer=p=>p.evaluate(()=>document.querySelector('.tt-case:not([hidden]) .lab-answer').open);
  const solve=(p,i)=>p.evaluate(i=>{const {S,put,tell}=skyLaboratory,s=S.x.tasks[i].solve;for(const k in s)if(k==='on'||k==='choice')S.set[k]=s[k];else put(k,s[k]);tell();},i);
  let v=await open(),{page}=v;assert.equal(await shown(page).getAttribute('id'),'case-moon');assert.equal(await answer(page),false);await v.says('lab-now',/^Move the moon until it is full/);await v.says('lab-count',/Task 1 of 3/);
  // a wrong guess is not corrected before the experiment has been done, or the answer opened
  await page.click('.tt-case:visible .lab-guess label >> nth=0');assert.equal(await answer(page),false);
  await page.focus('#lab-day');for(let i=0;i<118;i++)await page.keyboard.press('ArrowRight');await v.says('lab-now',/^Make a half moon/);await v.says('lab-news',/Task 1 done/);assert.match(await page.getAttribute('#lab-day','aria-valuetext'),/^14\.8$/);assert.match(await page.textContent('#tt-tell'),/full moon/);
  await solve(page,1);await v.says('lab-now',/^Find the moon/);await solve(page,2);await v.says('lab-news',/All three done/);assert.equal(await answer(page),true);assert.match(await page.textContent('.tt-case:visible .lab-verdict'),/You guessed: “The earth’s shadow/);assert.equal(await page.locator('.tt-case:visible .lab-tasks .done').count(),3);
  // buttons switch gases on and off; a light is read when every line has a partner and none is left over
  await page.click('[data-case=lines]');assert.equal(new URL(page.url()).hash,'#lines');await page.click('[data-toggle=Hg]');await v.says('tt-numbers',/5 of 7/);await page.click('[data-toggle=Na]');await v.says('lab-now',/^Light 2/);await page.click('[data-toggle=Hg]');assert.equal(await page.getAttribute('[data-toggle=Hg]','aria-pressed'),'false');
  await page.click('#lab-reset');await v.says('tt-numbers',/0 of 7/);await v.says('lab-now',/^Light 2/);
  // it runs and stops; another experiment keeps what was set
  await page.click('[data-case=loops]');await page.click('#tt-play');await page.waitForFunction(()=>skyLaboratory.S.set.day>120);await page.click('#tt-play');const day=await page.evaluate(()=>skyLaboratory.S.set.day);await page.click('[data-choice=still]');await v.says('tt-numbers',/never/);await page.click('[data-case=gravity]');await page.click('[data-case=loops]');assert.equal(await page.evaluate(()=>skyLaboratory.S.set.day),day);assert.equal(await page.getAttribute('[data-choice=still]','aria-pressed'),'true');
  // every control at both ends and in the middle, together with the others at their starts and their ends
  const sweep=async p=>{const bad=await p.evaluate(async()=>{const {S,list,choose,put,tell}=skyLaboratory,out=[];for(const x of list){choose(x);const sets=[];for(const s of x.sliders)for(const v of [s.from,(s.from+s.to)/2,s.to])sets.push([[s.id,v]]);for(const e of ['from','to'])sets.push(x.sliders.map(s=>[s.id,s[e]]));for(const c of x.choices||[null])for(const set of sets){for(const s of x.sliders)put(s.id,s.at);if(c)S.set.choice=c.id;if(x.toggles)S.set.on=x.toggles.map(t=>t.id);for(const [k,v] of set)put(k,v);tell();const m=/NaN|undefined|Infinity|∞/.exec(document.querySelector('#tt-view svg').outerHTML+document.getElementById('tt-numbers').textContent+document.getElementById('lab-sliders').textContent);if(m)out.push(`${x.id} ${c?.id||''} ${JSON.stringify(set)}: ${m[0]}`);}if(document.documentElement.scrollWidth>innerWidth)out.push(x.id+' is wider than the screen');}return out;});assert.deepEqual(bad,[]);};await sweep(page);await v.close();
  // on a phone, in Spanish: the controls are large enough for a finger
  v=await open({size:[390,844],lang:'es',hasTouch:true,hash:'#telescope'});assert.equal(await shown(v.page).getAttribute('id'),'case-telescope');await v.says('lab-now',/^Haz que aumente 20 veces/);for(const b of await v.page.locator('.lab-deck button:visible,#lab-sliders input,.lab-guess label:visible').all())assert.ok((await b.boundingBox()).height>=43.5);await sweep(v.page);await v.close();
  // without data, and without a script, every question, answer and source can still be read
  v=await open({fails:true,routes:p=>p.route('**/experiments.json*',r=>r.abort())});await v.page.waitForSelector('body[data-failed]');assert.ok(await v.page.isVisible('#tt-status'));await v.close();
  v=await open({fails:true,javaScriptEnabled:false});assert.equal(await shown(v.page).count(),8);assert.equal(await v.page.locator('.lab-answer[open]').count(),8);await v.close();
 },
 // Beyond Earth: the flight, its stops, the experiment at each, and all of it readable when nothing moves
 async beyond(){
  const path='beyond-earth.html',open=async(o={})=>{const v=await visit({path,reducedMotion:'reduce',...o});if(!o.fails)await v.page.waitForSelector('body[data-ready]');return v;},S=p=>p.evaluate(()=>({stop:beyondEarth.S.stop.id,mode:beyondEarth.S.mode,choice:beyondEarth.S.choice?.id,v:beyondEarth.S.v,look:beyondEarth.space.look}));
  let v=await open(),{page}=v;assert.equal((await S(page)).stop,'cannon');await v.says('tt-at',/^Above the earth$/);await v.says('tt-numbers',/26,300 km/);assert.equal(await page.locator('.tt-case:visible').count(),1);
  // the earth itself is drawn, and by day it has colors
  await page.waitForFunction(()=>beyondEarth.space.pictures.earth);await page.waitForTimeout(200);const blue=await page.evaluate(()=>{const c=document.querySelector('#tt-view canvas'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i+2]>70&&d[i+2]>d[i]*1.3)n++;return n/(d.length/4);});assert.ok(blue>.02,'the blue earth '+blue);
  // a stop is reached by its name, the slider flies, and the words follow the distance
  await page.click('[data-case=s2]');assert.equal(new URL(page.url()).hash,'#s2');await v.says('tt-at',/^The Milky Way$/);await page.focus('#tt-slide');await page.keyboard.press('End');await v.says('tt-at',/^The edge/);assert.equal((await S(page)).stop,'relic');await page.keyboard.press('Home');assert.equal((await S(page)).stop,'cannon');
  // a drag turns space and leaves the distance alone; the arrows turn it too; the page itself stays
  const box=await page.locator('#tt-view').boundingBox(),x=box.x+box.width/3,y=box.y+box.height/2,was=await S(page);await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+100,y,{steps:4});await page.mouse.up();let is=await S(page);near(was.look.lon-is.look.lon,30,2,'a drag of 100 points');assert.equal(is.v,was.v);await page.focus('#tt-view');await page.keyboard.press('ArrowUp');await page.waitForFunction(v=>beyondEarth.S.v>v,was.v);assert.deepEqual(await page.evaluate(()=>[scrollY,visualViewport.scale]),[0,1]);
  // the experiment opens from the text, is set, and has an address of its own
  await page.click('[data-case=cannon]');await page.click('.tt-case:visible .be-go');assert.equal(new URL(page.url()).hash,'#cannon/try');assert.equal((await S(page)).mode,'measure');await v.says('tt-numbers',/falls down/);await page.evaluate(()=>beyondEarth.setTo(7.9));await v.says('tt-numbers',/never lands/);await page.click('#ad-choices [data-choice=moon]');await v.says('tt-numbers',/never returns/);assert.equal(await page.getAttribute('#ad-choices [data-choice=moon]','aria-pressed'),'true');
  await page.click('[data-mode=fly]');assert.equal((await S(page)).mode,'fly');assert.equal(await page.locator('#ad-choices button').count(),0);
  // it runs and stops
  await page.click('[data-case=voyager]');await page.click('[data-mode=measure]');await page.evaluate(()=>beyondEarth.setTo(2000));await page.click('#tt-play');await page.waitForFunction(()=>beyondEarth.S.v>2002);await page.click('#tt-play');const rest=(await S(page)).v;await page.waitForTimeout(250);assert.equal((await S(page)).v,rest);
  // every experiment draws at both ends and in the middle of its slider, in every setting, and space draws all the way
  const sweep=async p=>{for(const [id,from,to,choices] of await p.evaluate(()=>beyondEarth.list.map(b=>[b.id,b.slide.from,b.slide.to,b.choices.map(c=>c.id)]))){const bad=await p.evaluate(([id,from,to,choices])=>{const B=beyondEarth;B.go(B.list.find(s=>s.id===id),true,true);const out=[];for(const c of choices.length?choices:[null])for(const at of [from,(from+to)/2,to]){if(c)B.pick(c);B.setTo(at);B.show();const t=/NaN|undefined|Infinity|∞/.exec(document.querySelector('#be-bench').innerHTML+document.getElementById('tt-numbers').textContent+document.getElementById('tt-at').textContent);if(t||!document.querySelector('#be-bench svg').children.length)out.push([c,at,t?.[0]]);}return out;},[id,from,to,choices]);assert.deepEqual(bad,[],id);assert.equal(await p.locator('.tt-case:visible').getAttribute('id'),'case-'+id);}
   const lost=await p.evaluate(()=>{const B=beyondEarth,out=[];B.mode('fly');for(let v=7.5;v<27;v+=.75){B.setTo(v);B.show();const c=document.querySelector('#tt-view canvas'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let lit=0;for(let i=0;i<d.length;i+=16)if(d[i]+d[i+1]+d[i+2]>150)lit++;if(lit<20||/NaN|undefined|Infinity/.test(document.querySelector('.be-lines').outerHTML+document.getElementById('tt-numbers').textContent))out.push([v,lit]);}return out;});assert.deepEqual(lost,[],'something to see at every distance');};await sweep(page);await v.close();
  // when motion is welcome, a stop is flown to, and the experiment waits for the arrival
  v=await open({reducedMotion:'no-preference'});await v.page.click('[data-case=echo]');const passed=await v.page.evaluate(()=>new Promise(r=>{const from=beyondEarth.S.v,to=beyondEarth.S.stop.view.log;let between=false;const f=()=>{const {v,flight}=beyondEarth.S;if(v>from+.1&&v<to-.1)between=true;flight?requestAnimationFrame(f):r([between,v===to]);};f();}));assert.deepEqual(passed,[true,true]);await v.close();
  // on a phone, in Spanish, an address leads to the experiment, and nothing is wider than the screen
  v=await open({size:[390,844],lang:'es',hasTouch:true,hash:'#lamp/try'});assert.deepEqual((({stop,mode})=>[stop,mode])(await S(v.page)),['lamp','measure']);await v.says('tt-numbers',/veces más brillante/);await sweep(v.page);assert.ok(await v.page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await v.close();
  // without data, and without a script, every stop can still be read
  v=await open({fails:true,routes:p=>p.route('**/stops.json*',r=>r.abort())});await v.page.waitForSelector('body[data-failed]');assert.ok(await v.page.isVisible('#tt-status'));assert.equal(await v.page.locator('.tt-case:visible').count(),10);await v.close();
  v=await open({fails:true,javaScriptEnabled:false});assert.equal(await v.page.locator('.tt-case:visible').count(),10);assert.equal(await v.page.locator('.be-go:visible').count(),0);await v.close();
 },
 // Sky Through Time: a record is chosen, tested, run and turned; its address leads back to it; and it can be read when nothing moves
 async through(){
  const path='sky-through-time.html',open=async(o={})=>{const v=await visit({path,reducedMotion:'reduce',...o});if(!o.fails)await v.page.waitForSelector('body[data-ready]');return v;},S=p=>p.evaluate(()=>({record:skyThroughTime.S.record.id,reading:skyThroughTime.S.reading.id,d:skyThroughTime.S.d,held:skyThroughTime.S.held,k:[skyThroughTime.scene.look.az,skyThroughTime.scene.look.fov]}));
  let v=await open(),{page}=v;assert.equal((await S(page)).record,'assyria');await v.says('tt-at',/^June 15, 763 BCE, 10:37$/);await v.says('tt-numbers',/Sun covered\s*96%/);assert.ok(await page.isVisible('#tt-doubt'),'an old clock is called unsure');assert.equal(await page.locator('.tt-case:visible').count(),1);
  await page.click('[data-reading=other]');await v.says('tt-numbers',/6\d%/);await v.says('tt-at',/809 BCE/);assert.match(page.url(),/#assyria\/other$/);assert.equal(await page.locator('.tt-case:visible .tt-readings p:visible').count(),1,'only the reading that is tried is explained');
  await page.focus('#tt-slide');await page.keyboard.press('Home');await v.says('tt-numbers',/[0-9]%/);const early=await S(page);await page.click('#tt-play');await page.waitForFunction(d=>skyThroughTime.S.d>d+.002,early.d);await page.click('#tt-play');const stop=(await S(page)).d;await page.waitForTimeout(300);assert.equal((await S(page)).d,stop,'and stops again');
  await page.click('#tt-near');await page.waitForFunction(()=>skyThroughTime.scene.look.fov<3);const box=await page.locator('#tt-view').boundingBox(),x=box.x+box.width/2,y=box.y+box.height*.45;await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+120,y,{steps:4});await page.mouse.up();assert.equal((await S(page)).held,false);const k=(await S(page)).k;await page.mouse.wheel(0,400);assert.ok((await S(page)).k[1]>k[1]);assert.deepEqual(await page.evaluate(()=>[scrollY,visualViewport.scale]),[0,1],'the page itself stays');await page.click('#tt-back');assert.equal((await S(page)).held,true);assert.ok(!await page.isVisible('#tt-back'));
  // Every record opens, and shows the numbers that its text is built on
  for(const id of await page.evaluate(()=>skyThroughTime.list.map(r=>r.id))){await page.click(`[data-case=${id}]`);assert.equal((await S(page)).record,id);assert.ok(await page.isVisible(`#tt-h-${id}`));await page.waitForFunction(()=>[...document.querySelectorAll('#tt-numbers dd')].every(e=>e.textContent));}
  await page.click('[data-case=caesar]');await v.says('tt-at',/^44 BCE$/);await v.says('tt-numbers',/12\.0°/);await page.click('[data-reading=giza]:visible');await v.says('tt-numbers',/0\.1°/);await v.close();
  v=await open({hash:'#crucifixion/noon',lang:'es',size:[390,780],hasTouch:true});await v.says('tt-numbers',/Sol cubierto\s*0%/);await v.says('tt-numbers',/bajo el horizonte/);assert.ok(await v.page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'nothing sticks out on a phone');await v.page.locator('[data-reading=evening]:visible').scrollIntoViewIfNeeded();assert.ok((await v.page.locator('#tt-view').boundingBox()).y>=-1,'on a phone the sky stays in view beside the readings');assert.equal(await v.page.locator('.tt-case:visible h2').textContent(),'La oscuridad en la crucifixión');await v.close();
  v=await open({fails:true,routes:p=>p.route('**/records.json*',r=>r.abort())});await v.page.waitForSelector('body[data-failed]');assert.ok(await v.page.isVisible('#tt-status'));assert.equal(await v.page.locator('.tt-case:visible').count(),11,'without the sky every record is there to read');await v.close();
  v=await open({fails:true,javaScriptEnabled:false});assert.equal(await v.page.locator('.tt-case:visible').count(),11);assert.ok(await v.page.isVisible('.tt-verdict >> nth=10'));await v.context.close();
 },
 // The Sacred Sky: a thing is chosen, then a people; the sky takes their place, hour, lines and names; the address leads back; and it can be read when nothing moves
 async sacred(){
  const path='sacred-sky.html',open=async(o={})=>{const v=await visit({path,reducedMotion:'reduce',...o});if(!o.fails)await v.page.waitForSelector('body[data-ready]');return v;},S=p=>p.evaluate(()=>({thing:sacredSky.S.thing.id,voice:sacredSky.S.voice.id,d:sacredSky.S.d,held:sacredSky.S.held,lat:sacredSky.scene.at.lat,drawn:sacredSky.scene.drawn?.length??null}));
  let v=await open(),{page}=v;assert.equal((await S(page)).voice,'matariki');await v.says('tt-place',/Wellington/);await v.says('tt-numbers',/Matariki\s*7° up/);assert.equal(await page.locator('.ss-voice:visible').count(),1,'one people speaks at a time');
  await page.click('[data-voice=hesiod]');await v.says('tt-at',/700 BCE/);await v.says('tt-numbers',/Daughters of Atlas/);assert.match(page.url(),/#pleiades\/hesiod$/);assert.equal(await page.getAttribute('[data-voice=hesiod]','aria-expanded'),'true');assert.equal(await page.getAttribute('[data-voice=matariki]','aria-expanded'),'false');
  const a=await S(page);await page.focus('#tt-slide');await page.keyboard.press('Home');await v.says('tt-numbers',/Daughters of Atlas\s*\d+° (up|below)/);assert.equal(Math.round(a.d-(await S(page)).d),60,'this slider goes through the year, always at the same hour');
  await page.click('[data-case=dipper]');await page.click('[data-voice=muin]');assert.equal((await S(page)).drawn,2,'the lines are those of the people who speak');await page.click('#ss-west');assert.equal((await S(page)).drawn,null);assert.equal(await page.getAttribute('#ss-west','aria-pressed'),'true');await page.click('[data-voice=carriage]');assert.equal((await S(page)).drawn,2,'and come back with the next people');
  await page.click('#tt-play');await page.waitForFunction(d=>sacredSky.S.d>d+.002,(await S(page)).d);await page.click('#tt-play');const box=await page.locator('#tt-view').boundingBox(),x=box.x+box.width/2,y=box.y+box.height*.45;await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+120,y,{steps:4});await page.mouse.up();assert.equal((await S(page)).held,false);await page.click('#tt-back');assert.equal((await S(page)).held,true);
  // Every voice opens, stands where its text says, and shows its numbers
  for(const [t,id,lat] of await page.evaluate(()=>sacredSky.list.flatMap(t=>t.voices.map(v=>[t.id,v.id,v.place.lat])))){if((await S(page)).thing!==t)await page.click(`[data-case=${t}]`);if((await S(page)).voice!==id)await page.click(`[data-voice=${id}]`);await page.waitForFunction(lat=>sacredSky.scene.at.lat===lat,lat);assert.ok(await page.isVisible(`#voice-${id}`));await page.waitForFunction(()=>[...document.querySelectorAll('#tt-numbers dd')].every(e=>e.textContent));}
  await v.close();
  v=await open({hash:'#milky-way/mayu',lang:'es',size:[390,780],hasTouch:true});await v.says('tt-numbers',/Los ojos de la llama/);assert.ok(await v.page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'nothing sticks out on a phone');assert.equal(await v.page.locator('.tt-case:visible h2').textContent(),'La Vía Láctea');await v.close();
  v=await open({fails:true,routes:p=>p.route('**/sacred.json*',r=>r.abort())});await v.page.waitForSelector('body[data-failed]');assert.ok(await v.page.isVisible('#tt-status'));assert.equal(await v.page.locator('.ss-voice:visible').count(),25,'without the sky every people can be read');await v.close();
  v=await open({fails:true,javaScriptEnabled:false});assert.equal(await v.page.locator('.ss-voice:visible').count(),25);await v.context.close();
 },
 // Mouse: dragging turns the sky under the hand, the wheel zooms on what lies under it, and the page itself never grows or scrolls
 async move(){
  const v=await visit(),{page}=v,box=await page.locator('#ob-view').boundingBox(),x=box.x+box.width/2,y=box.y+box.height*.45;
  const l=await light(page,'#ob-view');assert.ok(l.dots>150&&l.mean<90,'a dark sky with stars in it '+JSON.stringify(l));
  const a=await v.look();await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+90,y,{steps:4});await page.mouse.move(x+180,y,{steps:4});await page.waitForTimeout(200);await page.mouse.up();await v.still();const b=await v.look();
  assert.ok(turn(a.az,b.az)>8,'a drag turns the sky');assert.ok(((a.az-b.az)%360+360)%360<180,'and the sky follows the hand');assert.equal(await v.card(),null,'a drag chooses nothing');
  const at=()=>page.evaluate(([x,y])=>{const r=document.getElementById('ob-view').getBoundingClientRect();return sky.scene.look.unproject(x-r.left,y-r.top);},[x+150,y+40]),before=await at();
  await page.mouse.move(x+150,y+40);for(let i=0;i<4;i++)await page.mouse.wheel(0,-120);await v.still();const after=await at(),c=await v.look();assert.ok(c.fov<b.fov*.7,'the wheel comes closer');assert.ok(Math.hypot(...before.map((q,i)=>q-after[i]))<.02,'what lies under the pointer stays there');
  await page.keyboard.down('Control');await page.mouse.wheel(0,-100);await page.keyboard.up('Control');await v.still();assert.ok((await v.look()).fov<c.fov,'and so does a pinch on a trackpad');assert.deepEqual(await page.evaluate(()=>[scrollY,visualViewport.scale]),[0,1],'the page itself stayed as it was');
  for(let i=0;i<60;i++)await page.mouse.wheel(0,600);await v.still();assert.ok((await v.look()).fov<=200,'it stops when all is in view');
  await page.evaluate(()=>sky.choose({type:'body',id:'moon'}));await page.click('#ob-closer');await page.waitForFunction(()=>sky.scene.look.fov<3);await v.still();assert.equal(await page.getAttribute('#ob-follow','aria-pressed'),'true');
  await page.evaluate(()=>sky.scene.look.fov);assert.match(await page.textContent('#ob-facts'),/km/);await page.click('#ob-shut');assert.equal(await v.card(),null);await v.close();
 },
 // Everything that a mouse can do, with keys
 async keys(){
  const v=await visit(),{page}=v;await page.focus('#ob-view');const a=await v.look();
  await page.keyboard.press('ArrowRight');await v.still();const b=await v.look();assert.ok(((b.az-a.az)%360+360)%360<90&&b.az!==a.az);await page.keyboard.press('ArrowUp');assert.ok((await v.look()).alt>b.alt);await page.keyboard.press('+');assert.ok((await v.look()).fov<a.fov);
  await v.until(()=>/^Looking /.test(document.getElementById('ob-tell').textContent));
  const d=await v.d();await page.keyboard.press('.');near(await v.d()-d,1/24,1e-3,'a step is an hour');await page.keyboard.press(',');near(await v.d(),d,1e-4,'and back');
  await page.keyboard.press(' ');await v.until(d=>sky.S.d>d+5e-6,d);assert.equal(await page.getAttribute('#ob-play','aria-label'),'Stop time');await page.keyboard.press(' ');const e=await v.d();await page.waitForTimeout(400);assert.equal(await v.d(),e,'space stops time');
  await page.keyboard.press('/');assert.ok(await page.isVisible('#ob-sheet-find'));await page.keyboard.press('Escape');assert.ok(!await page.isVisible('#ob-sheet-find'));assert.equal(await page.evaluate(()=>document.activeElement.id),'ob-find','Escape goes back to the button');
  await page.focus('#ob-view');await page.keyboard.press('d');assert.ok(await page.isVisible('#ob-sheet-when'));await page.keyboard.press('Escape');await page.focus('#ob-view');await page.keyboard.press('l');assert.ok(await page.isVisible('#ob-sheet-layers'));await page.keyboard.press('Escape');
  await page.evaluate(()=>{const w={type:'star',id:0},s=sky.scene.seen(sky.scene.spot(w));sky.scene.look.az=Math.atan2(s[0],s[1])*180/Math.PI;sky.scene.look.alt=Math.asin(s[2])*180/Math.PI;sky.scene.layers.ground=false;sky.scene.look.fov=20;});await page.focus('#ob-view');await page.keyboard.press('c');assert.equal(await v.card(),'star:0','C names what stands in the middle');assert.equal(await page.textContent('#ob-name'),'Sirius');
  await page.keyboard.press('Escape');assert.equal(await v.card(),null);await page.keyboard.press('n');near(await v.d(),await page.evaluate(()=>Date.now()/864e5-10957.5),1e-3,'N is now');await v.close();
 },
 // Fingers on a phone: one turns, two zoom, a tap names. Nothing hangs over the edge, and buttons are large enough
 async touch(){
  const v=await visit({size:[390,780],hasTouch:true,isMobile:true,deviceScaleFactor:2}),{page}=v,cdp=await v.context.newCDPSession(page),t=(type,...p)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:p.map(([x,y],id)=>({x,y,id}))});
  const a=await v.look();await t('touchStart',[250,300]);for(const x of [220,190,150])await t('touchMove',[x,300]);await page.waitForTimeout(150);await t('touchEnd');await v.still();const b=await v.look();assert.ok(turn(a.az,b.az)>5,'one finger turns');near(b.fov,a.fov,.01,'and does not zoom');
  await t('touchStart',[170,300],[220,300]);for(const w of [40,70,110])await t('touchMove',[195-w,300],[195+w,300]);await t('touchEnd');await v.still();const c=await v.look();assert.ok(c.fov<b.fov*.5,'two fingers zoom '+c.fov);assert.equal(await page.evaluate(()=>visualViewport.scale),1,'the page does not');
  const p=await page.evaluate(()=>{const s=sky.scene;sky.choose(null);s.layers.ground=false;const v=s.seen(s.spot({type:'star',id:0}));s.look.az=Math.atan2(v[0],v[1])*180/Math.PI+4;s.look.alt=Math.asin(v[2])*180/Math.PI;s.look.fov=30;s.look.clean();const q=s.look.project(v,s.look.axes()),r=document.getElementById('ob-view').getBoundingClientRect();return [q[0]+r.left,q[1]+r.top];});
  await t('touchStart',[p[0]+6,p[1]+5]);await t('touchEnd');await v.until(()=>sky.S.card?.id===0);assert.equal(await page.textContent('#ob-name'),'Sirius');
  for(const w of [320,390]){await page.setViewportSize({width:w,height:700});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),w+' px: nothing hangs over the edge');}
  const small=await page.evaluate(()=>[...document.querySelectorAll('#ob-stage button')].filter(b=>b.offsetParent&&(b.offsetWidth<40||b.offsetHeight<36)).map(b=>b.id||b.textContent+' '+b.offsetWidth+'x'+b.offsetHeight));assert.deepEqual(small,[],'large enough for a finger');await v.close();
 },
 async find(){
  const v=await visit(),{page}=v;await page.click('#ob-find');await page.fill('#ob-q','jup');assert.equal(await page.textContent('#ob-hits li:first-child b'),'Jupiter');await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');assert.equal(await v.card(),'body:jupiter');await v.still();
  await page.click('#ob-find');await page.fill('#ob-q','betelgeuse');await page.click('#ob-hits li:first-child');await v.still();assert.equal(await page.textContent('#ob-name'),'Betelgeuse');
  const off=await page.evaluate(()=>{const s=sky.scene,q=s.look.project(s.seen(s.spot(sky.S.card)),s.look.axes());return q&&Math.abs(q[0]/s.w-.5);});assert.ok(off<.2,'what was found stands in the middle '+off);
  await page.click('#ob-find');await page.fill('#ob-q','xyzzy');assert.ok(await page.isVisible('#ob-nohit'));await page.keyboard.press('Escape');await v.close();
  const w=await visit({hash:'#see=saturn'});assert.equal(await w.card(),'body:saturn','a link can point at a planet');await w.close();
 },
 // A place and a date by hand: old calendars, days that never were, nonsense, a shared place, and a visit that is remembered
 async when(){
  const v=await visit(),{page}=v,put=async o=>{for(const [k,x] of Object.entries(o)){const e=page.locator('#ob-f-'+k);if(await e.evaluate(e=>e.tagName)==='SELECT')await e.selectOption(x);else await e.fill(x);}await page.click('#ob-form button:not([type=button])');};
  await page.click('#ob-when');await put({place:'Athens',day:'15',month:'3',year:'44',era:'bce',time:'06:00'});assert.ok(!await page.isVisible('#ob-sheet-when'));await v.says('ob-date',/44 BCE/);await v.says('ob-at',/Athens/);
  await page.click('#ob-when');await put({day:'10',month:'10',year:'1582',era:'ce'});assert.match(await page.textContent('#ob-f-say'),/do not exist/);await put({day:'31',month:'2',year:'2000'});assert.match(await page.textContent('#ob-f-say'),/no such day/);await put({day:'1',year:'9999'});assert.match(await page.textContent('#ob-f-say'),/3000/);
  await put({year:'2700',era:'bce',day:'1'});await page.waitForSelector('#ob-doubt');
  await page.click('#ob-when');await put({lat:'95'});assert.match(await page.textContent('#ob-f-say'),/Latitude/);await put({lat:'-33.9',lon:'18.4',year:'2030',era:'ce'});await v.says('ob-at',/33.90° S/);
  await page.reload();await page.waitForSelector('body[data-ready]');await v.says('ob-at',/33.90° S/);assert.deepEqual(await page.evaluate(()=>[Object.keys(localStorage).filter(k=>/observ/.test(k)),document.cookie]),[['oa-observatory'],''],'in this browser alone');await v.close();
  const g=await visit({geolocation:{latitude:40.7128,longitude:-74.006},permissions:['geolocation']});await g.page.click('#ob-when');await g.page.click('#ob-f-here');await g.until(()=>document.getElementById('ob-f-lat').value==='40.70');await g.page.click('#ob-form button:not([type=button])');assert.deepEqual((await g.page.evaluate(()=>[sky.S.place.lat,sky.S.place.lon])),[40.7,-74],'only as exact as a town');await g.close();
  const n=await visit();await n.page.click('#ob-when');await n.page.click('#ob-f-here');await n.until(()=>/did not share/.test(document.getElementById('ob-f-say').textContent));await n.close();
 },
 async time(){
  const v=await visit(),{page}=v,d=await v.d();for(const [i,least,most] of [[1,.0002,.2],[3,.99,60],[4,365,9000]]){await page.evaluate(d=>sky.setTime(d),d);await page.selectOption('#ob-speed',String(i));await page.click('#ob-play');await v.until(([d,l])=>sky.S.d>d+l,[d,least]);await page.click('#ob-play');const gone=await v.d()-d;assert.ok(gone<most,`speed ${i}: ${gone} days`);if(i>2)near(gone,Math.round(gone),1e-6,'whole days, so that night stays night');}
  await page.click('#ob-fwd');await page.click('#ob-back');await page.evaluate(()=>sky.setTime(1e9));await v.says('ob-date',/300[01]/);
  await page.click('#ob-now');near(await v.d(),await page.evaluate(()=>Date.now()/864e5-10957.5),1e-3,'back to now');await page.waitForSelector('#ob-now',{state:'hidden'});await v.close();
 },
 async layers(){
  const v=await visit({kept:{place:{en:'Rome',lat:41.9,lon:12.5,zone:'Europe/Rome'}}}),{page}=v;await page.click('#ob-layers');for(const k of await page.$$eval('[data-layer]',x=>x.map(e=>e.dataset.layer).filter(k=>k!=='flat'))){const was=await page.isChecked(`[data-layer="${k}"]`);await page.setChecked(`[data-layer="${k}"]`,!was);await page.waitForTimeout(60);await page.setChecked(`[data-layer="${k}"]`,was);}
  await page.setChecked('[data-layer="flat"]',true);await v.until(()=>sky.scene.flat);await page.keyboard.press('Escape');await page.waitForTimeout(400);const l=await light(page,'#ob-view');assert.ok(l.dots>80,'the sky without 3D has stars too '+JSON.stringify(l));await page.reload();await page.waitForSelector('body[data-ready]');assert.ok((await light(page,'#ob-view')).dots>80,'and is remembered');await v.close();
 },
 // Each moment that people wrote down opens from its link with its sources, and shows what it says
 async moments(){
  const all=JSON.parse(read('data/observatory/moments.json')),v=await visit({hash:'#moment='+all[0].id}),{page}=v;for(const m of all){await page.evaluate(id=>{location.hash='moment='+id;},m.id);await page.waitForFunction(t=>document.getElementById('ob-cap-title').textContent===t,m.title.en);assert.equal(await page.locator('#ob-cap-src a').count(),m.sources.length);await v.still();
   if(/^eclipse-/.test(m.id)){const dark=await page.evaluate(()=>{const s=sky.scene;return s.sunAlt>5&&s.all.sun.at.map((x,i)=>x/s.all.sun.dist).reduce((t,x,i)=>t+x*s.all.moon.at[i]/s.all.moon.dist,0);});assert.ok(Math.acos(dark)<.0012,m.id+': the moon covers the sun');}}
  await page.click('#ob-cap-shut');assert.ok(!await page.isVisible('#ob-caption'));await v.close();
 },
 // Said without a picture: a name for everything, the sky in words, no motion for those who asked for none
 async trust(){
  const v=await visit({reducedMotion:'reduce'}),{page}=v;assert.ok((await page.textContent('#ob-words')).length>80,'the sky in words');const bare=await page.evaluate(()=>[...document.querySelectorAll('#ob-stage button,#ob-stage input,#ob-stage select,#ob-view')].filter(e=>!e.closest('[hidden]')&&!(e.getAttribute('aria-label')||e.textContent.trim()||e.labels?.length)).map(e=>e.outerHTML.slice(0,80)));assert.deepEqual(bare,[],'everything has a name');
  await page.click('#ob-find');await page.fill('#ob-q','orion');await page.keyboard.press('Enter');const a=await v.look();await page.waitForTimeout(250);assert.deepEqual(await v.look(),a,'no glide when motion is not wanted');await v.close();
 },
 async fail(){
  const none=await visit({init:()=>{const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...a){return /webgl/.test(k)?null:g.call(this,k,...a);};}});assert.ok(await none.page.evaluate(()=>sky.scene.flat),'no graphics card: drawn without 3D');assert.ok((await light(none.page,'#ob-view')).dots>80);await none.close();
  const lost=await visit();await lost.page.evaluate(()=>{const c=[...document.querySelectorAll('#ob-view canvas,canvas#ob-view')].map(c=>c.getContext('webgl2')).find(Boolean);c.getExtension('WEBGL_lose_context').loseContext();});await lost.until(()=>sky.scene.flat);await lost.page.waitForTimeout(400);assert.ok((await light(lost.page,'#ob-view')).dots>80,'the graphics card stopped: the sky goes on');await lost.close();
  const net=await visit({fails:true,routes:p=>p.route('**/data/observatory/stars-1.bin*',r=>r.abort())});await net.page.waitForSelector('#ob-status:not([hidden])');assert.match(await net.page.textContent('#ob-status'),/could not be fetched/);await net.close();
  const far=await visit({fails:true,routes:p=>p.route('**/data/observatory/stars-2.bin*',r=>r.abort())});await far.page.waitForSelector('body[data-ready]');assert.ok((await light(far.page,'#ob-view')).dots>80,'without the faint stars the bright ones stay');await far.close();
  const js=await visit({javaScriptEnabled:false});const text=await js.page.innerText('main');assert.match(text,/Thuban/);assert.match(text,/JavaScript/i);await js.context.close();
 },
 async spanish(){
  const v=await visit({lang:'es',hash:'#moment=galileo-first-night'}),{page}=v;assert.equal(await page.getAttribute('html','lang'),'es');await v.says('ob-date',/enero/);const left=await page.evaluate(()=>[...document.querySelectorAll('[data-es]')].filter(e=>e.textContent!==e.dataset.es).length);assert.equal(left,0);await page.click('#ob-find');await page.fill('#ob-q','osa mayor');assert.ok(await page.locator('#ob-hits li').count()>0,'found by its Spanish name');await page.keyboard.press('Escape');await page.selectOption('#ob-lang','en');await page.waitForSelector('html[lang=en] body[data-ready]');await v.close();
 },
 // The film on the museum's stage: its skies are drawn, the same moment gives the same sky, and without a graphics card a drawing stands in
 async film(){
  const film=JSON.parse(read('data/museum/galileo.json')),skies=film.scenes.flatMap(s=>s.shots.map((x,i)=>[s,x,i]).filter(q=>q[1].type==='sky'));assert.ok(skies.length>=4);
  const go=async(v,s,at)=>{await v.page.evaluate(([scene,at])=>oaMuseum.go({scene,at},false),[s.id,at]);await v.page.waitForTimeout(900);};
  const v=await visit({path:'museum/galileo.html',size:[1100,760]});await v.page.waitForSelector('body[data-ready]');
  for(const [s,x] of skies){await go(v,s,x.at+.3);await v.page.waitForSelector('.mu-sky canvas');const l=await light(v.page,'#mu-stage');assert.ok(l.most>120&&l.dots>25,`${s.id} at ${x.at}: something to see `+JSON.stringify(l));}await v.close();
  const n=await visit({path:'museum/galileo.html',size:[390,780],init:()=>{const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...a){return /webgl/.test(k)?null:g.call(this,k,...a);};}});await n.page.waitForSelector('body[data-ready]');for(const [s,x] of skies.slice(0,3)){await go(n,s,x.at+.3);assert.equal(await n.page.locator('.mu-sky canvas').count(),0);const l=await light(n.page,'#mu-stage');assert.ok(l.dots>60,s.id+': a drawing instead '+JSON.stringify(l));}
  assert.ok(await n.page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await n.close();
 },
 // The Sanctuary's open sky holds the same stars, and only asks for them when that place is opened
 async sanctuary(){
  for(const place of ['sky','chamber']){const seen=[],v=await visit({path:'sanctuary.html',init:`localStorage.getItem('oa-sanctuary')||localStorage.setItem('oa-sanctuary',${JSON.stringify(JSON.stringify({quality:'low',motion:'still',place}))})`});v.page.on('request',r=>/observatory\//.test(r.url())&&seen.push(r.url()));await v.page.click('button:has-text("Enter")');await v.page.waitForSelector('[data-panel=place]');if(place==='sky'){for(let i=0;i<60&&!seen.some(u=>/stars-1/.test(u));i++)await v.page.waitForTimeout(250);assert.ok(seen.some(u=>/stars-1/.test(u)),'the real stars are fetched');}else{await v.page.waitForTimeout(2500);assert.deepEqual(seen,[],'and not for a room with a roof');}await v.close();}
 },
};
let bad=0;for(const [name,run] of Object.entries(parts)){if(want.length&&!want.includes(name))continue;const from=Date.now();try{await run();console.log(`ok   ${name} (${((Date.now()-from)/1000).toFixed(1)} s)`);}catch(e){bad++;console.log(`FAIL ${name}: ${e.stack?.split('\n').slice(0,6).join('\n')}`);}}
await browser.close();server.close();process.exit(bad?1:0);
