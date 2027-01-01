/* Data-driven research library: no tracking, no new historical claims. */
(function(){
'use strict';
var $=function(id){return document.getElementById(id);};
var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
var page=document.currentScript.dataset.page, evs=[], murders={cases:[]}, people=[], collections=[], queue=[], portraits={},guides={},media={},stats=null;
var labels={established:'Established','well-documented':'Well documented',contested:'Contested',unproven:'Unproven claim',disproven:'Disproven claim'};
var types={'genocide':'Genocide','massacre':'Massacre','war':'War or military campaign','concealment':'Cover-up or deception','industrial-disaster':'Industrial or health disaster','criminal-case':'Criminal case','claim':'Claim or allegation under examination','war-crime':'War crime','torture-detention':'Torture and detention abuse','forced-removal':'Forced removal and internment','enslavement-forced-labor':'Enslavement and forced labor','repression':'Repression','famine':'Famine','covert-intervention':'Covert intervention','protest-resistance':'Protest and resistance','covert-program':'Covert program','human-experimentation':'Human experimentation','conquest-occupation':'Conquest and occupation','rights-law':'Rights and laws','welfare-opportunity':'Welfare and opportunity','humanitarian-aid':'Humanitarian aid','environment-health':'Environment and health','redress-apology':'Redress and apology','justice-accountability':'Justice and accountability','science-security':'Science and security'};
var normalize=function(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();};
var theory=function(e){return ['unproven','disproven'].includes(e.evidence_strength);};
var good=function(e){return ['positive','good'].includes(e.kind);};
var covert=function(e){return !theory(e)&&!good(e)&&([e.type.primary].concat(e.type.secondary||[]).some(function(t){return ['covert-program','covert-intervention','human-experimentation','concealment','criminal-case'].includes(t);})||e.corporate||!!e.theory);};
var country=function(e){return String(e.location&&e.location.country||'').split(';').map(function(s){return s.trim();}).filter(Boolean);};
var year=function(e){var m=String(e.date&&e.date.start||'').match(/^-?\d+/);return m?Number(m[0]):null;};
var status=function(e){return e.status==='published'?'Published':'Under review';};
var eventURL=function(e){return 'events/'+encodeURIComponent(e.id)+'.html';};
var mapURL=function(e){return 'atlas.html#event='+encodeURIComponent(e.id);};
function get(path,required){return fetch(path).then(function(r){if(!r.ok)throw new Error(path);return r.json();}).catch(function(e){if(required)throw e;return null;});}
function asArray(x,k){return Array.isArray(x)?x:(x&&x[k])||[];}
function collectionHas(e,c){
 if(!c)return true;if(c.id==='claims')return theory(e);if(theory(e)||(c.except||[]).includes(e.id))return false;if((c.records||[]).includes(e.id))return true;
 var ty=[e.type.primary].concat(e.type.secondary||[]),key=normalize(e.id+' '+e.title);
 return (c.types||[]).some(function(t){return ty.includes(t);})||(c.keywords||[]).some(function(k){return key.includes(normalize(k));});
}
// Two collections gather records by what the records already say; the same record stays in History (docs/vault.md).
// A killing known to have taken fewer than ten lives is not called a mass killing.
function typed(e,ids){return !theory(e)&&!good(e)&&[e.type.primary].concat(e.type.secondary||[]).some(function(t){return ids.includes(t);});}
function massKilling(e){var k=(e.scale||{}).killed;return typed(e,['genocide','massacre'])&&!(k&&k.high!=null&&k.high<10);}
function enslaved(e){return typed(e,['enslavement-forced-labor'])||!theory(e)&&!good(e)&&((e.classification||{}).misconduct||[]).some(function(m){return m.kind==='slavery';});}
function categoryHas(e,c){if(!c)return true;if(c==='claims')return theory(e);if(c==='covert')return covert(e);if(c==='good')return good(e);if(c==='killers')return !!e.murder;if(c==='genocide')return massKilling(e);if(c==='slavery')return enslaved(e);if(c==='now')return !!(e.current&&e.current.status);return !theory(e)&&!good(e);}
function option(select,value,label){var o=document.createElement('option');o.value=value;o.textContent=label||value;select.appendChild(o);}
function periodHas(e,p){if(!p)return true;var y=year(e),ranges={ancient:[-99999,1499],early:[1500,1799],1800:[1800,1899],1900:[1900,1945],cold:[1946,1991],modern:[1992,99999]};return y!==null&&ranges[p]&&y>=ranges[p][0]&&y<=ranges[p][1];}
var tags={justice:{},topic:{}};
var saved=new Set(), currentPage=1, layout='grid';
var categoryName=function(e){return theory(e)?'Claim check':good(e)?'Acts of Humanity':(window.OAClasses&&OAClasses.subject(e))||types[e.type.primary]||e.type.primary;};
function countSources(e){var src=e.sources||[];return {total:src.length,primary:src.filter(function(s){return s.tier===1;}).length,archived:src.filter(function(s){return !!s.archived_url;}).length};}
function searchText(e){
 var sections=e.sections||{},flatten=function(x){return typeof x==='string'?x:Array.isArray(x)?x.map(flatten).join(' '):x&&typeof x==='object'?Object.values(x).map(flatten).join(' '):'';};
 return normalize([e.title,e.id,(e.location||{}).name,country(e).join(' '),(e.responsible||[]).map(function(r){return r.party;}).join(' '),types[e.type.primary],window.OAClasses?[OAClasses.subject(e)].concat(OAClasses.conductList(e)):'',flatten(sections),(e.sources||[]).map(function(x){return [x.publisher,x.title].join(' ');}).join(' ')].join(' '));
}
// With no search, published history comes first, then acts of humanity, then claim checks.
function relevance(e,q){if(!q)return (e.status==='published'?4:0)-(theory(e)?3:good(e)?1:0);var t=normalize(e.title),w=q.split(/\s+/);return (t===q?100:0)+(t.includes(q)?30:0)+w.filter(function(x){return t.includes(x);}).length*8+(e.status==='published'?2:0);}
function picture(p,full){var m=portraits[p.id];if(!m)return '<div class="person-portrait portrait-missing" aria-label="Portrait not yet cleared"><span>Portrait pending</span></div>';
 return '<figure class="person-portrait"><img src="'+esc(m.src)+'" alt="'+esc(m.alt)+'" loading="lazy" referrerpolicy="no-referrer" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span hidden class="portrait-missing">Image unavailable</span><figcaption><a href="'+esc(m.link)+'" target="_blank" rel="noopener">'+esc(m.credit)+'</a> · '+(m.license_url?'<a href="'+esc(m.license_url)+'" target="_blank" rel="noopener">'+esc(m.license)+'</a>':esc(m.license))+'</figcaption></figure>';}
function sectionLabel(id){return {'history':'History','genocide':'Genocide and Mass Killing','slavery':'Slavery and Forced Labor','covert':'Secrets Exposed','claims':'Claims Observatory','good':'Acts of Humanity','now':'Now','killers':'Stolen Lives'}[id]||'All records';}

try{saved=new Set(JSON.parse(localStorage.getItem('oa-saved-records')||'[]'));}catch(e){}
function recordImage(e){
 var entries=media[e.id]||[],m=entries.find(function(x){return x&&/^(https:\/\/|assets\/)/i.test(x.src||'')&&/^https:\/\//i.test(x.link||'')&&x.credit&&x.alt;});
 var tr=window.OAResearch?window.OAResearch.tr:function(en){return en;};
 var fallback='<div class="record-image-fallback"><span aria-hidden="true">▤</span><span>'+esc(tr('No archival image catalogued','Sin imagen de archivo catalogada'))+'</span></div>';
 if(!m)return '<div class="record-media record-media-missing">'+fallback+'</div>';
 return '<figure class="record-media"><a class="record-image-link" href="'+eventURL(e)+'" aria-label="'+esc(tr('Read record: ','Leer registro: ')+e.title)+'"><img src="'+esc(m.src.replace(/^(assets\/photos\/.+)\.webp$/, '$1-small.webp'))+'" alt="'+esc(m.alt)+'" loading="lazy" decoding="async" referrerpolicy="no-referrer">'+fallback+'</a><figcaption><span title="'+esc(m.caption||m.alt)+'">'+esc(m.caption||m.alt)+'</span><a href="'+esc(m.link)+'" target="_blank" rel="noopener noreferrer">'+esc(m.credit)+'</a></figcaption></figure>';
}
function bindRecordImages(root){
 root.querySelectorAll('.record-image-link img').forEach(function(img){
  function failed(){img.hidden=true;img.nextElementSibling.classList.add('image-unavailable');img.nextElementSibling.lastElementChild.textContent=window.OAResearch?OAResearch.tr('Archival image unavailable','Imagen de archivo no disponible'):'Archival image unavailable';}
  img.addEventListener('error',failed,{once:true});if(img.complete&&!img.naturalWidth)failed();
 });
}
// A serial murder case, shaped like a record so the Vault's filters can read it. Cases are listed on their own and never counted as records.
function murderRecord(c){return {id:'case-'+c.id,murder:c,title:c.name,type:{primary:'criminal-case'},date:{start:String(c.start),display:c.years},location:{name:c.place,country:c.country},status:c.status,sources:c.sources};}
function murderCard(e){
 var c=e.murder,tr=window.OAResearch?OAResearch.tr:function(x){return x;},n=countSources(e),url='serial-killers/'+encodeURIComponent(c.id)+'.html',names=c.victims.map(function(v){return v.name;}),label=function(x){return esc(tr(x[0],x[1]));};
 return '<article class="record-card murder-card"><a class="record-media record-names" href="'+url+'" tabindex="-1" aria-hidden="true">'+(names.length?names.slice(0,8).map(esc).join(', ')+(names.length>8?' …':''):esc(c.named_note))+'</a><div class="record-header"><div class="record-kind">'+esc(tr('Serial murder','Asesinatos en serie'))+' · '+label(murders.kinds[c.kind])+'</div></div><div><h3><a href="'+url+'">'+esc(c.name)+'</a></h3><p class="record-summary" title="'+esc(c.summary)+'">'+esc(c.summary)+'</p><div class="record-date">'+esc(c.years)+' · '+esc(c.country)+'</div></div><div class="record-bottom"><span class="chip '+(c.status==='published'?'published':'review')+'">'+status(e)+'</span><span class="chip">'+label(murders.outcomes[c.outcome])+'</span><span class="small">'+n.total+' citations · '+n.primary+' primary</span></div><div class="record-actions"><a class="read-record" href="'+url+'">'+esc(tr('Read case','Leer el caso'))+' ↗</a></div></article>';
}
// The sentence of the record that holds the words searched for, with those words marked. A record found by its title keeps its description.
function passage(e,found){var R=window.OAResearch;return R&&R.passage&&found&&found.passage?R.passage(found.passage(e.id)):'';}
function card(e,found){
 if(e.murder)return murderCard(e);
 var c=countSources(e),kind=categoryName(e),current=e.current&&e.current.status;var description=window.OAResearch&&window.OAResearch.summaryLine?window.OAResearch.summaryLine(e):'Explore the historical context and supporting evidence.';
 return '<article class="record-card">'+recordImage(e)+'<div class="record-header"><div class="record-kind">'+esc(kind)+'</div><button class="save" data-save="'+esc(e.id)+'" aria-label="'+(saved.has(e.id)?'Remove saved record':'Save to research workspace')+'" title="Save or remove this record in your private research workspace on this device" aria-pressed="'+saved.has(e.id)+'">'+(saved.has(e.id)?'Saved ✓':'Save record')+'</button></div><div><h3><a href="'+eventURL(e)+'">'+esc(e.title)+'</a></h3>'+(passage(e,found)||'<p class="record-summary" title="'+esc(description)+'">'+esc(description)+'</p>')+(found&&found.why&&window.OAResearch.why?window.OAResearch.why(found.why(e.id)):'')+'<div class="record-date">'+esc((e.date||{}).display||'')+' · '+esc(country(e).join(', '))+'</div>'+(current?'<div class="current-meta">Recorded update: '+esc(e.current.as_of||'Date not recorded')+'</div>':'')+((e.came_out&&window.OAResearch)||tags.justice[e.id]?'<div class="oa-outs">'+(e.came_out&&window.OAResearch?OAResearch.outTags(e):'')+(tags.justice[e.id]?outcomes(e):'')+'</div>':'')+'</div><div class="record-bottom"><span class="chip '+(e.status==='published'?'published':'review')+'">'+status(e)+'</span><span class="chip '+(theory(e)?'claim':'')+'">'+esc(labels[e.evidence_strength]||'Not assessed')+'</span><span class="small">'+c.total+' citations · '+c.primary+' primary'+(c.archived?' · '+c.archived+' archived':'')+'</span></div><div class="record-actions"><a class="read-record" href="'+eventURL(e)+'">Read record ↗</a><a href="'+mapURL(e)+'">On globe</a><button class="citation-copy" data-citation="'+esc(e.id)+'" title="Copy formatted citation including the direct record link">Copy citation</button></div></article>';
}
function justice(tr){return [
 ['convicted',tr('Convicted','Condenados'),tr('A court or tribunal found someone guilty, or they pleaded guilty','Un tribunal declaró culpable a alguien, o se declaró culpable')],
 ['penalty',tr('Paid a penalty','Pagaron una multa'),tr('A company paid a fine or a settlement to a government','Una empresa pagó una multa o un acuerdo a un gobierno')],
 ['compensated',tr('Survivors were paid','Se pagó a las víctimas'),tr('Survivors, families or victims received money','Sobrevivientes, familias o víctimas recibieron dinero')],
 ['apology',tr('Official apology','Disculpa oficial'),tr('A government or its leaders apologized','Un gobierno o sus dirigentes se disculparon')],
 ['removed',tr('Lost their post','Perdieron el cargo'),tr('Someone was dismissed or resigned','Alguien fue destituido o renunció')],
 ['undone',tr('Overturned or cut short','Anulado o reducido'),tr('A conviction was thrown out, or a sentence was reduced','Se anuló una condena o se redujo una pena')],
 ['pardoned',tr('Pardoned','Indultados'),tr('A pardon or an amnesty law protected someone','Un indulto o una amnistía protegió a alguien')],
 ['nobody',tr('Nobody convicted','Nadie condenado'),tr('The record says no one was tried or held responsible','El registro dice que nadie fue juzgado')]];}
function outcomes(e){var tr=window.OAResearch?OAResearch.tr:function(x){return x;},all=justice(tr);return (tags.justice[e.id]||[]).map(function(t){var x=all.find(function(k){return k[0]===t.how;});return '<a class="oa-out is-'+x[0]+'" href="index.html?category=history&amp;justice='+x[0]+'" title="'+esc(x[2]+'. '+tr('From the record','Del registro')+': “'+t.quote+'”')+'">'+esc(x[1])+'</a>';}).join('');}
function cameBy(e,how){return (e.came_out||[]).some(function(t){return t.how===how;});}
// A set of records handed over by another part of the site, such as the Atlas: index.html?records=id,id&label=...&from=atlas.html...
// A long set does not fit in an address. It waits in this browser (records=stored), and "from" makes it again anywhere else.
var SET='oa-vault-set';
function handedSet(url){
 if(page!=='library'||!url.has('records'))return null;
 var asked=url.get('records'),label=url.get('label')||'',from=url.get('from')||'',ids=asked.split(',');
 if(asked==='stored'){var kept=null;try{kept=JSON.parse(localStorage.getItem(SET));}catch(e){}
  // A newer set in this browser must not answer for an older link.
  ids=kept&&Array.isArray(kept.ids)&&(!from||kept.from===from)?kept.ids:[];if(kept&&ids.length){label=label||String(kept.label||'');from=from||String(kept.from||'');}}
 var have=new Set(evs.map(function(e){return e.id;}));
 return {asked:asked,label:label,from:/^atlas\.html(?:[?#]|$)/.test(from)?from:'',ids:new Set(ids.filter(function(id){return have.has(id);}))};
}
function library(){
 var whole=evs.length,handed=handedSet(new URLSearchParams(location.search));
 if(handed&&handed.ids.size){evs=evs.filter(function(e){return handed.ids.has(e.id);});murders={cases:[],kinds:murders.kinds,outcomes:murders.outcomes,whys:murders.whys};}
 var filters=['collection','category','country','period','evidence','status','source','saved'];
 var R=window.OAResearch,tr=R?R.tr:function(en){return en;},top=document.querySelector('.library-top-tools');if(top){var work=document.createElement('a');work.className='btn';work.href='workspace.html';work.textContent=tr('Research workspace','Espacio de investigación');work.title=tr('Open your saved records, sources and research notes','Abrir registros, fuentes y notas guardados');top.appendChild(work);
 }
 if(R&&R.lang()==='es'){
  var translations={'All records':'Todos los registros','History':'Historia','Genocide and Mass Killing':'Genocidio y matanzas masivas','Slavery and Forced Labor':'Esclavitud y trabajo forzado','Secrets Exposed':'Secretos revelados','Claims Observatory':'Observatorio de afirmaciones','Acts of Humanity':'Actos de humanidad','Now':'Ahora','Stolen Lives':'Vidas robadas','Copy view link':'Copiar enlace','Filters':'Filtros','Refine results':'Refinar resultados','Theme':'Tema','Record category':'Categoría','Country':'País','Historical period':'Período histórico','Evidence strength':'Solidez de la evidencia','Editorial review':'Revisión editorial','Source availability':'Disponibilidad de fuentes','Saved records':'Registros guardados','All themes':'Todos los temas','All categories':'Todas las categorías','All countries':'Todos los países','All periods':'Todos los períodos','Grid':'Cuadrícula','Table':'Tabla','Previous':'Anterior','Next':'Siguiente','Search the archive':'Buscar en el archivo','Search':'Buscar','Sort':'Ordenar','Reset filters':'Restablecer filtros','View results':'Ver resultados','Published':'Publicado','Under review':'En revisión','Any status':'Cualquier estado','Relevance / published first':'Relevancia / publicados primero','Name A–Z':'Nombre A–Z','Oldest first':'Más antiguos','Newest first':'Más recientes','Recently checked':'Revisados recientemente','Recently recorded update':'Actualización reciente'};
  document.querySelectorAll('.library-top-tools button,#library-filter-label,#library-filter-done,.filter-panel h2,.filter-panel option,.filter-caption,.result-bar label,.result-bar option,.result-bar button,.pagination button,#mobile-filters,#filters-reset,.theia-identity span,.searchbar button').forEach(function(el){if(el.classList.contains('filter-caption')){Array.from(el.childNodes).filter(function(n){return n.nodeType===3;}).forEach(function(n){var t=n.textContent.trim();if(translations[t])n.textContent=translations[t];});}else if(el.id!=='mobile-filters'||!el.classList.contains('library-filter-trigger'))if(translations[el.textContent.trim()])el.textContent=translations[el.textContent.trim()];});
  $('library-query').placeholder='Pregunte a Theia o busque registros…';
  var title=document.querySelector('.hero h1');if(title&&page==='library')title.textContent='Bóveda de evidencias';
 }

 var defaults=page==='now'?'now':page==='progress'?'good':'';
 // The Vault opens on Now. That is a starting point, not a filter: a search, a theme or any other choice looks through every record (settle, below).
 var opening=false,every=false,ownSort=false;
 var wholeList=false,PHONE_FIRST=8;
 // Every main category can be narrowed by its own tags. Each tag of the first two rests on words quoted from the record.
 var facets=[
  {k:'out',cat:'covert',title:tr('How it came out','Cómo salió a la luz'),any:tr('Any way','Cualquiera'),opts:R?R.cameOut:[],has:cameBy},
  {k:'justice',cat:'history',title:tr('What happened to those responsible','Qué pasó con los responsables'),any:tr('Any outcome','Cualquier resultado'),opts:justice(tr),has:function(e,x){return (tags.justice[e.id]||[]).some(function(t){return t.how===x;});}},
  {k:'label',cat:'claims',title:tr('Has a part rated','Tiene una parte calificada como'),any:tr('Any rating','Cualquiera'),opts:[['disproven',tr('Disproven','Refutado'),tr('Evidence shows that part is false','La evidencia muestra que esa parte es falsa')],['unproven',tr('Unproven','Sin pruebas'),tr('No evidence shows that part is true','Ninguna prueba muestra que esa parte sea cierta')],['contested',tr('Contested','En disputa'),tr('Qualified people still disagree about that part','Los expertos aún no se ponen de acuerdo')],['well-documented',tr('Well documented','Bien documentado'),tr('Strong records support that part','Registros sólidos respaldan esa parte')],['established',tr('Established','Establecido'),tr('That part is true','Esa parte es cierta')]],has:function(e,x){return e.evidence_strength===x||(e.claims||[]).some(function(c){return c.label===x;});}},
  {k:'topic',cat:'claims',title:tr('What it is about','De qué trata'),any:tr('Any topic','Cualquier tema'),opts:[['secret-groups',tr('Secret groups','Grupos secretos')],['governments',tr('Governments','Gobiernos')],['science-health',tr('Science and health','Ciencia y salud')],['space-aliens',tr('Space and aliens','Espacio y extraterrestres')],['ancient',tr('Ancient history','Historia antigua')],['deaths-mysteries',tr('Deaths and mysteries','Muertes y misterios')]],has:function(e,x){return (tags.topic[e.id]||[]).includes(x);}},
  {k:'checked',cat:'claims',title:tr('Independently verified','Verificado de forma independiente'),any:tr('Any answer','Cualquiera'),opts:[['yes',tr('Yes','Sí'),tr('Someone with no stake in the claim has confirmed the main facts','Alguien ajeno a la afirmación ha confirmado los hechos principales')],['partly',tr('Partly','En parte'),tr('Some main facts rest on a party to the claim, or on one source','Algunos hechos dependen de una de las partes o de una sola fuente')],['no',tr('Not yet','Todavía no'),tr('The main facts come from one side, or there is nothing yet to check','Los hechos vienen de una sola parte, o aún no hay nada que comprobar')]],has:function(e,x){return ((e.record||{}).inquiry||{}).independent===x;}},
  {k:'kind',cat:'good',title:tr('The kind of good','El tipo de bien'),any:tr('Any kind','Cualquiera'),opts:[['rights-law',tr('Rights','Derechos')],['justice-accountability',tr('Justice','Justicia')],['environment-health',tr('Health and nature','Salud y naturaleza')],['welfare-opportunity',tr('Schools, jobs and support','Escuelas, empleo y apoyo')],['humanitarian-aid',tr('Rescue and aid','Rescate y ayuda')],['science-security',tr('Science and safety','Ciencia y seguridad')],['redress-apology',tr('Apology and repair','Disculpa y reparación')]],has:function(e,x){return e.type.primary===x||(e.type.secondary||[]).includes(x);}}
 ].concat(page==='library'&&murders.cases.length?[
  {k:'case',cat:'killers',title:tr('Kind of case','Tipo de caso'),any:tr('Any kind','Cualquiera'),opts:Object.keys(murders.kinds).map(function(k){var w=murders.kinds[k];return [k,tr(w[0],w[1]),w[2]];}),has:function(e,x){return e.murder.kind===x;}},
  {k:'how',cat:'killers',title:tr('The Warnings Missed','Las advertencias ignoradas'),any:tr('Any reason','Cualquiera'),opts:Object.keys(murders.whys).map(function(k){var w=murders.whys[k];return [k,tr(w[0],w[1]),w[2]];}),has:function(e,x){return (e.murder.how||[]).some(function(h){return h.why===x;});}}
 ]:[]),after=$('library-categories');
 // The five separate fields of a record's classification (classification.js). These are lists in the filter panel, without a row of buttons.
 var K=window.OAClasses,past=['','history','genocide','slavery','covert','now'],any=tr('Any','Cualquiera');
 if(K)facets=[
  {k:'subject',cats:past,title:tr('Subject type','Tipo de tema'),any:any,list:K.SUBJECTS,has:function(e,x){return K.of(e).subject===x;}},
  {k:'conduct',cats:past,title:tr('Documented misconduct','Conducta indebida documentada'),any:any,list:K.CONDUCT,has:function(e,x){return K.conduct(e).some(function(m){return m.kind===x;});}},
  {k:'legal',cats:past,title:tr('Legal status','Situación jurídica'),any:any,list:K.LEGAL,has:function(e,x){return (K.of(e).legal||[]).some(function(l){return l.status===x;});}}
 ].map(function(t){t.opts=t.list.filter(function(w){return evs.some(function(e){return t.has(e,w[0]);});}).map(function(w){return [w[0],tr(w[1],w[2])];});return t;}).concat(facets);
 var after=$('library-categories'),afterField=$('filter-category').closest('label');
 facets.forEach(function(t){
  t.field=document.createElement('label');t.field.innerHTML='<span class="filter-caption">'+t.title+'</span><select id="filter-'+t.k+'"><option value="">'+t.any+'</option>'+t.opts.map(function(w){return '<option value="'+w[0]+'">'+esc(w[1])+'</option>';}).join('')+'</select>';
  afterField.after(t.field);afterField=t.field;filters.splice(filters.indexOf('country'),0,t.k);
  if(t.cats)return;
  t.bar=document.createElement('div');t.bar.className='library-out';t.bar.id='library-'+t.k;t.bar.setAttribute('role','group');t.bar.setAttribute('aria-label',t.title);after.after(t.bar);after=t.bar;
  t.bar.addEventListener('click',function(ev){var b=ev.target.closest('button');if(!b)return;var s=$('filter-'+t.k),v=b.dataset[t.k];s.value=s.value===v?'':v;render(true);var again=t.bar.querySelector('[data-'+t.k+'="'+v+'"]');if(again)again.focus();});
 });
 // Secrets Exposed and the Claims Observatory live in the Vault: opened, each has its own heading above its records.
 var homes={covert:['secrets','Secrets Exposed','Secretos revelados','Secret programs, interventions and cover-ups, and the records that brought them to light.','Programas secretos, intervenciones y encubrimientos, y los documentos que los sacaron a la luz.'],
  claims:['claims','Claims Observatory','Observatorio de afirmaciones','Theories, allegations and mysteries, checked against the evidence. A record here does not mean the claim is true.','Teorías, acusaciones y misterios, contrastados con la evidencia. Que haya un registro aquí no significa que la afirmación sea cierta.'],
  // The last entry names the theme whose page has the questions and primary sources: these two are not sections of the Atlas.
  genocide:['flame','Genocide and Mass Killing','Genocidio y matanzas masivas','Genocides, massacres, and the wars and conquests they were part of. A record is here because of how this archive classifies it, which is not always how a court ruled. The record itself sets out the evidence.','Genocidios, masacres y las guerras y conquistas de las que formaron parte. Un registro está aquí por cómo lo clasifica este archivo, que no siempre coincide con lo que decidió un tribunal. El propio registro expone la evidencia.','mass-violence'],
  slavery:['people','Slavery and Forced Labor','Esclavitud y trabajo forzado','People owned, sold, or made to work by force, from ancient conquests to the present day. Some records are about slavery itself; in others it was one part of a war or a conquest.','Personas poseídas, vendidas u obligadas a trabajar por la fuerza, desde las conquistas antiguas hasta hoy. Algunos registros tratan de la esclavitud misma; en otros fue parte de una guerra o una conquista.','labor']},homeNote=null;
 if(page==='library'){homeNote=document.createElement('section');homeNote.className='theme-note home-note';homeNote.id='home-note';homeNote.hidden=true;homeNote.setAttribute('aria-labelledby','home-note-h');$('themes').before(homeNote);}
 // The seven questions, above the results when the Claims Observatory is open.
 var claimsNote=null;
 if(page==='library'){
  claimsNote=document.createElement('details');claimsNote.className='claims-note';claimsNote.id='claims-note';claimsNote.hidden=true;
  claimsNote.innerHTML='<summary>'+tr('Every claim here answers the same seven questions','Cada afirmación responde a las mismas siete preguntas')+'</summary><ol>'+[
   ['What exactly is being claimed?','¿Qué se afirma exactamente?'],['Where did the claim come from?','¿De dónde viene la afirmación?'],['What evidence is offered in support?','¿Qué pruebas se ofrecen a favor?'],['What evidence goes against it?','¿Qué pruebas hay en contra?'],['What has been independently verified?','¿Qué se ha verificado de forma independiente?'],['What is missing?','¿Qué falta?'],['What would change this assessment?','¿Qué cambiaría esta evaluación?']
  ].map(function(q){return '<li>'+tr(q[0],q[1])+'</li>';}).join('')+'</ol><p>'+tr('A claim is not false because it is a theory, and not credible because it is popular. The same standard applies whoever is accused.','Una afirmación no es falsa por ser una teoría, ni creíble por ser popular. Se aplica la misma norma sin importar a quién se acuse.')+' <a href="methodology.html#claims">'+tr('How we investigate a claim','Cómo investigamos una afirmación')+'</a></p>';
  after.after(claimsNote);
 }
 // Browse by theme (index.html). Choosing a theme sets the Theme filter; the chosen theme is described above its records.
 var themeBox=$('themes'),themeNote=null,themesHome=null;
 function themeName(c){return tr(c.title,c.title_es||c.title);}
 function pickTheme(id){
  $('filter-collection').value=id;
  // The counts beside the themes cover the whole archive, so a chosen theme starts from every category.
  if(id)$('filter-category').value='';
  render(true).then(function(){if(id&&!themeNote.hidden)themeNote.scrollIntoView({block:'start'});});
 }
 if(themeBox){
  var icon=window.OAExhibitions.icon;
  $('theme-list').innerHTML=[['systems',tr('Systems and consequences','Sistemas y consecuencias'),['war','mass-violence','colonialism','labor','displacement','repression','detention','police','famine','medical','environment']],['people',tr('People who were targeted','Personas perseguidas'),['faith','women','children']],['rights',tr('Rights, resistance and repair','Derechos, resistencia y reparación'),['rights','justice','prevention','gender','disability']],['evidence',tr('Evidence and accountability','Evidencia y rendición de cuentas'),['documents','claims','press']]].map(function(g){
   return '<section class="theme-group theme-'+g[0]+'"><h3>'+esc(g[1])+'</h3><ul>'+g[2].map(function(id){var c=collections.find(function(x){return x.id===id;}),n=evs.filter(function(e){return collectionHas(e,c);}).length;
    return '<li><a href="index.html?collection='+esc(id)+'" data-theme-id="'+esc(id)+'" aria-label="'+esc(themeName(c)+', '+n+' '+tr('records','registros'))+'" title="'+esc(tr(c.description,c.description_es||c.description))+'">'+icon(id)+'<span>'+esc(themeName(c))+'</span><small>'+n+'</small></a></li>';}).join('')+'</ul></section>';
  }).join('');
  themeBox.addEventListener('click',function(ev){var a=ev.target.closest('[data-theme-id]');if(!a||ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey)return;ev.preventDefault();pickTheme(a.dataset.themeId===$('filter-collection').value?'':a.dataset.themeId);});
  themeNote=document.createElement('section');themeNote.className='theme-note';themeNote.id='theme-note';themeNote.hidden=true;themeNote.setAttribute('aria-labelledby','theme-note-h');
  top.after(themeNote);
  if(handed){
   var setNote=document.createElement('section');setNote.className='theme-note set-note';setNote.id='set-note';setNote.setAttribute('aria-labelledby','set-note-h');
   var back=handed.from?'<a class="btn" href="'+esc(handed.from)+'">'+(handed.ids.size?tr('Change this selection on the Atlas','Cambiar esta selección en el Atlas'):tr('Make this selection again on the Atlas','Volver a hacer esta selección en el Atlas'))+'</a>':'';
   setNote.innerHTML='<img src="assets/img/emblems/'+(handed.from?'atlas':'vault')+'-96.webp" alt="" width="48" height="48"><div><h2 id="set-note-h">'+esc(handed.label||tr('A selection of records','Una selección de registros'))+'</h2><p>'+(handed.ids.size?(handed.from?tr('Sent from the Atlas.','Enviado desde el Atlas.')+' ':'')+tr('Everything on this page now works inside these','Todo en esta página funciona ahora dentro de estos')+' '+handed.ids.size+' '+tr('records.','registros.'):tr('This selection was kept in another browser, or a newer one has replaced it. All the records are shown instead.','Esta selección se guardó en otro navegador, o una más reciente la reemplazó. Se muestran todos los registros.'))+'</p><p class="theme-note-links">'+back+'<a class="btn" href="index.html">'+tr('Leave this selection','Salir de esta selección')+'</a></p></div>';
   document.querySelector('.vault-shelf').before(setNote);
  }
  themeNote.addEventListener('click',function(ev){if(ev.target.closest('button'))pickTheme('');});
  // It waits for a tap, so that the records themselves are near. The menu's Thematic collections (#themes) opens it.
  themesHome=themeBox.nextElementSibling;
  var toThemes=function(){themeBox.open=true;themeBox.scrollIntoView({block:'start',behavior:'instant'});};
  // Listing the records rewrites the address, so what the link asked for is read first.
  var askedForThemes=/^#(themes|eras)$/.test(location.hash);
  addEventListener('hashchange',function(){if(/^#(themes|eras)$/.test(location.hash))toThemes();});
  if(askedForThemes)themeBox.open=true;
  // The records by era, in the same place. A chosen era starts from every category, as its count does.
  document.querySelectorAll('[data-era]').forEach(function(a){if(handed&&handed.ids.size)a.querySelector('small').textContent=evs.filter(function(e){return periodHas(e,a.dataset.era);}).length;});
  $('eras').addEventListener('click',function(ev){var a=ev.target.closest('[data-era]');if(!a||ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey)return;ev.preventDefault();var on=$('filter-period').value===a.dataset.era;$('filter-period').value=on?'':a.dataset.era;if(!on)$('filter-category').value='';render(true).then(function(){if(!on)document.querySelector('.result-bar').scrollIntoView({block:'start'});});});
 }

 collections.forEach(function(c){option($('filter-collection'),c.id,themeName(c));});
 var cases=murders.cases.map(murderRecord);
 Array.from(new Set(evs.concat(cases).flatMap(country))).sort().forEach(function(c){option($('filter-country'),c);});
 Object.keys(labels).forEach(function(k){option($('filter-evidence'),k,labels[k]);});
 // Each collection says how many records it holds. Under a selection, one that holds none is left out.
 if(page==='library')document.querySelectorAll('[data-library-category]').forEach(function(b){var k=b.dataset.libraryCategory,n=(k==='killers'?cases:evs.filter(function(e){return categoryHas(e,k);})).length;b.querySelector('small').textContent=n+(k==='killers'?' '+tr(n===1?'case':'cases',n===1?'caso':'casos'):'');b.hidden=!n&&!!k;});
 var url=new URLSearchParams(location.search);
 filters.forEach(function(k){if(url.has(k))$('filter-'+k).value=url.get(k);});
 if(defaults&&!url.has('category'))$('filter-category').value=defaults;
 if(url.get('layout')==='table')layout='table';
 ['grid','table'].forEach(function(k){$('library-'+k).setAttribute('aria-pressed',String(k===layout));});
 currentPage=Math.max(1,parseInt(url.get('page')||'1',10)||1);

 $('library-query').value=url.get('q')||'';
 if(url.has('sort'))$('library-sort').value=url.get('sort');else if(page==='now')$('library-sort').value='updates';
 if(page==='library'){every=url.has('category')&&!url.get('category');ownSort=url.has('sort');}
 var renderVersion=0,searched=false;
 // On the home page a search puts the results straight under the search box. They stay there until the reader goes back to the front page.
 function showResults(){if(page!=='library')return;var root=document.documentElement;if(!root.classList.contains('vault-browsing')){root.classList.add('vault-browsing');window.scrollTo(0,0);}}
 // While something is searched for, the themes wait, closed, under the results. Without a search they go back to their own place.
 function placeThemes(searching){
  if(!themeBox||(themeBox.nextElementSibling!==themesHome)===searching)return;
  if(searching){themeBox.open=false;document.querySelector('.library-layout').after(themeBox);}else themesHome.before(themeBox);
 }
 // Serial murder cases are not records, so a search that finds some shows them on their own, above the records.
 // Answers from sections that are not records: serial murder cases and Belief & Power profiles.
 function showBeside(id,title,rows,all,more){
  var box=$(id);if(!box){box=document.createElement('section');box.id=id;box.className='library-cases';box.setAttribute('aria-labelledby',id+'-h');$('library-results').before(box);}
  box.hidden=!rows.length;if(!rows.length){box.innerHTML='';return;}
  box.innerHTML='<h2 id="'+id+'-h">'+title+'</h2><ul>'+rows.slice(0,4).map(function(r){return '<li><a href="'+esc(r.url)+'">'+esc(r.name)+'</a><span>'+esc(r.note)+'</span></li>';}).join('')+'</ul><a class="library-cases-all btn" href="'+all+'">'+more+'</a>';
 }
 function showPeopleFound(found){
  var power=found.length&&found.every(function(p){return p.leader;});
  showBeside('library-people',tr('People','Personas'),found.map(function(p){return {url:p.url,name:p.name,note:[p.role,p.status==='published'?'':tr('Under review','En revisión')].filter(Boolean).join('. ')};}),power?'power.html':'people/index.html',power?tr('Open Power and Accountability','Abrir Poder y rendición de cuentas'):tr('Open Human Cost','Abrir Costo humano'));
 }
 // Above the results: how Theia read the words, and the answer to a plain question, taken from one record's own fields.
 function showAnswer(a){
  var box=$('theia-answer');if(!box){box=document.createElement('section');box.id='theia-answer';box.className='theia-answer';box.setAttribute('aria-label',tr('How Theia read your search','Cómo leyó Theia su búsqueda'));$('library-results').before(box);}
  var x=R&&R.answer?R.answer(a):{fact:'',lines:[]},lines=x.lines,html=x.fact;
  box.hidden=!lines.length&&!html;box.innerHTML=html+(lines.length?'<p class="theia-read" role="status">'+lines.join(' ')+'</p>':'');
 }
 // Saying plainly that something is not here is an answer too.
 function nothing(a,filtered){
  var word=a&&a.missing.length?a.missing.map(esc).join(', '):'',lost=a&&a.logic&&a.logic.empty.length?a.logic.empty.map(esc).join(', '):'',asked=a&&a.question&&a.question.short,more=a&&((a.sections||[]).length||(a.sources||[]).length);
  var plain=a&&a.logic?$('library-query').value.replace(/\b(?:AND|OR|NOT)\b|["“”()]|[a-z]+:(?=\S)/g,' ').replace(/\s-/g,' ').replace(/\s+/g,' ').trim():'';
  return '<div class="empty theia-none">'+(asked?'<p><b>'+tr('The archive does not have enough evidence to answer this.','El archivo no tiene evidencia suficiente para responder a esto.')+'</b></p>':'')+'<p>'+(word?tr('No record in this archive mentions','Ningún registro de este archivo menciona')+' <b>'+word+'</b>.':lost?tr('No record matches','Ningún registro coincide con')+' <b>'+lost+'</b>.':tr('No record matches that.','Ningún registro coincide.'))+(a&&a.people.length?' '+tr('The people above do.','Las personas de arriba sí.'):'')+(more?' '+tr('Other parts of the site do, below.','Otras partes del sitio sí, abajo.'):'')+'</p>'+(plain?'<p><a href="index.html?q='+encodeURIComponent(plain)+'">'+tr('Search the same words without the exact rules','Buscar las mismas palabras sin las reglas exactas')+'</a></p>':'')+'<p>'+(filtered?tr('A filter is also on. Removing it may bring more.','También hay un filtro activo. Quitarlo puede mostrar más.')+' ':'')+(a?tr('Try a place, a year or fewer words. If it belongs here,','Pruebe un lugar, un año o menos palabras. Si debería estar aquí,')+' <a href="https://github.com/joshuadeworden-warthrone/Our-Atrocities/issues/new?template=suggest-event.yml">'+tr('suggest it','sugiéralo')+'</a>.':'')+'</p></div>';
 }
 function showCases(found){
  showBeside('library-cases',tr('Serial murder cases','Casos de asesinos en serie'),found.map(function(c){return {url:'serial-killers/'+c.id+'.html',name:c.name,note:c.victim?c.victim+' '+tr('was killed in this case','murió en este caso'):[c.known_as,c.years,c.place].filter(Boolean).join('. ')};}),'serial-killers.html',found.length>4?tr('See all the cases','Ver todos los casos'):tr('About these cases','Sobre estos casos'));
 }
 function showProfiles(found){
  showBeside('library-profiles',tr('In Belief &amp; Power','En Creencia y poder'),found,'belief.html',tr('Open Belief &amp; Power','Abrir Creencia y poder'));
 }
 function showSanctuary(found){
  showBeside('library-sanctuary',tr('In the Sanctuary','En el Santuario'),found.map(function(s){return {url:s.url,name:tr(s.name,s.es),note:tr(s.note,s.noteEs)};}),'sanctuary.html',tr('About the Sanctuary','Sobre el Santuario'));
 }
 function showMuseum(found){
  showBeside('library-museum',tr('In the Virtual Museum','En el Museo Virtual'),found.map(function(s){return {url:s.url,name:tr(s.name,s.es),note:tr(s.note,s.noteEs)};}),'museum.html',tr('Open the Virtual Museum','Abrir el Museo Virtual'));
 }
 // Under the records: the sources, the other sections of the site and the related records. A line above the records says they are there.
 var KINDS={history:['Country Histories','Historias por país'],turn:['Country Histories','Historias por país'],web:['Historical Web','Red histórica'],topic:['Historical Web, a topic','Red histórica, un tema'],glossary:['Glossary','Glosario'],theme:['Theme','Tema'],lesson:['Short lesson','Lección corta'],page:['Section of the site','Sección del sitio']},
  LINKS={part:['The larger event it belongs to','El hecho mayor del que forma parte'],inside:['Part of this event','Parte de este hecho'],answers:['What it responded to','A lo que respondió'],response:['A response to it','Una respuesta a este hecho'],listed:['Named as related in this record','Nombrado como relacionado en este registro'],lists:['That record names this one as related','Ese registro nombra este como relacionado']},open={};
 function showBelow(id,title,rows,show,note){
  var box=$(id);if(!box){box=document.createElement('section');box.id=id;box.className='library-cases library-below';box.tabIndex=-1;box.setAttribute('aria-labelledby',id+'-h');var at=document.querySelectorAll('.library-below');(at.length?at[at.length-1]:document.querySelector('.pagination')).after(box);
   box.addEventListener('click',function(ev){if(!ev.target.closest('button'))return;open[id]=true;box.redraw();var next=box.querySelectorAll('li a')[show];if(next)next.focus();});}
  box.hidden=!rows.length;box.redraw=function(){var all=open[id]?40:show;box.innerHTML=rows.length?'<h2 id="'+id+'-h">'+title+'</h2><ul>'+rows.slice(0,all).map(function(r){return '<li>'+(r.link?'<a href="'+esc(r.url)+'"'+(/^https?:/.test(r.url)?' target="_blank" rel="noopener noreferrer"':'')+'>'+esc(r.name)+'</a>':'')+'<span>'+r.note+'</span></li>';}).join('')+'</ul>'+(note?'<p class="library-below-note">'+note+'</p>':'')+(rows.length>all&&!open[id]?'<button type="button" class="btn">'+tr('Show more','Mostrar más')+'</button>':''):'';};box.redraw();
 }
 var lastSearch='';
 function showResearch(a,q){
  if(page!=='library')return;if(q!==lastSearch){open={};lastSearch=q;}
  var src=(a&&a.sources)||[],secs=(a&&a.sections)||[],rel=a&&a.related,cut=function(t){return t&&t.length>150?t.slice(0,147).trim()+'…':t||'';};
  showBelow('library-sources',tr('Sources','Fuentes')+' <small>'+src.length+'</small>',src.map(function(s){return {link:true,url:s.url,name:s.title,note:esc(s.publisher)+(s.tier===1?' · '+tr('Primary source','Fuente primaria'):'')+'<br>'+tr('Cited by','Citada por')+' '+s.by.slice(0,2).map(function(b){return '<a href="'+esc(b.url)+'">'+esc(b.title)+'</a>';}).join(', ')+(s.by.length>2?' '+tr('and','y')+' '+(s.by.length-2)+' '+tr('more','más'):'')};}),6);
  showBelow('library-sections',tr('Elsewhere on the site','En otras partes del sitio')+' <small>'+secs.length+'</small>',secs.map(function(s){var k=KINDS[s.in];return {link:true,url:s.url,name:tr(s.name,s.es||s.name),note:'<b>'+esc(tr(k[0],k[1]))+'</b>'+(s.note?'. '+esc(cut(s.note)):'')};}),6);
  showBelow('library-related',rel?tr('Related to','Relacionado con')+' '+esc(rel.title):'',rel?rel.list.map(function(x){var k=LINKS[x.how];return {link:true,url:'events/'+encodeURIComponent(x.id)+'.html',name:x.title,note:esc([x.when,tr(k[0],k[1])].filter(Boolean).join(' · '))+(theory({evidence_strength:x.strength})?' · '+esc(labels[x.strength]):'')};}):[],6,rel?tr('Related does not mean one caused the other.','Que estén relacionados no significa que uno causara el otro.'):'');
  var line=$('theia-more');if(!line){line=document.createElement('p');line.id='theia-more';line.className='theia-more';$('library-results').before(line);line.addEventListener('click',function(ev){var l=ev.target.closest('a');if(!l||l.hasAttribute('data-out'))return;ev.preventDefault();var to=$(l.getAttribute('href').slice(1));to.scrollIntoView({block:'start'});to.focus({preventScroll:true});});}
  var parts=[['library-sources',src.length,src.length===1?tr('source','fuente'):tr('sources','fuentes')],['library-sections',secs.length,secs.length===1?tr('page elsewhere on the site','página en otra parte del sitio'):tr('pages elsewhere on the site','páginas en otras partes del sitio')],['library-related',rel?rel.list.length:0,rel&&rel.list.length===1?tr('related record','registro relacionado'):tr('related records','registros relacionados')]].filter(function(x){return x[1];});
  // A page named for the whole search, when no record is ("Oklahoma City bombing"), is linked by its name.
  var page1=a&&a.named;
  line.innerHTML=page1?tr('On another page of the site','En otra página del sitio')+' <a class="btn" data-out href="'+esc(page1.url)+'">'+esc(tr(page1.name,page1.es||page1.name))+'</a> ':'';
  line.hidden=!parts.length;line.innerHTML+=parts.length?tr('Also found, below the records','También hay, debajo de los registros')+' '+parts.map(function(x){return '<a class="btn" href="#'+x[0]+'">'+x[1]+' '+x[2]+'</a>';}).join(' '):'';
 }
 // How to search exactly, folded away beside the way back to the front page. Each example runs when it is chosen.
 function searchTips(){
  var home=document.querySelector('.vault-home');if(!home||!window.Theia||!Theia.research)return;
  var tips=[['"bad blood"',tr('these words, exactly, side by side','estas palabras, exactas y juntas')],['Tulsa OR Rosewood',tr('either one','cualquiera de las dos')],['massacre NOT war',tr('leaves out records that mention war','excluye los registros que mencionan guerra')],['CIA AND Chile',tr('both','ambas')],['source:"National Archives" slavery',tr('also title:, place:, by:, type: and evidence:','también title:, place:, by:, type: y evidence:')],['genocide 1900..1950',tr('a range of years. BCE works too','un rango de años. También con BCE')]];
  var box=document.createElement('details');box.className='search-tips';box.innerHTML='<summary>'+tr('Search tips','Consejos de búsqueda')+'</summary><ul>'+tips.map(function(t){return '<li><button type="button">'+esc(t[0])+'</button> <span>'+esc(t[1])+'</span></li>';}).join('')+'</ul><p>'+tr('Write AND, OR and NOT in capitals. Theia never searches what you save or write in the Sanctuary or the workspace.','Escriba AND, OR y NOT en mayúsculas. Theia nunca busca en lo que usted guarda o escribe en el Santuario o en el espacio de investigación.')+'</p>';
  home.after(box);box.addEventListener('click',function(ev){var b=ev.target.closest('button');if(!b)return;$('library-query').value=b.textContent;box.open=false;render(true);$('library-query').focus();});
 }
 if(page==='library')searchTips();
 // The statistics follow what is listed. With nothing chosen they are the archive's own totals, as build_pages.py writes them.
 function showStats(list,killers){
  var box=$('vault-counts');if(!box)return;var n={total:0,primary:0},pub=0;list.forEach(function(e){var c=countSources(e);n.total+=c.total;n.primary+=c.primary;if(e.status==='published')pub++;});
  var num=function(x){return '<b>'+x.toLocaleString('en-US')+'</b> ';},all=killers?cases.length:whole;
  box.innerHTML=(opening?'<span class="vault-whole">'+tr('The whole archive:','Todo el archivo:')+'</span> ':'')+[num(list.length)+(list.length<all?tr('of','de')+' '+all.toLocaleString('en-US')+' ':'')+(killers?tr('cases','casos'):tr('records','registros')),num(n.total)+tr('source citations','citas de fuentes'),num(n.primary)+tr('from primary sources','de fuentes primarias'),num(pub)+tr('published','publicados')].concat(pub<list.length?[num(list.length-pub)+tr('under review','en revisión')]:[]).join(' · ');
 }
 // Suggestions that belong to what is listed: the themes, places and periods found most often in it. Each one leaves fewer records, never none.
 function showNarrow(list,f,active,killers){
  var box=$('library-narrow');if(!box){box=document.createElement('section');box.id='library-narrow';box.className='library-cases library-narrow';box.tabIndex=-1;box.setAttribute('aria-labelledby','library-narrow-h');document.querySelector('.pagination').parentNode.appendChild(box);
   box.addEventListener('click',function(ev){var b=ev.target.closest('button');if(!b)return;$('filter-'+b.dataset.k).value=b.dataset.v;render(true).then(function(){var c=$('library-count');c.tabIndex=-1;c.focus({preventScroll:true});document.querySelector('.result-bar').scrollIntoView({block:'start'});});});}
  var top=function(rows){return rows.filter(function(r){return r[2]>1&&r[2]<list.length;}).sort(function(a,b){return b[2]-a[2];}).slice(0,5);},groups=[];
  if(active&&!killers&&list.length>2){
   var places=new Map();list.forEach(function(e){new Set(country(e)).forEach(function(c){places.set(c,(places.get(c)||0)+1);});});
   if(!f.collection)groups.push(['collection',tr('Theme','Tema'),top(collections.map(function(c){return [c.id,themeName(c),list.filter(function(e){return collectionHas(e,c);}).length];}))]);
   if(!f.country)groups.push(['country',tr('Place','Lugar'),top(Array.from(places).map(function(p){return [p[0],p[0],p[1]];}))]);
   if(!f.period)groups.push(['period',tr('Period','Período'),top(Array.from($('filter-period').options).slice(1).map(function(o){return [o.value,o.textContent,list.filter(function(e){return periodHas(e,o.value);}).length];}))]);
   groups=groups.filter(function(g){return g[2].length;});
  }
  box.hidden=!groups.length;
  box.innerHTML=groups.length?'<h2 id="library-narrow-h">'+tr('Look closer at these','Mirar estos más de cerca')+' '+list.length+' '+tr('records','registros')+'</h2>'+groups.map(function(g){return '<div role="group" aria-label="'+esc(g[1])+'"><h3>'+esc(g[1])+'</h3>'+g[2].map(function(r){return '<button type="button" data-k="'+g[0]+'" data-v="'+esc(r[0])+'">'+esc(r[1])+' <small>'+r[2]+'</small></button>';}).join('')+'</div>';}).join(''):'';
  // The line above the records leads down to them, as it does to the sources.
  var line=$('theia-more');if(groups.length&&line){line.insertAdjacentHTML('beforeend',(line.innerHTML?' ':'')+'<a class="btn" href="#library-narrow">'+tr('Look closer by','Mirar más de cerca por')+' '+groups.map(function(g){return g[1].toLowerCase();}).join(', ').replace(/, ([^,]*)$/,' '+tr('or','o')+' $1')+'</a>');line.hidden=false;}
 }
 // The table compares many records by their evidence; the cards are for looking through them. A heading sorts by its column.
 var STRENGTH={established:'Establecido','well-documented':'Bien documentado',contested:'En disputa',unproven:'Afirmación sin pruebas',disproven:'Afirmación refutada'};
 function table(list,sort,found){
  var head=function(id,name,by){var on=[].concat(by||[]).indexOf(sort);return '<th scope="col"'+(on>=0?' aria-sort="'+(sort==='newest'||sort==='checked'?'descending':'ascending')+'"':'')+'>'+(by?'<button type="button" data-sort="'+id+'">'+name+'</button>':name)+'</th>';},
   cell=function(name,html){return '<td data-label="'+esc(name)+'">'+html+'</td>';},N=[tr('Date','Fecha'),tr('Place','Lugar'),tr('Evidence','Evidencia'),tr('Sources','Fuentes'),tr('Last checked','Última revisión'),tr('Status','Estado')];
  return '<table class="vault-table"><caption>'+tr('Records and the evidence behind them. Choose Record, Date or Last checked to sort.','Los registros y la evidencia que los respalda. Elija Registro, Fecha o Última revisión para ordenar.')+'</caption><thead><tr>'+head('title',tr('Record','Registro'),'title')+head('date',N[0],['oldest','newest'])+head('',N[1])+head('',N[2])+head('',N[3])+head('checked',N[4],'checked')+head('',N[5])+'<th scope="col"><span class="vault-hush">'+tr('Save or cite','Guardar o citar')+'</span></th></tr></thead><tbody>'+list.map(function(e){
   var m=e.murder,c=countSources(e),url=m?'serial-killers/'+encodeURIComponent(m.id)+'.html':eventURL(e),out=m&&murders.outcomes[m.outcome];
   return '<tr class="record-row"><th scope="row"><a href="'+url+'">'+esc(e.title)+'</a><span>'+esc(m?tr('Serial murder','Asesinatos en serie'):categoryName(e))+'</span>'+(m?'':passage(e,found))+'</th>'+cell(N[0],esc((e.date||{}).display||''))+cell(N[1],esc(country(e).join(', ')))+cell(N[2],m?esc(tr(out[0],out[1])):'<span class="is-'+esc(e.evidence_strength||'none')+'">'+esc(labels[e.evidence_strength]?tr(labels[e.evidence_strength],STRENGTH[e.evidence_strength]):tr('Not assessed','Sin evaluar'))+'</span>')+
    cell(N[3],'<span><b>'+c.total+'</b>, '+c.primary+' '+tr('primary',c.primary===1?'primaria':'primarias')+'</span>')+cell(N[4],esc(e.last_checked||'')||'<span class="vault-none">'+tr('Not recorded','No consta')+'</span>')+cell(N[5],esc(e.status==='published'?tr('Published','Publicado'):tr('Under review','En revisión')))+
    '<td class="record-row-do">'+(m?'':'<button type="button" class="save" data-save="'+esc(e.id)+'" aria-pressed="'+saved.has(e.id)+'" aria-label="'+(saved.has(e.id)?'Remove saved record':'Save to research workspace')+'">'+(saved.has(e.id)?'Saved ✓':'Save record')+'</button><button type="button" class="citation-copy" data-citation="'+esc(e.id)+'">Copy citation</button>')+'</td></tr>';}).join('')+'</tbody></table>';
 }
 function settle(){
  if(page!=='library')return;
  var cat=$('filter-category'),sort=$('library-sort'),narrowed=!!handed||!!$('library-query').value.trim()||filters.some(function(k){return k!=='category'&&!!$('filter-'+k).value;});
  if(opening&&(narrowed||cat.value!=='now')){opening=false;if(cat.value==='now')cat.value='';if(!ownSort)sort.value='relevance';}
  if(narrowed)every=false;
  else if(!cat.value&&!every){opening=true;cat.value='now';if(!ownSort)sort.value='updates';}
 }
 async function render(reset){
  var version=++renderVersion;
  if(reset)currentPage=1;
  settle();
  var q=normalize($('library-query').value.trim()),c=collections.find(function(x){return x.id===$('filter-collection').value;}),f={};
  placeThemes(!!q);
  filters.forEach(function(k){f[k]=$('filter-'+k).value;});
  // Serial murder cases have no collection, evidence label or place in the workspace.
  var killers=f.category==='killers',pool=killers?cases:evs;
  ['collection','evidence','saved'].forEach(function(k){$('filter-'+k).closest('label').hidden=killers;if(killers){f[k]=$('filter-'+k).value='';if(k==='collection')c=undefined;}});
  facets.forEach(function(t){
   var on=t.cats?t.cats.includes(f.category):t.cat===f.category;t.field.hidden=!on;if(t.bar)t.bar.hidden=!on;if(!on)f[t.k]=$('filter-'+t.k).value='';if(!on||!t.bar)return;
   t.bar.innerHTML='<span>'+t.title+'</span>'+t.opts.map(function(w){var n=pool.filter(function(e){return categoryHas(e,t.cat)&&t.has(e,w[0]);}).length;return n?'<button type="button" data-'+t.k+'="'+w[0]+'" class="is-'+w[0]+'" aria-pressed="'+(f[t.k]===w[0])+'"'+(w[2]?' title="'+esc(w[2])+'"':'')+'>'+esc(w[1])+' <small>'+n+'</small></button>':'';}).join('');
  });
  var results=pool.filter(function(e){
   var src=countSources(e);
   return collectionHas(e,c)&&categoryHas(e,f.category)&&facets.every(function(t){return !f[t.k]||t.has(e,f[t.k]);})&&(!f.country||country(e).includes(f.country))&&periodHas(e,f.period)&&(!f.evidence||e.evidence_strength===f.evidence)&&(!f.status||(f.status==='published'?e.status==='published':e.status!=='published'))&&(!f.source||(f.source==='primary'?src.primary>0:f.source==='archived'?src.archived>0:src.total===0))&&(!f.saved||saved.has(e.id));
  });
  var searchRanks=new Map(),read=null;
  if(q&&killers){
   showResults();
   // Read like every other list on the site, so a victim's name, a town or a typo all work.
   window.Theia.rankList($('library-query').value,results.map(function(e){var m=e.murder;return {name:m.name,find:[m.known_as,m.place,m.country,m.summary].concat(m.victims.map(function(v){return v.name;})).join(' '),record:e};})).items.forEach(function(it,i){searchRanks.set(it.record.id,i);});
   results=results.filter(function(e){return searchRanks.has(e.id);});
  }else if(q){
   showResults();
   $('library-count').textContent=tr('Theia is searching…','Theia está buscando…');
   if(!searched)$('library-results').style.visibility='hidden'; // the first search reads the index: the old list does not jump away under the reader
   try{
    if(!window.Theia||!window.Theia.searchScoped)throw new Error('Search engine unavailable');
    var scope=results.map(function(e){return e.id;});
    // An older copy of theia.js may still be in the browser's cache, so the plain list is enough to go on.
    if(window.Theia.ask)read=await (window.Theia.research||window.Theia.ask)($('library-query').value,scope);
    var ids=read?read.ids:await window.Theia.searchScoped($('library-query').value,scope);ids.forEach(function(id,i){searchRanks.set(id,i);});
    results=results.filter(function(e){return searchRanks.has(e.id);});
   }catch(err){var full=new Map(asArray(await get('data/events.json'),'events').map(function(e){return [e.id,e];}));results=results.filter(function(e){var text=searchText(full.get(e.id)||e);return q.split(/\s+/).every(function(w){return text.includes(w);});});}
   if(version!==renderVersion)return;
  }
  var sort=$('library-sort').value;
  results.sort(function(a,b){if(sort==='updates')return String((b.current||{}).as_of||'').localeCompare(String((a.current||{}).as_of||''))||a.title.localeCompare(b.title);if(sort==='relevance')return q&&searchRanks.size?searchRanks.get(a.id)-searchRanks.get(b.id):relevance(b,q)-relevance(a,q)||a.title.localeCompare(b.title);if(sort==='oldest'||sort==='newest')return ((year(a)||0)-(year(b)||0))*(sort==='newest'?-1:1)||a.title.localeCompare(b.title);if(sort==='checked')return String(b.last_checked||'').localeCompare(String(a.last_checked||''))||a.title.localeCompare(b.title);return a.title.localeCompare(b.title);});
  var pageSize=layout==='table'?50:24,pages=Math.max(1,Math.ceil(results.length/pageSize));currentPage=Math.min(currentPage,pages);
  var found=q&&!killers&&window.Theia&&Theia.cases?await Theia.cases($('library-query').value).catch(function(){return [];}):[];
  var belief=q&&!killers&&window.Theia&&Theia.profiles?await Theia.profiles($('library-query').value).catch(function(){return [];}):[];
  var sacred=q&&!killers&&window.Theia&&Theia.sanctuary?await Theia.sanctuary($('library-query').value).catch(function(){return [];}):[];
  var museum=q&&!killers&&window.Theia&&Theia.museum?await Theia.museum($('library-query').value).catch(function(){return [];}):[];
  if(version!==renderVersion)return;
  showAnswer(read);showPeopleFound(read?read.people:[]);showCases(found);showProfiles(belief);showSanctuary(sacred);showMuseum(museum);showResearch(read,q);
  if(page==='library'){showStats(opening?evs:results,killers);showNarrow(results,f,!opening&&(!!q||!!(handed&&handed.ids.size)||filters.some(function(k){return !!f[k];})),killers);}
  $('library-count').textContent=results.length+' '+(killers?results.length===1?tr('case','caso'):tr('cases','casos'):results.length===1?tr('record','registro'):tr('records','registros'))+(c?' · '+themeName(c):'');
  var chosen=filters.filter(function(k){return !!f[k]&&!(opening&&k==='category');}),active=$('active-filters');active.innerHTML=chosen.map(function(k){var select=$('filter-'+k),label=select.options[select.selectedIndex].textContent;return '<button type="button" data-clear="'+k+'" class="filter-chip">'+esc(label)+' <span aria-hidden="true">×</span></button>';}).join('')+(q?'<button type="button" class="filter-chip" data-clear="q">Search: '+esc($('library-query').value)+' ×</button>':'');
  var indicator=$('library-filter-count');if(indicator){var n=chosen.length;indicator.textContent=n;indicator.hidden=!n;}
  if(themeNote){
   themeNote.hidden=!c;
   themeBox.querySelectorAll('[data-theme-id]').forEach(function(a){if(c&&a.dataset.themeId===c.id)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current');});
   if(c)themeNote.innerHTML='<span class="collection-symbol" aria-hidden="true">'+window.OAExhibitions.icon(c.id)+'</span><div><h2 id="theme-note-h">'+esc(themeName(c))+'</h2><p>'+esc(tr(c.description,c.description_es||c.description))+'</p><p class="theme-note-links"><a class="btn" href="collections.html?collection='+encodeURIComponent(c.id)+'">'+tr('Questions and primary sources for this theme','Preguntas y fuentes primarias de este tema')+'</a><button class="btn" type="button">'+tr('Leave this theme','Salir de este tema')+'</button></p></div>';
  }
  if(homeNote){
   var home=homes[f.category];homeNote.hidden=!home;
   homeNote.innerHTML=home?'<img src="assets/img/emblems/'+home[0]+'-192.webp" alt="" width="96" height="96"><div><h2 id="home-note-h">'+tr(home[1],home[2])+'</h2><p>'+tr(home[3],home[4])+'</p><p class="theme-note-links"><a class="btn" href="'+(home[5]?'collections.html?collection='+home[5]+'">'+tr('Questions and primary sources','Preguntas y fuentes primarias'):'atlas.html#section='+f.category+'">'+tr('See them on the Atlas','Verlos en el Atlas'))+'</a></p></div>':'';
  }
  document.querySelectorAll('[data-era]').forEach(function(a){if(a.dataset.era===f.period)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current');});
  if(claimsNote)claimsNote.hidden=f.category!=='claims';
  document.querySelectorAll('[data-library-category]').forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.libraryCategory===f.category));});
  // On a phone the collections slide sideways above the results: the chosen one is brought into view.
  var shelf=$('library-categories'),chosen=shelf.querySelector('[aria-pressed=true]');if(chosen&&shelf.scrollWidth>shelf.clientWidth)shelf.scrollLeft=chosen.offsetLeft-shelf.offsetLeft-12;

  $('library-results').classList.toggle('table-view',layout==='table');
  $('library-results').innerHTML=results.length?layout==='table'?table(results.slice((currentPage-1)*pageSize,currentPage*pageSize),sort,read):results.slice((currentPage-1)*pageSize,currentPage*pageSize).map(function(e){return card(e,read);}).join(''):found.length?'<p class="empty">'+tr('No record here matches. The serial murder cases above do.','Ningún registro coincide. Los casos de asesinos en serie de arriba sí.')+'</p>':belief.length?'<p class="empty">'+tr('No record here matches. The Belief & Power pages above do.','Ningún registro coincide. Las páginas de Creencia y poder de arriba sí.')+'</p>':nothing(read,filters.some(function(k){return !!f[k];}));
  $('library-results').style.visibility='';if(q)searched=true;
  // On a phone the front page opens with eight records and a button for the rest of them, so the page is not a long scroll.
  var cards=$('library-results').children,shortList=page==='library'&&opening&&layout!=='table'&&!wholeList&&cards.length>PHONE_FIRST+2;
  $('library-results').classList.toggle('is-short',shortList);
  var rest=$('library-more-phone');if(!rest){rest=document.createElement('button');rest.type='button';rest.id='library-more-phone';rest.className='btn library-more-phone';$('library-results').after(rest);
   rest.addEventListener('click',function(){wholeList=true;rest.hidden=true;var next=$('library-results').children[PHONE_FIRST];$('library-results').classList.remove('is-short');var link=next&&(next.querySelector('h3 a')||next.querySelector('.record-actions a'));if(link)link.focus({preventScroll:true});});}
  rest.hidden=!shortList;if(shortList)rest.textContent=tr('Show '+(cards.length-PHONE_FIRST)+' more','Mostrar '+(cards.length-PHONE_FIRST)+' más');
  bindRecordImages($('library-results'));
  $('library-page').textContent=tr('Page','Página')+' '+currentPage+' / '+pages;
  $('library-prev').disabled=currentPage===1;$('library-next').disabled=currentPage===pages;
  var p=new URLSearchParams();if(handed&&handed.ids.size){p.set('records',handed.asked);if(handed.label)p.set('label',handed.label);if(handed.from)p.set('from',handed.from);}if((defaults||every)&&!f.category)p.set('category','');if($('library-query').value.trim())p.set('q',$('library-query').value.trim());filters.forEach(function(k){if(f[k]&&!(opening&&k==='category'))p.set(k,f[k]);});if(sort!==(opening?'updates':'relevance'))p.set('sort',sort);if(layout!=='grid')p.set('layout',layout);if(currentPage>1)p.set('page',String(currentPage));history.replaceState(null,'',location.pathname+(p.size?'?'+p.toString():''));
 }
 $('library-sort').addEventListener('change',function(){ownSort=true;});
 $('filter-category').addEventListener('change',function(){every=!this.value;});
 ['library-sort'].concat(filters.map(function(k){return 'filter-'+k;})).forEach(function(id){$(id).addEventListener('change',function(){render(true);});});
 $('library-search').addEventListener('submit',function(e){e.preventDefault();render(true);});
 var timer; $('library-query').addEventListener('input',function(){clearTimeout(timer);timer=setTimeout(function(){render(true);},180);});
 $('filters-reset').addEventListener('click',function(){filters.forEach(function(k){$('filter-'+k).value='';});$('filter-category').value=defaults;$('library-query').value='';$('library-sort').value='relevance';every=ownSort=false;render(true);});
 $('active-filters').addEventListener('click',function(ev){var b=ev.target.closest('[data-clear]');if(!b)return;if(b.dataset.clear==='q')$('library-query').value='';else{$('filter-'+b.dataset.clear).value='';if(b.dataset.clear==='category')every=true;}render(true);});
 $('library-categories').addEventListener('click',function(ev){var b=ev.target.closest('[data-library-category]');if(!b)return;var c=$('filter-category'),again=!opening&&c.value===b.dataset.libraryCategory;
  // Now is the opening view again, unless something else is chosen too. A chosen collection inside a search is left by choosing it once more.
  every=false;c.value=again||b.dataset.libraryCategory==='now'&&page==='library'&&!$('library-query').value.trim()&&!handed&&filters.every(function(k){return k==='category'||!$('filter-'+k).value;})?'':b.dataset.libraryCategory;render(true);});
 var filterTrigger=$('mobile-filters'),panel=$('library-filters');
 if(panel&&panel.tagName==='DIALOG'){
  filterTrigger.addEventListener('click',function(){if(!panel.open){panel.showModal();filterTrigger.setAttribute('aria-expanded','true');$('library-filter-close').focus();}});
  function closeFilters(){if(panel.open){filterTrigger.setAttribute('aria-expanded','false');panel.close();}}
  panel.addEventListener('cancel',function(e){e.preventDefault();closeFilters();});
  $('library-filter-close').addEventListener('click',closeFilters);
  $('library-filter-done').addEventListener('click',closeFilters);
  panel.addEventListener('close',function(){filterTrigger.setAttribute('aria-expanded','false');filterTrigger.focus({preventScroll:true});});
  panel.addEventListener('click',function(e){if(e.target===panel){var b=panel.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closeFilters();}});
 }else filterTrigger.addEventListener('click',function(){var open=panel.classList.toggle('mobile-open');filterTrigger.setAttribute('aria-expanded',String(open));});
 $('copy-library-view').addEventListener('click',function(){var b=this;if(navigator.clipboard)navigator.clipboard.writeText(location.href).then(function(){b.textContent='Link copied';setTimeout(function(){b.textContent='Copy view link';},1800);}).catch(function(){prompt('Copy view link',location.href);});else prompt('Copy view link',location.href);});

 ['grid','table'].forEach(function(k){$('library-'+k).addEventListener('click',function(){layout=k;['grid','table'].forEach(function(m){$('library-'+m).setAttribute('aria-pressed',String(k===m));});render(true);});});
 $('library-results').addEventListener('click',function(ev){var b=ev.target.closest('[data-sort]');if(!b)return;var by=b.dataset.sort,s=$('library-sort');ownSort=true;s.value=by==='date'?(s.value==='oldest'?'newest':'oldest'):by;render(true).then(function(){var again=$('library-results').querySelector('[data-sort="'+by+'"]');if(again)again.focus();});});
 $('library-prev').addEventListener('click',function(){currentPage--;render(false);$('library-count').scrollIntoView({block:'start'});});
 $('library-next').addEventListener('click',function(){currentPage++;render(false);$('library-count').scrollIntoView({block:'start'});});
 $('library-results').addEventListener('click',function(ev){var cite=ev.target.closest('button[data-citation]');if(cite){var e=evs.find(function(x){return x.id===cite.dataset.citation;});if(e){var str='Our Atrocities. “'+e.title+'.” '+(e.date&&e.date.display||'')+'. '+(e.status==='published'?'Published record.':'Record under editorial review.')+' '+new URL(eventURL(e),document.baseURI).href;if(navigator.clipboard)navigator.clipboard.writeText(str).then(function(){cite.textContent='Copied';setTimeout(function(){cite.textContent='Copy citation';},1800);}).catch(function(){prompt('Copy citation',str);});else prompt('Copy citation',str);}return;}var b=ev.target.closest('button[data-save]');if(!b)return;var id=b.dataset.save;if(saved.has(id))saved.delete(id);else saved.add(id);try{localStorage.setItem('oa-saved-records',JSON.stringify(Array.from(saved)));}catch(e){}if($('filter-saved').value){render(false);}else{b.setAttribute('aria-pressed',String(saved.has(id)));b.textContent=saved.has(id)?'Saved ✓':'Save record';b.setAttribute('aria-label',saved.has(id)?'Remove saved record':'Save to research workspace');}});
 // A record remembers this view, so its "Back to results" link (record.js) returns to the same search, filters and card.
 var RETURN='oa-vault-return';
 document.addEventListener('click',function(ev){
  var a=ev.target.closest&&ev.target.closest('a[href^="events/"]');if(!a)return;
  var card=a.closest('.record-card,.record-row'),spot=card||a;
  try{sessionStorage.setItem(RETURN,JSON.stringify({url:location.href.split('#')[0],record:a.getAttribute('href'),card:!!card,top:spot.getBoundingClientRect().top,y:scrollY}));}catch(e){}
 });
 function returnToCard(){
  var back=null,nav=(performance.getEntriesByType&&performance.getEntriesByType('navigation')[0]||{}).type;
  try{back=JSON.parse(sessionStorage.getItem(RETURN));}catch(e){}
  if(!back||back.url!==location.href.split('#')[0]||!(back.back||nav==='back_forward'))return;
  back.back=false;try{sessionStorage.setItem(RETURN,JSON.stringify(back));}catch(e){}
  var link=back.card&&Array.from(document.querySelectorAll('.record-card h3 a,.record-row th a')).find(function(a){return a.getAttribute('href')===back.record;});
  if('scrollRestoration' in history)history.scrollRestoration='manual';
  var card=link&&link.closest('.record-card,.record-row'),place=function(){window.scrollTo({top:card?card.getBoundingClientRect().top+scrollY-back.top:back.y,behavior:'instant'});};
  place();
  if(link)link.focus({preventScroll:true});
  // After its own Back button the browser is still moving the page too, and shifts it by 15 to 60 pixels right after this. So the card is held in its place for half a second, or until the visitor moves.
  if(card){var until=performance.now()+500,stop=function(){until=0;};['wheel','touchstart','pointerdown','keydown'].forEach(function(t){addEventListener(t,stop,{once:true,passive:true});});requestAnimationFrame(function hold(){if(performance.now()>until)return;if(Math.abs(card.getBoundingClientRect().top-back.top)>1)place();requestAnimationFrame(hold);});}
  if('scrollRestoration' in history)setTimeout(function(){history.scrollRestoration='auto';},500);
 }
 render(false).then(function(){if(askedForThemes){toThemes();document.documentElement.style.scrollBehavior='';}returnToCard();});
}
// One theme in full: its records, reading guide, primary sources and people (exhibitions.js). The list of themes is in the Vault.
function showCollections(){
 var detail=collections.find(function(c){return c.id===new URLSearchParams(location.search).get('collection');});
 if(!detail){location.replace('index.html#themes');return;}
 var members=new Map(collections.map(function(c){return [c.id,evs.filter(function(e){return collectionHas(e,c);})];}));
 window.OAExhibitions.open({detail:detail,list:members.get(detail.id),guide:guides[detail.id],people:people,collections:collections,members:members,country:country,categoryName:categoryName,labels:labels,searchText:searchText,recordImage:recordImage,bindRecordImages:bindRecordImages});
}
// Human Cost (people/index.html) holds survivors, victims and those who spoke up. Power and Accountability (power.html) holds
// presidents, officials, justices and world leaders, and has its own script, power.js.
// Until Dec 22 2026 everyone was on Human Cost, so links that asked it for leaders are sent on with their filters intact.
function sendLeaderLinksOn(){
 if(page!=='people')return false;
 var u=new URLSearchParams(location.search),hash=location.hash.slice(1),go=false;
 var LEAD=['president','figure','justice','cabinet','world'],role=(u.get('role')||'').split(',').filter(Boolean);
 if(['presidents','justices','officials','world'].indexOf(hash)>-1)go=true;
 if(['country','era','party','tag','ev','has'].some(function(k){return u.get(k);}))go=true;
 if(['bad','good','records'].indexOf(u.get('sort'))>-1)go=true;
 if(u.get('filter')&&['stories','published','review'].indexOf(u.get('filter'))<0)go=true;
 if(role.some(function(r){return LEAD.indexOf(r)>-1;})){go=true;role=role.filter(function(r){return r!=='story';});if(role.indexOf('figure')>-1)role.push('voice');u.set('role',role.join(','));}
 if(!go)return false;
 var q=u.toString();location.replace(new URL('power.html'+(q?'?'+q:'')+(hash?'#'+hash:''),document.baseURI).href);return true;
}
function showPeople(){
 if(window.OAResearch.lang()==='es')document.querySelectorAll('.hc-hero [data-es]').forEach(function(el){el.textContent=el.dataset.es;});
 var leaders=asArray(window.__oaLeaders,'leaders'),TAGS=window.__oaPeopleTags||{groups:[],assign:{},sources:{}};
 // The ten sections (data/people-groups.json). A person can be in several; their card is shown in the first.
 var SECTIONS=window.__oaPeopleGroups.groups,PLACES=window.__oaPeopleGroups.communities,inSection=function(id){return window.__oaPeopleGroups.people[id]||['victims'];};
 var sectionName=function(k){var g=SECTIONS.find(function(g){return g.id===k;});return g?window.OAResearch.tr(g.name,g.es):'';};
 var hay=function(p){return [p.name,p.role,p.office,p.party,p.term,p.life,p.summary,p.country].concat((p.good||[]).concat(p.bad||[],p.faults||[],p.disputed||[]).map(function(x){return x.text;})).join(' ');};
 var NOW=new Date().getFullYear();
 function years(s){return (String(s||'').match(/\b(1[6-9]\d\d|20\d\d)\b/g)||[]).map(Number);}
 function active(l){var y=years(l.office);if(!y.length)y=years(l.life).map(function(v,i){return i?v:v+20;});if(!y.length)return null;return [Math.min.apply(null,y),y.length>1&&!/[–-]\s*$|present/.test(String(l.office||''))?Math.max.apply(null,y):NOW];}
 var TIMES=[[0,1899,'Before 1900'],[1900,1945,'1900 to 1945'],[1946,1990,'1946 to 1990'],[1991,9999,'Since 1991']];
 var THEMES=[['genocide','Genocide'],['war','War and massacres'],['prison','Prison, torture and disappearance'],['slavery','Slavery and forced labor'],['displaced','Forced from home'],['children','Children taken from home'],['health','Experiments and poisoning'],['racism','Racism and segregation'],['protest','Protest and speaking out'],['secrets','Secrets and cover-ups'],['witch','Accused of witchcraft']];
 function timeOf(y){return TIMES.filter(function(t){return y>=t[0]&&y<=t[1];}).map(function(t){return String(t[0]);});}
 var byId={};evs.forEach(function(e){byId[e.id]=e;});
 var tagLabel={},tagGroup={};(TAGS.groups||[]).forEach(function(g){g.tags.forEach(function(t){tagLabel[t.id]=t.label;tagGroup[t.id]=g.id;});});
 var LINE={g:'good',b:'bad',f:'faults',d:'disputed'};
 function why(l,ref){if(ref.indexOf('src:')===0){var s=(TAGS.sources||{})[ref.slice(4)];return s?s.title+' ('+s.publisher+')':'';}var it=(l[LINE[ref[0]]]||[])[+ref.slice(1)];return it?it.text:'';}
 // One plain record per person: every facet value is worked out here, once. Stories go by when the event began.
 var all=leaders.filter(function(l){return l.spoke_up;}).map(function(l){var a=active(l);
  return {p:l,story:false,id:l.id,name:l.name,last:l.name.split(' ').pop(),f:{role:inSection(l.id),theme:['protest'],place:['United States'],time:a?timeOf(a[0]):[],status:[l.status==='published'?'published':'review']},start:a?a[0]:9999,good:(l.good||[]).length,bad:(l.bad||[]).length,tags:(TAGS.assign||{})[l.id]||{}};});
 people.forEach(function(p){var e=byId[p.event],y=e&&e.date?+(String(e.date.start).match(/\d{3,4}/)||[9999])[0]:9999;
  all.push({p:p,story:true,id:p.id,name:p.name,last:p.name.split(' ').pop(),f:{role:inSection(p.id),theme:p.themes||[],place:p.country?[p.country]:e&&e.location&&e.location.country?e.location.country.split(';').map(function(c){return c.trim();}):[],time:timeOf(y),status:[p.status==='published'?'published':'review']},start:y,tags:{}});});
 // The people who exposed a record are kept on that record (exposed_by in data/events.json).
 evs.forEach(function(e){(e.exposed_by||[]).forEach(function(b){if(!b.id)return;var y=+b.year,c=(e.location&&e.location.country||'').split(';').map(function(c){return c.trim();}).filter(Boolean);
  all.push({p:{id:b.id,name:b.name,role:b.role,country:c.join(' '),summary:[b.headline,plain(b.what_they_did),plain(b.what_happened_after),e.title].join(' ')},b:b,e:e,story:false,id:b.id,name:b.name,last:b.name.split(' ').pop(),f:{role:inSection(b.id),theme:b.themes||[],place:c,time:timeOf(y),status:[e.status==='published'?'published':'review']},start:y,tags:{}});});});
 function plain(s){return String(s||'').replace(/\s*(\[s\d+\])+/g,'');}
 var FACETS=[
  {k:'theme',label:'What happened',collapsed:window.matchMedia('(max-width:650px)').matches,opts:THEMES},
  {k:'time',label:'When',collapsed:true,opts:TIMES.map(function(t){return [String(t[0]),t[2]];})},
  {k:'place',label:'Where',opts:null,collapsed:true},
  {k:'role',label:'Who',collapsed:true,opts:SECTIONS.map(function(g){return [g.id,sectionName(g.id)];})},
  {k:'status',label:'Status',collapsed:true,opts:[['published','Published'],['review','Under review']]}];
 var countries={};all.forEach(function(x){x.f.place.forEach(function(c){countries[c]=1;});});
 FACETS.find(function(F){return F.k==='place';}).opts=Object.keys(countries).sort(function(a,b){return a==='United States'?-1:b==='United States'?1:a.localeCompare(b);}).map(function(c){return [c,c];});
 var KEYS=['role','theme','time','place','status'];
 var state={q:'',sort:'',sel:{}};KEYS.forEach(function(k){state.sel[k]=[];});
 // Shareable links: every choice lives in the address, e.g. people/index.html?theme=genocide&place=Rwanda
 (function(){var u=new URLSearchParams(location.search);KEYS.forEach(function(k){var v=u.get(k);if(v)state.sel[k]=v.split(',').filter(Boolean);});state.q=u.get('q')||'';state.sort=u.get('sort')||'';
  // Names used until December 2026.
  var was={story:['survivors','victims'],voice:['advocates','resistance'],exposed:['whistleblowers','journalists','investigators','witnesses']};state.sel.role=[].concat.apply([],state.sel.role.map(function(r){return was[r]||[r];}));if(u.get('filter')==='stories')state.sel.role=['survivors','victims'];
  var old={published:['status','published'],review:['status','review']}[u.get('filter')];if(old)state.sel[old[0]].push(old[1]);})();
 $('people-query').value=state.q;$('people-sort').value=state.sort;
 function syncURL(){var u=new URLSearchParams();if(state.q)u.set('q',state.q);KEYS.forEach(function(k){if(state.sel[k].length)u.set(k,state.sel[k].join(','));});if(state.sort)u.set('sort',state.sort);var s=u.toString();history.replaceState(null,'',location.pathname+(s?'?'+s:'')+location.hash);}
 var foundFor=null,foundIds={},listed=all.map(function(x){return {name:x.p.name,find:hay(x.p),p:x.p};});
 function found(p){if(foundFor!==state.q){foundFor=state.q;foundIds={};window.Theia.rankList(state.q,listed).items.forEach(function(x,i){foundIds[x.p.id]=i+1;});}return foundIds[p.id];}
 function ok(x,skip){if(state.q&&!found(x.p))return false;
  for(var i=0;i<KEYS.length;i++){var k=KEYS[i],want=state.sel[k];if(k===skip||!want.length)continue;
   if(!want.some(function(v){return x.f[k].indexOf(v)>-1;}))return false;}
  return true;}
 function chips(){
  finder();
  var act=[];KEYS.forEach(function(k){state.sel[k].forEach(function(v){var F=FACETS.find(function(F){return F.k===k&&F.opts.some(function(o){return o[0]===v;});}),o=F&&F.opts.find(function(o){return o[0]===v;});act.push('<button type="button" class="active-chip" data-facet="'+k+'" data-value="'+esc(v)+'" aria-label="Remove filter '+esc(o?o[1]:v)+'">'+esc(o?o[1]:v)+' ×</button>');});});
  $('people-active').innerHTML=act.length?'<span class="small">Filters:</span>'+act.join('')+'<button type="button" class="btn" id="people-clear">Clear all</button><button type="button" class="btn" id="people-link">Copy link to this view</button>':'';}
 function tagRow(x){var ids=Object.keys(x.tags).sort(function(a,b){return (tagGroup[a]==='milestones'?0:1)-(tagGroup[b]==='milestones'?0:1);});if(!ids.length)return '';var shown=ids.slice(0,4);
  return '<div class="person-tags">'+shown.map(function(t){return '<a class="tag-chip'+(tagGroup[t]==='milestones'?' milestone':'')+'" href="power.html?role=voice&amp;tag='+encodeURIComponent(t)+'" title="'+esc(why(x.p,x.tags[t][0]))+'">'+esc(tagLabel[t]||t)+'</a>';}).join('')+(ids.length>4?'<span class="small">+'+(ids.length-4)+' more</span>':'')+'</div>';}
 function leaderCard(x){var l=x.p,url='people/'+encodeURIComponent(l.id)+'.html';
  return '<article class="person leader-card">'+(portraits[l.id]?picture(l):'')+'<div class="person-heading"><h3><a href="'+url+'">'+esc(l.name)+'</a></h3><div class="person-life">'+esc(l.life||'')+'</div><div class="role">'+esc(l.office||'')+'</div></div><p class="person-summary">'+esc(l.summary||'')+'</p>'+tagRow(x)+'<div class="record-bottom"><span class="chip ledger-chip good">'+x.good+' good</span><span class="chip ledger-chip bad">'+x.bad+' bad</span>'+((l.faults||[]).length?'<span class="chip ledger-chip fault">'+l.faults.length+(l.faults.length===1?' criticism or fault':' criticisms and faults')+'</span>':'')+((l.disputed||[]).length?'<span class="chip">'+l.disputed.length+' disputed</span>':'')+'<span class="chip '+(l.status==='published'?'published':'review')+'">'+status(l)+'</span></div><div class="record-actions"><a class="read-record" href="'+url+'">See the good and the bad ↗</a></div></article>';}
 function storyCard(x){var p=x.p,e=byId[p.event],url='people/'+encodeURIComponent(p.id)+'.html';
  return '<article class="person story-card'+(portraits[p.id]?'':' no-portrait')+'">'+(portraits[p.id]?picture(p):'')+'<div class="person-heading">'+(e?'<a class="story-event" href="'+eventURL(e)+'">'+esc(e.title)+'</a>':'')+'<h3><a href="'+url+'">'+esc(p.name)+'</a></h3><div class="person-life">'+esc(p.life||'')+'</div><div class="role">'+esc(p.role||'Personal story')+'</div></div><p class="person-summary">'+esc(p.summary||'')+'</p><div class="record-actions"><a class="read-record" href="'+url+'">'+(p.profile?'Read the full profile':'Read their story')+' ↗</a>'+(p.status==='published'?'':'<span class="chip review">'+status(p)+'</span>')+'</div></article>';}
 // Find a story: tiles for what happened, a small timeline for when, a map and a list for where.
 var pane='theme',shown=null,moreCountries=false;
 var SPOT={'United States':[39,-98],Canada:[57,-104],Guatemala:[15.5,-90.3],'El Salvador':[13.7,-88.9],Cuba:[21.8,-78.5],Chile:[-34,-71],Argentina:[-36,-64],'United Kingdom':[54.5,-2.5],Ireland:[53,-8.5],Poland:[52,19.5],'Bosnia and Herzegovina':[44,17.8],Ukraine:[49,32],Turkey:[39,35],Syria:[35,38.5],Israel:[31.2,34.6],Palestine:[32.3,36.6],Iraq:[33.2,43.8],Iran:[32.5,54],Sudan:[14.5,29],Rwanda:[-2,30],Kenya:[0.5,38],'Democratic Republic of the Congo':[-3,23],India:[22,78],Bangladesh:[24,90.3],China:[35,104],Laos:[19,103],Vietnam:[14.5,108.5],Cambodia:[12,105],'South Korea':[36.3,128],Japan:[36.5,138.5],'Timor-Leste':[-8.8,125.8],'Marshall Islands':[8,170],Australia:[-25,134],Germany:[51,10.5],Switzerland:[46.8,8.2],Ghana:[8,-1.2],'Papua New Guinea':[-6.3,145]};
 function face(id){var m=portraits[id];return m&&m.src.indexOf('assets/')===0?m.src:'';}
 function choice(k,v,cls,inner,label){return '<button type="button" class="'+cls+'" data-facet="'+k+'" data-value="'+esc(v)+'" aria-pressed="'+(state.sel[k].indexOf(v)>-1)+'"'+(label?' aria-label="'+esc(label)+'"':'')+'>'+inner+'</button>';}
 function who(n){return n+(n===1?' person':' people');}
 function finder(){
  var pool=function(k){return all.filter(function(x){return ok(x,k);});},has=function(k,v){return state.sel[k].indexOf(v)>-1;},num=function(n){return '<span class="facet-n">'+n+'</span>';};
  var th=pool('theme'),ti=pool('time'),pl=pool('place'),ro=pool('role'),stt=pool('status');
  var what=THEMES.map(function(o){var m=th.filter(function(x){return x.f.theme.indexOf(o[0])>-1;}),f=m.slice().sort(function(a,b){return (b.story?1:0)-(a.story?1:0);}).map(function(x){return face(x.id);}).filter(Boolean).slice(0,3);
   return choice('theme',o[0],'find-tile'+(m.length||has('theme',o[0])?'':' is-none'),'<span class="find-tile-name">'+esc(o[1])+'</span><span class="find-tile-foot"><span>'+who(m.length)+'</span><span class="find-faces" aria-hidden="true">'+f.map(function(s){return '<img src="'+esc(s)+'" alt="" loading="lazy">';}).join('')+'</span></span>');}).join('');
  var spans=[[1830,7],[1900,5],[1950,5],[1990,4]],bars=spans.map(function(s){var a=[];for(var i=0;i<s[1];i++)a.push(0);return a;});
  ti.forEach(function(x){var t=x.f.time[0],i=TIMES.findIndex(function(q){return String(q[0])===t;});if(i<0)return;var d=Math.floor((x.start-spans[i][0])/10);bars[i][Math.max(0,Math.min(spans[i][1]-1,d))]++;});
  var top=Math.max.apply(null,[1].concat.apply([1],bars));
  var when=TIMES.map(function(o,i){var n=bars[i].reduce(function(a,b){return a+b;},0);return choice('time',String(o[0]),'find-era'+(n||has('time',String(o[0]))?'':' is-none'),'<span class="find-bars" aria-hidden="true">'+bars[i].map(function(b){return '<i style="height:'+(b?Math.max(9,Math.round(b/top*100)):3)+'%"></i>';}).join('')+'</span><b>'+esc(o[2])+'</b><span>'+who(n)+'</span>');}).join('');
  var by={};pl.forEach(function(x){x.f.place.forEach(function(c){by[c]=(by[c]||0)+1;});});state.sel.place.forEach(function(c){by[c]=by[c]||0;});
  var names=Object.keys(by).sort(function(a,b){return by[b]-by[a]||a.localeCompare(b);});
  var map='<div class="find-map">'+names.slice().filter(function(c){return SPOT[c];}).map(function(c){var s=SPOT[c],z=Math.round(13+Math.min(27,Math.sqrt(by[c])*5));return '<button type="button" tabindex="-1" aria-hidden="true" class="find-dot" data-facet="place" data-value="'+esc(c)+'" aria-pressed="'+has('place',c)+'" title="'+esc(c)+' · '+by[c]+'" style="left:'+((s[1]+170)*2/7).toFixed(2)+'%;top:'+(((78-s[0])*2.35-24)/2.9).toFixed(2)+'%;--z:'+z+'px"></button>';}).join('')+'</div>';
  var lim=moreCountries?names.length:9,list=names.filter(function(c,i){return i<lim||has('place',c);});
  var where=map+'<div class="facet-chips" role="group" aria-label="Where">'+list.map(function(c){return choice('place',c,'facet-chip',esc(c)+' '+num(by[c]));}).join('')+(names.length>9?'<button type="button" class="facet-chip find-more" data-more-places aria-expanded="'+moreCountries+'">'+(moreCountries?'Fewer countries':'All '+names.length+' countries')+'</button>':'')+'</div>';
  var mini=function(k,m,opts){return opts.map(function(o){var n=m.filter(function(x){return x.f[k].indexOf(o[0])>-1;}).length;return o[0]==='communities'&&(n=PLACES.length),n||has(k,o[0])?choice(k,o[0],'facet-chip',esc(o[1])+' '+num(n)):'';}).join('');};
  var box=function(k,title,hint,html){var n=state.sel[k].length;return '<div class="find-pane is-'+k+'"'+(pane===k?' data-on':'')+'><h3>'+title+(n?' <span class="facet-on">'+n+' chosen</span>':'')+'</h3>'+(hint?'<p class="small">'+hint+'</p>':'')+html+'</div>';};
  var tab=function(k,l){var n=state.sel[k].length;return '<button type="button" data-pane="'+k+'" aria-pressed="'+(pane===k)+'">'+l+(n?' <span class="facet-on">'+n+'</span>':'')+'</button>';};
  $('people-filters').innerHTML='<div class="find-tabs" role="group" aria-label="Choose by">'+tab('theme','What')+tab('time','When')+tab('place','Where')+'</div>'+box('theme','What happened','','<div class="find-tiles">'+what+'</div>')+box('time','When','Taller bars mean more people.','<div class="find-eras">'+when+'</div>')+box('place','Where','',where)+'<div class="find-who"><span>Who</span>'+mini('role',ro,FACETS[3].opts)+'<span>Record</span>'+mini('status',stt,FACETS[4].opts)+'</div>';}
 // One person from whatever is chosen, so there is always a face and a name to begin with.
 function preview(list){var box=$('find-preview');if(!box)return;var st=list.filter(function(x){return x.story&&x.p.status==='published';}),from=st.length?st:list;if(!from.length){box.hidden=true;return;}box.hidden=false;
  if(!shown||from.indexOf(shown)<0){var f=from.filter(function(x){return face(x.id);});f=!active2()&&f.length?f:from;shown=f[Math.floor(Math.random()*f.length)];}
  var x=shown,url=x.b?eventURL(x.e):'people/'+encodeURIComponent(x.id)+'.html',src=face(x.id),e=x.story?byId[x.p.event]:x.e;
  box.innerHTML=(src?'<img src="'+esc(src)+'" alt="'+esc(portraits[x.id].alt)+'">':'<span class="find-initial" aria-hidden="true">'+esc(x.name.charAt(0))+'</span>')+'<div><span class="eyebrow">'+(x.story?'Begin with one person':esc(sectionName(x.f.role[0])))+'</span><h3><a href="'+url+'">'+esc(x.name)+'</a></h3>'+(e?'<p class="small">'+esc(e.title)+'</p>':'')+'<p class="find-line">'+esc(x.b?x.b.headline:x.p.summary)+'</p></div><div class="find-go"><a class="btn primary" href="'+url+'">'+(x.story?'Read their story':x.b?'Open the record':'See their record')+'</a>'+(from.length>1?'<button type="button" class="btn" data-another>Show me someone else</button>':'')+'<a class="find-all" href="'+esc(location.pathname+location.search)+'#people-grid" data-see>See all '+list.length+' below ↓</a></div>';}
 function exposerCard(x){var b=x.b,url=eventURL(x.e),m=portraits[b.id],q=b.quote;
  return '<article class="person exposer'+(m?' has-face':'')+'"><div class="exposer-id">'+(m?'<img src="'+esc(m.src)+'" alt="'+esc(m.alt)+'" loading="lazy">':'')+'<div><span class="exposer-year">'+esc(b.year)+'</span><h3>'+esc(b.name)+'</h3><div class="role">'+esc(b.role)+'</div></div></div><p class="exposer-line">'+esc(b.headline)+'</p>'+(q?'<blockquote>“'+esc(q.text)+'”'+(q.by?'<cite>'+esc(q.by)+'</cite>':'')+'</blockquote>':'')+'<p class="exposer-cost"><b>What happened to them</b>'+esc(b.cost)+'</p><details><summary>The full account</summary><p>'+esc(plain(b.what_they_did))+'</p><p>'+esc(plain(b.what_happened_after))+'</p></details><div class="record-actions"><a class="read-record" href="'+url+'">'+esc(x.e.title)+' ↗</a>'+(x.e.status==='published'?'':'<span class="chip review">Under review</span>')+'</div>'+(m?'<p class="exposer-credit">Photo: <a href="'+esc(m.link)+'" target="_blank" rel="noopener">'+esc(m.credit)+'</a>, '+(m.license_url?'<a href="'+esc(m.license_url)+'" target="_blank" rel="noopener">'+esc(m.license)+'</a>':esc(m.license.toLowerCase()))+'</p>':'')+'</article>';}
 var small=window.matchMedia('(max-width:650px)'),open={};
 function card(x){return x.b?exposerCard(x):x.story?storyCard(x):leaderCard(x);}
 // One section: a few people first, then the rest on request, then those whose card is in another section.
 function section(g,list,on){var mine=list.filter(function(x){return x.f.role[0]===g.id;}).sort(SORTS.early),also=list.filter(function(x){return x.f.role.indexOf(g.id)>0;}).sort(SORTS.name);
  if(!mine.length&&!also.length)return '';
  var first=small.matches?3:6,cut=!open[g.id]&&!on&&mine.length>first+1;
  return '<section class="people-group" id="'+g.id+'"><div class="people-group-head"><h2>'+sectionName(g.id)+'</h2><p class="small">'+esc(g.text)+'</p></div>'+(mine.length?'<div class="people-grid">'+(cut?mine.slice(0,first):mine).map(card).join('')+'</div>':'')+
   (cut?'<p class="section-all"><button type="button" class="btn primary" data-show-section="'+g.id+'">Show all '+mine.length+'</button></p>':'')+
   (also.length?'<p class="people-also"><span>Also in this section:</span> '+also.map(function(x){return '<a href="'+(x.b?eventURL(x.e):'people/'+encodeURIComponent(x.id)+'.html')+'">'+esc(x.name)+'</a>';}).join(' ')+'</p>':'')+'</section>';}
 function communities(){var g=SECTIONS.find(function(g){return g.id==='communities';}),name={};people.forEach(function(p){name[p.id]=p.name;});
  return '<section class="people-group" id="communities"><div class="people-group-head"><h2>'+sectionName('communities')+'</h2><p class="small">'+esc(g.text)+'</p></div><div class="community-grid">'+PLACES.map(function(c){
   return '<article class="community"><h3><a href="events/'+encodeURIComponent(c.event)+'.html">'+esc(c.name)+'</a></h3><p class="person-life">'+esc(c.place)+'</p><p>'+esc(c.text)+'</p><p class="community-who">'+c.people.map(function(id){return '<a href="people/'+encodeURIComponent(id)+'.html">'+esc(name[id])+'</a>';}).join(' ')+'</p></article>';}).join('')+'</div></section>';}
 var SORTS={name:function(a,b){return a.last.localeCompare(b.last)||a.name.localeCompare(b.name);},early:function(a,b){return a.start-b.start||a.last.localeCompare(b.last);},late:function(a,b){return b.start-a.start||a.last.localeCompare(b.last);}};
 function active2(){return !!(state.q||state.sort||KEYS.some(function(k){return state.sel[k].length;}));}
 function render(){chips();var on=active2(),list=all.filter(function(x){return ok(x,null);});
  var where=state.sel.role.indexOf('communities')>-1,showPlaces=!on||where&&!state.q&&KEYS.every(function(k){return k==='role'||!state.sel[k].length;});
  $('people-count').textContent=list.length?who(list.length):showPlaces&&where?PLACES.length+' communities':'No one matches these filters.';
  if(state.q){var others=leaders.filter(function(l){return !l.spoke_up;}).map(function(l){return {name:l.name,find:hay(l),p:l};}),hits=window.Theia.rankList(state.q,others).items.length;
   if(hits)$('people-count').insertAdjacentHTML('beforeend',' <a href="power.html?q='+encodeURIComponent(state.q)+'">'+hits+(hits===1?' match':' matches')+' in Power and Accountability</a>');}
  var html;
  // A search is one list, best match first: names that say it, then people whose record mentions it.
  if(state.q&&!state.sort&&list.length){html='<section class="people-group" id="results"><div class="people-group-head"><h2>Best matches <span class="group-n">'+list.length+'</span></h2><p class="small">Matching names first, then people whose record mentions it.</p></div><div class="people-grid">'+list.slice().sort(function(a,b){return found(a.p)-found(b.p);}).map(card).join('')+'</div></section>';}
  else if(state.sort&&SORTS[state.sort]){html='<section class="people-group" id="results"><div class="people-group-head"><h2>'+esc($('people-sort').selectedOptions[0].textContent)+'</h2><p class="small">Everyone who matches, in one list.</p></div><div class="people-grid">'+list.slice().sort(SORTS[state.sort]).map(card).join('')+'</div></section>';}
  else html=SECTIONS.map(function(g){return section(g,list,on);}).join('')+(showPlaces?communities():'');
  $('people-grid').innerHTML=html||'<p class="empty">No one matches these filters. <button type="button" class="btn" data-clear-all>Clear filters</button></p>';
  preview(list);
  syncURL();}
 function toggle(k,v){var a=state.sel[k],i=a.indexOf(v);if(i>-1)a.splice(i,1);else a.push(v);render();
  var again=Array.prototype.find.call(document.querySelectorAll('#people-filters [data-facet="'+k+'"]:not([tabindex])'),function(b){return b.dataset.value===v;});if(again)again.focus({preventScroll:true});}
 function clearAll(){KEYS.forEach(function(k){state.sel[k]=[];});state.q='';$('people-query').value='';render();}
 $('people-filters').addEventListener('click',function(ev){var p=ev.target.closest('[data-pane]');if(p){pane=p.dataset.pane;finder();$('people-filters').querySelector('[data-pane="'+pane+'"]').focus();return;}
  if(ev.target.closest('[data-more-places]')){moreCountries=!moreCountries;finder();$('people-filters').querySelector('[data-more-places]').focus();return;}
  var b=ev.target.closest('[data-facet]');if(b)toggle(b.dataset.facet,b.dataset.value);});
 if($('find-preview'))$('find-preview').addEventListener('click',function(ev){if(ev.target.closest('[data-see]')){ev.preventDefault();$('people-grid').scrollIntoView();return;}if(!ev.target.closest('[data-another]'))return;var list=all.filter(function(x){return ok(x,null);}),st=list.filter(function(x){return x.story&&x.p.status==='published'&&x!==shown;}),from=st.length?st:list.filter(function(x){return x!==shown;});shown=from[Math.floor(Math.random()*from.length)];preview(list);$('find-preview').querySelector('[data-another]').focus();});
 $('people-active').addEventListener('click',function(ev){var b=ev.target.closest('[data-facet]');if(b){toggle(b.dataset.facet,b.dataset.value);return;}
  if(ev.target.id==='people-clear')clearAll();
  if(ev.target.id==='people-link'){var t=ev.target,done=function(){t.textContent='Link copied';setTimeout(function(){t.textContent='Copy link to this view';},1800);};if(navigator.clipboard)navigator.clipboard.writeText(location.href).then(done,function(){prompt('Copy this link',location.href);});else prompt('Copy this link',location.href);}});
 $('people-grid').addEventListener('click',function(ev){if(ev.target.closest('[data-clear-all]')){clearAll();return;}
  var more=ev.target.closest('[data-show-section]');if(more){var id=more.dataset.showSection,had=document.querySelectorAll('#'+id+' .person').length;open[id]=true;render();var next=document.querySelectorAll('#'+id+' .person')[had],to=next&&next.querySelector('h3 a,summary');if(to)to.focus();}});
 var qt;$('people-query').addEventListener('input',function(){clearTimeout(qt);qt=setTimeout(function(){state.q=$('people-query').value.trim();render();},120);});
 $('people-sort').addEventListener('change',function(){state.sort=$('people-sort').value;render();});
 render();
 if(location.hash.length>1){var at=location.hash.slice(1),t=document.getElementById({stories:'survivors',voices:'advocates',exposed:'whistleblowers'}[at]||at);if(t)t.scrollIntoView();}
}
function transparency(){
 var actual=evs.filter(function(e){return !theory(e)&&!good(e);}),claims=evs.filter(theory),positives=evs.filter(good),pub=evs.filter(function(e){return e.status==='published';}),review=evs.length-pub.length;
 var withPrimary=evs.filter(function(e){return (e.sources||[]).some(function(s){return s.tier===1;});}).length;
 // The totals come from the file the Evidence Vault's front page is stamped from (build_pages.py), so the two pages cannot disagree.
 var archiveSources=evs.flatMap(function(e){return e.sources||[];}),citations=stats?stats.citations:archiveSources.length,archived=stats?stats.archived_citations:archiveSources.filter(function(s){return !!s.archived_url;}).length,coverage={};
 actual.forEach(function(e){country(e).forEach(function(c){coverage[c]=(coverage[c]||0)+1;});});
 function stat(n,t,d){return '<div class="stat"><div class="number">'+n.toLocaleString()+'</div><div class="metric-name">'+t+'</div><div class="small">'+d+'</div></div>';}
 function bar(n,label,max){return '<div class="bar-row"><span>'+esc(label)+'</span><div class="bar-small" aria-hidden="true"><i style="width:'+Math.round(n/Math.max(max,1)*100)+'%"></i></div><span class="num">'+n+'</span></div>';}
 var recent=evs.filter(function(e){return (e.changelog||[]).length;}).flatMap(function(e){return e.changelog.map(function(x){return {id:e.id,title:e.title,date:x.date};});}).filter(function(x){return x.date;}).sort(function(a,b){return String(b.date).localeCompare(String(a.date));}).slice(0,8);
 var h='<div class="stats">'+stat(evs.length,'Indexed records','All categories, including the Claims Observatory and Acts of Humanity')+stat(pub.length,'Published','Editorial status in the data')+stat(review,'Under review','Not cleared for publication')+'</div>';
 h+='<div class="dashboard-grid"><div class="panel"><h3>Editorial progress</h3><div class="progress-track" role="progressbar" aria-label="Published records" aria-valuemin="0" aria-valuemax="'+evs.length+'" aria-valuenow="'+pub.length+'"><div style="width:'+(100*pub.length/Math.max(evs.length,1)).toFixed(1)+'%"></div></div><p><strong>'+pub.length+' of '+evs.length+'</strong> records published under the recorded status. Publication is distinct from evidence strength.</p>'+bar(actual.length,'History',evs.length)+bar(claims.length,'Claims Observatory',evs.length)+bar(positives.length,'Acts of Humanity',evs.length)+'</div><div class="panel"><h3>Documentation coverage</h3>'+bar(withPrimary,'With primary source',evs.length)+bar(archived,'Archived source links',citations)+'<p class="small">'+citations.toLocaleString()+' source citations; '+archived.toLocaleString()+' include archived links. Citations may refer to the same document. Presence of a link is not a verification result.</p><p class="small">'+people.length+' personal stories · '+people.filter(function(p){return p.status==='published';}).length+' published.</p></div></div>';
 h+='<section class="content-section dashboard-grid"><div class="panel"><h3>Evidence labels</h3>'+Object.keys(labels).map(function(k){return bar(evs.filter(function(e){return e.evidence_strength===k;}).length,labels[k],evs.length);}).join('')+'<p class="small"><a href="methodology.html">Read the label definitions.</a></p></div><div class="panel"><h3>Geographic coverage</h3><p><strong>'+Object.keys(coverage).length+'</strong> country or territory labels in historical records. Multi-country records appear in more than one grouping.</p>'+Object.keys(coverage).sort(function(a,b){return coverage[b]-coverage[a]||a.localeCompare(b);}).slice(0,8).map(function(c){return bar(coverage[c],c,evs.length);}).join('')+'<p class="small">This is archive coverage, not a comparative measure of atrocities or harm.</p></div></section>';
 var imageCount=evs.filter(function(e){return (media[e.id]||[]).some(function(m){return m.src&&m.credit&&m.link&&m.alt;});}).length;
 var individualized=window.OAResearch?evs.filter(OAResearch.hasSpecificDescription).length:0;
 h+='<section class="content-section panel"><h3>Catalogue completeness</h3><p class="small">These counts indicate catalogue coverage, not factual review or image availability. A missing image is never replaced with fabricated evidence.</p>'+bar(imageCount,'Attributed archival imagery',evs.length)+bar(individualized,'Individual record descriptions',evs.length)+'<p class="small">'+(evs.length-imageCount)+' records still need catalogued imagery; '+(evs.length-individualized)+' use a sentence or two from the record itself.</p></section>';
 h+='<section class="content-section panel"><h3>Recent recorded revisions</h3><p class="small">Dates are drawn from record change logs, not independently checked timestamps.</p>'+recent.map(function(r){return '<div class="queue-row"><div><a href="'+eventURL(r)+'">'+esc(r.title)+'</a></div><aside>'+esc(r.date)+'</aside></div>';}).join('')+'</section>';
 $('transparency-content').innerHTML=h;
 // A subject moves out of the open list once data/research-queue.json names the record that covers it.
 var byId={};evs.forEach(function(e){byId[e.id]=e;});
 var links=function(ids){return (ids||[]).map(function(id){return byId[id];}).filter(Boolean).map(function(e){return '<a href="'+eventURL(e)+'">'+esc(e.title)+'</a>'+(e.status==='published'?'':' (under review)');}).join(' · ');};
 var done=queue.filter(function(q){return links(q.records);}),todo=queue.filter(function(q){return !links(q.records);});
 var row=function(q,text){return '<div class="queue-row"><div><h3>'+esc(q.title)+'</h3><p>'+text+'</p></div><aside>'+esc(q.region)+'</aside></div>';};
 $('research-queue').innerHTML='<p class="small">'+todo.length+' subjects still to research. None is presented as a verified new record until separately researched.</p>'+todo.map(function(q){var near=links(q.related);return row(q,esc(q.scope)+(q.source_lead?' · <a href="'+esc(q.source_lead)+'" target="_blank" rel="noopener">Source lead ↗</a>':' · Source discovery needed')+(near?'<br><span class="small">Related records: '+near+'</span>':''));}).join('')+
  (done.length?'<h3 id="agenda-done">Now in the archive</h3><p class="small">'+done.length+' subjects from this agenda have a record of their own.</p>'+done.map(function(q){return row(q,links(q.records));}).join(''):'');
}
// The Vault's list and the People page need only the light copy of the records, a fifth of the size (scripts/build_events_list.py). Theia reads the full texts when someone searches.
var LIGHT=page==='library'||page==='people';
if(!sendLeaderLinksOn())Promise.all([get(LIGHT?'data/events-list.json':'data/events.json',true),get('data/good.json',true),get('data/expansion.json'),get('data/people.json'),get('data/collections.json'),get('data/research-queue.json'),get('data/current-patches.json'),get('data/portraits.json'),get('data/collection-guides.json'),['library','collections','now','progress','transparency'].includes(page)?get('data/media.json'):Promise.resolve(null),page==='people'?get('data/leaders.json'):Promise.resolve(null),page==='people'?get('data/people-tags.json'):Promise.resolve(null),['library','collections','now','progress'].includes(page)?get('data/vault-tags.json'):Promise.resolve(null),page==='people'?get('data/people-groups.json',true):Promise.resolve(null),page==='library'?get('data/serial-killers.json'):Promise.resolve(null),page==='transparency'?get('data/archive-stats.json'):Promise.resolve(null)]).then(function(r){
 var seen=new Set();evs=asArray(r[0],'events').concat(asArray(r[1],'events'),asArray(r[2],'events')).filter(function(e){if(!e||!e.id||!e.type||seen.has(e.id))return false;seen.add(e.id);return true;});
 var patches=r[6]&&(r[6].patches||r[6])||{};evs.forEach(function(e){var p=patches[e.id];if(!p)return;if(p.current)e.current=p.current;if(p.court)e.court=p.court;if(p.sources_add){e.sources=e.sources||[];p.sources_add.forEach(function(s){if(!e.sources.some(function(x){return x.id===s.id;}))e.sources.push(s);});}});
 people=asArray(r[3],'people');collections=asArray(r[4],'collections');queue=asArray(r[5],'queue');portraits=r[7]||{};guides=r[8]||{};media=(r[9]&&r[9].events)||{};window.__oaLeaders=r[10];window.__oaPeopleTags=r[11];window.__oaPeopleGroups=r[13];stats=r[15]&&r[15].citations?r[15]:null;if(r[14]&&r[14].cases)murders=r[14];if(r[12]&&r[12].justice)tags=r[12];
 if(['library','now','progress'].includes(page))library();else if(page==='collections')showCollections();else if(page==='people')showPeople();else if(page==='transparency')transparency();
}).catch(function(e){var target=$('library-results')||$('collection-grid')||$('people-grid')||$('transparency-content');var waiting=$('collection-detail');if(waiting)waiting.hidden=true;if(target)target.innerHTML='<p class="empty">Archive data could not be loaded. <a href="events/index.html">Open the original text index</a> or try refreshing.</p>';console.error(e);});
})();
