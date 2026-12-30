/* Research exhibitions: one collection, opened from collections.html?collection=<id>.
   Layout, top to bottom: a compact header (title, counts, actions), then the records
   (Theia search, period bar, filters, results), then the reading material
   (scope and questions, primary-source reading room, people, method, related themes). */
(function(){
 'use strict';

 /* Line icons drawn on a 24x24 grid so every symbol sits in the exact centre of its frame
    (text glyphs such as ⌖ sit off-centre and change size from font to font). */
 var ICONS={
  colonialism:'<circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><path d="M12 2.5v5M12 16.5v5M2.5 12h5M16.5 12h5"/>',
  labor:'<rect x="2.5" y="8.5" width="10" height="7" rx="3.5"/><rect x="11.5" y="8.5" width="10" height="7" rx="3.5"/>',
  displacement:'<path d="M4 8.5h15M15 4.5l4 4-4 4M20 15.5H5M9 11.5l-4 4 4 4"/>',
  repression:'<rect x="4" y="3.5" width="16" height="17" rx="1.5"/><path d="M8.5 3.5v17M12 3.5v17M15.5 3.5v17"/>',
  'mass-violence':'<path d="M12 2.5l2.2 6.6 6.8.4-5.4 4.2 1.9 6.8L12 16.6l-5.5 3.9 1.9-6.8L3 9.5l6.8-.4z"/>',
  famine:'<path d="M12 21.5V8M12 8c0-2.5 1.5-4.5 3.5-5.5.3 2.6-1 4.8-3.5 5.5zM12 8c0-2.5-1.5-4.5-3.5-5.5-.3 2.6 1 4.8 3.5 5.5zM12 13c.2-2.4 1.9-4.2 4.3-4.6 0 2.5-1.8 4.4-4.3 4.6zM12 13c-.2-2.4-1.9-4.2-4.3-4.6 0 2.5 1.8 4.4 4.3 4.6zM12 18c.2-2.4 1.9-4.2 4.3-4.6 0 2.5-1.8 4.4-4.3 4.6zM12 18c-.2-2.4-1.9-4.2-4.3-4.6 0 2.5 1.8 4.4 4.3 4.6z"/>',
  medical:'<path d="M9 3.5h6v5.5h5.5v6H15v5.5H9V15H3.5V9H9z"/>',
  environment:'<path d="M5 19c0-8 5-13.5 15-14.5-.5 10-6 15-14 14.5zM5 19l7.5-7.5"/>',
  rights:'<path d="M12 3.5v17M7 20.5h10M4.5 6.5h15M6.5 6.5l-3 7h6zM17.5 6.5l-3 7h6z"/><path d="M3.5 13.5a3 2 0 0 0 6 0M14.5 13.5a3 2 0 0 0 6 0"/>',
  justice:'<path d="M3.5 9 12 4l8.5 5zM5.5 9v8M9.5 9v8M14.5 9v8M18.5 9v8M3.5 20h17"/>',
  prevention:'<path d="M12 3 19.5 6v5.5c0 4.6-3.2 8.2-7.5 9.5-4.3-1.3-7.5-4.9-7.5-9.5V6z"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
  gender:'<path d="M3.5 8c2.8-2 5.7-2 8.5 0s5.7 2 8.5 0M3.5 12.5c2.8-2 5.7-2 8.5 0s5.7 2 8.5 0M3.5 17c2.8-2 5.7-2 8.5 0s5.7 2 8.5 0"/>',
  disability:'<circle cx="12" cy="4.8" r="1.8"/><path d="M12 7.5v6.5h5.5l2 5M12 10.5h5"/><path d="M9 11.2a5.2 5.2 0 1 0 6.4 7.3"/>',
  documents:'<path d="M6 2.5h8.5L19 7v14.5H6z"/><path d="M14.5 2.5V7H19M9 11.5h7M9 15h7M9 18.5h4.5"/>',
  claims:'<circle cx="12" cy="12" r="9"/><path d="M9.3 9.3a2.8 2.8 0 1 1 3.9 2.6c-.8.4-1.2 1-1.2 1.9v.7"/><circle cx="12" cy="17.2" r=".9" fill="currentColor" stroke="none"/>',
  press:'<path d="M4.5 4.5h12v15h-12zM16.5 8.5h3v9a2 2 0 0 1-2 2h-1"/><path d="M7.5 8h6M7.5 11.5h6M7.5 15h4"/>',
  war:'<path d="M4 4l12 12M20 4 8 16M4 4v3l10.5 10.5M20 4v3L9.5 17.5M13.5 18.5l5-5M10.5 18.5l-5-5M16 16l4 4M8 16l-4 4"/>',
  detention:'<rect x="5" y="10.5" width="14" height="10" rx="1.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3M12 14.5v2.5"/>',
  faith:'<path d="M12 21v-9M8.5 21h7M12 12c-2-1.3-2.8-3-2-5 .4-1.2 1.5-2 2-4 .5 2 1.6 2.8 2 4 .8 2 0 3.7-2 5zM5 21v-6M19 21v-6M5 12.5v-1M19 12.5v-1"/>',
  women:'<circle cx="12" cy="8.5" r="5"/><path d="M12 13.5V21M8.5 17.5h7"/>',
  children:'<circle cx="8" cy="6" r="2.5"/><path d="M8 8.5V15M8 15l-2.5 5.5M8 15l2.5 5.5M4 12l4-1.5 7 3"/><circle cx="17" cy="10.5" r="2"/><path d="M17 12.5V17M17 17l-1.5 3.5M17 17l1.5 3.5M15 13.5l5 1"/>',
  police:'<path d="M12 2.8 14.5 5h4.7v5.2c0 5-3 8.7-7.2 10.8-4.2-2.1-7.2-5.8-7.2-10.8V5h4.7z"/><path d="m12 8 1.2 2.5 2.8.4-2 1.9.5 2.7-2.5-1.3-2.5 1.3.5-2.7-2-1.9 2.8-.4z"/>',
  _default:'<path d="M12 3.5 20.5 12 12 20.5 3.5 12z"/>'
 };
 function icon(id){return '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" focusable="false">'+(ICONS[id]||ICONS._default)+'</svg>';}

 function open(opts){
  var R=window.OAResearch,esc=R.esc,tr=R.tr,$=function(id){return document.getElementById(id);};
  var d=opts.detail,list=opts.list,guide=opts.guide||{};
  var pub=list.filter(function(e){return e.status==='published';});
  var countries=Array.from(new Set(list.flatMap(opts.country))).sort();
  var ids=new Set(list.map(function(e){return e.id;}));
  var people=opts.people.filter(function(p){return [p.event].concat(p.events||[]).some(function(id){return ids.has(id);});});
  var related=opts.collections.filter(function(c){return c.id!==d.id&&(opts.members.get(c.id)||[]).some(function(e){return ids.has(e.id);});}).slice(0,5);
  var periods=R.periods.map(function(p){return {p:p,n:list.filter(function(e){return R.inPeriod(e,p);}).length};});
  var max=Math.max(1,...periods.map(function(x){return x.n;}));

  // Distinct tier-one source URLs on published records, for the reading room.
  var pairs=[],seen=new Set();
  pub.forEach(function(e){(e.sources||[]).filter(function(s){return s.tier===1&&R.safeURL(s.url);}).forEach(function(s){if(!seen.has(s.url)){seen.add(s.url);pairs.push({e:e,s:s});}});});
  pairs.sort(function(a,b){return String(a.s.publisher||'').localeCompare(String(b.s.publisher||''))||String(a.s.title||'').localeCompare(String(b.s.title||''));});

  var detail=$('collection-detail'),query=$('collection-query'),grid=$('collection-grid'),search=query.closest('.collection-search');
  var request=0,page=1,limit=18,activePeriod='';
  document.body.classList.add('exhibition-open');
  var hero=document.querySelector('.hero');if(hero)hero.hidden=true;
  var name=tr(d.title,d.title_es||d.title),about=tr(d.description,d.description_es||d.description);document.title=name+' | Our Atrocities';

  var stats=[[list.length,tr('records','registros')],[pub.length,tr('published','publicados')],[list.length-pub.length,tr('under review','en revisión')],[countries.length,tr('places','lugares')],[pairs.length,tr('primary sources','fuentes primarias')]];
  var libURL='index.html?collection='+encodeURIComponent(d.id);

  // 1. Compact header.
  detail.hidden=false;
  detail.innerHTML='<div class="exhibition-top"><a class="back-link" href="index.html#themes">← '+tr('All themes','Todos los temas')+'</a></div>'+
   '<div class="exhibition-head"><span class="collection-symbol" aria-hidden="true">'+icon(d.id)+'</span><div><span class="eyebrow">'+tr('Research exhibition','Exposición de investigación')+'</span><h1>'+esc(name)+'</h1><p>'+esc(about)+'</p></div></div>'+
   '<div class="exhibition-bar"><dl class="exhibition-stats">'+stats.map(function(x){return '<div><dt>'+esc(x[1])+'</dt><dd>'+x[0]+'</dd></div>';}).join('')+'</dl>'+
   '<div class="exhibition-actions">'+R.saveButton('collection',d.id,tr('Save','Guardar'))+'<a class="btn" href="'+libURL+'">'+tr('Open in the Evidence Vault','Abrir en la Bóveda de evidencias')+'</a><a class="btn" href="workspace.html">'+tr('Workspace','Espacio')+'</a></div></div>'+
   '<nav class="exhibition-jump" aria-label="'+tr('Exhibition sections','Secciones')+'"><a href="#exhibition-records">'+tr('Records','Registros')+'</a><a href="#exhibition-context">'+tr('Scope and questions','Alcance y preguntas')+'</a><a href="#exhibition-sources">'+tr('Primary sources','Fuentes primarias')+'</a>'+(people.length?'<a href="#exhibition-people">'+tr('People','Personas')+'</a>':'')+'</nav>';

  // 2. Records: Theia search, period bar, filters, results.
  var tools=document.createElement('section');tools.className='panel exhibition-record-controls';tools.id='exhibition-records';
  tools.innerHTML='<div class="exhibition-records-head"><h2>'+tr('Records','Registros')+'</h2><p id="collection-match-count" role="status" class="muted"></p></div>'+
   '<div class="exhibition-timeline" id="exhibition-timeline" role="group" aria-label="'+tr('Filter records by period','Filtrar por período')+'"><button type="button" data-period="" aria-pressed="true"><span>'+tr('All periods','Todos')+'</span><strong>'+list.length+'</strong></button>'+
   periods.map(function(x){return '<button type="button" data-period="'+x.p.id+'" aria-pressed="false" '+(x.n?'':'disabled')+'><span>'+esc(x.p.label)+'</span><strong>'+x.n+'</strong><i style="--extent:'+Math.round(x.n/max*100)+'%"></i></button>';}).join('')+'</div>'+
   '<div class="exhibition-filters"><label>'+tr('Status','Estado')+'<select id="exhibition-status"><option value="published">'+tr('Published only','Solo publicados')+'</option><option value="">'+tr('All records','Todos los registros')+'</option><option value="review">'+tr('Under review','En revisión')+'</option></select></label>'+
   '<label>'+tr('Place','Lugar')+'<select id="exhibition-country"><option value="">'+tr('All places','Todos los lugares')+'</option>'+countries.map(function(c){return '<option>'+esc(c)+'</option>';}).join('')+'</select></label>'+
   '<label>'+tr('Sort','Ordenar')+'<select id="exhibition-sort"><option value="chronological">'+tr('Oldest first','Más antiguos')+'</option><option value="recent">'+tr('Newest first','Más recientes')+'</option><option value="title">'+tr('Title A–Z','Título A–Z')+'</option></select></label></div>';
  grid.before(tools);
  query.placeholder=tr('Ask Theia about this theme…','Pregunte a Theia sobre este tema…');
  if(search)tools.insertBefore(search,tools.querySelector('.exhibition-timeline'));
  var ident=search&&search.querySelector('.theia-identity span:last-child');if(ident)ident.textContent=tr('Search this theme','Buscar en este tema');
  grid.classList.add('exhibition-results');
  var pager=document.createElement('div');pager.className='pagination';
  pager.innerHTML='<button class="btn" id="exhibition-prev">'+tr('Previous','Anterior')+'</button><span id="exhibition-page"></span><button class="btn" id="exhibition-next">'+tr('Next','Siguiente')+'</button>';
  grid.after(pager);

  // 3. Reading material, after the results.
  var more=document.createElement('section');more.className='panel exhibition-more';
  more.innerHTML='<div class="exhibition-intro" id="exhibition-context"><div><h2>'+tr('Research scope','Alcance de investigación')+'</h2>'+(R.lang()==='es'?'<span class="small">Texto editorial en inglés</span>':'')+'<p>'+esc(guide.scope||d.description)+'</p><div class="exhibition-lenses">'+(guide.lenses||[]).map(function(x){return '<span>'+esc(x)+'</span>';}).join('')+'</div></div>'+
   ((guide.questions||[]).length?'<aside><h3>'+tr('Questions to explore','Preguntas para explorar')+'</h3><ol>'+guide.questions.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ol></aside>':'')+'</div>'+
   '<div class="exhibition-section" id="exhibition-sources"><div class="exhibition-section-head"><div><h2>'+tr('Primary-source reading room','Sala de fuentes primarias')+'</h2><p class="small">'+tr('Distinct tier-one citations on this theme’s published records, by publisher. Inclusion does not endorse every statement in a source.','Citas primarias distintas de los registros publicados, por editorial. Su inclusión no respalda todas las afirmaciones.')+'</p></div><a class="btn" href="'+libURL+'&amp;source=primary">'+tr('Records with primary sources','Registros con fuentes primarias')+'</a></div>'+
   '<div class="exhibition-source-list">'+pairs.slice(0,6).map(sourceRow).join('')+(pairs.length?'':'<p class="small">'+tr('No published primary sources indexed yet.','No hay fuentes primarias publicadas.')+'</p>')+'</div>'+
   (pairs.length>6?'<details class="exhibition-source-more"><summary>'+tr('Show all '+pairs.length+' primary sources','Mostrar las '+pairs.length+' fuentes')+'</summary><div class="exhibition-source-list">'+pairs.slice(6).map(sourceRow).join('')+'</div></details>':'')+'</div>'+
   (people.length?'<div class="exhibition-section" id="exhibition-people"><h2>'+tr('People in the record','Personas en el registro')+'</h2><div class="exhibition-people">'+people.slice(0,8).map(function(p){return '<a href="people/'+encodeURIComponent(p.id)+'.html"><b>'+esc(p.name)+'</b><span>'+esc(p.role||tr('Personal story','Historia personal'))+'</span></a>';}).join('')+'</div></div>':'')+
   '<details class="collection-method"><summary>'+tr('How the exhibition is assembled','Cómo se organiza la exposición')+'</summary><p>'+tr('Membership follows archive categories, title keywords and, for some themes, a list of records chosen one by one. This exhibition is a connected research view, not an exhaustive or individually verified historical survey. The reading guidance is distinct from sourced claims. Each record retains its own evidence classification.','La pertenencia sigue categorías, palabras clave y, en algunos temas, una lista de registros elegidos uno por uno. Esta exposición conecta registros; no es un estudio exhaustivo ni verificado individualmente. La guía de lectura es distinta de las afirmaciones documentadas.')+'</p></details>'+
   (related.length?'<div class="collection-related"><span>'+tr('Related themes','Temas relacionados')+'</span>'+related.map(function(c){return '<a href="collections.html?collection='+encodeURIComponent(c.id)+'">'+esc(tr(c.title,c.title_es||c.title))+'</a>';}).join('')+'</div>':'');
  pager.after(more);

  function sourceRow(o){return '<a href="'+R.sourceURL(o.e.id,o.s.id)+'"><span class="source-doc-icon" aria-hidden="true">'+icon('documents')+'</span><span><small>'+esc(o.s.publisher||tr('Publisher not recorded','Editorial no registrada'))+'</small><b>'+esc(o.s.title||'Untitled source')+'</b><small>'+esc(o.e.title)+'</small></span><span aria-hidden="true">›</span></a>';}

  function choosePeriod(p){activePeriod=p;page=1;tools.querySelectorAll('[data-period]').forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.period===p));});render();}
  tools.addEventListener('click',function(e){var b=e.target.closest('[data-period]');if(b)choosePeriod(b.dataset.period);});
  ['exhibition-country','exhibition-status','exhibition-sort'].forEach(function(id){$(id).addEventListener('change',function(){page=1;render();});});
  $('exhibition-prev').addEventListener('click',function(){page--;render();tools.scrollIntoView({block:'start'});});
  $('exhibition-next').addEventListener('click',function(){page++;render();tools.scrollIntoView({block:'start'});});

  async function render(){
   if(window.Theia&&window.Theia.orderFor)window.Theia.orderFor(query,$('exhibition-sort'),tr('Best match','Más relevantes'));
   var version=++request,q=query.value.trim(),matches=null,status=$('exhibition-status').value,place=$('exhibition-country').value,sort=$('exhibition-sort').value,p=R.periods.find(function(x){return x.id===activePeriod;});
   if(q&&window.Theia&&window.Theia.searchScoped){$('collection-match-count').textContent=tr('Theia is searching…','Theia está buscando…');try{matches=new Map((await window.Theia.searchScoped(q,list.map(function(e){return e.id;}))).map(function(id,i){return [id,i];}));}catch(e){}if(version!==request)return;}
   var filtered=list.filter(function(e){return (!status||(status==='published'?e.status==='published':e.status!=='published'))&&(!place||opts.country(e).includes(place))&&(!p||R.inPeriod(e,p))&&(!q||(matches?matches.has(e.id):opts.searchText(e).includes(q.toLowerCase())));});
   filtered.sort(function(a,b){if(sort==='match'&&matches)return matches.get(a.id)-matches.get(b.id);return sort==='title'?a.title.localeCompare(b.title):((R.startYear(a)||0)-(R.startYear(b)||0))*(sort==='recent'?-1:1)||a.title.localeCompare(b.title);});
   var pages=Math.max(1,Math.ceil(filtered.length/limit));page=Math.min(Math.max(1,page),pages);
   $('collection-match-count').textContent=filtered.length+' '+tr(filtered.length===1?'matching record':'matching records','registros coincidentes');
   $('exhibition-page').textContent=tr('Page','Página')+' '+page+' / '+pages;$('exhibition-prev').disabled=page===1;$('exhibition-next').disabled=page===pages;pager.hidden=pages===1;
   grid.className='result-list exhibition-results';
   grid.innerHTML=filtered.slice((page-1)*limit,page*limit).map(function(e){return '<article class="record-card">'+(opts.recordImage?opts.recordImage(e):'')+'<div class="record-header"><div class="record-kind">'+esc(opts.categoryName(e))+'</div>'+R.saveButton('record',e.id,tr('Save','Guardar'))+'</div><h3><a href="'+R.recordURL(e.id)+'">'+esc(e.title)+'</a></h3><p class="record-summary" title="'+esc(R.summaryLine(e))+'">'+esc(R.summaryLine(e))+'</p><div class="record-date">'+esc(e.date.display)+' · '+esc(opts.country(e).join(', '))+'</div><div class="record-bottom"><span class="chip '+(e.status==='published'?'published':'review')+'">'+(e.status==='published'?tr('Published','Publicado'):tr('Under review','En revisión'))+'</span><span class="chip">'+esc(opts.labels[e.evidence_strength]||'Not assessed')+'</span><span class="small">'+(e.sources||[]).length+' '+tr('citations','citas')+'</span></div><div class="record-actions"><a href="'+R.recordURL(e.id)+'">'+tr('Read record','Leer registro')+' ↗</a><a href="atlas.html#event='+encodeURIComponent(e.id)+'">'+tr('On globe','En el atlas')+'</a></div></article>';}).join('')||'<p class="empty">'+tr('No records match these filters. Try another period, place, status or question.','Ningún registro coincide. Pruebe otro período, lugar, estado o consulta.')+'</p>';
   if(opts.bindRecordImages)opts.bindRecordImages(grid);
  }
  var timer;query.addEventListener('input',function(){clearTimeout(timer);page=1;timer=setTimeout(render,120);});render();
 }
 window.OAExhibitions={open:open,icon:icon};
})();
