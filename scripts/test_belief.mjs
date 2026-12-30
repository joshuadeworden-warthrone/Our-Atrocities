// Belief & Power and its profiles: the collections, the nine parts, the citations and the index that follows the reader.
// Run: python3 -m http.server 8765 (repo root), then node scripts/test_belief.mjs
import {menuLanguage} from './menu_language.mjs';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.OA_BASE||'http://127.0.0.1:8765/';
const data=JSON.parse(readFileSync(new URL('../data/belief.json',import.meta.url)));
const browser=await chromium.launch({args:['--no-sandbox']});
const PARTS=['Origins and development','Scriptures and sacred texts','Beliefs and practices','Historical expansion','Dark chapters','Contributions to humanity','Controversies and contradictions','Modern-day influence','Evidence and assessment'];
try{
 await Promise.all([1440,1000,820,390,320].map(async width=>{
  const page=await browser.newPage({viewport:{width,height:844}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  for(const path of ['belief.html',...data.profiles.map(p=>`belief/${p.id}.html`),...data.collections.map(c=>`belief/${c.id}.html`)]){
   await page.goto(base+path);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`no sideways scrolling on ${path} at ${width}`);
   const cut=await page.evaluate(()=>[...document.querySelectorAll('main h1,main h2,main h3,main p,main dd')].filter(e=>e.offsetWidth>1&&e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline').map(e=>e.textContent.slice(0,40)));
   assert.deepEqual(cut,[],`no text is wider than its box on ${path} at ${width}`);
  }
  assert.deepEqual(errors,[]);await page.close();
 }));
 const page=await browser.newPage({viewport:{width:1366,height:900}});
 await page.goto(base+'belief.html');
 // The families are tabs: one open at a time, each with its own address, and reachable by keyboard.
 const fams=data.families,shown=()=>page.evaluate(()=>[...document.querySelectorAll('.bp-family')].filter(e=>e.offsetHeight).map(e=>e.id));
 assert.equal(await page.locator('.bp-families [role=tab]').count(),fams.length);assert.deepEqual(await shown(),[fams[0].id]);
 for(const f of fams){await page.click(`#tab-${f.id}`);assert.deepEqual(await shown(),[f.id]);assert(page.url().endsWith(`belief.html#${f.id}`));}
 await page.goBack();assert.deepEqual(await shown(),[fams.at(-2).id],'Back returns to the family before');
 await page.focus(`#tab-${fams.at(-2).id}`);await page.keyboard.press('ArrowRight');assert.deepEqual(await shown(),[fams.at(-1).id]);await page.keyboard.press('ArrowRight');assert.deepEqual(await shown(),[fams[0].id]);
 for(const g of fams.flatMap(f=>f.groups.map(g=>[f.id,g.id])).filter(g=>g[1])){await page.goto('about:blank');await page.goto(base+'belief.html#'+g[1]);assert.deepEqual(await shown(),[g[0]],`${g[1]} opens its family`);}
 for(const size of [{width:1366,height:900},{width:390,height:844}]){await page.setViewportSize(size);await page.goto('about:blank');await page.goto(base+'belief.html#dharmic');await page.waitForTimeout(700);
  const [top,under]=await page.evaluate(()=>[document.querySelector('#tab-dharmic').getBoundingClientRect().top,document.querySelector('header').getBoundingClientRect().bottom]);assert(top>=under&&top<size.height/2,`a family link shows its tab at ${size.width}`);}
 await page.setViewportSize({width:1366,height:900});await page.goto(base+'belief.html');
 // Every tradition looks the same, and only a written profile is called one.
 assert.equal(await page.locator('.bp-traditions>li').count(),fams.flatMap(f=>f.groups.flatMap(g=>g.traditions)).length);
 assert.equal(await page.locator('.bp-traditions p:has-text("Full profile:")').count(),data.profiles.length);
 assert.deepEqual(await page.locator('.bp-same th').evaluateAll(l=>l.slice(0,9).map(e=>e.firstChild.textContent)),PARTS);
 for(const u of fams.flatMap(f=>f.groups.flatMap(g=>g.traditions.flatMap(t=>(t.see||[]).map(s=>s[1]))))){const [file,hash]=u.split('#');const html=readFileSync(new URL('../'+file,import.meta.url),'utf8');assert(!hash||html.includes(`id="${hash}"`),u+' lands');}
 const links=await page.evaluate(()=>[...document.querySelectorAll('main a[href^="events/"],main a[href^="belief/"]')].map(a=>a.getAttribute('href').split('#')[0]));
 for(const href of links)assert(existsSync(new URL('../'+href,import.meta.url)),href+' exists');
 const bar=await page.evaluate(()=>[...document.querySelectorAll('.bp-band li')].map(e=>e.getBoundingClientRect().width));
 assert(Math.abs(bar[0]/bar[3]-data.world.rows[0][2]/data.world.rows[3][2])<.12,'the bar is drawn to scale');
 assert.equal(await page.locator('.bp-areas>ol>li').count(),13);
 {const door=await page.locator('.bp-hero a[href="sanctuary.html"]').boundingBox();assert(door.y+door.height<=page.viewportSize().height,'the way into the Sanctuary shows without scrolling');}
 const lost=await page.evaluate(()=>[...document.querySelectorAll('.bp-areas a[href^="belief.html#"]')].filter(a=>!document.querySelector(a.hash)).map(a=>a.hash));assert.deepEqual(lost,[],'every area link lands');
 for(const p of data.profiles){
  await page.goto(base+`belief/${p.id}.html`);
  assert.deepEqual(await page.locator('.bp-text>section:not(.bp-sources)>h2').allTextContents(),PARTS);
  assert.equal(await page.locator('.bp-bar [aria-current=page]').textContent(),p.name,'the tabs show where the reader is');
  const dead=await page.evaluate(()=>[...document.querySelectorAll('.bp-ref,.bp-index a')].filter(a=>!document.querySelector(a.hash)).length);assert.equal(dead,0,'every citation and index link lands');
  // The line of time: true to scale, no two dots touching, and each one shows its own moment.
  const moments=p.chronology.length+p.parts.find(x=>x.id==='dark').chapters.length;
  for(const width of [1366,390,320]){await page.setViewportSize({width,height:900});
   const [dots,touching]=await page.evaluate(()=>{const r=[...document.querySelectorAll('.bp-line-box a')].map(a=>a.getBoundingClientRect());let n=0;r.forEach((a,i)=>r.slice(0,i).forEach(b=>{if(Math.hypot(a.x-b.x,a.y-b.y)<18)n++;}));return [r.length,n];});
   assert.equal(dots,moments);assert.equal(touching,0,`no dots touch on ${p.id} at ${width}`);}
  await page.setViewportSize({width:1366,height:900});
  const last=page.locator('.bp-line-box a.is-dark').last();await last.focus();await page.keyboard.press('Shift+Tab');await page.keyboard.press('Tab');
  assert((await last.getAttribute('aria-label')).endsWith(await page.locator('.bp-moment h3').textContent()),'the keyboard reaches a moment');
  assert.equal(await page.locator('.bp-impact>div').count(),10,'ten areas, the same for every tradition');
  await page.click('.bp-index a[href$="#dark"]');await page.waitForSelector('.bp-index a[href$="#dark"][aria-current]');assert.match(page.url(),new RegExp(`belief/${p.id}\\.html#dark$`));
  const against=p.parts.find(x=>x.id==='dark').chapters.filter(c=>c.against).length;assert.equal(await page.locator('.bp-against').count(),against);
 }
 // A thematic collection: its parts in order, every citation and link landing, and a claim record behind each test.
 for(const c of data.collections){
  await page.goto(base+`belief/${c.id}.html`);
  assert.deepEqual(await page.locator('.bp-text>section:not(.bp-sources)>h2').allTextContents(),c.parts.map(x=>x.name));
  assert.equal(await page.locator('.bp-panels figure').count(),c.panels.length);
  const count=kind=>c.parts.reduce((n,x)=>n+(x[kind]||[]).length,0);
  assert.equal(await page.locator('.bp-pair').count(),count('pairs'));assert.equal(await page.locator('.bp-chapter').count(),count('chapters'));
  const [dead,uncredited]=await page.evaluate(()=>[[...document.querySelectorAll('.bp-ref,.bp-index a')].filter(a=>!document.querySelector(a.hash)).length,[...document.querySelectorAll('main figure')].filter(f=>!f.querySelector('figcaption a')?.offsetWidth).length]);
  assert.equal(dead,0,'every citation and index link lands on '+c.id);assert.equal(uncredited,0,'every picture shows its credit');
  for(const t of c.parts.flatMap(x=>x.tests||[]))assert(existsSync(new URL(`../events/${t.record}.html`,import.meta.url)),t.record+' exists');
 }
 await page.goto(base+`belief/${data.profiles.at(-1).id}.html`);
 await page.setViewportSize({width:390,height:844});await page.reload();assert.equal(await page.locator('.bp-index ol').isVisible(),false,'the index starts folded on a phone');
 await page.click('.bp-index summary');await page.click('.bp-index a >> nth=6');await page.waitForFunction(()=>!document.querySelector('.bp-index details').open);
 await page.goto(base+'belief.html');await menuLanguage(page);await page.waitForFunction(()=>document.querySelector('h1').textContent==='Creencia y poder');
 // The site's search finds a profile, or the one chapter asked for, and leaves an ordinary search alone.
 await page.evaluate(()=>localStorage.clear());await page.setViewportSize({width:1366,height:900});
 // Those who said no: everyone has their words, what it cost and a source, and every link to a person or a chapter lands.
 const no=data.refusers.people;
 for(const size of [{width:1366,height:768},{width:390,height:844}]){await page.setViewportSize(size);await page.goto(base+'belief/those-who-said-no.html');
  assert.equal(await page.locator('.bp-person').count(),no.length);assert.equal(await page.locator('.bp-person .is-cost dd').count(),no.length);
  assert.equal(await page.locator('.bp-person>figure').count(),no.filter(p=>p.photo).length,'a portrait only where we have a free one');
  assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('.bp-wall a')].filter(a=>!document.getElementById(a.hash.slice(1))).map(a=>a.hash)),[]);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'the gallery fits the screen');}
 for(const p of no){const [url,hash]=p.link.split('#');const html=await (await page.request.get(base+url)).text();assert(html.includes(`id="${hash}"`),p.link);}
 await page.goto(base+'belief/judaism.html');await page.click('.bp-met a[href$="#yehuda-amital"]');await page.waitForURL(/those-who-said-no\.html#yehuda-amital$/);
 await page.goto(base+'index.html');await page.waitForFunction(()=>window.Theia);const ask=q=>page.evaluate(q=>Theia.profiles(q).then(l=>l.map(p=>p.url)),q);
 for(const [q,url] of [['Christianity','belief/christianity.html'],['christianty','belief/christianity.html'],['Vatican','belief/christianity.html'],['Protestants','belief/christianity.html#catholics-and-protestants-at-war'],['religion','belief/christianity.html'],['Belief & Power','belief/christianity.html'],['goa inquisition','belief/christianity.html#the-inquisition-in-goa'],['Old Believers','belief/christianity.html#russias-old-believers'],['witch trials','belief/christianity.html#witch-trials'],['Islam','belief/islam.html'],['Quran','belief/islam.html'],['Timbuktu shrines','belief/islam.html#the-shrines-of-timbuktu'],['Judaism','belief/judaism.html'],['Buddhism','belief/buddhism.html'],['Dalai Lama','belief/buddhism.html'],['Hinduism','belief/hinduism.html'],['Untouchability','belief/hinduism.html#untouchability'],['Secular humanism','belief/humanism.html'],['Bahai','belief/bahai.html'],['Jainism','belief/jainism.html'],['Mahavira','belief/jainism.html'],['Sikhism','belief/sikhism.html'],['Guru Nanak','belief/sikhism.html'],['Taoism','belief/daoism.html'],['Daoism','belief/daoism.html'],['Laozi','belief/daoism.html'],['Shinto','belief/shinto.html'],['Yasukuni','belief/shinto.html#war-criminals-honored-at-yasukuni'],['Zoroastrianism','belief/zoroastrianism.html'],['Parsis','belief/zoroastrianism.html'],['Haudenosaunee','belief/haudenosaunee.html'],['Iroquois','belief/haudenosaunee.html'],['Lakota','belief/lakota.html'],['Black Elk','belief/lakota.html'],['Yoruba','belief/yoruba.html'],['orisha','belief/yoruba.html'],['Torah','belief/judaism.html'],['Spinoza','belief/judaism.html#the-ban-on-baruch-spinoza'],['Those who said no','belief/those-who-said-no.html'],['Regina Jonas','belief/those-who-said-no.html#regina-jonas'],['Bartolome de las Casas','belief/those-who-said-no.html#bartolome-de-las-casas']])assert.equal((await ask(q))[0],url,q);
 for(const q of ['Rohingya genocide','Khmer Rouge','Bangladesh 1971','Stalin','Holocaust','Gaza','Vietnam War','Canada','slavery','Emmett Till','Afghanistan','Iran','September 11','Armenian genocide','ISIS','Yazidis','Taliban','child abuse'])assert.deepEqual(await ask(q),[],q);
 assert.deepEqual((await ask('sexual abuse')).map(u=>u.split('#')[0]).sort(),['belief/buddhism.html','belief/christianity.html','belief/hinduism.html','belief/judaism.html'],'the same failure is found in every tradition that has the chapter');
 await page.goto(base+'index.html?q=goa inquisition');await page.waitForSelector('#library-profiles li');await page.click('#library-profiles a');await page.waitForURL(/christianity\.html#the-inquisition-in-goa$/);
 for(const size of [{width:1366,height:900},{width:390,height:844}]){await page.setViewportSize(size);await page.goto(base+'belief.html');await page.goto(base+'belief/christianity.html#the-inquisition-in-goa');
  await page.evaluate(async()=>{for(let last=-1,same=0;same<4;){await new Promise(r=>setTimeout(r,250));same=scrollY===last?same+1:0;last=scrollY;}}); // the smooth scroll has ended
  const [top,under]=await page.evaluate(()=>[document.querySelector('#the-inquisition-in-goa .bp-when').getBoundingClientRect().top,Math.max(...[...document.querySelectorAll('header,.bp-index')].filter(e=>/sticky|fixed/.test(getComputedStyle(e).position)&&e.getBoundingClientRect().right>380).map(e=>e.getBoundingClientRect()).filter(r=>r.height<200).map(r=>r.bottom))]);
  assert(top>=under&&top<size.height/2,`a chapter link lands on its heading at ${size.width} (${top} under ${under})`);}
 const plain=await browser.newPage({javaScriptEnabled:false});await plain.goto(base+'belief.html');assert.equal(await plain.locator('.bp-family:visible').count(),fams.length,'every family can be read without JavaScript');await plain.goto(base+`belief/${data.profiles[0].id}.html`);assert.equal(await plain.locator('.bp-index li:visible').count(),9,'the index works without JavaScript');
 console.log('Belief & Power: all checks pass');
}finally{await browser.close();}
await import('./test_belief_timeline.mjs');  // One line of time for all of them
