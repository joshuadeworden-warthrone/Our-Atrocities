#!/usr/bin/env python3
"""Build data/web.json, the graph behind the Historical Web (web.html).

The graph makes no claims of its own. Every link comes from one of four places:
  statement  a hand-checked link in data/web-links.json that quotes a sentence of an archive record
  checked    a line in data/leaders.json whose quote was checked against an opened source
  record     a record's own "responsible" field, or a personal story's parent record
  archive    a record filed inside a larger one (field "parent")

Records on unproven or disproven claims are left out, so an accusation never becomes a line.
Editorial "related" lists are left out too, because they carry no evidence.

  python3 scripts/build_web.py          write data/web.json
  python3 scripts/build_web.py --check  only check that every quoted sentence still exists
"""
import json
import re
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
# Different spellings of one government. Different states (German Empire, Nazi Germany) stay apart.
PARTY_ALIASES = {"Great Britain": "United Kingdom", "Islamic State (ISIS)": "Islamic State", "Empire of Japan": "Japan", "Government of Eritrea": "Eritrea", "People's Republic of China": "China"}
PARTY_NAMES = {"United Kingdom": "United Kingdom and Great Britain"}
SKIP_PARTIES = {"No state party", "Disputed", "Various"}
NOT_GOVERNMENTS = {
    "Hamas", "Hezbollah", "Taliban", "Islamic State", "al-Qaeda", "National Liberation Front", "FMLN", "Biafra",
    "Tigray People's Liberation Front", "Iraqi insurgent and militia groups", "Syrian armed opposition groups",
    "Rapid Support Forces (Sudan)", "M23 / AFC rebels", "Haitian armed gangs", "Irgun (Irgun Zvai Le'umi)",
    "Irgun and Lehi", "LTTE (Tamil Tigers)", "Houthis (Ansar Allah)", "Jewish diaspora rebels", "First Crusade armies",
    "Crusader bands and local mobs", "Town councils and mobs", "Wampanoag-led alliance",
    "Constantinople crowds", "Huang Chao's rebel army", "Vendéan royalist and Catholic rebels", "Zanj rebels",
    "Zaporozhian Cossacks and allied rebels", "Catholic Church and northern French crusaders",
}
ORGANIZATION_PARTIES = {"United Nations"}
LAW_TYPES = {"rights-law", "welfare-opportunity", "environment-health"}
LAW_WORDS = re.compile(r"\b(Act|Amendments?|Bill|Order|Treaty|Ordinance|Charter|Declaration|Proclamation|Protocol|Ban|Medicare)\b")
# A full stop after these does not end a sentence.
ABBREV = re.compile(r"(?:\b(?:v|Lt|Col|Gen|Maj|Capt|Sgt|Dr|Mr|Mrs|Ms|St|No|Jr|Sr|vs|Pub|Stat|Rep|Sen|Gov|Brig|Prof|[A-Z])|\b[A-Z]\.[A-Z])\.$")


def load(name):
    return json.loads((DATA / name).read_text(encoding="utf-8"))


def slug(text):
    text = unicodedata.normalize("NFD", text).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


def sentences(text):
    """Split into sentences, keeping trailing [s1] markers with the sentence they cite."""
    out, start = [], 0
    for m in re.finditer(r"[.!?]['\"”’)]*(?:\s*\[s\d+\])*\s+(?=[A-Z'\"‘“(ÁÉÓÖ0-9])", text):
        if ABBREV.search(text[start:m.start() + 1]):
            continue
        out.append(text[start:m.end()].strip())
        start = m.end()
    out.append(text[start:].strip())
    return [s for s in out if s]


def is_theory(ev):
    return ev.get("evidence_strength") in ("unproven", "disproven")


def record_kind(ev):
    kind = ev["type"]["primary"]
    if ev.get("kind") != "positive":
        return "event"
    if kind == "justice-accountability":
        return "investigation"
    if kind == "redress-apology":
        return "outcome"
    if kind in LAW_TYPES and LAW_WORDS.search(ev["title"]):
        return "law"
    return "event"


