// Is the Observatory's sky right? Its positions are held against places that other programs computed (scripts/sky_reference.json), and its events against what
// observatories publish and what people wrote down. The limits below are what docs/observatory.md promises to visitors. No browser and no network.
// Run: node scripts/check_sky.mjs
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {load,fromEarth,earth} from '../assets/js/observatory/orbits.js';
import {moment,calendar,deltaT,unsure} from '../assets/js/observatory/time.js';
import {sky,standing,mul,apart,rad,horizon,place,ahead} from '../assets/js/observatory/frames.js';
import {bodies,moonsOfJupiter} from '../assets/js/observatory/bodies.js';
import {moonEclipse,sunEclipse,phase,passes} from '../assets/js/observatory/events.js';
import {unpack,star} from '../assets/js/observatory/catalog.js';
const file=p=>readFileSync(new URL('../'+p,import.meta.url)),json=p=>JSON.parse(file(p)),ref=json('scripts/sky_reference.json');load(json('data/observatory/orbits.json'));
const minutes=(a,b)=>Math.abs(a-b)*1440,near=(a,b,by,what)=>assert.ok(minutes(a,b)<=by,`${what}: ${minutes(a,b).toFixed(1)} minutes apart`),worst={};
const note=(when,n,v)=>{const w=worst[when]??={};w[n]=Math.max(w[n]||0,v);};

// 1. Directions of the sun, moon and planets, against JPL DE422
for(const p of ref.places){const year=2000+p.tt/365.25,when=year<-2000?'before 2000 BCE':year<1500?'2000 BCE to 1500':'1500 to 3000';for(const n of Object.keys(p))if(n!=='tt')note(when,n,apart(fromEarth(n,p.tt),p[n])/rad*3600);}
for(const [when,most] of [['1500 to 3000',60],['2000 BCE to 1500',110],['before 2000 BCE',360]])for(const [n,v] of Object.entries(worst[when]))assert.ok(v<=most,`${n}, ${when}: ${v.toFixed(0)} arcseconds from JPL's place`);

// 2. Where they stand over a place: sidereal time, the sway of the axis, the nearness of the moon and the speed of the earth all have to be right
for(const r of ref.standing){const s=sky(r.d,r.lat,r.lon),all=bodies(s.tt,standing(s)),a=earth(s.tt-.5),way=earth(s.tt+.5).map((v,i)=>v-a[i]);for(const n of ['sun','moon','mercury','venus','mars','jupiter','saturn']){const h=horizon(mul(s.turn,ahead(all[n].at,way)));note('over a place',n,apart(place(h.az*rad,h.alt*rad),place(r[n][0]*rad,r[n][1]*rad))/rad*3600);}}
for(const [n,v] of Object.entries(worst['over a place']))assert.ok(v<=90,`${n} stands ${v.toFixed(0)} arcseconds from where it should`);

// 3. Calendars: Julian until 4 October 1582, Gregorian from 15 October, and there and back again
assert.equal(moment(2000,1,1,12),0);assert.equal(moment(1582,10,15)-moment(1582,10,4),1);assert.equal(moment(-4712,1,1,12)+2451545,0);
for(const [y,m,d] of [[-2999,1,1],[-135,4,15],[1,1,1],[1000,2,29],[1582,10,4],[1582,10,15],[1610,1,7],[2000,2,29],[3000,12,31]]){const c=calendar(moment(y,m,d,3,4));assert.deepEqual([c.year,c.month,c.day],[y,m,d]);}
assert.ok(Math.abs(deltaT(2000)-63.8)<1&&Math.abs(deltaT(1000)-1574)<60&&Math.abs(deltaT(-500)-17190)<400);assert.ok(unsure(-2500)>unsure(1000)&&unsure(1000)>unsure(1900),'the older the date, the less sure the clock');

// 4. Eclipses and phases, against NASA's published times and against those who were there
const M=(...a)=>moment(...a);
{const e=moonEclipse(M(2025,3,1));assert.equal(e.kind,'total');near(e.top,M(2025,3,14,6,58,47),1.5,'moon eclipse of March 2025');near(e.full[0],M(2025,3,14,6,26),2,'totality begins');near(e.full[1],M(2025,3,14,7,31),2,'totality ends');}
{const e=moonEclipse(M(1504,2,20));assert.equal(e.kind,'total','Columbus on Jamaica');near(e.top,M(1504,3,1,0,47),6,'the eclipse that Columbus used');}
{const e=sunEclipse(M(2024,3,1),32.78,-96.8,1,2);assert.equal(e.kind,'total','Dallas');near(e.top,M(2024,4,8,18,42,30),1.5,'Dallas, 2024');}
{const e=sunEclipse(M(1919,5,1),1.62,7.4,1,1);assert.equal(e.kind,'total','Príncipe');near(e.top,M(1919,5,29,14,15),3,'Príncipe, 1919');}
{const e=sunEclipse(M(-135,4,1),32.54,44.42,1,1);assert.equal(e.kind,'total','Babylon wrote down a total eclipse on 15 April 136 BCE');}
near(phase(M(2024,1,1),180),M(2024,1,25,17,54),2,'full moon of January 2024');near(phase(M(1969,7,10),0),M(1969,7,14,14,12),3,'new moon before the moon landing');
{const p=passes('sun',M(2024,6,20,0),51.4779,0);near(p.rise,M(2024,6,20,3,43),2,'sunrise in Greenwich');near(p.set,M(2024,6,20,20,21),2,'sunset in Greenwich');}

