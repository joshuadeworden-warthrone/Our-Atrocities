"""Write Two Skies: two-skies.html, the heavens of two dates side by side.

Every pair of data/observatory/pairs.json stands in the page as plain HTML, with what changed, what did not, what is unsure and its sources. assets/js/observatory/two-skies.js brings the two skies.
docs/observatory.md explains the data. scripts/build_observatory.py runs this.
"""
import json
from build_observatory import ROOT, SCRIPTS, VERSION_OF, e_, es, icon, label, loading, stamp, two

DATA = ROOT / "data/observatory/pairs.json"

def pairs():
    found = json.loads(DATA.read_text(encoding="utf-8")); seen = set()
    for p in found:
        stop = lambda why: (_ for _ in ()).throw(SystemExit(f"data/observatory/pairs.json: {p['id']} {why}"))
        if p["id"] in seen or p["id"] == "own": stop("has a name that is taken")
        seen.add(p["id"])
        for t in [p[k] for k in ("when", "title", "ask", "changed", "same", "unsure")] + [r["name"] for r in p["rows"]] + [s["for"] for s in p["sources"]] + [x for s in p["sides"] for x in (s["label"], s["place"])]:
            if not (t.get("en") and t.get("es")): stop("lacks a text in one language")
        if len(p["sides"]) != 2 or not p["rows"] or not all(len(r["expect"]) == 2 for r in p["rows"]): stop("needs two skies and a number for each")
        if not p["sources"] or not all(s["url"].startswith("https://") for s in p["sources"]): stop("has no source")
    return found

def case(p):
    sources = "".join(f'<li><a href="{e_(s["url"])}" rel="noopener" lang="en">{e_(s["title"])}</a>, {e_(s["who"])}. {two(s["for"])}.</li>' for s in p["sources"])
    return f'''<article class="tt-case" id="case-{p["id"]}" aria-labelledby="tt-h-{p["id"]}"><p class="tt-where">{two(p["when"])}</p><h2 id="tt-h-{p["id"]}">{two(p["title"])}</h2><p class="ts-ask">{two(p["ask"])}</p>
<h3>{es("What changed", "Qué cambió")}</h3><p>{two(p["changed"])}</p><h3>{es("What did not", "Qué no cambió")}</h3><p>{two(p["same"])}</p><h3>{es("How sure this is", "Hasta qué punto es seguro")}</h3><p>{two(p["unsure"])}</p>
<details><summary>{es("Sources", "Fuentes")}</summary><ul>{sources}</ul></details></article>'''

def fields(i, en, sp):
    n = lambda k: f'id="ts-f-{k}-{i}"'
    return f'''<fieldset><legend>{es(en, sp)}</legend><label>{es("Place", "Lugar")}<select {n("place")}></select></label><div class="ts-date"><label>{es("Day", "Día")}<input {n("day")} type="number" min="1" max="31" inputmode="numeric"></label><label>{es("Month", "Mes")}<select {n("month")}></select></label></div>
<div class="ts-year"><label>{es("Year", "Año")}<input {n("year")} type="number" min="1" max="3000" inputmode="numeric"></label><label>{es("Era", "Era")}<select {n("era")}><option value="ce" data-es="d. C.">CE</option><option value="bce" data-es="a. C.">BCE</option></select></label><label>{es("Time", "Hora")}<input {n("time")} type="time"></label></div></fieldset>'''

OWN = f'''<article class="tt-case" id="case-own" aria-labelledby="tt-h-own" hidden><h2 id="tt-h-own">{es("Your own two skies", "Tus propios dos cielos")}</h2><p>{es("The night you were born beside tonight. Your grandmother’s village beside yours. Choose any two moments between 3000 BCE and the year 3000. Nothing you enter is stored or sent. It only goes into this page’s address, so be aware of that if you share the link.", "La noche en que naciste junto a esta noche. El pueblo de tu abuela junto al tuyo. Elige dos momentos cualesquiera entre el 3000 a. C. y el año 3000. Nada de lo que escribes se guarda ni se envía. Solo pasa a la dirección de esta página, así que tenlo en cuenta si compartes el enlace.")}</p>
<form id="ts-form" novalidate>{fields(0, "Left sky", "Cielo izquierdo")}{fields(1, "Right sky", "Cielo derecho")}<p id="ts-f-say" role="alert"></p><button class="btn primary">{es("Show these skies", "Mostrar estos cielos")}</button></form></article>'''