def build(check_only=False):
    records = {}
    for name in ("events.json", "expansion.json", "good.json"):
        for ev in load(name):
            records.setdefault(ev["id"], ev)
    curated, leaders, people = load("web-links.json"), load("leaders.json")["leaders"], load("people.json")["people"]
    problems, nodes, links, sources, source_ids = [], {}, {}, [], {}

    def source(owner, src):
        key = (src.get("url") or "", src.get("title") or "")
        if key not in source_ids:
            source_ids[key] = len(sources)
            row = {"t": src.get("title"), "p": src.get("publisher"), "u": src.get("url"), "r": src.get("tier"), "o": owner, "i": src.get("id")}
            if src.get("archived_url"):
                row["a"] = src["archived_url"]
            sources.append(row)
        return source_ids[key]

    def record_sources(ev, ids=None):
        return [source(ev["id"], s) for s in ev["sources"] if ids is None or s["id"] in ids]

    def add_record(rid):
        if rid in nodes:
            return
        ev = records[rid]
        nodes[rid] = {"id": rid, "name": ev["title"], "kind": record_kind(ev), "about": ". ".join(x for x in (ev["date"].get("display"), ev["location"].get("name")) if x),
                      "url": f"events/{rid}.html?view=text", "status": ev["status"]}

    def add_link(a, b, relation, level, evidence, stage=None, review=False):
        key = (a, relation, b)
        link = links.setdefault(key, {"a": a, "b": b, "rel": relation, "level": level, "ev": []})
        if stage:
            link["stage"] = stage
        if review:
            link["review"] = True
        link["ev"].append(evidence)

    # Named people and institutions.
    leader_ids = {l["id"] for l in leaders}
    for ent in curated["entities"]:
        if ent["id"] in records or ent["id"] in leader_ids:
            problems.append(f"entity {ent['id']} repeats an existing record or person")
        nodes[ent["id"]] = {"id": ent["id"], "name": ent["name"], "kind": ent["kind"], "about": ent["about"]}
    for person in leaders:
        nodes[person["id"]] = {"id": person["id"], "name": person["name"], "kind": "person", "about": f"{person['office']}, {person['term']}" if person.get("term") else person["office"],
                               "url": f"people/{person['id']}.html", "status": person["status"]}

    party_node = {}
    for ev in records.values():
        if is_theory(ev):
            continue
        for r in ev["responsible"]:
            party = PARTY_ALIASES.get(r["party"], r["party"])
            if party in SKIP_PARTIES or re.search(r"\b(accus|alleg)", r.get("unit") or "", re.I):
                continue
            pid = party_node.setdefault(party, slug(party))
            if pid in records or pid in leader_ids:  # e.g. the Congo Free State is both a state and a record
                pid = party_node[party] = pid + "-party"
            if pid not in nodes:
                kind = "movement" if party in NOT_GOVERNMENTS else "organization" if party in ORGANIZATION_PARTIES else "government"
                nodes[pid] = {"id": pid, "name": PARTY_NAMES.get(party, party), "kind": kind, "about": "Named in archive records as a responsible or acting party."}
            unit = r.get("unit") or ""
            if ev.get("kind") == "positive":
                relation = "is recorded as an actor in"
            elif ev["type"]["primary"] == "protest-resistance":
                relation = "is the authority challenged in"
            elif unit.startswith("Support"):
                relation = "is recorded in a supporting role in"
            elif ev["type"]["primary"] == "justice-accountability":
                relation = "is named in"
            else:
                relation = "is recorded as a responsible party in"
            add_record(ev["id"])
            add_link(pid, ev["id"], relation, "record", {"q": f"{r['party']}: {unit}" if unit else r["party"], "rec": ev["id"], "s": record_sources(ev)}, review=ev["status"] != "published")
        parent = ev.get("parent")
        if parent in records and not is_theory(records[parent]):
            add_record(ev["id"]); add_record(parent)
            add_link(ev["id"], parent, "is filed in this archive as part of", "archive",
                     {"q": "An editorial grouping: this record describes an incident inside the larger one.", "rec": ev["id"], "s": []}, review=ev["status"] != "published")

    # Hand-checked links that quote a record's own sentence.
    for link in curated["links"]:
        where = f"{link['from']} -> {link['to']}"
        ev = records.get(link["record"])
        if not ev:
            problems.append(f"{where}: record {link['record']} does not exist")
            continue
        for end in (link["from"], link["to"]):
            if end in records:
                if is_theory(records[end]):
                    problems.append(f"{where}: {end} is a claims record; claims never become links")
                add_record(end)
            elif end not in nodes:
                problems.append(f"{where}: {end} is not a known entity")
        found = [s for key in ("what_happened", "who_was_affected", "what_the_records_show")
                 for s in sentences(ev["sections"].get(key) or "") if link["quote"] in s]
        if not found:
            problems.append(f"{where}: record {link['record']} no longer says \"{link['quote']}\"")
            continue
        sentence = found[0]
        cited = re.findall(r"\[(s\d+)\]", sentence)
        evidence = {"q": re.sub(r"\s*\[s\d+\]", "", sentence), "rec": ev["id"], "s": record_sources(ev, cited or None)}
        if not cited:
            evidence["whole"] = True  # the record lists its sources but does not tie one to this sentence
        add_link(link["from"], link["to"], link["relation"], "statement", evidence, link.get("stage"), ev["status"] != "published")

    # Checked lines about presidents and public figures.
    excluded = curated["people_links_excluded"]
    for person in leaders:
        sids = {s["id"]: s for s in person["sources"]}
        for rid in excluded.get(person["id"], []):
            if not any(rid in item.get("records", []) for part in ("good", "bad", "disputed") for item in person[part]):
                problems.append(f"{person['id']}: excluded link {rid} is no longer on the People page")
        for part in ("good", "bad", "disputed"):
            for item in person[part]:
                check = item.get("check") or {}
                if check.get("status") != "confirmed" or person["status"] != "published":
                    continue
                for rid in item.get("records", []):
                    if rid not in records or is_theory(records[rid]) or rid in excluded.get(person["id"], []):
                        continue
                    add_record(rid)
                    ids = [source(person["id"], sids[s]) for s in item["sources"] if s in sids]
                    evidence = {"q": item["text"], "who": person["id"], "s": ids}
                    if check.get("record") in records:
                        evidence["rec"] = check["record"]
                        if not ids:
                            evidence["s"], evidence["whole"] = record_sources(records[check["record"]]), True
                    add_link(person["id"], rid, "is connected by a checked statement to", "checked", evidence)

    for person in people:
        ev = records.get(person["event"])
        if ev and not is_theory(ev):
            add_record(ev["id"])
            nodes[person["id"]] = {"id": person["id"], "name": person["name"], "kind": "person", "about": person["role"], "url": f"people/{person['id']}.html", "status": person["status"]}
            add_link(person["id"], ev["id"], "has a personal story within", "record",
                     {"q": person["role"], "who": person["id"], "s": [source(person["id"], s) for s in person["sources"]]}, review=person["status"] != "published")

    if problems:
        raise SystemExit("Historical Web problems:\n  " + "\n  ".join(problems) + "\nFix the quote or the link in data/web-links.json, then run scripts/build_web.py again.")
    linked = {end for key in links for end in (key[0], key[2])}
    graph = {"_note": "Generated by scripts/build_web.py. Do not edit by hand.",
             "nodes": sorted((n for n in nodes.values() if n["id"] in linked), key=lambda n: n["id"]),
             "links": sorted(links.values(), key=lambda l: (l["a"], l["b"], l["rel"])), "sources": sources}
    for link in graph["links"]:
        for ev in link["ev"]:
            if not ev["s"] and link["level"] != "archive":
                raise SystemExit(f"{link['a']} -> {link['b']}: evidence without a source")
    if not check_only:
        (DATA / "web.json").write_text(json.dumps(graph, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    return graph


if __name__ == "__main__":
    g = build("--check" in sys.argv)
    levels = {}
    for l in g["links"]:
        levels[l["level"]] = levels.get(l["level"], 0) + 1
    print(f"Historical Web: {len(g['nodes'])} entries, {len(g['links'])} links ({', '.join(f'{v} {k}' for k, v in sorted(levels.items()))}), {sum(1 for l in g['links'] if l.get('review'))} from records under review")
