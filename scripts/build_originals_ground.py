"""The ground of a place for the Originals opening: five nested squares of the ESA WorldCover Sentinel-2 composite of 2021 (CC BY 4.0).

  python scripts/build_originals_ground.py <place id> <lat> <lng> [--dry]

Writes assets/originals/places/<id>/sat-a..e.webp and prints the `tone` and `satellite` that belong in data/originals/places.json.
All squares get one and the same color change, so that none shows as a square. --dry: no sea or lake within 100 km. Deep shadows, as in a canyon, then stay shadows and are not taken for water.
Needs numpy, scipy, pillow and rasterio, and the network.
"""
import json, math, os, sys
os.environ.update(GDAL_HTTP_MULTIPLEX='YES',GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif',GDAL_HTTP_MAX_RETRY='3')
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np, rasterio
from PIL import Image
from rasterio.enums import Resampling
from rasterio.windows import from_bounds
from scipy.ndimage import gaussian_filter as G, zoom, distance_transform_edt as edt
Image.MAX_IMAGE_PIXELS=None
ROOT=Path(__file__).resolve().parent.parent
LEVELS=[('a',1500,2048),('b',560,2048),('c',200,2048),('d',64,2048),('e',14,1400)]   # name, width in km, pixels
BM=Image.open(ROOT/'assets/img/earth-blue-marble-8k.jpg').convert('RGB'); S0=8192

def fetch(lat,lng):
    B='/vsicurl/https://esa-worldcover-s2.s3.eu-central-1.amazonaws.com/rgbnir/2021/'
    out=[]
    for name,km,px in LEVELS:
        h=km/111.32/2; w=h/math.cos(math.radians(lat)); W,S,E,N=lng-w,lat-h,lng+w,lat+h
        img=np.zeros((4,px,px),np.float32)
        def one(t):
            y,x=t; a=f"{'N' if y>=0 else 'S'}{abs(y):02d}"; n=f"{a}{'E' if x>=0 else 'W'}{abs(x):03d}"
            w0,e0,s0,n0=max(W,x),min(E,x+1),max(S,y),min(N,y+1)
            if e0<=w0 or n0<=s0: return
            c0,c1=round((w0-W)/(E-W)*px),round((e0-W)/(E-W)*px); r0,r1=round((N-n0)/(N-S)*px),round((N-s0)/(N-S)*px)
            if c1<=c0 or r1<=r0: return
            try:
                with rasterio.open(f'{B}{a}/ESA_WorldCover_10m_2021_v200_{n}_S2RGBNIR.tif') as d:
                    return (r0,r1,c0,c1,d.read([1,2,3,4],window=from_bounds(w0,s0,e0,n0,d.transform),out_shape=(4,r1-r0,c1-c0),resampling=Resampling.average if km>30 else Resampling.cubic,boundless=False))
            except rasterio.errors.RasterioIOError: return
        ts=[(y,x) for y in range(math.floor(S),math.ceil(N)) for x in range(math.floor(W),math.ceil(E))]
        with ThreadPoolExecutor(12) as ex:
            for r in ex.map(one,ts):
                if r: img[:,r[0]:r[1],r[2]:r[3]]=r[4]
        out.append((name,km,(W,S,E,N),img))
        print(name,len(ts),[int(np.percentile(img[img>0],q)) for q in(2,50,98)],flush=True)
    return out

sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def lp(a,s,q):   # wide blur, done small
    b=a[...,:a.shape[-2]//q*q,:a.shape[-1]//q*q]; b=b.reshape(*b.shape[:-2],b.shape[-2]//q,q,b.shape[-1]//q,q).mean((-3,-1)); b=G(b,(0,)*(b.ndim-2)+(s/q,s/q),mode='nearest')
    return b
def up(b,n): k=n/b.shape[-1]; return np.stack([zoom(c,k,order=1,mode='nearest',grid_mode=True)[:n,:n] for c in b]) if b.ndim==3 else zoom(b,k,order=1,mode='nearest',grid_mode=True)[:n,:n]
def grade(levels,out,dry=False):
    done=[]; fit=None; os.makedirs(out,exist_ok=True)
    for n,km,(W,S,E,N),a in levels:
        px=a.shape[1]; hole=a[:3].min(0)<=0
        x=np.clip((a[:3]-120)/3200,0,1)**.5
        nd=(a[1]-a[3])/(a[1]+a[3]+1); wat=np.maximum(sm(-.05,.12,nd)*(1-sm(.42,.6,x.mean(0))),1-sm(260,620,a[3])); wat=np.maximum(wat,hole); off=edt(~hole[::4,::4])*4*km/px if hole.any() else np.full((px//4,px//4),99.); off=np.kron(off,np.ones((4,4)))[:px,:px]; off=G(off,3); wat=np.maximum(wat,(1-sm(0,1.5,off))*(1-sm(700,1500,a[3])))
        
        if dry and km<=200: wat=hole*1.; off=np.full_like(off,99.)
        box=[(W+180)/360*S0,(90-N)/180*S0/2,(E+180)/360*S0,(90-S)/180*S0/2]
        if fit is None:
            i=[int(box[0])-4,int(box[1])-4,int(box[2])+4,int(box[3])+4]
            bm=np.asarray(BM.crop(i).resize((px,px),3,box=(box[0]-i[0],box[1]-i[1],box[2]-i[0],box[3]-i[1]))).astype(np.float32).transpose(2,0,1)/255
            bsea=sm(.02,.10,bm[2]-bm[0]*1.25); deep=np.array([np.median(c[(bsea>.95)&(wat>.95)]) for c in bm]); land=(wat<.02)&(bsea<.02)&(x.mean(0)<.75)
            xm=np.array([np.exp(np.log(x[c][land]+.02).mean()) for c in range(3)]); bmm=np.array([np.exp(np.log(bm[c][land]+.02).mean()) for c in range(3)]); lx=np.log(x.mean(0)[land]+.02); lb=np.log(bm.mean(0)[land]+.02); gam=float(np.clip(lb.std()/lx.std()*1.05,1.2,1.75)); fit=1; tone=dict(base=[round(float(v),4) for v in bmm],true=[round(float(v),4) for v in xm],power=round(gam,3)); print('open sea',(deep*255).round(),tone)
        y=np.stack([bmm[c]*(np.maximum(x[c],.02)/xm[c])**gam for c in range(3)])
        if n=='a':   # toward its border the widest picture takes the broad colors of the Blue Marble
            lw=(1-wat)*(1-bsea)+1e-3; q=16; s=px/28; A=lp(y*lw,s,q); B=lp(bm*lw,s,q); r=np.clip(up(B/A,px),.5,2)
            g=np.abs(np.linspace(-1,1,px)); e=sm(.30,.85,np.maximum(g[None],g[:,None])); y=y*(1+(r-1)*e)
        # water: open sea is the sea of the Blue Marble at every level; shallows, rivers and lit water keep what the satellite saw above that
        lum=x.mean(0); shallow=sm(.17,.36,lum)*(~hole); shallow=G(shallow*sm(1,14,off),1.); sea=deep[:,None,None]
        ys=sea+(y-sea)*(shallow*.85)
        if n=='a': ys=ys*(1-e*sm(.3,1,bsea))+bm*e*sm(.3,1,bsea)
        y=y*(1-wat)+ys*wat
        y=np.clip(y,0,1); im=Image.fromarray((y*255+.5).astype(np.uint8).transpose(1,2,0)); im.save(f'{out}/sat-{n}.webp',quality=82,method=4); im.resize((px//2,px//2),Image.LANCZOS).save(f'{out}/sat-{n}-small.webp',quality=80,method=4)   # the small one is for phones: "small": true in places.json
        done.append(dict(file=f'sat-{n}.webp',km=km,bounds=[round(v,6) for v in(W,S,E,N)]))
    return dict(tone=tone,satellite=done)

if __name__=='__main__':
    pid,lat,lng=sys.argv[1],float(sys.argv[2]),float(sys.argv[3])
    print(json.dumps(grade(fetch(lat,lng),str(ROOT/'assets/originals/places'/pid),'--dry' in sys.argv),indent=1))
