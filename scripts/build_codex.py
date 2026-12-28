"""Write the Celestial Codex: celestial-codex.html, the list, and one page for each thing in the sky under codex/.

Texts, facts and sources stand in data/observatory/codex.json, each paragraph with the sources it rests on. A source that begins with @ is a part of the Observatory that carries sources of its own.
The pages are complete without JavaScript. assets/js/observatory/codex.js adds where the thing stands right now. docs/observatory.md explains the data. scripts/build_observatory.py runs this.
"""
import json, pathlib
from build_museum import foot as inside
from build_observatory import ROOT, SCRIPTS, VERSION_OF, e_, es, stamp, two

DATA = ROOT / "data/observatory/codex.json"
PARTS = [  # key, heading, what kind of knowledge it is
    ("seen", ("Seen and written down", "Visto y anotado"), ("From the records people left.", "De los registros que la gente dejó.")),
    ("told", ("Believed and told", "Creído y contado"), ("Belief, story and symbol. Told as theirs, not as science.", "Creencia, relato y símbolo. Contado como suyo, no como ciencia.")),
    ("found", ("How we found out", "Cómo lo averiguamos"), ("The history of the discovery.", "La historia del descubrimiento.")),
    ("now", ("What science says today", "Lo que dice hoy la ciencia"), ("Well supported, and open to better evidence.", "Bien respaldado, y abierto a mejores pruebas.")),
    ("open", ("What nobody knows yet", "Lo que nadie sabe aún"), ("Open questions, and ideas not yet settled.", "Preguntas abiertas e ideas aún sin resolver.")),
]
GROUPS = {"near": ("Around our sun", "Alrededor de nuestro Sol"), "stars": ("Stars", "Estrellas"), "clouds": ("Clouds where stars begin and end", "Nubes donde empiezan y acaban las estrellas"), "galaxies": ("Galaxies", "Galaxias")}
HOUSE = {  # the parts of the Observatory that a record can lean on: file, page, name, what to do there
    "sacred": ("sacred.json", "sacred-sky.html#{}", ("The Sacred Sky", "El cielo sagrado"), ("See it as others have", "Míralo como lo han visto otros")),
    "records": ("records.json", "sky-through-time.html#{}", ("Sky Through Time", "El cielo a través del tiempo"), ("Test an old record", "Pon a prueba un registro antiguo")),
    "benches": ("benches.json", "age-of-discovery.html#{}", ("Age of Discovery", "La era de los descubrimientos"), ("Use the instrument", "Usa el instrumento")),
    "stops": ("stops.json", "beyond-earth.html#{}", ("Beyond Earth", "Más allá de la Tierra"), ("Fly there and measure", "Vuela allí y mide")),
    "moments": ("moments.json", "observatory.html#moment={}", ("The Living Sky", "El Cielo Vivo"), ("Stand under that night", "Ponte bajo aquella noche")),
}
MORE = {"spanish-conquest-of-the-inca": {"en": "Spanish conquest of the Inca Empire", "es": "La conquista española del Imperio inca"}}
FILM = {"film:galileo": ("museum/galileo.html", "galileo.json")}
read = lambda name: json.loads((ROOT / "data/observatory" / name).read_text(encoding="utf-8"))

def stop(who, why): raise SystemExit(f"data/observatory/codex.json: {who} {why}")

def house():
    """Every part of the Observatory by its name, such as benches:mars, with its title and its address."""
    out = {}
    for k, (name, url, where, do) in HOUSE.items():
        for x in read(name):
            out[f"{k}:{x['id']}"] = {"title": x["title"], "url": url.format(x["id"]), "where": where, "do": do}
            for v in x.get("voices", []): out[f"voice:{x['id']}/{v['id']}"] = {"title": v["title"], "people": v["people"], "url": url.format(f"{x['id']}/{v['id']}"), "where": where, "do": do}
    return out

