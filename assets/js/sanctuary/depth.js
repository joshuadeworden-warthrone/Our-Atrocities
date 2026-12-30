// The soft shade where things meet: in the corner of a shelf, under a bowl, between two stones. Light from all around reaches such places less.
// It is worked out from how far away everything is, at half the size of the picture, and then laid into the picture that is already drawn. Without it the room is the same, only flatter.
// Only for devices that keep up easily: scene.js asks for it (soft()), and lets it go before anything else.
import * as T from 'three';

const FULL = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', HEAD = `varying vec2 vUv;uniform sampler2D uDepth,uShade,uSeen;uniform vec2 uDot;uniform vec4 uView;uniform vec3 uFar;
float far(vec2 u){float z=texture2D(uDepth,u).x*2.-1.;return 2.*uFar.x*uFar.y/(uFar.y+uFar.x-z*(uFar.y-uFar.x));}
vec3 at(vec2 u,float d){return vec3((u*2.-1.+uView.zw)*uView.xy*d,-d);}
`;
const SHADE = HEAD + `
void main(){
  float d=far(vUv);if(d>14.){gl_FragColor=vec4(1.);return;}
  vec3 p=at(vUv,d);vec2 x=vec2(uDot.x,0.),y=vec2(0.,uDot.y);
  // The way a surface faces, from the nearer neighbor on each side, so that edges stay sharp
  float l=far(vUv-x),r=far(vUv+x),b=far(vUv-y),t=far(vUv+y);vec3 dx=abs(l-d)<abs(r-d)?p-at(vUv-x,l):at(vUv+x,r)-p,dy=abs(b-d)<abs(t-d)?p-at(vUv-y,b):at(vUv+y,t)-p;vec3 n=normalize(cross(dx,dy));
  vec2 px=floor(gl_FragCoord.xy);float turn=fract(52.9829189*fract(dot(mod(px,4.),vec2(.06711056,.00583715))*37.))*6.2832,sum=0.;
  for(int i=0;i<14;i++){float k=(float(i)+.5)/14.,a=turn+float(i)*2.39996;float R=.014+.46*k*k*k+.05*k;vec2 o=vec2(cos(a),sin(a))*R/(uView.xy*d)*.5;o=clamp(o,-.22,.22);vec2 u=vUv+o;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)continue;
    vec3 v=at(u,far(u))-p;float q=dot(v,v);sum+=max(0.,dot(v,n)-.006-.0025*d)*max(0.,1.-q/(R*R*5.+.004))/(sqrt(q)+.01);}
  float s=clamp(1.-sum/14.*4.6,0.,1.);s=mix(s*s,s,.35);gl_FragColor=vec4(mix(s,1.,smoothstep(5.,14.,d)),d/32.,0.,1.);
}`, LAY = HEAD + `
void main(){
  float d=far(vUv),sum=0.,all=0.;for(int i=-2;i<2;i++)for(int j=-2;j<2;j++){vec2 s=texture2D(uShade,vUv+(vec2(float(i),float(j))+.5)*uDot).xy;float w=max(1e-4,1.-abs(s.y*32.-d)/(.03+.03*d));sum+=s.x*w;all+=w;}
  vec3 c=texture2D(uSeen,vUv).rgb;float s=sum/all;s=mix(1.,s,uFar.z*(1.-.85*smoothstep(.30,.72,max(c.r,max(c.g,c.b)))));  // What a flame lights directly stays bright
  gl_FragColor=vec4(c*mix(vec3(.10,.05,.03),vec3(1.),s)+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.,1.);
}`;

export class Depth {
  constructor() {
    this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.size = new T.Vector2(); this.plain = new T.MeshBasicMaterial({ side: T.DoubleSide, colorWrite: false });
    this.near = new T.WebGLRenderTarget(1, 1, { depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType), minFilter: T.NearestFilter, magFilter: T.NearestFilter }); this.shade = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false });
    const u = this.u = { uDepth: { value: this.near.depthTexture }, uShade: { value: this.shade.texture }, uSeen: { value: null }, uDot: { value: new T.Vector2() }, uView: { value: new T.Vector4() }, uFar: { value: new T.Vector3() } }, m = (f, more) => { const o = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: u, vertexShader: FULL, fragmentShader: f, depthTest: false, depthWrite: false, toneMapped: false, ...more })); o.frustumCulled = false; return o; };
    this.one = m(SHADE); this.two = m(LAY, { blending: T.NoBlending });
  }
  // What has no body (light, smoke, flames, glass) and the thousands of blades and leaves are left out of the measuring.
  solid(o) { const m = o.material; return o.isMesh && !Array.isArray(m) && !m.transparent && m.depthWrite && !m.isShaderMaterial && m.fog !== false && !(o.isInstancedMesh && (o.userData.full ?? o.count) > 2000) && !o.geometry.isInstancedBufferGeometry; }
  draw(gl, scene, cam, much) {
    gl.getDrawingBufferSize(this.size); const w = Math.max(1, this.size.x >> 1), h = Math.max(1, this.size.y >> 1); if (this.near.width !== w || this.near.height !== h) { this.near.setSize(w, h); this.shade.setSize(w, h); this.u.uSeen.value?.dispose(); this.u.uSeen.value = new T.FramebufferTexture(this.size.x, this.size.y); }
    gl.copyFramebufferToTexture(this.u.uSeen.value);
    const e = cam.projectionMatrix.elements, u = this.u; u.uDot.value.set(1 / w, 1 / h); u.uView.value.set(1 / e[0], 1 / e[5], e[8], e[9]); u.uFar.value.set(cam.near, cam.far, much);
    const hid = []; scene.traverseVisible(o => { if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && !this.solid(o)) hid.push(o); }); for (const o of hid) o.layers.disable(0);  // Layers and not visible, because what hangs on a thing must stay
    const back = scene.background, env = scene.environment, auto = gl.autoClear, shadows = gl.shadowMap.needsUpdate; scene.background = null; scene.overrideMaterial = this.plain; gl.shadowMap.needsUpdate = false;
    try { gl.setRenderTarget(this.near); gl.render(scene, cam); gl.setRenderTarget(this.shade); gl.render(this.one, this.cam); gl.setRenderTarget(null); gl.autoClear = false; gl.render(this.two, this.cam); }
    finally { gl.setRenderTarget(null); gl.autoClear = auto; scene.background = back; scene.environment = env; scene.overrideMaterial = null; gl.shadowMap.needsUpdate = shadows; for (const o of hid) o.layers.enable(0); }
  }
  dispose() { this.u.uSeen.value?.dispose(); this.near.depthTexture.dispose(); this.near.dispose(); this.shade.dispose(); this.plain.dispose(); for (const o of [this.one, this.two]) { o.geometry.dispose(); o.material.dispose(); } }
}