HOW = [
    ("Two skies, one engine", "Dos cielos, un motor", "Both come from the same orbits and star catalogue as the Living Sky. A test compares every number in these pairs with the computed sky.", "Los dos salen de las mismas órbitas y del mismo catálogo de estrellas que el Cielo Vivo. Una prueba compara cada cifra de estas parejas con el cielo calculado."),
    ("Calendars and clocks", "Calendarios y relojes", "Dates before 15 October 1582 are in the Julian calendar, as in old records. Hours before 1900 are the sun’s own at the place. Later ones are clock time.", "Las fechas anteriores al 15 de octubre de 1582 están en el calendario juliano, como en los registros antiguos. Las horas anteriores a 1900 son las del Sol en el lugar. Las posteriores son las del reloj."),
    ("The farther back, the less sure", "Cuanto más atrás, menos seguro", "The earth’s turning has slowed unevenly. For old dates the hour can be wrong by minutes, and around 2500 BCE by well over an hour. The page writes this beside the date. Which stars stand together is far better known.", "El giro de la Tierra se ha frenado de manera desigual. En fechas antiguas la hora puede fallar en minutos, y hacia el 2500 a. C. en bastante más de una hora. La página lo escribe junto a la fecha. Qué estrellas están juntas se conoce mucho mejor."),
    ("What is left out", "Lo que falta", "Hills, buildings, weather, dust and city lights. The lines between the stars are the Western figures used today, on both sides, whatever the people of the time drew.", "Montes, edificios, tiempo, polvo y luces de ciudad. Las líneas entre las estrellas son las figuras occidentales de hoy, en los dos lados, dibujara lo que dibujara la gente de la época."),
]

def page(ctx, found):
    version = stamp(VERSION_OF()); sheets = ("observatory", "through", "two-skies"); css = stamp([ROOT / f"assets/css/{n}.css" for n in sheets]); say = "Put the heavens of two dates side by side: the pole star of the pyramids and ours, the ten days of 1582, or two nights of your own."
    files = json.dumps({"imports": {f"./assets/js/observatory/{p.name}": f"./assets/js/observatory/{p.name}?v={version}" for p in SCRIPTS}})
    entry = lambda id, when, title: f'<li><a href="#{id}" data-case="{id}"><b>{when}</b><span>{title}</span></a></li>'
    rail = "".join(entry(p["id"], two(p["when"]), two(p["title"])) for p in found) + entry("own", es("Your own", "Los tuyos"), es("Choose any two nights", "Elige dos noches"))
    half = lambda i, en, sp: f'''<div class="ts-half"><div class="ob-view" id="ts-view-{i}" tabindex="0" role="application" aria-describedby="tt-help" {label(en, sp).split(" title=")[0]}></div><div class="ts-now" id="ts-now-{i}"><p class="ts-at" id="ts-at-{i}"></p><p id="ts-place-{i}"></p><p class="ts-doubt" id="ts-doubt-{i}" hidden></p></div><dl id="ts-numbers-{i}"></dl></div>'''
    return f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Two Skies | Our Atrocities</title><link rel="icon" href="assets/img/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="assets/img/favicon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="assets/img/apple-touch-icon.png">{ctx["seo"]("Two Skies", say, "two-skies.html")}<link rel="stylesheet" href="assets/css/research.css?v={ctx["version"]}">{"".join(f'<link rel="stylesheet" href="assets/css/{n}.css?v={css}">' for n in sheets)}<script type="importmap">{files}</script></head>
