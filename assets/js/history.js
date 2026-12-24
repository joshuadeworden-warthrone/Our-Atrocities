/* Country Histories: the map, the comparison and the list on history/index.html, and the language of every history page.
   Without this script the map links, the list and every page still work; only the comparison stays hidden. */
(function(){
'use strict';
var R=window.OAResearch,tr=R.tr,esc=R.esc,$=function(id){return document.getElementById(id);};
if(R.lang()==='es'){
 document.querySelectorAll('[data-es]').forEach(function(el){el.textContent=el.dataset.es;});
 document.querySelectorAll('[data-es-placeholder]').forEach(function(el){el.placeholder=el.dataset.esPlaceholder;});
}
if(!$('ch-data'))return;

var D=JSON.parse($('ch-data').textContent),C=D.countries,url=new URLSearchParams(location.search);
var plain=function(s){return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();};
var lane=function(i){return tr(D.lanes[i][1],D.lanes[i][2]);},the=function(n){return (R.lang()!=='es'&&/^(United|Netherlands|Philippines|Democratic|Dominican|Marshall)/.test(n)?'the ':'')+n;};
var record=function(id){return '<a href="../events/'+esc(id)+'.html">'+esc(D.titles[id])+'</a>';};
$('now-language').value=R.lang();
$('now-language').addEventListener('change',function(){if(R.write(R.keys.lang,this.value))location.reload();});

/* The map: choose a country and a line runs to every country its history crosses. */
var map=$('ch-map'),svg=map.querySelector('svg'),lines=svg.querySelector('.ch-lines'),read=$('ch-read');
function choose(name){
 var c=C[name],cross=Object.keys(c.cross);
 svg.querySelectorAll('a').forEach(function(a){a.classList.toggle('is-on',a.dataset.country===name);a.classList.toggle('is-met',cross.includes(a.dataset.country));});
 lines.innerHTML=cross.map(function(o){
  var a=c.at,b=C[o]&&C[o].at;if(!b)return '';
  var both=c.cross[o],dx=b[0]-a[0],dy=b[1]-a[1],far=Math.hypot(dx,dy),lift=Math.min(far*.22,26);
  var line=function(kind,bend){return '<path class="is-'+kind+'" d="M'+a[0]+' '+a[1]+'Q'+(a[0]+dx/2-dy/far*bend).toFixed(1)+' '+(a[1]+dy/2+(dx/far*bend)-lift).toFixed(1)+' '+b[0]+' '+b[1]+'"/>';};
  return (both[0].length?line('abroad',0):'')+(both[1].length?line('outside',both[0].length?Math.min(far*.08,6):0):'')+'<circle cx="'+b[0]+'" cy="'+b[1]+'" r="1.1"/>';
 }).join('')+'<circle class="is-me" cx="'+c.at[0]+'" cy="'+c.at[1]+'" r="1.9"/>';
 read.hidden=false;
 read.innerHTML='<h2>'+esc(name)+'</h2><p>'+esc(c.about)+'</p><ul class="now-tally ch-tally">'+c.n.map(function(n,i){return n?'<li class="is-'+D.lanes[i][0]+'"><span><b>'+n+'</b> '+esc(lane(i))+'</span></li>':'';}).join('')+'</ul>'
  +(cross.length?'<p class="ch-meets">'+tr('Its history crosses','Su historia se cruza con')+' '+cross.slice(0,6).map(the).map(esc).join(', ')+(cross.length>6?tr(' and '+(cross.length-6)+' more',' y '+(cross.length-6)+' más'):'')+'.</p>':'')
  +'<a class="btn primary" href="'+esc(c.url)+'">'+tr('Open this history','Abrir esta historia')+'</a>';
}
svg.addEventListener('click',function(ev){
 var a=ev.target.closest('a');if(!a||ev.ctrlKey||ev.metaKey||ev.shiftKey)return;
 ev.preventDefault();choose(a.dataset.country);
});
choose(D.map);

$('ch-find').addEventListener('submit',function(ev){
 ev.preventDefault();var q=$('ch-go').value.trim(),key=plain(q);if(!q)return;
 var name=Object.keys(C).find(function(n){return C[n].url&&plain(n)===key;}),state=Array.from(document.querySelectorAll('.ch-tiles abbr')).find(function(a){return plain(a.title)===key.replace(/ \(u\.s\. state\)$/,'');});
 if(name)location.href=C[name].url;else if(state)location.href=state.closest('a').href;
 else{$('ch-q').value=q;list();$('records').scrollIntoView();}
});

/* Two countries side by side. */
var pickA=$('ch-a'),pickB=$('ch-b');
var known=function(n){return C[n]&&C[n].url;};
pickA.value=known(url.get('a'))?url.get('a'):D.compare[0];
pickB.value=known(url.get('b'))?url.get('b'):(pickA.value===D.compare[1]?D.compare[0]:D.compare[1]);
function pair(ev){
 var a=pickA.value,b=pickB.value,x=C[a],y=C[b],most=Math.max.apply(null,x.n.concat(y.n))||1;
 var bar=function(n,k){return '<div class="ch-side-bar is-'+k+'"><b>'+n+'</b>'+(n?'<i style="width:'+(n/most*100)+'%"></i>':'')+'</div>';};
 var how=function(c,name){
  if(!c.own)return '<p>'+tr('No record names '+esc(the(name))+' as responsible.','Ningún registro nombra a '+esc(name)+' como responsable.')+'</p>';
  var kinds=Object.keys(D.how).filter(function(k){return c.how[k];});
  return '<p>'+tr(c.marked+' of the '+c.own+' records that name '+esc(the(name))+' as responsible have an outcome marked.',c.marked+' de los '+c.own+' registros que nombran a '+esc(name)+' como responsable tienen un resultado marcado.')+'</p>'+(kinds.length?'<ul>'+kinds.map(function(k){return '<li><b>'+c.how[k]+'</b> '+esc(k==='answer'?tr('Answered by an act of repair or justice','Con respuesta de reparación o justicia'):tr(D.how[k][0],D.how[k][1]))+'</li>';}).join('')+'</ul>':'');
 };
 var met=x.cross[b]||[[],[]],ids=met[0].concat(met[1].filter(function(i){return !met[0].includes(i);}));
 $('ch-pair').innerHTML='<div class="ch-table">'+D.lanes.map(function(l,i){return '<div class="ch-line">'+bar(x.n[i],l[0])+'<p>'+esc(lane(i))+'</p>'+bar(y.n[i],l[0])+'</div>';}).join('')+'</div>'
  +'<h3>'+tr('Did anyone answer for it?','¿Alguien respondió por ello?')+'</h3><div class="ch-hows"><div>'+how(x,a)+'<a href="'+x.url+'#answered">'+tr('Open ','Abrir ')+esc(a)+'</a></div><div>'+how(y,b)+'<a href="'+y.url+'#answered">'+tr('Open ','Abrir ')+esc(b)+'</a></div></div>'
  +(a===b?'':'<h3>'+tr('Where their histories meet','Dónde se cruzan sus historias')+'</h3>'+(ids.length?'<ul class="ch-met">'+ids.map(function(i){return '<li>'+record(i)+'</li>';}).join('')+'</ul>':'<p>'+tr('No record here has one of them acting inside the other.','Ningún registro muestra a uno actuando dentro del otro.')+'</p>'));
 if(ev){url.set('a',a);url.set('b',b);history.replaceState(history.state,'',location.pathname+'?'+url+'#compare');}
}
pickA.addEventListener('change',pair);pickB.addEventListener('change',pair);pair();$('compare').hidden=false;

/* Every country. */
var box=document.querySelector('.ch-rows'),rows=Array.from(box.children),tabs=Array.from(document.querySelectorAll('.ch-all .now-tabs button')),region='',all=!matchMedia('(max-width:650px)').matches,FIRST=12;
rows.forEach(function(r){r.words=plain(r.dataset.words);});
var items=rows.map(function(r){return {name:r.dataset.name,find:r.dataset.words,row:r};}); // Theia reads typos and other names here too
function list(){
 var words=plain($('ch-q').value).split(/\s+/).filter(Boolean),hits=new Set(Theia.rankList($('ch-q').value,items).items.map(function(i){return i.row;})),told=$('ch-told').value,sort=$('ch-sort').value,shown=0;
 var fits=function(r){return (!told||r.dataset.told===told)&&(words.every(function(w){return r.words.includes(w);})||hits.has(r));};
 tabs.forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.region===region));b.querySelector('b').textContent=rows.filter(function(r){return fits(r)&&(!b.dataset.region||r.dataset.region===b.dataset.region);}).length;});
 rows.forEach(function(r){r.hidden=!fits(r)||!!region&&r.dataset.region!==region;shown+=!r.hidden;});
 var order=rows.slice().sort(function(a,b){return (sort==='size'?b.dataset.size-a.dataset.size:sort==='first'?a.dataset.first-b.dataset.first:0)||a.dataset.name.localeCompare(b.dataset.name);});
 box.append.apply(box,order);
 // On a phone the list opens with the first twelve.
 if(!all)order.filter(function(r){return !r.hidden;}).slice(FIRST).forEach(function(r){r.hidden=true;});
 $('ch-more').hidden=all||shown<=FIRST;$('ch-more').textContent=tr('Show all '+shown+' countries','Mostrar los '+shown+' países');
 $('ch-count').textContent=shown+' '+(shown===1?tr('country','país'):tr('countries','países'));$('ch-none').hidden=shown>0;
}
$('ch-more').addEventListener('click',function(){all=true;list();});
tabs.forEach(function(b){b.addEventListener('click',function(){region=b.dataset.region;list();});});
$('ch-q').addEventListener('input',list);$('ch-sort').addEventListener('change',list);$('ch-told').addEventListener('change',list);
document.querySelector('.now-refine').addEventListener('submit',function(ev){ev.preventDefault();});
// An older link of the form history/index.html#haiti searched the list.
var hash=decodeURIComponent(location.hash.slice(1));
if(hash&&!$(hash)){$('ch-q').value=hash;$('records').scrollIntoView();}
list();
if(hash==='compare')$('compare').scrollIntoView();
})();
