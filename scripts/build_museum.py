"""Write the Virtual Museum: museum.html (what is open) and museum/<id>.html for each exhibition in data/museum/<id>.json.

An exhibition is one data file: chapters, scenes, shots, claims, objects, sources and a study guide, in English and Spanish. The page this writes holds all of its
words, claims, sources and picture credits as plain HTML, so it can be read without the film, without JavaScript and by a screen reader.
assets/js/museum/player.js then plays the same data as a film. docs/museum.md explains the parts and how to add an exhibition.

The build stops when something an exhibition promises is not there: a source, a picture, a translation, a voice that matches the words.
scripts/build_pages.py runs this.
"""
import hashlib, json, re
from html import escape
from pathlib import Path
from build_icons import ICONS
from build_museum_audio import fingerprint, mark_of, told

ROOT = Path(__file__).resolve().parents[1]
KIND = {"Peer-reviewed study": "Estudio revisado por pares", "Museum, university or heritage body": "Museo, universidad u organismo de patrimonio", "Press report": "Noticia de prensa", "Primary source": "Fuente primaria", "Preprint": "Estudio aún sin revisión por pares"}
STRENGTH = {"strong": ("Strong evidence", "Pruebas sólidas"), "moderate": ("Good evidence, some doubt", "Buenas pruebas, alguna duda"), "contested": ("Contested", "En disputa"), "weak": ("Weak evidence", "Pruebas débiles"), "unknown": ("Unknown", "Se desconoce")}
SORTS = {"fact": ("Established", "Establecido"), "reading": ("Interpretation", "Interpretación"), "contested": ("Contested", "En disputa"), "unsupported": ("Not supported", "Sin respaldo")}  # the same four are explained in assets/js/museum/lens.js
TURNS = ("cross", "dip", "light", "push", "arrive", "lay", "trace", "open", "rebuild")  # as in assets/js/museum/stage.js
MOVES = ("arrive", "compare")  # as in assets/js/expeditions.js
PICTURE = {"object": ("Original object", "Objeto original"), "site": ("Photograph of the place", "Fotografía del lugar"), "replica": ("Replica", "Réplica"), "diagram": ("Our drawing", "Nuestro dibujo"), "reconstruction": ("Interpretation: our reconstruction", "Interpretación: nuestra reconstrucción"), "artwork": ("Interpretation: artwork made later", "Interpretación: obra de arte posterior"), "footage": ("Film footage", "Imágenes filmadas")}
SKY = sorted((ROOT / "assets/js/observatory").glob("*.js"))  # the Observatory, for films with a sky
SCRIPTS = ["timeline", "clock", "stage", "photo", "footage", "map", "diagrams", "solid", "newgrange", "gobekli", "ambience", "lens", "ruler", "takehome", "store", "viewer", "prologue", "player"]
ORIGINALS = ["opening", "emblem", "earth", "lens", "titles"]  # the opening before a film (docs/originals.md)
PERIODS = [("deep", 50000, 1e9, ("Before 50,000 years ago", "Hace más de 50.000 años")), ("ice", 12000, 50000, ("The Ice Age, 50,000 to 12,000 years ago", "La Edad de Hielo, hace 50.000 a 12.000 años")), ("stone", 5300, 12000, ("The first builders and farmers", "Los primeros constructores y agricultores")), ("written", 0, 5300, ("Since writing began", "Desde que existe la escritura"))]
e_ = lambda s: escape(str(s), quote=True)
es = lambda en, sp: f'<span data-es="{e_(sp)}">{e_(en)}</span>'
two = lambda t: es(t["en"], t["es"])
minutes = lambda s: max(1, round(s / 60))
stamp = lambda *paths: hashlib.sha256(b"".join(p.read_bytes() for p in paths)).hexdigest()[:10]

def at_(f): return f' style="object-position:{f["posterAt"]}"' if f.get("posterAt") else ""  # which part of a tall poster shows in a wide frame

def sky_version():
    """The one version of the Observatory's scripts and star data, the same on its own page (build_observatory.py) and in the films."""
    from build_observatory import VERSION_OF; return stamp(*VERSION_OF())

def state(f):
    """Whether the exhibition has been checked by someone besides us, in the words the Belief & Power pages use."""
    y, m, d = map(int, f["checked"].split("-")); en = "January February March April May June July August September October November December".split()[m - 1]; sp = "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split()[m - 1]
    under = "" if f["status"] == "published" else f'<b>{es("Under review.", "En revisión.")}</b> {es("We are still checking every sentence.", "Aún comprobamos cada frase.")} '
    return under + es(f"Sources opened {en} {d}, {y}.", f"Fuentes abiertas el {d} de {sp} de {y}.")

def films():
    found = [json.loads(p.read_text(encoding="utf-8")) for p in sorted((ROOT / "data/museum").glob("*.json"))]
    found.sort(key=lambda f: (f.get("order", 1), f["id"]))  # the flagship first
    return [f | {"timing": json.loads((ROOT / "assets/museum" / f["id"] / "timing.json").read_text(encoding="utf-8"))} for f in found]

