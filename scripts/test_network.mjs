// The Historical Knowledge Network: subject pages in web/, their links in both directions, saving and languages.
// Run: python3 -m http.server 8765 (repo root), then node scripts/test_network.mjs
import {menuLanguage} from './menu_language.mjs';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.OA_BASE||'http://127.0.0.1:8765/',root=new URL('../',import.meta.url),text=f=>readFileSync(new URL(f,root),'utf8');
const pages=readdirSync(new URL('web/',root)).filter(f=>f.endsWith('.html'));assert(pages.includes('galileo.html'));
// Every internal link, picture and anchor leads to something that exists. An address that a script reads (scene=, moment=) is held by build_network.py.
const PLAIN=/^(web|belief|history|codex)\//;
for(const f of pages){
 const html=text('web/'+f),ids=[...html.matchAll(/ id="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length,f+': no id twice');
 for(const [,to] of html.matchAll(/\s(?:href|src)="([^"]+)"/g)){
  if(/^https?:/.test(to))continue;const url=new URL(to.replace(/&amp;/g,'&'),'http://x/web/'+f),file=url.pathname.slice(1),hash=url.hash.slice(1);
  if(!file)continue;assert(existsSync(new URL(file,root)),`${f}: ${to} exists`);
  if(hash&&PLAIN.test(file))assert(text(file).includes(` id="${hash}"`),`${f}: ${to} has its anchor`);
 }
 for(const [,to] of html.matchAll(/data-href="([^"#]+)/g))assert(existsSync(new URL(to,root)),`${f}: saved address ${to} exists`);
}
// The records link back.
for(const [f,to] of [['museum/galileo.html','../web/galileo.html'],['observatory.html','web/galileo.html'],['age-of-discovery.html','web/galileo.html'],['codex/jupiter.html','../web/galileo.html'],['belief/christianity.html','web/galileo.html'],['history/italy.html','../web/galileo.html'],['web.html','web/galileo.html'],['age-of-discovery.html','web/kepler.html'],['codex/mars.html','../web/kepler.html'],['sky-and-power.html','web/bellarmine.html'],['sky-and-power.html','web/copernicus.html'],['events/european-witch-trials.html','web/kepler.html'],['events/thirty-years-war.html','web/kepler.html']]){
 const html=text(f),b=html.match(/<base href="([^"]+)"/);assert(html.includes(`href="${to}"`),`${f} links back`);
 assert(existsSync(new URL(to,new URL(b&&!/^http/.test(b[1])?new URL(b[1],new URL(f,root)):f,root))),`${f}: the link back resolves`);
}
const browser=await chromium.launch({args:['--no-sandbox']});
try{
 const errors=[],open=async(options={},lang='en')=>{const c=await browser.newContext({viewport:{width:1366,height:900},...options});await c.addInitScript(l=>{if(!localStorage.getItem('oa-research-language'))localStorage.setItem('oa-research-language',JSON.stringify(l));},lang);const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>r.status()>399&&errors.push(r.status()+' '+r.url()));await p.goto(base+'web/galileo.html');await p.waitForFunction(()=>document.documentElement.dataset.network==='ready');return p;};
 const kept=p=>p.evaluate(()=>OAWebSave.list());
 for(const width of [1920,1366,820,390,320]){const p=await open({viewport:{width,height:844}});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`fits at ${width}`);
  if(width===390){const small=await p.evaluate(()=>[...document.querySelectorAll('.kn button,.kn select,.kn summary,.kn-index a,.kn-chips a,.kn-act>a,.kn-doors a')].filter(e=>e.offsetHeight&&(e.offsetHeight<44)).map(e=>e.textContent));assert.deepEqual(small,[],'44 px to tap');}
  await p.context().close();}
 // Saving a page, a document and a claim, by keyboard too; it stands in the workspace, and its link comes back to the place.
 const p=await open();await p.locator('.kn-save').first().focus();await p.keyboard.press('Enter');assert.equal(await p.locator('.kn-save').first().getAttribute('aria-pressed'),'true');
 await p.click('#doc-sentence .kn-save');const claim=p.locator('.is-contested .kn-save').first();await claim.click();assert.match(await p.textContent('#kn-said'),/Saved/);
 let list=await kept(p);assert.deepEqual(list.map(x=>x.href.split('#')[0]),['web/galileo.html','web/galileo.html','museum/galileo.html']);const film=list[2].href;
 await claim.click();assert.equal((await kept(p)).length,2,'a second press takes it out');await claim.click();
 await p.reload();await p.waitForFunction(()=>document.documentElement.dataset.network==='ready');assert.equal(await p.locator('.kn-save[aria-pressed=true]').count(),3,'still saved after a reload');
 await p.goto(base+'workspace.html');await p.waitForFunction(()=>window.OAWebSave&&document.querySelector('a[href="web/galileo.html#doc-sentence"]'),null,{timeout:20000}).catch(async()=>{await p.goto(base+'workspace.html#investigations');await p.waitForSelector('a[href="web/galileo.html#doc-sentence"]',{state:'attached'});});
 await p.evaluate(()=>{const all=OAWebSave.list();OAWebSave.write([]);OAWebSave.merge(JSON.parse(JSON.stringify(all)));});assert.equal((await kept(p)).length,3,'a backup brings them back');
 assert.equal(await p.evaluate(()=>OAWebSave.add({href:'web/../evil.html#x',title:'x'})||OAWebSave.add({href:'https://example.org/web/a.html#x',title:'x'})),false,'no other address is kept');
 // The film uses the same address for the same claim.
 await p.goto(base+film);await p.waitForFunction(()=>location.hash.includes('claim='));assert(text('assets/js/museum/player.js').includes('`museum/${id}.html#scene=${scene}&at=${film.scenes.find(s => s.id === scene).claims[n].line}&claim=${n}`'),'the player still writes that address');await p.context().close();
 // Spanish: nothing of ours stays in English.
 const s=await open({},'es');assert.equal(await s.getAttribute('html','lang'),'es');assert.equal(await s.textContent('#kn-h-life'),'Su vida');assert.match(await s.textContent('#doc-sentence blockquote'),/vehementemente/);assert.equal(await s.locator('#doc-sentence .kn-save').textContent(),'Guardar');
 await menuLanguage(s);await s.waitForFunction(()=>document.querySelector('#kn-h-life')?.textContent==='His life');await s.context().close();
 // The people around him: each page fits a phone, shows its portrait, leaves out the parts it does not have, and leads to the others.
 for(const [id,people,has] of [['copernicus',3,true],['kepler',2,true],['bellarmine',2,false]]){
  const q=await open({viewport:{width:390,height:844}});await q.goto(base+`web/${id}.html`);await q.waitForFunction(()=>document.documentElement.dataset.network==='ready');
  assert(await q.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),id+' fits a phone');assert(await q.evaluate(()=>document.querySelector('.kn-top img').naturalWidth>0),id+' has a portrait');
  assert.equal(await q.locator('#film').count(),0);assert.equal(await q.locator('#sky').count(),has?1:0);assert.equal(await q.locator('#people .kn-doors li').count(),people);await q.context().close();
 }
 // A document that two people share is one document: saved on one page, it shows as saved on the other.
 const d=await open();await d.goto(base+'web/bellarmine.html');await d.click('#doc-certificate .kn-save');await d.goto(base+'web/galileo.html');await d.waitForFunction(()=>document.documentElement.dataset.network==='ready');
 assert.equal(await d.getAttribute('#doc-certificate .kn-save','aria-pressed'),'true');await d.context().close();
 // Without JavaScript the page is complete, and no button is shown that would do nothing.
 const c=await browser.newContext({javaScriptEnabled:false}),n=await c.newPage();await n.goto(base+'web/galileo.html');assert.equal(await n.locator('.kn-save:visible').count(),0);assert(await n.locator('#documents blockquote').count()>5);await c.close();
 assert.deepEqual(errors,[]);console.log('Knowledge Network: links both ways, saving, languages, widths and no-JavaScript reading pass');
}finally{await browser.close();}
