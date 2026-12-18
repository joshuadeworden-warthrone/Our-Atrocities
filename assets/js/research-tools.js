/* Research tools shared by atlas, library, exhibitions and research desk.
   Notes, bookmarks and temporary document previews stay on this device. */
(function(){
 'use strict';
 var keys={record:'oa-saved-records',collection:'oa-saved-collections',source:'oa-saved-sources',notes:'oa-research-notes',lang:'oa-research-language'};
 var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
 function read(k,fallback){try{var item=JSON.parse(localStorage.getItem(k)||'null');return item==null?fallback:item;}catch(e){return fallback;}}
 function write(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true;}catch(e){return false;}}
 function ids(kind){var v=read(keys[kind],[]);return Array.isArray(v)?Array.from(new Set(v.filter(function(x){return typeof x==='string'&&x.length<500;}))):[];}
 function saved(kind,id){return ids(kind).includes(id);}
 function toggle(kind,id){var a=ids(kind),on=!a.includes(id);return write(keys[kind],on?a.concat(id):a.filter(function(x){return x!==id;}))?on:null;}
 function notes(){var v=read(keys.notes,{});return v&&typeof v==='object'&&!Array.isArray(v)?v:{};}
 function setNote(id,value){var n=Object.assign(Object.create(null),notes());n[id]=String(value).slice(0,100000);if(!n[id])delete n[id];return write(keys.notes,n);}
 function sourceId(record,source){return String(record)+':'+String(source);}
 function sourceURL(record,source){return 'source.html?record='+encodeURIComponent(record)+'&source='+encodeURIComponent(source);}
 function recordURL(id){return 'events/'+encodeURIComponent(id)+'.html?view=text';}
 function safeURL(raw){try{var u=new URL(raw);return ['https:','http:'].includes(u.protocol)?u.href:'';}catch(e){return '';}}
 function precision(e){
  var p=String((e.location||{}).precision||'').toLowerCase(),labels={exact:'Recorded as exact',city:'City-level location',region:'Regional location',regional:'Regional location',representative:'Representative location',approximate:'Approximate location'};
  return {code:p||'unknown',label:labels[p]||'Location precision not recorded',exact:p==='exact'};
 }
 // Concise catalogue scopes derived from existing record classifications, not
 // excerpts from the event narrative. Claim records remain clearly qualified.
 var recordTopics={
  'genocide':'Examines persecution, group destruction and historical documentation',
  'massacre':'Examines collective violence, affected communities and accountability',
  'war-crime':'Examines wartime abuses and the evidence concerning responsibility',
  'torture-detention':'Examines abuses in detention and their human consequences',
  'forced-removal':'Examines forced displacement and its consequences for communities',
  'enslavement-forced-labor':'Examines coerced labor, exploitation and resistance',
  'repression':'Examines political persecution and restrictions on civil freedoms',
  'famine':'Examines food insecurity, policy and humanitarian consequences',
  'covert-intervention':'Examines covert intervention through the available historical records',
  'protest-resistance':'Examines resistance, civil rights and institutional responses',
  'covert-program':'Examines a documented secret program and its accountability record',
  'human-experimentation':'Examines medical ethics, consent and institutional accountability',
  'conquest-occupation':'Examines conquest, occupation and their consequences for communities',
  'rights-law':'Examines legal rights, equality and the development of protections',
  'welfare-opportunity':'Examines policies affecting welfare and access to opportunity',
  'humanitarian-aid':'Examines humanitarian assistance and its historical significance',
  'environment-health':'Examines environmental or public health impacts and responses',
  'redress-apology':'Examines recognition of historical harm and efforts toward redress',
  'justice-accountability':'Examines legal accountability, justice and institutional reform',
  'science-security':'Examines science, public safety and institutional responsibility'
 };
 // Record-specific high-level descriptions for selected established subjects.
 // Other records use a transparent category-level catalogue scope until curated.
 var specificDescriptions={
  'trail-of-tears':'The forced removal of Cherokee communities from their ancestral homeland.',
  'slavery-united-states':'The system of chattel slavery in the United States and its enduring legacy.',
  'japanese-american-incarceration':'The wartime incarceration of Japanese Americans and its civil liberties legacy.',
  'holocaust':'The systematic persecution and genocide of European Jews under Nazi rule.',
  'nazi-forced-labor':'The exploitation of forced labor under Nazi rule.',
  'romusha-forced-labor':'The system of coerced labor under Japanese wartime occupation.',
  'slavery-in-brazil':'The history of slavery in Brazil and the struggle against enslavement.',
  'womens-suffrage-campaigns':'Campaigns for women’s political equality and voting rights.',
  'anti-apartheid-protests':'Resistance to racial segregation and apartheid in South Africa.',
  'civil-rights-act-1964':'U.S. legislation prohibiting major forms of discrimination.',
  'voting-rights-act-1965':'U.S. legislation protecting access to voting against racial discrimination.',
  'fair-labor-standards-act':'U.S. labor standards governing wages and working conditions.',
  'nuremberg-trials':'Postwar trials addressing accountability for Nazi crimes.',
  'universal-declaration-of-human-rights':'An international declaration articulating fundamental human rights.',
  'national-labor-relations-act':'U.S. legislation protecting collective bargaining and labor organizing.',
  'brown-v-board-and-little-rock':'The legal struggle against racial segregation in American public education.'
 };
 function describeRecord(e){
  if(e.evidence_strength==='unproven')return 'Reviews an unproven historical claim against the available evidence.';
  if(e.evidence_strength==='disproven')return 'Explains why the historical claim is not supported by the evidence.';
  if(e.evidence_strength==='contested')return 'Examines disputed historical accounts and the limits of the available evidence.';
  if(specificDescriptions[e.id])return specificDescriptions[e.id];
  var scope=recordTopics[(e.type||{}).primary]||'Examines historical context and the available evidence';
  var area=String((e.location||{}).country||'').split(';').map(function(x){return x.trim();}).filter(Boolean);
  return scope+(area.length===1&&area[0].length<38?' in '+area[0]:area.length>1?' across multiple countries or territories':'')+'.';
 }
 function startYear(e){var m=String((e.date||{}).start||'').match(/^-?\d+/);return m?Number(m[0]):null;}
 function endYear(e){var m=String((e.date||{}).end||'').match(/^-?\d+/);return m?Number(m[0]):startYear(e);}
 var periods=[{id:'ancient',label:'Before 1500',from:-999999,to:1499},{id:'early',label:'1500–1799',from:1500,to:1799},{id:'1800',label:'1800–1899',from:1800,to:1899},{id:'1900',label:'1900–1945',from:1900,to:1945},{id:'cold',label:'1946–1991',from:1946,to:1991},{id:'modern',label:'1992–present',from:1992,to:999999}];
 function inPeriod(e,p){var y=startYear(e);return y!==null&&y>=p.from&&y<=p.to;}
 function sourceItem(e,s){return {id:sourceId(e.id,s.id),title:s.title||'Untitled source',publisher:s.publisher||'',url:safeURL(s.url),date:s.date||'',checked:s.checked||'',kind:'source',archive:safeURL(s.archived_url)};}
 function recordItem(e){return {id:e.id,title:e.title,publisher:'Our Atrocities',url:typeof document!=='undefined'?new URL(recordURL(e.id),document.baseURI).href:recordURL(e.id),date:(e.date||{}).display||'',checked:e.last_checked||'',kind:'record',status:e.status};}
 function cite(items,format){
  function clean(s){return String(s||'').replace(/[\r\n]+/g,' ').trim();}
  function bib(s){return clean(s).replace(/[{}\\]/g,' ');}
  return items.map(function(x,i){var key=String(x.id||i).replace(/[^A-Za-z0-9_-]/g,'-')+'-'+i,title=clean(x.title),publisher=clean(x.publisher),url=clean(x.url),date=clean(x.date),checked=clean(x.checked);
   if(format==='bibtex')return '@misc{'+key+',\n  title = {'+bib(title)+'},\n  organization = {'+bib(publisher)+'},\n  url = {'+bib(url)+'}'+(x.kind==='source'&&/^\d{4}$/.test(date)?',\n  year = {'+date+'}':'')+(date&&x.kind==='record'?',\n  note = {Historical date: '+bib(date)+(x.status==='published'?'':' ; under editorial review')+'}':'')+'\n}';
   if(format==='ris')return ['TY  - ELEC','TI  - '+title,'PB  - '+publisher,'UR  - '+url,date&&x.kind==='source'&&/^\d{4}$/.test(date)?'PY  - '+date:'',date&&x.kind==='record'?'N1  - Historical date: '+date+(x.status==='published'?'':' ; under editorial review'):'','ER  - '].filter(Boolean).join('\n');
   return [publisher,title?('“'+title+'.”'):'',date&&x.kind==='record'?'Historical date: '+date+'.':date&&x.kind==='source'?date+'.':'',x.status&&x.status!=='published'?'Under editorial review.':'',url,checked?'Recorded check: '+checked+'.':''].filter(Boolean).join(' ');
  }).join(format==='ris'?'\n\n':'\n\n');
 }
 function download(text,name,type){var blob=new Blob([text],{type:type||'text/plain;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url);},1000);}
 function copy(text){if(navigator.clipboard&&navigator.clipboard.writeText)return navigator.clipboard.writeText(text);return Promise.reject(new Error('Clipboard unavailable'));}
 function saveButton(kind,id,caption){var on=saved(kind,id);return '<button type="button" class="btn oa-save-tool" data-oa-save="'+esc(kind)+'" data-save-key="'+esc(id)+'" aria-pressed="'+on+'">'+(on?'Saved ✓':esc(caption||'Save to workspace'))+'</button>';}
 function lang(){return read(keys.lang,'en')==='es'?'es':'en';}
 function tr(en,es){return lang()==='es'?es:en;}
 var bound=false;
 function bind(){
  if(!bound){bound=true;document.addEventListener('click',function(ev){
   var b=ev.target.closest('[data-oa-save]');if(!b)return;
   var kind=b.dataset.oaSave,id=b.dataset.saveKey;if(!['record','collection','source'].includes(kind)||!id)return;
   var on=toggle(kind,id);if(on===null){b.textContent='Unable to save on this device';return;}
   document.querySelectorAll('[data-oa-save]').forEach(function(a){if(a.dataset.oaSave===kind&&a.dataset.saveKey===id){a.setAttribute('aria-pressed',String(on));a.textContent=on?tr('Saved ✓','Guardado ✓'):tr('Save to workspace','Guardar');}});
   document.dispatchEvent(new CustomEvent('oa-workspace-change',{detail:{kind:kind,id:id,on:on}}));
  });}
  document.querySelectorAll('.site-header .nav-more>div,.oa-nav-more>div').forEach(function(m){
   [['workspace.html',tr('Research workspace','Espacio de investigación')],['glossary.html',tr('Historical glossary','Glosario histórico')]].forEach(function(item){if(!Array.from(m.querySelectorAll('a')).some(function(a){return a.getAttribute('href')===item[0];})){var a=document.createElement('a');a.href=item[0];a.textContent=item[1];m.prepend(a);}});
  });
 }
 globalThis.OAResearch={esc:esc,read:read,write:write,ids:ids,saved:saved,toggle:toggle,notes:notes,setNote:setNote,sourceId:sourceId,sourceURL:sourceURL,recordURL:recordURL,safeURL:safeURL,precision:precision,describeRecord:describeRecord,startYear:startYear,endYear:endYear,periods:periods,inPeriod:inPeriod,sourceItem:sourceItem,recordItem:recordItem,cite:cite,download:download,copy:copy,saveButton:saveButton,lang:lang,tr:tr,keys:keys,bind:bind};
 if(typeof document!=='undefined'){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind,{once:true});else bind();}
})();