def check(f):
    who = f"data/museum/{f['id']}.json"
    def stop(why): raise SystemExit(f"{who}: {why}")
    def words(x, path):  # every text in both languages, and none empty
        if isinstance(x, dict):
            if "en" in x or "es" in x:
                if path[-1:] != ["voice"] and not (str(x.get("en", "")).strip() and str(x.get("es", "")).strip()): stop(f"a text is missing in one language at {'/'.join(map(str, path))}")
            for k, v in x.items(): words(v, path + [k])
        elif isinstance(x, list):
            for i, v in enumerate(x): words(v, path + [i])
    words({k: v for k, v in f.items() if k != "timing"}, [])
    if f.get("opening"):
        read = lambda n: json.loads((ROOT / f"data/originals/{n}.json").read_text(encoding="utf-8"))[n]; p = read("places").get(f["opening"]["place"])
        if not p or not p.get("es") or f["opening"]["edition"] not in read("editions"): stop("the opening needs a place with Spanish words and an edition, both from data/originals")
    chapters, scenes, cited = {c["id"] for c in f["chapters"]}, {s["id"] for s in f["scenes"]}, set()
    def cite(ids, where):
        for i in ids:
            if i not in f["sources"]: stop(f"{where} names the source {i}, which is not in the list")
            cited.add(i)
    for k, p in f["pictures"].items():
        if p["kind"] not in PICTURE or not (p.get("credit") and p.get("license") and p.get("link")): stop(f"the picture {k} needs a kind, a credit, a license and a link")
        for file, _, _ in p["files"]:
            if not (ROOT / file).exists(): stop(f"{file} is missing")
    for s in f["scenes"]:
        n = len(s["lines"])
        if s["chapter"] not in chapters: stop(f"the scene {s['id']} is in no chapter")
        for l in s["lines"]:
            if not l["src"] and not l.get("own"): stop(f"a line in {s['id']} has no source and is not marked as our own words: {l['en'][:60]}")
            cite(l["src"], s["id"])
        cite(s["deeperSrc"], s["id"])
        if s.get("thumb") and not (ROOT / s["thumb"]).exists(): stop(f"{s['thumb']} is missing")
        w = s.get("when")
        if w:
            if w["from"] < w["to"]: stop(f"the time of {s['id']} runs backwards")
            cite(w["src"], s["id"])
        if s.get("region") and s["region"] not in f["regions"] or s.get("theme") not in f["themes"]: stop(f"{s['id']} needs a theme from the film's list, and a region from it or none")
        ats = [x["at"] for x in s["shots"]]
        if ats[:1] != [0] or ats != sorted(ats) or ats[-1] >= n: stop(f"the shots of {s['id']} must start at 0, stay in order and end within its lines")
        for x in s["shots"]:
            if x["type"] == "photo" and x["img"] not in f["pictures"]: stop(f"{s['id']} shows {x['img']}, which is not in pictures")
            if x["type"] not in ("photo", "map", "diagram", "model", "sky", "footage") or x.get("turn", "cross") not in TURNS: stop(f"{s['id']} has a shot or a transition of an unknown kind")
            if x["type"] == "photo" and not (x.get("to") or x.get("path")): stop(f"a photograph in {s['id']} needs a camera: from and to, or from and a path")
            last = x["at"]
            for k in x.get("path", []):
                if not last <= k["at"] < min([a for a in ats if a > x["at"]], default=n) or len(k["see"]) != 3: stop(f"the camera path at {x['at']} in {s['id']} must stay in order and within its shot")
                last = k["at"]
            if x["type"] == "footage" and x["clip"] not in f.get("clips", {}): stop(f"{s['id']} shows the clip {x['clip']}, which is not in clips")
            if x["type"] in ("diagram", "model", "sky") and (x["name"] not in f["drawings"] or x["type"] != "diagram" and x["alt"] not in f["drawings"]): stop(f"{s['id']} shows a drawing without a description")
        for c in s["claims"]:
            if c["line"] >= n or c["strength"] not in STRENGTH or c.get("sort") not in SORTS or not c["src"]: stop(f"a claim in {s['id']} needs a line, a strength, a sort and a source")
            cite(c["src"], s["id"])
        g = s.get("globe")
        if g:  # the place on the Historical Atlas (docs/museum.md, "Places on the globe")
            if not all(0 <= i < n and s["lines"][i]["src"] or s["lines"][i].get("own") for i in [g["line"], *g.get("lines", [])]): stop(f"the place of {s['id']} names a line that does not exist or has no source")
            if not (-90 <= g["lat"] <= 90 and -180 <= g["lng"] <= 180 and .13 < g["altitude"] < 2.5) or not g.get("point"): stop(f"the place of {s['id']} needs a position, a height and a word on how exact the point is")
            if g.get("move", "arrive") not in MOVES or (g.get("move") == "compare") != ("other" in g): stop(f"the place of {s['id']} has an unknown move, or a comparison without its other place")
            if not s.get("when"): stop(f"{s['id']} has a place on the globe but no time")
        for href, *_ in s["related"]:
            if not (ROOT / href.split("#")[0]).exists(): stop(f"{s['id']} links to {href}, which does not exist")
        for lang in ("en", "es"):
            t = f["timing"].get(lang, {}).get(s["id"])
            if not t or t["words"] != fingerprint(s, lang) or not (ROOT / "assets/museum" / f["id"] / lang / f"{s['id']}.mp3").exists():
                stop(f"the {lang} voice of {s['id']} does not match its words. Run scripts/build_museum_audio.py {f['id']}")
    for lang in ("en", "es"):
        for k, text in told(f).items():
            t = f["timing"].get("told", {}).get(lang, {}).get(k)
            if not t or t["words"] != mark_of(text[lang]) or not (ROOT / "assets/museum" / f["id"] / lang / "told" / f"{t['file']}.mp3").exists():
                stop(f"the {lang} description of {k} is not recorded, or its words have changed. Run scripts/build_museum_audio.py {f['id']}")
    for o in f["objects"]:
        if o["scene"] not in scenes or o["img"] not in f["pictures"]: stop(f"the object {o['id']} needs a scene and a picture")
        cite(o["src"], o["id"])
        for h in o.get("history", []): cite(h["src"], o["id"])
    for k, d in f["drawings"].items():
        if d["kind"] == "reconstruction" and not d.get("src"): stop(f"the reconstruction {k} must name the sources of its measurements")
        if d["kind"] == "reconstruction" and not d.get("guess"): stop(f"the reconstruction {k} must say what we had to imagine, in guess")
        cite(d.get("src", []), k)
    for k, c in f.get("clips", {}).items():
        if not (c.get("credit") and c.get("license") and c.get("link") and c.get("changes")): stop(f"the clip {k} needs a credit, a license, a link and a note of what we changed")
        for file in [c["still"], *(x[0] for x in c["files"])]:
            if not (ROOT / file).exists(): stop(f"{file} is missing")
    for q in f.get("checks", []):
        if q["chapter"] not in chapters or q["scene"] not in scenes or not 0 <= q["right"] < len(q["options"]) or len(q["options"]) < 3: stop(f"a question about {q['scene']} needs a chapter, a scene, three answers and the right one")
    for j in f["journeys"]:
        if set(j.get("scenes", [])) - scenes: stop(f"the journey {j['id']} names an unknown scene")
    if set(f["sources"]) - cited: stop(f"these sources are cited nowhere: {', '.join(sorted(set(f['sources']) - cited))}")
    standards = json.loads((ROOT / "data/classroom.json").read_text(encoding="utf-8"))["standards"]
    if set(f["guide"]["standards"]) - set(standards): stop("the study guide names a standard that data/classroom.json does not have")
    return standards

