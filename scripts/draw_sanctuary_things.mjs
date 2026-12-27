// Draws the small pictures of the altar's catalogue from the models themselves, so a picture always shows what will stand on the altar.
// Run after a model changes: python3 -m http.server 8765 (repo root), then node scripts/draw_sanctuary_things.mjs [names]. Writes assets/sanctuary/things/<name>.webp; look at each new picture before committing it.
import {mkdirSync,writeFileSync} from 'node:fs';
import {chromium} from 'playwright';
import {TYPES} from '../assets/js/sanctuary/state.js';
const want=process.argv.slice(2),base=process.env.OA_BASE||'http://127.0.0.1:8765/',out=process.env.OA_OUT||'assets/sanctuary/things/';
// One picture for each type, and one for each symbol and museum piece, which the catalogue lists by themselves.
const list=Object.entries(TYPES).flatMap(([type,t])=>t.of?t.of.map(of=>({name:type+'-'+of,type,of})):[{name:type,type}]).filter(o=>!want.length||want.includes(o.name));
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
});
mkdirSync(out,{recursive:true});
for(const o of list){const p=await page.evaluate(o=>draw(o),o);writeFileSync(out+o.name+'.webp',Buffer.from(p.url.split(',')[1],'base64'));console.log(o.name,p.size.join(' x '),'lowest',p.low);}
await browser.close();
