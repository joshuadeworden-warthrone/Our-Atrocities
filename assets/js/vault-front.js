/* The Evidence Vault (index.html) and Start Here (start.html): Spanish labels, the language menu of Start Here, and one more record on request. The pages are filled in by scripts/build_pages.py. */
(function(){
'use strict';
var R=window.OAResearch;
if(R&&R.lang()==='es'){
 document.querySelectorAll('[data-es]').forEach(function(el){el.textContent=el.dataset.es;});
 document.querySelectorAll('main [data-es-label]').forEach(function(el){el.setAttribute('aria-label',el.dataset.esLabel);});
}
var language=document.getElementById('start-language');
if(R&&language){language.value=R.lang();language.addEventListener('change',function(){if(R.write(R.keys.lang,this.value))location.reload();});}
var days=Array.from(document.querySelectorAll('.vault-day')),button=document.getElementById('vault-another');
if(button)button.addEventListener('click',function(){
 var i=days.findIndex(function(d){return !d.hidden;});
 days[i].hidden=true;days[(i+1)%days.length].hidden=false;
});
})();
