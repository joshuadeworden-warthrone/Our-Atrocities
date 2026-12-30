"""Write The Sky and Power: sky-and-power.html, nine times that a question about the sky met the power of a church, a court, a crowd or a state.

Every case of data/observatory/power.json stands in the page as plain HTML. assets/js/observatory/through.js, the script of Sky Through Time, brings the computed sky of each.
docs/observatory.md explains the data. scripts/build_observatory.py runs this.
"""
import json
from build_observatory import ROOT, SCRIPTS, VERSION_OF, e_, es, icon, label, loading, stamp, two

DATA = ROOT / "data/observatory/power.json"
RATINGS = {r["key"]: r for r in json.loads((ROOT / "data/evidence-ratings.json").read_text(encoding="utf-8"))["ratings"]}  # the five ratings of the whole site

def cases():
    found = json.loads(DATA.read_text(encoding="utf-8")); seen = set()
    for r in found:
        stop = lambda why: (_ for _ in ()).throw(SystemExit(f"data/observatory/power.json: {r['id']} {why}"))
        if r["id"] in seen: stop("stands there twice")
        seen.add(r["id"])
        for t in [r[k] for k in ("year", "title", "place", "power", "record", "by", "story", "shows", "claim", "why", "after")] + [x[k] for x in r["readings"] for k in ("name", "note")] + [s["for"] for s in r["sources"]] + [a["name"] for a in r["links"]]:
            if not (t.get("en") and t.get("es")): stop("lacks a text in one language")
        if r["rating"] not in RATINGS: stop("has no known rating")
        if not r["sources"] or not all(s["url"].startswith("https://") for s in r["sources"]): stop("has no source")
        for a in r["links"]:
            if not (ROOT / a["url"].split("#")[0]).exists() and a["url"].split("#")[0] not in WRITTEN: stop(f"leads to {a['url']}, which is not there")
        for x in r["readings"]:
            if not x.get("expect") or not x.get("measure"): stop(f"measures nothing in {x['id']}")
    return found
WRITTEN = {"two-skies.html", "sky-lessons.html", "celestial-globe.html", "beyond-earth.html", "age-of-discovery.html", "sacred-sky.html"}  # written in the same run

def case(r):
    readings = "".join(f'<li><button type="button" data-reading="{x["id"]}" aria-pressed="false">{two(x["name"])}</button><p>{two(x["note"])}</p></li>' for x in r["readings"])
    sources = "".join(f'<li><a href="{e_(s["url"])}" rel="noopener" lang="en">{e_(s["title"])}</a>, {e_(s["who"])}. {two(s["for"])}.</li>' for s in r["sources"])
    from build_network import back  # the person of the Historical Web to whom this case belongs, unless the case names that page itself
    home = back(f"power:{r['id']}"); more = [{"url": home[0], "name": {"en": home[1], "es": home[2]}}] if home and not any(a["url"].split("#")[0] == home[0] for a in r["links"]) else []
    links = "".join(f'<li><a href="{e_(a["url"])}">{two(a["name"])}</a></li>' for a in r["links"] + more); rate = RATINGS[r["rating"]]
    return f'''<article class="tt-case" id="case-{r["id"]}" aria-labelledby="tt-h-{r["id"]}"><p class="tt-where">{two(r["year"])}, {two(r["place"])}</p><h2 id="tt-h-{r["id"]}">{two(r["title"])}</h2>
<figure class="tt-record"><blockquote><p>{two(r["record"])}</p></blockquote><figcaption>{two(r["by"])}</figcaption></figure><p class="sp-power"><b>{es("Who held the power", "Quién tenía el poder")}</b> {two(r["power"])}</p><p>{two(r["story"])}</p>
<h3>{es("The sky above it", "El cielo de ese momento")}</h3><ul class="tt-readings">{readings}</ul>
<h3>{es("What the evidence shows", "Lo que muestran las pruebas")}</h3><p>{two(r["shows"])}</p>
<div class="sp-claim" data-rating="{r["rating"]}"><h3>{es("What people often say", "Lo que se suele decir")}</h3><p class="sp-said">{two(r["claim"])}</p><p class="sp-rate"><b>{es(rate["en"], rate["es"])}.</b> {two(r["why"])}</p></div>
<h3>{es("What came after", "Lo que vino después")}</h3><p>{two(r["after"])}</p>
<h3>{es("Go on from here", "Sigue desde aquí")}</h3><ul class="sp-links">{links}</ul>
<details><summary>{es("Sources", "Fuentes")}</summary><ul>{sources}</ul></details></article>'''