// 5. What Galileo drew. 7 January 1610: two moons east of Jupiter, one west. 8 January: all three that he saw to the west. 11 January: two, both east. 13 January: four, one east and three west.
{const side=(day,h)=>{const s=sky(M(1610,1,day,h),45.41,11.88),j=fromEarth('jupiter',s.tt),r=Math.hypot(...j),east=(([x,y])=>{const n=Math.hypot(x,y);return [-y/n,x/n,0];})(j),R=71492/149597870.7;return moonsOfJupiter(s.tt).map(m=>(m[0]*east[0]+m[1]*east[1])/R).sort((a,b)=>a-b).map(v=>+v.toFixed(1));};
 const n=side(7,17),e=side(8,17),t=side(13,18);assert.ok(n.filter(v=>v>1).length>=2&&n.filter(v=>v<-1).length===1,'7 January '+n);assert.ok(e.filter(v=>v<-1).length===3,'8 January '+e);assert.ok(t.filter(v=>v>1).length===1&&t.filter(v=>v<-1).length===3,'13 January '+t);}

// 6. The stars: Hipparcos places, and the pole star of each age
{const buf=file('data/observatory/stars-1.bin'),set=unpack(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength)),data=json('data/observatory/stars.json'),i=n=>data.names.find(s=>s[1]===n)[0];
 const at=(n,ra,dec,by)=>assert.ok(apart(star(set,i(n),0),place(ra*rad,dec*rad))/rad*3600<by,n+' is not in its place');at('Sirius',101.28716,-16.71612,15);at('Vega',279.23474,38.78369,15);at('Betelgeuse',88.79294,7.40706,15);at('Polaris',37.95456,89.26411,15);
 const pole=(n,year)=>{const s=sky(M(year,6,1),0,0);return 90-Math.asin(mul(s.date,star(set,i(n),s.tt))[2]/Math.hypot(...star(set,i(n),s.tt)))/rad;};assert.ok(pole('Polaris',2024)<.8,'Polaris now');assert.ok(pole('Polaris',-2599)>20,'Polaris was no pole star then');assert.ok(pole('Thuban',-2599)<2.5,'Thuban was: '+pole('Thuban',-2599));}

// 7. Sky Through Time: every number in its texts, measured by the code that draws the page
{const {stand,moments,measure}=await import('../assets/js/observatory/records.js'),{cover,sunEclipse:next}=await import('../assets/js/observatory/events.js'),buf=file('data/observatory/stars-1.bin'),set=unpack(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength)),names=json('data/observatory/stars.json').names,find=(n,tt)=>star(set,names.find(s=>s[1]===n)[0],tt),list=json('data/observatory/records.json');
 const by={hidden:.006,shadow:.03,crossing:0,height:1,apart:.2,pole:.06};let count=0;
 for(const r of list)for(const x of r.readings)for(const [m,want] of Object.entries(x.expect)){assert.ok(x.measure.includes(m),`${r.id}/${x.id} shows ${m}`);const got=measure(m,moments(r,x),stand(r,x),{star:find,mark:x.mark});assert.ok(Math.abs(got-want)<=by[m.split('_')[0]],`${r.id}/${x.id}: ${m} is ${got}, the text says ${want}`);count++;}
 // Assyria: between 860 and 700 BCE only 857 and 763 BCE brought a deep eclipse to Assur between May and July
 const deep=[];for(let d=M(-859,1,1);d<M(-699,1,1);){const e=next(d,35.46,43.26,1,200),c=calendar(e.top);d=e.top+10;if(c.month>4&&c.month<8&&e.big>.8)deep.push(c.year);}assert.deepEqual(deep,[-856,-762]);
 // Tahiti: how long Venus needed, against Cook's 6 h 6 min 20 s from first to last touch, and 17 min 30 s to enter
 const venus=list.find(r=>r.id==='tahiti'),on=d=>measure('crossing',d,venus.place),edge=(a,b,f)=>{for(let i=0;i<40;i++){const m=(a+b)/2;if(f(on(m)))b=m;else a=m;}return b;},t0=M(1769,6,3,18),mid=M(1769,6,3,22,25),t1=M(1769,6,4,3),a=edge(t0,mid,v=>v>0),b=edge(t0,mid,v=>v>1),z=edge(mid,t1,v=>v<1);near(z-a,(6*60+7+25/60)/1440,.2,'the crossing of 1769');near(b-a,19/1440,.2,'and its beginning');
 // At Sandusky in 1806 the sun was gone for four and a half minutes
 const s=next(M(1806,6,1),41.45,-82.7,1,1);assert.equal(s.kind,'total');near(s.full[1]-s.full[0],4.57/1440,.2,'Sandusky, 1806');assert.ok(cover(s.top,40.10,-84.63).part<1);console.log(`Sky Through Time: ${count} numbers in the texts agree.`);}

