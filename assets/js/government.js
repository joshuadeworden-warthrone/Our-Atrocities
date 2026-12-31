/* Who Runs the U.S. Government: the page in Spanish, and a source opened by its number. The page itself is written whole by scripts/build_government.py. */
(function(){
'use strict';
if(window.OAResearch.lang()==='es'){
 document.querySelectorAll('main [data-es],h1[data-es]').forEach(function(el){el.textContent=el.dataset.es;});
 document.querySelectorAll('main [data-es-label]').forEach(function(el){if(el.dataset.label)el.dataset.label=el.dataset.esLabel;else el.setAttribute('aria-label',el.dataset.esLabel);});
}
// The list of sources is folded away. A number leads into it, so it opens first.
function open(){
 var at=/^#source-\d+$/.test(location.hash)&&document.querySelector(location.hash);
 if(at){at.closest('details').open=true;at.scrollIntoView({block:'center'});}
}
document.addEventListener('click',function(e){var a=e.target.closest('.gov-ref a');if(a&&a.hash===location.hash)open();});
addEventListener('hashchange',open);open();
})();
