// Fire, smoke, dust and weather. One clock and one wind move all of them, so a draft that bends a flame also bends the smoke.
import * as T from 'three';

export const air = { time: { value: 0 }, wind: { value: new T.Vector2() }, draft: { value: .3 } };
export const shared = { uTime: air.time, uWind: air.wind, uDraft: air.draft };

export const NOISE = `
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float sway(float t,float s){return (noise(vec2(t*.9,s))+.5*noise(vec2(t*2.3,s+9.))-.75);}`;
// Stands upright and turns to face the visitor.
const FACE = `
vec4 face(vec2 p,float lean){vec3 c=(modelMatrix*vec4(0,0,0,1)).xyz;vec3 to=cameraPosition-c;vec3 right=normalize(cross(vec3(0,1,0),to));
 return projectionMatrix*viewMatrix*vec4(c+right*p.x+vec3(uWind.x*lean,p.y,uWind.y*lean),1.);}`;
// How brightly a flame burns at this moment, around 1. Smooth noise, so it never repeats the way added waves do; a draft makes it restless and now and then nearly blows it out.
const h1 = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }, vn = x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return h1(i) * (1 - u) + h1(i + 1) * u; };
export function flicker(t, seed, draft) {
  const slow = vn(t * 1.3 + seed * 7) - .5, quick = vn(t * 6.1 + seed * 13) - .5, fine = vn(t * 15.7 + seed * 29) - .5, gust = Math.max(0, vn(t * .37 + seed * 3) - .72) * 3.4;
  return 1 + (slow * .16 + quick * .13 + fine * .05) * (.45 + draft * 1.3) - gust * gust * .5 * draft;
}
export const END = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
export const lit = { transparent: true, depthWrite: false, blending: T.AdditiveBlending };

const flameGeo = new T.PlaneGeometry(1, 1, 1, 14).translate(0, .5, 0), haloGeo = new T.PlaneGeometry(1, 1);
// A flame is drawn from what a burning wick does: blue where the wax gas meets the air at the foot, a dark hollow around the wick, a bright body, and a tip that the rising heat pulls about.
// uBeat is the same number that moves the candle's light, so the flame grows as its light does.
export function flame(size = 1) {
  const u = { ...shared, uLife: { value: 0 }, uSeed: { value: Math.random() * 90 }, uSize: { value: size }, uBeat: { value: 1 } }, group = new T.Group();
  const body = new T.Mesh(flameGeo, new T.ShaderMaterial({ ...lit, uniforms: u,
    vertexShader: `uniform float uTime,uLife,uSeed,uSize,uDraft,uBeat;uniform vec2 uWind;varying vec2 vUv;${NOISE}${FACE}
void main(){vUv=uv;float y=uv.y,h=.086*(.55+.45*uBeat)*uSize*mix(.25,1.,uLife);
 float side=(sway(uTime*1.6,uSeed)*.022+(noise(vec2(uTime*4.3,uSeed+y*2.))-.5)*.012*y)*(.25+uDraft)*uSize*y*y;
 gl_Position=face(vec2(position.x*.056*uSize+side,position.y*h),.05*uSize*y*y);}`,
    fragmentShader: `uniform float uTime,uLife,uSeed,uDraft,uBeat;varying vec2 vUv;${NOISE}
void main(){float y=vUv.y,x=(vUv.x-.5)*2.;
 float n1=noise(vec2(uSeed+x*1.3,y*2.6-uTime*2.9)),n2=noise(vec2(uSeed*1.7+x*3.4,y*6.-uTime*5.1));
 x+=((n1-.5)*.3+(n2-.5)*.13)*y*y*(.55+uDraft);
 float top=1.-(.05+.13*n1)*(.4+uDraft);y/=top;
 float w=.5*pow(max(y+.02,0.),.42)*pow(max(1.-y,0.),.66)*1.2,ax=abs(x);
 float body=smoothstep(w,w*.3,ax)*step(y,1.),core=smoothstep(w*.7,0.,ax)*smoothstep(.04,.34,y)*smoothstep(1.,.42,y);
 vec3 c=mix(vec3(1.75,.46,.06),vec3(2.5,1.42,.46),core);c=mix(c,vec3(2.8,2.2,1.25),core*core*.75);
 float hollow=smoothstep(.3,.0,y)*smoothstep(w*.75,0.,ax);c*=1.-.5*hollow;
 float foot=smoothstep(.26,.0,y)*smoothstep(w*.1,w*.8,ax);c=mix(c,vec3(.2,.42,1.5),foot*.85);
 c*=.8+.25*uBeat;
 float a=body*smoothstep(0.,.03,y)*smoothstep(0.,.25,uLife)*(1.-.25*hollow)*smoothstep(1.,.78-.12*n2,y);
 gl_FragColor=vec4(c*a,a);${END}}` }));
  const halo = new T.Mesh(haloGeo, new T.ShaderMaterial({ ...lit, uniforms: u,
    vertexShader: `uniform float uSize;uniform vec2 uWind;varying vec2 vUv;${FACE}
void main(){vUv=uv;gl_Position=face(position.xy*.5*uSize+vec2(0,.04*uSize),.02);}`,
    fragmentShader: `uniform float uLife,uBeat;varying vec2 vUv;void main(){float d=length(vUv-.5)*2.;float a=pow(max(1.-d,0.),3.4)*.13*uLife*(.6+.4*uBeat);gl_FragColor=vec4(vec3(1.,.5,.16)*a,a);${END}}` }));
  body.renderOrder = 3; halo.renderOrder = 2; body.frustumCulled = halo.frustumCulled = false; group.add(halo, body);
  group.userData.u = u;
  return group;
}

