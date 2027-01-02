"""Write sanctuary.html, the Sanctuary of Belief & Power: a 3D altar that a visitor arranges, with the history of each thing on it.

The words and sources come from data/sanctuary.json, the guided practices from data/sanctuary-practices.json, the tarot from data/sanctuary-tarot.json, the other cards and signs from data/sanctuary-divination.json and data/sanctuary-iching.json, and the calendar from data/sanctuary-calendar.json, and the Spanish of the long texts from data/sanctuary-es.json (all fetched when someone opens them). The room is drawn by assets/js/sanctuary/ and nothing a visitor makes leaves their browser.
The build stops if a citation has no source, a source is never cited or a link inside the site is broken. scripts/build_pages.py runs this.
Below the door the entries stand under the seven tabs of the library (TABS), each with the address it always had. assets/js/sanctuary/library.js shows one tab at a time; without it the page is one long list.
Rules: docs/evidence-standard.md, section 19. Test: node scripts/test_sanctuary.mjs.
"""
import datetime, hashlib, json, re
from urllib.parse import quote
from build_now import ROOT, e_, es, read
from build_museum import sky_version
from build_belief import EVIDENCE, LANGUAGE, curly, shell, slug

TITLE, DESC = "The Sanctuary", "A quiet place to remember, reflect and learn. Arrange your own altar in 3D and read where each thing on it comes from."
SCRIPTS = ["deck", "state", "words", "sound", "effects", "symbols", "hours", "things", "pieces", "places", "rooms", "hall", "scene", "moon", "research", "sit", "practice", "art", "studio", "tarot", "signs", "oracles", "flame", "journal", "calendar", "almanac", "altar", "welcome", "sketch", "today", "library", "sheet", "builder", "desk", "workbench", "drawing", "easel", "grimoire", "lessons", "books", "encyclopedia", "familiar", "company", "depth", "spanish", "ics", "cover", "bound", "binder", "compass", "circle", "apothecary", "prepare", "director", "volume", "asking", "roam", "floor", "inlay", "rounded", "align", "tour", "onward"]

ROOM = ["effects", "hours", "things", "places", "hall", "compass", "scene"]  # What only the 3D room needs. rooms.js holds the later places and is fetched when one of them is chosen. pieces.js holds the later things and is fetched when an altar has one. welcome.js is the guided first altar, fetched for someone who has nothing saved here or asks for it. sketch.js draws the altar for whoever goes in without 3D. today.js is the session for today and the people someone remembers, fetched when either is opened.

CITE = r"\[(\d+)\]"

# The research library. The entries of the page stand under seven tabs, and each keeps the address it always had (#about-<id>).
# A tab's own address is its id. `signs` and `days` are older than the tabs and other pages link to them, so they keep their ids.
TABS = (("objects", "Objects", "Objetos"), ("practices", "Practices", "Prácticas"), ("traditions", "Traditions", "Tradiciones"), ("signs", "Divination", "Adivinación"), ("days", "Sacred days", "Días sagrados"), ("environments", "Environments", "Lugares"), ("sources", "Sources", "Fuentes"))
LIB = {"tab": "", "cited": {}, "names": {}, "group": {}, "picture": {}, "review": {}}  # filled while the page is written

class Raw(str):
    """A paragraph that is already HTML in both languages, because it is put together from names and not written as one long text."""
PRACTICED = {t["id"] for t in read("sanctuary-practices.json")["traditions"]}

def linked(who, links):
    for href, _ in links:
        path, _, anchor = href.partition("#")
        if not (ROOT / path).exists() or (anchor and not re.search(rf'id="?{re.escape(anchor)}[\s">]', (ROOT / path).read_text(encoding="utf-8"))): raise SystemExit(f"{who} links to {href}, which does not exist")

def cited(who, text, sources):
    found = set(map(int, re.findall(CITE, text)))
    if found != set(range(1, len(sources) + 1)): raise SystemExit(f"{who} cites {sorted(found)} but has {len(sources)} sources")
    return found

def check_practices(p, data):
    """Every tradition has the same parts, its statements have sources, and a practice only asks for things that the page can do."""
    state = (ROOT / "assets/js/sanctuary/state.js").read_text(encoding="utf-8")
    words = lambda name: set(re.findall(r"'([^']+)'", re.search(rf"{name} = \[([^\]]*)\]", state)[1]))
    parts, does, need = words("PARTS"), words("DOES"), ["background", "practice", "texts", "days", "altar", "care"]
    names = [t["name"] for t in p["traditions"]]
    if names != sorted(names): raise SystemExit("sanctuary-practices.json: traditions must stay in alphabetical order")
    for t in p["traditions"]:
        who, own = f"sanctuary-practices.json: {t['id']}", [r for r in p["rituals"] if r["for"] == t["id"]]
        if list(t["text"]) != need or not all(t["text"].values()): raise SystemExit(f"{who} needs the parts {need}")
        if bool(own) == bool(t.get("closed")): raise SystemExit(f"{who} needs a practice, or else closed: the reason why there is none")
        cited(who, " ".join([*t["text"].values(), t.get("closed", ""), *(x for r in own for x in r["about"])]), t["sources"]); linked(who, t["links"])
    for r in p["rituals"]:
        who = f"sanctuary-practices.json: {r['id']}"
        if r["kind"] not in data["kinds"] or (r["kind"] != "ours") != bool(r["for"]): raise SystemExit(f"{who}: only a practice of our own has no tradition")
        if r["for"] and not re.search(CITE, " ".join(r["about"])): raise SystemExit(f"{who} has no source")
        if any(o["type"] not in data["things"] for o in r["set"]): raise SystemExit(f"{who} sets out something unknown")
        for s in r["steps"]:
            if s["part"] not in parts or s.get("do", "out") not in does or not s["title"]: raise SystemExit(f"{who} has a step the page cannot show: {s['title']}")
            if ("quote" in s) != bool(s.get("by")): raise SystemExit(f"{who} quotes someone without saying who")
    if any(i[4] not in does for i in p["intentions"]): raise SystemExit("sanctuary-practices.json: an intention asks for something unknown")

def check_tarot(t):
    """78 different cards, each with all its parts and both its pictures, and spreads that fit on the table."""
    ids = [f"m{i:02d}" for i in range(22)] + [f"{s}{i:02d}" for s in "wcsp" for i in range(1, 15)]
    if [c["id"] for c in t["cards"]] != ids or len({c["name"] for c in t["cards"]}) != 78 or len({c["es"] for c in t["cards"]}) != 78: raise SystemExit("sanctuary-tarot.json: the 78 cards must be there once each, in order")
    for c in t["cards"]:
        if "see" in c: raise SystemExit(f"sanctuary-tarot.json: {c['id']}: what is in the picture belongs to a deck, under decks, not to the card")
        if not all([c["ask"], *c["think"], c["waite"][0]]) or len(c["think"]) != 2 or len(c["waite"]) != 2 or not c["ask"].endswith("?"): raise SystemExit(f"sanctuary-tarot.json: {c['id']} is missing a part")
        if ("old" in c) != (c["id"][0] == "m"): raise SystemExit(f"sanctuary-tarot.json: {c['id']}: the trumps, and only they, have an older name")
        for f in (f"{c['id']}.webp", f"small/{c['id']}.webp"):
            if not (ROOT / "assets/sanctuary/tarot" / f).exists(): raise SystemExit(f"assets/sanctuary/tarot/{f} is missing")
    seen = {}
    for k, x in t["decks"].items():
        if list(x["art"]) != ids or not x["credit"]: raise SystemExit(f"sanctuary-tarot.json: the deck {k} must say who made it and describe each of its own 78 pictures, in order")
        for i, a in x["art"].items():
            if not a["see"] or bool(a.get("said")) == bool(a.get("signs")): raise SystemExit(f"sanctuary-tarot.json: {k} {i} needs what is in the picture, and either our words (signs) or Waite's (said)")
            if a["see"] in seen: raise SystemExit(f"sanctuary-tarot.json: {k} {i} has the same description as {seen[a['see']]}")
            seen[a["see"]] = f"{k} {i}"
    for s in t["spreads"]:
        if not 1 <= len(s["places"]) <= 12 or len(s.get("at", s["places"])) != len(s["places"]) or s["kind"] not in ("ours", "documented"): raise SystemExit(f"sanctuary-tarot.json: {s['id']} does not fit on the table")
        if s["kind"] == "documented" and not s.get("note"): raise SystemExit(f"sanctuary-tarot.json: {s['id']} must say what we changed")
    text = " ".join([*(x["text"] for x in t["suits"].values()), *(x["about"] for x in t["decks"].values()), *(s for x in t["decks"].values() for s in x["suits"].values())])
    if any(int(n) > len(t["sources"]) for n in re.findall(CITE, text)): raise SystemExit("sanctuary-tarot.json cites a source that is not there")

def check_divination(d, hexagrams, data):
    """Every way of asking has its history, every set of signs is whole, and what is quoted fits the figure it stands under."""
    who = "sanctuary-divination.json"
    for x in d["systems"] + d["history"]:
        if x["kind"] not in data["kinds"] or not all([x["name"], x["es"], x["here"], x.get("line") or x.get("when"), x.get("lineEs") or x.get("whenEs")]): raise SystemExit(f"{who}: {x['id']} is missing a part")
        if not cited(f"{who}: {x['id']}", " ".join(x["text"]), x["sources"]): raise SystemExit(f"{who}: {x['id']} has no source")
        linked(f"{who}: {x['id']}", x["links"])
    if {x["id"] for x in d["systems"] if x.get("fair")} != {"oracle", "runes", "iching", "geomancy"}: raise SystemExit(f"{who}: what is drawn by chance, and only that, says how in fair")
    for kind, count, key in (("oracle", 24, "name"), ("runes", 24, "name"), ("geomancy", 16, "rows"), ("signs", 12, 0), ("stars", 13, 0)):
        if len(d[kind]) != count or len({x[key] for x in d[kind]}) != count: raise SystemExit(f"{who}: {kind} must hold {count} different ones")
    if not all(x[k] for x in d["oracle"] for k in ("see", "seeEs", "think", "thinkEs", "ask", "askEs")): raise SystemExit(f"{who}: an oracle card is missing a part")
    if any(not x["ask"].endswith("?") for x in d["oracle"] + d["runes"] + hexagrams): raise SystemExit(f"{who}: a suggestion must end in a question")
    if len(hexagrams) != 64 or len({h["lines"] for h in hexagrams}) != 64: raise SystemExit("sanctuary-iching.json: the 64 figures must be there once each")
    for n, h in enumerate(hexagrams, 1):  # Legge says in every line whether it is divided, so a verse under the wrong figure is found
        for line, text in zip(h["lines"], h["text"], strict=True):
            if re.search(r"\bundivided\b", text) and line != "1" or re.search(r"\bdivided\b", text) and line != "0": raise SystemExit(f"sanctuary-iching.json: a line of figure {n} does not fit what it quotes")

# A candle is for people: records with a count of the dead, records of these kinds, and any record that a person or a day here points to.
# ELSEWHERE are of these kinds, but are about orders and money and not about someone who was lost.
ELSEWHERE = {"student-protester-deportations-2025", "national-guard-deployments-2025", "gaza-war-arms-and-funding"}
HARM = {"genocide", "massacre", "war", "war-crime", "repression", "conquest-occupation", "forced-removal", "enslavement-forced-labor", "famine", "torture-detention", "human-experimentation", "industrial-disaster"}

def remembered():
    """The records that a candle can be lit for in the Eternal Flame. Their own pages link there (scripts/build_pages.py)."""
    return {e["id"] for e in json.loads((ROOT / "assets/sanctuary/flame.json").read_text(encoding="utf-8"))["events"]}

def chapters():
    """{record: [[address, name]]}: the chapters of Belief & Power that tell of a record in this archive."""
    out, data = {}, curly(read("belief.json"))
    for p in data["profiles"] + data["collections"]:
        for c in (c for part in p["parts"] for c in part.get("chapters", [])):
            for i in c.get("records", []): out.setdefault(i, []).append([f'belief/{p["id"]}.html#{slug(c["title"])}', f'{p["name"]}: {c["title"]}'])
    return out

def histories(e):
    """The history pages of the countries where it happened, if we have them. A record placed in many countries gets none."""
    found = [c.strip() for c in (e["location"].get("country") or "").split(";") if c.strip()]
    paths = [(f"history/{re.sub(r'[^a-z0-9]+', '-', c.lower()).strip('-')}.html", c) for c in found]
    return [[p, f"{c}: its history in this archive"] for p, c in paths if (ROOT / p).exists()] if len(found) < 3 else []

