// belief/timeline.html: draws the lanes from the list on the page, so that every moment is written once. Without this file the list is still there.
(function(){
'use strict';
var es=window.OAResearch.lang()==='es',say=function(a,b){return es?b:a;},$=function(q,at){return (at||document).querySelector(q);},all=function(q,at){return [].slice.call((at||document).querySelectorAll(q));};
var app=$('#lanes'),box=$('.bt-scroll'),strip=$('.bt-strip'),card=$('.bt-now .bp-moment'),same=$('.bt-same'),count=$('.bt-count'),playing=$('[data-play]'),zoomer=$('[name=zoom]');
var NOW=new Date().getFullYear(),FROM=-1300,TO=NOW+12,PAD=16,DOT=26,MOST=90,still=matchMedia('(prefers-reduced-motion:reduce)');
var list=all('#list li'),moments=list.map(function(li){var tags=all('.bp-tags>span',li),d=li.dataset;
 return {id:li.id,li:li,of:d.of,kind:d.kind,a:+d.a,b:+d.b,y:+d.y,where:d.where.split(' '),about:'about' in d,dark:d.kind==='dark',title:$('h3',li).textContent,when:$('.bp-when',li).textContent,name:tags[0].textContent};});
var byId={};moments.forEach(function(m){byId[m.id]=m;});
var pick={lanes:$('[name=lanes]'),kind:$('[name=kind]'),where:$('[name=where]'),pace:$('[name=pace]')},ticks=all('[name=of]');
var zoom=1,at=null,journey=null,timer=0,shown=[],marks={};
function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;}
function year(y){return y<0?-y+say(' BCE',' a. C.'):String(y||1);}

/* ---------- Which moments, and in which lanes ---------- */
function chosen(){var of=ticks.filter(function(t){return t.checked;}).map(function(t){return t.value;});
 return moments.filter(function(m){return of.indexOf(m.of)>=0&&(!pick.kind.value||m.kind===pick.kind.value)&&(!pick.where.value||m.where.indexOf(pick.where.value)>=0||m.where[0]==='world');});}
function lanes(){var by=pick.lanes.value,out=[],shown=route(),put=function(key,name,m){var l=out.filter(function(x){return x.key===key;})[0];if(!l)out.push(l={key:key,name:name,list:[]});l.list.push(m);};
 if(by==='of')ticks.forEach(function(t){shown.forEach(function(m){if(m.of===t.value)put(m.of,m.name,m);});});
 else if(by==='kind')all('option',pick.kind).slice(1).forEach(function(o){shown.forEach(function(m){if(m.kind===o.value)put(o.value,o.textContent,m);});});
 else {all('option',pick.where).slice(1).forEach(function(o){shown.forEach(function(m){if(m.where.indexOf(o.value)>=0)put(o.value,o.textContent,m);});});shown.forEach(function(m){if(m.where[0]==='world')put('world',say('In several parts of the world','En varias partes del mundo'),m);});}
 return out;}
function width(){return Math.round(box.clientWidth*zoom);}
function x(y,w){return PAD+(y-FROM)/(TO-FROM)*(w-2*PAD);}

/* ---------- Drawing ---------- */
function draw(){
 var w=width(),frag=document.createDocumentFragment(),axis=el('div','bt-axis'),focus=document.activeElement&&document.activeElement.dataset&&strip.contains(document.activeElement)&&document.activeElement.dataset.id;
 marks={};strip.style.width=w+'px';
 var room=w/(TO-FROM),step=[1000,500,250,100,50,25,10,5].filter(function(s){return s*room>=74;}).pop()||1000;
 for(var y=Math.ceil(FROM/step)*step;y<=NOW;y+=step){var k=el('i','bt-mark');k.style.left=x(y||1,w)+'px';frag.appendChild(k);if(x(y||1,w)<w-62){var n=el('span','',year(y));n.style.left=k.style.left;axis.appendChild(n);}}
 lanes().forEach(function(l){
  var lane=el('div','bt-lane'),ends=[],name=el('b','',l.name),top=30;lane.setAttribute('role','group');lane.setAttribute('aria-label',l.name);lane.appendChild(name);
  l.list.slice().sort(function(a,b){return a.a-b.a||a.b-b.b;}).forEach(function(m){
   var left=x(m.a,w)-DOT/2,wide=Math.max(DOT,x(m.b,w)-x(m.a,w)+DOT),row=0;while(ends[row]>left+1)row++;ends[row]=left+wide;
   var a=el('a',(m.dark?'is-dark ':'')+(m.about?'is-about ':''));a.href=$('h3 a',m.li).getAttribute('href');a.dataset.id=m.id;a.tabIndex=-1;
   a.style.cssText='left:'+left.toFixed(1)+'px;top:'+(top+row*DOT)+'px;width:'+wide.toFixed(1)+'px';a.setAttribute('aria-label',m.when+': '+m.title+', '+m.name);a.title=m.when+': '+m.title;
   lane.appendChild(a);(marks[m.id]=marks[m.id]||[]).push(a);});
  lane.style.height=top+ends.length*DOT+8+'px';frag.appendChild(lane);});
 axis.setAttribute('aria-hidden','true');frag.appendChild(axis);strip.replaceChildren(frag);point();if(focus&&marks[focus])marks[focus][0].focus({preventScroll:true});
}
function point(){all('a[aria-current]',strip).forEach(function(a){a.removeAttribute('aria-current');a.tabIndex=-1;});var now=at&&marks[at.id];if(now)now.forEach(function(a){a.setAttribute('aria-current','true');});
 var first=now?now[0]:$('a',strip);if(first)first.tabIndex=0;}
function filter(){
 shown=chosen();list.forEach(function(li){li.hidden=true;});shown.forEach(function(m){m.li.hidden=false;});
 var on=ticks.filter(function(t){return t.checked;}).length;$('.bt-of summary span:last-child').textContent=on===ticks.length?'':'('+on+')';
 if(at&&shown.indexOf(at)<0)at=null;draw();if(!at)show(shown[0]);tell();
}
function route(){return journey?journey.stops.map(function(i){return byId[i];}):shown;}
function tell(){var r=route(),i=r.indexOf(at);count.replaceChildren();
 if(!r.length){count.textContent=say('Nothing fits what you chose. Choose more traditions or another part of the world.','Nada encaja con lo elegido. Elija más tradiciones u otra parte del mundo.');return;}
 count.append((journey?journey.name+': ':'')+say((i+1)+' of '+r.length,(i+1)+' de '+r.length));
 if(journey){var b=el('button','',say('Leave the journey','Salir del recorrido'));b.type='button';b.dataset.leave='';count.append(' ',b);}}

/* ---------- One moment ---------- */
function show(m,move){
 at=m||null;point();tell();if(!m){card.hidden=true;same.replaceChildren();return;}
 card.hidden=false;card.className='bp-moment '+(m.dark?'is-dark':'');card.innerHTML=m.li.innerHTML;
 var near=m.y>=1800?10:m.y>=1000?25:60,others=moments.filter(function(o){return o.of!==m.of&&o.a<=m.b+near&&o.b>=m.a-near;}).sort(function(a,b){return Math.abs(a.y-m.y)-Math.abs(b.y-m.y);}).slice(0,6).sort(function(a,b){return a.y-b.y;});
 same.replaceChildren(el('h3','',say('In other traditions, at about that time','En otras tradiciones, por esa época')),el('p','',others.length?say('At the same time does not mean because of it.','Al mismo tiempo no quiere decir a causa de ello.'):say('We have nothing from the other traditions close to this date.','No tenemos nada de las otras tradiciones cerca de esta fecha.')));
 others.forEach(function(o){var b=el('button');b.type='button';b.dataset.to=o.id;b.append(el('span','',o.when),el('b','',o.title),el('small','',o.name));same.append(b);});
 if(move)reach(m);
}
function reach(m){var a=marks[m.id]&&marks[m.id][0];if(!a)return;var left=a.offsetLeft+a.offsetWidth/2,mid=box.clientWidth/2,narrow=a.offsetWidth>box.clientWidth?a.offsetLeft+PAD+60:left;
 var y=a.parentNode.offsetTop+a.offsetTop,to={behavior:still.matches?'auto':'smooth'};if(narrow<box.scrollLeft+60||narrow>box.scrollLeft+box.clientWidth-60)to.left=narrow-mid;if(y<box.scrollTop+30||y>box.scrollTop+box.clientHeight-70)to.top=y-box.clientHeight/2;if('left' in to||'top' in to)box.scrollTo(to);}
function address(m){history.replaceState(null,'',location.pathname+location.search+(m?'#'+m.id:''));}
function choose(m,quiet){show(m,true);if(!quiet)address(m);}
function go(by){var r=route(),i=r.indexOf(at),n=r[i<0?0:i+by];if(n)choose(n);return !!n;}
function halt(){clearInterval(timer);timer=0;playing.setAttribute('aria-pressed','false');playing.textContent=say('Play','Reproducir');}
function play(){if(timer)return halt();var r=route();if(!r.length)return;if(r.indexOf(at)===r.length-1)choose(r[0]);
 playing.setAttribute('aria-pressed','true');playing.textContent=say('Pause','Pausa');var run=function(){timer=setInterval(function(){if(document.hidden)return;if(!go(1))halt();},pick.pace.value*1000);};run();play.again=function(){clearInterval(timer);run();};}

/* ---------- Part of time and size ---------- */
function size(z,hold){z=Math.max(1,Math.min(MOST,z));var from=box.scrollLeft,h=hold==null?box.clientWidth/2:hold,share=(from+h-PAD)/(width()-2*PAD);zoom=z;zoomer.value=Math.round(Math.log(z)/Math.log(MOST)*100);draw();box.scrollLeft=share*(width()-2*PAD)+PAD-h;era();}
var ERAS=[[FROM,TO,say('All time','Todo')],[FROM,1,say('Before year 1','Antes del año 1')],[1,600,'1–600'],[600,1500,'600–1500'],[1500,1800,'1500–1800'],[1800,TO,say('Since 1800','Desde 1800')]],eras=$('.bt-eras');
ERAS.forEach(function(e,i){var b=el('button','',e[2]);b.type='button';b.dataset.era=i;b.setAttribute('aria-pressed','false');eras.appendChild(b);});
function frame(i){var e=ERAS[i];zoom=Math.min(MOST,(TO-FROM)/(e[1]-e[0]));zoomer.value=Math.round(Math.log(zoom)/Math.log(MOST)*100);draw();box.scrollLeft=x(e[0],width())-PAD;era(i);}
function era(i){all('button',eras).forEach(function(b,n){b.setAttribute('aria-pressed',String(n===i));});}

/* ---------- Journeys ---------- */
var trips=all('[data-journey]');
function travel(id){var b=trips.filter(function(t){return t.dataset.journey===id;})[0];halt();trips.forEach(function(t){t.setAttribute('aria-pressed',String(t===b));});
 if(!b){journey=null;draw();tell();return;}
 ticks.forEach(function(t){t.checked=true;});pick.kind.value=pick.where.value='';journey={id:id,name:$('b',b).textContent,stops:b.dataset.stops.split(' ')};shown=chosen();
 var r=route();at=r[0];filter();frame(0);if(box.clientWidth<700)size(3);show(r[0],true);history.replaceState(null,'',location.pathname+location.search+'#journey='+id);app.scrollIntoView({behavior:still.matches?'auto':'smooth'});playing.focus({preventScroll:true});}

/* ---------- Hands ---------- */
var pull=null,dragged=false;
box.addEventListener('pointerdown',function(e){dragged=false;if(e.pointerType==='mouse'&&!e.button)pull={x:e.clientX,y:e.clientY,left:box.scrollLeft,top:box.scrollTop};});
addEventListener('pointermove',function(e){if(!pull)return;if(Math.abs(e.clientX-pull.x)+Math.abs(e.clientY-pull.y)>6)dragged=true;if(dragged){box.scrollLeft=pull.left-(e.clientX-pull.x);box.scrollTop=pull.top-(e.clientY-pull.y);}});
addEventListener('pointerup',function(){pull=null;});strip.addEventListener('dragstart',function(e){e.preventDefault();});
strip.addEventListener('click',function(e){var a=e.target.closest('a');if(!a||e.metaKey||e.ctrlKey||e.shiftKey)return;if(dragged){e.preventDefault();return;}if(a.hasAttribute('aria-current'))return;e.preventDefault();halt();var m=byId[a.dataset.id];show(m);address(m);a.focus({preventScroll:true});});
strip.addEventListener('focusin',function(e){var m=e.target.dataset.id&&e.target.matches(':focus-visible')&&byId[e.target.dataset.id];if(m&&m!==at){show(m,true);}});
box.addEventListener('wheel',function(e){if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();size(zoom*Math.exp(-e.deltaY/240),e.clientX-box.getBoundingClientRect().left);},{passive:false});
box.addEventListener('keydown',function(e){
 if(e.ctrlKey||e.metaKey||e.altKey)return;var a=e.target.closest('a');
 if(e.key==='+'||e.key==='='){size(zoom*1.5);e.preventDefault();return;}if(e.key==='-'){size(zoom/1.5);e.preventDefault();return;}
 if(!a)return;var lane=a.parentNode,row=all('a',lane),i=row.indexOf(a),n=null;
 if(e.key==='ArrowRight')n=row[i+1];else if(e.key==='ArrowLeft')n=row[i-1];else if(e.key==='Home')n=row[0];else if(e.key==='End')n=row[row.length-1];
 else if(e.key==='ArrowDown'||e.key==='ArrowUp'){var ls=all('.bt-lane',strip),to=ls[ls.indexOf(lane)+(e.key==='ArrowDown'?1:-1)];if(to)n=all('a',to).sort(function(p,q){return Math.abs(p.offsetLeft-a.offsetLeft)-Math.abs(q.offsetLeft-a.offsetLeft);})[0];}else return;
 e.preventDefault();if(n){halt();n.focus({preventScroll:true});var m=byId[n.dataset.id];show(m,true);address(m);}});
app.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;var d=b.dataset;
 if(d.era)frame(+d.era);else if(d.zoom)size(zoom*(d.zoom==='in'?1.6:1/1.6));else if(d.step){halt();go(+d.step);}else if('play' in d)play();else if('leave' in d){travel('');address(at);playing.focus();}
 else if('all' in d){ticks.forEach(function(t){t.checked=!!d.all;});halt();if(journey)travel('');filter();}
 else if(d.to){halt();var m=byId[d.to];if(shown.indexOf(m)<0){ticks.forEach(function(t){if(t.value===m.of)t.checked=true;});if(pick.kind.value&&m.kind!==pick.kind.value)pick.kind.value='';if(pick.where.value&&m.where.indexOf(pick.where.value)<0)pick.where.value='';if(journey)travel('');at=m;filter();}else if(journey&&journey.stops.indexOf(m.id)<0)travel('');choose(m);card.focus({preventScroll:true});}});
