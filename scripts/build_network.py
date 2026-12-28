"""Write the Historical Knowledge Network: web/<id>.html, one page for each subject in data/network/<id>.json.

A subject page keeps no second copy of what another part of the site already says. Its file names the other records, such as moments:galileo-first-night or
claim:galileo/trial/0, and this script reads their titles, words, evidence labels, pictures and sources from the files those parts are built from.
docs/knowledge-network.md explains the names and how to add a subject.

The build stops when a name leads nowhere, when an address or an anchor is missing, when a text lacks a language or a source, and when a fact that
several parts of the site tell no longer stands in one of them in the words that were checked.
scripts/build_pages.py runs this. Check the data alone with: python3 scripts/build_network.py --check
"""
import json, re, sys
from functools import lru_cache
from pathlib import Path
from build_museum import KIND, ROOT, SORTS, e_, es, foot, minutes, seconds, small, stamp, state, two

DATA = ROOT / "data/network"
FILM = {"en": "Virtual Museum", "es": "Museo Virtual"}
PLACES = {  # what each kind of record is called on a subject page, and what a visitor does there
    "film": (FILM, {"en": "Watch the film", "es": "Mira la película"}),
    "scene": ({"en": "Scene of the film", "es": "Escena de la película"}, {"en": "Watch this scene", "es": "Mira esta escena"}),
    "claim": (FILM, {"en": "See it in the film", "es": "Míralo en la película"}),
    "object": ({"en": "Museum object", "es": "Objeto del museo"}, {"en": "Look at it closely", "es": "Míralo de cerca"}),
    "moments": ({"en": "The Living Sky", "es": "El Cielo Vivo"}, {"en": "Stand under that night", "es": "Ponte bajo aquella noche"}),
    "benches": ({"en": "Age of Discovery", "es": "La era de los descubrimientos"}, {"en": "Use the instrument", "es": "Usa el instrumento"}),
    "stops": ({"en": "Beyond Earth", "es": "Más allá de la Tierra"}, {"en": "Fly there and measure", "es": "Vuela allí y mide"}),
    "records": ({"en": "Sky Through Time", "es": "El cielo a través del tiempo"}, {"en": "Test an old record", "es": "Pon a prueba un registro antiguo"}),
    "power": ({"en": "The Sky and Power", "es": "El cielo y el poder"}, {"en": "Weigh the case", "es": "Sopesa el caso"}),
    "codex": ({"en": "Celestial Codex", "es": "Códice Celeste"}, {"en": "Read the record", "es": "Lee el registro"}),
    "belief": ({"en": "Belief & Power", "es": "Creencia y poder"}, {"en": "Read the answer", "es": "Lee la respuesta"}),
    "history": ({"en": "Country histories", "es": "Historias de países"}, {"en": "Read it in the country’s history", "es": "Léelo en la historia del país"}),
    "event": ({"en": "Evidence Vault", "es": "Bóveda de evidencias"}, {"en": "Open the record", "es": "Abre el registro"}),
    "voice": ({"en": "The Sacred Sky", "es": "El cielo sagrado"}, {"en": "Stand under that sky", "es": "Ponte bajo ese cielo"}),
    "subject": ({"en": "Person", "es": "Persona"}, {"en": "Open the page", "es": "Abre la página"}),
    "doc": ({"en": "Document", "es": "Documento"}, {"en": "Read it below", "es": "Léelo más abajo"}),
}
SKY = {"moments": "observatory.html#moment={}", "benches": "age-of-discovery.html#{}", "stops": "beyond-earth.html#{}", "records": "sky-through-time.html#{}", "power": "sky-and-power.html#{}"}

@lru_cache(None)
def read(path): return json.loads((ROOT / path).read_text(encoding="utf-8"))

@lru_cache(None)
def film(id_): return read(f"data/museum/{id_}.json") | {"timing": read(f"assets/museum/{id_}/timing.json")}

def subject_(id_): return read(f"data/network/{id_}.json")

