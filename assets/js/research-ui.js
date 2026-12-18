/* Data-driven research library: no tracking, no new historical claims. */
(function(){
'use strict';
var $=function(id){return document.getElementById(id);};
var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
var page=document.currentScript.dataset.page, evs=[], people=[], collections=[], queue=[];
var labels={established:'Established','well-documented':'Well documented',contested:'Contested',unproven:'Unproven claim',disproven:'Disproven claim'};
var types={'genocide':'Genocide','massacre':'Massacre','war-crime':'War crime','torture-detention':'Torture and detention abuse','forced-removal':'Forced removal and internment','enslavement-forced-labor':'Enslavement and forced labor','repression':'Repression','famine':'Famine','covert-intervention':'Covert intervention','protest-resistance':'Protest and resistance','covert-program':'Covert program','human-experimentation':'Human experimentation','conquest-occupation':'Conquest and occupation','rights-law':'Rights and laws','welfare-opportunity':'Welfare and opportunity','humanitarian-aid':'Humanitarian aid','environment-health':'Environment and health','redress-apology':'Redress and apology','justice-accountability':'Justice and accountability','science-security':'Science and security'};
var normalize=function(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();};
var theory=function(e){return ['unproven','disproven'].includes(e.evidence_strength);};
var good=function(e){return ['positive','good'].includes(e.kind);};
var covert=function(e){return !theory(e)&&!good(e)&&([e.type.primary].concat(e.type.secondary||[]).some(function(t){return ['covert-program','covert-intervention','human-experimentation'].includes(t);})||e.corporate||!!e.theory);};
var country=function(e){return String(e.location&&e.location.country||'').split(';').map(function(s){return s.trim();}).filter(Boolean);};
var year=function(e){var m=String(e.date&&e.date.start||'').match(/^-?\d+/);return m?Number(m[0]):null;};
var status=function(e){return e.status==='published'?'Published':'Under review';};
var eventURL=function(e){return 'events/'+encodeURIComponent(e.id)+'.html?view=text';};
var mapURL=function(e){return 'index.html#event='+encodeURIComponent(e.id);};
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
var saved=new Set(), currentPage=1, layout='grid', pageSize=24;
try{saved=new Set(JSON.parse(localStorage.getItem('oa-saved-records')||'[]'));}catch(e){}
function card(e){
 var num=(e.sources||[]).length, primary=(e.sources||[]).filter(function(s){return s.tier===1;}).length;
 var kind=theory(e)?'Claim check':good(e)?'The Good':types[e.type.primary]||e.type.primary;
 return '<article class="record-card"><div><div class="record-kind">'+esc(kind)+'</div><h3><a href="'+eventURL(e)+'">'+esc(e.title)+'</a></h3><div class="record-date">'+esc((e.date||{}).display||'')+' · '+esc(country(e).join(', '))+'</div></div><div class="record-bottom"><span class="chip '+(e.status==='published'?'published':'review')+'">'+status(e)+'</span><span class="chip '+(theory(e)?'claim':'')+'">'+esc(labels[e.evidence_strength]||'Not assessed')+'</span><span class="small">'+num+' sources · '+primary+' primary</span></div><div class="record-actions"><a href="'+mapURL(e)+'">View on globe ↗</a><button class="save" data-save="'+esc(e.id)+'" aria-pressed="'+saved.has(e.id)+'">'+(saved.has(e.id)?'Saved ✓':'Save record')+'</button></div></article>';
}
function library(){
 var filters=['collection','category','country','period','evidence','status','saved'];
 collections.forEach(function(c){option($('filter-collection'),c.id,c.title);});
 Array.from(new Set(evs.flatMap(country))).sort().forEach(function(c){option($('filter-country'),c);});
 Object.keys(labels).forEach(function(k){option($('filter-evidence'),k,labels[k]);});
 var url=new URLSearchParams(location.search);
 filters.forEach(function(k){if(url.has(k))$('filter-'+k).value=url.get(k);});
 $('library-query').value=url.get('q')||'';
 if(url.has('sort'))$('library-sort').value=url.get('sort');
 function render(reset){
  if(reset)currentPage=1;
  var q=normalize($('library-query').value.trim()),c=collections.find(function(x){return x.id===$('filter-collection').value;}),f={};
  filters.forEach(function(k){f[k]=$('filter-'+k).value;});
  var results=evs.filter(function(e){
   var hay=normalize([e.title,(e.location||{}).name,country(e).join(' '),(e.responsible||[]).map(function(r){return r.party;}).join(' '),types[e.type.primary],e.id].join(' '));
   return (!q||q.split(/\s+/).every(function(w){return hay.includes(w);}))&&collectionHas(e,c)&&categoryHas(e,f.category)&&(!f.country||country(e).includes(f.country))&&periodHas(e,f.period)&&(!f.evidence||e.evidence_strength===f.evidence)&&(!f.status||(f.status==='published'?e.status==='published':e.status!=='published'))&&(!f.saved||saved.has(e.id));
  });
  var sort=$('library-sort').value;
  results.sort(function(a,b){if(sort==='oldest'||sort==='newest')return ((year(a)||0)-(year(b)||0))*(sort==='newest'?-1:1)||a.title.localeCompare(b.title);if(sort==='checked')return String(b.last_checked||'').localeCompare(String(a.last_checked||''))||a.title.localeCompare(b.title);return a.title.localeCompare(b.title);});
  var pages=Math.max(1,Math.ceil(results.length/pageSize));currentPage=Math.min(currentPage,pages);
  $('library-count').textContent=results.length+' records'+(c?' · '+c.title:'');
  $('library-results').classList.toggle('table-view',layout==='table');
  $('library-results').innerHTML=results.length?results.slice((currentPage-1)*pageSize,currentPage*pageSize).map(card).join(''):'<p class="empty">No matching records in this archive. Try broader filters or suggest a new record.</p>';
  $('library-page').textContent='Page '+currentPage+' of '+pages;
  $('library-prev').disabled=currentPage===1;$('library-next').disabled=currentPage===pages;
  var p=new URLSearchParams();if($('library-query').value.trim())p.set('q',$('library-query').value.trim());filters.forEach(function(k){if(f[k])p.set(k,f[k]);});if(sort!=='title')p.set('sort',sort);history.replaceState(null,'',location.pathname+(p.size?'?'+p.toString():''));
 }
 ['library-sort'].concat(filters.map(function(k){return 'filter-'+k;})).forEach(function(id){$(id).addEventListener('change',function(){render(true);});});
 $('library-search').addEventListener('submit',function(e){e.preventDefault();render(true);});
 var timer; $('library-query').addEventListener('input',function(){clearTimeout(timer);timer=setTimeout(function(){render(true);},180);});
 $('filters-reset').addEventListener('click',function(){filters.forEach(function(k){$('filter-'+k).value='';});$('library-query').value='';$('library-sort').value='title';render(true);});
 ['grid','table'].forEach(function(k){$('library-'+k).addEventListener('click',function(){layout=k;['grid','table'].forEach(function(m){$('library-'+m).setAttribute('aria-pressed',String(k===m));});render(false);});});
 $('library-prev').addEventListener('click',function(){currentPage--;render(false);$('library-count').scrollIntoView({block:'start'});});
 $('library-next').addEventListener('click',function(){currentPage++;render(false);$('library-count').scrollIntoView({block:'start'});});
 $('library-results').addEventListener('click',function(ev){var b=ev.target.closest('button[data-save]');if(!b)return;var id=b.dataset.save;if(saved.has(id))saved.delete(id);else saved.add(id);try{localStorage.setItem('oa-saved-records',JSON.stringify(Array.from(saved)));}catch(e){}if($('filter-saved').value){render(false);}else{b.setAttribute('aria-pressed',String(saved.has(id)));b.textContent=saved.has(id)?'Saved ✓':'Save record';}});
 render(true);
}
function showCollections(){
 $('collection-grid').innerHTML=collections.map(function(c){var count=evs.filter(function(e){return collectionHas(e,c);}).length;return '<a class="collection" href="library.html?collection='+encodeURIComponent(c.id)+'"><div class="collection-mark"><span>CURATED COLLECTION</span><span aria-hidden="true">↗</span></div><h3>'+esc(c.title)+'</h3><p>'+esc(c.description)+'</p><span class="collection-count">'+count+' matching records</span></a>';}).join('');
}
function showPeople(){
 function render(){var q=normalize($('people-query').value),list=people.filter(function(p){return normalize([p.name,p.role,p.life,p.summary].join(' ')).includes(q);}).sort(function(a,b){return a.name.localeCompare(b.name);});
 $('people-count').textContent=list.length+' personal stories · editorial status shown separately';
 $('people-grid').innerHTML=list.length?list.map(function(p){var e=evs.find(function(e){return e.id===p.event||(p.events||[]).includes(e.id);});return '<article class="person"><div class="person-heading"><div class="role">'+esc(p.role||'Personal story')+'</div><h3><a href="people/'+encodeURIComponent(p.id)+'.html?view=text">'+esc(p.name)+'</a></h3><div class="person-life">'+esc(p.life||'')+'</div></div><div class="record-bottom"><span class="chip '+(p.status==='published'?'published':'review')+'">'+status(p)+'</span><span class="small">'+(p.sources||[]).length+' sources</span></div><div class="record-actions"><a href="people/'+encodeURIComponent(p.id)+'.html?view=text">Read story ↗</a>'+(e?'<a href="'+eventURL(e)+'">Related record</a>':'')+'</div></article>';}).join(''):'<p class="empty">No matching stories yet.</p>';}
 $('people-query').addEventListener('input',render);render();
}
function transparency(){
 var actual=evs.filter(function(e){return !theory(e)&&!good(e);}),claims=evs.filter(theory),positives=evs.filter(good),pub=evs.filter(function(e){return e.status==='published';}),review=evs.length-pub.length;
 var withPrimary=evs.filter(function(e){return (e.sources||[]).some(function(s){return s.tier===1;});}).length;
 var archiveSources=evs.flatMap(function(e){return e.sources||[];}),archived=archiveSources.filter(function(s){return !!s.archived_url;}).length,coverage={};
 actual.forEach(function(e){country(e).forEach(function(c){coverage[c]=(coverage[c]||0)+1;});});
 function stat(n,t,d){return '<div class="stat"><div class="number">'+n.toLocaleString()+'</div><div class="metric-name">'+t+'</div><div class="small">'+d+'</div></div>';}
 function bar(n,label,max){return '<div class="bar-row"><span>'+esc(label)+'</span><div class="bar-small" aria-hidden="true"><i style="width:'+Math.round(n/Math.max(max,1)*100)+'%"></i></div><span class="num">'+n+'</span></div>';}
 var recent=evs.filter(function(e){return (e.changelog||[]).length;}).flatMap(function(e){return e.changelog.map(function(x){return {id:e.id,title:e.title,date:x.date};});}).filter(function(x){return x.date;}).sort(function(a,b){return String(b.date).localeCompare(String(a.date));}).slice(0,8);
 var h='<div class="stats">'+stat(evs.length,'Indexed records','All categories, including claims and The Good')+stat(pub.length,'Published','Editorial status in the data')+stat(review,'Under review','Not cleared for publication')+'</div>';
 h+='<div class="dashboard-grid"><div class="panel"><h3>Editorial progress</h3><div class="progress-track" role="progressbar" aria-label="Published records" aria-valuemin="0" aria-valuemax="'+evs.length+'" aria-valuenow="'+pub.length+'"><div style="width:'+(100*pub.length/Math.max(evs.length,1)).toFixed(1)+'%"></div></div><p><strong>'+pub.length+' of '+evs.length+'</strong> records published under the recorded status. Publication is distinct from evidence strength.</p>'+bar(actual.length,'History',evs.length)+bar(claims.length,'Claims',evs.length)+bar(positives.length,'The Good',evs.length)+'</div><div class="panel"><h3>Documentation coverage</h3>'+bar(withPrimary,'With primary source',evs.length)+bar(archived,'Archived source links',archiveSources.length)+'<p class="small">'+archiveSources.length+' source citations; '+archived+' include archived links. Citations may refer to the same document. Presence of a link is not a verification result.</p><p class="small">'+people.length+' personal stories · '+people.filter(function(p){return p.status==='published';}).length+' published.</p></div></div>';
 h+='<section class="content-section dashboard-grid"><div class="panel"><h3>Evidence labels</h3>'+Object.keys(labels).map(function(k){return bar(evs.filter(function(e){return e.evidence_strength===k;}).length,labels[k],evs.length);}).join('')+'<p class="small"><a href="methodology.html">Read the label definitions.</a></p></div><div class="panel"><h3>Geographic coverage</h3><p><strong>'+Object.keys(coverage).length+'</strong> country or territory labels in historical records. Multi-country records appear in more than one grouping.</p>'+Object.keys(coverage).sort(function(a,b){return coverage[b]-coverage[a]||a.localeCompare(b);}).slice(0,8).map(function(c){return bar(coverage[c],c,evs.length);}).join('')+'<p class="small">This is archive coverage, not a comparative measure of atrocities or harm.</p></div></section>';
 h+='<section class="content-section panel"><h3>Recent recorded revisions</h3><p class="small">Dates are drawn from record change logs, not independently checked timestamps.</p>'+recent.map(function(r){return '<div class="queue-row"><div><a href="'+eventURL(r)+'">'+esc(r.title)+'</a></div><aside>'+esc(r.date)+'</aside></div>';}).join('')+'</section>';
 $('transparency-content').innerHTML=h;
 $('research-queue').innerHTML='<p class="small">'+queue.length+' proposed research subjects. None is presented as a verified new record until separately researched.</p>'+queue.map(function(q){return '<div class="queue-row"><div><h3>'+esc(q.title)+'</h3><p>'+esc(q.scope)+(q.source_lead?' · <a href="'+esc(q.source_lead)+'" target="_blank" rel="noopener">Source lead ↗</a>':' · Source discovery needed')+'</p></div><aside>'+esc(q.region)+'</aside></div>';}).join('');
}
Promise.all([get('data/events.json',true),get('data/good.json',true),get('data/expansion.json'),get('data/people.json'),get('data/collections.json'),get('data/research-queue.json'),get('data/current-patches.json')]).then(function(r){
 var seen=new Set();evs=asArray(r[0],'events').concat(asArray(r[1],'events'),asArray(r[2],'events')).filter(function(e){if(!e||!e.id||!e.type||seen.has(e.id))return false;seen.add(e.id);return true;});
 var patches=r[6]&&(r[6].patches||r[6])||{};evs.forEach(function(e){var p=patches[e.id];if(!p)return;if(p.current)e.current=p.current;if(p.court)e.court=p.court;if(p.sources_add){e.sources=e.sources||[];p.sources_add.forEach(function(s){if(!e.sources.some(function(x){return x.id===s.id;}))e.sources.push(s);});}});
 people=asArray(r[3],'people');collections=asArray(r[4],'collections');queue=asArray(r[5],'queue');
 if(page==='library')library();else if(page==='collections')showCollections();else if(page==='people')showPeople();else if(page==='transparency')transparency();
}).catch(function(e){var target=$('library-results')||$('collection-grid')||$('people-grid')||$('transparency-content');if(target)target.innerHTML='<p class="empty">Archive data could not be loaded. <a href="events/index.html">Open the original text index</a> or try refreshing.</p>';console.error(e);});
})();
