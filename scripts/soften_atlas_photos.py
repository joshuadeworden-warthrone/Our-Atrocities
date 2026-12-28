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
def soft(f,share):
    raw=open(f,'rb').read(); im=Image.open(io.BytesIO(raw)); a=np.array(im)[...,3]
    m=(a>250).astype(np.uint8); m=cv2.morphologyEx(np.pad(m,1),cv2.MORPH_CLOSE,np.ones((5,5)))
    m[0]=m[-1]=0; m[:,0]=m[:,-1]=0
    d=cv2.distanceTransform(m,cv2.DIST_L2,5)[1:-1,1:-1]; d=np.maximum(0,d-3)
    d=cv2.GaussianBlur(d,(0,0),25)*(d>0)          # no creases where two edges meet
    w=share*min(im.size); t=np.clip(d/w,0,1); al=t*t*t*(t*(6*t-15)+10); al=np.minimum(al*255,np.where(m[1:-1,1:-1],255,0)).round().astype(np.uint8)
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
    al=soft(q['file'],float(sys.argv[2]) if len(sys.argv) > 2 else .13); h,w=al.shape
    for s in p.get('spots',[]): print('  ',s.get('short') or s['name'],al[int((B[3]-s['lat'])/(B[3]-B[1])*h),int((s['lng']-B[0])/(B[2]-B[0])*w)]/255)