HOW = [
    ("Not one story, but nine", "No una historia, sino nueve", "It is often told that religion fought science and science won. These cases do not fit into that. The power was sometimes a church, but also a voting city, an emperor, a secret police and a court of law. Religious people stood on both sides more than once.", "A menudo se cuenta que la religión combatió a la ciencia y que ganó la ciencia. Estos casos no caben ahí. El poder fue a veces una iglesia, pero también una ciudad que votaba, un emperador, una policía secreta y un tribunal. Más de una vez hubo personas religiosas en los dos lados."),
    ("What the ratings mean", "Qué significan las valoraciones", "Each case tests one sentence that people often repeat. The rating is about that sentence, not about the suffering. It uses the same five words as the rest of this site, from established to disproven, and it is our judgment from the sources listed.", "Cada caso pone a prueba una frase que se repite mucho. La valoración es sobre esa frase, no sobre el sufrimiento. Usa las mismas cinco palabras que el resto del sitio, de establecido a refutado, y es nuestro juicio a partir de las fuentes citadas."),
    ("What the sky adds", "Qué añade el cielo", "The sky is computed for the place and the hour, as in the Living Sky. It shows what these people could see. It cannot show why anyone was killed, and it does not say that the sky caused anything.", "El cielo está calculado para el lugar y la hora, como en el Cielo Vivo. Muestra lo que esas personas podían ver. No puede mostrar por qué mataron a nadie, ni dice que el cielo causara nada."),
    ("Who is missing", "Quién falta", "We chose nine cases for which we could open good sources. Most knowledge that was silenced left no trace, above all that of enslaved and colonized peoples. Women kept from credit stand in the Age of Discovery, with Henrietta Leavitt and Cecilia Payne.", "Elegimos nueve casos para los que pudimos abrir buenas fuentes. La mayor parte del saber silenciado no dejó rastro, sobre todo el de los pueblos esclavizados y colonizados. Las mujeres a las que se negó el mérito están en La era de los descubrimientos, con Henrietta Leavitt y Cecilia Payne."),
]

def page(ctx, found):
    version = stamp(VERSION_OF()); css = stamp([ROOT / f"assets/css/{n}.css" for n in ("observatory", "through", "sky-and-power")]); data = stamp([DATA])
    files = json.dumps({"imports": {f"./assets/js/observatory/{p.name}": f"./assets/js/observatory/{p.name}?v={version}" for p in SCRIPTS}})
    rail = "".join(f'<li><a href="#{r["id"]}" data-case="{r["id"]}"><b>{two(r["year"])}</b><span>{two(r["title"])}</span></a></li>' for r in found)
    return f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>The Sky and Power | Our Atrocities</title><link rel="icon" href="assets/img/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="assets/img/favicon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="assets/img/apple-touch-icon.png">{ctx["seo"]("The Sky and Power", "Nine times that a question about the sky met a church, a court, a crowd or a state: what happened, what the evidence shows, and what people get wrong.", "sky-and-power.html")}<link rel="stylesheet" href="assets/css/research.css?v={ctx["version"]}"><link rel="stylesheet" href="assets/css/observatory.css?v={css}"><link rel="stylesheet" href="assets/css/through.css?v={css}"><link rel="stylesheet" href="assets/css/sky-and-power.css?v={css}"><script type="importmap">{files}</script></head>
