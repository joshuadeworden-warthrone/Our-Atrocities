"""The source check: dead links and facts that may be out of date. Writes docs/link-report.md.

Runs in GitHub Actions (.github/workflows/check-links.yml), where the network is open.
A link is reported when it returns 4xx/5xx, fails to connect, or contains spaces.
It also lists the points of the topic webs that a person should read again:
  - a point with a `recheck` date (a verdict, a trial, the end of a court seal) that is near or has passed
  - an accusation whose sources were last opened more than 60 days ago
  - any other point whose sources were last opened more than a year ago
Run locally:  python3 scripts/check_links.py          everything
              python3 scripts/check_links.py --facts   only the points to read again, without the network
"""
import json, pathlib, sys, urllib.request, urllib.error, concurrent.futures as cf, datetime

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

    # The topic webs and the People page keep their own sources.
    for key, src in json.loads((ROOT / "data" / "topic-webs.json").read_text(encoding="utf-8"))["sources"].items():
        yield "topic-webs", key, src["url"], src.get("archived_url", "")
    for person in json.loads((ROOT / "data" / "leaders.json").read_text(encoding="utf-8"))["leaders"]:
        for src in person["sources"]:
            if src.get("url"): yield person["id"], src.get("id", ""), src["url"], src.get("archived_url", "")

def facts(data, today):
    """The points of the topic webs that a person should read again, as (web, point, why)."""
    out = []
    for web in data["webs"]:
        for point in (p for strand in web["strands"] for p in strand["points"]):
            row = lambda why: out.append((web["title"], point["name"], why))
            due = point.get("recheck")
            if due:
                days = (datetime.date.fromisoformat(due["date"]) - today).days
                if days <= 14: row(f"{due['date']}: {due['why']}" + ("" if days > 0 else " That date has passed, so the point needs an update."))
            opened = [data["sources"][e["source"]]["checked"] for e in point["evidence"] if e.get("source") in data["sources"]]
            if not opened: continue
            age, limit = (today - datetime.date.fromisoformat(min(opened))).days, 60 if point.get("proof") == "alleged" else 365
            if age > limit: row(f"Its sources were last opened {age} days ago" + (", and it is an accusation that may have been decided since." if limit == 60 else "."))
    return out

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
    today = datetime.date.today()
    old = facts(json.loads((ROOT / "data" / "topic-webs.json").read_text(encoding="utf-8")), today)
    out = ["# Source check", "", "## Facts to read again", ""]
    out += ["| Web | Point | Why |", "|---|---|---|"] + [f"| {w} | {p} | {why} |" for w, p, why in old] if old else ["Nothing is due."]
    if "--facts" in sys.argv:
        print("\n".join(out)); return
    rows = list(entries())
    urls = sorted({r[2] for r in rows})
    with cf.ThreadPoolExecutor(16) as ex: res = dict(zip(urls, ex.map(status, urls)))
    bad = [r + (res[r[2]],) for r in rows if not (isinstance(res[r[2]], int) and res[r[2]] < 400) and res[r[2]] not in (403, 429)]
    out += ["", "## Links that did not open", "", f"Checked {len(urls)} links on {today}. {len(bad)} need attention (403 and 429 are skipped: many sites block robots).", "",
            "| Entry | Source | Result | Link | Archived copy |", "|---|---|---|---|---|"]
    out += [f"| {e} | {s} | {r} | {u} | {a or 'none'} |" for e, s, u, a, r in sorted(bad, key=lambda b: (b[4] not in (404, 410), b[:4]))]
    (ROOT / "docs" / "link-report.md").write_text("\n".join(out) + "\n", encoding="utf-8")
    print("\n".join(out))

if __name__ == "__main__":
    main()