// 7d. The Sky and Power: the same for its texts, and what they compare
{const {stand,moments,measure}=await import('../assets/js/observatory/records.js'),{sunEclipse:next}=await import('../assets/js/observatory/events.js'),buf=file('data/observatory/stars-1.bin'),set=unpack(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength)),names=json('data/observatory/stars.json').names,find=(n,tt)=>star(set,names.find(s=>s[1]===n)[0],tt),list=json('data/observatory/power.json'),by={hidden:.006,width:.004,height:.4,far:.01};let count=0;
 const get=(c,x)=>{const r=list.find(r=>r.id===c),y=r.readings.find(y=>y.id===x);return [r,y,moments(r,y),stand(r,y)];};
 for(const r of list)for(const x of r.readings)for(const [m,want] of Object.entries(x.expect)){assert.ok(x.measure.includes(m),`${r.id}/${x.id} shows ${m}`);const got=measure(m,moments(r,x),stand(r,x),{star:find,mark:x.mark});assert.ok(Math.abs(got-want)<=by[m.split('_')[0]],`${r.id}/${x.id}: ${m} is ${got}, the text says ${want}`);count++;}
 {const [,,d,p]=get('hypatia','noon');assert.equal(Math.round(90-measure('height_sun',d,p)),31,'the latitude of Alexandria');for(const k of [-20,20])assert.ok(measure('height_sun',d+k/1440,p)<measure('height_sun',d,p),'it is noon');}
 assert.equal(Math.round(get('maya','return')[2]-get('maya','fire')[2]),2920,'five rounds of Venus');
 {const [,,a]=get('copernicus','far'),[,,b,p]=get('copernicus','near'),q=measure('far_mars',a,p)/measure('far_mars',b,p);assert.ok(q>3.5&&q<4,'almost four times nearer: '+q);}
 {const [,,d,p]=get('pulkovo','total'),e=next(d-.5,p.lat,p.lon,1,1);assert.equal(e.kind,'total');const s=(e.full[1]-e.full[0])*86400;assert.ok(s>105&&s<120,'almost two minutes: '+s);}
 {const [,,d,p]=get('anaxagoras','ring');assert.equal(next(d-.5,p.lat,p.lon,1,1).kind,'ring');const deep=[];for(let t=M(-434,1,1);t<M(-427,1,1);){const e=next(t,37.97,23.72,1,60);if(!e){t+=50;continue;}t=e.top+10;if(e.big>.8)deep.push(calendar(e.top).year);}assert.deepEqual(deep,[-430],'the deep eclipse of those years over Athens');}
 console.log(`The Sky and Power: ${list.length} cases, ${count} numbers agree.`);}