def words(x, lang):
    """Every text of a record in one language, to look for the words that a shared fact relies on."""
    if isinstance(x, dict): return x[lang] if isinstance(x.get(lang), str) else " ".join(words(v, lang) for v in x.values())
    if isinstance(x, list): return " ".join(words(v, lang) for v in x)
    return ""

def by_id(rows, id_): return next(x for x in rows if x["id"] == id_)

def resolve(ref, subject=None):
    """The record a name stands for: its title, its address from the root of the site, and its words. Raises LookupError when there is none."""
    kind, _, rest = ref.partition(":"); a, _, b = rest.partition("/")
    try:
        if kind == "film": x = film(a); out = {"title": x["title"], "url": f"museum/{a}.html"}
        elif kind == "scene": x = by_id(film(a)["scenes"], b); out = {"title": x["title"], "url": f"museum/{a}.html#scene={b}"}
        elif kind == "object": x = by_id(film(a)["objects"], b); out = {"title": x["title"], "url": f"museum/{a}.html#object={b}"}
        elif kind == "claim":  # the address is the one the film's own save button uses (assets/js/museum/player.js), so a claim saved here and there is one saved claim
            s, n = b.split("/"); x = by_id(film(a)["scenes"], s)["claims"][int(n)]; out = {"title": x["text"], "url": f"museum/{a}.html#scene={s}&at={x['line']}&claim={n}"}
        elif kind in SKY: x = by_id(read(f"data/observatory/{kind}.json"), a); out = {"title": x["title"], "url": SKY[kind].format(a)}
        elif kind == "voice": x = by_id(by_id(read("data/observatory/sacred.json"), a)["voices"], b); out = {"title": x["title"], "url": f"sacred-sky.html#{a}/{b}"}
        elif kind == "codex": x = by_id(read("data/observatory/codex.json")["records"], a); out = {"title": x["name"], "url": f"codex/{a}.html"}
        elif kind == "belief":
            part, (q, answer) = next((p, y) for p in by_id(read("data/belief.json")["profiles"], a)["parts"] for y in p.get("questions", []) if y[0] == b)
            x = {"en": answer}; out = {"title": {"en": q}, "url": f"belief/{a}.html#{part['id']}"}
        elif kind == "history":
            from build_history import tp_year  # the page numbers its turning points in order of time
            n, t = next((n, t) for n, t in enumerate(sorted(read("data/history.json")["countries"][a]["turning_points"], key=tp_year)) if t["title"] == b)
            x = {"en": f"{t['year']} {t['text']}"}; out = {"title": {"en": t["title"]}, "url": f"history/{re.sub('[^a-z0-9]+', '-', a.lower())}.html#t{n}"}
        elif kind == "event":
            t = next(e for f in ("events", "good") for e in read(f"data/{f}.json") if e["id"] == a); x = {"en": " ".join(v for v in t["sections"].values() if isinstance(v, str))}; out = {"title": {"en": t["title"]}, "url": f"events/{a}.html"}
        elif kind == "subject": x = subject_(a); out = {"title": x["name"], "url": f"web/{a}.html"}
        elif kind == "doc": x = by_id(documents(subject), a); out = {"title": x["title"], "url": f"web/{subject['id']}.html#doc-{a}"}
        else: raise LookupError
    except (LookupError, StopIteration, ValueError, OSError, TypeError): raise LookupError(ref) from None
    return out | {"kind": kind, "is": x, "where": PLACES[kind][0], "do": PLACES[kind][1]}

def link(x, subject):
    """A link in a subject's file: a name alone, or {ref, es, say} where the other record has a title in English only."""
    x = {"ref": x} if isinstance(x, str) else x; r = resolve(x["ref"], subject)
    if x.get("es"): r["title"] = {"en": r["title"]["en"], "es": x["es"]}
    return r | {k: x[k] for k in ("say", "words") if k in x}

