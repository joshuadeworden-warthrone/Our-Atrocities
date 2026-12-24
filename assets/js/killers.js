// Stolen Lives (serial-killers.html and its case pages): the candles say whose they are, a name opens a life, and one case at a time shows its numbers.
(function(){
'use strict';
if(window.OAResearch&&OAResearch.lang()==='es')document.querySelectorAll('[data-es]').forEach(function(el){el.textContent=el.dataset.es;});
var share=document.getElementById('sk-share');
if(share&&window.OACards){share.hidden=false;share.addEventListener('click',function(){
 var d=JSON.parse(document.getElementById('sk-card').textContent);d.url=new URL(d.path,document.baseURI).href;OACards.open(d);
});}
var tr=window.OAResearch?OAResearch.tr:function(en){return en;},$=function(id){return document.getElementById(id);};
var hero=document.querySelector('.sk-hero');if(!hero)return;

// The opening. Every few seconds one candle brightens and its name appears. Pointing at a candle does the same.
var sky=hero.querySelector('.sk-lights'),label=$('sk-name'),named=Array.from(sky.querySelectorAll('.is-named')),lit=null,held=false,near=[];
function flame(d){var r=d.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height*.3,r:Math.max(16,r.width*.3)};}
function light(d){
 if(lit)lit.classList.remove('is-lit');lit=d;label.classList.toggle('is-on',!!d);if(!d)return;
 d.classList.add('is-lit');label.textContent='';
 var a=document.createElement('a'),place=document.createElement('span');a.href='serial-killers/'+d.dataset.case+'.html';a.textContent=d.dataset.name;place.textContent=d.dataset.place;label.append(a,place);
}
function find(ev){
 var best=null,far=1;named.forEach(function(d){var f=flame(d),n=Math.hypot(f.x-ev.clientX,f.y-ev.clientY)/f.r;if(n<far){far=n;best=d;}});return best;
}
hero.addEventListener('pointermove',function(ev){if(ev.pointerType==='touch')return;var d=find(ev);if(d){held=true;if(d!==lit)light(d);}else if(!label.contains(ev.target))held=false;});
hero.addEventListener('pointerleave',function(){held=false;});
hero.addEventListener('click',function(ev){if(ev.target.closest('a,button'))return;var d=find(ev);if(d){light(d);held=true;}});
// The candles in front are the last in the list. The first few turns use only those, since their light is easiest to see.
function turn(){
 if(held||document.hidden||label.contains(document.activeElement))return;
 if(!near.length)near=named.slice(-34).filter(function(d){var f=flame(d);return f.x>20&&f.x<innerWidth-20;}).sort(function(){return Math.random()-.5;});
 light(near.pop()||null);
}
turn();
if(!matchMedia('(prefers-reduced-motion: reduce)').matches)setInterval(turn,4200);

// The wall: a bright name opens that person's story here. The story is read from the case page, so it is written only once.
var wall=$('sk-wall'),box=$('sk-life'),lives=Array.from(wall.querySelectorAll('.has-life')),pages={},asked=0,order=[];
function mark(a){wall.querySelectorAll('[aria-current]').forEach(function(x){x.removeAttribute('aria-current');});a.setAttribute('aria-current','true');}
function tell(a,show){
 var url=a.getAttribute('href'),turnNo=++asked;
 pages[url]=pages[url]||fetch(url).then(function(r){if(!r.ok)throw r.status;return r.text();}).then(function(t){return new DOMParser().parseFromString(t,'text/html');});
 box.classList.add('is-off');
 Promise.all([pages[url],new Promise(function(done){setTimeout(done,300);})]).then(function(got){
  if(turnNo!==asked)return;
  var li=Array.from(got[0].querySelectorAll('.sk-told li')).find(function(x){return x.querySelector('h3').firstChild.textContent===a.textContent;});if(!li)throw 0;
  var link=document.createElement('a');link.href=url;link.textContent=got[0].querySelector('h1').textContent;
  box.replaceChildren.apply(box,Array.from(document.importNode(li,true).childNodes).concat(link));mark(a);box.classList.remove('is-off');
  var r=box.parentNode.getBoundingClientRect();if(show&&(r.top<70||r.top>innerHeight-160))box.parentNode.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
 }).catch(function(){if(turnNo===asked)location.href=url;});
}
var first=lives.find(function(a){return a.textContent===box.querySelector('h3').textContent;});if(first)mark(first);
wall.addEventListener('click',function(ev){var a=ev.target.closest('.has-life');if(!a||ev.ctrlKey||ev.metaKey||ev.shiftKey)return;ev.preventDefault();tell(a,true);});
$('sk-another').hidden=false;
$('sk-another').addEventListener('click',function(){if(!order.length)order=lives.filter(function(a){return !a.hasAttribute('aria-current');}).sort(function(){return Math.random()-.5;});tell(order.pop());});
if(matchMedia('(max-width:650px)').matches){var stone=wall.parentNode;stone.classList.add('is-short');$('sk-every').hidden=false;$('sk-every').addEventListener('click',function(){stone.classList.remove('is-short');this.hidden=true;wall.querySelector('a').focus({preventScroll:true});});}

// One case at a time for the four numbers.
var pick=$('sk-which'),rows=Array.from(document.querySelectorAll('.sk-rows>li'));
function choose(){rows.forEach(function(li){li.hidden=li.id!=='count-'+pick.value;});}
$('sk-pick').hidden=false;document.querySelector('.sk-compare').classList.add('is-picking');choose();
pick.addEventListener('change',choose);
$('sk-pick').addEventListener('click',function(ev){var b=ev.target.closest('[data-step]');if(!b)return;pick.selectedIndex=(pick.selectedIndex+ +b.dataset.step+pick.length)%pick.length;choose();});
})();
