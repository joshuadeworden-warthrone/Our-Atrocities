/* Our Mission pages: the contribution form (it has no payment code, and nothing leaves the page) and the Guardian card. Written pages: scripts/build_mission.py. */
(function(){
'use strict';
var R=window.OAResearch,tr=R.tr,$=function(id){return document.getElementById(id);};

if(R.lang&&R.lang()==='es'||document.documentElement.lang==='es')document.querySelectorAll('main [data-es-label],.mis-bar[data-es-label]').forEach(function(e){e.setAttribute('aria-label',e.dataset.esLabel);});

var form=$('give');
if(form){
 var box=$('amount'),slide=$('slide'),picked=function(name){var e=form.querySelector('input[name="'+name+'"]:checked');return e?e.value:'';};
 var words=function(e){var l=e.closest('label');return (l.querySelector('b')||l.querySelector('span')).textContent;};
 var clean=function(s){return s.replace(/\s+/g,' ').trim();};
 // The slider moves one dollar at a time at first, then in wider steps. Any other amount can be typed, or reached with the two buttons.
 var singles=+slide.dataset.singles,step=+slide.dataset.step;
 var dollars=function(at){return at<singles?+at+1:singles+(at-singles+1)*step;};
 var place=function(n){return Math.min(slide.max,Math.max(0,n<=singles?Math.round(n)-1:singles-1+Math.round((n-singles)/step)));};
 var money=function(n){return '$'+n.toLocaleString('en-US',{minimumFractionDigits:n%1?2:0,maximumFractionDigits:2});};
 var amount=function(){
  var t=box.value.replace(/[$\s]/g,'');if(!t)return null;
  // 1,000 and 1,000.50 are thousands; 12,50 is how many languages write 12.50
  if(/^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(t))t=t.replace(/,/g,'');else if(/^\d+,\d{1,2}$/.test(t))t=t.replace(',','.');
  return /^\d+(\.\d{1,2})?$/.test(t)&&Number(t)>=1&&Number(t)<=100000?Number(t):NaN;
 };
 var show=function(){
  var monthly=picked('when')==='monthly',n=amount(),wrong=n!==null&&isNaN(n);
  box.style.width=Math.max(1,box.value.length)+.15+'ch';form.classList.toggle('is-long',box.value.length>5);
  $('amount-error').textContent=wrong?tr('Write an amount between 1 and 100,000, such as 40.','Escriba una cantidad entre 1 y 100 000, como 40.'):'';
  box.setAttribute('aria-invalid',String(wrong));
  if(n){slide.value=place(n);slide.setAttribute('aria-valuetext',money(n));}
  slide.style.setProperty('--at',slide.value/slide.max);
  $('less').disabled=!n||n<=1;
  form.querySelectorAll('.mis-amounts button').forEach(function(b){b.setAttribute('aria-pressed',String(+b.value===n));});
  $('sum-total').textContent=n?money(n)+' '+(monthly?tr('every month, until you stop it','cada mes, hasta que usted lo detenga'):tr('one time','una sola vez')):'–';
  $('sum-for').textContent=words(form.querySelector('input[name=purpose]:checked'));
  var kind=picked('tribute'),name=clean($('tribute-name').value);$('tribute-row').hidden=$('sum-tribute').parentNode.hidden=!kind;
  $('sum-tribute').textContent=!kind?tr('None','Ninguno'):words(form.querySelector('input[name=tribute]:checked'))+' '+(name||'…');
  var open=picked('public')==='yes';$('public-row').hidden=$('sum-name').parentNode.hidden=!open;
  $('sum-name').textContent=open?clean($('public-name').value)||tr('By name','Por su nombre'):tr('Private','Privada');
 };
 var set=function(n){box.value=String(Math.round(n*100)/100);show();};
 slide.addEventListener('input',function(){box.value=String(dollars(+slide.value));});
 form.addEventListener('input',show);form.addEventListener('change',show);form.addEventListener('submit',function(e){e.preventDefault();});
 box.addEventListener('focus',function(){box.select();});
 form.querySelectorAll('.mis-amounts button').forEach(function(b){b.addEventListener('click',function(){set(+b.value);});});
 [['less',-1],['more',1]].forEach(function(b){$(b[0]).addEventListener('click',function(){set(Math.min(100000,Math.max(1,(amount()||0)+b[1])));});});
 document.querySelectorAll('.mis-duty [data-purpose]').forEach(function(l){l.addEventListener('click',function(){form.querySelector('input[name=purpose][value="'+l.dataset.purpose+'"]').checked=true;show();});});
 document.querySelectorAll('[data-amount]').forEach(function(l){l.addEventListener('click',function(){set(+l.dataset.amount);});});
 show();
 // Three amounts stay within reach all the way down the page. They step aside while the form or the foot of the page is on screen.
 var bar=document.querySelector('.mis-bar'),seen={};
 if(window.IntersectionObserver){var io=new IntersectionObserver(function(list){list.forEach(function(x){seen[x.target.className]=x.isIntersecting;});bar.hidden=Object.keys(seen).some(function(k){return seen[k];});});
  document.querySelectorAll('.mis-hero,.mis-family').forEach(function(s){io.observe(s);});}
}

var art=$('card-art');
if(art){
 var c=art.getContext('2d'),crest=new Image(),SERIF='"Source Serif 4",Georgia,serif',W=1600,H=1000;
 var line=function(text,x,y,size,color,weight,most){c.fillStyle=color;do{c.font=(weight||500)+' '+size+'px '+SERIF;size-=2;}while(most&&c.measureText(text).width>most&&size>20);c.fillText(text,x,y);};
 var draw=function(){
  var name=$('card-name').value.replace(/\s+/g,' ').trim(),part=$('card-part').selectedOptions[0],g=c.createLinearGradient(0,0,W,H);
  g.addColorStop(0,'#1c1815');g.addColorStop(.5,'#0c0b0a');g.addColorStop(1,'#15110e');c.fillStyle=g;c.fillRect(0,0,W,H);
  g=c.createRadialGradient(400,470,40,400,470,620);g.addColorStop(0,'#5a160e88');g.addColorStop(1,'#5a160e00');c.fillStyle=g;c.fillRect(0,0,W,H);
  g=c.createLinearGradient(0,0,W,H);['#8a6630','#f0d398','#9b7437','#e4c17e','#7a5826'].forEach(function(k,i){g.addColorStop(i/4,k);});
  c.strokeStyle=g;c.lineWidth=5;c.strokeRect(34,34,W-68,H-68);c.lineWidth=1.5;c.strokeRect(48,48,W-96,H-96);
  if(crest.complete&&crest.naturalWidth)c.drawImage(crest,70,130,720,720);
  c.textBaseline='alphabetic';
  line(tr('Guardian of History','Guardián de la Historia'),820,300,68,'#ecd09a',500,690);
  line(name||tr('Your name','Su nombre'),820,480,96,name?'#f4eee2':'#857b6d',500,690);
  if(part.value)line(part.textContent,820,552,40,'#cfc5b6',400,690);
  c.fillStyle='#8e2a22';c.fillRect(820,610,120,4);
  [['Remember the past.','Recordar el pasado.'],['Defend the truth.','Defender la verdad.'],['Protect the future.','Proteger el futuro.']].forEach(function(m,i){line(tr(m[0],m[1]),820,684+i*54,40,'#e7dfd1',400,690);});
  line('Our Atrocities',820,900,32,'#a99e8e',500);
  art.setAttribute('aria-label',tr('Preview of your Guardian card','Vista previa de su tarjeta de Guardián')+(name?': '+name:''));
 };
 crest.onload=draw;
 // The large emblem is only for the card, so it is fetched when a reader comes near it.
 var fetchCrest=function(){if(!crest.src)crest.src='assets/img/guardians/emblem-1200.webp';};
 if(window.IntersectionObserver){var near=new IntersectionObserver(function(list){if(list.some(function(x){return x.isIntersecting;})){near.disconnect();fetchCrest();}},{rootMargin:'600px'});near.observe(art);}else fetchCrest();
 $('card-form').addEventListener('focusin',fetchCrest);
 $('card-form').addEventListener('input',function(){$('card-done').textContent='';draw();});
 $('card-form').addEventListener('submit',function(e){
  e.preventDefault();draw();
  art.toBlob(function(blob){var l=document.createElement('a');l.href=URL.createObjectURL(blob);l.download='guardian-of-history-card.png';document.body.append(l);l.click();l.remove();setTimeout(function(){URL.revokeObjectURL(l.href);},4000);$('card-done').textContent=tr('Your card is downloaded.','Su tarjeta se ha descargado.');},'image/png');
 });
 draw();if(document.fonts)document.fonts.load('500 60px "Source Serif 4"').then(draw,draw);
}
})();
