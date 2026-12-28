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

// The time wheel. Its band carries five thousand years, one stroke for each ten; the last arc is left blank, for the years nobody has written yet.
// Strokes and numerals are cut in the shader, so they stay sharp however close the camera comes.
export const SECTOR = Math.PI * 2 / 11, FIRST = -3000, SPAN = 5000;
export const yearAngle = y => (y - FIRST) / 500 * SECTOR;   // clockwise from the top, in radians
const BAND = { from: .985, to: 1.158 };
function band(tex, years) {
  const m = new THREE.MeshStandardMaterial({ color: '#8d623a', metalness: 1, roughness: .42 });
  m.onBeforeCompile = s => {
    s.uniforms.wear = { value: tex }; s.uniforms.years = { value: years };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vL; uniform sampler2D wear,years; uniform mat3 normalMatrix;
      const float SEC=${SECTOR.toFixed(9)};
      float cutTo(float d,float w){ return 1.-smoothstep(-w*.55,w*.55,d); }
      // signed distance to the nearest engraved edge: negative inside a stroke
      float engraving(vec2 p){
        float lod=clamp(log2(length(fwidth(vL.xy))*3300.),0.,4.); float r=length(p), a=atan(p.y,p.x); a=mod(-a+1.5707963,6.2831853);
        float d=min(abs(r-1.146)-.0014,abs(r-.9975)-.0014); d=min(d,abs(r-1.139)-.0006);
        float cen=SEC/5., dec=cen/10., yrs=a/dec;
        if(yrs<505.||yrs>545.){
          float n=floor(yrs+.5); if(n>549.)n=0.; float off=(yrs-floor(yrs+.5))*dec*r, m10=mod(n,10.), m5=mod(n,5.);
          float len=m10<.5?.046:m5<.5?.034:.022, wid=m10<.5?.0021:m5<.5?.0015:.0011;
          if(n<500.5) d=min(d,max(abs(off)-wid,abs(r-(1.132-len*.5))-len*.5));
          float c=floor(a/cen+.5); if(c>54.5)c=0.; float ca=(a/cen-floor(a/cen+.5))*cen*r;
          if(c<=50.){ vec2 q=vec2(ca/.109+.5,(r-1.0415)/.02725+.5); if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){ vec2 cell=vec2(mod(c,8.),floor(c/8.)); float t=textureLod(years,vec2((cell.x+q.x)/8.,1.-(cell.y+1.-q.y)/7.),lod).r; d=min(d,-(t*255.-128.)/8.*.109/512.); } }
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

// The flame: a small volume of glowing gas, marched through on one card that always faces the camera.
function flame() {
  const u = { time: { value: 0 }, power: { value: 1 }, eye: { value: new V3() }, aspect: { value: 1 }, steps: { value: 34 } };
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `varying vec3 vP; uniform vec3 eye; void main(){ vec3 f=normalize(vec3(eye.x,0.,eye.z)); vec3 r=normalize(cross(vec3(0.,1.,0.),f)); vP=r*position.x*1.5+vec3(0.,position.y*1.7+.62,0.)+f*.3; gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.); }`,
    fragmentShader: `varying vec3 vP; uniform vec3 eye; uniform float time,power; uniform float steps;
      float hash(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      float noise(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
      void main(){ vec3 d=normalize(vP-eye), p=vP-d*.02; float st=.85/steps, glow=0.,core=0.,soot=0.; p+=d*st*fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5);
        for(float i=0.;i<steps;i++){ float y=p.y; if(y>-.02&&y<1.3){ vec3 q=p; float lift=smoothstep(0.,.9,y);
            float s1=noise(vec3(0.,y*1.9-time*1.5,time*.35))-.5, s2=noise(vec3(7.,y*1.9-time*1.5,time*.35))-.5; q.x+=s1*.34*lift; q.z+=s2*.34*lift;
            float n=noise(vec3(q.x*6.,q.y*3.2-time*2.5,q.z*6.))*.65+noise(vec3(q.x*13.,q.y*7.-time*4.4,q.z*13.))*.35;
            float w=.262*pow(clamp(y/.16+.25,0.,1.),.6)*pow(clamp(1.-y/(.92),0.,1.),.82)+.004; float r=length(q.xz)/w; float dens=smoothstep(1.,.25,r+(n-.42)*(.75+1.2*lift));
            glow+=dens*(1.-.45*lift); core+=dens*smoothstep(.75,.0,r)*smoothstep(.72,.05,y); soot+=dens*lift; }
          p+=d*st; }
        glow*=st*7.; core*=st*9.; float a=1.-exp(-glow*1.6);
        vec3 c=mix(vec3(1.,.16,.018),vec3(1.,.46,.09),clamp(glow*.75,0.,1.)); c=mix(c,vec3(1.,.80,.42),clamp(core*.62,0.,1.)); c*=a*(1.5+2.6*clamp(core,0.,1.4)); float base=smoothstep(.0,.13,vP.y);
        gl_FragColor=vec4(c*power*mix(.55,1.,base),a*.75*power); }` });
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
  // The torch grows out of the upper lid: a waisted neck, a bead, and a shallow bowl.
  const torch = new THREE.Group(); torch.position.set(0, 1.33, .1); eye.add(torch);
  turned([[.30, 0], [.235, .055], [.19, .10], [.178, .135], [.2, .158], [.225, .172], [.2, .19], [.182, .21], [.2, .245], [.262, .285], [.318, .315], [.34, .338], [.332, .362], [.3, .366], [.27, .345], [.17, .315], [0, .3]], 90, gold, torch);
  const fire = flame(); fire.mesh.position.set(0, .3, 0); torch.add(fire.mesh);
  const glow = new THREE.PointLight('#ff9a3c', 0, 9, 1.7); glow.position.set(0, .72, .3); torch.add(glow);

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