def source(s, subject):
    if s.startswith("subject:"): a, b = s[8:].split("/"); return subject_(a)["sources"][b]  # a source that another subject lists
    if not s.startswith("film:"): return subject["sources"][s]
    a, b = s[5:].split("/"); return film(a)["sources"][b]

def picture(ref):
    """picture:galileo/dialogue is a picture of a film, subject:kepler/portrait one of a subject's own."""
    kind, _, rest = ref.partition(":"); a, b = rest.split("/"); return (subject_ if kind == "subject" else film)(a)["pictures"][b]

def documents(s):
    """A subject's documents. {"from": "galileo/certificate"} is one that another subject holds: its words and sources are read from there, and saving it saves the same thing."""
    out = []
    for d in s["documents"]:
        if "from" not in d: out.append(d | {"home": s["id"]}); continue
        a, b = d["from"].split("/"); x = by_id(subject_(a)["documents"], b)
        out.append(x | {"home": a, "src": [k if ":" in k else f"subject:{a}/{k}" for k in x["src"]]})
    return out

def film_of(s): return [s["film"]] if "film" in s else []  # a subject need not have a film, a sky or claims

def links(s): return [x for r in s["life"] for x in r.get("see", [])] + [x for k in ("sky", "power", "after", "people") for x in s.get(k, [])] + [t for f in s["facts"] for t in f["told"]] + film_of(s) + [c for g in s.get("claims", {}).values() for c in g] + [d["open"] for d in documents(s) if "open" in d]

def check(s):
    who = f"data/network/{s['id']}.json"
    def stop(why): raise SystemExit(f"{who}: {why}")
    def both(x, path):
        if isinstance(x, dict):
            if "en" in x and path[-1:] != ["words"] and not (str(x["en"]).strip() and str(x.get("es", "")).strip()): stop(f"a text is missing in one language at {'/'.join(path)}")
            for k, v in x.items(): both(v, path + [k])
        elif isinstance(x, list):
            for i, v in enumerate(x): both(v, path + [str(i)])
    both(s, [])
    try: papers = documents(s)
    except (KeyError, StopIteration, OSError): stop("names a document that no other subject holds")
    for x in s["life"] + papers:
        if not x["src"]: stop(f"a statement has no source: {x['when']['en']}")
        for k in x["src"]:
            try: source(k, s)
            except (KeyError, ValueError, OSError): stop(f"names the source {k}, which is not there")
    for k, x in s["sources"].items():
        if x.get("kind") not in KIND or not x["url"].startswith("https://") or not (x.get("title") and x.get("publisher")): stop(f"the source {k} is not complete")
        if not any(k in y["src"] for y in s["life"] + papers): stop(f"the source {k} is not used")
    if len({d["id"] for d in papers}) != len(papers): stop("two documents have the same id")
    for p in [s["picture"]] + [d["picture"] for d in papers if "picture" in d]:
        try: picture(p)
        except (KeyError, ValueError, OSError): stop(f"names the picture {p}, which is not there")
    for k, p in s.get("pictures", {}).items():
        if not (p.get("credit") and p.get("license") and p.get("link")) or not all((ROOT / f[0]).exists() for f in p["files"]): stop(f"the picture {k} needs its files, a credit, a license and a link")
    for x in links(s):
        name = x if isinstance(x, str) else x["ref"]
        try: r = link(x, s)
        except LookupError: stop(f"names {name}, which is not on this site")
        if not (r["title"].get("en") and r["title"].get("es")): stop(f"{name} has a title in English only. Give the link its Spanish title")
        if r["kind"] == "doc": continue
        for lang, said in r.get("words", {}).items():
            if said.lower() not in words(r["is"], lang).lower(): stop(f"{name} no longer says “{said}”. Compare it with the other places that tell this, then change data/network")
        if r["kind"] == "subject": continue  # its page is written in the same run
        file, _, spot = r["url"].partition("#")
        if not (ROOT / file).exists(): stop(f"{name} leads to {file}, which does not exist")
        if r["kind"] in ("belief", "history") and f'id="{spot}"' not in (ROOT / file).read_text(encoding="utf-8"): stop(f"{name} leads to #{spot}, which is not on {file}")
    for f in s["facts"]:
        if len({t["ref"] for t in f["told"]}) < 2 or not all("words" in t for t in f["told"]): stop(f"a shared fact needs two places and their words: {f['what']['en']}")