def places(done):
    """The films' places for the Historical Atlas, in the shape of its expeditions: data/atlas/film-places.json. Words, times and sources come from the film."""
    out = []
    for f in done:
        stops, used = [], []
        for s in f["scenes"]:
            g = s.get("globe")
            if not g: continue
            said = [s["lines"][i] for i in g.get("lines", [g["line"]])]; used += [k for l in said for k in l["src"]]
            stops.append({"id": s["id"], **{k: g[k] for k in ("line", "name", "place", "lat", "lng", "altitude", "point", "move", "other") if k in g}, "year": g.get("year"), "when": s["when"]["text"], "title": s["title"],
                          "text": [{k: l[k] for k in ("en", "es", "src")} for l in said], "note": s["plain"], **({"care": s["care"]} if s.get("care") else {})})
        if stops: out.append({"id": f["id"], "film": True, "title": f["title"], "years": f["period"], "lead": f["summary"], "question": f["question"], "stops": stops,
                              "sources": {k: {x: f["sources"][k][x] for x in ("title", "publisher", "url")} for k in dict.fromkeys(used)}})
    return {"films": out}

def head(title, desc, seo, version, root, css, extra=""):
    return f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{e_(title)} | Our Atrocities</title><meta name="description" content="{e_(desc)}">
{seo}
<link rel="icon" href="{root}assets/img/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="{root}assets/img/favicon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="{root}assets/img/apple-touch-icon.png"><link rel="stylesheet" href="{root}assets/css/research.css?v={version}"><link rel="stylesheet" href="{root}assets/css/museum.css?v={css}">{extra}</head>"""

def foot(root, footer): return re.sub(r'href="(?!https?:)', f'href="{root}', footer)

def seconds(f, journey, lang="en"): return sum(f["timing"][lang][s["id"]]["seconds"] for s in f["scenes"] if not journey.get("scenes") or s["id"] in journey["scenes"])

FRAME = "(max-width:650px) 62vw, 100vw"  # the frame is cropped to a tall screen and darkened, so phones take the 800 px cut
def frames(p, root=""):
    """Every width of a film's opening picture, with the phone cut from scripts/make_page_pictures.py."""
    cut = re.sub(r"-\d+\.webp$", "-800.webp", p["files"][0][0])
    files = p["files"] + ([[cut, 800]] if (ROOT / cut).exists() else [])
    return ", ".join(f"{root}{x[0]} {x[1]}w" for x in files)

def small(p, width=960): return next((x for x in p["files"] if x[1] <= width), p["files"][-1])

