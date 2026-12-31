#!/usr/bin/env python3
"""Fill in `archived_url` for every source that lacks one.

For each source link in data/*.json it asks the Wayback Machine for an existing
snapshot; if none exists it requests a new capture (Save Page Now). Run from the
repository root. Uses only the standard library. Meant for the "Archive sources"
GitHub Action, since some build machines cannot reach web.archive.org.

    python3 scripts/archive_sources.py [--limit N]
"""
import json, sys, time, urllib.parse, urllib.request

FILES = ["data/events.json", "data/expansion.json", "data/good.json", "data/people.json", "data/biographies.json", "data/topic-webs.json", "data/government.json"]
UA = "OurAtrocitiesArchiver/1.0 (+https://github.com/joshuadeworden-warthrone/Our-Atrocities)"


def get(url, timeout=60):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.geturl(), r.read()


def existing(url):
    q = "https://archive.org/wayback/available?url=" + urllib.parse.quote(url, safe="")
    try:
        _, body = get(q)
        snap = json.loads(body).get("archived_snapshots", {}).get("closest")
        if snap and snap.get("available") and str(snap.get("status", "200")).startswith("2"):
            return snap["url"].replace("http://", "https://", 1)
    except Exception as e:
        print("  lookup failed:", e)
    return ""


def capture(url):
    try:
        final, _ = get("https://web.archive.org/save/" + url, timeout=120)
        if "/web/" in final:
            return final
    except Exception as e:
        print("  capture failed:", e)
    return ""


def sources(doc):
    """Yield every dict with a `url` and an `archived_url` key, anywhere in the file."""
    if isinstance(doc, dict):
        if "url" in doc and "archived_url" in doc:
            yield doc
        for v in doc.values():
            yield from sources(v)
    elif isinstance(doc, list):
        for v in doc:
            yield from sources(v)


def main():
    limit = int(sys.argv[sys.argv.index("--limit") + 1]) if "--limit" in sys.argv else 10**9
    done = 0
    for path in FILES:
        try:
            doc = json.load(open(path, encoding="utf-8"))
        except FileNotFoundError:
            continue
        changed = False
        for s in sources(doc):
            if done >= limit:
                break
            url = (s.get("url") or "").strip()
            if s.get("archived_url") or not url.startswith("http"):
                continue
            print(path, url)
            a = existing(url) or capture(url)
            time.sleep(5)  # stay well under Save Page Now rate limits
            if a:
                s["archived_url"] = a
                changed = True
                done += 1
                print("  ->", a)
        if changed:
            with open(path, "w", encoding="utf-8") as f:
                f.write(json.dumps(doc, indent=1 if path.endswith("topic-webs.json") else 2, ensure_ascii=False) + "\n")
    print("archived", done)


if __name__ == "__main__":
    main()
