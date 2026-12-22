#!/usr/bin/env python3
"""Check the accountability sections in data/events.json (docs/evidence-standard.md section 13): every claim is cited,
every citation exists, every outcome has a label, and the browser and static pages use the same labels. Exit 1 on a problem."""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
from build_pages import OUTCOMES

KEYS = {"warnings", "carried", "failed", "said", "fates", "after"}
CITE = re.compile(r"\[(s\d+)\]")

def check(e):
    a, ids, bad = e["accountability"], {s["id"] for s in e["sources"]}, []
    def cited(where, *texts):
        """The texts of one item together need at least one citation, and every citation must be in the source list."""
        if not all(texts): bad.append(f"{where}: empty text")
        found = CITE.findall(" ".join(texts))
        if not found: bad.append(f"{where}: no citation")
        bad.extend(f"{where}: unknown source {s}" for s in found if s not in ids)
    bad += [f"unknown section {k}" for k in a.keys() - KEYS]
    if e["evidence_strength"] in ("unproven", "disproven"): bad.append("claims records do not get accountability sections")
    for i, x in enumerate(a.get("warnings", [])): cited(f"warnings[{i}]", x["who"], x["text"], x["then"])
    for i, x in enumerate(a.get("carried", {}).get("steps", [])): cited(f"carried[{i}]", x["name"], x["text"])
    for i, x in enumerate(a.get("failed", {}).get("steps", [])): cited(f"failed[{i}]", x["name"], x["had"], x["did"])
    for i, x in enumerate(a.get("said", [])):
        cited(f"said[{i}].said", x["who"], x["said"]); cited(f"said[{i}].record", x["record"])
    for i, x in enumerate(a.get("fates", [])):
        cited(f"fates[{i}]", x["name"], x["text"])
        if x["outcome"] not in OUTCOMES: bad.append(f"fates[{i}]: unknown outcome {x['outcome']}")
    after = a.get("after", {})
    for i, x in enumerate(after.get("changed", [])): cited(f"after.changed[{i}]", x["when"], x["text"])
    for i, x in enumerate(after.get("never", [])): cited(f"after.never[{i}]", x)
    if after.get("today"): cited("after.today", after["today"])
    return bad

def main():
    events = [e for e in json.loads((ROOT / "data" / "events.json").read_text(encoding="utf-8")) if e.get("accountability")]
    bad = [f"{e['id']}: {m}" for e in events for m in check(e)]
    js = (ROOT / "assets" / "js" / "accountability.js").read_text(encoding="utf-8").split("var OUTCOMES = {")[1].split("};")[0]
    labels = {k.strip("'"): v for k, v in re.findall(r"('[\w-]+'|\w+): \['([^']+)'", js)}
    if labels != OUTCOMES: bad.append("outcome labels differ between accountability.js and build_pages.py")
    print("\n".join(bad) or f"{len(events)} events with accountability sections: every item cited, all sources found.")
    sys.exit(1 if bad else 0)

if __name__ == "__main__":
    main()
