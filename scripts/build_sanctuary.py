"""Write sanctuary.html, the Sanctuary of Belief & Power: a 3D altar that a visitor arranges, with the history of each thing on it.

The words and sources come from data/sanctuary.json, the guided practices from data/sanctuary-practices.json, the tarot from data/sanctuary-tarot.json, the other cards and signs from data/sanctuary-divination.json and data/sanctuary-iching.json, and the calendar from data/sanctuary-calendar.json (all fetched when someone opens them). The room is drawn by assets/js/sanctuary/ and nothing a visitor makes leaves their browser.
The build stops if a citation has no source, a source is never cited or a link inside the site is broken. scripts/build_pages.py runs this.
Rules: docs/evidence-standard.md, section 19. Test: node scripts/test_sanctuary.mjs.
"""
import datetime, hashlib, json, re
from build_now import ROOT, e_, es, read
from build_belief import LANGUAGE, shell

TITLE, DESC = "The Sanctuary", "A quiet place to remember, reflect and learn. Arrange your own altar in 3D and read where each thing on it comes from."
SCRIPTS = ["deck", "state", "words", "sound", "effects", "symbols", "things", "places", "rooms", "hall", "scene", "moon", "practice", "art", "tarot", "signs", "oracles", "flame", "journal", "calendar"]

CITE = r"\[(\d+)\]"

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
        if not all([c["see"], c["ask"], *c["think"], c["waite"][0]]) or len(c["think"]) != 2 or len(c["waite"]) != 2 or not c["ask"].endswith("?"): raise SystemExit(f"sanctuary-tarot.json: {c['id']} is missing a part")
        if ("old" in c) != (c["id"][0] == "m"): raise SystemExit(f"sanctuary-tarot.json: {c['id']}: the trumps, and only they, have an older name")
        for f in (f"{c['id']}.webp", f"small/{c['id']}.webp"):
            if not (ROOT / "assets/sanctuary/tarot" / f).exists(): raise SystemExit(f"assets/sanctuary/tarot/{f} is missing")
    for s in t["spreads"]:
        if not 1 <= len(s["places"]) <= 12 or len(s.get("at", s["places"])) != len(s["places"]) or s["kind"] not in ("ours", "documented"): raise SystemExit(f"sanctuary-tarot.json: {s['id']} does not fit on the table")
        if s["kind"] == "documented" and not s.get("note"): raise SystemExit(f"sanctuary-tarot.json: {s['id']} must say what we changed")
    text = " ".join([*(x["text"] for x in t["suits"].values()), *(x["about"] for x in t["decks"].values())])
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

def flame():
    """assets/sanctuary/flame.json: who a candle can be lit for. The people and communities come from the Remembrance Wall, the events from the records, the days from data/sanctuary-flame.json."""
    days, cfg, folk = read("sanctuary-flame.json")["days"], read("people-groups.json"), {p["id"]: p for p in read("people.json")["people"]}
    events, faces = {e["id"]: e for e in read("events.json")}, read("portraits.json")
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
        records.append({"id": e["id"], "name": e["title"], "years": e["date"]["display"], "place": e["location"].get("country", ""), "text": [plain(x) for x in (e["sections"]["what_happened"], e["sections"].get("who_was_affected")) if x]} | ({"review": 1} if e["status"] != "published" else {}))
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
    out = {k: c[k] for k in ("from", "until", "sky", "faiths", "days")} | {"remember": read("sanctuary-flame.json")["days"]}
    text = json.dumps(out, ensure_ascii=False, separators=(",", ":")); (ROOT / "assets/sanctuary/calendar.json").write_text(text, encoding="utf-8")
    return hashlib.sha256(text.encode()).hexdigest()[:10]

def holy_days(c, traditions, kinds):
    """The days of every tradition as entries in the page, so that they and their sources can be read without entering the room."""
    month = lambda x: f"{datetime.date.fromisoformat(x):%B} {int(x[8:])}"
    on = lambda d: f'{month("2024-" + d["on"])}: ' if re.fullmatch(r"\d\d-\d\d", d.get("on", "")) else ""
    out = [entry({"id": "days-sky", "name": "Moon and sun", "es": "La luna y el sol", "kind": "astronomy", "text": c["sky"]["text"], "here": c["sky"]["here"], "sources": c["sky"]["sources"], "links": []}, kinds)]
    for t in traditions:
        f, own = c["faiths"][t["id"]], [d for d in c["days"] if d["for"] == t["id"]]
        text = [f["none"]] if "none" in f else [f["how"], *(f'{d["name"]}. {on(d)}{d["text"]}' for d in own)]
        page = entry({"id": f"days-{t['id']}", "name": t["name"], "es": t["es"], "kind": "contemporary", "text": text, "here": "" if "none" in f else "This is a short list. The tradition keeps more days than these.", "sources": f.get("sources", []), "links": [[f"sanctuary.html#about-{t['id']}", f"More about {t['name']}"]]}, kinds)
        moving = [d for d in own if "dates" in d]
        if moving: page = page.replace('</div><footer>', f'<details class="s-dates"><summary>Dates from {c["from"]} to {c["until"]}</summary><ul>' + "".join(f'<li><b>{e_(d["name"])}</b> ' + "; ".join(f"{month(x)}, {x[:4]}" for x in d["dates"]) + "</li>" for d in moving) + "</ul></details></div><footer>", 1)
        out.append(page)
    return "".join(out)

