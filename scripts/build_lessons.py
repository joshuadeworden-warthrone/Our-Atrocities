"""Write Sky Lessons: sky-lessons.html, six guided lessons under the computed sky.

Every lesson of data/observatory/lessons.json stands in the page as plain HTML, with each step, each possible answer, what it shows and its sources. assets/js/observatory/sky-lessons.js brings the sky and leads through the steps.
docs/observatory.md explains the data. scripts/build_observatory.py runs this.
"""
import json
from build_observatory import ROOT, SCRIPTS, VERSION_OF, e_, es, label, loading, stamp, two

DATA = ROOT / "data/observatory/lessons.json"

def lessons():
    found = json.loads(DATA.read_text(encoding="utf-8")); seen = set()
    for x in found:
        stop = lambda why: (_ for _ in ()).throw(SystemExit(f"data/observatory/lessons.json: {x['id']} {why}"))
        if x["id"] in seen: stop("has a name that is taken")
        seen.add(x["id"]); words = [x["title"], x["learn"], x["outside"], x["place"]] + [m["name"] for m in x["more"]] + [s["for"] for s in x["sources"]]
        for s in x["steps"]:
            words += [s["say"]] + [r["name"] for r in s.get("rows", [])] + ([t for o in s["options"] for t in (o["text"], o["reply"])] if "ask" in s["goal"] else [s["after"]])
            if "ask" in s["goal"] and not 0 <= s["goal"]["ask"] < len(s["options"]): stop("has a question without a right answer")
        if not all(t.get("en") and t.get("es") for t in words): stop("lacks a text in one language")
        if not x["sources"] or not all(s["url"].startswith("https://") for s in x["sources"]): stop("has no source")
        for m in x["more"]:
            if not (ROOT / m["url"].split("#")[0]).exists(): stop(f"leads to {m['url']}, which is not there")
    return found

def step(s):
    if "ask" in s["goal"]:
        rest = '<ul class="ls-replies">' + "".join(f'<li{" class=right" if i == s["goal"]["ask"] else ""}><b>{two(o["text"])}</b> {two(o["reply"])}</li>' for i, o in enumerate(s["options"])) + "</ul>"
    else: rest = f'<p>{two(s["after"])}</p>'
    return f'<li><p class="ls-say">{two(s["say"])}</p><div class="ls-after">{rest}</div></li>'

def case(x):
    sources = "".join(f'<li><a href="{e_(s["url"])}" rel="noopener" lang="en">{e_(s["title"])}</a>, {e_(s["who"])}. {two(s["for"])}.</li>' for s in x["sources"])
    return f'''<article class="tt-case" id="case-{x["id"]}" aria-labelledby="tt-h-{x["id"]}"><p class="tt-where">{es(f"{two_('en', x)}, about {x['minutes']} minutes", f"{two_('es', x)}, unos {x['minutes']} minutos")}</p><h2 id="tt-h-{x["id"]}">{two(x["title"])}</h2><p>{two(x["learn"])}</p>
<ol class="ls-steps">{"".join(map(step, x["steps"]))}</ol>
<div class="ls-end"><h3>{es("Now try it outside", "Ahora pruébalo al aire libre")}</h3><p>{two(x["outside"])}</p><h3>{es("Go on from here", "Sigue desde aquí")}</h3><ul class="ls-more">{"".join(f'<li><a href="{e_(m["url"])}">{two(m["name"])}</a></li>' for m in x["more"])}</ul></div>
<details><summary>{es("Sources", "Fuentes")}</summary><ul>{sources}</ul></details></article>'''
two_ = lambda lang, x: x["place"][lang]