const RISE = 44, smokeGeo = new T.PlaneGeometry(1, 1, 1, RISE).translate(0, .5, 0);
// uFrom rises after a flame goes out, so the last smoke lifts away from the wick.
// Two thin threads that curl around each other, and behind them a wide, faint sheet: the haze that the threads thin out into as they rise.
export function smoke(height = .8, strength = 1) {
  const group = new T.Group(), u = { ...shared, uFade: { value: 0 }, uFrom: { value: 0 }, uTall: { value: height }, uStrength: { value: strength } };
  for (let i = 0; i < 3; i++) {
    const m = new T.Mesh(smokeGeo, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { ...u, uSeed: { value: Math.random() * 50 }, uHaze: { value: +(i === 2) } },
      vertexShader: `uniform float uTime,uSeed,uTall,uDraft,uHaze;uniform vec2 uWind;varying vec2 vUv;${NOISE}${FACE}
void main(){vUv=uv;float y=uv.y,far=y*uTall;
 float curl=(noise(vec2(far*5.5-uTime*.62,uSeed))-.5)*.2*pow(y,1.35)+(noise(vec2(far*15.-uTime*1.15,uSeed+4.))-.5)*.05*y*y+(noise(vec2(far*2.1-uTime*.21,uSeed+11.))-.5)*.16*y*y;
 float wide=mix(.004,.085,pow(y,1.25))*(.55+.9*noise(vec2(far*8.-uTime*.8,uSeed+7.)));wide=mix(wide,wide*2.6+.02*y,uHaze);
 gl_Position=face(vec2(position.x*wide+curl*(.7+uDraft)*(1.-.35*uHaze),far),.3*y*y);}`,
      fragmentShader: `uniform float uTime,uSeed,uFade,uFrom,uStrength,uHaze;varying vec2 vUv;${NOISE}
void main(){float x=abs(vUv.x-.5)*2.,y=vUv.y;float thread=pow(1.-x,1.4)*(.55+.45*noise(vec2(vUv.x*5.+uSeed,y*7.-uTime*.7)));
 float haze=pow(1.-x,2.2)*noise(vec2(vUv.x*2.+uSeed,y*4.-uTime*.33))*smoothstep(.1,.5,y)*.42;
 float a=mix(thread,haze,uHaze)*smoothstep(0.,.03,y)*pow(1.-y,1.5)*smoothstep(uFrom-.12,uFrom+.02,y)*uFade*uStrength*mix(.42,.2,y);
 gl_FragColor=vec4(vec3(.62,.6,.58),a);${END}}` }));
    m.renderOrder = 4; m.frustumCulled = false; group.add(m);
  }
  group.userData.u = u; group.visible = false;
  return group;
}

