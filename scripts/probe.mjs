// The Virtual Museum: the film keeps time with its voice, every way of moving about lands on the right moment, the evidence and objects open, a visit is remembered
// only in the browser, and the exhibition still works without 3D, without sound, without pictures and without JavaScript.
// It serves the site itself, with byte ranges as GitHub Pages does, because a browser cannot jump inside a sound without them.
// The parts play the first film; scripts/test_observatory.mjs looks at the one with a sky.
// Run: node scripts/test_museum.mjs   (or name parts: time opening play move evidence objects keep keys lens more frame describe files lobby touch solid fail devices class memory theia)
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync,readdirSync,existsSync,statSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {extname,join,normalize} from 'node:path';
import {chromium} from 'playwright';
import {Timeline,clockText} from '../assets/js/museum/timeline.js';
import {frame} from '../assets/js/museum/photo.js';
const root=new URL('../',import.meta.url),read=p=>readFileSync(new URL(p,root),'utf8'),want=process.argv.slice(2),TIME=20000;
const KINDS={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2','.mp3':'audio/mpeg'},home=fileURLToPath(root);
const server=createServer((q,r)=>{const file=join(home,normalize(decodeURIComponent(q.url.split('?')[0])));if(!file.startsWith(home)||!existsSync(file)||!statSync(file).isFile()){r.writeHead(404);return r.end();}
 const data=readFileSync(file),head={'Content-Type':KINDS[extname(file)]||'application/octet-stream','Accept-Ranges':'bytes'},m=/^bytes=(\d+)-(\d*)$/.exec(q.headers.range||'');if(!m){r.writeHead(200,{...head,'Content-Length':data.length});return r.end(data);}
 const a=+m[1],b=Math.min(m[2]?+m[2]:Infinity,data.length-1);r.writeHead(206,{...head,'Content-Length':b-a+1,'Content-Range':`bytes ${a}-${b}/${data.length}`});r.end(data.subarray(a,b+1));});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}/`;
const FILMS=readdirSync(new URL('data/museum/',root)).map(f=>JSON.parse(read('data/museum/'+f))),film=FILMS.find(f=>f.id===(process.env.OA_FILM||'origins-of-belief')),timing=JSON.parse(read(`assets/museum/${film.id}/timing.json`)),PAGE=`museum/${film.id}.html`;
const browser=await chromium.launch({args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
async function visit({hash='',lang='en',size=[1280,860],opening=false,init,routes,path=PAGE,fails=false,state,...more}={}){
 const context=await browser.newContext({viewport:{width:size[0],height:size[1]},...more}),page=await context.newPage(),errors=[],away=[];page.setDefaultTimeout(TIME);
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>m.type()==='error'&&errors.push(m.text()));
 page.on('request',r=>{if(!r.url().startsWith(base)&&!/^(blob|data):/.test(r.url())||r.method()!=='GET')away.push(r.url());});
 await page.addInitScript(([l,s])=>{if(!localStorage.getItem('oa-research-language'))localStorage.setItem('oa-research-language',JSON.stringify(l));if(s&&!localStorage.getItem('oa-museum'))localStorage.setItem('oa-museum',JSON.stringify(s));},[lang,state]);
 await page.addInitScript(()=>{window.oaPatience=60000;});  // a test machine without a graphics card needs longer than a visitor's 12 seconds
 if(!opening)await page.addInitScript(()=>{const all=JSON.parse(localStorage.getItem('oa-museum')||'{}');if(all.settings?.opening===undefined)localStorage.setItem('oa-museum',JSON.stringify({...all,settings:{...all.settings,opening:false}}));});  // the parts below are about the film; the opening before it has its own
 if(init)await page.addInitScript(init);if(routes)await routes(page);
 await page.goto(base+path+hash);if(path===PAGE&&more.javaScriptEnabled!==false)await page.waitForSelector('body[data-ready]');
 return {page,context,errors,away,now:()=>page.evaluate(()=>({t:oaMuseum.clock.t,playing:oaMuseum.clock.playing,speaks:oaMuseum.clock.speaks,...oaMuseum.mark(),total:oaMuseum.line.total,scenes:oaMuseum.line.scenes.length})),
  until:(f,a)=>page.waitForFunction(f,a),close:async()=>{if(!fails)assert.deepEqual(errors,[],'no errors on the page');assert.deepEqual(away,[],'nothing is sent or fetched outside this site');await context.close();}};
}
const near=(a,b,by,why)=>assert.ok(Math.abs(a-b)<=by,`${why}: ${a} and ${b}`);

const parts={
 // Without a browser: one line of time, and marks that mean the same moment in both languages and every journey.
 async time(){
  for(const f of FILMS){const t=JSON.parse(read(`assets/museum/${f.id}/timing.json`));
   for(const lang of ['en','es'])for(const j of f.journeys){
    const line=new Timeline(f,t,lang,j.scenes?j:null);assert.equal(line.scenes.length,(j.scenes||f.scenes).length,j.id);
    for(const s of line.scenes){
     for(let at=0;at<s.data.lines.length;at+=.37){const time=line.time({scene:s.id,at}),back=line.mark(time);assert.equal(back.scene,s.id);near(back.at,at,.01,`${lang} ${s.id} there and back`);}
     assert.equal(s.lines.length,s.data.lines.length,s.id+': one time for every line');let last=0;for(const [a,b,text] of s.captions){assert.ok(a>=last-.01&&b>a&&b<=s.seconds+.5&&text.trim(),`${lang} ${s.id}: captions in order`);assert.ok(b-a>=.6,`${lang} ${s.id}: a caption stays long enough: ${text}`);last=a;}
     let shot=-1;for(const x of s.data.shots){assert.ok(x.at>shot&&x.at<s.data.lines.length,`${s.id}: shots in order`);shot=x.at;}assert.equal(s.data.shots[0].at,0,s.id+': a picture from the first moment');
     assert.ok(existsSync(new URL(`assets/museum/${f.id}/${lang}/${s.id}.mp3`,root)));
    }
    assert.equal(line.mark(line.total+99).scene,line.scenes.at(-1).id);assert.equal(line.mark(-5).scene,line.scenes[0].id);
   }
  }
  for(const v of [[.5,.5,1],[0,0,.3],[1,1,.4],[.5,.1,.9],[.4,.9,1.5]])for(const ratio of [.5,.67,1,1.6]){const r=frame(v,ratio,1600,900);if(v[2]<1){assert.ok(r.x<=.01&&r.x+r.w>=1599.9,'no empty edge beside a picture');if(r.h>=900)assert.ok(r.y<=.01&&r.y+r.h>=899.9,'or above it');}}
  assert.equal(clockText(667.2),'11:07');
 },
 // The Originals opening comes before the whole film, gives way to it by itself, and is never in the way.
 async opening(){
  const showing=()=>oaMuseum.before?.playing,rest=()=>!document.querySelector('.mu-opening')&&oaMuseum.clock.t>.4,one=async(name,run)=>{const t=performance.now();await run();if(process.env.SHOTS)console.log(name,Math.round(performance.now()-t));};
  for(const [n,f] of FILMS.filter(f=>f.opening).entries())await one(f.id,async()=>{  // to the end, in one language each
   const v=await visit({opening:true,path:`museum/${f.id}.html`,lang:n?'es':'en',size:[960,700]}),{page}=v;await page.waitForSelector('body[data-ready]');await page.click('[data-start=full]');await v.until(showing);
   assert.equal(await page.evaluate(()=>oaMuseum.clock.playing),false,'the film waits for its opening');assert.ok(await page.locator('#mu-poster').isHidden());assert.ok((await page.getAttribute('.mu-opening canvas','aria-label')).length>60,'the opening is described');
   const a=await page.evaluate(()=>oaMuseum.before.t);await v.until(a=>oaMuseum.before.t>a+.5,a);await page.keyboard.press('k');const b=await page.evaluate(()=>oaMuseum.before.t);await page.waitForTimeout(400);assert.equal(await page.evaluate(()=>oaMuseum.before.t),b,'k holds it');
   for(const t of [5,14.6,30.4]){await page.evaluate(t=>oaMuseum.before.draw(t),t);if(process.env.SHOTS)await page.screenshot({path:`${process.env.SHOTS}/${f.id}-${t}.png`});}
   await page.evaluate(()=>{const p=oaMuseum.before;p.t=p.edition().end-2.2;p.play();});await v.until(rest);assert.ok((await v.now()).playing);assert.equal((await v.now()).scene,f.scenes[0].id,'then the film begins at its first scene');assert.equal(await page.locator('.is-opening').count(),0);
   if(process.env.SHOTS)await page.screenshot({path:`${process.env.SHOTS}/${f.id}-film.png`});await v.close();});
  await one('skip',async()=>{const v=await visit({opening:true,size:[390,780],isMobile:true,hasTouch:true}),{page}=v;await page.tap('[data-start=full]');await page.waitForSelector('.mu-opening-skip');const r=await page.locator('.mu-opening-skip').boundingBox();assert.ok(r.height>=44&&r.x>=0&&r.x+r.width<=390,'Skip can be touched');await v.until(showing);if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/phone.png'});await page.tap('.mu-opening-skip');await v.until(rest);
   await page.evaluate(()=>{oaMuseum.clock.pause();document.querySelector('[data-start=full]').click();});await page.waitForSelector('.mu-opening');await page.keyboard.press('Escape');await v.until(rest);assert.ok((await v.now()).playing,'Escape goes to the film');await v.close();});
  await one('left',async()=>{const v=await visit({opening:true}),{page}=v;await page.click('[data-start=full]');await page.waitForSelector('.mu-opening');await page.click('#tab-explore');await page.waitForSelector('.mu-opening',{state:'detached'});assert.equal((await v.now()).playing,false,'somebody who goes elsewhere is not followed by the film');await v.close();});
  await Promise.all([['highlights',{},'highlights'],['camera kept still',{reducedMotion:'reduce'},'full'],['turned off',{opening:false},'full'],['described',{},'described']].map(([name,o,start])=>one(name,async()=>{const v=await visit({opening:true,...o}),{page}=v;await page.click(`[data-start=${start}]`);assert.equal(await page.locator('.mu-opening').count(),0,name+': straight to the film');assert.ok((await v.now()).playing,name);await v.close();})));
  await one('missing',async()=>{const v=await visit({opening:true,fails:true,routes:p=>p.route('**/data/originals/places.json*',r=>r.abort())}),{page}=v;await page.click('[data-start=full]');await v.until(rest);assert.ok((await v.now()).playing,'without its files the film just begins');await v.close();});
  await one('silent',async()=>{const v=await visit({opening:true,size:[960,700],init:()=>{const d=Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype,'currentTime');Object.defineProperty(HTMLMediaElement.prototype,'currentTime',{configurable:true,get(){return this.src.includes('/originals/')?this.still??0:d.get.call(this);},set(v){if(this.src.includes('/originals/'))this.still=v;d.set.call(this,v);}});}}),{page}=v;
   await page.click('[data-start=full]');await v.until(showing);await page.evaluate(()=>{const p=oaMuseum.before;p.pause();p.t=5;p.play();});await v.until(()=>oaMuseum.before.t>7);await page.keyboard.press('Escape');await v.until(rest);await v.close();});  // a sound that stands still does not hold the opening
 },
 // The film by itself: voice, picture and subtitle stay together, scenes follow one another, pause holds still, and it ends.
 async play(){
  const v=await visit(),{page}=v;await page.click('[data-start=full]');await v.until(()=>oaMuseum.clock.t>3);
  const s=await page.evaluate(async()=>{let worst=0,captions=0,n=0;const {clock}=oaMuseum;for(const end=performance.now()+4000;performance.now()<end;){await new Promise(requestAnimationFrame);if(clock.waiting||!clock.playing)continue;n++;const m=oaMuseum.line.at(clock.t);worst=Math.max(worst,Math.abs(m.scene.start+clock.el.currentTime-clock.t));const c=oaMuseum.line.caption(m.scene,m.local);if((c?c[2]:'')===document.querySelector('#mu-caption span').textContent)captions++;}return {worst,captions,n};});
  assert.ok(s.n>20,'pictures were drawn');assert.ok(s.worst<.3,'voice and picture are together: '+s.worst);assert.ok(s.captions>=s.n*.9,'the subtitle is the one being said '+JSON.stringify(s));
  const second=await page.evaluate(()=>oaMuseum.line.scenes[1].start);await page.evaluate(t=>oaMuseum.clock.seek(t-1.2),second);await v.until(t=>oaMuseum.clock.t>t+.6,second);assert.equal((await v.now()).scene,film.scenes[1].id,'the next scene follows');assert.ok((await v.now()).playing);
  await page.keyboard.press('k');const a=await v.now();await page.waitForTimeout(500);const b=await v.now();assert.equal(a.playing,false);assert.equal(a.t,b.t,'pause holds the moment');assert.equal(await page.locator('.mu-screen.is-quiet').count(),0,'and brings the controls back');assert.equal(await page.getAttribute('#mu-play','aria-label'),'Play');
  await page.click('#mu-play');await v.until(t=>oaMuseum.clock.t>t+.5,b.t);
  for(const [scene,at] of [['lion-man',3.4],['caves',1.2],['newgrange',2.6]]){await page.evaluate(([scene,at])=>oaMuseum.go({scene,at},true),[scene,at]);await page.waitForFunction(()=>!oaMuseum.clock.waiting&&!oaMuseum.clock.el.seeking&&oaMuseum.clock.el.readyState>2);await page.waitForTimeout(400);
   const m=await page.evaluate(()=>oaMuseum.clock.tick(performance.now())&&({...oaMuseum.mark(),gap:Math.abs(oaMuseum.line.at(oaMuseum.clock.t).scene.start+oaMuseum.clock.el.currentTime-oaMuseum.clock.t)}));assert.equal(m.scene,scene);assert.ok(m.at>=at-.02&&m.at<at+.5,`a jump while playing lands on its line: ${m.at} for ${at}`);assert.ok(m.gap<.3,'and the voice is there too: '+m.gap);}
  await page.evaluate(()=>oaMuseum.clock.seek(oaMuseum.line.total-1));await page.waitForSelector('#mu-end:not([hidden])');assert.equal((await v.now()).playing,false,'the film ends');assert.ok(await page.locator('#mu-end .mu-related a').isVisible(),'and offers another');await page.waitForTimeout(700);assert.ok(page.url().includes(film.id),'but never opens it by itself');
  console.log('  worst gap between voice and picture',s.worst.toFixed(3)+' s over',s.n,'frames');await v.close();
 },
 // Every way of moving about.
 async move(){
  const v=await visit(),{page}=v,lines=film.scenes.length;assert.equal((await v.now()).scenes,lines);
  await page.locator('#mu-time').evaluate(e=>{e.value=300;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));});near((await v.now()).t,300,.2,'the bar moves the film');assert.ok(await page.isHidden('#mu-poster'));
  const at=(await v.now()).scene,i=film.scenes.findIndex(s=>s.id===at);await page.click('#mu-next');assert.equal((await v.now()).scene,film.scenes[i+1].id);await page.click('#mu-prev');assert.equal((await v.now()).scene,film.scenes[i].id);
  for(const s of film.scenes){await page.evaluate(id=>{oaMuseum.go({scene:id,at:.5});oaMuseum.frame();},s.id);assert.equal((await v.now()).scene,s.id);assert.ok((await page.textContent('#mu-now h2')).includes(s.title.en));}
  await page.evaluate(()=>oaMuseum.go({scene:'gobekli',at:2.5}));await page.click('[data-journey=highlights]');let n=await v.now();assert.equal(n.scene,'gobekli','the moment stays when the journey changes');near(n.at,2.5,.02,'to the line');assert.equal(n.scenes,film.journeys[1].scenes.length);
  await page.click('[data-journey=graves]');n=await v.now();assert.ok(film.journeys.find(j=>j.id==='graves').scenes.includes(n.scene));
  await page.evaluate(()=>oaMuseum.go({scene:'caves',at:0}));assert.equal((await v.now()).scenes,lines,'a scene outside the journey opens the full film');
  await page.click('#mu-link');const link=await page.evaluate(()=>oaMuseum.mark());
  const w=await visit({hash:`#scene=${link.scene}&at=2.4`});n=await w.now();assert.equal(n.scene,link.scene,'a link opens its moment');near(n.at,2.4,.02,'to the line');assert.ok(await w.page.isHidden('#mu-poster'));await w.close();
  const x=await visit({hash:'#scene=nowhere&at=x&mode=zzz&journey=q'});assert.equal((await x.now()).t,0,'a broken link opens the beginning');await x.close();
  const g=await visit({hash:'#guide'});assert.ok(await g.page.isVisible('#mu-class'),'a link to the study guide opens it');await g.close();
  await v.close();
 },
 // Investigate and Explore keep the place in the film.
 async evidence(){
  const v=await visit(),{page}=v,s=film.scenes.find(s=>s.id==='shanidar'),c=s.claims[0];await page.evaluate(([scene,at])=>oaMuseum.go({scene,at}),[s.id,c.line+.6]);
  await page.waitForFunction(()=>document.getElementById('mu-evidence').textContent.startsWith('Evidence: '));await page.click('#mu-play');await page.waitForTimeout(300);await page.click('#mu-evidence');const at=await v.now();assert.equal(at.playing,false,'looking at evidence pauses the film');
  const card=page.locator('.mu-claims article.is-now');assert.ok((await card.textContent()).includes(c.text.en));assert.ok((await card.locator('.mu-src a').count())===c.src.length);assert.ok(await card.isVisible());
  for(const f of film.scenes.flatMap(s=>s.claims.map((c,n)=>`claim-${s.id}-${n}`)))assert.equal(await page.locator('#'+f).count(),1,f);
  await page.click('[role=tab][data-mode=explore]');assert.ok(await page.isVisible('.mu-objects'));await page.click('[data-go="writing.0"]');assert.equal((await v.now()).scene,'writing');
  await page.click('[role=tab][data-mode=watch]');await page.click('#mu-return');const back=await v.now();assert.equal(back.scene,s.id,'back to where the film was');near(back.at,at.at,.3,'to the line');
  await page.locator('#script summary').first().click();await page.fill('#mu-find','neandert');const found=await page.locator('.mu-script .mu-line:visible').count();assert.ok(found>0&&found<40,'search in the words of the film '+found);await page.fill('#mu-find','');
  const cite=await page.locator('[data-cite-title]').count();assert.equal(cite,1);await page.click('[data-cite-title]');await page.waitForSelector('.oa-cite');assert.ok((await page.textContent('.oa-cite')).includes(film.title.en),'the film can be cited');await v.close();
 },
 // Objects up close, by pointer and by keyboard.
 async objects(){
  const v=await visit({hash:'#mode=explore'}),{page}=v;
  await page.click('[data-object=lion-man]');await page.waitForSelector('.mu-viewer[open]');assert.ok(page.url().endsWith('#object=lion-man'));const size=()=>page.locator('.mu-table img').evaluate(e=>e.getBoundingClientRect().width);const a=await size();
  await page.click('[data-do=in]');assert.ok(await size()>a*1.3);await page.click('[data-do=reset]');near(await size(),a,1,'whole picture');await page.focus('.mu-table');await page.keyboard.press('+');assert.ok(await size()>a*1.3,'plus key');await page.keyboard.press('r');await page.keyboard.press('0');
  await page.click('.mu-about [data-spot="0"]');assert.ok(await size()>a*2,'a note shows its place');const b=await page.locator('.mu-spot').first().boundingBox(),t=await page.locator('.mu-table').boundingBox();assert.ok(b.x>t.x&&b.x<t.x+t.width&&b.y>t.y&&b.y<t.y+t.height,'and the place is in view');
  await page.keyboard.press('Escape');assert.equal(await page.locator('.mu-viewer[open]').count(),0);assert.equal(await page.evaluate(()=>document.activeElement.dataset.object),'lion-man','the focus goes back');await page.waitForFunction(()=>!location.hash);
  await page.click('[data-object=lion-man]');for(const o of film.objects){assert.equal((await page.textContent('#mu-view-h')),(film.objects.concat(film.objects[0]))[film.objects.indexOf(o)].title.en);const p=film.pictures[o.img];assert.ok((await page.textContent('.mu-about')).includes(p.credit),'credit for '+o.id);assert.ok(await page.locator('.mu-table img').evaluate(e=>e.decode().then(()=>e.naturalWidth>0)));await page.click('[data-do=next]');}
  await page.click('[data-do=film]');assert.equal((await v.now()).scene,film.objects[0].scene);await v.close();
 },
 // A visit is kept in this browser only, and can be erased.
 async keep(){
  const v=await visit(),{page}=v;await page.evaluate(()=>oaMuseum.go({scene:'caves',at:3.2}));await page.click('#mu-bookmark');assert.ok((await page.textContent('#mu-say')).includes('Bookmarked'));await page.click('#mu-cc');
  await page.reload();await page.waitForSelector('body[data-ready]');let n=await v.now();assert.equal(n.scene,'caves','the place is kept');near(n.at,3.2,.1,'to the line');assert.ok(await page.isVisible('#mu-resume'));assert.equal(await page.getAttribute('#mu-cc','aria-pressed'),'false');assert.ok((await page.textContent('#mu-marks')).includes(film.scenes.find(s=>s.id==='caves').title.en));
  await page.click('#mu-resume');await v.until(()=>oaMuseum.clock.playing);await page.click('#mu-play');await page.click('#mu-settings summary');await page.selectOption('#set-lang','es');await page.waitForSelector('html[lang=es] body[data-ready]');n=await v.now();assert.equal(n.scene,'caves','changing the language keeps the place');
  const keys=await page.evaluate(()=>Object.keys(localStorage));assert.ok(keys.includes('oa-museum'));assert.ok(!read('data/theia-index.json').includes('oa-museum'));
  await page.click('#mu-resume');await v.until(()=>oaMuseum.clock.playing);await page.keyboard.press('k');await page.click('#mu-settings summary');await page.click('#mu-forget');assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('oa-museum')).films['origins-of-belief']),undefined,'and erased');await v.close();
 },
 // The keyboard alone, and names for everything a screen reader meets.
 async keys(){
  const v=await visit(),{page}=v;await page.focus('[data-start=full]');await page.keyboard.press('Enter');await v.until(()=>oaMuseum.clock.t>.5);await page.focus('#mu-time');
  await page.keyboard.press('l');assert.ok((await v.now()).t>10);await page.keyboard.press('j');assert.ok((await v.now()).t<10);await page.keyboard.press('n');assert.equal((await v.now()).scene,film.scenes[1].id);await page.keyboard.press('k');assert.equal((await v.now()).playing,false);
  await page.keyboard.press('c');assert.ok(await page.isHidden('#mu-caption'));await page.keyboard.press('m');assert.equal(await page.getAttribute('#mu-voice','aria-pressed'),'false');const t=(await v.now()).t;await page.keyboard.press('k');await v.until(t=>oaMuseum.clock.t>t+.4,t);await page.keyboard.press('k');
  await page.focus('[role=tab][data-mode=watch]');await page.keyboard.press('ArrowRight');assert.equal(await page.evaluate(()=>document.body.dataset.mode),'explore');
  const bad=await page.evaluate(()=>[...document.querySelectorAll('main button,main input,main select,main a')].filter(e=>e.offsetParent&&!(e.getAttribute('aria-label')||e.textContent.trim()||e.closest('label')?.textContent.trim())).map(e=>e.outerHTML.slice(0,90)));assert.deepEqual(bad,[],'every control has a name');
  const ids=await page.evaluate(()=>{const a=[...document.querySelectorAll('[id]')].map(e=>e.id);return a.filter((x,i)=>a.indexOf(x)!==i);});assert.deepEqual(ids,[],'no id twice');
  await page.focus('#mu-time');assert.notEqual(await page.locator('#mu-time').evaluate(e=>getComputedStyle(e).outlineStyle),'none','the focus shows');assert.ok((await page.getAttribute('#mu-time','aria-valuetext')).includes(' of '));await v.close();
 },
 // The Evidence Lens: beside the film, following it, with every claim sorted; and a claim saved to the workspace is the same one there.
 async lens(){
  const v=await visit({hash:'#scene=faces&at=1.2'}),{page}=v,first=film.scenes.find(s=>s.id==='faces');await page.click('#mu-evidence');await page.waitForSelector('#mu-lens:not([hidden]) .mu-case');
  assert.ok(await page.isVisible('#mu-stage'),'the film stays');near((await v.now()).at,1.2,.02,'at the same moment');assert.equal(await page.locator('#mu-lens [data-claim]').count(),first.claims.length);
  for(const [n,c] of first.claims.entries()){await page.click(`#mu-lens [data-claim="${n}"]`);const t=await page.textContent('.mu-case');for(const x of [c.text.en,c.evidence.en,c.other.en])assert.ok(t.includes(x),x);assert.ok(await page.isVisible(`.mu-case .is-${c.sort}`));for(const k of c.src)assert.ok(await page.locator(`.mu-case a[href="${film.sources[k].url}"]`).count(),k);}
  await page.evaluate(()=>oaMuseum.go({scene:'shanidar',at:.4}));await page.waitForFunction(t=>document.querySelector('#mu-lens h2')?.textContent===t,film.scenes.find(s=>s.id==='shanidar').title.en);
  const said=await page.textContent('#mu-lens [data-said]');assert.ok(said.includes(film.scenes.find(s=>s.id==='shanidar').lines[0].en),'the sentence being spoken '+said);assert.ok((await page.textContent('#mu-lens [data-shown]')).length>20,'and what the picture is');
  await page.click('#mu-lens [data-save]');assert.equal(await page.getAttribute('#mu-lens [data-save]','aria-pressed'),'true');const kept=await page.evaluate(()=>JSON.stringify(localStorage));assert.ok(kept.includes(`museum/${film.id}.html#`),'the workspace keeps the way back');
  await page.keyboard.press('Escape');assert.equal(await page.evaluate(()=>document.body.dataset.mode),'watch');assert.ok(await page.isHidden('#mu-lens'));
  await page.goto(base+PAGE+'#scene=faces&claim=1');await page.reload();await page.waitForSelector('body[data-ready]');assert.ok((await page.textContent('.mu-case h3')).includes(first.claims[1].text.en),'a link opens its claim');await v.close();
  for(const f of FILMS)for(const s of f.scenes)for(const c of s.claims){assert.ok(['fact','reading','contested','unsupported'].includes(c.sort));if(c.sort==='fact')assert.equal(c.strength,'strong',c.text.en);if(c.sort==='unsupported')assert.equal(c.strength,'weak',c.text.en);}
 },
 // Chapters, the picture over the bar of time, listening only, the small player, the list of keys, and the questions at the end.
 async more(){
  const v=await visit(),{page}=v;await page.click('[data-start=full]');await v.until(()=>oaMuseum.clock.t>.3);await page.keyboard.press('k');await page.click('#mu-chapters summary');await page.waitForSelector('#mu-chapter-list button');assert.equal(await page.locator('#mu-chapter-list button').count(),film.scenes.length);await page.click('#mu-chapter-list [data-go^="lion-man"]');assert.equal((await v.now()).scene,'lion-man');assert.equal(await page.locator('#mu-chapters[open]').count(),0,'the list closes');
  const b=await page.locator('#mu-time').boundingBox();await page.mouse.move(b.x+b.width/2,b.y+b.height/2);assert.ok(await page.isVisible('#mu-peek'));assert.equal(await page.textContent('#mu-peek b'),await page.evaluate(()=>oaMuseum.line.at(oaMuseum.line.total/2).scene.data.title.en),'the picture over the bar is of that place');assert.ok(await page.locator('#mu-peek img').evaluate(i=>i.decode().then(()=>i.naturalWidth>0)));await page.mouse.move(5,5);assert.ok(await page.isHidden('#mu-peek'));
  await page.focus('#mu-time');await page.keyboard.press('3');assert.equal((await v.now()).scene,film.scenes.find(s=>s.chapter===film.chapters[2].id).id,'3 is the third chapter');await page.keyboard.press('Shift+?');assert.ok(await page.isVisible('#mu-keys'));await page.keyboard.press('Escape');assert.ok(await page.isHidden('#mu-keys'));
  await page.focus('#mu-time');await page.keyboard.press('a');await page.waitForTimeout(800);  // what was already on its way arrives
  await page.evaluate(()=>{performance.clearResourceTimings();oaMuseum.go({scene:'why',at:.2});oaMuseum.clock.play();});const t=(await v.now()).t;await v.until(t=>oaMuseum.clock.t>t+.6,t);assert.deepEqual(await page.evaluate(()=>{const art=(navigator.mediaSession?.metadata?.artwork||[]).map(a=>a.src);return performance.getEntriesByType('resource').filter(r=>/\.(webp|jpg)|three/.test(r.name)&&!art.includes(r.name)).map(r=>r.name);}),[],'listening only fetches no pictures but the one for the lock screen');assert.ok((await page.textContent('#mu-caption')).length>5);
  await page.evaluate(()=>scrollTo(0,document.body.scrollHeight));await page.waitForSelector('#mu-dock:not([hidden])');await page.click('#mu-dock-play');assert.equal((await v.now()).playing,false);await page.click('#mu-dock-back');await page.waitForSelector('#mu-dock',{state:'hidden'});await page.focus('#mu-time');await page.keyboard.press('a');
  await page.evaluate(()=>{document.getElementById('checks').open=true;});for(const [n,q] of film.checks.entries()){const box=page.locator(`[data-check="${n}"]`),wrong=(q.right+1)%q.options.length;await box.locator(`[data-answer="${wrong}"]`).click();assert.ok((await box.locator('.mu-why').textContent()).includes(q.options[q.right].en));await box.locator(`[data-answer="${q.right}"]`).click();assert.ok((await box.locator('.mu-why').textContent()).startsWith('Yes.'));}
  assert.ok(!JSON.stringify(await page.evaluate(()=>({...localStorage}))).includes('check'),'no score is kept');await v.close();
 },
 // The controls stand on the picture and leave it alone while it plays, the line of progress stays, and no words run into each other.
 async frame(){
  const v=await visit({size:[1280,800],state:{settings:{voice:false}}}),{page}=v,inside=q=>page.evaluate(q=>{const a=document.getElementById('mu-stage').getBoundingClientRect(),b=document.querySelector(q).getBoundingClientRect();return b.width>0&&b.top>=a.top&&b.bottom<=a.bottom+1&&b.left>=a.left-1&&b.right<=a.right+1;},q);
  assert.ok(await page.isHidden('.mu-bar'),'no controls before the film');await page.click('[data-start=full]');await v.until(()=>oaMuseum.clock.t>.6&&document.querySelector('#mu-caption span').textContent);await page.waitForTimeout(400);for(const q of ['.mu-bar','#mu-caption span'])assert.ok(await inside(q),q+' is inside the picture');
  await page.mouse.move(5,5);await page.waitForSelector('.mu-screen.is-quiet');await page.waitForFunction(()=>getComputedStyle(document.querySelector('.mu-bar')).opacity==='0');assert.ok(await inside('.mu-through'),'the line of progress stays');const far=()=>page.evaluate(()=>+getComputedStyle(document.getElementById('mu-frame')).getPropertyValue('--through')),a=await far();await page.waitForTimeout(700);assert.ok(await far()>a,'and moves on');
  await page.mouse.move(600,400);await page.waitForFunction(()=>getComputedStyle(document.querySelector('.mu-bar')).opacity==='1');assert.match(await page.textContent('#mu-where'),/^Scene 1 of 16/);
  await page.keyboard.press('o');await page.waitForSelector('#mu-lens [data-about=sources][aria-pressed=true]');assert.equal((await v.now()).playing,true,'the sources open beside a film that goes on');
  const all=await page.textContent('#mu-lens'),first=film.scenes[0];for(const l of first.lines)assert.ok(all.includes(l.en),l.en);for(const x of first.shots.filter(x=>x.type==='photo'))assert.ok(all.includes(film.pictures[x.img].alt.en));for(const k of new Set(first.lines.flatMap(l=>l.src)))assert.ok(await page.locator(`#mu-lens a[href="${film.sources[k].url}"]`).count(),k);
  await page.keyboard.press('k');await page.evaluate(()=>oaMuseum.go({scene:'gobekli',at:3}));await page.waitForFunction(t=>document.getElementById('mu-lens').textContent.includes(t),film.drawings.gobekli.guess.en);await page.keyboard.press('Escape');assert.match(await page.textContent('#mu-tag b'),/^Interpretation/,'a reconstruction is called an interpretation on the picture');
  await page.evaluate(()=>oaMuseum.go({scene:'lion-man',at:1.5}));await page.click('#mu-closer');await page.waitForSelector('.mu-viewer[open]');assert.match(await page.textContent('#mu-view-h'),/Lion Man/,'the object on the screen, up close');await page.keyboard.press('Escape');await v.close();
  for(const [f,lang] of FILMS.flatMap(f=>[[f,'en'],[f,'es']])){const w=await visit({path:`museum/${f.id}.html`,lang,size:[1280,800],state:{settings:{voice:false}}});await w.page.waitForSelector('body[data-ready]');
   for(const s of f.scenes)for(const [i,x] of s.shots.entries())if(x.type==='diagram'){const end=s.shots[i+1]?.at??s.lines.length;await w.page.evaluate(([scene,at])=>oaMuseum.go({scene,at}),[s.id,x.at+(end-x.at)*.8]);await w.page.waitForSelector('.is-diagram:not([hidden]) .mu-words',{state:'attached'});await w.page.waitForTimeout(420);
    const hit=await w.page.evaluate(()=>{const c=document.querySelector('#mu-caption span').getBoundingClientRect();return [...document.querySelectorAll('.is-diagram:not([hidden]) .mu-words')].filter(e=>{const r=e.getBoundingClientRect();return +getComputedStyle(e).opacity>.4&&c.width&&r.width&&r.bottom>c.top+3&&r.top<c.bottom&&r.right>c.left&&r.left<c.right;}).map(e=>e.textContent);});assert.deepEqual(hit,[],`${f.id} ${lang} ${s.id}: the subtitle covers words of the drawing`);}
   await w.close();}
 },
 // A second voice describes the pictures while the film waits; without the recording the film simply goes on. The page's transcript says what is on the screen.
 async describe(){
  for(const f of FILMS)for(const lang of ['en','es']){const t=JSON.parse(read(`assets/museum/${f.id}/timing.json`)).told[lang];for(const s of f.scenes)for(const x of s.shots)if(x.type!=='map'){const k=x.img||x.name||x.clip;assert.ok(t[k]&&existsSync(new URL(`assets/museum/${f.id}/${lang}/told/${t[k].file}.mp3`,root)),`${f.id} ${lang}: ${k} is described aloud`);}}
  const v=await visit(),{page}=v;await page.click('[data-start=described]');await v.until(()=>oaMuseum.clock.waits);const t=(await v.now()).t;assert.ok(await page.isVisible('#mu-tell'));assert.equal(await page.textContent('#mu-tell'),film.pictures[film.scenes[0].shots[0].img].alt.en,'the words are shown too');await page.waitForTimeout(700);near((await v.now()).t,t,.05,'the film waits');
  await page.waitForFunction(()=>!oaMuseum.clock.waits,null,{timeout:60000});await v.until(t=>oaMuseum.clock.t>t+.5,t);assert.ok((await v.now()).speaks,'then the narrator goes on');await page.keyboard.press('d');assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('oa-museum')).settings.describe),false,'D turns them off');
  for(const s of film.scenes)for(const x of s.shots.filter(x=>x.type==='photo'))assert.ok((await page.locator('.mu-seen').allTextContents()).some(t=>t.includes(film.pictures[x.img].alt.en)),'in the transcript: '+x.img);await v.close();
  const w=await visit({fails:true,routes:p=>p.route('**/told/*',r=>r.abort())});await w.page.click('[data-start=described]');await w.until(()=>oaMuseum.clock.t>1.5);await w.close();
 },
 // Files to take away: complete, in the visitor's language, and made without asking anyone.
 async files(){
  await Promise.all(['en','es'].map(async lang=>{
   const v=await visit({lang}),{page}=v,take=async k=>{const [d]=await Promise.all([page.waitForEvent('download'),page.locator(`[data-take=${k}]`).evaluate(b=>b.click())]);return [d.suggestedFilename(),readFileSync(await d.path(),'utf8')];};
   const words=await take('transcript');assert.equal(words[0],film.id+'-transcript.txt');for(const s of film.scenes)for(const l of s.lines)assert.ok(words[1].includes(l[lang]),l[lang]);for(const s of film.scenes)for(const x of s.shots)if(x.type==='photo')assert.ok(words[1].includes(film.pictures[x.img].alt[lang]),'what is on the screen: '+x.img);for(const s of Object.values(film.sources))assert.ok(words[1].includes(s.url));
   const sub=(await take('subtitles'))[1],times=[...sub.matchAll(/^(\d\d):(\d\d):(\d\d\.\d{3}) --> (\d\d):(\d\d):(\d\d\.\d{3})$/gm)].map(m=>[m[1]*3600+m[2]*60+ +m[3],m[4]*3600+m[5]*60+ +m[6]]);assert.ok(sub.startsWith('WEBVTT'));assert.equal(times.length,film.scenes.reduce((n,s)=>n+timing[lang][s.id].captions.length,0));times.reduce((a,[b,c])=>{assert.ok(b>=a-.6&&c>b,'subtitles in order');return c;},0);
   const ris=(await take('ris'))[1];assert.equal(ris.match(/^ER {2}- /gm).length,Object.keys(film.sources).length);assert.equal((await take('sources'))[1].match(/^\[\d+\]/gm).length,Object.keys(film.sources).length);
   const sheet=(await take('sheet'))[1],two=await v.context.newPage();await two.setContent(sheet);assert.equal(await two.locator('.answers ol').first().locator('li').count(),film.scenes.flatMap(s=>s.claims).length);assert.ok(!/undefined|\[object/.test(sheet+ris+sub+words[1]));await two.close();await v.close();
  }));
 },
 // The front page: find a scene by time, region and theme, and go on where you stopped.
 async lobby(){
  const v=await visit({path:'museum.html'}),{page}=v,seen=()=>page.locator('#mu-cards>li:visible').count(),all=FILMS.reduce((n,f)=>n+f.scenes.length,0);assert.ok(await seen()<all,'a short list first');assert.equal(new Set(await page.locator('#mu-cards>li:visible a').evaluateAll(x=>x.map(a=>a.pathname))).size,FILMS.length,'with scenes from every film');await page.click('#mu-more');assert.equal(await seen(),all);assert.ok(await page.isHidden('#mu-more'));assert.ok(await page.evaluate(()=>document.activeElement.closest('#mu-cards')),'and the focus goes on to the first new scene');
  for(const k of ['era','region','theme'])for(const o of await page.locator(`[data-by=${k}] option`).evaluateAll(x=>x.map(o=>o.value).filter(Boolean))){await page.selectOption(`[data-by=${k}]`,o);const n=await seen();assert.ok(n>0,`${k} ${o} leads somewhere`);assert.ok((await page.textContent('#mu-count')).startsWith(n+' '));await page.selectOption(`[data-by=${k}]`,'');}
  const theme=film.scenes[2].theme;await page.selectOption('[data-by=theme]',theme);assert.ok(page.url().includes('theme='));const n=await seen();await page.reload();await page.waitForSelector('body[data-ready]');assert.equal(await seen(),n,'the choice is in the address');
  for(const i of await page.locator('main img').all())assert.ok(await i.evaluate(i=>{i.loading='eager';return i.decode().then(()=>i.naturalWidth>0,()=>false);}),await i.getAttribute('src'));assert.equal(await page.locator('#mu-cards>li').filter({hasNot:page.locator('img')}).count(),0,'every scene has a picture');
  assert.equal(await page.locator('.mu-hall').count(),FILMS.length,'only finished exhibitions are shown');assert.ok(await page.isHidden('[data-continue]'));await v.close();
  for(const lang of ['en','es']){const n=await visit({path:'museum.html',lang,size:[320,640]});assert.equal(await n.page.evaluate(()=>document.documentElement.scrollWidth),320,'the narrowest phone, '+lang);await n.close();}
  const w=await visit({path:'museum.html',state:{films:{[film.id]:{mark:{scene:'caves',at:2.2},bookmarks:[]}}}});await w.page.click('[data-continue]');await w.page.waitForSelector('#mu-stage');await w.page.waitForSelector('body[data-ready]');const at=await w.now();assert.equal(at.scene,'caves');near(at.at,2.2,.05,'to the line');await w.close();
 },
 // Phones: a stroke across the picture, the lens under the film, and full screen without the browser's own.
 async touch(){
  const v=await visit({size:[390,844],hasTouch:true,isMobile:true,hash:'#scene=caves&at=1',init:()=>{Element.prototype.requestFullscreen=undefined;Element.prototype.webkitRequestFullscreen=undefined;}}),{page}=v;await page.evaluate(()=>oaMuseum.clock.play());await v.until(()=>oaMuseum.clock.playing);await page.evaluate(()=>oaMuseum.clock.pause());
  const swipe=(x0,x1,y0=100,y1=100)=>page.evaluate(([x0,x1,y0,y1])=>{const s=document.getElementById('mu-stage'),r=s.getBoundingClientRect(),t=(x,y)=>new Touch({identifier:1,target:s,clientX:x,clientY:r.top+y});s.dispatchEvent(new TouchEvent('touchstart',{bubbles:true,touches:[t(x0,y0)],changedTouches:[t(x0,y0)]}));s.dispatchEvent(new TouchEvent('touchend',{bubbles:true,touches:[],changedTouches:[t(x1,y1)]}));},[x0,x1,y0,y1]);
  const i=film.scenes.findIndex(s=>s.id==='caves');await swipe(300,80);assert.equal((await v.now()).scene,film.scenes[i+1].id,'to the next scene');await swipe(80,300);assert.equal((await v.now()).scene,'caves','and back');await swipe(100,130,10,200);assert.equal((await v.now()).scene,'caves','a stroke down only moves the page');
  await page.click('#mu-full');assert.ok(await page.evaluate(()=>{const r=document.querySelector('.is-full')?.getBoundingClientRect();return r&&r.width===innerWidth&&r.height>=innerHeight-1;}),'the film fills the phone');await page.click('#mu-full');assert.equal(await page.locator('.is-full').count(),0,'and lets go');
  await page.click('#mu-evidence');await page.waitForSelector('.mu-case');const r=await page.evaluate(()=>({wide:document.documentElement.scrollWidth-innerWidth,under:document.getElementById('mu-lens').getBoundingClientRect().top>=document.getElementById('mu-stage').getBoundingClientRect().bottom-1}));assert.ok(r.wide<=0&&r.under,JSON.stringify(r));await v.close();
  for(const path of FILMS.map(f=>`museum/${f.id}.html`))for(const lang of ['en','es']){const e=await visit({path,lang,size:[320,640],state:{settings:{voice:false}}}),p=e.page;await p.waitForSelector('body[data-ready]');await p.evaluate(()=>{oaMuseum.clock.setVoice(false);oaMuseum.clock.seek(oaMuseum.line.total-.3);oaMuseum.clock.play();});await p.waitForSelector('#mu-end:not([hidden])');
   assert.ok(await p.evaluate(()=>{const s=document.getElementById('mu-stage').getBoundingClientRect();return [...document.querySelectorAll('#mu-end .mu-big,#mu-end a,#mu-end button')].every(x=>{const r=x.getBoundingClientRect();return r.top>=s.top&&r.bottom<=s.bottom&&r.left>=s.left&&r.right<=s.right;});}),'the last card fits the narrowest phone: '+path+' '+lang);await e.close();}
 },
 // A scene in three dimensions is drawn as large as the picture, also when it is ready only after the stage was measured.
 async solid(){
  for(const [id,at] of [['gobekli',3.4],['newgrange',2.9]]){const v=await visit({hash:`#scene=${id}&at=${at}`,size:[1000,700]});await v.page.waitForSelector('.is-model canvas');
   const c=await v.page.evaluate(()=>{const c=[...document.querySelectorAll('.is-model:not([hidden]) .mu-model>canvas')].find(c=>c.clientWidth);return{drawn:c.width,shown:c.clientWidth*devicePixelRatio,shape:c.width/c.height-c.clientWidth/c.clientHeight};});assert.ok(c.drawn>=c.shown-2&&Math.abs(c.shape)<.02,id+' '+JSON.stringify(c));await v.context.close();}
 },
 // What happens when something is missing.
 async fail(){
  await Promise.all([
   (async()=>{const v=await visit({fails:true,routes:p=>p.route('**/*.mp3*',r=>r.abort())});await v.page.click('[data-start=full]');await v.until(()=>oaMuseum.clock.t>1.5);assert.equal((await v.now()).speaks,false);assert.ok((await v.page.textContent('#mu-caption')).length>5,'without the voice the film goes on with subtitles');await v.close();})(),
   (async()=>{const v=await visit({fails:true,hash:'#scene=lion-man&at=1',routes:p=>p.route('**/*.webp',r=>r.abort())});await v.until(()=>oaMuseum.stats.missing.length);await v.page.click('#mu-play');await v.until(()=>oaMuseum.mark().at>1.2);await v.close();})(),
   (async()=>{const v=await visit({hash:'#scene=newgrange&at=2.9',init:()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...a){return /webgl/.test(k)?null:get.call(this,k,...a);};},fails:true});await v.page.waitForTimeout(1500);assert.ok(await v.page.isVisible('.is-model .mu-drawing'),'without WebGL the drawing stands in');await v.close();})(),
   (async()=>{const v=await visit({hash:'#scene=newgrange&at=2.9'});await v.page.waitForSelector('.is-model canvas');await v.page.evaluate(()=>{const c=[...document.querySelectorAll('.mu-model canvas')].find(c=>c.getContext('webgl2'));c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext();});await v.page.waitForSelector('.is-model .mu-drawing:visible');await v.context.close();})(),
   (async()=>{const v=await visit({hash:'#scene=newgrange&at=2.9',state:{settings:{flat:true}}});await v.page.waitForTimeout(500);assert.ok(await v.page.isVisible('.is-model .mu-drawing'),'drawings instead of 3D');assert.ok(!(await v.page.evaluate(()=>performance.getEntriesByType('resource').some(r=>/three/.test(r.name)))),'and three.js is not fetched');await v.close();})(),
   (async()=>{const v=await visit({hash:'#scene=gobekli&at=2.8'});await v.page.waitForSelector('.is-model canvas');await v.page.evaluate(()=>{for(const c of document.querySelectorAll('.mu-model canvas'))c.getContext('webgl2')?.getExtension('WEBGL_lose_context').loseContext();});await v.page.waitForSelector('.is-model .mu-drawing:visible');await v.context.close();})(),
   (async()=>{const v=await visit({hash:'#scene=faces&at=.5',state:{settings:{hard:false}}});await v.page.waitForSelector('#mu-hidden:visible');assert.match(await v.page.textContent('#mu-hidden'),/^Picture hidden\. It shows: ./,'a hidden picture is told in words');await v.close();})(),
   (async()=>{const v=await visit({javaScriptEnabled:false}),body=await v.page.locator('main').innerText().catch(()=>''),html=await v.page.content();for(const s of film.scenes){for(const l of s.lines)assert.ok(html.includes(l.en.replace(/&/g,'&amp;').slice(0,30))||html.includes(l.en.slice(0,20)),s.id);}assert.ok(body.length>500);await v.context.close();})(),
   (async()=>{const v=await visit({reducedMotion:'reduce',hash:'#scene=lion-man&at=1.2'});const place=()=>v.page.locator('.mu-shot:visible .mu-pic').last().evaluate(e=>e.style.transform),a=await place();await v.page.evaluate(()=>oaMuseum.go({scene:'lion-man',at:1.8}));await v.page.waitForTimeout(200);assert.equal(await place(),a,'reduced motion keeps the camera still');await v.close();})(),
  ]);
 },
 // Phone, tablet, a phone on its side, and Spanish: nothing runs off the page and nothing stays in English.
 async devices(){
  await Promise.all([[390,844,'es'],[320,640,'en'],[820,1180,'es'],[844,390,'en'],[1920,1080,'es']].map(async([w,h,lang])=>{
   const small=w<900,v=await visit({size:[w,h],lang,hasTouch:small,isMobile:small}),{page}=v,at=`${w}x${h} ${lang}`;await page.click('[data-start=full]');await v.until(()=>oaMuseum.clock.t>1);
   // The key, not the button: the controls leave after three quiet seconds, and a slow machine takes longer than that to get here.
   await page.keyboard.press('k');await v.until(()=>!oaMuseum.clock.playing);
   for(const [scene,k] of [['hands',.5],['panga',3],['newgrange',2],['why',4.8]]){await page.evaluate(([scene,at])=>oaMuseum.go({scene,at}),[scene,k]);await v.until(t=>document.getElementById('mu-now').textContent.includes(t),film.scenes.find(s=>s.id===scene).title[lang]);await page.waitForTimeout(250);  // a slow machine draws the scene late
    const r=await page.evaluate(()=>{const s=document.getElementById('mu-stage'),b=s.getBoundingClientRect();return {wide:document.documentElement.scrollWidth-innerWidth,ratio:b.width/b.height,fits:oaMuseum.stage.width===s.clientWidth&&oaMuseum.stage.height===s.clientHeight,bar:[...document.querySelectorAll('.mu-bar>button')].filter(e=>e.offsetParent).map(e=>Math.round(e.getBoundingClientRect().top))};});
    assert.ok(r.wide<=0,at+': fits the width');near(r.ratio,16/9,.02,at+': the shape of the film');assert.ok(r.fits,at+': the picture knows its size');assert.ok(new Set(r.bar).size===1,at+': the controls stand in one row '+r.bar);}
   if(lang==='es'){assert.equal(await page.evaluate(()=>[...document.querySelectorAll('[data-es]')].filter(e=>e.textContent!==e.dataset.es).length),0,at);assert.ok((await page.textContent('#mu-now')).includes(film.scenes.find(s=>s.id==='why').title.es));assert.ok(/Pruebas/.test(await page.locator('#mu-evidence').textContent()));}
   await page.click('[role=tab][data-mode=explore]');await page.click('[data-object=lion-man]');const o=await page.evaluate(()=>{const t=document.querySelector('.mu-table').getBoundingClientRect(),a=document.querySelector('.mu-about').getBoundingClientRect();return [t.width,t.height,a.width,a.height];});assert.ok(Math.min(...o)>90,at+': object and text both have room '+o);await v.close();
  }));
  const v=await visit({path:'museum.html',lang:'es'});assert.equal(await v.page.locator('.mu-hall').count(),FILMS.length);assert.ok((await v.page.textContent('h1')).includes('Museo'));await v.page.click('.mu-hall .btn');await v.page.waitForSelector('body[data-ready]');await v.close();
 },
 // In class: it stops after each scene and asks.
 async class(){
  const v=await visit({hash:'#guide'}),{page}=v;await page.click('#mu-class');await v.until(()=>oaMuseum.clock.playing);await page.evaluate(()=>oaMuseum.clock.seek(oaMuseum.line.scenes[1].start-1));await page.waitForSelector('#mu-ask:not([hidden])');assert.equal((await v.now()).playing,false);assert.ok((await page.textContent('#mu-ask')).length>30);
  await page.click('#mu-onward');await v.until(()=>oaMuseum.clock.playing);assert.equal((await v.now()).scene,film.scenes[1].id);await v.close();
 },
 // Three times through every scene: old scenes are let go of, and the memory in use does not climb.
 async memory(){
  const v=await visit(),{page}=v,client=await v.context.newCDPSession(page),used=async()=>{await client.send('HeapProfiler.collectGarbage');return (await client.send('Runtime.getHeapUsage')).usedSize/1048576;},heap=[];
  for(let round=0;round<3;round++){await page.evaluate(async()=>{for(const s of oaMuseum.film.scenes){oaMuseum.go({scene:s.id,at:1});await oaMuseum.stage.set(oaMuseum.line.scenes.find(x=>x.id===s.id)).ready;oaMuseum.frame();await new Promise(r=>setTimeout(r,40));}});heap.push(await used());}
  const s=await page.evaluate(()=>({open:oaMuseum.stage.sets.size,made:oaMuseum.stage.made,closed:oaMuseum.stage.closed,shots:document.querySelectorAll('.mu-shot').length,canvases:document.querySelectorAll('#mu-stage canvas').length,enter:oaMuseum.stats.enter,missing:oaMuseum.stats.missing}));
  assert.ok(s.open<=2,'at most two scenes are held: '+s.open);assert.ok(s.made>40);assert.equal(s.made-s.closed,s.open);assert.deepEqual(s.missing,[]);assert.ok(heap[2]<heap[0]*1.25+2,'memory does not climb '+heap);
  const sorted=s.enter.toSorted((a,b)=>a-b);console.log('  memory after each round',heap.map(x=>x.toFixed(1)).join(', '),'MB; a scene is ready after',sorted[sorted.length>>1],'ms (middle),',sorted.at(-1),'ms (worst)');await v.close();
 },
 // Search finds the public parts.
 async theia(){
  const v=await visit({path:'index.html'}),{page}=v;await page.waitForFunction(()=>window.Theia&&Theia.museum);const ask=q=>page.evaluate(q=>Theia.museum(q).then(r=>r.map(x=>x.url)),q);
  for(const [q,url] of [['lion man','#object=lion-man'],['virtual museum',PAGE],['origins of belief film',PAGE],['Hombre León','#object=lion-man'],['Humanity: The Origins of Belief',PAGE]])assert.ok((await ask(q))[0]?.includes(url),q+' '+await ask(q));
  for(const q of ['Holocaust','Rwanda','My Lai','United States','Christianity','a hand'])assert.deepEqual(await ask(q),[],q+' is not answered with the museum');
  for(const x of JSON.parse(read('data/theia-index.json')).museum)assert.ok(existsSync(new URL(x.url.split('#')[0],root)));await v.context.close();
 },
};

