#!/usr/bin/env python3
"""Build data/web.json, the graph behind the Historical Web (web.html).

The graph makes no claims of its own. Every link comes from one of four places:
  statement  a hand-checked link in data/web-links.json that quotes a sentence of an archive record
  checked    a line in data/leaders.json whose quote was checked against an opened source
  record     a record's own "responsible" field, or a personal story's parent record
  archive    a record filed inside a larger one (field "parent")

Records on unproven or disproven claims are left out, so an accusation never becomes a line.
Editorial "related" lists are left out too, because they carry no evidence.

The topic webs (data/topic-webs.json) follow the same rule. Each of their points and threads quotes an
archive record, a checked line on the People page, or a source that was opened and read on a stated date.

  python3 scripts/build_web.py          write data/web.json and data/topics.json
  python3 scripts/build_web.py --check  only check that every quoted sentence still exists
"""
import json
import re
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
LEDGER = ("good", "bad", "faults", "disputed")  # the lists of lines on a leader's page
# Different spellings of one government. Different states (German Empire, Nazi Germany) stay apart.
PARTY_ALIASES = {"Great Britain": "United Kingdom", "Islamic State (ISIS)": "Islamic State", "Empire of Japan": "Japan", "Government of Eritrea": "Eritrea", "People's Republic of China": "China"}
PARTY_NAMES = {"United Kingdom": "United Kingdom and Great Britain"}
MONTHS = "January February March April May June July August September October November December".split()
NOT_WARS = {"jeffrey-epstein", "follow-the-money", "civil-rights-movement", "cia-coups", "slavery-to-jim-crow", "who-owns-the-media", "monopolies", "europe-money", "revolving-door"}  # topic webs that are not a step in the chain of wars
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


# What a connection means. The words the reader sees for each are in assets/js/web-means.js. Rules: docs/historical-web.md, "What a connection means".
MEANINGS = ("directed", "authorized", "funded", "investigated", "exposed", "opposed", "alleged", "related", "responsible", "harmed")
# What a line made from a record's own field means. "supporting role" is not "related": the record does name that party.
FIELD_MEANINGS = {"is recorded as a responsible party in": ("responsible", "from"), "is recorded in a supporting role in": ("responsible", "from"), "is the authority challenged in": ("opposed", "to"),
                  "has a personal story within": ("harmed", "from")}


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


def years_in(text):
    """Every year in a text, in order. "1937-38" counts as 1937 and 1938."""
    out = []
    for m in re.finditer(r"\b(1[0-9]{3}|20[0-9]{2})(?:\s?[–-]\s?(\d{2}))?\b(?!\d)", text):
        out.append(int(m.group(1)))
        if m.group(2) and int(m.group(1)[2:]) < int(m.group(2)):
            out.append(int(m.group(1)[:2] + m.group(2)))
    return out


def dates_of(where, when, quotes, problems):
    """The years a connection covers, taken only from its quoted words. None when the quotes do not date it.

    `when` is set by hand where a quote holds several years: [year], [first, last], or false when none of them dates the connection."""
    found = [y for q in quotes for y in years_in(q)]
    if when is False:
        return None
    if when:
        if any(y not in found for y in when) or list(when) != sorted(when) or len(when) > 2:
            problems.append(f"{where}: when {when} must be one or two years, in order, from the quoted words")
        return [when[0], when[-1]]
    if len(set(found)) == 1:
        return [found[0], found[0]]
    if len(found) == 2 and any(re.search(rf"\b{found[0]}\s?(?:[–-]|to|until)\s?(?:{found[1]}|{str(found[1])[2:]})\b", q) for q in quotes):
        return found
    return None


def event_years(ev):
    """The years of the event itself, for a connection whose own date no source gives."""
    ys = [re.match(r"\d{4}", str(ev["date"].get(k) or "")) for k in ("start", "end")]
    ys = [int(y.group(0)) for y in ys if y]
    return [ys[0], ys[-1]] if ys else None


