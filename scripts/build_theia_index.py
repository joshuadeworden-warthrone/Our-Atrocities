"""Build data/theia-index.json: a slim copy of every entry Theia searches.

Theia (assets/js/theia.js) loads this one small file instead of events.json, good.json,
current-patches.json and people.json, so the search box opens fast as the catalog grows.
It keeps only the fields Theia reads. build_pages.py runs this, so rerun that after editing data.
If the file is missing, Theia falls back to the full data files.
"""
import json
import re
import unicodedata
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
    # Who brought it to light, so that "Who exposed the Tuskegee study?" has an answer.
    told = [pick(b, ["name", "role", "year", "what_they_did"]) for b in e.get("exposed_by") or [] if b.get("name")]
    if told:
        out["exposed_by"] = told
    return out


def slim_person(p):
    out = pick(p, ["id", "name", "event", "events", "role", "life", "summary", "story", "content_warning",
                   "evidence_strength", "status", "verified_on"])
    out["story"] = [re.sub(r"\s*\[s\d+\]", "", x) for x in p.get("story") or []]
    out["location"] = pick(p.get("location") or {}, ["name", "lat", "lng"])
    out["sources"] = [slim_source(x) for x in p.get("sources") or [] if x.get("url")]
    return out


def pages():
    """Every public section that is neither a record nor in the index already: the Country Histories and their turning points, the
    Historical Web, the glossary, the themes, the lessons and the site's own pages. Kept in a file of its own (data/theia-pages.json),
    which only a search in the Evidence Vault loads. Built from the public files in data/, never from anything a visitor saves."""
    from build_history import slug
    out = []

    def put(name, url, kind, find="", es="", note=""):
        out.append({k: v for k, v in {"name": name, "url": url, "in": kind, "find": find, "es": es, "note": note}.items() if v})

    history = load("history.json", {})
    for group, pre in (("countries", ""), ("us_states", "us-")):
        for name, h in (history.get(group) or {}).items():
            here = f"history/{pre}{slug(name)}.html"
            if not (ROOT / here).exists():
                continue
            put(name, here, "history", "history " + h.get("summary", ""), note=h.get("summary", ""))
            for n, t in enumerate(h.get("turning_points") or []):
                put(t["title"], f"{here}#t{n}", "turn", f'{name} {t["year"]} {t["text"]}', note=f'{name}, {t["year"]}')
    web = load("web.json", {})
    for n in web.get("nodes") or []:
        # Events and people have pages of their own, which Theia lists already.
        if n["kind"] not in ("event", "person"):
            put(n["name"], f'web.html#node={n["id"]}', "web", n.get("about", ""), note=n.get("about", ""))
    for t in load("topics.json", {}).get("webs") or []:
        put(t["title"], f'web.html#web={t["id"]}', "topic", f'{t.get("question", "")} {t.get("short", "")}', note=t.get("question", ""))
    for g in load("glossary.json", {}).get("terms", []) if isinstance(load("glossary.json", {}), dict) else load("glossary.json", []):
        put(g["term"], "glossary.html", "glossary", f'{g["definition"]} {g.get("definition_es", "")}', g.get("es", ""), g["definition"])
    for c in load("collections.json", []):
        put(c["title"], f'index.html?collection={c["id"]}', "theme", c["description"], c.get("title_es", ""), c["description"])
    for key, t in load("tours.json", {}).items():
        if isinstance(t, dict) and t.get("title"):
            put(t["title"], f"atlas.html#lesson={key}", "lesson", t.get("blurb", ""), note=t.get("blurb", ""))
    # A visitor's own altar, journal and calendar are private. Theia does not even point at them.
    private = {"altar", "journal", "calendar"}
    for x in load("control-center.json", {}).get("places") or []:
        if x["id"] not in private:
            put(x["en"], x["href"], "page", x.get("find", ""), x["es"])
    from build_government import DESCRIPTION, search_index as government
    put("Who Runs the U.S. Government", "government.html", "page", government(), "Quién dirige el gobierno de Estados Unidos", DESCRIPTION)
    put("The CIA", "cia.html", "page", "central intelligence agency covert action oversight inspector general director ratcliffe spies agencia central de inteligencia espias", "La CIA", "What it is, who it answers to and its documented record.")
    put("Homeland Security and ICE", "dhs.html", "page", "dhs ice cbp border patrol immigration detention deportation mullin noem homan venturella bond hearing raid warrant 287g seguridad nacional inmigracion patrulla fronteriza detencion deportacion redada migra", "Seguridad Nacional e ICE", "Who gives the orders, how many people they hold, and who can stop them.")
    put("Preservation Missions", "missions.html", "page", "volunteer transcribe transcription archive catalog describe alt text citizen archivist smithsonian library of congress help practice voluntario transcribir archivo describir catalogar practicar ayudar", "Misiones de conservación", "Practice the work of an archive, then join a real project.")
    put("Prepare a contribution", "missions/prepare.html", "page", "submit send correction source transcription translation file contribute enviar correccion fuente transcripcion traduccion archivo contribuir", "Prepara una contribución", "Write it, check it, and save it as a file that you send yourself.")
    put("Our standards", "standards.html", "page", "standard promise rules source claim authenticity reliability publication authorship preservation backup copies ndsa levels formats rights normas conservacion copias fiabilidad autoria derechos", "Nuestras normas", "What we promise, and what we do not do yet.")
    put("Real science projects", "observatory.html#real-science", "page", "citizen science nasa comet aurora inaturalist volunteer planet ciencia ciudadana cometa voluntario planeta", "Proyectos reales de ciencia", "NASA and nature projects that need your help, run by others.")
    (DATA / "theia-pages.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    return len(out)


def plain(text):
    """The same reading of a word as norm() in assets/js/theia.js: no accents, no capitals, no punctuation."""
    text = "".join(c for c in unicodedata.normalize("NFD", str(text)) if not "\u0300" <= c <= "\u036f").lower()
    return re.sub(r"[^a-z0-9]+", " ", re.sub(r"['\u2019]s\b", "", text)).strip()


def other_names(index):
    """Adds data/theia-names.json to the aliases: a record's other names lead to its title, and one spelling finds the others."""
    names = load("theia-names.json", {})
    titles = {e["id"]: e["title"] for e in index["events"]}
    index["names"], index["scripts"] = {}, {}
    for rid, others in names.get("records", {}).items():
        for n in others:
            # A name in Chinese, Arabic, Cyrillic and so on has no Latin letters to search by, so it is swapped whole.
            if re.search(r"[a-z]{3}", plain(n)):
                index["names"][plain(n)] = titles[rid]
            else:
                index["scripts"][n.lower()] = titles[rid]
    for group in names.get("spellings", []):
        for n in group:
            index["synonyms"].setdefault(plain(n), [plain(o) for o in group if o != n and " " not in plain(o)] or [plain(group[0])])
    for word, english in names.get("words", {}).items():
        index["spanish"].setdefault(plain(word), english)
    index["spanish_small"] = sorted(set(index["spanish_small"]) | set(names.get("small_words", [])))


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
    other_names(index)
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
    pages()
    return len(index["events"]), len(index["people"]), out.stat().st_size


if __name__ == "__main__":
    n, m, size = build()
    print(f"Wrote data/theia-index.json: {n} entries, {m} personal stories, {size // 1024} KB")
