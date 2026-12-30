/* Research Sources: opening a place loads what we cite from it (data/source-index.json). The filters are in now.js. */
(function(){
'use strict';
var R=window.OAResearch,tr=R.tr,esc=R.esc,index;
var TIER={1:['primary',tr('Primary record','Documento primario')],2:['research',tr('Independent research or reporting','Investigación o prensa independiente')],3:['background',tr('Background','Contexto')]};
if(R.lang()==='es')document.getElementById('src-q').placeholder=document.getElementById('src-q').dataset.esPlaceholder;
// The search under the title fills in the one above the list, without loading the page again.
document.querySelector('.src-find').addEventListener('submit',function(ev){
 ev.preventDefault();
 var q=document.getElementById('now-q');document.getElementById('now-clear').click();
 q.value=document.getElementById('src-q').value;q.dispatchEvent(new Event('input'));
 document.getElementById('records').scrollIntoView();q.focus({preventScroll:true});
});
function show(card){
 var box=card.querySelector('.src-cited');if(box.childElementCount)return;
 box.innerHTML='<p role="status">'+esc(tr('Loading…','Cargando…'))+'</p>';
 index=index||fetch('data/source-index.json').then(function(r){if(!r.ok)throw 0;return r.json();});
 index.then(function(all){
  box.innerHTML='<ul>'+all[card.dataset.id].map(function(s){
   var url=R.safeURL(s.u),saved=R.safeURL(s.a);
   return '<li><p class="src-title is-'+TIER[s.r][0]+'"><i title="'+esc(TIER[s.r][1])+'"></i><a href="'+esc(url)+'" target="_blank" rel="noopener">'+esc(s.t)+'</a>'+(saved?' <a class="src-saved" href="'+esc(saved)+'" target="_blank" rel="noopener">'+esc(tr('Saved copy','Copia guardada'))+'</a>':'')+'</p><p class="src-in">'+esc(tr('Used in','Usado en'))+' '+s.in.map(function(e){return '<a href="'+esc(e[1])+'">'+esc(e[0])+'</a>';}).join(', ')+'</p></li>';
  }).join('')+'</ul>';
 }).catch(function(){
  index=null;box.innerHTML='';
  var p=document.createElement('p');p.setAttribute('role','alert');p.textContent=tr('This list did not load. Close it and open it again to retry.','La lista no se cargó. Ciérrela y ábrala de nuevo.');box.append(p);
  box.closest('details').addEventListener('toggle',function(){box.innerHTML='';},{once:true});
 });
}
document.querySelector('.now-grid').addEventListener('toggle',function(ev){if(ev.target.open)show(ev.target.closest('.src-row'));},true);
})();
