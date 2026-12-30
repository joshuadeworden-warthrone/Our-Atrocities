"""Write Age of Discovery: age-of-discovery.html, ten instruments that visitors use themselves.

Every text and source of data/observatory/benches.json stands in the page as plain HTML. assets/js/observatory/discovery.js brings the instruments.
docs/observatory.md explains the data. scripts/build_observatory.py runs this.
"""
import json
from build_observatory import ROOT, SCRIPTS, VERSION_OF, e_, es, icon, label, loading, stamp, two

DATA = ROOT / "data/observatory/benches.json"

def benches():
    found = json.loads(DATA.read_text(encoding="utf-8")); seen = set()
    for b in found:
        stop = lambda why: (_ for _ in ()).throw(SystemExit(f"data/observatory/benches.json: {b['id']} {why}"))
        if b["id"] in seen: stop("stands there twice")
        seen.add(b["id"])
        for t in [b[k] for k in ("year", "title", "sub", "place", "story", "do", "found", "limit", "price")] + [b["slide"]["name"]] + [x["name"] for x in b["choices"] + b["more"]] + [s["for"] for s in b["sources"]]:
            if not (t.get("en") and t.get("es")): stop("lacks a text in one language")
        if not b["sources"] or not all(s["url"].startswith("https://") for s in b["sources"]): stop("has no source")
        if not b["expect"]: stop("measures nothing")
        for m in b["more"]:
            if not (ROOT / m["url"].split("#")[0]).exists() and m["url"].split("#")[0] != "sky-through-time.html": stop(f"points to {m['url']}, which is not there")
    return found

def case(b):
    sources = "".join(f'<li><a href="{e_(s["url"])}" rel="noopener" lang="en">{e_(s["title"])}</a>, {e_(s["who"])}: {two(s["for"])}.</li>' for s in b["sources"])
    from build_network import back
    home = back(f"benches:{b['id']}"); b = b | {"more": b["more"] + [{"url": home[0], "name": {"en": home[1], "es": home[2]}}]} if home else b
    more = f'<ul class="ad-more">{"".join(f"""<li><a href="{e_(m["url"])}">{two(m["name"])}</a></li>""" for m in b["more"])}</ul>' if b["more"] else ""
    part = lambda en, sp, k: f'<h3>{es(en, sp)}</h3><p>{two(b[k])}</p>'
    return f'''<article class="tt-case" id="case-{b["id"]}" aria-labelledby="tt-h-{b["id"]}"><p class="tt-where">{two(b["year"])}, {two(b["place"])}</p><h2 id="tt-h-{b["id"]}">{two(b["title"])}</h2><p>{two(b["story"])}</p>
<p class="ad-do">{two(b["do"])}</p>{part("What it showed", "Lo que mostró", "found")}{part("What it did not", "Lo que no mostró", "limit")}{part("Power and price", "Poder y precio", "price")}{more}
<details><summary>{es("Sources", "Fuentes")}</summary><ul>{sources}</ul></details></article>'''

HOW = [
    ("You do the measuring", "Mides tú", "Each bench gives you the means that people had, and lets you reach their answer or miss it. The sun, the moon, the planets and the stars come from the same orbits and catalogue as in the Living Sky.", "Cada mesa te da los medios que tenía la gente y te deja llegar a su respuesta o errar. El Sol, la Luna, los planetas y las estrellas salen de las mismas órbitas y del mismo catálogo que en el Cielo Vivo."),
    ("Simplified, and said so", "Simplificado, y lo decimos", "The drawings show how an instrument works. They are not copies of single objects in museums. What a bench leaves out stands under “What it did not”.", "Los dibujos muestran cómo funciona un instrumento. No son copias de objetos concretos de museos. Lo que una mesa omite está en «Lo que no mostró»."),
    ("No lonely geniuses", "Sin genios solitarios", "Every number rested on older numbers, on paid and unpaid hands, and on somebody’s money. Each story names whose, as far as the sources tell.", "Cada cifra se apoyaba en cifras más antiguas, en manos pagadas y sin pagar, y en el dinero de alguien. Cada historia dice de quién, hasta donde cuentan las fuentes."),
    ("Ten of many", "Diez de muchos", "China, India, the Maya and the Pacific measured the sky as well and are missing here so far, as are the celestial globe and the great observatories of today.", "China, la India, los mayas y el Pacífico también midieron el cielo y todavía faltan aquí, igual que el globo celeste y los grandes observatorios de hoy."),
]

