"""Build data/theia-index.json: a slim copy of every entry Theia searches.

Theia (assets/js/theia.js) loads this one small file instead of events.json, good.json,
current-patches.json and people.json, so the search box opens fast as the catalog grows.
It keeps only the fields Theia reads. build_pages.py runs this, so rerun that after editing data.
If the file is missing, Theia falls back to the full data files.
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"


def load(name, default):
    p = DATA / name
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else default


def pick(d, keys):
    return {k: d[k] for k in keys if d.get(k) not in (None, "", [], {})}


def slim_source(s):
    return pick(s, ["id", "tier", "title", "publisher", "url"])


def slim_event(e):
    s = e.get("sections") or {}
    out = pick(e, ["id", "title", "kind", "date", "responsible", "type", "evidence_strength", "content_warning", "theory",
                   "related", "responds_to", "current", "court", "status", "verified_on", "summary", "parent"])
    loc = e.get("location") or {}
    out["location"] = pick(loc, ["name", "country", "lat", "lng"])
    killed = (e.get("scale") or {}).get("killed")
    if killed:
        out["scale"] = {"killed": killed}
    if e.get("us_role"):
        out["us_role"] = {"bucket": e["us_role"].get("bucket", "")}
    out["sections"] = pick(s, ["what_happened", "who_was_affected", "what_the_records_show"])
    said = [pick(q, ["speaker", "quote", "date"]) for q in s.get("what_those_responsible_said") or [] if q.get("quote")]
    if said:
        out["sections"]["what_those_responsible_said"] = said[:2]
    disp = [{"question": d.get("question", ""), "positions": [{"view": p.get("view", "")} for p in d.get("positions") or []]}
            for d in s.get("what_is_disputed") or [] if d.get("question")]
    if disp:
        out["sections"]["what_is_disputed"] = disp
    tl = [{"event": t.get("event") or t.get("text") or ""} for t in e.get("timeline") or []]
    if tl:
        out["timeline"] = tl
    out["sources"] = [slim_source(x) for x in e.get("sources") or [] if x.get("url")]
    return out


def slim_person(p):
    out = pick(p, ["id", "name", "event", "events", "role", "life", "summary", "story", "content_warning",
                   "evidence_strength", "status", "verified_on"])
    out["story"] = [re.sub(r"\s*\[s\d+\]", "", x) for x in p.get("story") or []]
    out["location"] = pick(p.get("location") or {}, ["name", "lat", "lng"])
    out["sources"] = [slim_source(x) for x in p.get("sources") or [] if x.get("url")]
    return out


def build():
    events = load("events.json", [])
    seen_events = {e["id"] for e in events}
    events += [e for e in load("expansion.json", []) if e["id"] not in seen_events]
    good = load("good.json", [])
    good = good if isinstance(good, list) else good.get("events", [])
    patches = load("current-patches.json", {})
    patches = patches.get("patches", patches) if isinstance(patches, dict) else {}
    seen = {e["id"] for e in events}
    for g in good:
        if g["id"] not in seen:
            g.setdefault("kind", "positive")
            events.append(g)
            seen.add(g["id"])
    for e in events:
        p = patches.get(e["id"])
        if not isinstance(p, dict):
            continue
        if p.get("current"):
            e["current"] = p["current"]
        if p.get("court"):
            e["court"] = p["court"]
        for s in p.get("sources_add") or []:
            e.setdefault("sources", [])
            if not any(x.get("id") == s.get("id") for x in e["sources"]):
                e["sources"].append(s)
    people = load("people.json", {}).get("people", [])
    leaders = load("leaders.json", {}).get("leaders", [])
    places = load("places.json", {})
    index = {
        "version": 1,
        "events": [slim_event(e) for e in events if e.get("id") and e.get("title") and e.get("type")],
        "people": [slim_person(p) for p in people if p.get("id") and p.get("name")],
        "leaders": [pick(l, ["id", "name", "kind", "number", "office", "term", "party", "life", "summary", "good", "bad", "faults", "disputed", "records", "status"]) | {"sources": [slim_source(x) for x in l.get("sources") or [] if x.get("url")]} for l in leaders],
        "states": sorted((places.get("states") or {}).keys()),
        "aliases": load("theia-aliases.json", {}).get("aliases", {}),
    }
    # A country's earlier states, so that "Russia" finds what the Soviet Union did. The Country Histories use the same list.
    from country_records import STATES
    index["earlier"] = STATES
    for key in ("groups", "synonyms", "spanish", "spanish_small"):
        index[key] = load("theia-aliases.json", {}).get(key, {})
    # Serial murder cases have their own section, not records, so Theia finds them apart (Theia.cases).
    index["cases"] = [pick(c, ["id", "name", "known_as", "years", "place", "country", "kind"]) | {"victims": [v["name"] for v in c["victims"]]} for c in load("serial-killers.json", {}).get("cases", [])]
    # Belief & Power profiles are not records either (Theia.profiles).
    from build_belief import search_index
    index["profiles"] = search_index()
    # The Sanctuary's public texts (Theia.sanctuary). What visitors make there stays in their browsers and can never be in this file.
    from build_sanctuary import search_index as sanctuary_index
    index["sanctuary"] = sanctuary_index()
    # The Virtual Museum: exhibitions, scenes and objects (Theia.museum).
    from build_museum import search_index as museum_index
    from build_observatory import search_index as observatory_index
    from build_network import search_index as network_index
    index["museum"] = museum_index() + [x | {"note": "In the Celestial Observatory", "noteEs": "En el Observatorio Celeste"} for x in observatory_index()] + [x | {"note": "In the Historical Web", "noteEs": "En la Red histórica"} for x in network_index()]
    out = DATA / "theia-index.json"
    out.write_text(json.dumps(index, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    return len(index["events"]), len(index["people"]), out.stat().st_size


if __name__ == "__main__":
    n, m, size = build()
    print(f"Wrote data/theia-index.json: {n} entries, {m} personal stories, {size // 1024} KB")
