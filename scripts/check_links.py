"""The source check: dead links and facts that may be out of date. Writes docs/link-report.md.

Runs in GitHub Actions (.github/workflows/check-links.yml), where the network is open.
Each link is asked for twice if need be, one at a time for each site, and ends in one of five groups:
  - it opens
  - it is gone: 404, 410, or it now leads to the site's front page
  - it did not open, but may still be there: a time-out, a failed connection, an error on the other side
  - the site leaves a part out of its security certificate. Browsers fill it in, so readers rarely notice; a program cannot
  - the site turns programs away (403, 429 and the like), so only a person can tell
If most links fail to connect, the trouble is this computer's network and not the links. Then nothing is written.
Picture credits are not sources and are left out.
It also lists the points of the topic webs that a person should read again:
  - a point with a `recheck` date (a verdict, a trial, the end of a court seal) that is near or has passed
  - an accusation whose sources were last opened more than 60 days ago
  - any other point whose sources were last opened more than a year ago
Run locally:  python3 scripts/check_links.py          everything
              python3 scripts/check_links.py --facts   only the points to read again, without the network
"""
import json, pathlib, sys, urllib.request, urllib.error, urllib.parse, collections, concurrent.futures as cf, datetime, time

ROOT = pathlib.Path(__file__).resolve().parent.parent
FILES = ["events.json", "expansion.json", "good.json", "people.json", "biographies.json"]
# Pages that keep their sources in a shape of their own.
MORE = ["belief.json", "borders/notes.json", "classroom.json", "corrections.json", "current-patches.json", "gaza-timeline.json", "glossary.json", "history.json", "people-tags.json", "progress-front.json",
        "sanctuary.json", "sanctuary-calendar.json", "sanctuary-divination.json", "sanctuary-flame.json", "sanctuary-practices.json", "sanctuary-tarot.json", "serial-killers.json", "sources-front.json"]
GONE, REFUSED = {404, 410, "leads to the front page"}, {401, 402, 403, 405, 406, 418, 429, 999}
PART = "unable to get local"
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
    for f in MORE:
        yield from more(json.loads((ROOT / "data" / f).read_text(encoding="utf-8")), f.removesuffix(".json"))

def more(node, name, where=""):
    """Every web address in one of the MORE files, with the nearest id or name above it."""
    if isinstance(node, dict):
        if "src" in node: return  # a picture and its credit
        where = next((node[k] for k in ("id", "name", "term", "title") if isinstance(node.get(k), str)), where)
        for key, value in node.items():
            if key in ("license_url", "archived_url", "hero", "photo", "image"): continue
            if isinstance(value, str) and value.startswith("http"): yield name, where or key, value, node.get("archived_url", "")
            else: yield from more(value, name, key if where == "" else where)
    elif isinstance(node, list):
        for value in node:
            if isinstance(value, str) and value.startswith("http"): yield name, where, value, ""
            else: yield from more(value, name, where)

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