MODES = (("origins", "Origins"), ("expansion", "Historical development"), ("beliefs", "Cultural context"), ("scriptures", "Sacred texts"), ("evidence", "Academic interpretations"))

ORDER = {"one": "Origins", "two": "Sacred texts", "three": "Cultural context", "four": "Historical development", "five": "Dark chapters", "six": "Contributions to humanity", "seven": "Controversies", "eight": "Modern-day influence", "nine": "Academic interpretations"}  # a profile points to its own parts by number

def research(traditions):
    """assets/sanctuary/research/<tradition>.json, the research side of each tradition: its full page in Belief & Power in short form, or else the short account
    that the Sanctuary has, saying that the rest is not written. Every sentence and source is one that those pages already have. Returns {tradition: version}."""
    out, belief, folder = {}, curly(read("belief.json")), ROOT / "assets/sanctuary/research"; folder.mkdir(exist_ok=True)
    pages, themes = {p["id"]: p for p in belief["profiles"]}, {c["id"]: c for c in belief["collections"]}
    listed = lambda sources: [[int(s["id"][1:]), s["title"], s["publisher"], s["url"], s["tier"]] for s in sources]
    for t in traditions:
        x, p = t["text"], pages.get(t["id"]) or themes.get(t["id"])
        if bool(p) != bool(t["page"]): raise SystemExit(f"sanctuary-practices.json: {t['id']}: page must say whether Belief & Power has a page on it")
        if t["id"] in pages:
            part, here = {q["id"]: q for q in p["parts"]}, f"belief/{p['id']}.html"
            parts = [{"name": name, "text": part[k]["blocks"]} for k, name in MODES]
            parts.append({"name": "Controversies", "kind": "disputed", "text": [], "items": [[q, a] for q, a in part["controversies"]["questions"]]})
            parts.append({"name": "Dark chapters", "text": ["What has been done in its name or by its institutions. Each chapter says what part religion played and who objected."], "links": [[f"{here}#{slug(c['title'])}", f"{c['title']}, {c['when'][0].lower() + c['when'][1:]}"] for c in part["dark"]["chapters"]]})
            parts += [{"name": name, "text": part[k]["blocks"]} for k, name in (("contributions", "Contributions to humanity"), ("today", "Modern-day influence"))]
            parts.append({"name": "What each date rests on", "text": [], "items": [[f"{m['when']}: {m['title']}", m["text"], EVIDENCE[m["evidence"]][0]] for m in p["chronology"]]})
            entry_ = {"state": "done" if p["status"] == "published" else "full", "parts": parts, "sources": listed(p["sources"]), "links": [[here, f"{p['name']}, in nine parts"]]}
        elif p:
            here = f"belief/{p['id']}.html"; parts = [{"name": q["name"], "text": q["text"], "items": [[z["name"], z["link"], EVIDENCE[z["proof"]][0]] for z in q.get("pairs", [])] + [[z["name"], f'{z["text"]} {z["shows"]}', EVIDENCE[z["proof"]][0]] for z in q.get("entries", [])], "links": [[f"{here}#{slug(c['title'])}", f"{c['title']}, {c['when'][0].lower() + c['when'][1:]}"] for c in q.get("chapters", [])]} for q in p["parts"]]
            used = set(re.findall(r"\[(s\d+)\]", json.dumps(parts))); entry_ = {"state": "done" if p["status"] == "published" else "theme", "parts": parts, "sources": listed(s for s in p["sources"] if s["id"] in used), "links": [[here, p["title"]]]}
        else:
            parts = [{"name": n, "text": [x[k]]} for n, k in (("Background", "background"), ("What people do", "practice"), ("Sacred texts", "texts"), ("Days", "days"))]
            used = {int(n) for q in parts for n in re.findall(CITE, q["text"][0])}
            entry_ = {"state": "short", "parts": parts, "sources": [[i, *s, 0] for i, s in enumerate(t["sources"], 1) if i in used], "links": t["links"]}
        text = re.sub(r"\b[Pp]arts? (" + "|".join(ORDER) + r")(?: and (" + "|".join(ORDER) + r"))?\b", lambda m: " and ".join(f"“{ORDER[n]}”" for n in m.groups() if n), json.dumps(entry_, ensure_ascii=False, separators=(",", ":"))); (folder / f"{t['id']}.json").write_text(text, encoding="utf-8"); out[t["id"]] = hashlib.sha256(text.encode()).hexdigest()[:10]
    for old in folder.glob("*.json"):
        if old.stem not in out: old.unlink()
    return out

def search_index():
    """What the site's search (Theia) needs to find the Sanctuary's public texts. It reads only the files in data/, never anything a visitor made, which exists
    only in that visitor's browser. `for` marks the days of remembrance, which are found only when someone asks about remembering. scripts/build_theia_index.py stores this."""
    data, p, signs, days, tarot = read("sanctuary.json"), read("sanctuary-practices.json"), read("sanctuary-divination.json"), read("sanctuary-calendar.json"), read("sanctuary-tarot.json")
    names, own = {t["id"]: t for t in p["traditions"]}, {}
    for r in p["rituals"]: own.setdefault(r["for"], []).append(r)
    plain = lambda s: re.sub(CITE, "", s); page = "sanctuary.html"; out = []
    def put(name, es_, where, note, note_es, find=""): out.append({"name": name, "es": es_, "url": page + where, "find": find, "note": note, "noteEs": note_es})
    put("The Sanctuary", "El Santuario", "", "A quiet place to remember, reflect and learn", "Un lugar tranquilo para recordar, reflexionar y aprender", "altar practice ritual meditation prayer spiritual sacred")
    put("Meditation", "Meditación", "#practice=meditation", "A breath to follow, chimes or something to look at", "Una respiración que seguir, campanadas o algo que mirar", "meditate mindfulness breathing breath calm timer sit quiet chime")
    put("The Eternal Flame", "La llama eterna", "#flame", "Light a candle for someone in this archive, or keep silence", "Enciende una vela por alguien de este archivo, o guarda silencio", "memorial candle remembrance silence vigil mourning grief unnamed victims")
    put("Calendar of the moon and holy days", "Calendario de la luna y los días sagrados", "#days", "Moon, solstices and the days of the traditions", "Luna, solsticios y los días de las tradiciones", "lunar sacred calendar festivals full moon new moon solstice equinox")
    for t in p["traditions"]:
        put(t["name"], t["es"], f"#about-{t['id']}", "What people do, with sources" + ("" if "closed" in t else ", and a guided practice"), "Lo que la gente hace, con fuentes" + ("" if "closed" in t else ", y una práctica guiada"), " ".join([plain(t["text"]["texts"]), "tradition practice ritual symbols sacred texts scripture"]))
    for r in p["rituals"]:
        f = names.get(r["for"]); put(r["title"], r["es"], f"#practice={r['id']}", f"A guided practice, {f['name']}" if f else "A guided practice of our own", f"Una práctica guiada, {f['es']}" if f else "Una práctica guiada nuestra", f"practice ritual meditation prayer {f['name'] if f else ''}")
    for l in data["learn"]:
        kind, _, of = l["id"].partition("-"); faith = data["from"][data["which"][kind][of][2]] if of and kind in data["which"] else None
        put(l["name"], l["es"], f"#about-{l['id']}", {"symbol": "A symbol", "artifact": "An object"}[kind] + f", {faith[0]}" if faith else "Where it comes from, with sources", {"symbol": "Un símbolo", "artifact": "Un objeto"}[kind] + f", {faith[1]}" if faith else "De dónde viene, con fuentes", f"{kind} sacred history {faith[0] if faith else ''}" + (" major minor arcana card cards " + " ".join([*(s["name"] for s in tarot["suits"].values()), *(c["name"] for c in tarot["cards"])]) if l["id"] == "tarot" else ""))
    for x in signs["systems"] + signs["history"]: put(x["name"], x["es"], f"#about-sign-{x['id']}", "A way of asking, with its history", "Una forma de preguntar, con su historia", "divination oracle fortune telling signs")
    for d in days["days"]: put(d["name"], d["es"], f"#about-days-{d['for']}", f"A day of {names[d['for']]['name']}", f"Un día de {names[d['for']]['es']}", f"holy day festival calendar {names[d['for']]['name']}")
    for v in read("grimoire.json")["volumes"]:
        for l in volume(v): put(l["title"][0], l["title"][1], f"#lesson={l['id']}", f"A lesson of the Learning Grimoire: {l['topic'][0]}", f"Una lección del grimorio: {l['topic'][1]}", "lesson learn course grimoire " + l["topic"][0] + " " + " ".join(w[0][0] for w in l["words"]))
    for b in old_books(): put(b["title"][0], b["title"][1], f"#book={b['id']}", f"{b['by'][0]}, {b['year']}. An old book to open page by page, with our notes", f"{b['by'][1]}, {b['year']}. Un libro antiguo para abrir página a página, con nuestras notas", "historical library manuscript scan grimoire occult magic book " + " ".join(p["name"][0] for p in b["pages"]))
    put("Historical library", "Biblioteca histórica", "#inside=books", "Old books of magic, page by page: who wrote them, how we know, and what is only legend", "Libros antiguos de magia, página a página: quién los escribió, cómo lo sabemos y qué es solo leyenda", "historical library manuscripts old books scans grimoires occult Agrippa Solomon Barrett")
    for e in entries(): put(e["title"][0], e["title"][1], f"#entry={e['id']}", "Encyclopedia: " + e["line"][0], "Enciclopedia: " + e["line"][1], e["sort"] + " encyclopedia history evidence sources " + " ".join([e["group"], e["where"][0], *(a["name"] for a in e["also"])]))
    put("Encyclopedia of rituals and objects", "Enciclopedia de rituales y objetos", "#inside=encyclopedia", "What people have done and with what, why they say they did it, and how we know", "Qué ha hecho la gente y con qué, por qué dice que lo hizo y cómo lo sabemos", "objects artifacts rituals ceremonies rites encyclopedia prayer pilgrimage purification funeral initiation offering festival history evidence")
    put("Bookbinder", "Encuadernador", "#inside=binder", "Design the cover and the pages of your own grimoire. Free, and kept only in your browser", "Diseña la cubierta y las páginas de tu propio grimorio. Gratis, y solo en tu navegador", "bookbinder bind book cover leather emblem my grimoire design customize clasp")
    put("The Our Atrocities Grimoire", "El grimorio de Our Atrocities", "#inside=learn", "Free lessons on humanity’s spiritual history, each around one piece of evidence", "Lecciones gratuitas sobre la historia espiritual de la humanidad, cada una en torno a una prueba", "learning grimoire lessons course curriculum religion magic ritual")
    put("Research library", "Biblioteca de investigación", "#library", "The Sanctuary’s objects, practices, traditions, signs, days and places, with their sources", "Los objetos, prácticas, tradiciones, signos, días y lugares del Santuario, con sus fuentes", "research library encyclopedia sources objects practices traditions divination sacred days environments")
    put("Sources of the research library", "Fuentes de la biblioteca de investigación", "#sources", "Every source the Sanctuary’s library cites, with the entries that cite it", "Todas las fuentes que cita su biblioteca, con las entradas que las citan", "sources references bibliography citations")
    put("How the research library is reviewed", "Cómo se revisa la biblioteca de investigación", "#review", "Four steps of review, and how far each entry has come", "Cuatro pasos de revisión, y hasta dónde ha llegado cada entrada", "review reviewed specialist community editorial corrections")
    for key, x in data["places"].items(): put(x[0], x[1], f"#about-{x[4]}" if len(x) > 4 else f"#about-place-{key}", "A place in the Sanctuary", "Un lugar del Santuario", "place room environment setting")
    for d in read("sanctuary-flame.json")["days"]:
        put(d["name"], d["es"], f"#flame=event:{d['event']}" if d["event"] else "#flame", "A day of remembrance, in the Eternal Flame", "Un día de memoria, en la llama eterna", "remembrance memorial day candle commemoration"); out[-1]["for"] = "memory"
    return out

