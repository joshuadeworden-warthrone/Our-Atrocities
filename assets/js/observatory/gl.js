// Draws the sky with the graphics card. It is handed one moment and one direction of view and draws exactly that, so the same moment always gives the same picture.
// Plain WebGL 2 and no library: one call for all stars, one for all lines, one small square for each globe.
import { rad, mul, unit, dot, cross, len } from './frames.js';
import { spin, FLAT, COLOR, MOONS, moonsOfJupiter, shadow } from './bodies.js';
import { faintest } from './look.js';
import { tint } from './catalog.js';

const GAL = [-.0548755604, -.8734370902, -.4838350155, .4941094279, -.44482963, .7469822445, -.867666149, -.1980763734, .4559837762];  // from the axes of 2000 to the plane of the Milky Way
const HEAD = `#version 300 es
precision highp float;precision highp int;
uniform mat3 uView;uniform vec2 uHalf;uniform float uScale,uAir,uNight;uniform vec3 uSun,uMoon;uniform float uSunAlt,uMoonLight,uCover,uDim,uSharp;
const float PI=3.14159265;
vec4 flatten(vec3 v){float z=min(v.z,.96);return vec4(v.xy*2./(1.-z)*uScale/uHalf,0.,1.);}
vec3 raise(vec3 v){if(uAir<.5)return v;float a=degrees(asin(clamp(v.z,-1.,1.)));if(a<-1.9||a>60.)return v;float r=1.02/60./tan(radians(a+10.3/(a+5.11)));if(a<-1.)r*=(a+1.9)/.9;float b=radians(a+r),c=length(v.xy);return vec3(v.xy/max(c,1e-6)*cos(b),sin(b));}
vec3 heaven(vec3 d){
 float up=max(d.z,0.),day=smoothstep(-9.,7.,uSunAlt)*uCover,low=exp(-up*5.5);
 vec3 night=mix(vec3(.0022,.0034,.0082),vec3(.0095,.0125,.0205),exp(-up*3.2));
 vec3 c=mix(night,mix(vec3(.045,.135,.36),vec3(.34,.52,.74),low),day*day);
 float toward=dot(normalize(d.xy+1e-5),normalize(uSun.xy+1e-5))*.5+.5,dusk=exp(-pow((uSunAlt+3.5)/5.2,2.))*uCover;
 c+=dusk*(vec3(.72,.27,.075)*exp(-up*11.)*pow(toward,3.)+vec3(.2,.1,.14)*exp(-up*4.2)*pow(toward,1.4)*.8+vec3(.05,.07,.15)*exp(-up*2.));
 c+=uMoonLight*(vec3(.012,.018,.034)*(.5+low*.7)+vec3(.05,.06,.08)*pow(max(dot(d,uMoon),0.),26.)+vec3(.3,.33,.38)*pow(max(dot(d,uMoon),0.),2600.)*smoothstep(1.1,.2,uScale*.0175/uSharp/24.))*(1.-day);
 if(uCover<.2)c+=vec3(.25,.13,.05)*exp(-up*9.)*(1.-uCover*5.)*smoothstep(-2.,5.,uSunAlt);
 return c*uAir*uDim;}
vec3 show(vec3 c){c=c/(1.+c*.35);return pow(max(c,0.),vec3(1./2.2));}
float grain(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}`;
const FULL = 'in vec2 at;out vec2 p;void main(){p=at*uHalf/uScale/2.;gl_Position=vec4(at,0.,1.);}';
const RAY = 'vec3 ray(vec2 q){float r=dot(q,q);return transpose(uView)*(vec3(2.*q,r-1.)/(1.+r));}';
const SHADERS = {
  back: [FULL, `in vec2 p;out vec4 o;uniform mat3 uGal;uniform sampler2D uWay;uniform float uWayOn,uGlare,uFov;${RAY}
void main(){vec3 d=ray(p),c=heaven(d);vec3 g=uGal*d;float l=atan(g.y,g.x);vec2 uv=vec2(fract(.5-l/(2.*PI)),.5-asin(clamp(g.z,-1.,1.))/PI);
 vec2 dx=dFdx(uv),dy=dFdy(uv);dx.x-=round(dx.x);dy.x-=round(dy.x);vec3 w=textureGrad(uWay,uv,dx,dy).rgb;w=pow(w,vec3(2.1));float thin=uAir>.5?exp(-.2/max(d.z+.06,.05)):1.;
 c+=w*vec3(.34,.35,.4)*uWayOn*uNight*thin;
 float s=acos(clamp(dot(d,uSun),-1.,1.));c+=uGlare*uCover*(vec3(1.,.93,.78)*(.012/(s*s*36.+.012))*1.5+vec3(1.,.86,.6)*.18*exp(-s*5.));
 c=show(c)+(grain(gl_FragCoord.xy)-.5)/255.;o=vec4(c,1.);}`],
  star: [`in vec3 at,drift,color;in float mag;uniform mat3 uTurn;uniform vec3 uSpeed;uniform float uTT,uFaint,uTime,uPx,uGrow;out vec3 c;out float soft;out float size;
void main(){vec3 v=normalize(uTurn*(at+drift*uTT+uSpeed));v=raise(v);float a=max(v.z,0.),m=mag,air=1.;if(uAir>.5){air=1./(a+.025*exp(-11.*a));m+=.17*(min(air,20.)-1.);}
 float f=uFaint-m,l=pow(10.,.4*f);if(f<-.4){gl_Position=vec4(9.,9.,9.,1.);return;}
 float tw=1.;if(uTime>0.&&uAir>.5){float k=float(gl_VertexID)*1.7;tw=1.+min(.045*air,.4)*(sin(uTime*7.3+k)*.5+sin(uTime*11.9+k*2.3)*.5);}
 float r=(.95+.5*pow(l,.3))*uGrow;size=r*uPx*4.6;soft=clamp(.24+f*.34,0.,1.15)*tw;c=color*mix(vec3(1.),vec3(1.,.8,.55),uAir*smoothstep(3.,14.,air));
 gl_Position=flatten(uView*v);if((uView*v).z>.6)gl_Position=vec4(9.,9.,9.,1.);gl_PointSize=size;}`,
    `in vec3 c;in float soft,size;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float r=length(q);if(r>1.)discard;float core=exp(-r*r*21.),halo=exp(-r*5.5)*.2*smoothstep(12.,46.,size);vec3 k=mix(c,vec3(1.),core*core*.75);o=vec4(k*(core*1.25+halo)*soft*(1.-r*r),0.);}`],
  line: [`in vec2 at;in vec3 a,b;in vec4 color;uniform mat3 uTurn;uniform float uPx,uWide,uFadeL;out vec4 c;out float e;
void main(){vec3 u=uView*raise(normalize(uTurn*a)),v=uView*raise(normalize(uTurn*b));if(max(u.z,v.z)>.62){gl_Position=vec4(9.,9.,9.,1.);return;}vec2 p=flatten(u).xy*uHalf,q=flatten(v).xy*uHalf,d=normalize(q-p+1e-4),n=vec2(-d.y,d.x);float w=(uWide+1.)*uPx*.5;e=at.y*w/uPx;c=vec4(color.rgb,color.a*uFadeL);gl_Position=vec4((mix(p,q,at.x)+n*at.y*w)/uHalf,0.,1.);}`,
    'in vec4 c;in float e;uniform float uWide;out vec4 o;void main(){float a=c.a*clamp(uWide*.5+.5-abs(e),0.,1.);o=vec4(c.rgb*a,a*.6);}'],
  globe: [`in vec2 at;uniform vec3 uAt;uniform float uSize,uReach;out vec2 q;void main(){vec3 v=uView*uAt;vec4 c=flatten(v);if(v.z>.6){gl_Position=vec4(9.,9.,9.,1.);return;}q=at*uReach;float k=2./(1.-v.z);gl_Position=vec4(c.xy+at*uReach*uSize*k*uScale/uHalf,0.,1.);}`,
    `in vec2 q;out vec4 o;uniform vec3 uAt,uLight,uTint;uniform mat3 uBody;uniform float uSize,uFlat,uKind,uRing,uFade,uPxR,uTotal,uSee,uGlare;uniform sampler2D uMap,uRings;uniform vec3 uShade;uniform vec2 uUmbra;
vec3 X,Y,Z;
void main(){vec3 up=transpose(uView)[1];mat3 V=transpose(uView);Z=-uAt;X=normalize(cross(cross(V[0],uAt),uAt))*-1.;X=normalize(V[0]-uAt*dot(V[0],uAt));Y=cross(Z,X);
 float r=length(q),px=1.3/uPxR;
 if(uKind>1.5){ // the sun, as through a dark filter, and what shows around it when the moon covers it
  float m=sqrt(max(1.-r*r,0.));vec3 c=vec3(1.,.93,.8)*(.55+.45*m)*1.5;float a=1.-smoothstep(1.-px,1.+px,r);vec4 k=vec4(mix(show(c),vec3(1.,.99,.95),uGlare)*a,a);
  if(uTotal>0.&&r>.96){float t=atan(q.y,q.x),w=pow(1./max(r,1.),3.4+1.2*sin(t*2.+.6)+.5*sin(t*5.+1.)+.35*sin(t*11.));k+=vec4(show(vec3(.85,.9,1.)*w*.75),0.)*uTotal*smoothstep(6.,2.,r);}
  o=k*uFade;return;}
 vec3 O=X*q.x+Y*q.y+Z*4.,D=-Z;mat3 B=uBody;vec3 bo=B*O,bd=B*D,l=B*uLight,sq=vec3(1.,1.,1./(1.-uFlat));
 vec3 so=bo*sq,sd=bd*sq;float A=dot(sd,sd),H=dot(so,sd),C=dot(so,so)-1.,disc=H*H-A*C;vec4 c=vec4(0.);float hit=1e9;float edge=clamp(.5+(1.-(length(so-sd*H/A)))/px*.5*2.,0.,1.);
 if(disc>0.){hit=(-H-sqrt(disc))/A;vec3 s=bo+bd*hit,n=normalize(s*sq*sq);float lon=atan(s.y*sq.y,s.x*sq.x),lat=asin(clamp(s.z*sq.z,-1.,1.));vec2 uv=vec2(fract(.5+lon/(2.*PI)),.5-lat/PI);
  vec2 dx=dFdx(uv),dy=dFdy(uv);dx.x-=round(dx.x);dy.x-=round(dy.x);vec3 t=pow(textureGrad(uMap,uv,dx,dy).rgb,vec3(2.2))*uTint;
  float mu=max(dot(n,-bd),0.),m0=dot(n,l);
  if(uKind>.5){t*=1.+2.6*smoothstep(26.,5.,uPxR/uSharp);float b=m0>0.?2.2*m0/(m0+mu+.04):0.;b=mix(b,max(m0,0.)*1.5,.25);b*=smoothstep(-.01,.05,m0);
   float da=length(q-uShade.xy),um=smoothstep(uUmbra.x+.05,uUmbra.x-.05,da),pe=uShade.z>0.?clamp((uUmbra.y-da)/(uUmbra.y-uUmbra.x),0.,1.):0.;vec3 k=t*b*1.25;
   if(uShade.z>0.){k*=1.-.9*pow(pe,2.4)*step(uUmbra.x,da);vec3 cu=t*b*mix(vec3(.2,.045,.014),vec3(.34,.13,.06),smoothstep(0.,uUmbra.x,da))*(.12+2.*uTotal);k=mix(k,cu,um);}
   vec3 sky=heaven(uAt);c=vec4(show(k+sky+t*.004*uSee),1.);}
  else{float b=max(m0,0.);b=mix(b,sqrt(b),.35);vec3 k=t*b*1.7;
   if(uRing>.5&&abs(l.z)>.001){float h=-s.z/l.z;if(h>0.){float d=length((s+l*h).xy);float f=(d-1.239)/(2.27-1.239);if(f>0.&&f<1.)k*=1.-.75*texture(uRings,vec2(f,.5)).a;}}
   c=vec4(show(k),1.);}
  c*=edge;}
 if(uRing>.5&&abs(bd.z)>1e-4){float h=-bo.z/bd.z;vec3 s=bo+bd*h;float d=length(s.xy),f=(d-1.239)/(2.27-1.239);if(h>0.&&f>0.&&f<1.&&h<hit+(disc>0.?0.:1e9)){vec4 t=texture(uRings,vec2(f,.5));float H2=dot(s,l),in_=length(s-l*H2);float sh=H2<0.?smoothstep(.97,1.03,in_):1.;
   float side=sign(l.z)*sign(-bd.z)>0.?1.:.25;vec4 k=vec4(show(pow(t.rgb,vec3(1.8))*1.5*sh*side),1.)*t.a;c=k+c*(1.-k.a);}}
 if(c.a<.004)discard;o=c*uFade;}`],
  ground: [FULL, `in vec2 p;out vec4 o;uniform float uRingOn,uPx;${RAY}
float line(float x,float w,float d){return clamp((w+d*.5-abs(x))/d,0.,min(1.,2.*w/d));}
float tick(float a,float step_,float w,float d){float x=mod(a+step_*.5,step_)-step_*.5;return line(x,w,d)*(1.-smoothstep(.1,.24,d/step_));}
float n2(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(grain(i),grain(i+vec2(1,0)),f.x),mix(grain(i+vec2(0,1)),grain(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 d=ray(p);float alt=degrees(asin(clamp(d.z,-1.,1.))),az=mod(degrees(atan(d.x,d.y)),360.),e=max(length(vec2(dFdx(alt),dFdy(alt))),1e-5),ea=e/max(length(d.xy),.05);float a=1.-smoothstep(-e,e,alt);if(a<=0.)discard;
 vec3 horizon=heaven(normalize(vec3(d.xy,.012)));float glow=dot(horizon,vec3(.3,.5,.2));
 vec2 q=d.xy/max(-d.z,.02)*1.7;float vein=n2(q*1.3+n2(q*.6)*3.),fine=n2(q*9.);vec3 stone=mix(vec3(.006,.0065,.0078),vec3(.013,.0132,.0145),vein)+fine*.0012;stone*=smoothstep(-90.,-18.,alt)*.55+.45;
 stone+=horizon*.09*exp(alt*.16)+horizon*.035;stone+=vec3(.02,.013,.006)*exp((alt+3.4)*.55)*step(alt,-3.2);
 vec3 c=stone;
 if(uRingOn>.5&&alt>-3.6){float v=-alt/3.2;float bright=.35+.65*pow(.5+.5*sin(radians(az)*3.+d.y*2.),2.);vec3 bronze=mix(vec3(.062,.038,.017),vec3(.19,.125,.058),bright*.55)*(.55+glow*2.2+.25*n2(vec2(az*4.,alt*30.)));
  float bevel=smoothstep(0.,.05,v)*(1.-smoothstep(.93,1.,v));bronze*=.5+.5*bevel;bronze+=vec3(.5,.36,.18)*(line(alt+.1,.035,e)+line(alt+3.1,.03,e)*.6)*.5;
  float inner=line(alt+1.22,.022,e);float t=tick(az,1.,.05,ea)*step(-1.22,alt)*step(-.75-.0,alt)*step(alt,-.12)+tick(az,5.,.08,ea)*step(-1.0,alt)*step(alt,-.12)+tick(az,10.,.11,ea)*step(-1.22,alt)*step(alt,-.12);
  bronze=mix(bronze,vec3(.62,.47,.26)*(.5+glow),clamp(max(t,inner*.8),0.,1.)*.75);c=mix(c,bronze,1.-smoothstep(-e,e,-alt-3.2));}
 c=show(c)+(grain(gl_FragCoord.xy)-.5)/255.;o=vec4(c,1.)*a;}`],
};
const MAPS = { moon: 'moon-half.webp', mercury: 'mercury.webp', venus: 'venus.webp', mars: 'mars.webp', jupiter: 'jupiter.webp', saturn: 'saturn.webp' };

