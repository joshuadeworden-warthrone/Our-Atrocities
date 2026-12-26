// Belief & Power and its profiles: the language choice, and the list of nine parts that follows the reader down a profile.
(function(){
'use strict';
var R=window.OAResearch,pick=document.getElementById('now-language');
if(R.lang()==='es')document.querySelectorAll('[data-es]').forEach(function(el){el.textContent=el.dataset.es;});
if(pick){pick.value=R.lang();pick.addEventListener('change',function(){if(R.write(R.keys.lang,this.value))location.reload();});}
// The families are tabs. Every family and every group inside one has its own address, so a link opens the right tab.
var tabs=[].slice.call(document.querySelectorAll('.bp-families .bp-tabs a')),panels=[].slice.call(document.querySelectorAll('.bp-family'));
if(tabs.length){
 var whole=document.getElementById('collections');
 var open=function(id){tabs.forEach(function(t,i){var on=panels[i].id===id;t.setAttribute('aria-selected',on);t.tabIndex=on?0:-1;panels[i].hidden=!on;
  if(on)panels[i].style.scrollMarginTop=panels[i].offsetTop-whole.offsetTop+(parseFloat(getComputedStyle(whole).scrollMarginTop)||0)+'px';});};
 var go=function(jump){var at=document.getElementById(decodeURIComponent(location.hash.slice(1))),panel=at&&at.closest('.bp-family');
  if(!panel){if(!jump)open(panels[0].id);return;}
  open(panel.id);at.scrollIntoView();};
 var choose=function(t){history.pushState(null,'',t.href);open(t.hash.slice(1));};
 document.querySelector('.bp-families .bp-tabs').setAttribute('role','tablist');
 tabs.forEach(function(t,i){t.setAttribute('role','tab');t.setAttribute('aria-controls',panels[i].id);panels[i].setAttribute('role','tabpanel');
  t.addEventListener('click',function(e){if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();choose(t);});
  t.addEventListener('keydown',function(e){var n={ArrowRight:i+1,ArrowLeft:i-1,Home:0,End:tabs.length-1}[e.key];if(e.key===' ')n=i;if(n===undefined)return;
   e.preventDefault();n=(n+tabs.length)%tabs.length;tabs[n].focus();choose(tabs[n]);});});
 go(false);addEventListener('popstate',function(){if(location.hash)go(true);else open(panels[0].id);});
}
var here=document.querySelector('.bp-bar [aria-current]');if(here)here.parentNode.scrollLeft=here.offsetLeft-here.parentNode.clientWidth/2+here.offsetWidth/2;
// The line of time: a dot shows its moment under the line. The link in that box, or a second press, goes to the full text.
var line=document.querySelector('.bp-line-box'),card=document.querySelector('.bp-moment');
if(line){
 var rows=document.querySelectorAll('.bp-moments>li'),dots=line.querySelectorAll('a');
 var show=function(dot){if(dot.hasAttribute('aria-current'))return;
  dots.forEach(function(d){d.removeAttribute('aria-current');});dot.setAttribute('aria-current','true');
  var row=rows[dot.dataset.moment];card.className='bp-moment '+row.className;card.innerHTML=row.innerHTML;card.hidden=false;};
 line.addEventListener('focusin',function(e){if(e.target.matches('a:focus-visible'))show(e.target);});
 line.addEventListener('mouseover',function(e){if(e.target.matches('a')&&matchMedia('(hover:hover)').matches)show(e.target);});
 line.addEventListener('click',function(e){if(e.target.matches('a')&&!e.target.hasAttribute('aria-current')){e.preventDefault();show(e.target);}});
 show(dots[0]);
}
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