def records():
    d = json.loads(DATA.read_text(encoding="utf-8")); known = house(); seen = set()
    for k, s in d["sources"].items():
        if not s["url"].startswith("https://") or not s["who"] or not s["title"]: stop(f"source {k}", "is not complete")
    for r in d["records"]:
        if r["id"] in seen: stop(r["id"], "stands there twice")
        seen.add(r["id"])
        if r["group"] not in GROUPS: stop(r["id"], "is in no known group")
        for t in [r["name"], r["sub"], r["lead"], r["light"]] + [f[k] for f in r["facts"] for k in ("what", "is")] + [p for k, *_ in PARTS for p in r[k]] + [r["picture"][k] for k in ("alt", "shows")]:
            if not (t.get("en") and t.get("es")): stop(r["id"], "lacks a text in one language")
        for k, *_ in PARTS:
            if not r[k]: stop(r["id"], f"says nothing under {k}")
        for p in r["facts"] + [p for k, *_ in PARTS for p in r[k]]:
            if not p["src"]: stop(r["id"], "has a statement without a source")
            for s in p["src"]:
                if s[0] == "@" and s[1:] not in known or s[0] != "@" and s not in d["sources"]: stop(r["id"], f"names an unknown source, {s}")
        for v in r["voices"]:
            if f"voice:{v}" not in known: stop(r["id"], f"names an unknown voice, {v}")
        for t in r["tests"]:
            if t not in known: stop(r["id"], f"names an unknown part of the Observatory, {t}")
        for m in r["more"]:
            if m not in FILM and (m not in MORE or not (ROOT / f"events/{m}.html").exists()): stop(r["id"], f"names an unknown record, {m}")
        if not (ROOT / r["picture"]["file"]).exists() or not r["picture"]["credit"] or not r["picture"]["license"]: stop(r["id"], "has no picture with a credit")
    return d

def head(ctx, title, say, url, root, css, version, image=None):
    files = json.dumps({"imports": {f"{root or './'}assets/js/observatory/{p.name}": f"{root or './'}assets/js/observatory/{p.name}?v={version}" for p in SCRIPTS}})
    return f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>{e_(title)} | Our Atrocities</title><link rel="icon" href="{root}assets/img/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="{root}assets/img/favicon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="{root}assets/img/apple-touch-icon.png">{ctx["seo"](title, say, url)}<link rel="stylesheet" href="{root}assets/css/research.css?v={ctx["version"]}">{"".join(f'<link rel="stylesheet" href="{root}assets/css/{n}.css?v={css}">' for n in ("observatory", "codex"))}<script type="importmap">{files}</script></head>'''

def foot(ctx, root, version):
    a = lambda url, en, sp: f'<a href="{root}{url}">{es(en, sp)}</a>'
    return f'''<p class="ob-foot">{a("observatory.html", "The Celestial Observatory", "El Observatorio Celeste")} {a("celestial-codex.html", "Celestial Codex", "Códice Celeste")} {a("sky-through-time.html", "Sky Through Time", "El cielo a través del tiempo")} {a("sacred-sky.html", "The Sacred Sky", "El cielo sagrado")} {a("age-of-discovery.html", "Age of Discovery", "La era de los descubrimientos")} {a("beyond-earth.html", "Beyond Earth", "Más allá de la Tierra")} {a("celestial-sanctuary.html", "Celestial Sanctuary", "Santuario Celeste")} {a("methodology.html", "How we weigh evidence", "Cómo evaluamos las pruebas")} <label>Language / Idioma <select id="cx-lang"><option value="en">English</option><option value="es">Español</option></select></label></p></main>{inside(root, ctx["footer"])}
