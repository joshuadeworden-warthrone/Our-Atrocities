"""Writes data/events-list.json: every record of data/events.json, without the long texts.

The Atlas and the Evidence Vault draw their maps and lists from this small file, so a phone does not wait for the whole
archive first. When a record is opened, the Atlas fetches that record alone from data/records/ (app.js), which this writes too.
Nothing is written by hand here. What is left out is only what no map, list or filter reads (scripts/test_speed.mjs compares them).

Run: python3 scripts/build_events_list.py          (scripts/build_pages.py runs it too)
     python3 scripts/build_events_list.py --check  stops with an error if the file is out of date
"""
import json, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "events-list.json"
EACH = ROOT / "data" / "records"   # one file for each record, whole: what the Atlas fetches when a record is opened
KEEP = ("id", "title", "kind", "parent", "date", "location", "type", "status", "evidence_strength",
        "corporate", "theory", "current", "court", "came_out", "content_warning", "timeline", "declassified", "last_checked",
        "exposed_by")   # the People page lists these people
LEAD = 700  # enough of the opening for the one or two sentences in a list row (summaryLine in atlas-ux.js)

def light(ev):
    out = {k: ev[k] for k in KEEP if k in ev}
    lead = (ev.get("sections") or {}).get("what_happened") or ""
    out["sections"] = {"what_happened": lead[:LEAD]}
    out["responsible"] = [{k: r[k] for k in ("party", "unit") if k in r} for r in ev.get("responsible", [])]
    if ev.get("us_role"): out["us_role"] = {"bucket": ev["us_role"].get("bucket")}
    if (ev.get("scale") or {}).get("killed"): out["scale"] = {"killed": {k: ev["scale"]["killed"][k] for k in ("low", "high", "covers") if k in ev["scale"]["killed"]}}
    # Counts and filters ask only which tier a source has and whether a copy is kept.
    out["sources"] = [{"id": s.get("id"), "tier": s.get("tier"), **({"archived_url": 1} if s.get("archived_url") else {})} for s in ev.get("sources", [])]
    if ev.get("claims"): out["claims"] = [{"label": c.get("label")} for c in ev["claims"]]
    checked = ((ev.get("record") or {}).get("inquiry") or {}).get("independent")
    if checked: out["record"] = {"inquiry": {"independent": checked}}
    c = ev.get("classification")
    if c:
        out["classification"] = {"subject": c.get("subject"),
            "misconduct": [{k: m[k] for k in ("kind", "alleged") if k in m} for m in c.get("misconduct", [])],
            "legal": [{"status": x.get("status")} for x in c.get("legal", [])]}
    return out

def text():
    events = json.loads((ROOT / "data" / "events.json").read_text(encoding="utf-8"))
    return json.dumps([light(e) for e in events], ensure_ascii=False, separators=(",", ":")) + "\n"

def whole():
    events = json.loads((ROOT / "data" / "events.json").read_text(encoding="utf-8"))
    return {e["id"] + ".json": json.dumps(e, ensure_ascii=False, separators=(",", ":")) + "\n" for e in events}

def stale():
    want = whole()
    have = {p.name: p.read_text(encoding="utf-8") for p in EACH.glob("*.json")}
    return want, sorted(n for n in want.keys() | have.keys() if want.get(n) != have.get(n))

def write():
    EACH.mkdir(exist_ok=True)
    want, old = stale()
    for name in old:
        if name in want: (EACH / name).write_text(want[name], encoding="utf-8")
        else: (EACH / name).unlink()
    OUT.write_text(text(), encoding="utf-8")
    return OUT.stat().st_size

if __name__ == "__main__":
    if "--check" in sys.argv:
        if not OUT.exists() or OUT.read_text(encoding="utf-8") != text():
            sys.exit("data/events-list.json is out of date. Run: python3 scripts/build_events_list.py")
        if stale()[1]:
            sys.exit("data/records is out of date. Run: python3 scripts/build_events_list.py")
        print("data/events-list.json and data/records match data/events.json")
    else:
        print(f"Wrote data/events-list.json: {write() // 1024} KB")
