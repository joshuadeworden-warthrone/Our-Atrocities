// Our standards (scripts/build_standards.py, data/standards.json).
// Run: python3 -m http.server 8765 (repo root), then node scripts/test_standards.mjs. OA_SHOTS=folder saves pictures.
import assert from 'node:assert/strict';
import {mkdirSync,readFileSync} from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.OA_BASE||'http://127.0.0.1:8765/',shots=process.env.OA_SHOTS;if(shots)mkdirSync(shots,{recursive:true});
const D=JSON.parse(readFileSync(new URL('../data/standards.json',import.meta.url),'utf8')),R=D.standards.flatMap(s=>s.groups.flatMap(g=>g.rules)),WORD={yes:['Met','Se cumple'],part:['In part','En parte'],no:['Not yet','Todavía no']};
const browser=await chromium.launch({args:['--no-sandbox']});
for(const [name,es,opts] of [['computer, in English',0,{viewport:{width:1440,height:1000}}],['phone, in Spanish',1,{viewport:{width:390,height:844},isMobile:true,hasTouch:true}]]){
 const c=await browser.newContext(opts),errors=[];if(es)await c.addInitScript(()=>{localStorage['oa-research-language']='"es"';});const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));
 await p.goto(base+'standards.html');await p.waitForFunction(t=>document.querySelector('h1').textContent===t,es?'Nuestras normas':'Our standards');
 for(const r of R){const t=await p.innerText('#'+r.id);assert(t.includes(WORD[r.state][es]),r.id+' says how it stands');assert.equal(t.includes(es?'Aún no se cumple':'Not yet met'),r.state!=='yes',r.id+' says what is missing');assert(!/[{}]/.test(t),r.id);}
 for(const s of D.standards)assert(await p.locator(`#${s.id} .st-lack`).count()>0,s.id+' says what is not yet met');
 for(const k in WORD)assert.equal(await p.locator(`.st-tally .is-${k} a`).count(),R.filter(r=>r.state===k).length);
 assert.equal(await p.locator('.st-levels li').count(),5);assert.equal(await p.locator('.st-dots .on').count(),D.levels.areas.reduce((n,a)=>n+a.level,0));
 for(const a of await p.locator('main a[href^="#"]').all())assert.equal(await p.locator(await a.getAttribute('href')).count(),1);
 assert(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth)<=0,'too wide');
 if(shots){await p.screenshot({path:`${shots}/standards-${es?'phone':'computer'}.png`,fullPage:true});}
 await p.click('.st-tally a[href="#backups"]');await p.waitForFunction(()=>{const t=document.querySelector('#backups h4').getBoundingClientRect().top,h=document.querySelector('.site-header').getBoundingClientRect().bottom;return t>=Math.min(h,200)-1&&t<400;},null,{timeout:8000});
 assert.deepEqual(errors,[]);await c.close();console.log('Passed '+name);
}
const p=await browser.newPage();for(const from of ['methodology.html','transparency.html']){await p.goto(base+from);assert.equal(await p.locator('main a[href="standards.html"]').count(),1,from);}
await p.goto(base+'events/gulf-of-tonkin-incident.html#rated-k2');await p.waitForSelector('#rated-k2');assert.match(await p.textContent('#rated-k2'),/no attack happened that night|did not happen/);console.log('Passed the links to it and the example');
await browser.close();
