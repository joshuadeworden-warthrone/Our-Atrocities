// The Evidence Vault as the home page, and every kind of link shared before the globe moved to atlas.html.
// Run: python3 -m http.server 8765 (repo root), then node scripts/test_vault_front.mjs
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.OA_BASE||'http://127.0.0.1:8765/';
const browser=await chromium.launch({args:['--no-sandbox']});
const at=page=>page.url().replace(base,'');
try{
 for(const width of [1280,820,390,320]){
  const page=await browser.newPage({viewport:{width,height:844}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base);await page.waitForSelector('.record-card');
  // The order of the page is the order of the work: ask, choose a collection, see what it holds, read the results, then how they were checked.
  const order=['#library-search','.vault-paper','#library-categories','#themes','#vault-counts','#library-results','#method'];
  assert.deepEqual(await page.evaluate(o=>[...o].sort((a,b)=>document.querySelector(a).getBoundingClientRect().top-document.querySelector(b).getBoundingClientRect().top),order),order,`the order at ${width}`);
  assert.equal(await page.locator('.vault-door,.vault-day,.vault-ask').count(),0,'the welcome lives on Start Here');assert.equal(await page.locator('.vault-new a').getAttribute('href'),'start.html');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`no sideways scrolling at ${width}`);
  // It opens on Now, the first collection: that is where to begin, not a filter. The address stays clean and the totals are the whole archive's.
  const tiles=page.locator('#library-categories button'),shown=()=>page.locator('#library-count').textContent().then(t=>parseInt(t)),every=JSON.parse(readFileSync(new URL('../data/archive-stats.json',import.meta.url))).records;
  assert.deepEqual(await tiles.evaluateAll(l=>l.map(b=>b.dataset.libraryCategory+(b.getAttribute('aria-pressed')==='true'?'*':''))),['now*','history','genocide','slavery','covert','claims','good','killers']);
  assert.equal(await shown(),await tiles.first().locator('small').textContent().then(Number));assert.equal(new URL(page.url()).search,'');assert.equal(await page.locator('#active-filters button').count(),0);assert(await page.locator('.vault-whole').isVisible());
  // One document a day, with its line marked on the page, a way to its record and to the whole of it.
  assert.equal(await page.locator('.vault-paper-day:visible').count(),1);assert(await page.locator('.vault-paper-day:visible i').count()>0);assert.equal(await page.locator('.vault-paper-day:visible .vault-paper-go a.btn').count(),2);
  // Nothing is only underlined text: every link outside a sentence, a credit or the footer has a shape of its own.
  const bare=()=>page.evaluate(()=>[...document.querySelectorAll('main a,main button')].filter(e=>e.offsetParent&&e.textContent.trim()&&!e.closest('figcaption,.vault-pictures,.vault-credit,.record-media,.st-record header')&&getComputedStyle(e).textDecorationLine==='underline').map(e=>e.textContent.trim()));
  assert.deepEqual(await bare(),[]);
  // With nothing chosen the page draws the same totals that were written into it; then they follow what is listed.
  const totals=()=>page.locator('#vault-counts b').evaluateAll(l=>l.map(b=>+b.textContent.replace(/,/g,''))),stamped=[...readFileSync(new URL('../index.html',import.meta.url),'utf8').match(/<!-- counts:start -->(.*?)<!-- counts:end -->/s)[1].matchAll(/<b>([\d,]+)/g)].map(m=>+m[1].replace(/,/g,''));
  assert.deepEqual(await totals(),stamped);assert(await page.locator('#library-narrow').isHidden(),'nothing is suggested before something is chosen');
  await page.click('[data-library-category="claims"]');await page.waitForFunction(()=>location.search.includes('category=claims'));
  assert(await page.locator('.vault-lead').isVisible(),'a category button does not move the page');
  assert.equal((await totals())[0],await page.locator('[data-library-category="claims"] small').textContent().then(Number));assert.match(await page.locator('#vault-counts').textContent(),/ of \d+ records/);
  // A suggestion made from the list leaves exactly as many records as it says.
  const hint=page.locator('#library-narrow button').first(),left=await hint.locator('small').textContent();await hint.click();await page.waitForFunction(n=>document.querySelector('#library-count').textContent.startsWith(n+' '),left);
  // Choosing Now again is the opening view; a link to every record still lists them all; a link to Now stays a filter.
  await page.goto(base+'?category=history');await page.waitForSelector('.record-card');await page.click('[data-library-category="now"]');await page.waitForFunction(()=>!location.search);
  await page.goto(base+'?category=');await page.waitForFunction(n=>document.querySelector('#library-count').textContent.startsWith(n+' '),every);await page.waitForFunction(()=>/category=/.test(location.search));
  await page.goto(base+'?category=now');await page.waitForSelector('.record-card');assert.match(page.url(),/category=now/);
  // A period, chosen from the opening view, looks through every record and not only through Now.
  await page.goto(base);await page.waitForSelector('.record-card');await page.click('#mobile-filters');await page.selectOption('#filter-period','ancient');await page.waitForFunction(()=>location.search==='?period=ancient');assert.equal(await shown(),await page.locator('[data-era="ancient"] small').textContent().then(Number));
  await page.goto(base);await page.waitForSelector('.record-card');
  await page.fill('#library-query','Tuskegee');await page.waitForSelector('.vault-browsing');
  assert(await page.locator('.vault-lead').isHidden(),'a search shows its results under the search box');
  assert(await page.locator('#library-query').evaluate(e=>e===document.activeElement),'typing is not interrupted');
  await page.waitForFunction(()=>/tuskegee/i.test(document.querySelector('.record-card h3')?.textContent||''));
  // The results come first: the themes close and wait under them, and go back to their place when the search is cleared.
  const below=()=>page.evaluate(()=>!!(document.querySelector('#library-results').compareDocumentPosition(document.querySelector('#themes'))&Node.DOCUMENT_POSITION_FOLLOWING));
  assert(await below(),`the themes come after the results at ${width}`);assert.equal(await page.locator('#themes').evaluate(d=>d.open),false,'the themes are closed during a search');
  await page.fill('#library-query','');await page.waitForFunction(()=>!location.search);assert(!await below(),'without a search the themes stand above the records');
  await page.fill('#library-query','Tuskegee');await page.waitForFunction(()=>/tuskegee/i.test(document.querySelector('.record-card h3')?.textContent||''));
  await page.click('.vault-home');await page.waitForSelector('.vault-lead',{state:'visible'});assert.equal(at(page),'index.html');
  assert.deepEqual(errors,[]);await page.close();
 }
 // Browse by theme: twenty-two themes narrow the records in place, and every old Thematic collections link still opens.
 const ids=JSON.parse(readFileSync(new URL('../data/collections.json',import.meta.url))).map(c=>c.id);
 for(const width of [1280,390,320]){
  const page=await browser.newPage({viewport:{width,height:844}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base);await page.waitForSelector('[data-theme-id]',{state:'attached'});
  assert.deepEqual((await page.locator('[data-theme-id]').evaluateAll(a=>a.map(x=>x.dataset.themeId))).sort(),[...ids].sort(),'every theme is listed once');
  assert.equal(await page.locator('#themes').evaluate(d=>d.open),false,'one tap away, so the records are near');
  await page.click('#themes summary');
  const tile=page.locator('[data-theme-id="famine"]'),n=await tile.locator('small').textContent();
  await page.click('[data-library-category="good"]');await tile.click();
  await page.waitForFunction(n=>document.querySelector('#library-count').textContent.startsWith(n+' '),n);
  assert.equal(at(page),'?collection=famine');assert.equal(await tile.getAttribute('aria-current'),'true');
  assert(await page.locator('.vault-lead').isVisible(),'a theme does not leave the front page');
  await page.waitForFunction(()=>{const r=document.querySelector('#theme-note').getBoundingClientRect();return r.top>=0&&r.top<innerHeight/2;});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`no sideways scrolling at ${width}`);
  await page.click('#theme-note button');await page.waitForFunction(()=>!location.search);assert(await page.locator('#theme-note').isHidden());
  await page.click('[data-library-category="killers"]');await tile.click();await page.waitForSelector('#theme-note:not([hidden])');
  await page.click('#theme-note a');await page.waitForSelector('#exhibition-records');
  assert.equal(await page.locator('.site-nav > a[aria-current]').textContent().catch(()=>''),'Evidence Vault');
  await page.click('.back-link');await page.waitForFunction(()=>document.querySelector('#themes')?.open&&document.querySelector('[data-theme-id]')&&Math.abs(document.querySelector('#themes').getBoundingClientRect().top)<innerHeight/2);
  for(const old of ['collections.html','collections.html?collection=no-such-theme']){await page.goto(base+old,{waitUntil:'commit'});await page.waitForFunction(()=>document.querySelector('#themes')?.open&&document.querySelector('[data-theme-id]'));}
  assert.deepEqual(errors,[]);await page.close();
 }
 const themes=await browser.newPage();
 for(const id of ids){await themes.goto(base+'collections.html?collection='+id);await themes.waitForSelector('#exhibition-records .result-list, .exhibition-results .record-card, .exhibition-results .empty');assert(at(themes).startsWith('collections.html?collection='+id));}
 await themes.close();
 // Every suggested question finds its record first, and its link opens on that record.
 const asked=await browser.newPage(),searches=JSON.parse(readFileSync(new URL('../data/vault-front.json',import.meta.url))).searches;
 for(const [i,q] of searches.entries()){
  await asked.goto(base+'start.html');await asked.locator('.vault-ask a').nth(i).click();await asked.waitForURL(/\?q=/);await asked.waitForSelector('.vault-browsing .record-card');
  await asked.waitForFunction(id=>document.querySelector('.record-card a[href*="events/"],.record-card a[href*="event="]')?.getAttribute('href').includes(id),q.finds,{timeout:15000}).catch(()=>{throw Error(`"${q.ask}" does not find ${q.finds} first`);});
 }
 await asked.close();
 // Theia says how it read a search, answers a plain question from one record, shows people, and says when something is not here.
 for(const width of [1280,390]){
  const p=await browser.newPage({viewport:{width,height:844}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  const go=async q=>{await p.goto('about:blank');await p.goto(base+'index.html?q='+encodeURIComponent(q));await p.waitForFunction(()=>/^\d+ /.test(document.querySelector('#library-count')?.textContent||''));};
  await go('how many people died in the holocaust');assert.match(await p.locator('.theia-fact-a').textContent(),/^[\d,]+ to [\d,]+$/);assert.equal(await p.locator('.theia-fact-from a').getAttribute('href'),'events/holocaust.html');
  await go('hugh thompson');assert.deepEqual(await p.locator('.record-passage mark').allTextContents(),['Hugh','Thompson']);
  await go('holocuast');assert.match(await p.locator('.theia-read').textContent(),/Showing results for holocaust/);
  await go('malcolm x');assert.equal(await p.locator('#library-people a').first().getAttribute('href'),'people/malcolm-x.html');
  await go('chernobyl');assert.match(await p.locator('.theia-none').textContent(),/No record in this archive mentions chernobyl/);assert.equal(await p.locator('.theia-none a').count(),1);
  await go('<img src=x onerror=window.bad=1>');assert.equal(await p.evaluate(()=>window.bad),undefined);
  await p.click('.vault-home');await p.waitForSelector('.vault-lead',{state:'visible'});assert.equal(await p.locator('#theia-answer:visible').count(),0);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);assert.deepEqual(errors,[]);await p.close();
 }
 // Without scripts the page still shows a record, a lesson and a person.
 const plain=await browser.newPage({javaScriptEnabled:false});await plain.goto(base+'start.html');
 assert.equal(await plain.locator('.vault-day:visible').count(),1);assert.equal(await plain.locator('.vault-side:visible').count(),2);await plain.close();
 const page=await browser.newPage();
 for(const [old,now] of [
  ['#event=my-lai-massacre','atlas.html#event=my-lai-massacre'],['index.html#from=1950&to=1975','atlas.html#from=1950&to=1975'],
  ['#lesson=genocide-law','atlas.html#lesson=genocide-law'],['#lessons','atlas.html#lessons'],['index.html?view=text#event=mkultra','events/mkultra.html'],
  ['library.html?category=covert&out=leaked','index.html?category=covert&out=leaked'],['library.html','index.html'],['library.html?q=bhopal','index.html?q=bhopal']]){
  await page.goto('about:blank');await page.goto(base+old,{waitUntil:'commit'});await page.waitForURL(u=>u.href.startsWith(base+now.split('#')[0])&&(!now.includes('#')||u.hash===('#'+now.split('#')[1])),{timeout:15000,waitUntil:'commit'});
 }
 await page.goto('about:blank');await page.goto(base+'#main');await page.waitForTimeout(300);assert(!at(page).startsWith('atlas'),'the skip link stays on the Vault');
 // Secrets Exposed and the Claims Observatory live here, with the records by era: each number is the number of records its link opens, and both still lead to the Atlas. The two collections made from the records' own types lead to their theme.
 await page.goto('about:blank');await page.goto(base);
 await page.waitForFunction(()=>document.querySelector('[data-library-category="claims"] small').textContent);
 const doors=[...await page.locator('#library-categories button').evaluateAll(l=>l.map(e=>['index.html?category='+e.dataset.libraryCategory,parseInt(e.querySelector('small').textContent)]).filter(d=>/genocide|slavery|covert|claims/.test(d[0]))),...await page.locator('.vault-eras li').evaluateAll(l=>l.map(e=>[e.querySelector('a').getAttribute('href'),Number(e.querySelector('small').textContent)]))];
 assert.deepEqual(doors.map(d=>d[0]),['category=genocide','category=slavery','category=covert','category=claims','period=ancient','period=early','period=1800','period=1900','period=cold','period=modern'].map(q=>'index.html?'+q));
 for(const [href,n] of doors){
  await page.goto(base+href);await page.waitForSelector('#library-results .event-card, #library-results article');
  await page.waitForFunction(n=>parseInt(document.querySelector('#library-count').textContent)===n,n,{timeout:15000}).catch(async()=>assert.fail(`${href}: the front page says ${n}, the page ${await page.locator('#library-count').textContent()}`));
  assert(await page.locator('.vault-lead').isHidden(),'a filtered link opens on its results');
  const kind=href.split('category=')[1];assert.equal(await page.locator('#home-note').isVisible(),!!kind,href+': heading');
  if(kind)assert.equal(await page.locator('#home-note a').getAttribute('href'),{genocide:'collections.html?collection=mass-violence',slavery:'collections.html?collection=labor'}[kind]||'atlas.html#section='+kind);
 }
 await page.click('[data-library-category="claims"]');await page.waitForFunction(()=>/Claims Observatory/.test(document.querySelector('#home-note').textContent));
 await page.close();
 // Theia as a researcher: an answer with its source, what is under the records, the way down to it by keyboard, and exact searches.
 for(const [width,es] of [[1280,0],[390,1],[320,0]]){
  const page=await browser.newPage({viewport:{width,height:844}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>m.type()==='error'&&errors.push(m.text()));
  if(es)await page.addInitScript(()=>localStorage.setItem('oa-research-language','"es"'));
  const ready=()=>page.waitForFunction(()=>/^\d+ /.test(document.querySelector('#library-count').textContent)&&document.querySelector('#library-results').style.visibility==='');
  await page.goto(base+'?q=Tuskegee');await page.waitForSelector('#library-sources:not([hidden]) li a');
  assert.match(await page.locator('.record-card .record-why').first().textContent(),es?/^Encontrado en su título/:/^Found in its title/);
  for(const id of ['library-sources','library-sections','library-related'])assert(await page.locator('#'+id).isVisible(),id);
  const n=await page.locator('#library-sources li').count();await page.locator('#library-sources button').press('Enter');assert(await page.locator('#library-sources li').count()>n,'the rest of the sources open');
  assert(await page.evaluate(()=>document.activeElement.closest('#library-sources li')),'the keyboard goes on with the first new source');
  await page.locator('#theia-more a').first().press('Enter');assert.equal(await page.evaluate(()=>document.activeElement.id),'library-sources');
  await page.locator('.search-tips summary').press('Enter');assert(await page.locator('.search-tips li button').first().isVisible());
  if(width<=650)assert((await page.locator('.search-tips summary, .search-tips li button, .library-below button').evaluateAll(l=>l.filter(e=>e.offsetParent).map(e=>e.getBoundingClientRect().height))).every(h=>h>=44),'large enough to tap');
  await page.locator('.search-tips li button',{hasText:'Tulsa OR Rosewood'}).click();await page.waitForFunction(()=>/Tulsa/.test(document.querySelector('.record-card h3')?.textContent||''));await ready();
  await page.fill('#library-query','did the CIA kill JFK');await page.waitForSelector('.theia-fact');assert.match(await page.locator('.theia-fact').textContent(),es?/JFK/:/Unproven/);
  await page.fill('#library-query','who killed Olof Palme');await page.waitForSelector('.theia-none');assert.match(await page.locator('.theia-none').textContent(),es?/no tiene evidencia suficiente/:/does not have enough evidence/);
  await page.fill('#library-query','oklahoma city bombing');await page.waitForSelector('#theia-more [data-out]');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`no sideways scrolling at ${width}`);assert.deepEqual(errors,[]);await page.close();
 }
 // The table: one record to a line, sorted by its headings, the same records as the cards.
 for(const width of [1280,390]){
  const page=await browser.newPage({viewport:{width,height:844}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'?category=covert&sort=title');await page.waitForSelector('.record-card');const cards=await page.locator('.record-card h3').allTextContents();
  await page.click('#library-table');await page.waitForSelector('.vault-table');assert.deepEqual((await page.locator('.record-row th a').allTextContents()).slice(0,cards.length),cards);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`no sideways scrolling at ${width}`);
  if(width>650){
   await page.locator('[data-sort=date]').press('Enter');await page.waitForFunction(()=>location.search.includes('sort=oldest'));assert.equal(await page.evaluate(()=>document.activeElement.dataset.sort),'date','the keyboard stays on the heading');
   await page.locator('[data-sort=date]').click();await page.waitForFunction(()=>document.querySelector('[data-sort=date]').parentNode.getAttribute('aria-sort')==='descending');
   await page.locator('[data-sort=checked]').click();await page.waitForFunction(()=>location.search.includes('sort=checked'));const days=(await page.locator('.record-row td[data-label="Last checked"]').allTextContents()).filter(d=>/^\d/.test(d));assert(days.length>10);assert.deepEqual(days,[...days].sort().reverse(),'the last checked come first');
  }
  await page.locator('.record-row [data-save]').first().click();assert.equal(await page.locator('.record-row [data-save]').first().getAttribute('aria-pressed'),'true');
  await page.goto(base+'?category=killers&layout=table');await page.waitForSelector('.record-row');assert.match(await page.locator('.record-row th a').first().getAttribute('href'),/^serial-killers\//);
  assert.deepEqual(errors,[]);await page.close();
 }
 // Records handed over by the Atlas: everything works inside them, unknown names are left out, and only an Atlas address is linked.
 {
  const page=await browser.newPage(),errors=[],ids=['my-lai-massacre','agent-orange','argentina-dirty-war'],count=n=>page.waitForFunction(n=>document.querySelector('#library-count').textContent.startsWith(n+' '),n);page.on('pageerror',e=>errors.push(e.message));
  const from='atlas.html#section=history&from=1960',link=(r,l,f)=>base+'index.html?'+new URLSearchParams({records:r,label:l,from:f});
  await page.goto(link([...ids,'no-such-record'].join(),'<img src=x onerror=window.bad=1> 1960 to 1980',from));await count(3);
  assert.equal(await page.evaluate(()=>window.bad),undefined);assert.equal(await page.locator('#set-note a').first().getAttribute('href'),from);assert.equal(await page.locator('[data-library-category="killers"]').isVisible(),false);
  await page.fill('#library-query','Vietnam');await count(2);assert.match(page.url(),/records=/,'the address still holds the selection');await page.reload();await count(2);
  await page.goto(link(ids.join(),'x','javascript:alert(1)'));await count(3);assert.equal(await page.locator('#set-note a').count(),1,'only the way out');
  await page.evaluate(([ids,from])=>localStorage.setItem('oa-vault-set',JSON.stringify({ids,label:'Kept here',from})),[ids,from]);
  await page.goto(link('stored','',from));await count(3);assert.equal(await page.locator('#set-note-h').textContent(),'Kept here');
  await page.goto(link('stored','Another','atlas.html#other'));await count(JSON.parse(readFileSync(new URL('../data/archive-stats.json',import.meta.url))).records);assert.match(await page.locator('#set-note').textContent(),/All the records are shown/);
  await page.locator('#set-note a').last().click();await page.waitForSelector('.vault-lead',{state:'visible'});assert.deepEqual(errors,[]);await page.close();
 }
 // Every document that can be the day's has its picture, its record and its page.
 {
  const page=await browser.newPage();await page.goto(base);const all=await page.locator('.vault-paper-day').evaluateAll(l=>l.map(e=>[e.querySelector('img').getAttribute('src'),...[...e.querySelectorAll('.vault-paper-go a')].map(a=>a.getAttribute('href'))]));
  assert(all.length>=5);for(const u of all.flat())assert.equal((await page.request.get(base+u)).status(),200,u);
  // Dressing the page for another day shows another document.
  const day=async t=>{const p=await browser.newPage();await p.clock.setFixedTime(new Date(t));await p.goto(base);const q=await p.locator('.vault-paper-day:visible img').getAttribute('src');await p.close();return q;};
  assert.notEqual(await day('2027-01-04T12:00:00'),await day('2027-01-05T12:00:00'));await page.close();
 }
 // Start Here: what this place is, its eight main parts, how a record is made, and a first thing to do.
 for(const [width,es] of [[1280,0],[820,1],[390,0],[320,1]]){
  const page=await browser.newPage({viewport:{width,height:844}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  if(es)await page.addInitScript(()=>localStorage.setItem('oa-research-language','"es"'));
  await page.goto(base+'start.html');await page.waitForFunction(()=>window.OAResearch);
  assert.equal(await page.locator('h1').textContent(),es?'Empiece aquí':'Start Here');
  assert.deepEqual(await page.locator('.st-here a').evaluateAll(a=>a.map(x=>x.getAttribute('href'))),['index.html','atlas.html','people/index.html','web.html','academy.html','museum.html','observatory.html','workspace.html']);
  for(const text of await page.locator('.st-says small').allTextContents())assert(text.trim().length>5&&!/undefined|NaN|\b0 /.test(text),'a real figure: '+text);
  assert.equal(await page.locator('main select').count(),0,'the language is chosen in the menu');
  assert.equal(await page.locator('.vault-day:visible').count(),1);assert.equal(await page.locator('.vault-side:visible').count(),2,'a lesson and one person');
  const first=await page.locator('.vault-day:visible h3').textContent();await page.click('#vault-another');assert.notEqual(await page.locator('.vault-day:visible h3').textContent(),first);
  assert.equal(await page.locator('.st-part').count(),5);for(const text of await page.locator('.st-shown').allTextContents())assert(text.trim().length>8,'every part of the opened record says something: '+text);
  assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('main a,main button')].filter(e=>e.offsetParent&&e.textContent.trim()&&!e.closest('figcaption,.vault-pictures,.vault-credit')&&getComputedStyle(e).textDecorationLine==='underline').map(e=>e.textContent.trim())),[],'no button is only underlined text');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`no sideways scrolling at ${width}`);
  await page.fill('.st-search input','Tuskegee');await page.click('.st-search button');await page.waitForURL(/index\.html\?q=Tuskegee/);await page.waitForSelector('.vault-browsing .record-card');
  assert.deepEqual(errors,[]);await page.close();
 }
 console.log('Passed the Vault home page, Start Here and the old links.');
}finally{await browser.close();}