def subjects():
    found = [read(f"data/network/{p.name}") for p in sorted(DATA.glob("*.json"))]
    return sorted(found, key=lambda s: (s["order"], s["id"]))

@lru_cache(None)
def answers():
    """Which subject each record belongs to, for the links back. A record of what came later belongs to its own subject, so it is left out."""
    out = {}
    for s in subjects():
        for x in [y for r in s["life"] for y in r.get("see", [])] + s.get("sky", []) + s["power"] + film_of(s): out.setdefault(x if isinstance(x, str) else x["ref"], s)
    return out

def back(ref, root=""):
    """The link from a record to the subject page it belongs to, as (address, English, Spanish), or None. The other builders call this."""
    s = answers().get(ref); return (f"{root}web/{s['id']}.html", f"Everything here about {s['short']['en']}", f"Todo lo que hay aquí sobre {s['short']['es']}") if s else None

def license(p): return es("Public domain", "Dominio público") if p["license"].lower() == "public domain" else e_(p["license"])

def save(href, title, line, what=("Save", "Guardar")):
    return f'<button type="button" class="kn-save" aria-pressed="false" data-href="{e_(href)}" data-title-en="{e_(title["en"])}" data-title-es="{e_(title["es"])}" data-line-en="{e_(line["en"])}" data-line-es="{e_(line["es"])}" hidden>{es(*what)}</button>'

def heading(s, key, title, say): h = s.get("headings", {}).get(key); return (key, (h["title"]["en"], h["title"]["es"]), (h["say"]["en"], h["say"]["es"])) if h else (key, title, say)

