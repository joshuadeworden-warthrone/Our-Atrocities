/* About Our Mission: the page in Spanish. The page itself is written whole by scripts/build_about.py. */
(function(){
'use strict';
var R=window.OAResearch;
if(R.lang()==='es')document.querySelectorAll('[data-es]').forEach(function(el){el.textContent=el.dataset.es;});
})();
