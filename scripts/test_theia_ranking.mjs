// Theia's result order: titles that say what was typed come first, on every search bar.
// Run: node scripts/test_theia_ranking.mjs   (THEIA=<file> tests another copy of theia.js)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const base=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>fs.readFileSync(path.resolve(base,p),'utf8');
const sandbox={console,URLSearchParams,setTimeout,clearTimeout,document:{readyState:'complete',getElementById:()=>null,addEventListener(){}},
 fetch:async u=>({ok:true,json:async()=>JSON.parse(read(u))})};
sandbox.window=sandbox;vm.createContext(sandbox);
vm.runInContext(read(process.env.THEIA||'assets/js/theia.js'),sandbox);
const Theia=sandbox.Theia;

const index=JSON.parse(read('data/theia-index.json')),events=new Map();
for(const e of index.events.concat(JSON.parse(read('data/expansion.json'))))if(!events.has(e.id))events.set(e.id,e);
const all=[...events.keys()],title=id=>events.get(id).title,year=id=>parseInt(events.get(id).date.start,10)||0;
const words=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/['\u2019]s\b/g,'').replace(/[^a-z0-9]+/g,' ').trim().split(' ');
const search=async(q,ids=all)=>Array.from(await Theia.searchScoped(q,ids));
const says=(id,q)=>words(q).every(w=>words(title(id)).includes(w));

// 1. Every record whose title has the typed words is found, and all of them come before any other record.
const queries=['gaza','vietnam','israel','war','genocide','japanese','iraq','iran','cuba','slavery','massacre','cambodia','rwanda','congo','invasion','bombing','nazi','soviet','tulsa','holocaust','gaza war','opium wars','iraq war','cia','1921'];
for(const q of queries){
 const got=await search(q),want=all.filter(id=>says(id,q));
 assert.ok(want.length,q+': the archive has a title with these words');
 for(const id of want)assert.ok(got.includes(id),`"${q}" finds "${title(id)}"`);
 // Titles may also match by another form of the word ("wars" for "war"), so compare by word stem.
 const stem=w=>w.replace(/(ing|s)$/,''),near=id=>words(q).every(w=>words(title(id)).some(t=>stem(t)===stem(w)||stem(t).startsWith(stem(w))));
 const lastTitle=Math.max(...want.map(id=>got.indexOf(id)));
 for(const id of got.slice(0,lastTitle))assert.ok(near(id),`"${q}" lists "${title(id)}" above a title that says it`);
}
// 2. Typing a record's whole title brings that record first, whatever its words also mean as filters.
for(const id of all){const got=await search(title(id));assert.equal(title(got[0]||all[0]),title(id),'full title comes first: '+title(id));}
// 3. After the titles, the records most about the subject lead, not simply the oldest.
const gaza=await search('gaza');
assert.ok(gaza.length>all.filter(id=>says(id,'gaza')).length,'records about Gaza without the word in the title still follow');
assert.ok(year(gaza[all.filter(id=>says(id,'gaza')).length])>1900,'the ancient wars of Judea do not lead the rest');
// 4. An order the reader asks for still wins, and a plain date range stays in date order.
const ordered=(ids,dir)=>ids.every((id,i)=>!i||dir*(year(id)-year(ids[i-1]))>=0);
assert.ok(ordered(await search('oldest gaza'),1),'"oldest" is oldest first');
assert.ok(ordered(await search('newest gaza'),-1),'"newest" is newest first');
assert.ok(ordered(await search('newest gaza war'),-1),'"newest" wins over a title match');
// 5. Limits the reader sets are kept.
assert.ok((await search('gaza published only')).every(id=>events.get(id).status==='published'),'published only');
assert.ok(says((await search('gaza published only'))[0],'gaza'));
const some=all.filter((_,i)=>i%2);assert.ok((await search('war',some)).every(id=>some.includes(id)),'only records in the visible set');
// 6. Questions work like the bare word.
assert.ok(says((await search('what happened in vietnam'))[0],'vietnam'));
assert.equal(title((await search('shoah'))[0]),'The Holocaust');
// 7. The globe and the Historical Web use the same ranking.
assert.ok(Array.from(await Theia.mapIds('opium wars')).some(id=>title(id)==='Opium Wars'),'globe');
assert.ok((await Theia.records('gaza',4)).every(x=>/gaza/i.test(x.title)),'records offered on the Historical Web');
// 8. Lists of names (people, web points, terms): a name that says it beats a mention, even with a bonus for the mention.
const list=[{name:'Ariel Sharon',find:'Gaza Gaza disengagement',b:45},{name:'Zone of Gaza',find:'',b:0}];
assert.equal(Theia.rankList('gaza',list,x=>x.b).items[0].name,'Zone of Gaza');
// 9. Records that say the word only in their text are found too, however strong the titles above them are.
const holds=async(q,ids)=>{const got=(await search(q)).map(title);for(const id of ids)assert.ok(got.includes(title(id)),`"${q}" finds "${title(id)}"`);};
await holds('Germany',['holocaust','nazi-forced-labor','world-war-ii']);await holds('Jewish',['holocaust']);await holds('Jews',['holocaust']);
await holds('famine',['holodomor']);await holds('Native American',['trail-of-tears']);await holds('mylai',['my-lai-massacre']);
await holds('Black Americans',['tulsa-race-massacre']);await holds('African American',['tulsa-race-massacre']);
// 10. Claim records never lead a search that did not ask for them, and one that only shares a word stays out.
const theory=id=>['unproven','disproven'].includes(events.get(id).evidence_strength);
const germany=await search('Germany');assert.ok(germany.indexOf('holocaust')<8,'the Holocaust is near the top for Germany');
for(const q of ['Germany','Jews','Jewish']){const got=await search(q),at=got.findIndex(theory);assert.ok(at<0||at>got.indexOf('holocaust'),q+': no claim record comes before the Holocaust');}
assert.deepEqual(await search('who killed fred hampton'),['cointelpro']);
assert.ok((await search('rothschild')).includes('rothschild-conspiracy-myth'),'a claim record is still found by name');
assert.ok((await search('illuminati'))[0]==='illuminati');
// 11. A country also answers for its earlier states, the way the Country Histories count them (STATES in scripts/country_records.py).
await holds('Russia',['holodomor','great-terror','circassian-genocide','russia-ukraine-war']);await holds('Belgium',['congo-free-state']);
await holds('Germany',['herero-nama-genocide']);await holds('Turkey',['armenian-genocide']);await holds('Britain',['black-war-tasmania']);
// 12. One word in its other forms, and a people by the names of its nations.
await holds('starvation',['holodomor','bengal-famine-1943']);assert.deepEqual(await search('starved'),await search('starvation'));
for(const q of ['Native Americans','Native American','American Indians'])await holds(q,['sand-creek-massacre','washita-massacre','trail-of-tears','wounded-knee-massacre','pequot-war-mystic-massacre','dakota-1862-execution-expulsion']);
// 13. When a country has only a claim record placed in it, documented records that name the country are found and come first.
const austria=await search('Austria');assert.ok(austria.includes('nazi-forced-labor'));assert.ok(!theory(austria[0]),'a documented record leads for Austria');
assert.equal((await search('Arctic Ocean'))[0],'hollow-earth','half of a place name is not enough');
assert.equal((await search('Mongolia'))[0],'mongol-conquests');assert.ok(!(await search('Native Americans')).includes('landsat'));
// 14. The Sanctuary answers a question about a tradition, a practice or a day of remembrance, and stays out of a search about an event, a country or a people.
const sacred=async q=>Array.from(await Theia.sanctuary(q),x=>x.name);
for(const [q,name] of [['tarot','Tarot cards'],['the fool tarot','Tarot cards'],['I Ching','The I Ching'],['Ifa','Ifá'],['budismo','Buddhism'],['Metta Sutta','Buddhism'],['Ramadan','Ramadan begins'],['eternal flame','The Eternal Flame'],['Holocaust remembrance','Holocaust Remembrance Day'],['sanctuary','The Sanctuary']])assert.equal((await sacred(q))[0],name,q);
for(const q of ['Holocaust','Gaza','Hiroshima','Nakba','Srebrenica','Nanjing','Wounded Knee','Armenian genocide','Canada','India','Iran','slavery','Jews','Jewish','Native Americans','trail of tears','Anne Frank','torture','war','book burning','stoning','moon landing','September 11','Emmett Till'])assert.deepEqual(await sacred(q),[],q);
console.log(`Theia ranking passed: ${queries.length} searches and ${all.length} full titles.`);
