// Behavior checks for sentence-level evidence (assets/js/claim-evidence.js) against the real event and evidence file.
// Run from the repository root: npm install --no-save jsdom, then node scripts/test_claim_evidence.mjs
import {JSDOM} from 'jsdom';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const R=new URL('..', import.meta.url).pathname;
const ev=JSON.parse(fs.readFileSync(R+'data/events.json','utf8')).find(e=>e.id==='federal-indian-boarding-schools');
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function sourceRef(e,sid){const i=e.sources.findIndex(s=>s.id===sid);if(i<0)return '';return ' <a href="#src-'+e.id+'-'+sid+'" class="ref" data-source-ref="src-'+e.id+'-'+sid+'">['+(i+1)+']</a>';}
function cited(e,t){return esc(t).replace(/\s*\[(s\d+)\]/g,(m,s)=>sourceRef(e,s));}
let html='<article id="story" data-story="'+ev.id+'" tabindex="-1">';
for(const k of ['what_happened','who_was_affected','what_the_records_show']) html+='<h3>'+k+'</h3><p data-claim-section="'+k+'">'+cited(ev,ev.sections[k])+'</p>';
const q=ev.sections.what_those_responsible_said[0];
html+='<h3>said</h3><blockquote data-claim-said="0">“'+esc(q.quote)+'”<cite>'+esc(q.speaker)+sourceRef(ev,q.source_id)+'</cite></blockquote>';
html+='<ol>'+ev.sources.map(s=>'<li id="src-'+ev.id+'-'+s.id+'" tabindex="-1">'+esc(s.title)+'</li>').join('')+'</ol></article>';
const dom=new JSDOM('<!doctype html><body>'+html+'</body>',{runScripts:'outside-only',pretendToBeVisual:true});
const w=dom.window;
w.fetch=async u=>{const p=R+decodeURIComponent(u);return {ok:fs.existsSync(p),json:async()=>JSON.parse(fs.readFileSync(p,'utf8'))};};
w.HTMLElement.prototype.scrollIntoView=function(){};
w.eval(fs.readFileSync(R+'assets/js/claim-evidence.js','utf8'));
const root=w.document.getElementById('story');
const norm=t=>t.replace(/\s*\[\d+\]/g,'').replace(/\s+/g,' ').trim();
const before=[...root.querySelectorAll('p[data-claim-section],blockquote')].map(x=>norm(x.textContent));
w.OAClaims.enhance(ev,root,{cited,sourceRef});
await new Promise(r=>setTimeout(r,50));
const btns=[...root.querySelectorAll('.oa-claim')];
assert.equal(btns.length,7,'7 claim buttons');
const after=[...root.querySelectorAll('p[data-claim-section],blockquote')].map(x=>norm(x.textContent));
assert.deepEqual(after,before,'section text reads the same after enhancement');
assert.equal(root.querySelectorAll('a.ref').length,8,'citations kept');
assert.ok(root.querySelector('.oa-claim-intro').textContent.includes('7 statements'),'intro counts');
assert.ok(btns[0].classList.contains('v-partly-supported'),'partly flag');
btns[3].click();
let panel=root.querySelector('.oa-proof');
assert.ok(panel,'panel opens');
assert.equal(btns[3].getAttribute('aria-expanded'),'true');
assert.equal(panel.id,btns[3].getAttribute('aria-controls'));
assert.equal(w.document.activeElement,panel,'focus moves to panel');
assert.equal(panel.previousElementSibling.getAttribute('data-claim-section'),'who_was_affected','panel sits after its paragraph');
assert.ok(panel.textContent.includes('417 institutions across 37 states'),'excerpt shown');
assert.ok(panel.querySelector('a[href*="#:~:text=417%20institutions"]'),'passage link');
// Escape closes and returns focus
panel.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
assert.equal(root.querySelector('.oa-proof'),null,'escape closes');
assert.equal(w.document.activeElement,btns[3],'focus back on sentence');
assert.equal(btns[3].getAttribute('aria-expanded'),'false');
// open, switch to another, toggle closed
btns[0].click(); btns[6].click();
assert.equal(root.querySelectorAll('.oa-proof').length,1,'one panel at a time');
assert.equal(root.querySelector('.oa-proof').previousElementSibling.tagName,'BLOCKQUOTE');
btns[6].click(); assert.equal(root.querySelector('.oa-proof'),null,'second press closes');
btns[0].click(); root.querySelector('.oa-proof-close').click();
assert.equal(root.querySelector('.oa-proof'),null,'close button'); assert.equal(w.document.activeElement,btns[0]);
// re-enhance (story reopened) should not double-bind
root.innerHTML=html.replace(/^<article[^>]*>|<\/article>$/g,'');
w.OAClaims.enhance(ev,root,{cited,sourceRef}); await new Promise(r=>setTimeout(r,50));
root.querySelector('.oa-claim').click();
assert.equal(root.querySelectorAll('.oa-proof').length,1,'no double binding after reopen');
// a story without the flag is untouched
const other={...ev,claim_evidence:false}; w.OAClaims.enhance(other,root,{cited,sourceRef});
console.log('all claim-evidence tests passed');
