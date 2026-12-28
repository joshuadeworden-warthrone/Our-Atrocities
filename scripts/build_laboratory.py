"""Write the Sky Laboratory: sky-laboratory.html, eight experiments to be changed by hand.

Every question, task, answer and source of data/observatory/experiments.json stands in the page as plain HTML. assets/js/observatory/laboratory.js brings the experiments.
docs/observatory.md explains the data. scripts/build_observatory.py runs this.
"""
import json
from build_observatory import ROOT, SCRIPTS, VERSION_OF, e_, es, icon, label, loading, stamp, two

DATA = ROOT / "data/observatory/experiments.json"

def experiments():
    found = json.loads(DATA.read_text(encoding="utf-8")); seen = set()
    for x in found:
        stop = lambda why: (_ for _ in ()).throw(SystemExit(f"data/observatory/experiments.json: {x['id']} {why}"))
        if x["id"] in seen: stop("stands there twice")
        seen.add(x["id"])
        words = [x[k] for k in ("title", "topic", "ask", "found", "how", "price", "limit")] + x["guesses"] + [t["text"] for t in x["tasks"]] + [q["name"] for q in x["sliders"] + x.get("choices", []) + x.get("toggles", []) + x["more"]] + [s["for"] for s in x["sources"]]
        if not all(t.get("en") and t.get("es") for t in words): stop("lacks a text in one language")
        if len(x["tasks"]) != 3 or not 0 <= x["right"] < len(x["guesses"]): stop("needs three tasks and a right answer")
        if not x["sources"] or not all(s["url"].startswith("https://") for s in x["sources"]): stop("has no source")
        for m in x["more"]:
            if not (ROOT / m["url"].split("#")[0]).exists(): stop(f"points to {m['url']}, which is not there")
    return found

def case(x):
    sources = "".join(f'<li><a href="{e_(s["url"])}" rel="noopener" lang="en">{e_(s["title"])}</a>, {e_(s["who"])}: {two(s["for"])}.</li>' for s in x["sources"])
    guesses = "".join(f'<label><input type="radio" name="g-{x["id"]}" value="{i}">{two(g)}</label>' for i, g in enumerate(x["guesses"]))
    tasks = "".join(f'<li>{two(t["text"])} <span class="lab-state"></span></li>' for t in x["tasks"])
    part = lambda en, sp, k: f'<h3>{es(en, sp)}</h3><p>{two(x[k])}</p>'
    return f'''<article class="tt-case" id="case-{x["id"]}" aria-labelledby="tt-h-{x["id"]}"><p class="tt-where">{two(x["topic"])}</p><h2 id="tt-h-{x["id"]}">{two(x["title"])}</h2>
<fieldset class="lab-guess"><legend>{two(x["ask"])}</legend>{guesses}</fieldset><h3>{es("Now try it", "Ahora pruébalo")}</h3><ol class="lab-tasks">{tasks}</ol>
<details class="lab-answer" open><summary>{es("What the experiment shows", "Lo que muestra el experimento")}</summary><p class="lab-verdict" hidden></p><p>{two(x["found"])}</p></details>
{part("How people found out", "Cómo se supo", "how")}{part("Power and price", "Poder y precio", "price")}{part("What this leaves out", "Lo que esto omite", "limit")}<ul class="ad-more">{"".join(f"""<li><a href="{e_(m["url"])}">{two(m["name"])}</a></li>""" for m in x["more"])}</ul>
<details><summary>{es("Sources", "Fuentes")}</summary><ul>{sources}</ul></details></article>'''

HOW = [
    ("Guess first", "Primero, adivina", "Pick an answer before you touch anything. Being wrong is the useful part: the experiment then has something to show you. Your guess stays on this page and is gone when you close it.", "Elige una respuesta antes de tocar nada. Equivocarse es lo útil: así el experimento tiene algo que enseñarte. Tu respuesta se queda en esta página y desaparece al cerrarla."),
    ("Then break it", "Después, rómpelo", "Every control can be turned to values that nature does not offer: an upright earth, a flat path of the moon, a sun twice as heavy. What disappears tells you what the cause was.", "Cada control admite valores que la naturaleza no ofrece: una Tierra derecha, un camino plano de la Luna, un Sol dos veces más pesado. Lo que desaparece te dice cuál era la causa."),
    ("Models, not the sky", "Modelos, no el cielo", "These are simple models, reckoned as you move the controls. Each says what it leaves out. For the sky as it really was on a date, use the Living Sky.", "Son modelos sencillos, calculados mientras mueves los controles. Cada uno dice lo que omite. Para el cielo tal como fue en una fecha, usa el Cielo Vivo."),
    ("Checked", "Comprobado", "The numbers in the texts are tested against the code that draws the pictures, and so is every task, so that each can be solved. No astronomer or historian has reviewed this page yet.", "Las cifras de los textos se comprueban con el mismo código que dibuja las imágenes, y también cada tarea, para que todas tengan solución. Ningún astrónomo ni historiador ha revisado todavía esta página."),
]

