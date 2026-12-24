/* Power and Accountability: the chart's reading line, the filters and the comparison, over what scripts/build_power.py wrote.
   Without this script the page still shows everyone who held power.
   Addresses use role, tag, era, party, country, ev, has, sort and q. A comma means either value, except for tag, where it means both. */
(function(){
'use strict';
var R=window.OAResearch,tr=R.tr,$=function(id){return document.getElementById(id);},all=function(s,el){return Array.from((el||document).querySelectorAll(s));};
if(R.lang()==='es'){
 all('[data-es]').forEach(function(el){el.textContent=el.dataset.es;});
 $('pow-q').placeholder=$('pow-q').dataset.esPlaceholder;
 $('pow-read').dataset.hint=$('pow-read').dataset.esHint;$('pow-read').dataset.touch=$('pow-read').dataset.esTouch;
}
$('now-language').value=R.lang();
$('now-language').addEventListener('change',function(){if(R.write(R.keys.lang,this.value))location.reload();});

// The chart: the line under it says what the mark or portrait is.
var read=$('pow-read'),chart=document.querySelector('.pow-scroll');
function say(ev){
 var a=ev.target.closest('a'),li=ev.target.closest('li');if(!a||!li)return;
 read.textContent='';var b=document.createElement('b');b.textContent=li.dataset.name+', '+li.dataset.term;read.append(b,' ',a.dataset.line||'');
}
read.textContent=matchMedia('(hover:none)').matches?read.dataset.touch:read.dataset.hint;
chart.addEventListener('pointerover',say);chart.addEventListener('focusin',say);

var grid=document.querySelector('.now-grid'),cards=Array.from(grid.children),tabs=all('.now-tabs button'),KEYS=all('.now-picks select').map(function(s){return s.name;}).filter(function(k){return k!=='sort';}),roles=[],every=false,FIRST=12;
var plain=function(s){return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();};
var name=function(c){return c.querySelector('h3').textContent;},last=function(c){return name(c).split(' ').pop();},num=function(k){return function(a,b){return b.dataset[k]-a.dataset[k];};};
var byName=function(a,b){return last(a).localeCompare(last(b))||name(a).localeCompare(name(b));};
var SORTS={name:byName,early:function(a,b){return a.dataset.start-b.dataset.start||byName(a,b);},late:function(a,b){return b.dataset.start-a.dataset.start||byName(a,b);},bad:num('bad'),good:num('good'),records:num('records')};
cards.forEach(function(c){c.words=plain(c.dataset.words);c.name=plain(name(c));c.item={name:name(c),find:c.dataset.words,card:c}; /* Theia reads typos and other names here too */ KEYS.forEach(function(k){c[k]=k==='country'||k==='party'?[c.dataset[k]]:c.dataset[k].split(' ');});});

// Addresses from before December 24 2026: filter=justices, and the kinds "figure" and "cabinet", which are now one tab.
var OLD={presidents:'president',figures:'official,voice',justices:'justice',officials:'official',world:'world'},ROLE={figure:'official',cabinet:'official'};
function choose(select,value){
 all('option[data-several]',select).forEach(function(o){o.remove();});
 var parts=value.split(',').filter(function(v){return v&&all('option',select).some(function(o){return o.value===v;});});
 if(parts.length>1){var o=new Option(parts.map(function(v){return all('option',select).find(function(x){return x.value===v;}).textContent;}).join(' + '),parts.join(','));o.dataset.several='';select.append(o);}
 select.value=parts.join(',');
}
function fill(from){
 var asked=(from.get('role')||OLD[from.get('filter')]||'').split(',').map(function(r){return ROLE[r]||r;});
 roles=tabs.map(function(b){return b.dataset.role;}).filter(function(r){return r&&asked.includes(r);});
 every=from.get('all')==='1';
 $('pow-q').value=from.get('q')||'';
 KEYS.forEach(function(k){choose($('pow-'+k),from.get(k)||(k==='has'&&from.get('filter')==='portrait'?'portrait':''));});
 choose($('pow-sort'),from.get('sort')||'');
}
function render(){
 var query=$('pow-q').value.trim(),words=plain(query).split(/\s+/).filter(Boolean),hits=new Set(Theia.rankList(query,cards.map(function(c){return c.item;})).items.map(function(i){return i.card;})),sort=$('pow-sort').value,want={};
 KEYS.forEach(function(k){want[k]=$('pow-'+k).value;$('pow-'+k).closest('label').classList.toggle('is-set',!!want[k]);});
 var fits=cards.filter(function(c){return KEYS.every(function(k){if(!want[k])return true;var has=function(v){return c[k].includes(v);},v=want[k].split(',');return k==='tag'?v.every(has):v.some(has);})&&(words.every(function(w){return c.words.includes(w);})||hits.has(c));});
 var inRole=function(c,r){return r.length?r.includes(c.dataset.role):c.dataset.role!=='voice';};
 tabs.forEach(function(b){
  var r=b.dataset.role;b.setAttribute('aria-pressed',String(r?roles.includes(r):!roles.length));
  b.querySelector('b').textContent=fits.filter(function(c){return inRole(c,r?[r]:[]);}).length;
 });
 // With words to search for, people whose name says it come first.
 var order=sort?cards.slice().sort(SORTS[sort]):words.length?cards.slice().sort(function(a,b){var n=function(c){return words.every(function(w){return c.name.includes(w);})?0:1;};return n(a)-n(b);}):cards;
 if(order.some(function(c,i){return grid.children[i]!==c;}))grid.append.apply(grid,order);
 var found=order.filter(function(c){return fits.includes(c)&&inRole(c,roles);}),shown=found.length;
 cards.forEach(function(c){c.hidden=true;});
 (every?found:found.slice(0,FIRST)).forEach(function(c){c.hidden=false;});
 $('pow-all').hidden=every||shown<=FIRST;$('pow-all').textContent=tr('Show all '+shown+' people','Mostrar las '+shown+' personas');
 $('pow-count').textContent=shown+' '+(shown===1?tr('person','persona'):tr('people','personas'));
 document.querySelector('.now-none').hidden=shown>0;
 var p=new URLSearchParams();if(roles.length)p.set('role',roles.join(','));if(query)p.set('q',query);
 KEYS.forEach(function(k){if(want[k])p.set(k,want[k]);});
 // People who never held office stay on their own tab, so a filter says when it also fits some of them.
 var voices=!roles.length&&p.size?fits.filter(function(c){return c.dataset.role==='voice';}).length:0;
 $('pow-voices').hidden=!voices;$('pow-voices').textContent=tr('Also '+voices+' who spoke up','También '+voices+' que alzaron la voz');
 $('pow-clear').hidden=!p.size;
 if(sort)p.set('sort',sort);
 if(every&&shown>FIRST)p.set('all','1');
 history.replaceState(history.state,'',location.pathname+(p.size?'?'+p:'')+location.hash);
}
function role(r){roles=r?[r]:[];render();}
tabs.forEach(function(b){b.addEventListener('click',function(){role(b.dataset.role);});});
$('pow-voices').addEventListener('click',function(){role('voice');tabs.find(function(b){return b.dataset.role==='voice';}).focus({preventScroll:true});});
document.querySelector('.now-refine').addEventListener('submit',function(ev){ev.preventDefault();render();});
$('pow-q').addEventListener('input',render);
KEYS.concat('sort').forEach(function(k){$('pow-'+k).addEventListener('change',render);});
$('pow-all').addEventListener('click',function(){every=true;render();Array.from(grid.children).filter(function(c){return !c.hidden;})[FIRST].querySelector('h3 a').focus({preventScroll:true});});
$('pow-clear').addEventListener('click',function(){fill(new URLSearchParams());render();$('pow-q').focus();});
$('pow-copy').addEventListener('click',function(){var b=this,was=b.textContent;R.copy(location.href.split('#')[0]).then(function(){b.textContent=tr('Link copied','Enlace copiado');},function(){b.textContent=tr('Copy the address bar instead','Copie la barra de direcciones');}).then(function(){setTimeout(function(){b.textContent=was;},1800);});});

// Up to three people side by side. The choice lasts until the tab is closed.
var KEEP='oa-compare',picked=[];
try{picked=JSON.parse(sessionStorage.getItem(KEEP))||[];}catch(e){}
picked=picked.filter(function(id){return cards.some(function(c){return c.dataset.id===id;});});
function bar(){
 cards.forEach(function(c){var b=c.querySelector('[data-compare]'),on=picked.includes(c.dataset.id);b.setAttribute('aria-pressed',String(on));b.textContent=on?tr('Comparing ✓','Comparando ✓'):tr('Compare','Comparar');});
 $('pow-bar').hidden=!picked.length||!$('pow-compare').hidden;$('pow-open').disabled=picked.length<2;
 $('pow-bar').querySelector('p').textContent=picked.map(function(id){return name(cards.find(function(c){return c.dataset.id===id;}));}).join(', ')+(picked.length<2?tr('. Choose one more to compare.','. Elija otra persona para comparar.'):'');
 try{sessionStorage.setItem(KEEP,JSON.stringify(picked));}catch(e){}
}
function compare(){
 var box=$('pow-compare');box.textContent='';box.style.setProperty('--cols',picked.length);
 picked.forEach(function(id){
  var c=cards.find(function(c){return c.dataset.id===id;}),col=document.createElement('div');col.className='pow-col';
  ['.now-photo','.pow-head','.pow-summary'].forEach(function(s){col.append(c.querySelector(s).cloneNode(true));});
  all('.pow-tags',col).forEach(function(t){t.remove();});
  all('.pow-lines>div',c).forEach(function(d){col.append(d.cloneNode(true));});box.append(col);
 });
 var close=document.createElement('button');close.type='button';close.className='pow-close';close.textContent=tr('Close','Cerrar');close.addEventListener('click',function(){box.hidden=true;bar();$('pow-q').focus({preventScroll:true});});box.prepend(close);
 box.hidden=false;bar();box.scrollIntoView();box.focus({preventScroll:true});
}
grid.addEventListener('click',function(ev){
 var t=ev.target.closest('[data-tag]'),b=ev.target.closest('[data-compare]');
 if(t){fill(new URLSearchParams([['tag',t.dataset.tag]]));render();$('records').scrollIntoView();$('pow-tag').focus({preventScroll:true});}
 if(!b)return;var id=b.closest('.now-card').dataset.id;
 if(picked.includes(id))picked.splice(picked.indexOf(id),1);else{if(picked.length===3)picked.shift();picked.push(id);}
 if(!$('pow-compare').hidden){if(picked.length>1)compare();else $('pow-compare').hidden=true;}bar();
});
$('pow-open').addEventListener('click',compare);
$('pow-drop').addEventListener('click',function(){picked=[];$('pow-compare').hidden=true;bar();$('pow-q').focus({preventScroll:true});});

fill(new URLSearchParams(location.search));
// #presidents, #justices and the like are the tabs, so a link to one opens that list. Leader pages link here this way.
function open(){var id=location.hash.slice(1),b=id&&tabs.find(function(b){return b.id===id||id==='figures'&&b.id==='officials';});if(!b)return false;roles=[b.dataset.role];return true;}
var there=open();render();bar();if(there)$('records').scrollIntoView();
window.addEventListener('hashchange',function(){if(open()){render();$('records').scrollIntoView();}});
})();
