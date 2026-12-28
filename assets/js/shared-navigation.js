/* The header on every page: opens and closes the Control Center, and gives Theia her keys ("/" and Ctrl+K or Command+K).
   The menu itself is written into every page by scripts/build_control_center.py and works without this file. What is personal in it
   comes from control-center.js, which is fetched only when someone reaches for the menu. */
(function(){
 'use strict';
 var me=document.currentScript,base=me&&me.src?new URL('../../',me.src).href:document.baseURI,version=me&&me.src?new URL(me.src).search:'',more=null;
 var spanish=false;try{spanish=window.OAPrefs?window.OAPrefs.lang()==='es':JSON.parse(localStorage.getItem('oa-research-language'))==='es';}catch(e){}
 // The emblem's turning Earth is 84 KB, so it waits until the page itself has loaded. Its first frame is already showing.
 // Nobody who asked for less motion downloads it.
 function turn(){
  if(matchMedia('(prefers-reduced-motion:reduce)').matches||document.documentElement.classList.contains('oa-reduce-motion'))return;
  var strip=new Image();strip.fetchPriority='low';strip.src=base+'assets/img/logo-earth.webp';
  (strip.decode?strip.decode():Promise.reject()).then(function(){document.documentElement.classList.add('oa-turning');},function(){});
 }
 function whenQuiet(){window.requestIdleCallback?requestIdleCallback(turn,{timeout:4000}):setTimeout(turn,600);}
 // The Atlas goes on fetching its globe long after the load event, so there it waits for the globe (atlas-ux.js hides the loading note).
 function settledPage(){var l=document.getElementById('oa-atlas-loading');if(!l||l.hidden){whenQuiet();return;}var o=new MutationObserver(function(){if(l.hidden){o.disconnect();whenQuiet();}});o.observe(l,{attributes:true,attributeFilter:['hidden']});}
 if(document.readyState==='complete')settledPage();else addEventListener('load',settledPage);
 function box(){return document.querySelector('.cc');}
 function fetchMore(){
  if(!more)more=new Promise(function(done){
   var s=document.createElement('script');s.src=base+'assets/js/control-center.js'+version;
   s.onload=function(){done(window.OAControl.ready);};s.onerror=function(){more=null;done();};document.head.appendChild(s);
  });
  return more;
 }
 var phone=window.matchMedia('(max-width:650px)'),stilled=[];
 // The sheet begins under the header, and always on the screen.
 function place(cc){cc.style.setProperty('--cc-top',Math.max(0,Math.min(innerHeight/3,Math.round((cc.closest('header')||cc.parentElement).getBoundingClientRect().bottom)))+'px');}
 // On a phone the groups are folded, so the whole menu fits one screen. A tap opens one and closes the others. The group of the page you are on starts open.
 function fold(cc,on){
  var parts=Array.prototype.slice.call(cc.querySelectorAll('.cc-group,.cc-less')),panel=cc.querySelector('.cc-panel');
  panel.classList.toggle('cc-folds',on);
  parts.forEach(function(g){
   var h=g.querySelector('.cc-h'),b=h&&h.querySelector('button');
   if(!on){if(b){if(h.dataset.made)h.remove();else h.textContent=b.firstChild.textContent;}g.classList.remove('cc-shown');return;}
   if(!b){
    var name=h?h.textContent:spanish?'Más':'More',first=document.createElement('b');
    if(!h){h=document.createElement('p');h.className='cc-h';h.dataset.made='true';g.prepend(h);}
    b=document.createElement('button');b.type='button';b.className='cc-fold';first.textContent=name;b.append(first);h.replaceChildren(b);
    b.addEventListener('click',function(){var open=!g.classList.contains('cc-shown');parts.forEach(function(x){show(x,open&&x===g);});if(open)g.querySelector('a:last-of-type').scrollIntoView({block:'nearest'});});
   }
   show(g,!!g.querySelector('a[aria-current]'));
  });
  function show(g,open){g.classList.toggle('cc-shown',open);var b=g.querySelector('.cc-fold');if(b)b.setAttribute('aria-expanded',String(open));}
 }
 // On a phone the menu is a sheet over the page, so the page behind it can be neither scrolled nor reached.
 function sheet(cc,on){
  stilled.forEach(function(e){e.inert=false;});stilled=[];
  document.documentElement.classList.toggle('cc-lock',on);
  if(cc.open)fold(cc,on);
  if(!on)return;
  place(cc);
  for(var at=cc;at&&at!==document.body;at=at.parentElement)Array.prototype.forEach.call(at.parentElement.children,function(e){if(e!==at&&!e.inert&&!/SCRIPT|STYLE/.test(e.tagName)){e.inert=true;stilled.push(e);}});
 }
 function close(back){var cc=box();if(!cc||!cc.open)return;cc.open=false;if(back)cc.querySelector('summary').focus({preventScroll:true});}
 // Opens the Control Center once its personal part is there, or after a moment without it. ask: go straight to Theia's line.
 function open(ask){
  var cc=box();if(!cc||cc.closest('[inert]')||!cc.getClientRects().length)return false;
  var show=function(){if(!cc.open){if(window.OAControl)window.OAControl.show();cc.open=true;}if(ask){var i=cc.querySelector('.cc-ask input');i.focus({preventScroll:true});i.select();}};
  var waited=false,go=function(){if(!waited){waited=true;show();}};
  if(window.OAControl&&window.OAControl.on)go();else{fetchMore().then(go);setTimeout(go,350);}
  return true;
 }
 function init(){
  var cc=box();if(!cc||cc.dataset.ready)return;cc.dataset.ready='true';
  if(spanish){
   var nav=cc.parentElement;nav.classList.add('nav-es');
   document.querySelectorAll('.cc [data-es],.cc-link [data-es],.main-row [data-es]').forEach(function(e){e.textContent=e.dataset.es;});
   nav.querySelectorAll('[data-es-title]').forEach(function(e){e.title=e.dataset.esTitle;});
   cc.querySelectorAll('[data-es-ask]').forEach(function(e){e.href=e.href.replace(/q=.*/,'q='+e.dataset.esAsk);});
   cc.querySelectorAll('[data-es-label]').forEach(function(e){e.setAttribute('aria-label',e.dataset.esLabel);});
   cc.querySelectorAll('[data-es-hint]').forEach(function(e){e.placeholder=e.dataset.esHint;});
   nav.lang='es';
  }
  var lid=cc.querySelector('summary');
  lid.addEventListener('pointerenter',fetchMore,{once:true});lid.addEventListener('focus',fetchMore,{once:true});
  lid.addEventListener('click',function(e){e.preventDefault();if(cc.open)close();else open();});
  cc.addEventListener('toggle',function(){sheet(cc,cc.open&&phone.matches);if(!cc.open&&window.OAControl&&window.OAControl.on)window.OAControl.hide();});
  phone.addEventListener('change',function(){sheet(cc,cc.open&&phone.matches);});
  addEventListener('resize',function(){if(cc.open&&phone.matches)place(cc);});
  cc.addEventListener('keydown',function(e){if(e.key==='Escape'&&cc.open&&!e.defaultPrevented){e.preventDefault();e.stopPropagation();close(true);}});
  document.addEventListener('pointerdown',function(e){if(cc.open&&!cc.contains(e.target))close();});
  // Leaving the panel with Tab closes it, so nothing is left open over the page.
  cc.addEventListener('focusout',function(e){if(cc.open&&!phone.matches&&e.relatedTarget&&!cc.contains(e.relatedTarget))close();});
  // A place on this same page: get out of its way.
  cc.addEventListener('click',function(e){var a=e.target.closest('a[href]');if(a&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&a.href.split('#')[0]===location.href.split('#')[0])close();});
  addEventListener('pageshow',function(e){if(e.persisted)close();});
 }
 document.addEventListener('keydown',function(e){
  if((e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey&&e.key.toLowerCase()==='k'){
   if(document.querySelector('dialog[open]'))return;
   var cc=box();if(cc&&cc.open&&cc.contains(document.activeElement)&&document.activeElement.type==='search'){e.preventDefault();close(true);return;}
   if(open(true))e.preventDefault();return;
  }
  // "/" goes to the page's own Theia bar, as it does on the Atlas (theia.js looks after that one). A page without one opens the Control Center.
  if(e.key!=='/'||e.ctrlKey||e.metaKey||e.altKey||e.defaultPrevented||document.getElementById('theia-q')||document.querySelector('dialog[open]'))return;
  if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.target.isContentEditable)return;
  var bar=Array.prototype.find.call(document.querySelectorAll('.theia-input-wrap input'),function(i){return i.getClientRects().length;});
  if(bar){e.preventDefault();bar.focus();}else if(open(true))e.preventDefault();
 });
 window.OANavigation={init:init,open:open,close:close,base:base,version:version,spanish:spanish};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