def meaning(where, item, problems):
    """The meaning set by hand, and which end it describes ("to" for the second)."""
    if item.get("means") not in MEANINGS:
        problems.append(f"{where}: `means` must be one of {', '.join(MEANINGS)}")
    if item.get("bears") not in (None, "to"):
        problems.append(f"{where}: `bears` can only be \"to\"")
    return item.get("means"), item.get("bears")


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
    problems, nodes, links, sources, source_ids, whens, unset = [], {}, {}, [], {}, {}, []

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
                      "url": f"events/{rid}.html", "status": ev["status"]}

    def add_link(a, b, relation, level, evidence, stage=None, review=False, means="related", bears=None, when=None):
        key = (a, relation, b)
        link = links.setdefault(key, {"a": a, "b": b, "rel": relation, "level": level, "means": means, "ev": []})
        if bears == "to" and means != "related":
            link["bears"] = "b"  # the meaning describes the second entry, not the first
        if when is not None:
            whens[key] = when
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
            add_link(pid, ev["id"], relation, "record", {"q": f"{r['party']}: {unit}" if unit else r["party"], "rec": ev["id"], "s": record_sources(ev)}, None, ev["status"] != "published", *FIELD_MEANINGS.get(relation, ("related", None)))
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
        add_link(link["from"], link["to"], link["relation"], "statement", evidence, link.get("stage"), ev["status"] != "published", *meaning(where, link, problems), link.get("when"))

    # Checked lines about presidents and public figures.
    excluded, chosen = curated["people_links_excluded"], curated["people_meanings"]
    for person in leaders:
        sids = {s["id"]: s for s in person["sources"]}
        for rid in excluded.get(person["id"], []):
            if not any(rid in item.get("records", []) for part in LEDGER for item in person.get(part, [])):
                problems.append(f"{person['id']}: excluded link {rid} is no longer on the People page")
        for part in LEDGER:
            for item in person.get(part, []):
                check = item.get("check") or {}
                if check.get("status") != "confirmed" or person["status"] != "published":
                    continue
                for rid in item.get("records", []):
                    if rid not in records or is_theory(records[rid]) or rid in excluded.get(person["id"], []):
                        continue
                    add_record(rid)
                    ids = [source(person["id"], sids[s]) for s in item["sources"] if s in sids]
                    evidence = {"q": item["text"], "who": person["id"], "s": ids}
                    if part == "disputed":
                        evidence["disputed"] = True
                    pick = chosen.get(person["id"], {}).get(rid)
                    if pick is None:
                        unset.append(f"{person['id']} and {rid}")
                    pick = pick if isinstance(pick, dict) else {"means": pick or "related"}
                    if check.get("record") in records:
                        evidence["rec"] = check["record"]
                        if not ids:
                            evidence["s"], evidence["whole"] = record_sources(records[check["record"]]), True
                    add_link(person["id"], rid, "is connected by a checked statement to", "checked", evidence, None, False, *meaning(f"{person['id']} and {rid} (people_meanings)", pick, problems), pick.get("when"))

    for person in people:
        ev = records.get(person["event"])
        if ev and not is_theory(ev):
            add_record(ev["id"])
            nodes[person["id"]] = {"id": person["id"], "name": person["name"], "kind": "person", "about": person["role"], "url": f"people/{person['id']}.html", "status": person["status"]}
            add_link(person["id"], ev["id"], "has a personal story within", "record",
                     {"q": person["role"], "who": person["id"], "s": [source(person["id"], s) for s in person["sources"]]}, None, person["status"] != "published", curated["story_meanings"].get(person["id"], "harmed"))

    # How strong the evidence is, when it happened, and what the people concerned said about it.
    for key, link in links.items():
        ev = records.get(link["ev"][0].get("rec")) or records.get(key[2]) or records.get(key[0])
        cited = [([sources[i] for i in e["s"]], e.get("whole")) for e in link["ev"]]
        link["proof"] = ("grouping" if link["level"] == "archive" else "alleged" if link["means"] == "alleged" else "listed" if link["level"] == "record"
                         else "record" if not link.get("review") and any(s and (all if whole else any)(x["r"] == 1 for x in s) for s, whole in cited) else "reported")
        years = dates_of(f"{key[0]} -> {key[2]}", whens.get(key), [e["q"] for e in link["ev"]], problems) if link["level"] in ("statement", "checked") else None
        if years:
            link["y"] = years
        elif ev and event_years(ev):
            link["y"], link["about"] = event_years(ev), True  # these are the event's years; no source here dates the connection
        said = []
        for rid in (r for r in (key[0], key[2]) if r in records):
            for row in records[rid]["sections"].get("what_those_responsible_said") or []:
                ids = [s for s in records[rid]["sources"] if s["id"] == row.get("source_id")]
                if row.get("quote") and ids and any(speaks(nodes[e], row["speaker"]) for e in (key[0], key[2])):
                    said.append({"who": row["speaker"], "q": row["quote"], "date": row.get("date"), "rec": rid, "s": source(rid, ids[0])})
        if said:
            link["said"] = said[:4]
    # What each record itself says is disputed, its sources, and what followed. Loaded only when a reader opens a connection or a record.
    details = {}
    for rid in [n for n in nodes if n in records]:
        ev, row = records[rid], {}
        row["s"] = record_sources(ev)
        disputed = [{"q": d["question"], "v": [[p["view"], *[source(rid, s) for s in ev["sources"] if s["id"] == p.get("source_id")]] for p in d["positions"]]} for d in ev["sections"].get("what_is_disputed") or [] if d.get("positions")]
        if disputed:
            row["d"] = disputed
        acc = ev.get("accountability", {})
        for short, rows in (("c", acc.get("after", {}).get("changed")), ("f", acc.get("fates"))):
            if rows:
                row[short] = [[r.get("when") or f"{r['name']}, {r['role']}", re.sub(r"\s*\[s\d+\]", "", r["text"]), *[source(rid, s) for s in ev["sources"] if f"[{s['id']}]" in r["text"]]] for r in rows]
        details[rid] = row
    if unset:
        print("No meaning chosen yet, so shown as Related (people_meanings in data/web-links.json): " + "; ".join(sorted(set(unset))))
    problems += [f"people_meanings: {who} has no checked line about {rid}" for who, rows in chosen.items() for rid in rows if (who, "is connected by a checked statement to", rid) not in links]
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
        (DATA / "web-details.json").write_text(json.dumps({"_note": "Generated by scripts/build_web.py. Do not edit by hand. s: sources, d: what is disputed, c: what changed, f: what happened to those responsible.", "records": details}, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
        (DATA / "web.json").write_text(json.dumps(graph, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    return graph


def speaks(node, speaker):
    """Is this entry the one speaking? A person by surname, anything else by its full name or initials."""
    name = re.sub(r"\s*\(.*\)", "", node["name"])
    if node["kind"] == "person":
        return bool(re.search(rf"\b{re.escape(name.split()[-1])}\b", speaker)) and name.split()[-1] not in ("Jr.", "Sr.")
    if node["kind"] not in ("organization", "corporation", "military"):
        return False
    short = re.search(r"\(([A-Z][A-Za-z0-9.]+)\)", node["name"])
    return any(re.match(rf"{re.escape(n)}\b", speaker) for n in [name] + ([short.group(1)] if short else []))


def record_passages(ev):
    """Every citable passage of a record as (text, source ids, date or None)."""
    sections = ev["sections"]
    for text in [sections.get(k) or "" for k in ("what_happened", "who_was_affected", "what_the_records_show")] + [c["text"] for c in ev.get("context", [])]:
        for s in sentences(text):
            yield s, re.findall(r"\[(s\d+)\]", s), None
    for claim in ev.get("claims", []):
        if claim.get("label") in ("established", "well-documented"):
            for s in sentences(claim["evidence"]):
                yield s, re.findall(r"\[(s\d+)\]", s), None
    for row in ev.get("timeline", []):
        yield row["event"], [row["source_id"]], row["date"]
    for row in ev.get("declassified", []):
        yield row["what"], [row["source_id"]], row["date"]
    for row in sections.get("what_those_responsible_said") or []:
        if row.get("quote") and row.get("source_id"):
            yield f"{row['speaker']}: \"{row['quote']}\"", [row["source_id"]], row.get("date")


# What happened afterward, in "Who benefited, who paid". The words the reader sees are in web-trail.js.
AFTERWARD = {"tried", "convicted", "fined", "settled", "repaid", "ordered", "finding", "regret", "pardoned", "undone", "nothing", "free", "undecided", "unknown"}
STANDINGS = ("convicted", "finding", "charged", "investigated", "settled", "testified", "business", "survivor")  # the words shown for each are in assets/js/web-case.js
ALLEGED = re.compile(r"\b(alleg|reportedly|accus|claim(ed|s) that|government says|contend)", re.I)


def proof_of(item, ev):
    """How strong the proof is: "record" (a ruling, official finding or original document), "reported" or "alleged".

    A hand-set `proof` wins. Otherwise only evidence that cites primary sources, in a published record, counts as "record"."""
    if item.get("proof"):
        return item["proof"]
    if any(not e.get("review") and e["s"] and (all if e.get("whole") else any)(s.get("r") == 1 for s in e["s"]) for e in ev):
        return "record"
    return "record" if item.get("kind") == "law" and ev else "reported"


def build_topics(check_only=False):
    data, leaders = load("topic-webs.json"), {l["id"]: l for l in load("leaders.json")["leaders"]}
    portraits, kinds = load("portraits.json"), set("event person government military organization corporation movement law investigation outcome unknown".split())
    records = {}
    for name in ("events.json", "expansion.json", "good.json"):
        for ev in load(name):
            records.setdefault(ev["id"], ev)
    problems, faces = [], {re.sub(r"[^a-z]", "", l["name"].lower()): l["id"] for l in leaders.values() if portraits.get(l["id"], {}).get("src", "").startswith("assets/")}
    extra = load("web-portraits.json")  # portraits of people with no page of their own
    faces = {**{re.sub(r"[^a-z]", "", p["name"].lower()): i for i, p in extra.items()}, **faces}
    portraits = {**extra, **portraits}
    documents, pictures = load("web-documents.json"), load("media.json")["events"]

    def src(s):
        row = {"t": s.get("title"), "p": s.get("publisher"), "u": s.get("url"), "r": s.get("tier")}
        if s.get("archived_url"):
            row["a"] = s["archived_url"]
        return row

    def resolve(where, ev):
        quote = ev["quote"]
        if "page" in ev and "source" not in ev:
            problems.append(f"{where}: only a quote from a source can have a page")
        if "source" in ev:
            s = data["sources"].get(ev["source"])
            if not s or not s.get("checked"):
                problems.append(f"{where}: source {ev['source']} is missing or has no checked date")
                return None
            out = {"q": quote, "from": "source", "checked": s["checked"], "s": [src(s)]}
            if s.get("dated"):
                out["date"] = s["dated"]
            if ev.get("page"):  # the page number printed in the document
                out["page"] = str(ev["page"])
            return out
        if "person" in ev:
            person = leaders.get(ev["person"])
            lines = [i for part in LEDGER for i in person.get(part, []) if quote in i["text"] and (i.get("check") or {}).get("status") == "confirmed"] if person else []
            if not lines:
                problems.append(f"{where}: no checked line about {ev['person']} says \"{quote}\"")
                return None
            sids = {s["id"]: s for s in person["sources"]}
            found = [src(sids[s]) for s in lines[0]["sources"] if s in sids]
            rec = lines[0]["check"].get("record")
            return {"q": lines[0]["text"], "from": "person", "who": person["id"], "s": found or [src(s) for s in records[rec]["sources"]]}
        rec = records.get(ev["record"])
        if not rec or is_theory(rec):
            problems.append(f"{where}: record {ev['record']} is missing, or is an unproven claim")
            return None
        for text, cited, date in record_passages(rec):
            if quote in text:
                out = {"q": re.sub(r"\s*\[s\d+\]", "", text), "from": "record", "rec": rec["id"], "name": rec["title"],
                       "s": [src(s) for s in rec["sources"] if not cited or s["id"] in cited]}
                if not cited:
                    out["whole"] = True
                if date:
                    out["date"] = date
                if rec["status"] != "published":
                    out["review"] = True
                return out
        problems.append(f"{where}: record {rec['id']} no longer says \"{quote}\"")

    def evidence(where, item):
        if not item["evidence"]:
            problems.append(f"{where}: no evidence")
        return [e for e in (resolve(where, ev) for ev in item["evidence"]) if e]

    def proof(where, item, ev):
        if item.get("proof") not in (None, "record", "reported", "alleged"):
            problems.append(f"{where}: unknown proof {item['proof']}")
        if not item.get("proof") and ALLEGED.search(item["says"]):
            problems.append(f"{where}: the text sounds like an allegation, so set proof by hand (record, reported or alleged)")
        return proof_of(item, ev)

    def tie(where, t, found):
        """A thread between two points: what it means, how strong it is, and the years its quotes give it."""
        means, bears = meaning(where, t, problems)
        out = {"a": t["from"], "b": t["to"], "says": t["says"], "means": means, "ev": found, "proof": proof(where, t, found)}
        if means == "alleged" and out["proof"] != "alleged":
            problems.append(f"{where}: an alleged thread needs proof alleged")
        if bears and means != "related":
            out["bears"] = "b"
        years = dates_of(where, t.get("when"), [e["q"] for e in found], problems)
        if years:
            out["y"] = years
        if t.get("other"):
            out["other"] = other_side(where, t)
        return out

    def other_side(where, item):
        """Rulings, official findings, and what the accused said on the record. Opinion does not belong here."""
        out = []
        for i, o in enumerate(item.get("other", [])):
            if o["kind"] not in ("finding", "ruling", "denial", "response"):
                problems.append(f"{where}: the other side must be a finding, ruling, denial or response")
            out.append({"kind": o["kind"], "says": o["says"], "ev": evidence(f"{where} (other side {i + 1})", o)})
        return out

    def hidden(where, item):
        """When it happened and when the public found out. The year it came out must be in the quoted evidence."""
        h = item["hidden"]
        ev = evidence(f"{where} (hidden)", h)
        if not any(str(h["to"]) in e["q"] + (e.get("date") or "") for e in ev) or h["from"] >= h["to"]:
            problems.append(f"{where}: the year it came out, {h['to']}, is not in the quoted evidence")
        return {"from": h["from"], "to": h["to"], "how": h["how"], "ev": ev}

    def numbers(text):
        """The numbers in a text, as (digits, value) pairs, so that "5 million" and "5,000,000" agree."""
        words = {"three": "3", "four": "4", "six": "6", "fourteen": "14", "fifteen": "15"}
        text = re.sub(r"\b(" + "|".join(words) + r")\b", lambda m: words[m.group(0)], text)
        scale = {"thousand": 1e3, "million": 1e6, "billion": 1e9, "m": 1e6, "bn": 1e9}
        found = re.findall(r"(\d[\d,]*(?:\.\d+)?)\s?(thousand|million|billion|bn\b|m\b)?", text)
        return {(n.replace(",", ""), float(n.replace(",", "")) * scale.get(unit, 1)) for n, unit in found}

    def sums(where, figure, ev):
        """Every number shown in large type must be in the quoted evidence."""
        have = numbers(" ".join(e["q"] for e in ev))
        for digits, value in numbers(figure):
            if not any(digits == d or value == v for d, v in have):
                problems.append(f"{where}: the figure {figure!r} is not in its evidence")
                return

    def borrowed(where, item, points):
        """A trail step or a ledger row rests on its own evidence, or on the evidence of the point it names."""
        point = points.get(item.get("point"))
        if item.get("point") and not point:
            problems.append(f"{where}: no point called {item['point']}")
        ev = evidence(where, item) if item.get("evidence") else point["ev"] if point else []
        if not ev:
            problems.append(f"{where}: no evidence")
        level = item.get("proof") or (point["proof"] if point and not item.get("evidence") else proof(where, item, ev))
        return ev, level

    def trails(w, points):
        """Trace a dollar: money from the one who pays, through the middlemen, to the result."""
        out = []
        for flow in w.get("flows", []):
            steps = []
            for i, s in enumerate(flow["steps"]):
                where = f"{w['id']} trail {flow['id']}, step {i + 1}"
                if s["role"] not in ("payer", "middle", "result") or s["kind"] not in kinds:
                    problems.append(f"{where}: unknown role or kind")
                ev, level = borrowed(where, s, points)
                sums(where, s.get("amount", ""), ev)
                steps.append({**{k: s[k] for k in ("role", "name", "kind", "says", "amount", "point") if s.get(k)}, "ev": ev, "proof": level})
            roles = [s["role"] for s in steps]
            if roles != sorted(roles, key=["payer", "middle", "result"].index) or set(roles) != {"payer", "middle", "result"}:
                problems.append(f"{w['id']} trail {flow['id']}: it must run from a payer, through a middleman, to a result")
            out.append({"id": flow["id"], "title": flow["title"], "coin": flow["coin"], "steps": steps})
        return out

    def charts(w, points):
        """Bars on the money page. Every bar's figure must be in its evidence, and its length (usd, in millions) must match the figure."""
        out = []
        for c in w.get("charts", []):
            rows = []
            for i, r in enumerate(c["rows"]):
                where = f"{w['id']} chart {c['id']}, bar {i + 1}"
                ev, level = borrowed(where, {**r, "says": r.get("note", "")}, points)
                sums(where, r["figure"], ev)
                if not any(abs(value - r["usd"] * 1e6) < 1 for _, value in numbers(r["figure"])):
                    problems.append(f"{where}: usd {r['usd']} does not match {r['figure']}")
                rows.append({**{k: r[k] for k in ("name", "figure", "usd", "note", "point") if r.get(k)}, "ev": ev, "proof": level})
            out.append({"id": c["id"], "title": c["title"], "says": c["says"], "rows": rows})
        return out

    def standing(where, item, ev):
        """What a mention means: what a court, a regulator or the public record says about this person or company."""
        s = item["standing"]
        if s["is"] not in STANDINGS:
            problems.append(f"{where}: unknown standing {s['is']}")
        return {"is": s["is"], "says": s["says"], "ev": evidence(f"{where} (standing)", s) if s.get("evidence") else ev}

    def paths(w, points):
        """Pages that read one part of a web in order: "failed" (how the system failed) and "voices" (survivors who chose to speak)."""
        out = []
        for path in w.get("paths", []):
            steps, last = [], 0
            for i, s in enumerate(path["steps"]):
                where = f"{w['id']} path {path['id']}, step {i + 1}"
                ev, level = borrowed(where, {**s, "says": " ".join(s.get(k, "") for k in ("says", "had", "did"))}, points)
                step = {**{k: s[k] for k in ("year", "when", "name", "says", "had", "did", "point") if s.get(k)}, "ev": ev, "proof": level}
                if path["kind"] == "failed" and not (s.get("had") and s.get("did")):
                    problems.append(f"{where}: say what they had and what they did")
                if s["year"] < last:
                    problems.append(f"{where}: steps must run in order of time")
                last = s["year"]
                for part in ("answer", "words"):  # their own answer, or a survivor's own words
                    if s.get(part):
                        step[part] = {"says": s[part]["says"], "ev": evidence(f"{where} ({part})", s[part])}
                if s.get("words") and s["words"]["says"].strip("“”. ") not in " ".join(e["q"] for e in step["words"]["ev"]):
                    problems.append(f"{where}: those are not the survivor's exact words")
                own = s.get("standing") or {}  # a survivor who is not a point of the web proves here that she spoke under her own name
                shown = own.get("is") if own.get("says") and own.get("evidence") else points.get(s.get("point"), {}).get("standing", {}).get("is")
                if own.get("evidence"):
                    evidence(f"{where} (standing)", own)
                if path["kind"] == "voices" and shown != "survivor":
                    problems.append(f"{where}: only a survivor who chose to speak publicly may be named here")
                steps.append(step)
            page = {**{k: path[k] for k in ("id", "kind", "tab", "title", "intro")}, "steps": steps}
            if path.get("rest"):  # everyone who is not named: how many, who counted them, and what the count measured
                counts = []
                for c in path["rest"]["counts"]:
                    where = f"{w['id']} path {path['id']}, count {c['figure']}"
                    ev = evidence(where, c)
                    said = " ".join(e["q"] for e in ev).replace("one thousand", "1,000")
                    if not all(n in said for n in re.findall(r"\d[\d,]*", c["figure"])):
                        problems.append(f"{where}: the number is not in the quoted evidence")
                    counts.append({"figure": c["figure"], "who": c["who"], "what": c["what"], "ev": ev})
                page["rest"] = {"figure": path["rest"]["figure"], "says": path["rest"]["says"], "counts": counts}
            out.append(page)
        return out

    media = load("media.json")["events"]
    def front_card(w, points):
        """The picture and the one fact on a web's card: the fact is a point of the web, the picture is one the archive already credits (or our own copy)."""
        c = w.get("card")
        if not c:
            return None
        where, p = f"{w['id']} card", points.get(c["point"])
        if not p:
            problems.append(f"{where}: no point called {c['point']}")
            return None
        # every figure on the card must be on the point it opens
        text = p["says"] + " " + " ".join(e["q"] for s in strands for q in s["points"] if q["id"] == c["point"] for e in q["ev"])
        for n in re.findall(r"\d[\d,.]*\d|\d", c["says"]):
            if n not in text:
                problems.append(f"{where}: {n} is not on the point {c['point']}")
        if len(c["says"]) > 125:
            problems.append(f"{where}: keep the fact under 125 characters")
        img = c.get("photo")
        if isinstance(img, str):
            img = next(iter(media.get(img) or []), None)
        if img and not all(img.get(k) for k in ("src", "alt", "caption", "credit", "link")):
            problems.append(f"{where}: the picture needs a source, alt text, caption, credit and link")
            img = None
        if not img:
            problems.append(f"{where}: no picture")
        source = next(e for s in strands for q in s["points"] if q["id"] == c["point"] for e in q["ev"])["s"][0]["p"]
        return {"point": c["point"], "says": c["says"], "by": source, "img": {k: img[k] for k in ("src", "alt", "caption", "credit", "link")} if img else None}

    def ledger(w, points):
        """Who benefited and who paid. Every web ends with both sides."""
        out = {}
        for side in ("gained", "paid"):
            out[side] = []
            for i, row in enumerate(w.get("ledger", {}).get(side, [])):
                where = f"{w['id']} ledger, {side} {i + 1}"
                ev, level = borrowed(where, row, points)
                sums(where, row.get("figure", ""), ev)
                out[side].append({**{k: row[k] for k in ("figure", "name", "says", "point") if row.get(k)}, "ev": ev, "proof": level})
            if not out[side]:
                problems.append(f"{w['id']}: the ledger has nobody under {side}")
        side, _, i = w.get("ledger", {}).get("headline", "").partition(":")
        if side not in out or not i.isdigit() or int(i) >= len(out[side]) or not out[side][int(i)].get("figure"):
            problems.append(f"{w['id']}: the ledger needs a headline that names a row with a figure, such as paid:0")
        else:
            out["headline"] = [side, int(i)]
        out["after"] = []
        for i, row in enumerate(w.get("ledger", {}).get("after", [])):
            where = f"{w['id']} ledger, afterward {i + 1}"
            if row["is"] not in AFTERWARD:
                problems.append(f"{where}: unknown outcome {row['is']}")
            ev, level = borrowed(where, row, points)
            for part in re.findall(r"\$?\d[\d,.]*\d(?: (?:million|billion))?", row["says"]):
                sums(where, part, ev)
            out["after"].append({**{k: row[k] for k in ("is", "name", "says", "point") if row.get(k)}, "ev": ev, "proof": level})
        if w.get("ledger", {}).get("note"):
            out["note"] = w["ledger"]["note"]
        return out

    ids, webs = {w["id"] for w in data["webs"]} | {data["chain"]["id"]}, []
    for w in data["webs"]:
        points, strands = {}, []
        for strand in w["strands"]:
            row = []
            for p in strand["points"]:
                where = f"{w['id']}/{p['id']}"
                if p["id"] in points:
                    problems.append(f"{where}: used twice")
                if p["kind"] not in kinds:
                    problems.append(f"{where}: unknown kind {p['kind']}")
                if (p["kind"] == "unknown") != bool(p.get("gap")):
                    problems.append(f"{where}: an unknown needs a gap (Sealed, Destroyed, Missing and so on), and only an unknown has one")
                if p.get("web") and p["web"] not in ids:
                    problems.append(f"{where}: no web called {p['web']}")
                if p.get("open") and p["open"] not in records:
                    problems.append(f"{where}: no record called {p['open']}")
                out = {k: p[k] for k in ("id", "name", "kind", "when", "says", "web", "open", "usd", "amount", "gap", "recheck") if p.get(k)}
                dated = re.search(r"\b(1[0-9]{3}|20[0-9]{2})", p.get("when", ""))
                if dated:
                    out["year"] = int(dated.group(1))
                face = faces.get(re.sub(r"[^a-z]", "", p["name"].lower())) if p["kind"] == "person" else None
                if face:
                    shot = portraits[face]
                    out["face"], out["credit"], out["person"] = shot["src"], f"{shot['credit']}. {shot['license']}.", face if face in leaders else None
                out["ev"] = evidence(where, p)
                out["proof"] = proof(where, p, out["ev"])
                if p.get("standing"):
                    out["standing"] = standing(where, p, out["ev"])
                elif w.get("mentions") and p["kind"] in ("person", "corporation"):
                    problems.append(f"{where}: this web says what each mention means, so {p['name']} needs a standing")
                if p.get("standing", {}).get("is") == "survivor" and face:
                    problems.append(f"{where}: survivors are shown without a portrait")
                if p.get("other"):
                    out["other"] = other_side(where, p)
                if p.get("hidden"):
                    out["hidden"] = hidden(where, p)
                if p.get("doc"):
                    if p["doc"] not in documents:
                        problems.append(f"{where}: no document called {p['doc']}")
                    else:
                        out["doc"] = documents[p["doc"]]
                shot = (pictures.get(p.get("open")) or [None])[0]
                if shot:
                    out["pic"] = {k: shot[k] for k in ("src", "alt", "caption", "credit", "link")}
                if p.get("amount") or p.get("usd"):  # the sum shown must be the sum quoted, and usd (in millions) must match it
                    sum_ = re.search(r"[$€]([\d.,]+) (million|billion)", p.get("amount", ""))
                    words = " ".join(e["q"] for e in out["ev"]).replace("eight million dollars", "$8 million")
                    if not sum_ or sum_.group(0) not in words:
                        problems.append(f"{where}: the amount {p.get('amount')!r} is not in its evidence")
                    elif abs(float(sum_.group(1).replace(",", "")) * (1000 if sum_.group(2) == "billion" else 1) - p["usd"]) > 1e-6:
                        problems.append(f"{where}: usd {p['usd']} does not match {p['amount']}")
                points[p["id"]] = out
                row.append(out)
            strands.append({"name": strand["name"], "points": row})
        ties = []
        for t in w["ties"]:
            where = f"{w['id']}/{t['from']}-{t['to']}"
            if t["from"] not in points or t["to"] not in points:
                problems.append(f"{where}: joins an unknown point")
            found = evidence(where, t)
            ties.append(tie(where, t, found))
        if w.get("record") and w["record"] not in records:
            problems.append(f"{w['id']}: no record called {w['record']}")
        # The opening view: a summary short enough to read in 30 seconds, and four key points that each open their own evidence.
        brief, here = w.get("brief", []), {p["id"] for st in w["strands"] for p in st["points"]}
        if len(brief) != 4 or len({b["point"] for b in brief}) != 4 or not {b["point"] for b in brief} <= here:
            problems.append(f"{w['id']}: brief needs four different points of this web")
        words = len((w["short"] + " " + " ".join(b["says"] for b in brief)).split())
        if words > 115 or any(len(b["label"]) > 26 or len(b["says"].split()) > 19 for b in brief):
            problems.append(f"{w['id']}: the summary is too long to read in 30 seconds ({words} words)")
        card = front_card(w, points)
        webs.append({**({"card": card} if card else {}), **{k: w[k] for k in ("id", "title", "when", "question", "short", "record", "left_out", "brief") if w.get(k)}, **({"mentions": [{"name": m["name"], **standing(f"{w['id']} mention of {m['name']}", {"standing": m}, [])} for m in w["mentions"]], "paths": paths(w, points)} if w.get("mentions") else {}), "strands": strands, "ties": ties, "flows": trails(w, points), "ledger": ledger(w, points), **({"charts": charts(w, points)} if w.get("charts") else {})})
    chain = data["chain"]
    stops = [dict(h) for h in chain["hinges"]] + [{"id": w["id"], "name": w["title"], "when": w["when"], "year": int(w["when"][:4]), "web": w["id"]} for w in data["webs"] if w["id"] not in NOT_WARS]
    known = {s["id"] for s in stops}
    threads = []
    for t in chain["threads"]:
        where = f"{chain['id']}/{t['from']}-{t['to']}"
        if t["from"] not in known or t["to"] not in known:
            problems.append(f"{where}: joins an unknown war")
        found = evidence(where, t)
        threads.append(tie(where, t, found))
    changes = []
    for c in data.get("changes", []):  # a ruling, law or release that changed a point; its month must be on the point or in its evidence
        p = next((p for w in webs if w["id"] == c["web"] for s in w["strands"] for p in s["points"] if p["id"] == c["point"]), None)
        if not p:
            problems.append(f"changes: no point called {c['web']}/{c['point']}")
            continue
        year, month = c["date"][:4], MONTHS[int(c["date"][5:7]) - 1]
        proof_text = " ".join([p.get("when", "")] + [f"{e['q']} {e.get('date', '')} " + " ".join(x["t"] for x in e["s"]) for e in p["ev"]])
        if c["date"][:7] not in proof_text and not re.search(month + r"( \d{1,2},)? " + year, proof_text):
            problems.append(f"changes: {c['web']}/{c['point']} does not show the date {c['date']}")
        changes.append({k: c[k] for k in ("date", "web", "point", "says")})
    if problems:
        raise SystemExit("Topic web problems:\n  " + "\n  ".join(problems) + "\nFix data/topic-webs.json, then run scripts/build_web.py again.")
    out = {"_note": "Generated by scripts/build_web.py from data/topic-webs.json. Do not edit by hand.", "webs": webs,
           "changes": sorted(changes, key=lambda c: c["date"], reverse=True), "pairs": pairs_of(webs, threads),
           "chain": {**{k: chain[k] for k in ("id", "title", "when", "question", "short")}, "stops": sorted(stops, key=lambda s: s["year"]), "threads": threads}}
    if not check_only:
        (DATA / "topics.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    return out


def pairs_of(webs, threads):
    """How the webs link: a point both have, a documented thread between two wars, or a point that leads from one to the other."""
    points = [(w["id"], p) for w in webs for s in w["strands"] for p in s["points"]]
    title, fold, pairs = {w["id"]: w["title"] for w in webs}, lambda t: re.sub(r"[^a-z0-9]", "", t.lower()), {}
    row = lambda a, b: pairs.setdefault(tuple(sorted((a, b))), {"shared": [], "threads": [], "leads": []})
    for i, (w, p) in enumerate(points):
        for v, q in points[i + 1:]:
            if w != v and (fold(p["name"]) == fold(q["name"]) or (p.get("open") and p.get("open") == q.get("open")) or (p.get("person") and p.get("person") == q.get("person"))):
                a, b = (p, q) if w < v else (q, p)
                row(w, v)["shared"].append({"name": a["name"], "a": a["id"], "b": b["id"]})
        if p.get("web") in title and p["web"] != w:
            row(w, p["web"])["leads"].append([w, p["id"]])
    for i, t in enumerate(threads):
        if t["a"] in title and t["b"] in title:
            row(t["a"], t["b"])["threads"].append(i)
    out = []
    for (a, b), r in sorted(pairs.items()):
        names = list(dict.fromkeys(s["name"] for s in r["shared"]))
        if r["threads"]:
            says = " ".join(threads[i]["says"] for i in r["threads"])
        elif names:
            says = "Both webs include " + (", ".join(names[:-1]) + " and " + names[-1] if len(names) > 1 else names[0]) + "."
        else:
            w, pid = r["leads"][0]
            says = f"“{next(p['name'] for v, p in points if v == w and p['id'] == pid)}” in “{title[w]}” leads to “{title[b if w == a else a]}”."
        out.append({"a": a, "b": b, "says": says, **{k: v for k, v in r.items() if v}})
    return out


def write_lessons(graph, topics, check_only=False):
    """data/lesson-web-links.json: for each lesson, the entries to join and every documented link between them."""
    nodes, known, problems, out = {n["id"]: n for n in graph["nodes"]}, {}, [], {}
    joins = [(l["a"], l["b"], l["ev"][0]["q"], [{"q": l["ev"][0]["q"], "u": link_of(l["ev"][0])}]) for l in graph["links"] if not l.get("review")]
    for w in topics["webs"]:
        known.update({f"{w['id']}/{p['id']}": p for s in w["strands"] for p in s["points"]})
        joins += [(f"{w['id']}/{t['a']}", f"{w['id']}/{t['b']}", t["says"], [{"q": e["q"], "u": link_of(e)} for e in t["ev"][:1]]) for t in w["ties"]]
    c = topics["chain"]
    known.update({f"{c['id']}/{s['id']}": {"name": s["name"], "kind": "event"} for s in c["stops"]})
    joins += [(f"{c['id']}/{t['a']}", f"{c['id']}/{t['b']}", t["says"], [{"q": e["q"], "u": link_of(e)} for e in t["ev"][:1]]) for t in c["threads"]]
    lessons = load("tours.json")
    chosen = load("lesson-webs.json")
    names = chosen["_names"]  # shorter names, where the archive's title is too long for a small drawing
    for lesson, ids in chosen.items():
        if lesson.startswith("_"):
            continue
        if lesson not in lessons:
            problems.append(f"no lesson called {lesson}")
        problems += [f"{lesson}: nothing called {i}" for i in ids if i not in known and i not in nodes]
        links, seen = [], set()
        for a, b, says, ev in joins:
            if a in ids and b in ids and frozenset((a, b)) not in seen:
                seen.add(frozenset((a, b)))
                links.append({"a": ids.index(a), "b": ids.index(b), "says": says, "ev": ev})
        problems += [f"{lesson}: {i} has no documented link to the others" for k, i in enumerate(ids) if not any(k in (l["a"], l["b"]) for l in links)]
        out[lesson] = {"points": [{"name": names.get(i) or (known.get(i) or nodes.get(i) or {}).get("name"), "kind": (known.get(i) or nodes.get(i) or {}).get("kind")} for i in ids], "links": links}
    if problems:
        raise SystemExit("Lesson web problems:\n  " + "\n  ".join(problems) + "\nFix data/lesson-webs.json.")
    if not check_only:
        (DATA / "lesson-web-links.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")


def link_of(ev):
    """Where a student can read the evidence."""
    return f"events/{ev['rec']}.html" if ev.get("rec") else f"people/{ev['who']}.html" if ev.get("who") else ev["s"][0]["u"]


def write_near(graph, topics):
    (DATA / "web-near.json").write_text(json.dumps(build_near(graph, topics), ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")


def build_near(graph, topics):
    """data/web-near.json: the few nearest links of each record, small enough to load on an event page."""
    names = {n["id"]: n for n in graph["nodes"]}
    near, rank = {}, {"statement": 0, "checked": 1, "record": 2, "archive": 3}
    for link in graph["links"]:
        for here, there in ((link["a"], link["b"]), (link["b"], link["a"])):
            if names[here].get("url", "").startswith("events/"):
                near.setdefault(here, {}).setdefault(there, []).append((bool(link.get("review")), rank[link["level"]], link["means"]))
    out = {}
    for rid, found in near.items():
        best = sorted(found, key=lambda t: (min(found[t]), names[t]["name"]))
        out[rid] = {"n": len(best), "p": [[t, names[t]["name"], names[t]["kind"], int(min(found[t])[0]), min(found[t])[2]] for t in best[:6]]}
    for web in topics["webs"]:
        for rid in [web.get("record")] + [p.get("open") for s in web["strands"] for p in s["points"]]:
            if rid and web["id"] not in out.setdefault(rid, {"n": 0, "p": []}).setdefault("w", []):
                out[rid]["w"].append(web["id"])
    return {"_note": "Generated by scripts/build_web.py. Do not edit by hand.", "webs": {w["id"]: w["title"] for w in topics["webs"]}, "near": out}


if __name__ == "__main__":
    g = build("--check" in sys.argv)
    if "--check" not in sys.argv:
        kinds = {}
        for l in g["links"]:
            kinds[l["means"]] = kinds.get(l["means"], 0) + 1
        print("What they mean: " + ", ".join(f"{v} {k}" for k, v in sorted(kinds.items(), key=lambda x: -x[1])))
    levels = {}
    for l in g["links"]:
        levels[l["level"]] = levels.get(l["level"], 0) + 1
    print(f"Historical Web: {len(g['nodes'])} entries, {len(g['links'])} links ({', '.join(f'{v} {k}' for k, v in sorted(levels.items()))}), {sum(1 for l in g['links'] if l.get('review'))} from records under review")
    t = build_topics("--check" in sys.argv)
    write_lessons(g, t, "--check" in sys.argv)
    if "--check" not in sys.argv:
        write_near(g, t)
    print(f"Topic webs: {len(t['webs'])} webs, {sum(len(s['points']) for w in t['webs'] for s in w['strands'])} points, {sum(len(w['ties']) for w in t['webs']) + len(t['chain']['threads'])} threads between points")