def flame():
    """assets/sanctuary/flame.json: who a candle can be lit for. The people and communities come from the wall of names, the events from the records, the days from data/sanctuary-flame.json."""
    days, cfg, folk = read("sanctuary-flame.json")["days"], read("people-groups.json"), {p["id"]: p for p in read("people.json")["people"]}
    events, faces = {e["id"]: e for e in read("events.json")}, read("portraits.json")
    titles, told = {**{e["id"]: e["title"] for e in read("good.json")}, **{i: e["title"] for i, e in events.items()}}, chapters()
    plain = lambda s: re.sub(r"\s*\[s\d+\]", "", s)
    last = lambda w: re.sub(r"[^a-z ]", "", (w.get("sort") or (w.get("name") or folk[w["id"]]["name"]).split(" (")[0].split()[-1]).lower())
    people, seen = [], set()
    for w in sorted(cfg["wall"], key=lambda w: (last(w), w.get("name") or folk[w["id"]]["name"])):
        p, m = folk[w["id"]], faces.get(w["id"]); name = w.get("name") or p["name"]
        key = w["id"] if w["id"] not in seen else re.sub(r"[^a-z]+", "-", name.lower()); seen.add(key)
        face = {"src": re.sub(r"^(assets/photos/.+)\.webp$", r"\1-small.webp", m["src"]), "alt": m["alt"], "credit": m["credit"], "link": m["link"], "license": m.get("license", "")} if m else None
        people.append({"id": key, "page": w["id"], "name": name, "years": w["years"], "line": w["line"], "event": p["event"], "story": [plain(x) for x in p["story"]]} | ({"face": face} if face else {}) | ({"warn": 1} if p.get("content_warning") else {}) | ({"review": 1} if p["status"] != "published" else {}))
    needed = {p["event"] for p in people} | {c["event"] for c in cfg["communities"]} | {d["event"] for d in days if d["event"]}
    if needed - set(events): raise SystemExit(f"sanctuary-flame.json: unknown records {sorted(needed - set(events))}")
    for d in days:
        if not re.fullmatch(r"(0[1-9]|1[0-2])-([0-3]\d|sat[1-4])", d["on"]) or not all([d["name"], d["es"], d["text"], *d["source"]]) or len(d["source"]) != 3: raise SystemExit(f"sanctuary-flame.json: {d['name']} is missing a part")
    records = []
    for e in events.values():
        killed = (e.get("scale") or {}).get("killed")
        if e["classification"]["subject"] == "claim" or e["id"] in ELSEWHERE or not (killed or e["type"]["primary"] in HARM or e["id"] in needed): continue
        records.append({"id": e["id"], "name": e["title"], "years": e["date"]["display"], "place": e["location"].get("country", ""), "text": [plain(x) for x in (e["sections"]["what_happened"], e["sections"].get("who_was_affected")) if x]} | ({"review": 1} if e["status"] != "published" else {})
                       | {k: v for k, v in (("related", [[i, titles[i]] for i in dict.fromkeys(e.get("related") or []) if i in titles and i != e["id"]][:4]), ("belief", told.get(e["id"], [])[:3]), ("history", histories(e))) if v})
    records.sort(key=lambda e: re.sub(r"^(the|a) ", "", e["name"].lower()))
    out = {"people": people, "peoples": [{k: c[k] for k in ("id", "name", "place", "event", "text")} for c in cfg["communities"]], "events": records, "days": days}
    text = json.dumps(out, ensure_ascii=False, separators=(",", ":")); (ROOT / "assets/sanctuary/flame.json").write_text(text, encoding="utf-8")
    return hashlib.sha256(text.encode()).hexdigest()[:10]

def check_calendar(c, traditions):
    """Every tradition has its days or the reason why it has none, every statement a source, and every day that moves a date for each year."""
    who, years, faiths = "sanctuary-calendar.json", range(c["from"], c["until"] + 1), c["faiths"]
    if list(faiths) != [t["id"] for t in traditions]: raise SystemExit(f"{who}: faiths must be the traditions of sanctuary-practices.json, in the same order")
    if len({d["id"] for d in c["days"]}) != len(c["days"]): raise SystemExit(f"{who}: two days have the same id")
    cited(f"{who}: sky", " ".join(c["sky"]["text"]), c["sky"]["sources"])
    if [e[0] for e in c["eclipses"]] != sorted({e[0] for e in c["eclipses"]}) or not all(re.fullmatch(r"20\d\d-\d\d-\d\dT\d\d:\d\d", e[0]) and int(e[0][:4]) in years and e[1] in ("sun", "moon") and e[2] in ("total", "partial", "annular", "hybrid") and len(e) == 5 for e in c["eclipses"]): raise SystemExit(f"{who}: an eclipse is out of order or cannot be read")
    if not all(len(s) == 7 and 0 <= s[3] < 360 and s[5] in ("", "north", "south") for s in c["showers"]): raise SystemExit(f"{who}: a meteor shower cannot be read")
    for key, f in faiths.items():
        own = [d for d in c["days"] if d["for"] == key]
        if ("none" in f) == bool(own): raise SystemExit(f"{who}: {key} needs days, or else none: the reason why there are none")
        if own: cited(f"{who}: {key}", " ".join([f["how"], *(d["text"] for d in own)]), f["sources"])
    for d in c["days"]:
        if d["for"] not in faiths or not all([d["name"], d["es"], re.search(CITE, d["text"])]): raise SystemExit(f"{who}: {d['id']} is missing a part")
        if "on" in d:
            if "rule" in d or not re.fullmatch(r"(0[1-9]|1[0-2])-[0-3]\d|season:[0-3]", d["on"]): raise SystemExit(f"{who}: {d['id']} has a date the page cannot read")
        else:
            got = [datetime.date.fromisoformat(x) for x in d["dates"]]
            if got != sorted(set(got)) or {x.year for x in got} != set(years): raise SystemExit(f"{who}: {d['id']} needs a date for every year from {years[0]} to {years[-1]}. Run scripts/make_sacred_dates.py")

def calendar(c):
    """assets/sanctuary/calendar.json: the days of the traditions, and the days of remembrance that the Eternal Flame also shows."""
    known = {"guide:" + r["id"]: [r["title"], r["es"]] for r in read("sanctuary-practices.json")["rituals"]} | {"lesson:" + l["id"]: l["title"] for v in read("grimoire.json")["volumes"] for l in volume(v)} | {"entry:" + e["id"]: e["title"] for e in entries()}
    def named(refs):  # What someone can do or read on that day, with its name in both languages
        if set(refs) - set(known): raise SystemExit(f"sanctuary-calendar.json: a day names what does not exist: {sorted(set(refs) - set(known))}")
        return [[r, *known[r]] for r in refs]
    out = {k: c[k] for k in ("from", "until", "sky", "eclipses", "showers", "faiths")} | {"days": [d | {"with": named(d["with"])} if "with" in d else d for d in c["days"]], "full": named(c["full"]), "remember": read("sanctuary-flame.json")["days"]}
    text = json.dumps(out, ensure_ascii=False, separators=(",", ":")); (ROOT / "assets/sanctuary/calendar.json").write_text(text, encoding="utf-8")
    return hashlib.sha256(text.encode()).hexdigest()[:10]

def volume(v):
    """The lessons of one volume of the Learning Grimoire. A volume without a file has none yet."""
    f = ROOT / "data/grimoire" / f"{v['id']}.json"; return json.loads(f.read_text(encoding="utf-8"))["lessons"] if f.exists() else []

LESSON = {"id", "minutes", "title", "topic", "open", "plain", "history", "evidence", "compare", "do", "own", "checks", "words", "doubt", "sources", "links", "about"}
WORK = {"sort": {"bins", "items"}, "weigh": {"claim", "scale", "steps"}, "match": {"who", "rows"}, "choose": {"options"}, "views": {"views"}, "order": {"items"}, "mark": {"parts", "need"}}  # The exercises that lessons.js can show, and what each needs

def check_lesson(l, refs):
    """Every lesson has all its parts in both languages, every statement marked [1] has its source and every source is used, and its links and its library entries exist."""
    who = f"data/grimoire: {l.get('id')}"; 
    if set(l) - {"tool"} != LESSON or not all(l.values()): raise SystemExit(f"{who} needs exactly these parts, none of them empty: {sorted(LESSON)}")
    if "tool" in l and not re.fullmatch(r"practice|altar|easel|in:(ritual|spell|symbol|picture|match|pattern|mold|set|watch|study)", l["tool"][0]): raise SystemExit(f"{who}: the page has no tool called {l['tool'][0]}")
    do = l["do"]; missing = WORK.get(do["kind"], {"a kind the page knows"}) | {"ask", "end"}
    if missing - set(do): raise SystemExit(f"{who}: the exercise lacks {sorted(missing - set(do))}")
    pairs = []
    def walk(v):
        if isinstance(v, dict): [walk(x) for k, x in v.items() if k not in ("id", "kind", "url", "who", "title", "about", "links", "read") or k == "title" and v is l]
        elif isinstance(v, list):
            if len(v) == 2 and all(isinstance(x, str) for x in v): pairs.append(v)
            else: [walk(x) for x in v]
    walk({k: v for k, v in l.items() if k != "sources"})
    for en, spanish in pairs:
        if not en.strip() or not spanish.strip(): raise SystemExit(f"{who} has a text in one language only: {en or spanish}")
        if sorted(re.findall(CITE, en)) != sorted(re.findall(CITE, spanish)): raise SystemExit(f"{who} cites other sources in Spanish than in English: {en[:70]}")
    cited(who, " ".join(en for en, _ in pairs), l["sources"])
    for s in l["sources"]:
        if set(s) != {"title", "who", "url", "read", "for"} or not s["url"].startswith("https://"): raise SystemExit(f"{who} has a source without all its parts: {s['title']}")
    for q in [*l["checks"], *([do] if do["kind"] == "choose" else [])]:
        if sum(o[2] for o in q["options"]) != 1: raise SystemExit(f"{who}: a question needs exactly one best answer")
    if do["kind"] == "mark" and sum(bool(p) and len(p) == 3 and p[2] == 1 for p in do["parts"]) != do["need"]: raise SystemExit(f"{who}: the number of parts to find is wrong")
    if pic := l["evidence"].get("picture"):
        if not {"src", "w", "h", "alt", "credit", "license", "link"} <= set(pic) or not (ROOT / pic["src"]).exists(): raise SystemExit(f"{who}: the picture lacks its file, its size or its credit")
        if not pic["link"] and not pic.get("note"): raise SystemExit(f"{who}: a picture without a link needs a note that says whose it is")
    linked(who, [(h, 0) for h, _ in l["links"]])
    if set(l["about"]) - refs: raise SystemExit(f"{who} names library entries that do not exist: {sorted(set(l['about']) - refs)}")

def learning():
    """assets/sanctuary/grimoire.json: the volumes, the lessons they hold and the pathways. The lessons themselves are one file for each volume, fetched when it is read."""
    g = read("grimoire.json"); seen, refs = [], {f"about:{l['id']}" for l in read("sanctuary.json")["learn"]} | {f"faith:{t['id']}" for t in read("sanctuary-practices.json")["traditions"]}
    for v in g["volumes"]:
        lessons = volume(v); f = ROOT / "data/grimoire" / f"{v['id']}.json"
        if bool(lessons) == bool(v.get("topics")): raise SystemExit(f"data/grimoire.json: {v['id']} needs either a file of lessons or the topics that are planned")
        for l in lessons: check_lesson(l, refs)
        seen += [l["id"] for l in lessons]
        if lessons: v["file"] = f"data/grimoire/{f.name}?v=" + hashlib.sha256(f.read_bytes()).hexdigest()[:10]; v["lessons"] = [{k: l[k] for k in ("id", "title", "topic", "minutes")} for l in lessons]
    if len(seen) != len(set(seen)): raise SystemExit("data/grimoire: two lessons share an id")
    for p in g["paths"]:
        if set(p["lessons"]) - set(seen): raise SystemExit(f"data/grimoire.json: the pathway {p['id']} names a lesson that is not written")
    g.pop("about"); text = json.dumps(g, ensure_ascii=False, separators=(",", ":")); (ROOT / "assets/sanctuary/grimoire.json").write_text(text, encoding="utf-8")
    return hashlib.sha256(text.encode()).hexdigest()[:10]

RECORD = {"title", "author", "certain", "written", "printed", "earliest", "language", "origin", "matters", "context", "pictures", "copy", "rights", "evidence", "disputes"}
BOOK = {"id", "work", "scan", "cover", "count", "year", "title", "by", "line", "cite", "record", "related", "links", "pages", "sources"}
def old_books(): return [json.loads((ROOT / "data/books" / f"{b}.json").read_text(encoding="utf-8")) for b in read("books.json")["books"]]

