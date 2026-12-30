"""Write Beyond Earth: beyond-earth.html, a flight from the ground to the edge of what can be seen, with ten stops and an experiment at each.

Every text and source of data/observatory/stops.json stands in the page as plain HTML. assets/js/observatory/beyond.js brings space and the experiments.
docs/observatory.md explains the data. scripts/build_observatory.py runs this.
"""
import json
from build_observatory import ROOT, SCRIPTS, VERSION_OF, e_, es, icon, label, loading, stamp, two
from build_discovery import case

DATA = ROOT / "data/observatory/stops.json"

def stops():
    found = json.loads(DATA.read_text(encoding="utf-8")); seen, last = set(), 0
    for b in found:
        stop = lambda why: (_ for _ in ()).throw(SystemExit(f"data/observatory/stops.json: {b['id']} {why}"))
        if b["id"] in seen: stop("stands there twice")
        seen.add(b["id"])
        for t in [b[k] for k in ("year", "title", "sub", "place", "story", "do", "found", "limit", "price")] + [b["slide"]["name"]] + [x["name"] for x in b["choices"] + b["more"]] + [s["for"] for s in b["sources"]]:
            if not (t.get("en") and t.get("es")): stop("lacks a text in one language")
        if not b["sources"] or not all(s["url"].startswith("https://") for s in b["sources"]): stop("has no source")
        if not b["expect"]: stop("measures nothing")
        if b["view"]["log"] <= last: stop("lies nearer than the stop before it")
        last = b["view"]["log"]
        for m in b["more"]:
            if not (ROOT / m["url"].split("#")[0]).exists(): stop(f"points to {m['url']}, which is not there")
    return found

def part(b):
    words = case(b); mark = f'<p class="ad-do">{two(b["do"])}</p>'; assert words.count(mark) == 1
    return words.replace(mark, mark + f'<button type="button" class="be-go">{es("Try it yourself", "Pruébalo tú")}</button>')

HOW = [
    ("Real places", "Lugares reales", "The moon and the planets stand where they are today. 10,050 stars and 10,042 galaxies stand at their measured distances. From near the earth you see the real night sky, and flying outward you leave it.", "La Luna y los planetas están donde se encuentran hoy. 10 050 estrellas y 10 042 galaxias están a sus distancias medidas. Desde cerca de la Tierra ves el cielo nocturno real, y al volar hacia fuera lo dejas atrás."),
    ("What is drawn", "Lo que está dibujado", "Nobody has seen the Milky Way from outside. Its picture here follows the spiral arms as radio telescopes measured them, and is a guess where they could not. The shapes of our neighbor galaxies are drawn too. Sun, planets and stars are drawn far too large, or you would not see them.", "Nadie ha visto la Vía Láctea desde fuera. Su imagen sigue los brazos espirales medidos con radiotelescopios, y es una suposición donde no pudieron medirlos. También las formas de las galaxias vecinas están dibujadas. El Sol, los planetas y las estrellas están dibujados demasiado grandes, o no los verías."),
    ("Distance from redshift", "Distancia por corrimiento al rojo", "For the ten thousand galaxies we divide their speed by 70 km a second for each million parsecs. That blurs them by some ten million light-years, and draws clusters out into fingers that point at us. The list holds only bright galaxies of an old catalogue, not all there are.", "Para las diez mil galaxias dividimos su velocidad entre 70 km por segundo por cada millón de pársecs. Eso las desdibuja unos diez millones de años luz y estira los cúmulos en dedos que nos señalan. La lista solo tiene galaxias brillantes de un catálogo antiguo, no todas las que hay."),
    ("No faster than light", "Nada más rápido que la luz", "This flight is a way to look, not a way to travel. Its real crossing would take light longer than there has been light. Whatever you see far away, you see as it was long ago.", "Este vuelo es una forma de mirar, no de viajar. Recorrerlo de verdad le llevaría a la luz más tiempo del que lleva existiendo. Todo lo que ves lejos lo ves como era hace mucho."),
]

