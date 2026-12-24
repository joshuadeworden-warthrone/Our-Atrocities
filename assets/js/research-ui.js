/* Data-driven research library: no tracking, no new historical claims. */
(function(){
'use strict';
var $=function(id){return document.getElementById(id);};
var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
var page=document.currentScript.dataset.page, evs=[], people=[], collections=[], queue=[], portraits={},guides={},media={};
var labels={established:'Established','well-documented':'Well documented',contested:'Contested',unproven:'Unproven claim',disproven:'Disproven claim'};
var types={'genocide':'Genocide','massacre':'Massacre','war-crime':'War crime','torture-detention':'Torture and detention abuse','forced-removal':'Forced removal and internment','enslavement-forced-labor':'Enslavement and forced labor','repression':'Repression','famine':'Famine','covert-intervention':'Covert intervention','protest-resistance':'Protest and resistance','covert-program':'Covert program','human-experimentation':'Human experimentation','conquest-occupation':'Conquest and occupation','rights-law':'Rights and laws','welfare-opportunity':'Welfare and opportunity','humanitarian-aid':'Humanitarian aid','environment-health':'Environment and health','redress-apology':'Redress and apology','justice-accountability':'Justice and accountability','science-security':'Science and security'};
var normalize=function(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();};
var theory=function(e){return ['unproven','disproven'].includes(e.evidence_strength);};
var good=function(e){return ['positive','good'].includes(e.kind);};
var covert=function(e){return !theory(e)&&!good(e)&&([e.type.primary].concat(e.type.secondary||[]).some(function(t){return ['covert-program','covert-intervention','human-experimentation'].includes(t);})||e.corporate||!!e.theory);};
var country=function(e){return String(e.location&&e.location.country||'').split(';').map(function(s){return s.trim();}).filter(Boolean);};
var year=function(e){var m=String(e.date&&e.date.start||'').match(/^-?\d+/);return m?Number(m[0]):null;};
var status=function(e){return e.status==='published'?'Published':'Under review';};
var eventURL=function(e){return 'events/'+encodeURIComponent(e.id)+'.html';};
var mapURL=function(e){return 'atlas.html#event='+encodeURIComponent(e.id);};
function get(path,required){return fetch(path).then(function(r){if(!r.ok)throw new Error(path);return r.json();}).catch(function(e){if(required)throw e;return null;});}
function asArray(x,k){return Array.isArray(x)?x:(x&&x[k])||[];}
function collectionHas(e,c){
 if(!c)return true;if(c.id==='claims')return theory(e);if(theory(e))return false;
 var ty=[e.type.primary].concat(e.type.secondary||[]),key=normalize(e.id+' '+e.title);
 return (c.types||[]).some(function(t){return ty.includes(t);})||(c.keywords||[]).some(function(k){return key.includes(normalize(k));});
}
function categoryHas(e,c){if(!c)return true;if(c==='claims')return theory(e);if(c==='covert')return covert(e);if(c==='good')return good(e);if(c==='now')return !!(e.current&&e.current.status);return !theory(e)&&!good(e);}
function option(select,value,label){var o=document.createElement('option');o.value=value;o.textContent=label||value;select.appendChild(o);}
function periodHas(e,p){if(!p)return true;var y=year(e),ranges={ancient:[-99999,1499],early:[1500,1799],1800:[1800,1899],1900:[1900,1945],cold:[1946,1991],modern:[1992,99999]};return y!==null&&ranges[p]&&y>=ranges[p][0]&&y<=ranges[p][1];}
var tags={justice:{},topic:{}};
var saved=new Set(), currentPage=1, layout='grid', pageSize=24;
var categoryName=function(e){return theory(e)?'Claim check':good(e)?'Acts of Humanity':types[e.type.primary]||e.type.primary;};
function countSources(e){var src=e.sources||[];return {total:src.length,primary:src.filter(function(s){return s.tier===1;}).length,archived:src.filter(function(s){return !!s.archived_url;}).length};}
function searchText(e){
 var sections=e.sections||{},flatten=function(x){return typeof x==='string'?x:Array.isArray(x)?x.map(flatten).join(' '):x&&typeof x==='object'?Object.values(x).map(flatten).join(' '):'';};
 return normalize([e.title,e.id,(e.location||{}).name,country(e).join(' '),(e.responsible||[]).map(function(r){return r.party;}).join(' '),types[e.type.primary],flatten(sections),(e.sources||[]).map(function(x){return [x.publisher,x.title].join(' ');}).join(' ')].join(' '));
}
// With no search, published history comes first, then acts of humanity, then claim checks.
function relevance(e,q){if(!q)return (e.status==='published'?4:0)-(theory(e)?3:good(e)?1:0);var t=normalize(e.title),w=q.split(/\s+/);return (t===q?100:0)+(t.includes(q)?30:0)+w.filter(function(x){return t.includes(x);}).length*8+(e.status==='published'?2:0);}
function picture(p,full){var m=portraits[p.id];if(!m)return '<div class="person-portrait portrait-missing" aria-label="Portrait not yet cleared"><span>Portrait pending</span></div>';
 return '<figure class="person-portrait"><img src="'+esc(m.src)+'" alt="'+esc(m.alt)+'" loading="lazy" referrerpolicy="no-referrer" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span hidden class="portrait-missing">Image unavailable</span><figcaption><a href="'+esc(m.link)+'" target="_blank" rel="noopener">'+esc(m.credit)+'</a> · '+(m.license_url?'<a href="'+esc(m.license_url)+'" target="_blank" rel="noopener">'+esc(m.license)+'</a>':esc(m.license))+'</figcaption></figure>';}
function sectionLabel(id){return {'history':'History','covert':'Secrets Exposed','claims':'Claims Observatory','good':'Acts of Humanity','now':'Now'}[id]||'All records';}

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
function card(e){
 var c=countSources(e),kind=categoryName(e),current=e.current&&e.current.status;var description=window.OAResearch&&window.OAResearch.describeRecord?window.OAResearch.describeRecord(e):'Explore the historical context and supporting evidence.';
 return '<article class="record-card">'+recordImage(e)+'<div class="record-header"><div class="record-kind">'+esc(kind)+'</div><button class="save" data-save="'+esc(e.id)+'" aria-label="'+(saved.has(e.id)?'Remove saved record':'Save to research workspace')+'" title="Save or remove this record in your private research workspace on this device" aria-pressed="'+saved.has(e.id)+'">'+(saved.has(e.id)?'Saved ✓':'Save record')+'</button></div><div><h3><a href="'+eventURL(e)+'">'+esc(e.title)+'</a></h3><p class="record-summary" title="'+esc(description)+'">'+esc(description)+'</p><div class="record-date">'+esc((e.date||{}).display||'')+' · '+esc(country(e).join(', '))+'</div>'+(current?'<div class="current-meta">Recorded update: '+esc(e.current.as_of||'Date not recorded')+'</div>':'')+((e.came_out&&window.OAResearch)||tags.justice[e.id]?'<div class="oa-outs">'+(e.came_out&&window.OAResearch?OAResearch.outTags(e):'')+(tags.justice[e.id]?outcomes(e):'')+'</div>':'')+'</div><div class="record-bottom"><span class="chip '+(e.status==='published'?'published':'review')+'">'+status(e)+'</span><span class="chip '+(theory(e)?'claim':'')+'">'+esc(labels[e.evidence_strength]||'Not assessed')+'</span><span class="small">'+c.total+' citations · '+c.primary+' primary'+(c.archived?' · '+c.archived+' archived':'')+'</span></div><div class="record-actions"><a class="read-record" href="'+eventURL(e)+'">Read record ↗</a><a href="'+mapURL(e)+'">On globe</a><button class="citation-copy" data-citation="'+esc(e.id)+'" title="Copy formatted citation including the direct record link">Copy citation</button></div></article>';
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
function library(){
 var filters=['collection','category','country','period','evidence','status','source','saved'];
 var R=window.OAResearch,tr=R?R.tr:function(en){return en;},top=document.querySelector('.library-top-tools');if(top){var work=document.createElement('a');work.className='btn';work.href='workspace.html';work.textContent=tr('Research workspace','Espacio de investigación');work.title=tr('Open your saved records, sources and research notes','Abrir registros, fuentes y notas guardados');top.appendChild(work);
 if(R){var language=document.createElement('label');language.className=page==='library'?'collection-language library-language-control':'collection-language';language.innerHTML=page==='library'?'<span class="library-language-label">'+tr('Language','Idioma')+'</span><span class="library-language-field"><select aria-label="'+tr('Research interface language','Idioma de la interfaz')+'"><option value="en">English</option><option value="es">Español</option></select><span class="library-language-chevron" aria-hidden="true"></span></span>':'Language / Idioma <select aria-label="Research interface language"><option value="en">English</option><option value="es">Español</option></select>';language.querySelector('select').value=R.lang();language.addEventListener('change',function(e){if(R.write(R.keys.lang,e.target.value))location.reload();});if(page==='library')top.insertBefore(language,$('copy-library-view'));else top.appendChild(language);}}
 if(R&&R.lang()==='es'){
  var translations={'All records':'Todos los registros','History':'Historia','Secrets Exposed':'Secretos revelados','Claims Observatory':'Observatorio de afirmaciones','Acts of Humanity':'Actos de humanidad','Now':'Ahora','Copy view link':'Copiar enlace','Filters':'Filtros','Refine results':'Refinar resultados','Collection':'Colección','Record category':'Categoría','Country':'País','Historical period':'Período histórico','Evidence strength':'Solidez de la evidencia','Editorial review':'Revisión editorial','Source availability':'Disponibilidad de fuentes','Saved records':'Registros guardados','All collections':'Todas las colecciones','All categories':'Todas las categorías','All countries':'Todos los países','All periods':'Todos los períodos','Grid':'Cuadrícula','Table':'Tabla','Previous':'Anterior','Next':'Siguiente','Search the archive':'Buscar en el archivo','Search':'Buscar','Sort':'Ordenar','Reset filters':'Restablecer filtros','View results':'Ver resultados','Published':'Publicado','Under review':'En revisión','Any status':'Cualquier estado','Relevance / published first':'Relevancia / publicados primero','Name A–Z':'Nombre A–Z','Oldest first':'Más antiguos','Newest first':'Más recientes','Recently checked':'Revisados recientemente','Recently recorded update':'Actualización reciente'};
  document.querySelectorAll('.library-top-tools button,#library-filter-label,#library-filter-done,.filter-panel h2,.filter-panel option,.filter-caption,.result-bar label,.result-bar option,.result-bar button,.pagination button,#mobile-filters,#filters-reset,.theia-identity span,.searchbar button').forEach(function(el){if(el.classList.contains('filter-caption')){Array.from(el.childNodes).filter(function(n){return n.nodeType===3;}).forEach(function(n){var t=n.textContent.trim();if(translations[t])n.textContent=translations[t];});}else if(el.id!=='mobile-filters'||!el.classList.contains('library-filter-trigger'))if(translations[el.textContent.trim()])el.textContent=translations[el.textContent.trim()];});
  $('library-query').placeholder='Pregunte a Theia o busque registros…';
  var title=document.querySelector('.hero h1');if(title&&page==='library')title.textContent='Bóveda de evidencias';
 }

 var defaults=page==='now'?'now':page==='progress'?'good':'';
 // Every main category can be narrowed by its own tags. Each tag of the first two rests on words quoted from the record.
 var facets=[
  {k:'out',cat:'covert',title:tr('How it came out','Cómo salió a la luz'),any:tr('Any way','Cualquiera'),opts:R?R.cameOut:[],has:cameBy},
  {k:'justice',cat:'history',title:tr('What happened to those responsible','Qué pasó con los responsables'),any:tr('Any outcome','Cualquier resultado'),opts:justice(tr),has:function(e,x){return (tags.justice[e.id]||[]).some(function(t){return t.how===x;});}},
  {k:'label',cat:'claims',title:tr('Has a part rated','Tiene una parte calificada como'),any:tr('Any rating','Cualquiera'),opts:[['disproven',tr('Disproven','Refutado'),tr('Evidence shows that part is false','La evidencia muestra que esa parte es falsa')],['unproven',tr('Unproven','Sin pruebas'),tr('No evidence shows that part is true','Ninguna prueba muestra que esa parte sea cierta')],['contested',tr('Contested','En disputa'),tr('Qualified people still disagree about that part','Los expertos aún no se ponen de acuerdo')],['well-documented',tr('Well documented','Bien documentado'),tr('Strong records support that part','Registros sólidos respaldan esa parte')],['established',tr('Established','Establecido'),tr('That part is true','Esa parte es cierta')]],has:function(e,x){return e.evidence_strength===x||(e.claims||[]).some(function(c){return c.label===x;});}},
  {k:'topic',cat:'claims',title:tr('What it is about','De qué trata'),any:tr('Any topic','Cualquier tema'),opts:[['secret-groups',tr('Secret groups','Grupos secretos')],['governments',tr('Governments','Gobiernos')],['science-health',tr('Science and health','Ciencia y salud')],['space-aliens',tr('Space and aliens','Espacio y extraterrestres')],['ancient',tr('Ancient history','Historia antigua')],['deaths-mysteries',tr('Deaths and mysteries','Muertes y misterios')]],has:function(e,x){return (tags.topic[e.id]||[]).includes(x);}},
  {k:'checked',cat:'claims',title:tr('Independently verified','Verificado de forma independiente'),any:tr('Any answer','Cualquiera'),opts:[['yes',tr('Yes','Sí'),tr('Someone with no stake in the claim has confirmed the main facts','Alguien ajeno a la afirmación ha confirmado los hechos principales')],['partly',tr('Partly','En parte'),tr('Some main facts rest on a party to the claim, or on one source','Algunos hechos dependen de una de las partes o de una sola fuente')],['no',tr('Not yet','Todavía no'),tr('The main facts come from one side, or there is nothing yet to check','Los hechos vienen de una sola parte, o aún no hay nada que comprobar')]],has:function(e,x){return ((e.record||{}).inquiry||{}).independent===x;}},
  {k:'kind',cat:'good',title:tr('The kind of good','El tipo de bien'),any:tr('Any kind','Cualquiera'),opts:[['rights-law',tr('Rights','Derechos')],['justice-accountability',tr('Justice','Justicia')],['environment-health',tr('Health and nature','Salud y naturaleza')],['welfare-opportunity',tr('Schools, jobs and support','Escuelas, empleo y apoyo')],['humanitarian-aid',tr('Rescue and aid','Rescate y ayuda')],['science-security',tr('Science and safety','Ciencia y seguridad')],['redress-apology',tr('Apology and repair','Disculpa y reparación')]],has:function(e,x){return e.type.primary===x||(e.type.secondary||[]).includes(x);}}
 ],after=$('library-categories'),afterField=$('filter-category').closest('label');
 facets.forEach(function(t){
  t.field=document.createElement('label');t.field.innerHTML='<span class="filter-caption">'+t.title+'</span><select id="filter-'+t.k+'"><option value="">'+t.any+'</option>'+t.opts.map(function(w){return '<option value="'+w[0]+'">'+esc(w[1])+'</option>';}).join('')+'</select>';
  afterField.after(t.field);afterField=t.field;filters.splice(filters.indexOf('country'),0,t.k);
  t.bar=document.createElement('div');t.bar.className='library-out';t.bar.id='library-'+t.k;t.bar.setAttribute('role','group');t.bar.setAttribute('aria-label',t.title);after.after(t.bar);after=t.bar;
  t.bar.addEventListener('click',function(ev){var b=ev.target.closest('button');if(!b)return;var s=$('filter-'+t.k),v=b.dataset[t.k];s.value=s.value===v?'':v;render(true);var again=t.bar.querySelector('[data-'+t.k+'="'+v+'"]');if(again)again.focus();});
 });
 // The seven questions, above the results when the Claims Observatory is open.
 var claimsNote=null;
 if(page==='library'){
  claimsNote=document.createElement('details');claimsNote.className='claims-note';claimsNote.id='claims-note';claimsNote.hidden=true;
  claimsNote.innerHTML='<summary>'+tr('Every claim here answers the same seven questions','Cada afirmación responde a las mismas siete preguntas')+'</summary><ol>'+[
   ['What exactly is being claimed?','¿Qué se afirma exactamente?'],['Where did the claim come from?','¿De dónde viene la afirmación?'],['What evidence is offered in support?','¿Qué pruebas se ofrecen a favor?'],['What evidence goes against it?','¿Qué pruebas hay en contra?'],['What has been independently verified?','¿Qué se ha verificado de forma independiente?'],['What is missing?','¿Qué falta?'],['What would change this assessment?','¿Qué cambiaría esta evaluación?']
  ].map(function(q){return '<li>'+tr(q[0],q[1])+'</li>';}).join('')+'</ol><p>'+tr('A claim is not false because it is a theory, and not credible because it is popular. The same standard applies whoever is accused.','Una afirmación no es falsa por ser una teoría, ni creíble por ser popular. Se aplica la misma norma sin importar a quién se acuse.')+' <a href="methodology.html#claims">'+tr('How we investigate a claim','Cómo investigamos una afirmación')+'</a></p>';
  after.after(claimsNote);
 }
 var index=new Map(evs.map(function(e){return [e.id,searchText(e)];}));

 collections.forEach(function(c){option($('filter-collection'),c.id,c.title);});
 Array.from(new Set(evs.flatMap(country))).sort().forEach(function(c){option($('filter-country'),c);});
 Object.keys(labels).forEach(function(k){option($('filter-evidence'),k,labels[k]);});
 var url=new URLSearchParams(location.search);
 filters.forEach(function(k){if(url.has(k))$('filter-'+k).value=url.get(k);});
 if(defaults&&!url.has('category'))$('filter-category').value=defaults;
 if(url.get('layout')==='table')layout='table';
 ['grid','table'].forEach(function(k){$('library-'+k).setAttribute('aria-pressed',String(k===layout));});
 currentPage=Math.max(1,parseInt(url.get('page')||'1',10)||1);

 $('library-query').value=url.get('q')||'';
 if(url.has('sort'))$('library-sort').value=url.get('sort');else if(page==='now')$('library-sort').value='updates';
 var renderVersion=0;
 // On the home page a search puts the results straight under the search box. They stay there until the reader goes back to the front page.
 function showResults(){if(page!=='library')return;var root=document.documentElement;if(!root.classList.contains('vault-browsing')){root.classList.add('vault-browsing');window.scrollTo(0,0);}}
 async function render(reset){
  var version=++renderVersion;
  if(reset)currentPage=1;
  var q=normalize($('library-query').value.trim()),c=collections.find(function(x){return x.id===$('filter-collection').value;}),f={};
  filters.forEach(function(k){f[k]=$('filter-'+k).value;});
  facets.forEach(function(t){
   var on=t.cat===f.category;t.field.hidden=t.bar.hidden=!on;if(!on){f[t.k]=$('filter-'+t.k).value='';return;}
   t.bar.innerHTML='<span>'+t.title+'</span>'+t.opts.map(function(w){var n=evs.filter(function(e){return categoryHas(e,t.cat)&&t.has(e,w[0]);}).length;return n?'<button type="button" data-'+t.k+'="'+w[0]+'" class="is-'+w[0]+'" aria-pressed="'+(f[t.k]===w[0])+'"'+(w[2]?' title="'+esc(w[2])+'"':'')+'>'+esc(w[1])+' <small>'+n+'</small></button>':'';}).join('');
  });
  var results=evs.filter(function(e){
   var hay=index.get(e.id),src=countSources(e);
   return collectionHas(e,c)&&categoryHas(e,f.category)&&facets.every(function(t){return !f[t.k]||t.has(e,f[t.k]);})&&(!f.country||country(e).includes(f.country))&&periodHas(e,f.period)&&(!f.evidence||e.evidence_strength===f.evidence)&&(!f.status||(f.status==='published'?e.status==='published':e.status!=='published'))&&(!f.source||(f.source==='primary'?src.primary>0:f.source==='archived'?src.archived>0:src.total===0))&&(!f.saved||saved.has(e.id));
  });
  var searchRanks=new Map();
  if(q){
   showResults();
   $('library-count').textContent='Theia is searching…';
   try{
    if(!window.Theia||!window.Theia.searchScoped)throw new Error('Search engine unavailable');
    var ids=await window.Theia.searchScoped($('library-query').value,results.map(function(e){return e.id;}));ids.forEach(function(id,i){searchRanks.set(id,i);});
    results=results.filter(function(e){return searchRanks.has(e.id);});
   }catch(err){results=results.filter(function(e){return q.split(/\s+/).every(function(w){return index.get(e.id).includes(w);});});}
   if(version!==renderVersion)return;
  }
  var sort=$('library-sort').value;
  results.sort(function(a,b){if(sort==='updates')return String((b.current||{}).as_of||'').localeCompare(String((a.current||{}).as_of||''))||a.title.localeCompare(b.title);if(sort==='relevance')return q&&searchRanks.size?searchRanks.get(a.id)-searchRanks.get(b.id):relevance(b,q)-relevance(a,q)||a.title.localeCompare(b.title);if(sort==='oldest'||sort==='newest')return ((year(a)||0)-(year(b)||0))*(sort==='newest'?-1:1)||a.title.localeCompare(b.title);if(sort==='checked')return String(b.last_checked||'').localeCompare(String(a.last_checked||''))||a.title.localeCompare(b.title);return a.title.localeCompare(b.title);});
  var pages=Math.max(1,Math.ceil(results.length/pageSize));currentPage=Math.min(currentPage,pages);
  $('library-count').textContent=results.length+' '+(results.length===1?tr('record','registro'):tr('records','registros'))+(c?' · '+c.title:'');
  var active=$('active-filters');active.innerHTML=filters.filter(function(k){return !!f[k];}).map(function(k){var select=$('filter-'+k),label=select.options[select.selectedIndex].textContent;return '<button type="button" data-clear="'+k+'" class="filter-chip">'+esc(label)+' <span aria-hidden="true">×</span></button>';}).join('')+(q?'<button type="button" class="filter-chip" data-clear="q">Search: '+esc($('library-query').value)+' ×</button>':'');
  var indicator=$('library-filter-count');if(indicator){var n=filters.filter(function(k){return !!f[k];}).length;indicator.textContent=n;indicator.hidden=!n;}
  if(claimsNote)claimsNote.hidden=f.category!=='claims';
  document.querySelectorAll('[data-library-category]').forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.libraryCategory===f.category));});

  $('library-results').classList.toggle('table-view',layout==='table');
  $('library-results').innerHTML=results.length?results.slice((currentPage-1)*pageSize,currentPage*pageSize).map(card).join(''):'<p class="empty">No matching records in this archive. Try broader filters or suggest a new record.</p>';
  bindRecordImages($('library-results'));
  $('library-page').textContent=tr('Page','Página')+' '+currentPage+' / '+pages;
  $('library-prev').disabled=currentPage===1;$('library-next').disabled=currentPage===pages;
  var p=new URLSearchParams();if(defaults&&!f.category)p.set('category','');if($('library-query').value.trim())p.set('q',$('library-query').value.trim());filters.forEach(function(k){if(f[k])p.set(k,f[k]);});if(sort!=='relevance')p.set('sort',sort);if(layout!=='grid')p.set('layout',layout);if(currentPage>1)p.set('page',String(currentPage));history.replaceState(null,'',location.pathname+(p.size?'?'+p.toString():''));
 }
 ['library-sort'].concat(filters.map(function(k){return 'filter-'+k;})).forEach(function(id){$(id).addEventListener('change',function(){render(true);});});
 $('library-search').addEventListener('submit',function(e){e.preventDefault();render(true);});
 var timer; $('library-query').addEventListener('input',function(){clearTimeout(timer);timer=setTimeout(function(){render(true);},180);});
 $('filters-reset').addEventListener('click',function(){filters.forEach(function(k){$('filter-'+k).value='';});$('filter-category').value=defaults;$('library-query').value='';$('library-sort').value='relevance';render(true);});
 $('active-filters').addEventListener('click',function(ev){var b=ev.target.closest('[data-clear]');if(!b)return;if(b.dataset.clear==='q')$('library-query').value='';else $('filter-'+b.dataset.clear).value='';render(true);});
 $('library-categories').addEventListener('click',function(ev){var b=ev.target.closest('[data-library-category]');if(!b)return;$('filter-category').value=b.dataset.libraryCategory;render(true);});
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

 ['grid','table'].forEach(function(k){$('library-'+k).addEventListener('click',function(){layout=k;['grid','table'].forEach(function(m){$('library-'+m).setAttribute('aria-pressed',String(k===m));});render(false);});});
 $('library-prev').addEventListener('click',function(){currentPage--;render(false);$('library-count').scrollIntoView({block:'start'});});
 $('library-next').addEventListener('click',function(){currentPage++;render(false);$('library-count').scrollIntoView({block:'start'});});
 $('library-results').addEventListener('click',function(ev){var cite=ev.target.closest('button[data-citation]');if(cite){var e=evs.find(function(x){return x.id===cite.dataset.citation;});if(e){var str='Our Atrocities. “'+e.title+'.” '+(e.date&&e.date.display||'')+'. '+(e.status==='published'?'Published record.':'Record under editorial review.')+' '+new URL(eventURL(e),document.baseURI).href;if(navigator.clipboard)navigator.clipboard.writeText(str).then(function(){cite.textContent='Copied';setTimeout(function(){cite.textContent='Copy citation';},1800);}).catch(function(){prompt('Copy citation',str);});else prompt('Copy citation',str);}return;}var b=ev.target.closest('button[data-save]');if(!b)return;var id=b.dataset.save;if(saved.has(id))saved.delete(id);else saved.add(id);try{localStorage.setItem('oa-saved-records',JSON.stringify(Array.from(saved)));}catch(e){}if($('filter-saved').value){render(false);}else{b.setAttribute('aria-pressed',String(saved.has(id)));b.textContent=saved.has(id)?'Saved ✓':'Save record';b.setAttribute('aria-label',saved.has(id)?'Remove saved record':'Save to research workspace');}});
 // A record remembers this view, so its "Back to results" link (record.js) returns to the same search, filters and card.
 var RETURN='oa-vault-return';
 document.addEventListener('click',function(ev){
  var a=ev.target.closest&&ev.target.closest('a[href^="events/"]');if(!a)return;
  var card=a.closest('.record-card'),spot=card||a;
  try{sessionStorage.setItem(RETURN,JSON.stringify({url:location.href.split('#')[0],record:a.getAttribute('href'),card:!!card,top:spot.getBoundingClientRect().top,y:scrollY}));}catch(e){}
 });
 function returnToCard(){
  var back=null,nav=(performance.getEntriesByType&&performance.getEntriesByType('navigation')[0]||{}).type;
  try{back=JSON.parse(sessionStorage.getItem(RETURN));}catch(e){}
  if(!back||back.url!==location.href.split('#')[0]||!(back.back||nav==='back_forward'))return;
  back.back=false;try{sessionStorage.setItem(RETURN,JSON.stringify(back));}catch(e){}
  var link=back.card&&Array.from(document.querySelectorAll('.record-card h3 a')).find(function(a){return a.getAttribute('href')===back.record;});
  if('scrollRestoration' in history)history.scrollRestoration='manual';
  window.scrollTo({top:link?link.closest('.record-card').getBoundingClientRect().top+scrollY-back.top:back.y,behavior:'instant'});
  if(link)link.focus({preventScroll:true});
  if('scrollRestoration' in history)setTimeout(function(){history.scrollRestoration='auto';},500);
 }
 render(false).then(returnToCard);
}
function showCollections(){
 var groups=[{title:'Systems and consequences',key:'systems',ids:['colonialism','labor','displacement','repression','mass-violence','famine','medical','environment']},{title:'Rights, resistance and repair',key:'rights',ids:['rights','justice','prevention','gender','disability']},{title:'Evidence and accountability',key:'evidence',ids:['documents','claims','press']}];
 var selected=new URLSearchParams(location.search).get('collection'),detail=collections.find(function(c){return c.id===selected;}),generation=0,activeGroup='';
 var members=new Map(collections.map(function(c){return [c.id,evs.filter(function(e){return collectionHas(e,c);})];}));
 var symbols={'colonialism':'⌖','labor':'⛓','displacement':'⇄','repression':'▥','mass-violence':'✦','famine':'◇','medical':'✚','environment':'⌘','rights':'⚖','justice':'§','prevention':'◎','gender':'≋','disability':'✧','documents':'▤','claims':'?','press':'▣'};
 function symbolHTML(id){return window.OAExhibitions&&window.OAExhibitions.icon?window.OAExhibitions.icon(id):esc(symbols[id]||'◆');}
 function stat(c){var list=members.get(c.id)||[],pub=list.filter(function(e){return e.status==='published';}).length;return {list:list,total:list.length,pub:pub};}
 function tile(c,group){var m=stat(c);return '<a class="collection collection-'+esc(group.key)+'" href="collections.html?collection='+encodeURIComponent(c.id)+'"><div class="collection-mark"><span class="collection-symbol" aria-hidden="true">'+symbolHTML(c.id)+'</span><span>'+m.total+' linked records</span></div><h3>'+esc(c.title)+'</h3><p>'+esc(c.description)+'</p><div class="collection-footer"><span class="collection-published"><i></i>'+m.pub+' published</span><span class="collection-open">Explore <span aria-hidden="true">→</span></span></div></a>';}
 if(detail&&window.OAExhibitions&&window.OAResearch){window.OAExhibitions.open({detail:detail,list:members.get(detail.id),guide:guides[detail.id],people:people,collections:collections,members:members,country:country,symbol:symbols[detail.id],categoryName:categoryName,labels:labels,searchText:searchText,recordImage:recordImage,bindRecordImages:bindRecordImages});return;}
 var g=$('collection-grid'),query=$('collection-query');
 var toolbar=document.createElement('div');toolbar.className='collection-toolbar';toolbar.innerHTML='<div class="collection-tabs" role="group" aria-label="Collection group"><button data-collection-group="" aria-pressed="true">All themes</button>'+groups.map(function(x){return '<button data-collection-group="'+x.key+'" aria-pressed="false">'+esc(x.title)+'</button>';}).join('')+'</div><span id="collection-match-count" role="status"></span>';
 g.before(toolbar);
 toolbar.addEventListener('click',function(ev){var b=ev.target.closest('[data-collection-group]');if(!b)return;activeGroup=b.dataset.collectionGroup;toolbar.querySelectorAll('button').forEach(function(a){a.setAttribute('aria-pressed',String(a===b));});render();});
 if(detail){
  var m=stat(detail),related=collections.filter(function(c){return c.id!==detail.id&&(members.get(c.id)||[]).some(function(e){return m.list.some(function(x){return x.id===e.id;});});}).slice(0,3);
  $('collection-detail').hidden=false;$('collection-detail').innerHTML='<a class="back-link" href="collections.html">← All collections</a><div class="collection-detail-heading"><span class="collection-symbol" aria-hidden="true">'+symbolHTML(detail.id)+'</span><div><h2>'+esc(detail.title)+'</h2><p>'+esc(detail.description)+'</p></div></div><div class="collection-detail-metrics"><div><strong>'+m.total+'</strong><span>Linked records</span></div><div><strong>'+m.pub+'</strong><span>Published</span></div><div><strong>'+(m.total-m.pub)+'</strong><span>Under review</span></div></div><div class="collection-detail-actions"><a class="btn primary" href="index.html?collection='+encodeURIComponent(detail.id)+'">Explore all records</a><a class="btn" href="index.html?collection='+encodeURIComponent(detail.id)+'&amp;status=published">Published only</a></div><details class="collection-method"><summary>How this collection is assembled</summary><p>Records are matched by topic categories and keywords. This is a connected archive view, not an exhaustive historical survey. Editorial review and evidence labels remain visible on individual records.</p></details>'+(related.length?'<div class="collection-related"><span>Related themes</span>'+related.map(function(c){return '<a href="collections.html?collection='+encodeURIComponent(c.id)+'">'+esc(c.title)+'</a>';}).join('')+'</div>':'');
  toolbar.querySelector('.collection-tabs').hidden=true;query.placeholder='Ask Theia about this collection…';
 }
 async function render(){
  var id=++generation,q=query.value.trim(),ids=null;
  if(q&&window.Theia&&window.Theia.searchScoped){
   $('collection-match-count').textContent='Theia is searching…';
   try{ids=new Map((await window.Theia.searchScoped(q,(detail?members.get(detail.id):evs).map(function(e){return e.id;}))).map(function(id,i){return [id,i];}));}catch(err){}
   if(id!==generation)return;
  }
  if(detail){
   var list=members.get(detail.id).filter(function(e){return e.status==='published'&&(!q||(ids?ids.has(e.id):searchText(e).includes(normalize(q))));}).sort(function(a,b){return ids?ids.get(a.id)-ids.get(b.id):(year(a)||0)-(year(b)||0)||a.title.localeCompare(b.title);});
   $('collection-match-count').textContent=list.length+' published records'+(list.length>12?' · previewing 12':'');g.className='result-list';g.innerHTML=list.slice(0,12).map(function(e){return '<article class="record-card"><div class="record-kind">'+esc(categoryName(e))+'</div><h3><a href="'+eventURL(e)+'">'+esc(e.title)+'</a></h3><div class="record-date">'+esc(e.date.display)+' · '+esc(country(e).join(', '))+'</div><div class="record-bottom"><span class="chip published">Published</span><span class="chip">'+esc(labels[e.evidence_strength]||'Not assessed')+'</span></div><div class="record-actions"><a href="'+eventURL(e)+'">Read record ↗</a><a href="'+mapURL(e)+'">On globe</a></div></article>';}).join('')||'<p class="empty">No published records match this search. Open the Evidence Vault to explore records under review.</p>';
   return;
  }
  var named={};if(q)window.Theia.rankList(q,collections.map(function(c){return {name:c.title,find:c.description,id:c.id};})).items.forEach(function(x){named[x.id]=1;});
  var count=0;g.className='collection-sections';g.innerHTML=groups.filter(function(group){return !activeGroup||activeGroup===group.key;}).map(function(group){
   var list=collections.filter(function(c){return group.ids.includes(c.id)&&(!q||named[c.id]||(ids&&members.get(c.id).some(function(e){return ids.has(e.id);})));});
   if(!list.length)return '';count+=list.length;return '<section class="collection-group"><h2>'+esc(group.title)+'</h2><div class="section-grid">'+list.map(function(c){return tile(c,group);}).join('')+'</div></section>';
  }).join('')||'<p class="empty">No matching collection.</p>';
  $('collection-match-count').textContent=count+' collections';
 }
 var timer;query.addEventListener('input',function(){clearTimeout(timer);timer=setTimeout(render,140);});render();
}
// Two pages share this code. Human Cost (people/index.html) holds survivors, victims and those who spoke up.
// Power and Accountability (power.html) holds presidents, officials, justices and world leaders.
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
 var POWER=page==='power';
 var leaders=asArray(window.__oaLeaders,'leaders'),TAGS=window.__oaPeopleTags||{groups:[],assign:{},sources:{}};
 var hay=function(p){return [p.name,p.role,p.office,p.party,p.term,p.life,p.summary,p.country].concat((p.good||[]).concat(p.bad||[],p.faults||[],p.disputed||[]).map(function(x){return x.text;})).join(' ');};
 var partyOf=function(l){var p=l.party||'';return /Democratic-Republican/.test(p)?'Democratic-Republican':/Whig/.test(p)?'Whig':/Federalist/.test(p)?'Federalist':/^Democratic|\/ Democratic/.test(p)?'Democratic':/Republican/.test(p)?'Republican':'Other';};
 var ERAS=[[1789,1828,'Founding (1789–1828)'],[1829,1860,'Expansion and slavery (1829–1860)'],[1861,1876,'Civil War and Reconstruction (1861–1876)'],[1877,1920,'Gilded Age and Progressive Era (1877–1920)'],[1921,1952,'Depression and World War II (1921–1952)'],[1953,1990,'Cold War (1953–1990)'],[1991,9999,'Since 1991']];
 var NOW=new Date().getFullYear();
 function years(s){return (String(s||'').match(/\b(1[6-9]\d\d|20\d\d)\b/g)||[]).map(Number);}
 function active(l){var y=years(l.kind==='president'?l.term:l.office);if(!y.length)y=years(l.life).map(function(v,i){return i?v:v+20;});if(!y.length)return null;return [Math.min.apply(null,y),y.length>1&&!/[–-]\s*$|present/.test(String(l.kind==='president'?l.term:l.office||''))?Math.max.apply(null,y):NOW];}
 var TIMES=[[0,1899,'Before 1900'],[1900,1945,'1900 to 1945'],[1946,1990,'1946 to 1990'],[1991,9999,'Since 1991']];
 var THEMES=[['genocide','Genocide'],['war','War and massacres'],['prison','Prison, torture and disappearance'],['slavery','Slavery and forced labor'],['displaced','Forced from home'],['children','Children taken from home'],['health','Experiments and poisoning'],['racism','Racism and segregation'],['protest','Protest and speaking out'],['secrets','Secrets and cover-ups']];
 function timeOf(y){return TIMES.filter(function(t){return y>=t[0]&&y<=t[1];}).map(function(t){return String(t[0]);});}
 var ROLE={president:['president','Presidents'],figure:['figure','Political figures'],justice:['justice','Supreme Court justices'],cabinet:['cabinet','Cabinet and officials'],world:['world','World leaders']};
 var byId={};evs.forEach(function(e){byId[e.id]=e;});
 var tagLabel={},tagGroup={};(TAGS.groups||[]).forEach(function(g){g.tags.forEach(function(t){tagLabel[t.id]=t.label;tagGroup[t.id]=g.id;});});
 var LINE={g:'good',b:'bad',f:'faults',d:'disputed'};
 function why(l,ref){if(ref.indexOf('src:')===0){var s=(TAGS.sources||{})[ref.slice(4)];return s?s.title+' ('+s.publisher+')':'';}var it=(l[LINE[ref[0]]]||[])[+ref.slice(1)];return it?it.text:'';}
 // One plain record per person: every facet value is worked out here, once.
 var all=leaders.map(function(l){var a=active(l),tg=(TAGS.assign||{})[l.id]||{},ev={};
  (l.bad||[]).forEach(function(it){(it.records||[]).forEach(function(r){var e=byId[r];if(e&&e.evidence_strength&&labels[e.evidence_strength])ev[e.evidence_strength]=1;});});
  var recs={};['good','bad','faults','disputed'].forEach(function(k){(l[k]||[]).forEach(function(it){(it.records||[]).forEach(function(r){recs[r]=1;});});});(l.records||[]).forEach(function(r){recs[r]=1;});
  return {p:l,story:false,id:l.id,name:l.name,last:l.name.split(' ').pop(),f:{role:[l.spoke_up?'voice':ROLE[l.kind]?ROLE[l.kind][0]:'figure'],theme:l.spoke_up?['protest']:[],place:['United States'],time:a?timeOf(a[0]):[],country:[l.kind==='world'?(l.country||'Other'):'United States'],era:a?ERAS.filter(function(e){return a[0]<=e[1]&&a[1]>=e[0];}).map(function(e){return String(e[0]);}):[],party:l.kind==='president'?[partyOf(l)]:[],tag:Object.keys(tg),ev:Object.keys(ev).length?Object.keys(ev):['none'],has:[portraits[l.id]?'portrait':'',(l.quotes||[]).length?'quote':'',(l.disputed||[]).length?'disputed':''].filter(Boolean),status:[l.status==='published'?'published':'review']},
   start:a?a[0]:9999,good:(l.good||[]).length,bad:(l.bad||[]).length,recs:Object.keys(recs).length,tags:tg};});
 // Human Cost lists stories by when the event began. Power and Accountability has no stories.
 if(POWER)all.forEach(function(x){x.f.theme=[];});
 else{all=all.filter(function(x){return x.f.role[0]==='voice';});
  people.forEach(function(p){var e=byId[p.event],y=e&&e.date?+(String(e.date.start).match(/\d{3,4}/)||[9999])[0]:9999;
   all.push({p:p,story:true,id:p.id,name:p.name,last:p.name.split(' ').pop(),f:{role:['story'],theme:p.themes||[],place:e&&e.location&&e.location.country?e.location.country.split(';').map(function(c){return c.trim();}):[],time:timeOf(y),status:[p.status==='published'?'published':'review']},start:y,good:0,bad:0,recs:0,tags:{}});});
  // The people who exposed a record are kept on that record (exposed_by in data/events.json).
  evs.forEach(function(e){(e.exposed_by||[]).forEach(function(b){if(!b.id)return;var y=+b.year,c=(e.location&&e.location.country||'').split(';').map(function(c){return c.trim();}).filter(Boolean);
   all.push({p:{id:b.id,name:b.name,role:b.role,country:c.join(' '),summary:[b.headline,plain(b.what_they_did),plain(b.what_happened_after),e.title].join(' ')},b:b,e:e,story:false,id:b.id,name:b.name,last:b.name.split(' ').pop(),f:{role:['exposed'],theme:b.themes||[],place:c,time:timeOf(y),status:[e.status==='published'?'published':'review']},start:y,good:0,bad:0,recs:0,tags:{}});});});}
 function plain(s){return String(s||'').replace(/\s*(\[s\d+\])+/g,'');}
 var EVL={established:'Established',contested:'Contested','well-documented':'Well documented',none:'No map record linked'};
 var FACETS=[
  {k:'role',label:'Role',opts:[['president','Presidents'],['figure','Political figures'],['justice','Supreme Court justices'],['cabinet','Cabinet and officials'],['world','World leaders'],['voice','Those who spoke up']]},
  {k:'country',label:'Country',opts:null,collapsed:true},
  {k:'era',label:'Era in public life',collapsed:true,opts:ERAS.map(function(e){return [String(e[0]),e[2]];})},
  {k:'party',label:'Party (presidents)',collapsed:true,opts:[['Federalist','Federalist'],['Democratic-Republican','Democratic-Republican'],['Whig','Whig'],['Democratic','Democratic'],['Republican','Republican']]},
  {k:'tag',group:'milestones',label:'Milestones',opts:null},
  {k:'tag',group:'record',label:'On the record',opts:null,collapsed:true},
  {k:'ev',label:'Evidence behind the bad',collapsed:true,hint:'Evidence label of the map records their bad lines link to',opts:Object.keys(EVL).map(function(k){return [k,EVL[k]];})},
  {k:'has',label:'On their page',collapsed:true,opts:[['portrait','A portrait'],['quote','A quote in their own words'],['disputed','Disputed lines']]},
  {k:'status',label:'Status',collapsed:true,opts:[['published','Published'],['review','Under review']]}];
 if(!POWER)FACETS=[
  {k:'theme',label:'What happened',collapsed:window.matchMedia('(max-width:650px)').matches,opts:THEMES},
  {k:'time',label:'When',collapsed:true,opts:TIMES.map(function(t){return [String(t[0]),t[2]];})},
  {k:'place',label:'Where',opts:null,collapsed:true},
  {k:'role',label:'Who',collapsed:true,opts:[['story','Survivors and victims'],['voice','Those who spoke up'],['exposed','They exposed it']]},
  {k:'status',label:'Status',collapsed:true,opts:[['published','Published'],['review','Under review']]}];
 var PLACE=POWER?'country':'place';
 var countries={};all.forEach(function(x){x.f[PLACE].forEach(function(c){countries[c]=1;});});
 FACETS.find(function(F){return F.k===PLACE;}).opts=Object.keys(countries).sort(function(a,b){return a==='United States'?-1:b==='United States'?1:a.localeCompare(b);}).map(function(c){return [c,c];});
 FACETS.forEach(function(F){if(F.k==='tag'){var g=(TAGS.groups||[]).find(function(x){return x.id===F.group;});F.opts=g?g.tags.map(function(t){return [t.id,t.label];}):[];}});
 var KEYS=POWER?['role','country','era','party','tag','ev','has','status']:['role','theme','time','place','status'];
 var state={q:'',sort:'',sel:{}};KEYS.forEach(function(k){state.sel[k]=[];});
 // Shareable links: every choice lives in the address, e.g. people/index.html?role=world&tag=nobel&sort=bad
 (function(){var u=new URLSearchParams(location.search);KEYS.forEach(function(k){var v=u.get(k);if(v)state.sel[k]=v.split(',').filter(Boolean);});state.q=u.get('q')||'';state.sort=u.get('sort')||'';
  var legacy=u.get('filter');if(legacy){if(legacy==='figures'&&POWER)state.sel.role.push('voice');var m={presidents:['role','president'],figures:['role','figure'],justices:['role','justice'],officials:['role','cabinet'],world:['role','world'],stories:['role','story'],portrait:['has','portrait'],published:['status','published'],review:['status','review']}[legacy];if(m&&state.sel[m[0]])state.sel[m[0]].push(m[1]);}})();
 $('people-query').value=state.q;$('people-sort').value=state.sort;
 function syncURL(){var u=new URLSearchParams();if(state.q)u.set('q',state.q);KEYS.forEach(function(k){if(state.sel[k].length)u.set(k,state.sel[k].join(','));});if(state.sort)u.set('sort',state.sort);var s=u.toString();history.replaceState(null,'',location.pathname+(s?'?'+s:'')+location.hash);}
 var foundFor=null,foundIds={},listed=all.map(function(x){return {name:x.p.name,find:hay(x.p),p:x.p};});
 function found(p){if(foundFor!==state.q){foundFor=state.q;foundIds={};window.Theia.rankList(state.q,listed).items.forEach(function(x,i){foundIds[x.p.id]=i+1;});}return foundIds[p.id];}
 function ok(x,skip){if(state.q&&!found(x.p))return false;
  for(var i=0;i<KEYS.length;i++){var k=KEYS[i],want=state.sel[k];if(k===skip||!want.length)continue;
   if(k==='tag'){if(!want.every(function(t){return x.f.tag.indexOf(t)>-1;}))return false;continue;}
   if(!want.some(function(v){return x.f[k].indexOf(v)>-1;}))return false;}
  return true;}
 function chips(){
  if(!POWER)finder();else{
  var html=FACETS.map(function(F,fi){
   var opts=F.opts.map(function(o){var n=all.filter(function(x){return ok(x,F.k==='tag'?null:F.k)&&x.f[F.k].indexOf(o[0])>-1;}).length,on=state.sel[F.k].indexOf(o[0])>-1;
    if(!n&&!on)return '';return '<button type="button" class="facet-chip'+(F.k==='tag'&&tagGroup[o[0]]==='milestones'?' milestone':'')+'" data-facet="'+F.k+'" data-value="'+esc(o[0])+'" aria-pressed="'+on+'">'+esc(o[1])+' <span class="facet-n">'+n+'</span></button>';}).join('');
   if(!opts)return '';
   var open=!F.collapsed||F.opts.some(function(o){return state.sel[F.k].indexOf(o[0])>-1;});
   return '<details class="facet"'+(open?' open':'')+' data-fi="'+fi+'"><summary>'+esc(F.label)+(function(){var c=F.opts.filter(function(o){return state.sel[F.k].indexOf(o[0])>-1;}).length;return c?' <span class="facet-on">· '+c+' chosen</span>':'';})()+(F.k==='tag'?' <span class="small">(all chosen must apply)</span>':'')+'</summary>'+(F.hint?'<p class="small facet-hint">'+esc(F.hint)+'</p>':'')+'<div class="facet-chips" role="group" aria-label="'+esc(F.label)+'">'+opts+'</div></details>';}).join('');
  var openNow={};document.querySelectorAll('#people-filters details.facet').forEach(function(d){openNow[d.dataset.fi]=d.open;});
  $('people-filters').innerHTML=html;
  document.querySelectorAll('#people-filters details.facet').forEach(function(d){if(d.dataset.fi in openNow&&!d.querySelector('[aria-pressed=true]'))d.open=openNow[d.dataset.fi];});}
  var act=[];KEYS.forEach(function(k){state.sel[k].forEach(function(v){var F=FACETS.find(function(F){return F.k===k&&F.opts.some(function(o){return o[0]===v;});}),o=F&&F.opts.find(function(o){return o[0]===v;});act.push('<button type="button" class="active-chip" data-facet="'+k+'" data-value="'+esc(v)+'" aria-label="Remove filter '+esc(o?o[1]:v)+'">'+esc(o?o[1]:v)+' ×</button>');});});
  $('people-active').innerHTML=act.length?'<span class="small">Filters:</span>'+act.join('')+'<button type="button" class="btn" id="people-clear">Clear all</button><button type="button" class="btn" id="people-link">Copy link to this view</button>':'';}
 var picked=[];try{picked=JSON.parse(sessionStorage.getItem('oa-compare')||'[]');}catch(e){}
 var ord=function(n){var s=['th','st','nd','rd'],v=n%100;return n+(s[(v-20)%10]||s[v]||s[0]);};
 function tagRow(x){var ids=Object.keys(x.tags).sort(function(a,b){return (tagGroup[a]==='milestones'?0:1)-(tagGroup[b]==='milestones'?0:1);});if(!ids.length)return '';var shown=ids.slice(0,4);
  return '<div class="person-tags">'+shown.map(function(t){return '<button type="button" class="tag-chip'+(tagGroup[t]==='milestones'?' milestone':'')+'" data-facet="tag" data-value="'+esc(t)+'" title="'+esc(why(x.p,x.tags[t][0]))+'">'+esc(tagLabel[t]||t)+'</button>';}).join('')+(ids.length>4?'<span class="small">+'+(ids.length-4)+' more</span>':'')+'</div>';}
 function leaderCard(x){var l=x.p,pres=l.kind==='president',url='people/'+encodeURIComponent(l.id)+'.html';
  return '<article class="person leader-card">'+(portraits[l.id]?picture(l):'')+'<div class="person-heading">'+(pres?'<span class="leader-number">'+(l.number||[]).map(ord).join(' &amp; ')+' president</span>':'')+'<h3><a href="'+url+'">'+esc(l.name)+'</a></h3><div class="person-life">'+esc(pres?[l.term,l.party].join(' · '):[l.life,l.kind==='world'?l.country:''].filter(Boolean).join(' · '))+'</div><div class="role">'+esc(pres?'Lived '+(l.life||''):l.office||'')+'</div></div><p class="person-summary">'+esc(l.summary||'')+'</p>'+tagRow(x)+'<div class="record-bottom"><span class="chip ledger-chip good">'+x.good+' good</span><span class="chip ledger-chip bad">'+x.bad+' bad</span>'+((l.faults||[]).length?'<span class="chip ledger-chip fault">'+l.faults.length+(l.faults.length===1?' criticism or fault':' criticisms and faults')+'</span>':'')+((l.disputed||[]).length?'<span class="chip">'+l.disputed.length+' disputed</span>':'')+'<span class="chip '+(l.status==='published'?'published':'review')+'">'+status(l)+'</span></div><div class="record-actions"><a class="read-record" href="'+url+'">See the good and the bad ↗</a>'+(!POWER?'':'<button type="button" class="save compare-toggle" data-compare="'+esc(l.id)+'" aria-pressed="'+(picked.indexOf(l.id)>-1)+'">'+(picked.indexOf(l.id)>-1?'✓ Comparing':'+ Compare')+'</button>')+'</div></article>';}
 function storyCard(x){var p=x.p,e=byId[p.event],url='people/'+encodeURIComponent(p.id)+'.html?view=text';
  return '<article class="person story-card'+(portraits[p.id]?'':' no-portrait')+'">'+(portraits[p.id]?picture(p):'')+'<div class="person-heading">'+(e?'<a class="story-event" href="'+eventURL(e)+'">'+esc(e.title)+'</a>':'')+'<h3><a href="'+url+'">'+esc(p.name)+'</a></h3><div class="person-life">'+esc(p.life||'')+'</div><div class="role">'+esc(p.role||'Personal story')+'</div></div><p class="person-summary">'+esc(p.summary||'')+'</p><div class="record-actions"><a class="read-record" href="'+url+'">Read their story ↗</a>'+(p.status==='published'?'':'<span class="chip review">'+status(p)+'</span>')+'</div></article>';}
 // Find a story: tiles for what happened, a small timeline for when, a map and a list for where.
 var pane='theme',shown=null,moreCountries=false;
 var SPOT={'United States':[39,-98],Canada:[57,-104],Guatemala:[15.5,-90.3],'El Salvador':[13.7,-88.9],Cuba:[21.8,-78.5],Chile:[-34,-71],Argentina:[-36,-64],'United Kingdom':[54.5,-2.5],Ireland:[53,-8.5],Poland:[52,19.5],'Bosnia and Herzegovina':[44,17.8],Ukraine:[49,32],Turkey:[39,35],Syria:[35,38.5],Israel:[31.2,34.6],Palestine:[32.3,36.6],Iraq:[33.2,43.8],Iran:[32.5,54],Sudan:[14.5,29],Rwanda:[-2,30],Kenya:[0.5,38],'Democratic Republic of the Congo':[-3,23],India:[22,78],Bangladesh:[24,90.3],China:[35,104],Laos:[19,103],Vietnam:[14.5,108.5],Cambodia:[12,105],'South Korea':[36.3,128],Japan:[36.5,138.5],'Timor-Leste':[-8.8,125.8],'Marshall Islands':[8,170],Australia:[-25,134]};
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
  var mini=function(k,m,opts){return opts.map(function(o){var n=m.filter(function(x){return x.f[k].indexOf(o[0])>-1;}).length;return n||has(k,o[0])?choice(k,o[0],'facet-chip',esc(o[1])+' '+num(n)):'';}).join('');};
  var box=function(k,title,hint,html){var n=state.sel[k].length;return '<div class="find-pane is-'+k+'"'+(pane===k?' data-on':'')+'><h3>'+title+(n?' <span class="facet-on">'+n+' chosen</span>':'')+'</h3>'+(hint?'<p class="small">'+hint+'</p>':'')+html+'</div>';};
  var tab=function(k,l){var n=state.sel[k].length;return '<button type="button" data-pane="'+k+'" aria-pressed="'+(pane===k)+'">'+l+(n?' <span class="facet-on">'+n+'</span>':'')+'</button>';};
  $('people-filters').innerHTML='<div class="find-tabs" role="group" aria-label="Choose by">'+tab('theme','What')+tab('time','When')+tab('place','Where')+'</div>'+box('theme','What happened','','<div class="find-tiles">'+what+'</div>')+box('time','When','Taller bars mean more people.','<div class="find-eras">'+when+'</div>')+box('place','Where','',where)+'<div class="find-who"><span>Who</span>'+mini('role',ro,FACETS[3].opts)+'<span>Record</span>'+mini('status',stt,FACETS[4].opts)+'</div>';}
 // One person from whatever is chosen, so there is always a face and a name to begin with.
 function preview(list){var box=$('find-preview');if(!box)return;var st=list.filter(function(x){return x.story&&x.p.status==='published';}),from=st.length?st:list;if(!from.length){box.hidden=true;return;}box.hidden=false;
  if(!shown||from.indexOf(shown)<0){var f=from.filter(function(x){return face(x.id);});f=!active2()&&f.length?f:from;shown=f[Math.floor(Math.random()*f.length)];}
  var x=shown,url=x.b?eventURL(x.e):'people/'+encodeURIComponent(x.id)+'.html'+(x.story?'?view=text':''),src=face(x.id),e=x.story?byId[x.p.event]:x.e;
  box.innerHTML=(src?'<img src="'+esc(src)+'" alt="'+esc(portraits[x.id].alt)+'">':'<span class="find-initial" aria-hidden="true">'+esc(x.name.charAt(0))+'</span>')+'<div><span class="eyebrow">'+(x.story?'Begin with one person':x.b?'They exposed it':'They spoke up')+'</span><h3><a href="'+url+'">'+esc(x.name)+'</a></h3>'+(e?'<p class="small">'+esc(e.title)+'</p>':'')+'<p class="find-line">'+esc(x.b?x.b.headline:x.p.summary)+'</p></div><div class="find-go"><a class="btn primary" href="'+url+'">'+(x.story?'Read their story':x.b?'Open the record':'See their record')+'</a>'+(from.length>1?'<button type="button" class="btn" data-another>Show me someone else</button>':'')+'<a class="find-all" href="'+esc(location.pathname+location.search)+'#people-grid" data-see>See all '+list.length+' below ↓</a></div>';}
 var KIND={insider:['Insiders'],reporter:['Reporters'],doctor:['Doctors'],witness:['Witnesses']},exKind='',exAll=false;
 function exposerCard(x){var b=x.b,url=eventURL(x.e),m=portraits[b.id],q=b.quote;
  return '<article class="person exposer'+(m?' has-face':'')+'"><div class="exposer-id">'+(m?'<img src="'+esc(m.src)+'" alt="'+esc(m.alt)+'" loading="lazy">':'')+'<div><span class="exposer-year">'+esc(b.year)+'</span><h3>'+esc(b.name)+'</h3><div class="role">'+esc(b.role)+'</div></div></div><p class="exposer-line">'+esc(b.headline)+'</p>'+(q?'<blockquote>“'+esc(q.text)+'”'+(q.by?'<cite>'+esc(q.by)+'</cite>':'')+'</blockquote>':'')+'<p class="exposer-cost"><b>What happened to them</b>'+esc(b.cost)+'</p><details><summary>The full account</summary><p>'+esc(plain(b.what_they_did))+'</p><p>'+esc(plain(b.what_happened_after))+'</p></details><div class="record-actions"><a class="read-record" href="'+url+'">'+esc(x.e.title)+' ↗</a>'+(x.e.status==='published'?'':'<span class="chip review">Under review</span>')+'</div>'+(m?'<p class="exposer-credit">Photo: <a href="'+esc(m.link)+'" target="_blank" rel="noopener">'+esc(m.credit)+'</a>, '+(m.license_url?'<a href="'+esc(m.license_url)+'" target="_blank" rel="noopener">'+esc(m.license)+'</a>':esc(m.license.toLowerCase()))+'</p>':'')+'</article>';}
 function exposedHTML(list,on){list=list.slice().sort(function(a,b){return a.start-b.start;});if(!list.length)return '';
  var kinds=Object.keys(KIND).filter(function(k){return list.some(function(x){return x.b.kind===k;});});if(kinds.indexOf(exKind)<0)exKind='';
  var pick=list.filter(function(x){return !exKind||x.b.kind===exKind;}),first=small.matches?4:9,cut=!on&&!exAll&&pick.length>first+2;
  return '<section class="people-group" id="exposed"><div class="exposed-head"><div><span class="eyebrow">Someone had to say it</span><h2>They exposed it</h2></div><p>Much of what is in this archive was hidden, denied or ignored until someone spoke. This is what they did, and what happened to them.</p></div>'+(kinds.length>1?'<div class="exposed-kinds" role="group" aria-label="Show">'+[['','Everyone',list.length]].concat(kinds.map(function(k){return [k,KIND[k][0],list.filter(function(x){return x.b.kind===k;}).length];})).map(function(k){return '<button type="button" class="facet-chip" data-kind="'+k[0]+'" aria-pressed="'+(exKind===k[0])+'">'+k[1]+' <span class="facet-n">'+k[2]+'</span></button>';}).join('')+'</div>':'')+'<div class="people-grid">'+(cut?pick.slice(0,first):pick).map(exposerCard).join('')+'</div></section>'+(cut?'<p class="show-all"><button type="button" class="btn primary" data-show-exposed>Show all '+pick.length+'</button></p>':'');}
 var small=window.matchMedia('(max-width:650px)'),showAll=false,FIRST=10;
 function card(x){return x.b?exposerCard(x):x.story?storyCard(x):leaderCard(x);}
 function group(id,title,note,list){return list.length?'<section class="people-group" id="'+id+'"><div class="people-group-head"><h2>'+title+' <span class="group-n">'+list.length+'</span></h2><p class="small">'+note+'</p></div><div class="people-grid">'+list.map(card).join('')+'</div></section>':'';}
 var SORTS={name:function(a,b){return a.last.localeCompare(b.last)||a.name.localeCompare(b.name);},early:function(a,b){return a.start-b.start||a.last.localeCompare(b.last);},late:function(a,b){return b.start-a.start||a.last.localeCompare(b.last);},bad:function(a,b){return b.bad-a.bad||b.good-a.good||a.last.localeCompare(b.last);},good:function(a,b){return b.good-a.good||a.bad-b.bad||a.last.localeCompare(b.last);},records:function(a,b){return b.recs-a.recs||a.last.localeCompare(b.last);}};
 function active2(){return !!(state.q||state.sort||KEYS.some(function(k){return state.sel[k].length;}));}
 function render(){chips();var on=active2(),list=all.filter(function(x){return ok(x,null)&&(!POWER||on||x.f.role[0]!=='voice');});
  var n=function(r){return list.filter(function(x){return x.f.role[0]===r;}).length;},parts=[['story','survivor or victim','survivors and victims'],['president','president','presidents'],['figure','political figure','political figures'],['justice','justice','justices'],['cabinet','official','officials'],['world','world leader','world leaders'],['voice','person who spoke up','people who spoke up'],['exposed','person who exposed the truth','people who exposed the truth']].map(function(r){var c=n(r[0]);return c?c+' '+(c===1?r[1]:r[2]):'';}).filter(Boolean);
  $('people-count').textContent=list.length?(list.length+(list.length===1?' person':' people')+' · '+parts.join(' · ')):'No one matches these filters.';
  if(!POWER&&state.q){var others=leaders.filter(function(l){return !l.spoke_up;}).map(function(l){return {name:l.name,find:hay(l),p:l};}),hits=window.Theia.rankList(state.q,others).items.length;
   if(hits)$('people-count').insertAdjacentHTML('beforeend',' <a href="power.html?q='+encodeURIComponent(state.q)+'">'+hits+(hits===1?' match':' matches')+' in Power and Accountability</a>');}
  var html;
  // A search is one list, best match first: names that say it, then people whose record mentions it.
  if(state.q&&!state.sort&&list.length){html='<section class="people-group" id="results"><div class="people-group-head"><h2>Best matches <span class="group-n">'+list.length+'</span></h2><p class="small">Matching names first, then people whose record mentions it.</p></div><div class="people-grid">'+list.slice().sort(function(a,b){return found(a.p)-found(b.p);}).map(card).join('')+'</div></section>';}
  else if(state.sort&&SORTS[state.sort]){html='<section class="people-group" id="results"><div class="people-group-head"><h2>'+esc($('people-sort').selectedOptions[0].textContent)+'</h2><p class="small">Everyone who matches, in one list.</p></div><div class="people-grid">'+list.slice().sort(SORTS[state.sort]).map(card).join('')+'</div></section>';}
  else{var by=function(r){return list.filter(function(x){return x.f.role[0]===r;});};
   if(POWER)html=group('presidents','U.S. presidents','In order of office. Grover Cleveland and Donald Trump each served two non-consecutive terms, so 47 presidencies are held by 45 people.',by('president').sort(function(a,b){return a.p.number[0]-b.p.number[0];}))+group('officials','Cabinet and officials','Secretaries and officials who carried out U.S. policy.',by('cabinet').sort(SORTS.name))+group('justices','Supreme Court justices','Justices whose rulings and votes changed people\'s rights, for better and worse.',by('justice').sort(SORTS.name))+group('figures','Political figures','Others who used public office, for better and worse.',by('figure').sort(SORTS.name))+group('world','World leaders','Heads of government and leaders outside the United States, measured by the same evidence standard.',by('world').sort(SORTS.name))+group('voices','Those who spoke up','Activists and reformers. They are also on the <a href="people/index.html#voices">Human Cost</a> page.',by('voice').sort(SORTS.name));
   else{var st=by('story').sort(SORTS.early),cut=small.matches&&!showAll&&!on&&st.length>FIRST+2;
    html=group('stories','Survivors and victims','In the order the events began.',cut?st.slice(0,FIRST):st);
    if(cut)html=html.replace('<span class="group-n">'+FIRST+'<','<span class="group-n">'+st.length+'<')+'<p class="show-all"><button type="button" class="btn primary" data-show-all>Show all '+st.length+' stories</button></p>';
    html+=group('voices','Those who spoke up','People who fought for rights, often at great cost, with their full record.',by('voice').sort(SORTS.name))+exposedHTML(by('exposed'),on);}}
  $('people-grid').innerHTML=html||'<p class="empty">No one matches these filters. <button type="button" class="btn" data-clear-all>Clear filters</button></p>';
  if(!POWER)preview(list);
  syncURL();}
 function toggle(k,v){var a=state.sel[k],i=a.indexOf(v);if(i>-1)a.splice(i,1);else a.push(v);render();
  if(!POWER){var again=Array.prototype.find.call(document.querySelectorAll('#people-filters [data-facet="'+k+'"]:not([tabindex])'),function(b){return b.dataset.value===v;});if(again)again.focus({preventScroll:true});}}
 function clearAll(){KEYS.forEach(function(k){state.sel[k]=[];});state.q='';$('people-query').value='';render();}
 $('people-filters').addEventListener('click',function(ev){var p=ev.target.closest('[data-pane]');if(p){pane=p.dataset.pane;finder();$('people-filters').querySelector('[data-pane="'+pane+'"]').focus();return;}
  if(ev.target.closest('[data-more-places]')){moreCountries=!moreCountries;finder();$('people-filters').querySelector('[data-more-places]').focus();return;}
  var b=ev.target.closest('[data-facet]');if(b)toggle(b.dataset.facet,b.dataset.value);});
 if($('find-preview'))$('find-preview').addEventListener('click',function(ev){if(ev.target.closest('[data-see]')){ev.preventDefault();$('people-grid').scrollIntoView();return;}if(!ev.target.closest('[data-another]'))return;var list=all.filter(function(x){return ok(x,null);}),st=list.filter(function(x){return x.story&&x.p.status==='published'&&x!==shown;}),from=st.length?st:list.filter(function(x){return x!==shown;});shown=from[Math.floor(Math.random()*from.length)];preview(list);$('find-preview').querySelector('[data-another]').focus();});
 $('people-active').addEventListener('click',function(ev){var b=ev.target.closest('[data-facet]');if(b){toggle(b.dataset.facet,b.dataset.value);return;}
  if(ev.target.id==='people-clear')clearAll();
  if(ev.target.id==='people-link'){var t=ev.target,done=function(){t.textContent='Link copied';setTimeout(function(){t.textContent='Copy link to this view';},1800);};if(navigator.clipboard)navigator.clipboard.writeText(location.href).then(done,function(){prompt('Copy this link',location.href);});else prompt('Copy this link',location.href);}});
 function bar(){var b=$('compare-bar');if(!b)return;b.hidden=!picked.length;$('compare-count').textContent=picked.length+' of 3 chosen'+(picked.length<2?' · pick at least 2':'');$('compare-open').disabled=picked.length<2;try{sessionStorage.setItem('oa-compare',JSON.stringify(picked));}catch(e){}}
 function lst(items){return items&&items.length?'<ul>'+items.map(function(x){return '<li>'+esc(x.text)+'</li>';}).join('')+'</ul>':'<p class="small">Nothing recorded.</p>';}
 function compare(){var ls=picked.map(function(id){return leaders.find(function(l){return l.id===id;});}).filter(Boolean),c=$('people-compare');
  c.innerHTML='<div class="people-group-head"><h2>Side by side</h2><button type="button" class="btn" id="compare-close">Close</button></div><div class="compare-grid" style="--cols:'+ls.length+'">'+ls.map(function(l){return '<article class="compare-col"><h3><a href="people/'+encodeURIComponent(l.id)+'.html">'+esc(l.name)+'</a></h3><p class="small">'+esc(l.kind==='president'?[l.term,l.party].join(' · '):l.office)+'</p><p class="compare-summary">'+esc(l.summary)+'</p><h4 class="cg">The good ('+(l.good||[]).length+')</h4>'+lst(l.good)+'<h4 class="cb">The bad ('+(l.bad||[]).length+')</h4>'+lst(l.bad)+((l.faults||[]).length?'<h4 class="cf">Criticism and faults ('+l.faults.length+')</h4>'+lst(l.faults):'')+((l.disputed||[]).length?'<h4>Disputed</h4>'+lst(l.disputed):'')+'</article>';}).join('')+'</div>';
  c.hidden=false;c.scrollIntoView({behavior:'smooth'});$('compare-close').addEventListener('click',function(){c.hidden=true;});}
 $('people-grid').addEventListener('click',function(ev){var f=ev.target.closest('[data-facet]');if(f){toggle(f.dataset.facet,f.dataset.value);$('people-filters').scrollIntoView({block:'nearest'});return;}if(ev.target.closest('[data-clear-all]')){clearAll();return;}
  var kd=ev.target.closest('[data-kind]');if(kd){exKind=kd.dataset.kind;render();var kb=document.querySelector('#exposed [data-kind="'+exKind+'"]');if(kb)kb.focus({preventScroll:true});return;}
  if(ev.target.closest('[data-show-exposed]')){var had=document.querySelectorAll('#exposed .person').length;exAll=true;render();var nx=document.querySelectorAll('#exposed .person summary')[had];if(nx)nx.focus();return;}
  if(ev.target.closest('[data-show-all]')){showAll=true;render();var c=document.querySelectorAll('#stories .person h3 a')[FIRST];if(c)c.focus();return;}
  var t=ev.target.closest('[data-compare]');if(!t)return;var id=t.getAttribute('data-compare'),i=picked.indexOf(id);if(i>-1)picked.splice(i,1);else{if(picked.length>=3)picked.shift();picked.push(id);}render();bar();});
 if($('compare-open'))$('compare-open').addEventListener('click',compare);if($('compare-clear'))$('compare-clear').addEventListener('click',function(){picked=[];render();bar();$('people-compare').hidden=true;});
 var qt;$('people-query').addEventListener('input',function(){clearTimeout(qt);qt=setTimeout(function(){state.q=$('people-query').value.trim();render();},120);});
 $('people-sort').addEventListener('change',function(){state.sort=$('people-sort').value;render();});
 render();bar();
 if(location.hash.length>1){var t=document.getElementById(location.hash.slice(1));if(t)t.scrollIntoView();}
}
function transparency(){
 var actual=evs.filter(function(e){return !theory(e)&&!good(e);}),claims=evs.filter(theory),positives=evs.filter(good),pub=evs.filter(function(e){return e.status==='published';}),review=evs.length-pub.length;
 var withPrimary=evs.filter(function(e){return (e.sources||[]).some(function(s){return s.tier===1;});}).length;
 var archiveSources=evs.flatMap(function(e){return e.sources||[];}),archived=archiveSources.filter(function(s){return !!s.archived_url;}).length,coverage={};
 actual.forEach(function(e){country(e).forEach(function(c){coverage[c]=(coverage[c]||0)+1;});});
 function stat(n,t,d){return '<div class="stat"><div class="number">'+n.toLocaleString()+'</div><div class="metric-name">'+t+'</div><div class="small">'+d+'</div></div>';}
 function bar(n,label,max){return '<div class="bar-row"><span>'+esc(label)+'</span><div class="bar-small" aria-hidden="true"><i style="width:'+Math.round(n/Math.max(max,1)*100)+'%"></i></div><span class="num">'+n+'</span></div>';}
 var recent=evs.filter(function(e){return (e.changelog||[]).length;}).flatMap(function(e){return e.changelog.map(function(x){return {id:e.id,title:e.title,date:x.date};});}).filter(function(x){return x.date;}).sort(function(a,b){return String(b.date).localeCompare(String(a.date));}).slice(0,8);
 var h='<div class="stats">'+stat(evs.length,'Indexed records','All categories, including the Claims Observatory and Acts of Humanity')+stat(pub.length,'Published','Editorial status in the data')+stat(review,'Under review','Not cleared for publication')+'</div>';
 h+='<div class="dashboard-grid"><div class="panel"><h3>Editorial progress</h3><div class="progress-track" role="progressbar" aria-label="Published records" aria-valuemin="0" aria-valuemax="'+evs.length+'" aria-valuenow="'+pub.length+'"><div style="width:'+(100*pub.length/Math.max(evs.length,1)).toFixed(1)+'%"></div></div><p><strong>'+pub.length+' of '+evs.length+'</strong> records published under the recorded status. Publication is distinct from evidence strength.</p>'+bar(actual.length,'History',evs.length)+bar(claims.length,'Claims Observatory',evs.length)+bar(positives.length,'Acts of Humanity',evs.length)+'</div><div class="panel"><h3>Documentation coverage</h3>'+bar(withPrimary,'With primary source',evs.length)+bar(archived,'Archived source links',archiveSources.length)+'<p class="small">'+archiveSources.length+' source citations; '+archived+' include archived links. Citations may refer to the same document. Presence of a link is not a verification result.</p><p class="small">'+people.length+' personal stories · '+people.filter(function(p){return p.status==='published';}).length+' published.</p></div></div>';
 h+='<section class="content-section dashboard-grid"><div class="panel"><h3>Evidence labels</h3>'+Object.keys(labels).map(function(k){return bar(evs.filter(function(e){return e.evidence_strength===k;}).length,labels[k],evs.length);}).join('')+'<p class="small"><a href="methodology.html">Read the label definitions.</a></p></div><div class="panel"><h3>Geographic coverage</h3><p><strong>'+Object.keys(coverage).length+'</strong> country or territory labels in historical records. Multi-country records appear in more than one grouping.</p>'+Object.keys(coverage).sort(function(a,b){return coverage[b]-coverage[a]||a.localeCompare(b);}).slice(0,8).map(function(c){return bar(coverage[c],c,evs.length);}).join('')+'<p class="small">This is archive coverage, not a comparative measure of atrocities or harm.</p></div></section>';
 var imageCount=evs.filter(function(e){return (media[e.id]||[]).some(function(m){return m.src&&m.credit&&m.link&&m.alt;});}).length;
 var individualized=window.OAResearch?evs.filter(OAResearch.hasSpecificDescription).length:0;
 h+='<section class="content-section panel"><h3>Catalogue completeness</h3><p class="small">These counts indicate catalogue coverage, not factual review or image availability. A missing image is never replaced with fabricated evidence.</p>'+bar(imageCount,'Attributed archival imagery',evs.length)+bar(individualized,'Individual record descriptions',evs.length)+'<p class="small">'+(evs.length-imageCount)+' records still need catalogued imagery; '+(evs.length-individualized)+' use category or claim-status descriptions.</p></section>';
 h+='<section class="content-section panel"><h3>Recent recorded revisions</h3><p class="small">Dates are drawn from record change logs, not independently checked timestamps.</p>'+recent.map(function(r){return '<div class="queue-row"><div><a href="'+eventURL(r)+'">'+esc(r.title)+'</a></div><aside>'+esc(r.date)+'</aside></div>';}).join('')+'</section>';
 $('transparency-content').innerHTML=h;
 $('research-queue').innerHTML='<p class="small">'+queue.length+' proposed research subjects. None is presented as a verified new record until separately researched.</p>'+queue.map(function(q){return '<div class="queue-row"><div><h3>'+esc(q.title)+'</h3><p>'+esc(q.scope)+(q.source_lead?' · <a href="'+esc(q.source_lead)+'" target="_blank" rel="noopener">Source lead ↗</a>':' · Source discovery needed')+'</p></div><aside>'+esc(q.region)+'</aside></div>';}).join('');
}
if(!sendLeaderLinksOn())Promise.all([get('data/events.json',true),get('data/good.json',true),get('data/expansion.json'),get('data/people.json'),get('data/collections.json'),get('data/research-queue.json'),get('data/current-patches.json'),get('data/portraits.json'),get('data/collection-guides.json'),['library','collections','now','progress','transparency'].includes(page)?get('data/media.json'):Promise.resolve(null),['people','power'].includes(page)?get('data/leaders.json'):Promise.resolve(null),['people','power'].includes(page)?get('data/people-tags.json'):Promise.resolve(null),['library','collections','now','progress'].includes(page)?get('data/vault-tags.json'):Promise.resolve(null)]).then(function(r){
 var seen=new Set();evs=asArray(r[0],'events').concat(asArray(r[1],'events'),asArray(r[2],'events')).filter(function(e){if(!e||!e.id||!e.type||seen.has(e.id))return false;seen.add(e.id);return true;});
 var patches=r[6]&&(r[6].patches||r[6])||{};evs.forEach(function(e){var p=patches[e.id];if(!p)return;if(p.current)e.current=p.current;if(p.court)e.court=p.court;if(p.sources_add){e.sources=e.sources||[];p.sources_add.forEach(function(s){if(!e.sources.some(function(x){return x.id===s.id;}))e.sources.push(s);});}});
 people=asArray(r[3],'people');collections=asArray(r[4],'collections');queue=asArray(r[5],'queue');portraits=r[7]||{};guides=r[8]||{};media=(r[9]&&r[9].events)||{};window.__oaLeaders=r[10];window.__oaPeopleTags=r[11];if(r[12]&&r[12].justice)tags=r[12];
 if(['library','now','progress'].includes(page))library();else if(page==='collections')showCollections();else if(page==='people'||page==='power')showPeople();else if(page==='transparency')transparency();
}).catch(function(e){var target=$('library-results')||$('collection-grid')||$('people-grid')||$('transparency-content');if(target)target.innerHTML='<p class="empty">Archive data could not be loaded. <a href="events/index.html">Open the original text index</a> or try refreshing.</p>';console.error(e);});
})();
