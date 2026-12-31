/* The page on an agency (cia.html): its headings and labels in Spanish. The page itself is written whole by scripts/build_cia.py. */
(function(){
'use strict';
if(window.OAResearch.lang()==='es')document.querySelectorAll('main [data-es]').forEach(function(el){el.textContent=el.dataset.es;});
})();
