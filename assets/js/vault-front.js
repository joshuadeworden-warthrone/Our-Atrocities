/* The Evidence Vault's front page: Spanish labels, and one more record on request. The page itself is filled in by scripts/build_pages.py. */
(function(){
'use strict';
var R=window.OAResearch;
if(R&&R.lang()==='es')document.querySelectorAll('[data-es]').forEach(function(el){el.textContent=el.dataset.es;});
var days=Array.from(document.querySelectorAll('.vault-day')),button=document.getElementById('vault-another');
if(button)button.addEventListener('click',function(){
 var i=days.findIndex(function(d){return !d.hidden;});
 days[i].hidden=true;days[(i+1)%days.length].hidden=false;
});
})();