def page(ctx, found):
    version = stamp(VERSION_OF()); css = stamp([ROOT / f"assets/css/{n}.css" for n in ("observatory", "through", "discovery")]); data = stamp([DATA, ROOT / "data/observatory/orbits.json", ROOT / "data/observatory/stars-1.bin", ROOT / "data/observatory/stars.json"]); say = "Ten instruments to use yourself, from a stick in the sun to the light of a star: what each one showed, what it did not, and who paid for it."
    files = json.dumps({"imports": {f"./assets/js/observatory/{p.name}": f"./assets/js/observatory/{p.name}?v={version}" for p in SCRIPTS}})
    rail = "".join(f'<li><a href="#{b["id"]}" data-case="{b["id"]}"><b>{two(b["year"])}</b><span>{two(b["title"])}</span></a></li>' for b in found)
    return f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Age of Discovery | Our Atrocities</title><link rel="icon" href="assets/img/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="assets/img/favicon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="assets/img/apple-touch-icon.png">{ctx["seo"]("Age of Discovery", say, "age-of-discovery.html")}<link rel="stylesheet" href="assets/css/research.css?v={ctx["version"]}">{"".join(f'<link rel="stylesheet" href="assets/css/{n}.css?v={css}">' for n in ("observatory", "through", "discovery"))}<script type="importmap">{files}</script></head>