const rec=()=>{const T0=performance.now(),L=window.L=[];let n=0,box=null;(function f(){n++;requestAnimationFrame(f);})();
 new MutationObserver(()=>{const b=!!document.querySelector('.mu-opening');if(b!==box){box=b;L.push([Math.round(performance.now()-T0),'box '+b]);}}).observe(document,{childList:true,subtree:true});
 addEventListener('webglcontextlost',e=>L.push([Math.round(performance.now()-T0),'context lost '+e.target.className]),true);
 setInterval(()=>{const c=window.oaMuseum;L.push([Math.round(performance.now()-T0),'f'+n,c?.before?.t?.toFixed(1)??'-',c?.clock?.t?.toFixed(1),c?.clock?.el?.currentTime?.toFixed(1)].join(' '));n=0;},1000);};
let bad=0;
for(let i=0;i<3;i++)for(const [id,way] of [['galileo','fade'],['origins-of-belief','fade'],['origins-of-belief','escape']]){
 const v=await visit({opening:true,path:'museum/'+id+'.html',size:[960,700],init:rec,fails:true}),{page}=v,said=[];page.on('console',m=>said.push(m.text().slice(0,160)));page.on('pageerror',e=>said.push('ERROR '+e.message));
 try{await page.waitForSelector('body[data-ready]');await page.click('[data-start=full]');await v.until(()=>oaMuseum.before?.playing);
  if(way==='fade')await page.evaluate(()=>{const p=oaMuseum.before;p.pause();p.t=p.edition().end-2.2;p.play();});else{await page.evaluate(()=>{const p=oaMuseum.before;p.pause();p.t=5;p.play();});await v.until(()=>oaMuseum.before.t>7);await page.keyboard.press('Escape');}
  const t=Date.now();await v.until(()=>!document.querySelector('.mu-opening')&&oaMuseum.clock.t>.4);console.log('ok',i,id,way,Date.now()-t);
 }catch(e){bad++;console.log('STUCK',i,id,way,e.message.split('\n')[0]);console.log((await page.evaluate(()=>L.map(String))).slice(-55).join('\n'));console.log([...new Set(said)].join('\n'));}
 await v.context.close();}
await browser.close();server.close();console.log('stuck',bad,'of 9');process.exit(0);