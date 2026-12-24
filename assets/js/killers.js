// Serial Killers (serial-killers.html and its case pages): the lights in the opening picture say whose they are.
(function(){
'use strict';
if(window.OAResearch&&OAResearch.lang()==='es')document.querySelectorAll('[data-es]').forEach(function(el){el.textContent=el.dataset.es;});
var share=document.getElementById('sk-share');
if(share&&window.OACards){share.hidden=false;share.addEventListener('click',function(){
 var d=JSON.parse(document.getElementById('sk-card').textContent);d.url=new URL(d.path,document.baseURI).href;OACards.open(d);
});}
var sky=document.querySelector('.sk-sky');if(!sky)return;
var label=document.getElementById('sk-name'),named=Array.from(sky.querySelectorAll('.is-named')),lit=null,held=false,next=0;
var words=document.querySelector('.sk-hero .now-intro');
function light(dot){
 if(lit)lit.classList.remove('is-lit');
 lit=dot;label.classList.toggle('is-on',!!dot);if(!dot)return;
 dot.classList.add('is-lit');label.textContent=dot.dataset.name;
 var place=document.createElement('span');place.textContent=dot.dataset.place;label.append(place);
 var a=sky.getBoundingClientRect(),b=dot.getBoundingClientRect(),x=b.left+b.width/2-a.left,left=x+label.offsetWidth+30>a.width;
 label.style.top=Math.min(Math.max(b.top+b.height/2-a.top-14,6),a.height-label.offsetHeight-6)+'px';
 label.style.left=(left?x-label.offsetWidth-16:x+16)+'px';label.style.textAlign=left?'right':'left';
}
// Only lights whose name would be readable: inside the picture and not under the words.
function open(dot){
 var a=sky.getBoundingClientRect(),b=dot.getBoundingClientRect(),w=words.getBoundingClientRect(),x=b.left,y=b.top;
 return x>a.left&&x<a.right-10&&y>a.top+10&&y<a.bottom-50&&!(x<w.right+30&&y>w.top-60&&y<w.bottom+20);
}
sky.parentNode.addEventListener('pointermove',function(ev){
 var best=null,far=28;named.forEach(function(d){var r=d.getBoundingClientRect(),n=Math.hypot(r.left+r.width/2-ev.clientX,r.top+r.height/2-ev.clientY);if(n<far&&open(d)){far=n;best=d;}});
 if(best){held=true;if(best!==lit)light(best);}else held=false;
});
sky.parentNode.addEventListener('pointerleave',function(){held=false;});
function turn(){
 if(held||document.hidden)return;
 for(var i=0;i<named.length;i++){next=(next+1)%named.length;if(open(named[next])){light(named[next]);return;}}
 light(null);
}
turn();
if(!matchMedia('(prefers-reduced-motion: reduce)').matches)setInterval(turn,3600);
addEventListener('resize',function(){light(null);});
})();
