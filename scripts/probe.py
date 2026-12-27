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
    for k in range(3):
        try:
            q = "https://web.archive.org/cdx/search/cdx?output=json&fl=timestamp,original,length,mimetype&filter=statuscode:200&limit=-3&url=" + urllib.parse.quote(u, safe="")
            rows = json.loads(get(q)[1] or b"[]")[1:]
            out = []
            for ts, orig, n, mime in rows[::-1][:2]:
                a = f"https://web.archive.org/web/{ts}/{orig}"
                try: f, b, ct = get(a); out.append((a, title(b, ct)))
                except Exception as e: out.append((a, "ERR " + str(e)[:60]))
                time.sleep(1.5)
            return out
        except Exception as e: err = str(e)[:80]; time.sleep(8 * (k + 1))
    return [("FAILED", err)]
def one(line):
    u, why = line.split("\t"); p = urllib.parse.urlsplit(u); alt = []
    host = p.netloc[4:] if p.netloc.startswith("www.") else "www." + p.netloc
    for v in {u.replace(p.netloc, host, 1), u.replace("http://", "https://")} - {u}:
        try:
            f, b, ct = get(v, 30); alt.append((f, title(b, ct)))
        except Exception: pass
    return u, why, alt, way(u)
lines = pathlib.Path("scripts/probe.txt").read_text().strip().split("\n")
with cf.ThreadPoolExecutor(4) as ex:
    for u, why, alt, w in ex.map(one, lines):
        print("@@", u, "|", why[:40]); [print("  ALT", *a) for a in alt]; [print("  WAY", *a) for a in w]; sys.stdout.flush()