<script defer src="{root}assets/js/research-tools.js?v={ctx["version"]}"></script><script defer src="{root}assets/js/shared-navigation.js?v={ctx["version"]}"></script><script type="module" src="{root}assets/js/observatory/codex.js?v={version}"></script></body></html>'''

def figure(r, root):
    p = r["picture"]; cut = p["file"].replace(".webp", "-m.webp")  # scripts/make_page_pictures.py
    sizes = f' srcset="{root}{cut} 800w, {root}{p["file"]} {p["width"]}w" sizes="100vw" fetchpriority="high"' if (ROOT / cut).exists() else ""
    return f'<img src="{root}{p["file"]}"{sizes} width="{p["width"]}" height="{p["height"]}" alt="{e_(p["alt"]["en"])}" data-es-alt="{e_(p["alt"]["es"])}">'

def small(r): return f'<img src="{r["picture"]["file"].replace(".webp", "-s.webp")}" width="208" height="156" alt="" loading="lazy">'

def sky_data(r): return f'data-see="{e_(r["see"])}"' + (f' data-ra="{r["at"][0]}" data-dec="{r["at"][1]}"' if r.get("at") else f' data-body="{r["id"]}"' if r["id"] != "halley" else "")

def record(ctx, d, r, before, after, known):
    root = "../"; version = stamp(VERSION_OF()); css = stamp([ROOT / f"assets/css/{n}.css" for n in ("observatory", "codex")]); used = []
    def marks(src):
        out = []
        for s in src:
            if s not in used: used.append(s)
            n = used.index(s) + 1; out.append(f'<a href="#source-{n}" aria-label="Source {n}" data-es-label="Fuente {n}">{n}</a>')
        return f'<sup class="cx-src">{" ".join(out)}</sup>'
    facts = "".join(f'<div><dt>{two(f["what"])}</dt><dd>{two(f["is"])}{marks(f["src"])}</dd></div>' for f in r["facts"])
    parts = "".join(f'<section class="cx-part" id="{k}" aria-labelledby="cx-h-{k}"><div><h2 id="cx-h-{k}">{es(*h)}</h2><p class="cx-kind">{es(*say)}</p></div><div>{"".join(f"<p>{two(p)}{marks(p["src"])}</p>" for p in r[k])}</div></section>' for k, h, say in PARTS)
    go = lambda t: f'<li><a href="{root}{t["url"]}"><b>{two(t["title"])}</b><span>{two(t["people"]) + ". " if "people" in t else ""}{es(*t["do"])}</span></a></li>'
    doors = [known[f"voice:{v}"] for v in r["voices"]] + [known[t] for t in r["tests"]]
    for m in r["more"]:
        if m in FILM: f = json.loads((ROOT / "data/museum" / FILM[m][1]).read_text(encoding="utf-8")); doors.append({"title": f["title"], "url": FILM[m][0], "do": ("Watch the film in the Virtual Museum", "Mira la película en el Museo Virtual")})
        else: doors.append({"title": MORE[m], "url": f"events/{m}.html", "do": ("Read the record in the Evidence Vault", "Lee el registro en la Bóveda de evidencias")})
    from build_network import back
    if home := back(f"codex:{r['id']}"): doors.append({"title": {"en": home[1], "es": home[2]}, "url": home[0], "do": ("Life, documents and sources on one page", "Vida, documentos y fuentes en una página")})
    def source(n, s):
        if s[0] == "@": t = known[s[1:]]; return f'<li id="source-{n}"><a href="{root}{t["url"]}">{two(t["title"])}</a>, {es(*t["where"])}. {es("This part of the Observatory lists its own sources.", "Esta parte del Observatorio cita sus propias fuentes.")}</li>'
        t = d["sources"][s]; return f'<li id="source-{n}"><a href="{e_(t["url"])}" rel="noopener" lang="en">{e_(t["title"])}</a>, {e_(t["who"])}.</li>'
    p = r["picture"]; near = lambda x, way: f'<a href="{x["id"]}.html"><span>{es(*way)}</span><b>{two(x["name"])}</b></a>' if x else "<span></span>"
    return head(ctx, r["name"]["en"], r["lead"]["en"], f"codex/{r['id']}.html", root, css, version) + f'''
