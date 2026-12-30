// The three familiars as pictures: a cat, an owl and a raven that keep someone company beside the altar. Fetched only when a visitor has chosen one.
// Their shapes are ours (scripts/make_familiars.py). Fur is tens of thousands of single hairs over a thin undercoat, plumage is more than a thousand single feathers, and both are drawn by the graphics card.
// They stand behind the altar and never on it, so they are never in the way of what someone lays down. They need nothing: no food, no visits, no care, and they never leave by themselves.
import * as T from 'three';
import { M, mat, worn } from './things.js';
import { shade } from './effects.js';

const KIND = { cat: 0, owl: 1, raven: 2 }, SHELLS = { low: 0, balanced: 2, high: 4 }, HAIRS = { low: 7000, balanced: 20000, high: 50000 }, box = (w, h, d, m, x = 0, y = 0, z = 0) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d).translate(x, y, z), m); b.castShadow = b.receiveShadow = true; return b; };
// Coats and plumages, as they occur in nature: two main colors, the color of the marks, how strong the marks are, how much is white, the eye.
export const COATS = {
  cat: { black: [0x0f1013, 0x17181c, 0x050506, .0, 0, 0xc79a2c], tabby: [0x7b6d5b, 0xa39680, 0x1f1a15, 1, 0, 0x8fa046], ginger: [0xa85a22, 0xd08f4e, 0x7a3510, .8, .0, 0xc98d2e], tuxedo: [0x0f1012, 0x17171a, 0x050506, .0, 1, 0x93a653] },
  owl: { brown: [0x7a5230, 0xc7a67c, 0x2a190d, 1, 0, 0x140a05], gray: [0x77726a, 0xc2bdb2, 0x25211d, 1, 0, 0x140a05], white: [0xd9d5cb, 0xefece4, 0x4a443c, .4, 1, 0xd9a21c] },
  raven: { black: [0x0d0e12, 0x15171c, 0x040405, 0, 0, 0x3c2616], brown: [0x2c1f16, 0x3a2a1d, 0x0e0906, 0, 0, 0x2a1a10], white: [0xcfc9bd, 0xe4dfd4, 0xa59d8f, 0, 1, 0x7c93a6] }
};
const files = new Map(), HERE = new URL(import.meta.url).search;
function open(name) {  // One file for one animal, kept after the first time
  if (!files.has(name)) files.set(name, (async () => {
    const r = await fetch(new URL(`../../sanctuary/familiars/${name}.bin${HERE}`, import.meta.url)); if (!r.ok) throw new Error(r.status); const b = await r.arrayBuffer(), u = new Uint8Array(b), end = u.indexOf(10), h = JSON.parse(new TextDecoder().decode(u.subarray(0, end))); let at = end + 1;
    const n = h.corners, c = b.slice(at, at += n * 18), f = b.slice(at, at += h.feathers * 16), t = new Uint16Array(b.slice(at, at + h.faces * 6)), dv = new DataView(c), df = new DataView(f), P = (d, i, k) => h.lo[k] + d.getUint16(i + k * 2, true) / 65535 * h.size[k];
    const p = new Float32Array(n * 3), nn = new Int8Array(n * 4), o = new Uint8Array(n * 4), k = new Uint8Array(n * 4), w = new Int8Array(n * 4);
    for (let i = 0, j = 0; i < n; i++, j += 18) for (let q = 0; q < 4; q++) { if (q < 3) { p[i * 3 + q] = P(dv, j, q); nn[i * 4 + q] = dv.getInt8(j + 6 + q); } o[i * 4] = dv.getUint8(j + 9); k[i * 4 + q] = dv.getUint8(j + 10 + q); w[i * 4 + q] = dv.getInt8(j + 14 + q); }
    const m = h.feathers, fp = new Float32Array(m * 3), fn = new Int8Array(m * 4), fd = new Int8Array(m * 4), fs = new Float32Array(m * 4);
    for (let i = 0, j = 0; i < m; i++, j += 16) { for (let q = 0; q < 3; q++) { fp[i * 3 + q] = P(df, j, q); fn[i * 4 + q] = df.getInt8(j + 6 + q); fd[i * 4 + q] = df.getInt8(j + 9 + q); } fs.set([df.getUint8(j + 12) / 255 * .3, df.getUint8(j + 13) / 255 * .3, df.getUint8(j + 14), df.getUint8(j + 15) / 255], i * 4); }
    return { h, t, p, n: nn, o, k, w, fp, fn, fd, fs };
  })().catch(e => { files.delete(name); throw e; })); return files.get(name);
}

