/* The pages on agencies (cia.html, dhs.html): their headings and labels in Spanish. The pages are written whole by scripts/build_cia.py and scripts/build_dhs.py. */
(function(){
'use strict';
if(window.OAResearch.lang()==='es')document.querySelectorAll('main [data-es]').forEach(function(el){el.textContent=el.dataset.es;});
})();
