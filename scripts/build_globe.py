"""Write the Celestial Globe: celestial-globe.html, one globe to turn, dressed as seven real ones.

Every story, limit, price and source of data/observatory/globes.json stands in the page as plain HTML. assets/js/observatory/globe-room.js brings the globe.
docs/observatory.md explains the data. scripts/build_observatory.py runs this.
"""
import json
from build_observatory import ROOT, SCRIPTS, VERSION_OF, e_, es, icon, label, loading, stamp, two

DATA = ROOT / "data/observatory/globes.json"
SKINS, FIGURES = {"night", "marble", "brass", "gold", "paper", "bronze"}, {"old", "south", "all"}

def globes():
    found = json.loads(DATA.read_text(encoding="utf-8")); seen = set(); names = {n[1] for n in json.loads((ROOT / "data/observatory/stars.json").read_text(encoding="utf-8"))["names"]}
    for x in found:
        stop = lambda why: (_ for _ in ()).throw(SystemExit(f"data/observatory/globes.json: {x['id']} {why}"))
        if x["id"] in seen: stop("stands there twice")
        seen.add(x["id"])
        words = [x[k] for k in ("year", "title", "sub", "place", "story", "limit", "price")] + [l[k] for l in x["looks"] for k in ("name", "say")] + [m["name"] for m in x["more"]] + [s["for"] for s in x["sources"]]
        if not all(t.get("en") and t.get("es") for t in words): stop("lacks a text in one language")
        if x["look"]["skin"] not in SKINS or x["look"]["figures"] not in FIGURES: stop("has a look that nobody draws")
        if not x["looks"] or not x["expect"]: stop("needs views and numbers to check")
        for l in x["looks"]:
            if l["set"].get("star") and l["set"]["star"] not in names: stop(f"names the star {l['set']['star']}, which is not in stars.json")
        if not x["sources"] or not all(s["url"].startswith("https://") for s in x["sources"]): stop("has no source")
        for m in x["more"]:
            if not (ROOT / m["url"].split("#")[0]).exists(): stop(f"points to {m['url']}, which is not there")
    return found

def case(x):
    sources = "".join(f'<li><a href="{e_(s["url"])}" rel="noopener" lang="en">{e_(s["title"])}</a>, {e_(s["who"])}: {two(s["for"])}.</li>' for s in x["sources"])
    looks = "".join(f'<li><button type="button" data-look="{i}" aria-pressed="false">{two(l["name"])}</button><p>{two(l["say"])}</p></li>' for i, l in enumerate(x["looks"]))
    part = lambda en, sp, k: f'<h3>{es(en, sp)}</h3><p>{two(x[k])}</p>'
    more = "".join(f"""<li><a href="{e_(m["url"])}">{two(m["name"])}</a></li>""" for m in x["more"])
    return f'''<article class="tt-case" id="case-{x["id"]}" aria-labelledby="tt-h-{x["id"]}"><p class="tt-where">{two(x["sub"])}, {two(x["place"])}</p><h2 id="tt-h-{x["id"]}">{two(x["title"])}</h2>
<p>{two(x["story"])}</p><h3>{es("Views worth trying", "Vistas que vale la pena probar")}</h3><ol class="gl-looks">{looks}</ol>
{part("What is unsure, and what we leave out", "Lo dudoso y lo que omitimos", "limit")}{part("Power and price", "Poder y precio", "price")}{f'<ul class="ad-more">{more}</ul>' if more else ""}
<details><summary>{es("Sources", "Fuentes")}</summary><ul>{sources}</ul></details></article>'''