<body class="observatory codex"><!-- Written by scripts/build_codex.py. Edit data/observatory/codex.json, not this page. --><a class="skip" href="#facts">Skip to content</a>{ctx["header"](root)}
<main id="main" class="cx" {sky_data(r)}><header class="cx-top"><div class="cx-say"><p class="cx-up"><a href="{root}celestial-codex.html">{es("Celestial Codex", "Códice Celeste")}</a></p><h1>{two(r["name"])}</h1><p class="cx-sub">{two(r["sub"])}</p><p class="cx-lead">{two(r["lead"])}</p>
<div class="cx-now"><p id="cx-light"><b>{two(r["light"])}</b> {es("is how old its light is when it reaches us.", "es la edad de su luz cuando nos llega.")}</p><p id="cx-where" role="status"></p>{f'<a class="ob-go" href="{root}observatory.html#see={e_(r["see"])}">{es(f"Find {r["mark"]["en"]} in tonight’s sky", f"Busca {r["mark"]["es"]} en el cielo de esta noche") if "mark" in r else es("Find it in tonight’s sky", "Ver en el cielo de esta noche")}</a>' if r["see"] else ""}</div></div>
<figure>{figure(r, root)}<figcaption>{two(p["shows"])} <a href="{e_(p["url"])}" rel="noopener">{e_(p["credit"])}</a>, {es("public domain", "dominio público") if p["license"] == "public domain" else e_(p["license"])}.</figcaption></figure></header>
<div class="cx-body"><section class="cx-part" id="facts" aria-labelledby="cx-h-facts"><div><h2 id="cx-h-facts">{es("Measured", "Medido")}</h2><p class="cx-kind">{es("Numbers that anyone with the instruments can check.", "Números que puede comprobar cualquiera que tenga los instrumentos.")}</p></div><dl class="cx-facts">{facts}</dl></section>
{parts}
{f'<section class="cx-part" id="go" aria-labelledby="cx-h-go"><div><h2 id="cx-h-go">{es("See for yourself", "Compruébalo tú")}</h2></div><ul class="cx-doors">{"".join(map(go, doors))}</ul></section>' if doors else ""}
<section class="cx-part" id="sources" aria-labelledby="cx-h-src"><div><h2 id="cx-h-src">{es("Sources", "Fuentes")}</h2><p class="cx-kind">{es("Checked in December 2026. No astronomer or historian has reviewed this page yet.", "Consultadas en diciembre de 2026. Ningún astrónomo ni historiador ha revisado todavía esta página.")}</p></div><ol class="cx-sources">{"".join(source(i + 1, s) for i, s in enumerate(used))}</ol></section>
<nav class="cx-next" aria-label="More of the Codex" data-es-label="Más del Códice">{near(before, ("Before it", "Antes"))}{near(after, ("After it", "Después"))}</nav></div>
''' + foot(ctx, root, version)

def index(ctx, d):
    version = stamp(VERSION_OF()); css = stamp([ROOT / f"assets/css/{n}.css" for n in ("observatory", "codex")]); say = "The sun, the planets, stars, clouds and galaxies: what is measured, what was recorded, what people believed, and what nobody knows yet."
    row = lambda r: f'<li data-find="{e_(find(r).lower())}" data-far="{r["far"]}" {sky_data(r)}><a href="codex/{r["id"]}.html">{small(r)}<span class="cx-age" data-age>{two(r["light"])}</span><span class="cx-what"><b>{two(r["name"])}</b><span>{two(r["sub"])}</span></span></a></li>'
    lists = "".join(f'<section aria-labelledby="cx-g-{g}"><h2 id="cx-g-{g}">{es(*name)}</h2><ol class="cx-list">{"".join(row(r) for r in d["records"] if r["group"] == g)}</ol></section>' for g, name in GROUPS.items())
    return head(ctx, "The Celestial Codex", say, "celestial-codex.html", "", css, version) + f'''