HOW = [
    ("You do it, then we explain", "Primero tú, luego la explicación", "Each step asks you to find, move or decide something. The explanation comes after. If you are stuck, “Show me” does the step for you. There is no score.", "Cada paso te pide encontrar, mover o decidir algo. La explicación viene después. Si te atascas, «Muéstrame» hace el paso por ti. No hay puntuación."),
    ("The sky answers", "Responde el cielo", "A step is done when the computed sky says so, from the same orbits and star catalogue as the Living Sky. A test solves every step of every lesson.", "Un paso está hecho cuando lo dice el cielo calculado, con las mismas órbitas y el mismo catálogo de estrellas que el Cielo Vivo. Una prueba resuelve cada paso de cada lección."),
    ("Hours by the sun", "Horas según el Sol", "Hours here follow the average sun at the place, so that noon is close to the middle of the day. A clock on the wall can differ by an hour or more.", "Las horas siguen aquí al Sol medio del lugar, para que el mediodía caiga cerca de la mitad del día. Un reloj de pared puede diferir en una hora o más."),
    ("Your steps are not kept", "Tus pasos no se guardan", "How far you have come lasts until you close the page. This browser remembers only which lessons you finished, and when. You can turn that off below. Nothing is sent.", "Hasta dónde has llegado dura lo que esté abierta la página. Este navegador solo recuerda qué lecciones terminaste y cuándo. Puedes desactivarlo abajo. No se envía nada."),
]

def page(ctx, found):
    version = stamp(VERSION_OF()); sheets = ("observatory", "through", "sky-lessons"); css = stamp([ROOT / f"assets/css/{n}.css" for n in sheets]); say = "Six short lessons under a computed sky: find north, tell a planet from a star, read the moon, and question an old eclipse record."
    files = json.dumps({"imports": {f"./assets/js/observatory/{p.name}": f"./assets/js/observatory/{p.name}?v={version}" for p in SCRIPTS}})
    rail = "".join(f'<li><a href="#{x["id"]}" data-case="{x["id"]}"><b>{two(x["title"])}</b><span class="ls-far">{es(f"{len(x["steps"])} steps", f"{len(x["steps"])} pasos")}</span></a></li>' for x in found)
    return f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Sky Lessons | Our Atrocities</title><link rel="icon" href="assets/img/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="assets/img/favicon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="assets/img/apple-touch-icon.png">{ctx["seo"]("Sky Lessons", say, "sky-lessons.html")}<link rel="stylesheet" href="assets/css/research.css?v={ctx["version"]}"><link rel="stylesheet" href="assets/css/learned.css?v={ctx["version"]}">{"".join(f'<link rel="stylesheet" href="assets/css/{n}.css?v={css}">' for n in sheets)}<script type="importmap">{files}</script></head>
