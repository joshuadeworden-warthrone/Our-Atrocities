// Slides teachers can edit: assets/slides/<lesson>.pptx, one deck for each lesson in data/classroom.json and one for the "Start here" case.
// Every fact on a slide is copied from a published record or a case. Nothing is written here except the students' directions (onSlide in data/classroom.json).
// Needs pptxgenjs and sharp (npm install -g), plus LibreOffice and pdftoppm for the pictures on the teachers' page.
// Run: NODE_PATH=$(npm root -g) node scripts/build_slides.mjs [lesson ...]      then open the pictures and look at every slide.
import {readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, mkdtempSync} from 'node:fs';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
const require=createRequire(import.meta.url),PptxGenJS=require('pptxgenjs'),sharp=require('sharp');
const json=p=>JSON.parse(readFileSync(`data/${p}.json`,'utf8')),good=json('good'),room=json('classroom'),tours=json('tours'),cases=json('cases').cases,media=json('media').events;
const byId=Object.fromEntries([...json('events'),...(good.events||good)].map(e=>[e.id,e]));
const SITE=/name="oa-site" content="([^"]+)"/.exec(readFileSync('events/my-lai-massacre.html','utf8'))[1];
const NIGHT='0B0F16',INK='F4EFE4',SOFT='C3CAD3',GOLD='E0BC7A',WARM='2B2417',PAPER='EFE7D6',DARK='1D1B17',BROWN='5A4F3D',PANEL='17202C',W=13.333,H=7.5;
const bare=t=>String(t||'').replace(/\s*\[s\d+\]/g,'').trim(),day=d=>/^\d{4}-\d\d-\d\d$/.test(d||'')?new Date(d+'T12:00:00').toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric'}):d||'';
const SHORT=/(?:^|[\s(“"'‘])(?:Lt|Col|Maj|Gen|Capt|Sgt|Dr|Mr|Mrs|Ms|St|Rev|No|vs|Jan|Feb|Mar|Apr|Aug|Sept|Oct|Nov|Dec|Pub|L|[A-Z]|(?:[A-Z]\.)+[A-Z])\.$/;
function sentences(t){const out=[];let from=0,m;const re=/[.!?]["'”’)\]]*((?:\s*\[s\d+\])*)(?=\s+["“'‘(]?[A-Z0-9]|\s*$)/g;while((m=re.exec(t))){if(!m[1]&&SHORT.test(t.slice(from,m.index+1))&&m.index+m[0].length<t.trim().length)continue;out.push(t.slice(from,m.index+m[0].length).trim());from=m.index+m[0].length;}return out;}
// The opening sentences of the record, whole, up to a length a class can read from the back of the room.
function opening(e,max){const s=sentences(e.sections.what_happened);let out=[s[0]];for(const x of s.slice(1)){if(bare([...out,x].join(' ')).length>max)break;out.push(x);}const raw=out.join(' ');return {text:bare(raw),ids:[...new Set([...raw.matchAll(/\[(s\d+)\]/g)].map(m=>m[1]))]};}
const from=(e,ids)=>ids.map(i=>e.sources.find(s=>s.id===i)).filter(Boolean).slice(0,2).map(s=>s.publisher||s.title).filter((x,i,l)=>l.indexOf(x)===i).join('; ');
const picture=async(src,w,h,at='attention',dark=.92)=>'image/jpeg;base64,'+(await sharp(src).resize(w,h,{fit:'cover',position:at}).modulate({brightness:dark}).flatten({background:'#fff'}).jpeg({quality:82}).toBuffer()).toString('base64');
const whole=async src=>{const b=await sharp(src).flatten({background:'#fff'}).jpeg({quality:84}).toBuffer(),m=await sharp(b).metadata();return {data:'image/jpeg;base64,'+b.toString('base64'),r:m.width/m.height};};

function deck(title){
 const p=new PptxGenJS();p.layout='LAYOUT_WIDE';p.title=title;p.author='Our Atrocities';p.theme={headFontFace:'Cambria',bodyFontFace:'Calibri'};
 const text=(name,type,x,y,w,h,o)=>({placeholder:{options:{name,type,x,y,w,h,margin:0,...o},text:''}}),num=c=>({x:12.35,y:6.95,w:.5,h:.3,fontSize:12,color:c,align:'right'}),head={fontFace:'Cambria',valign:'top',align:'left'};
 p.defineSlideMaster({title:'Cover',background:{color:NIGHT},objects:[text('title','title',.7,1.35,6.6,3,{...head,fontSize:52,color:INK,valign:'bottom'}),text('body','body',.7,4.6,6.1,1.6,{fontSize:26,color:GOLD,fontFace:'Cambria',italic:true,valign:'top'})]});
 p.defineSlideMaster({title:'Big idea',background:{color:NIGHT},slideNumber:num(SOFT),objects:[text('title','title',.7,.65,11.9,.7,{...head,fontSize:26,color:GOLD}),text('body','body',.7,1.75,11.4,4.7,{fontFace:'Cambria',fontSize:44,color:INK,valign:'middle'})]});
 p.defineSlideMaster({title:'Record with picture',background:{color:NIGHT},slideNumber:num(SOFT),objects:[text('title','title',6.5,.65,6.1,1.45,{...head,fontSize:36,color:INK}),text('body','body',6.5,2.75,6.1,3.3,{fontSize:22,color:INK,valign:'top'})]});
 p.defineSlideMaster({title:'Record',background:{color:NIGHT},slideNumber:num(SOFT),objects:[text('title','title',.7,.65,11.9,.95,{...head,fontSize:40,color:INK}),text('body','body',.7,2.35,10.6,3.7,{fontFace:'Cambria',fontSize:29,color:INK,valign:'top'})]});
 p.defineSlideMaster({title:'Document',background:{color:PAPER},slideNumber:num(BROWN),objects:[text('title','title',.9,.65,11.5,.7,{...head,fontSize:24,color:BROWN}),text('body','body',.9,1.6,11.4,3.7,{fontFace:'Cambria',fontSize:42,color:DARK,valign:'middle'})]});
 p.defineSlideMaster({title:'Document with picture',background:{color:PAPER},slideNumber:num(BROWN),objects:[text('title','title',.9,.65,5.6,.7,{...head,fontSize:24,color:BROWN}),text('body','body',.9,1.6,5.7,3.5,{fontFace:'Cambria',fontSize:36,color:DARK,valign:'middle'})]});
 p.defineSlideMaster({title:'Activity',background:{color:WARM},slideNumber:num(SOFT),objects:[text('title','title',.7,.65,7.6,.7,{...head,fontSize:26,color:GOLD}),text('body','body',.7,1.6,7.7,4.9,{fontFace:'Cambria',fontSize:42,color:INK,valign:'middle'})]});
 p.defineSlideMaster({title:'Side by side',background:{color:NIGHT},slideNumber:num(SOFT),objects:[{rect:{x:0,y:0,w:6.2,h:7.5,fill:{color:PAPER}}},text('title','title',6.9,.65,5.8,1,{...head,fontSize:24,color:GOLD}),text('body','body',6.9,1.75,5.7,4.4,{fontFace:'Cambria',fontSize:34,color:INK,valign:'middle'})]});
 p.defineSlideMaster({title:'List',background:{color:NIGHT},slideNumber:num(SOFT),objects:[text('title','title',.7,.65,11.9,.95,{...head,fontSize:40,color:INK}),text('body','body',.7,1.95,11.6,4.7,{fontSize:26,color:INK,valign:'top',paraSpaceAfter:16})]});
 let section='';const D={
  section(t){section=t;p.addSection({title:t});},
  add(master,title,body,notes){const s=p.addSlide({masterName:master,sectionTitle:section});if(title)s.addText(title,{placeholder:'title'});if(body)s.addText(body,{placeholder:'body'});if(notes)s.addNotes(notes);return s;},
  small(s,t,o={}){s.addText(t,{isTextBox:true,margin:0,x:.7,y:6.85,w:11.3,h:.42,fontSize:12,color:SOFT,valign:'bottom',...o});},
  async write(file){await p.writeFile({fileName:file});}};
 return D;
}
const size=(t,steps)=>steps.find(([n])=>t.length<=n)?.[1]||steps.at(-1)[1];
// The part of a 45-minute class this step takes, drawn as a clock.
function clock(s,min){const c={x:9.35,y:2.05,w:3.2,h:3.2};s.addShape('ellipse',{...c,fill:{color:'46391F'},objectName:'Class time'});s.addShape('pie',{...c,fill:{color:GOLD},angleRange:[270,(270+min/45*360)%360],objectName:'This step'});s.addShape('ellipse',{x:9.85,y:2.55,w:2.2,h:2.2,fill:{color:WARM},objectName:'Clock middle'});s.addText([{text:String(min),options:{fontSize:54,fontFace:'Cambria',color:INK,breakLine:true}},{text:'minutes',options:{fontSize:17,color:GOLD}}],{isTextBox:true,margin:0,...{x:9.85,y:2.55,w:2.2,h:2.2},align:'center',valign:'middle',objectName:'Minutes'});}
function cite(D,list){D.section('Sources');for(let i=0;i<list.length;i+=9){const s=D.add('List',i?'Sources, continued':'Where this comes from',list.slice(i,i+9).map((x,n,l)=>({text:x,options:{breakLine:n<l.length-1,fontSize:15,paraSpaceAfter:8}})),'Each record lists every source. Open them before you teach.');}}
// A full picture with the night color fading in from the left, so the title can be read on it.
async function wash(p,dark){const w=1600,h=900,m=await sharp(p.src).metadata(),z=1/(p.zoom||1),pic=sharp(p.src).extract({left:Math.round(m.width*(1-z)/2),top:Math.round(m.height*(1-z)/2),width:Math.floor(m.width*z),height:Math.floor(m.height*z)}),tall=m.width/m.height<1.45,iw=tall?1000:w,svg=`<svg width="${w}" height="${h}"><defs><linearGradient id="g"><stop offset="${tall?.4:.3}" stop-color="#${NIGHT}"/><stop offset="${tall?.68:.95}" stop-color="#${NIGHT}" stop-opacity="${dark}"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#g)"/></svg>`;
 const img=await pic.resize(iw,h,{fit:'cover',position:p.at?.endsWith(' 0%')?'top':'centre'}).flatten({background:'#fff'}).toBuffer();
 return 'image/jpeg;base64,'+(await sharp({create:{width:w,height:h,channels:3,background:'#'+NIGHT}}).composite([{input:img,left:w-iw,top:0},{input:Buffer.from(svg)}]).jpeg({quality:82}).toBuffer()).toString('base64');}
async function cover(D,p,title,question,line,notes){const s=D.add('Cover',null,null,notes);s.addImage({data:await wash(p,.12),x:0,y:0,w:W,h:H,altText:p.alt,objectName:'Cover picture'});s.addText(title.length>42?[{text:title,options:{fontSize:42}}]:title,{placeholder:'title'});s.addText(question,{placeholder:'body'});D.small(s,line,{y:.72,w:5.6,h:.4,fontSize:20,color:INK,valign:'top'});D.small(s,p.caption+' '+p.credit,{w:6.2,y:6.5,h:.6,fontSize:10.5});}
const NOTE='You can step out or ask for another reading at any time. You do not have to say why.';

async function lesson(k){
 const g=room.guides[k],t=tours[k],D=deck(t.title),recs=g.core.map(id=>byId[id]);
 D.section('Open');
 await cover(D,g.cover,t.title,g.question,`${g.periods} classes`,`These slides follow the teacher guide for “${t.title}”. Change anything you like.\n\nStudents will: ${g.aims.join('. ')}.\n\nTeacher guide: ${SITE}teachers.html#lesson/${k}`);
 // Directions to the teacher inside the content note belong in the notes, not on the wall.
 const told=sentences(g.content).filter(x=>!/^(?:Tell|Preview)\b/.test(x)).join(' ');
 D.add('Big idea','Before we start',[{text:told,options:{fontSize:size(told,[[140,32],[240,27],[999,24]]),breakLine:true,paraSpaceAfter:26}},{text:NOTE,options:{fontSize:27,color:GOLD}}],'Read this aloud. '+g.content+' '+room.care.points.slice(1,3).join(' '));
 {const q=D.add('Big idea',null,null,'Leave this on the board for the whole lesson.');q.addImage({data:await wash(g.cover,.74),x:0,y:0,w:W,h:H,altText:'',objectName:'Background'});q.addText('The big question',{placeholder:'title'});q.addText([{text:g.question,options:{fontSize:50}}],{placeholder:'body'});}
 const step=i=>{const [d,n,min,how]=g.plan[i],x=g.onSlide[i],s=D.add('Activity',`${d}: ${n}`,[{text:x,options:{fontSize:size(x,[[80,42],[130,36],[999,31]])}}],how);clock(s,min);};
 step(0);
 D.section('The records');
 for(const e of recs){const pic=room.slides.noPhoto.includes(e.id)?null:(media[e.id]||[])[0],ok=pic&&pic.src.startsWith('assets/'),o=opening(e,ok?330:380),when=(e.date||{}).display||'',notes=`Full record: ${SITE}events/${e.id}.html\n\nWho was affected: ${bare(e.sections.who_was_affected)}`;
  const s=D.add(ok?'Record with picture':'Record',e.title.length>42?[{text:e.title,options:{fontSize:ok?27:29}}]:e.title,[{text:o.text,options:ok?{fontSize:size(o.text,[[260,24],[340,21],[999,18]])}:{fontSize:size(o.text,[[260,31],[400,27],[999,23]])}}],notes);
  D.small(s,when,{x:ok?6.5:.7,y:ok?2.15:1.65,w:ok?6.1:11,h:.4,fontSize:20,color:GOLD,valign:'top'});
  if(ok){s.addImage({data:await picture(pic.src,1160,1500),x:0,y:0,w:5.8,h:7.5,altText:pic.alt,objectName:'Picture'});D.small(s,`${pic.caption} ${pic.credit}`,{x:6.5,y:5.98,w:5.6,h:.72,fontSize:10.5});}
  D.small(s,o.ids.length?'Source: '+from(e,ok?o.ids.slice(0,1):o.ids):'Sources: see the full record',{x:ok?6.5:.7,w:ok?5.6:11,y:6.8,h:.45,fontSize:11});}
 const said=recs.flatMap(e=>((e.accountability||{}).said||[]).slice(0,1).map(x=>({e,x}))).slice(0,3);
 if(said.length){D.section('They said, the records show');for(const {e,x} of said){const q=bare(x.said),r=bare(x.record),ids=[...x.record.matchAll(/\[(s\d+)\]/g)].map(m=>m[1]),qi=[...x.said.matchAll(/\[(s\d+)\]/g)].map(m=>m[1]);
  let s=D.add('Document',e.title+': they said',[{text:q,options:{fontSize:size(q,[[70,46],[130,38],[999,32]])}}],'Ask first: how could someone have checked this at the time? The next slide shows what the records say.');D.small(s,[x.who,x.when].filter(Boolean).join(', '),{x:.9,y:5.5,w:11.3,h:.75,fontSize:21,color:DARK,valign:'top'});D.small(s,'Source: '+from(e,qi),{x:.9,fontSize:11,color:BROWN});
  s=D.add('Side by side','The records show',[{text:r,options:{fontSize:size(r,[[60,38],[120,32],[180,28],[999,24]])}}],`Full record: ${SITE}events/${e.id}.html`);s.addText([{text:q,options:{fontFace:'Cambria',fontSize:size(q,[[60,30],[130,26],[999,22]]),color:DARK,breakLine:true,paraSpaceAfter:14}},{text:[x.who,x.when].filter(Boolean).join(', '),options:{fontSize:16,color:BROWN}}],{isTextBox:true,margin:0,x:.8,y:1.75,w:4.7,h:4.4,valign:'middle',objectName:'What they said'});s.addText('They said',{isTextBox:true,margin:0,x:.8,y:.65,w:4.7,h:.7,fontFace:'Cambria',fontSize:24,color:BROWN,valign:'top'});D.small(s,'Source: '+from(e,ids),{x:6.9,w:5.2,y:6.7,h:.55,fontSize:11});}}
 D.section('In class');for(let i=1;i<g.plan.length;i++)step(i);
 D.section('Finish');
 D.add('List','Talk about it',g.discuss.map((x,i)=>({text:x,options:{breakLine:i<g.discuss.length-1,bullet:{type:'number'},indent:28}})),'Give students a minute to write before anyone speaks.');
 D.add('Big idea','Final task',[{text:g.assess,options:{fontSize:size(g.assess,[[120,38],[200,33],[999,28]])}}],'The teacher guide has a marking table. Going further: '+g.extend);
 cite(D,recs.map(e=>`${e.title}. ${SITE.replace(/^https?:\/\//,'')}events/${e.id}.html`));
 await D.write(`assets/slides/${k}.pptx`);
}
async function start(){
 const S=room.start,c=cases[S.case],e=byId[c.record],D=deck(c.title),docs=[...c.one,...c.two],line=(d)=>[d.by,d.when].filter(x=>x&&!/^No date/.test(x)).join(', ');
 D.section('Open');
 await cover(D,c.cover,c.title,c.question,'One class',`${S.say.join('\n')}\n\nThe whole plan: ${SITE}teachers.html#start`);
 D.add('Big idea','Before we start',[{text:'We will read documents about '+c.content.charAt(0).toLowerCase()+c.content.slice(1).replace('. Names','. They name')+'.',options:{fontSize:32,breakLine:true,paraSpaceAfter:26}},{text:NOTE,options:{fontSize:27,color:GOLD}}],S.say.join('\n'));
 let s=D.add('Big idea',c.place+', '+c.when,[{text:c.scene,options:{fontSize:32}}],S.class[0][2]);
 const w=await whole(docs[0].scan.src),h=6.3,lw=h*w.r;s=D.add('Document with picture','Document 1: letter sent to the men',docs[0].text,'What is this promising? What does it not say? Its full words are in the paper version.');s.addImage({data:w.data,x:12.5-lw,y:.6,w:lw,h,altText:docs[0].scan.alt,shadow:{type:'outer',color:'000000',opacity:.3,blur:9,offset:3,angle:90},objectName:'The letter'});D.small(s,docs[0].by,{x:.9,y:5.3,w:5.6,h:.9,fontSize:19,color:DARK,valign:'top'});D.small(s,docs[0].scan.credit,{x:.9,w:5.6,fontSize:10.5,color:BROWN});
 {const q=await whole(media[c.record][docs[1].photo].src),pw=Math.min(5.7,5.9*q.r),ph=pw/q.r;s=D.add('Document with picture','Document 2: photograph',docs[1].text,'The photograph is real. What can it not tell you?\n\nFor you: '+bare(docs[1].held));s.addImage({data:q.data,x:12.6-pw,y:(H-ph)/2,w:pw,h:ph,altText:media[c.record][docs[1].photo].alt,objectName:'The photograph'});D.small(s,docs[1].by+', kept by the National Archives',{x:.9,y:5.3,w:5.6,h:.9,fontSize:19,color:DARK,valign:'top'});D.small(s,media[c.record][docs[1].photo].credit,{x:.9,w:5.6,fontSize:10.5,color:BROWN});}
 s=D.add('List','How far do you trust it?',['Were they there?','Was it made at the time?','Was it meant to stay private?','Did the maker have something to gain or protect?','Does another document back it up?'].map((x,i,l)=>({text:x,options:{breakLine:i<l.length-1,fontSize:30,paraSpaceAfter:18}})),'Use these five questions for every document.');
 D.section('The question');const ask=(t,n)=>D.add('List',t,[{text:c.question,options:{breakLine:true,fontFace:'Cambria',fontSize:32,color:GOLD,paraSpaceAfter:26}},...c.options.map((x,i)=>({text:x,options:{breakLine:i<2,bullet:{type:'number',style:'alphaUcPeriod'},indent:34,fontSize:28,paraSpaceAfter:16}}))],n);
 ask('Your first answer','Hands up for each one. Count them and keep the numbers. '+S.class[1][2]);
 D.section('The paper trail');
 docs.slice(2).forEach((d,i)=>{const s=D.add('Document',`Document ${i+3}: ${d.kind.charAt(0).toLowerCase()+d.kind.slice(1)}`,[{text:d.text,options:{fontSize:size(d.text,[[90,42],[150,36],[999,31]])}}],'Who has moved, and why?\n\nFor you: '+bare(d.held));D.small(s,line(d),{x:.9,y:5.5,w:11.3,h:.75,fontSize:21,color:DARK,valign:'top'});D.small(s,'Source: '+(d.hide?'shown with the answer':from(e,[d.s])),{x:.9,fontSize:11,color:BROWN});});
 D.section('Decide');ask('Your final answer','Compare with the first count. '+S.class[3][2]);
 D.section('What the records show');
 const parts=sentences(c.shows).map(bare);D.add('Big idea','What the records show',[{text:parts[0]+' '+parts.at(-1),options:{fontSize:40}}],bare(c.shows));
 D.add('List','When it could have been stopped',c.timeline.filter(x=>x[2]).map((x,i,l)=>({text:x[0]+'   '+bare(x[1]),options:{breakLine:i<l.length-1,fontSize:24,paraSpaceAfter:14}})),'Each line was a chance to stop. '+bare(c.open));
 s=D.add('Record with picture','The men and their families',[{text:bare(c.people),options:{fontSize:24}}],'End here, with the people. '+bare(c.open));s.addImage({data:await picture(c.peoplePhoto?.src||c.cover.src,1160,1500),x:0,y:0,w:5.8,h:7.5,altText:(c.peoplePhoto||c.cover).alt,objectName:'Picture'});D.small(s,(c.peoplePhoto||c.cover).caption+' '+(c.peoplePhoto||c.cover).credit,{x:6.5,y:6.22,w:5.6,h:.72,fontSize:10.5});
 const used=[...new Set(JSON.stringify(c).match(/\bs\d+\b/g))].map(i=>e.sources.find(x=>x.id===i)).filter(Boolean);cite(D,[`${e.title}. ${SITE.replace(/^https?:\/\//,'')}events/${e.id}.html`,...used.map(x=>`${x.title}, ${x.publisher||''}`)]);
 await D.write('assets/slides/start-here.pptx');
}
mkdirSync('assets/slides',{recursive:true});
const only=process.argv.slice(2),all=['start-here',...Object.keys(room.guides)].filter(k=>!only.length||only.includes(k)),tmp=mkdtempSync(tmpdir()+'/slides-');
const file=existing('data/slides.json');function existing(p){try{return JSON.parse(readFileSync(p,'utf8'));}catch{return {};}}
for(const k of all){
 k==='start-here'?await start():await lesson(k);
 execFileSync('soffice',['--headless','--convert-to','pdf','--outdir',tmp,`assets/slides/${k}.pptx`],{stdio:'ignore'});
 execFileSync('pdftoppm',['-r','96','-png',`${tmp}/${k}.pdf`,`${tmp}/${k}`]);
 const pages=readdirSync(tmp).filter(f=>f.startsWith(k+'-')&&f.endsWith('.png')).sort();
 // Six slides to look at before downloading: cover, question, two records or documents, and what comes after.
 const n=pages.length,pick=k==='start-here'?[0,2,3,7,9,n-3]:[0,2,4,5,9,10];
 for(const [i,f] of pick.map(x=>pages[x]).entries())await sharp(`${tmp}/${f}`).resize(966,544,{fit:"fill"}).extract({left:0,top:0,width:960,height:540}).webp({quality:80}).toFile(`assets/slides/${k}-${i+1}.webp`);
 file[k]={slides:n,mb:+(readFileSync(`assets/slides/${k}.pptx`).length/1e6).toFixed(1)};console.log(k,file[k]);
}
writeFileSync('data/slides.json',JSON.stringify(file,null,1)+'\n');
if(process.env.OA_KEEP)console.log(tmp);else rmSync(tmp,{recursive:true});
