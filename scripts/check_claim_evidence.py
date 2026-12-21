#!/usr/bin/env python3
"""Check sentence-level evidence files (data/evidence/<event id>.json, evidence standard section 11).

For every event with "claim_evidence": true, and every file in data/evidence/, this checks that:
- the file exists, names its event, and every claim has an id, a section, text, a verdict and evidence;
- each claim's text appears exactly once, word for word, in the section it names
  (for a statement, it equals the quote at that position in what_those_responsible_said);
- the converted prose sections are fully covered: nothing in them is left outside a claim;
- the [sN] markers inside a claim's text are the same sources its evidence cites, and every source exists;
- every piece of evidence has a locator and a non-empty excerpt.
Run before opening a pull request. Exit 1 on any problem."""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PROSE = ("what_happened", "who_was_affected", "what_the_records_show")
VERDICTS = {"supported", "partly-supported", "not-found"}
MARK = re.compile(r"\s*\[(s\d+)\]")


def check(ev, data):
    probs = []
    if data.get("event") != ev["id"]:
        probs.append(f"file names event {data.get('event')!r}")
    srcs = {s["id"] for s in ev.get("sources", [])}
    sections = ev.get("sections", {})
    said = sections.get("what_those_responsible_said") or []
    seen, by_section = set(), {}
    for c in data.get("claims", []):
        cid = c.get("id") or "?"
        if cid in seen: probs.append(f"{cid}: duplicate id")
        seen.add(cid)
        for k in ("section", "text", "verdict", "evidence"):
            if not c.get(k): probs.append(f"{cid}: missing {k}")
        if c.get("verdict") and c["verdict"] not in VERDICTS:
            probs.append(f"{cid}: verdict must be one of {', '.join(sorted(VERDICTS))}")
        sec, text = c.get("section"), c.get("text") or ""
        if sec == "what_those_responsible_said":
            i = c.get("item")
            if not isinstance(i, int) or i >= len(said) or said[i].get("quote") != text:
                probs.append(f"{cid}: text is not the quote at what_those_responsible_said[{i}]")
            cited = {said[i].get("source_id")} if isinstance(i, int) and i < len(said) else set()
        else:
            raw = sections.get(sec)
            if not isinstance(raw, str):
                probs.append(f"{cid}: section {sec!r} is not a prose section of this event"); continue
            n = raw.count(text)
            if n != 1: probs.append(f"{cid}: text found {n} times in {sec} (must be exactly once, word for word)")
            by_section.setdefault(sec, []).append(text)
            cited = set(MARK.findall(text))
        used = {x.get("source") for x in c.get("evidence", [])}
        for s in sorted(used - srcs): probs.append(f"{cid}: unknown source {s}")
        if cited - used: probs.append(f"{cid}: cites {', '.join(sorted(cited - used))} in the text but gives no passage from it")
        if used - cited: probs.append(f"{cid}: evidence from {', '.join(sorted(used - cited))} is not cited in the text; add the marker or move the passage")
        for j, x in enumerate(c.get("evidence", [])):
            if not (x.get("excerpt") or "").strip(): probs.append(f"{cid}: evidence {j + 1} has no excerpt")
            if not (x.get("locator") or "").strip(): probs.append(f"{cid}: evidence {j + 1} has no locator (page, paragraph or section)")
    for sec, texts in by_section.items():
        rest = sections[sec]
        for t in texts: rest = rest.replace(t, "", 1)
        if rest.strip(): probs.append(f"{sec}: text not covered by any claim: {rest.strip()[:90]!r}")
    for sec in PROSE:
        if sections.get(sec) and sec not in by_section:
            probs.append(f"{sec}: has text but no claims")
    return probs


def main():
    events = {e["id"]: e for e in json.loads((ROOT / "data" / "events.json").read_text(encoding="utf-8"))}
    folder = ROOT / "data" / "evidence"
    files = {p.stem: p for p in folder.glob("*.json")} if folder.exists() else {}
    flagged = {i for i, e in events.items() if e.get("claim_evidence")}
    bad = 0
    for i in sorted(flagged | set(files)):
        ev, path = events.get(i), files.get(i)
        if not ev: print(f"  {i}: evidence file has no matching event"); bad += 1; continue
        if not path: print(f"  {i}: claim_evidence is true but data/evidence/{i}.json is missing"); bad += 1; continue
        if not ev.get("claim_evidence"): print(f"  {i}: has an evidence file but claim_evidence is not true, so the site will not show it"); bad += 1; continue
        data = json.loads(path.read_text(encoding="utf-8"))
        probs = check(ev, data)
        cl = data.get("claims", [])
        partly = sum(1 for c in cl if c.get("verdict") != "supported")
        if probs:
            bad += 1
            print(f"  {i}: {len(probs)} problem(s)")
            for p in probs: print(f"      {p}")
        else:
            print(f"  {i}: {len(cl)} claims linked, {partly} not fully supported")
    print(f"Events with sentence-level evidence: {len(flagged)}; with problems: {bad}")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
