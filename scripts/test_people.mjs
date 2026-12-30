// Human Cost: the ten sections, every personal profile and the wall of names.
// Run: python3 -m http.server 8765 (repo root), then node scripts/test_people.mjs
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.OA_BASE||'http://127.0.0.1:8765/';
const root=new URL('../',import.meta.url),json=f=>JSON.parse(readFileSync(new URL('data/'+f,root)));
const people=json('people.json').people,cfg=json('people-groups.json'),portraits=json('portraits.json');

// The written files, without a browser.
for(const p of people){
 const html=readFileSync(new URL(`people/${p.id}.html`,root),'utf8'),ids=p.sources.map(s=>s.id);
 for(const s of ids)assert(html.includes(`id="source-${s}"`),`${p.id}: source ${s} is listed`);
 for(const m of html.matchAll(/class="ref" href="[^"]*#source-(s\d+)"/g))assert(ids.includes(m[1]));
 assert(!/\[s\d+\]|undefined|>None</.test(html),`${p.id}: no raw markers`);
 assert.equal(html.includes('pf-portrait'),!!portraits[p.id],`${p.id}: a portrait only where we have a real one`);
 for(const key of Object.keys(p.profile||{}))for(const t of p.profile[key])assert.match(t,/\[s\d+\]/,`${p.id}: every paragraph of ${key} has a source`);
 for(const d of p.documents||[]){assert(existsSync(new URL(d.src,root)),d.src);for(const k of ['kind','title','alt','text','credit','link','license'])assert(d[k],`${p.id}: ${d.title} has ${k}`);}
}
const byId=Object.fromEntries(people.map(p=>[p.id,p]));
for(const w of cfg.wall)assert(/died|killed|[–-] ?\D*\d{4}|disappeared|death/i.test(byId[w.id].life+' '+byId[w.id].summary+' '+w.years),`${w.id}: the wall is only for people who have died`);

const browser=await chromium.launch({args:['--no-sandbox'],ignoreDefaultArgs:['--hide-scrollbars']});
const wide=page=>page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth);
async function visit(width,options={}){const context=await browser.newContext({viewport:{width,height:844},...options}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));return {page,done:async()=>{assert.deepEqual(errors,[]);await context.close();}};}

async function sections(width){
 const {page,done}=await visit(width);await page.goto(base+'people/index.html');await page.waitForSelector('.person');
 const total=Object.keys(cfg.people).length;assert.match(await page.textContent('#people-count'),new RegExp('^'+total+' people'));
 assert.deepEqual(await page.locator('.people-jump a').evaluateAll(a=>a.map(x=>x.hash.slice(1))),cfg.groups.map(g=>g.id));
 for(const g of cfg.groups)assert(await page.locator('#'+g.id).isVisible(),g.id+' has a place on the page');
 assert.equal(await page.locator('.community').count(),cfg.communities.length);
 const button=page.locator('[data-show-section]').first(),box=await button.boundingBox(),card=await page.locator('#survivors .person').last().boundingBox();
 assert(box.y>=card.y+card.height,'the Show all button sits below the cards');
 while(await page.locator('[data-show-section]').count())await page.locator('[data-show-section]').first().click();
 assert.equal(await page.locator('.person').count(),total,'each person has one card');assert(await wide(page),`sections at ${width}`);
 // Old addresses still find the same people.
 for(const [old,want] of [['?role=rescuers','rescuers'],['?role=story','survivors'],['?role=exposed','whistleblowers']]){await page.goto('about:blank');await page.goto(base+'people/index.html'+old);await page.waitForSelector('.person');assert(await page.locator('#'+want).isVisible(),old);}
 await done();
}
async function profile(width){
 const {page,done}=await visit(width);
 await page.goto(base+'people/index.html?role=resistance');await page.waitForSelector('.person');await page.locator('.person a[href$="fred-korematsu.html"]').first().click();
 await page.waitForSelector('.pf-text');assert.equal(await page.textContent('h1'),'Fred Korematsu');assert.match(await page.getAttribute('#pf-back','href'),/role=resistance/,'the way back keeps the filters');
 assert(await wide(page),`profile at ${width}`);
 for(const h of ['background','family','work','story','acts','words','documents','dates','remembrance','records','sources'])assert(await page.locator('#'+h+' h2').isVisible(),h);
 await page.locator('#family a.ref').first().click();await page.waitForFunction(()=>/^source-/.test(document.activeElement.id));
 if(width>1000){await page.locator('.pf-menu a').nth(3).click();await page.waitForFunction(()=>/#story$/.test(document.querySelector('.pf-menu [aria-current]')?.href||''));}
 await page.click('[data-cite-title]');assert.match(await page.textContent('#oa-cite-mla'),/Fred Korematsu/);
 await page.goto(base+'people/fred-korematsu.html?view=text');assert(!/view=text/.test(page.url()),'old reading address is tidied');
 const noted=people.find(p=>p.content_warning);
 await page.goto(base+`people/${noted.id}.html`);assert(!await page.isVisible('.pf-text'));await page.click('#ack');assert(await page.isVisible('.pf-text'));await page.reload();assert(await page.isVisible('.pf-text'),'the note is asked once');
 await page.goto(base+'people/fred-korematsu.html#event=my-lai-massacre');await page.waitForURL(/atlas\.html#.*my-lai/);
 await done();
}
async function wall(width){
 const {page,done}=await visit(width);await page.goto(base+'people/index.html');await page.click('.hc-views a:not([aria-current])');await page.waitForURL(/people\/names\.html$/);assert.equal(await page.textContent('.hc-views [aria-current]'),'Wall of names');
 assert.equal(await page.locator('.wall>li').count(),cfg.wall.length);assert(await wide(page),`wall at ${width}`);
 assert.equal(await page.locator('.wall img').count(),cfg.wall.filter(w=>portraits[w.id]).length);
 await page.locator('.wall a').first().click();await page.waitForSelector('#pf-back');assert.match(await page.getAttribute('#pf-back','href'),/people\/names\.html/);
 // The address it had until December 2026 still opens it.
 await page.goto(base+'remembrance.html');await page.waitForURL(/people\/names\.html$/);assert.equal(await page.locator('.wall>li').count(),cfg.wall.length);assert.equal(await page.locator('.cc-less [data-cc=wall]').count(),0,'not in the menu');await done();
}
async function everyProfile(){
 const context=await browser.newContext({viewport:{width:320,height:640}}),list=people.slice();
 await Promise.all([0,1,2,3].map(async()=>{const page=await context.newPage();let p;while((p=list.pop())){await page.goto(base+`people/${p.id}.html`,{waitUntil:'domcontentloaded'});if(await page.locator('#ack').isVisible())await page.click('#ack');assert(await wide(page),p.id+' at 320');}}));await context.close();
}
async function spanish(){
 const {page,done}=await visit(1280);await page.addInitScript(()=>localStorage.setItem('oa-research-language',JSON.stringify('es')));
 await page.goto(base+'people/fred-korematsu.html');assert.equal(await page.textContent('#sources-h'),'Fuentes');
 await page.goto(base+'people/index.html');await page.waitForSelector('.person');assert.equal(await page.textContent('.people-jump a'),'Sobrevivientes');assert.match(await page.textContent('#survivors h2'),/Sobrevivientes/);await done();
}
try{await Promise.all([sections(1366),sections(390),profile(1366),profile(390),wall(1366),wall(390),everyProfile(),spanish()]);
 console.log(`Passed Human Cost: ${people.length} profiles, ${cfg.groups.length} sections, ${cfg.wall.length} names on the wall.`);}
finally{await browser.close();}
