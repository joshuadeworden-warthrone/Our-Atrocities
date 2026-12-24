/* Closes the More menu with Escape or a click elsewhere, and lets "/" go to Theia. The menu itself is written into every page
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
 // "/" goes to Theia on every page, as it does on the Atlas (theia.js looks after that one).
 document.addEventListener('keydown',function(e){
  if(e.key!=='/'||e.ctrlKey||e.metaKey||e.altKey||e.defaultPrevented||document.getElementById('theia-q')||document.querySelector('dialog[open]'))return;
  if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.target.isContentEditable)return;
  var bar=Array.prototype.find.call(document.querySelectorAll('.theia-input-wrap input'),function(i){return i.getClientRects().length;});
  if(bar){e.preventDefault();bar.focus();}
 });
 window.OANavigation={init:init};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
