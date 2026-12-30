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
  function stateName(e){var l=e.location||{};return String(l.state||l.province||l.region_state||e._state||e._admin||'').trim();}
  function coordinateKey(lat,lng){return lat.toFixed(5)+','+norm(lng).toFixed(5);}
  function regionKey(e){
    var l=e.location||{},country=countryKey(e),state=stateName(e);
    if(state)return country+'|'+state.toLowerCase();
    // Until state geometry is available, avoid merging distinct US coordinates.
    if(/(^|;)(united states( of america)?|usa|u\.s\.)(;|$)/.test(country))return country+'|unassigned:'+coordinateKey(l.lat,l.lng);
    return country;
  }
  function cluster(records, altitude, selected, density) {
    var factor=density==="detailed"||density==='lesson'?.55:density==="compact"?1.25:1;
    // Complete-link diameter, not just distance from a moving centroid: a chain
    // of neighboring records cannot quietly grow into a regional supercluster.
    var limit=density==="detailed"||density==='lesson'?.70:density==="compact"?2:1.35;
    // Seen from far away, a country's records gather into fewer groups; closer in they part again, state by state.
    var far=(density||'balanced')==='balanced'&&altitude>1.2;
    if(far)limit=Math.min(8,1.35+(altitude-1.2)*7);
    var radius=Math.max(.035,Math.min(limit,Math.pow(Math.max(.03,altitude),1.25)*factor*(far?3:1))),maxMembers=10;
    var groups=[],singles=[],sites=new Map(),broad=new Map(),places=density!=='lesson'&&globalThis.OAPlaces;
    records.slice().sort(function(a,b){return a.id.localeCompare(b.id);}).forEach(function(e){
      if(e.id===selected){singles.push(e);return;}
      var l=e.location||{};if(!Number.isFinite(l.lat)||!Number.isFinite(l.lng))return;
      // Laws, worldwide events and subjects with no place of their own share one marker for their country,
      // however far in the reader zooms, because the spot they are pinned to is only a stand-in.
      if(places&&places.wide(e)){var kind=places.kind(e)+'|'+countryKey(e);if(!broad.has(kind))broad.set(kind,[]);broad.get(kind).push(e);return;}
      var region=far&&regionKey(e).indexOf('|unassigned:')<0?countryKey(e):regionKey(e),key=region+'|'+coordinateKey(l.lat,l.lng),site=sites.get(key);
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
    broad.forEach(function(members,key){
      if(members.length===1){singles.push(members[0]);return;}
      clusters.push({id:'wide:'+key+':'+members.map(function(e){return e.id;}).join('|'),location:mean(members.map(function(e){return e.location;})),members:members,cluster:true,colocated:false,region:key,kind:places.kind(members[0])});
    });
    return {singles:singles,clusters:clusters};
  }
  // Screen-space offsets preserve the underlying geographic coordinates and
  // never combine unrelated records. Dense areas use bounded leader lines.
  // disc: the globe on screen. A marker pushed aside stays over the Earth when it can.
  function separateMarkers(points,bounds,disc){
    var assigned=[],result=new Map(),gap=4,maxOffset=100;
    var sorted=points.slice().sort(function(a,b){return (b.priority||0)-(a.priority||0)||String(a.id).localeCompare(String(b.id));});
    sorted.forEach(function(p){
      if(!Number.isFinite(p.x)||!Number.isFinite(p.y)){result.set(p.id,{dx:0,dy:0});return;}
      var best=null,bestCost=Infinity,near=assigned.filter(function(q){var limit=maxOffset+p.r+q.r+gap;return Math.abs(p.x-q.x)<=limit&&Math.abs(p.y-q.y)<=limit;});
      function consider(dx,dy){
        var x=p.x+dx,y=p.y+dy,r=p.r,overlap=0;
        if(bounds&&(x-r<bounds.left||x+r>bounds.right||y-r<bounds.top||y+r>bounds.bottom))return;
        for(var q of near){var sx=x-q.x,sy=y-q.y,need=r+q.r+gap,dist=sx*sx+sy*sy;if(dist<need*need){var d=need-Math.sqrt(dist);overlap+=d*d;}}
        var out=disc?Math.max(0,Math.hypot(x-disc.x,y-disc.y)+r-disc.r):0,cost=overlap*1000+dx*dx+dy*dy+out*out*4;if(cost<bestCost){bestCost=cost;best={x:x,y:y,r:r,dx:dx,dy:dy};}
      }
      consider(0,0);
      if(bestCost>0){for(var d=16;d<=maxOffset;d+=14){for(var i=0;i<16;i++){var angle=i*Math.PI/8;consider(Math.round(Math.cos(angle)*d),Math.round(Math.sin(angle)*d));}}}
      if(!best)best={x:p.x,y:p.y,r:p.r,dx:0,dy:0};
      assigned.push(best);result.set(p.id,{dx:best.dx,dy:best.dy});
    });
    return result;
  }
  // Returns where every marker ended up on screen, so place names can keep clear of them.
  function separateGlobeMarkers(disc){
    var root=$('globe');if(!root||currentMode!=='globe')return null;
    var points=[],nodes=new Map();
    if(root.querySelector('.oa-cluster-button:active,.node:active'))return null;
    root.querySelectorAll('.oa-cluster-anchor,.node-anchor').forEach(function(el,i){
      var button=el.querySelector('.oa-cluster-button,.node');if(!button)return;
      if(el.classList.contains('behind'))return;
      var r=el.getBoundingClientRect(),id=el.dataset.markerId||String(i);
      if(r.x<0||r.x>innerWidth||r.y<0||r.y>innerHeight)return;
      nodes.set(id,el);points.push({id:id,x:r.x,y:r.y,r:button.offsetWidth/2+2,priority:el.classList.contains('active')?3:el.classList.contains('oa-cluster-anchor')?2:1});
    });
    var bounds={left:4,top:76,right:innerWidth-4,bottom:innerHeight-4},offsets=separateMarkers(points,bounds,disc);
    if(window.OAIcons)window.OAIcons.separate(separateMarkers,points.map(function(p){var d=offsets.get(p.id);return {id:p.id,x:p.x+d.dx,y:p.y+d.dy,r:p.r,priority:4};}),bounds);
    nodes.forEach(function(el,id){var p=offsets.get(id),length=Math.hypot(p.dx,p.dy),key=p.dx+','+p.dy;if(el.dataset.markerOffset===key)return;el.dataset.markerOffset=key;el.style.setProperty('--oa-dx',p.dx+'px');el.style.setProperty('--oa-dy',p.dy+'px');el.style.setProperty('--oa-leader-length',length+'px');el.style.setProperty('--oa-leader-angle',Math.atan2(p.dy,p.dx)+'rad');el.classList.toggle('oa-marker-displaced',length>0);});
    return points.map(function(p){var d=offsets.get(p.id);return {x:p.x+d.dx,y:p.y+d.dy,r:p.r};});
  }
  // Names of countries and states, laid out so that none covers another name or a marker. Bigger places come
  // first and get bigger type. A name that does not fit in its place tries a little higher or lower, then gives way.
  // labels: {name, area, kind, x, y}; view: {perDegree, detail, bounds, limit}; markers: {x, y, r}, or {x, y, rw, rh} for a panel
  var LABEL_DETAIL={fewer:{px:70,limit:16},balanced:{px:27,limit:48},more:{px:9,limit:130}};
  function placeLabels(labels,markers,view){
    var rule=LABEL_DETAIL[view.detail]||LABEL_DETAIL.balanced,b=view.bounds,done=[],limit=Math.min(view.limit||1e3,rule.limit);
    labels.some(function(l){
      if(done.length>=limit)return true;
      var across=Math.sqrt(l.area)*view.perDegree;
      if(across<rule.px*(l.kind==='state'?1.6:1)||!Number.isFinite(l.x)||!Number.isFinite(l.y))return false;
      var size=Math.max(11,Math.min(l.kind==='state'?12.5:17,9.5+across*.022)),w=l.name.length*size*.31+5,h=size*.66+2,room=Math.min(34,across*.22);
      [0,-room,room,-room/2,room/2].some(function(dy){
        var x=l.x,y=l.y+dy;
        if(x-w<b.left||x+w>b.right||y-h<b.top||y+h>b.bottom)return false;
        if(markers.some(function(m){return Math.abs(m.x-x)<(m.rw||m.r)+w&&Math.abs(m.y-y)<(m.rh||m.r)+h;}))return false;
        if(done.some(function(o){return Math.abs(o.x-x)<o.w+w&&Math.abs(o.y-y)<o.h+h;}))return false;
        done.push({label:l,x:x,y:y,dy:y-l.y,w:w,h:h,size:size});return true;
      });
      return false;
    });
    return done;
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
      return {name:String(f.properties.name||'').replace('United States of America','United States'),lat:best.lat,lng:best.lng,area:area/2,kind:f.properties.kind==='state'?'state':'country',feature:f};
    }).filter(Boolean).sort(function(a,b){return b.area-a.area;});
  }
  function markerGate(now) {
    var last=null; now=now||function(){return Date.now();};
    return {mark:function(ev){last={t:now(),x:ev&&ev.clientX,y:ev&&ev.clientY};},
      blocks:function(ev){if(!last||now()-last.t>650)return false;
        if(!ev||!Number.isFinite(ev.clientX)||!Number.isFinite(ev.clientY)||!Number.isFinite(last.x))return true;
        return Math.hypot(ev.clientX-last.x,ev.clientY-last.y)<28;},
      last:function(){return last||{};},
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
  var layerOptions={density:'balanced',precision:true,base:'photo',names:'balanced'},historicalLayer=null,historicalInput=null;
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
  var installed=false, ui={}, callbacks={}, currentMode='globe', currentRecords=[], flatFeatures=[], flatLabels=[], flatScale=1, flatCenter={lat:0,lng:0}, flatDrag=null, flatMoved=false, flatPointers=new Map(), flatRenderFrame=0, flatHistory=null, modernLabelsFlat=[], flatMovedByReader=false;
  var lang=function(en,es){return window.OAPrefs && window.OAPrefs.lang()==='es'?es:en;};
  function install() {
    if(!$('globe') || installed)return;installed=true;
    ['pointerdown','pointerup','click'].forEach(function(name){document.addEventListener(name,function(ev){
      if(markerTarget(ev))pointerGate.mark(ev);else if(name==='pointerdown')pointerGate.clear();
    },true);});

    // The header, section bar, map tools, status line and loading card are written in atlas.html, so the
    // first paint is the finished design. Here they only get their behaviour.
    var maptools=$('oa-canvas-tools'),layers=$('oa-layer-panel'),status=$('oa-atlas-status'),loader=$('oa-atlas-loading');
    if(!maptools||!layers||!status||!loader)return;
    if(document.documentElement.classList.contains('oa-failed')){document.documentElement.classList.remove('oa-failed');loader.hidden=true;}
    globalThis.OAAtlasReady=true;
    if(window.OAResearch)window.OAResearch.bind();if(window.OANavigation)window.OANavigation.init();
    var boundaryLegend=document.createElement('div');boundaryLegend.id='oa-historical-legend';boundaryLegend.className='oa-historical-legend';boundaryLegend.hidden=true;document.body.appendChild(boundaryLegend);
    function refreshLayers(){document.body.classList.toggle('oa-hide-precision',!layerOptions.precision);if(callbacks.layers)callbacks.layers(layerOptions,historicalLayer);if(currentMode==='map')renderFlat();}
    $('oa-layer-close').addEventListener('click',function(){layers.open=false;layers.querySelector('summary').focus();});
    layers.addEventListener('keydown',function(e){if(e.key==='Escape'){e.stopPropagation();layers.open=false;layers.querySelector('summary').focus();}});
    $('oa-layer-density').addEventListener('change',function(){layerOptions.density=this.value;refreshLayers();});
    $('oa-layer-names').addEventListener('change',function(){layerOptions.names=this.value;refreshLayers();});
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
    var flat=document.createElement('div');flat.id='oa-flat-map';flat.className='oa-flat-map';flat.hidden=true;
    flat.innerHTML='<div class="oa-map-frame"><svg id="oa-map-svg" viewBox="0 0 1000 500" role="group" tabindex="0" aria-label="Interactive world map. Wheel or pinch to zoom, drag or arrow keys to pan. Plus, minus and Home control the view."><defs><pattern id="oa-hatch" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="1" height="3" fill="#fff0d6" opacity=".34"/></pattern></defs><g id="oa-flat-world"></g><g id="oa-flat-today"></g><g id="oa-flat-focus"></g><g id="oa-flat-historical"></g><g id="oa-flat-labels"></g><g id="oa-flat-markers"></g></svg><div class="oa-map-caption">Present-day boundaries · Wheel or pinch to zoom · Drag to move</div></div>';document.body.appendChild(flat);
    // Every record that matches, beside the filters in the research panel: for reading and searching, and the way through the Atlas without a globe or a pointer.
    var list=document.createElement('section');list.id='oa-atlas-list';list.className='oa-atlas-list';list.setAttribute('aria-label',lang('Matching records','Registros que coinciden'));
    list.innerHTML='<header><label class="oa-theia-search"><span class="oa-theia-name">Theia</span><input type="search" id="oa-list-query" placeholder="'+lang('Search these records…','Buscar en estos registros…')+'" aria-label="'+lang('Search these records by title, place, subject or question','Buscar en estos registros por título, lugar, tema o pregunta')+'" autocomplete="off"></label><div class="oa-list-line"><p id="oa-list-count" role="status"></p><label><span class="sr-only">'+lang('Order','Orden')+'</span><select id="oa-list-sort"><option value="chronological">'+lang('Oldest first','Más antiguos')+'</option><option value="recent">'+lang('Newest first','Más recientes')+'</option><option value="title">'+lang('By title','Por título')+'</option></select></label></div></header><div id="oa-atlas-list-body"></div>';($('research-records')||document.body).appendChild(list);
    var tray=document.createElement('aside');tray.id='oa-cluster-tray';tray.className='oa-cluster-tray';tray.hidden=true;tray.setAttribute('aria-labelledby','oa-cluster-title');
    tray.innerHTML='<header><div class="oa-inspector-heading"><h2 id="oa-cluster-title"></h2><span id="oa-cluster-note"></span></div><div class="oa-inspector-actions"><button type="button" id="oa-cluster-expand" aria-pressed="false" aria-label="Expand record explorer" title="Expand record explorer">⛶</button><button id="oa-close-cluster" aria-label="Close record group">×</button></div></header><div class="oa-cluster-overview"><div><strong id="oa-cluster-count"></strong><span> records</span></div><div><strong id="oa-cluster-published"></strong><span> published</span></div><button type="button" id="oa-cluster-zoom">◎ Zoom to area</button></div><div class="oa-cluster-tools"><label class="oa-theia-search"><span class="oa-theia-name">Theia</span><input type="search" id="oa-cluster-query" placeholder="Search this group…" autocomplete="off"></label><div class="oa-group-sort"><span id="oa-cluster-results" role="status"></span><label>Sort <select id="oa-cluster-sort"><option value="chronological">Chronological</option><option value="title">Title A–Z</option><option value="recent">Newest first</option></select></label></div></div><div id="oa-cluster-body"></div>';document.body.appendChild(tray);
    ui={loader:loader,tools:maptools,status:status,flat:flat,list:list,tray:tray};
    maptools.addEventListener('click',function(ev){
      var b=ev.target.closest('button');if(!b)return;
      if(b.dataset.view){showMode(b.dataset.view);return;}
      var k=b.dataset.mapAction;
      if(currentMode==='map' && ['plus','minus','home','labels','borders'].includes(k)){
        if(k==='home'){flatScale=1;flatCenter={lat:0,lng:0};flatMovedByReader=true;}
        else if(k==='plus'||k==='minus'){zoomFlat(k==='plus'?1.5:1/1.5);return;}
        else { b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true')); }
        renderFlat();
      } else if(callbacks.action)callbacks.action(k,b);
    });
    function closeGroup(){closeCluster(true);}
    $('oa-close-cluster').addEventListener('click',closeGroup);
    $('oa-cluster-expand').addEventListener('click',function(){var expanded=tray.classList.toggle('expanded');document.body.classList.toggle('cluster-expanded',expanded);this.setAttribute('aria-pressed',String(expanded));this.setAttribute('aria-label',expanded?'Return to docked record inspector':'Expand record explorer');this.title=this.getAttribute('aria-label');this.textContent=expanded?'↙':'⛶';});
    tray.addEventListener('keydown',function(e){if(e.key==='Escape'){e.stopPropagation();closeGroup();}});
    var groupTimer,listTimer;$('oa-cluster-query').addEventListener('input',function(){orderGroup();clearTimeout(groupTimer);groupTimer=setTimeout(renderClusterRows,120);});$('oa-cluster-sort').addEventListener('change',renderClusterRows);$('oa-list-query').addEventListener('input',function(){clearTimeout(listTimer);listTimer=setTimeout(function(){renderList();},120);});$('oa-list-sort').addEventListener('change',function(){renderList();});
    $('oa-cluster-zoom').addEventListener('click',function(){
      if(currentMode==='map'){flatCenter=ui.clusterCenter;flatScale=Math.min(16,flatScale*1.8);flatMovedByReader=true;renderFlat();}
      else if(currentMode==='globe'&&callbacks.zoomGroup)callbacks.zoomGroup(ui.clusterCenter);
    });

    list.addEventListener('click',selectRecord);tray.addEventListener('click',selectRecord);
    flat.addEventListener('click',function(ev){
      if(flatMoved&&ev.detail!==0){ev.preventDefault();return;}var c=ev.target.closest('[data-cluster]'),r=ev.target.closest('[data-record]'),p=ev.target.closest('[data-place]'),sum=ev.target.closest('[data-total]');
      if(sum&&ui.flatSums[sum.dataset.total]){if(callbacks.total)callbacks.total(ui.flatSums[sum.dataset.total]);return;}
      if(c&&ui.flatClusterMap[c.dataset.cluster]){var g=ui.flatClusterMap[c.dataset.cluster];openCluster(g.members,c);}
      else if(r)selectRecord(ev);else if(p&&callbacks.place)callbacks.place(p.dataset.place,p.dataset.placeKind);
      else if(flatHistory&&ev.target.closest('[data-border]')&&callbacks.border){var at=flatAt(ev);callbacks.border(flatHistory.features[ev.target.closest('[data-border]').dataset.border]||null,at.lng,at.lat);}
    });
    flat.addEventListener('pointermove',function(ev){
      var shape=flatHistory&&!ev.buttons&&ev.pointerType!=='touch'&&ev.target.closest('[data-border]');
      if(window.OABorders)window.OABorders.point(shape&&flatHistory.features[shape.dataset.border]||null,ev.clientX,ev.clientY);
    });
    ['pointerover','focusin'].forEach(function(name){flat.addEventListener(name,function(ev){var r=ev.target.closest('[data-record]');if(callbacks.area)callbacks.area(r?r.dataset.record:'');});});
    flat.addEventListener('pointerleave',function(){if(callbacks.area)callbacks.area('');if(window.OABorders)window.OABorders.point(null);});
    flat.addEventListener('keydown',function(ev){if((ev.key==='Enter'||ev.key===' ')&&ev.target.matches('[data-record],[data-cluster],[data-place],[data-total]')){ev.preventDefault();ev.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));}});
    var svg=$('oa-map-svg');
    globalThis.addEventListener('resize',function(){if(currentMode==='map')queueFlatRender();});
    // Handle wheel/pinch on the complete atlas, including HTML markers and side controls
    // that sit outside the WebGL event target. Normal scrolling stays inside reading panels.
    document.addEventListener('wheel',function(ev){
      if(document.documentElement.classList.contains('text-view')||ev.defaultPrevented)return;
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
    document.addEventListener('gesturestart',function(ev){if(document.documentElement.classList.contains('text-view'))return;ev.preventDefault();gestureScale=1;},{capture:true,passive:false});
    document.addEventListener('gesturechange',function(ev){if(document.documentElement.classList.contains('text-view'))return;ev.preventDefault();if(Number.isFinite(ev.scale)&&ev.scale>0){atlasZoom(ev.scale/gestureScale,ev.clientX,ev.clientY);gestureScale=ev.scale;}},{capture:true,passive:false});
    document.addEventListener('gestureend',function(ev){if(!document.documentElement.classList.contains('text-view'))ev.preventDefault();},{capture:true,passive:false});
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
      if(k==='+'||k==='=')zoomFlat(1.5);else if(k==='-')zoomFlat(1/1.5);else if(k==='Home'){flatScale=1;flatCenter={lat:0,lng:0};flatMovedByReader=true;renderFlat();}
      else{var step=65;panFlat(k==='ArrowLeft'?step:k==='ArrowRight'?-step:0,k==='ArrowUp'?step:k==='ArrowDown'?-step:0);renderFlat();}
    });
    document.addEventListener('keydown',function(ev){if(ev.key==='Escape'&&!tray.hidden)closeCluster(true);});
    new MutationObserver(function(){if(!$('story').hidden)closeCluster(false);}).observe($('story'),{attributes:true,attributeFilter:['hidden']});
    if(/[?&]view=text\b/.test(location.search))loader.hidden=true;
    // Accessible default even if the script responsible for launching WebGL never completes.
    ui.timeout=setTimeout(function(){if(!loader.hidden){fail('The globe is taking longer than expected. You can continue in the Evidence Vault or browse the records.');}},15000);
  }
  function selectRecord(ev){
    var b=ev.target.closest('[data-record]');if(!b)return;
    if(!callbacks.open)return;
    var group=ui.tray.contains(b)?{records:ui.clusterRecords,opener:ui.clusterOpener}:null;
    ev.preventDefault();closeCluster(false);callbacks.open(b.dataset.record);if(group)backToGroup(group);
  }
  // A record opened from a group keeps a way back to the rest of it.
  function backToGroup(group){
    var story=$('story');if(!story||story.hidden||story.querySelector('.oa-back-to-group'))return;
    var b=document.createElement('button');b.type='button';b.className='oa-back-to-group';b.textContent='‹ '+lang('Back to the group of ','Volver al grupo de ')+group.records.length+lang(' records',' registros');
    b.addEventListener('click',function(){openCluster(group.records,group.opener);});
    story.prepend(b);
  }
  // The colors around a group's number show what kinds of record are inside.
  function clusterRing(records,color){
    var counts=new Map(),at=0;records.forEach(function(e){var c=color(e);counts.set(c,(counts.get(c)||0)+1);});
    return 'conic-gradient('+Array.from(counts).sort(function(a,b){return b[1]-a[1];}).map(function(x){var from=at;at+=x[1]/records.length*360;return x[0]+' '+from.toFixed(1)+'deg '+at.toFixed(1)+'deg';}).join(',')+')';
  }
  function markerColor(e){return callbacks.color?callbacks.color(e):'#e3c48f';}
  function markerIcon(e){var T=globalThis.OATypeIcons;return T?T.svg(T.kindOf(e)):'';}
  var groupText={policy:'Laws, policies and systems. Each applied across a wide area, so the marker stands for all of it, not for one spot.',several:'Events in several places or countries. The marker shows one of them.',none:'Subjects with no place of their own. The marker stands at a place linked to them.'};
  function clusterSummary(records){
    var countries=Array.from(new Set(records.flatMap(function(e){return String((e.location||{}).country||'').split(';').map(function(x){return x.trim();}).filter(Boolean);}))).sort();
    var state=records.length?stateName(records[0]):'',local=state&&records.every(function(e){return stateName(e)===state;});
    var title=local?state:countries.length===1?countries[0]:countries.length===2?countries.join(' & '):'Regional records';
    var places=globalThis.OAPlaces,kind=records.length&&places&&places.wide(records[0])&&records.every(function(e){return places.kind(e)===places.kind(records[0]);})?places.KINDS[places.kind(records[0])]:null;
    if(kind)title=countries.length===1?countries[0]:kind[0];
    var samePoint=records.length>1&&records.every(function(e){return Number.isFinite(e.location&&e.location.lat)&&Number.isFinite(e.location&&e.location.lng)&&coordinateKey(e.location.lat,e.location.lng)===coordinateKey(records[0].location.lat,records[0].location.lng);});
    return {title:title,countries:countries,wide:!!kind,area:kind?groupText[places.kind(records[0])]:local?countries.join(' · ')+' · mapped administrative area':countries.length>2?countries.join(' · '):'Local geographic records',colocated:samePoint&&!kind,published:records.filter(function(e){return e.status==='published';}).length};
  }
  function closeCluster(focus){
    if(!ui.tray||ui.tray.hidden)return;ui.tray.hidden=true;ui.tray.classList.remove('expanded');document.body.classList.remove('cluster-open','cluster-expanded');ui.clusterKey='';markOpenGroup();
    if(focus&&ui.clusterOpener&&ui.clusterOpener.isConnected)ui.clusterOpener.focus({preventScroll:true});
  }
  // One or two sentences from the record itself (research-tools.js), the same as on a card in the Evidence Vault.
  function summaryLine(e){return window.OAResearch.summaryLine(e);}
  var EVIDENCE={established:['Established','Establecido'],'well-documented':['Well documented','Bien documentado'],contested:['Contested','Controvertido'],unproven:['Unproven','No probado'],disproven:['Disproven','Refutado']};
  function recordRow(e){
    var published=e.status==='published',level=EVIDENCE[e.evidence_strength],classes=window.OAClasses,type=e.kind!=='positive'&&classes&&classes.subject(e)||String((e.type||{}).primary||'Historical record').replace(/-/g,' ');
    var where=window.OAPlaces,spot=where?where.spot(e):'',precision=window.OAResearch?window.OAResearch.precision(e):{label:'Location precision not recorded',exact:false};
    var photo=callbacks.photo&&callbacks.photo(e),small=photo&&/^assets\/photos\/.+\.webp$/.test(photo.src)?photo.src.replace(/\.webp$/,'-small.webp'):photo&&photo.src;
    return '<a class="oa-record-row" data-record="'+esc(e.id)+'" href="'+(e._stop?'#':'events/'+esc(e.id)+'.html')+'"><span class="oa-row-thumb'+(small?'':' is-bare')+'" style="--c:'+markerColor(e)+'" aria-hidden="true">'+(small?'<img src="'+esc(small)+'" alt="" width="88" height="88" loading="lazy" decoding="async" referrerpolicy="no-referrer">':'')+'<span class="oa-row-symbol">'+markerIcon(e)+'</span></span><div class="oa-row-copy"><span class="oa-row-type">'+esc(type)+'</span><b>'+esc(e.title)+'</b><span class="oa-row-description">'+esc(summaryLine(e))+'</span><span>'+esc((e.date||{}).display)+' · '+esc((e.location||{}).country)+'</span><span class="oa-row-evidence">'+(level?'<i class="oa-ev is-'+esc(e.evidence_strength)+'">'+esc(lang(level[0],level[1]))+'</i>':'')+'<i class="oa-ev '+(published?'is-published':'is-review')+'">'+esc(published?lang('Published','Publicado'):lang('Under review','En revisión'))+'</i></span><span class="oa-row-precision is-'+esc(spot)+'"><i aria-hidden="true"></i>'+esc(precision.label)+'</span></div><span class="oa-row-arrow" aria-hidden="true">›</span></a>';
  }
  // The licenses of these photographs ask for credit wherever they are shown.
  function photoCredits(records){
    var seen={},rows=records.map(function(e){var p=callbacks.photo&&callbacks.photo(e);if(!p||!p.credit||seen[p.src])return '';seen[p.src]=1;return '<li>'+esc(e.title)+': '+(p.link?'<a href="'+esc(p.link)+'" target="_blank" rel="noopener">'+esc(p.credit)+'</a>':esc(p.credit))+'</li>';}).join('');
    return rows?'<details class="oa-photo-credits"><summary>'+lang('Photo credits','Créditos de las fotos')+'</summary><ul>'+rows+'</ul></details>':'';
  }
  function byDate(a,b){return (parseInt((a.date||{}).start,10)||0)-(parseInt((b.date||{}).start,10)||0)||a.title.localeCompare(b.title);}
  function scoped(q,records){
    if(!q.trim())return Promise.resolve(records.slice());
    var fallback=function(){return records.filter(function(e){return (e.title+' '+(e.date||{}).display+' '+(e.location||{}).country).toLowerCase().includes(q.toLowerCase());});};
    if(!window.Theia||!window.Theia.searchScoped)return Promise.resolve(fallback());
    return window.Theia.searchScoped(q,records.map(function(e){return e.id;})).then(function(ids){var m=new Map(records.map(function(e){return [e.id,e];}));return ids.map(function(id){return m.get(id);}).filter(Boolean);}).catch(fallback);
  }
  function withPhotos(job){return Promise.all([job,callbacks.photosReady?callbacks.photosReady():null]).then(function(r){return r[0];});}
  var groupRequest=0,listRequest=0;
  function orderGroup(){if(window.Theia&&window.Theia.orderFor)window.Theia.orderFor($('oa-cluster-query'),$('oa-cluster-sort'),lang('Best match','Más relevantes'));}
  function renderClusterRows(){
    var request=++groupRequest,q=$('oa-cluster-query').value,sort=$('oa-cluster-sort').value;
    withPhotos(scoped(q,ui.clusterRecords||[])).then(function(list){
      if(request!==groupRequest)return;
      if(sort!=='match')list.sort(sort==='title'?function(a,b){return a.title.localeCompare(b.title);}:sort==='recent'?function(a,b){return byDate(b,a);}:byDate);
      $('oa-cluster-results').textContent=list.length+' of '+(ui.clusterRecords||[]).length+' records';
      $('oa-cluster-body').innerHTML=list.length?list.map(recordRow).join('')+photoCredits(list):'<p class="oa-empty">No matching records in this group.</p>';
    });
  }
  // The group that is open keeps a ring on the map, so the reader can see what the panel is about.
  function groupKey(records){return records.map(function(e){return e.id;}).sort().join('|');}
  function markOpenGroup(root){
    (root?[root]:Array.from(document.querySelectorAll('.oa-cluster-anchor,#oa-flat-markers [data-group]'))).forEach(function(el){el.classList.toggle('is-open',!!ui.clusterKey&&el.dataset.group===ui.clusterKey);});
  }
  // After a choice on the map, pop-up names stay away until the pointer has clearly moved on. The map may turn
  // under a pointer that is standing still, and that must not open the name of whatever arrives there.
  function quietTips(x,y){
    document.body.classList.add('oa-tips-off');if(window.OABorders)window.OABorders.point(null);
    if(ui.wake)document.removeEventListener('pointermove',ui.wake,true);
    ui.wake=function(ev){
      if(!Number.isFinite(x)){x=ev.clientX;y=ev.clientY;return;}
      if(Math.hypot(ev.clientX-x,ev.clientY-y)<24)return;
      document.body.classList.remove('oa-tips-off');document.removeEventListener('pointermove',ui.wake,true);ui.wake=null;
    };
    document.addEventListener('pointermove',ui.wake,true);
  }
  function openCluster(records, opener){
    if(!ui.tray)return;if(callbacks.cluster)callbacks.cluster();
    ui.clusterOpener=opener;ui.clusterRecords=records;ui.clusterKey=groupKey(records);
    ui.clusterCenter=mean(records.map(function(e){return e.location;}));markOpenGroup();quietTips(pointerGate.last().x,pointerGate.last().y);
    var info=clusterSummary(records);
    $('oa-cluster-title').textContent=info.title;
    $('oa-cluster-note').textContent=info.area+(info.colocated?' · Same mapped location':'');
    $('oa-cluster-count').textContent=records.length;$('oa-cluster-published').textContent=info.published;
    $('oa-cluster-query').value='';orderGroup();$('oa-cluster-sort').value='chronological';
    ui.tray.hidden=false;ui.tray.classList.remove('expanded');ui.tray.scrollTop=0;document.body.classList.remove('cluster-expanded');document.body.classList.add('cluster-open');$('oa-cluster-expand').setAttribute('aria-pressed','false');$('oa-cluster-expand').textContent='⛶';$('oa-cluster-expand').setAttribute('aria-label','Expand record explorer');renderClusterRows();$('oa-close-cluster').focus({preventScroll:true});
    if(callbacks.clusterOpen)callbacks.clusterOpen(ui.clusterCenter);
  }
  // The globe and the flat map look at the same place: 2.3 globe widths away is the whole flat map.
  function carryView(from,to){
    if(from==='globe'&&to!=='globe'&&callbacks.view){
      var v=callbacks.view();if(!v)return;
      flatScale=Math.max(1,Math.min(16,2.3/v.altitude));flatCenter=flatScale>1.15?{lat:v.lat,lng:v.lng}:{lat:0,lng:0};if(flatScale<=1.15)flatScale=1;flatMovedByReader=false;
    }else if(to==='globe'&&flatMovedByReader&&callbacks.look){
      callbacks.look(flatScale>1?{lat:flatCenter.lat,lng:flatCenter.lng,altitude:Math.max(.13,2.3/flatScale)}:{lat:39,lng:-98,altitude:2.3});flatMovedByReader=false;
    }
  }
  function showMode(mode){
    if(!ui.flat)return;carryView(currentMode,mode);flatPointers.clear();flatDrag=null;flatMoved=false;ui.flat.classList.remove('is-dragging');currentMode=mode;document.body.dataset.atlasView=mode; if(ui.loader)ui.loader.hidden=mode!=='globe'||!!ui.loaded;
    $('globe').hidden=mode!=='globe';ui.flat.hidden=mode!=='map';
    ui.tools.querySelectorAll('[data-view]').forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.view===mode));});
    ui.tools.querySelectorAll('[data-map-action]').forEach(function(b){b.disabled=(mode==='map'&&['rotate','markers'].includes(b.dataset.mapAction));});
    if(mode==='map')renderFlat();
    if(callbacks.mode)callbacks.mode(mode,ui.tools);if(callbacks.layers)callbacks.layers(layerOptions,historicalLayer);if(window.OALayers)window.OALayers.moved();
  }
  function update(records, selected, sums){
    currentRecords=records;ui.sums=sums||null;ui.selected=selected;if(ui.tray&&!ui.tray.hidden){var ids=new Set(records.map(function(e){return e.id;}));if(ui.clusterRecords.some(function(e){return !ids.has(e.id);}))closeCluster(false);}
    if(!ui.status)return;
    if(ui.listOpen)renderList();
    if(currentMode==='map')renderFlat();
  }
  function openList(on){if(!ui.list)return;var was=ui.listOpen;ui.listOpen=on;return on&&!was?renderList(true):Promise.resolve();}
  function renderList(toSelected){
    var request=++listRequest,q=$('oa-list-query').value,from=callbacks.list?callbacks.list():{all:currentRecords},how=$('oa-list-sort').value;
    return withPhotos(scoped(q,from.all)).then(function(records){if(request!==listRequest)return;
      $('oa-list-count').textContent=records.length+' '+(q.trim()?lang('of','de')+' '+from.all.length+' ':'')+(records.length===1?lang('record','registro'):lang('records','registros'));
      var body=$('oa-atlas-list-body'),at=body.contains(document.activeElement)&&document.activeElement.dataset.record; // redrawing must not lose the reader's place
      body.innerHTML=records.length?(q.trim()&&how==='chronological'?records:records.sort(how==='title'?function(a,b){return a.title.localeCompare(b.title);}:how==='recent'?function(a,b){return byDate(b,a);}:byDate)).map(recordRow).join('')+photoCredits(records):'<p class="oa-empty">'+lang('No matching records. Change your search, or take a filter away.','Ningún registro coincide. Cambia la búsqueda o quita un filtro.')+'</p>';
      var chosen=ui.selected&&Array.from(body.querySelectorAll('[data-record]')).find(function(r){return r.dataset.record===ui.selected;});
      if(chosen){chosen.setAttribute('aria-current','true');if(toSelected)chosen.scrollIntoView({block:'center'});}
      if(at){var row=Array.from(body.querySelectorAll('[data-record]')).find(function(r){return r.dataset.record===at;});if(row)row.focus({preventScroll:true});}
    });
  }
  function ready(){ui.loaded=true;if(ui.loader)ui.loader.hidden=true;clearTimeout(ui.timeout);}
  function fail(message){
    ui.loaded=false;if(!ui.loader)return;clearTimeout(ui.timeout);
    ui.loader.innerHTML='<h2>Globe unavailable</h2><p>'+esc(message)+'</p><div><button data-fallback="map">Try 2D map</button> <button data-fallback="list">Browse the records</button></div><a href="index.html">Open the Evidence Vault</a>';
    ui.loader.querySelectorAll('button').forEach(function(b){b.addEventListener('click',function(){ui.loader.hidden=true;if(b.dataset.fallback==='list'){showMode('map');if(callbacks.records)callbacks.records();}else showMode(b.dataset.fallback);});});
    ui.loader.hidden=currentMode!=='globe';
  }
  function setFeatures(features,labels,states){flatFeatures=(features||[]).concat(states||[]);modernLabelsFlat=labels||[];if(!flatHistory)flatLabels=modernLabelsFlat;if($('oa-flat-world'))$('oa-flat-world').textContent='';if(currentMode==='map')renderFlat();}
  var proj=function(lat,lng){return [(lng+180)/360*1000,(90-lat)/180*500];};
  // A country that crosses the 180th meridian is drawn whole at one edge of the map and again at the other,
  // so its outline never runs straight back across the world.
  function pathGeometry(f){
    var g=f.geometry;if(!g)return '';var polys=g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[];
    function draw(pts,shift){return pts.map(function(p,i){var v=proj(p[1],p[0]+shift);return (i?'L':'M')+v[0].toFixed(1)+' '+v[1].toFixed(1);}).join('')+'Z';}
    return polys.map(function(poly){return poly.map(function(r){
      var turn=0,low=0,high=0,pts=r.map(function(p,i){
        if(i){var d=p[0]-r[i-1][0];if(d>180)turn-=360;else if(d<-180)turn+=360;}
        low=Math.min(low,turn);high=Math.max(high,turn);return [p[0]+turn,p[1]];
      });
      if(turn){var pole=pts[0][1]<0?-90:90;pts.push([pts[pts.length-1][0],pole],[pts[0][0],pole]);}
      return draw(pts,0)+(low<0?draw(pts,360):'')+(high>0?draw(pts,-360):'');
    }).join('');}).join('');
  }
  // Outlines without the cut along the edge of the map, which is not a border.
  function outlineGeometry(f){
    var edge=window.OABorders.edge;
    return f.geometry.coordinates.map(function(poly){return poly.map(function(r){return r.map(function(p,i){var v=proj(p[1],p[0]);return (!i||edge(r[i-1],p)?'M':'L')+v[0].toFixed(2)+' '+v[1].toFixed(2);}).join('');}).join('');}).join('');
  }
  // The area the open or pointed-at record is about.
  function setFocus(features){$('oa-flat-focus').innerHTML=(features||[]).map(function(f){return '<path d="'+pathGeometry(f)+'"/>';}).join('');}
  // Today's borders over an older map.
  function setToday(features){$('oa-flat-today').innerHTML=(features||[]).map(function(f){return '<path d="'+outlineGeometry(f)+'"/>';}).join('');}
  function setHistory(data,labels){
    flatHistory=data;if(!data&&!modernLabelsFlat.length)modernLabelsFlat=flatLabels;
    flatLabels=data?labels:modernLabelsFlat;
    if($('oa-flat-world')){$('oa-flat-world').textContent='';$('oa-flat-world').dataset.vague=data?window.OABorders.vague(data.year):0;}
    var caption=document.querySelector('.oa-map-caption');
    if(caption)caption.textContent=(data?'Borders in '+window.OABorders.format(data.year):'Present-day boundaries')+' · Wheel or pinch to zoom · Drag to move';
    if(currentMode==='map')renderFlat();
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
    else if(currentMode==='globe'&&callbacks.zoom)callbacks.zoom(factor,x,y);
  }
  // A phone screen is taller than it is wide. Fitting the whole world across it makes every marker too small to tap,
  // so there the map fills the height and the reader drags it sideways.
  function flatSize(scale){
    var svg=$('oa-map-svg'),h=500/scale;
    return {w:Math.min(1000/scale,svg&&svg.clientHeight?h*svg.clientWidth/svg.clientHeight:1000/scale),h:h};
  }
  function flatView(){
    var center=proj(flatCenter.lat,flatCenter.lng),size=flatSize(flatScale),w=size.w,h=size.h;
    return {x:Math.max(0,Math.min(1000-w,center[0]-w/2)),y:Math.max(0,Math.min(500-h,center[1]-h/2)),w:w,h:h};
  }
  function setFlatOrigin(x,y){
    var size=flatSize(flatScale),w=size.w,h=size.h;
    x=Math.max(0,Math.min(1000-w,x));y=Math.max(0,Math.min(500-h,y));
    flatCenter={lat:90-(y+h/2)*180/500,lng:(x+w/2)*360/1000-180};
  }
  function renderFlatViewport(){
    var v=flatView(),svg=$('oa-map-svg');if(svg){svg.setAttribute('viewBox',[v.x,v.y,v.w,v.h].join(' '));if(window.OALayers)window.OALayers.moved();}
  }
  function queueFlatRender(){
    if(flatRenderFrame)return;flatRenderFrame=requestAnimationFrame(function(){flatRenderFrame=0;if(currentMode==='map')renderFlat();});
  }
  function panFlat(dx,dy){
    var svg=$('oa-map-svg'),m=svg&&svg.getScreenCTM();if(!m||!m.a||!m.d)return;
    var v=flatView();setFlatOrigin(v.x-dx/m.a,v.y-dy/m.d);flatMovedByReader=true;renderFlatViewport();
  }
  function zoomFlat(factor,x,y){
    var svg=$('oa-map-svg'),v=flatView(),fx=.5,fy=.5;
    var bounds=svg.getBoundingClientRect();
    if(Number.isFinite(x)&&Number.isFinite(y)&&x>=bounds.left&&x<=bounds.right&&y>=bounds.top&&y<=bounds.bottom){
      var m=svg.getScreenCTM();if(m){var pt=svg.createSVGPoint();pt.x=x;pt.y=y;pt=pt.matrixTransform(m.inverse());fx=Math.max(0,Math.min(1,(pt.x-v.x)/v.w));fy=Math.max(0,Math.min(1,(pt.y-v.y)/v.h));}
    }
    var next=Math.max(1,Math.min(16,flatScale*factor));if(next===flatScale)return;flatMovedByReader=true;
    var size=flatSize(next);flatScale=next;setFlatOrigin(v.x+fx*v.w-fx*size.w,v.y+fy*v.h-fy*size.h);renderFlatViewport();queueFlatRender();
  }
  function kindOf(e){return window.OAPlaces?OAPlaces.kind(e):'site';}
  function groupLabel(g){
    var titles=g.members.slice().sort(byDate).slice(0,4).map(function(e){return e.title;}),more=g.members.length-titles.length,info=clusterSummary(g.members);
    var es=!!(window.OAPrefs&&OAPrefs.lang&&OAPrefs.lang()==='es'),t=window.OAPrefs&&OAPrefs.t||String;
    return g.members.length+(es?' registros en esta zona':' records in this area')+(g.kind?' · '+(info.countries.length===1?t(info.title)+': ':'')+t(OAPlaces.KINDS[g.kind][0]):g.colocated?(es?' en el mismo punto del mapa':' at the same mapped location'):'')+'\n'+titles.join('\n')+(more>0?(es?'\ny '+more+' más':'\nand '+more+' more'):'');
  }
  // One outline for each kind of place: see assets/js/map-places.js.
  function flatShape(kind,r,cls){
    function box(n,round,extra){return '<rect x="'+-n+'" y="'+-n+'" width="'+2*n+'" height="'+2*n+'" rx="'+round+'" class="'+cls+'"'+(extra||'')+'/>';}
    if(kind==='area')return box(r*.92,r*.34);
    if(kind==='policy')return box(r*1.14,r*.2)+box(r*.84,r*.1);
    if(kind==='several')return box(r*.88,r*.16,' transform="rotate(45)"');
    if(kind==='uncertain')return '<circle r="'+r*1.7+'" class="oa-flat-fuzz"/><circle r="'+r+'" class="'+cls+'"/>';
    return '<circle r="'+r+'" class="'+cls+(kind==='none'?' oa-flat-placeless':'')+'"/>';
  }
  function flatAt(ev){
    var svg=$('oa-map-svg'),pt=svg.createSVGPoint();pt.x=ev.clientX;pt.y=ev.clientY;pt=pt.matrixTransform(svg.getScreenCTM().inverse());
    return {lng:pt.x*.36-180,lat:90-pt.y*.36};
  }
  function renderFlat(){
    if(!ui.flat)return;
    var world=$('oa-flat-world'),labels=$('oa-flat-labels'),markers=$('oa-flat-markers'),svg=$('oa-map-svg');
    renderFlatViewport();
    if(!world.childNodes.length && flatHistory)world.innerHTML='<rect width="1000" height="500" class="oa-flat-sea" data-border="-1"/>'+flatHistory.features.map(function(f,i){var p=f.properties;return '<g class="oa-border-shape'+(p.status?' is-'+p.status:'')+'" data-border="'+i+'"><path d="'+pathGeometry(f)+'" style="fill:'+window.OABorders.fill(f,true)+'"/>'+(p.status?'<path d="'+pathGeometry(f)+'" fill="url(#oa-hatch)"/>':'')+'<path class="oa-border-line" d="'+outlineGeometry(f)+'"/></g>';}).join('');
    if(!world.childNodes.length && flatFeatures.length)world.innerHTML=flatFeatures.map(function(f,i){return '<path d="'+pathGeometry(f)+'" data-place="'+esc(f.properties.name||'')+'" data-place-kind="'+esc(f.properties.kind||'country')+'" class="oa-world-path" tabindex="-1"><title>'+esc(f.properties.name||'')+'</title></path>';}).join('');
      $('oa-flat-historical').innerHTML=historicalLayer?historicalLayer.paths.map(function(r){return '<path d="'+historicalPath(r)+'" class="oa-historical-path"/>';}).join(''):'';
    var show=ui.tools.querySelector('[data-map-action="labels"]').getAttribute('aria-pressed')==='true';$('oa-flat-world').classList.toggle('oa-hide-borders',ui.tools.querySelector('[data-map-action="borders"]').getAttribute('aria-pressed')!=='true');
    var c=cluster(ui.noEvents?currentRecords.filter(function(e){return e.id===ui.selected;}):currentRecords,2.25/flatScale,ui.selected,layerOptions.density);ui.flatClusterMap={};
    var matrix=svg.getScreenCTM(),v=flatView(),pixelScale=matrix&&Math.abs(matrix.a)>0?Math.abs(matrix.a):1;
    var units=innerWidth<=650?Math.max(6/flatScale,8.5/pixelScale):6/flatScale; // never too small to tap on a phone
    var entries=c.singles.map(function(e){return {id:e.id,p:proj(e.location.lat,e.location.lng),r:units*1.15,e:e,priority:e.id===ui.selected?3:1};}).concat(c.clusters.map(function(g,i){ui.flatClusterMap[i]=g;return {id:g.id,p:proj(g.location.lat,g.location.lng),r:units*1.8,g:g,i:i,priority:2};}));
    var points=entries.filter(function(m){return m.p[0]>=v.x&&m.p[0]<=v.x+v.w&&m.p[1]>=v.y&&m.p[1]<=v.y+v.h;}).map(function(m){return {id:m.id,x:(m.p[0]-v.x)*pixelScale,y:(m.p[1]-v.y)*pixelScale,r:m.r*pixelScale,priority:m.priority};});
    var offsets=separateMarkers(points,{left:0,top:0,right:v.w*pixelScale,bottom:v.h*pixelScale});
    var perDegree=pixelScale*1000/360,laid=show&&!(ui.sums&&!ui.noEvents)?placeLabels(flatLabels.filter(function(l){return l.kind!=='state'||flatScale>=3;}).map(function(l){var p=proj(l.lat,l.lng);return {name:l.name,area:l.area,kind:l.kind,x:(p[0]-v.x)*pixelScale,y:(p[1]-v.y)*pixelScale};}),
      points.map(function(p){var d=offsets.get(p.id);return {x:p.x+d.dx,y:p.y+d.dy,r:p.r};}),{perDegree:perDegree,detail:layerOptions.names,bounds:{left:0,top:0,right:v.w*pixelScale,bottom:v.h*pixelScale}}):[];
    labels.innerHTML=laid.map(function(o){return '<text x="'+(v.x+o.x/pixelScale).toFixed(2)+'" y="'+(v.y+o.y/pixelScale).toFixed(2)+'" dy=".35em" class="oa-map-label" font-size="'+(o.size/pixelScale).toFixed(3)+'">'+esc(o.label.name)+'</text>';}).join('');
    var sums=ui.noEvents?[]:ui.sums||[];ui.flatSums=sums;
    // Totals step up or down until none covers another.
    var f=12.5/pixelScale,laidSums=[];sums.forEach(function(t){
      var word=window.OAPrefs&&OAPrefs.t?OAPrefs.t(t.name):t.name,p=proj(t.location.lat,t.location.lng),w=Math.max(String(t.n).length*f*.72,word.length*f*.54)+f*1.6,y=p[1];
      [0,1,-1,2,-2,3,-3].some(function(k){y=p[1]+k*f*3.8;return !laidSums.some(function(q){return Math.abs(q.x-p[0])<(q.w+w)/2+f*.3&&Math.abs(q.y-y)<f*3.7;});});
      laidSums.push({x:p[0],y:y,w:w,word:word,n:t.n});
    });
    markers.innerHTML=laidSums.map(function(t,i){return '<g data-total="'+i+'" class="oa-flat-total" role="button" tabindex="0" aria-label="'+esc(t.word+': '+t.n)+'" transform="translate('+t.x+','+t.y+')"><rect x="'+-t.w/2+'" y="'+-f*1.75+'" width="'+t.w+'" height="'+f*3.5+'" rx="'+f*.6+'"/><text dy="'+-f*.25+'" font-size="'+f*1.25+'" class="is-n">'+t.n+'</text><text dy="'+f*1.05+'" font-size="'+f*.95+'">'+esc(t.word)+'</text></g>';}).join('')+entries.map(function(m){
      var shift=offsets.get(m.id)||{dx:0,dy:0},dx=shift.dx/pixelScale,dy=shift.dy/pixelScale;
      var line=dx||dy?'<line x1="0" y1="0" x2="'+dx+'" y2="'+dy+'" class="oa-flat-marker-leader"/>':'';
      var e=m.e,g=m.g;
      return '<g transform="translate('+m.p+')">'+line+(e?'<g data-record="'+esc(e.id)+'" class="kind-'+kindOf(e)+'" role="button" tabindex="0" style="--c:'+markerColor(e)+'" aria-label="'+esc(e.title+(window.OAPlaces?'. '+OAPlaces.label(e)+'. '+OAPlaces.SPOTS[OAPlaces.spot(e)][0]:''))+'" transform="translate('+dx+' '+dy+')">'+flatShape(kindOf(e),units*1.15,'oa-flat-pin oa-spot-'+(window.OAPlaces?OAPlaces.spot(e):'exact'))+'<g class="oa-flat-glyph" transform="scale('+(units*.062)+') translate(-12 -12)">'+(globalThis.OATypeIcons?OATypeIcons.paths(OATypeIcons.kindOf(e)):'')+'</g><title>'+esc(e.title)+' · '+esc(window.OAPlaces?OAPlaces.label(e):'')+'</title></g>':'<g data-cluster="'+m.i+'" class="kind-'+(g.kind||'local')+(ui.clusterKey&&ui.clusterKey===groupKey(g.members)?' is-open':'')+'" data-group="'+esc(groupKey(g.members))+'" data-cluster-size="'+g.members.length+'" data-colocated="'+g.colocated+'"'+(g.kind?' data-wide="true"':'')+' role="button" tabindex="0" aria-label="'+esc(groupLabel(g))+'" transform="translate('+dx+' '+dy+')">'+(g.kind?'':'<circle r="'+(units*2.1)+'" class="oa-flat-cluster-halo"/>')+flatShape(g.kind||'local',units*1.7,'oa-flat-cluster')+'<text font-size="'+(units*2)+'" class="oa-cluster-text" dy=".35em">'+g.members.length+'</text><title>'+esc(groupLabel(g))+'</title></g>')+'</g>';
    }).join('');
  }
  var progressCleanup=null;
  function enrichStory(el){
    if(!el||el.hidden||el.querySelector('.place-tabs'))return;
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
  globalThis.OAAtlas={list:openList,closeGroup:function(){if(ui.tray&&!ui.tray.hidden)closeCluster(false);},placeLabels:placeLabels,summaryLine:summaryLine,markOpenGroup:markOpenGroup,groupKey:groupKey,quietTips:quietTips,
    globeCenter:function(){return callbacks.center?callbacks.center():null;},look:function(){return callbacks.view?callbacks.view():null;},
    openGroup:function(){return ui.tray&&!ui.tray.hidden?ui.clusterRecords:null;},
    flatView:function(){return {lat:flatCenter.lat,lng:flatCenter.lng,scale:flatScale};},
    setFlat:function(lat,lng,scale){flatCenter={lat:lat,lng:lng};flatScale=Math.max(1,Math.min(16,scale));flatMovedByReader=true;if(currentMode==='map')renderFlat();},
    setLayers:function(o){Object.keys(o).forEach(function(k){layerOptions[k]=o[k];});$('oa-layer-density').value=layerOptions.density;$('oa-layer-names').value=layerOptions.names;$('oa-layer-base').value=layerOptions.base;$('oa-layer-precision').checked=layerOptions.precision;document.body.classList.toggle('oa-hide-precision',!layerOptions.precision);if(callbacks.layers)callbacks.layers(layerOptions,historicalLayer);if(currentMode==='map')renderFlat();},
    events:function(on){ui.noEvents=!on;if(currentMode==='map')renderFlat();},
    markerGate:markerGate,suppressGeography:suppressGeography,bindMarker:bindMarker,install:install,cluster:cluster,separateMarkers:separateMarkers,separateGlobeMarkers:separateGlobeMarkers,geographicLabels:geographicLabels,connect:function(c){callbacks=c||{};},update:update,ready:ready,fail:fail,showMode:showMode,openCluster:openCluster,closeCluster:closeCluster,clusterSummary:clusterSummary,markerIcon:markerIcon,clusterRing:clusterRing,groupLabel:groupLabel,features:setFeatures,today:setToday,focus:setFocus,history:setHistory,parseHistorical:parseHistorical,selectHistoricalDate:selectHistoricalDate,layerOptions:function(){return layerOptions;},historicalLayer:function(){return historicalLayer;},enrichStory:enrichStory,mode:function(){return currentMode;}};
  if(typeof document!=='undefined')install();
})();
