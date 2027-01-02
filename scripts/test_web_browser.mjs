// Historical Web checks. Run: python3 -m http.server 8765 (repo root), then node scripts/test_web_browser.mjs
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.OA_BASE||'http://127.0.0.1:8765/';
const graph=JSON.parse(readFileSync(new URL('../data/web.json',import.meta.url)));
const theories=new Set(['events','expansion','good'].flatMap(f=>JSON.parse(readFileSync(new URL(`../data/${f}.json`,import.meta.url)))).filter(e=>['unproven','disproven'].includes(e.evidence_strength)).map(e=>e.id));
const ids=new Set(graph.nodes.map(n=>n.id));
assert.equal(ids.size,graph.nodes.length,'entry ids are unique');
for(const l of graph.links){
  assert(ids.has(l.a)&&ids.has(l.b)&&l.a!==l.b,`${l.a} -> ${l.b} joins two known entries`);
  assert(!theories.has(l.a)&&!theories.has(l.b),`${l.a} -> ${l.b} does not touch an unproven or disproven claim`);
  assert(l.ev.length&&l.ev.every(v=>v.q&&(v.s.length||l.level==='archive')&&v.s.every(i=>graph.sources[i]?.u)),`${l.a} -> ${l.b} has quoted evidence with sources`);
}
// Topic webs: every point and thread carries quoted evidence, and nothing unproven is drawn. build_web.py --check compares the quotes with the records.
const topics=JSON.parse(readFileSync(new URL('../data/topics.json',import.meta.url))),near=JSON.parse(readFileSync(new URL('../data/web-near.json',import.meta.url)));
assert(JSON.stringify(topics).length>50000);
for(const [id,p] of Object.entries(JSON.parse(readFileSync(new URL('../data/web-portraits.json',import.meta.url)))))assert(p.name&&p.alt&&p.credit&&p.title&&/^No known restrictions/.test(p.license)&&/^https:\/\/www\.loc\.gov\/item\//.test(p.link)&&readFileSync(new URL('../'+p.src,import.meta.url)).length>2000,`${id} portrait has its rights, source and file`);
for(const id of Object.keys(near.near))assert(!theories.has(id),`${id} is a claims record and gets no web`);
for(const item of Object.values(near.near))assert(item.p.length<=6&&item.p.every(p=>ids.has(p[0]))&&(item.w||[]).every(w=>near.webs[w]),'event webs point at known entries');
console.log(`Passed evidence rules for ${graph.links.length} links.`);
const browser=await chromium.launch({headless:true,...(process.env.OA_CHROMIUM?{executablePath:process.env.OA_CHROMIUM}:{}),args:['--no-sandbox']});
const open=async(hash,size={width:1280,height:900},extra={})=>{const page=await browser.newPage({viewport:size,...extra});page.errors=[];page.on('pageerror',e=>page.errors.push(e.message));await page.goto(base+'web.html'+hash);await page.waitForSelector('#web-stage[data-ready]');return page;};
try{
  let page=await open('');
  assert.match(await page.textContent('#web-heading'),/\d+ entries, \d+ sourced connections/);
  // Search by keyboard, then read evidence.
  await page.fill('#web-query','cointelpro');await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');
  assert.equal(await page.textContent('#web-panel h2'),'COINTELPRO: FBI campaign against U.S. activist groups');
  const row=page.locator('.web-link',{has:page.locator('summary b',{hasText:'Church Committee'})}).first();await row.locator('> summary').click();
  assert.match(await row.locator('blockquote').first().textContent(),/Book III documented the program/);
  assert(await row.locator('.web-ev a[href^="https://"]').count()>0,'evidence links to its sources');
  // Click a point in the drawing.
  // Opening the evidence can leave the page scrolled so that the fixed header covers this part of the map. Bring the map back into view, as a reader would.
  await page.evaluate(()=>document.querySelector('#web-stage canvas').scrollIntoView({block:'center',behavior:'instant'}));
  // A record opens as six branches. Its institutions are inside one of them.
  await page.waitForFunction(()=>window.OAWeb.still()&&window.OAWeb.at('+institutions'));await page.mouse.click(...await page.evaluate(()=>window.OAWeb.at('+institutions')));
  // The browser reports a new address a moment after the click, so wait for it instead of reading it at once.
  await page.waitForURL(/group=institutions/,{timeout:5000,waitUntil:'commit'});
  // Wait until the drawing has stopped and the point keeps its place on the screen; a fixed pause is too short on a busy machine.
  const [x,y]=await page.evaluate(async()=>{let last='',same=0;for(let i=0;i<600&&same<12;i++){await new Promise(requestAnimationFrame);const now=window.OAWeb.at('fbi').join();same=window.OAWeb.still()&&now===last?same+1:0;last=now;}return window.OAWeb.at('fbi');});
  await page.evaluate(()=>{window.taps=[];for(const t of ['pointerdown','pointerup','pointercancel'])document.addEventListener(t,e=>window.taps.push([t,e.target.id||e.target.className||e.target.tagName,Math.round(e.clientX),Math.round(e.clientY),Math.round(scrollY)].join(' ')),true);});
  await page.mouse.click(x,y);
  assert.match(await page.textContent('#web-panel h2'),/Federal Bureau of Investigation/,`a click on the point at ${Math.round(x)}, ${Math.round(y)} opens it: `+await page.evaluate(()=>[...window.taps,'now at '+window.OAWeb.at('fbi').map(Math.round),'scroll '+Math.round(scrollY)].join('; ')));
  assert.match(await page.textContent('#web-panel h2'),/Federal Bureau of Investigation/);assert.match(page.url(),/node=fbi/);
  await page.goBack();await page.waitForFunction(()=>document.querySelector('#web-panel h2').textContent.startsWith('COINTELPRO'));
  await page.click('#web-back');await page.waitForURL(u=>!u.href.includes('group='),{timeout:5000,waitUntil:'commit'});await page.click('#web-back');assert.match(await page.textContent('#web-panel h2'),/Start with a story/);
  // Records under review stay hidden until asked for.
  // nothing in the archive map may be cut off: every tag sits inside the frame and the stories scroll to their end
  const frame=page.viewportSize();
  for(const [width,height] of [[1280,700],[1100,720],[1440,900],[1512,860],[900,700],[390,844]]){
    await page.setViewportSize({width,height});await page.waitForTimeout(250);
    const cut=await page.evaluate(()=>{const box=document.querySelector('.web-layout').getBoundingClientRect(),panel=document.querySelector('.web-panel'),p=panel.getBoundingClientRect(),out=[];
      for(const b of document.querySelectorAll('.web-legend button')){const r=b.getBoundingClientRect();if(r.bottom>box.bottom+1||r.right>box.right+1||r.left<box.left-1)out.push(b.textContent)}
      if(p.bottom>box.bottom+1)out.push('story panel');panel.scrollTop=1e6;const last=panel.querySelector('.web-starts li:last-child').getBoundingClientRect();if(last.bottom>box.bottom+1)out.push('last story');panel.scrollTop=0;return out});
    assert.deepEqual(cut,[],`nothing cut off in the archive map at ${width}x${height}`);
  }
  await page.setViewportSize(frame);
  const count=async()=>Number((await page.textContent('#web-heading')).match(/(\d+) sourced/)[1]);
  const before=await count();await page.click('.web-review');assert(await count()>before,'review toggle adds links');assert.match(page.url(),/review=1/);
  await page.click('[data-kind="government"]');assert(await count()<before*2);await page.click('[data-kind="government"]');
  assert.deepEqual(page.errors,[]);await page.close();console.log('Passed search, evidence, drawing, history and filters.');
  // A route between two entries, each step with evidence; and an honest answer when there is none.
  page=await open('#from=vladimir-putin&to=omar-al-bashir');
  assert.equal(await page.locator('.web-chain > li').count(),5);assert.match(await page.textContent('#web-trace-result'),/does not show that the two ends/);
  await page.fill('#web-from','Boeing Company');await page.fill('#web-to','Mao Zedong');await page.click('#web-trace-form .primary');
  assert.match(await page.textContent('#web-trace-result'),/No documented route/);await page.close();
  // Trace a connection: suggestions stay on screen, choosing both ends draws the path, examples and swap work, and two points can be picked by keyboard-free clicks on the map.
  for(const height of [900,560]){page=await browser.newPage({viewport:{width:height===900?1280:390,height}});await page.goto(base+'web.html');await page.waitForSelector('html[data-topics]');await page.waitForSelector('[data-ready]');
   for(const block of ['start','center','end']){await page.evaluate(b=>document.querySelector('#web-from').scrollIntoView({block:b,behavior:'instant'}),block);await page.fill('#web-from','united');await page.waitForTimeout(150);const at=await page.evaluate(()=>{const r=document.querySelector('#web-from-list').getBoundingClientRect();return [r.top,r.bottom,innerHeight,document.querySelectorAll('#web-from-list [data-i]').length];});assert(at[0]>=0&&at[1]<=at[2]+1&&at[3]>0&&at[3]<=6,`the list stays on screen: ${at}`);}
   await page.fill('#web-from','king jr');await page.keyboard.press('Enter');await page.fill('#web-to','church committee');await page.keyboard.press('Enter');await page.waitForSelector('.web-answer');
   assert.match(await page.textContent('.web-answer'),/Martin Luther King Jr\. and Church Committee.* through COINTELPRO/);assert.match(page.url(),/from=martin-luther-king-jr&to=church/);
   await page.click('#web-swap');assert.match(await page.textContent('.web-answer'),/Church Committee.* and Martin/);await page.click('#web-clear');assert.equal(await page.locator('.web-answer').count(),0);
   await page.click('[data-ex="1"]');assert.match(await page.textContent('.web-answer'),/Criminal Court/);await page.click('#web-pick');assert.match(await page.textContent('#web-heading'),/first point/);
   if(height===900){const pt=id=>page.evaluate(i=>OAWeb.at(i),id);await page.evaluate(()=>document.querySelector('#web-stage').scrollIntoView({block:'center',behavior:'instant'}));await page.waitForTimeout(700);await page.mouse.click(...await pt('mkultra'));assert.match(await page.textContent('#web-heading'),/From .*second point/);await page.mouse.click(...await pt('united-states'));assert.equal(await page.locator('.web-answer').count(),1);}
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.close();}
  // A record whose only links are under review still opens from its story page.
  page=await open('#node=bhopal-gas-disaster');assert(await page.locator('.web-link').count()>0);await page.close();console.log('Passed traced routes and deep links.');
  for(const [width,height] of [[1000,800],[768,900],[390,844],[320,640]]){
    page=await open('#node=srebrenica-genocide',{width,height});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${width}px has no sideways scroll`);
    const box=await page.locator('#web-canvas').boundingBox();assert(box.width>280*Math.min(1,width/330)&&box.height>220,`${width}px drawing is usable (${Math.round(box.width)}x${Math.round(box.height)})`);
    assert(await page.locator('.web-link').count()>=5);await page.close();
  }
  // Topic webs: gallery, a point, a thread, the walk, the time slider, sharing and Back.
  page=await open('',{width:1440,height:900});
  // The landing page: the search between joined pictures, then the big questions, the archive map and the groups of webs. It is plain HTML, so it is there at once.
  const front=await page.evaluate(()=>{const y=q=>document.querySelector(q).getBoundingClientRect().top,ids=[...document.querySelectorAll('#tw-gallery h3 a,#tw-rest h3 a[href^="#web="]')].map(a=>a.getAttribute('href').slice(5)),row=q=>{const t=[...document.querySelectorAll(q)].map(c=>Math.round(c.getBoundingClientRect().top));return t.filter(v=>v===t[0]).length;};
   return {order:['#tw-find-all','#tw-gallery','#web-archive','#tw-rest'].map(y),webs:new Set(ids).size,cards:ids.length,questions:row('.wf-question'),perRow:row('[aria-labelledby="tw-g-wars"] .tw-card'),bare:[...document.querySelectorAll('.is-photo')].filter(c=>!(c.querySelector('.tw-fact a')||c.closest('.tw-timelines'))||!c.querySelector('img').alt||!c.querySelector('details a').textContent).length,
    wall:document.querySelectorAll('.wf-node').length,loose:[...document.querySelectorAll('.wf-hero [data-ends],.wf-line [data-ends]')].filter(a=>a.dataset.ends.split(' ').some(id=>!(a.closest('.wf-side')||a.closest('.wf-line')).querySelector(`[data-node="${id}"]`))).length,small:document.querySelectorAll('.wf-credits li a').length};});
  assert.deepEqual(front.order,[...front.order].sort((a,b)=>a-b));assert.equal(front.webs,Object.keys(near.webs).length+1,'every web plus the chain of wars');assert.equal(front.cards,front.webs,'no web twice');assert.equal(front.questions,3);assert.equal(front.perRow,4,'four cards in a row');assert.equal(front.bare,0,'every card has a sourced fact, and every picture a credit');assert.equal(front.wall,12);assert.equal(front.loose,0,'every thread joins two pictures');assert(front.small>12,'the small pictures are credited');
  // Pointing at a picture or an arc shows the sentence and source of its thread, which the link opens.
  for(const [at,says] of [['.wf-node[data-node="hampton"]','.wf-said'],['.wf-line [data-node="korean-war"]','.wf-line-said']]){const was=await page.textContent(says);await page.locator(at).scrollIntoViewIfNeeded();await page.locator(at).hover();await page.waitForFunction(([q,t])=>document.querySelector(q).textContent!==t,[says,was]);assert(await page.locator('.wf-node.is-lit,.wf-line .is-lit[data-node]').count()>=2);}
  const thread=await page.evaluate(()=>[...document.querySelectorAll('.wf-hero [data-ends],.wf-line [data-ends]')].map(a=>[a.getAttribute('href'),a.dataset.says]));assert.equal(thread.length,24);
  for(const [href,says] of [thread[0],thread[9],thread[23]]){await page.goto(base+'web.html'+href);await page.waitForFunction(t=>document.querySelector('#tw-body').textContent.includes(t),says);assert(await page.locator('#tw-body blockquote').count()>0);}
  await page.goto(base+'web.html');await page.waitForSelector('html[data-topics]');
  const asks=await page.locator('.tw-asks a').count();assert.equal(asks,3);
  for(let i=0;i<asks;i++){await page.locator('.tw-asks a').nth(i).click();await page.waitForFunction(()=>/documented step|No documented route/.test(document.querySelector('#tw-body').textContent));assert.match(await page.textContent('#tw-body'),/\d+ documented step/,'each example has an answer');await page.goto(base+'web.html');await page.waitForSelector('html[data-topics]');}
  await page.locator('.tw-fact a').first().click();await page.waitForSelector('#tw-body blockquote',{state:'attached'});await page.goto(base+'web.html');await page.waitForSelector('html[data-topics]');
  await page.click('#tw-gallery a[href="#web=jeffrey-epstein"]');await page.waitForSelector('#tw-view:not([hidden]) .tw-point',{state:'attached'});
  assert.equal(await page.textContent('#tw-title'),'Jeffrey Epstein');
  assert.equal(await page.locator('.tw-point:visible').count(),4,'a web opens on four key points');assert.equal(await page.locator('.tw-brief li').count(),4);assert(await page.locator('.tw-foot').isHidden(),'the opening view keeps the other tools away');
  const report=await page.locator('#tw-steps a').getAttribute('href');assert.match(report,/events\/jeffrey-epstein-case\.html/,'the full report opens in the library');await page.click('[data-grow="all"]');await page.waitForTimeout(800);
  const points=await page.locator('.tw-point:visible').count();assert(points>10);
  const clash=await page.evaluate(()=>{const r=[...document.querySelectorAll('.tw-point')].map(b=>b.getBoundingClientRect());let n=0;r.forEach((a,i)=>r.slice(i+1).forEach(b=>{if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>8&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>8)n++;}));return n;});assert.equal(clash,0,'points do not cover each other');
  await page.locator('.tw-point').first().click();assert(await page.locator('#tw-body blockquote').count()>0,'a point shows its quoted evidence');assert(await page.locator('#tw-body a[href^="https://"]').count()>0);assert.match(page.url(),/point=/);
  const shared=page.url(),heading=await page.textContent('#tw-body h2');
  await page.click('#tw-steps [data-step="1"]');assert.notEqual(await page.textContent('#tw-body h2'),heading,'Next moves on');
  await page.goto(base+'web.html#web=civil-war');await page.waitForFunction(()=>document.querySelector('#tw-title').textContent==='American Civil War');
  await page.goBack();await page.waitForFunction(()=>document.querySelector('#tw-title').textContent==='Jeffrey Epstein');if(await page.locator('[data-grow="all"]').count())await page.click('[data-grow="all"]');
  await page.evaluate(()=>{const r=document.querySelector('#tw-year');r.value=r.min;r.dispatchEvent(new Event('input',{bubbles:true}));});
  assert(await page.locator('.tw-point:disabled').count()>0,'the slider hides later points');

  await page.click('.tw-bar a');await page.waitForSelector('#tw-gallery:not([hidden])');assert(await page.locator('#web-canvas').evaluate(c=>c.width>300),'the archive map redraws');
  assert.deepEqual(page.errors,[]);await page.close();
  page=await browser.newPage();await page.goto(shared);await page.waitForSelector('#tw-body h2');await page.waitForFunction(h=>document.querySelector('#tw-body h2').textContent===h,heading);await page.close();
  for(const width of [1100,1000,768,390,320]){page=await browser.newPage({viewport:{width,height:844}});for(const id of ['americas-wars','follow-the-money','who-owns-the-media','all-webs']){await page.goto(base+'web.html#web='+id);await page.waitForSelector('.tw-point',{state:'attached'});await page.waitForTimeout(300);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${id} at ${width}px has no sideways scroll`);}await page.close();}
  // Search, "How are these connected?", money and suggestions.
  page=await open('',{width:1440,height:900});
  await page.fill('#tw-find-all input','selma');await page.keyboard.press('Enter');await page.waitForFunction(()=>location.hash.includes('civil-rights-movement'));assert.equal(await page.textContent('#tw-body h2'),'Selma');
  // Theia runs every search bar: typos, questions answered from the records, and an honest empty answer.
  assert.equal(await page.locator('.web-main input[type=search]').count(),await page.locator('.web-main .theia-input-wrap .theia-eye').count(),'every search bar has Theia');
  await page.goto(base+'web.html');await page.waitForSelector('html[data-topics]');
  await page.fill('#tw-find-all input','kisinger');await page.waitForFunction(()=>/read this as “kissinger”.*Henry Kissinger/s.test(document.querySelector('#tw-find-all ul').textContent));
  await page.fill('#tw-find-all input','who funded the contras');await page.waitForFunction(()=>/Iran–Contra.*Found in the record/s.test(document.querySelector('#tw-find-all ul').textContent));
  await page.fill('#tw-find-all input','zzqqx');await page.waitForFunction(()=>/Nothing matches/.test(document.querySelector('#tw-find-all ul').textContent));
  await page.fill('#tw-find-all input','selma');await page.keyboard.press('Enter');await page.waitForFunction(()=>location.hash.includes('civil-rights-movement'));
  await page.fill('#tw-find input','king');await page.waitForSelector('#tw-stage.is-lit');await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');assert.equal(await page.textContent('#tw-body h2'),'Martin Luther King Jr.');
  await page.click('[data-connect]');await page.waitForFunction(()=>window.OAConnect.key('richard-nixon'));await page.fill('#tw-second input','salvador allende');await page.keyboard.press('Enter');await page.waitForSelector('.tw-route');
  const hops=await page.locator('.tw-route>li').count();assert(hops>1&&await page.locator('.tw-route blockquote').count()>=hops-1,'every step of a route has its quote');assert.match(await page.textContent('#tw-body'),/does not show that the two ends/);
  const link=page.url();await page.goBack();await page.waitForSelector('#tw-second');await page.goBack();await page.waitForFunction(()=>!document.querySelector('#tw-second')&&!document.querySelector('.tw-route'));
  await page.goto(link);await page.reload();await page.waitForSelector('.tw-route');
  assert.equal(await page.evaluate(()=>{const e=window.OAConnect.entries().map(x=>x.ref);let bad=0;e.slice(0,60).forEach(a=>e.slice(-60).forEach(b=>{const r=window.OAConnect.route(a,b);if(r&&r.steps.slice(0,-1).some(s=>s.node==='united-states'))bad++;}));return bad;}),0,'no route runs through a whole government');
  assert.match(await page.locator('.tw-suggest a').count()?await page.locator('.tw-suggest a').getAttribute('href'):'template=suggest-link.yml',/template=suggest-link\.yml/);
  await page.goto(base+'web.html#web=follow-the-money');await page.click('[data-grow="all"]');await page.waitForSelector('.tw-thread.is-money');
  const wide=await page.evaluate(()=>[...document.querySelectorAll('.tw-thread.is-money')].map(l=>parseFloat(l.style.strokeWidth)));assert(Math.max(...wide)>Math.min(...wide)*2,'larger sums are thicker');assert((await page.locator('.tw-sum').allTextContents()).includes('$771 billion'));
  assert.deepEqual(page.errors,[]);await page.close();
  // Proof, the sources layer, documents, the other side and what was hidden.
  const topics=JSON.parse(readFileSync(new URL('../data/topics.json',import.meta.url))).webs,pointsOf=w=>w.strands.flatMap(s=>s.points),flat=topics.flatMap(w=>pointsOf(w).map(p=>({...p,web:w.id})));
  assert(flat.every(p=>['record','reported','alleged'].includes(p.proof)),'every point says how strong its proof is');
  page=await open('',{width:1440,height:900});await page.goto(base+'web.html#web=monopolies');await page.click('[data-grow="all"]');await page.waitForSelector('.tw-thread.is-alleged');
  const mono=topics.find(w=>w.id==='monopolies'),shown=()=>page.locator('.tw-point:not(:disabled)').count();
  assert.equal(await shown(),pointsOf(mono).length);await page.click('[data-proof="alleged"]');assert.equal(await shown(),pointsOf(mono).filter(p=>p.proof!=='alleged').length,'accusations can be hidden');await page.click('[data-proof="alleged"]');
  await page.click('.tw-point[data-point="standard"]');assert.match(await page.textContent('.tw-proof'),/Official record/);await page.waitForFunction(()=>document.querySelector('.tw-figure.is-doc img').naturalWidth>300);
  await page.click('[data-zoom]');assert(await page.locator('#tw-zoom').evaluate(d=>d.open));await page.keyboard.press('Escape');assert.equal(await page.textContent('#tw-body h2'),'Standard Oil','Escape closes only the picture');
  await page.click('#tw-share summary');await page.click('#tw-sources');assert(await page.locator('#tw-sources').isHidden(),'the menu closes');assert(await page.locator('.tw-docs li').count()>10);await page.locator('.tw-docs button').first().click();
  const rests=await page.locator('.tw-ties li').count();assert(rests>1);assert.equal(await page.locator('.tw-point.is-on').count(),rests,'the points that rest on a source light up');
  const layerUrl=page.url(),layerName=await page.textContent('#tw-body h2');await page.goto(layerUrl);await page.reload();await page.waitForSelector('.tw-ties li');assert.equal(await page.textContent('#tw-body h2'),layerName,'a source view can be shared');
  const side=flat.find(p=>p.other);await page.goto(base+`web.html#web=${side.web}&point=${side.id}`);await page.waitForSelector('.tw-other blockquote',{state:'attached'});
  const kept=flat.find(p=>p.hidden&&p.web==='cia-coups');await page.goto(base+`web.html#web=cia-coups&point=${kept.id}`);await page.waitForSelector('.tw-hidden');assert.match(await page.textContent('.tw-hidden'),new RegExp(kept.hidden.from+'.*'+kept.hidden.to));
  await page.selectOption('#tw-by','found');await page.evaluate(y=>{const r=document.querySelector('#tw-year');r.value=y;r.dispatchEvent(new Event('input',{bubbles:true}));},kept.hidden.to-1);
  assert(await page.locator(`.tw-point[data-point="${kept.id}"]`).isDisabled(),'a secret stays hidden until the year it came out');
  assert.deepEqual(page.errors,[]);await page.close();
  // The index of webs, comparing, what changed, and saving.
  const all=JSON.parse(readFileSync(new URL('../data/topics.json',import.meta.url)));
  page=await open('',{width:1440,height:900});assert.equal(await page.locator('.tw-news li').count(),3);assert(all.changes.every((c,i)=>!i||c.date<=all.changes[i-1].date),'newest change first');
  await page.locator('.tw-news a').first().click();await page.waitForSelector('.tw-changed');
  await page.goto(base+'web.html#web=all-webs');await page.waitForFunction(()=>document.querySelector('#tw-title').textContent==='How the webs link');
  assert.equal(await page.locator('.tw-point').count(),all.webs.length);assert.equal(await page.locator('.tw-knot').count(),all.pairs.length);
  await page.locator('#tw-body .tw-ties button').first().click();assert(await page.locator('#tw-body blockquote').count()>0,'a link between two webs has its quote');await page.click('#tw-body a[href^="#compare="]');await page.waitForSelector('#tw-compare:not([hidden]) svg');assert(await page.locator('#tw-view').isHidden());
  const most=all.pairs.reduce((a,b)=>(b.shared||[]).length>(a.shared||[]).length?b:a);
  await page.selectOption('#tw-cmp-a',most.a);await page.selectOption('#tw-cmp-b',most.b);assert.equal(await page.locator('.tw-bridge').count(),most.shared.length,'every shared point is joined');assert.equal(await page.locator('.tw-cmp-list article').count(),most.shared.length);
  await page.reload();await page.waitForSelector('.tw-bridge');await page.goBack();await page.goBack();await page.waitForSelector('#tw-view:not([hidden]),#tw-compare:not([hidden])');
  await page.goto(base+'web.html#web=cia-coups');await page.waitForFunction(()=>document.querySelector('#tw-title').textContent==='The CIA and the coups');
  for(const [button,end] of [['#tw-picture','.png'],['#tw-list','.txt']]){if(!await page.locator('#tw-share').evaluate(d=>d.open))await page.click('#tw-share summary');const [file]=await Promise.all([page.waitForEvent('download'),page.click(button)]);assert.equal(file.suggestedFilename(),'cia-coups'+(end==='.txt'?'-sources':'')+end);const size=readFileSync(await file.path()).length;assert(size>(end==='.txt'?3000:200000),`${end} has content (${size})`);}
  assert.deepEqual(page.errors,[]);await page.close();
  // One story: a single Play button walks the points in time order, follows the money and ends on who paid.
  for(const id of ['europe-money','war-of-1812']){page=await open('',{width:1440,height:900});await page.clock.install();const w=all.webs.find(x=>x.id===id),n=pointsOf(w).length;
    await page.goto(base+'web.html#web='+id);await page.click('#tw-steps [data-play]');assert.equal(await page.textContent('#tw-steps [data-play]'),'Pause');const years=[];
    for(let i=1;i<=n;i++){assert.match(await page.textContent('#tw-steps'),new RegExp(`${i} of ${n}`));years.push(+await page.textContent('.tw-now'));if(i===2){await page.click('#tw-steps [data-play]');await page.clock.runFor(30000);assert.match(await page.textContent('#tw-steps'),new RegExp(`2 of ${n}`),'Pause holds the story');await page.click('#tw-steps [data-play]');}
      for(let t=0;t<60&&!await page.evaluate(k=>!document.querySelector('#tw-page').hidden||document.querySelector('#tw-steps').textContent.includes(k+' of '),i+1);t++)await page.clock.runFor(500);}
    assert.deepEqual(years,[...years].sort((a,b)=>a-b),'the story runs forward in time');
    if(w.flows.length)for(let t=0;t<90&&await page.evaluate(()=>document.activeElement.id!=='lg-end');t++)await page.clock.runFor(1000);
    assert.equal(await page.evaluate(()=>document.activeElement.id),'lg-end','the story ends on who paid');assert.deepEqual(page.errors,[]);await page.close();}
  // Trace a dollar, who benefited and who paid, and what is still unknown.
  assert(all.webs.every(w=>w.ledger.gained.length&&w.ledger.paid.length),'every web shows both sides');assert(all.webs.every(w=>w.ledger[w.ledger.headline[0]][w.ledger.headline[1]].figure&&w.ledger.after.every(r=>r.ev.length)),'one headline number, and evidence for what happened afterward');
  assert(all.webs.flatMap(w=>w.flows).every(f=>f.steps[0].role==='payer'&&f.steps.some(s=>s.role==='middle')&&f.steps.at(-1).role==='result'&&f.steps.every(s=>s.ev.length)),'every trail runs from a payer to a result, with evidence at each step');
  const money=all.webs.find(w=>w.id==='follow-the-money'),first=money.flows[0];
  page=await open('',{width:1440,height:900});await page.goto(base+'web.html#web=follow-the-money');await page.click('.tw-tabs a:has-text("Trace a dollar")');
  await page.waitForSelector('.tr-stage');assert(await page.locator('.tw-layout').isHidden());assert.equal(await page.locator('.tr-pick a').count(),money.flows.length);assert.equal(await page.locator('.tr-stage>ol>li').count(),first.steps.length);
  await page.click('#tr-play');await page.waitForSelector('.tr-coins g',{state:'attached',timeout:9000});await page.waitForFunction(()=>/Step 2/.test(document.querySelector('#tr-count').textContent));assert.equal(await page.locator('.tr-pipes .is-full').count(),1,'the pipe fills behind the money');
  await page.click('#tr-play');await page.locator('.tr-stage button').last().click();assert.equal(await page.textContent('#tr-play'),'Play again');assert(await page.locator('[data-trail-move="1"]').isDisabled());
  await page.click('[data-trail-end]');assert.equal(await page.evaluate(()=>document.activeElement.id),'lg-end','the trail ends on who benefited, who paid');await page.waitForFunction(()=>Math.abs(document.querySelector('#lg-end').getBoundingClientRect().top)<200);
  assert.equal(await page.locator('.tw-tabs a').count(),3,'the trail and the panel share one tab');assert.equal(await page.textContent('.lg-top>strong'),money.ledger[money.ledger.headline[0]][money.ledger.headline[1]].figure);assert.equal(await page.locator('.lg-after>ul>li').count(),money.ledger.after.length);
  assert.equal(await page.locator('.lg path').count(),await page.locator('.lg-side>ul>li').count(),'one thread for each row');await page.locator('.lg summary').first().click();assert(await page.locator('.lg blockquote').first().isVisible());
  await page.goto(base+'web.html#web=gulf-war&ledger=1');await page.waitForSelector('.lg');assert.equal(await page.locator('.tr-stage').count(),0,'a web with no payment records shows only the panel');assert.match(await page.textContent('.lg-after'),/Unknown/);
  await page.goto(base+'web.html#web=follow-the-money&ledger=1');await page.waitForSelector('.tr-stage');assert(await page.evaluate(()=>scrollY>200),'the panel address opens at the panel');await page.reload();await page.waitForSelector('.lg');await page.click('.tw-tabs a:first-child');await page.click('[data-grow="all"]');await page.waitForSelector('.tw-knot');assert(await page.locator('#tw-page').isHidden());assert(await page.locator('.tw-point.is-unknown').count()>=2);
  await page.click('.tw-point[data-point="dark"]');assert.match(await page.textContent('#tw-body'),/How we know it is missing/);
  const end=pointsOf(money).reduce((a,p)=>p.year>=a.year?p:a).id;await page.goto(base+'web.html#web=follow-the-money&point='+end);await page.click('#tw-steps a.primary');await page.waitForSelector('.lg');
  assert.deepEqual(page.errors,[]);await page.close();
  // Charts: every bar has a figure and evidence, the longest bar is the largest sum, and a bar opens its evidence.
  const charted=all.webs.filter(w=>w.charts);assert(charted.length>=2);assert(charted.flatMap(w=>w.charts.flatMap(c=>c.rows)).every(r=>r.figure&&r.usd>0&&r.ev.length),'every bar has a figure and evidence');
  page=await open('',{width:1440,height:900});await page.goto(base+'web.html#web=jeffrey-epstein&trail=fortune');await page.waitForSelector('.mc');assert.equal(await page.locator('.mc').count(),charted.find(w=>w.id==='jeffrey-epstein').charts.length);
  await page.locator('.mc summary').first().click();assert(await page.locator('.mc-ev').first().isVisible(),'a bar opens its evidence');assert.deepEqual(page.errors,[]);await page.close();
  for(const width of [1000,768,390,320]){page=await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce'});for(const end of ['follow-the-money&trail=opioids','jeffrey-epstein&trail=fortune','europe-money&ledger=1']){await page.goto(base+'web.html#web='+end);await page.waitForSelector('.tr-stage,.lg');await page.waitForTimeout(200);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${end} at ${width}px has no sideways scroll`);}
    await page.goto(base+'web.html#web=follow-the-money&trail=opioids');await page.waitForSelector('.tr-stage');await page.click('[data-trail-move="1"]');assert.match(await page.textContent('#tr-count'),/Step 2/,'with reduced motion the step changes at once');await page.close();}
  // Click to grow, the evidence behind a link, what a mention means, how the system failed, and survivors first.
  const ep=all.webs.find(w=>w.id==='jeffrey-epstein'),epPoints=pointsOf(ep),named=epPoints.filter(p=>p.kind==='person'||p.kind==='corporation');
  assert(named.every(p=>p.standing),'every person and company says what the mention means');assert(ep.paths.every(p=>p.steps.every(s=>s.ev.length)),'every step has evidence');
  const speakers=epPoints.filter(p=>p.standing?.is==='survivor').map(p=>p.name);assert(epPoints.filter(p=>p.standing?.is==='survivor').every(p=>!p.face&&!p.pic),'no survivor has a photo');const voices=ep.paths.find(p=>p.kind==='voices').steps;assert(speakers.every(n=>voices.some(s=>s.name===n)),'every survivor on the web is heard in Survivors first');assert(voices.every(s=>s.words&&!s.face&&!s.pic),'every survivor there has her own words and no photo');/* build_web.py checks that each one spoke publicly under her own name */
  page=await open('',{width:1440,height:900});await page.goto(base+'web.html#web=jeffrey-epstein');await page.waitForSelector('.is-seed');const visible=()=>page.locator('.tw-point:visible').count();
  assert.equal(await visible(),4);
  for(const [width,height,only] of [[1440,900],[1100,760],[1440,900,ep],[1030,760,ep]]){await page.setViewportSize({width,height});for(const w of only?[only]:all.webs.concat(ep)){const to=base+'web.html#web='+w.id;if(page.url()!==to)await page.goto(to);/* else: the open web is only resized, and its labels must glide to places that fit */await page.waitForFunction(t=>document.querySelector('#tw-title').textContent===t,w.title);await page.waitForTimeout(750);
    // Name the labels that touch or leave the drawing, and by how much, so that a failure on another machine can be understood.
    const bad=await page.evaluate(()=>{const stage=document.querySelector('.tw-stage').getBoundingClientRect(),els=[...document.querySelectorAll('.tw-point:not(.is-unseen)'),document.querySelector('.tw-hub')],boxes=els.map(b=>b.getBoundingClientRect()),name=i=>els[i].innerText.replace(/\s+/g,' ').slice(0,60),out=[];
     boxes.forEach((a,i)=>{const over=Math.max(stage.top-a.top,a.bottom-stage.bottom,stage.left-a.left,a.right-stage.right);if(over>0)out.push(`“${name(i)}” leaves the drawing by ${over.toFixed(1)}`);boxes.slice(i+1).forEach((b,j)=>{const x=Math.min(a.right,b.right)-Math.max(a.left,b.left),y=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);if(x>4&&y>4)out.push(`“${name(i)}” and “${name(i+1+j)}” overlap by ${x.toFixed(1)} x ${y.toFixed(1)}`);});});
     return out.length?`${out.join('; ')} (drawing ${stage.width.toFixed()} x ${stage.height.toFixed()}, ${boxes.map(b=>[b.left-stage.left,b.top-stage.top,b.width,b.height].map(Math.round).join(',')).join(' | ')})`:'';});
    assert.equal(bad,'',`${w.id}: key points fit and do not touch at ${width}px`);}}
  await page.setViewportSize({width:1440,height:900});await page.waitForTimeout(900);
  await page.click('[data-hub]');await page.waitForSelector('.tw-stage:not(.is-seed)');assert.equal(await page.locator('.tw-strand>h3:visible').count(),ep.strands.length);assert.equal(await visible(),4,'the key points stay');
  const cash=ep.strands.findIndex(s=>s.name==='The banks'),key=ep.brief.filter(b=>!ep.strands[cash].points.some(p=>p.id===b.point)).length;await page.click(`[data-strand="${cash}"]`);assert.equal(await visible(),ep.strands[cash].points.length+key,'a part opens its own points');
  await page.click('.tw-point[data-point="jpmorgan"]');const grownTo=await visible();assert(grownTo>ep.strands[cash].points.length+key,'a point draws what it connects to');assert.match(await page.textContent('.cs-badge'),/not a finding of guilt/);
  await page.locator('.tw-knot:visible').first().click();assert.match(await page.textContent('#tw-body .tw-kind'),/Why are these connected/);assert(await page.locator('#tw-body blockquote').count()>0);
  await page.click('[data-grow="back"]');assert(await visible()<grownTo,'Back takes away the last ring');await page.click('[data-grow="all"]');assert.equal(await visible(),epPoints.length);
  await page.goto(base+'web.html#web=jeffrey-epstein&thread='+ep.ties.findIndex(t=>t.a==='black'));await page.reload();await page.waitForFunction(()=>/Page 10 of the document/.test(document.querySelector('#tw-body').textContent));
  await page.click('.tw-tabs a:has-text("What a mention means")');await page.waitForSelector('.cs-ladder');const ladder=await page.textContent('.cs-ladder');assert(named.filter(p=>p.standing.is!=='survivor').every(p=>ladder.includes(p.name)));assert(speakers.every(n=>!ladder.includes(n)),'survivors are not ranked with the others');
  // A move between tabs draws the page once. A second drawing would pull it out from under the reader.
  await page.evaluate(()=>{window.drawn=0;new MutationObserver(m=>{for(const x of m)for(const n of x.addedNodes)if(n.className==='cs-chain')window.drawn++;}).observe(document.querySelector('#tw-page'),{childList:true});});
  await page.click('.tw-tabs a:has-text("How the system failed")');await page.waitForSelector('.cs-chain');await page.waitForTimeout(400);assert.equal(await page.evaluate(()=>window.drawn),1,'one move draws the page once');const fails=ep.paths.find(p=>p.kind==='failed').steps.length;assert.equal(await page.locator('.cs-fail').count(),fails);
  const dots=await page.locator('.cs-strip button').evaluateAll(b=>b.map(x=>x.getBoundingClientRect().left));assert(dots.every((x,i)=>!i||x-dots[i-1]>=34),'numbers on the time line do not cover each other');await page.locator('.cs-strip button').last().click();await page.waitForFunction(i=>document.activeElement.id==='case-'+i,fails-1);
  await page.click('.tw-tabs a:has-text("Survivors first")');await page.waitForSelector('.cs-safe');assert.match(await page.textContent('.cs-help'),/800-656-4673/);assert.equal(await page.locator('.cs-voices img').count(),0);assert.equal(await page.locator('.cs-voices>li:not(.cs-rest)').count(),await page.locator('.cs-voices>li:not(.cs-rest)>div>blockquote').count(),'every survivor named here speaks in her own words');assert.match(await page.textContent('.cs-rest'),/More than 1,000[\s\S]*includes relatives/,'the unnamed carry a count, and who counted');
  await page.goto(base+'web.html#web=civil-war');await page.waitForSelector('.is-seed');await page.locator('.tw-brief button').first().click();await page.waitForSelector('#tw-body blockquote');await page.click('[data-grow="start"]');await page.waitForSelector('.is-seed');assert.equal(await visible(),4,'back to the key points');assert.deepEqual(page.errors,[]);await page.close();
  for(const width of [1000,390,320]){page=await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce'});for(const end of ['','&mention=1','&path=failed','&path=survivors']){await page.goto(base+'web.html#web=jeffrey-epstein'+end);await page.waitForSelector(end?'.cs-head':'.tw-brief');await page.waitForTimeout(200);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${end||'web'} at ${width}px has no sideways scroll`);}
    await page.goto(base+'web.html#web=jeffrey-epstein');assert(await page.locator('.tw-stage').isHidden(),'a phone opens on the summary');await page.click('[data-grow="all"]');assert.equal(await page.locator('.tw-point:visible').count(),epPoints.length,'the whole list opens on a phone');await page.close();}
  // Secrets Exposed: how each secret came out, on the library cards and as a filter.
  page=await browser.newPage();await page.goto(base+'index.html?category=covert');await page.waitForSelector('.library-out button');assert.equal(await page.locator('.library-out button').count(),5);
  const wayCount=+(await page.textContent('[data-out="leaked"] small'));await page.click('[data-out="leaked"]');await page.waitForFunction(n=>document.querySelector('#library-count').textContent.startsWith(n+' '),wayCount);assert.match(page.url(),/out=leaked/);
  assert.equal(await page.locator('.record-card .oa-out.is-leaked').count(),wayCount);await page.reload();await page.waitForSelector('[data-out="leaked"][aria-pressed="true"]');
  await page.click('[data-library-category="history"]');await page.waitForFunction(()=>document.querySelector('#library-out').hidden&&!location.search.includes('out='));await page.close();
  // The other main categories have tags too, and four records fit in a row on a computer.
  page=await browser.newPage({viewport:{width:1440,height:1000}});page.errors=[];page.on('pageerror',e=>page.errors.push(e.message));
  for(const [cat,key,tag] of [['history','justice','convicted'],['claims','topic','space-aliens'],['claims','label','contested'],['good','kind','rights-law']]){
   await page.goto(base+'index.html?category='+cat);const chip=`[data-${key}="${tag}"]`;await page.waitForSelector(chip);assert.equal(await page.evaluate(()=>getComputedStyle(document.querySelector('.result-list')).gridTemplateColumns.split(' ').length),4);
   const n=+(await page.textContent(chip+' small'));assert(n>0);await page.click(chip);await page.waitForFunction(k=>document.querySelector('#library-count').textContent.startsWith(k+' '),n);
   assert(page.url().includes(`${key}=${tag}`));await page.reload();await page.waitForSelector(chip+'[aria-pressed="true"]');
  }
  await page.goto(base+'index.html?category=history&justice=pardoned');await page.waitForSelector('.record-card .oa-out.is-pardoned');assert.match(await page.locator('.record-card .oa-out.is-pardoned').first().getAttribute('title'),/From the record: “/);
  assert.equal(await page.locator('.library-out:visible').count(),1,'only the open category shows its tags');assert.deepEqual(page.errors,[]);await page.close();
  // The small web on an event page.
  page=await browser.newPage();await page.goto(base+'events/my-lai-massacre.html');await page.click('#ack');await page.waitForSelector('.oa-mini-node',{state:'attached'});
  assert.equal(await page.locator('.oa-mini-node').count(),near.near['my-lai-massacre'].p.length);assert.match(await page.locator('.oa-mini-guides a').first().getAttribute('href'),/web\.html#web=vietnam-war/);await page.close();
  console.log('Passed topic webs and event webs.');
  page=await open('',{width:1280,height:900},{reducedMotion:'reduce'});await page.click('[data-open="holocaust"]');assert.match(await page.textContent('#web-panel h2'),/Holocaust/);await page.close();
  page=await browser.newPage();await page.goto(base+'index.html');assert.deepEqual(await page.locator('.site-nav > a').allTextContents(),['Evidence Vault','Atlas of Humanity']);assert(await page.locator('.site-nav > a').nth(1).isVisible());
  const look=sel=>page.locator(sel).evaluate(e=>{const c=getComputedStyle(e);return [c.color,c.backgroundImage,c.boxShadow].join()}),chosen=await look('.site-nav > a[aria-current]');await page.goto(base+'methodology.html');assert.equal(await look('.cc-launch'),chosen,'a page inside the Control Center marks it as selected');await page.setViewportSize({width:1600,height:900});await page.goto(base+'atlas.html');await page.waitForSelector('.oa-institution-nav a[aria-current]');assert.equal(await look('.oa-institution-nav > a[aria-current]'),chosen,'the Atlas is marked like every other section');
  await page.goto(base+'web.html');assert.deepEqual(await page.locator('#timelines h3 a').evaluateAll(l=>l.map(a=>a.getAttribute('href'))),['gaza-timeline.html','belief/timeline.html'],'timelines are kept in the Historical Web');await page.goto(base+'people/index.html');assert.equal(await page.locator('.cc-group .cc-tile[data-cc="web"]').evaluate(a=>new URL(a.href).pathname.endsWith('/web.html')&&!a.href.includes('/people/')),true);
  console.log('Passed narrow screens, reduced motion and navigation.');
}finally{await browser.close();}
