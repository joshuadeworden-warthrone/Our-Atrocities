// What a real lens does to the picture: a shallow focus, a glow around bright light, film contrast, a little grain.
import * as THREE from '../../vendor/three/three.module.min.js';
const VS = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
export function lens(renderer, light) {
  const hdr = o => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, ...o });
  const full = hdr({ depthBuffer: true, samples: light ? 2 : 4 }); full.depthTexture = new THREE.DepthTexture(4, 4); full.depthTexture.type = THREE.UnsignedIntType;
  const first = hdr(), sharp = hdr(), chain = Array.from({ length: 5 }, () => [hdr(), hdr()]), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), scene = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad);
  const mat = (u, f) => new THREE.ShaderMaterial({ uniforms: Object.fromEntries(Object.entries(u).map(([k, x]) => [k, { value: x }])), vertexShader: VS, fragmentShader: 'varying vec2 v;\n' + f, depthTest: false, depthWrite: false, toneMapped: false });
  const focus = mat({ t: null, z: null, near: .1, far: 60, at: 5, wide: 0, asp: 1, most: .02 }, `uniform sampler2D t,z; uniform float near,far,at,wide,asp,most;
    float dist(vec2 p){ float d=texture2D(z,p).x; return d>=1.?far:near*far/(far-d*(far-near)); }
    float coc(float d){ return clamp(wide*(d-at)/max(d,.01),-most,most); }
    void main(){ if(wide<=0.){ gl_FragColor=vec4(texture2D(t,v).rgb,0.); return; }
      float d0=dist(v), c0=abs(coc(d0)); vec3 sum=texture2D(t,v).rgb; float tot=1.; float a0=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831;
      for(float i=1.;i<=${light ? '22.' : '44.'};i++){ float r=sqrt(i/${light ? '22.' : '44.'})*most, a=a0+i*2.39996; vec2 p=v+vec2(cos(a)/asp,sin(a))*r; float d=dist(p), c=abs(coc(d)); if(d>d0) c=min(c,c0*1.6); float w=smoothstep(r-most*.16,r+most*.05,c); vec3 s=min(textureLod(t,p,0.).rgb,vec3(14.)); sum+=s*w; tot+=w; }
      gl_FragColor=vec4(sum/tot,smoothstep(.05,.3,c0/most)); }`);
  // Out of focus: the speckle of the few samples is evened out. In focus: bright metal against black gets clean edges.
  const clean = mat({ t: null, px: new THREE.Vector2() }, `uniform sampler2D t; uniform vec2 px; vec3 lo(vec3 c){ return c/(1.+max(c.r,max(c.g,c.b))); } vec3 hi(vec3 c){ return c/max(.02,1.-max(c.r,max(c.g,c.b))); } vec3 g(vec2 o){ return lo(texture2D(t,v+o*px).rgb); } float l(vec3 c){ return dot(c,vec3(.3,.59,.11)); }
    void main(){ vec4 m=texture2D(t,v); vec3 mc=lo(m.rgb), nw=g(vec2(-1.,1.)), ne=g(vec2(1.,1.)), sw=g(vec2(-1.,-1.)), se=g(vec2(1.,-1.)); float a=l(nw),b=l(ne),c=l(sw),d=l(se),e=l(mc), lo1=min(e,min(min(a,b),min(c,d))), hi1=max(e,max(max(a,b),max(c,d))); vec3 o=mc;
      if(hi1-lo1>max(.03,hi1*.12)){ vec2 dir=vec2((a+b)-(c+d),(a+c)-(b+d)); float k=1./(min(abs(dir.x),abs(dir.y))+max((a+b+c+d)*.03125,.0078)); dir=clamp(dir*k,-8.,8.); vec3 x=.5*(g(dir*(1./3.-.5))+g(dir*(2./3.-.5))), y=x*.5+.25*(g(dir*-.5)+g(dir*.5)); float ly=l(y); o=(ly<lo1||ly>hi1)?x:y; }
      if(m.a>0.){ vec3 s=mc*4.+(g(vec2(1.,0.))+g(vec2(-1.,0.))+g(vec2(0.,1.))+g(vec2(0.,-1.)))*2.+nw+ne+sw+se+(g(vec2(2.,0.))+g(vec2(-2.,0.))+g(vec2(0.,2.))+g(vec2(0.,-2.))); o=mix(o,s/20.,m.a); }
      gl_FragColor=vec4(hi(o),1.); }`);
  const down = mat({ t: null, px: new THREE.Vector2(), first: 0 }, `uniform sampler2D t; uniform vec2 px; uniform float first; vec3 g(vec2 o){ vec3 c=texture2D(t,v+o*px).rgb; if(first>.5){ c=min(c,vec3(12.)); float l=max(c.r,max(c.g,c.b)); c*=smoothstep(1.3,4.,l); } return c; } void main(){ vec3 c=g(vec2(0.))*.25; c+=(g(vec2(1.,1.))+g(vec2(-1.,1.))+g(vec2(1.,-1.))+g(vec2(-1.,-1.)))*.125; c+=(g(vec2(2.,0.))+g(vec2(-2.,0.))+g(vec2(0.,2.))+g(vec2(0.,-2.)))*.0625; gl_FragColor=vec4(c,1.); }`);
  const upm = mat({ t: null, s: null, px: new THREE.Vector2() }, `uniform sampler2D t,s; uniform vec2 px; void main(){ vec3 c=vec3(0.); for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) c+=texture2D(t,v+vec2(float(x),float(y))*px).rgb*(x==0?2.:1.)*(y==0?2.:1.); gl_FragColor=vec4(c/16.+texture2D(s,v).rgb,1.); }`);
  const print = mat({ t: null, b: null, glow: .1, exposure: 1, black: 0, grain: .02, time: 0, edge: .3, asp: 1, tone: 0 }, `uniform sampler2D t,b; uniform float glow,exposure,black,grain,time,edge,asp,tone;
    vec3 film(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
    float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    void main(){ vec3 c=texture2D(t,v).rgb+texture2D(b,v).rgb*glow; vec2 q=(v-.5)*vec2(min(asp,1.6),1.); c*=exposure*(1.-edge*smoothstep(.25,1.05,length(q)));
      c=film(c*.82); c=pow(c,vec3(1./2.2)); float l=dot(c,vec3(.3,.59,.11)); c=mix(c,vec3(l)*vec3(1.02,1.,.96),tone);
      c+=(h(gl_FragCoord.xy+fract(time)*91.)+h(gl_FragCoord.xy*1.7+fract(time*.7)*57.)-1.)*grain*(1.-l*.7); gl_FragColor=vec4(c*(1.-black),1.); }`);
  let W = 0, H = 0; const go = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(scene, cam); };
  return {
    size(w, h) { if (w === W && h === H) return; W = w; H = h; full.setSize(w, h); first.setSize(w, h); sharp.setSize(w, h); chain.forEach((p, i) => p.forEach(r => r.setSize(Math.max(2, w >> i + 1), Math.max(2, h >> i + 1)))); },
    draw(world, camera, o) {
      renderer.setRenderTarget(full); renderer.clear(); renderer.render(world, camera);
      const f = focus.uniforms; f.t.value = full.texture; f.z.value = full.depthTexture; f.near.value = camera.near; f.far.value = camera.far; f.at.value = o.focus; f.wide.value = o.blur; f.asp.value = W / H; f.most.value = Math.min(.03, o.blur * 1.4 + .0005); go(focus, first); clean.uniforms.t.value = first.texture; clean.uniforms.px.value.set(1 / W, 1 / H); go(clean, sharp);
      let src = sharp; chain.forEach(([d], i) => { down.uniforms.t.value = src.texture; down.uniforms.px.value.set(1 / src.width, 1 / src.height); down.uniforms.first.value = i ? 0 : 1; go(down, d); src = d; });
      for (let i = chain.length - 2; i >= 0; i--) { upm.uniforms.t.value = src.texture; upm.uniforms.s.value = chain[i][0].texture; upm.uniforms.px.value.set(1 / src.width, 1 / src.height); go(upm, chain[i][1]); src = chain[i][1]; }
      const p = print.uniforms; p.t.value = sharp.texture; p.b.value = src.texture; p.asp.value = W / H; for (const k of ['glow', 'exposure', 'black', 'grain', 'time', 'edge', 'tone']) if (o[k] !== undefined) p[k].value = o[k]; go(print, null);
    },
    dispose() { full.depthTexture.dispose(); [full, first, sharp, ...chain.flat()].forEach(r => r.dispose()); [focus, clean, down, upm, print].forEach(m => m.dispose()); quad.geometry.dispose(); },
  };
}
