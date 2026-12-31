// Draws the small pictures of the altar's catalogue from the models themselves, so a picture always shows what will stand on the altar.
// Run after a model changes: python3 -m http.server 8765 (repo root), then node scripts/draw_sanctuary_things.mjs [names]. Writes assets/sanctuary/things/<name>.webp; look at each new picture before committing it.
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {chromium} from 'playwright';
import {TYPES,STUFF} from '../assets/js/sanctuary/state.js';
// With --cut it draws the cut-out pictures for the altar without 3D instead: every material, lit and unlit, from the front and a little above, with nothing behind, all to one scale.
// They go to assets/sanctuary/cut/, and cut.json there says how large each is and where its foot stands. With names, it draws those types again and leaves the others as they are.
const CUT=process.argv.includes('--cut'),want=process.argv.slice(2).filter(a=>a!=='--cut'),base=process.env.OA_BASE||'http://127.0.0.1:8765/',out=process.env.OA_OUT||'assets/sanctuary/things/';
// One picture for each type, one for each symbol and museum piece, which the catalogue lists by themselves, and one for each material of the Apothecary (stuff-<id>).
const list=Object.entries(TYPES).flatMap(([type,t])=>t.of?t.of.map(of=>({name:type+'-'+of,type,of})):[{name:type,type}]).concat(Object.entries(STUFF).map(([id,[type,look]])=>({name:'stuff-'+id,type,...look}))).filter(o=>!want.length||want.includes(o.name));
const browser=await chromium.launch({args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']}),page=await browser.newPage();
page.on('pageerror',e=>{console.error('PAGE',e.message);process.exitCode=1;});page.on('console',m=>!/ReadPixels/.test(m.text())&&['error','warning'].includes(m.type())&&console.error(m.type(),m.text().slice(0,900)));
await page.route('**/draw.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><script type="importmap">{"imports":{"three":"./assets/vendor/three/three.module.min.js"}}</script><canvas width="360" height="360"></canvas>'}));
await page.goto(base+'draw.html');
await page.evaluate(async()=>{
  const T=await import('three'),{build,cloth}=await import('./assets/js/sanctuary/things.js'),{TYPES}=await import('./assets/js/sanctuary/state.js');await import('./assets/js/sanctuary/pieces.js');
  const canvas=document.querySelector('canvas'),gl=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});gl.toneMapping=T.ACESFilmicToneMapping;gl.toneMappingExposure=1.15;gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFShadowMap;gl.setPixelRatio(1);
  const s=new T.Scene(),env=new T.Scene(),glow=(c,i,x,y,z,w,h)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);env.add(m);};
  env.add(new T.Mesh(new T.SphereGeometry(12,24,12),new T.MeshBasicMaterial({color:0x4a3c32,side:T.BackSide})));glow(0xffc890,7,-5,3,3,2,3);glow(0xffe2bd,4,5,3,1,2,3);glow(0xbfd0ea,2,0,7,0,6,5);glow(0xffd9a8,1.6,0,2,7,3,2);glow(0x4a3524,1,0,-6,0,9,9);
  s.environment=new T.PMREMGenerator(gl).fromScene(env,.03).texture;s.background=new T.Color(0x17120f);s.environmentIntensity=.8;
  const key=new T.SpotLight(0xffe0ba,16,9,.5,.8,2);key.position.set(-1,1.9,1.35);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.0004;key.shadow.normalBias=.004;key.shadow.radius=5;s.add(key,key.target,new T.HemisphereLight(0xdfe4f0,0x4a3524,.5));
  const floor=new T.Mesh(new T.CircleGeometry(4,64).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:0x3d2d23,roughness:.85}));floor.receiveShadow=true;s.add(floor);s.fog=new T.Fog(0x17120f,1.2,4.2);
  const lamp=new T.PointLight(0xffa862,0,3,2);s.add(lamp);
  window.draw=async({type,of,...more})=>{
    const t=TYPES[type],o={id:'x',type,x:0,z:0,turn:0,on:!['mirror','cloth'].includes(type),...(of?{of}:{}),...(t.colors?{color:Array.isArray(t.colors)?t.colors[0]:Object.keys(t.colors)[0]}:{}),...(t.text?{text:''}:{}),...(t.holds?{holds:type==='plate'?'fruit':t.holds[0]}:{}),...more};
    const g=build(o),u=g.userData;s.add(g);u.set?.(o.on,true);for(let i=0;i<8;i++)u.step?.(.2);
    g.updateMatrixWorld(true);const b=new T.Box3();g.traverseVisible(m=>{if(m.isMesh&&!m.material.isShaderMaterial&&!m.material.isMeshBasicMaterial)b.expandByObject(m);});const c=b.getCenter(new T.Vector3()),z=b.getSize(new T.Vector3());if(u.glow)z.y=Math.max(z.y,u.glow+.03),c.y=z.y/2;
    const cam=new T.PerspectiveCamera(24,1,.05,20),flat=z.y<.35*Math.max(z.x,z.z),up=flat?.95:.36,side=.32,r=Math.max(z.y*1.02,Math.hypot(z.x,z.z)*(flat?.94:.86),.06)/2/Math.tan(12*Math.PI/180)*1.24;cam.position.set(c.x+Math.sin(side)*Math.cos(up)*r,c.y+Math.sin(up)*r,c.z+Math.cos(side)*Math.cos(up)*r);cam.lookAt(c);
    lamp.intensity=u.glow&&o.on?.22*(u.power||1):0;lamp.position.set(0,(u.glow||0)+.05,.03);gl.render(s,cam);await new Promise(r=>setTimeout(r,30));gl.render(s,cam);
    const url=canvas.toDataURL('image/webp',.82);s.remove(g);return {url,size:z.toArray().map(n=>+n.toFixed(3)),low:+b.min.y.toFixed(4)};
  };
  // A cut-out: drawn once on black and once on white, and the difference is how much of it lets through, so glass and flames keep their soft edges.
  window.cut=async(o,up,px,side)=>{
    const g=build({id:'x',x:0,z:0,turn:0,...o}),u=g.userData,shown=[floor.visible,s.background,s.fog];s.add(g);u.set?.(o.on,true);for(let i=0;i<8;i++)u.step?.(.2);floor.visible=false;s.fog=null;gl.setSize(side,side,false);
    const half=side/px/2,cam=new T.OrthographicCamera(-half,half,half,-half,.05,20),mid=.17;cam.position.set(0,mid+Math.sin(up)*4,Math.cos(up)*4);cam.lookAt(0,mid,0);
    lamp.intensity=u.glow&&o.on?.22*(u.power||1):0;lamp.position.set(0,(u.glow||0)+.05,.03);
    const flat=document.createElement('canvas'),c=flat.getContext('2d',{willReadFrequently:true});flat.width=flat.height=side;
    const shot=async v=>{s.background=new T.Color(v);gl.render(s,cam);await new Promise(r=>setTimeout(r,20));gl.render(s,cam);c.drawImage(canvas,0,0);return c.getImageData(0,0,side,side);};
    const B=await shot(0x000000),W=await shot(0xffffff),d=B.data,w=W.data;let x0=side,y0=side,x1=-1,y1=-1;
    for(let i=0;i<d.length;i+=4){const a=Math.max(0,Math.min(1,1-((w[i]-d[i])+(w[i+1]-d[i+1])+(w[i+2]-d[i+2]))/765));if(a<.02){d[i+3]=0;continue;}for(let k=0;k<3;k++)d[i+k]=Math.min(255,d[i+k]/a);d[i+3]=a*255;const x=i/4%side,y=i/4/side|0;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
    const edge=x0<=0||y0<=0||x1>=side-1||y1>=side-1,out=document.createElement('canvas');out.width=x1-x0+1;out.height=y1-y0+1;out.getContext('2d').putImageData(B,-x0,-y0);
    s.remove(g);[floor.visible,s.background,s.fog]=shown;gl.setSize(360,360,false);
    return {url:out.toDataURL('image/webp',.8),at:[out.width,out.height,Math.round(side/2-x0),Math.round(side/2+mid*Math.cos(up)*px-y0)],edge};  // The foot of the thing, in the middle of where it stands, from the left and top
  };
});
if(CUT){const {cuts,UP,PX}=await import('../assets/js/sanctuary/sketch.js'),dir=process.env.OA_OUT||'assets/sanctuary/cut/',book={};mkdirSync(dir,{recursive:true});
  for(const {key,o} of cuts()){if(want.length&&!want.includes(o.type))continue;const p=await page.evaluate(([o,up,px])=>cut(o,up,px,o.type==='incense'?960:480),[o,UP,PX]);if(p.edge)console.error('Does not fit:',key);book[key]=p.at;writeFileSync(dir+key+'.webp',Buffer.from(p.url.split(',')[1],'base64'));}
  writeFileSync(dir+'cut.json',JSON.stringify(want.length?{...JSON.parse(readFileSync(dir+'cut.json','utf8')),...book}:book));console.log(Object.keys(book).length,'cut-outs');await browser.close();process.exit();}
mkdirSync(out,{recursive:true});
for(const o of list){const p=await page.evaluate(o=>draw(o),o);writeFileSync(out+o.name+'.webp',Buffer.from(p.url.split(',')[1],'base64'));console.log(o.name,p.size.join(' x '),'lowest',p.low);}
await browser.close();