HOW = [
    ("Turn it", "Gíralo", "Drag the ball sideways and the day goes by. Drag beside it to walk around the stand, or up and down to look from above and below. Tap a star or a figure’s name, and the numbers tell when it rises and sets.", "Arrastra la bola de lado y pasa el día. Arrastra fuera de ella para rodear el pie, o arriba y abajo para mirar desde lo alto o desde debajo. Toca una estrella o el nombre de una figura, y las cifras dicen cuándo sale y se pone."),
    ("Set it for a place", "Ajústalo a un lugar", "The first slider tips the globe, until its pole stands as high above the ring as your latitude. People have set globes this way since antiquity. The last slider goes through 6,000 years, and the stars slide under the rings.", "El primer control inclina el globo hasta que su polo queda tan alto sobre el anillo como tu latitud. Así se ajustan los globos desde la Antigüedad. El último recorre 6000 años, y las estrellas se deslizan bajo los anillos."),
    ("Without a mouse", "Sin ratón", "With a keyboard: left and right turn the globe, with Shift they walk around it, up and down raise and lower your eye, plus and minus come closer and go back, space lets it turn. The list picks a star, and every reading is also text.", "Con teclado: izquierda y derecha giran el globo, con Mayús lo rodean, arriba y abajo suben y bajan tu mirada, más y menos acercan y alejan, y espacio lo deja girar. La lista elige una estrella, y cada lectura es también texto."),
    ("Real numbers, borrowed clothes", "Cifras reales, ropa prestada", "The stars, the rings and the times are reckoned. The marble, brass and paper are our drawing, after descriptions, not pictures of the real globes: follow the sources to see those. No historian or astronomer has reviewed this page yet.", "Las estrellas, los anillos y las horas están calculados. El mármol, el latón y el papel son un dibujo nuestro según descripciones, no imágenes de los globos reales: sigue las fuentes para verlos. Ningún historiador ni astrónomo ha revisado todavía esta página."),
]

def page(ctx, found):
    version = stamp(VERSION_OF()); sheets = ("observatory", "through", "discovery", "laboratory", "globe"); css = stamp([ROOT / f"assets/css/{n}.css" for n in sheets]); say = "Turn a celestial globe with your own hand, set it for any place and century, and climb inside. Seven globes, from Roman marble to Beijing bronze."
    files = json.dumps({"imports": {f"./assets/js/observatory/{p.name}": f"./assets/js/observatory/{p.name}?v={version}" for p in SCRIPTS}}); data = stamp([DATA] + [ROOT / "data/observatory" / n for n in ("stars-1.bin", "stars.json")])
    rail = "".join(f'<li><a href="#{x["id"]}" data-case="{x["id"]}"><b>{two(x["year"])}</b><span>{two(x["title"])}</span></a></li>' for x in found)
    small = lambda id, en, sp, n: f'<button type="button" id="{id}" class="gl-round" {label(en, sp)}>{icon(n)}</button>'
    return f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>The Celestial Globe | Our Atrocities</title><link rel="icon" href="assets/img/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="assets/img/favicon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="assets/img/apple-touch-icon.png">{ctx["seo"]("The Celestial Globe", say, "celestial-globe.html")}<link rel="stylesheet" href="assets/css/research.css?v={ctx["version"]}">{"".join(f'<link rel="stylesheet" href="assets/css/{n}.css?v={css}">' for n in sheets)}<script type="importmap">{files}</script></head>
