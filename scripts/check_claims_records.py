#!/usr/bin/env python3
"""List Claims entries (unproven/disproven) that are missing a required part of the
Claims archive record (docs/evidence-standard.md section 10). Exit 1 if a record with a
`record` object is incomplete; entries without `record` are listed as not yet converted."""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LABELS = {"established", "well-documented", "contested", "unproven", "disproven"}
REC_KEYS = ["description", "background", "origins", "documented_facts", "proponent_evidence",
            "contradictory_evidence", "alternative_explanations", "unanswered_questions", "assessment", "last_reviewed"]

INQUIRY = ["claim", "independent", "verified", "missing", "would_strengthen", "would_weaken"]
# Words that show a claim touches a people, religion or nationality. Such a record needs record.group_note.
GROUPS = re.compile(r"\b(Jews|Jewish|antisemitic|Muslims?|Arabs|immigrants|Israelis|Saudis?|Chinese people|racist)\b")

def main():
    events = json.loads((ROOT / "data" / "events.json").read_text(encoding="utf-8"))
    media = json.loads((ROOT / "data" / "media.json").read_text(encoding="utf-8")).get("events", {})
    ids = {e["id"] for e in events}
    bad, todo, ok = [], [], 0
    for e in events:
        if e.get("evidence_strength") not in ("unproven", "disproven"):
            continue
        rec = e.get("record")
        if not rec:
            todo.append(e["id"]); continue
        miss = [k for k in REC_KEYS if not rec.get(k)]
        inq = rec.get("inquiry") or {}
        miss += [f"inquiry.{k}" for k in INQUIRY if not inq.get(k)]
        if inq.get("independent") not in ("yes", "partly", "no"): miss.append("inquiry.independent must be yes, partly or no")
        if inq.get("claim") and not inq["claim"].startswith("That "): miss.append("inquiry.claim must be one sentence that starts with 'That'")
        cl = e.get("claims") or []
        if not rec.get("group_note") and GROUPS.search(json.dumps([rec, cl], ensure_ascii=False)): miss.append("group_note: this record names a people, religion or nationality")
        if not cl: miss.append("claims")
        miss += [f"claims[{i}].label" for i, c in enumerate(cl) if c.get("label") not in LABELS]
        if not e.get("timeline"): miss.append("timeline")
        if not [r for r in e.get("related", []) if r in ids]: miss.append("related")
        src = {s["id"] for s in e.get("sources", [])}
        if not src: miss.append("sources")
        used = set(re.findall(r"\[(s\d+)\]", json.dumps(e)))
        miss += [f"unknown source {s}" for s in sorted(used - src)]
        for c in cl + rec.get("proponent_evidence", []) + [x for k in ("documented_facts", "contradictory_evidence", "alternative_explanations") for x in rec.get(k, []) if isinstance(x, dict)]:
            miss += [f"unknown source {s}" for s in c.get("sources_for", []) if s not in src]
        if e["id"] not in media: miss.append("image (data/media.json): add one if an openly licensed image exists")
        if miss: bad.append((e["id"], miss))
        else: ok += 1
    print(f"Claims records complete: {ok}")
    for i, m in bad: print(f"  {i}: missing {', '.join(m)}")
    if todo: print(f"Claims entries not yet converted to full records ({len(todo)}): {', '.join(todo)}")
    hard = [b for b in bad if any(not x.startswith("image") for x in b[1])]
    sys.exit(1 if hard else 0)

if __name__ == "__main__":
    main()