def page(ctx, found):
    version = stamp(VERSION_OF()); css = stamp([ROOT / f"assets/css/{n}.css" for n in ("observatory", "through", "discovery", "beyond")]); data = stamp([DATA] + [ROOT / f"data/observatory/{n}" for n in ("orbits.json", "far.json", "far-stars.bin", "far-galaxies.bin")]); say = "Fly from the ground to the edge of what can be seen, and find out at ten stops how anybody can know such distances."
    files = json.dumps({"imports": {f"./assets/js/observatory/{p.name}": f"./assets/js/observatory/{p.name}?v={version}" for p in SCRIPTS}})
    rail = "".join(f'<li><a href="#{b["id"]}" data-case="{b["id"]}"><b>{two(b["year"])}</b><span>{two(b["title"])}</span></a></li>' for b in found)
    return f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Beyond Earth | Our Atrocities</title><link rel="icon" href="assets/img/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="assets/img/favicon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="assets/img/apple-touch-icon.png">{ctx["seo"]("Beyond Earth", say, "beyond-earth.html")}<link rel="stylesheet" href="assets/css/research.css?v={ctx["version"]}">{"".join(f'<link rel="stylesheet" href="assets/css/{n}.css?v={css}">' for n in ("observatory", "through", "discovery", "beyond"))}<script type="importmap">{files}</script></head>