def page(ctx, found):
    version = stamp(VERSION_OF()); css = stamp([ROOT / f"assets/css/{n}.css" for n in ("observatory", "through", "discovery", "laboratory")]); say = "Eight experiments to change by hand: take summer away, throw a planet, build a telescope, read what a star is made of. Guess first, then try."
    files = json.dumps({"imports": {f"./assets/js/observatory/{p.name}": f"./assets/js/observatory/{p.name}?v={version}" for p in SCRIPTS}})
    rail = "".join(f'<li><a href="#{x["id"]}" data-case="{x["id"]}"><b>{two(x["title"])}</b><span>{two(x["topic"])}</span></a></li>' for x in found)
    return f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>The Sky Laboratory | Our Atrocities</title><link rel="icon" href="assets/img/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="assets/img/favicon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="assets/img/apple-touch-icon.png">{ctx["seo"]("The Sky Laboratory", say, "sky-laboratory.html")}<link rel="stylesheet" href="assets/css/research.css?v={ctx["version"]}">{"".join(f'<link rel="stylesheet" href="assets/css/{n}.css?v={css}">' for n in ("observatory", "through", "discovery", "laboratory"))}<script type="importmap">{files}</script></head>
<body class="observatory through laboratory"><!-- Written by scripts/build_laboratory.py. Edit that file, not this one. --><a class="skip" href="#tt-panel">Skip to content</a>{ctx["header"]("")}
<main id="main" class="ob tt"><header class="tt-head"><h1>{es("The Sky Laboratory", "El laboratorio del cielo")}</h1><p>{es("Eight experiments. Guess first, then try.", "Ocho experimentos. Primero adivina, luego prueba.")}</p></header>
<nav class="tt-rail" aria-label="Experiments" data-es-label="Experimentos"><ol>{rail}</ol></nav>
<div class="tt-room"><section class="ob-stage tt-stage" id="tt-stage" data-v="?v={stamp([DATA])}" aria-label="The experiment" data-es-label="El experimento">
<div class="lab-top"><p id="lab-count"></p><p id="lab-now"></p></div>
<div class="ob-view" id="tt-view" role="img" aria-label="Drawing of the experiment. Its readings follow as numbers." data-es-label="Dibujo del experimento. Sus lecturas siguen en cifras."></div>
<div class="lab-deck"><dl id="tt-numbers"></dl><div id="lab-sliders"></div><div class="lab-row"><div id="lab-picks"></div><button type="button" id="tt-play">{icon("play")}<span>{es("Let it run", "Dejar que corra")}</span></button><button type="button" id="lab-reset">{es("Start over", "Empezar de nuevo")}</button></div></div>
{loading("Setting up the laboratory", "Preparando el laboratorio", "tt-stage")}
<p class="ob-status" id="tt-status" role="status" hidden></p><p class="ob-sr" id="tt-tell" aria-live="polite"></p><p class="ob-sr" id="lab-news" role="status"></p><noscript><p class="ob-status">The experiments need JavaScript. Every question, answer and source can be read without it.</p></noscript></section>
<div class="tt-panel" id="tt-panel" tabindex="-1">{"".join(map(case, found))}</div></div>
<div class="ob-below"><section aria-labelledby="tt-h-how"><h2 id="tt-h-how">{es("How to use the laboratory", "Cómo usar el laboratorio")}</h2><dl class="ob-trust">{"".join(f"<div><dt>{es(a, b)}</dt><dd>{es(c, d)}</dd></div>" for a, b, c, d in HOW)}</dl></section>
<p class="ob-foot"><a href="observatory.html">{es("The Celestial Observatory", "El Observatorio Celeste")}</a> <a href="age-of-discovery.html">{es("Age of Discovery", "La era de los descubrimientos")}</a> <a href="beyond-earth.html">{es("Beyond Earth", "Más allá de la Tierra")}</a> <a href="sky-through-time.html">{es("Sky Through Time", "El cielo a través del tiempo")}</a> <a href="two-skies.html">{es("Two Skies", "Dos cielos")}</a> <a href="sky-lessons.html">{es("Sky Lessons", "Lecciones del cielo")}</a> <a href="sacred-sky.html">{es("The Sacred Sky", "El cielo sagrado")}</a> <a href="celestial-globe.html">{es("The Celestial Globe", "El globo celeste")}</a> <a href="celestial-codex.html">{es("Celestial Codex", "Códice Celeste")}</a> <a href="celestial-sanctuary.html">{es("Celestial Sanctuary", "Santuario Celeste")}</a> <a href="sky-and-power.html">{es("The Sky and Power", "El cielo y el poder")}</a> <label>Language / Idioma <select id="tt-lang"><option value="en">English</option><option value="es">Español</option></select></label></p></div></main>{ctx["footer"]}
<script defer src="assets/js/research-tools.js?v={ctx["version"]}"></script><script defer src="assets/js/shared-navigation.js?v={ctx["version"]}"></script><script type="module" src="assets/js/observatory/laboratory.js?v={version}"></script></body></html>'''

def search_index():
    """For Theia: the page and its experiments."""
    out = [{"name": "The Sky Laboratory", "es": "El laboratorio del cielo", "find": "astronomy experiments laboratory simulation physics hands-on seasons eclipses gravity telescope experimentos de astronomía laboratorio simulación", "url": "sky-laboratory.html"}]
    return out + [{"name": f'{x["title"]["en"]} ({x["topic"]["en"]})', "es": f'{x["title"]["es"]} ({x["topic"]["es"]})', "find": " ".join([x["ask"]["en"], x["ask"]["es"], x["how"]["en"], x["price"]["en"]]), "url": f'sky-laboratory.html#{x["id"]}'} for x in experiments()]

def write(ctx):
    found = experiments(); (ROOT / "sky-laboratory.html").write_text(page(ctx, found), encoding="utf-8"); return found
