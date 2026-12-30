"""Write belief.html (Belief & Power), belief/<tradition>.html, one full profile for each tradition that has been researched, 
belief/those-who-said-no.html, the gallery of believers who stood against their own institutions, and a page for each thematic collection
(belief/paganism.html, belief/witchcraft.html). scripts/build_belief_timeline.py adds belief/timeline.html, all of them on one line of time.

Everything shown comes from data/belief.json. A profile always has the nine parts in PARTS, in that order, and the build stops if one is
missing, if a citation has no source, or if a linked record does not exist. scripts/build_pages.py runs this.
Rules: docs/evidence-standard.md, section 18. Test: node scripts/test_belief.mjs.
"""
import re, unicodedata
from datetime import date
from pathlib import Path
from build_now import ROOT, day, e_, es, read

PARTS = {  # key: name, Spanish, what it covers
    "origins": ("Origins and development", "Orígenes y desarrollo", "The earliest evidence, the founders and the place it began."),
    "scriptures": ("Scriptures and sacred texts", "Escrituras y textos sagrados", "Who wrote them, how they reached us and how readings differ."),
    "beliefs": ("Beliefs and practices", "Creencias y prácticas", "Worship, ritual, moral teaching and variation."),
    "expansion": ("Historical expansion", "Expansión histórica", "Migration, missions, conversion, conquest and exchange."),
    "dark": ("Dark chapters", "Capítulos oscuros", "Persecution, coercion, violence and misconduct."),
    "contributions": ("Contributions to humanity", "Aportes a la humanidad", "Charity, learning, art and reform."),
    "controversies": ("Controversies and contradictions", "Controversias y contradicciones", "Disputed teachings and unresolved evidence."),
    "today": ("Modern-day influence", "Influencia actual", "Followers, politics and freedom of belief."),
    "evidence": ("Evidence and assessment", "Evidencia y evaluación", "What is well proven, what is not, and what we conclude."),
}
PEOPLE = {p["id"]: p["name"] for p in read("people.json")["people"]}
ROLES = {  # What part religion played in a dark chapter: label, Spanish, what it means
    "motive": ("Religion was the motive", "La religión fue el motivo", "People acted because of what they believed."),
    "justification": ("Religion was the excuse", "La religión fue la excusa", "The aim was something else, and belief was used to defend it."),
    "both": ("Motive and excuse", "Motivo y excusa", "Belief and another aim, such as conquest, worked together."),
    "context": ("Part of the setting", "Parte del contexto", "Something else drove it, and religious bodies went along or stayed silent."),
    "institution": ("The institution’s failure", "Fallo de la institución", "No belief called for it, but a religious body allowed or hid it."),
}
KINDS = {  # What a moment on the line of time was
    "origins": ("Beginnings", "Comienzos"), "text": ("Texts", "Textos"), "spread": ("Spread", "Expansión"), "split": ("Division", "División"),
    "rights": ("Freedom of belief", "Libertad de creencia"), "good": ("People who helped", "Personas que ayudaron"), "reform": ("Reform", "Reforma"),
}
EVIDENCE = {  # What a statement rests on: label, Spanish, what it means. docs/evidence-standard.md, section 18
    "archaeology": ("Archaeology", "Arqueología", "An object, building or inscription from the time."),
    "testimony": ("Historical record", "Registro histórico", "A text, law, photograph or witness."),
    "scholarship": ("Scholars’ reading", "Lectura académica", "What experts conclude from the evidence."),
    "teaching": ("Religious teaching", "Enseñanza religiosa", "What a tradition holds to be true."),
    "symbolic": ("Traditional meaning", "Significado tradicional", "What a sign or rite has stood for."),
    "contested": ("Contested", "En disputa", "Sources or experts disagree."),
    "unverified": ("Unverified claim", "Afirmación sin verificar", "Said to be so, without evidence that we could check."),
}
AREAS = {  # The ten areas of the impact assessment, the same for every tradition
    "conscience": ("Freedom of belief", "Libertad de creencia"), "persecution": ("Religious persecution", "Persecución religiosa"),
    "violence": ("Violence and coercion", "Violencia y coacción"), "politics": ("Political power", "Poder político"),
    "education": ("Education and literacy", "Educación y alfabetización"), "science": ("Science", "Ciencia"),
    "gender": ("Equality of women and men", "Igualdad entre mujeres y hombres"), "humanitarian": ("Care for others", "Ayuda humanitaria"),
    "culture": ("Culture", "Cultura"), "peace": ("Peace and reconciliation", "Paz y reconciliación"),
}
EFFECTS = {"positive": ("Positive", "Positivo"), "negative": ("Negative", "Negativo"), "mixed": ("Mixed", "Mixto"), "insufficient": ("Not enough evidence", "Evidencia insuficiente")}
DRIVERS = {"religious": ("religion", "religión"), "political": ("politics", "política"), "economic": ("money", "dinero"), "ethnic": ("ethnic hatred or nationalism", "odio étnico o nacionalismo"), "territorial": ("land", "territorio")}
STATES = {"open": ("Open", "Abierta"), "started": ("Started", "Iniciada"), "planned": ("Planned", "Prevista")}
TITLE, DESC = "Belief & Power", "How religious and nonreligious beliefs have shaped civilizations, conflict, compassion and human rights, with a source for every claim."
slug = lambda t: re.sub(r"[^a-z0-9]+", "-", unicodedata.normalize("NFKD", t.replace("’", "").replace("'", "")).encode("ascii", "ignore").decode().lower()).strip("-")  # a dark chapter's own address
small = lambda src: re.sub(r"^(assets/photos/.+)\.webp$", r"\1-small.webp", src)

def curly(node):
    """Straight apostrophes in the data become curly ones on the page. Addresses are left alone."""
    if isinstance(node, dict): return {k: v if k in ("src", "link", "url", "license_url") else curly(v) for k, v in node.items()}
    if isinstance(node, list): return [curly(v) for v in node]
    return re.sub(r"(?<=\w)'(?=\w|\s|$)", "’", node) if isinstance(node, str) and not node.startswith("http") else node