def check_book(b, refs):
    """An old book says everything a record has to say, in both languages, with its sources; and each page we show has its scan, what is printed on it, what it means today, and our notes with their places on the scan."""
    who = f"data/books/{b.get('id')}.json"
    if set(b) != BOOK or set(b["record"]) != RECORD: raise SystemExit(f"{who} needs exactly these parts: {sorted(BOOK)}, and in its record {sorted(RECORD)}")
    pairs = [b["title"], b["by"], b["line"], *b["record"].values(), *(n for _, n in b["links"])]
    for p in b["pages"]:
        if not {"n", "printed", "name", "kind", "lang", "alt", "text", "plain", "notes", "words"} <= set(p) or set(p) - {"n", "printed", "name", "kind", "lang", "alt", "text", "plain", "notes", "words", "summary", "partial", "rtl"}: raise SystemExit(f"{who}, picture {p.get('n')}, has a part too many or too few")
        if not all((ROOT / f"assets/sanctuary/books/{b['id']}-{p['n']}{s}.webp").exists() for s in ("", "-small")): raise SystemExit(f"{who}: picture {p['n']} has no file yet. Run scripts/make_books.py")
        if not all(0 < x < 100 and 0 < y < 100 for x, y, _ in p["notes"]): raise SystemExit(f"{who}, picture {p['n']}: a note lies outside the scan")
        if len({tuple(len(row) for row in t) for t in p["text"] if isinstance(t, list)} & {()}): raise SystemExit(f"{who}, picture {p['n']}: an empty table")
        pairs += [p["printed"], p["name"], p["alt"], *p["plain"], *(n for _, _, n in p["notes"]), *(x for w in p["words"] for x in w), *([p["partial"]] if "partial" in p else [])]
    for pair in pairs:
        if len(pair) != 2 or not all(x.strip() for x in pair): raise SystemExit(f"{who} has a text in one language only: {pair}")
        if sorted(re.findall(CITE, pair[0])) != sorted(re.findall(CITE, pair[1])): raise SystemExit(f"{who} cites other sources in Spanish than in English: {pair[0][:70]}")
    cited(who, " ".join(p[0] for p in pairs), b["sources"])
    if any(set(s) != {"title", "who", "url", "read", "for"} for s in b["sources"]): raise SystemExit(f"{who} has a source without all its parts")
    words = json.loads((ROOT / f"assets/sanctuary/books/{b['id']}.words.json").read_text(encoding="utf-8"))
    if len(words) != b["count"] or b["cover"] not in [p["n"] for p in b["pages"]]: raise SystemExit(f"{who}: the machine-read text or the cover does not fit the book")
    if set(b["related"]) - refs: raise SystemExit(f"{who} names things that do not exist: {sorted(set(b['related']) - refs)}")
    linked(who, [(h, 0) for h, _ in b["links"]])

def bookshelf():
    """assets/sanctuary/books.json: the shelf. Each book is a file of its own, fetched when it is opened, and what a machine read on all its pages is another, fetched when someone searches."""
    shelf, all_ = read("books.json"), old_books(); stamp = lambda f: f"{f}?v=" + hashlib.sha256((ROOT / f).read_bytes()).hexdigest()[:10]
    pages = {f"page:{b['id']}-{p['n']}" for b in all_ for p in b["pages"]}
    refs = pages | {f"about:{l['id']}" for l in read("sanctuary.json")["learn"]} | {f"faith:{t['id']}" for t in read("sanctuary-practices.json")["traditions"]} | {f"lesson:{l['id']}" for v in read("grimoire.json")["volumes"] for l in volume(v)}
    for b in all_: check_book(b, refs)
    if {f"page:{p[0]}" for p in shelf["compare"]["pages"]} - pages: raise SystemExit("data/books.json compares a page that is not shown")
    names_ = {f"lesson:{l['id']}": l["title"] for v in read("grimoire.json")["volumes"] for l in volume(v)}
    shelf["books"] = [{k: b[k] for k in ("id", "title", "by", "line", "year", "count", "cover", "scan")} | {"file": stamp(f"data/books/{b['id']}.json"), "words": stamp(f"assets/sanctuary/books/{b['id']}.words.json"), "pages": [[p["n"], p["name"]] for p in b["pages"]], "named": {r: names_[r] for r in b["related"] if r in names_}} for b in all_]
    shelf.pop("about"); text = json.dumps(shelf, ensure_ascii=False, separators=(",", ":")); (ROOT / "assets/sanctuary/books.json").write_text(text, encoding="utf-8")
    return hashlib.sha256(text.encode()).hexdigest()[:10]

ENTRY = {"id", "sort", "group", "title", "line", "also", "where", "when", "year", "claims", "sources", "refs", "practices", "links", "history"}
MUST = {"ritual": ("first", "done", "aim", "care", "limits"), "object": ("first", "made", "done", "aim", "care", "limits"), "symbol": ("first", "aim", "care", "limits")}  # Every entry says how old it is as far as we know, what happens (or how a thing was made and used), what it is for, how to treat it with respect, and what is not known

DRAWN, SMALL = {"pen", "area", "line", "curve", "circle", "box", "polygon", "star"}, "assets/sanctuary/encyclopedia/{}-sign.webp"

def entries(): return [json.loads((ROOT / "data/encyclopedia" / f"{i}.json").read_text(encoding="utf-8")) for i in read("encyclopedia.json")["entries"]]
def check_entry(e, book, refs, rituals):
    """An entry says everything in both languages, and each statement carries what it rests on. What is documented, read by scholars, believed or disputed names its source."""
    who = f"data/encyclopedia/{e.get('id')}.json"
    need = ENTRY | {"object": {"ours"}, "symbol": {"forms"}}.get(e.get("sort"), set())
    if not need <= set(e) or set(e) - need - {"picture"}: raise SystemExit(f"{who} needs exactly these parts: {sorted(need)}, and may have a picture")
    if e["group"] not in [g["id"] for g in book["groups"] if g["sort"] == e["sort"]] or set(MUST[e["sort"]]) - set(e["claims"]): raise SystemExit(f"{who} has an unknown group, or lacks one of {MUST[e['sort']]}")
    claims = [(k, c) for k, v in e["claims"].items() for c in v]; pairs = [e["title"], e["line"], e["where"], e["when"], *(a["means"] for a in e["also"]), *(c["text"] for _, c in claims), *(s["for"] for s in e["sources"]), *(n for _, n in e["links"]), *(h["what"] for h in e["history"])]
    if "ours" in e:  # Either the thing of ours that can be laid on the altar, or why there is none
        if set(e["ours"]) == {"none"}: pairs.append(e["ours"]["none"])
        elif set(e["ours"]) != {"thing"} or e["ours"]["thing"] not in read("sanctuary.json")["things"]: raise SystemExit(f"{who}: ours names a thing of the altar, or says in both languages why there is none")
    for f in e.get("forms", []):  # Our own drawings of a symbol, made of the same parts as a visitor's drawing (drawing.js), so that they can be taken apart and traced. lines: how it is built
        if not {"name", "text", "items"} <= set(f) or set(f) - {"name", "text", "items", "lines"} or not f["items"] or any(i["t"] not in DRAWN for i in f["items"] + f.get("lines", [])): raise SystemExit(f"{who}: a form needs a name, a text and items of the kinds {sorted(DRAWN)}, and may have lines")
        pairs += [f["name"], f["text"]]
    if "forms" in e and not (e["forms"] and (ROOT / SMALL.format(e["id"])).exists()): raise SystemExit(f"{who} has no form, or no small picture. Run scripts/make_symbol_pictures.mjs")
    if "picture" in e: pairs += [e["picture"]["alt"], e["picture"]["text"]]; (ROOT / e["picture"]["src"]).stat()
    for pair in pairs:
        if len(pair) != 2 or not all(x.strip() for x in pair): raise SystemExit(f"{who} has a text in one language only: {pair}")
        if sorted(re.findall(CITE, pair[0])) != sorted(re.findall(CITE, pair[1])): raise SystemExit(f"{who} cites other sources in Spanish than in English: {pair[0][:70]}")
    for part, c in claims:
        if c["proof"] not in book["proof"]: raise SystemExit(f"{who}: unknown proof {c['proof']}")
        if part != "care" and c["proof"] != "unknown" and not re.search(CITE, c["text"][0]): raise SystemExit(f"{who}: this needs a source: {c['text'][0][:80]}")
    cited(who, " ".join(c["text"][0] for _, c in claims), e["sources"])
    if any(set(s) != {"title", "who", "url", "kind", "read", "for"} or s["kind"] not in book["kinds"] for s in e["sources"]): raise SystemExit(f"{who} has a source without all its parts")
    if set(e["refs"]) - refs or set(e["practices"]) - rituals: raise SystemExit(f"{who} names things that do not exist: {sorted(set(e['refs']) - refs) + sorted(set(e['practices']) - rituals)}")
    linked(who, [(h, 0) for h, _ in e["links"]])

def encyclopedia():
    """assets/sanctuary/encyclopedia.json: the front page, with how many statements of each kind an entry has. An entry is a file of its own, fetched when it is opened."""
    book, all_ = read("encyclopedia.json"), entries(); rituals = {r["id"] for r in read("sanctuary-practices.json")["rituals"]}
    named = {f"about:{l['id']}": [l["name"], l["es"]] for l in read("sanctuary.json")["learn"]} | {f"faith:{t['id']}": [t["name"], t["es"]] for t in read("sanctuary-practices.json")["traditions"]} | {f"lesson:{l['id']}": l["title"] for v in read("grimoire.json")["volumes"] for l in volume(v)} | {f"page:{b['id']}-{p['n']}": p["name"] for b in old_books() for p in b["pages"]} | {f"entry:{e['id']}": e["title"] for e in all_}
    for e in all_: check_entry(e, book, set(named), rituals)
    if {p for g in book["groups"] for p in g["practices"]} - rituals: raise SystemExit("data/encyclopedia.json names a practice that does not exist")
    count = lambda e: {k: n for k in book["proof"] if (n := sum(c["proof"] == k for v in e["claims"].values() for c in v))}
    stamp = lambda i: f"data/encyclopedia/{i}.json?v=" + hashlib.sha256((ROOT / f"data/encyclopedia/{i}.json").read_bytes()).hexdigest()[:10]
    book["entries"] = [{k: e[k] for k in ("id", "sort", "group", "title", "line", "also", "where", "when")} | {"count": count(e), "file": stamp(e["id"])} | ({"picture": SMALL.format(e["id"])} if "forms" in e else {"picture": e["picture"]["small"]} if "picture" in e else {}) for e in all_]
    book["named"] = {r: named[r] for e in all_ for r in e["refs"]}; book.pop("_note"); text = json.dumps(book, ensure_ascii=False, separators=(",", ":")); (ROOT / "assets/sanctuary/encyclopedia.json").write_text(text, encoding="utf-8")
    return hashlib.sha256(text.encode()).hexdigest()[:10]

MORE = "More in the encyclopedia"
def further(data):
    """What the library says about a thing of the altar leads on to the entry of the encyclopedia about the real ones."""
    for e in entries():
        if thing := e.get("ours", {}).get("thing"): next(l for l in data["learn"] if l["id"] == data["things"][thing][2])["links"].insert(0, [f"#entry={e['id']}", MORE])

def names():
    """assets/sanctuary/names.json: what a page of My Grimoire can name on the rest of this site: every record (1: still under review), every document of the reader, every lesson and every old book with the pages we show, by its id. Nothing but names and dates."""
    records = [[e["id"], e["title"], e["date"]["display"], *([1] if e["status"] != "published" else [])] for e in read("events.json")]
    docs = [[d["id"], d["title"]["en"], d["title"]["es"], d["date"]["en"], d["date"]["es"], d["small"]] for d in read("documents.json")["documents"]]
    text = json.dumps({"events": records, "docs": docs, "lessons": [[l["id"], *l["title"]] for v in read("grimoire.json")["volumes"] for l in volume(v)], "books": [[b["id"], *b["title"], b["count"], [[p["n"], *p["name"]] for p in b["pages"]]] for b in old_books()], "entries": [[e["id"], *e["title"]] for e in entries()]}, ensure_ascii=False, separators=(",", ":")); (ROOT / "assets/sanctuary/names.json").write_text(text, encoding="utf-8")
    return hashlib.sha256(text.encode()).hexdigest()[:10]

SHORT = "This is a short list. The tradition keeps more days than these."
MESES = "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split()