const NOISE = `float h3(vec3 p){p=fract(p*.3183+vec3(.71,.113,.419));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
// Everything moves by the same rule: the head turns about its neck, the tail stirs toward its tip, the chest rises and falls.
const POSE = `uniform vec3 uPivot,uHead;uniform vec4 uMove;
mat3 about(float h){h=min(1.,h*1.1);float a=uHead.x*h,b=uHead.y*h,c=uHead.z*h,ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b),cc=cos(c),sc=sin(c);return mat3(ca,0.,-sa,0.,1.,0.,sa,0.,ca)*mat3(1.,0.,0.,0.,cb,sb,0.,-sb,cb)*mat3(cc,sc,0.,-sc,cc,0.,0.,0.,1.);}
vec3 pose(vec3 p,vec3 n,float h,float t){p+=n*uMove.x*.0022*smoothstep(.03,.09,p.y)*(1.-h);p=about(h)*(p-uPivot)+uPivot+vec3(0.,-uMove.z*.018*h,0.);float k=t*t;return p+vec3(uMove.y*.012,abs(uMove.y)*.012+max(uMove.y,0.)*.010,uMove.y*.016)*k;}
`;
const COAT = `uniform vec3 uA,uB,uC;uniform vec4 uCoat;uniform mat3 uTurn;uniform vec3 uFace;
vec3 coat(vec3 p,float tail){ // uCoat: marks, white, which animal, curled up
  vec3 q=(p-uFace)*uTurn;float head=1.-smoothstep(.05,.062,length(q*vec3(1.,1.1,1.)));float n=n3(p*62.),f=n3(p*21.+3.);
  float along=uCoat.w>.5?atan(p.x,-p.z)*.105+length(p.xz)*.22:p.y*.92-p.z*.55-abs(p.x)*.32;float s=sin(along*232.+f*4.6+n*1.4);float bars=smoothstep(.12,.62,s);
  bars=mix(bars,smoothstep(.1,.55,sin(tail*46.+n)),step(.03,tail));
  float brow=smoothstep(.2,.7,sin(abs(q.x)*620.+q.y*60.-.6))*smoothstep(.012,.02,q.y)*smoothstep(.04,.012,abs(q.x)),cheek=smoothstep(.25,.7,sin(q.y*430.+abs(q.x)*200.))*smoothstep(.023,.03,abs(q.x))*smoothstep(.02,.004,q.y);bars=mix(bars,max(brow,cheek),head);
  float belly=uCoat.w>.5?0.:smoothstep(.02,.055,p.z)*smoothstep(.035,.012,abs(p.x))*smoothstep(.09,.16,p.y)*(1.-head);float muzzle=smoothstep(.026,.015,length((q-vec3(0.,-.02,.043))*vec3(1.,1.,.8)));
  vec3 c=mix(uA,uB,clamp(f*.7+max(belly,muzzle)*.6*uCoat.x,0.,1.));c=mix(c,uC,bars*uCoat.x*(1.-belly*.8)*(1.-muzzle)*.86);
  float bib=max(max(belly,smoothstep(.0,.012,.024+n*.012-length((q-vec3(0.,-.026,.04))*vec3(.9,.8,.7)))),max(smoothstep(.052,.040,p.y+n*.012)*smoothstep(.03,.045,uCoat.w>.5?0.:p.z)*step(tail,.02),uCoat.w>.5?smoothstep(.026,.02,p.y)*step(tail,.02):0.));
  float blaze=smoothstep(.006,.002,abs(q.x)-.002+max(q.y,0.)*.12)*smoothstep(.03,.0,q.y)*head*step(.02,q.z);c=mix(c,vec3(.78,.75,.70),uCoat.y*clamp(bib+blaze,0.,1.));
  return c;}