def check(data):
    kinds, ids = data["kinds"], {l["id"] for l in data["learn"]}
    for key, (_, _, about) in data["things"].items():
        if about not in ids: raise SystemExit(f"sanctuary.json: {key} has no entry in learn")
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

def entry(l, kinds):
    text = "".join("<p>" + re.sub(CITE, lambda m: f'<sup><a href="#{l["id"]}-{m[1]}" aria-label="Source {m[1]}">{m[1]}</a></sup>', e_(p)) + "</p>" for p in l["text"])
    sources = "<ol>" + "".join(f'<li id="{l["id"]}-{i}"><a href="{e_(u)}" target="_blank" rel="noopener">{e_(a)}</a>, {e_(b)}</li>' for i, (a, b, u) in enumerate(l["sources"], 1)) + "</ol>" if l["sources"] else ""
    more = '<p class="s-more">' + " ".join(f'<a href="{u}">{e_(n)}</a>' for u, n in l["links"]) + "</p>" if l["links"] else ""
    kind = {**kinds, "closed": ["To read, not to act out", "Para leer, no para representar"]}[l["kind"]]
    return f'<article id="about-{l["id"]}"><header><h3>{es(l["name"], l["es"])}</h3><p class="s-kind">{es(kind[0], kind[1])}</p></header><div>{text}<p class="s-here">{e_(l["here"])}</p></div><footer>{sources}{more}</footer></article>'

def tradition(t, rituals, kinds):
    """A tradition as one more entry in the list, so that everything can be read without entering the room."""
    own = [r for r in rituals if r["for"] == t["id"]]
    x = t["text"]; text = [x["background"], x["practice"], x["texts"], x["days"], *(p for r in own for p in r["about"]), *([t["closed"]] if "closed" in t else [])]
    return entry({"id": t["id"], "name": t["name"], "es": t["es"], "kind": own[0]["kind"] if own else "closed", "text": text, "here": " ".join([x["altar"], x["care"]]), "sources": t["sources"], "links": t["links"]}, kinds)

