// The Earth of the opening, drawn point by point on a true sphere, from the whole globe down to one city.
// Every place on it is computed from its latitude and longitude. The nested satellite pictures lie exactly where their bounds say.
import * as THREE from '../../vendor/three/three.module.min.js';
const RAD = Math.PI / 180, KM = 6371;
const blank = () => { const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); t.needsUpdate = true; return t; };

const FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D day, water, relief, stars, p0, p1, p2, p3, p4, h0, h1;
uniform vec4 b0, b1, b2, b3, b4, c0, c1; uniform vec4 w; uniform float w4, close, power, age; uniform vec3 base, truth, tint; uniform vec2 hw; uniform vec2 hOpen; uniform float hEdge;
uniform vec3 dir, right, up, fwd, sun; uniform float alt, lng0, lat0, tanY, aspect, light, calm, haze; uniform vec2 shift;
const float PI=3.14159265;
vec4 patchAt(sampler2D t, vec4 b, float dx, float la, vec2 gx, vec2 gy, float soft){ vec2 u=vec2((dx-b.x)/(b.z-b.x),(la-b.y)/(b.w-b.y)); if(u.x<=0.||u.x>=1.||u.y<=0.||u.y>=1.) return vec4(0.); vec2 s=1./vec2(b.z-b.x,b.w-b.y); vec4 c=textureGrad(t,u,gx*s,gy*s); vec2 e=min(u,1.-u); c.a*=smoothstep(0.,soft,e.x)*smoothstep(0.,soft,e.y); return c; }
void main(){
  vec2 q=(vUv*2.-1.-shift)*vec2(aspect,1.)*tanY; vec3 d=normalize(fwd+right*q.x+up*q.y);
  // the sphere has radius 1 and the camera is alt above it; written with alt so that nothing is lost close to the ground
  float b=dot(dir,d)*(1.+alt), c=alt*(2.+alt), disc=b*b-c, px=length(fwidth(q))*.7;
  float near=sqrt(max(0.,1.+c-b*b)); float limb=clamp((1.-near)/max(1e-5,px*(1.+alt))+.5,0.,1.); if(b>0.) limb=0.;
  // stars: far away, faint, and still
  vec3 sd=normalize(d); vec2 su=vec2(atan(sd.z,sd.x)/(2.*PI)+.5,asin(clamp(sd.y,-1.,1.))/PI+.5); vec3 st=textureLod(stars,su,0.).rgb; vec3 col=st*sqrt(st)*1.1*light*(1.-smoothstep(0.,.04,limb));
  // air beyond the edge of the disc
  if(b<0.){ vec3 cp=normalize(dir*(1.+alt)-d*b); float day1=smoothstep(-.25,.45,dot(cp,sun)); float over=max(0.,near-1.); col+=vec3(.20,.46,1.)*day1*(exp(-over*62.)*.62+exp(-over*17.)*.12)*light; }
  if(limb>0.){
    float t=c/(-b+sqrt(max(disc,0.))); vec3 p=dir*(1.+alt)+d*t, n=normalize(p);
    float la=asin(clamp(n.z,-1.,1.)); float cl=cos(lng0),sl=sin(lng0); float dl=atan(-n.x*sl+n.y*cl,n.x*cl+n.y*sl);   // longitude measured from the place, exact beside it
    float lo=mod(dl+lng0+PI,2.*PI); vec2 uv=vec2(lo/(2.*PI),la/PI+.5);
    float foot=t*px*1.2/max(.18,-dot(n,d)); vec2 gx=vec2(foot/max(.05,cos(la)),0.), gy=vec2(0.,foot);
    vec2 ux=gx/(2.*PI), uy=gy/PI; vec3 a=textureGrad(day,uv,ux,uy).rgb;
    float wet=textureGrad(water,uv,ux,uy).r*(1.-smoothstep(0.,.5,w.y));
    float deg=180./PI; vec2 g1=gx*deg,g2=gy*deg; float dx=dl*deg, dy=(la-lat0)*deg; vec4 s;
    s=patchAt(p0,b0,dx,dy,g1,g2,.16); a=mix(a,s.rgb,s.a*w.x); s=patchAt(p1,b1,dx,dy,g1,g2,.16); a=mix(a,s.rgb,s.a*w.y); s=patchAt(p2,b2,dx,dy,g1,g2,.16); a=mix(a,s.rgb,s.a*w.z); s=patchAt(p3,b3,dx,dy,g1,g2,.16); a=mix(a,s.rgb,s.a*w.w); s=patchAt(p4,b4,dx,dy,g1,g2,.16); a=mix(a,s.rgb,s.a*w4);
    // one change of color for the whole view: from the Blue Marble's look high up to the satellite's own close in
    vec3 own=pow(truth*pow(max(pow(a,vec3(1./2.2)),vec3(.004))/base,vec3(1./power)),vec3(2.2)); own=pow(own,vec3(1.28))*1.12; float open=smoothstep(1.2,2.1,a.b/max(a.r,1e-4))*smoothstep(.09,.035,a.g); a=mix(a,mix(own,a*1.5,open),close);
    a=mix(vec3(dot(a,vec3(.3,.59,.11))),a,1.12-calm*.5);
    // height, from the topography picture, only while the ground is far enough away to need it
    vec3 e=normalize(vec3(-n.y,n.x,1e-4)), no=cross(n,e); float far=smoothstep(.02,.4,alt); vec2 tx=vec2(1./2048.,1./1024.); float bx=textureGrad(relief,uv+vec2(tx.x,0.),ux,uy).r-textureGrad(relief,uv-vec2(tx.x,0.),ux,uy).r, by=textureGrad(relief,uv+vec2(0.,tx.y),ux,uy).r-textureGrad(relief,uv-vec2(0.,tx.y),ux,uy).r;
    vec3 m=normalize(n-(e*bx+no*by)*2.2*far*(1.-wet));
    float mu=dot(m,sun), dayside=smoothstep(-.10,.30,mu)*(.35+.75*max(mu,0.)); float v=max(0.,-dot(n,d));
    float level=mix(1.,dayside,smoothstep(.0,1.1,alt)*.9+.1);
    vec3 lit=a*vec3(1.05,1.,.94)*(level*1.75+.012);
    vec3 hv=normalize(sun-d); lit+=wet*smoothstep(.9,2.4,alt)*vec3(1.,.86,.66)*(pow(max(0.,dot(n,hv)),700.)*.34+pow(max(0.,dot(n,hv)),60.)*.03)*smoothstep(-.05,.3,dot(n,sun));
    float air=pow(1.-v,3.2); float dn=smoothstep(-.25,.4,dot(n,sun)); lit=mix(lit,vec3(.24,.48,.95)*(.15+.9*dn)*dn,clamp(air*.85+.045*far,0.,.9)*step(.0001,alt));
    lit=mix(lit,vec3(.62,.66,.70),haze*smoothstep(0.,.03,alt));
    // before the historical picture comes, all of the ground takes its tone, so that no edge of the sheet stands against another color
    float gl=pow(max(0.,dot(lit,vec3(.3,.59,.11))),.8); lit=mix(lit,tint*tint*clamp(.16+gl*1.25,0.,1.15),age);
    // the historical picture lies on the ground at its true position and opens from the place outward
    vec2 flat2=vec2(dx*cos(lat0),dy)*111.32; float rr=length(flat2);
    s=patchAt(h0,c0,dx,dy,g1,g2,.14); float o=s.a*hw.x*smoothstep(hOpen.x,hOpen.x-hEdge,rr); lit=mix(lit,s.rgb*1.05,o);
    s=patchAt(h1,c1,dx,dy,g1,g2,.14); o=s.a*hw.y*smoothstep(hOpen.y,hOpen.y-hEdge,rr); lit=mix(lit,s.rgb*1.05,o);
    col=mix(col,lit*light,limb);
  }
  gl_FragColor=vec4(col,1.);
}`;

export async function earth(renderer, base, place, light) {
  const bin = [], load = async (file, srgb = true) => { const t = await new THREE.TextureLoader().loadAsync(base + file); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; bin.push(t); renderer.initTexture?.(t); return t; };
  const u = {}; for (const k of ['day', 'water', 'relief', 'stars', 'p0', 'p1', 'p2', 'p3', 'p4', 'h0', 'h1']) u[k] = { value: blank() };
  for (const k of ['b0', 'b1', 'b2', 'b3', 'b4', 'c0', 'c1', 'w']) u[k] = { value: new THREE.Vector4() }; for (const k of ['hw', 'hOpen', 'shift']) u[k] = { value: new THREE.Vector2() };
  for (const k of ['dir', 'right', 'up', 'fwd', 'sun', 'base', 'truth', 'tint']) u[k] = { value: new THREE.Vector3() }; for (const k of ['alt', 'tanY', 'aspect', 'light', 'calm', 'haze', 'hEdge', 'w4', 'close', 'power', 'age']) u[k] = { value: k === 'light' || k === 'hEdge' ? 1 : 0 };
  u.base.value.fromArray(place.tone.base); u.truth.value.fromArray(place.tone.true); u.power.value = place.tone.power; u.tint.value.fromArray(place.tint);
  u.lng0 = { value: place.lng * RAD }; u.lat0 = { value: place.lat * RAD };
  const big = !light && renderer.capabilities.maxTextureSize >= 8192;
  const [day, water, relief, stars] = await Promise.all([load(big ? 'assets/img/earth-blue-marble-8k.webp' : light ? 'assets/img/earth-blue-marble.webp' : 'assets/img/earth-blue-marble.jpg'), load('assets/img/earth-water.webp', false), load('assets/img/earth-topology.webp', false), load('assets/img/night-sky-lite.jpg')]);
  Object.assign(u.day, { value: day }); u.water.value = water; u.relief.value = relief; u.stars.value = stars;
  const off = b => new THREE.Vector4(b[0] - place.lng, b[1] - place.lat, b[2] - place.lng, b[3] - place.lat), dir = `assets/originals/places/${place.id}/`;
  // The close pictures come after the globe, in the order the camera needs them.
  const ground = Promise.all([...place.satellite.map(async (s, i) => { u['b' + i].value = off(s.bounds); u['p' + i].value = await load(dir + (light && place.small ? s.file.replace('.webp', '-small.webp') : s.file)); }), ...place.history.map(async (s, i) => { u['c' + i].value = off(s.bounds); u['h' + i].value = await load(dir + s.file); })]);
  const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,1.,1.); }', fragmentShader: FRAG, depthTest: false, depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); mesh.frustumCulled = false; mesh.renderOrder = -10;
  const step = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  return { mesh, u, ground,
    // Each closer picture comes up while the ground it covers fills the view.
    reveal(alt) { const km = alt * KM; place.satellite.forEach((s, i) => { const on = 1 - step(Math.log(s.km * 1.15), Math.log(s.km * 3.2), Math.log(km)); if (i < 4) u.w.value.setComponent(i, on); else u.w4.value = on; }); u.close.value = 1 - step(Math.log(14), Math.log(420), Math.log(km)); },
    dispose() { bin.forEach(t => t.dispose()); mesh.geometry.dispose(); mat.dispose(); } };
}
