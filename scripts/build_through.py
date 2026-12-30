"""Write Sky Through Time: sky-through-time.html, where old records are held against the computed sky.

Every record, reading, limit and source of data/observatory/records.json stands in the page as plain HTML. assets/js/observatory/through.js brings the sky and shows one record at a time.
docs/observatory.md explains the data. scripts/build_observatory.py runs this.
"""
import json
from build_observatory import ROOT, SCRIPTS, VERSION_OF, e_, es, icon, label, loading, stamp, two

VERDICT = {"agrees": ("The sky agrees", "El cielo lo confirma"), "open": ("The sky cannot settle it", "El cielo no puede decidirlo"), "fails": ("The sky says otherwise", "El cielo dice otra cosa")}
DATA = ROOT / "data/observatory/records.json"

def records():
    found = json.loads(DATA.read_text(encoding="utf-8")); seen = set()
    for r in found:
        stop = lambda why: (_ for _ in ()).throw(SystemExit(f"data/observatory/records.json: {r['id']} {why}"))
        if r["id"] in seen: stop("stands there twice")
        seen.add(r["id"])
        for t in [r[k] for k in ("year", "title", "place", "record", "by", "story", "settles", "cannot")] + [x[k] for x in r["readings"] for k in ("name", "note")] + [s["for"] for s in r["sources"]]:
            if not (t.get("en") and t.get("es")): stop("lacks a text in one language")
        if r["verdict"] not in VERDICT: stop("has no known verdict")
        if not r["sources"] or not all(s["url"].startswith("https://") for s in r["sources"]): stop("has no source")
        for x in r["readings"]:
            if not x.get("expect") or not x.get("measure"): stop(f"measures nothing in {x['id']}")
    return found

def case(r):
    readings = "".join(f'<li><button type="button" data-reading="{x["id"]}" aria-pressed="false">{two(x["name"])}</button><p>{two(x["note"])}</p></li>' for x in r["readings"])
    sources = "".join(f'<li><a href="{e_(s["url"])}" rel="noopener" lang="en">{e_(s["title"])}</a>, {e_(s["who"])}. {two(s["for"])}.</li>' for s in r["sources"])
    return f'''<article class="tt-case" id="case-{r["id"]}" aria-labelledby="tt-h-{r["id"]}"><p class="tt-where">{two(r["year"])}, {two(r["place"])}</p><h2 id="tt-h-{r["id"]}">{two(r["title"])}</h2>
<figure class="tt-record"><blockquote><p>{two(r["record"])}</p></blockquote><figcaption>{two(r["by"])}</figcaption></figure><p>{two(r["story"])}</p>
<h3>{es("Put it to the test", "Ponlo a prueba")}</h3><ul class="tt-readings">{readings}</ul>
<div class="tt-verdict" data-verdict="{r["verdict"]}"><h3>{es(*VERDICT[r["verdict"]])}</h3><p>{two(r["settles"])}</p><h3>{es("What the sky cannot tell us", "Lo que el cielo no puede decirnos")}</h3><p>{two(r["cannot"])}</p></div>
<details><summary>{es("Sources", "Fuentes")}</summary><ul>{sources}</ul></details></article>'''

HOW = [
    ("One sky, no arranging", "Un solo cielo, sin arreglos", "The sun, moon, planets and stars come from the same orbits and catalogues as in the Living Sky. Nothing is moved to fit a story. A test compares every number in these texts with the computed sky.", "El Sol, la Luna, los planetas y las estrellas salen de las mismas órbitas y catálogos que en el Cielo Vivo. Nada se mueve para que encaje con un relato. Una prueba compara cada cifra de estos textos con el cielo calculado."),
    ("Hours by the sun", "Horas según el Sol", "Times are those of the place’s own noon, not of today’s time zones. Dates before 15 October 1582 are in the Julian calendar.", "Las horas son las del mediodía de cada lugar, no las de los husos de hoy. Las fechas anteriores al 15 de octubre de 1582 están en el calendario juliano."),
    ("What is left out", "Lo que falta", "Weather, hills and buildings are not in the model, nor are meteors and exploding stars. Where a record tells of such things we mark the place and draw nothing.", "El modelo no incluye el tiempo, los montes ni los edificios, ni tampoco los meteoros y las estrellas que estallan. Donde un registro habla de ellos, marcamos el lugar y no dibujamos nada."),
    ("What a match proves", "Qué prueba una coincidencia", "A matching sky shows that a record can be true and when. It never shows that the sky caused what people did, and it does not test what they believed.", "Un cielo que coincide muestra que un registro puede ser cierto y cuándo. Nunca muestra que el cielo causara lo que la gente hizo, ni pone a prueba lo que creía."),
]

def page(ctx, found):
    version = stamp(VERSION_OF()); css = stamp([ROOT / "assets/css/observatory.css", ROOT / "assets/css/through.css"]); data = stamp([DATA])
    files = json.dumps({"imports": {f"./assets/js/observatory/{p.name}": f"./assets/js/observatory/{p.name}?v={version}" for p in SCRIPTS}})
    rail = "".join(f'<li><a href="#{r["id"]}" data-case="{r["id"]}"><b>{two(r["year"])}</b><span>{two(r["title"])}</span></a></li>' for r in found)
    return f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Sky Through Time | Our Atrocities</title><link rel="icon" href="assets/img/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="assets/img/favicon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="assets/img/apple-touch-icon.png">{ctx["seo"]("Sky Through Time", "Old records held against the computed sky: what an eclipse, a new star or a pole star can prove, and what it cannot.", "sky-through-time.html")}<link rel="stylesheet" href="assets/css/research.css?v={ctx["version"]}"><link rel="stylesheet" href="assets/css/observatory.css?v={css}"><link rel="stylesheet" href="assets/css/through.css?v={css}"><script type="importmap">{files}</script></head>
