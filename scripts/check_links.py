"""Check every source link in data/*.json and write docs/link-report.md.

Runs in GitHub Actions (.github/workflows/check-links.yml), where the network is open.
A link is reported when it returns 4xx/5xx, fails to connect, or contains spaces.
Run locally:  python3 scripts/check_links.py
"""
import json, pathlib, urllib.request, urllib.error, concurrent.futures as cf, datetime

ROOT = pathlib.Path(__file__).resolve().parent.parent
FILES = ["events.json", "expansion.json", "good.json", "people.json"]
UA = "Mozilla/5.0 (compatible; OurAtrocitiesLinkCheck/1.0)"

def entries():
    for f in FILES:
        p = ROOT / "data" / f
        if not p.exists(): continue
        d = json.loads(p.read_text(encoding="utf-8"))
        items = d if isinstance(d, list) else d.get("people", d.get("events", []))
        for e in items:
            for s in e.get("sources", []):
                if s.get("url"): yield e["id"], s.get("id", ""), s["url"], s.get("archived_url", "")
    # Lesson steps can carry their own primary sources.
    p = ROOT / "data" / "tours.json"
    if p.exists():
        for key, t in json.loads(p.read_text(encoding="utf-8")).items():
            for i, st in enumerate(t.get("steps", [])):
                for s in st.get("sources", []):
                    if s.get("url"): yield f"lesson:{key}", f"step {i + 1}", s["url"], ""

def status(url):
    if " " in url: return "has spaces"
    for method in ("HEAD", "GET"):
        try:
            req = urllib.request.Request(url, method=method, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=25) as r: return r.status
        except urllib.error.HTTPError as e:
            if method == "HEAD" and e.code in (403, 405, 429, 501): continue
            return e.code
        except Exception as e:
            if method == "GET": return type(e).__name__
    return "unknown"

def main():
    rows = list(entries())
    urls = sorted({r[2] for r in rows})
    with cf.ThreadPoolExecutor(16) as ex: res = dict(zip(urls, ex.map(status, urls)))
    bad = [r + (res[r[2]],) for r in rows if not (isinstance(res[r[2]], int) and res[r[2]] < 400) and res[r[2]] not in (403, 429)]
    out = [f"# Source link report", f"Checked {len(urls)} links on {datetime.date.today()}. {len(bad)} need attention (403 and 429 are skipped: many sites block robots).", "",
           "| Entry | Source | Result | Link | Archived copy |", "|---|---|---|---|---|"]
    out += [f"| {e} | {s} | {r} | {u} | {a or 'none'} |" for e, s, u, a, r in sorted(bad)]
    (ROOT / "docs" / "link-report.md").write_text("\n".join(out) + "\n", encoding="utf-8")
    print("\n".join(out))

if __name__ == "__main__":
    main()