app.addEventListener('change',function(e){if(e.target===pick.pace){if(timer)play.again();return;}if(e.target===zoomer)return;halt();if(journey&&e.target!==pick.lanes)travel('');filter();});
zoomer.addEventListener('input',function(){size(Math.pow(MOST,zoomer.value/100));});
document.addEventListener('click',function(e){var d=$('.bt-of');if(d.open&&!d.contains(e.target))d.open=false;});
$('.bt-of').addEventListener('keydown',function(e){if(e.key==='Escape'){this.open=false;$('summary',this).focus();}});
$('#journeys').addEventListener('click',function(e){var b=e.target.closest('[data-journey]');if(b)travel(b.dataset.journey);});
var was=0;new ResizeObserver(function(){if(box.clientWidth===was)return;was=box.clientWidth;if(shown.length)draw();}).observe(box);

function arrive(){
 var h=decodeURIComponent(location.hash.slice(1)),of=/^of=([a-z,-]+)$/.exec(h),j=/^journey=([a-z-]+)$/.exec(h);
 if(j&&trips.some(function(t){return t.dataset.journey===j[1];}))return travel(j[1]);
 if(of){var on=of[1].split(',');if(ticks.some(function(t){return on.indexOf(t.value)>=0;}))ticks.forEach(function(t){t.checked=on.indexOf(t.value)>=0;});filter();if(on.length===1){$('.bt-of').open=false;}return;}
 var m=byId[h];if(m){if(shown.indexOf(m)<0){ticks.forEach(function(t){t.checked=true;});pick.kind.value=pick.where.value='';at=m;filter();}show(m,true);app.scrollIntoView();}
}
app.hidden=$('#journeys').hidden=false;$('#list details').open=false;filter();if(box.clientWidth<700){frame(5);show(shown.filter(function(m){return m.a>=1800;})[0]);}else era(0);  // A phone begins where most of the dates are
arrive();addEventListener('hashchange',arrive);
})();