<body class="observatory through laboratory globe"><!-- Written by scripts/build_globe.py. Edit that file, not this one. --><a class="skip" href="#tt-panel">Skip to content</a>{ctx["header"]("")}
<main id="main" class="ob tt"><header class="tt-head"><h1>{es("The Celestial Globe", "El globo celeste")}</h1><p>{es("Turn it with your hand. Then climb inside.", "Gíralo con la mano. Después entra dentro.")}</p></header>
<nav class="tt-rail" aria-label="Globes" data-es-label="Globos"><ol>{rail}</ol></nav>
<div class="tt-room"><section class="ob-stage tt-stage" id="tt-stage" data-v="?v={data}" aria-label="The globe" data-es-label="El globo">
<div class="lab-top"><p id="lab-now"></p></div>
<div class="ob-view" id="tt-view" tabindex="0" role="application" aria-describedby="gl-help" aria-label="The globe. Arrow keys turn it." data-es-label="El globo. Las flechas lo giran."><canvas id="gl-canvas" aria-hidden="true"></canvas></div>
<div class="gl-zoom">{small("gl-more", "Come closer", "Acercarse", "in")}{small("gl-less", "Go back", "Alejarse", "out")}</div>
<div class="lab-deck"><dl id="tt-numbers"></dl><div id="lab-sliders"></div><div class="lab-row"><button type="button" id="tt-play">{icon("play")}<span>{es("Let it turn", "Girar solo")}</span></button><button type="button" id="gl-side" aria-pressed="false">{es("Look from inside", "Desde dentro")}</button><button type="button" id="gl-rings" aria-pressed="false">{es("Only the rings", "Solo los anillos")}</button><button type="button" id="lab-reset">{es("Start over", "Empezar de nuevo")}</button><label class="gl-find"><span>{es("Follow", "Seguir")}</span><select id="gl-find"></select></label></div></div>
{loading("Setting the globe in its stand", "Colocando el globo en su pie", "tt-stage")}
<p class="ob-status" id="tt-status" role="status" hidden></p><p class="ob-sr" id="tt-tell" aria-live="polite"></p><p class="ob-sr" id="gl-help">{es("Left and right turn the globe, with Shift they walk around it. Up and down raise and lower your eye. Plus and minus change the distance. Space lets it turn.", "Izquierda y derecha giran el globo, con Mayús lo rodean. Arriba y abajo suben y bajan tu mirada. Más y menos cambian la distancia. Espacio lo deja girar.")}</p><noscript><p class="ob-status">The globe needs JavaScript. Every story and source can be read without it.</p></noscript></section>
<div class="tt-panel" id="tt-panel" tabindex="-1">{"".join(map(case, found))}</div></div>
<div class="ob-below"><section aria-labelledby="tt-h-how"><h2 id="tt-h-how">{es("How to use the globe", "Cómo usar el globo")}</h2><dl class="ob-trust">{"".join(f"<div><dt>{es(a, b)}</dt><dd>{es(c, d)}</dd></div>" for a, b, c, d in HOW)}</dl></section>
<p class="ob-foot"><a href="observatory.html">{es("The Celestial Observatory", "El Observatorio Celeste")}</a> <a href="age-of-discovery.html">{es("Age of Discovery", "La era de los descubrimientos")}</a> <a href="sky-laboratory.html">{es("The Sky Laboratory", "El laboratorio del cielo")}</a> <a href="beyond-earth.html">{es("Beyond Earth", "Más allá de la Tierra")}</a> <a href="sky-through-time.html">{es("Sky Through Time", "El cielo a través del tiempo")}</a> <a href="two-skies.html">{es("Two Skies", "Dos cielos")}</a> <a href="sky-lessons.html">{es("Sky Lessons", "Lecciones del cielo")}</a> <a href="sacred-sky.html">{es("The Sacred Sky", "El cielo sagrado")}</a> <a href="celestial-codex.html">{es("Celestial Codex", "Códice Celeste")}</a> <a href="celestial-sanctuary.html">{es("Celestial Sanctuary", "Santuario Celeste")}</a> <a href="sky-and-power.html">{es("The Sky and Power", "El cielo y el poder")}</a> <label>Language / Idioma <select id="tt-lang"><option value="en">English</option><option value="es">Español</option></select></label></p></div></main>{ctx["footer"]}
<script defer src="assets/js/research-tools.js?v={ctx["version"]}"></script><script defer src="assets/js/shared-navigation.js?v={ctx["version"]}"></script><script type="module" src="assets/js/observatory/globe-room.js?v={version}"></script></body></html>'''

def search_index():
    """For Theia: the page and its globes."""
    out = [{"name": "The Celestial Globe", "es": "El globo celeste", "find": "celestial globe armillary sphere star globe instrument globo celeste esfera armilar instrumento", "url": "celestial-globe.html"}]
    return out + [{"name": f'{x["sub"]["en"]}: {x["title"]["en"]}', "es": f'{x["sub"]["es"]}: {x["title"]["es"]}', "find": " ".join([x["place"]["en"], x["place"]["es"], x["story"]["en"], x["price"]["en"]]), "url": f'celestial-globe.html#{x["id"]}'} for x in globes()]

def write(ctx):
    found = globes(); (ROOT / "celestial-globe.html").write_text(page(ctx, found), encoding="utf-8"); return found
