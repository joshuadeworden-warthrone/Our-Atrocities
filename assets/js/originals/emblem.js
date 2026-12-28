// The Our Atrocities emblem in three dimensions: the golden eye, the engraved time wheel and the torch.
// The outline is traced from assets/img/logo-still.webp. One unit is 110 of its pixels; the middle of the Earth is the origin.
import * as THREE from '../../vendor/three/three.module.min.js';

const U = 110, V3 = THREE.Vector3;
const line = pts => new THREE.CatmullRomCurve3(pts.map(([x, y]) => new V3(x / U, y / U, 0)), false, 'centripetal');
// The left half, from the corner of the eye to the middle.
const UPPER = {
  out: line([[-239, 0], [-219.5, 11], [-199.5, 25], [-179.5, 43.5], [-159.5, 65], [-139.5, 87], [-119.5, 107], [-99.5, 124], [-79.5, 136], [-59.5, 144.5], [-39.5, 149], [-20, 151], [0, 151.5]]),
  inn: line([[-181.5, 0], [-176, 9], [-159.5, 21], [-139.5, 35], [-119.5, 52], [-97, 74], [-73, 94], [-39.5, 109], [-20, 112.6], [0, 113.5]]),
};
const LOWER = {
  out: line([[-239, 0], [-219.5, -13], [-199.5, -32], [-179.5, -54], [-159.5, -76], [-139.5, -96], [-119.5, -113], [-99.5, -126], [-79.5, -136], [-59.5, -144.5], [-39.5, -152], [-20, -162], [-9, -171], [0, -184]]),
  inn: line([[-181.5, 0], [-176, -9], [-159.5, -27], [-139.5, -47], [-119.5, -64], [-106, -77], [-79.5, -96.5], [-59.5, -106.5], [-39.5, -114], [-18, -119], [0, -121]]),
};

// One lid, made in one piece from corner to corner. `flutes` is how many carved bands run along it.
function lid({ out, inn }, flutes, along, across) {
  const pos = [], shade = [], uv = [], index = [], N = along * 2, ring = across * 2, a = new V3(), b = new V3();
  for (let i = 0; i <= N; i++) {
    const side = i <= along ? -1 : 1, s = i <= along ? i / along : 2 - i / along, q = s * s * (3 - 2 * s) * .35 + s * .65;
    out.getPointAt(q, a); inn.getPointAt(q, b);
    const near = Math.pow(1 - s, 5), tall = .035 + .285 * Math.pow(Math.min(1, s * 1.55), .8) * (1 - .12 * s), carve = Math.min(1, s * 5);
    for (let j = 0; j < ring; j++) {
      const front = j <= across, v = front ? j / across : 2 - j / across, w = 1 - Math.pow(1 - v, 1 + 5 * near);
      const x = b.x + (a.x - b.x) * w, y = b.y + (a.y - b.y) * w, dome = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2 * v - 1), 2.6)), .5);
      const f = v * flutes, k = f - Math.floor(f), lean = Math.pow(k, 1.35), groove = Math.pow(Math.sin(Math.PI * Math.min(1, lean)), .8), edge = Math.min(1, Math.min(v, 1 - v) * 9);
      const z = front ? tall * (.32 + .68 * dome) * (dome > 0 ? 1 : 0) - groove * .062 * carve * edge * (.4 + .6 * s) + .05 * v * s : -.13 * dome * (.3 + .7 * s);
      pos.push(side < 0 ? x : -x, y, z); const open = front ? 1 - .62 * groove * carve * edge : .5; shade.push(open, open, open); uv.push(i / N * 9, v * .7 + (front ? 0 : .3));
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < ring; j++) { const n = (j + 1) % ring, p = i * ring + j, r = i * ring + n, t = p + ring, u = r + ring; index.push(p, r, t, r, u, t); }
  return finish(pos, shade, uv, index);
}
function finish(pos, shade, uv, index) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(shade, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals(); return g;
}
const smooth = (pts, n) => new THREE.CatmullRomCurve3(pts.map(([r, y]) => new V3(r, y, 0)), false, 'centripetal').getSpacedPoints(n).map(p => new THREE.Vector2(Math.max(0, p.x), p.y));

