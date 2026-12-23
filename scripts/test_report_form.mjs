// The "Report a mistake" form and the corrections list. The delivery service is faked, so no test report is ever sent.
// Run: python3 -m http.server 8765 (repo root), then node scripts/test_report_form.mjs
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
const base=process.env.OA_BASE||'http://127.0.0.1:8765/',shots=process.env.OA_SHOTS;
const list=JSON.parse(readFileSync(new URL('../data/corrections.json',import.meta.url))).corrections;
const browser=await chromium.launch({args:['--no-sandbox']});
const open=async(path,{key='test-key',width=1280,reply,js=true,scale=1}={})=>{
 const page=await browser.newPage({viewport:{width,height:900},javaScriptEnabled:js,deviceScaleFactor:scale}),sent=[],errors=[];page.setDefaultTimeout(8000);page.on('pageerror',e=>errors.push(e.message));
 await page.route('https://api.web3forms.com/**',r=>{sent.push(r.request().postDataJSON());return reply?reply(r):r.fulfill({json:{success:true,message:'Email sent successfully!'}});});
 await page.route(/\/report\.html/,async r=>{const res=await r.fetch();await r.fulfill({response:res,body:(await res.text()).replace(/(id="report-key" value=")[^"]*/,`$1${key}`)});});
 await page.goto(base+path);return {page,sent,errors};
};
const fill=async page=>{await page.selectOption('#report-kind',{index:2});await page.fill('#report-detail','It says 40. The report says 14.');};
try{
 for(const width of [1280,820,390,320])for(const path of ['report.html','corrections.html']){
  const {page,errors}=await open(path,{width});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`no sideways scrolling on ${path} at ${width}`);
  assert.deepEqual(errors,[]);
  if(shots&&[1280,390].includes(width)){const s=await open(path+(path[0]==='r'?'?page=events/my-lai-massacre.html&title=My%20Lai%20Massacre':''),{width,scale:2});await s.page.waitForTimeout(500);await s.page.screenshot({path:`${shots}/${path.split('.')[0]}-${width===390?'phone':'laptop'}.png`,fullPage:path[0]==='r'});await s.page.close();}
  await page.close();
 }
 { // The link on a record fills in that record, and a confirmed report leads back to it.
  const {page,sent}=await open('report.html?page=events/my-lai-massacre.html&title=My%20Lai%20Massacre');
  assert.equal(await page.inputValue('#report-page'),'My Lai Massacre');
  await page.click('#report-submit');assert.equal(sent.length,0,'an empty report is not sent');
  await fill(page);await page.click('#report-submit');await page.waitForSelector('#report-done:visible');
  assert.equal(sent.length,1);assert.equal(sent[0].link,base+'events/my-lai-massacre.html');assert.equal(sent[0].access_key,'test-key');assert.equal(sent[0].detail,'It says 40. The report says 14.');
  assert(!('email' in sent[0])&&!('name' in sent[0])&&!('credit' in sent[0])&&!('botcheck' in sent[0]),'nothing about the reader is sent unless they fill it in');
  assert.equal(await page.getAttribute('#report-back','href'),base+'events/my-lai-massacre.html');assert(await page.locator('#report-form').isHidden());await page.close();
 }
 // It never says "sent" unless the service confirms it, and it keeps what was written.
 for(const [name,reply] of [['refused',r=>r.fulfill({status:400,json:{success:false}})],['ok without success',r=>r.fulfill({json:{success:false}})],['not JSON',r=>r.fulfill({body:'<html>'})],['busy',r=>r.fulfill({status:429,json:{success:false}})],['offline',r=>r.abort()]]){
  const {page}=await open('report.html?page=events/mkultra.html',{reply});await fill(page);await page.click('#report-submit');await page.waitForSelector('#report-failed:visible');
  assert(await page.locator('#report-done').isHidden(),name);assert.equal(await page.inputValue('#report-detail'),'It says 40. The report says 14.',name);assert(await page.locator('#report-submit').isEnabled(),name);await page.close();
 }
 { // A link from outside cannot put another site in the form or in the back button.
  for(const bad of ['https://evil.example/x','javascript:alert(1)','//evil.example']){const {page}=await open('report.html?page='+encodeURIComponent(bad)+'&title=Hello');
   assert.equal(await page.inputValue('#report-page'),'');assert.equal(await page.inputValue('#report-link'),'');assert.equal(await page.getAttribute('#report-back','href'),'index.html');await page.close();}
 }
 { // With no key the form says it is closed instead of losing a report.
  const {page}=await open('report.html',{key:''});assert(await page.locator('#report-closed').isVisible());assert(await page.locator('#report-submit').isDisabled());await page.close();
 }
 { // The list is readable without scripts, and holds every entry.
  const {page}=await open('corrections.html',{js:false});assert.equal(await page.locator('.fix').count(),list.length);
  for(const c of list)assert.equal(await page.locator(`[id="${c.id}"] .fix-now dd`).textContent(),c.after);
  const hrefs=await page.locator('.fix h3 a').evaluateAll(a=>a.map(x=>x.href));for(const h of new Set(hrefs))assert.equal((await page.request.get(h)).status(),200,h);await page.close();
 }
 console.log('Passed the report form and the corrections list.');
}finally{await browser.close();}