// The glow of something that smoulders: an incense tip, or a wick just blown out. It breathes unevenly, brighter when the air moves.
const emberGeo = new T.PlaneGeometry(1, 1);
export function ember(size = .012) {
  const u = { ...shared, uGlow: { value: 0 }, uSeed: { value: Math.random() * 60 }, uSize: { value: size } };
  const m = new T.Mesh(emberGeo, new T.ShaderMaterial({ ...lit, uniforms: u,
    vertexShader: `uniform float uSize;uniform vec2 uWind;varying vec2 vUv;${FACE}void main(){vUv=uv;gl_Position=face(position.xy*uSize,0.);}`,
    fragmentShader: `uniform float uTime,uGlow,uSeed,uDraft;varying vec2 vUv;${NOISE}
void main(){float d=length(vUv-.5)*2.,b=.55+.45*noise(vec2(uTime*(1.1+uDraft*2.),uSeed))+.25*noise(vec2(uTime*5.,uSeed+3.))*uDraft;
 float a=(pow(max(1.-d,0.),2.6)*.5+pow(max(1.-d*3.2,0.),1.5)*1.3)*uGlow*b;gl_FragColor=vec4(vec3(1.9,.52,.1)*a,a);${END}}` }));
  m.renderOrder = 3; m.frustumCulled = false; m.userData.u = u; return m;
}

// Sparks over a bowl of coals: each one leaves at its own moment, wavers as it climbs, cools from yellow to red and is gone. No two climb alike, and the air carries them.
export function sparks(n, wide, tall) {
  const p = new Float32Array(n * 3), k = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = Math.random() * 6.2832, r = Math.sqrt(Math.random()) * wide; p.set([Math.cos(a) * r, 0, Math.sin(a) * r], i * 3); k.set([Math.random() * 50, .5 + Math.random() * .9, .45 + Math.random() * .55], i * 3); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('k', new T.BufferAttribute(k, 3));
  const u = { ...shared, uFade: { value: 0 }, uTall: { value: tall } }, m = new T.Points(g, new T.ShaderMaterial({ ...lit, uniforms: u,
    vertexShader: `attribute vec3 k;uniform float uTime,uTall,uFade,uDraft;uniform vec2 uWind;varying float vA,vL;${NOISE}
void main(){float run=uTime*k.y*.42+k.x,n=floor(run),l=fract(run);float here=step(.55,hash(vec2(n,k.x)));vL=l;
 vec3 q=position*(1.-.3*l);q.y+=l*uTall*k.z;q.x+=(noise(vec2(l*3.+n,k.x))-.5)*.12*l+uWind.x*l*l*.5;q.z+=(noise(vec2(l*3.4+n,k.x+9.))-.5)*.1*l+uWind.y*l*l*.5;
 vA=here*smoothstep(0.,.06,l)*pow(1.-l,1.3)*(.6+.4*noise(vec2(uTime*9.,k.x)))*uFade;vec4 v=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(5.2/-v.z*(1.-.4*l),1.,9.);}`,
    fragmentShader: `varying float vA,vL;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(1.-d,0.),1.4)*vA;gl_FragColor=vec4(mix(vec3(2.4,1.3,.42),vec3(1.5,.24,.05),smoothstep(.05,.8,vL))*a,a);${END}}` }));
  m.frustumCulled = false; m.renderOrder = 4; m.userData.u = u; return m;
}

