/* Closes the More menu with Escape or a click elsewhere. The menu itself is written into every page
   by scripts/build_pages.py (MORE_LINKS); scripts must not add, remove or reorder its links. */
(function(){
 'use strict';
 function init(){
  document.querySelectorAll('.site-nav,.oa-institution-nav').forEach(function(nav){
   var menu=nav.querySelector('details');if(!menu||menu.dataset.ready)return;menu.dataset.ready='true';
   menu.addEventListener('keydown',function(e){if(e.key==='Escape'){menu.open=false;menu.querySelector('summary').focus();}});
   document.addEventListener('pointerdown',function(e){if(menu.open&&!menu.contains(e.target))menu.open=false;});
  });
 }
 window.OANavigation={init:init};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