def exhibition(f, header, seo, version, footer, standards):
    from build_network import back
    home = back(f"film:{f['id']}", "../")
    root, S, numbers = "../", f["sources"], {k: i for i, k in enumerate(f["sources"], 1)}
    ref = lambda ids: "".join(f' <sup><a href="#source-{i}" aria-label="Source {numbers[i]}">{numbers[i]}</a></sup>' for i in ids)
    pic = lambda p, cls="": f'<img src="{root}{small(p, 480)[0]}" alt="{e_(p["alt"]["en"])}" loading="lazy"{cls}>'
    # A scene's thumbnail is its first photograph; a scene made only of maps and drawings has a small sign instead
    def thumb(s):
        if s.get("thumb"): return f'<img src="{root}{s["thumb"]}" alt="" loading="lazy">'
        shot = next((x for x in s["shots"] if x["type"] == "photo" and not x.get("sensitive")), None)
        return f'<img src="{root}{small(f["pictures"][shot["img"]], 480)[0]}" alt="" loading="lazy">' if shot else '<span class="mu-nopic" aria-hidden="true"></span>'
    j = "".join(f'<button type="button" data-journey="{x["id"]}" aria-pressed="false"><b>{two(x["title"])}</b><span>{two(x["about"])}</span><i>{minutes(seconds(f, x))} min</i></button>' for x in f["journeys"])
    scenes, claims, script = [], [], []
    for c in f["chapters"]:
        own = [s for s in f["scenes"] if s["chapter"] == c["id"]]
        scenes.append(f'<li><h3>{two(c["title"])}</h3><ol>' + "".join(f'<li><button type="button" data-go="{s["id"]}.0">{thumb(s)}<b>{two(s["title"])}</b></button></li>' for s in own) + "</ol></li>")
    for s in f["scenes"]:
        for n, c in enumerate(s["claims"]):
            claims.append(f'<article id="claim-{s["id"]}-{n}" data-scene="{s["id"]}" data-n="{n}" tabindex="-1"><b class="mu-sort is-{c["sort"]}">{es(*SORTS[c["sort"]])}</b><p class="mu-strength is-{c["strength"]}">{es(*STRENGTH[c["strength"]])}</p><h3>{two(c["text"])}</h3><p class="mu-from"><button type="button" class="mu-link" data-go="{s["id"]}.{c["line"]}">{two(s["title"])}</button></p>'
                          f'<dl><dt>{es("What supports it", "Qué la respalda")}</dt><dd>{two(c["evidence"])}</dd><dt>{es("What limits it, or speaks against it", "Qué la limita o la contradice")}</dt><dd>{two(c["other"])}</dd></dl><ul class="mu-src">' + "".join(f'<li><a href="{e_(S[i]["url"])}" target="_blank" rel="noopener">{e_(S[i]["title"])}</a> <span>{e_(S[i]["publisher"])}{", " + str(S[i]["year"]) if S[i].get("year") else ""}. {es(S[i]["kind"], KIND[S[i]["kind"]])}</span></li>' for i in c["src"]) + "</ul></article>")
        shown = []  # (the line it comes before, its words): the pictures stand in the script where they appear in the film
        for x in s["shots"]:
            d = f["pictures"][x["img"]] if x["type"] == "photo" else f["clips"][x["clip"]] if x["type"] == "footage" else f["drawings"][x["name"]] if x["type"] != "map" else None
            t = d["alt"] if d else {"en": "A map that shows " + ", ".join(m["text"]["en"] for m in x["marks"]) + ".", "es": "Un mapa que muestra " + ", ".join(m["text"]["es"] for m in x["marks"]) + "."}
            if t not in [y for _, y, _ in shown]: shown.append((-(-x["at"] // 1), t, PICTURE[d["kind"]] if d else ("Map", "Mapa")))
        seen = lambda k: "".join(f'<p class="mu-seen"><b>{es("On the screen:", "En pantalla:")}</b> <i>{es(*kind)}.</i> {two(t)}</p>' for at, t, kind in shown if at == k)
        script.append(f'<section id="scene-{s["id"]}"><h3><button type="button" class="mu-link" data-go="{s["id"]}.0">{two(s["title"])}</button></h3>' + (f'<p class="mu-careful">{two(s["care"])}</p>' if s.get("care") else "")
                      + "".join(seen(n) + f'<p class="mu-line" data-mark="{s["id"]}.{n}"><button type="button" class="mu-link" data-go="{s["id"]}.{n}" aria-label="Go to this line" data-es-label="Ir a esta línea">▸</button> {two(l)}{ref(l["src"])}</p>' for n, l in enumerate(s["lines"]))
                      + seen(len(s["lines"])) + f'<p class="mu-line mu-deep"><b>{es("Go deeper:", "Para profundizar:")}</b> {two(s["deeper"])}{ref(s["deeperSrc"])}</p></section>')
    objects = "".join(f'<li><button type="button" data-object="{o["id"]}"{" class=is-sensitive" if o.get("sensitive") else ""}>{pic(f["pictures"][o["img"]])}<b>{two(o["title"])}</b><span>{es(o["facts"][0]["v"]["en"], o["facts"][0]["v"]["es"])}</span><i>{es(*PICTURE[f["pictures"][o["img"]]["kind"]])}</i></button></li>' for o in f["objects"])
    g = f["guide"]; items = lambda x: "<ul>" + "".join(f"<li>{two(t)}</li>" for t in x) + "</ul>"; name = {s["id"]: s for s in f["scenes"]}
    guide = (f'<p>{two(g["time"])}</p><h3>{es("Students will", "El alumnado podrá")}</h3>{items(g["aims"])}<h3>{es("Before the film", "Antes de la película")}</h3>{items(g["before"])}<h3>{es("While watching", "Durante la película")}</h3><ul>'
             + "".join(f'<li><button type="button" class="mu-link" data-go="{w["scene"]}.0">{two(name[w["scene"]]["title"])}</button>: {two(w["q"])}</li>' for w in g["watch"]) + f'</ul><h3>{es("Talk about it", "Para conversar")}</h3>{items(g["discuss"])}<h3>{es("Work with the evidence", "Trabajar con las pruebas")}</h3>'
             + "".join(f'<h4>{two(t["title"])}</h4><p>{two(t["text"])}</p>' for t in g["tasks"]) + f'<h3>{es("Standards", "Estándares")}</h3><ul>' + "".join(f'<li><b>{e_(k)}</b> {e_(standards[k]["text"])}</li>' for k in g["standards"]) + f'</ul><p class="mu-row"><button type="button" class="btn primary" id="mu-class">{es("Show it to a class", "Mostrarla en clase")}</button> <button type="button" class="btn" data-take="sheet">{es("Download the class sheet", "Descargar la hoja de clase")}</button> <button type="button" class="btn" onclick="print()">{es("Print this guide", "Imprimir esta guía")}</button> <a href="{root}teachers.html">{es("More lessons on Teach This History", "Más lecciones en Enseñar esta historia")}</a></p><p class="mu-small">{es("“Show it to a class” fills the screen and stops after every scene with a question. The class sheet has every claim of the film to sort by its evidence, and an answer page to keep back.", "«Mostrarla en clase» llena la pantalla y se detiene tras cada escena con una pregunta. La hoja de clase trae todas las afirmaciones de la película para clasificarlas según sus pruebas, y una página de respuestas aparte.")}</p>')
    sources = "".join(f'<li id="source-{k}">{e_(s["author"]) + ". " if s.get("author") else ""}<a href="{e_(s["url"])}" target="_blank" rel="noopener">{e_(s["title"])}</a>. {e_(s["publisher"])}{", " + str(s["year"]) if s.get("year") else ""}. <span class="mu-small">{es(s["kind"], KIND[s["kind"]])}</span></li>' for k, s in S.items())
    credits = "".join(f'<li>{es(*PICTURE[p["kind"]])}. {two(p["alt"])} <a href="{e_(p["link"])}" target="_blank" rel="noopener">{e_(p["credit"])}</a>, {e_(p["license"])}.</li>' for p in [*f["pictures"].values(), *f.get("clips", {}).values()])
    checks = "".join(f'<fieldset class="mu-check-one" data-check="{n}"><legend>{two(q["q"])}</legend>' + "".join(f'<button type="button" data-answer="{i}" aria-pressed="false">{two(o)}</button>' for i, o in enumerate(q["options"])) + '<p class="mu-why" role="status"></p></fieldset>' for n, q in enumerate(f.get("checks", [])))
    take = lambda *ways: '<p class="mu-row">' + " ".join(f'<button type="button" class="btn" data-take="{k}">{es(en, sp)}</button>' for k, en, sp in ways) + "</p>"
    key = lambda k, en, sp: f'<div><dt><kbd>{k}</kbd></dt><dd>{es(en, sp)}</dd></div>'
    other = next((x for x in films() if x["id"] == f["close"].get("related")), None)
    if f["close"].get("related") and (not other or other["id"] == f["id"]): raise SystemExit(f"data/museum/{f['id']}.json: close.related must name another finished film")
    related = f'<p class="mu-related">{es("A related exhibition:", "Una exposición relacionada:")} <a href="{root}museum/{other["id"]}.html">{two(other["title"])}</a></p>' if other else ""
    poster, longest, best = f["pictures"][f["poster"]], minutes(seconds(f, f["journeys"][0])), minutes(seconds(f, f["journeys"][1]))
    # The site's line icons (data/icons.json), written into the page because the player shows and hides their parts.
    part = lambda name, cls="": f'<g{cls and f' class="{cls}"'}>{ICONS[name]["svg"]}</g>'
    icon = lambda d: f'<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">{d}</svg>'
    button = lambda id_, en, sp, inner, more="": f'<button type="button" id="mu-{id_}" aria-label="{en}" data-es-label="{sp}" title="{en}"{more}>{inner}</button>'
    drawn = [f"drawings-{f['drawn']}"] if f.get("drawn") else []; names = SCRIPTS + drawn; v = "?v=" + stamp(*(ROOT / f"assets/js/museum/{s}.js" for s in names)); base = "./../assets/js/museum/"
    maps = {f"{base}{s}.js": f"{base}{s}.js{v}" for s in names}
    if any(x["type"] == "sky" for s in f["scenes"] for x in s["shots"]): o = sky_version(); maps |= {f"./../assets/js/observatory/{p.name}": f"./../assets/js/observatory/{p.name}?v={o}" for p in SKY}
    first = ""
    if f.get("opening"):
        d = ROOT / "data/originals"; files = [ROOT / f"assets/js/originals/{s}.js" for s in ORIGINALS]; o = stamp(*files, d / "editions.json", d / "places.json", ROOT / f"assets/originals/opening-{f['opening']['edition']}.mp3")
        maps |= {f"./../assets/js/originals/{p.name}": f"./../assets/js/originals/{p.name}?v={o}" for p in files}; first = f' data-opening="{o}"'
    maps = json.dumps({"imports": maps})
    option = lambda o: "".join(f'<option value="{k}">{t}</option>' for k, t in o)
    tick = lambda id_, en, sp: f'<label class="mu-check"><input type="checkbox" id="set-{id_}"> {es(en, sp)}</label>'
    data = [ROOT / "data/museum" / f"{f['id']}.json"]; t_ = ROOT / "assets/museum" / f["id"] / "timing.json"
    return head(f["title"]["en"], f["summary"]["en"], seo, version, root, stamp(ROOT / "assets/css/museum.css"), f'<script type="importmap">{maps}</script><link rel="modulepreload" href="{root}assets/js/museum/player.js{v}">') + f"""
<body class="museum-film" data-mode="watch"><!-- Written by scripts/build_museum.py from data/museum/{f["id"]}.json. Edit those files, not this one. --><a class="skip" href="#main">Skip to content</a>{header}
<main id="main" class="mu">
<section class="mu-screen" id="mu-screen" aria-label="Film" data-es-label="Película" data-film="{f["id"]}" data-base="{root}" data-src="{root}data/museum/{f["id"]}.json?v={stamp(*data)}" data-timing="{root}assets/museum/{f["id"]}/timing.json?v={stamp(t_)}"{first} tabindex="-1">
<div class="mu-frame" id="mu-frame">
<div class="mu-stage" id="mu-stage">
<p class="mu-name" id="mu-name" aria-hidden="true" hidden></p><p class="mu-filmname" id="mu-filmname" aria-hidden="true" style="opacity:0">{two(f["title"])}</p>
<p class="mu-hidden" id="mu-hidden" hidden></p>
<p class="mu-tag" id="mu-tag"></p><button type="button" class="mu-evidence" id="mu-evidence" hidden></button><button type="button" class="mu-closer" id="mu-closer" hidden>{icon(part("zoom-in"))}<span>{es("Look closer", "Mirar de cerca")}</span></button>
<div class="mu-poster" id="mu-poster"><img src="{root}{small(poster)[0]}" srcset="{frames(poster, root)}" sizes="{FRAME}" alt="{e_(poster["alt"]["en"])}"{at_(f)} fetchpriority="high"><div><h1>{two(f["title"])}</h1><p>{two(f["question"])}</p>
<p class="mu-start"><button type="button" class="btn primary" data-start="full">{es("Watch the film", "Ver la película")} · {longest} min</button><button type="button" class="btn" data-start="highlights">{es("Highlights", "Lo esencial")} · {best} min</button><button type="button" class="btn" data-start="explore">{es("Explore freely", "Explorar libremente")}</button><button type="button" class="btn" id="mu-resume" data-start="resume" hidden>{es("Go on from", "Seguir desde")} <span></span></button><button type="button" class="mu-link" data-start="described">{es("Watch with the pictures described aloud", "Ver con las imágenes descritas en voz alta")}</button></p></div></div>
<div class="mu-ask" id="mu-ask" hidden></div>
<div class="mu-end" id="mu-end" hidden><div><p class="mu-big">{two(f["close"]["line"])}</p><p class="mu-start"><button type="button" class="btn primary" id="mu-again">{es("Watch again", "Ver otra vez")}</button>{f'<a class="btn" href="{root}atlas.html#film={f["id"]}">{es("Follow it on the globe", "Seguirla en el globo")}</a>' if any(x.get("globe") for x in f["scenes"]) else ""}<button type="button" class="btn" data-start="explore">{es("Look at the objects", "Mirar los objetos")}</button><a class="btn" href="#checks">{es("Check what you remember", "Comprobar lo que recuerdas")}</a>{"".join(f'<a class="btn" href="{root}{a}">{es(b, c)}</a>' for a, b, c in f["close"]["links"])}</p>{related}</div></div>
</div>
<p class="mu-caption" id="mu-caption" aria-hidden="true"><span></span></p>
<div class="mu-through" aria-hidden="true"><i></i></div>
<div class="mu-bar" role="group" aria-label="Film controls" data-es-label="Controles de la película">
<div class="mu-line-of-time"><div class="mu-peek" id="mu-peek" aria-hidden="true" hidden></div><div class="mu-ticks" id="mu-ticks" aria-hidden="true"></div><input type="range" id="mu-time" min="0" max="1" step="0.1" value="0" aria-label="Place in the film" data-es-label="Lugar en la película"></div>
{button("prev", "Previous scene", "Escena anterior", icon(part("previous")))}{button("play", "Play", "Reproducir", icon(part("play", "is-play") + part("pause", "is-pause")))}{button("next", "Next scene", "Escena siguiente", icon(part("next")))}
<span class="mu-clock" id="mu-clock"></span><span class="mu-where" id="mu-where"></span><span class="mu-gap"></span>
<details class="mu-settings mu-chapters" id="mu-chapters"><summary aria-label="Chapters" data-es-label="Capítulos" title="Chapters">{icon(part("chapters"))}</summary><div><ol id="mu-chapter-list"></ol></div></details>
{button("sources", "Sources for this scene", "Fuentes de esta escena", icon(part("sources")), ' aria-expanded="false" aria-controls="mu-lens"')}{button("bookmark", "Bookmark this moment", "Marcar este momento", icon(part("save")))}{button("cc", "Subtitles", "Subtítulos", "<b>CC</b>", ' aria-pressed="true"')}{button("voice", "Voice", "Voz", icon('<path class="is-wave" d="'.join(ICONS["volume"]["svg"].rsplit('<path d="', 1))), ' aria-pressed="true"')}
<details class="mu-settings" id="mu-settings"><summary aria-label="Settings" data-es-label="Ajustes" title="Settings">{icon(part("settings"))}</summary><div>
<label>{es("Journey", "Recorrido")}<select id="set-journey">{"".join(f'<option value="{x["id"]}" data-es="{e_(x["title"]["es"])}">{e_(x["title"]["en"])}</option>' for x in f["journeys"])}</select></label>
<label>{es("Speed", "Velocidad")}<select id="set-rate">{option([("0.75", "0.75×"), ("1", "1×"), ("1.25", "1.25×"), ("1.5", "1.5×")])}</select></label><label>{es("Volume", "Volumen")}<input type="range" id="set-volume" min="0" max="1" step="0.05"></label><label>{es("Quiet sound under the voice", "Sonido suave bajo la voz")}<input type="range" id="set-music" min="0" max="1" step="0.05"></label>
<p class="mu-switches"><button type="button" class="btn" id="mu-music" aria-pressed="true">{es("Quiet sound", "Sonido suave")}</button><button type="button" class="btn" id="mu-audio" aria-pressed="false">{es("Listen only", "Solo escuchar")}</button><button type="button" class="btn" id="mu-help">{es("Keyboard", "Teclado")}</button></p>
{tick("still", "Keep the camera still", "Mantener la cámara quieta")}{tick("flat", "Drawings instead of 3D", "Dibujos en lugar de 3D")}{tick("hard", "Show pictures of human remains", "Mostrar imágenes de restos humanos")}{tick("describe", "Describe the pictures aloud", "Describir las imágenes en voz alta")}{tick("each", "Stop after every scene", "Parar tras cada escena")}{tick("opening", "Play the opening before the film", "Reproducir la apertura antes de la película") if f.get("opening") else ""}
<label>Language / Idioma<select id="set-lang">{option([("en", "English"), ("es", "Español")])}</select></label><button type="button" class="mu-link" id="mu-forget">{es("Forget my place and bookmarks", "Olvidar mi lugar y mis marcadores")}</button></div></details>
{button("full", "Full screen", "Pantalla completa", icon(part("fullscreen")))}
</div>
</div>
<aside class="mu-lens" id="mu-lens" aria-label="Evidence" data-es-label="Pruebas" hidden><button type="button" class="mu-lens-close" id="mu-unlens">{es("Close, and go on with the film", "Cerrar y seguir con la película")}</button><div class="mu-lens-body"></div></aside>
<p class="mu-tell" id="mu-tell" aria-live="polite" hidden></p>
<div class="mu-care" id="mu-care" hidden><p></p><button type="button" class="mu-link" id="mu-hide">{es("Hide the picture", "Ocultar la imagen")}</button><button type="button" class="mu-link" id="mu-skip">{es("Skip this scene", "Saltar esta escena")}</button></div>
</section>
<div class="mu-dock" id="mu-dock" role="group" aria-label="Small player" data-es-label="Reproductor pequeño" hidden><button type="button" id="mu-dock-play" aria-label="Play">{icon(part("play", "is-play") + part("pause", "is-pause"))}</button><b id="mu-dock-name"></b><span id="mu-dock-time"></span><button type="button" class="mu-link" id="mu-dock-back">{es("Back to the film", "Volver a la película")}</button></div>
<dialog class="mu-keys" id="mu-keys" aria-labelledby="mu-keys-h"><h2 id="mu-keys-h">{es("Keyboard", "Teclado")}</h2><dl>{key("K", "Play or pause", "Reproducir o pausar")}{key("J / L", "Ten seconds back or on", "Diez segundos atrás o adelante")}{key("P / N", "Previous or next scene", "Escena anterior o siguiente")}{key("1–9", "Go to a chapter", "Ir a un capítulo")}{key("C", "Subtitles", "Subtítulos")}{key("M", "Voice", "Voz")}{key("S", "Quiet sound", "Sonido suave")}{key("A", "Listen only", "Solo escuchar")}{key("F", "Full screen", "Pantalla completa")}{key("E", "Evidence for this moment", "Pruebas de este momento")}{key("O", "Sources for this scene", "Fuentes de esta escena")}{key("D", "Describe the pictures aloud", "Describir las imágenes en voz alta")}{key("B", "Bookmark", "Marcar")}{key("?", "This list", "Esta lista")}</dl><button type="button" class="btn primary" id="mu-keys-close">{es("Close", "Cerrar")}</button></dialog>
<p class="mu-under"><span id="mu-credit"></span><a class="mu-link mu-globe" id="mu-globe" href="{root}atlas.html" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M3.500 12h17M12 3.500c5.200 5 5.200 12 0 17c-5.200-5-5.200-12 0-17z"/></svg><span></span></a><button type="button" class="mu-link mu-only-small" id="mu-sources-too">{es("Sources for this scene", "Fuentes de esta escena")}</button><span class="mu-say" id="mu-say" role="status"></span><button type="button" class="mu-link" id="mu-link">{es("Copy link to this moment", "Copiar enlace a este momento")}</button></p>
<noscript><p class="mu-under">The film needs JavaScript. Everything it says is written below, with every source.</p></noscript>
<div class="mu-modes" role="tablist" aria-label="Ways to look" data-es-label="Formas de mirar"><button type="button" role="tab" id="tab-watch" aria-controls="panel-watch" aria-selected="true" data-mode="watch">{es("Watch", "Ver")}</button><button type="button" role="tab" id="tab-explore" aria-controls="panel-explore" aria-selected="false" data-mode="explore">{es("Explore", "Explorar")}</button><button type="button" role="tab" id="tab-investigate" aria-controls="panel-investigate" aria-selected="false" data-mode="investigate">{es("Investigate", "Investigar")}</button></div>
<button type="button" class="btn mu-return" id="mu-return" hidden></button>
<section class="mu-panel" id="panel-watch" role="tabpanel" aria-labelledby="tab-watch"><div class="mu-now" id="mu-now"></div><h2>{es("Choose a journey", "Elige un recorrido")}</h2><div class="mu-journeys">{j}</div><h2>{es("Your bookmarks", "Tus marcadores")}</h2><ul class="mu-marks" id="mu-marks"></ul><p class="mu-small">{es("Your place and bookmarks stay in this browser. Nobody else can see or search them.", "Tu lugar y tus marcadores se quedan en este navegador. Nadie más puede verlos ni buscarlos.")}</p></section>
<section class="mu-panel" id="panel-explore" role="tabpanel" aria-labelledby="tab-explore"><h2>{es("Objects and places, up close", "Objetos y lugares, de cerca")}</h2><ul class="mu-objects">{objects}</ul><h2>{es("Every scene", "Todas las escenas")}</h2><ol class="mu-scenes">{"".join(scenes)}</ol></section>
<section class="mu-panel" id="panel-investigate" role="tabpanel" aria-labelledby="tab-investigate"><h2>{es("What stands behind each claim", "Qué hay detrás de cada afirmación")}</h2><p>{es("The claims of the scene on the screen come first. Each one says how strong its evidence is, what supports it and what speaks against it.", "Primero aparecen las afirmaciones de la escena en pantalla. Cada una dice qué solidez tienen sus pruebas, qué la respalda y qué la contradice.")}</p><p id="mu-noclaim" hidden>{es("This scene makes no claim of its own.", "Esta escena no hace afirmaciones propias.")}</p><div class="mu-claims">{"".join(claims)}</div></section>
<section class="mu-text"><details id="script"><summary><h2>{es("The film in words", "La película en palabras")}</h2></summary><p class="mu-find"><label>{es("Search the words", "Buscar en las palabras")} <input type="search" id="mu-find" autocomplete="off"></label> <span id="mu-found" role="status"></span></p><p class="mu-small">{es("A small number leads to the source of that line. A line without one is our own question or comment.", "Un número pequeño lleva a la fuente de esa línea. Una línea sin número es una pregunta o un comentario nuestro.")}</p><div class="mu-script">{"".join(script)}</div>{take(("transcript", "Download the words", "Descargar las palabras"), ("subtitles", "Download the subtitles", "Descargar los subtítulos"))}</details>
<details id="guide"><summary><h2>{es("Study guide", "Guía de estudio")}</h2></summary>{guide}</details>
<details id="checks"><summary><h2>{es("Check what you remember", "Comprueba lo que recuerdas")}</h2></summary><p>{es("Optional. Nothing is scored, kept or sent.", "Opcional. No se puntúa, no se guarda y no se envía nada.")}</p><div class="mu-quiz">{checks}</div></details>
<details id="sources"><summary><h2>{es("Sources", "Fuentes")} <span class="mu-count">{len(S)}</span></h2></summary><ol class="mu-sources">{sources}</ol>{take(("sources", "Download the list", "Descargar la lista"), ("ris", "For Zotero or EndNote", "Para Zotero o EndNote"))}</details>
<details id="credits"><summary><h2>{es("Pictures, drawings and voice", "Imágenes, dibujos y voz")}</h2></summary><p>{two(f["voice"]["note"])} {es("The voice model is Kokoro, which is open source.", "El modelo de voz es Kokoro, de código abierto.")}</p>{"".join(f"<p>{two(t)}</p>" for t in f["making"])}<p>{es("The Spanish text is our own translation.", "El texto en español es traducción nuestra.")}</p><ul>{credits}</ul></details>
<p class="mu-small">{state(f)}</p>
{f'<p><a href="{home[0]}">{es(*home[1:])}</a></p>' if home else ""}<p class="cite-row"><button type="button" class="btn" data-cite-title="{e_(f["title"]["en"])}" data-cite-path="museum/{f["id"]}.html" data-cite-date="{f["checked"]}">{es("Cite this film", "Citar esta película")}</button> <a href="{root}museum.html">{es("The Virtual Museum", "El Museo Virtual")}</a> <a href="{root}report.html">{es("Report a mistake", "Informar de un error")}</a></p></section>
</main>{foot(root, footer)}
<script defer src="{root}assets/js/research-tools.js?v={version}"></script><script defer src="{root}assets/js/web-save.js?v={stamp(ROOT / "assets/js/web-save.js")}"></script><script defer src="{root}assets/js/cite.js?v={version}"></script><script defer src="{root}assets/js/shared-navigation.js?v={version}"></script><script type="module" src="{root}assets/js/museum/player.js{v}"></script></body></html>
"""

def things():
    """The way to the object encyclopedia, which is kept in the Sanctuary. Names and pictures come from its own entries (data/encyclopedia), so nothing is written twice."""
    cards = []
    for k in ("oil-lamp", "chalice", "prayer-rug", "censer"):
        o = json.loads((ROOT / f"data/encyclopedia/{k}.json").read_text(encoding="utf-8")); p, t = o["picture"], o["title"]
        cards.append(f'<li><a href="sanctuary.html#entry={k}"><img src="{p["small"]}" alt="" loading="lazy"><b>{es(*t)}</b></a></li>')
    return f'''<section class="mu-find-scenes mu-things" aria-labelledby="things-h"><h2 id="things-h">{es("Objects of belief and ritual", "Objetos de la creencia y el ritual")}</h2><p>{es("How they were made and used, how they came to where they are now, and how sure we are of each statement. The object encyclopedia is kept in our Sanctuary.", "Cómo se hicieron y se usaron, cómo llegaron a donde están hoy y qué tan segura es cada afirmación. La enciclopedia de objetos está en nuestro Santuario.")}</p><ul class="mu-cards">{"".join(cards)}</ul><p class="mu-more"><a class="btn" href="sanctuary.html#inside=objects">{es("Open the object encyclopedia", "Abrir la enciclopedia de objetos")}</a></p></section>'''

def lobby(all_films, header, seo, version, footer):
    """The library of exhibitions. Only what can be opened is listed; nothing is announced before it is finished."""
    hall, cards, eras, regions, themes = [], [], [], {}, {}
    status = lambda f: es("Open", "Abierta") + (" · " + es("under review", "en revisión") if f["status"] != "published" else "")
    for f in all_films:
        p, j = f["pictures"][f["poster"]], f["journeys"]; page = f"museum/{f['id']}.html"
        hall.append(f'<article class="mu-hall" data-film="{f["id"]}"><a class="mu-hall-pic" href="{page}" tabindex="-1" aria-hidden="true"><img src="{small(p)[0]}" srcset="{frames(p)}" sizes="{FRAME}" alt=""{at_(f)} {"fetchpriority=high" if f is all_films[0] else "loading=lazy"}></a><div><p class="mu-state">{status(f)}</p><h2><a href="{page}">{two(f["title"])}</a></h2><p class="mu-big">{two(f["question"])}</p><p>{two(f["summary"])}</p><p class="mu-start"><a class="btn primary" data-enter href="{page}">{es("Enter the exhibition", "Entrar en la exposición")}</a><a class="btn" data-continue href="{page}" hidden></a></p><p class="mu-small">{minutes(seconds(f, j[0]))} {es("minutes, or", "minutos, o")} {minutes(seconds(f, j[1]))} {es("for the highlights", "para lo esencial")} · {two(f["period"])} · {len(f["objects"])} {es("objects and places", "objetos y lugares")} · {len(f["sources"])} {es("sources", "fuentes")} · English, español</p></div></article>')
        for s in f["scenes"]:
            when = s.get("when"); era = next((k for k, lo, hi, _ in PERIODS if when and lo <= when["from"] < hi), ""); region = s.get("region", ""); theme = s["theme"]
            if era and era not in eras: eras.append(era)
            if region: regions.setdefault(region, f["regions"][region])
            themes.setdefault(theme, f["themes"][theme])
            shot = next((x for x in s["shots"] if x["type"] == "photo" and not x.get("sensitive")), None); long = f["timing"]["en"][s["id"]]["seconds"]
            pic = f'<img src="{s["thumb"]}" alt="" loading="lazy">' if s.get("thumb") else f'<img src="{small(f["pictures"][shot["img"]], 480)[0]}" alt="" loading="lazy">' if shot else '<span class="mu-nopic" aria-hidden="true"></span>'
            cards.append(f'<li data-era="{era}" data-region="{region}" data-theme="{theme}"><a href="{page}#scene={s["id"]}">{pic}<b>{two(s["title"])}</b><span>{two(when["text"]) if when else two(f["themes"][theme])}</span><i>{int(long // 60)}:{int(long % 60):02d}{" · " + two(f["title"]) if len(all_films) > 1 else ""}</i></a></li>')
    pick = lambda name, en, sp, options: f'<label>{es(en, sp)}<select data-by="{name}"><option value="" data-es="Todo">All</option>' + "".join(f'<option value="{k}" data-es="{e_(b)}">{e_(a)}</option>' for k, a, b in options) + "</select></label>"
    title, desc = "The Virtual Museum", "Documentary exhibitions you can watch, explore and question, with the evidence behind every claim."
    ways = [("Watch", "Ver", "A film that moves by itself, with a voice and subtitles. Pause, skip or change its speed at any time.", "Una película que avanza sola, con voz y subtítulos. Puedes pausarla, saltar o cambiar la velocidad cuando quieras."), ("Explore", "Explorar", "Go straight to any scene. Look at real objects up close.", "Ve directo a cualquier escena. Mira objetos reales de cerca."), ("Investigate", "Investigar", "Open the evidence beside the film and see what supports a claim, what speaks against it and where it comes from.", "Abre las pruebas junto a la película y mira qué respalda una afirmación, qué la contradice y de dónde viene.")]
    return head(title, desc, seo, version, "", stamp(ROOT / "assets/css/museum.css")) + f"""
<body class="museum-front"><!-- Written by scripts/build_museum.py. Edit that file, not this one. --><a class="skip" href="#main">Skip to content</a>{header}
<main id="main" class="mu mu-front"><header><h1>{es(title, "El Museo Virtual")}</h1><p>{es(desc, "Exposiciones documentales que puedes ver, explorar y cuestionar, con las pruebas detrás de cada afirmación.")}</p></header>
{"".join(hall)}
{things()}
<section class="mu-find-scenes" aria-labelledby="find-h"><h2 id="find-h">{es("Begin with a time, a place or a theme", "Empieza por una época, un lugar o un tema")}</h2><p>{es("Every scene can be opened by itself.", "Cada escena se puede abrir por separado.")}</p>
<div class="mu-picker">{pick("era", "Time", "Época", [(k, *t) for k, _, _, t in PERIODS if k in eras])}{pick("region", "Region", "Región", [(k, t["en"], t["es"]) for k, t in regions.items()])}{pick("theme", "Theme", "Tema", [(k, t["en"], t["es"]) for k, t in themes.items()])}<span id="mu-count" role="status"></span></div>
<ul class="mu-cards" id="mu-cards">{"".join(cards)}</ul><p class="mu-more" id="mu-more-row" hidden><button type="button" class="btn" id="mu-more">{es(f"Show all {len(cards)} scenes", f"Mostrar las {len(cards)} escenas")}</button></p><p id="mu-none" hidden>{es("No scene fits all three. Try setting one of them back to All.", "Ninguna escena cumple las tres condiciones. Prueba a volver una de ellas a Todo.")}</p></section>
<section class="mu-ways"><h2>{es("Three ways to look", "Tres formas de mirar")}</h2><ul>{"".join(f"<li><h3>{es(a, b)}</h3><p>{es(c, d)}</p></li>" for a, b, c, d in ways)}</ul></section>
<p class="mu-row"><a href="methodology.html">{es("How we weigh evidence", "Cómo evaluamos las pruebas")}</a> <a href="teachers.html">{es("Teach This History", "Enseñar esta historia")}</a> <label class="mu-lang">Language / Idioma <select id="mu-lang"><option value="en">English</option><option value="es">Español</option></select></label></p></main>{footer}
<script defer src="assets/js/research-tools.js?v={version}"></script><script defer src="assets/js/shared-navigation.js?v={version}"></script><script type="module" src="assets/js/museum/lobby.js?v={stamp(ROOT / "assets/js/museum/lobby.js", ROOT / "assets/js/museum/store.js")}"></script></body></html>
"""

def search_index():
    """What Theia finds in the museum (Theia.museum): each exhibition, its scenes and its objects. Called by scripts/build_theia_index.py."""
    out = []
    def put(title, where, note, find=""): out.append({"name": title["en"], "es": title["es"], "url": where, "find": find, "note": note[0], "noteEs": note[1]})
    for f in films():
        page = f"museum/{f['id']}.html"; film = (f["title"]["en"], f["title"]["es"]); long = minutes(seconds(f, f["journeys"][0]))
        put(f["title"], page, (f"A film of {long} minutes, with its evidence", f"Una película de {long} minutos, con sus pruebas"), "virtual museum documentary film exhibition museo virtual documental pelicula exposicion " + f["summary"]["en"])
        for o in f["objects"]: put(o["title"], f"{page}#object={o['id']}", ("Up close, in the film " + film[0], "De cerca, en la película " + film[1]), " ".join(x["v"]["en"] for x in o["facts"]))
        for s in f["scenes"]: put(s["title"], f"{page}#scene={s['id']}", ("A scene of the film " + film[0], "Una escena de la película " + film[1]), s["purpose"]["en"])
    return out

def door(home, scene=""):
    """The way in from another page, for scripts/build_belief.py. home is the path back to the front of the site."""
    done = films(); f = next((x for x in done if scene and any(s["id"] == scene for s in x["scenes"])), done[0]); at = f"#scene={scene}" if scene else ""
    return f'<a href="{home}museum/{f["id"]}.html{at}">{es("Watch the film in the Virtual Museum: " + f["title"]["en"], "Ver la película en el Museo Virtual: " + f["title"]["es"])}</a>'

def poster(id_):
    """What another page needs to invite a visitor to one film: its data, its length in minutes and its poster. For scripts/build_observatory.py."""
    f = next(x for x in films() if x["id"] == id_); return f, minutes(seconds(f, f["journeys"][0])), f["pictures"][f["poster"]]

def write(ctx):
    """ctx: header(root), seo(title, description, path), version, footer. Returns the exhibitions written."""
    done = films(); (ROOT / "museum").mkdir(exist_ok=True)
    for f in done:
        standards = check(f)
        (ROOT / "museum" / f"{f['id']}.html").write_text(exhibition(f, ctx["header"]("../"), ctx["seo"](f["title"]["en"], f["summary"]["en"], f"museum/{f['id']}.html"), ctx["version"], ctx["footer"], standards), encoding="utf-8")
    (ROOT / "data/atlas/film-places.json").write_text(json.dumps(places(done), ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    (ROOT / "museum.html").write_text(lobby(done, ctx["header"](""), ctx["seo"]("The Virtual Museum", "Documentary exhibitions you can watch, explore and question, with the evidence behind every claim.", "museum.html"), ctx["version"], ctx["footer"]), encoding="utf-8")
    return done

if __name__ == "__main__":  # just the museum, without the rest of the site
    from build_pages import museum_context
    print("Wrote museum.html and", ", ".join(f"museum/{f['id']}.html" for f in write(museum_context())))