// Where something stands, less light reaches the surface under it. A soft dark patch, drawn on the surface, holds every piece to the altar in any light and on any device.
// w and d: how wide and deep the piece is where it meets the altar. The patch reaches about as far again beyond that, fading out.
const shadeGeo = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), shadeMat = [2, 5].map(n => new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -4,
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 vUv;void main(){vec2 p=abs(vUv-.5)*2.;float d=pow(pow(p.x,${n}.)+pow(p.y,${n}.),1./${n}.);float a=pow(smoothstep(1.,.38,d),1.7)*.66;gl_FragColor=vec4(0.,0.,0.,a);}` }));
export const SHADES = shadeMat;
export function shade(w, d = w, boxy = false) { const m = new T.Mesh(shadeGeo, shadeMat[+boxy]); m.scale.set(w * 1.9, 1, d * 1.9); m.position.y = .0006; m.renderOrder = 1; m.userData.shared = true; return m; }

// Dust in a room, seeds and mist in the open. box is the space it fills.
export function motes(count, box, color, size, bright) {
  const g = new T.BufferGeometry(), p = new Float32Array(count * 3), s = new Float32Array(count);
  for (let i = 0; i < count; i++) { for (let k = 0; k < 3; k++) p[i * 3 + k] = Math.random(); s[i] = Math.random(); }
  g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('seed', new T.BufferAttribute(s, 1));
  const m = new T.Points(g, new T.ShaderMaterial({ ...lit, uniforms: { ...shared, uMin: { value: box.min }, uBig: { value: box.getSize(new T.Vector3()) }, uColor: { value: new T.Color(color) }, uDot: { value: size }, uBright: { value: bright } },
    vertexShader: `uniform float uTime,uDot;uniform vec3 uMin,uBig;uniform vec2 uWind;attribute float seed;varying float vA;
void main(){vec3 q=position;q.y=fract(q.y-uTime*.006*(.4+seed));q.x=fract(q.x+sin(uTime*.11+seed*40.)*.03+uTime*.002);q.z=fract(q.z+cos(uTime*.09+seed*70.)*.03);
 vec4 v=viewMatrix*vec4(uMin+q*uBig,1.);gl_Position=projectionMatrix*v;gl_PointSize=uDot*(.5+seed)/-v.z;vA=(.35+.65*sin(uTime*.5+seed*60.)*.5+.3)*smoothstep(0.,.1,q.y)*smoothstep(1.,.9,q.y)*smoothstep(.5,1.4,-v.z);}`,
    fragmentShader: `uniform vec3 uColor;uniform float uBright;varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(1.-d,0.),2.)*vA*uBright;gl_FragColor=vec4(uColor*a,a);${END}}` }));
  m.frustumCulled = false; m.renderOrder = 5;
  return m;
}

export function rainfall(count = 900) {
  const g = new T.BufferGeometry(), p = new Float32Array(count * 6), e = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) { const a = [Math.random() * 12 - 6, Math.random(), Math.random() * 12 - 7]; p.set([...a, ...a], i * 6); e[i * 2 + 1] = 1; }
  g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('end', new T.BufferAttribute(e, 1));
  const m = new T.LineSegments(g, new T.ShaderMaterial({ ...lit, uniforms: { ...shared },
    vertexShader: `uniform float uTime;uniform vec2 uWind;attribute float end;varying float vA;void main(){float y=fract(position.y-uTime*(1.1+.3*fract(position.x*7.)));
 vec4 v=viewMatrix*vec4(position.x+end*.012,y*6.5+end*.24,position.z,1.);vA=.13*end*smoothstep(1.,3.,-v.z);gl_Position=projectionMatrix*v;}`,
    fragmentShader: 'varying float vA;void main(){gl_FragColor=vec4(vec3(.6,.7,.85)*vA,vA);\n#include <colorspace_fragment>\n}' }));
  m.frustumCulled = false; m.renderOrder = 5;
  return m;
}

// A beam of light in dusty air: a soft-edged sheet that fades along its length.
export function beam(top, foot, w1, w2, color, strength) {
  const dir = new T.Vector3().subVectors(foot, top), long = dir.length(), g = new T.CylinderGeometry(w1, w2, long, 40, 1, true);
  const m = new T.Mesh(g, new T.ShaderMaterial({ ...lit, side: T.DoubleSide, uniforms: { ...shared, uColor: { value: new T.Color(color) }, uStrength: { value: strength } },
    vertexShader: `varying vec2 vUv;varying vec3 vN,vV;void main(){vUv=uv;vec4 v=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-v.xyz);gl_Position=projectionMatrix*v;}`,
    fragmentShader: `uniform float uTime,uStrength;uniform vec3 uColor;varying vec2 vUv;varying vec3 vN,vV;${NOISE}
void main(){float edge=pow(abs(dot(normalize(vN),normalize(vV))),2.6);float a=edge*uStrength*smoothstep(0.,.5,vUv.y)*smoothstep(1.,.86,vUv.y)*(.75+.25*noise(vec2(vUv.x*14.,vUv.y*3.+uTime*.05)));gl_FragColor=vec4(uColor*a,a);${END}}` }));
  m.position.copy(top).add(foot).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), dir.normalize()); m.renderOrder = 4;
  return m;
}