// 8. The Sacred Sky: the same for its texts, and every line and name finds its star
{const {when,measure,find,lines}=await import('../assets/js/observatory/voices.js'),buf=file('data/observatory/stars-1.bin'),set=unpack(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength)),names=json('data/observatory/stars.json').names.map(([i,name,letter,con])=>({i,name,letter,con})),find_=(n,tt)=>star(set,find(names,n).i,tt),things=json('data/observatory/sacred.json'),by={height:1.2,bearing:1.2,apart:.06,lit:.3,low:.3};let count=0;const voices=things.flatMap(t=>t.voices);
 for(const v of voices){lines(names,v);for(const n of v.names)if(typeof n.at==='string'&&!['sun','moon','venus'].includes(n.at))find(names,n.at);for(const [m,want] of Object.entries(v.expect)){const got=measure(m,when(v),v.place,find_);assert.ok(Math.abs(got-want)<=by[m.split('_')[0]],`${v.id}: ${m} is ${got}, the text says ${want}`);count++;}}
 const get=id=>voices.find(v=>v.id===id),crossing=(what,d,p,h,up)=>{for(let k=0;k<1440;k++){const a=measure('height_'+what,d+k/1440,p,find_)-h,b=measure('height_'+what,d+(k+1)/1440,p,find_)-h;if(up?a<0&&b>=0:a>=0&&b<0)return d+k/1440;}};
 // Hawaii: the Pleiades clear the horizon within minutes of sunset. Four minutes, says the text
 {const v=get('makahiki'),noon=when(v)-6/24;near(crossing('Alcyone',noon,v.place,0,true)-crossing('sun',noon,v.place,-.83,false),4/1440,2.5/1440,'Makalii rises as the sun sets');}
 // Hesiod: how many nights the Pleiades are lost in the light, if they need the sun 13 degrees down and themselves 2 degrees up
 {const v=get('hesiod'),p=v.place;let gone=0;for(let k=0;k<100;k++){const mid=M(-699,3,20)+k-p.lon/360,dawn=crossing('sun',mid,p,-13,true),dusk=crossing('sun',mid+.5,p,-13,false);if(measure('height_Alcyone',dawn,p,find_)<2&&measure('height_Alcyone',dusk,p,find_)<2)gone++;}assert.ok(Math.abs(gone-42)<=2,'nights without the Pleiades: '+gone);}
 // India: where the Krittikas rose
 {const p=get('krittika').place,rise=y=>{const d=M(y,10,1,12)-p.lon/360;return measure('bearing_Alcyone',crossing('Alcyone',d,p,0,true),p,find_);};for(const [y,az,by] of [[-799,77,1],[-2899,90,.6]])assert.ok(Math.abs(rise(y)-az)<by,`The Krittikas rose at ${rise(y)} in ${y}`);}
 // Chang'an today: three of the seven set, and none did under the Han
 {const v=get('carriage'),seven=['Dubhe','Merak','Phecda','Megrez','Alioth','Mizar','Alkaid'],set_=y=>seven.filter(n=>measure('low_'+n,M(y,4,15),v.place,find_)<0).length;assert.equal(set_(-99),0);assert.equal(set_(2027),3);}
 // Yucatan: eight years earlier Venus came back within three days of the same date
 {const p=get('maya').place,back=y=>{for(let k=0;k<30;k++){const mid=M(y,9,8)+k-p.lon/360,dawn=crossing('sun',mid,p,-7,true);if(measure('height_venus',dawn,p,find_)>5)return k;}};const gap=Math.abs(back(907)-back(899));assert.ok(gap<=3,'Venus after eight years: '+gap);}
 // 7 BCE: Jupiter and Saturn met in May, October and December, never closer than most of a degree
 {const met=[];let a=9,b=9;for(let d=M(-6,3,1);d<M(-5,2,1);d++){const c=measure('apart_jupiter_saturn',d,{lat:0,lon:0});if(b<a&&b<=c){met.push(calendar(d-1).month);assert.ok(b>.9);}a=b;b=c;}assert.deepEqual(met.filter((m,i)=>m!==met[i-1]),[5,10,12]);}
 // A star's first dawn: at least 2 degrees up while the sun is still so far down. Day of the year from the given date
 const back=(what,p,y,m,d,down)=>{for(let k=0;k<60;k++){const day=M(y,m,d)+k-p.lon/360,dawn=crossing('sun',day,p,-down,true);if(measure('height_'+what,dawn,p,find_)>=2)return calendar(dawn+p.lon/360);}},peak=(what,d,p)=>{let h=-90;for(let k=0;k<288;k++)h=Math.max(h,measure('height_'+what,d+k/288,p,find_));return h;},on=(c,m,d,by,why)=>assert.ok(c&&c.month===m&&Math.abs(c.day-d)<=by,`${why}: ${c&&c.month+'/'+c.day}`);
 // Southern Africa, Arabia, India: when each people's star comes back
 on(back('Alcyone',get('isilimela').place,2027,5,25,10),6,7,2,'isiLimela returns');on(back('Canopus',get('naka').place,2027,5,15,10),6,1,2,'Nanga returns');on(back('Canopus',{lat:-29.32,lon:27.48},2027,5,5,10),5,20,2,'Naka returns in Sotho country');on(back('Canopus',get('suhayl').place,2027,8,10,10),8,25,2,'Suhayl returns');
 {const p=get('agastya').place;on(back('Canopus',p,550,8,1,8),8,12,1,'Agastya returns, at the earliest');on(back('Canopus',p,550,8,1,12),8,16,1,'Agastya returns, at the latest');}
 const deg=(a,b,by,why)=>assert.ok(Math.abs(a-b)<=by,`${why}: ${a} and ${b}`);
 // Korea: four degrees over the sea at Jeju, nothing at Seoul
 {const d=M(1411,9,14);deg(peak('Canopus',d,get('noinseong').place),4.3,.3,'The Old Man from Jeju');deg(peak('Canopus',d,{lat:37.55,lon:126.98}),0,.3,'The Old Man from Seoul');}
 // Hawaii: overhead today, nearly four degrees off around 1200. Wyoming: the seven stars at their highest at midnight
 {const p=get('hokulea').place;deg(90-peak('Arcturus',M(2027,5,30),p),.9,.4,'Hokulea overhead');deg(90-peak('Arcturus',M(1200,5,30),p),3.8,.3,'Hokulea around 1200');const v=get('kiowa');deg(peak('Alcyone',when(v)-.5,v.place),measure('height_Alcyone',when(v),v.place,find_),.4,'the sisters over the rock');}
 // Homer: Arcturus sinks in the northwest while the Bear stands north, and she never sets
 {const v=get('odysseus'),t=when(v);deg(measure('bearing_Arcturus',t,v.place,find_),309,2,'Arcturus');deg(measure('bearing_Dubhe',t,v.place,find_),2,2,'the Bear');assert.ok(measure('low_Alkaid',t,v.place,find_)>5);}
 console.log(`The Sacred Sky: ${voices.length} voices, ${count} numbers agree.`);}