def ask(url, method, timeout):
    """What the site answers: a number, or a few words when there was no answer."""
    # A browser writes a space or an accent in an address as %20 and so on. Python does not.
    address = urllib.parse.quote(url, safe="%/:=&?~#+!$,;'@()*[]")
    req = urllib.request.Request(address, method=method, headers={"User-Agent": UA, "Accept": "text/html,application/pdf,*/*;q=0.8", "Accept-Language": "en,*;q=0.5"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r: code, end = r.status, urllib.parse.urlsplit(r.url)
    except urllib.error.HTTPError as e: return e.code
    except Exception as e: return " ".join(f"{type(e).__name__}: {getattr(e, 'reason', e)}".split())[:90].replace("|", "/")
    start = urllib.parse.urlsplit(address)
    if start.path.strip("/") and not end.path.strip("/") and not end.query:
        same = lambda a, b: a.removeprefix("www.") == b.removeprefix("www.")
        # Another site's front page is often a "prove you are a person" page, so it does not show that anything is gone.
        return "leads to the front page" if same(start.netloc, end.netloc) else f"leads to {end.netloc}"
    return code

def opens(result): return isinstance(result, int) and result < 400

def status(url):
    result = ask(url, "HEAD", 25)
    # Many sites answer HEAD wrongly, so only GET can say that a page is missing.
    return result if opens(result) else ask(url, "GET", 40)

QUIET, SLOW = "the site stopped answering", "not asked: the site is slow"

def visit(urls, ask_one, limit=180):
    """Ask one site for its pages, one at a time. After five in a row with no answer, or after `limit` seconds, the rest are left, or one site holds up the whole check."""
    out, silent, start = {}, 0, time.monotonic()
    for u in urls:
        out[u] = QUIET if silent >= 5 else SLOW if time.monotonic() - start > limit else ask_one(u)
        silent = 0 if isinstance(out[u], int) or out[u] in GONE else silent + 1
    if time.monotonic() - start > 60: print(f"{time.monotonic() - start:.0f} seconds for {len(urls)} links on {urllib.parse.urlsplit(urls[0]).netloc}", file=sys.stderr)
    return out

def check(urls):
    """Many sites are asked at once, but each only for one thing at a time. What gave no answer is asked again at the end."""
    def rounds(some, ask_one):
        sites = collections.defaultdict(list)
        for u in some: sites[urllib.parse.urlsplit(u).netloc].append(u)
        return {u: r for part in ex.map(lambda us: visit(us, ask_one), sorted(sites.values(), key=len, reverse=True)) for u, r in part.items()}
    with cf.ThreadPoolExecutor(32) as ex:
        res = rounds(urls, status)
        res.update(rounds([u for u, r in res.items() if not opens(r) and r not in GONE and r not in REFUSED], lambda u: ask(u, "GET", 60)))
    return res

def report(rows, res, today):
    table = lambda some: ["| Entry | Source | Result | Link | Archived copy |", "|---|---|---|---|---|"] + [f"| {e} | {s} | {res[u]} | {u} | {a or 'none'} |" for e, s, u, a in sorted(some)]
    bad = [r for r in dict.fromkeys(rows) if not opens(res[r[2]])]
    gone = [r for r in bad if res[r[2]] in GONE and not r[3]]
    kept = [r for r in bad if res[r[2]] in GONE and r[3]]
    part = [r for r in bad if PART in str(res[r[2]])]
    refused = collections.Counter(urllib.parse.urlsplit(u).netloc for u, r in res.items() if r in REFUSED)
    unsure = [r for r in bad if res[r[2]] not in GONE and res[r[2]] not in REFUSED and r not in part]
    count = lambda some: len({r[2] for r in some})
    out = ["", "## Links", "", f"Checked {len(res)} links on {today}. {sum(map(opens, res.values()))} opened, {count(gone)} are gone, {count(kept)} are gone but have an archived copy beside them, {count(unsure)} did not open, {count(part)} have an incomplete certificate, and {sum(refused.values())} are on sites that turn programs away."]
    out += ["", "### Gone", ""] + (table(gone) if gone else ["None."])
    out += ["", "### Did not open, but may still be there", ""] + (table(unsure) if unsure else ["None."])
    out += ["", "### Gone, with an archived copy beside the link", ""] + (table(kept) if kept else ["None."])
    out += ["", "### Incomplete certificate", "", "These usually open in a browser.", ""] + ([f"- {u}" for u in sorted({r[2] for r in part})] or ["None."])
    out += ["", "### Sites that turn programs away", "", "Only a person with a browser can check these.", ""] + ([f"- {site}: {n}" for site, n in sorted(refused.items(), key=lambda x: (-x[1], x[0]))] or ["None."])
    return out

def main():
    today = datetime.date.today()
    old = facts(json.loads((ROOT / "data" / "topic-webs.json").read_text(encoding="utf-8")), today)
    out = ["# Source check", "", "## Facts to read again", ""]
    out += ["| Web | Point | Why |", "|---|---|---|"] + [f"| {w} | {p} | {why} |" for w, p, why in old] if old else ["Nothing is due."]
    if "--facts" in sys.argv:
        print("\n".join(out)); return
    rows = list(entries())
    res = check(sorted({r[2] for r in rows}))
    silent = sum(not isinstance(r, int) and r not in GONE for r in res.values())
    if silent > len(res) / 2:
        sys.exit(f"{silent} of {len(res)} links gave no answer at all, so this computer's network is the trouble. docs/link-report.md was left as it was.")
    out += report(rows, res, today)
    (ROOT / "docs" / "link-report.md").write_text("\n".join(out) + "\n", encoding="utf-8")
    print("\n".join(out))

if __name__ == "__main__":
    main()