<body class="observatory through discovery"><!-- Written by scripts/build_discovery.py. Edit that file, not this one. --><a class="skip" href="#tt-panel">Skip to content</a>{ctx["header"]("")}
<main id="main" class="ob tt"><header class="tt-head"><h1>{es("Age of Discovery", "La era de los descubrimientos")}</h1><p>{es("Ten instruments to use yourself, and what they changed.", "Diez instrumentos para usar tú mismo, y lo que cambiaron.")}</p></header>
<nav class="tt-rail" aria-label="Discoveries" data-es-label="Descubrimientos"><ol>{rail}</ol></nav>
<div class="tt-room"><section class="ob-stage tt-stage" id="tt-stage" data-v="?v={data}" aria-label="The instrument" data-es-label="El instrumento">
<div class="ob-view" id="tt-view" tabindex="0" role="application" aria-describedby="tt-help" aria-label="The instrument" data-es-label="El instrumento"></div>
<div class="tt-now"><p id="tt-at"></p><p id="tt-place"></p></div>
<div class="tt-acts" id="ad-choices" role="group" aria-label="Settings of the instrument" data-es-label="Ajustes del instrumento"></div>
<div class="tt-foot"><dl id="tt-numbers"></dl><div class="tt-time"><button type="button" id="tt-play" {label("Let it run", "Dejar que corra")}>{icon("play")}</button><input type="range" id="tt-slide" min="0" max="1" value="0" step="any" aria-label="Setting" data-es-label="Ajuste"></div></div>
{loading("Setting up the instrument", "Preparando el instrumento", "tt-stage")}
<p class="ob-status" id="tt-status" role="status" hidden></p><p class="ob-sr" id="tt-tell" aria-live="polite"></p><noscript><p class="ob-status">The instruments need JavaScript. Every discovery and its sources can be read without it.</p></noscript></section>
<div class="tt-panel" id="tt-panel" tabindex="-1">{"".join(map(case, found))}</div></div>
<div class="ob-below"><section aria-labelledby="tt-h-how"><h2 id="tt-h-how">{es("How the benches work", "Cómo funcionan las mesas")}</h2><dl class="ob-trust">{"".join(f"<div><dt>{es(a, b)}</dt><dd>{es(c, d)}</dd></div>" for a, b, c, d in HOW)}</dl>
<p id="tt-help">{es("Choose a year. Move the slider, or drag sideways on the instrument, and read the numbers under it. With a keyboard: arrows to move it, with Shift in the smallest steps, and space to let it run.", "Elige un año. Mueve el control, o arrastra de lado sobre el instrumento, y lee las cifras que hay debajo. Con teclado: flechas para moverlo, con Mayús en los pasos más pequeños, y espacio para dejar que corra.")}</p>
<p>{es("Dates before 15 October 1582 are in the Julian calendar. Several older works are known to us through the studies listed, not from the originals. How exact the sky is, and the credits for stars and orbits, stand in ", "Las fechas anteriores al 15 de octubre de 1582 están en el calendario juliano. Varias obras antiguas las conocemos por los estudios citados, no por los originales. La exactitud del cielo y los créditos de estrellas y órbitas están en ")}<a href="observatory.html#ob-h-trust">{es("the Living Sky", "el Cielo Vivo")}</a>{es(". No historian of science or astronomer has reviewed this page yet.", ". Ningún historiador de la ciencia ni astrónomo ha revisado todavía esta página.")}</p></section>
<p class="ob-foot"><a href="observatory.html">{es("The Celestial Observatory", "El Observatorio Celeste")}</a> <a href="sky-through-time.html">{es("Sky Through Time", "El cielo a través del tiempo")}</a> <a href="two-skies.html">{es("Two Skies", "Dos cielos")}</a> <a href="sky-lessons.html">{es("Sky Lessons", "Lecciones del cielo")}</a> <a href="sacred-sky.html">{es("The Sacred Sky", "El cielo sagrado")}</a> <a href="beyond-earth.html">{es("Beyond Earth", "Más allá de la Tierra")}</a> <a href="sky-laboratory.html">{es("The Sky Laboratory", "El laboratorio del cielo")}</a> <a href="museum/galileo.html">{es("Film: Galileo and the moving earth", "Película: Galileo y la Tierra que se mueve")}</a> <a href="celestial-globe.html">{es("The Celestial Globe", "El globo celeste")}</a> <a href="celestial-codex.html">{es("Celestial Codex", "Códice Celeste")}</a> <a href="celestial-sanctuary.html">{es("Celestial Sanctuary", "Santuario Celeste")}</a> <a href="sky-and-power.html">{es("The Sky and Power", "El cielo y el poder")}</a> <label>Language / Idioma <select id="tt-lang"><option value="en">English</option><option value="es">Español</option></select></label></p></div></main>{ctx["footer"]}
<script defer src="assets/js/research-tools.js?v={ctx["version"]}"></script><script defer src="assets/js/shared-navigation.js?v={ctx["version"]}"></script><script type="module" src="assets/js/observatory/discovery.js?v={version}"></script></body></html>'''

def search_index():
    """For Theia: the page and its benches."""
    out = [{"name": "Age of Discovery", "es": "La era de los descubrimientos", "find": "history of astronomy instruments scientific discovery telescope astrolabe sextant historia de la astronomía instrumentos científicos", "url": "age-of-discovery.html"}]
    return out + [{"name": f'{b["title"]["en"]} ({b["year"]["en"]})', "es": f'{b["title"]["es"]} ({b["year"]["es"]})', "find": " ".join([b["sub"]["en"], b["sub"]["es"], b["place"]["en"], b["place"]["es"], b["story"]["en"], b["price"]["en"]]), "url": f'age-of-discovery.html#{b["id"]}'} for b in benches()]

def write(ctx):
    found = benches(); (ROOT / "age-of-discovery.html").write_text(page(ctx, found), encoding="utf-8"); return found