export class Painter {
  constructor(canvas, { base = '', light = false, redraw = () => {} } = {}) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }); if (!gl) throw new Error('no WebGL 2');
    Object.assign(this, { canvas, gl, base, light, redraw, sets: [], lines: new Map(), tex: {}, px: 1, stats: { frames: 0 } });
    this.make();
  }
  make() {
    const gl = this.gl; this.prog = {}; for (const [k, [v, f]] of Object.entries(SHADERS)) this.prog[k] = this.program(HEAD + v, HEAD + f, k);
    this.square = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.square); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    this.strip = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.strip); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, -1, 1, -1, 0, 1, 1, 1]), gl.STATIC_DRAW);
    this.vaoSquare = this.bind([[this.square, 'at', 2]]); this.blank = this.pixel([0, 0, 0, 255]); this.pale = this.pixel([214, 214, 214, 255]); gl.disable(gl.DEPTH_TEST);
    this.wander = { n: 0, buffer: gl.createBuffer() }; this.wander.vao = this.stars11(this.wander.buffer);
    this.picture('way', this.light ? 'milky-way-half.webp' : 'milky-way.webp');
  }
  program(v, f, name) {
    const gl = this.gl, p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(name + ': ' + gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
    ['at', 'drift', 'color', 'mag', 'a', 'b'].forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(name + ': ' + gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const x = gl.getActiveUniform(p, i); u[x.name] = gl.getUniformLocation(p, x.name); } return { p, u };
  }
  bind(list, stride = 0) {
    const gl = this.gl, slot = ['at', 'drift', 'color', 'mag', 'a', 'b'], vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    for (const [buffer, name, n, offset = 0, each = 0] of list) { gl.bindBuffer(gl.ARRAY_BUFFER, buffer); const i = slot.indexOf(name); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride && buffer !== this.strip ? stride : 0, offset); gl.vertexAttribDivisor(i, each); }
    gl.bindVertexArray(null); return vao;
  }
  stars11(buffer) { return this.bind([[buffer, 'at', 3, 0], [buffer, 'drift', 3, 12], [buffer, 'color', 3, 24], [buffer, 'mag', 1, 36]], 40); }
  pixel(c) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(c)); return t; }
  picture(key, file) {  // fetched once, when it is first needed
    if (this.tex[key] !== undefined) return this.tex[key]; this.tex[key] = null; const img = new Image(); img.crossOrigin = 'anonymous';
    img.onload = () => { const gl = this.gl; if (this.gone || gl.isContextLost()) return; const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, key === 'ring' ? gl.CLAMP_TO_EDGE : gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); this.tex[key] = t; this.redraw(); };
    img.src = this.base + 'assets/observatory/' + file; return null;
  }
  addStars(set) {  // set: from catalog.js
    const gl = this.gl, d = new Float32Array(set.n * 10), buffer = gl.createBuffer();
    for (let i = 0; i < set.n; i++) { d.set(set.at.subarray(i * 3, i * 3 + 3), i * 10); d.set(set.drift.subarray(i * 3, i * 3 + 3), i * 10 + 3); d.set(tint(set.color[i]), i * 10 + 6); d[i * 10 + 9] = set.mag[i]; }
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); this.sets.push({ n: set.n, buffer, vao: this.stars11(buffer), from: set.mag[0], mag: set.mag, set });
  }
  setLines(key, list, local = false) {  // list: [from, to, [r, g, b, a]]
    const gl = this.gl, old = this.lines.get(key); if (old) { gl.deleteBuffer(old.buffer); gl.deleteVertexArray(old.vao); this.lines.delete(key); } if (!list?.length) return;
    const d = new Float32Array(list.length * 10); list.forEach(([a, b, c], i) => { d.set(a, i * 10); d.set(b, i * 10 + 3); d.set(c, i * 10 + 6); }); const buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW);
    this.lines.set(key, { n: list.length, local, list, buffer, vao: this.bind([[this.strip, 'at', 2], [buffer, 'a', 3, 0, 1], [buffer, 'b', 3, 12, 1], [buffer, 'color', 4, 24, 1]], 40) });
  }
  size(w, h, px) { this.px = px; const W = Math.round(w * px), H = Math.round(h * px); if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; } }
  use(name, more) {
    const gl = this.gl, { p, u } = this.prog[name], s = { ...this.now, ...more }; gl.useProgram(p); let unitNo = 0;
    for (const k in u) { const v = s[k]; if (v === undefined) continue; if (v instanceof WebGLTexture) { gl.activeTexture(gl.TEXTURE0 + unitNo); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(u[k], unitNo++); } else if (typeof v === 'number') gl.uniform1f(u[k], v); else if (v.length === 9) gl.uniformMatrix3fv(u[k], true, v); else gl[`uniform${v.length}fv`](u[k], v); }
  }
  full(name, more) { const gl = this.gl; this.use(name, more); gl.bindVertexArray(this.vaoSquare); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  // f: { look, sky, all, seen, speed, layers, time, cover, faint }, put together by sky.js
  draw(f) {
    const gl = this.gl; if (gl.isContextLost()) return; const { look, sky, all, layers } = f, W = this.canvas.width, H = this.canvas.height, air = layers.air ? 1 : 0;
    const sun = f.seen(all.sun.at), moon = f.seen(all.moon.at), alt = Math.asin(sun[2]) / rad, faint = f.faint + (faintest(look.fov) - 6.5) * (f.faint > 3 ? 1 : 0);
    const moonUp = moon[2] > 0 ? Math.min(1, 10 ** (-.4 * (all.moon.mag + 12.7))) * Math.min(1, moon[2] * 6) * f.moonDim : 0;
    this.now = { uView: look.axes(), uHalf: [W / 2, H / 2], uScale: look.scale * this.px, uAir: air, uSun: sun, uMoon: moon, uSunAlt: alt, uMoonLight: moonUp, uCover: f.cover, uNight: Math.max(0, Math.min(1, (f.faint - 3.6) / 2.6)), uTurn: sky.turn, uPx: this.px, uSharp: this.px };
    gl.viewport(0, 0, W, H); gl.disable(gl.BLEND);
    const glare = air * (sun[2] > -.02 ? 1 : 0) * Math.min(1, Math.max(0, (look.fov - 2) / 14)); this.now.uDim = 1 - (1 - Math.min(1, Math.max(.1, (look.fov / 16) ** .7))) * Math.max(0, Math.min(1, (f.faint - 1) / 3)); this.now.uGlare = glare * f.cover ** .5;
    this.full('back', { uGal: matmul(GAL, sky.turn), uWay: this.tex.way || this.blank, uWayOn: layers.way ? 1 : 0, uGlare: glare, uFov: look.fov });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    for (const [key, l] of this.lines) if (layers[key]) { this.use('line', { uTurn: l.local ? [1, 0, 0, 0, 1, 0, 0, 0, 1] : key === 'equator' ? sky.local : sky.turn, uWide: key === 'figures' ? 1.1 : .8, uFadeL: key === 'figures' ? Math.max(0, Math.min(1, (f.faint - .6) / 3)) : 1 }); gl.bindVertexArray(l.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, l.n); }
    const grow = (this.light ? .95 : 1) * Math.min(1.35, Math.max(.8, Math.min(look.w, look.h) / 820)) * (f.grow || 1);
    if (faint > -4) for (const s of this.sets) { let n = s.n; if (faint < s.mag[n - 1]) { let a = 0, b = n; while (a < b) { const m = a + b >> 1; s.mag[m] < faint + .4 ? a = m + 1 : b = m; } n = a; } if (!n) continue;
      this.use('star', { uSpeed: f.speed, uTT: sky.tt, uFaint: faint, uTime: f.time, uGrow: grow }); gl.bindVertexArray(s.vao); gl.drawArrays(gl.POINTS, 0, n); }
    // The wanderers: points of light while they are small, globes once the view is narrow enough to see a disc
    const globes = [], pts = [], per = look.scale * this.px; let near = [];
    for (const b of Object.values(all)) { const r = b.size * per, v = f.seen(b.at); if (b.name !== 'sun' && b.name !== 'moon' && r < 7) pts.push([unit(b.at), COLOR[b.name], b.mag]); if (r > 1.6 || b.name === 'sun' || b.name === 'moon') globes.push({ b, r, v }); }
    if (look.fov < 4) { const j = all.jupiter, R = 71492 / 149597870.7, toSun = j.toSun; moonsOfJupiter(sky.tt - j.dist / 173.14).forEach((m, i) => { const deep = dot(m, unit(j.at)), dark = -dot(m, toSun) > 0 && len(cross(m, toSun)) < R; if (dark) return; const p = [unit(j.at.map((v, k) => v + m[k])), [1, .95, .85], [5, 5.3, 4.6, 5.7][i] - 2.6]; (deep > 0 ? pts : near).push(p); }); }
    this.points(pts, f, Math.max(faint, layers.air && f.faint < 3 ? f.faint : 0), grow);
    globes.sort((a, b) => b.b.dist - a.b.dist); const eclipse = shadow(all, f.moving);
    for (const { b, r, v } of globes) {
      if (look.project(v) === null || b.name === 'moon' && r < 9 * this.px && f.cover < 1 && f.cover > .012) continue;  /* before a sun this small the moon is lost in the glare; it shows once one looks closer, or when the sun is gone */ const name = b.name, map = MAPS[name]; let tex = map ? this.picture(name, map) : null; if (name === 'moon' && r > 260 && !this.light) tex = this.picture('moon-big', 'moon.webp') || tex;
      const body = name === 'sun' ? sky.turn : matmul3(spin(name, sky.tt - b.dist / 173.14), sky.turn), light = mul(sky.turn, b.toSun); let shade = [0, 0, 0], umbra = [1, 2], total = 0;
      if (name === 'moon') { const ax = f.seen(eclipse.axis), c = v, V = look.axes(), right = unit(V.slice(0, 3).map((x, k) => x - c[k] * dot(V.slice(0, 3), c))), up = cross(c.map(x => -x), right), gap = Math.acos(Math.min(1, dot(ax, c))); if (gap < .03) { shade = [dot(ax, right) / b.size, dot(ax, up) / b.size, 1]; umbra = [eclipse.dark / b.size, eclipse.half / b.size]; total = Math.max(0, Math.min(1, (umbra[0] - Math.hypot(shade[0], shade[1]) + 1) / 2)) ** 4; } }
      if (name === 'sun') total = Math.max(0, Math.min(1, (.012 - f.cover) / .01));
      const kind = name === 'sun' ? 2 : name === 'moon' ? 1 : 0, big = name === 'sun' ? 6 : name === 'saturn' ? 2.4 : 1.08, small = kind ? Math.max(b.size, 2.2 / per) : b.size;
      this.use('globe', { uAt: v, uSize: small, uReach: big, uLight: light, uBody: body, uFlat: FLAT[name] || 0, uKind: kind, uRing: name === 'saturn' ? 1 : 0, uTint: map ? [1, 1, 1] : COLOR[name], uFade: kind ? 1 : Math.min(1, Math.max(0, (r - 1.6) / 3)), uPxR: Math.max(r, 2), uTotal: total, uSee: 1 - b.lit, uMap: tex || this.pale, uRings: name === 'saturn' ? this.picture('ring', 'saturn-ring.png') || this.blank : this.blank, uShade: shade, uUmbra: umbra });
      gl.bindVertexArray(this.vaoSquare); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (name === 'jupiter' && near.length) { this.points(near, f, faint, grow); near = []; }
    }
    if (near.length) this.points(near, f, faint, grow);
    if (layers.ground && look.alt - look.fov * Math.max(1, look.h / look.w) < 2) this.full('ground', { uRingOn: layers.ring === false ? 0 : 1 });
    gl.bindVertexArray(null); this.stats.frames++;
  }
  points(list, f, faint, grow) {
    if (!list.length) return; const gl = this.gl, d = new Float32Array(list.length * 10); list.forEach(([a, c, m], i) => { d.set(a, i * 10); d.set(c, i * 10 + 6); d[i * 10 + 9] = m; });
    gl.bindBuffer(gl.ARRAY_BUFFER, this.wander.buffer); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); this.use('star', { uSpeed: f.speed, uTT: 0, uFaint: faint, uTime: 0, uGrow: grow * 1.12 }); gl.bindVertexArray(this.wander.vao); gl.drawArrays(gl.POINTS, 0, list.length);
  }
  revive() { this.tex = {}; const sets = this.sets, lines = [...this.lines]; this.sets = []; this.lines = new Map(); this.make(); for (const s of sets) this.addStars(s.set); for (const [k, l] of lines) this.setLines(k, l.list, l.local); }  // after the browser took the graphics card away and gave it back
  dispose() { this.gone = true; const gl = this.gl; gl.getExtension('WEBGL_lose_context')?.loseContext(); this.sets = []; this.lines.clear(); }
}
const matmul3 = (a, turn) => { const o = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o.push(a[i * 3] * turn[j * 3] + a[i * 3 + 1] * turn[j * 3 + 1] + a[i * 3 + 2] * turn[j * 3 + 2]); return o; };  // a after the way back from the sky over us to the axes of 2000
const matmul = matmul3;