// Fine wear for the metal: soft clouds in red, long hairline scratches in green, grain in blue.
function wear(size = 512) {
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, data = new Uint8Array(size * size * 4), layer = (nx, ny) => { const g = Float32Array.from({ length: nx * ny }, rnd); return (x, y) => { const u = x / size * nx, v = y / size * ny, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b), at = (p, q) => g[(q % ny) * nx + p % nx]; return (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t; }; };
  const c1 = layer(6, 6), c2 = layer(17, 17), c3 = layer(48, 48), h1 = layer(5, 256), h2 = layer(11, 512);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const k = (y * size + x) * 4; data[k] = 255 * (c1(x, y) * .5 + c2(x, y) * .32 + c3(x, y) * .18); data[k + 1] = 255 * (h1(x, y) * .5 + h2(x, y) * .5); data[k + 2] = 255 * rnd(); data[k + 3] = 255; }
  const t = new THREE.DataTexture(data, size, size); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}

// Gold with wear. The wear only changes how sharp the reflections are and tips them by a hair.
function metal(tex, color, rough, extra = {}) {
  const m = new THREE.MeshStandardMaterial({ color, metalness: 1, roughness: rough, vertexColors: true, side: THREE.DoubleSide, ...extra });
  m.onBeforeCompile = s => {
    s.uniforms.wear = { value: tex };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvW=uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vW; uniform sampler2D wear;')
      .replace('#include <roughnessmap_fragment>', `vec4 w1=texture2D(wear,vW),w2=texture2D(wear,vW*5.3+.37); float roughnessFactor=roughness*(.72+.42*w1.r+.22*w2.g);`)
      .replace('#include <normal_fragment_maps>', `{ float near=clamp(1.-length(fwidth(vW))*14.,0.,1.); normal=normalize(normal+(vec3(w1.r,texture2D(wear,vW+vec2(.31,.17)).r,.5)-.5)*.075+(vec3(w2.r,texture2D(wear,vW*5.3+vec2(.71,.13)).r,.5)-.5)*.045*near); }`);
  };
  return m;
}