def holy_days(c, traditions, kinds):
    """The days of every tradition as entries in the page, so that they and their sources can be read without entering the room."""
    month = lambda x: f"{datetime.date.fromisoformat(x):%B} {int(x[8:])}"
    mes = lambda x: f"{int(x[8:])} de {MESES[int(x[5:7]) - 1]}"
    on = lambda d, say: f'{say("2024-" + d["on"])}: ' if re.fullmatch(r"\d\d-\d\d", d.get("on", "")) else ""
    out = [entry({"id": "days-sky", "name": "Moon and sun", "es": "La luna y el sol", "kind": "astronomy", "text": c["sky"]["text"], "here": c["sky"]["here"], "sources": c["sky"]["sources"], "links": []}, kinds)]
    for t in traditions:
        f, own = c["faiths"][t["id"]], [d for d in c["days"] if d["for"] == t["id"]]
        text = [f["none"]] if "none" in f else [f["how"], *((es(f'{e_(d["name"])}. {on(d, month)}', f'{d["es"]}. {on(d, mes)}'), d["text"]) for d in own)]
        page = entry({"id": f"days-{t['id']}", "name": t["name"], "es": t["es"], "kind": "contemporary", "text": text, "here": "" if "none" in f else SHORT, "sources": f.get("sources", []), "links": []}, kinds)
        page = page.replace("</footer>", f'''<p class="s-more"><a href="sanctuary.html#about-{t['id']}">{es(f"More about {e_(t['name'])}", f"Más sobre {t['es']}")}</a></p></footer>''')
        moving = [d for d in own if "dates" in d]
        if moving: page = page.replace('</div><footer>', f'<details class="s-dates"><summary>{es(f"Dates from {c['from']} to {c['until']}", f"Fechas de {c['from']} a {c['until']}")}</summary><ul>' + "".join(f'<li><b>{es(e_(d["name"]), d["es"])}</b> ' + es("; ".join(f"{month(x)}, {x[:4]}" for x in d["dates"]), "; ".join(f"{mes(x)} de {x[:4]}" for x in d["dates"])) + "</li>" for d in moving) + "</ul></details></div><footer>", 1)
        out.append(page)
    return "".join(out)

def check(data):
    kinds, ids = data["kinds"], {l["id"] for l in data["learn"]} | {f'sign:{x["id"]}' for x in read("sanctuary-divination.json")["systems"]}  # What is also a way of asking has its history there.
    for key, (*words, about) in ((k, [v[0], v[1], v[3], v[4], v[2]]) for k, v in data["things"].items()):
        if about not in ids: raise SystemExit(f"sanctuary.json: {key} has no entry in learn")
        if not all(words): raise SystemExit(f"sanctuary.json: {key} needs its name and a line on where it is known from, in English and Spanish")
    shelved, every = [n for *_, names in data["shelves"] for n in names], [n for k in data["things"] for n in ([f"{k}:{x}" for x in data["which"][k]] if k in data["which"] else [k])]
    if sorted(shelved) != sorted(every): raise SystemExit(f"sanctuary.json: every thing stands on one shelf of the catalogue: {sorted(set(shelved) ^ set(every))}")
    types = set(re.findall(r"(\w+): \{ r: ", (ROOT / "assets/js/sanctuary/state.js").read_text(encoding="utf-8")))
    if types != set(data["things"]): raise SystemExit(f"sanctuary.json and TYPES in state.js have different things: {sorted(types ^ set(data['things']))}")
    for n in every:
        if not (ROOT / f"assets/sanctuary/things/{n.replace(':', '-')}.webp").exists(): raise SystemExit(f"assets/sanctuary/things/{n.replace(':', '-')}.webp is missing. Run node scripts/draw_sanctuary_things.mjs")
    for kind, all_of in data["which"].items():
        names = [name for name, _, _ in all_of.values()]
        if names != sorted(names, key=str.lower): raise SystemExit(f"sanctuary.json: which.{kind} must stay in alphabetical order, so that no tradition is put first")
        for key, (_, _, faith) in all_of.items():
            if f"{kind}-{key}" not in ids or faith not in data["from"]: raise SystemExit(f"sanctuary.json: {kind} {key} needs a tradition and an entry in learn called {kind}-{key}")
    rebuilt = {l["id"] for l in data["learn"] if l["kind"] == "rebuilt"}
    if {p[4] for p in data["places"].values() if len(p) > 4} != rebuilt: raise SystemExit("sanctuary.json: a rebuilt place and its entry in learn must name each other")
    for key in data["places"]:
        if not (ROOT / f"assets/sanctuary/place-{key}.webp").exists(): raise SystemExit(f"assets/sanctuary/place-{key}.webp is missing")
    for l in data["learn"]:
        if l["kind"] not in kinds: raise SystemExit(f"sanctuary.json: {l['id']} has an unknown kind")
        found = cited(f"sanctuary.json: {l['id']}", " ".join(l["text"]), l["sources"])
        if l["kind"] in ("documented", "rebuilt") and not found: raise SystemExit(f"sanctuary.json: {l['id']} is called {l['kind']} without a source")
        linked(f"sanctuary.json: {l['id']}", l["links"])

def reviewed(l):
    """How far an entry has been checked, from `review` in sanctuary.json. Nobody may be named here who is not in that file."""
    r, done = LIB["review"], LIB["review"]["done"].get(l["id"], [])
    if not done: return es(*(r["none"] if l["sources"] else r["ours"]))
    step, who, day = max(done, key=lambda x: [k[0] for k in r["steps"]].index(x[0])); name = next(k for k in r["steps"] if k[0] == step)
    return es(f"{name[1]}: {e_(who)}, {day}", f"{name[2]}: {e_(who)}, {day}")

def entry(l, kinds):
    # data-tx: ui.js puts the Spanish here. A paragraph can be made of several texts, and each is looked up by itself.
    note = lambda p: re.sub(CITE, lambda m: f'<sup><a href="#{l["id"]}-{m[1]}" aria-label="Source {m[1]}">{m[1]}</a></sup>', e_(p))
    text = "".join(f"<p>{p}</p>" if isinstance(p, Raw) else f"<p data-tx>{note(p)}</p>" if isinstance(p, str) else f"<p>{p[0]}<span data-tx>{note(p[1])}</span></p>" for p in l["text"])
    here = [l["here"]] if isinstance(l["here"], str) else l["here"]
    sources = "<ol>" + "".join(f'<li id="{l["id"]}-{i}"><a href="{e_(u)}" target="_blank" rel="noopener">{e_(a)}</a>, {e_(b)}</li>' for i, (a, b, u) in enumerate(l["sources"], 1)) + "</ol>" if l["sources"] else ""
    more = '<p class="s-more">' + " ".join(f'<a href="{u}" data-tx>{e_(n)}</a>' for u, n in l["links"]) + "</p>" if l["links"] else ""
    kind = {**kinds, "closed": ["To read, not to act out", "Para leer, no para representar"]}[l["kind"]]
    inside = l.get("inside") or (f'practice={l["id"]}' if l["id"] in PRACTICED or l["id"] == "meditation" else "")
    if inside:
        inside = f'<a href="sanctuary.html#{inside}">{es("Open it inside", "Abrirlo dentro")}</a>'; more = more.replace("</p>", f" {inside}</p>") or f'<p class="s-more">{inside}</p>'
    # What the library needs: where the entry stands, what it cites, its picture, how far it is reviewed, and its own address.
    LIB["names"][l["id"]] = (l["name"], l["es"], LIB["tab"])
    for a, b, u in l["sources"]: LIB["cited"].setdefault(u, {"title": a, "by": b, "in": []})["in"].append(l["id"])
    acted = f' <span class="s-also">{es(kinds["simulation"][0], kinds["simulation"][1])}</span>' if l.get("acted") else ""
    w, h, wide = (320, 180, " s-wide") if "place-" in LIB["picture"].get(l["id"], "") else (72, 72, "")
    picture = f'<img class="l-pic{wide}" src="{LIB["picture"][l["id"]]}" alt="" width="{w}" height="{h}" loading="lazy" decoding="async">' if l["id"] in LIB["picture"] else ""
    return f'<article id="about-{l["id"]}" data-kind="{l["kind"]}" data-group="{LIB["group"].get(l["id"], "")}"><header>{picture}<h3>{es(l["name"], l["es"])}</h3><p class="s-kind">{es(kind[0], kind[1])}{acted}</p><p class="s-review"><a href="#review">{reviewed(l)}</a></p></header><div>{text}<p class="s-here">{" ".join(x if isinstance(x, Raw) else f"<span data-tx>{note(x)}</span>" for x in here)}</p></div><footer>{sources}{more}<!--related:{l["id"]}--></footer></article>'

def tradition(t, rituals, kinds):
    """A tradition as one more entry in the list, so that everything can be read without entering the room."""
    own = [r for r in rituals if r["for"] == t["id"]]
    x = t["text"]; text = [x["background"], x["practice"], x["texts"], x["days"], *(p for r in own for p in r["about"]), *([t["closed"]] if "closed" in t else [])]
    return entry({"id": t["id"], "name": t["name"], "es": t["es"], "kind": own[0]["kind"] if own else "closed", "text": text, "here": [x["altar"], x["care"]], "sources": t["sources"], "links": t["links"]}, kinds)

def groups(data, p, signs, days):
    """Which filter of its tab an entry answers to, and the picture that stands beside it. Both come from what the data already says."""
    group, picture, things = LIB["group"], LIB["picture"], data["things"]
    about = lambda n: f"{n.replace(':', '-')}" if ":" in n else things[n][2].replace("sign:", "sign-")
    for shelf, _, _, names in data["shelves"]:
        for n in names:
            group.setdefault(about(n), shelf); picture.setdefault(about(n), f"assets/sanctuary/things/{n.replace(':', '-')}.webp")
            if ":" in n: group.setdefault(n.split(":")[0], shelf)
    for l in data["learn"]: group.setdefault(l["id"], "stand")  # the altar itself and its cloth
    for t in p["traditions"]: group[t["id"]] = "closed" if "closed" in t else "open"; group[f"days-{t['id']}"] = "none" if "none" in days["faiths"][t["id"]] else "dated"
    for r in p["rituals"]: group[f"practice-{r['id']}"] = "tradition" if r["for"] else "ours"
    group |= {"meditation": "ours", "flame": "ours", "days-sky": "sky", "moon": "sky", "tarot": "chance"}
    for x in signs["systems"]: group[f"sign-{x['id']}"] = "chance" if "fair" in x else "shown"
    for x in signs["history"]: group[f"sign-{x['id']}"] = "told"
    for key, place in data["places"].items(): group[place[4] if len(place) > 4 else f"place-{key}"] = "rebuilt" if len(place) > 4 else "imagined"; picture[place[4] if len(place) > 4 else f"place-{key}"] = f"assets/sanctuary/place-{key}.webp"

FILTERS = {
    "practices": (("tradition", "From a tradition", "De una tradición"), ("ours", "Written for this site", "Escritas para este sitio")),
    "traditions": (("open", "With a guided practice", "Con una práctica guiada"), ("closed", "To read, not to act out", "Para leer, no para representar")),
    "signs": (("chance", "Cast by honest chance", "Se echan con un azar honesto"), ("shown", "Demonstrations of how it works", "Demostraciones de cómo funciona"), ("told", "Described, never cast", "Descritas, nunca echadas")),
    "days": (("sky", "Sun and moon", "Sol y luna"), ("dated", "Traditions with dates", "Tradiciones con fechas"), ("none", "Traditions without a sure date", "Tradiciones sin fecha segura")),
    "environments": (("imagined", "Imagined", "Imaginados"), ("rebuilt", "Rebuilt from measurements", "Reconstruidos con medidas")),
    "sources": tuple(TABS[:-1]),
}

def filters(tab, choices):
    """The filters of one tab. They are plain buttons that library.js brings to life; without it the whole list shows."""
    return f'<p class="s-filter" hidden><button type="button" data-group="" aria-pressed="true">{es("All", "Todo")}</button>' + "".join(f'<button type="button" data-group="{k}" aria-pressed="false">{es(a, b)}</button>' for k, a, b in choices) + f'<span class="l-count" role="status"></span><button type="button" class="s-all" aria-pressed="false">{es("Open every entry", "Abrir todas las entradas")}</button></p>'

