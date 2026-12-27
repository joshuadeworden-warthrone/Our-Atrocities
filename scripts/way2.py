import sys, time, re, html, pathlib, concurrent.futures as cf
sys.path.insert(0,"scripts")
from cand import get, title
def way(u):
    err=""
    for y in ("2023","2025","2021"):
        for k in range(2):
            try:
                f,b,ct=get(f"https://web.archive.org/web/{y}/{u}",45); return u,f,title(b,ct)
            except Exception as e: err=str(e)[:80]; time.sleep(4)
    return u,"NONE",err
if __name__=="__main__":
    n=int(sys.argv[1]); L=pathlib.Path("scripts/way2.txt").read_text().split()[n::6]
    with cf.ThreadPoolExecutor(2) as ex:
        for r in ex.map(way,L): print("%%"," | ".join(r)); sys.stdout.flush()