// 9. Age of Discovery: every number in its texts, and the instruments held against the sky that the rest of the Observatory draws
{const B=await import('../assets/js/observatory/bench.js'),{measure,find}=await import('../assets/js/observatory/voices.js'),buf=file('data/observatory/stars-1.bin'),set=unpack(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength)),names=json('data/observatory/stars.json').names.map(([i,name,letter,con])=>({i,name,letter,con})),find_=(n,tt)=>star(set,find(names,n).i,tt),benches=json('data/observatory/benches.json'),degrees=(a,b,by,why)=>assert.ok(Math.abs(a-b)<=by,`${why}: ${a} and ${b}`);let count=0;
 const run={shadow:B.shadow,spica:v=>B.spica(v,find_),gears:B.gears,astrolabe:(v,c)=>B.astrolabe(v,c,find_),arc:B.arc,mars:(v,c)=>{const r=B.mars(v);return {...r,gap:c==='circle'?r.byCircle:r.byEllipse};},venus:B.venus,sextant:B.sextant,leavitt:B.pulse,payne:v=>{const r=B.heat(v);return {...r,oneIn:1/r.H};}},most=(b,c,k)=>{let m=0;for(let v=b.slide.from;v<=b.slide.to;v++)m=Math.max(m,Math.abs(run[b.id](v,c)[k]));return m;};
 for(const b of benches)for(const x of b.expect){const got=x.v>=0||b.id==='spica'||x.key!=='worst'&&b.id!=='arc'?run[b.id](x.v,x.choice)[x.key]:x.key==='worst'?most(b,x.choice,b.id==='venus'?'ptolemy':'gap'):B.tilt()[x.key];assert.ok(Math.abs(got-x.is)<=x.by,`${b.id} ${x.choice||''} at ${x.v}: ${x.key} is ${got}, the text says ${x.is}`);count++;}
 // The brass tells the hour at which the star does stand at that height, and in the east. The air lifts a low star a little, which the brass does not know
 for(const c of ['aldebaran','rigel','sirius'])for(const v of [5,20,35]){const r=B.astrolabe(v,c,find_);degrees(measure('height_'+B.STARS[c][0],r.d,B.BAGHDAD,find_),v,.3,`the astrolabe and ${c}`);const az=measure('bearing_'+B.STARS[c][0],r.d,B.BAGHDAD,find_);assert.ok(az>0&&az<180,c+' is rising');}
 // The bowl: the same shadow as the sun's own height gives. The wheels: 254 turns of the moon in 19 years, exactly, from teeth alone
 degrees(90-measure('height_sun',B.noon(B.LONGEST,B.ALEXANDRIA),B.ALEXANDRIA,find_),B.shadow(0,'alexandria').angle,.15,'the bowl and the sun');assert.equal(64*48*127*19,38*24*32*254);
 console.log(`Age of Discovery: ${benches.length} benches, ${count} numbers agree.`);}

// 9b. The Sky Laboratory: every number in its texts, every task solved by the way that the data names and by none of the starting positions, and the simple models held against the real sky
{const L=await import('../assets/js/observatory/lab.js'),B=await import('../assets/js/observatory/bench.js'),list=json('data/observatory/experiments.json');let count=0,solved=0;
 for(const x of list){const start={...Object.fromEntries(x.sliders.map(s=>[s.id,s.at])),choice:x.choices?.[0].id,on:[]},first=L.RUN[x.id](start);assert.equal(L.DONE[x.id].length,x.tasks.length,x.id);assert.ok(x.expect.length,x.id);
  for(const e of x.expect){const s={...start,...e.set},got=e.key==='least'?L.least(s.tilt):L.RUN[x.id](s)[e.key];assert.ok(Math.abs(got-e.is)<=e.by,`${x.id} ${JSON.stringify(e.set)}: ${e.key} is ${got}, the text says ${e.is}`);count++;}
  x.tasks.forEach((t,i)=>{for(const [k,v] of Object.entries(t.solve)){const s=x.sliders.find(q=>q.id===k);if(s)assert.ok(v>=s.from&&v<=s.to&&Math.abs((v-s.from)/s.step-Math.round((v-s.from)/s.step))<1e-6,`${x.id}: the slider ${k} cannot stand at ${v}`);}
   const s={...start,...t.solve};assert.ok(L.DONE[x.id][i](s,L.RUN[x.id](s)),`${x.id}, task ${i+1}, is not solved`);assert.ok(!L.DONE[x.id][i](start,first),`${x.id}, task ${i+1}, is done before anybody begins`);solved++;});}
 for(let year=1;year<=19;year++)assert.ok(L.eclipses({day:0,tilt:5.1,year}).count>=2,'no year without an eclipse');
 for(let day=0;day<365;day+=13){const d=moment(2027,1,1)+day,n=B.noon(d,{lat:0,lon:0}),ahead=(Math.floor(d+.5)-n)*1440;assert.ok(Math.abs(L.late(day)-ahead)<.6,`the sundial's clock on day ${day}: ${L.late(day)}, the sky says ${ahead}`);
  const dec=90-B.high('sun',n,{lat:0,lon:0}).alt;assert.ok(Math.abs(Math.abs(L.seasons({day,tilt:23.44,lat:0}).dec)-dec)<.5,'the sun of the seasons on day '+day);}
 console.log(`The Sky Laboratory: ${list.length} experiments, ${count} numbers agree, ${solved} tasks can be solved.`);}