`;
const HEADS = `attribute vec4 aKind;attribute vec4 aWay;attribute vec4 aOpen;varying vec3 vRest;varying vec4 vKind;varying float vOpen,vBare;
`;
const soft = m => { m.alphaToCoverage = true; return Object.assign(m, { blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.ZeroFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor }); };  // Soft edges, while the picture itself stays solid, so that the page never shines through the fur
function skin(own, kind, shells) {  // The body itself, or with shells the fur over it
  const m = new T.MeshStandardMaterial({ roughness: kind ? .8 : .78, metalness: 0, envMapIntensity: .8 }); if (shells) soft(m);
  m.onBeforeCompile = s => { Object.assign(s.uniforms, own);
    s.vertexShader = HEADS + (shells ? 'attribute float aShell;varying float vShell;' : '') + POSE + s.vertexShader.replace('#include <beginnormal_vertex>', `vec3 objectNormal=about(aKind.x)*normal;`)
      .replace('#include <begin_vertex>', `vRest=position;vKind=aKind;vOpen=aOpen.x;vBare=aWay.w;vec3 at=position;${shells ? 'vShell=aShell;float len=aKind.w*.0062;at+=(normal*(aShell*.86)+aWay.xyz*aShell*aShell*.9)*len;objectNormal=objectNormal;' : ''}vec3 transformed=pose(at,normal,aKind.x,aKind.y);`);
    s.fragmentShader = `varying vec3 vRest;varying vec4 vKind;varying float vOpen,vBare;${shells ? 'varying float vShell;' : ''}` + NOISE + COAT + s.fragmentShader.replace('#include <color_fragment>', `float a=smoothstep(.44,.56,vKind.z),b=smoothstep(.44,.56,vBare);vec3 c=coat(vRest,vKind.y);
      ${shells ? `if(vKind.w<.06)discard;float strand=h3(floor(vRest*880.)),thin=n3(vRest*300.);float keep=(strand*.72+thin*.42)-vShell*(.92);if(keep<.0)discard;c*=mix(.42,1.16,vShell)*.96;diffuseColor.a=smoothstep(0.,.12,keep);`
    : kind ? `c=mix(uA,uB,.45)*.6;${kind === 1 ? 'c=mix(c,uB*.9,step(.25,vRest.y)*step(.03,vRest.z));' : ''}vec3 horn=uCoat.y>.5&&uCoat.z>1.5?vec3(.40,.29,.24):${kind === 1 ? 'vec3(.46,.38,.22)' : 'vec3(.016,.015,.017)'};horn*=.8+.4*n3(vRest*vec3(180.,500.,180.));vec3 claw=${kind === 1 ? 'mix(c,vec3(.05,.042,.036),smoothstep(.004,-.004,vRest.y))' : 'horn'};c=mix(mix(c,claw,b),horn,a);`
      : `c*=.62+.3*n3(vRest*420.);c=mix(c,mix(vec3(.36,.17,.13),c,uCoat.x>.0||uCoat.y>.5?.25:.72),b);c=mix(c,uCoat.y>.5||uCoat.x>.0?vec3(.40,.17,.14):vec3(.035,.026,.024),a);`}
      diffuseColor.rgb=c*mix(.34,1.,vOpen);`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${shells ? '' : `roughnessFactor=mix(roughnessFactor,${kind === 2 ? '.34' : '.42'},max(a,${kind ? 'b' : '0.'}));`}`); };
  m.customProgramCacheKey = () => `familiar-${kind}-${+!!shells}`; return m;
}
// The cat's coat: single hairs that grow out of the skin, bend over the way the fur lies there, and gather into locks. Each has one color of its own, taken where it is rooted, so that stripes have the ragged edge they have in life.
function hairs(d, own, count, asleep) {
  let q = 7; const rnd = () => ((q = Math.imul(q ^ q >>> 15, 1 | q) + 0x6D2B79F5 | 0, ((q ^ q >>> 14) >>> 0) / 4294967296)), F = d.t.length / 3, sum = new Float32Array(F), A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3(), long = k => .0022 + .0345 * k ** 1.25; let all = 0;
  for (let i = 0; i < F; i++) { const [a, b, c] = d.t.subarray(i * 3, i * 3 + 3), k = (d.k[a * 4 + 3] + d.k[b * 4 + 3] + d.k[c * 4 + 3]) / 765; A.fromArray(d.p, a * 3); B.fromArray(d.p, b * 3).sub(A); C.fromArray(d.p, c * 3).sub(A); if (k > .05) all += B.cross(C).length() / Math.sqrt(long(k)) * (1 + d.k[a * 4] / 255 * 1.8); sum[i] = all; }
  const [ex, ey, ez, er] = d.h.eyes, bare = [-1, 1].map(s => new T.Vector3(s * ex, ey, ez).applyMatrix3(new T.Matrix3().set(...d.h.turn)).add(A.set(...d.h.pivot)));
  const at = new Float32Array(count * 3), out = new Int8Array(count * 4), way = new Int8Array(count * 4), of = new Float32Array(count * 4);
  const clear = (i, L) => { if (asleep) return 1; let m = 1; for (const e of bare) for (const k of [0, .5, 1]) m = Math.min(m, T.MathUtils.smoothstep(e.distanceTo(A.fromArray(at, i * 3).addScaledVector(B.fromArray(way, i * 4), L * k / 127)), er * (k ? 1.05 : 1.1), er * 1.6)); return m; };  // No hair lies over an open eye
  for (let i = 0; i < count; i++) {
    const want = (i + rnd()) / count * all; let lo = 0, hi = F - 1; while (lo < hi) { const m = lo + hi >> 1; if (sum[m] < want) lo = m + 1; else hi = m; }
    let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const c = d.t.subarray(lo * 3, lo * 3 + 3), w = [1 - u - v, u, v], mix = (a, n, o) => w[0] * a[c[0] * n + o] + w[1] * a[c[1] * n + o] + w[2] * a[c[2] * n + o];
    for (let j = 0; j < 3; j++) { at[i * 3 + j] = mix(d.p, 3, j); out[i * 4 + j] = mix(d.n, 4, j); way[i * 4 + j] = mix(d.w, 4, j); } out[i * 4 + 3] = mix(d.k, 4, 0) / 2; way[i * 4 + 3] = mix(d.o, 4, 0) / 2; const L = long(mix(d.k, 4, 3) / 255) * (.7 + .6 * rnd()); of.set([L * clear(i, L), mix(d.k, 4, 1) / 255, rnd(), rnd()], i * 4);
  }
  // Asleep, the lids are covered as well. These hairs draw back when the cat opens its eyes to look up.
  if (asleep) for (let i = 0, N = count >> 5; i < N; i++) {
    const s = i % 2 ? 1 : -1, M4 = new T.Matrix4().makeRotationFromEuler(new T.Euler(-.08, s * .34, s * .2)), turn = new T.Matrix3().set(...d.h.turn), x = rnd() * 1.9 - .95, y = rnd() * 1.9 - .95, z = Math.sqrt(Math.max(0, 1 - x * x - y * y)), j = i * 32 + 5, slit = -.41 - .42 * x * x; if (z < .1 || j >= count) continue;
    const n = new T.Vector3(x, y, z), way_ = new T.Vector3(x * .7, y > slit ? .55 : -.8, 0).addScaledVector(n, -(x * x * .7 + y * (y > slit ? .55 : -.8))).normalize(); for (const v of [n, way_]) v.applyMatrix4(M4).applyMatrix3(turn); A.copy(n).multiplyScalar(er).add(B.set(s * ex, ey, ez).applyMatrix3(turn)).add(C.set(...d.h.pivot)).toArray(at, j * 3);
    for (const [a, v] of [[out, n], [way, way_]]) { a[j * 4] = v.x * 127; a[j * 4 + 1] = v.y * 127; a[j * 4 + 2] = v.z * 127; } way[j * 4 + 3] = 50; of.set([Math.abs(y - slit) < .07 ? 0 : .0042, 0, rnd(), 2 + rnd()], j * 4);
  }
  const g = new T.InstancedBufferGeometry(), R = 4, p = [], t = []; for (let j = 0; j < R; j++) p.push(-1, j / R, 0, 1, j / R, 0); p.push(0, 1, 0); for (let j = 0; j < R - 1; j++) { const a = j * 2; t.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } t.push(R * 2 - 2, R * 2 - 1, R * 2);
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(p.map((_, i) => +(i % 3 === 2)), 3)); g.setIndex(t); g.instanceCount = count; const put = (n, a, size, norm) => g.setAttribute(n, new T.InstancedBufferAttribute(a, size, norm)); put('iAt', at, 3); put('iOut', out, 4, true); put('iWay', way, 4, true); put('iHair', of, 4);
  const m = new T.MeshStandardMaterial({ roughness: .62, metalness: 0, side: T.DoubleSide, envMapIntensity: .7 }), thick = { value: new T.Vector2(.0005, .001) };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, own, { uThick: thick });
    s.vertexShader = `attribute vec3 iAt;attribute vec4 iOut,iWay,iHair;uniform vec2 uThick;uniform vec3 uEye;varying vec3 vCoat,vLie;varying vec3 vHair;` + NOISE + COAT + POSE + s.vertexShader.replace('#include <beginnormal_vertex>', `
      float u=position.x,v=position.y,head=max(0.,iOut.w*2.),L=iHair.x*(iHair.w>1.5?1.-smoothstep(.02,.2,uEye.x):1.),chance=fract(iHair.w);vec3 n=normalize(iOut.xyz),d=normalize(iWay.xyz+vec3(1e-4)),side=cross(n,d);
      float lock=n3(iAt*vec3(150.,95.,150.)),part=n3(iAt*vec3(150.,95.,150.)+31.),wild=step(.93,chance);  // Neighbors share a lock and so lean the same way; a few hairs go their own
      vec3 lean=side*((lock-.5)*.95+(iHair.z-.5)*.34+(chance-.5)*wild*.8)+n*((part-.5)*.30+wild*.16);float rise=.46+.12*chance;
      vec3 at=iAt+n*.0007+(d*(.35*v+.65*v*v*(1.6-.6*v))+n*(rise*v-.30*v*v)+lean*v*v+vec3(0.,-.10,0.)*v*v)*L;vec3 dir=normalize(d*(.35+2.08*v-1.17*v*v)+n*(rise-.60*v)+lean*2.*v);
      vHair=vec3(v,iHair.z,max(0.,iWay.w*2.));vCoat=coat(iAt,iHair.y);vec3 objectNormal=about(head)*normalize(n+side*(chance-.5)*.7-dir*dot(n,dir)*.8);vec3 lay=about(head)*dir;`)
      .replace('#include <begin_vertex>', `vec3 transformed=pose(at,n,head,iHair.y);`)
      .replace('#include <project_vertex>', `#include <project_vertex>\nvLie=normalize((modelViewMatrix*vec4(lay,0.)).xyz);float wide=clamp(-mvPosition.z*uThick.y,uThick.x,.0018)*(1.-.45*step(L,.008));vec2 across=vec2(-vLie.y,vLie.x);mvPosition.xy+=across/max(length(across),.05)*u*.5*wide*(1.-.75*v*v);gl_Position=projectionMatrix*mvPosition;`);
    s.fragmentShader = `varying vec3 vCoat,vLie,vHair;uniform vec3 uA,uB,uC;uniform vec4 uCoat;\n` + s.fragmentShader.replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
      // Light runs along a hair and not across it, which is what makes a coat gleam in bands
      void RE_Direct_Hair(const in IncidentLight l,const in vec3 gp,const in vec3 gn,const in vec3 gv,const in vec3 gc,const in PhysicalMaterial m,inout ReflectedLight r){
        vec3 t=normalize(vLie),h=normalize(l.direction+gv);float nl=dot(gn,l.direction),lit=clamp((nl+.3)/1.3,0.,1.),tl=dot(t,l.direction),a=dot(normalize(t+gn*(-.10+.16*(vHair.y-.5))),h),b=dot(normalize(t+gn*(.14+.2*(vHair.y-.5))),h);
        r.directDiffuse+=l.color*lit*mix(1.,sqrt(max(0.,1.-tl*tl)),.55)*BRDF_Lambert(m.diffuseColor);
        float one=pow(max(0.,1.-a*a),70.),two=pow(max(0.,1.-b*b),16.);r.directSpecular+=l.color*smoothstep(-.1,.45,nl)*vHair.z*smoothstep(.1,.6,vHair.x)*(one*.055*(.4+1.2*vHair.y)+two*(m.diffuseColor*.22+.006));}
      #undef RE_Direct
      #define RE_Direct RE_Direct_Hair`).replace('#include <color_fragment>', `float v=vHair.x;vec3 c=vCoat*(.74+.52*vHair.y);
      c*=mix(.30,1.12,smoothstep(0.,.75,v));c=mix(c,mix(uB*1.25,uC,smoothstep(.80,.92,v)),uCoat.x*.42*smoothstep(.5,.62,v)*step(.35,vHair.y));diffuseColor.rgb=c*mix(.30,1.,vHair.z);`); };
  m.customProgramCacheKey = () => 'hairs'; const mesh = new T.Mesh(g, m), size = new T.Vector2(); mesh.frustumCulled = false; mesh.receiveShadow = true;
  mesh.onBeforeRender = (r, _, cam) => { r.getDrawingBufferSize(size); thick.value.set(Math.min(.0012, .11 / Math.sqrt(count)), 2.1 / (cam.projectionMatrix.elements[5] * size.y)); };  // Fewer hairs are thicker hairs. And never much thinner than one point of the screen, or a coat would glitter
  return mesh;
}
// A feather: an oblong that narrows to its root, hollow below, with a shaft and marks of its own. Kinds: 0 body, 1 round the face, 2 wing, 3 tail, 4 throat, 5 the small ones that cover the wing.
function plumage(own, kind) {
  const m = soft(new T.MeshStandardMaterial({ roughness: kind === 2 ? .40 : .86, metalness: 0, side: T.DoubleSide, envMapIntensity: kind === 2 ? 1.5 : .8 }));
  m.onBeforeCompile = s => { Object.assign(s.uniforms, own);
    s.vertexShader = `attribute vec3 iAt;attribute vec4 iOut,iWay,iSize;varying vec3 vF;varying vec3 vRest;varying vec4 vS;varying float vRnd;` + NOISE + POSE + s.vertexShader.replace('#include <beginnormal_vertex>', `
      float u=position.x,v=position.y,kd=iSize.z,rnd=h3(iAt*917.);vec3 n=normalize(iOut.xyz),d=normalize(iWay.xyz),side=normalize(cross(n,d));float longish=step(1.5,kd)*step(kd,3.5);
      float wide=kd>3.5&&kd<4.5?sin(min(1.,v*1.2+.1)*2.6)*(1.-v*.8):mix(pow(max(0.,1.-pow(abs(v*1.62-.62),2.6)),.5),sqrt(min(1.,v*7.+.08))*pow(max(0.,1.-pow(v,9.)),.5),longish);
      float up=uMove.w*(kd<.5||kd>3.5?1.:.12);d=normalize(d+n*(.07+up*.55+(rnd-.5)*.10*(1.-longish)));vec3 at=iAt+d*iSize.x*v+side*iSize.y*.5*u*wide+n*(.0009+.0016*sin(v*2.6)*(1.-longish)-.10*iSize.y*u*u+.0007*rnd)-n*.0016*(1.-v);
      vF=vec3(u*wide,v,u);vS=iSize;vRnd=rnd;vRest=iAt+d*iSize.x*v;vec3 objectNormal=about(iSize.w)*normalize(n+side*u*.34-d*.10);`).replace('#include <begin_vertex>', `vec3 transformed=pose(at,n,iSize.w,0.);`);
    s.fragmentShader = `varying vec3 vF;varying vec3 vRest;varying vec4 vS;varying float vRnd;uniform vec3 uA,uB,uC;uniform vec4 uCoat;` + NOISE + s.fragmentShader.replace('#include <color_fragment>', `float kd=floor(vS.z+.5),lng=step(1.5,kd)*step(kd,3.5),x=abs(vF.x),y=vF.y;float ph=y*vS.x*2600.-x*vS.y*2300.,barb=.5+.5*sin(ph)*(1.-smoothstep(1.,3.,fwidth(ph)));vec3 c;
      float at=y*26.-abs(vF.z)*7.,one=h3(vec3(floor(at),sign(vF.z)*3.,vRnd*61.)),two=h3(vec3(floor(at)+1.,sign(vF.z)*3.,vRnd*61.)),cut=mix(one,two,smoothstep(.35,.65,fract(at))),loose=mix(.62,.10,lng);  // The edge is a fringe: each barb ends where it likes
      float left=min(1.-abs(vF.z)-loose*(cut*.75+.12*(1.-y)),1.-y-loose*.42*cut);if(left<-.04)discard;diffuseColor.a=smoothstep(-.04,.07,left);
      ${kind === 1 ? `float front=smoothstep(-.005,.045,vRest.z)*step(vRest.y,.262),head=step(.262,vRest.y);c=mix(uA,uB,front*.85+vRnd*.22);float mott=n3(vec3(vF.xy*3.,vRnd*40.));
        float streak=smoothstep(.36,.04,x+.10*sin(y*9.+vRnd*9.)+.16*(mott-.5))*smoothstep(.10,.42,y)*step(.38,vRnd);float bar=smoothstep(.35,.75,sin(y*(lng>.5?42.:15.)+vRnd*(lng>.5?.8:3.)+x*1.6));
        c=mix(c,uC,uCoat.x*(front>.4?streak*.74:max(streak*.7,bar*(lng>.5?.62:.38))));c=mix(c,uB*1.2,(kd>4.5?smoothstep(.55,.75,y)*step(.08,vF.x):smoothstep(.72,1.,y)*.5)*(1.-uCoat.y*.6));if(kd>.5&&kd<1.5){vec3 q=vec3(abs(vRest.x)-.0265,vRest.y-.296,0.);float r=length(q);c=mix(uB,uA,.12+.5*smoothstep(.2,.9,sin(r*640.))*smoothstep(.012,.02,r));c=mix(c,uC,smoothstep(.0175,.0135,r)*.7);c=mix(c,uB*1.25,smoothstep(.013,.005,abs(vRest.x))*smoothstep(.27,.30,vRest.y)*.85);}if(kd>3.5&&kd<4.5)c=mix(uC,uB,smoothstep(.45,.9,y)*.7+vRnd*.25);if(uCoat.y>.5)c=mix(c,uC,.55*bar*step(.45,vRnd)*(1.-head*.8)*(1.-front*.5));c*=.84+.3*mott;`
      : `c=mix(uA,uB,vRnd*.8+.2*y);c*=1.-lng*.55*smoothstep(.72,1.,x);`}
      c*=mix(1.,.82+.26*barb,.75);c*=mix(1.,.55,smoothstep(.07,.02,x)*(${kind === 1 ? '.45' : '.2'}+lng*.35));c*=mix(${kind === 1 ? '.5' : '.35'},1.,smoothstep(.0,.55,y));c*=1.-.35*smoothstep(.75,1.,x)*(1.-lng);
      if(!gl_FrontFacing)c*=.55;diffuseColor.rgb=c;`)
      .replace('#include <opaque_fragment>', kind === 2 ? `vec3 look=normalize(vViewPosition);float ed=1.-abs(dot(normal,look));outgoingLight+=dot(totalEmissiveRadiance+reflectedLight.directSpecular+reflectedLight.indirectSpecular,vec3(1.))*mix(vec3(.055,.085,.20),vec3(.12,.085,.19),ed)*(uCoat.y>.5?0.:.75)*(1.-lng*.6*smoothstep(.6,1.,x))*(.8+.4*vRnd);\n#include <opaque_fragment>` : '#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => `plumage-${kind}`; return m;
}
// Between the feathers of the model grow finer ones, each a little out of line with its neighbor, so that they read as plumage and not as scales.
function fuller(d, times) {
  const m = d.h.feathers, list = []; for (let i = 0; i < m; i++) { const k = d.fs[i * 4 + 2]; list.push([i, 0]); if (k < 1.5 || k > 3.5 && k < 4.5) for (let j = 1; j < times; j++) list.push([i, j]); }
  const N = list.length, o = { n: N, fp: new Float32Array(N * 3), fn: new Int8Array(N * 4), fd: new Int8Array(N * 4), fs: new Float32Array(N * 4) }, hash = (i, j) => { const x = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return x - Math.floor(x); }, n = new T.Vector3(), w = new T.Vector3(), s = new T.Vector3();
  list.forEach(([i, j], q) => { n.fromArray(d.fn, i * 4).divideScalar(127); w.fromArray(d.fd, i * 4).divideScalar(127); s.crossVectors(n, w); const L = d.fs[i * 4], a = j ? hash(i, j) - .5 : 0, b = j ? hash(i, j + 9) - .5 : 0, c = hash(i, j + 20) - .5, plain = d.fs[i * 4 + 2] < 1.5 || d.fs[i * 4 + 2] > 3.5 && d.fs[i * 4 + 2] < 4.5;
    for (let k = 0; k < 3; k++) { const e = 'xyz'[k]; o.fp[q * 3 + k] = d.fp[i * 3 + k] + s[e] * a * L * .62 + w[e] * b * L * .55; o.fn[q * 4 + k] = d.fn[i * 4 + k]; o.fd[q * 4 + k] = Math.max(-127, Math.min(127, (w[e] + (plain ? s[e] * c * .34 : 0)) * 118)); }
    o.fs.set(d.fs.subarray(i * 4, i * 4 + 4), q * 4); if (plain) { o.fs[q * 4] *= .92 + .22 * c; o.fs[q * 4 + 1] *= j ? .74 : .9; } }); return o;
}
function feather() { const g = new T.InstancedBufferGeometry(), p = [], t = [], U = [-1, -.5, 0, .5, 1], R = 6; for (let j = 0; j <= R; j++) for (const u of U) p.push(u, j / R, 0); for (let j = 0; j < R; j++) for (let i = 0; i < 4; i++) { const a = j * 5 + i; t.push(a, a + 5, a + 1, a + 1, a + 5, a + 6); } g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(p.map((_, i) => +(i % 3 === 2)), 3)); g.setIndex(t); return g; }