def related(data, p):
    """Entries that belong together, read from the data: a symbol and its tradition, a tradition and its days and practice, a practice and what it sets out."""
    out, kept = {}, {t["id"] for t in p["traditions"]}
    def link(a, b):
        if a != b and b not in out.setdefault(a, []): out[a].append(b)
    for kind, all_of in data["which"].items():
        for key, (_, _, faith) in all_of.items():
            link(f"{kind}-{key}", kind)
            if faith in kept: link(f"{kind}-{key}", faith); link(faith, f"{kind}-{key}")
    for t in p["traditions"]: link(t["id"], f"days-{t['id']}")
    for r in p["rituals"]:
        if r["for"]: link(f"practice-{r['id']}", r["for"]); link(r["for"], f"practice-{r['id']}")
        for x in r["set"]: link(f"practice-{r['id']}", data["things"][x["type"]][2])
    for shelf, _, _, names in data["shelves"]:
        for n in names:
            if shelf == "sky": link(data["things"][n][2], "days-sky"); link("days-sky", data["things"][n][2])
            if shelf == "memory" and ":" not in n: link(data["things"][n][2], "flame"); link("flame", data["things"][n][2])
    for a, b in (("moon", "days-sky"), ("moon", "moonglobe"), ("meditation", "practice-still"), ("tarot", "sign-oracle"), ("newgrange", "days-sky")): link(a, b); link(b, a)
    return out

def guided(p, kinds):
    """The guided practices as entries of their own: what each is for, where it comes from and what we changed. The history stays in the tradition's entry."""
    names, out = {t["id"]: t for t in p["traditions"]}, []
    for r in p["rituals"]:
        f, n = names.get(r["for"]), len(r["steps"])
        where = Raw(es(f"A guided practice in {n} steps. Its history and its sources are in the entry for ", f"Una práctica guiada en {n} pasos. Su historia y sus fuentes están en la entrada de ") + f'<a href="#about-{f["id"]}">{es(e_(f["name"]), f["es"])}</a>.') if f else Raw(es(f"A guided practice in {n} steps, written for this site. It belongs to no tradition.", f"Una práctica guiada en {n} pasos, escrita para este sitio. No es de ninguna tradición."))
        out.append(entry({"id": f"practice-{r['id']}", "name": r["title"], "es": r["es"], "kind": r["kind"], "acted": True, "text": [r["intention"], where], "here": [x for x in (r["here"], r.get("safety")) if x], "sources": [], "links": [], "inside": f"practice={r['id']}"}, kinds))
    return "".join(out)

def environments(data, kinds):
    """Every place of the Sanctuary. Nine are imagined and say so; a rebuilt one has its own entry with sources."""
    learn, imagined = {l["id"]: l for l in data["learn"]}, Raw(es("This place is imagined. It copies no real one.", "Este lugar es imaginado. No copia ninguno real."))
    return "".join(entry(learn[x[4]], kinds) if len(x) > 4 else entry({"id": f"place-{key}", "name": x[0], "es": x[1], "kind": "ours", "text": [Raw(es(e_(x[2]), x[3]))], "here": [imagined], "sources": [], "links": []}, kinds) for key, x in data["places"].items())

def all_sources():
    """Every source that an entry of the library cites, once, with the entries that cite it. Sorted by the site it is on."""
    host = lambda u: re.sub(r"^www\.", "", re.sub(r"^[a-z]+://([^/:]+).*", r"\1", u))
    rows = sorted(LIB["cited"].items(), key=lambda x: (host(x[0]), x[1]["title"].lower()))
    def row(u, x):
        ids = list(dict.fromkeys(x["in"])); tabs = sorted({LIB["names"][i][2] for i in ids})
        return f'<li data-group="{" ".join(tabs)}"><a href="{e_(u)}" target="_blank" rel="noopener">{e_(x["title"])}</a>, {e_(x["by"])} <small>{e_(host(u))}</small><span class="s-cited">{es("Cited in", "Citada en")} ' + ", ".join(f'<a href="#about-{i}">{es(e_(LIB["names"][i][0]), LIB["names"][i][1])}</a>' for i in ids) + "</span></li>"
    return len(rows), '<ul class="s-source-list">' + "".join(row(u, x) for u, x in rows) + "</ul>"

def check_review(r, ids):
    steps = [k[0] for k in r["steps"]]
    for who, done in r["done"].items():
        if who not in ids: raise SystemExit(f"sanctuary.json: review.done names {who}, which is not an entry of the library")
        for x in done:
            if len(x) != 3 or x[0] not in steps[1:] or not x[1].strip() or not re.fullmatch(r"\d{4}-\d\d-\d\d", x[2]): raise SystemExit(f"sanctuary.json: review.done.{who} needs a step after the first, who did it, and the day as 2027-01-31")

def review(r, total):
    """How the texts are checked, and how far that has come. The numbers are counted from `review.done`, so the page cannot claim a review that is not recorded."""
    steps = [k[0] for k in r["steps"]]; reached = lambda step: sum(any(steps.index(x[0]) >= steps.index(step) for x in done) for done in r["done"].values())
    count = lambda k: es(f"All {total} entries", f"Las {total} entradas") if k[0] == steps[0] else es(f"{reached(k[0])} of {total} entries", f"{reached(k[0])} de {total} entradas")
    listed = "".join(f'<li><h3>{es(k[1], k[2])}</h3><p>{es(e_(k[3]), k[4])}</p><p class="s-kind">{count(k)}</p></li>' for k in r["steps"])
    return f'<section class="s-learn-list s-review-list" id="review" aria-labelledby="review-h"><header><h2 id="review-h">{es("How these texts are reviewed", "Cómo se revisan estos textos")}</h2><p>{es(e_(r["about"][0]), r["about"][1])}</p></header><ol>{listed}</ol><div class="s-review-more">' + "".join(f"<div><h3>{es(a, b)}</h3><p>{es(e_(c), d)}</p></div>" for a, b, c, d in r["more"]) + f'</div><p class="s-find"><a href="report.html?page={quote("sanctuary.html#review", safe="")}&amp;title={quote("Review of the Sanctuary’s research", safe="")}">{es("Send a review or a correction", "Enviar una revisión o una corrección")}</a> <a href="corrections.html">{es("Corrections", "Correcciones")}</a> <a href="methodology.html">{es("Methodology", "Metodología")}</a></p></section>'

def long_texts():
    """Every long text of the Sanctuary that a visitor reads, in English, with the place where it stands."""
    data, p, c, d = read("sanctuary.json"), read("sanctuary-practices.json"), read("sanctuary-calendar.json"), read("sanctuary-divination.json")
    t, out = read("sanctuary-tarot.json"), []
    put = lambda where, *texts: out.extend((where, x) for x in texts if x)
    for l in data["learn"] + d["systems"] + d["history"]: put(l["id"], *l["text"], l["here"], *l.get("fair", []))
    for l in data["learn"] + d["systems"] + d["history"] + p["traditions"]: put(l["id"], *(n for _, n in l["links"]))
    put("encyclopedia", MORE); put("later", *(x[2] for x in data["later"]))
    for x in p["traditions"]: put(x["id"], *x["text"].values(), x.get("closed"))
    for x in p["rituals"]: put(x["id"], x["intention"], *x["about"], x["here"], x.get("safety"), *(s.get(k) for s in x["steps"] for k in ("title", "text", "quote", "by")))
    put("sky", *c["sky"]["text"], c["sky"]["here"], SHORT)
    for k, x in c["faiths"].items(): put(k, x.get("how"), x.get("none"))
    for x in c["days"] + read("sanctuary-flame.json")["days"]: put(x["name"], x["text"])
    for x in d["runes"]: put(x["name"], x["verse"], x["ask"], *x.get("note", [])[:1])
    for x in read("sanctuary-iching.json")["hexagrams"]: put(x["name"], x["ask"])
    put("tarot", *t["fair"], *(x["text"] for x in t["suits"].values()), *(s for x in t["decks"].values() for s in (x["about"], x["credit"], *x["suits"].values())))
    for k, x in t["decks"].items():
        for i, a in x["art"].items(): put(f"{k} {i}", a["see"], a.get("signs"))
    for x in t["cards"]: put(x["id"], *x["think"], x["ask"])
    for x in t["spreads"]: put(x["id"], x.get("note"), *(place[2] for place in x["places"]))
    return out

def check_spanish():
    """A Spanish text points to the same sources as the English one. What has no Spanish yet is shown in English and marked so; the build names it and goes on."""
    who, all_, texts = "sanctuary-es.json", {k: v for k, v in read("sanctuary-es.json").items() if k != "_note"}, long_texts()
    for en, spanish in all_.items():
        if not spanish.strip() or re.fullmatch(r"[a-z0-9:-]+", en): raise SystemExit(f"{who}: this entry is empty, or its English could be mistaken for the name of a part: {en[:60]}")
        if sorted(re.findall(CITE, en)) != sorted(re.findall(CITE, spanish)): raise SystemExit(f"{who}: the Spanish does not cite what the English cites: {en[:60]}")
    for where, x in texts:
        if x not in all_: print(f"{who}: no Spanish yet for {where}: {x[:70]}")
    old = set(all_) - {x for _, x in texts}
    if old: print(f"{who}: {len(old)} texts whose English is no longer there, such as: {min(old)[:70]}")

def check_apothecary(book, data):
    """The Apothecary's profiles (data/sanctuary-apothecary.json) and its shelves: every material says what it rests on, in both languages, and names a page for it."""
    who = "data/sanctuary-apothecary.json"; stuff = set(re.findall(r"(?:^|,)\s*'?([a-z-]+)'?: \['[a-z]+', \{", re.search(r"export const STUFF = \{(.*?)\n\};", (ROOT / "assets/js/sanctuary/state.js").read_text(encoding="utf-8"), re.S)[1], re.M))
    shelves, ids = {s[0] for s in book["shelves"]}, [m["id"] for m in book["materials"]]
    if len(set(ids)) != len(ids) or {m["id"] for m in book["materials"] if not m.get("closed")} != stuff: raise SystemExit(f"{who}: the materials do not match STUFF in state.js: {sorted({m['id'] for m in book['materials'] if not m.get('closed')} ^ stuff)}")
    have = sorted(n for s in book["shelves"] for n in s[3]); every = sorted({n for s in data["shelves"] for n in s[3]} - {"tray", "step"} | {"cloth"})
    if have != every: raise SystemExit(f"{who}: these things are on no shelf, or on two: {sorted(set(have) ^ set(every)) or have}")
    for m in book["materials"]:
        at = f"{who}: {m['id']}"
        for en, spanish in [m["name"], m["line"], m["ours"], *(s[1:] for s in m["says"])]:
            if not en.strip() or not spanish.strip() or sorted(re.findall(CITE, en)) != sorted(re.findall(CITE, spanish)): raise SystemExit(f"{at} says something in one language only, or cites differently in Spanish: {en or spanish}")
        if m["shelf"] not in shelves or not m["says"] or any(s[0] not in ("found", "belief", "today", "unknown") for s in m["says"]): raise SystemExit(f"{at} has no shelf, or a statement that does not say what it rests on")
        named = {n for s in m["says"] for n in re.findall(r"\[(\d+)\]", s[1])}
        if named != {str(i + 1) for i in range(len(m["sources"]))}: raise SystemExit(f"{at} cites {sorted(named)} and lists {len(m['sources'])} sources")
        if any(len(s) != 3 or not s[2].startswith("https://") for s in m["sources"]): raise SystemExit(f"{at} has a source without a link")
        if any(s[0] in ("found", "today") and "[" not in s[1] for s in m["says"]): raise SystemExit(f"{at} has a statement without a source")
        if not m.get("closed") and not (ROOT / f"assets/sanctuary/things/stuff-{m['id']}.webp").exists(): raise SystemExit(f"{at} has no picture: run scripts/draw_sanctuary_things.mjs stuff-{m['id']}")

# The part of the page for someone who comes for the first time: the circle, how to use it, and three ways to begin. Its links open inside, or lead to what can be read without going in.
STATIONS = [("altar", "altar", "The main altar", "El altar principal", "For practice, prayer and remembrance. You arrange it, and light what you like.", "Para la práctica, la oración y el recuerdo. Tú lo dispones y enciendes lo que quieras."),
    ("desk", "desk", "The Grimoire", "El Grimorio", "For reading, writing and learning. A journal, a book of your own, lessons and an encyclopedia.", "Para leer, escribir y aprender. Un diario, un libro propio, lecciones y una enciclopedia."),
    ("studio", "studio", "The Ritual Studio", "El Estudio de rituales", "For preparing. Choose a ritual, gather what it needs, and place it all on your altar.", "Para preparar. Elige un ritual, reúne lo que necesita y ponlo todo en tu altar."),
    ("signs", "signs", "Divination", "Adivinación", "Tarot, runes, the I Ching and other ways of asking, drawn by honest chance. None can tell the future.", "Tarot, runas, el I Ching y otras formas de preguntar, con un azar honesto. Ninguna adivina el futuro.")]
