#!/usr/bin/env python3
"""Check sentence-level evidence files (data/evidence/<event id>.json, evidence standard section 11).

For every event with "claim_evidence": true, and every file in data/evidence/, this checks that:
- the file exists, names its event, and every claim has an id, a section, text, a verdict and evidence;
- each claim's text appears exactly once, word for word, in the section it names
  (for a statement, it equals the quote at that position in what_those_responsible_said);
- the converted prose sections are fully covered: nothing in them is left outside a claim;
- the [sN] markers inside a claim's text are the same sources its evidence cites, and every source exists;
- every piece of evidence has a locator and a non-empty excerpt.

It also checks the main claims that carry their own rating ("key_claims" in the same file, section 23;
the event has "claim_ratings": true):
- each has an id (k1, k2 ...), a claim, a label from data/evidence-ratings.json and a "why";
- every passage, for or against, names one of the event's own sources, that source is Tier 1 or 2 and its
  link_status starts with "opened and read", and the passage has a locator and an excerpt;
- established: passages from two different sources, one of them Tier 1, and nothing listed against;
- well-documented: at least one supporting passage;
- contested: at least one passage for and one against;
- unproven: its "why" says what is missing (passages are optional);
- disproven: at least one passage against;
- the five labels and their meanings are the same in data/evidence-ratings.json and assets/js/story.js.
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


def check_rated(ev, data, labels):
    """The main claims of a record, each with its own rating (section 23)."""
    probs, seen = [], set()
    srcs = {s["id"]: s for s in ev.get("sources", [])}
    kc = data.get("key_claims")
    if not isinstance(kc, list) or not 3 <= len(kc) <= 8:
        return ["key_claims: a rated record needs 3 to 8 main claims"]
    for c in kc:
        cid = c.get("id") or "?"
        if not re.fullmatch(r"k\d+", cid): probs.append(f"{cid}: id must look like k1")
        if cid in seen: probs.append(f"{cid}: duplicate id")
        seen.add(cid)
        for k in ("claim", "label", "why", "checked"):
            if not str(c.get(k) or "").strip(): probs.append(f"{cid}: missing {k}")
        if MARK.search(c.get("claim") or "") or MARK.search(c.get("why") or ""): probs.append(f"{cid}: no [sN] markers here; the passages carry the sources")
        label = c.get("label")
        if label not in labels: probs.append(f"{cid}: label must be one of {', '.join(labels)}"); continue
        ev_for, ev_against = c.get("evidence") or [], c.get("against") or []
        for side, items in (("evidence", ev_for), ("against", ev_against)):
            for j, x in enumerate(items):
                s = srcs.get(x.get("source"))
                where = f"{cid}: {side} {j + 1}"
                if not s: probs.append(f"{where} names unknown source {x.get('source')!r}"); continue
                if s.get("tier") not in (1, 2): probs.append(f"{where} is from a Tier {s.get('tier')} source; only Tier 1 and 2 can carry a rating")
                if not str(s.get("link_status") or "").startswith("opened and read"): probs.append(f"{where}: source {s['id']} is not marked 'opened and read'")
                if not (x.get("excerpt") or "").strip(): probs.append(f"{where} has no excerpt")
                if not (x.get("locator") or "").strip(): probs.append(f"{where} has no locator (page, paragraph or section)")
        for_srcs = {x.get("source") for x in ev_for if x.get("source") in srcs}
        if label == "established":
            if len(for_srcs) < 2: probs.append(f"{cid}: established needs passages from two different sources")
            if not any(srcs[i].get("tier") == 1 for i in for_srcs): probs.append(f"{cid}: established needs a passage from a Tier 1 source")
            if ev_against: probs.append(f"{cid}: established cannot list passages against it; use contested")
        if label == "well-documented" and not ev_for: probs.append(f"{cid}: well-documented needs a supporting passage")
        if label == "contested" and not (ev_for and ev_against): probs.append(f"{cid}: contested needs a passage for and a passage against")
        if label == "disproven" and not ev_against: probs.append(f"{cid}: disproven needs a passage against the claim; a lack of proof is unproven")
    return probs


def labels_match():
    """The ratings file is the one list; story.js repeats it for the page and must say the same."""
    data = json.loads((ROOT / "data" / "evidence-ratings.json").read_text(encoding="utf-8"))["ratings"]
    js = (ROOT / "assets" / "js" / "story.js").read_text(encoding="utf-8")
    def table(name):
        body = re.search(r"var %s = \{(.*?)\};" % name, js, re.S).group(1)
        return dict((a or b, c.replace("\\'", "'")) for a, b, c in re.findall(r"(?:'([\w-]+)'|([\w]+)): '((?:[^'\\]|\\.)*)'", body))
    probs = []
    if list(table("CLAIM_LABELS").items()) != [(r["key"], r["en"]) for r in data]: probs.append("CLAIM_LABELS in assets/js/story.js differs from data/evidence-ratings.json")
    if list(table("CLAIM_MEANS").items()) != [(r["key"], r["means_en"]) for r in data]: probs.append("CLAIM_MEANS in assets/js/story.js differs from data/evidence-ratings.json")
    for r in data:
        if not all(str(r.get(k) or "").strip() for k in ("key", "en", "es", "means_en", "means_es")): probs.append(f"evidence-ratings.json: {r.get('key')} is missing a name or a meaning")
    return [r["key"] for r in data], probs


def main():
    events = {e["id"]: e for e in json.loads((ROOT / "data" / "events.json").read_text(encoding="utf-8"))}
    folder = ROOT / "data" / "evidence"
    files = {p.stem: p for p in folder.glob("*.json")} if folder.exists() else {}
    flagged = {i for i, e in events.items() if e.get("claim_evidence")}
    rated = {i for i, e in events.items() if e.get("claim_ratings")}
    labels, label_probs = labels_match()
    # Every record's rated list and "not rated yet" line link to this explanation; a merge once dropped it.
    if 'id="claim-ratings"' not in (ROOT / "methodology.html").read_text(encoding="utf-8"):
        label_probs.append('methodology.html has lost its section id="claim-ratings", which every record page links to')
    for p in label_probs: print(f"  {p}")
    bad = len(label_probs)
    for i in sorted(flagged | rated | set(files)):
        ev, path = events.get(i), files.get(i)
        if not ev: print(f"  {i}: evidence file has no matching event"); bad += 1; continue
        if not path: print(f"  {i}: the event is flagged but data/evidence/{i}.json is missing"); bad += 1; continue
        data = json.loads(path.read_text(encoding="utf-8"))
        probs = []
        if data.get("event") != i: probs.append(f"file names event {data.get('event')!r}")
        if ("claims" in data) != bool(ev.get("claim_evidence")): probs.append("sentence claims in the file and claim_evidence on the event must go together, or the site will not show them")
        if ("key_claims" in data) != bool(ev.get("claim_ratings")): probs.append("key_claims in the file and claim_ratings on the event must go together, or the site will not show them")
        if "claims" not in data and "key_claims" not in data: probs.append("the file has neither sentence claims nor rated main claims")
        if ev.get("claim_evidence") and "claims" in data: probs += check(ev, data)
        if ev.get("claim_ratings") and "key_claims" in data: probs += check_rated(ev, data, labels)
        cl, kc = data.get("claims", []), data.get("key_claims", [])
        partly = sum(1 for c in cl if c.get("verdict") != "supported")
        if probs:
            bad += 1
            print(f"  {i}: {len(probs)} problem(s)")
            for p in probs: print(f"      {p}")
        else:
            said = []
            if cl: said.append(f"{len(cl)} sentences linked, {partly} not fully supported")
            if kc: said.append(f"{len(kc)} main claims rated (" + ", ".join(f"{sum(1 for c in kc if c['label'] == k)} {k}" for k in labels if any(c["label"] == k for c in kc)) + ")")
            print(f"  {i}: {'; '.join(said)}")
    print(f"Events with sentence-level evidence: {len(flagged)}; with rated main claims: {len(rated)}; problems: {bad}")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