const EYE = { v: 'varying vec3 vE;\n', f: `varying vec3 vE;uniform vec3 uIris,uLid;uniform vec3 uEye;` };  // uEye: how far the lids are open, how wide the pupil is, which animal
function eye(own, kind, r) {
  const m = new T.MeshPhysicalMaterial({ roughness: .06, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 1.6 });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, own); s.vertexShader = EYE.v + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvE=normalize(position);');
    s.fragmentShader = EYE.f + NOISE + s.fragmentShader.replace('#include <color_fragment>', `vec2 e=vE.xy/max(.25,1.);float r=length(e);float spoke=n3(vec3(atan(e.y,e.x)*9.,r*7.,1.));${kind === 0 ? 'float pu=length(e/vec2(mix(.10,.56,uEye.y),.62));float ir=.93;' : `float pu=r/${kind === 1 ? '.60' : '.52'};float ir=${kind === 1 ? '.95' : '.8'};`}
      vec3 c=mix(uIris*1.25,uIris*.55,smoothstep(.3,ir,r))*(.7+.6*spoke);c=mix(vec3(.004),c,smoothstep(.92,1.06,pu));c=mix(c,vec3(.008,.006,.005),smoothstep(ir-.08,ir,r));
      float up=mix(-.40,.74,uEye.x)-vE.x*vE.x*.42${kind === 0 ? '-vE.x*.0' : ''},lo=mix(-.42,-.84,uEye.x)+vE.x*vE.x*mix(-.42,.40,uEye.x);float lid=max(smoothstep(-.02,.02,vE.y-up),smoothstep(-.02,.02,lo-vE.y));float line=max(smoothstep(.13,.02,abs(vE.y-up)),smoothstep(.11,.02,abs(vE.y-lo)));
      c=mix(c,mix(uLid,vec3(.006,.005,.005),line*.92),max(lid,line*.8));float wet=1.-lid;diffuseColor.rgb=c;`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(.85,roughnessFactor,wet);').replace('#include <clearcoat_normal_fragment_begin>', '#include <clearcoat_normal_fragment_begin>').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat*=wet;'); };
  m.customProgramCacheKey = () => 'eye-' + kind; return new T.Mesh(new T.SphereGeometry(r, 28, 20), m);
}
function whiskers() {
  const p = []; for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { let v = new T.Vector3(s * (.0125 + i % 3 * .002), -.0135 - (i >> 1) * .0025, .0515 - i % 3 * .003), d = new T.Vector3(s, (.16 - i * .085), .12 + (i % 3) * -.18).normalize(); for (let k = 0; k < 7; k++) { const a = v.clone(); v = v.clone().addScaledVector(d, .0085 - i % 2 * .0014); d.y -= .035; d.z -= .02; p.push(...a, ...v); } }
  return new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(p, 3)), new T.LineBasicMaterial({ color: 0xb9b2a6, transparent: true, opacity: .5 }));
}