WAYS = [("Learn", "Aprender", "There is nothing to take part in. The first three can be read without going inside.", "No hay nada en lo que participar. Los tres primeros se pueden leer sin entrar.", [("sanctuary-texts.html", "Sacred texts", "Textos sagrados"), ("sanctuary-manuscripts.html", "Old books and manuscripts", "Libros antiguos y manuscritos"), ("#traditions", "Seventeen traditions", "Diecisiete tradiciones"), ("#inside=learn", "Lessons, at the desk inside", "Lecciones, en la mesa de dentro"), ("#inside=encyclopedia", "Encyclopedia of objects and symbols", "Enciclopedia de objetos y símbolos")]),
    ("Practice", "Practicar", "For yourself, at your own pace. Every step can be passed over, and nobody sees what you do.", "Para ti y a tu ritmo. Cada paso se puede saltar, y nadie ve lo que haces.", [("#inside=practice", "Guided practices", "Prácticas guiadas"), ("#inside=signs", "Cards, runes and the I Ching", "Cartas, runas y el I Ching"), ("#flame", "A candle in the Eternal Flame", "Una vela en la llama eterna"), ("#inside=calendar", "Holy days and the moon", "Días sagrados y la luna")]),
    ("Make it yours", "Hazlo tuyo", "Whatever you change stays as you left it, in this browser only.", "Lo que cambies queda como lo dejaste, solo en este navegador.", [("#inside=first", "Your first altar, in three short steps", "Tu primer altar, en tres pasos cortos"), ("#inside=place", "Choose the place around you", "Elige el lugar que te rodea"), ("#inside=familiar", "A cat, an owl or a raven beside you", "Un gato, un búho o un cuervo a tu lado"), ("#inside=binder", "Bind your own Grimoire", "Encuaderna tu propio Grimorio")])]
def front():
    around = "".join(f'<li class="round-{k}"><a href="#inside={to}"><img src="assets/sanctuary/station-{k}.webp" alt="" width="640" height="480" loading="lazy" decoding="async"><b>{es(a, b)}</b></a><p>{es(c, d)}</p></li>' for k, to, a, b, c, d in STATIONS)
    ways = "".join(f'<div><h3>{es(a, b)}</h3><p>{es(c, d)}</p><ul>{"".join(f"<li><a href={chr(34)}{h}{chr(34)}>{es(x, y)}</a></li>" for h, x, y in links)}</ul></div>' for a, b, c, d, links in WAYS)
    return f'''<section class="s-round" aria-labelledby="round-h"><div class="s-round-say"><h2 id="round-h">{es("Four stations, and you in the middle", "Cuatro estaciones, y tú en el centro")}</h2>
<p>{es("Inside, you stand in a circle. People of many traditions have marked a round place for prayer, for gathering or for protection. This one is our own design and belongs to none of them. Here it means only that everything is within reach and nothing stands above the rest.", "Dentro, estás en un círculo. Gente de muchas tradiciones ha marcado un lugar redondo para rezar, para reunirse o para protegerse. Este es un diseño nuestro y no pertenece a ninguna. Aquí solo significa que todo está al alcance y nada está por encima de lo demás.")}</p>
<p>{es("Drag to look around, and select a thing to use it. The round compass takes you from one station to the next. If you would rather not use 3D, everything is also there as a list.", "Arrastra para mirar alrededor y selecciona una cosa para usarla. La brújula redonda te lleva de una estación a otra. Si prefieres no usar 3D, todo está también en forma de lista.")}</p>
<p><a class="s-show" href="#inside=tour">{es("Show me around", "Muéstrame el lugar")}</a></p></div>
<ul class="s-around">{around}</ul></section>
<section class="s-begin" aria-labelledby="begin-h"><h2 id="begin-h">{es("Begin where you like", "Empieza por donde quieras")}</h2><div>{ways}</div></section>'''