<body class="observatory through"><!-- Written by scripts/build_through.py. Edit that file, not this one. --><a class="skip" href="#tt-panel">Skip to content</a>{ctx["header"]("")}
<main id="main" class="ob tt"><header class="tt-head"><h1>{es("Sky Through Time", "El cielo a través del tiempo")}</h1><p>{es("Eleven old records, held against the real sky of their day.", "Once registros antiguos, frente al cielo real de su día.")}</p></header>
<nav class="tt-rail" aria-label="Records" data-es-label="Registros"><ol>{rail}</ol></nav>
<div class="tt-room"><section class="ob-stage tt-stage" id="tt-stage" data-v="?v={data}" aria-label="The computed sky" data-es-label="El cielo calculado">
<div class="ob-view" id="tt-view" tabindex="0" role="application" aria-describedby="tt-help" aria-label="The sky" data-es-label="El cielo"></div>
<div class="tt-now"><p id="tt-at"></p><p id="tt-place"></p><p id="tt-basis"><span></span> <span></span></p><p id="tt-doubt" hidden></p></div>
<div class="tt-acts"><button type="button" id="tt-back" hidden>{es("Back to the event", "Volver al suceso")}</button><button type="button" id="tt-near" aria-pressed="false">{es("Look closer", "Ver de cerca")}</button></div>
<div class="tt-foot"><dl id="tt-numbers"></dl><div class="tt-time"><button type="button" id="tt-play" {label("Let it happen", "Dejar que ocurra")}>{icon("play")}</button><input type="range" id="tt-slide" min="0" max="1" value="0" step="any" aria-label="Time" data-es-label="Tiempo"></div></div>
{loading("Computing the sky of the record", "Calculando el cielo del registro", "tt-stage")}
<p class="ob-status" id="tt-status" role="status" hidden></p><p class="ob-sr" id="tt-tell" aria-live="polite"></p><noscript><p class="ob-status">The moving sky needs JavaScript. The records, what they can prove and their sources can be read without it.</p></noscript></section>
<div class="tt-panel" id="tt-panel" tabindex="-1">{"".join(map(case, found))}</div></div>
<div class="ob-below"><section aria-labelledby="tt-h-how"><h2 id="tt-h-how">{es("How to read a match", "Cómo leer una coincidencia")}</h2><dl class="ob-trust">{"".join(f"<div><dt>{es(a, b)}</dt><dd>{es(c, d)}</dd></div>" for a, b, c, d in HOW)}</dl>
<p id="tt-help">{es("Move the slider to go through the event, or press play. Drag the sky to look around; scroll, pinch, or use plus and minus to come closer. With a keyboard: arrows to turn, space to let it happen.", "Mueve el control para recorrer el suceso o pulsa reproducir. Arrastra el cielo para mirar alrededor; usa la rueda, dos dedos o más y menos para acercarte. Con teclado: flechas para girar, espacio para dejar que ocurra.")}</p>
<p>{es("The accuracy of the model, the star catalogue and the credits are explained in ", "La precisión del modelo, el catálogo de estrellas y los créditos se explican en ")}<a href="observatory.html#ob-h-trust">{es("the Living Sky", "el Cielo Vivo")}</a>{es(". No historian or astronomer has reviewed this page yet.", ". Ningún historiador ni astrónomo ha revisado todavía esta página.")}</p></section>
<p class="ob-foot"><a href="observatory.html">{es("The Celestial Observatory", "El Observatorio Celeste")}</a> <a href="two-skies.html">{es("Two Skies", "Dos cielos")}</a> <a href="sky-lessons.html">{es("Sky Lessons", "Lecciones del cielo")}</a> <a href="sacred-sky.html">{es("The Sacred Sky", "El cielo sagrado")}</a> <a href="age-of-discovery.html">{es("Age of Discovery", "La era de los descubrimientos")}</a> <a href="beyond-earth.html">{es("Beyond Earth", "Más allá de la Tierra")}</a> <a href="museum/galileo.html">{es("Film: Galileo and the moving earth", "Película: Galileo y la Tierra que se mueve")}</a> <a href="sky-and-power.html">{es("The Sky and Power", "El cielo y el poder")}</a> <a href="methodology.html">{es("How we weigh evidence", "Cómo evaluamos las pruebas")}</a> <a href="celestial-codex.html">{es("Celestial Codex", "Códice Celeste")}</a> <a href="celestial-sanctuary.html">{es("Celestial Sanctuary", "Santuario Celeste")}</a> <label>Language / Idioma <select id="tt-lang"><option value="en">English</option><option value="es">Español</option></select></label></p></div></main>{ctx["footer"]}
<script defer src="assets/js/research-tools.js?v={ctx["version"]}"></script><script defer src="assets/js/shared-navigation.js?v={ctx["version"]}"></script><script type="module" src="assets/js/observatory/through.js?v={version}"></script></body></html>'''

def search_index():
    """For Theia: the page and its records."""
    out = [{"name": "Sky Through Time", "es": "El cielo a través del tiempo", "find": "historical eclipses old records ancient sky evidence registros eclipses históricos pruebas", "url": "sky-through-time.html"}]
    return out + [{"name": r["title"]["en"], "es": r["title"]["es"], "find": f'{r["year"]["en"]} {r["place"]["en"]} {r["place"]["es"]} {r["story"]["en"]}', "url": f'sky-through-time.html#{r["id"]}'} for r in records()]

def write(ctx):
    found = records(); (ROOT / "sky-through-time.html").write_text(page(ctx, found), encoding="utf-8"); return found
