/* About Our Mission: the language menu. The page itself is written whole by scripts/build_about.py. */
(function(){
'use strict';
var R=window.OAResearch,menu=document.getElementById('now-language');
if(R.lang()==='es')document.querySelectorAll('[data-es]').forEach(function(el){el.textContent=el.dataset.es;});
menu.value=R.lang();
menu.addEventListener('change',function(){if(R.write(R.keys.lang,this.value))location.reload();});
})();