def write(header, seo, version):
    data, practices = read("sanctuary.json"), read("sanctuary-practices.json"); check(data); check_practices(practices, data); check_tarot(read("sanctuary-tarot.json")); further(data)
    signs = read("sanctuary-divination.json"); check_divination(signs, read("sanctuary-iching.json")["hexagrams"], data)
    days, site = read("sanctuary-calendar.json"), read("site.json"); check_calendar(days, practices["traditions"]); check_spanish(); check_apothecary(read("sanctuary-apothecary.json"), data)
    versioned = lambda f: f"data/{f}?v=" + hashlib.sha256((ROOT / "data" / f).read_bytes()).hexdigest()[:10]
    # The room's own files carry a version made from what is in them, so a change here never touches the other pages.
    mine = [ROOT / "assets/css/sanctuary.css", ROOT / "assets/css/sanctuary-easel.css", ROOT / "assets/css/sanctuary-grimoire.css", ROOT / "assets/css/sanctuary-lessons.css", ROOT / "assets/css/sanctuary-books.css", ROOT / "assets/css/sanctuary-encyclopedia.css", ROOT / "assets/css/sanctuary-binder.css", ROOT / "assets/css/sanctuary-apothecary.css", ROOT / "assets/css/sanctuary-director.css", ROOT / "assets/css/sanctuary-volume.css", ROOT / "assets/css/sanctuary-asking.css", ROOT / "assets/css/sanctuary-familiars.css", ROOT / "assets/css/sanctuary-floor.css", *(ROOT / f"assets/js/sanctuary/{s}.js" for s in [*SCRIPTS, "ui"]), *sorted((ROOT / "assets/sanctuary/familiars").iterdir())]
    v = "?v=" + hashlib.sha256(b"".join(f.read_bytes() for f in mine)).hexdigest()[:10]
    three = "assets/vendor/three/"
    room = [three + "three.core.min.js", three + "three.module.min.js", *(f"assets/js/sanctuary/{s}.js{v}" for s in ROOM)]
    app = json.dumps({"room": room} | {k: data[k] for k in ("places", "things", "shelves", "which", "from", "kinds", "learn")} | {"practices": {k: practices[k] for k in ("intentions", "traditions", "rituals")}, "tarot": versioned("sanctuary-tarot.json"), "divination": versioned("sanctuary-divination.json"), "iching": versioned("sanctuary-iching.json"), "research": research(practices["traditions"]), "flame": "assets/sanctuary/flame.json?v=" + flame(), "names": "assets/sanctuary/names.json?v=" + names(), "grimoire": "assets/sanctuary/grimoire.json?v=" + learning(), "books": "assets/sanctuary/books.json?v=" + bookshelf(), "encyclopedia": "assets/sanctuary/encyclopedia.json?v=" + encyclopedia(), "apothecary": versioned("sanctuary-apothecary.json"), "calendar": "assets/sanctuary/calendar.json?v=" + calendar(days), "spanish": versioned("sanctuary-es.json"), "moving": site.get("moving_to", "")}, ensure_ascii=False).replace("<", "\\u003c")
    bare = header
    header = header.replace('class="site-header"', 'class="site-header" data-out', 1).replace('class="main-row"', 'class="main-row" data-out', 1)
    maps = json.dumps({"imports": {"three": "./assets/vendor/three/three.module.min.js", **{f"./assets/js/sanctuary/{s}.js": f"./assets/js/sanctuary/{s}.js{v}" for s in SCRIPTS}, **{f"./assets/js/observatory/{s}.js": f"./assets/js/observatory/{s}.js?v={sky_version()}" for s in ["catalog", "frames", "orbits", "places", "time"]}}})  # the real stars, for the place under the stars
    # The large picture is asked for first of all: left to itself, a phone fetches some twenty scripts before it. A phone sees only the middle of the wide picture, so it gets the middle.
    # The import map has to come before anything that is loaded with it. The files that the page's own script names one after another are asked for at once.
    early = "".join(f'<link rel="modulepreload" href="assets/js/sanctuary/{s}.js{v}">' for s in ["ui", *(s for s in SCRIPTS if s not in [*ROOM, "rooms", "pieces", "welcome", "sketch", "today", "builder", "desk", "workbench", "drawing", "easel", "grimoire", "lessons", "books", "encyclopedia", "familiar", "company", "depth", "spanish", "ics", "cover", "bound", "binder", "circle", "apothecary", "prepare", "director", "volume", "asking", "roam", "floor", "almanac", "inlay", "rounded", "align", "calendar", "tour", "onward"])])
    later = "".join(f"<li><h3>{es(a, b)}</h3><p data-tx>{e_(c)}</p></li>" for a, b, c in data["later"])
    moving = f'<section class="s-moving"><p><b>{es(f"This site is moving to {e_(site['moving_to'])}.", f"Este sitio se muda a {site['moving_to']}.")}</b> {es("If you wrote or arranged anything in the Sanctuary, enter it, open your journal, choose Copies, and save a copy as a file. You can open that file at the new address. A browser does not take saved things along by itself.", "Si has escrito o dispuesto algo en el Santuario, entra, abre tu diario, elige Copias y guarda una copia en un archivo. Podrás abrir ese archivo en la nueva dirección. Un navegador no se lleva por sí solo lo guardado.")}</p></section>' if site.get("moving_to") else ""
    # The library. Each part is written under its own tab, so that an entry knows where it stands. Related entries are filled in last, when every name is known.
    LIB.update(cited={}, names={}, group={}, picture={}, review=data["review"]); groups(data, practices, signs, days)
    elsewhere = {"tarot": "signs", "flame": "practices", "meditation": "practices", "moon": "days", **{p[4]: "environments" for p in data["places"].values() if len(p) > 4}}
    learn, kinds, parts = {l["id"]: l for l in data["learn"]}, data["kinds"], {}
    def under(tab, make): LIB["tab"] = tab; parts[tab] = make()
    under("objects", lambda: "".join(entry(l, kinds) for l in data["learn"] if l["id"] not in elsewhere))
    under("practices", lambda: guided(practices, kinds) + entry(learn["meditation"], kinds) + entry({**learn["flame"], "inside": "flame"}, kinds))
    under("traditions", lambda: "".join(tradition(t, practices["rituals"], kinds) for t in practices["traditions"]))
    under("signs", lambda: entry(learn["tarot"], kinds) + "".join(entry({**x, "id": "sign-" + x["id"]}, kinds) for x in signs["systems"] + signs["history"]))
    under("days", lambda: holy_days(days, practices["traditions"], kinds).replace("</article>", "</article>" + entry(learn["moon"], kinds), 1))
    under("environments", lambda: environments(data, kinds))
    cited, parts["sources"] = all_sources(); total = len(LIB["names"]); check_review(data["review"], set(LIB["names"]))
    together = related(data, practices)
    def kin(m):
        ids = together.get(m[1], [])
        for i in ids:
            if i not in LIB["names"]: raise SystemExit(f"build_sanctuary.py: {m[1]} is related to {i}, which is not an entry")
        return '<p class="s-related"><b>' + es("Related", "Relacionado") + "</b> " + " ".join(f'<a href="#about-{i}">{es(e_(LIB["names"][i][0]), LIB["names"][i][1])}</a>' for i in ids) + "</p>" if ids else ""
    parts = {k: re.sub(r"<!--related:([a-z0-9-]+)-->", kin, v) for k, v in parts.items()}
    count = {tab: sum(1 for n in LIB["names"].values() if n[2] == tab) for tab, _, _ in TABS} | {"sources": cited}
    ours, rebuilt = sum(not r["for"] for r in practices["rituals"]), sum(len(p) > 4 for p in data["places"].values())
    practices_about = es(f"{len(practices['rituals'])} practices that can be followed inside, step by step. {len(practices['rituals']) - ours} come from a tradition, and each says what we changed or left out. We wrote the other {ours} ourselves. Every step can be passed over. On this page each one is a symbolic simulation, and none of them heals or promises anything. After them come meditation and the Eternal Flame.", f"{len(practices['rituals'])} prácticas que se pueden seguir dentro, paso a paso. {len(practices['rituals']) - ours} vienen de una tradición, y cada una dice qué cambiamos u omitimos. Las otras {ours} las escribimos nosotros. Cada paso se puede saltar. En esta página cada una es una simulación simbólica, y ninguna cura ni promete nada. Después vienen la meditación y la llama eterna.")
    places_about = es(f"The {len(data['places'])} places where the altar can stand. {rebuilt} of them rebuilds a real place from its measurements, and its entry says which parts are our guess. The others are imagined and copy no real building.", f"Los {len(data['places'])} lugares donde puede estar el altar. {rebuilt} de ellos reconstruye un lugar real a partir de sus medidas, y su entrada dice qué partes suponemos. Los demás son imaginados y no copian ningún edificio real.")
    sources_about = es(f"The {cited} sources that the entries of this library cite. Each is listed once, with the entries that cite it, in the order of the websites they are on. What is shown only inside the Sanctuary, such as the cards of the tarot, names its sources there.", f"Las {cited} fuentes que citan las entradas de esta biblioteca. Cada una aparece una vez, con las entradas que la citan, en el orden de los sitios web donde están. Lo que solo se muestra dentro del Santuario, como las cartas del tarot, nombra allí sus fuentes.") + f' <a href="research.html">{es("Every source of the whole archive", "Todas las fuentes de todo el archivo")}</a>'
    library = f'<section class="s-library" id="library" aria-labelledby="library-h"><header><h2 id="library-h" data-es="La biblioteca del Santuario">The Sanctuary’s library</h2><p>{es(f"What the Sanctuary says about its objects, practices, traditions, signs, days and places, and which sources say so: {total} entries and {cited} sources. Each entry opens, and each has its own address that you can share.", f"Lo que el Santuario dice de sus objetos, prácticas, tradiciones, signos, días y lugares, y qué fuentes lo dicen: {total} entradas y {cited} fuentes. Cada entrada se abre, y cada una tiene su propia dirección para compartir.")}</p></header><nav class="s-tabs" aria-label="Parts of the library">' + "".join(f'<a href="#{tab}">{es(a, b)} <small>{count[tab]}</small></a>' for tab, a, b in TABS) + f'</nav><form class="s-theia" action="index.html" method="get" role="search"><label for="s-theia-q">{es("Search the whole site, this library included, with Theia", "Busca en todo el sitio, también en esta biblioteca, con Theia")}</label><div><input id="s-theia-q" name="q" type="search" autocomplete="off" required maxlength="200"><button type="submit">{es("Ask Theia", "Preguntar a Theia")}</button></div></form></section>'
    body = f"""{header}
<main class="now-page s-page" id="main">
<section class="s-hero" aria-labelledby="s-title"><div id="s-stage"><picture><source media="(max-width:480px)" srcset="assets/sanctuary/place-chamber-tall.webp"><img id="s-still" src="assets/sanctuary/place-chamber.webp" alt="" fetchpriority="high"></picture><canvas id="s-canvas" tabindex="-1" role="application"></canvas><p class="s-wait" data-es="Abriendo el lugar">Opening the room</p></div>
<div class="s-door" data-out><h1 id="s-title" data-es="El Santuario">The Sanctuary</h1><p data-es="Un lugar tranquilo para recordar, reflexionar y aprender.">A quiet place to remember, reflect and learn.</p>
<div><button type="button" id="s-enter" disabled data-es="Entrar">Enter</button><button type="button" id="s-enter-flame" disabled data-es="La llama eterna">The Eternal Flame</button></div><p class="s-door-way"><button type="button" id="s-enter-flat" disabled data-es="Entrar sin 3D">Enter without 3D</button><button type="button" id="s-enter-3d" disabled hidden data-es="Entrar en 3D">Enter in 3D</button><a href="#inside=onward" id="s-onward" hidden data-es="Seguir con lo que empezaste">Go on with what you began</a><a href="#inside=tour" id="s-tour" hidden data-es="Muéstrame el lugar">Show me around</a></p><noscript><p>The Sanctuary needs JavaScript. The history of each thing on the altar is below and does not.</p></noscript></div></section>
<div data-out>{moving}
{front()}
<section class="s-about" aria-label="About the Sanctuary"><div><h2 data-es="Es tuyo">It is yours</h2><p data-es="Elige un lugar, pon velas, flores, una piedra o un nombre, y enciende lo que quieras. Sigue una práctica guiada, escribe la tuya, echa las cartas del tarot o prueba las runas y el I Ching. Escribe en un diario, y mira la luna y los días sagrados en un calendario. En la sala de la llama eterna, enciende una vela por alguien a quien este archivo recuerda. Ven desde cualquier fe o desde ninguna. Nunca preguntamos en qué crees, y puedes salir en cualquier momento.">Choose a place, set out candles, flowers, a stone or a name, and light what you like. Follow a guided practice, write your own, lay out tarot cards, or try the runes and the I Ching. Write in a journal, and see the moon and the holy days in a calendar. In the hall of the Eternal Flame, light a candle for someone this archive remembers. Come from any faith or none. We never ask what you believe, and you can leave at any moment.</p></div>
<div><h2 data-es="Es privado">It is private</h2><p data-es="Tu diario, tu altar, tus prácticas, tus lecturas de cartas y signos, tus recordatorios y tus velas se guardan solo en este navegador. No podemos verlos, y ninguna búsqueda de este sitio mira en ellos. No están cerrados con llave, así que cualquiera que use este navegador podría abrirlos. En Diario puedes guardar una copia en un archivo o borrarlo todo.">Your journal, your altar, your practices, your readings of cards and signs, your reminders and your candles are saved in this browser only. We cannot see them, and no search on this site looks into them. They are not locked, so anyone who uses this browser could open them. You can save a copy as a file, or erase everything, under Journal.</p></div>
<div><h2 data-es="Es honesto">It is honest</h2><p data-es="Cada lugar y cada objeto es un dibujo hecho para este sitio, salvo una baraja de tarot histórica, que dice quién la dibujó. Nada de lo que hay aquí predice el futuro, cura ni sustituye a un médico, un terapeuta o una comunidad religiosa.">Every place and object is a drawing made for this site, apart from one historic tarot deck, which says who drew it. Nothing here predicts the future, heals, or takes the place of a doctor, a counselor or a religious community.</p></div></section>
{library}
<section class="s-learn-list" id="objects" aria-labelledby="objects-h"><header><h2 id="objects-h" data-es="De dónde vienen estas cosas">Where these things come from</h2><p data-es="Lo que la gente ha hecho con ellas, y qué fuentes lo dicen. Esta parte está en revisión hasta que una persona la haya comprobado línea por línea.">What people have done with them, and which sources say so. This part is under review until a person has checked it line by line.</p></header>{filters("objects", [k[:3] for k in data["shelves"]])}{parts["objects"]}</section>
<section class="s-learn-list" id="practices" aria-labelledby="practices-h"><header><h2 id="practices-h" data-es="Prácticas guiadas">Guided practices</h2><p>{practices_about}</p></header>{filters("practices", FILTERS["practices"])}{parts["practices"]}</section>
<section class="s-learn-list" id="traditions" aria-labelledby="traditions-h"><header><h2 id="traditions-h" data-es="Tradiciones">Traditions</h2><p data-es="{len(practices["traditions"])} tradiciones por ahora, en orden alfabético. {sum("closed" not in t for t in practices["traditions"])} tienen una práctica guiada. Las demás solo se describen, porque sus ceremonias son de la gente que las celebra. Aún faltan muchas tradiciones. Una nación o un pueblo se representa aquí a sí mismo, no a todo un continente. Nadie de estas comunidades ha revisado todavía nuestras palabras, así que esta parte también está en revisión.">{len(practices["traditions"])} traditions so far, in alphabetical order. {sum("closed" not in t for t in practices["traditions"])} have a guided practice. The others are only described, because their ceremonies belong to the people who keep them. Many traditions are still missing. A nation or a people here stands for itself, not for a whole continent. No one from these communities has checked our wording yet, so this part is also under review.</p></header>{filters("traditions", FILTERS["traditions"])}{parts["traditions"]}</section>
<section class="s-learn-list" id="signs" aria-labelledby="signs-h"><header><h2 id="signs-h" data-es="Cartas y signos">Cards and signs</h2><p data-es="Maneras en que la gente ha hecho preguntas, aparte del tarot. Vienen de pueblos distintos y no funcionan igual. Cuatro se pueden echar dentro, con un azar honesto, y tres se pueden probar para ver cómo funcionan. Las antiguas y vivas que vienen después solo se describen. Ninguna puede adivinar el futuro, y nada de lo que hay aquí dice que pueda.">Ways that people have asked questions, apart from the tarot. They come from different peoples and do not work alike. Four can be cast inside, by honest chance, and three can be tried to see how they work. The older and living ones after them are only described. None of them can tell the future, and nothing here claims that they can.</p></header>{filters("signs", FILTERS["signs"])}{parts["signs"]}</section>
<section class="s-learn-list" id="days" aria-labelledby="days-h"><header><h2 id="days-h" data-es="Días y luna">Days and moon</h2><p data-es="Qué muestra el calendario de dentro, cómo se halla cada fecha y qué fuentes lo dicen. La astronomía va primero y separada de lo que la gente ha hecho de ella. Los demás días van por tradición, en orden alfabético. Nadie de estas comunidades ha revisado aún la lista, así que está en revisión.">What the calendar inside shows, how each date is found, and which sources say so. Astronomy comes first and stands apart from what people have made of it. The other days are listed by tradition, in alphabetical order. No one from these communities has checked the list yet, so it is under review.</p></header>{filters("days", FILTERS["days"])}{parts["days"]}</section>
<section class="s-learn-list" id="environments" aria-labelledby="environments-h"><header><h2 id="environments-h" data-es="Lugares">Places</h2><p>{places_about}</p></header>{filters("environments", FILTERS["environments"])}{parts["environments"]}</section>
<section class="s-learn-list" id="sources" aria-labelledby="sources-h"><header><h2 id="sources-h" data-es="Fuentes">Sources</h2><p>{sources_about}</p></header>{filters("sources", FILTERS["sources"])}{parts["sources"]}</section>
<section class="s-learn-list s-label-list" id="labels" aria-labelledby="labels-h"><header><h2 id="labels-h" data-es="Qué significan nuestras etiquetas">What our labels mean</h2><p data-es="Cada entrada de arriba tiene una. Una práctica guiada o una tirada tiene dos: lo que es en su tradición, y que en esta página es una simulación.">Every entry above has one. A guided practice or a casting has two: what it is in its tradition, and that on this page it is a simulation.</p></header><dl>{"".join(f"<div><dt>{es(k[0], k[1])}</dt><dd>{es(k[2], k[3])}</dd></div>" for k in data["kinds"].values())}</dl><p class="s-find">{es("Theia, the search on our front page, finds everything on this page. It never sees what you make inside.", "Theia, el buscador de nuestra portada, encuentra todo lo de esta página. Nunca ve lo que haces dentro.")} <a href="index.html">{es("Ask Theia", "Preguntar a Theia")}</a></p></section>
{review(data["review"], total)}
<section class="s-later" aria-labelledby="later-h"><header><h2 id="later-h" data-es="Lo que aún falta">Still missing</h2><p data-es="Lo que sabemos que no está hecho.">What we know is not done.</p></header><ul>{later}</ul></section>
<section class="now-how"><h2 data-es="Más">More</h2><div><p><a href="belief.html" data-tx>Belief &amp; Power</a> <a href="people/names.html" data-tx>Wall of names</a></p></div><div><p><a href="report.html" data-es="Avisar de un error">Report a mistake</a></p>{LANGUAGE}</div></section>
</div></main>
<div id="s-app" hidden></div><dialog id="s-learn" aria-labelledby="s-learn-h"></dialog><dialog id="s-research" aria-labelledby="s-research-h"></dialog>
<script type="application/json" id="s-data">{app}</script>"""
    page = shell(TITLE, DESC, header, seo(TITLE, DESC, "sanctuary.html"), version, body, ["research-tools", "shared-navigation"])
    page = page.replace(f'<link rel="stylesheet" href="assets/css/belief.css?v={version}">', f'<link rel="stylesheet" href="assets/css/sanctuary.css{v}">').replace('<link rel="icon"', '<link rel="preload" as="image" href="assets/sanctuary/place-chamber-tall.webp" media="(max-width:480px)" fetchpriority="high"><link rel="preload" as="image" href="assets/sanctuary/place-chamber.webp" media="(min-width:480.1px)" fetchpriority="high"><link rel="icon"', 1).replace("</head>", f'<script type="importmap">{maps}</script>{early}</head>', 1).replace("scripts/build_belief.py from data/belief.json", "scripts/build_sanctuary.py from data/sanctuary.json").replace("</body>", f'<script type="module" src="assets/js/sanctuary/ui.js{v}"></script></body>').replace('<footer class="footer">', '<footer class="footer" data-out>')
    (ROOT / "sanctuary.html").write_text(page, encoding="utf-8")
    from build_sanctuary_rooms import write as rooms
    rooms(practices, old_books(), bare, seo, version)  # the two reading rooms, pages of their own
    return len(data["learn"]), len(practices["rituals"])