// 7b. Two Skies: every number of both sides of every pair, the statements in the texts, and the address of a pair of one's own
{const P=await import('../assets/js/observatory/pairs.js'),{PLACES,moment_}=await import('../assets/js/observatory/places.js'),buf=file('data/observatory/stars-1.bin'),set=unpack(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength)),names=json('data/observatory/stars.json').names,find=(n,tt)=>star(set,names.find(s=>s[1]===n)[0],tt),list=json('data/observatory/pairs.json'),by={pole:.06,top:.06,from:.1,gap:.05,rise:.1,tilt:.01,lit:.006,up:.06};let count=0;
 for(const p of list)for(const r of p.rows)p.sides.forEach((s,i)=>{const got=P.measure(r.what,P.day(s),s.place,find);assert.ok(Math.abs(got-r.expect[i])<=by[r.what.split(':')[0]],`${p.id}, side ${i+1}: ${r.what} is ${got}, the data says ${r.expect[i]}`);count++;});
 const at=id=>list.find(p=>p.id===id).sides,[old,late]=at('ten-days').map(P.day);near(late-old,1,1e-9,'one night between 4 and 15 October 1582');
 const J=at('southern-cross')[0].place,foot=y=>P.measure('top:Acrux',M(y,5,1),J,find);assert.ok(foot(1050)>0&&foot(1150)<0,'the foot of the cross leaves Jerusalem about 1100');
 const rome=at('two-giants')[0].place,d=M(1623,7,16,20),gap=P.measure('gap:jupiter:saturn',d,rome,find);assert.ok(gap<P.measure('gap:jupiter:saturn',P.day(at('two-giants')[1]),rome,find),'1623 was closer than 2020');assert.equal(Math.round(P.measure('from:jupiter',d,rome,find)),13,'and 13 degrees from the sun');
 for(const p of list)for(const s of p.sides)assert.ok(s.look.see||Number.isFinite(s.look.az),p.id);assert.deepEqual(P.read(P.write({at:[-2559,4,5,21,30],place:PLACES[1]}),PLACES),{at:[-2559,4,5,21,30],place:PLACES[1]});for(const bad of ['','1,2,3','2027,13,1,0,0,0,0','2027,1,1,0,0,95,0','4000,1,1,0,0,0,0','2027,1.5,1,0,0,0,0'])assert.equal(P.read(bad,PLACES),null,bad);
 assert.equal(P.still(M(2027,1,1),names.map(([i,name,,,,,])=>({i,name,mag:set.mag[i]})),(i,tt)=>star(set,i,tt)).name,'Polaris');console.log(`Two Skies: ${list.length} pairs, ${count} numbers agree.`);}

// 7c. Sky Lessons: every step can be done, is not done before it is begun, and "Show me" does it; the facts that the texts state
{const X=await import('../assets/js/observatory/lessons.js'),buf=file('data/observatory/stars-1.bin'),set=unpack(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength)),names=json('data/observatory/stars.json').names,find=(n,tt)=>star(set,names.find(s=>s[1]===n)[0],tt),list=json('data/observatory/lessons.json');let steps=0;const close=(a,b,by,why)=>assert.ok(Math.abs(a-b)<=by,`${why}: ${a}, not ${b}`);
 const val=(id,i,what,v)=>{const l=list.find(x=>x.id===id),s=l.steps[i-1],{d,place}=X.stand(l,s,v??s.slide?.solve);return X.measure(what,d,place,find);};
 for(const l of list)for(const [i,s] of l.steps.entries()){const at=`${l.id}, step ${i+1}`;steps++;assert.ok(!X.done(l,s,{v:X.start(s)},find),at+' is done before it is begun');
  if(s.slide){const {from,to,step,solve}=s.slide;assert.ok(solve>=from&&solve<=to&&X.start(s)>=from&&X.start(s)<=to&&Math.abs((solve-from)/step-Math.round((solve-from)/step))<1e-6,at+' can be reached with the slider');assert.ok(X.done(l,s,{v:solve},find),at+' is solved');}
  else if(s.goal.pick)for(const n of s.goal.pick){assert.ok(X.done(l,s,{picked:n},find));if(l.layers.ground!==false){const {d,place}=X.stand(l,s);assert.ok(X.measure('up:'+n,d,place,find)>5,`${at}: ${n} is up`);}}
  else assert.deepEqual(s.options.map((_,k)=>X.done(l,s,{answer:k},find)),s.options.map((_,k)=>k===s.goal.ask),at);
  for(const n of [...(s.mark||[]),...(s.line||[]),...(s.goal.pick||[])])assert.ok(['moon','sun','mars','venus'].includes(n)||names.some(x=>x[1]===n),`${at}: ${n}`);}
 const l0=list[0],{d:d0,place:p0}=X.stand(l0,l0.steps[0]),gap=(a,b)=>X.measure(`gap:${a}:${b}`,d0,p0,find)/60;close(gap('Dubhe','Polaris')/gap('Merak','Dubhe'),5.3,.2,'five times as far');close(X.measure('pole:Polaris',d0,p0,find),.6,.05,'Polaris off the pole');close(val('north',3,'up:Polaris',40.7),40.7,.8,'the height of the pole is the latitude');
 close(val('sun-year',1,'up:sun'),72.7,.3,'the noon sun in June');close(val('sun-year',2,'up:sun'),25.8,.3,'and in December');assert.ok(Math.sin(72.7*rad)/Math.sin(25.8*rad)>2,'more than twice the ground');close(val('sun-year',5,'az:sun'),90,2,'the equinox sun rises in the east');
 close(val('moon',5,'lit:moon'),1,.01);assert.ok(val('moon',5,'up:moon')>60,'the full moon is high at midnight');assert.ok(val('moon',3,'az:moon')<100,'and in the east at dusk');const w=list.find(x=>x.id==='wanderers'),turnAt=v=>{const {d,place}=X.stand(w,w.steps[1],v);return X.measure('drift:mars',d,place,find);};assert.ok(turnAt(20)>0&&turnAt(85)<0&&turnAt(165)>0,'Mars goes on, back and on');close((X.stand(w,w.steps[2],128).d-X.stand(w,w.steps[1],47).d)/30.4,2.7,.2,'nearly three months');
 for(const n of ['venus','mercury','jupiter','mars'])assert.ok(val('old-record',2,'up:'+n)>10,n);assert.ok(val('old-record',3,'up:saturn')<-20,'Saturn is below the horizon');console.log(`Sky Lessons: ${list.length} lessons, ${steps} steps can be done.`);}