<body class="observatory through sky-lessons"><!-- Written by scripts/build_lessons.py. Edit that file, not this one. --><a class="skip" href="#tt-panel">Skip to content</a>{ctx["header"]("")}
<main id="main" class="ob tt"><header class="tt-head"><h1>{es("Sky Lessons", "Lecciones del cielo")}</h1><p>{es("Six short lessons. You find it, the sky answers.", "Seis lecciones breves. Tú lo encuentras, el cielo responde.")}</p></header>
<nav class="tt-rail" aria-label="Lessons" data-es-label="Lecciones"><ol>{rail}</ol></nav>
<div class="tt-room"><section class="ob-stage tt-stage" id="tt-stage" data-v="?v={stamp([DATA])}" aria-label="The lesson and its sky" data-es-label="La lección y su cielo">
<div class="ls-top"><p id="ls-count"></p><div id="ls-now" aria-live="polite"></div></div>
<div class="ls-sky"><div class="ob-view" id="tt-view" tabindex="0" role="application" aria-describedby="tt-help" {label("The sky of this lesson", "El cielo de esta lección").split(" title=")[0]}></div><p class="ls-at" id="ls-at"></p><button type="button" id="ls-look" hidden>{es("Reset view", "Vista inicial")}</button><i class="ls-aim" id="ls-aim" aria-hidden="true"></i></div>
<div class="ls-deck"><dl id="ls-numbers"></dl><label id="ls-slide" hidden><span id="ls-what"></span><input type="range" id="tt-slide"></label><div id="ls-options" role="group" {label("Answers", "Respuestas").split(" title=")[0]}></div>
<div class="ls-row"><button type="button" id="ls-before">{es("Back", "Atrás")}</button><button type="button" id="ls-show">{es("Show me", "Muéstrame")}</button><button type="button" id="ls-next">{es("Next step", "Paso siguiente")}</button></div></div>
{loading("Setting the lesson’s sky", "Preparando el cielo de la lección", "tt-stage")}
<p class="ob-status" id="tt-status" role="status" hidden></p><noscript><p class="ob-status">The moving sky needs JavaScript. Every step, answer and source can be read without it.</p></noscript></section>
<div class="tt-panel" id="tt-panel" tabindex="-1">{"".join(map(case, found))}</div></div>
<div class="ob-below"><section aria-labelledby="tt-h-how"><h2 id="tt-h-how">{es("How the lessons work", "Cómo funcionan las lecciones")}</h2><dl class="ob-trust">{"".join(f"<div><dt>{es(a, b)}</dt><dd>{es(c, d)}</dd></div>" for a, b, c, d in HOW)}</dl><div data-learned-box></div>
<p id="tt-help">{es("Drag to look around. Scroll, pinch, or use plus and minus to come closer. Tap a star to choose it. With a keyboard: arrows to look around, Enter to choose what stands in the ring in the middle.", "Arrastra para mirar alrededor. Usa la rueda, dos dedos o más y menos para acercarte. Toca una estrella para elegirla. Con teclado: flechas para mirar alrededor, Intro para elegir lo que está en el anillo del centro.")}</p>
<p>{es("The constellation lines are today’s Western ones. The accuracy of the model and the credits are explained in ", "Las líneas de las constelaciones son las occidentales de hoy. La precisión del modelo y los créditos se explican en ")}<a href="observatory.html#ob-h-trust">{es("the Living Sky", "el Cielo Vivo")}</a>{es(". No teacher or astronomer has reviewed these lessons yet.", ". Ningún docente ni astrónomo ha revisado todavía estas lecciones.")}</p></section>
<p class="ob-foot"><a href="observatory.html">{es("The Celestial Observatory", "El Observatorio Celeste")}</a> <a href="sky-laboratory.html">{es("The Sky Laboratory", "El laboratorio del cielo")}</a> <a href="celestial-globe.html">{es("The Celestial Globe", "El globo celeste")}</a> <a href="sky-through-time.html">{es("Sky Through Time", "El cielo a través del tiempo")}</a> <a href="two-skies.html">{es("Two Skies", "Dos cielos")}</a> <a href="sacred-sky.html">{es("The Sacred Sky", "El cielo sagrado")}</a> <a href="age-of-discovery.html">{es("Age of Discovery", "La era de los descubrimientos")}</a> <a href="beyond-earth.html">{es("Beyond Earth", "Más allá de la Tierra")}</a> <a href="celestial-codex.html">{es("Celestial Codex", "Códice Celeste")}</a> <a href="celestial-sanctuary.html">{es("Celestial Sanctuary", "Santuario Celeste")}</a> <a href="teachers.html">{es("For teachers", "Para docentes")}</a> <a href="sky-and-power.html">{es("The Sky and Power", "El cielo y el poder")}</a></p></div></main>{ctx["footer"]}
<script defer src="assets/js/research-tools.js?v={ctx["version"]}"></script><script defer src="assets/js/learned.js?v={ctx["version"]}"></script><script defer src="assets/js/sky-learned.js?v={ctx["version"]}"></script><script defer src="assets/js/shared-navigation.js?v={ctx["version"]}"></script><script type="module" src="assets/js/observatory/sky-lessons.js?v={version}"></script></body></html>'''

def search_index():
    """For Theia: the page and its lessons."""
    out = [{"name": "Sky Lessons", "es": "Lecciones del cielo", "find": "guided astronomy lessons learn the sky beginner course lecciones guiadas de astronomía aprender el cielo principiantes curso", "url": "sky-lessons.html"}]
    return out + [{"name": x["title"]["en"], "es": x["title"]["es"], "find": f'lesson lección {x["learn"]["en"]} {x["learn"]["es"]}', "url": f'sky-lessons.html#{x["id"]}'} for x in lessons()]

def write(ctx):
    found = lessons(); (ROOT / "sky-lessons.html").write_text(page(ctx, found), encoding="utf-8"); return found
