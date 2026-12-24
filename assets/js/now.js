/* The Now page, Acts of Humanity and Research Sources: filters over the cards that build_now.py, build_progress.py and build_sources.py wrote.
   Without this script the pages still show every card. The page says what to filter by: its tabs (data-key) and its menus. */
(function(){
'use strict';
var url=new URLSearchParams(location.search);
// This address used to be a view of the whole library. A link that asks for something only the Evidence Vault can show goes there.
var home=document.body.dataset.category||'now',other=['collection','country','period','source','saved','page','layout'].some(function(k){return url.has(k);});
if(url.has('category')&&url.get('category')!==home||other){
 if(!url.has('category'))url.set('category',home);
 if(!url.get('category'))url.delete('category');
 location.replace('index.html'+(url.size?'?'+url:''));return;
}
var R=window.OAResearch,tr=R.tr,$=function(id){return document.getElementById(id);};
if(R.lang()==='es'){
 document.querySelectorAll('[data-es]').forEach(function(el){el.textContent=el.dataset.es;});
 $('now-q').placeholder=$('now-q').dataset.esPlaceholder;
}
$('now-language').value=R.lang();
$('now-language').addEventListener('change',function(){if(R.write(R.keys.lang,this.value))location.reload();});

var today=new Date(),iso=[today.getFullYear(),('0'+(today.getMonth()+1)).slice(-2),('0'+today.getDate()).slice(-2)].join('-');
document.querySelectorAll('.now-next li').forEach(function(li){li.hidden=li.dataset.until<iso;});
if(document.querySelector('.now-next'))document.querySelector('.now-next').hidden=!document.querySelector('.now-next li:not([hidden])');

var grid=document.querySelector('.now-grid'),cards=Array.from(grid.children),tabs=Array.from(document.querySelectorAll('.now-tabs button')),key=document.querySelector('.now-tabs').dataset.key,picks=Array.from(document.querySelectorAll('.now-picks select')).map(function(s){return s.name;}).filter(function(k){return k!=='sort';}),status='',all=false,FIRST=+grid.dataset.first||9;
// What the cards are called: records, unless the page says otherwise.
var one=tr(grid.dataset.one||'record',grid.dataset.oneEs||'registro'),many=tr(grid.dataset.many||'records',grid.dataset.manyEs||'registros');
var plain=function(s){return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();};
cards.forEach(function(c){c.words=plain(c.dataset.words);});
// Theia reads the search here as it does in every other list, so typos and other names work. Part of a word still counts too.
var items=cards.map(function(c){return {name:c.querySelector('h3').textContent,find:c.dataset.words,card:c};});
var markSaved=function(){cards.forEach(function(c){if(!R.saved('record',c.dataset.id))return;var b=c.querySelector('[data-oa-save]');b.setAttribute('aria-pressed','true');b.textContent=tr('Saved ✓','Guardado ✓');});};
markSaved();

// A card can belong to more than one tab, and to more than one choice in a menu marked data-list.
function holds(c,k,v){return k===key||$('now-'+k).hasAttribute('data-list')?c.dataset[k].split(' ').includes(v):c.dataset[k]===v;}
function fill(from){
 status=tabs.some(function(b){return b.dataset.status===from.get(key);})?from.get(key):'';
 all=from.get('all')==='1';
 $('now-q').value=from.get('q')||'';
 picks.concat('sort').forEach(function(k){var s=$('now-'+k);s.value=from.get(k)||'';if(s.selectedIndex<0)s.value='';});
}
function render(){
 var query=$('now-q').value.trim(),words=plain(query).split(/\s+/).filter(Boolean),hits=query?new Set(Theia.rankList(query,items).items.map(function(i){return i.card;})):null,want={},sort=$('now-sort').value;
 want[key]=status;
 picks.forEach(function(k){want[k]=$('now-'+k).value;$('now-'+k).closest('label').classList.toggle('is-set',!!want[k]);});
 var fits=function(c,skip){return Object.keys(want).every(function(k){return k===skip||!want[k]||holds(c,k,want[k]);})&&(!hits||hits.has(c)||words.every(function(w){return c.words.includes(w);}));};

 tabs.forEach(function(b){
  b.setAttribute('aria-pressed',String(b.dataset.status===status));
  b.querySelector('b').textContent=cards.filter(function(c){return fits(c,key)&&(!b.dataset.status||holds(c,key,b.dataset.status));}).length;
 });
 document.querySelectorAll('[data-about]').forEach(function(d){d.hidden=d.dataset.about!==status;});
 var order=sort==='title'?cards.slice().sort(function(a,b){return a.querySelector('h3').textContent.localeCompare(b.querySelector('h3').textContent);}):sort==='oldest'||sort==='latest'?cards.slice().reverse():cards;
 if(order.some(function(c,i){return grid.children[i]!==c;}))grid.append.apply(grid,order);
 var found=order.filter(function(c){return fits(c);}),shown=found.length;
 cards.forEach(function(c){c.hidden=true;});
 (all?found:found.slice(0,FIRST)).forEach(function(c){c.hidden=false;});
 $('now-all').hidden=all||shown<=FIRST;$('now-all').textContent=tr('Show all ','Mostrar los ')+shown+' '+many;
 $('now-count').textContent=shown+' '+(shown===1?one:many);
 document.querySelector('.now-none').hidden=shown>0;
 $('now-vault').href='index.html'+(query?'?q='+encodeURIComponent(query):'');
 var p=new URLSearchParams();if(query)p.set('q',query);
 Object.keys(want).forEach(function(k){if(want[k])p.set(k,want[k]);});
 $('now-clear').hidden=!p.size;
 if(sort)p.set('sort',sort);
 if(all&&shown>FIRST)p.set('all','1');
 history.replaceState(history.state,'',location.pathname+(p.size?'?'+p:'')+location.hash);
}
function choose(value){status=value;render();}
tabs.forEach(function(b){b.addEventListener('click',function(){choose(b.dataset.status);});});
document.querySelectorAll('.now-tally a,.act-shelf,.act-lanes h3 a').forEach(function(a){a.addEventListener('click',function(ev){ev.preventDefault();fill(new URLSearchParams([[key,a.dataset.status]]));render();$('records').scrollIntoView();tabs.find(function(b){return b.dataset.status===status;}).focus({preventScroll:true});});});
document.querySelector('.now-refine').addEventListener('submit',function(ev){ev.preventDefault();render();});
$('now-q').addEventListener('input',render);
picks.concat('sort').forEach(function(k){$('now-'+k).addEventListener('change',render);});
$('now-all').addEventListener('click',function(){all=true;render();Array.from(grid.children).filter(function(c){return !c.hidden;})[FIRST].querySelector('h3 a').focus({preventScroll:true});});
$('now-clear').addEventListener('click',function(){fill(new URLSearchParams());render();$('now-q').focus();});
$('now-copy').addEventListener('click',function(){var b=this,was=b.textContent;R.copy(location.href.split('#')[0]).then(function(){b.textContent=tr('Link copied','Enlace copiado');},function(){b.textContent=tr('Copy the address bar instead','Copie la barra de direcciones');}).then(function(){setTimeout(function(){b.textContent=was;},1800);});});

// A record remembers this view, so its "Back to results" link (record.js) returns to the same filters and card.
var RETURN='oa-vault-return',here=function(){return location.href.split('#')[0];};
document.addEventListener('click',function(ev){
 var a=ev.target.closest('a[href^="events/"]');if(!a)return;
 try{sessionStorage.setItem(RETURN,JSON.stringify({url:here(),record:a.getAttribute('href'),y:scrollY}));}catch(e){}
});
fill(url);render();
try{
 var back=JSON.parse(sessionStorage.getItem(RETURN));
 if(back&&back.back&&back.url===here()){back.back=false;sessionStorage.setItem(RETURN,JSON.stringify(back));scrollTo({top:back.y,behavior:'instant'});}
}catch(e){}
})();