def load():
    data = curly(read("belief.json"))
    records = {ev["id"]: ev for name in ("events.json", "good.json") for ev in read(name)}
    stop = lambda why: (_ for _ in ()).throw(SystemExit(f"data/belief.json: {why}"))
    profiles = {p["id"]: p for p in data["profiles"]}
    for group in data["archive"]:
        for i, _ in group["records"]:
            if i not in records: stop(f"there is no record {i}")
    for f in data["families"]:
        for i in f["records"]:
            if i not in records: stop(f"there is no record {i}")
        for i in f["people"]:
            if i not in PEOPLE: stop(f"there is no story {i}")
        for g in f["groups"]:
            names = [t["name"] for t in g["traditions"]]
            if f["id"] != "compare" and names != sorted(names, key=slug): stop(f"{f['name']}: traditions stand in alphabetical order, so that none comes first")
            for t in g["traditions"]:
                if t.get("profile") and t["profile"] not in profiles: stop(f"{t['name']} has no profile {t['profile']}")
    listed = [t["profile"] for f in data["families"] for g in f["groups"] for t in g["traditions"] if t.get("profile")]
    if sorted(listed) != sorted(profiles): stop("every profile belongs to exactly one family")
    anchors = [f["id"] for f in data["families"]] + [g["id"] for f in data["families"] for g in f["groups"] if g.get("id")]
    if len(anchors) != len(set(anchors)): stop("two families or groups share an address")
    for p in data["profiles"]:
        if [part["id"] for part in p["parts"]] != list(PARTS): stop(f"{p['id']} must have the nine parts, in order")
        text, known = str([p["parts"], p["facts"], p["chronology"], p["impact"]]), {s["id"] for s in p["sources"]}
        used = set(re.findall(r"\[(s\d+)\]", text))
        if used != known: stop(f"{p['id']}: cited without a source {sorted(used - known)}, never cited {sorted(known - used)}")
        for c in next(part for part in p["parts"] if part["id"] == "dark")["chapters"]:
            if c["role"] not in ROLES: stop(f"{c['title']} has no known role")
            for i in c.get("records", []):
                if i not in records: stop(f"there is no record {i}")
            for i in c.get("people", []):
                if i not in PEOPLE: stop(f"there is no story {i}")
        dark = next(part for part in p["parts"] if part["id"] == "dark")["chapters"]
        for m in p["chronology"]:
            if m["kind"] not in KINDS or m["evidence"] not in EVIDENCE or m["part"] not in PARTS: stop(f"{p['id']}: {m['title']} has an unknown kind, evidence or part")
        for c in dark:
            if not isinstance(c.get("year"), int) or c.get("evidence", "testimony") not in EVIDENCE: stop(f"{c['title']} needs a year for the line of time")
        if list(dict.fromkeys(x["area"] for x in p["impact"])) != list(AREAS): stop(f"{p['id']}: the impact assessment must cover the ten areas, in order")
        for x in p["impact"]:
            if x["effect"] not in EFFECTS or set(x.get("drivers", [])) - set(DRIVERS): stop(f"{p['id']}: unknown effect or driver in {x['area']}")
            if x["effect"] != "insufficient" and not (x["scope"] and "[s" in x["what"]): stop(f"{p['id']}: {x['area']} must name a place and time, and a source")
            if x.get("chapter") and x["chapter"] not in [c["title"] for c in dark]: stop(f"{p['id']}: there is no chapter {x['chapter']}")
        ids = [*PARTS, *known, "main", "sources", "timeline", "impact"] + [slug(c["title"]) for part in p["parts"] for c in part.get("chapters", [])]
        if len(ids) != len(set(ids)): stop(f"{p['id']}: two chapters share an address")
    for c in data["collections"]:
        used, known = set(re.findall(r"\[(s\d+)\]", str([c["parts"], c["facts"]]))), {s["id"] for s in c["sources"]}
        if used != known: stop(f"{c['id']}: cited without a source {sorted(used - known)}, never cited {sorted(known - used)}")
        inside = lambda kind: [x for part in c["parts"] for x in part.get(kind, [])]
        for x in inside("chapters"):
            if x["role"] not in ROLES: stop(f"{x['title']} has no known role")
        for x in inside("pairs") + inside("entries"):
            if x["proof"] not in EVIDENCE: stop(f"{x['name']} has an unknown kind of evidence")
        for i in [i for x in inside("chapters") for i in x.get("records", [])] + [x["record"] for x in inside("tests")]:
            if i not in records: stop(f"there is no record {i}")
        for i in [i for x in inside("chapters") for i in x.get("people", [])]:
            if i not in PEOPLE: stop(f"there is no story {i}")
        ids = [*known, "main", "sources"] + [part["id"] for part in c["parts"]] + [x["id"] for x in inside("pairs") + inside("entries")] + [slug(x["title"]) for x in inside("chapters")]
        if len(ids) != len(set(ids)): stop(f"{c['id']}: two parts share an address")
    people = data["refusers"]["people"]
    if [p["year"] for p in people] != sorted(p["year"] for p in people): stop("the people who said no must stand in order of time")
    for p in people:
        page, _, chapter = p["link"].partition("#")
        home = profiles.get(page.removeprefix("belief/").removesuffix(".html"))
        if not home or chapter not in [*PARTS, *(slug(c["title"]) for part in home["parts"] for c in part.get("chapters", []))]: stop(f"{p['name']} links to a chapter that does not exist")
        if not p["sources"] or not all(p.get(k) for k in ("quote", "quote_note", "faced", "did", "cost", "changed")): stop(f"{p['name']} is missing a part or a source")
    return data, records, profiles

def cited(p, text):
    names = {s["id"]: s for s in p["sources"]}
    link = lambda m: f'<a class="bp-ref" href="belief/{p["id"]}.html#{m[1]}" title="{e_(names[m[1]]["publisher"])}: {e_(names[m[1]]["title"])}">{m[1][1:]}</a>'
    # A citation stays on the line with the word it follows.
    return re.sub(r"(\S+)((?:\s*\[s\d+\])+)([.,;]?)", lambda m: f'<span class="bp-cited">{m[1]}{re.sub(r"\s*\[(s\d+)\]", link, m[2])}{m[3]}</span>', e_(text))

def lead(p, text):
    """Contributions and the assessment open each paragraph with a short name for it: "Learning. Europe's ..." """
    head, rest = text.split(". ", 1)
    return f"<p><b>{e_(head)}.</b> {cited(p, rest)}</p>"

review = lambda ev: "" if ev.get("status") == "published" else f' <span class="now-review" title="We are still checking this record">{es("Under review", "En revisión")}</span>'
by = lambda m: f'<a href="{e_(m["link"])}" target="_blank" rel="noopener">{e_(m["credit"])}</a>, ' + (f'<a href="{m["license_url"]}" target="_blank" rel="noopener">{m["license"]}</a>' if m["license_url"] else m["license"])
PHOTOS = read("photos.json")
def shape(m):
    """The photo's width over its height. The page keeps room for it, so a link to a chapter still lands there once photos load."""
    p = PHOTOS.get(m["src"]) or {}
    return f';--r:{p["w"] / p["h"]:.4f}' if p.get("w") and p.get("h") else ""
image = lambda m, src=None, more=' loading="lazy"': f'<img src="{e_(src or m["src"])}" alt="{e_(m["alt"])}" style="object-position:{m["focus"]}{shape(m)}"{more}>'
outside = lambda s: f'<a class="now-source" href="{e_(s["url"])}" target="_blank" rel="noopener" title="{e_(s["title"])}">{e_(s["publisher"])}</a>'

