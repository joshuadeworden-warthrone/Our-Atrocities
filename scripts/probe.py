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
def way(u):
    err = ""
    for k in range(4):
        try:
            q = "https://web.archive.org/cdx/search/cdx?output=json&fl=timestamp,original&filter=statuscode:200&limit=-2&url=" + urllib.parse.quote(u, safe="")
            rows = json.loads(get(q, 40)[1] or b"[]")[1:]; break
        except Exception as e: err = str(e)[:80]; time.sleep(6 * (k + 1))
    else: return [("FAILED", err)]
    out = []
    for ts, orig in rows[::-1]:
        a = f"https://web.archive.org/web/{ts}/{orig}"
        for k in range(3):
            try: f, b, ct = get(a, 40); return out + [(a, title(b, ct))]
            except Exception as e: err = str(e)[:60]; time.sleep(5)
        out.append((a, "ERR " + err))
    return out or [("NONE", "")]
def one(line):
    u, why = line.split("\t"); p = urllib.parse.urlsplit(u); alt = []
    host = p.netloc[4:] if p.netloc.startswith("www.") else "www." + p.netloc
    for v in {u.replace(p.netloc, host, 1), u.replace("http://", "https://")} - {u}:
        try:
            f, b, ct = get(v, 30); alt.append((f, title(b, ct)))
        except Exception: pass
    return u, why, alt, way(u)
n, of = map(int, sys.argv[1:3])
if n == 0:
    for q in ("sites.tufts.edu/atrocityendings/2015/", "sites.tufts.edu/atrocityendings/?p="):
        try:
            for r in json.loads(get("https://web.archive.org/cdx/search/cdx?output=json&fl=timestamp,original&filter=statuscode:200&matchType=prefix&collapse=urlkey&limit=400&url=" + urllib.parse.quote(q, safe=""), 90)[1])[1:]: print("TUFTS", *r)
        except Exception as e: print("TUFTS ERR", e)
lines = pathlib.Path("scripts/probe.txt").read_text().strip().split("\n")[n::of]
with cf.ThreadPoolExecutor(2) as ex:
    for u, why, alt, w in ex.map(one, lines):
        print("@@", u, "|", why[:40]); [print("  ALT", *a) for a in alt]; [print("  WAY", *a) for a in w]; sys.stdout.flush()