// The time wheel. Its band carries fifty-six centuries, one stroke for each ten years, and closes on itself: after our own century comes 3500 BCE again.
// Strokes and numerals are cut in the shader, so they stay sharp however close the camera comes.
export const FIRST = -3500, SPAN = 5600, CENTURY = Math.PI * 2 / 56;
export const yearAngle = y => (y - FIRST) / 100 * CENTURY;   // clockwise from the top, in radians
const BAND = { from: .985, to: 1.158 };
function band(tex, years) {
  const m = new THREE.MeshStandardMaterial({ color: '#8d623a', metalness: 1, roughness: .42 });
  m.onBeforeCompile = s => {
    s.uniforms.wear = { value: tex }; s.uniforms.years = { value: years };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vL; uniform sampler2D wear,years; uniform mat3 normalMatrix;
      const float CEN=${CENTURY.toFixed(9)};
      float cutTo(float d,float w){ return 1.-smoothstep(-w*.55,w*.55,d); }
      // signed distance to the nearest engraved edge: negative inside a stroke
      float engraving(vec2 p){
        float lod=clamp(log2(length(fwidth(vL.xy))*3300.),0.,4.); float r=length(p), a=atan(p.y,p.x); a=mod(-a+1.5707963,6.2831853);
        float d=min(abs(r-1.146)-.0014,abs(r-.9975)-.0014); d=min(d,abs(r-1.139)-.0006);
        float cen=CEN, dec=cen/10., yrs=a/dec;
        {
          float n=floor(yrs+.5); if(n>559.)n=0.; float off=(yrs-floor(yrs+.5))*dec*r, m10=mod(n,10.), m5=mod(n,5.);
          float len=m10<.5?.046:m5<.5?.034:.022, wid=m10<.5?.0021:m5<.5?.0015:.0011;
          d=min(d,max(abs(off)-wid,abs(r-(1.132-len*.5))-len*.5));
          float c=floor(a/cen+.5); if(c>55.5)c=0.; float ca=(a/cen-floor(a/cen+.5))*cen*r;
          { vec2 q=vec2(ca/.109+.5,(r-1.0415)/.02725+.5); if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){ vec2 cell=vec2(mod(c,8.),floor(c/8.)); float t=textureLod(years,vec2((cell.x+q.x)/8.,1.-(cell.y+1.-q.y)/7.),lod).r; d=min(d,-(t*255.-128.)/8.*.109/512.); } }
        }
        return d;
      }
      float depthAt(vec2 p,float soft){ return cutTo(engraving(p),soft); }`)
      .replace('#include <roughnessmap_fragment>', `float rr=length(vL.xy),ang=atan(vL.y,vL.x); vec4 w1=texture2D(wear,vec2(ang*2.,rr*3.)),w2=texture2D(wear,vL.xy*2.7);
        float px=length(fwidth(vL.xy)), soft=max(.0007,px*1.0), cut=vL.z>.0?depthAt(vL.xy,soft):0.;
        float roughnessFactor=mix(roughness*(.7+.5*w2.r+.25*w1.g),.3,cut);
        diffuseColor.rgb=mix(diffuseColor.rgb*(.82+.34*w2.r),vec3(1.,.83,.55),cut);`)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=mix(metalness,.45,cut);')
      .replace('#include <normal_fragment_maps>', `if(vL.z>.0){ float e=max(.0006,px*.9); float hx=depthAt(vL.xy+vec2(e,0.),soft)-depthAt(vL.xy-vec2(e,0.),soft), hy=depthAt(vL.xy+vec2(0.,e),soft)-depthAt(vL.xy-vec2(0.,e),soft);
        vec2 g=vec2(hx,hy)/(2.*e)*.0013*clamp(.003/px,0.,1.); g+=(texture2D(wear,vL.xy*2.7+vec2(.004,0.)).rr-w2.rr)*.06; normal=normalize(normal+normalize(normalMatrix*vec3(1.,0.,0.))*g.x+normalize(normalMatrix*vec3(0.,1.,0.))*g.y); }`);
  };
  return m;
}

// The flame of the emblem: the curled red tongues and gold lines of assets/img/logo-flame.webp, traced as curves and set in motion.
// A tongue is a curve with a half-width at every point, a line of gold is a curve with a strength. x and y are in points of the traced picture.
const TONGUES = [
  [[470, 985, 190], [470, 850, 150], [520, 740, 100], [560, 660, 30]],
  [[690, 985, 95], [790, 885, 92], [838, 785, 54], [846, 705, 22], [822, 640, 2]],
  [[560, 985, 175], [610, 830, 176], [668, 700, 158], [676, 560, 134], [622, 455, 112], [570, 372, 78], [580, 300, 56], [630, 246, 30], [712, 224, 2]],
  [[385, 985, 118], [342, 860, 96], [348, 770, 88], [402, 690, 74], [462, 625, 52], [508, 566, 30], [502, 518, 16], [455, 488, 2]],
  [[420, 985, 84], [352, 900, 62], [318, 830, 36], [312, 760, 16], [336, 690, 2]],
  [[512, 985, 112], [552, 868, 98], [640, 782, 76], [738, 722, 46], [792, 650, 20], [800, 570, 2]],
  [[660, 985, 74], [738, 895, 60], [812, 836, 36], [846, 770, 16], [848, 700, 2]],
];
const LINES = [
  [[478, 930, .5], [462, 830, .55], [490, 735, .6], [570, 668, .75], [680, 638, 1], [738, 582, 1], [738, 515, .8], [672, 446, .7], [600, 398, .8], [568, 340, .8], [592, 282, .6], [654, 240, .25]],
  [[540, 940, 1.7], [556, 850, 1.6], [606, 785, 1.35], [694, 750, 1], [766, 694, .7], [797, 600, .3]],
  [[452, 930, .8], [378, 842, .85], [340, 790, .8], [352, 715, .5], [410, 635, .3]],
  [[452, 690, .3], [506, 616, .6], [532, 552, .45], [500, 508, .2]],
  [[642, 930, .8], [706, 856, .95], [788, 822, .7], [834, 764, .5], [846, 700, .25]],
  [[716, 402, .1], [782, 480, .32], [814, 570, .3], [806, 660, .2]],
];
function flame() {
  const u = { time: { value: 0 }, power: { value: 1 }, eye: { value: new V3() } }, at = ([x, y, w]) => [(x - 562) * .00116, (900 - y) * .00116, w];
  // each curve becomes short straight pieces, close enough together that no corner shows
  const pieces = (c, n, scale) => { const k = new THREE.CatmullRomCurve3(c.map(q => { const [x, y, w] = at(q); return new V3(x, y, w * scale * .01); }), false, 'centripetal'); return k.getPoints(n).map(v => v.setZ(v.z * 100)); };
  const list = p => p.map(v => `vec3(${v.x.toFixed(4)},${v.y.toFixed(4)},${Math.max(0, v.z).toFixed(4)})`).join(','), N = 16, L = 24, body = TONGUES.map(c => pieces(c, N, .00116)), lines = LINES.map(c => pieces(c, L, 1));
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec2 vP; uniform vec3 eye; void main(){ vec3 f=normalize(vec3(eye.x,0.,eye.z)), r=normalize(cross(vec3(0.,1.,0.),f)); vP=vec2(position.x*1.7,position.y*1.7+.5); gl_Position=projectionMatrix*modelViewMatrix*vec4(r*vP.x+vec3(0.,vP.y,0.)+f*.1,1.); }',
    fragmentShader: `varying vec2 vP; uniform float time,power;
      const vec3 B[${body.length * (N + 1)}]=vec3[](${body.map(list).join(',')}); const vec3 G[${lines.length * (L + 1)}]=vec3[](${lines.map(list).join(',')});
      float hash(vec2 p){ p=fract(p*vec2(.3183,.3671)+.1); p*=17.; return fract(p.x*p.y*(p.x+p.y)); }
      float noise(vec2 x){ vec2 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
      void main(){
        // the fire leans, curls and licks; the foot stays in the bowl
        float up=smoothstep(.0,.85,vP.y), t=time; vec2 p=vP;
        p.x+=up*(.050*sin(vP.y*5.2-t*2.6)+.022*sin(vP.y*11.-t*4.7+1.)+.030*sin(t*.9)); p.y*=1.+up*(.045*sin(t*1.7)+.03*sin(t*3.9+vP.x*4.));
        p+=(vec2(noise(vP*7.-vec2(0.,t*2.2)),noise(vP*7.+vec2(9.,-t*2.2)))-.5)*(.012+.030*up);
        float px=length(fwidth(vP))*.9+.002; vec3 col=vec3(0.); float a=0.;
        for(int k=0;k<${body.length};k++){
          float d=1e3,w=0.,side=0.,run=0.;
          for(int i=0;i<${N};i++){ vec3 q=B[k*${N + 1}+i],r=B[k*${N + 1}+i+1]; vec2 e=r.xy-q.xy; float h=clamp(dot(p-q.xy,e)/dot(e,e),0.,1.); vec2 g=p-q.xy-e*h; float rad=mix(q.z,r.z,h), l=length(g)-rad; if(l<d){ d=l; w=rad; side=(e.x*g.y-e.y*g.x)/(length(e)*max(rad,1e-3)); run=(float(i)+h)/${N}.; } }
          float soft=px+.006+.012*up, on=smoothstep(soft,-soft,d); if(on<=0.) continue;
          float deep=clamp(-d/max(w,.02),0.,1.), lick=noise(vec2(side*2.+float(k)*7.,run*7.-t*2.4)), heat=smoothstep(.75,.0,run);
          vec3 c=mix(vec3(.050,.0004,.001),vec3(.40,.0035,.002),smoothstep(.0,.62,deep)*(.62+.6*lick));
          c+=vec3(.62,.040,.002)*pow(deep,1.8)*heat*(.40+.6*lick);
          c+=vec3(.34,.012,.012)*exp(-pow((deep-.10)/.055,2.))*smoothstep(-.2,-.9,side)*.8;   // the lit edge of a fold
          col=mix(col,c,on); a=max(a,on); }
        float gold=0.,halo=0.;
        for(int k=0;k<${lines.length};k++){ float d=1e3,w=0.,run=0.;
          for(int i=0;i<${L};i++){ vec3 q=G[k*${L + 1}+i],r=G[k*${L + 1}+i+1]; vec2 e=r.xy-q.xy; float h=clamp(dot(p-q.xy,e)/dot(e,e),0.,1.), l=length(p-q.xy-e*h); if(l<d){ d=l; w=mix(q.z,r.z,h); run=(float(i)+h)/${L}.; } }
          float pulse=.72+.5*noise(vec2(run*6.-t*2.1,float(k)*5.)); float ends=smoothstep(1.,.72,run); gold+=w*pulse*(.35+.65*ends)*exp(-pow(d/((.0045+.0062*w)*(.45+.55*ends)),2.)); halo+=w*pulse*exp(-d/(.030+.022*w)); }
        float foot=exp(-dot((p-vec2(-.01,.06))*vec2(1.,.75),(p-vec2(-.01,.06))*vec2(1.,.75))/.009);
        col+=a*(vec3(.62,.045,.002)*halo*.75+vec3(2.0,.74,.13)*gold+vec3(1.9,.70,.05)*foot*(.75+.3*noise(vec2(t*3.,2.))));
        float base=smoothstep(-.035,.03,vP.y); gl_FragColor=vec4(col*a*base*power*1.1,a*base*min(1.,power*1.5)); }` });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); mesh.frustumCulled = false; mesh.renderOrder = 5; return { mesh, u };
}

// The room the gold reflects: dark, with a few soft lamps. Gold looks like gold only when it has something to mirror.
export function room(renderer) {
  const s = new THREE.Scene(), box = new THREE.BoxGeometry(1, 1, 1), bin = [box];
  const add = (x, y, z, sx, sy, sz, c, p) => { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(p), side: THREE.DoubleSide }); bin.push(m); const o = new THREE.Mesh(box, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.lookAt(0, 0, 0); s.add(o); };
  const shell = new THREE.MeshBasicMaterial({ color: '#3a2c1f', side: THREE.BackSide }); bin.push(shell); const big = new THREE.Mesh(box, shell); big.scale.setScalar(30); s.add(big);
  add(-1, 9, 6, 13, 5, .1, '#ffeacb', 3.6); add(-9, 2.5, 5, 2.4, 8, .1, '#ffe0b4', 3.8); add(9.5, 1, 3.5, 1.4, 9, .1, '#d5e0ff', 2.6); add(4.5, 5, 9, 2.4, 2.4, .1, '#fff3e0', 5.5);
  add(0, -9, 4, 14, 4, .1, '#b0703a', 1.1); add(0, 1.5, 13, 9, .8, .1, '#fff0d8', 2); add(-5, -4, 10, 1.4, 5, .1, '#ffd9a6', 1.7); add(6, -5, 8, 3, 1.2, .1, '#ffd2a0', 1.2);
  const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromScene(s, .012, .1, 60); pm.dispose(); bin.forEach(x => x.dispose()); return rt;
}

export async function emblem(renderer, base, light) {
  const bin = [], keep = x => { bin.push(x); return x; }, group = new THREE.Group(), tex = keep(wear());
  const years = keep(await new THREE.TextureLoader().loadAsync(base + 'assets/originals/wheel-years.webp')); years.generateMipmaps = true; years.anisotropy = 8;
  const gold = keep(metal(tex, '#ffcf8c', .33)), dark = keep(metal(tex, '#a97a48', .38)), eye = new THREE.Group(), q = light ? .6 : 1;
  const mesh = (g, m, parent = eye) => { const o = new THREE.Mesh(keep(g), m); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  mesh(lid(UPPER, 4, Math.round(150 * q), Math.round(72 * q)), gold); mesh(lid(LOWER, 3, Math.round(150 * q), Math.round(60 * q)), gold);

  const turned = (pts, n, m, parent, seg = Math.round(160 * q)) => { const g = new THREE.LatheGeometry(smooth(pts, n), seg), c = new Float32Array(g.attributes.position.count * 3).fill(1); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return mesh(g, m, parent); };
  // The torch grows out of the upper lid as in the emblem: a low collar, a groove, and a round rim that holds the fire.
  const torch = new THREE.Group(); torch.position.set(0, 1.33, .1); eye.add(torch);
  turned([[.40, -.03], [.335, .005], [.296, .035], [.284, .06], [.300, .078], [.306, .098], [.294, .116], [.286, .124], [.322, .136], [.362, .16], [.376, .19], [.364, .222], [.330, .243], [.292, .24], [.255, .215], [.15, .19], [0, .18]], 90, gold, torch);
  const fire = flame(); fire.mesh.position.set(0, .215, 0); torch.add(fire.mesh);
  const glow = new THREE.PointLight('#ff7a2c', 0, 9, 1.7); glow.position.set(0, .58, .42); torch.add(glow);

  // The wheel, seen from the front: gold rims, a bronze band between them, a bevel falling away to the Earth.
  const wheel = new THREE.Group(); wheel.position.z = -.03;
  const ring = pts => { const n = Math.round((light ? 256 : 420)), p = [], c = [], uv = [], ix = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2; pts.forEach(([r, z], j) => { p.push(Math.cos(a) * r, Math.sin(a) * r, z); c.push(1, 1, 1); uv.push(i / n * 14, j / pts.length * .5); }); } const m = pts.length; for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const k = i * m + j; ix.push(k, k + m, k + 1, k + 1, k + m, k + m + 1); } return finish(p, c, uv, ix); };
  const bead = (r, w, z) => Array.from({ length: 13 }, (_, i) => { const t = Math.PI * (1 - i / 12); return [r + Math.cos(t) * w, z + Math.sin(t) * w * .9]; });
  mesh(ring([...bead(1.182, .024, .01), [1.206, -.16]]), gold, wheel); mesh(ring([[.93, -.17], [.945, -.05], ...bead(.968, .017, .004)]), dark, wheel); mesh(ring([[.905, -.19], ...bead(.925, .014, -.045)]), gold, wheel);
  const plate = new THREE.RingGeometry(BAND.from, BAND.to, light ? 256 : 420, 2), pm = keep(band(tex, years)); mesh(plate, pm, wheel).position.z = .003; plate.translate(0, 0, .0001);
  mesh(ring([[1.2, -.16], [.905, -.19]]), dark, wheel);
  group.add(eye, wheel);
  return { group, eye, wheel, torch, fire, glow, gold, dispose() { bin.forEach(x => x.dispose()); fire.mesh.geometry.dispose(); fire.mesh.material.dispose(); } };
}