def shell(title, desc, header, seo, version, body, scripts, root=""):
    v = f"?v={version}"
    base = f'<base href="{root}">' if root else ""
    return f"""<!doctype html><html lang="en"><head><meta charset="utf-8">{base}<meta name="viewport" content="width=device-width,initial-scale=1"><title>{e_(title)} | Our Atrocities</title><meta name="description" content="{e_(desc)}">
{seo}
<link rel="icon" href="assets/img/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="assets/img/favicon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="assets/img/apple-touch-icon.png"><link rel="stylesheet" href="assets/css/research.css{v}"><link rel="stylesheet" href="assets/css/now.css{v}"><link rel="stylesheet" href="assets/css/belief.css{v}"></head>
<body><!-- Written by scripts/build_belief.py from data/belief.json. Do not edit by hand. -->{body}<footer class="footer"><span>Our Atrocities · Independent, evidence-led public archive</span><nav aria-label="Footer"><a href="methodology.html">Methodology</a><a href="transparency.html">Transparency</a><a href="research.html">Research sources</a><a href="support.html">Support</a><a href="report.html">Report a mistake</a><a href="corrections.html">Corrections</a></nav></footer>{"".join(f'<script defer src="assets/js/{s}.js{v}"></script>' for s in scripts)}</body></html>
"""

# The menu holds the language choice. Only the Sanctuary still shows its own.
LANGUAGE = '<label class="now-language">Language / Idioma <select id="now-language"><option value="en">English</option><option value="es">Español</option></select></label>'

PRACTICED = {t["id"]: t for t in read("sanctuary-practices.json")["traditions"]}
def practiced(i):
    """The way from a tradition's research to its practice in the Sanctuary. The Sanctuary links back."""
    t = PRACTICED.get(i)
    return f'<p class="bp-practice"><a href="sanctuary.html#practice={i}">{es("What people practice, in the Sanctuary", "Lo que la gente practica, en el Santuario")}</a></p>' if t else ""

def filmed(i):
    """The way to the exhibition of the Virtual Museum on the same subject."""
    from build_museum import door
    return f'<p class="bp-practice">{door("")}</p>' if i == "origins" else ""

def tradition(t, profiles, records):
    """One name inside a family. All look the same, and each says plainly what we have: a full profile, something in a collection, or nothing yet."""
    p = profiles.get(t.get("profile"))
    if p:
        name = f'<a href="belief/{p["id"]}.html">{es(t["name"], t["es"])}</a>'
        dark = len(next(part for part in p["parts"] if part["id"] == "dark")["chapters"])
        line = es(f'Full profile: nine parts, {dark} dark chapters, {len(p["sources"])} sources.', f'Perfil completo: nueve partes, {dark} capítulos oscuros, {len(p["sources"])} fuentes.') + review(p)
    elif t.get("see"):
        name = es(t["name"], t["es"])
        line = es("No full profile yet. We do have:", "Aún sin perfil completo. Tenemos:") + " " + ", ".join(f'<a href="{e_(u)}">{e_(n)}</a>' for n, u in t["see"])
    else: name, line = es(t["name"], t["es"]), es("Not written yet.", "Aún por escribir.")
    return f"<li><h4>{name}</h4><p>{line}</p></li>"

def family(f, data, records, profiles):
    """One tab. Without JavaScript the families simply follow one another down the page, and each tab is a link to its family."""
    themed = f["id"] in ("compare", "witchcraft-family", "esotericism")
    when = {f"belief/{c['id']}.html#{x.get('id') or slug(x['title'])}": x["when"] for c in data["collections"] for part in c["parts"] for x in part.get("chapters", []) + part.get("entries", [])}
    groups = ""
    for g in f["groups"]:
        m = g.get("photo")
        rows = "".join(tradition(t, profiles, records) if not themed else f'<li><h4><a href="{e_(t["see"][0][1])}">{es(t["name"], t["es"])}</a></h4><p>{e_(when.get(t["see"][0][1]) or t["see"][0][0])}</p></li>' if t.get("see") else tradition(t, profiles, records) for t in g["traditions"])
        head = (f'<h3>{es(g["name"], g["es"])}</h3>' if g.get("name") else "") + (f'<p>{es(g["text"], g["text_es"])}</p>' if g.get("text") else "")
        groups += (f'<div class="bp-group{" has-photo" if m else ""}"{f" id={g["id"]}" if g.get("id") else ""}>' + (f'<figure>{image(m, small(m["src"]))}<figcaption>{e_(m["caption"])} {by(m)}</figcaption></figure>' if m else "") + f'<div>{head}<ul class="bp-traditions">{rows}</ul></div></div>')
    found = [f'<a href="events/{i}.html">{e_(records[i]["title"])}</a>' for i in f["records"]]
    stories = [f'<a href="people/{i}.html">{e_(PEOPLE[i])}</a>' for i in f["people"]]
    more = (f'<p><b>{es("In the archive:", "En el archivo:")}</b> {", ".join(found)}</p>' if found else "") + (f'<p><b>{es("Their stories:", "Sus historias:")}</b> {", ".join(stories)}</p>' if stories else "")
    if f["id"] == "compare": groups += parts_compared(data, profiles)
    m = f.get("photo")
    figure = f'<figure class="bp-family-photo">{image(m)}<figcaption>{e_(m["caption"])} {by(m)}</figcaption></figure>' if m else ""
    return (f'<section class="bp-family{"" if m else " is-wide"}" id="{f["id"]}" aria-labelledby="tab-{f["id"]}">{figure}<div class="bp-family-text"><p class="bp-kind">{es(f["kind"], f["kind_es"])}</p><h3 class="bp-family-name">{es(f["name"], f["es"])}</h3><p class="now-lede">{es(f["text"], f["text_es"])}</p>'
            f'<div class="bp-groups">{groups}</div>' + (f'<div class="bp-found">{more}</div>' if more else "") + "</div></section>")

def parts_compared(data, profiles):
    """The same part of every profile, side by side. Links only: nothing is added up and nothing is ranked."""
    ready = sorted(profiles.values(), key=lambda p: slug(p["name"]))
    links = lambda k: ", ".join(f'<a href="belief/{p["id"]}.html#{k}">{es(p["name"], p["es"])}</a>' for p in ready)
    rows = "".join(f'<tr><th scope="row">{es(a, b)}<span>{c}</span></th><td>{links(k)}</td></tr>' for k, (a, b, c) in PARTS.items())
    rows += f'<tr><th scope="row">{es("Impact, area by area", "El impacto, área por área")}<span>Ten areas, from freedom of belief to peace.</span></th><td>{links("impact")}</td></tr>'
    return f'<div class="bp-group"><div><h3>{es("The same part of every profile", "La misma parte de cada perfil")}</h3><table class="bp-same"><tbody>{rows}</tbody></table></div></div>'

