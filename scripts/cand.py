import re, json, html, sys, time, urllib.parse, urllib.request, pathlib, concurrent.futures as cf
sys.path.insert(0, "scripts")
import check_links as c
def get(u, t=60):
    r = urllib.request.Request(urllib.parse.quote(u, safe="%/:=&?~#+!$,;'@()*[]"), headers={"User-Agent": c.UA})
    with urllib.request.urlopen(r, timeout=t) as x: return x.url, x.read(400000), x.headers.get("Content-Type", "")
def title(b, ct):
    if b[:4] == b"%PDF": return "[PDF]"
    m = re.search(rb"<title[^>]*>(.*?)</title>", b, re.S | re.I)
    return html.unescape(" ".join(m[1].decode("utf-8", "replace").split()))[:140] if m else "[no title] " + ct
def one(u):
    try: f, b, ct = get(u, 40); return u, "OK", f, title(b, ct)
    except Exception as e: return u, "BAD", str(e)[:80], ""
if __name__ == "__main__":
  with cf.ThreadPoolExecutor(12) as ex:
    for r in ex.map(one, pathlib.Path("scripts/cand.txt").read_text().split()): print("##", " | ".join(r))
