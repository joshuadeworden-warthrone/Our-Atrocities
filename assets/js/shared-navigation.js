/* More is an overflow menu, not a duplicate of the visible navigation. */
(function(){
 'use strict';
 function init(){
  document.querySelectorAll('.site-nav,.oa-institution-nav').forEach(function(nav){
   if(nav.dataset.overflowReady)return;nav.dataset.overflowReady='true';
   var menu=nav.querySelector('details'),content=menu&&menu.querySelector('div');if(!content)return;
   // The Historical Web sits beside the other research routes on every page.
   var now=content.querySelector('a[href$="now.html"]');
   if(now&&!nav.querySelector('a[href*="web.html"]')){var web=now.cloneNode(false);web.setAttribute('href',now.getAttribute('href').replace('now.html','web.html'));web.textContent='Historical Web';now.before(web);}
   var primary=Array.from(nav.children).filter(function(el){return el.tagName==='A';});
   var urls=new Set(primary.map(function(a){return a.href;}));
   Array.from(content.querySelectorAll('a')).forEach(function(a){if(urls.has(a.href))a.remove();});
   function sync(){
    content.querySelectorAll('[data-overflow-link]').forEach(function(a){a.remove();});
    primary.slice().reverse().forEach(function(a){
     if(getComputedStyle(a).display==='none'||a.hidden){var copy=a.cloneNode(true);copy.dataset.overflowLink='true';content.prepend(copy);}
    });
   }
   sync();window.addEventListener('resize',sync);if(window.ResizeObserver)new ResizeObserver(sync).observe(nav);
   menu.addEventListener('keydown',function(e){if(e.key==='Escape'){menu.open=false;menu.querySelector('summary').focus();}});
   document.addEventListener('pointerdown',function(e){if(menu.open&&!menu.contains(e.target))menu.open=false;});
  });
 }
 window.OANavigation={init:init};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
