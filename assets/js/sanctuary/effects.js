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
export const END = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
export const lit = { transparent: true, depthWrite: false, blending: T.AdditiveBlending };

const flameGeo = new T.PlaneGeometry(1, 1, 1, 14).translate(0, .5, 0), haloGeo = new T.PlaneGeometry(1, 1);
export function flame(size = 1) {
  const u = { ...shared, uLife: { value: 0 }, uSeed: { value: Math.random() * 90 }, uSize: { value: size } }, group = new T.Group();
  const body = new T.Mesh(flameGeo, new T.ShaderMaterial({ ...lit, uniforms: u,
    vertexShader: `uniform float uTime,uLife,uSeed,uSize,uDraft;uniform vec2 uWind;varying vec2 vUv;${NOISE}${FACE}
void main(){vUv=uv;float y=uv.y,h=(.078+.012*noise(vec2(uTime*3.1,uSeed))*(.5+uDraft))*uSize*mix(.25,1.,uLife);
 float side=sway(uTime*1.6,uSeed)*.022*(.25+uDraft)*uSize*y*y;
 gl_Position=face(vec2(position.x*.05*uSize+side,position.y*h),.05*uSize*y*y);}`,
    fragmentShader: `uniform float uTime,uLife,uSeed;varying vec2 vUv;${NOISE}
void main(){float y=vUv.y,x=(vUv.x-.5)*2.;x+=(noise(vec2(uSeed,y*3.-uTime*2.4))-.5)*.16*y;
 float w=.5*pow(max(y+.02,0.),.42)*pow(max(1.-y,0.),.62)*1.28;
 float body=smoothstep(w,w*.35,abs(x)),core=smoothstep(w*.72,0.,abs(x))*smoothstep(.02,.32,y)*smoothstep(1.,.45,y);
 vec3 c=mix(vec3(1.9,.52,.07),vec3(2.6,1.55,.52),core);c=mix(c,vec3(2.9,2.3,1.35),core*core*.8);
 c*=mix(.32,1.,smoothstep(.05,.3,y));c+=vec3(.05,.12,.55)*smoothstep(.2,.0,y)*body;
 float a=body*smoothstep(0.,.06,y)*smoothstep(0.,.25,uLife);
 gl_FragColor=vec4(c*a,a);${END}}` }));
  const halo = new T.Mesh(haloGeo, new T.ShaderMaterial({ ...lit, uniforms: u,
    vertexShader: `uniform float uSize;uniform vec2 uWind;varying vec2 vUv;${FACE}
void main(){vUv=uv;gl_Position=face(position.xy*.5*uSize+vec2(0,.04*uSize),.02);}`,
    fragmentShader: `uniform float uLife;varying vec2 vUv;void main(){float d=length(vUv-.5)*2.;float a=pow(max(1.-d,0.),3.2)*.17*uLife;gl_FragColor=vec4(vec3(1.,.5,.16)*a,a);${END}}` }));
  body.renderOrder = 3; halo.renderOrder = 2; body.frustumCulled = halo.frustumCulled = false; group.add(halo, body);
  group.userData.u = u;
  return group;
}

const RISE = 44, smokeGeo = new T.PlaneGeometry(1, 1, 1, RISE).translate(0, .5, 0);
// uFrom rises after a flame goes out, so the last smoke lifts away from the wick.
export function smoke(height = .8, strength = 1) {
  const group = new T.Group(), u = { ...shared, uFade: { value: 0 }, uFrom: { value: 0 }, uTall: { value: height }, uStrength: { value: strength } };
  for (let i = 0; i < 2; i++) {
    const m = new T.Mesh(smokeGeo, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { ...u, uSeed: { value: Math.random() * 50 } },
      vertexShader: `uniform float uTime,uSeed,uTall,uDraft;uniform vec2 uWind;varying vec2 vUv;${NOISE}${FACE}
void main(){vUv=uv;float y=uv.y,far=y*uTall;
 float curl=(noise(vec2(far*5.5-uTime*.62,uSeed))-.5)*.2*pow(y,1.35)+(noise(vec2(far*15.-uTime*1.15,uSeed+4.))-.5)*.05*y*y;
 float wide=mix(.004,.085,pow(y,1.25))*(.55+.9*noise(vec2(far*8.-uTime*.8,uSeed+7.)));
 gl_Position=face(vec2(position.x*wide+curl*(.7+uDraft),far),.3*y*y);}`,
      fragmentShader: `uniform float uTime,uSeed,uFade,uFrom,uStrength;varying vec2 vUv;${NOISE}
void main(){float x=abs(vUv.x-.5)*2.,y=vUv.y;float thread=pow(1.-x,1.4)*(.55+.45*noise(vec2(vUv.x*5.+uSeed,y*7.-uTime*.7)));
 float a=thread*smoothstep(0.,.03,y)*pow(1.-y,1.5)*smoothstep(uFrom-.12,uFrom+.02,y)*uFade*uStrength*mix(.42,.2,y);
 gl_FragColor=vec4(vec3(.62,.6,.58),a);${END}}` }));
    m.renderOrder = 4; m.frustumCulled = false; group.add(m);
  }
  group.userData.u = u; group.visible = false;
  return group;
}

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