// What they stand on, so that the same corner serves all nine places: a stone with a cushion for the cat, a perch for the birds. y = 0 is where their feet are, HIGH above the floor.
export const HIGH = { cat: .97, owl: 1.1, raven: 1.1 };
function seat(kind) {
  const g = new T.Group();
  if (kind === 'cat') {
    const st = worn(mat(0x6d665d, .8), 'stone'), H = HIGH.cat - .045; g.add(box(.36, .05, .34, st, 0, -.045 - .025, 0), box(.3, H - .16, .28, st, 0, -.095 - (H - .16) / 2, 0), box(.37, .1, .35, st, 0, -HIGH.cat + .06, 0));
    const c = new T.SphereGeometry(1, 40, 24), p = c.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = (Math.abs(x) ** 4 + Math.abs(z) ** 4) ** .25 / Math.max(1e-4, Math.hypot(x, z)), f = Math.abs(y) ** .62 * Math.sign(y); p.setXYZ(i, x / Math.max(k, .72) * .155 * (1 + .0), f * .024 - .023 - (y > 0 ? .012 * Math.max(0, 1 - (x * x + z * z) * 1.3) : 0), z / Math.max(k, .72) * .145); } c.computeVertexNormals();
    const cushion = new T.Mesh(c, mat(0x5a1016, .86)); cushion.castShadow = cushion.receiveShadow = true; g.add(cushion);
  } else {
    const wood = worn(mat(0x3d2516, .6), 'wood'), bar = new T.CylinderGeometry(.0125, .0135, .3, 20, 24).rotateZ(Math.PI / 2), p = bar.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), k = 1 + .10 * Math.sin(x * 60) * Math.sin(x * 23 + 1); p.setY(i, p.getY(i) * k - .0125 + Math.sin(x * 9) * .0015); p.setZ(i, p.getZ(i) * k); } bar.computeVertexNormals();
    const b = new T.Mesh(bar, wood); b.castShadow = b.receiveShadow = true; const H = HIGH[kind], post = new T.Mesh(new T.LatheGeometry([[0, -.02], [.012, -.022], [.016, -.034], [.011, -.05], [.0095, -.08], [.0095, -H + .2], [.014, -H + .18], [.018, -H + .165], [.012, -H + .15], [.013, -H + .08], [.05, -H + .05], [.11, -H + .035], [.125, -H + .02], [.125, -H]].map(q => new T.Vector2(...q)), 32), M.bronze); post.castShadow = post.receiveShadow = true; post.position.z = -.0; g.add(b, post);
    for (const s of [-1, 1]) { const k = new T.Mesh(new T.SphereGeometry(.0175, 20, 14), M.bronze); k.position.set(s * .154, -.0125, 0); k.castShadow = true; g.add(k); }
  }
  const s = shade(.36); s.position.y = -HIGH[kind] + .002; g.add(s); return g;
}