<body class="observatory through power-sky"><!-- Written by scripts/build_power_sky.py. Edit that file, not this one. --><a class="skip" href="#tt-panel">Skip to content</a>{ctx["header"]("")}
<main id="main" class="ob tt"><header class="tt-head"><h1>{es("The Sky and Power", "El cielo y el poder")}</h1><p>{es("Nine times that a question about the sky met those who rule.", "Nueve veces en que una pregunta sobre el cielo chocó con quienes mandan.")}</p></header>
<nav class="tt-rail" aria-label="Cases" data-es-label="Casos"><ol>{rail}</ol></nav>
<div class="tt-room"><section class="ob-stage tt-stage" id="tt-stage" data-list="power.json" data-v="?v={data}" aria-label="The computed sky" data-es-label="El cielo calculado">
<div class="ob-view" id="tt-view" tabindex="0" role="application" aria-describedby="tt-help" aria-label="The sky" data-es-label="El cielo"></div>
<div class="tt-now"><p id="tt-at"></p><p id="tt-place"></p><p id="tt-basis"><span></span> <span></span></p><p id="tt-doubt" hidden></p></div>
<div class="tt-acts"><button type="button" id="tt-back" hidden>{es("Back to the moment", "Volver al momento")}</button><button type="button" id="tt-near" aria-pressed="false">{es("Look closer", "Ver de cerca")}</button></div>
<div class="tt-foot"><dl id="tt-numbers"></dl><div class="tt-time"><button type="button" id="tt-play" {label("Let it happen", "Dejar que ocurra")}>{icon("play")}</button><input type="range" id="tt-slide" min="0" max="1" value="0" step="any" aria-label="Time" data-es-label="Tiempo"></div></div>
{loading("Computing the sky of that day", "Calculando el cielo de aquel día", "tt-stage")}
<p class="ob-status" id="tt-status" role="status" hidden></p><p class="ob-sr" id="tt-tell" aria-live="polite"></p><noscript><p class="ob-status">The moving sky needs JavaScript. The nine cases and their sources can be read without it.</p></noscript></section>
<div class="tt-panel" id="tt-panel" tabindex="-1">{"".join(map(case, found))}</div></div>
<div class="ob-below"><section aria-labelledby="tt-h-how"><h2 id="tt-h-how">{es("How to read these cases", "Cómo leer estos casos")}</h2><dl class="ob-trust">{"".join(f"<div><dt>{es(a, b)}</dt><dd>{es(c, d)}</dd></div>" for a, b, c, d in HOW)}</dl>
<p id="tt-help">{es("Move the slider to go through the hours, or press play. Drag the sky to look around; scroll, pinch, or use plus and minus to come closer. With a keyboard: arrows to turn, space to let it happen.", "Mueve el control para recorrer las horas o pulsa reproducir. Arrastra el cielo para mirar alrededor; usa la rueda, dos dedos o más y menos para acercarte. Con teclado: flechas para girar, espacio para dejar que ocurra.")}</p>
<p>{es("The accuracy of the model, the star catalogue and the credits are explained in ", "La precisión del modelo, el catálogo de estrellas y los créditos se explican en ")}<a href="observatory.html#ob-h-trust">{es("the Living Sky", "el Cielo Vivo")}</a>{es(". No historian has reviewed this page yet, and nobody from the communities it speaks of.", ". Ningún historiador ha revisado todavía esta página, ni nadie de las comunidades de las que habla.")}</p></section>
<p class="ob-foot"><a href="observatory.html">{es("The Celestial Observatory", "El Observatorio Celeste")}</a> <a href="sky-through-time.html">{es("Sky Through Time", "El cielo a través del tiempo")}</a> <a href="two-skies.html">{es("Two Skies", "Dos cielos")}</a> <a href="sky-lessons.html">{es("Sky Lessons", "Lecciones del cielo")}</a> <a href="sacred-sky.html">{es("The Sacred Sky", "El cielo sagrado")}</a> <a href="age-of-discovery.html">{es("Age of Discovery", "La era de los descubrimientos")}</a> <a href="museum/galileo.html">{es("Film: Galileo and the moving earth", "Película: Galileo y la Tierra que se mueve")}</a> <a href="methodology.html">{es("How we weigh evidence", "Cómo evaluamos las pruebas")}</a> <label>Language / Idioma <select id="tt-lang"><option value="en">English</option><option value="es">Español</option></select></label></p></div></main>{ctx["footer"]}
<script defer src="assets/js/research-tools.js?v={ctx["version"]}"></script><script defer src="assets/js/shared-navigation.js?v={ctx["version"]}"></script><script type="module" src="assets/js/observatory/through.js?v={version}"></script></body></html>'''

def search_index():
    """For Theia: the page and its cases."""
    out = [{"name": "The Sky and Power", "es": "El cielo y el poder", "find": "astronomy censorship religious authority scientific freedom persecution of astronomers index of forbidden books censura astronomía libertad científica autoridad religiosa", "url": "sky-and-power.html"}]
    return out + [{"name": r["title"]["en"], "es": r["title"]["es"], "find": f'{r["year"]["en"]} {r["place"]["en"]} {r["place"]["es"]} {r["power"]["en"]} {r["story"]["en"]}', "url": f'sky-and-power.html#{r["id"]}'} for r in cases()]

def write(ctx):
    found = cases(); (ROOT / "sky-and-power.html").write_text(page(ctx, found), encoding="utf-8"); return found