def family_bar(data, here, current):
    """The same tabs on every page inside Belief & Power, as links, with the other traditions of this family under them."""
    tabs = "".join(f'<a href="belief.html#{f["id"]}"{" aria-current=true" if f["id"] == current else ""}>{es(f["tab"], f["tab_es"])}</a>' for f in data["families"])
    group = next((g for f in data["families"] if f["id"] == current for g in f["groups"] if any(t.get("profile") and here == f'belief/{t["profile"]}.html' for t in g["traditions"])), None)
    names = "".join(f'<li>' + (f'<a href="belief/{t["profile"]}.html"{" aria-current=page" if here == f"belief/{t["profile"]}.html" else ""}>{es(t["name"], t["es"])}</a>' if t.get("profile") else f'{es(t["name"], t["es"])} <span>{es("not written yet", "aún por escribir")}</span>') + "</li>" for t in group["traditions"]) if group else ""
    return f'<nav class="bp-bar" aria-label="Families of belief"><div class="bp-tabs">{tabs}</div>{f"<ul>{names}</ul>" if names else ""}</nav>'

def main_page(data, records, profiles, header, seo, version):
    hero = data["hero"]
    tabs = "".join(f'<a id="tab-{f["id"]}" href="belief.html#{f["id"]}">{es(f["tab"], f["tab_es"])}</a>' for f in data["families"])
    panels = "".join(family(f, data, records, profiles) for f in data["families"])
    archive = "".join(f'<div><h3>{es(g["name"], g["es"])}</h3><p>{es(g["text"], g["text_es"])}</p><ul>' + "".join(f'<li><a href="events/{i}.html">{e_(records[i]["title"])}</a>{review(records[i])}<span>{e_(line)}</span></li>' for i, line in g["records"]) + "</ul></div>" for g in data["archive"])
    world, harassed = data["world"], data["world"]["harassed"]
    share = lambda n: f"{n:g}%"
    band = "".join(f'<li style="--n:{n}"{"" if n > 10 else " class=is-thin"}><b>{share(n)}</b><span>{es(a, b)}</span></li>' for a, b, n in world["rows"])
    thin = "".join(f"<li><b>{share(n)}</b> {es(a, b)}</li>" for a, b, n in world["rows"] if n <= 10)
    bars = "".join(f'<li><span>{es(a, b)}</span><i style="--n:{n / harassed["of"]:.4f}"></i><b>{n}</b></li>' for a, b, n in harassed["rows"])
    nxt = "".join(f"<li><h3>{es(a, b)}</h3><p>{e_(c)}</p></li>" for a, b, c in data["next"])
    look = "".join(f'<li><h3><a href="{e_(u)}" target="_blank" rel="noopener">{e_(a)}</a></h3><p class="now-place">{e_(who)}</p><p>{e_(text)}</p></li>' for a, who, text, u in data["look"])
    areas = "".join(f'<li id="area-{a["id"]}" class="is-{a["state"]}"><h3>{es(a["name"], a["es"])}</h3><p class="bp-area-state">{es(*STATES[a["state"]])}</p><p>{e_(a["text"])}</p>' + (f'<ul>' + "".join(f'<li><a href="{u}">{e_(n)}</a></li>' for n, u in a["links"]) + "</ul>" if a["links"] else "") + "</li>" for a in data["areas"])
    body = f"""<a class="skip" href="#main">Skip to content</a>{header}
<main class="now-page bp-page" id="main">
<section class="bp-hero" aria-labelledby="bp-title">{image(hero, "assets/img/belief-hero.webp", ' srcset="assets/img/belief-hero-small.webp 800w, assets/img/belief-hero.webp 1920w" sizes="100vw" fetchpriority="high"')}
<div class="bp-intro"><h1 id="bp-title" data-es="Creencia y poder">Belief &amp; Power</h1><p class="bp-line" data-es="Fe · Civilización · Conflicto · Humanidad">Faith · Civilization · Conflict · Humanity</p>
<p class="now-lede" data-es="Las creencias de la humanidad, las instituciones que crearon y las consecuencias que dejaron.">Humanity’s beliefs, the institutions they created, and the consequences they left behind.</p>
<a class="bp-door" href="sanctuary.html"><img src="assets/sanctuary/place-chamber.webp" alt="" width="132" height="88"><span><b data-es="Visitar el Santuario">Visit the Sanctuary</b><span data-es="Un lugar tranquilo para encender una vela, recordar y reflexionar.">A quiet place to light a candle, remember and reflect.</span></span></a></div>
<p class="bp-caption">{e_(hero["caption"])} {es("Source:", "Fuente:")} {outside(data["hero_source"])}. {es("Photo:", "Foto:")} {by(hero)}</p></section>
<section class="bp-rule" aria-label="Our rule"><p data-es="La evidencia por encima de la lealtad. Cada tradición, religiosa o no, se estudia con las mismas nueve preguntas. Contamos sus peores capítulos y a quienes, dentro de ella, se opusieron.">Evidence above allegiance. Every tradition, religious or not, is studied in the same nine parts. We tell its worst chapters, and we tell who inside it stood against them.</p></section>
<section class="bp-families" id="collections" aria-labelledby="families-h"><header><h2 id="families-h" data-es="Elija una tradición">Choose a tradition</h2><p data-es="Todas reciben las mismas partes y las mismas reglas. Dentro de cada familia van por orden alfabético.">Each one gets the same parts and the same rules. Inside a family they stand in alphabetical order.</p><p class="link-row"><a href="belief/timeline.html">{es("See them all on one timeline", "Véalas todas en una línea del tiempo")}</a></p></header>
<nav class="bp-tabs" aria-label="Families of belief">{tabs}</nav>{panels}</section>
<section class="bp-archive" id="archive" aria-labelledby="archive-h"><header><h2 id="archive-h" data-es="Ya en el archivo">Already in the archive</h2><p data-es="Registros en los que la creencia tuvo un papel.">Records where belief played a part.</p></header><div>{archive}</div></section>
<section class="bp-world" id="world" aria-labelledby="world-h"><header><h2 id="world-h" data-es="En qué creía el mundo en {world["year"]}">What the world believed in {world["year"]}</h2><p data-es="Porcentaje de la población mundial.">Share of the world’s people.</p></header><ol class="bp-band">{band}</ol><ul class="bp-small" aria-hidden="true">{thin}</ul>
<p class="now-from">{es("These are estimates of how people identify, not of how they live or what they do. “No religion” includes atheists, agnostics and people who say “nothing in particular.”", "Son estimaciones de cómo se identifica la gente, no de cómo vive.")} {es("Source:", "Fuente:")} {outside(world["source"])}</p>
<div class="bp-harassed"><div><h3 data-es="Dónde sufrió acoso cada grupo">Where each group was harassed</h3><p>Countries and territories, of the {harassed["of"]} studied, where a government or other people harassed members of the group in {harassed["year"]}. One reported case is enough to count a country, so this shows how widespread harassment was. It does not show how severe it was, or who suffered most.</p><p class="now-from">{es("Source:", "Fuente:")} {outside(harassed["source"])}</p></div><ol>{bars}</ol></div></section>
<section class="bp-areas" id="areas" aria-labelledby="areas-h"><header><h2 id="areas-h" data-es="Trece áreas de investigación">Thirteen areas of research</h2><p data-es="Lo previsto aún no está escrito, y lo decimos.">Where an area is only planned, we say so.</p></header><ol>{areas}</ol></section>
<section class="bp-next" aria-labelledby="next-h"><header><h2 id="next-h" data-es="Lo que sigue">What comes next</h2><p data-es="En este orden.">In this order.</p></header><ol>{nxt}</ol></section>
<section class="bp-look" aria-labelledby="look-h"><h2 id="look-h" data-es="Dónde investigamos">Where we look</h2><ul>{look}</ul></section>
<section class="now-how" aria-labelledby="how-h"><h2 id="how-h" data-es="Cómo se mantiene esta página">How this page is kept</h2>
<div><p>We do not decide whether a god exists, and we give no religion a score. We judge what named people and institutions did, in a place and a time, and we say whether belief was the motive, the excuse or only part of the setting.</p><p>That people believed in something is not evidence that it was true. A supernatural claim that can be tested belongs with our <a href="index.html?category=claims">Claims</a>.</p></div>
<div><p>A profile stays under review until every sentence has been checked against its source.</p><p class="link-row"><a href="report.html">Report a mistake</a> <a href="corrections.html">See our corrections</a> <a href="methodology.html">How we check records</a></p></div></section>
</main>"""
    return shell(TITLE, DESC, header, seo, version, body, ["research-tools", "theia", "belief", "shared-navigation"])