def page(ctx, s):
    root = "../"; here = f"web/{s['id']}.html"; used = []; v = ctx["version"]; css, js = stamp(ROOT / "assets/css/network.css"), stamp(ROOT / "assets/js/network.js")
    def marks(src):
        out = []
        for k in src:
            if k not in used: used.append(k)
            n = used.index(k) + 1; out.append(f'<a href="#source-{n}" aria-label="Source {n}" data-es-label="Fuente {n}">{n}</a>')
        return f'<sup class="kn-src">{" ".join(out)}</sup>'
    address = lambda r: e_(r["url"].removeprefix(here) if r["kind"] == "doc" else root + r["url"])
    def chips(rows): return f'<ul class="kn-chips">{"".join(f"""<li><a href="{address(r)}"><span>{two(r["where"])}</span> {two(r["title"])}</a></li>""" for r in (link(x, s) for x in rows))}</ul>' if rows else ""
    def door(x): r = link(x, s); return f'<li><a href="{address(r)}"><span class="kn-where">{two(r["where"])}</span><b>{two(r["title"])}</b></a><p>{two(r["say"])}</p></li>'
    doors = lambda rows: f'<ul class="kn-doors">{"".join(map(door, rows))}</ul>'
    def claim(ref):
        r = resolve(ref); c = r["is"]; sort = SORTS[c["sort"]]; name = film(ref[6:].split("/")[0])["title"]; src = lambda k: film(ref[6:].split("/")[0])["sources"][k]
        proof = " ".join(f'<a href="{e_(src(k)["url"])}" rel="noopener" lang="en">{e_(src(k)["publisher"])}</a>' + ("," if k != c["src"][-1] else ".") for k in c["src"])
        return (f'<li class="kn-claim is-{c["sort"]}"><p class="kn-sort">{es(*sort)}</p><div><p class="kn-says">{two(c["text"])}</p><details><summary>{es("What supports it, and what speaks against it", "Qué la respalda y qué la contradice")}</summary><p>{two(c["evidence"])}</p>'
                + (f'<p>{two(c["other"])}</p>' if c.get("other") else "") + f'<p class="kn-small">{es("Sources:", "Fuentes:")} {proof}</p></details><p class="kn-act"><a href="{e_(root + r["url"])}">{two(r["do"])}</a>{save(r["url"], c["text"], {"en": f"{sort[0]}. {name['en']}", "es": f"{sort[1]}. {name['es']}"})}</p></div></li>')
    claims = lambda k: "" if not s.get("claims", {}).get(k) else f'<h3>{es("Claims, and how sure we are", "Afirmaciones, y cuán seguros estamos")}</h3><ul class="kn-claims">{"".join(map(claim, s["claims"][k]))}</ul>'
    def document(d):
        p = picture(d["picture"]) if "picture" in d else None; first = source(d["src"][0], s); f = small(p, 960) if p else None
        go = f'<a href="{address(resolve(d["open"]))}">{two(resolve(d["open"])["do"])}</a>' if "open" in d else f'<a href="{e_(first["url"])}" rel="noopener">{es("Read the full text", "Leer el texto completo")}<span class="kn-small"> {e_(first["publisher"])}</span></a>'
        return (f'<li id="doc-{d["id"]}" class="{"has-picture" if p else ""}"><div class="kn-doc"><p class="kn-when">{two(d["when"])}</p><h3>{two(d["title"])}</h3><p class="kn-by">{two(d["by"])}</p>'
                + (f'<blockquote><p>{es("“" + d["excerpt"]["en"] + "”", "«" + d["excerpt"]["es"] + "»")}</p></blockquote>' if "excerpt" in d else "") + f'<p>{two(d["shows"])}{marks(d["src"])}</p>' + (f'<p class="kn-careful">{two(d["careful"])}</p>' if "careful" in d else "")
                + f'<p class="kn-act">{go}{save(f"web/{d["home"]}.html#doc-{d["id"]}", d["title"], {k: f"{d["when"][k]}. {d["by"][k]}" for k in ("en", "es")})}</p></div>'
                + (f'<figure><img src="{root}{f[0]}" width="{f[1]}" height="{f[2]}" loading="lazy" decoding="async" alt="{e_(p["alt"]["en"])}" data-es-alt="{e_(p["alt"]["es"])}"><figcaption>{e_(p["credit"])}. <a href="{e_(p["link"])}" rel="noopener">{license(p)}</a></figcaption></figure>' if p else "") + "</li>")
    def fact(f):
        told = "".join(f'<li><a href="{address(r)}">{two(r["where"])}: {two(r["title"])}</a> <q lang="en"{f""" data-es="{e_(r["words"]["es"])}" """ if "es" in r["words"] else ""}>{e_(r["words"]["en"])}</q></li>' for r in (link(t, s) for t in f["told"]))
        return f'<li><p class="kn-says">{two(f["what"])}</p><ul>{told}</ul>{f"""<p class="kn-careful">{two(f["note"])}</p>""" if "note" in f else ""}</li>'
    def listed(n, k):
        x = source(k, s); facts = ". ".join(str(y) for y in (x.get("author"), x["publisher"], x.get("year")) if y)
        return f'<li id="source-{n}"><a href="{e_(x["url"])}" rel="noopener" lang="en">{e_(x["title"])}</a> {e_(facts)}. <span>{es(x["kind"], KIND[x["kind"]])}</span></li>'
    p = picture(s["picture"]); big, mid = small(p, 960), small(p, 320)
    life = "".join(f'<li><p class="kn-when">{two(r["when"])}</p><div><p>{two(r["text"])}{marks(r["src"])}</p>{chips(r.get("see", []))}</div></li>' for r in s["life"])
    papers = "".join(map(document, documents(s))); shared = "".join(map(fact, s["facts"]))
    movie = []
    if "film" in s:
        f = film(s["film"][5:]); face = f["pictures"][f["poster"]]; length = minutes(seconds(f, {}))
        movie = [("film", ("The museum film", "La película del museo"), (f"{length} minutes, with the evidence beside every claim.", f"{length} minutos, con las pruebas junto a cada afirmación."), f'<a class="kn-film" href="{root}museum/{f["id"]}.html"><img src="{root}{small(face, 960)[0]}" width="{small(face, 960)[1]}" height="{small(face, 960)[2]}" alt="" loading="lazy" decoding="async"{f""" style="object-position:{f["posterAt"]}" """ if f.get("posterAt") else ""}><span><b>{two(f["title"])}</b><span>{two(f["question"])}</span></span></a>')]
    parts = [
        ("life", ("His life", "Su vida"), ("Each step has its source, and a way into the part of the site that shows it.", "Cada paso tiene su fuente y una entrada a la parte del sitio que lo muestra."), f'<ol class="kn-life">{life}</ol>'),
        ("documents", ("The documents", "Los documentos"), ("Read what they wrote before you read what others say about it. Short excerpts, with the full text one step away.", "Lee lo que escribieron antes de leer lo que otros dicen de ello. Extractos breves, con el texto completo a un paso."), f'<ol class="kn-docs">{papers}</ol>'),
        *movie,
        *([(*heading(s, "sky", ("Rebuild what he saw", "Reconstruye lo que vio"), ("The sky is computed for his place and his dates. Look first, then decide what it shows.", "El cielo está calculado para su lugar y sus fechas. Mira primero y decide después qué demuestra.")), doors(s["sky"]) + claims("sky"))] if s.get("sky") else []),
        (*heading(s, "power", ("Who may decide what is true?", "¿Quién decide lo que es verdad?"), ("Religious authority and the freedom to publish.", "La autoridad religiosa y la libertad de publicar.")), doors(s["power"]) + claims("power")),
        *([("people", ("People around him", "La gente a su alrededor"), ("Each has a page like this one.", "Cada uno tiene una página como esta."), doors(s["people"]))] if s.get("people") else []),
        *([("after", ("Before him and after", "Antes y después de él"), ("Related discoveries, by other people.", "Descubrimientos relacionados, de otras personas."), doors(s["after"]))] if s.get("after") else []),
        ("agree", ("One fact, told in several places", "Un hecho, contado en varios lugares"), ("We compare these every time the site is built. If one of them changes, the build stops until a person has looked.", "Los comparamos cada vez que se construye el sitio. Si uno cambia, la construcción se detiene hasta que alguien lo revise."), f'<ul class="kn-facts">{shared}</ul>'),
        ("missing", ("Not here yet", "Lo que aún falta"), None, f'<ul class="kn-missing">{"".join(f"<li>{two(t)}</li>" for t in s["missing"])}</ul>'),
    ]
    body = "".join(f'<section class="kn-part" id="{k}" aria-labelledby="kn-h-{k}"><header><h2 id="kn-h-{k}">{es(*h)}</h2>{f"<p>{es(*say)}</p>" if say else ""}</header><div>{inner}</div></section>' for k, h, say, inner in parts)
    index = "".join(f'<li><a href="#{k}">{es(*h)}</a></li>' for k, h, *_ in parts if k not in ("agree", "missing"))
    title = f"{s['name']['en']}: life, documents" + (", film and sky" if "film" in s else " and the arguments around him")
    return f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>{e_(title)} | Our Atrocities</title><link rel="icon" href="{root}assets/img/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="{root}assets/img/favicon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="{root}assets/img/apple-touch-icon.png">{ctx["seo"](title, s["lead"]["en"], here)}<link rel="stylesheet" href="{root}assets/css/research.css?v={v}"><link rel="stylesheet" href="{root}assets/css/network.css?v={css}"></head>
