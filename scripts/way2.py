import sys, time, re, html, pathlib, concurrent.futures as cf
sys.path.insert(0,"scripts")
from cand import get, title
def way(u):
    err=""
    for y in ("2023","2025","2021"):
        for k in range(2):
            try:
                f,b,ct=get(f"https://web.archive.org/web/{y}/{u}",45); 
                t=title(b,ct)
                m=re.search(rb"(/web/\d+/https?://[^\"' <]+)",b[b.find(b"Redirecting to"):]) if b"Redirecting to" in b else None
                if m: f,b,ct=get("https://web.archive.org"+m[1].decode(),45); t="VIA "+title(b,ct)
                return u,f,t or "EMPTY "+re.sub(r"\s+"," ",re.sub(r"<script.*?</script>|<style.*?</style>|<[^>]+>"," ",b.decode("utf8","replace"),flags=re.S))[:300]
            except Exception as e: err=str(e)[:80]; time.sleep(4)
    return u,"NONE",err
if __name__=="__main__":
    n=int(sys.argv[1])
    L=pathlib.Path("scripts/way2.txt").read_text().split()[n::7]
    with cf.ThreadPoolExecutor(1) as ex:
        for r in ex.map(way,L): print("%%"," | ".join(r)); sys.stdout.flush()