// 9c. The Celestial Globe: every number in its texts, its simple sun and stars held against the real sky, and the mirror between outside and inside
{const G=await import('../assets/js/observatory/globe.js'),B=await import('../assets/js/observatory/bench.js'),list=json('data/observatory/globes.json'),bin=file('data/observatory/stars-1.bin'),set=unpack(bin.buffer.slice(bin.byteOffset,bin.byteOffset+bin.byteLength)),sky_=json('data/observatory/stars.json');let count=0;
 const id=n=>sky_.names.find(x=>x[1]===n)[0],of=(i,year)=>G.spot(mul(G.century(year),star(set,i,G.spread(year)))),near=(a,b)=>Math.abs((a-b+540)%360-180);
 const figure=(f,s)=>[...new Set(sky_.figures[f].pairs)].map(i=>G.course(of(i,s.year),s));
 const value=(e,s)=>e.sun?G.daylight(s)[e.key]:e.twelve?(e.key==='never'?G.TWELVE.filter(f=>figure(f,s).every(c=>c.never)).length:Math.min(...figure(e.key,s).map(c=>c.now))):(p=>p[e.key]??G.course(p,s)[e.key])(of(id(e.star),s.year));
 for(const x of list)for(const e of x.expect){const s={...x.start,...e.set},got=e.to?value(e,{...s,...e.to})-value(e,s):value(e,s);assert.ok(Math.abs(got-e.is)<=e.by,`${x.id} ${JSON.stringify(e)}: it is ${got}`);count++;}
 for(let day=0;day<365;day+=7){const d=moment(2027,1,1,12)+day,real=B.ofDate(fromEarth('sun',d),d),ours=G.sun(day+.5);assert.ok(Math.abs(real.dec-ours.dec)<.1&&near(real.ra,ours.ra)<.15,`the globe's sun on day ${day}: ${JSON.stringify(ours)}, the sky says ${JSON.stringify(real)}`);}
 for(const n of ['Sirius','Polaris','Canopus','Vega','Antares'])for(const year of [-2000,150,1085,2027]){const d=moment(year,1,1),real=B.ofDate(star(set,id(n),d),d),ours=of(id(n),year);assert.ok(Math.abs(real.dec-ours.dec)<.03&&near(real.ra,ours.ra)*Math.cos(real.dec*rad)<.03,`${n} in ${year}: ${JSON.stringify(ours)}, the sky says ${JSON.stringify(real)}`);}
 // two stars left and right of each other in the southern sky change places when the visitor climbs inside
 const s={lat:40,day:15,hour:22},[l,r]=['Betelgeuse','Rigel'].map(n=>mul(G.stand(s),mul(G.century(2027),star(set,id(n),0)))),out=G.eye(180,20),within=G.eye(180,30);
 assert.ok(G.outside(l,out)[0]>G.outside(r,out)[0]&&G.inside(l,within)[0]<G.inside(r,within)[0],'the globe is the mirror of the sky');
 assert.equal(G.OLD.length,50);for(const f of [...G.OLD,...G.TWELVE])assert.ok(sky_.figures[f],f);
 console.log(`The Celestial Globe: ${list.length} globes, ${count} numbers agree.`);}

// 10. Beyond Earth: every number in its texts, and the flight held against the rest of the Observatory
{const F=await import('../assets/js/observatory/far.js'),{CENTER,ANDROMEDA}=await import('../assets/js/observatory/space.js'),stops=json('data/observatory/stops.json'),far=json('data/observatory/far.json');let count=0;const is=(got,want,by,why)=>assert.ok(Math.abs(got-want)<=by,`${why}: ${got}, not ${want}`);
 const run={cannon:F.cannon,echo:F.echo,voyager:F.voyager,parallax:(v,c)=>F.sway(v,far.stars[c]),transit:F.transit,around:(v,c)=>F.around(v,far.figures[c]),s2:(v,c)=>F.s2(v,+c),lamp:F.lamp,hubble:F.spread,relic:F.relic};
 for(const s of stops){assert.ok(s.expect.length,s.id);for(const x of s.expect){is(run[s.id](x.v,x.choice)[x.key],x.is,x.by,`${s.id} ${x.choice||''} at ${x.v}, ${x.key}`);count++;}}
 // a ball on a round path keeps its height, and one thrown a little faster comes back to the mountain
 {const c=F.cannon(4,'earth').circle,r=F.cannon(c+1e-6,'earth');assert.equal(r.fate,'orbits');const far_=r.path.map(p=>Math.hypot(...p));is(Math.max(...far_)/Math.min(...far_),1,1e-3,'a round path');assert.equal(F.cannon(c*Math.SQRT2+.01,'earth').fate,'leaves');}
 // the star S2 obeys Kepler: the sweep from the dark point is the same in every year, although it is a hundred times faster at its nearest
 {let fast=0,slow=9e9;for(let y=2002.5;y<2018;y+=.5){const s=F.s2(y).speed;fast=Math.max(fast,s);slow=Math.min(slow,s);}assert.ok(fast/slow>8,'S2 hurries past');}
 // the center of the Milky Way lies 27,000 light-years off, Andromeda two and a half million; light from the edge started 13.8 billion years ago
 is(Math.hypot(...CENTER)/1000,26.7,.4,'the center of the Milky Way');is(ANDROMEDA[2]/1e6,2.5,.08,'Andromeda');is(F.edge()[0],45.2,.4,'the edge, in billions of light-years');is(F.edge()[1],13.79,.04,'its age, in billions of years');
 // the lists hold what the page says they hold
 {const n=(f,k)=>file('data/observatory/'+f).length/k;assert.equal(n('far-stars.bin',11),10050);assert.equal(n('far-galaxies.bin',9),10042);}
 console.log(`Beyond Earth: ${stops.length} stops, ${count} numbers agree.`);}