<body class="kn-page"><!-- Written by scripts/build_network.py. Edit data/network/{s["id"]}.json, not this page. --><a class="skip" href="#main">Skip to content</a>{ctx["header"](root)}
<main id="main" class="kn"><header class="kn-top"><div><p class="kn-up"><a href="{root}web.html">{es("Historical Web", "Red histórica")}</a></p><h1>{two(s["name"])}</h1><p class="kn-dates">{two(s["dates"])}</p><p class="kn-lead">{two(s["lead"])}</p>
<nav aria-label="On this page" data-es-label="En esta página"><ul class="kn-index">{index}</ul></nav><p class="kn-act">{save(f"{here}#main", s["name"], {"en": s["dates"]["en"] + ". Everything here about him", "es": s["dates"]["es"] + ". Todo lo que hay aquí sobre él"}, ("Save this page", "Guardar esta página"))}<a href="{root}workspace.html#investigations">{es("Your research workspace", "Tu espacio de investigación")}</a></p></div>
<figure><img src="{root}{big[0]}" srcset="{root}{mid[0]} {mid[1]}w, {root}{big[0]} {big[1]}w" sizes="(max-width:760px) 44vw, 400px" width="{big[1]}" height="{big[2]}" fetchpriority="high" alt="{e_(p["alt"]["en"])}" data-es-alt="{e_(p["alt"]["es"])}"><figcaption>{two(s["caption"])} <a href="{e_(p["link"])}" rel="noopener">{license(p)}</a></figcaption></figure></header>
{body}
<section class="kn-part" id="sources" aria-labelledby="kn-h-sources"><header><h2 id="kn-h-sources">{es("Sources", "Fuentes")}</h2><p>{state(s)}</p></header><ol class="kn-sources">{"".join(listed(i + 1, k) for i, k in enumerate(used))}</ol></section>
<p class="kn-foot"><a href="{root}methodology.html">{es("How we weigh evidence", "Cómo evaluamos las pruebas")}</a> <a href="{root}report.html">{es("Report a mistake", "Informar de un error")}</a> <label>Language / Idioma <select id="kn-lang"><option value="en">English</option><option value="es">Español</option></select></label></p>
<p class="kn-said" id="kn-said" role="status"></p></main>{foot(root, ctx["footer"])}
<script defer src="{root}assets/js/research-tools.js?v={v}"></script><script defer src="{root}assets/js/web-save.js?v={stamp(ROOT / "assets/js/web-save.js")}"></script><script defer src="{root}assets/js/shared-navigation.js?v={v}"></script><script defer src="{root}assets/js/network.js?v={js}"></script></body></html>
'''

def search_index():
    """For Theia: each subject, and each of its documents."""
    out = []
    for s in subjects():
        out.append({"name": s["name"]["en"], "es": s["name"]["es"], "find": " ".join([*s["also"], s["lead"]["en"], "life biography documents vida biografía documentos"]), "url": f"web/{s['id']}.html"})
        out += [{"name": f"{d['title']['en']}, {d['when']['en']}", "es": f"{d['title']['es']}, {d['when']['es']}", "find": f"{s['name']['en']} {d['by']['en']} {d['shows']['en']}", "url": f"web/{s['id']}.html#doc-{d['id']}"} for d in s["documents"] if "from" not in d]
    return out

def write(ctx):
    """Runs after the pages it links to are written, because it looks for them."""
    found = subjects(); (ROOT / "web").mkdir(exist_ok=True)
    for s in found: check(s); (ROOT / f"web/{s['id']}.html").write_text(page(ctx, s), encoding="utf-8")
    for old in (ROOT / "web").glob("*.html"):
        if old.stem not in {s["id"] for s in found}: old.unlink()
    return found

if __name__ == "__main__":
    if "--check" in sys.argv:
        for s in subjects(): check(s)
        print(f"{len(subjects())} subjects checked: {', '.join(s['id'] for s in subjects())}")
    else:
        from build_pages import network_context
        print("Wrote", ", ".join(f"web/{s['id']}.html" for s in write(network_context())))
