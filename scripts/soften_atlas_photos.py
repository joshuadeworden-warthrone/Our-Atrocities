"""Fade the edges of a place's Time Lens photographs, so that they blend into the map.

    python3 scripts/soften_atlas_photos.py <place id> [share of the shorter side that fades, .13]

Run it once on newly cut photographs. The photograph itself is not touched: only the transparency stored beside it is
replaced. It prints how strongly each named spot still shows; a spot should not fall far into the fade.
Needs numpy, opencv-python-headless and Pillow."""
import sys,io,struct,json
import numpy as np,cv2
from PIL import Image
def chunks(b):
    i=12
    while i<len(b):
        n=struct.unpack('<I',b[i+4:i+8])[0]; yield b[i:i+4],b[i+8:i+8+n]; i+=8+n+(n&1)
def soft(f,share,spots):
    raw=open(f,'rb').read(); im=Image.open(io.BytesIO(raw)); a=np.array(im)[...,3]
    m=(a>250).astype(np.uint8); m=cv2.morphologyEx(np.pad(m,1),cv2.MORPH_CLOSE,np.ones((5,5)))
    m[0]=m[-1]=0; m[:,0]=m[:,-1]=0
    d=cv2.distanceTransform(m,cv2.DIST_L2,5)[1:-1,1:-1]; d=np.maximum(0,d-3)
    W=share*min(im.size); w=np.full(d.shape,W,np.float32); keep=np.zeros(d.shape,np.float32); Y,X=np.indices(d.shape,np.float32)
    for x,y in spots:                              # a named spot near the edge gets a narrower fade, and stays visible
        if d[y,x]<W: g=np.exp(-((X-x)**2+(Y-y)**2)/(W*1.1)**2); w=w*(1-g)+max(12,d[y,x]*1.15)*g; keep=np.maximum(keep,g)
    b=cv2.GaussianBlur(d,(0,0),25); d=(b*(1-keep)+d*keep)*(d>0)   # no creases where two edges meet
    t=np.clip(d/w,0,1); al=t*t*t*(t*(6*t-15)+10); al=np.minimum(al*255,np.where(m[1:-1,1:-1],255,0)).round().astype(np.uint8)
    o=io.BytesIO(); r=im.convert('RGB'); r.putalpha(Image.fromarray(al)); r.save(o,'webp',quality=30,alpha_quality=80,method=4)
    new=dict(chunks(o.getvalue()))[b'ALPH']; body=b''
    for k,v in chunks(raw):
        if k==b'ALPH': v=new
        body+=k+struct.pack('<I',len(v))+v+(b'\0' if len(v)&1 else b'')
    open(f,'wb').write(b'RIFF'+struct.pack('<I',len(body)+4)+b'WEBP'+body)
    b=np.array(Image.open(f).convert('RGBA')); s=al>40; assert (b[...,:3][s]==np.array(im)[...,:3][s]).all(); print(f,len(raw),'->',len(body)+12,'fully shown',(al>250).mean().round(3)); return al
p=[x for x in json.load(open('data/atlas/places.json'))['places'] if x['id']==sys.argv[1]][0]; B=p['lens']['bounds']
for q in p['lens']['pictures']:
    if not q['file']: continue
    h,w=Image.open(q['file']).size[::-1]; at=lambda s: (int((s['lng']-B[0])/(B[2]-B[0])*w),int((B[3]-s['lat'])/(B[3]-B[1])*h))
    al=soft(q['file'],float(sys.argv[2]) if len(sys.argv) > 2 else .13,[at(s) for s in p.get('spots',[])])
    for s in p.get('spots',[]): x,y=at(s); print('  ',s.get('short') or s['name'],round(al[y,x]/255,2))
