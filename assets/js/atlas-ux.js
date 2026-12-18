/* Presentation and spatial utilities shared by the atlas and older event permalinks. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
  var norm = function (lon) { return ((lon + 540) % 360) - 180; };
  var rad = Math.PI / 180;
  function distance(a, b) {
    var x = Math.sin((b.lat-a.lat)*rad/2), y = Math.sin(norm(b.lng-a.lng)*rad/2);
    return 2 * Math.asin(Math.min(1, Math.sqrt(x*x + Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*y*y))) / rad;
  }
  function mean(g) {
    var x=0,y=0,z=0;
    g.forEach(function (p) { var a=p.lat*rad,b=p.lng*rad; x+=Math.cos(a)*Math.cos(b);y+=Math.cos(a)*Math.sin(b);z+=Math.sin(a); });
    return {lat:Math.atan2(z,Math.hypot(x,y))/rad,lng:Math.atan2(y,x)/rad};
  }
  function cluster(records, altitude, selected) {
    var radius = Math.max(.14, Math.min(14, altitude * 6.3)), groups=[], singles=[];
    records.slice().sort(function(a,b){return a.id.localeCompare(b.id);}).forEach(function (e) {
      if (e.id === selected) { singles.push(e); return; }
      var p={lat:e.location.lat,lng:e.location.lng,record:e};
      if (!Number.isFinite(p.lat)||!Number.isFinite(p.lng)) return;
      var best=null, d=radius;
      groups.forEach(function(g){var n=distance(p,g.center);if(n<d){d=n;best=g;}});
      if(!best){groups.push({center:p,points:[p]});return;}
      best.points.push(p);best.center=mean(best.points);
    });
    var clusters=[];
    groups.forEach(function(g){
      if(g.points.length===1) singles.push(g.points[0].record);
      else clusters.push({id:'cluster:'+g.points.map(function(p){return p.record.id;}).join('|'),location:g.center,members:g.points.map(function(p){return p.record;}),cluster:true});
    });
    return {singles:singles,clusters:clusters};
  }
  // Labels follow present-day geographic features, not inferred historical boundaries.
  function geographicLabels(features) {
    return (features || []).map(function(f) {
      var g=f.geometry, polys=g && (g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[]);
      if(!polys || !polys.length) return null;
      var best=null, area=0;
      polys.forEach(function(poly){
        var ring=poly[0]||[], pts=ring.map(function(p){return {lat:p[1],lng:p[0]};});
        if(pts.length<4) return;
        var base=pts[0].lng,a=0,cx=0,cy=0;
        for(var i=0;i<pts.length-1;i++){var p=pts[i],q=pts[i+1],x=norm(p.lng-base),y=p.lat,u=norm(q.lng-base),v=q.lat,k=x*v-u*y;a+=k;cx+=(x+u)*k;cy+=(y+v)*k;}
        if(Math.abs(a)>area && Math.abs(a)>0.00001){area=Math.abs(a);best={lat:cy/(3*a),lng:norm(cx/(3*a)+base)};}
      });
      if(!best)return null;
      return {name:String(f.properties.name||'').replace('United States of America','United States'),lat:best.lat,lng:best.lng,area:area/2,kind:f.properties.kind||'country',feature:f};
    }).filter(Boolean).sort(function(a,b){return b.area-a.area;});
  }
  function markerGate(now) {
    var last=null; now=now||function(){return Date.now();};
    return {mark:function(ev){last={t:now(),x:ev&&ev.clientX,y:ev&&ev.clientY};},
      blocks:function(ev){if(!last||now()-last.t>650)return false;
        if(!ev||!Number.isFinite(ev.clientX)||!Number.isFinite(ev.clientY)||!Number.isFinite(last.x))return true;
        return Math.hypot(ev.clientX-last.x,ev.clientY-last.y)<28;},
      clear:function(){last=null;}};
  }
  var pointerGate=markerGate();
  function markerTarget(ev){var t=ev&&ev.target;return !!(t&&t.closest&&t.closest('.oa-cluster-button,.node,.oa-cluster-anchor')); }
  function suppressGeography(ev){if(markerTarget(ev))return true;return pointerGate.blocks(ev);}
  function bindMarker(button){
    ['pointerdown','pointerup','mousedown','mouseup','touchstart','touchend','click','dblclick','contextmenu'].forEach(function(name){
      button.addEventListener(name,function(ev){pointerGate.mark(ev);ev.stopPropagation();});
    });
  }
  var ui={}, callbacks={}, currentMode='globe', currentRecords=[], flatFeatures=[], flatLabels=[], flatScale=1, flatCenter={lat:0,lng:0}, flatDrag=null, flatMoved=false;
  var lang=function(en,es){return window.OAPrefs && window.OAPrefs.lang()==='es'?es:en;};
  function install() {
    if(!$('globe') || $('oa-mapbar'))return;
    document.documentElement.classList.add('oa-institution');
    ['pointerdown','pointerup','click'].forEach(function(name){document.addEventListener(name,function(ev){
      if(markerTarget(ev))pointerGate.mark(ev);else if(name==='pointerdown')pointerGate.clear();
    },true);});

    var header=document.querySelector('.topbar'), views=document.querySelector('.views');
    if(!header||!views)return;
    var brand=header.querySelector('.brand'), tagline=brand.querySelector('p');
    if(tagline)tagline.textContent=lang('History, documented through evidence.','Historia documentada mediante pruebas.');
    var link=document.createElement('a');link.href='index.html';link.className='oa-brand-link';link.setAttribute('aria-label','Our Atrocities home');
    brand.parentNode.insertBefore(link,brand);link.appendChild(brand);
    var nav=document.createElement('nav');nav.className='oa-institution-nav';nav.setAttribute('aria-label','Research navigation');
    nav.innerHTML='<a href="index.html" aria-current="page">'+lang('Atlas','Atlas')+'</a><a href="library.html">'+lang('Library','Biblioteca')+'</a><a href="collections.html">'+lang('Collections','Colecciones')+'</a><a href="people/index.html">'+lang('People','Personas')+'</a><details class="oa-nav-more"><summary>'+lang('More','Más')+'</summary><div><a href="library.html">Library</a><a href="collections.html">Collections</a><a href="people/index.html">People</a><a href="now.html">Now · updates</a><a href="progress.html">The Good · progress &amp; repair</a><a href="history/index.html">'+lang('Country histories','Historias por país')+'</a><a href="transparency.html">'+lang('Transparency','Transparencia')+'</a><a href="methodology.html">'+lang('Evidence standard','Norma de evidencia')+'</a><a href="research.html">'+lang('Research sources','Fuentes')+'</a><a href="about.html">'+lang('About our mission','Nuestra misión')+'</a></div></details>';
    header.appendChild(nav);
    var menu=nav.querySelector('details');
    menu.addEventListener('keydown',function(ev){if(ev.key==='Escape'){menu.open=false;menu.querySelector('summary').focus();}});
    document.addEventListener('pointerdown',function(ev){if(menu.open&&!menu.contains(ev.target))menu.open=false;});

    // Keep Theia immediately after the identity. The existing settings and Lessons stay available.
    var mapbar=document.createElement('div');mapbar.id='oa-mapbar';mapbar.className='oa-mapbar';
    header.after(mapbar);mapbar.appendChild(views);
    var tabs=views.querySelector('.tabs'), covert=$('toggle-covert');
    if(covert){
      covert.textContent=lang('Covert','Encubierto');covert.title=lang('Documented covert operations and cover-ups','Operaciones y encubrimientos documentados');
      var claims=document.createElement('button');claims.type='button';claims.id='toggle-claims';claims.className='section-btn';claims.dataset.section='claims';claims.setAttribute('aria-pressed','false');claims.textContent=lang('Claims','Afirmaciones');covert.after(claims);
    }
    $('toggle-facts').textContent=lang('History','Historia');
    $('toggle-facts').title=lang('Documented historical records','Registros históricos documentados');
    var good=$('toggle-good');if(good)good.title='The Good · progress, prevention and repair';
    var scope=document.createElement('span');scope.className='oa-map-scope';scope.textContent=lang('Explore','Explorar');tabs.prepend(scope);

    var oldAbout=$('open-about');if(oldAbout){oldAbout.textContent=lang('About','Acerca de');oldAbout.title='About the atlas';}
    var settings=$('open-settings');if(settings)header.appendChild(settings);
    var maptools=document.createElement('div'); maptools.className='oa-canvas-tools';
    maptools.innerHTML='<div class="oa-view-switch" role="group" aria-label="View mode"><button data-view="globe" aria-pressed="true">3D</button><button data-view="map" aria-pressed="false">2D</button><button data-view="list" aria-pressed="false">'+lang('List','Lista')+'</button></div><div class="oa-map-control" role="group" aria-label="Map controls"><button data-map-action="plus" aria-label="Zoom in" title="Zoom in">+</button><button data-map-action="minus" aria-label="Zoom out" title="Zoom out">−</button><button data-map-action="home" aria-label="Reset map" title="Reset map">⌂</button><button data-map-action="labels" aria-label="Toggle geographic labels" title="Toggle geographic labels" aria-pressed="true">Aa</button><button data-map-action="borders" aria-label="Toggle present-day borders" title="Toggle present-day borders" aria-pressed="true">▧</button><button data-map-action="rotate" aria-label="Toggle globe rotation" title="Toggle globe rotation" aria-pressed="false">↻</button></div>';
    document.body.appendChild(maptools);
    var status=document.createElement('div');status.className='oa-atlas-status';status.id='oa-atlas-status';status.setAttribute('role','status');
    status.innerHTML='<span class="oa-status-dot"></span><span id="oa-atlas-status-text">'+lang('Preparing the atlas…','Preparando el atlas…')+'</span><a href="transparency.html">'+lang('Coverage & verification','Cobertura y verificación')+'</a>';document.body.appendChild(status);
    var loader=document.createElement('div');loader.id='oa-atlas-loading';loader.className='oa-loader';loader.setAttribute('role','status');
    loader.innerHTML='<span class="oa-loader-ring" aria-hidden="true"></span><h2>'+lang('Loading the historical atlas','Cargando el atlas histórico')+'</h2><p>'+lang('Preparing the globe and its records.','Preparando el globo y sus registros.')+'</p><a href="library.html">'+lang('Open research library instead','Abrir biblioteca de investigación')+'</a>';
    document.body.appendChild(loader);
    var flat=document.createElement('div');flat.id='oa-flat-map';flat.className='oa-flat-map';flat.hidden=true;
    flat.innerHTML='<div class="oa-map-frame"><svg id="oa-map-svg" viewBox="0 0 1000 500" role="img" aria-label="World map, modern boundaries."><g id="oa-flat-world"></g><g id="oa-flat-labels"></g><g id="oa-flat-markers"></g></svg><div class="oa-map-caption">Present-day boundaries · equirectangular projection · locations may be approximate</div></div>';document.body.appendChild(flat);
    var list=document.createElement('section');list.id='oa-atlas-list';list.className='oa-atlas-list';list.hidden=true;list.setAttribute('aria-label','Current records');
    list.innerHTML='<header><h2>'+lang('Records in this view','Registros en esta vista')+'</h2><a href="library.html">'+lang('Open full library','Abrir biblioteca')+' ↗</a></header><div id="oa-atlas-list-body"></div>';document.body.appendChild(list);
    var tray=document.createElement('aside');tray.id='oa-cluster-tray';tray.className='oa-cluster-tray';tray.hidden=true;tray.setAttribute('aria-labelledby','oa-cluster-title');
    tray.innerHTML='<header><div><h2 id="oa-cluster-title"></h2><p id="oa-cluster-note"></p></div><button id="oa-close-cluster" aria-label="Close record group">×</button></header><div class="oa-cluster-tools"><button type="button" id="oa-cluster-zoom">Zoom to records</button><label class="oa-cluster-search-label"><span class="oa-visually-hidden">Filter this group</span><input type="search" id="oa-cluster-query" placeholder="Filter this group…"></label></div><div id="oa-cluster-body"></div>';document.body.appendChild(tray);
    ui={loader:loader,tools:maptools,status:status,flat:flat,list:list,tray:tray};
    maptools.addEventListener('click',function(ev){
      var b=ev.target.closest('button');if(!b)return;
      if(b.dataset.view){showMode(b.dataset.view);return;}
      var k=b.dataset.mapAction;
      if(currentMode==='map' && ['plus','minus','home','labels','borders'].includes(k)){
        if(k==='home'){flatScale=1;flatCenter={lat:0,lng:0};}
        else if(k==='plus'||k==='minus')flatScale=Math.max(1,Math.min(10,flatScale*(k==='plus'?1.5:1/1.5)));
        else { b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true')); }
        renderFlat();
      } else if(callbacks.action)callbacks.action(k,b);
    });
    function closeGroup(){tray.hidden=true;if(ui.clusterOpener&&ui.clusterOpener.isConnected)ui.clusterOpener.focus();}
    $('oa-close-cluster').addEventListener('click',closeGroup);
    tray.addEventListener('keydown',function(e){if(e.key==='Escape'){e.stopPropagation();closeGroup();}});
    $('oa-cluster-query').addEventListener('input',renderClusterRows);
    $('oa-cluster-zoom').addEventListener('click',function(){if(ui.clusterZoom)ui.clusterZoom();});

    list.addEventListener('click',selectRecord);tray.addEventListener('click',selectRecord);
    flat.addEventListener('click',function(ev){
      if(flatMoved)return;var c=ev.target.closest('[data-cluster]'),r=ev.target.closest('[data-record]'),p=ev.target.closest('[data-place]');
      if(c&&ui.flatClusterMap[c.dataset.cluster]){var g=ui.flatClusterMap[c.dataset.cluster];openCluster(g.members,c,function(){flatCenter=g.location;flatScale=Math.min(10,flatScale*1.8);renderFlat();});}
      else if(r)selectRecord(ev);else if(p&&callbacks.place)callbacks.place(p.dataset.place);
    });
    flat.addEventListener('keydown',function(ev){if((ev.key==='Enter'||ev.key===' ')&&ev.target.matches('[data-record],[data-cluster],[data-place]')){ev.preventDefault();ev.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));}});
    var svg=$('oa-map-svg');
    svg.addEventListener('pointerdown',function(ev){flatMoved=false;if(flatScale<=1)return;flatDrag={x:ev.clientX,y:ev.clientY,lat:flatCenter.lat,lng:flatCenter.lng};});
    svg.addEventListener('pointermove',function(ev){if(!flatDrag)return;var dx=ev.clientX-flatDrag.x,dy=ev.clientY-flatDrag.y;if(Math.hypot(dx,dy)<7&&!flatMoved)return;flatMoved=true;flatCenter={lat:Math.max(-90,Math.min(90,flatDrag.lat+dy*180/svg.clientHeight/flatScale)),lng:Math.max(-180,Math.min(180,flatDrag.lng-dx*360/svg.clientWidth/flatScale))};renderFlat();});
    globalThis.addEventListener('pointerup',function(){flatDrag=null;setTimeout(function(){flatMoved=false;},0);});
    svg.addEventListener('wheel',function(ev){ev.preventDefault();flatScale=Math.max(1,Math.min(10,flatScale*(ev.deltaY<0?1.15:1/1.15)));renderFlat();},{passive:false});
    document.addEventListener('keydown',function(ev){if(ev.key==='Escape'&&!tray.hidden)tray.hidden=true;});
    new MutationObserver(function(){if(!$('story').hidden)tray.hidden=true;}).observe($('story'),{attributes:true,attributeFilter:['hidden']});
    if(/[?&]view=text\b/.test(location.search))loader.hidden=true;
    // Accessible default even if the script responsible for launching WebGL never completes.
    ui.timeout=setTimeout(function(){if(!loader.hidden){fail('The globe is taking longer than expected. You can continue in the library or try the list.');}},15000);
  }
  function selectRecord(ev){
    var b=ev.target.closest('[data-record]');if(!b)return;
    if(callbacks.open){ev.preventDefault();if(ui.tray)ui.tray.hidden=true;callbacks.open(b.dataset.record);}
  }
  function recordRow(e){
    var status=e.status==='published'?'Published':'Under review', evidence=String(e.evidence_strength||'Not assessed').replace(/-/g,' ');
    return '<a class="oa-record-row" data-record="'+esc(e.id)+'" href="events/'+esc(e.id)+'.html?view=text"><div><b>'+esc(e.title)+'</b><span>'+esc((e.date||{}).display)+' · '+esc((e.location||{}).country)+'</span></div><span class="oa-record-meta">'+esc(status)+'<small>'+esc(evidence)+'</small></span></a>';
  }
  function renderClusterRows(){
    var q=$('oa-cluster-query').value.toLowerCase().trim(),list=(ui.clusterRecords||[]).filter(function(e){return !q||(e.title+' '+(e.date||{}).display+' '+(e.location||{}).country).toLowerCase().includes(q);});
    $('oa-cluster-body').innerHTML=list.length?list.slice().sort(function(a,b){return a.title.localeCompare(b.title);}).map(recordRow).join(''):'<p class="oa-empty">No matching records in this group.</p>';
  }
  function openCluster(records, opener, zoom){
    if(!ui.tray)return;if(callbacks.cluster)callbacks.cluster();
    ui.clusterOpener=opener;ui.clusterRecords=records;ui.clusterZoom=zoom;
    $('oa-cluster-title').textContent=records.length+' records in this area';
    $('oa-cluster-note').textContent='Choose a record, or zoom in to reveal individual locations.';
    $('oa-cluster-query').value='';$('oa-cluster-zoom').disabled=!zoom;
    renderClusterRows();ui.tray.hidden=false;$('oa-close-cluster').focus();
  }
  function showMode(mode){
    if(!ui.flat)return;currentMode=mode;document.body.dataset.atlasView=mode; if(ui.loader)ui.loader.hidden=mode!=='globe'||!!ui.loaded;
    $('globe').hidden=mode!=='globe';ui.flat.hidden=mode!=='map';ui.list.hidden=mode!=='list';
    ui.tray.hidden=true;ui.tools.querySelectorAll('[data-view]').forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.view===mode));});
    ui.tools.querySelectorAll('[data-map-action]').forEach(function(b){b.disabled=mode==='list'||(mode==='map'&&b.dataset.mapAction==='rotate');});
    if(mode==='map')renderFlat();
    if(mode==='list')renderList();
    if(callbacks.mode)callbacks.mode(mode,ui.tools);
  }
  function update(records, selected){
    currentRecords=records;ui.selected=selected;
    if(!ui.status)return;
    $('oa-atlas-status-text').textContent=records.length+' records in view';
    if(currentMode==='list')renderList();
    if(currentMode==='map')renderFlat();
  }
  function renderList(){
    $('oa-atlas-list-body').innerHTML=currentRecords.length?currentRecords.slice().sort(function(a,b){return a.title.localeCompare(b.title);}).map(recordRow).join(''):'<p class="oa-empty">No records match this view. Adjust your filters or timeline.</p>';
  }
  function ready(){ui.loaded=true;if(ui.loader)ui.loader.hidden=true;clearTimeout(ui.timeout);}
  function fail(message){
    ui.loaded=false;if(!ui.loader)return;clearTimeout(ui.timeout);
    ui.loader.innerHTML='<h2>Globe unavailable</h2><p>'+esc(message)+'</p><div><button data-fallback="map">Try 2D map</button> <button data-fallback="list">Browse list</button></div><a href="library.html">Open research library</a>';
    ui.loader.querySelectorAll('button').forEach(function(b){b.addEventListener('click',function(){ui.loader.hidden=true;showMode(b.dataset.fallback);});});
    ui.loader.hidden=currentMode!=='globe';
  }
  function setFeatures(features,labels){flatFeatures=features||[];flatLabels=labels||[];if(currentMode==='map')renderFlat();}
  var proj=function(lat,lng){return [(lng+180)/360*1000,(90-lat)/180*500];};
  function pathGeometry(f){
    var g=f.geometry;if(!g)return '';var polys=g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[];
    return polys.map(function(poly){return poly.map(function(r){return r.map(function(p,i){var v=proj(p[1],p[0]);return (i?'L':'M')+v[0].toFixed(1)+' '+v[1].toFixed(1);}).join('')+'Z';}).join('');}).join('');
  }
  function renderFlat(){
    if(!ui.flat)return;
    var world=$('oa-flat-world'),labels=$('oa-flat-labels'),markers=$('oa-flat-markers'),svg=$('oa-map-svg');
    var center=proj(flatCenter.lat,flatCenter.lng),w=1000/flatScale,h=500/flatScale;
    svg.setAttribute('viewBox',[Math.max(0,Math.min(1000-w,center[0]-w/2)),Math.max(0,Math.min(500-h,center[1]-h/2)),w,h].join(' '));
    if(!world.childNodes.length && flatFeatures.length)world.innerHTML=flatFeatures.map(function(f,i){return '<path d="'+pathGeometry(f)+'" data-place="'+esc(f.properties.name||'')+'" class="oa-world-path" tabindex="-1"><title>'+esc(f.properties.name||'')+'</title></path>';}).join('');
    var show=ui.tools.querySelector('[data-map-action="labels"]').getAttribute('aria-pressed')==='true';$('oa-flat-world').classList.toggle('oa-hide-borders',ui.tools.querySelector('[data-map-action="borders"]').getAttribute('aria-pressed')!=='true');
    labels.innerHTML=show?flatLabels.filter(function(l){return l.kind==='country'&&l.area>60/flatScale;}).slice(0,flatScale>2?130:28).map(function(l){var p=proj(l.lat,l.lng);return '<text x="'+p[0]+'" y="'+p[1]+'" class="oa-map-label" font-size="'+(8/Math.sqrt(flatScale))+'">'+esc(l.name)+'</text>';}).join(''):'';
    var c=cluster(currentRecords,2.25/flatScale,ui.selected),units=6/flatScale;ui.flatClusterMap={};
    markers.innerHTML=c.singles.map(function(e){var p=proj(e.location.lat,e.location.lng);return '<g data-record="'+esc(e.id)+'" role="button" tabindex="0" aria-label="'+esc(e.title)+'" transform="translate('+p+')"><circle r="'+units+'" class="oa-flat-pin"/><title>'+esc(e.title)+'</title></g>';}).join('')+c.clusters.map(function(g,i){var p=proj(g.location.lat,g.location.lng);ui.flatClusterMap[i]=g;return '<g data-cluster="'+i+'" role="button" tabindex="0" aria-label="'+g.members.length+' records in this area" transform="translate('+p+')"><circle r="'+(units*1.8)+'" class="oa-flat-cluster"/><text font-size="'+(12/flatScale)+'" class="oa-cluster-text" dy=".35em">'+g.members.length+'</text></g>';}).join('');
  }
  function enrichStory(el){
    if(!el||el.hidden)return;
    var headings=Array.from(el.querySelectorAll('h3'));
    if(headings.length<3 || el.querySelector('.oa-story-contents'))return;
    var nav=document.createElement('nav');nav.className='oa-story-contents';nav.setAttribute('aria-label','In this record');
    var title=document.createElement('h4');title.textContent='In this record';nav.appendChild(title);
    var list=document.createElement('div');nav.appendChild(list);
    headings.forEach(function(h,i){h.id='oa-section-'+i;var a=document.createElement('a');a.href='#'+h.id;a.textContent=h.textContent;a.addEventListener('click',function(ev){ev.preventDefault();h.scrollIntoView({behavior:'auto',block:'start'});h.setAttribute('tabindex','-1');h.focus({preventScroll:true});});list.appendChild(a);});
    headings[0].before(nav);
  }
  globalThis.OAAtlas={markerGate:markerGate,suppressGeography:suppressGeography,bindMarker:bindMarker,install:install,cluster:cluster,geographicLabels:geographicLabels,connect:function(c){callbacks=c||{};},update:update,ready:ready,fail:fail,showMode:showMode,openCluster:openCluster,features:setFeatures,enrichStory:enrichStory,mode:function(){return currentMode;}};
  if(typeof document!=='undefined')install();
})();