def place(moments, first, last):
    """Where each dot sits on the line of time: its left edge as a share of the line, true to scale, and how far from the line it is stacked
    so that no two dots touch. Worked out twice, for a wide and a narrow screen, because the same years are closer together on a phone."""
    for key, room in (("w", 34), ("n", 11)):
        rows = []
        for m in moments:
            at = (m["year"] - first) / (last - first)
            level = next((i for i, end in enumerate(rows) if at - end >= 1 / room), len(rows))
            rows[level:level + 1] = [at]
            m["at"], m[key] = at, level
        yield len(rows)

def timeline(p):
    """The line of time under a profile's name. Dark chapters hang below it and everything else stands above. Every dot is a plain link."""
    here = f"belief/{p['id']}.html"
    dark = [{**c, "text": c["text"][0], "dark": True, "href": f"{here}#{slug(c['title'])}"} for part in p["parts"] for c in part.get("chapters", [])]
    good = [{**m, "href": f"{here}#{m['part']}"} for m in p["chronology"]]
    every = sorted(good + dark, key=lambda m: m["year"])
    first, last = every[0]["year"], date.today().year
    (gw, gn), (dw, dn) = (tuple(place(sorted(side, key=lambda m: m["year"]), first, last)) for side in (good, dark))
    label = lambda m: ROLES[m["role"]][:2] if m.get("dark") else KINDS[m["kind"]]
    proof = lambda m: EVIDENCE[m.get("evidence", "testimony")]
    dots = "".join(f'<a class="{"is-dark is-" + m["role"] if m.get("dark") else "is-" + m["kind"]}" style="--at:{m["at"]:.4f};--w:{m["w"]};--n:{m["n"]}" href="{m["href"]}" data-moment="{i}" aria-label="{e_(m["when"])}: {e_(m["title"])}"></a>' for i, m in enumerate(every))
    step = next(s for s in (100, 250, 500, 1000) if (last - first) / s <= 6)
    marks = "".join(f'<span style="--at:{(y - first) / (last - first):.4f}">{f"{-y} BCE" if y < 0 else y}</span>' for y in range(-(-first // step) * step, last - step // 3, step) if y)
    rows = "".join(f'<li class="{"is-dark is-" + m["role"] if m.get("dark") else "is-" + m["kind"]}"><p class="bp-when">{e_(m["when"])}</p><h3><a href="{m["href"]}">{e_(m["title"])}</a></h3><p>{cited(p, m["text"])}</p><p class="bp-tags"><span>{es(*label(m))}</span><span title="{e_(proof(m)[2])}">{es(*proof(m)[:2])}</span></p></li>' for m in every)
    key = "".join(f'<li class="is-dark is-{k}">{es(a, b)}</li>' for k, (a, b, _) in ROLES.items() if any(m.get("role") == k for m in dark))
    return f"""<section class="bp-time" id="timeline" aria-labelledby="time-h"><header><h2 id="time-h" data-es="La línea del tiempo">The line of time</h2><p data-es="A escala. Encima de la línea: comienzos, textos, expansión y personas que ayudaron. Debajo: capítulos oscuros.">Drawn to scale. Above the line: beginnings, texts, spread and people who helped. Below it: dark chapters.</p></header>
<div class="bp-line-box" style="--gw:{gw};--gn:{gn};--dw:{dw};--dn:{dn}">{dots}<i></i>{marks}</div><ul class="bp-line-key">{key}</ul><div class="bp-moment" aria-live="polite" hidden></div>
<p class="bp-note" data-es="Es una selección de este perfil, no todo lo que ocurrió. El número de puntos no permite comparar religiones.">This is a selection from this profile, not everything that happened. Do not compare religions by counting dots.</p><p class="bp-note"><a style="display:inline-flex;align-items:center;min-height:44px;padding:0 16px;border:1px solid #a3b9f080;border-radius:6px;text-decoration:none" href="belief/timeline.html#of={p['id']}">{es("See it beside the other traditions", "Véala junto a las otras tradiciones")}</a></p>
<details><summary data-es="Leerla como lista">Read it as a list</summary><ol class="bp-moments">{rows}</ol></details></section>"""

def impact(p):
    """The ten areas, one finding for each documented case. There is no total and no score, on purpose."""
    here, out = f"belief/{p['id']}.html", ""
    for k, names in AREAS.items():
        cases = ""
        for x in (x for x in p["impact"] if x["area"] == k):
            why = x.get("drivers")
            cases += (f'<li><b class="bp-effect is-{x["effect"]}">{es(*EFFECTS[x["effect"]])}</b><div>' + (f'<p class="bp-scope">{e_(x["scope"])}</p>' if x["scope"] else "") + f'<p>{cited(p, x["what"])}</p>'
                      + (f'<p class="bp-scope">{es("Behind it:", "Detrás:")} ' + ", ".join(es(*DRIVERS[d]) for d in why) + "</p>" if why else "")
                      + (f'<p class="bp-scope"><a href="{here}#{slug(x["chapter"])}">{es("Read the chapter", "Leer el capítulo")}</a></p>' if x.get("chapter") else "") + "</div></li>")
        out += f"<div><h4>{es(*names)}</h4><ul>{cases}</ul></div>"
    return f'<div class="bp-impact" id="impact"><h3 data-es="El impacto, área por área">Impact, area by area</h3><p class="bp-key" data-es="Cada línea juzga un caso, en un lugar y un tiempo. No se suman, y no hay nota para la religión. “Detrás” es nuestra lectura de lo que lo impulsó.">Each line judges one case, in one place and time. They do not add up to a score for the religion. “Behind it” is our own reading of what drove it.</p>{out}</div>'

def said_no(people, here, chapter):
    """Links from a dark chapter to the people in the gallery who stood against it."""
    found = [f'<a href="{GALLERY}#{x["id"]}">{e_(x["name"])}</a>' for x in people if x["link"] == f'{here}#{slug(chapter["title"])}']
    return f'<p class="bp-met">{es("What it cost them:", "Lo que les costó:")} {" ".join(found)}</p>' if found else ""

def chapter(p, c, here, records, refusers):
    """One dark chapter: what happened, what part belief played, who stood against it, and the records about it."""
    label, label_es, _ = ROLES[c["role"]]
    if "panels" in p: label, label_es = label.replace("Religion", "Belief"), label_es.replace("La religión", "La creencia")  # a fear of witches is a belief, not a religion
    m = c.get("figure")
    return (f'<article class="bp-chapter" id="{slug(c["title"])}"><p class="bp-when">{e_(c["when"])}</p><h3>{e_(c["title"])}</h3>' + "".join(f"<p>{cited(p, t)}</p>" for t in c["text"])
            + (f'<figure class="bp-figure">{image(m)}<figcaption>{e_(m["caption"])} {by(m)}</figcaption></figure>' if m else "")
            + f'<div class="bp-sides"><div class="bp-role is-{c["role"]}"><h4>{es(label, label_es)}</h4><p>{e_(c["why"])}</p></div>'
            + (f'<div class="bp-against"><h4>{es("Who stood against it", "Quién se opuso")}</h4><p>{cited(p, c["against"])}</p>{said_no(refusers, here, c)}</div>' if c.get("against") else "") + "</div>"
            + (f'<p class="bp-records">{es("In the archive:", "En el archivo:")} ' + " ".join(f'<a href="events/{i}.html">{e_(records[i]["title"])}</a>{review(records[i])}' for i in c["records"]) + "</p>" if c.get("records") else "")
            + (f'<p class="bp-records">{es("Their stories:", "Sus historias:")} ' + " ".join(f'<a href="people/{i}.html">{e_(PEOPLE[i])}</a>' for i in c["people"]) + "</p>" if c.get("people") else "") + "</article>")

def source_list(p):
    """Every source of one page, by kind: primary sources first."""
    source = lambda s: (f'<li id="{s["id"]}" value="{s["id"][1:]}"><a href="{e_(s["url"])}" target="_blank" rel="noopener">{e_(s["title"])}</a><span>{e_(s["publisher"])}</span></li>')
    return "".join(f'<h3>{es(a, b)}</h3><ol>' + "".join(source(s) for s in p["sources"] if s["tier"] == n) + "</ol>" for n, a, b in (
        (1, "Primary sources", "Fuentes primarias"), (2, "Scholarship and investigations", "Estudios e investigaciones"), (3, "Reference works and press", "Obras de referencia y prensa")) if any(s["tier"] == n for s in p["sources"]))

def long_name(p):
    """A name of one long word in wide letters, such as Haudenosaunee, is set a little smaller so that it stays inside its column.
    The width is a rough count: narrow letters as a half, m and w as one and a half."""
    width = max(sum(0.5 if c in "fijlrt" else 1.5 if c in "mw" else 1 for c in word.lower()) for word in p["name"].split())
    return ' style="font-size:clamp(56px,8.5vw,140px)"' if width > 12.4 else ""


def profile_page(p, data, records, refusers, header, seo, version):
    from build_network import back
    out = []
    here = f"belief/{p['id']}.html"
    subject = next(f for f in data["families"] if any(t.get("profile") == p["id"] for g in f["groups"] for t in g["traditions"]))
    for part in p["parts"]:
        k = part["id"]; name, spanish, _ = PARTS[k]
        inner = "".join((lead(p, t) if k in ("contributions", "evidence") else f"<p>{cited(p, t)}</p>") for t in part.get("blocks", []))
        if part.get("figure"):
            m = part["figure"]
            inner = f'<figure class="bp-figure">{image(m)}<figcaption>{e_(m["caption"])} {by(m)}</figcaption></figure>' + inner
        inner += "".join(chapter(p, c, here, records, refusers) for c in part.get("chapters", []))
        for q, a in part.get("questions", []): inner += f"<div class=\"bp-question\"><h3>{e_(q)}</h3><p>{cited(p, a)}</p>" + (f'<p class="bp-records"><a href="{home[0]}">{es(*home[1:])}</a></p>' if (home := back(f"belief:{p['id']}/{q}")) else "") + "</div>"
        if k == "dark": inner = f'<p class="bp-key">{es("After each chapter we give our own reading of what part religion played, and name people of the same faith who objected, where we have found them.", "Tras cada capítulo damos nuestra lectura del papel de la religión y nombramos a creyentes que se opusieron, si los hemos hallado.")}</p>' + inner
        if k == "evidence": inner += impact(p)
        out.append(f'<section id="{k}" aria-labelledby="{k}-h"><h2 id="{k}-h">{es(name, spanish)}</h2>{inner}</section>')
    index = "".join(f'<li><a href="{here}#{k}">{es(a, b)}</a></li>' for k, (a, b, _) in PARTS.items())
    sources = source_list(p)
    facts = "".join(f"<div><dt>{es(a, b)}</dt><dd>{cited(p, c)}</dd></div>" for a, b, c in p["facts"])
    m = p["photo"]
    body = f"""<a class="skip" href="{here}#main">Skip to content</a>{header}
<main class="now-page bp-profile" id="main">{family_bar(data, here, subject["id"])}<header>{image(m, None, ' fetchpriority="high"')}<div><a class="bp-back" href="belief.html#{subject["id"]}">{es("Belief &amp; Power", "Creencia y poder")}: {es(subject["name"], subject["es"])}</a><h1{long_name(p)}>{es(p["name"], p["es"])}</h1><p class="now-lede">{e_(p["lede"])}</p><p class="bp-state">{"" if p["status"] == "published" else f'<b>{es("Under review.", "En revisión.")}</b> {es("We are still checking every sentence.", "Aún comprobamos cada frase.")} '}{es("Sources opened", "Fuentes abiertas")} {day(p["checked"])}.</p>{practiced(p["id"])}</div><p class="bp-caption">{e_(m["caption"])} {by(m)}</p></header>
<dl class="bp-facts">{facts}</dl>
{timeline(p)}
<div class="bp-body"><nav class="bp-index" aria-label="The nine parts"><details open><summary>{es("The nine parts", "Las nueve partes")}</summary><ol>{index}</ol></details></nav>
<div class="bp-text">{"".join(out)}<section class="bp-sources" id="sources" aria-labelledby="sources-h"><h2 id="sources-h" data-es="Compruébelo usted">Check for yourself</h2>{sources}<p class="link-row"><a href="report.html">Report a mistake</a></p></section></div></div></main>"""
    return shell(p["name"] + ", in nine parts", p["lede"], header, seo, version, body, ["research-tools", "belief", "shared-navigation"], "../")

GALLERY = "belief/those-who-said-no.html"
def collection_page(c, data, records, header, seo, version):
    """A thematic collection. It opens on pictures of the things the page keeps apart, then follows its own parts, each made of
    chapters (what was done to people), pairs (an old religion beside the new one), entries (a practice) or tests (a claim)."""
    here, out = f"belief/{c['id']}.html", []
    figure = lambda m: f'<figure class="bp-figure">{image(m)}<figcaption>{e_(m["caption"])} {by(m)}</figcaption></figure>' if m else ""
    proof = lambda x: f'<span class="bp-proof" title="{e_(EVIDENCE[x["proof"]][2])}">{es(*EVIDENCE[x["proof"]][:2])}</span>'
    for part in c["parts"]:
        inner = "".join(f"<p>{cited(c, t)}</p>" for t in part["text"])
        for x in part.get("pairs", []):
            inner += (f'<article class="bp-pair" id="{x["id"]}"><h3>{es(x["name"], x["es"])}</h3><div class="is-then"><h4>{es("Then", "Antes")}</h4><p>{cited(c, x["then"])}</p><p class="bp-told"><b>{es("Who told us:", "Quién lo contó:")}</b> {cited(c, x["told"])}</p></div>'
                      f'<div class="is-now"><h4>{es("Now", "Ahora")}</h4><p>{cited(c, x["now"])}</p></div><div class="bp-link"><h4>{es("What connects them", "Qué los une")} {proof(x)}</h4><p>{cited(c, x["link"])}</p></div></article>')
        for x in part.get("entries", []):
            inner += (f'<article class="bp-entry{" has-figure" if x.get("figure") else ""}" id="{x["id"]}">{figure(x.get("figure"))}<div><p class="bp-when">{e_(x["when"])}</p><h3>{es(x["name"], x["es"])}</h3><p>{cited(c, x["text"])}</p><div class="bp-link"><h4>{es("What the evidence shows", "Qué muestra la evidencia")} {proof(x)}</h4><p>{cited(c, x["shows"])}</p></div>'
                      + (f'<p class="bp-records"><a href="{e_(x["more"][1])}">{e_(x["more"][0])}</a></p>' if x.get("more") else "") + "</div></article>")
        for x in part.get("tests", []):
            score = "".join(f'<li><span>{e_(label)}</span><i style="--n:{n / 100}"></i><b>{n}%</b></li>' for label, n in zip(x["labels"], x["score"])) if x.get("score") else ""
            inner += (f'<article class="bp-test"><h3>{es(x["name"], x["es"])}</h3><p>{cited(c, x["how"])}</p>' + (f'<ol class="bp-score">{score}</ol>' if score else "")
                      + f'<p class="bp-verdict">{cited(c, x["end"])}</p><p class="bp-records"><a href="events/{x["record"]}.html">{es("Read the claim record", "Leer el registro")}</a>{review(records[x["record"]])}</p></article>')
        inner += "".join(chapter(c, x, here, records, []) for x in part.get("chapters", []))
        out.append(f'<section id="{part["id"]}" aria-labelledby="{part["id"]}-h"><h2 id="{part["id"]}-h">{es(part["name"], part["es"])}</h2>{inner}</section>')
    index = "".join(f'<li><a href="{here}#{part["id"]}">{es(part["name"], part["es"])}</a></li>' for part in c["parts"])
    panels = "".join(f'<figure>{image(m, None, " fetchpriority=\"high\"")}<figcaption><b>{es(m["label"], m["es"])}</b><span>{e_(m["caption"])} {by(m)}</span></figcaption></figure>' for m in c["panels"])
    facts = "".join(f"<div><dt>{es(a, b)}</dt><dd>{cited(c, t)}</dd></div>" for a, b, t in c["facts"])
    body = f"""<a class="skip" href="{here}#main">Skip to content</a>{header}
<main class="now-page bp-profile bp-collection" id="main">{family_bar(data, here, c["family"])}<header><div class="bp-opening"><a class="bp-back" href="belief.html#area-{c["area"]}">{es("Belief &amp; Power", "Creencia y poder")}</a><h1>{es(c["title"], c["es"])}</h1><p class="now-lede">{e_(c["lede"])}</p><p class="bp-state">{"" if c["status"] == "published" else f'<b>{es("Under review.", "En revisión.")}</b> '}{es("Sources opened", "Fuentes abiertas")} {day(c["checked"])}.</p>{practiced(c["id"])}{filmed(c["id"])}</div><div class="bp-panels">{panels}</div></header>
<dl class="bp-facts">{facts}</dl>
<div class="bp-body"><nav class="bp-index" aria-label="On this page"><details open><summary>{es("On this page", "En esta página")}</summary><ol>{index}</ol></details></nav>
<div class="bp-text">{"".join(out)}<section class="bp-sources" id="sources" aria-labelledby="sources-h"><h2 id="sources-h" data-es="Compruébelo usted">Check for yourself</h2>{source_list(c)}<p class="link-row"><a href="report.html">Report a mistake</a></p></section></div></div></main>"""
    return shell(c["title"], c["lede"], header, seo, version, body, ["research-tools", "belief", "shared-navigation"], "../")

def gallery(g, data, profiles, header, seo, version):
    """Believers who stood against their own institutions, in order of time. A person without a free portrait gets their words instead."""
    wall, people = [], []
    for n, p in enumerate(g["people"]):
        m, here = p.get("photo"), f'{GALLERY}#{p["id"]}'
        tradition = profiles[p["link"].split("/")[1].split(".")[0]]
        wall.append(f'<li><a href="{here}"{"" if m else " class=is-words"}>{image({**m, "alt": ""}, small(m["src"]), "") if m else ""}<span><b>{e_(p["name"])}</b> {p["year"]}</span></a></li>')
        rows = [("What they faced", "A qué se enfrentó", "faced"), ("What they did", "Qué hizo", "did"), ("What it cost", "Qué le costó", "cost"), ("What changed", "Qué cambió", "changed"), ("Where they fell short", "En qué falló", "wrong")]
        people.append(f'<article class="bp-person{"" if m else " is-words"}" id="{p["id"]}" aria-labelledby="{p["id"]}-h">'
            + (f'<figure>{image(m)}<figcaption>{e_(m.get("caption", ""))} {by(m)}</figcaption></figure>' if m else "")
            + f'<div><p class="bp-when">{p["year"]}</p><h2 id="{p["id"]}-h">{e_(p["name"])}</h2><p class="bp-kind">{e_(p["who"])}. {e_(p["years"])}.</p>'
            + f'<blockquote><p>“{e_(p["quote"])}”</p><footer>{e_(p["quote_note"])}</footer></blockquote><dl>'
            + "".join(f'<div class="is-{k}"><dt>{es(a, b)}</dt><dd>{e_(p[k])}</dd></div>' for a, b, k in rows if p.get(k))
            + f'</dl><p class="bp-person-more"><a href="{e_(p["link"])}">{es("Read the chapter in", "Lea el capítulo en")} {e_(tradition["name"])}</a></p><p class="now-from">{es("Sources:", "Fuentes:")} {" ".join(map(outside, p["sources"]))}</p>'
            + (f'<p class="now-from">{es("We have not found a portrait we are free to use.", "No hemos hallado un retrato de uso libre.")}</p>' if not m else "") + "</div></article>")
    body = f"""<a class="skip" href="{GALLERY}#main">Skip to content</a>{header}
<main class="now-page bp-gallery" id="main">{family_bar(data, GALLERY, "compare")}<header><div><a class="bp-back" href="belief.html#area-reform">{es("Belief &amp; Power", "Creencia y poder")}: {es("Religious reform", "Reforma religiosa")}</a><h1>{es(g["title"], g["es"])}</h1><p class="now-lede">{e_(g["lede"])}</p><p class="bp-state"><b>{es("Under review.", "En revisión.")}</b> {es("We are still checking every sentence.", "Aún comprobamos cada frase.")} {es("Sources opened", "Fuentes abiertas")} {day(g["checked"])}.</p></div><ol class="bp-wall">{"".join(wall)}</ol></header>
{"".join(people)}
<section class="now-how" aria-labelledby="how-h"><h2 id="how-h" data-es="Cómo elegimos">How we chose</h2><div><p>They stand in order of time, not of religion, and this is a selection. It does not show that one tradition has more or fewer such people than another. More will be added as we write more profiles.</p></div><div><p>Courage in one thing is not innocence in everything. Where a source shows that someone also did harm, we say so.</p><p class="link-row"><a href="report.html">Report a mistake</a> <a href="belief.html">All of Belief &amp; Power</a></p></div></section></main>"""
    return shell(g["title"], g["lede"], header, seo, version, body, ["research-tools", "belief", "shared-navigation"], "../")

def search_index():
    """What the site's search needs to find a profile, or one dark chapter of it. scripts/build_theia_index.py stores this.

    A chapter marked own_record is about an event the archive already has a full record of. A search for that event finds the
    record, and does not put a religion's name beside it."""
    out, data = [], curly(read("belief.json"))
    for p in data["profiles"]:
        here = f"belief/{p['id']}.html"
        out.append({"name": p["name"], "url": here, "find": f'{p["es"]} {p.get("find", "")}', "note": "A full profile in nine parts"})
        out += [{"name": c["title"], "url": f"{here}#{slug(c['title'])}", "find": p["name"], "note": f'{p["name"]}, {c["when"][0].lower() + c["when"][1:]}'} for part in p["parts"] for c in part.get("chapters", []) if not c.get("own_record")]
    for c in data["collections"]:
        here = f"belief/{c['id']}.html"
        out.append({"name": c["title"], "url": here, "find": f'{c["name"]} {c["es"]} {c["find"]}', "note": "A collection in Belief & Power"})
        for part in c["parts"]:
            out += [{"name": x["title"], "url": f"{here}#{slug(x['title'])}", "find": c["name"], "note": f'{c["name"]}, {x["when"][0].lower() + x["when"][1:]}'} for x in part.get("chapters", []) if not x.get("records")]
            out += [{"name": x["name"], "url": f"{here}#{x['id']}", "find": f'{x["es"]} {c["name"]}', "note": c["title"]} for x in part.get("pairs", []) + part.get("entries", [])]
    for f in data["families"]:
        names = [t["name"] for g in f["groups"] for t in g["traditions"]]
        out.append({"name": f["name"], "url": f"belief.html#{f['id']}", "find": " ".join([f["es"], *([] if f["id"] in ("compare", "witchcraft-family") else names)]), "note": "A family of traditions in Belief & Power"})
    out.append({"name": "The timeline of belief", "url": "belief/timeline.html", "find": "línea del tiempo creencias religions history chronology compare lanes", "note": "Many traditions on one line of time"})
    g = data["refusers"]
    out.append({"name": g["title"], "url": GALLERY, "find": f'{g["es"]} reform dissent conscience', "note": "Believers who stood against their own institutions"})
    out += [{"name": p["name"], "url": f'{GALLERY}#{p["id"]}', "find": p["who"], "note": f'{p["who"]}, {p["year"]}'} for p in g["people"]]
    return out

def write(header, seo, version):
    """seo(title, desc, path) writes the preview tags. Returns the paths written, for the sitemap."""
    data, records, profiles = load()
    (ROOT / "belief.html").write_text(main_page(data, records, profiles, header, seo(TITLE, DESC, "belief.html"), version), encoding="utf-8")
    out = ROOT / "belief"; out.mkdir(exist_ok=True)
    for old in out.glob("*.html"):
        if old.stem not in [*profiles, *(c["id"] for c in data["collections"])] and old.name not in (Path(GALLERY).name, "timeline.html"): old.unlink()
    for i, p in profiles.items():
        path = f"belief/{i}.html"
        (ROOT / path).write_text(profile_page(p, data, records, data["refusers"]["people"], header, seo(p["name"], p["lede"], path), version), encoding="utf-8")
    g = data["refusers"]
    (ROOT / GALLERY).write_text(gallery(g, data, profiles, header, seo(g["title"], g["lede"], GALLERY), version), encoding="utf-8")
    for c in data["collections"]:
        path = f"belief/{c['id']}.html"
        (ROOT / path).write_text(collection_page(c, data, records, header, seo(c["title"], c["lede"], path), version), encoding="utf-8")
    import build_belief_timeline
    time_ = build_belief_timeline.write(data, records, profiles, header, seo, version)
    return ["belief.html", time_] + [f"belief/{i}.html" for i in profiles] + [GALLERY] + [f"belief/{c['id']}.html" for c in data["collections"]]