<body class="observatory through discovery beyond"><!-- Written by scripts/build_beyond.py. Edit that file, not this one. --><a class="skip" href="#tt-panel">Skip to content</a>{ctx["header"]("")}
<main id="main" class="ob tt"><header class="tt-head"><h1>{es("Beyond Earth", "Más allá de la Tierra")}</h1><p>{es("From the ground to the edge of what can be seen, and how we know.", "Desde el suelo hasta el borde de lo que se puede ver, y cómo lo sabemos.")}</p></header>
<nav class="tt-rail" aria-label="Stops on the way" data-es-label="Paradas del camino"><ol>{rail}</ol></nav>
<div class="tt-room"><section class="ob-stage tt-stage" id="tt-stage" data-v="?v={data}" aria-label="The flight" data-es-label="El vuelo">
<div class="ob-view" id="tt-view" tabindex="0" role="application" aria-describedby="tt-help" aria-label="Space" data-es-label="El espacio"><div id="be-bench" aria-hidden="true"></div></div>
<div class="tt-now"><p id="tt-at"></p><p id="tt-place"></p></div>
<div class="tt-acts"><div class="be-modes" role="group" aria-label="What to do here" data-es-label="Qué hacer aquí"><button type="button" data-mode="fly" aria-pressed="true">{es("Fly", "Volar")}</button><button type="button" data-mode="measure" aria-pressed="false">{es("Experiment", "Experimento")}</button></div><div id="ad-choices" role="group" aria-label="Settings of the experiment" data-es-label="Ajustes del experimento"></div></div>
<div class="tt-foot"><dl id="tt-numbers"></dl><div class="tt-time"><button type="button" id="tt-play" {label("Let it run", "Dejar que corra")}>{icon("play")}</button><input type="range" id="tt-slide" min="0" max="1" value="0" step="any" aria-label="Distance from home" data-es-label="Distancia desde casa"></div></div>
{loading("Placing the stars and galaxies", "Colocando las estrellas y las galaxias", "tt-stage")}
<p class="ob-status" id="tt-status" role="status" hidden></p><p class="ob-sr" id="tt-tell" aria-live="polite"></p><noscript><p class="ob-status">The flight and the experiments need JavaScript. Every stop and its sources can be read without it.</p></noscript></section>
<div class="tt-panel" id="tt-panel" tabindex="-1">{"".join(map(part, found))}</div></div>
<div class="ob-below"><section aria-labelledby="tt-h-how"><h2 id="tt-h-how">{es("What is real here, and what is drawn", "Qué es real aquí y qué está dibujado")}</h2><dl class="ob-trust">{"".join(f"<div><dt>{es(a, b)}</dt><dd>{es(c, d)}</dd></div>" for a, b, c, d in HOW)}</dl>
<p id="tt-help">{es("The slider flies out and back; the button beside it flies on its own. Drag to look around. In an experiment the slider, or a sideways drag, changes what you try. With a keyboard: up and down to fly, left and right to turn, arrows to move an experiment, with Shift in small steps, and space to let it run.", "El control vuela hacia fuera y de vuelta; el botón de al lado vuela solo. Arrastra para mirar alrededor. En un experimento, el control, o arrastrar de lado, cambia lo que pruebas. Con teclado: arriba y abajo para volar, izquierda y derecha para girar, flechas para mover un experimento, con Mayús en pasos pequeños, y espacio para dejar que corra.")}</p>
<p>{es("Star distances: ", "Distancias de las estrellas: ")}<a href="https://github.com/astronexus/HYG-Database" rel="noopener">HYG 4.1</a>, CC BY-SA 4.0. {es("Galaxies: ", "Galaxias: ")}<a href="https://github.com/mattiaverga/OpenNGC" rel="noopener">OpenNGC</a>, CC BY-SA 4.0. {es("Spiral arms: ", "Brazos espirales: ")}<a href="https://arxiv.org/pdf/1910.03357" rel="noopener">M. Reid {es("and others", "y otros")}, 2019</a>. {es("Earth and moon: NASA. How exact the orbits are stands in ", "La Tierra y la Luna: NASA. La exactitud de las órbitas está en ")}<a href="observatory.html#ob-h-trust">{es("the Living Sky", "el Cielo Vivo")}</a>{es(". No astronomer or historian of science has reviewed this page yet.", ". Ningún astrónomo ni historiador de la ciencia ha revisado todavía esta página.")}</p></section>
<p class="ob-foot"><a href="observatory.html">{es("The Celestial Observatory", "El Observatorio Celeste")}</a> <a href="sky-through-time.html">{es("Sky Through Time", "El cielo a través del tiempo")}</a> <a href="two-skies.html">{es("Two Skies", "Dos cielos")}</a> <a href="sky-lessons.html">{es("Sky Lessons", "Lecciones del cielo")}</a> <a href="sacred-sky.html">{es("The Sacred Sky", "El cielo sagrado")}</a> <a href="age-of-discovery.html">{es("Age of Discovery", "La era de los descubrimientos")}</a> <a href="sky-laboratory.html">{es("The Sky Laboratory", "El laboratorio del cielo")}</a> <a href="museum/galileo.html">{es("Film: Galileo and the moving earth", "Película: Galileo y la Tierra que se mueve")}</a> <a href="celestial-globe.html">{es("The Celestial Globe", "El globo celeste")}</a> <a href="celestial-codex.html">{es("Celestial Codex", "Códice Celeste")}</a> <a href="celestial-sanctuary.html">{es("Celestial Sanctuary", "Santuario Celeste")}</a> <a href="sky-and-power.html">{es("The Sky and Power", "El cielo y el poder")}</a> <label>Language / Idioma <select id="tt-lang"><option value="en">English</option><option value="es">Español</option></select></label></p></div></main>{ctx["footer"]}
<script defer src="assets/js/research-tools.js?v={ctx["version"]}"></script><script defer src="assets/js/shared-navigation.js?v={ctx["version"]}"></script><script type="module" src="assets/js/observatory/beyond.js?v={version}"></script></body></html>'''

def search_index():
    """For Theia: the page and its stops."""
    out = [{"name": "Beyond Earth", "es": "Más allá de la Tierra", "find": "universe space galaxies distances cosmology experiments gravity big bang black hole exoplanets universo espacio galaxias distancias experimentos gravedad agujero negro", "url": "beyond-earth.html"}]
    return out + [{"name": f'{b["title"]["en"]} ({b["sub"]["en"]})', "es": f'{b["title"]["es"]} ({b["sub"]["es"]})', "find": " ".join([b["place"]["en"], b["place"]["es"], b["story"]["en"], b["price"]["en"]]), "url": f'beyond-earth.html#{b["id"]}'} for b in stops()]

def write(ctx):
    found = stops(); (ROOT / "beyond-earth.html").write_text(page(ctx, found), encoding="utf-8"); return found
