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
 function recordURL(id){return 'events/'+encodeURIComponent(id)+'.html';}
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
  'war':'Examines the course of a war, its human cost and the abuses recorded within it',
  'concealment':'Examines what was hidden or misstated, and how it came to light',
  'industrial-disaster':'Examines a disaster, its causes and its lasting harm to health',
  'criminal-case':'Examines a crime, the investigation and what the courts decided',
  'claim':'Examines an allegation and what the available evidence supports',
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
  'brown-v-board-and-little-rock':'The legal struggle against racial segregation in American public education.',
  "bill-of-rights":"The first ten amendments to the U.S. Constitution and their protections of individual liberties.",
  "reconstruction-amendments":"The constitutional amendments addressing slavery, citizenship, equal protection and voting rights after the Civil War.",
  "nineteenth-amendment":"The constitutional amendment prohibiting denial of the vote on the basis of sex.",
  "fair-housing-act-1968":"Federal legislation prohibiting discrimination in housing.",
  "freedom-of-information-act":"The federal law establishing a public right to request government records, subject to exemptions.",
  "americans-with-disabilities-act":"Federal civil rights protections against discrimination on the basis of disability.",
  "homestead-act":"Federal land settlement policy and its consequences for opportunity and Indigenous dispossession.",
  "morrill-land-grant-act":"Federal support for land-grant colleges and public higher education.",
  "pure-food-and-drug-act":"Early federal protections against adulterated and misbranded food and drugs.",
  "social-security-act":"The establishment of federal social insurance and assistance programs in the United States.",
  "gi-bill":"Federal education, housing and other benefits for returning veterans, with unequal access in practice.",
  "medicare-and-medicaid":"The creation of major U.S. public health insurance programs.",
  "marshall-plan":"American economic assistance for European reconstruction after the Second World War.",
  "berlin-airlift":"The provision of essential supplies to West Berlin during the Soviet blockade.",
  "food-for-peace":"U.S. food assistance programs and their humanitarian and policy implications.",
  "peace-corps":"The establishment of a U.S. international volunteer service program.",
  "smallpox-eradication":"International public health cooperation that eliminated naturally occurring smallpox.",
  "pepfar":"A U.S. initiative supporting global HIV prevention, treatment and care.",
  "yellowstone-national-park":"The creation of Yellowstone National Park and the history of conservation.",
  "clean-air-act":"U.S. legislation regulating air pollution to protect public health and the environment.",
  "clean-water-act":"U.S. legislation addressing pollution and the quality of waterways.",
  "endangered-species-act":"Federal protection for species at risk of extinction and their habitats.",
  "montreal-protocol":"An international agreement to phase out substances that damage the ozone layer.",
  "civil-liberties-act-1988":"U.S. recognition of and reparations for wartime Japanese American incarceration.",
  "tuskegee-settlement-and-apology":"Legal redress and official acknowledgment of unethical medical research.",
  "radiation-exposure-compensation-act":"Federal compensation provisions for certain people harmed by radiation exposure.",
  "nagpra":"U.S. legislation governing the protection and repatriation of Native American cultural items and remains.",
  "hawaii-apology-resolution":"Congressional recognition of the United States' role in the overthrow of the Hawaiian Kingdom.",
  "northwest-ordinance":"The framework for government and statehood in the Northwest Territory.",
  "slave-trade-ban-1807":"Federal prohibition of the importation of enslaved people into the United States.",
  "emancipation-proclamation":"Lincoln's wartime proclamation declaring freedom for enslaved people in areas in rebellion.",
  "freedmens-bureau":"A federal agency assisting formerly enslaved people and refugees during Reconstruction.",
  "pendleton-act":"Civil service reform establishing merit-based federal appointments.",
  "seventeenth-amendment":"The constitutional amendment providing for direct election of U.S. senators.",
  "indian-citizenship-act":"Federal legislation extending U.S. citizenship to Indigenous people not already citizens.",
  "fdic-deposit-insurance":"The introduction of federal bank deposit insurance to protect depositors.",
  "executive-order-8802":"A federal order addressing discrimination in defense-related employment.",
  "liberation-of-nazi-camps":"The liberation of people imprisoned in Nazi concentration camps and the record that emerged.",
  "united-nations-charter":"The founding treaty of the United Nations and its framework for international cooperation.",
  "executive-order-9981":"A federal order establishing equality of treatment and opportunity in the U.S. armed forces.",
  "limited-test-ban-treaty":"An international agreement restricting nuclear test explosions in specified environments.",
  "twenty-fourth-amendment":"The constitutional amendment prohibiting poll taxes in federal elections.",
  "head-start":"A U.S. early childhood education and family support program.",
  "loving-v-virginia":"The Supreme Court decision invalidating state bans on interracial marriage.",
  "twenty-sixth-amendment":"The constitutional amendment protecting voting rights for citizens aged eighteen and older.",
  "title-ix":"Federal protections against sex discrimination in federally funded education.",
  "lead-gasoline-phaseout":"The removal of lead from motor fuel and its public health significance.",
  "nunn-lugar-threat-reduction":"International cooperation to reduce risks from former Soviet weapons stockpiles.",
  "gps-opened-to-civilians":"The expansion of civilian access to satellite navigation technology.",
  "chemical-weapons-destroyed":"International disarmament efforts and the destruction of declared chemical weapons stockpiles.",
  "medea-corona-declassification":"The release of previously classified satellite imagery for research and public use.",
  "thalidomide-kelsey":"The role of regulatory scrutiny in protecting patients from unsafe medication.",
  "human-genome-project":"An international scientific effort to map and sequence the human genome.",
  "apollo-11":"The first crewed lunar landing and its scientific and historical significance.",
  "hubble-space-telescope":"The space observatory and its contributions to astronomical research.",
  "landsat":"Satellite observation of Earth's land surfaces for environmental research and public use.",
  "arpanet":"Early computer networking research that helped lay foundations for the internet.",
  "hurricane-warning-system":"The development of weather forecasting and public warning systems.",
  "mississippi-burning-investigation":"The investigation and pursuit of accountability in a civil rights case.",
  "osi-nazi-prosecutions":"U.S. efforts to identify and pursue legal action against Nazi-era persecutors.",
  "polio-vaccine-1955":"The introduction of an effective polio vaccine and its public health significance.",
  "coast-guard-katrina-rescues":"Humanitarian rescue efforts following Hurricane Katrina.",
  "church-committee-and-fisa":"Congressional investigation of intelligence abuses and subsequent oversight reform.",
  "senate-torture-report-2014":"The public examination of a Senate investigation into CIA detention and interrogation practices.",
  "new-york-times-v-united-states":"The Supreme Court case concerning publication of the Pentagon Papers and press freedom.",
  "media-pennsylvania-fbi-burglary":"The disclosure of records exposing FBI surveillance of political groups.",
  "tokyo-war-crimes-tribunal":"Postwar proceedings addressing accountability for crimes by Japanese wartime leaders.",
  "icty":"The international tribunal established to adjudicate serious crimes in the former Yugoslavia.",
  "ictr":"The international tribunal established to adjudicate genocide and related crimes in Rwanda.",
  "south-africa-trc":"South Africa's truth-seeking process addressing abuses under apartheid.",
  "conadep-and-trial-of-the-juntas":"Argentina's investigation of dictatorship-era abuses and subsequent trials.",
  "brazil-truth-commission":"Brazil's official investigation into past human rights violations.",
  "guatemala-truth-commission":"Guatemala's historical clarification process examining human rights violations during its internal conflict.",
  "tulsa-race-massacre-commission":"The commission examining Tulsa's history of racial violence and its legacy.",
  "emmett-till-cold-case-act":"Federal provisions for investigating unresolved civil rights-era cases.",
  "inspector-general-and-whistleblower-acts":"Federal oversight and protections for reporting government wrongdoing.",
  "indian-claims-commission-and-cobell":"Legal processes addressing Indigenous claims against the United States.",
  "australia-national-apology-2008":"Australia's official apology to the Stolen Generations.",
  "navajo-long-walk":"The forced displacement of Navajo people and its enduring consequences.",
  "atlantic-slave-trade-ouidah":"Ouidah's role in the Atlantic slave trade and the history of enslavement.",
  "mkultra":"A secret CIA research program and the evidence of abuses of consent.",
  "cointelpro":"FBI operations directed at political groups and movements, and subsequent scrutiny.",
  "tuskegee-syphilis-study":"Unethical medical research that withheld appropriate care from participants.",
  "guatemala-syphilis-experiments":"Unethical U.S.-supported medical research in Guatemala and its accountability record.",
  "us-human-radiation-experiments":"Human radiation research, questions of informed consent and subsequent investigations.",
  "operation-paperclip":"The postwar recruitment of German specialists and the ethical questions surrounding it.",
  "iran-contra-affair":"The controversy over secret U.S. foreign policy activities and congressional oversight.",
  "watergate-cover-up":"The political scandal and investigations that tested U.S. executive accountability.",
  "big-tobacco-concealment":"The documentary record of tobacco industry knowledge, public health and corporate responsibility.",
  "taliban-gender-persecution":"Restrictions on women and girls and the evidence concerning gender-based persecution.",
  "comfort-women-system":"The exploitation of women and girls through military sexual slavery under Imperial Japan.",
  "gulag":"The Soviet forced-labor camp system and its human consequences.",
  "soviet-deportation-of-peoples":"Forced displacement of national and ethnic communities under Soviet rule.",
  "federal-indian-boarding-schools":"The boarding school system and its effects on Indigenous families, languages and cultures.",
  "jim-crow-segregation":"The system of racial segregation and discrimination in the United States.",
  "convict-leasing":"The exploitation of incarcerated people through compulsory labor arrangements.",
  "chinese-exclusion-act":"U.S. immigration restrictions targeting Chinese laborers.",
  "mexican-repatriation-1930s":"The removal and displacement of people of Mexican origin during the Great Depression.",
  "eugenic-forced-sterilization":"Coercive sterilization policies associated with eugenics and their legacy.",
  "nevada-test-site-downwinders":"Radiation exposure and the experiences of communities affected by nuclear testing.",
  "marshall-islands-nuclear-testing":"The effects of nuclear testing on Marshallese communities and their environment.",
  "family-separation-2018":"U.S. immigration enforcement policy that separated families and its consequences.",
  "ms-st-louis-refugees":"The experiences of Jewish refugees denied safe refuge before the Second World War.",
  "brazil-dictatorship-repression":"Political repression under Brazil's military dictatorship and later truth-seeking.",
  "stolen-generations":"The forced removal of Aboriginal and Torres Strait Islander children from their families.",
  "white-australia-policy":"Australia's historical system of racially restrictive immigration policies.",
  "maralinga-nuclear-tests":"British nuclear tests in Australia and their effects on affected communities.",
  "pentagon-papers":"The disclosure of a classified study of U.S. involvement in Vietnam.",
  "chartist-movement":"A British working-class movement for political representation and electoral reform.",
  "seneca-falls-convention":"An early U.S. women's rights convention and its demands for equality.",
  "salt-march":"Nonviolent resistance to British colonial authority in India.",
  "montgomery-bus-boycott":"A campaign against racial segregation in public transportation.",
  "march-on-washington-and-selma":"Civil rights mobilization for equality, voting rights and legal reform.",
  "stonewall-uprising":"A turning point in resistance to discrimination against LGBTQ people.",
  "section-504-sit-in":"Disability rights activism advocating enforcement of federal anti-discrimination protections.",
  "solidarity-poland":"A labor movement that contributed to political change in Poland.",
  "capitol-crawl":"Disability rights advocacy for accessible public life and anti-discrimination legislation.",
  "metoo-movement":"A movement raising public awareness of sexual harassment and abuse.",
  "canada-residential-schools":"The residential school system and its devastating consequences for Indigenous communities.",
  "magdalene-laundries":"Institutions of coerced labor and confinement in Ireland and subsequent accountability efforts.",
  "minamata-disease":"Industrial mercury contamination, its health consequences and the pursuit of redress.",
  "flint-water-crisis":"A drinking water contamination crisis and questions of public accountability.",
  "volkswagen-dieselgate":"Corporate deception involving vehicle emissions testing and resulting accountability.",
  "dupont-pfoa":"Industrial chemical exposure, public health concerns and corporate accountability."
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
 // One or two sentences from the record itself, so a card or a row says what happened and no two read the same.
 var summaries={};
 function summaryLine(e){
  if(summaries[e.id])return summaries[e.id];
  var claim=(e.theory||{}).claim,text=String(claim||(e.sections||{}).what_happened||'').replace(/\s*\[s?\d+(?:\s*,\s*s?\d+)*\]/g,'').replace(/[*_]{1,2}/g,'').replace(/\s+/g,' ').trim();
  if(!text)return summaries[e.id]=describeRecord(e);
  var max=claim?150:175,out='',parts=[],from=0,end=/[.!?]["”’']?\s+(?=[A-Z0-9"“‘])/g,m;
  while((m=end.exec(text)))if(!/(?:^|[\s(."“])(?:[A-Z]|Dr|Mr|Mrs|Ms|St|No|Gen|Lt|Col|Sgt|Capt|Maj|Gov|Sen|Rep|Jr|Sr|vs|c|ca|Inc|Co|Corp|Jan|Feb|Mar|Apr|Aug|Sept|Oct|Nov|Dec)\.$/.test(text.slice(0,m.index+1))){parts.push(text.slice(from,m.index+m[0].length).trim());from=m.index+m[0].length;}
  parts.push(text.slice(from));
  parts.some(function(p){if(out&&(out+' '+p).length>max)return true;out+=(out?' ':'')+p;return out.length>max*.6;});
  if(out.length>max)out=out.slice(0,max).replace(/[\s,;:(–-]+\S*$/,'')+'…';
  if(claim)out=tr('The claim: ','La afirmación: ')+out;
  return summaries[e.id]=out;
 }
 function hasSpecificDescription(e){return Object.prototype.hasOwnProperty.call(specificDescriptions,e.id)&&!['unproven','disproven','contested'].includes(e.evidence_strength);}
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
 }
 // How a secret came out. Each tag on a record carries a sentence from that record (came_out in data/events.json, checked by build_pages.py).
 var cameOut=[
  ['declassified',tr('Declassified','Desclasificado'),tr('A government opened its own files','Un gobierno abrió sus propios archivos')],
  ['leaked',tr('Leaked','Filtrado'),tr('Someone gave out papers that were meant to stay hidden','Alguien entregó documentos que debían seguir ocultos')],
  ['press',tr('Exposed by reporters','Revelado por periodistas'),tr('News reporting made it public','El periodismo lo hizo público')],
  ['inquiry',tr('Official inquiry','Investigación oficial'),tr('Congress, a commission, a regulator or prosecutors laid it out','El Congreso, una comisión, un regulador o la fiscalía lo expusieron')],
  ['court',tr('Proven in court','Probado en los tribunales'),tr('A conviction, a guilty plea or a court finding','Una condena, una admisión de culpabilidad o un fallo')]
 ];
 function outTags(e,root){return (e.came_out||[]).map(function(t){var x=cameOut.filter(function(k){return k[0]===t.how;})[0];return x?'<a class="oa-out is-'+x[0]+'" href="'+(root||'')+'index.html?category=covert&amp;out='+x[0]+'" title="'+esc(x[2]+'. '+tr('From the record','Del registro')+': “'+t.quote+'”')+'">'+esc(x[1])+'</a>':'';}).join('');}
 // The five ratings, in one sentence each.
 var ratings={established:[tr('Established','Establecido'),tr('Supported by strong and converging evidence.','Respaldado por pruebas sólidas y coincidentes.')],'well-documented':[tr('Well documented','Bien documentado'),tr('Credible documentation supports the finding.','Documentación creíble respalda la conclusión.')],contested:[tr('Contested','En disputa'),tr('Significant disagreement remains about the interpretation or facts.','Persiste un desacuerdo importante sobre la interpretación o los hechos.')],unproven:[tr('Unproven','Sin pruebas'),tr('Insufficient evidence to establish the claim.','No hay pruebas suficientes para establecer la afirmación.')],disproven:[tr('Disproven','Refutado'),tr('Reliable evidence contradicts the claim.','Pruebas fiables contradicen la afirmación.')]};
 // The sources a statement stands on, each opening in the source viewer. A statement without a marked source says so.
 function citeList(list,record,silent){
  if(!list||!list.length)return silent?'':'<p class="theia-cites">'+tr('The record does not mark which source this rests on.','El registro no indica en qué fuente se apoya esto.')+' <a href="'+recordURL(record)+'#check-for-yourself">'+tr('See all its sources','Ver todas sus fuentes')+'</a></p>';
  return '<p class="theia-cites">'+(list.length>1?tr('Sources','Fuentes'):tr('Source','Fuente'))+': '+list.map(function(c){return '<a href="'+esc(sourceURL(c.record,c.id))+'">'+esc(c.title)+'</a>'+(c.publisher?', '+esc(c.publisher):'')+(c.tier===1?' ('+tr('primary','primaria')+')':'');}).join('; ')+'</p>';
 }
 function fromRecord(x){return '<p class="theia-fact-from">'+tr('From the record','Del registro')+' <a href="'+recordURL(x.id)+'">'+esc(x.title)+'</a>'+(x.status==='published'?'':'. <span class="is-review">'+tr('This record is still under review.','Este registro aún está en revisión.')+'</span>')+(x.strength==='contested'?'. <span class="is-review">'+tr('Its evidence is contested.','Su evidencia está en disputa.')+'</span>':x.strength==='unproven'||x.strength==='disproven'?'. <span class="is-review">'+tr('This record is about a claim rated','Este registro trata de una afirmación calificada como')+': '+ratings[x.strength][0]+'.</span>':'')+'</p>';}
 // An exact search in words: “my lai” and calley, without war.
 function treeWords(n,inner){
  var names={title:tr('title','título'),place:tr('place','lugar'),source:tr('source','fuente'),who:tr('responsible','responsable'),types:tr('kind','tipo'),status:tr('status','estado'),evidence:tr('evidence','evidencia')};
  if(!n)return '';if(n.not)return tr('without','sin')+' '+treeWords(n.not,true);if(n.phrase)return '“'+n.phrase+'”';if(n.field)return names[n.field]+': '+n.text;if(n.run!=null)return n.run;
  var many=n.and||n.or,s=many.map(function(x){return treeWords(x,true);}).join(n.and?tr(' and ',' y '):tr(' or ',' o '));return inner?'('+s+')':s;
 }
 // How Theia read a search, and its answer to a plain question, in words. Used by the Evidence Vault and the Research Workspace.
 function answer(a){
 var lines=[],x=a&&a.fact,html='';
 if(a){
  if(a.corrected)lines.push(tr('Showing results for','Resultados para')+' <b>'+esc(a.corrected)+'</b>.');
  if(a.ids.length&&a.missing.length)lines.push(tr('Nothing here matched','Nada coincidió aquí con')+' <b>'+a.missing.map(esc).join(', ')+'</b>. '+tr('These records match the rest of your search.','Estos registros coinciden con el resto de su búsqueda.'));
  if(a.logic)lines.push(tr('Exact search for','Búsqueda exacta de')+' <b>'+esc(treeWords(a.logic.tree))+'</b>.');
  if(a.also&&a.also.length&&a.ids.length)lines.push(tr('Also searched as','También se buscó como')+' <b>'+a.also.slice(0,6).map(esc).join(', ')+'</b>.');
  if(a.reading.length&&a.ids.length)lines.push(tr('Read as','Leído como')+' <b>'+a.reading.map(esc).join(' · ')+'</b>.');
  if(a.order)lines.push({deadliest:tr('The highest recorded death tolls come first. Records without a count are left out.','Primero las cifras de muertes más altas. Se omiten los registros sin cifra.'),newest:tr('Newest first.','Primero los más recientes.'),oldest:tr('Oldest first.','Primero los más antiguos.')}[a.order]);
 }
 if(x&&x.kind==='rating'){
  html='<div class="theia-fact"><p class="theia-fact-q">'+tr('How this archive rates the evidence','Cómo califica la evidencia este archivo')+'</p><p class="theia-fact-a is-killed">'+ratings[x.strength][0]+'</p><p class="theia-fact-note">'+ratings[x.strength][1]+(x.claim?' '+tr('The claim','La afirmación')+': '+esc(x.claim):'')+' '+tr('This rates the record as a whole. Read it for what is and is not supported.','Esta calificación es del registro completo. Léalo para ver qué está respaldado y qué no.')+'</p><p class="theia-fact-from">'+tr('From the record','Del registro')+' <a href="'+recordURL(x.id)+'">'+esc(x.title)+'</a></p></div>';
 }else if(x&&x.kind==='exposed'){
  html='<div class="theia-fact"><p class="theia-fact-q">'+tr('Who brought it to light','Quién lo sacó a la luz')+'</p>'+x.told.map(function(b){return '<p class="theia-fact-a is-what"><b>'+esc(b.name)+'</b>'+(b.role?', '+esc(b.role):'')+'. '+esc(b.text)+'</p>'+citeList(b.cites,x.id);}).join('')+fromRecord(x)+'</div>';
 }else if(x){
  var n=function(v){return Number(v).toLocaleString(tr('en-US','es'));},asked={killed:tr('People killed','Personas muertas'),when:tr('When','Cuándo'),where:tr('Where','Dónde'),who:tr('Who the record holds responsible','A quién responsabiliza el registro'),what:tr('What happened','Qué ocurrió')}[x.kind];
  html='<div class="theia-fact"><p class="theia-fact-q">'+asked+'</p><p class="theia-fact-a is-'+x.kind+'">'+(x.kind==='killed'?n(x.low)+(x.high&&x.high!==x.low?tr(' to ',' a ')+n(x.high):'')+(x.covers?' ('+esc(x.covers)+')':''):esc(x.text))+'</p>'+(x.note?'<p class="theia-fact-note">'+esc(x.note)+'</p>':'')+(x.cites?citeList(x.cites,x.id,x.kind!=='killed'&&x.kind!=='what'):'')+fromRecord(x)+'</div>';
 }
 var asked=a&&a.question;
 if(asked&&asked.quotes.length)html='<div class="theia-fact"><p class="theia-fact-q">'+tr('What the records say','Lo que dicen los registros')+'</p>'+asked.quotes.map(function(q){return '<blockquote class="theia-quote"><p>'+q.parts.map(function(w){return w.hit?'<mark>'+esc(w.text)+'</mark>':esc(w.text);}).join('')+'</p>'+citeList(q.cites,q.record.id)+fromRecord(q.record)+'</blockquote>';}).join('')+'<p class="theia-fact-note">'+tr('These sentences are quoted from the records that hold the words of your question. Theia adds nothing of her own.','Estas frases se citan de los registros que contienen las palabras de su pregunta. Theia no añade nada propio.')+'</p></div>';
 if(asked&&asked.short==='near')html='<div class="theia-fact"><p class="theia-fact-q">'+tr('No single sentence in the archive answers this. The nearest record begins:','Ninguna frase del archivo responde a esto por sí sola. El registro más cercano empieza así:')+'</p>'+asked.near.told.map(function(t){return '<blockquote class="theia-quote"><p>'+esc(t.text)+'</p>'+citeList(t.cites,asked.near.record.id)+'</blockquote>';}).join('')+fromRecord(asked.near.record)+'<p class="theia-fact-note">'+tr('Read the whole record before drawing a conclusion. Theia will not guess at causes the record does not state.','Lea el registro completo antes de sacar una conclusión. Theia no adivina causas que el registro no declara.')+'</p></div>';
 else if(asked&&asked.short&&a.ids.length)html='<div class="theia-fact is-short"><p class="theia-fact-q">'+tr('The archive does not have enough evidence to answer this','El archivo no tiene evidencia suficiente para responder')+'</p><p class="theia-fact-note">'+(asked.short==='count'?tr('The record','El registro')+' <a href="'+recordURL(asked.about.id)+'">'+esc(asked.about.title)+'</a> '+tr('gives no number of deaths.','no da una cifra de muertes.'):tr('No sentence in its records holds everything you asked. The records below come closest, and Theia will not guess.','Ninguna frase de sus registros contiene todo lo que preguntó. Los registros de abajo son los más cercanos, y Theia no adivina.'))+'</p></div>';
  return {fact:html,lines:lines};
 }
 function passage(p){return p?'<p class="record-summary record-passage">'+(p.cut?'… ':'')+p.parts.map(function(x){return x.hit?'<mark>'+esc(x.text)+'</mark>':esc(x.text);}).join('').trim()+(p.more?' …':'')+'</p>':'';}
 // Why a record is in the results, in a few words.
 function why(list){
  var say={title:tr('its title','su título'),text:tr('its text','su texto'),more:tr('its timeline, quotes or disputes','su cronología, citas o disputas')},named={place:tr('Place','Lugar'),who:tr('Responsible','Responsable'),kind:tr('Kind','Tipo'),date:tr('Date','Fecha'),source:tr('Named in a source','Nombrado en una fuente')};
  var found=(list||[]).filter(function(x){return say[x.in];}).map(function(x){return say[x.in];}),out=found.length?[tr('Found in ','Encontrado en ')+found.join(tr(' and ',' y '))]:[];
  (list||[]).forEach(function(x){if(named[x.in]&&x.text)out.push(named[x.in]+': '+(x.text.length>90?x.text.slice(0,88).trim()+' …':x.text));});
  return out.length?'<p class="record-why">'+out.map(esc).join(' · ')+'</p>':'';
 }
 globalThis.OAResearch={why:why,ratings:ratings,treeWords:treeWords,answer:answer,passage:passage,cameOut:cameOut,outTags:outTags,esc:esc,read:read,write:write,ids:ids,saved:saved,toggle:toggle,notes:notes,setNote:setNote,sourceId:sourceId,sourceURL:sourceURL,recordURL:recordURL,safeURL:safeURL,precision:precision,describeRecord:describeRecord,summaryLine:summaryLine,hasSpecificDescription:hasSpecificDescription,startYear:startYear,endYear:endYear,periods:periods,inPeriod:inPeriod,sourceItem:sourceItem,recordItem:recordItem,cite:cite,download:download,copy:copy,saveButton:saveButton,lang:lang,tr:tr,keys:keys,bind:bind};
 if(typeof document!=='undefined'){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind,{once:true});else bind();}
})();