<body class="observatory through two-skies"><!-- Written by scripts/build_two_skies.py. Edit that file, not this one. --><a class="skip" href="#tt-panel">Skip to content</a>{ctx["header"]("")}
<main id="main" class="ob tt"><header class="tt-head"><h1>{es("Two Skies", "Dos cielos")}</h1><p>{es("The heavens of two dates, side by side.", "El cielo de dos fechas, uno junto a otro.")}</p></header>
<nav class="tt-rail" aria-label="Pairs of skies" data-es-label="Parejas de cielos"><ol>{rail}</ol></nav>
<div class="tt-room"><section class="ob-stage tt-stage" id="tt-stage" data-v="?v={stamp([DATA])}" aria-label="Two computed skies" data-es-label="Dos cielos calculados">
{half(0, "Left sky", "Cielo izquierdo")}{half(1, "Right sky", "Cielo derecho")}
<div class="ts-foot"><div class="tt-time"><button type="button" id="tt-play" {label("Turn both skies", "Girar los dos cielos")}>{icon("play")}</button><input type="range" id="tt-slide" min="-360" max="360" value="0" step="any" aria-label="Turn both skies, up to six hours back or forward" data-es-label="Girar los dos cielos, hasta seis horas atrás o adelante"></div><button type="button" id="tt-back" hidden>{es("Start again", "Volver al inicio")}</button><button type="button" id="ts-link" aria-pressed="true">{es("Move together", "Mover juntos")}</button></div>
{loading("Computing two skies", "Calculando dos cielos", "tt-stage")}
<p class="ob-status" id="tt-status" role="status" hidden></p><p class="ob-sr" id="tt-tell" aria-live="polite"></p><noscript><p class="ob-status">The moving skies need JavaScript. What changed between them, and the sources, can be read without it.</p></noscript></section>
<div class="tt-panel" id="tt-panel" tabindex="-1">{"".join(map(case, found))}{OWN}
<section class="ts-both" aria-labelledby="ts-h-both"><h3 id="ts-h-both">{es("Both skies in words", "Los dos cielos en palabras")}</h3><table><thead><tr><td></td><th scope="col" id="ts-col-0"></th><th scope="col" id="ts-col-1"></th></tr></thead><tbody id="ts-glance"></tbody></table></section></div></div>
<div class="ob-below"><section aria-labelledby="tt-h-how"><h2 id="tt-h-how">{es("How to compare two skies", "Cómo comparar dos cielos")}</h2><dl class="ob-trust">{"".join(f"<div><dt>{es(a, b)}</dt><dd>{es(c, d)}</dd></div>" for a, b, c, d in HOW)}</dl>
<p id="tt-help">{es("Drag one sky and the other follows, until you switch off “Move together”. The slider turns both through the night. Scroll, pinch, or use plus and minus to come closer. With a keyboard: arrows to look around, space to let both turn.", "Arrastra un cielo y el otro lo sigue, hasta que desactives «Mover juntos». El control gira los dos a lo largo de la noche. Usa la rueda, dos dedos o más y menos para acercarte. Con teclado: flechas para mirar alrededor, espacio para que giren los dos.")}</p>
<p>{es("The accuracy of the model and the credits are explained in ", "La precisión del modelo y los créditos se explican en ")}<a href="observatory.html#ob-h-trust">{es("the Living Sky", "el Cielo Vivo")}</a>{es(". No historian or astronomer has reviewed this page yet.", ". Ningún historiador ni astrónomo ha revisado todavía esta página.")}</p></section>
<p class="ob-foot"><a href="observatory.html">{es("The Celestial Observatory", "El Observatorio Celeste")}</a> <a href="sky-through-time.html">{es("Sky Through Time", "El cielo a través del tiempo")}</a> <a href="sacred-sky.html">{es("The Sacred Sky", "El cielo sagrado")}</a> <a href="age-of-discovery.html">{es("Age of Discovery", "La era de los descubrimientos")}</a> <a href="sky-lessons.html">{es("Sky Lessons", "Lecciones del cielo")}</a> <a href="celestial-globe.html">{es("The Celestial Globe", "El globo celeste")}</a> <a href="sky-laboratory.html">{es("The Sky Laboratory", "El laboratorio del cielo")}</a> <a href="beyond-earth.html">{es("Beyond Earth", "Más allá de la Tierra")}</a> <a href="celestial-codex.html">{es("Celestial Codex", "Códice Celeste")}</a> <a href="celestial-sanctuary.html">{es("Celestial Sanctuary", "Santuario Celeste")}</a> <a href="sky-and-power.html">{es("The Sky and Power", "El cielo y el poder")}</a> <a href="methodology.html">{es("How we weigh evidence", "Cómo evaluamos las pruebas")}</a> <label>Language / Idioma <select id="tt-lang"><option value="en">English</option><option value="es">Español</option></select></label></p></div></main>{ctx["footer"]}
<script defer src="assets/js/research-tools.js?v={ctx["version"]}"></script><script defer src="assets/js/shared-navigation.js?v={ctx["version"]}"></script><script type="module" src="assets/js/observatory/two-skies.js?v={version}"></script></body></html>'''

def search_index():
    """For Theia: the page and its pairs."""
    out = [{"name": "Two Skies", "es": "Dos cielos", "find": "compare two dates skies side by side ancient sky then and now comparar dos fechas cielo antiguo antes y ahora", "url": "two-skies.html"}]
    return out + [{"name": p["title"]["en"], "es": p["title"]["es"], "find": f'{p["when"]["en"]} {p["when"]["es"]} {p["sides"][0]["place"]["en"]} {p["sides"][0]["place"]["es"]} {p["changed"]["en"]}', "url": f'two-skies.html#{p["id"]}'} for p in pairs()]

def write(ctx):
    found = pairs(); (ROOT / "two-skies.html").write_text(page(ctx, found), encoding="utf-8"); return found
