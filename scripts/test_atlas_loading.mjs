// The Atlas downloads only what the first view needs, and stays usable when the globe cannot load.
// Run: python3 -m http.server 8765 (repo root), then node scripts/test_atlas_loading.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.OA_BASE||'http://127.0.0.1:8765/';
const boot=fs.readFileSync(new URL('../assets/js/boot.mjs',import.meta.url),'utf8');
const early=[...boot.match(/for \(const name of \[(.*?)\]/s)[1].matchAll(/'([\w-]+)'/g)].map(m=>m[1]);
for(const name of early)assert.ok(boot.includes(`load('assets/js/${name}.js')`),`boot.mjs fetches ${name}.js early but never runs it`);

const gl=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'];
const browser=await chromium.launch({args:gl}),noGL=await chromium.launch({args:['--no-sandbox','--disable-gpu','--disable-3d-apis']});
const LATER=/earth-blue-marble\.webp|earth-water|earth-topology|data\/history\.json/;
const ready=p=>p.waitForFunction(()=>window.OAAtlas&&document.querySelector('#oa-atlas-loading').hidden,null,{timeout:45000});
const run=async(name,b,fn)=>{const c=await b.newContext({viewport:{width:1280,height:800}}),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  try{await fn(p);assert.deepEqual(errors,[]);console.log('Passed:',name);}catch(e){e.message=`${name}: ${e.message}`;throw e;}finally{await c.close();}};
// The list has to work by itself: every record in it, and a record opens from the keyboard.
const listWorks=async p=>{await p.locator('#oa-atlas-loading [data-fallback=list]').click();
  const first=p.locator('.oa-atlas-list [data-record]').first();await first.waitFor({state:'visible',timeout:20000});
  await first.focus();await p.keyboard.press('Enter');await p.locator('#story h2').first().waitFor({state:'visible',timeout:20000});};
try{await Promise.all([
  run('nothing is downloaded twice, and the extras wait for the globe',browser,async p=>{
    const seen=new Map();let up=false;const tooSoon=[];
    const open=new Set();p.on('request',r=>open.add(r));for(const end of ['requestfinished','requestfailed'])p.on(end,r=>open.delete(r));
    p.on('request',r=>{const u=new URL(r.url());if(!u.href.startsWith(base))return;seen.set(u.pathname,(seen.get(u.pathname)||new Set()).add(u.search));if(!up&&LATER.test(u.pathname))tooSoon.push(u.pathname);});
    await p.exposeFunction('oaUp',()=>{up=true;});
    await p.addInitScript(()=>{let a;Object.defineProperty(window,'OAAtlas',{configurable:true,get:()=>a,set:v=>{const r=v.ready;v.ready=function(){window.oaUp();return r.apply(this,arguments);};a=v;}});});
    await p.goto(base+'atlas.html');await ready(p);await p.waitForLoadState('networkidle').catch(e=>{throw new Error(`${e.message} Still open: ${[...open].map(r=>r.url()).join(', ')||'nothing'}`);});
    assert.deepEqual([...seen].filter(([,q])=>q.size>1).map(([f])=>f),[],'the same file was fetched under two addresses');
    assert.ok(![...seen.keys()].some(x=>x.endsWith('history.json')),'the histories wait until a place\'s History is chosen');
    assert.ok(![...seen.keys()].some(x=>/data\/(events\.json|records\/)/.test(x)),'full texts wait until a record is opened');
    assert.deepEqual(tooSoon,[],'these should wait until the globe is on screen');
    for(const f of ['earth-blue-marble.webp','earth-water.webp','earth-topology.webp']){for(let i=0;i<100&&![...seen.keys()].some(x=>x.endsWith(f));i++)await p.waitForTimeout(100);assert.ok([...seen.keys()].some(x=>x.endsWith(f)),f+' never arrives');}
  }),
  run('a place opened before the histories arrive gets its history when they do',browser,async p=>{
    let go;const gate=new Promise(r=>{go=r;});await p.route('**/data/history.json',async r=>{await gate;await r.continue();});
    await p.goto(base+'atlas.html');await ready(p);await p.waitForFunction(()=>window.OurAtrocities.openPlace('Germany'),null,{timeout:20000});await p.click('#place-tab-history');
    assert.equal(await p.locator('#story .place-history li').count(),0);go();
    await p.locator('#story .place-history li').first().waitFor({timeout:20000});
  }),
  run('no WebGL: the message shows and the list works',noGL,async p=>{await p.goto(base+'atlas.html');await p.waitForFunction(()=>/WebGL/.test(document.querySelector('#oa-atlas-loading').textContent),null,{timeout:45000});await listWorks(p);}),
  run('the globe library is blocked: the list works',browser,async p=>{await p.route(/globe\.gl/,r=>r.abort());await p.goto(base+'atlas.html');await p.waitForFunction(()=>/WebGL/.test(document.querySelector('#oa-atlas-loading').textContent),null,{timeout:45000});await listWorks(p);}),
  run('the Earth picture is blocked: the message shows and the list works',browser,async p=>{await p.route(/earth-blue-marble/,r=>r.abort());await p.goto(base+'atlas.html');await p.waitForFunction(()=>/Earth texture/.test(document.querySelector('#oa-atlas-loading').textContent),null,{timeout:45000});await listWorks(p);}),
]);}finally{await browser.close();await noGL.close();}