def write(header, seo, version):
    data, practices = read("sanctuary.json"), read("sanctuary-practices.json"); check(data); check_practices(practices, data); check_tarot(read("sanctuary-tarot.json"))
    signs = read("sanctuary-divination.json"); check_divination(signs, read("sanctuary-iching.json")["hexagrams"], data)
    days, site = read("sanctuary-calendar.json"), read("site.json"); check_calendar(days, practices["traditions"])
    versioned = lambda f: f"data/{f}?v=" + hashlib.sha256((ROOT / "data" / f).read_bytes()).hexdigest()[:10]
    # The room's own files carry a version made from what is in them, so a change here never touches the other pages.
    mine = [ROOT / "assets/css/sanctuary.css", *(ROOT / f"assets/js/sanctuary/{s}.js" for s in [*SCRIPTS, "ui"])]
    v = "?v=" + hashlib.sha256(b"".join(f.read_bytes() for f in mine)).hexdigest()[:10]
    app = json.dumps({k: data[k] for k in ("places", "things", "which", "from", "kinds", "learn")} | {"practices": {k: practices[k] for k in ("intentions", "traditions", "rituals")}, "tarot": versioned("sanctuary-tarot.json"), "divination": versioned("sanctuary-divination.json"), "iching": versioned("sanctuary-iching.json"), "flame": "assets/sanctuary/flame.json?v=" + flame(), "calendar": "assets/sanctuary/calendar.json?v=" + calendar(days), "moving": site.get("moving_to", "")}, ensure_ascii=False).replace("<", "\\u003c")
    header = header.replace('class="site-header"', 'class="site-header" data-out', 1).replace('class="main-row"', 'class="main-row" data-out', 1)
    maps = json.dumps({"imports": {"three": "./assets/vendor/three/three.module.min.js", **{f"./assets/js/sanctuary/{s}.js": f"./assets/js/sanctuary/{s}.js{v}" for s in SCRIPTS}}})
    later = "".join(f"<li><h3>{es(a, b)}</h3><p>{e_(c)}</p></li>" for a, b, c in data["later"])
    moving = f'<section class="s-moving"><p><b>This site is moving to {e_(site["moving_to"])}.</b> If you wrote or arranged anything in the Sanctuary, enter it, open your journal, choose Copies, and save a copy as a file. You can open that file at the new address. A browser does not take saved things along by itself.</p></section>' if site.get("moving_to") else ""
    body = f"""{header}
<main class="now-page s-page" id="main">
<section class="s-hero" aria-labelledby="s-title"><div id="s-stage"><img id="s-still" src="assets/sanctuary/place-chamber.webp" alt="" fetchpriority="high"><canvas id="s-canvas" tabindex="-1" role="application"></canvas><p class="s-wait" data-es="Abriendo el lugar">Opening the room</p></div>
<div class="s-door" data-out><h1 id="s-title" data-es="El Santuario">The Sanctuary</h1><p data-es="Un lugar tranquilo para recordar, reflexionar y aprender.">A quiet place to remember, reflect and learn.</p>
<div><button type="button" id="s-enter" disabled data-es="Entrar">Enter</button><button type="button" id="s-enter-flame" disabled data-es="La llama eterna">The Eternal Flame</button><button type="button" id="s-enter-flat" disabled data-es="Entrar sin 3D">Enter without 3D</button></div><noscript><p>The Sanctuary needs JavaScript. The history of each thing on the altar is below and does not.</p></noscript></div></section>
<div data-out>{moving}
<section class="s-about" aria-label="About the Sanctuary"><div><h2 data-es="Es tuyo">It is yours</h2><p>Choose a place, set out candles, flowers, a stone or a name, and light what you like. Follow a guided practice, write your own, lay out tarot cards, or try the runes and the I Ching. Write in a journal, and see the moon and the holy days in a calendar. In the hall of the Eternal Flame, light a candle for someone this archive remembers. Come from any faith or none. We never ask what you believe, and you can leave at any moment.</p></div>
<div><h2 data-es="Es privado">It is private</h2><p>Your journal, your altar, your practices, your readings of cards and signs, your reminders and your candles are saved in this browser only. We cannot see them, and no search on this site looks into them. They are not locked, so anyone who uses this browser could open them. You can save a copy as a file, or erase everything, under Journal.</p></div>
<div><h2 data-es="Es honesto">It is honest</h2><p>Every place and object is a drawing made for this site, apart from one historic tarot deck, which says who drew it. Nothing here predicts the future, heals, or takes the place of a doctor, a counselor or a religious community.</p></div></section>
<section class="s-learn-list" id="objects" aria-labelledby="objects-h"><header><h2 id="objects-h" data-es="De dónde vienen estas cosas">Where these things come from</h2><p>What people have done with them, and which sources say so. This part is under review until a person has checked it line by line.</p></header>{"".join(entry(l, data["kinds"]) for l in data["learn"])}</section>
<section class="s-learn-list" id="practices" aria-labelledby="practices-h"><header><h2 id="practices-h" data-es="Tradiciones y prácticas">Traditions and practices</h2><p>{len(practices["traditions"])} traditions so far, in alphabetical order. {sum("closed" not in t for t in practices["traditions"])} have a guided practice. The others are only described, because their ceremonies belong to the people who keep them. Many traditions are still missing. A nation or a people here stands for itself, not for a whole continent. No one from these communities has checked our wording yet, so this part is also under review.</p></header>{"".join(tradition(t, practices["rituals"], data["kinds"]) for t in practices["traditions"])}</section>
<section class="s-learn-list" id="days" aria-labelledby="days-h"><header><h2 id="days-h" data-es="Días y luna">Days and moon</h2><p>What the calendar inside shows, how each date is found, and which sources say so. Astronomy comes first and stands apart from what people have made of it. The other days are listed by tradition, in alphabetical order. No one from these communities has checked the list yet, so it is under review.</p></header>{holy_days(days, practices["traditions"], data["kinds"])}</section>
<section class="s-learn-list" id="signs" aria-labelledby="signs-h"><header><h2 id="signs-h" data-es="Cartas y signos">Cards and signs</h2><p>Ways that people have asked questions, apart from the tarot. They come from different peoples and do not work alike. Four can be cast inside, by honest chance, and three can be tried to see how they work. The older and living ones after them are only described. None of them can tell the future, and nothing here claims that they can.</p></header>{"".join(entry({**x, "id": "sign-" + x["id"]}, data["kinds"]) for x in signs["systems"] + signs["history"])}</section>
<section class="s-later" aria-labelledby="later-h"><header><h2 id="later-h" data-es="Lo que aún no existe">Not built yet</h2><p>We will open each part when it works.</p></header><ul>{later}</ul></section>
<section class="now-how"><h2 data-es="Más">More</h2><div><p><a href="belief.html">Belief &amp; Power</a> <a href="remembrance.html">Remembrance Wall</a></p></div><div><p><a href="report.html">Report a mistake</a></p>{LANGUAGE}</div></section>
</div></main>
<div id="s-app" hidden></div><dialog id="s-learn" aria-labelledby="s-learn-h"></dialog>
<script type="application/json" id="s-data">{app}</script><script type="importmap">{maps}</script>"""
    page = shell(TITLE, DESC, header, seo(TITLE, DESC, "sanctuary.html"), version, body, ["research-tools", "shared-navigation"])
    page = page.replace(f'<link rel="stylesheet" href="assets/css/belief.css?v={version}">', f'<link rel="stylesheet" href="assets/css/sanctuary.css{v}">').replace("scripts/build_belief.py from data/belief.json", "scripts/build_sanctuary.py from data/sanctuary.json").replace("</body>", f'<script type="module" src="assets/js/sanctuary/ui.js{v}"></script></body>').replace('<footer class="footer">', '<footer class="footer" data-out>')
    (ROOT / "sanctuary.html").write_text(page, encoding="utf-8")
    return len(data["learn"]), len(practices["rituals"])