const lerp = (a, b, k) => a + (b - a) * k, roll = (a, b) => a + Math.random() * (b - a);
export async function familiar({ kind, coat, rest = false, level = 'balanced' }) {
  const asleep = rest && kind === 'cat', d = await open(asleep ? 'rest' : kind), k = KIND[kind], c = COATS[kind][coat] || Object.values(COATS[kind])[0], v3 = a => new T.Vector3(...a), g = new T.Group();
  const own = { uPivot: { value: k ? v3(d.h.pivot) : v3(d.h.pivot).add(new T.Vector3(0, -.035, -.02)) }, uFace: { value: v3(d.h.pivot) }, uTurn: { value: new T.Matrix3().set(...d.h.turn) }, uHead: { value: new T.Vector3() }, uMove: { value: new T.Vector4() }, uA: { value: new T.Color(c[0]) }, uB: { value: new T.Color(c[1]) }, uC: { value: new T.Color(c[2]) }, uCoat: { value: new T.Vector4(c[3], c[4], k, +asleep) }, uIris: { value: new T.Color(c[5]) }, uLid: { value: new T.Color(k === 1 ? c[1] : c[0]).multiplyScalar(k === 1 ? .5 : k ? .8 : .5) }, uEye: { value: new T.Vector3(rest ? 0 : .8, .75, k) } };
  const geo = (into = new T.BufferGeometry()) => { into.setAttribute('position', new T.BufferAttribute(d.p, 3)); into.setAttribute('normal', new T.BufferAttribute(d.n, 4, true)); into.setAttribute('aOpen', new T.BufferAttribute(d.o, 4, true)); into.setAttribute('aKind', new T.BufferAttribute(d.k, 4, true)); into.setAttribute('aWay', new T.BufferAttribute(d.w, 4, true)); into.setIndex(new T.BufferAttribute(d.t, 1)); return into; };
  const body = new T.Mesh(geo(), skin(own, k)); body.castShadow = body.receiveShadow = true; g.add(body);
  if (!k && SHELLS[level]) { const n = SHELLS[level], s = geo(new T.InstancedBufferGeometry()); s.instanceCount = n; s.setAttribute('aShell', new T.InstancedBufferAttribute(Float32Array.from({ length: n }, (_, i) => (i + 1) / n), 1)); const fur = new T.Mesh(s, skin(own, k, true)); fur.frustumCulled = false; fur.receiveShadow = true; g.add(fur); }
  if (!k) g.add(hairs(d, own, HAIRS[level] || HAIRS.balanced, asleep));
  if (k) { const s = feather(); const F = fuller(d, { low: 1, balanced: 2, high: 3 }[level] || 2); s.instanceCount = F.n; const put = (n, a, size, norm) => s.setAttribute(n, new T.InstancedBufferAttribute(a, size, norm)); put('iAt', F.fp, 3); put('iOut', F.fn, 4, true); put('iWay', F.fd, 4, true); put('iSize', F.fs, 4); const f = new T.Mesh(s, plumage(own, k)); f.frustumCulled = false; f.receiveShadow = true; g.add(f); }
  // The eyes and whiskers hang on a head of their own, that turns by the same rule
  const neck = new T.Group(), face = new T.Group(); neck.position.copy(own.uPivot.value); neck.rotation.order = 'YXZ'; neck.add(face); g.add(neck);
  if (k) face.position.copy(neck.position).negate(); else { face.position.copy(own.uFace.value).sub(neck.position); face.quaternion.setFromRotationMatrix(new T.Matrix4().setFromMatrix3(own.uTurn.value)); }
  const [ex, ey, ez, er] = d.h.eyes; for (const s of [-1, 1]) { const e = eye(own, k, er * (k === 2 ? 1.14 : 1)); e.position.set(s * ex, ey, ez); e.rotation.y = s * [.34, .2, 1.18][k]; e.rotation.x = k ? 0 : -.08; if (!k) e.rotation.z = s * .2; face.add(e); } if (!k) face.add(whiskers());
  g.add(seat(kind)); const U = own, look = { x: 0, y: 0, z: 0 }, go = { x: 0, y: 0, z: 0 }; let next = 1, blink = roll(2, 5), shut = 0, tail = 0, flick = roll(2, 6), fluff = 0, shake = roll(18, 40), open_ = rest ? 0 : .8, called = 0;
  const set = () => { U.uHead.value.set(look.x, look.y, look.z); neck.rotation.set(look.y, look.x, look.z); };
  // toward: a place in the room that they may look at, such as the visitor or what is being moved. Most of the time they look where they please.
  const aside = (a, v) => { if (k < 2 || !v) return a; const p = g.worldToLocal(v.clone()).sub(own.uPivot.value), b = Math.atan2(p.x, p.z), d = a - b; return Math.abs(d) < .62 ? b + (Math.abs(d) > .01 ? Math.sign(d) : b > 0 ? -1 : 1) * .72 : a; };  // A raven's eyes are at the sides: it never turns its bill straight at what it looks at
  const turnTo = (v, most) => { const p = g.worldToLocal(v.clone()).sub(own.uPivot.value); const a = aside(Math.atan2(p.x, p.z), v), u = Math.atan2(p.y - .05, Math.hypot(p.x, p.z)); go.x = T.MathUtils.clamp(a, -most, most); go.y = T.MathUtils.clamp(-u, -.4, .35); };
  return Object.assign(g, { userData: { kind, body,
    place(f, eye, narrow) { const s = f.side === 'left' ? -1 : 1; g.position.set(s * (narrow ? .87 : .98), HIGH[kind], [-.62, -.6, -.58][k]); g.rotation.y = -s * [.42, .3, .85][k]; g.updateMatrixWorld(true); rest = f.rest; if (!rest) { open_ = .8; U.uEye.value.x = .8; U.uMove.value.set(0, 0, 0, 0); } else { U.uEye.value.x = 0; go.x = go.y = go.z = 0; Object.assign(look, go); set(); } this.still(eye); },
    step(dt, t, { eye: at, thing, dark = .7 }) {
      const u = U.uMove.value; U.uEye.value.y = lerp(U.uEye.value.y, dark, 1 - Math.exp(-dt * 1.5)); u.x = Math.sin(t * (k === 0 ? (rest ? 1.5 : 2.1) : 1.7)) * (rest ? 1.25 : .8);
      if (rest) { neck.position.y = own.uPivot.value.y - .018 * u.z; if (k) { u.w = lerp(u.w, .35, 1 - Math.exp(-dt)); u.z = lerp(u.z, 1, 1 - Math.exp(-dt)); } if ((flick -= dt) < 0) { flick = roll(9, 26); tail = 1; } tail *= Math.exp(-dt * 1.6); u.y = Math.sin(t * 5) * tail * .3; U.uEye.value.x = lerp(U.uEye.value.x, called > 0 ? .45 : 0, 1 - Math.exp(-dt * 3)); called -= dt; return; }
      if ((next -= dt) < 0) { const r = Math.random(), most = [.95, 1.9, 1.15][k]; next = [roll(5, 15), roll(4, 13), roll(1.6, 7)][k]; go.z = 0; if (thing && r < .4) turnTo(thing, most); else if (r < .68) turnTo(at, most); else { go.x = T.MathUtils.clamp(aside(roll(-most, most) * .75, at), -most, most); go.y = roll(-.14, .2); } if (k && Math.random() < .3) go.z = roll(-.42, .42) * (k === 2 ? 1 : .7); }
      const f = 1 - Math.exp(-dt * [2.6, 7, 15][k]); for (const a of ['x', 'y', 'z']) look[a] = lerp(look[a], go[a], f); set();  // A cat turns slowly; birds turn at once and then hold still
      if ((blink -= dt) < 0) { blink = roll(3, 11); shut = [1.1, .42, .16][k]; } shut -= dt; open_ = lerp(open_, shut > 0 ? 0 : .8, 1 - Math.exp(-dt * [7, 16, 40][k])); U.uEye.value.x = open_;
      if (!k) { if ((flick -= dt) < 0) { flick = roll(4, 15); tail = roll(.5, 1); } tail *= Math.exp(-dt * .5); u.y = lerp(u.y, Math.sin(t * 2.1) * tail, 1 - Math.exp(-dt * 5)); }
      else { if ((shake -= dt) < 0) { shake = roll(25, 70); fluff = 1; } fluff *= Math.exp(-dt * 1.1); u.w = lerp(u.w, fluff > .05 ? fluff * (.8 + .2 * Math.sin(t * 38)) : 0, 1 - Math.exp(-dt * 9)); }
    },
    greet(at) { called = 4; if (rest) { tail = 1; flick = 6; return; } turnTo(at, [.95, 1.9, 1.15][k]); go.z = k === 2 ? .3 : 0; next = 5; blink = k ? 1.2 : .9; if (k) { fluff = .8; shake = 40; } },  // When someone touches it: it looks up. That is all.
    still(at) { if (!rest) { U.uMove.value.z = 0; turnTo(at, .5); Object.assign(look, go); set(); } else if (k) { U.uMove.value.w = .35; U.uMove.value.z = 1; } neck.position.y = own.uPivot.value.y - .018 * U.uMove.value.z; } } });
}