<body class="observatory codex"><!-- Written by scripts/build_codex.py. Edit data/observatory/codex.json, not this page. --><a class="skip" href="#main">Skip to content</a>{ctx["header"]("")}
<main id="main" class="cx cx-all"><header class="cx-intro"><h1>{es("The Celestial Codex", "El Códice Celeste")}</h1><p class="cx-lead">{es("Everything in the sky is seen as it was. Here it stands in order of how old its light is when it reaches you, from a second to millions of years.", "Todo en el cielo se ve como era. Aquí está ordenado por la edad de su luz cuando te llega, desde un segundo hasta millones de años.")}</p>
<label class="cx-search"><span>{es("Find in the Codex", "Buscar en el Códice")}</span><input id="cx-q" type="search" autocomplete="off" spellcheck="false"></label><p id="cx-none" role="status" hidden>{es("Nothing here by that name yet.", "Todavía no hay nada aquí con ese nombre.")}</p></header>
<div class="cx-lists">{lists}</div>
<section class="cx-how" aria-labelledby="cx-h-how"><h2 id="cx-h-how">{es("Four kinds of knowledge, kept apart", "Cuatro clases de saber, sin mezclar")}</h2><dl><div><dt>{es("Measured", "Medido")}</dt><dd>{es("Distance, size, heat. Anyone with the instruments can check them.", "Distancia, tamaño, calor. Cualquiera que tenga los instrumentos puede comprobarlos.")}</dd></div><div><dt>{es("Recorded", "Anotado")}</dt><dd>{es("What people saw, and the history of how it came to be understood.", "Lo que la gente vio y la historia de cómo se llegó a entender.")}</dd></div><div><dt>{es("Believed", "Creído")}</dt><dd>{es("Religion, story and symbol, told as belonging to those who hold them. From living peoples we use only what they, or researchers, have published.", "Religión, relato y símbolo, contados como de quienes los tienen por suyos. De los pueblos vivos usamos solo lo que ellos o los investigadores han publicado.")}</dd></div><div><dt>{es("Not settled", "Sin resolver")}</dt><dd>{es("Ideas that scientists still argue about, with more than one side.", "Ideas que los científicos aún discuten, con más de un lado.")}</dd></div></dl>
<p>{es("Sixteen records are a beginning. Uranus, Neptune, the Southern Cross and many others are missing. No astronomer, historian or member of the peoples named has reviewed these pages yet.", "Dieciséis registros son un comienzo. Faltan Urano, Neptuno, la Cruz del Sur y muchos más. Ningún astrónomo, historiador ni miembro de los pueblos nombrados ha revisado todavía estas páginas.")}</p></section>
''' + foot(ctx, "", version)

def find(r): return " ".join([r["name"]["en"], r["name"]["es"], r["sub"]["en"], r["sub"]["es"], r.get("also", "")])

def search_index():
    """For Theia: the Codex and each record, found by its names and by what it tells."""
    out = [{"name": "The Celestial Codex", "es": "El Códice Celeste", "find": "encyclopedia astronomy planets stars galaxies nebula enciclopedia astronomía planetas estrellas galaxias nebulosa", "url": "celestial-codex.html"}]
    return out + [{"name": f'{r["name"]["en"]}: Celestial Codex', "es": f'{r["name"]["es"]}: Códice Celeste', "find": " ".join([find(r), r["lead"]["en"], r["open"][0]["en"]]), "url": f'codex/{r["id"]}.html'} for r in records()["records"]]

def write(ctx):
    d = records(); known = house(); d["records"].sort(key=lambda r: r["far"]); (ROOT / "codex").mkdir(exist_ok=True); all_ = d["records"]
    for i, r in enumerate(all_): (ROOT / f"codex/{r['id']}.html").write_text(record(ctx, d, r, all_[i - 1] if i else None, all_[i + 1] if i + 1 < len(all_) else None, known), encoding="utf-8")
    for old in (ROOT / "codex").glob("*.html"):
        if old.stem not in {r["id"] for r in all_}: old.unlink()
    (ROOT / "celestial-codex.html").write_text(index(ctx, d), encoding="utf-8"); return all_
