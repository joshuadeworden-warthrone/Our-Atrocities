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
  // Group by the catalogue's country and mapped modern administrative area.
  // Administrative assignment is only a navigation aid, not an assertion about
  // the historical jurisdiction or the precision of a record's location.
  function countryKey(e){
    return String((e.location||{}).country||'').split(';').map(function(v){return v.trim().toLowerCase();}).filter(Boolean).sort().join(';');
  }
  function stateName(e){var l=e.location||{};return String(l.state||l.province||l.region_state||e._state||'').trim();}
  function coordinateKey(lat,lng){return lat.toFixed(5)+','+norm(lng).toFixed(5);}
  function regionKey(e){
    var l=e.location||{},country=countryKey(e),state=stateName(e);
    if(state)return country+'|'+state.toLowerCase();
    // Until state geometry is available, avoid merging distinct US coordinates.
    if(/(^|;)(united states( of america)?|usa|u\.s\.)(;|$)/.test(country))return country+'|unassigned:'+coordinateKey(l.lat,l.lng);
    return country;
  }
  function cluster(records, altitude, selected, density) {
    var factor=density==="detailed"?.55:density==="compact"?1.25:1;
    // Complete-link diameter, not just distance from a moving centroid: a chain
    // of neighboring records cannot quietly grow into a regional supercluster.
    var limit=density==="detailed"?.70:density==="compact"?2:1.35;
    var radius=Math.max(.035,Math.min(limit,Math.pow(Math.max(.03,altitude),1.25)*factor)),maxMembers=10;
    var groups=[],singles=[],sites=new Map();
    records.slice().sort(function(a,b){return a.id.localeCompare(b.id);}).forEach(function(e){
      if(e.id===selected){singles.push(e);return;}
      var l=e.location||{};if(!Number.isFinite(l.lat)||!Number.isFinite(l.lng))return;
      var region=regionKey(e),key=region+'|'+coordinateKey(l.lat,l.lng),site=sites.get(key);
      if(!site){site={region:region,points:[],center:{lat:l.lat,lng:l.lng}};sites.set(key,site);}
      site.points.push({lat:l.lat,lng:l.lng,record:e});
    });
    // Co-located points are atomic. Splitting them into identical clickable
    // markers would hide records. A large same-coordinate site stays separate
    // from all neighboring locations and remains browsable in its inspector.
    Array.from(sites.values()).sort(function(a,b){return b.points.length-a.points.length||a.points[0].record.id.localeCompare(b.points[0].record.id);}).forEach(function(site){
      var best=null,bestDistance=Infinity;
      groups.forEach(function(g){
        if(g.region!==site.region||g.points.length+site.points.length>maxMembers)return;
        var d=distance(site.center,g.center);if(d>=bestDistance||d>radius)return;
        if(!g.points.every(function(p){return site.points.every(function(q){return distance(p,q)<=radius;});}))return;
        best=g;bestDistance=d;
      });
      if(!best){groups.push({region:site.region,center:site.center,points:site.points.slice(),sites:1});return;}
      best.points=best.points.concat(site.points);best.sites++;best.center=mean(best.points);
    });
    var clusters=[];
    groups.forEach(function(g){
      if(g.points.length===1){singles.push(g.points[0].record);return;}
      var members=g.points.map(function(p){return p.record;}).sort(function(a,b){return a.id.localeCompare(b.id);});
      clusters.push({id:'cluster:'+members.map(function(e){return e.id;}).join('|'),location:g.center,members:members,cluster:true,colocated:g.sites===1,region:g.region});
    });
    return {singles:singles,clusters:clusters};
  }
  // Screen-space offsets preserve the underlying geographic coordinates and
  // never combine unrelated records. Dense areas use bounded leader lines.
  function separateMarkers(points,bounds){
    var assigned=[],result=new Map(),gap=4,maxOffset=100;
    var sorted=points.slice().sort(function(a,b){return (b.priority||0)-(a.priority||0)||String(a.id).localeCompare(String(b.id));});
    sorted.forEach(function(p){
      if(!Number.isFinite(p.x)||!Number.isFinite(p.y)){result.set(p.id,{dx:0,dy:0});return;}
      var best=null,bestCost=Infinity,near=assigned.filter(function(q){var limit=maxOffset+p.r+q.r+gap;return Math.abs(p.x-q.x)<=limit&&Math.abs(p.y-q.y)<=limit;});
      function consider(dx,dy){
        var x=p.x+dx,y=p.y+dy,r=p.r,overlap=0;
        if(bounds&&(x-r<bounds.left||x+r>bounds.right||y-r<bounds.top||y+r>bounds.bottom))return;
        for(var q of near){var sx=x-q.x,sy=y-q.y,need=r+q.r+gap,dist=sx*sx+sy*sy;if(dist<need*need){var d=need-Math.sqrt(dist);overlap+=d*d;}}
        var cost=overlap*1000+dx*dx+dy*dy;if(cost<bestCost){bestCost=cost;best={x:x,y:y,r:r,dx:dx,dy:dy};}
      }
      consider(0,0);
      if(bestCost>0){for(var d=16;d<=maxOffset;d+=14){for(var i=0;i<16;i++){var angle=i*Math.PI/8;consider(Math.round(Math.cos(angle)*d),Math.round(Math.sin(angle)*d));}}}
      if(!best)best={x:p.x,y:p.y,r:p.r,dx:0,dy:0};
      assigned.push(best);result.set(p.id,{dx:best.dx,dy:best.dy});
    });
    return result;
  }
  function separateGlobeMarkers(){
    var root=$('globe');if(!root||currentMode!=='globe')return;
    var points=[],nodes=new Map();
    if(root.querySelector('.oa-cluster-button:active,.node:active'))return;
    root.querySelectorAll('.oa-cluster-anchor,.node-anchor').forEach(function(el,i){
      var button=el.querySelector('.oa-cluster-button,.node');if(!button)return;
      if(el.classList.contains('behind'))return;
      var r=el.getBoundingClientRect(),id=el.dataset.markerId||String(i);
      if(r.x<0||r.x>innerWidth||r.y<0||r.y>innerHeight)return;
      nodes.set(id,el);points.push({id:id,x:r.x,y:r.y,r:button.offsetWidth/2+2,priority:el.classList.contains('active')?3:el.classList.contains('oa-cluster-anchor')?2:1});
    });
    var offsets=separateMarkers(points,{left:4,top:76,right:innerWidth-4,bottom:innerHeight-4});
    nodes.forEach(function(el,id){var p=offsets.get(id),length=Math.hypot(p.dx,p.dy),key=p.dx+','+p.dy;if(el.dataset.markerOffset===key)return;el.dataset.markerOffset=key;el.style.setProperty('--oa-dx',p.dx+'px');el.style.setProperty('--oa-dy',p.dy+'px');el.style.setProperty('--oa-leader-length',length+'px');el.style.setProperty('--oa-leader-angle',Math.atan2(p.dy,p.dx)+'rad');el.classList.toggle('oa-marker-displaced',length>0);});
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
  var layerOptions={density:'balanced',precision:true,base:'photo'},historicalLayer=null,historicalInput=null;
  function parseHistorical(data){
    if(!data||data.type!=='FeatureCollection'||!Array.isArray(data.features)||!data.features.length||data.features.length>2000)throw Error('Choose a nonempty GeoJSON FeatureCollection with up to 2,000 polygon features.');
    var paths=[],vertices=0;
    data.features.forEach(function(f){
      var g=f&&f.geometry;if(!g||!['Polygon','MultiPolygon'].includes(g.type))throw Error('Only Polygon and MultiPolygon features are supported.');
      var polys=g.type==='Polygon'?[g.coordinates]:g.coordinates;
      if(!Array.isArray(polys))throw Error('Invalid polygon geometry.');
      polys.forEach(function(poly){if(!Array.isArray(poly)||!poly.length)throw Error('Invalid polygon.');poly.forEach(function(ring){if(!Array.isArray(ring)||ring.length<4)throw Error('Invalid polygon ring.');var pts=ring.map(function(p){vertices++;if(vertices>100000||!Array.isArray(p)||!Number.isFinite(p[0])||!Number.isFinite(p[1])||p[0]<-180||p[0]>180||p[1]<-90||p[1]>90)throw Error('Use a simplified WGS84 GeoJSON slice (maximum 100,000 coordinates).');return [p[0],p[1]];});if(pts[0][0]!==pts[pts.length-1][0]||pts[0][1]!==pts[pts.length-1][1])throw Error('Polygon rings must be closed.');paths.push(pts);});});
    });
    if(!paths.length)throw Error('No valid boundary outlines.');
    return paths;
  }
  function selectHistoricalDate(data,date){
    if(!data||data.type!=='FeatureCollection'||!Array.isArray(data.features))throw Error('Choose a GeoJSON FeatureCollection.');
    var day=String(date||'').trim();
    function iso(v){var m=String(v||'').match(/^(\d{4}-\d{2}-\d{2})(?:T.*)?$/);return m?m[1]:'';}
    function range(f){var p=f.properties||{};return {from:iso(p.startdate||p.startDate||p.valid_from),to:iso(p.enddate||p.endDate||p.valid_to)};}
    var dated=data.features.some(function(f){var r=range(f);return r.from||r.to;});
    if(!dated)return data;
    if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||Number.isNaN(Date.parse(day))||new Date(day+'T00:00:00Z').toISOString().slice(0,10)!==day)throw Error('For a dated dataset, enter a date in YYYY-MM-DD format.');
    if(data.features.some(function(f){var r=range(f);return !r.from||!r.to||r.from>r.to;}))throw Error('Every feature in a dated dataset must have valid start and end dates.');
    var features=data.features.filter(function(f){var r=range(f);return r.from<=day&&day<=r.to;});
    if(!features.length)throw Error('No polygons cover that date in the supplied dataset.');
    return {type:'FeatureCollection',features:features};
  }
  function historicalPath(ring){return ring.map(function(p,i){var pt=proj(p[1],p[0]);return (!i||Math.abs(p[0]-ring[i-1][0])>180?'M':'L')+pt[0].toFixed(1)+' '+pt[1].toFixed(1);}).join('');}
  var ui={}, callbacks={}, currentMode='globe', currentRecords=[], flatFeatures=[], flatLabels=[], flatScale=1, flatCenter={lat:0,lng:0}, flatDrag=null, flatMoved=false, flatPointers=new Map(), flatRenderFrame=0;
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
    nav.innerHTML='<a href="index.html">'+lang('Evidence Vault','Bóveda de evidencias')+'</a><a href="atlas.html" aria-current="page">'+lang('Atlas of Humanity','Atlas de la Humanidad')+'</a><a href="web.html">'+lang('Historical Web','Red histórica')+'</a><a href="people/index.html">'+lang('Human Cost','El costo humano')+'</a><details class="oa-nav-more"><summary>'+lang('More','Más')+'</summary><div><a href="power.html">'+lang('Power and Accountability','Poder y rendición de cuentas')+'</a><a href="collections.html">'+lang('Collections','Colecciones')+'</a><a href="now.html">Now · updates</a><a href="progress.html">'+lang('Acts of Humanity · progress &amp; repair','Actos de humanidad · progreso y reparación')+'</a><a href="history/index.html">'+lang('Country histories','Historias por país')+'</a><a href="transparency.html">'+lang('Transparency','Transparencia')+'</a><a href="methodology.html">'+lang('Evidence standard','Norma de evidencia')+'</a><a href="research.html">'+lang('Research sources','Fuentes')+'</a><a href="about.html">'+lang('About our mission','Nuestra misión')+'</a></div></details>';
    header.appendChild(nav);if(window.OAResearch)window.OAResearch.bind();if(window.OANavigation)window.OANavigation.init();
    var menu=nav.querySelector('details');
    menu.addEventListener('keydown',function(ev){if(ev.key==='Escape'){menu.open=false;menu.querySelector('summary').focus();}});
    document.addEventListener('pointerdown',function(ev){if(menu.open&&!menu.contains(ev.target))menu.open=false;});

    // Keep Theia immediately after the identity. The existing settings and Lessons stay available.
    var mapbar=document.createElement('div');mapbar.id='oa-mapbar';mapbar.className='oa-mapbar';
    header.after(mapbar);mapbar.appendChild(views);
    var tabs=views.querySelector('.tabs'), covert=$('toggle-covert');
    if(covert){
      covert.textContent=lang('Secrets Exposed','Secretos revelados');covert.title=lang('Documented covert operations and cover-ups','Operaciones y encubrimientos documentados');
      var claims=document.createElement('button');claims.type='button';claims.id='toggle-claims';claims.className='section-btn';claims.dataset.section='claims';claims.setAttribute('aria-pressed','false');claims.textContent=lang('Claims Observatory','Observatorio de afirmaciones');covert.after(claims);
    }
    $('toggle-facts').textContent=lang('History','Historia');
    $('toggle-facts').title=lang('Documented historical records','Registros históricos documentados');
    var good=$('toggle-good');if(good)good.title=lang('Acts of Humanity · progress, prevention and repair','Actos de humanidad · progreso, prevención y reparación');
    // The section names are self-explanatory. No decorative tab label.
    var legacyQuery=$('f-q');if(legacyQuery){var oldField=legacyQuery.closest('label');if(oldField)oldField.remove();else legacyQuery.remove();}var oldSuggest=$('f-suggest');if(oldSuggest)oldSuggest.remove();

    var oldAbout=$('open-about');if(oldAbout){oldAbout.textContent=lang('About','Acerca de');oldAbout.title='About the atlas';}
    var settings=$('open-settings');if(settings)header.appendChild(settings);
    var maptools=document.createElement('div'); maptools.className='oa-canvas-tools';
    maptools.innerHTML='<div class="oa-view-switch" role="group" aria-label="View mode"><button data-view="globe" aria-pressed="true">3D</button><button data-view="map" aria-pressed="false">2D</button><button data-view="list" aria-pressed="false">'+lang('List','Lista')+'</button></div><div class="oa-map-control" role="group" aria-label="Map controls"><button data-map-action="plus" aria-label="Zoom in" title="Zoom in">+</button><button data-map-action="minus" aria-label="Zoom out" title="Zoom out">−</button><button data-map-action="home" aria-label="Reset map" title="Reset map">⌂</button><button data-map-action="labels" aria-label="Toggle geographic labels" title="Toggle geographic labels" aria-pressed="true">Aa</button><button data-map-action="borders" aria-label="Toggle present-day borders" title="Toggle present-day borders" aria-pressed="true">▧</button><button data-map-action="markers" aria-label="Switch between symbols and 3D icons" title="Toggle 3D marker icons" aria-pressed="false">◇</button><button data-map-action="rotate" aria-label="Toggle globe rotation" title="Toggle globe rotation" aria-pressed="false">↻</button></div>';
    document.body.appendChild(maptools);
    var layers=document.createElement('details');layers.className='oa-layer-panel';layers.id='oa-layer-panel';
    layers.innerHTML='<summary aria-label="Atlas layers">Layers</summary><div class="oa-layer-content"><div class="oa-layer-heading"><h3>Atlas layers</h3><button type="button" id="oa-layer-close" aria-label="Close atlas layers">×</button></div><h3>Map appearance</h3><label>Marker density<select id="oa-layer-density"><option value="balanced">Balanced</option><option value="detailed">Detailed</option><option value="compact">Grouped</option></select></label><label>Earth surface<select id="oa-layer-base"><option value="photo">Photographic</option><option value="terrain">Terrain</option></select></label><label class="oa-layer-check"><input type="checkbox" id="oa-layer-precision" checked> Indicate geographic uncertainty</label><p class="oa-layer-hint">Clusters stay local to the mapped country and, where known, state. Large groups occur only at the same mapped coordinates.</p><p class="oa-layer-hint">Dashed symbols indicate a location not recorded as exact. No precise radius is inferred.</p><h3>Historical boundaries</h3><p class="oa-layer-hint">Import an attributed polygon GeoJSON snapshot or a simplified date-stamped dataset. If it contains startdate and enddate fields, choose a date (YYYY-MM-DD) to see only matching outlines. Files stay on this device. Modern borders remain a separate layer.</p><a href="https://icr.ethz.ch/data/cshapes/" target="_blank" rel="noopener">CShapes historical mapping source ↗</a><p class="oa-layer-hint">CShapes is licensed CC BY-NC-SA 4.0. Use the publisher’s citation and respect its licensing terms. No historical boundary dataset is distributed with this archive.</p><label>Layer date / year<input id="oa-layer-date" type="text" maxlength="50" placeholder="e.g. 1950-01-01"></label><label>Source / attribution<input id="oa-layer-credit" type="text" maxlength="200" placeholder="Dataset and source"></label><label>GeoJSON file<input id="oa-layer-file" type="file" accept=".json,.geojson,application/json,application/geo+json"></label><div class="oa-layer-actions"><button id="oa-layer-import" type="button">Load outline</button><button id="oa-layer-remove" type="button" disabled>Remove layer</button></div><p id="oa-layer-status" role="status">No historical layer loaded. Present-day boundaries are shown.</p></div>';
    maptools.appendChild(layers);
    var boundaryLegend=document.createElement('div');boundaryLegend.id='oa-historical-legend';boundaryLegend.className='oa-historical-legend';boundaryLegend.hidden=true;document.body.appendChild(boundaryLegend);
    function refreshLayers(){document.body.classList.toggle('oa-hide-precision',!layerOptions.precision);if(callbacks.layers)callbacks.layers(layerOptions,historicalLayer);if(currentMode==='map')renderFlat();}
    $('oa-layer-close').addEventListener('click',function(){layers.open=false;layers.querySelector('summary').focus();});
    layers.addEventListener('keydown',function(e){if(e.key==='Escape'){e.stopPropagation();layers.open=false;layers.querySelector('summary').focus();}});
    $('oa-layer-density').addEventListener('change',function(){layerOptions.density=this.value;refreshLayers();});
    $('oa-layer-base').addEventListener('change',function(){layerOptions.base=this.value;refreshLayers();});
    $('oa-layer-precision').addEventListener('change',function(){layerOptions.precision=this.checked;refreshLayers();});
    $('oa-layer-import').addEventListener('click',async function(){
      var f=$('oa-layer-file').files[0],date=$('oa-layer-date').value.trim(),credit=$('oa-layer-credit').value.trim();
      if((!f&&!historicalInput)||!date||!credit){$('oa-layer-status').textContent='Choose a GeoJSON file and enter its date and attribution.';return;}
      if(f&&f.size>35*1024*1024){$('oa-layer-status').textContent='Choose a simplified GeoJSON file under 35 MB.';return;}
      try{var input=f?JSON.parse(await f.text()):historicalInput;var paths=parseHistorical(selectHistoricalDate(input,date));historicalInput=input;historicalLayer={date:date,credit:credit,paths:paths};boundaryLegend.textContent='Imported historical outline · '+date+' · '+credit;boundaryLegend.hidden=false;$('oa-layer-status').textContent='Loaded '+paths.length+' boundary outlines. Source: '+credit;$('oa-layer-remove').disabled=false;refreshLayers();}
      catch(e){$('oa-layer-status').textContent=e.message||'Invalid GeoJSON.';}
    });
    $('oa-layer-remove').addEventListener('click',function(){historicalLayer=null;historicalInput=null;$('oa-layer-file').value='';boundaryLegend.hidden=true;$('oa-layer-remove').disabled=true;$('oa-layer-status').textContent='Historical layer removed. Present-day boundary setting is unchanged.';refreshLayers();});
    document.addEventListener('pointerdown',function(e){if(layers.open&&!layers.contains(e.target))layers.open=false;});
    var status=document.createElement('div');status.className='oa-atlas-status';status.id='oa-atlas-status';status.setAttribute('role','status');
    status.innerHTML='<span class="oa-status-dot"></span><span id="oa-atlas-status-text">'+lang('Preparing the atlas…','Preparando el atlas…')+'</span><a href="transparency.html">'+lang('Coverage & verification','Cobertura y verificación')+'</a>';document.body.appendChild(status);
    var loader=document.createElement('div');loader.id='oa-atlas-loading';loader.className='oa-loader';loader.setAttribute('role','status');
    loader.innerHTML='<span class="oa-loader-ring" aria-hidden="true"></span><h2>'+lang('Loading the Atlas of Humanity','Cargando el Atlas de la Humanidad')+'</h2><p>'+lang('Preparing the globe and its records.','Preparando el globo y sus registros.')+'</p><a href="index.html">'+lang('Open the Evidence Vault instead','Abrir la Bóveda de evidencias')+'</a>';
    document.body.appendChild(loader);
    var flat=document.createElement('div');flat.id='oa-flat-map';flat.className='oa-flat-map';flat.hidden=true;
    flat.innerHTML='<div class="oa-map-frame"><svg id="oa-map-svg" viewBox="0 0 1000 500" role="group" tabindex="0" aria-label="Interactive world map. Wheel or pinch to zoom, drag or arrow keys to pan. Plus, minus and Home control the view."><g id="oa-flat-world"></g><g id="oa-flat-historical"></g><g id="oa-flat-labels"></g><g id="oa-flat-markers"></g></svg><div class="oa-map-caption">Present-day boundaries · Wheel or pinch to zoom · Drag to move</div></div>';document.body.appendChild(flat);
    var list=document.createElement('section');list.id='oa-atlas-list';list.className='oa-atlas-list';list.hidden=true;list.setAttribute('aria-label','Current records');
    list.innerHTML='<header><div class="oa-list-heading"><h2>Records in this view</h2><a href="index.html">Evidence Vault ↗</a></div><label class="oa-theia-search oa-theia-large"><span class="oa-theia-name">Theia</span><input type="search" id="oa-list-query" placeholder="Search these records by title, place, subject or question…" autocomplete="off"></label><p id="oa-list-count" role="status"></p></header><div id="oa-atlas-list-body"></div>';document.body.appendChild(list);
    var tray=document.createElement('aside');tray.id='oa-cluster-tray';tray.className='oa-cluster-tray';tray.hidden=true;tray.setAttribute('aria-labelledby','oa-cluster-title');
    tray.innerHTML='<header><div class="oa-inspector-heading"><h2 id="oa-cluster-title"></h2><span id="oa-cluster-note"></span></div><div class="oa-inspector-actions"><button type="button" id="oa-cluster-expand" aria-pressed="false" aria-label="Expand record explorer" title="Expand record explorer">⛶</button><button id="oa-close-cluster" aria-label="Close record group">×</button></div></header><div class="oa-cluster-overview"><div><strong id="oa-cluster-count"></strong><span> records</span></div><div><strong id="oa-cluster-published"></strong><span> published</span></div><button type="button" id="oa-cluster-zoom">◎ Zoom to area</button></div><div class="oa-cluster-tools"><label class="oa-theia-search"><span class="oa-theia-name">Theia</span><input type="search" id="oa-cluster-query" placeholder="Search this group…" autocomplete="off"></label><div class="oa-group-sort"><span id="oa-cluster-results" role="status"></span><label>Sort <select id="oa-cluster-sort"><option value="chronological">Chronological</option><option value="title">Title A–Z</option><option value="recent">Newest first</option></select></label></div></div><div id="oa-cluster-body"></div>';document.body.appendChild(tray);
    ui={loader:loader,tools:maptools,status:status,flat:flat,list:list,tray:tray};
    maptools.addEventListener('click',function(ev){
      var b=ev.target.closest('button');if(!b)return;
      if(b.dataset.view){showMode(b.dataset.view);return;}
      var k=b.dataset.mapAction;
      if(currentMode==='map' && ['plus','minus','home','labels','borders'].includes(k)){
        if(k==='home'){flatScale=1;flatCenter={lat:0,lng:0};}
        else if(k==='plus'||k==='minus'){zoomFlat(k==='plus'?1.5:1/1.5);return;}
        else { b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true')); }
        renderFlat();
      } else if(callbacks.action)callbacks.action(k,b);
    });
    function closeGroup(){closeCluster(true);}
    $('oa-close-cluster').addEventListener('click',closeGroup);
    $('oa-cluster-expand').addEventListener('click',function(){var expanded=tray.classList.toggle('expanded');document.body.classList.toggle('cluster-expanded',expanded);this.setAttribute('aria-pressed',String(expanded));this.setAttribute('aria-label',expanded?'Return to docked record inspector':'Expand record explorer');this.title=this.getAttribute('aria-label');this.textContent=expanded?'↙':'⛶';});
    tray.addEventListener('keydown',function(e){if(e.key==='Escape'){e.stopPropagation();closeGroup();}});
    var groupTimer,listTimer;$('oa-cluster-query').addEventListener('input',function(){orderGroup();clearTimeout(groupTimer);groupTimer=setTimeout(renderClusterRows,120);});$('oa-cluster-sort').addEventListener('change',renderClusterRows);$('oa-list-query').addEventListener('input',function(){clearTimeout(listTimer);listTimer=setTimeout(renderList,120);});
    $('oa-cluster-zoom').addEventListener('click',function(){if(ui.clusterZoom)ui.clusterZoom();});

    list.addEventListener('click',selectRecord);tray.addEventListener('click',selectRecord);
    flat.addEventListener('click',function(ev){
      if(flatMoved&&ev.detail!==0){ev.preventDefault();return;}var c=ev.target.closest('[data-cluster]'),r=ev.target.closest('[data-record]'),p=ev.target.closest('[data-place]');
      if(c&&ui.flatClusterMap[c.dataset.cluster]){var g=ui.flatClusterMap[c.dataset.cluster];openCluster(g.members,c,function(){flatCenter=g.location;flatScale=Math.min(16,flatScale*1.8);renderFlat();});}
      else if(r)selectRecord(ev);else if(p&&callbacks.place)callbacks.place(p.dataset.place,p.dataset.placeKind);
    });
    flat.addEventListener('keydown',function(ev){if((ev.key==='Enter'||ev.key===' ')&&ev.target.matches('[data-record],[data-cluster],[data-place]')){ev.preventDefault();ev.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));}});
    var svg=$('oa-map-svg');
    // Handle wheel/pinch on the complete atlas, including HTML markers and side controls
    // that sit outside the WebGL event target. Normal scrolling stays inside reading panels.
    document.addEventListener('wheel',function(ev){
      if(document.documentElement.classList.contains('text-view')||currentMode==='list'||ev.defaultPrevented)return;
      if(!ev.ctrlKey&&!ev.metaKey&&scrollableOverlay(ev.target))return;
      if(!ev.deltaY)return;
      ev.preventDefault();ev.stopPropagation();
      var delta=ev.deltaY*(ev.deltaMode===1?16:ev.deltaMode===2?innerHeight:1);
      var factor=Math.exp(Math.max(-.45,Math.min(.45,-delta*(ev.ctrlKey?.012:.0025))));
      atlasZoom(factor,ev.clientX,ev.clientY);
    },{capture:true,passive:false});
    // Safari emits proprietary gesture events for trackpad pinch. Keep them local
    // to the interactive map without disabling browser zoom on research/text pages.
    var gestureScale=1;
    document.addEventListener('gesturestart',function(ev){if(currentMode==='list'||document.documentElement.classList.contains('text-view'))return;ev.preventDefault();gestureScale=1;},{capture:true,passive:false});
    document.addEventListener('gesturechange',function(ev){if(currentMode==='list'||document.documentElement.classList.contains('text-view'))return;ev.preventDefault();if(Number.isFinite(ev.scale)&&ev.scale>0){atlasZoom(ev.scale/gestureScale,ev.clientX,ev.clientY);gestureScale=ev.scale;}},{capture:true,passive:false});
    document.addEventListener('gestureend',function(ev){if(currentMode!=='list'&&!document.documentElement.classList.contains('text-view'))ev.preventDefault();},{capture:true,passive:false});
    flat.addEventListener('pointerdown',function(ev){
      if(ev.pointerType==='mouse'&&ev.button!==0)return;
      if(!flatPointers.size){flatMoved=false;flatDrag={x:ev.clientX,y:ev.clientY};}
      flatPointers.set(ev.pointerId,{x:ev.clientX,y:ev.clientY});
      if(flatPointers.size>1){flatMoved=true;flat.classList.add('is-dragging');flatPointers.forEach(function(_,id){try{flat.setPointerCapture(id);}catch(e){}});}
    });
    flat.addEventListener('pointermove',function(ev){
      if(!flatPointers.has(ev.pointerId))return;
      var old=flatPointers.get(ev.pointerId),next={x:ev.clientX,y:ev.clientY},other;
      flatPointers.forEach(function(p,id){if(id!==ev.pointerId&&!other)other=p;});
      if(other){
        var before=Math.hypot(old.x-other.x,old.y-other.y),after=Math.hypot(next.x-other.x,next.y-other.y);
        if(before>1&&after>1){panFlat((next.x-old.x)/2,(next.y-old.y)/2);zoomFlat(after/before,(next.x+other.x)/2,(next.y+other.y)/2);}
      }else{
        if(!flatMoved&&flatDrag&&Math.hypot(next.x-flatDrag.x,next.y-flatDrag.y)<5)return;
        if(!flatMoved){flatMoved=true;flat.classList.add('is-dragging');try{flat.setPointerCapture(ev.pointerId);}catch(e){}old=flatDrag||old;}
        panFlat(next.x-old.x,next.y-old.y);
      }
      flatPointers.set(ev.pointerId,next);ev.preventDefault();
    });
    function endFlat(ev){
      if(!flatPointers.has(ev.pointerId))return;
      flatPointers.delete(ev.pointerId);
      if(flatPointers.size){flatDrag=Array.from(flatPointers.values())[0];return;}
      flatDrag=null;flat.classList.remove('is-dragging');if(flatMoved){renderFlat();setTimeout(function(){flatMoved=false;},0);}
    }
    globalThis.addEventListener('pointerup',endFlat);globalThis.addEventListener('pointercancel',endFlat);
    svg.addEventListener('keydown',function(ev){
      var k=ev.key;if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-','Home'].includes(k))return;
      ev.preventDefault();
      if(k==='+'||k==='=')zoomFlat(1.5);else if(k==='-')zoomFlat(1/1.5);else if(k==='Home'){flatScale=1;flatCenter={lat:0,lng:0};renderFlat();}
      else{var step=65;panFlat(k==='ArrowLeft'?step:k==='ArrowRight'?-step:0,k==='ArrowUp'?step:k==='ArrowDown'?-step:0);renderFlat();}
    });
    document.addEventListener('keydown',function(ev){if(ev.key==='Escape'&&!tray.hidden)closeCluster(true);});
    new MutationObserver(function(){if(!$('story').hidden)closeCluster(false);}).observe($('story'),{attributes:true,attributeFilter:['hidden']});
    if(/[?&]view=text\b/.test(location.search))loader.hidden=true;
    // Accessible default even if the script responsible for launching WebGL never completes.
    ui.timeout=setTimeout(function(){if(!loader.hidden){fail('The globe is taking longer than expected. You can continue in the Evidence Vault or try the list.');}},15000);
  }
  function selectRecord(ev){
    var b=ev.target.closest('[data-record]');if(!b)return;
    if(callbacks.open){ev.preventDefault();closeCluster(false);callbacks.open(b.dataset.record);}
  }
  var glyphs={'genocide':'✦','massacre':'✹','war-crime':'⚑','torture-detention':'▣','forced-removal':'⇄','enslavement-forced-labor':'⛓','repression':'▥','famine':'◇','covert-intervention':'◉','protest-resistance':'✊','covert-program':'◈','human-experimentation':'✚','conquest-occupation':'⚑','rights-law':'⚖','welfare-opportunity':'✧','humanitarian-aid':'✚','environment-health':'⌘','redress-apology':'↶','justice-accountability':'⚖','science-security':'◎'};
  function markerGlyph(e){return ['unproven','disproven'].includes(e.evidence_strength)?'?':glyphs[(e.type||{}).primary]||'◆';}
  function clusterSummary(records){
    var countries=Array.from(new Set(records.flatMap(function(e){return String((e.location||{}).country||'').split(';').map(function(x){return x.trim();}).filter(Boolean);}))).sort();
    var state=records.length?stateName(records[0]):'',local=state&&records.every(function(e){return stateName(e)===state;});
    var title=local?state:countries.length===1?countries[0]:countries.length===2?countries.join(' & '):'Regional records';
    var samePoint=records.length>1&&records.every(function(e){return Number.isFinite(e.location&&e.location.lat)&&Number.isFinite(e.location&&e.location.lng)&&coordinateKey(e.location.lat,e.location.lng)===coordinateKey(records[0].location.lat,records[0].location.lng);});
    return {title:title,countries:countries,area:local?countries.join(' · ')+' · mapped administrative area':countries.length>2?countries.join(' · '):'Local geographic records',colocated:samePoint,published:records.filter(function(e){return e.status==='published';}).length};
  }
  function closeCluster(focus){
    if(!ui.tray||ui.tray.hidden)return;ui.tray.hidden=true;ui.tray.classList.remove('expanded');document.body.classList.remove('cluster-open','cluster-expanded');
    if(focus&&ui.clusterOpener&&ui.clusterOpener.isConnected)ui.clusterOpener.focus({preventScroll:true});
  }
  function recordRow(e){
    var status=e.status==='published'?'Published':'Under review', evidence=String(e.evidence_strength||'Not assessed').replace(/-/g,' '),type=String((e.type||{}).primary||'Historical record').replace(/-/g,' ');
    var precision=window.OAResearch?window.OAResearch.precision(e):{label:'Location precision not recorded',exact:false};
    var description=window.OAResearch&&window.OAResearch.describeRecord?window.OAResearch.describeRecord(e):'Explore the historical context and supporting evidence.';
    return '<a class="oa-record-row" data-record="'+esc(e.id)+'" href="'+(e._stop?'#':'events/'+esc(e.id)+'.html?view=text')+'"><span class="oa-row-symbol" aria-hidden="true">'+esc(markerGlyph(e))+'</span><div class="oa-row-copy"><span class="oa-row-type">'+esc(type)+'</span><b>'+esc(e.title)+'</b><span class="oa-row-description" title="'+esc(description)+'">'+esc(description)+'</span><span>'+esc((e.date||{}).display)+' · '+esc((e.location||{}).country)+'</span><span class="oa-row-evidence"><i class="'+(e.status==='published'?'published':'review')+'">'+esc(status)+'</i> · '+esc(evidence)+'</span><span class="oa-row-precision '+(precision.exact?'exact':'uncertain')+'">'+esc(precision.label)+'</span></div><span class="oa-row-arrow" aria-hidden="true">›</span></a>';
  }
  function byDate(a,b){return (parseInt((a.date||{}).start,10)||0)-(parseInt((b.date||{}).start,10)||0)||a.title.localeCompare(b.title);}
  function scoped(q,records){
    if(!q.trim())return Promise.resolve(records.slice());
    var fallback=function(){return records.filter(function(e){return (e.title+' '+(e.date||{}).display+' '+(e.location||{}).country).toLowerCase().includes(q.toLowerCase());});};
    if(!window.Theia||!window.Theia.searchScoped)return Promise.resolve(fallback());
    return window.Theia.searchScoped(q,records.map(function(e){return e.id;})).then(function(ids){var m=new Map(records.map(function(e){return [e.id,e];}));return ids.map(function(id){return m.get(id);}).filter(Boolean);}).catch(fallback);
  }
  var groupRequest=0,listRequest=0;
  function orderGroup(){if(window.Theia&&window.Theia.orderFor)window.Theia.orderFor($('oa-cluster-query'),$('oa-cluster-sort'),lang('Best match','Más relevantes'));}
  function renderClusterRows(){
    var request=++groupRequest,q=$('oa-cluster-query').value,sort=$('oa-cluster-sort').value;
    scoped(q,ui.clusterRecords||[]).then(function(list){
      if(request!==groupRequest)return;
      if(sort!=='match')list.sort(sort==='title'?function(a,b){return a.title.localeCompare(b.title);}:sort==='recent'?function(a,b){return byDate(b,a);}:byDate);
      $('oa-cluster-results').textContent=list.length+' of '+(ui.clusterRecords||[]).length+' records';
      $('oa-cluster-body').innerHTML=list.length?list.map(recordRow).join(''):'<p class="oa-empty">No matching records in this group.</p>';
    });
  }
  function openCluster(records, opener, zoom){
    if(!ui.tray)return;if(callbacks.cluster)callbacks.cluster();
    ui.clusterOpener=opener;ui.clusterRecords=records;ui.clusterZoom=zoom;
    var info=clusterSummary(records);
    $('oa-cluster-title').textContent=info.title;
    $('oa-cluster-note').textContent=info.area+(info.colocated?' · Same mapped location':'');
    $('oa-cluster-count').textContent=records.length;$('oa-cluster-published').textContent=info.published;
    $('oa-cluster-query').value='';orderGroup();$('oa-cluster-sort').value='chronological';$('oa-cluster-zoom').disabled=!zoom;
    ui.tray.hidden=false;ui.tray.classList.remove('expanded');ui.tray.scrollTop=0;document.body.classList.remove('cluster-expanded');document.body.classList.add('cluster-open');$('oa-cluster-expand').setAttribute('aria-pressed','false');$('oa-cluster-expand').textContent='⛶';$('oa-cluster-expand').setAttribute('aria-label','Expand record explorer');renderClusterRows();$('oa-close-cluster').focus({preventScroll:true});
  }
  function showMode(mode){
    if(!ui.flat)return;flatPointers.clear();flatDrag=null;flatMoved=false;ui.flat.classList.remove('is-dragging');currentMode=mode;document.body.dataset.atlasView=mode; if(ui.loader)ui.loader.hidden=mode!=='globe'||!!ui.loaded;
    $('globe').hidden=mode!=='globe';ui.flat.hidden=mode!=='map';ui.list.hidden=mode!=='list';
    closeCluster(false);ui.tools.querySelectorAll('[data-view]').forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.view===mode));});
    ui.tools.querySelectorAll('[data-map-action]').forEach(function(b){b.disabled=mode==='list'||(mode==='map'&&['rotate','markers'].includes(b.dataset.mapAction));});
    if(mode==='map')renderFlat();
    if(mode==='list')renderList();
    if(callbacks.mode)callbacks.mode(mode,ui.tools);if(callbacks.layers)callbacks.layers(layerOptions,historicalLayer);$('oa-layer-panel').hidden=mode==='list';
  }
  function update(records, selected){
    currentRecords=records;ui.selected=selected;if(ui.tray&&!ui.tray.hidden){var ids=new Set(records.map(function(e){return e.id;}));if(ui.clusterRecords.some(function(e){return !ids.has(e.id);}))closeCluster(false);}
    if(!ui.status)return;
    $('oa-atlas-status-text').textContent=records.length+' records in view';
    if(currentMode==='list')renderList();
    if(currentMode==='map')renderFlat();
  }
  function renderList(){
    var request=++listRequest,q=$('oa-list-query').value;
    scoped(q,currentRecords).then(function(records){if(request!==listRequest)return;
      $('oa-list-count').textContent=records.length+' of '+currentRecords.length+' records in view';
      $('oa-atlas-list-body').innerHTML=records.length?(q.trim()?records:records.sort(byDate)).map(recordRow).join(''):'<p class="oa-empty">No matching records. Adjust your search or atlas filters.</p>';
    });
  }
  function ready(){ui.loaded=true;if(ui.loader)ui.loader.hidden=true;clearTimeout(ui.timeout);}
  function fail(message){
    ui.loaded=false;if(!ui.loader)return;clearTimeout(ui.timeout);
    ui.loader.innerHTML='<h2>Globe unavailable</h2><p>'+esc(message)+'</p><div><button data-fallback="map">Try 2D map</button> <button data-fallback="list">Browse list</button></div><a href="index.html">Open the Evidence Vault</a>';
    ui.loader.querySelectorAll('button').forEach(function(b){b.addEventListener('click',function(){ui.loader.hidden=true;showMode(b.dataset.fallback);});});
    ui.loader.hidden=currentMode!=='globe';
  }
  function setFeatures(features,labels,states){flatFeatures=(features||[]).concat(states||[]);flatLabels=labels||[];if($('oa-flat-world'))$('oa-flat-world').textContent='';if(currentMode==='map')renderFlat();}
  var proj=function(lat,lng){return [(lng+180)/360*1000,(90-lat)/180*500];};
  function pathGeometry(f){
    var g=f.geometry;if(!g)return '';var polys=g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[];
    return polys.map(function(poly){return poly.map(function(r){return r.map(function(p,i){var v=proj(p[1],p[0]);return (i?'L':'M')+v[0].toFixed(1)+' '+v[1].toFixed(1);}).join('')+'Z';}).join('');}).join('');
  }
  function scrollableOverlay(target){
    if(!target||!target.closest)return false;
    for(var el=target;el&&el!==document.body&&el!==document.documentElement;el=el.parentElement){
      if(el.id==='globe'||el.id==='oa-flat-map')return false;
      var cs=getComputedStyle(el);
      if((/(auto|scroll)/.test(cs.overflowY)&&el.scrollHeight>el.clientHeight+1)||(/(auto|scroll)/.test(cs.overflowX)&&el.scrollWidth>el.clientWidth+1))return true;
    }
    return false;
  }
  function atlasZoom(factor,x,y){
    if(currentMode==='map')zoomFlat(factor,x,y);
    else if(currentMode==='globe'&&callbacks.zoom)callbacks.zoom(factor);
  }
  function flatView(){
    var center=proj(flatCenter.lat,flatCenter.lng),w=1000/flatScale,h=500/flatScale;
    return {x:Math.max(0,Math.min(1000-w,center[0]-w/2)),y:Math.max(0,Math.min(500-h,center[1]-h/2)),w:w,h:h};
  }
  function setFlatOrigin(x,y){
    var w=1000/flatScale,h=500/flatScale;
    x=Math.max(0,Math.min(1000-w,x));y=Math.max(0,Math.min(500-h,y));
    flatCenter={lat:90-(y+h/2)*180/500,lng:(x+w/2)*360/1000-180};
  }
  function renderFlatViewport(){
    var v=flatView(),svg=$('oa-map-svg');if(svg)svg.setAttribute('viewBox',[v.x,v.y,v.w,v.h].join(' '));
  }
  function queueFlatRender(){
    if(flatRenderFrame)return;flatRenderFrame=requestAnimationFrame(function(){flatRenderFrame=0;if(currentMode==='map')renderFlat();});
  }
  function panFlat(dx,dy){
    var svg=$('oa-map-svg'),m=svg&&svg.getScreenCTM();if(!m||!m.a||!m.d)return;
    var v=flatView();setFlatOrigin(v.x-dx/m.a,v.y-dy/m.d);renderFlatViewport();
  }
  function zoomFlat(factor,x,y){
    var svg=$('oa-map-svg'),v=flatView(),fx=.5,fy=.5;
    var bounds=svg.getBoundingClientRect();
    if(Number.isFinite(x)&&Number.isFinite(y)&&x>=bounds.left&&x<=bounds.right&&y>=bounds.top&&y<=bounds.bottom){
      var m=svg.getScreenCTM();if(m){var pt=svg.createSVGPoint();pt.x=x;pt.y=y;pt=pt.matrixTransform(m.inverse());fx=Math.max(0,Math.min(1,(pt.x-v.x)/v.w));fy=Math.max(0,Math.min(1,(pt.y-v.y)/v.h));}
    }
    var next=Math.max(1,Math.min(16,flatScale*factor));if(next===flatScale)return;
    flatScale=next;setFlatOrigin(v.x+fx*v.w-fx*1000/next,v.y+fy*v.h-fy*500/next);renderFlatViewport();queueFlatRender();
  }
  function renderFlat(){
    if(!ui.flat)return;
    var world=$('oa-flat-world'),labels=$('oa-flat-labels'),markers=$('oa-flat-markers'),svg=$('oa-map-svg');
    renderFlatViewport();
    if(!world.childNodes.length && flatFeatures.length)world.innerHTML=flatFeatures.map(function(f,i){return '<path d="'+pathGeometry(f)+'" data-place="'+esc(f.properties.name||'')+'" data-place-kind="'+esc(f.properties.kind||'country')+'" class="oa-world-path" tabindex="-1"><title>'+esc(f.properties.name||'')+'</title></path>';}).join('');
      $('oa-flat-historical').innerHTML=historicalLayer?historicalLayer.paths.map(function(r){return '<path d="'+historicalPath(r)+'" class="oa-historical-path"/>';}).join(''):'';
    var show=ui.tools.querySelector('[data-map-action="labels"]').getAttribute('aria-pressed')==='true';$('oa-flat-world').classList.toggle('oa-hide-borders',ui.tools.querySelector('[data-map-action="borders"]').getAttribute('aria-pressed')!=='true');
    labels.innerHTML=show?flatLabels.filter(function(l){return (l.kind==='country'||l.kind==='state'&&flatScale>=3)&&l.area>60/flatScale;}).slice(0,flatScale>2?130:28).map(function(l){var p=proj(l.lat,l.lng);return '<text x="'+p[0]+'" y="'+p[1]+'" class="oa-map-label" font-size="'+(8/Math.sqrt(flatScale))+'">'+esc(l.name)+'</text>';}).join(''):'';
    var c=cluster(currentRecords,2.25/flatScale,ui.selected,layerOptions.density),units=6/flatScale;ui.flatClusterMap={};
    var matrix=svg.getScreenCTM(),v=flatView(),pixelScale=matrix&&Math.abs(matrix.a)>0?Math.abs(matrix.a):1;
    var entries=c.singles.map(function(e){return {id:e.id,p:proj(e.location.lat,e.location.lng),r:units*1.15,e:e,priority:e.id===ui.selected?3:1};}).concat(c.clusters.map(function(g,i){ui.flatClusterMap[i]=g;return {id:g.id,p:proj(g.location.lat,g.location.lng),r:units*1.8,g:g,i:i,priority:2};}));
    var points=entries.filter(function(m){return m.p[0]>=v.x&&m.p[0]<=v.x+v.w&&m.p[1]>=v.y&&m.p[1]<=v.y+v.h;}).map(function(m){return {id:m.id,x:(m.p[0]-v.x)*pixelScale,y:(m.p[1]-v.y)*pixelScale,r:m.r*pixelScale,priority:m.priority};});
    var offsets=separateMarkers(points,{left:0,top:0,right:v.w*pixelScale,bottom:v.h*pixelScale});
    markers.innerHTML=entries.map(function(m){
      var shift=offsets.get(m.id)||{dx:0,dy:0},dx=shift.dx/pixelScale,dy=shift.dy/pixelScale;
      var line=dx||dy?'<line x1="0" y1="0" x2="'+dx+'" y2="'+dy+'" class="oa-flat-marker-leader"/>':'';
      var e=m.e,g=m.g;
      return '<g transform="translate('+m.p+')">'+line+(e?'<g data-record="'+esc(e.id)+'" role="button" tabindex="0" aria-label="'+esc(e.title)+'" transform="translate('+dx+' '+dy+')"><circle r="'+(units*1.15)+'" class="oa-flat-pin '+(e.location.precision==='exact'?'':'oa-flat-uncertain')+'"/><text class="oa-flat-glyph" font-size="'+(9/flatScale)+'" dy=".35em">'+esc(markerGlyph(e))+'</text><title>'+esc(e.title)+' · '+esc(window.OAResearch?window.OAResearch.precision(e).label:'Location precision not recorded')+'</title></g>':'<g data-cluster="'+m.i+'" data-cluster-size="'+g.members.length+'" data-colocated="'+g.colocated+'" role="button" tabindex="0" aria-label="'+g.members.length+' records in this area" transform="translate('+dx+' '+dy+')"><circle r="'+(units*2.1)+'" class="oa-flat-cluster-halo"/><circle r="'+(units*1.7)+'" class="oa-flat-cluster"/><text font-size="'+(12/flatScale)+'" class="oa-cluster-text" dy=".35em">'+g.members.length+'</text></g>')+'</g>';
    }).join('');
  }
  var progressCleanup=null;
  function enrichStory(el){
    if(!el||el.hidden)return;
    var headings=Array.from(el.querySelectorAll('h3'));
    if(headings.length<3 || el.querySelector('.oa-story-contents'))return;
    if(progressCleanup)progressCleanup();
    var nav=document.createElement('nav');nav.className='oa-story-contents';nav.setAttribute('aria-label','In this record');
    var title=document.createElement('h4');title.textContent='In this record';nav.appendChild(title);
    var list=document.createElement('div');nav.appendChild(list);
    var linked=0,unlinked=0,totalRefs=new Set();
    headings.forEach(function(h,i){
      h.id='oa-section-'+i;var a=document.createElement('a');a.href='#'+h.id;a.textContent=h.textContent;a.addEventListener('click',function(ev){ev.preventDefault();h.scrollIntoView({behavior:'auto',block:'start'});h.setAttribute('tabindex','-1');h.focus({preventScroll:true});});list.appendChild(a);
      // Count only references already attached to narrative paragraphs; never
      // infer support from the source list, nor equate a reference with verification.
      var n=h.nextElementSibling,refs=new Set(),paragraphs=0;
      while(n&&!['H2','H3'].includes(n.tagName)){
        if(n.matches('p:not(.notes):not(.meta)')&&n.textContent.trim().length>42){paragraphs++;if(n.querySelector('[data-source-ref]'))linked++;else unlinked++;}
        n.querySelectorAll('[data-source-ref]').forEach(function(r){refs.add(r.dataset.sourceRef);totalRefs.add(r.dataset.sourceRef);});
        n=n.nextElementSibling;
      }
      if(refs.size){var badge=document.createElement('span');badge.className='oa-section-source-count';badge.textContent=refs.size+' linked '+(refs.size===1?'source':'sources');badge.title='Distinct numbered source references in this section, not verification.';a.appendChild(badge);}
    });
    var coverage=document.createElement('details');coverage.className='oa-citation-coverage';var summary=document.createElement('summary');summary.textContent='Citation coverage in this record';coverage.appendChild(summary);
    var note=document.createElement('p');note.textContent=totalRefs.size+' distinct source references appear in the article sections. '+linked+' narrative paragraphs contain an inline reference; '+unlinked+' do not. These counts measure placement of existing links only, not accuracy, corroboration or completeness. A paragraph without a link may need editorial review.';coverage.appendChild(note);nav.appendChild(coverage);
    headings[0].before(nav);
    var meter=document.createElement('div');meter.className='oa-reading-progress';meter.setAttribute('role','progressbar');meter.setAttribute('aria-label','Reading position in this record');meter.setAttribute('aria-valuemin','0');meter.setAttribute('aria-valuemax','100');meter.setAttribute('aria-valuenow','0');meter.innerHTML='<span></span><small>0% through article</small>';el.prepend(meter);
    var full=document.documentElement.classList.contains('text-view'),target=full?window:el;
    function update(){
      if(el.hidden||!meter.isConnected)return;
      var value=full?Math.max(0,Math.min(1,(innerHeight-el.getBoundingClientRect().top)/Math.max(el.scrollHeight,1))):el.scrollTop/Math.max(1,el.scrollHeight-el.clientHeight);
      if(!full&&el.scrollHeight<=el.clientHeight+1)value=1;
      var pct=Math.round(100*Math.max(0,Math.min(1,value)));meter.setAttribute('aria-valuenow',pct);meter.firstElementChild.style.width=pct+'%';meter.lastElementChild.textContent=pct+'% through article';
      var current=0,edge=full?120:el.getBoundingClientRect().top+70;
      headings.forEach(function(h,i){if(h.getBoundingClientRect().top<=edge)current=i;});
      Array.from(list.children).forEach(function(a,i){if(i===current)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});
    }
    target.addEventListener('scroll',update,{passive:true});window.addEventListener('resize',update);
    progressCleanup=function(){target.removeEventListener('scroll',update);window.removeEventListener('resize',update);progressCleanup=null;};
    requestAnimationFrame(update);
  }
  globalThis.OAAtlas={markerGate:markerGate,suppressGeography:suppressGeography,bindMarker:bindMarker,install:install,cluster:cluster,separateMarkers:separateMarkers,separateGlobeMarkers:separateGlobeMarkers,geographicLabels:geographicLabels,connect:function(c){callbacks=c||{};},update:update,ready:ready,fail:fail,showMode:showMode,openCluster:openCluster,closeCluster:closeCluster,clusterSummary:clusterSummary,markerGlyph:markerGlyph,features:setFeatures,parseHistorical:parseHistorical,selectHistoricalDate:selectHistoricalDate,layerOptions:function(){return layerOptions;},historicalLayer:function(){return historicalLayer;},enrichStory:enrichStory,mode:function(){return currentMode;}};
  if(typeof document!=='undefined')install();
})();