// 11. The Celestial Sanctuary: the star that is named for a year did send its light then, and it can be seen at the hour that is given
{const T=await import('../assets/js/observatory/lights.js'),buf=file('data/observatory/stars-1.bin'),set=unpack(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength)),names=json('data/observatory/stars.json').names.map(([i,name,letter,con,ly,hip])=>({i,name,letter,con,ly,hip,mag:set.mag[i]})),sure=json('data/observatory/lights.json'),list=T.answers(set,names,sure),at=moment(2026,12,28),year=T.yearsAt(at);let found=0,close=0;
 assert.ok(Math.abs(T.yearsAt(moment(2000,7,2))-2000.5)<.003);assert.ok(list.length>500&&list.every(s=>s.give>=.1&&s.give<=s.ly*.1+.05&&s.mag<=4.6));
 // five distances that Hipparcos measured well, against the parallaxes of its second reduction (van Leeuwen 2007): Vega 130.23, Altair 194.95, Pollux 96.54, Regulus 41.13, Spica 13.06 thousandths of an arcsecond
 for(const [n,plx] of [['Vega',130.23],['Altair',194.95],['Pollux',96.54],['Regulus',41.13],['Spica',13.06]]){const s=list.find(x=>x.name===n),ly=3261.564/plx;assert.ok(Math.abs(s.ly-ly)<=s.give,`${n}: ${s.ly} and ${ly}`);}
 for(const lat of [64.1,40.7,0,-33.9])for(let y=1500;y<=2026;y++){const want=T.wanted(y),r=T.lightOf(list,want,year,lat);if(r.kind==='now')for(const s of [r.star,...r.others]){assert.ok(Math.abs(year-s.ly-want.y)<=Math.max(s.give,.3)+.5+1e-9,`${y}: ${s.name||s.hip} at ${s.ly}`);assert.ok(90-Math.abs(lat-s.dec)>12);}
  else if(r.kind==='later')assert.ok(y>2015&&r.comes>year,y+' is on its way');else if(r.kind==='near')assert.ok(Math.abs(year-r.star.ly-want.y)<9,`${y}: the closest is ${r.star.ly}`);else assert.fail(`${y} has no answer: ${r.kind}`);found++;if(r.kind==='now')close++;}
 assert.ok(close/found>.9,'most years have their star: '+close/found);assert.equal(T.lightOf(list,T.wanted(800),year,40).kind,'none');assert.equal(T.lightOf(list,T.wanted(2030),year,40).kind,'ahead');
 // it stands high, in the dark, when the page says it does; and by the pole in summer, where it never gets dark, there is still an answer
 for(const p of [{lat:40.7,lon:-74},{lat:-33.9,lon:151.2},{lat:64.1,lon:-21.9}])for(const y of [2001,1986,1968,1945,1914,1865]){const s=T.lightOf(list,T.wanted(y),year,p.lat).star,h=T.showing(at,p,set,s.i);assert.ok(h.alt>=11&&T.sunUp(h.d,p)<-11.5,`${y} from ${p.lat}: ${s.name} ${JSON.stringify(h)}`);assert.ok(Math.abs(T.stands(h.d,p,set,s.i).alt-h.alt)<.01);}
 {const p={lat:69.6,lon:18.9},[a,b]=T.night(moment(2026,6,21,12),p);assert.ok(b>a&&b-a<.1);}
 const records=json('data/observatory/light-events.json'),events=new Map(json('data/events.json').map(e=>[e.id,e]));assert.ok(records.length>200);for(const [id,name,,y,m,d] of records){const e=events.get(id);assert.equal(e.status,'published',id);assert.equal(e.title,name);assert.ok(e.date.start.startsWith((y<0?'-':'')+String(Math.abs(y)).padStart(4,'0')+(m?'-'+String(m).padStart(2,'0'):'')+(d?'-'+String(d).padStart(2,'0'):'')),id);}
 console.log(`The Celestial Sanctuary: ${list.length} stars, ${found} years asked, ${Math.round(close/found*100)}% have a star of their own; ${records.length} records.`);}

console.log('The sky agrees. Largest differences, in arcseconds (the full moon is about 1,870 wide):');for(const [k,w] of Object.entries(worst))console.log(' ',k.padEnd(18),Object.entries(w).map(([n,v])=>`${n} ${v.toFixed(0)}`).join(', '));
