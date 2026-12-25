// Belief & Power and its profiles: the language choice, and the list of nine parts that follows the reader down a profile.
(function(){
'use strict';
var R=window.OAResearch,pick=document.getElementById('now-language');
if(R.lang()==='es')document.querySelectorAll('[data-es]').forEach(function(el){el.textContent=el.dataset.es;});
if(pick){pick.value=R.lang();pick.addEventListener('change',function(){if(R.write(R.keys.lang,this.value))location.reload();});}
var index=document.querySelector('.bp-index');if(!index)return;
var box=index.querySelector('details'),narrow=matchMedia('(max-width:960px)');
function fold(){box.open=!narrow.matches;}
fold();narrow.addEventListener('change',fold);
index.addEventListener('click',function(e){if(e.target.closest('a')&&narrow.matches)box.open=false;});
var links={};index.querySelectorAll('a').forEach(function(a){links[a.hash.slice(1)]=a;});
var watch=new IntersectionObserver(function(seen){seen.forEach(function(s){if(!s.isIntersecting)return;
 Object.keys(links).forEach(function(k){if(k===s.target.id)links[k].setAttribute('aria-current','true');else links[k].removeAttribute('aria-current');});});},{rootMargin:'-20% 0px -70% 0px'});
Object.keys(links).forEach(function(k){watch.observe(document.getElementById(k));});
})();
