"""Write The Sacred Sky: sacred-sky.html, where one thing in the sky is seen through the eyes of different peoples.

Every text and source of data/observatory/sacred.json stands in the page as plain HTML. assets/js/observatory/sacred.js brings the sky, with the names and lines of the people who speak.
docs/observatory.md explains the data. scripts/build_observatory.py runs this.
"""
import json
from build_observatory import ROOT, SCRIPTS, VERSION_OF, e_, es, icon, label, loading, stamp, two

DATA = ROOT / "data/observatory/sacred.json"
KIND = {"practice": ("A living tradition", "Una tradición viva"), "belief": ("What was believed", "Lo que se creía"), "text": ("Words of an old text", "Palabras de un texto antiguo"), "claim": ("A later idea, put to the test", "Una idea posterior, puesta a prueba")}

def things():
    found = json.loads(DATA.read_text(encoding="utf-8")); seen = set()
    for v in [v for t in found for v in t["voices"]] + found:
        stop = lambda why: (_ for _ in ()).throw(SystemExit(f"data/observatory/sacred.json: {v['id']} {why}"))
        if v["id"] in seen: stop("stands there twice")
        seen.add(v["id"])
        for k in ("title", "sub", "what") if "voices" in v else ("people", "when", "title", "text", "see", "limit", "quote", "place"):
            if k not in v and k in ("limit", "quote"): continue
            if not (v[k].get("en") and v[k].get("es")): stop(f"lacks {k} in one language")
        if "voices" in v: continue
        if v["kind"] not in KIND: stop("is of no known kind")
        if not v["sources"] or not all(s["url"].startswith("https://") and s["for"]["en"] and s["for"]["es"] for s in v["sources"]): stop("has no source")
        if not v["expect"]: stop("measures nothing")
    return found

def voice(v):
    sources = "".join(f'<li><a href="{e_(s["url"])}" rel="noopener" lang="en">{e_(s["title"])}</a>, {e_(s["who"])}: {two(s["for"])}.</li>' for s in v["sources"])
    kind = KIND[v["kind"]]; still = ("The people who hold this text sacred or teach it live today", "Quienes tienen este texto por sagrado o lo enseñan viven hoy")
    return f'''<li><h3><button type="button" data-voice="{v["id"]}" aria-expanded="true" aria-controls="voice-{v["id"]}"><span>{two(v["people"])}</span><b>{two(v["title"])}</b></button></h3>
<div class="ss-voice" id="voice-{v["id"]}"><p class="ss-kind">{es(*kind)}. {two(v["when"])}.{" " + es(still[0] + ".", still[1] + ".") if v["living"] and v["kind"] in ("text",) else ""}</p>{f'<blockquote><p>{two(v["quote"])}</p></blockquote>' if "quote" in v else ""}<p>{two(v["text"])}</p>
<h4>{es("In this sky", "En este cielo")}</h4><p>{two(v["see"])}</p>{f'<h4>{es("Keep in mind", "Ten en cuenta")}</h4><p>{two(v["limit"])}</p>' if "limit" in v else ""}
<details><summary>{es("Sources", "Fuentes")}</summary><ul>{sources}</ul></details></div></li>'''

def thing(t):
    return f'''<article class="tt-case" id="case-{t["id"]}" aria-labelledby="tt-h-{t["id"]}"><h2 id="tt-h-{t["id"]}">{two(t["title"])}</h2><p class="ss-what">{two(t["what"])}</p><ul class="ss-voices">{"".join(map(voice, t["voices"]))}</ul></article>'''

HOW = [
    ("Fact and belief", "Hecho y creencia", "What a thing is, by today’s science, stands first. What people said of it follows, and is told as theirs. Neither is there to correct the other.", "Primero va lo que una cosa es, según la ciencia de hoy. Después, lo que la gente dijo de ella, contado como suyo. Ninguna de las dos partes está para corregir a la otra."),
    ("Who may tell it", "Quién puede contarlo", "For living peoples we use what they, or researchers working with them, have chosen to publish. Where they say that something is kept back, we leave it out and say so.", "De los pueblos vivos usamos lo que ellos, o investigadores que trabajan con ellos, han decidido publicar. Donde dicen que algo se reserva, lo omitimos y lo decimos."),
    ("No people is one voice", "Ningún pueblo es una sola voz", "Each text is one telling among many, short and in our words. Families, regions and centuries differ.", "Cada texto es una versión entre muchas, breve y con nuestras palabras. Las familias, las regiones y los siglos difieren."),
    ("Many are missing", "Faltan muchos", "Thirty-five voices are a beginning. We left out peoples whose star knowledge we could not find openly shared.", "Treinta y cinco voces son un comienzo. Hemos dejado fuera a pueblos cuyo saber de las estrellas no hemos encontrado compartido abiertamente."),
]

def page(ctx, found):
    version = stamp(VERSION_OF()); css = stamp([ROOT / f"assets/css/{n}.css" for n in ("observatory", "through", "sacred")]); data = stamp([DATA]); say = "The Pleiades, Orion, Canopus, the moon: one real sky, and 35 voices on what people have seen in it, each with its sources."
    files = json.dumps({"imports": {f"./assets/js/observatory/{p.name}": f"./assets/js/observatory/{p.name}?v={version}" for p in SCRIPTS}})
    rail = "".join(f'<li><a href="#{t["id"]}" data-case="{t["id"]}"><b>{two(t["title"])}</b><span>{two(t["sub"])}</span></a></li>' for t in found)
    return f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>The Sacred Sky | Our Atrocities</title><link rel="icon" href="assets/img/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="assets/img/favicon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="assets/img/apple-touch-icon.png">{ctx["seo"]("The Sacred Sky", say, "sacred-sky.html")}<link rel="stylesheet" href="assets/css/research.css?v={ctx["version"]}">{"".join(f'<link rel="stylesheet" href="assets/css/{n}.css?v={css}">' for n in ("observatory", "through", "sacred"))}<script type="importmap">{files}</script></head>
<body class="observatory through sacred"><!-- Written by scripts/build_sacred.py. Edit that file, not this one. --><a class="skip" href="#tt-panel">Skip to content</a>{ctx["header"]("")}
<main id="main" class="ob tt"><header class="tt-head"><h1>{es("The Sacred Sky", "El cielo sagrado")}</h1><p>{es("One sky, and what different peoples have seen in it.", "Un solo cielo, y lo que distintos pueblos han visto en él.")}</p></header>
<nav class="tt-rail" aria-label="Things in the sky" data-es-label="Cosas del cielo"><ol>{rail}</ol></nav>
<div class="tt-room"><section class="ob-stage tt-stage" id="tt-stage" data-v="?v={data}" aria-label="The computed sky" data-es-label="El cielo calculado">
<div class="ob-view" id="tt-view" tabindex="0" role="application" aria-describedby="tt-help" aria-label="The sky" data-es-label="El cielo"></div>
<div class="tt-now"><p id="tt-at"></p><p id="tt-place"></p><p id="tt-doubt" hidden></p></div>
<div class="tt-acts"><button type="button" id="ss-west" aria-pressed="false">{es("Today’s names", "Nombres de hoy")}</button><button type="button" id="tt-back" hidden>{es("Look back", "Volver a mirar")}</button></div>
<div class="tt-foot"><dl id="tt-numbers"></dl><div class="tt-time"><button type="button" id="tt-play" {label("Let time run", "Dejar correr el tiempo")}>{icon("play")}</button><input type="range" id="tt-slide" min="0" max="1" value="0" step="any" aria-label="Time" data-es-label="Tiempo"></div></div>
{loading("Opening the sky", "Abriendo el cielo", "tt-stage")}
<p class="ob-status" id="tt-status" role="status" hidden></p><p class="ob-sr" id="tt-tell" aria-live="polite"></p><noscript><p class="ob-status">The moving sky needs JavaScript. Every tradition and its sources can be read without it.</p></noscript></section>
<div class="tt-panel" id="tt-panel" tabindex="-1">{"".join(map(thing, found))}</div></div>
<div class="ob-below"><section aria-labelledby="tt-h-how"><h2 id="tt-h-how">{es("How we tell it", "Cómo lo contamos")}</h2><dl class="ob-trust">{"".join(f"<div><dt>{es(a, b)}</dt><dd>{es(c, d)}</dd></div>" for a, b, c, d in HOW)}</dl>
<p id="tt-help">{es("Choose a thing in the sky, then a people. Move the slider through the night or the year, or press play. Drag the sky to look around; scroll, pinch, or use plus and minus to come closer. With a keyboard: arrows to turn, space to let time run.", "Elige una cosa del cielo y luego un pueblo. Mueve el control por la noche o por el año, o pulsa reproducir. Arrastra el cielo para mirar alrededor; usa la rueda, dos dedos o más y menos para acercarte. Con teclado: flechas para girar, espacio para dejar correr el tiempo.")}</p>
<p>{es("Hours are those of the sun at each place. Quotations are in the English of the translators named; the Spanish of them is ours. The accuracy of the sky is explained in ", "Las horas son las del Sol en cada lugar. Las citas proceden de los traductores al inglés que se nombran, y su versión española es nuestra. La precisión del cielo se explica en ")}<a href="observatory.html#ob-h-trust">{es("the Living Sky", "el Cielo Vivo")}</a>{es(". Nobody from these traditions, and no historian of religion, has reviewed this page yet.", ". Nadie de estas tradiciones, ni ningún historiador de las religiones, ha revisado todavía esta página.")}</p></section>
<p class="ob-foot"><a href="observatory.html">{es("The Celestial Observatory", "El Observatorio Celeste")}</a> <a href="sky-through-time.html">{es("Sky Through Time", "El cielo a través del tiempo")}</a> <a href="two-skies.html">{es("Two Skies", "Dos cielos")}</a> <a href="sky-lessons.html">{es("Sky Lessons", "Lecciones del cielo")}</a> <a href="age-of-discovery.html">{es("Age of Discovery", "La era de los descubrimientos")}</a> <a href="beyond-earth.html">{es("Beyond Earth", "Más allá de la Tierra")}</a> <a href="celestial-codex.html">{es("Celestial Codex", "Códice Celeste")}</a> <a href="celestial-sanctuary.html">{es("Celestial Sanctuary", "Santuario Celeste")}</a> <a href="belief.html">{es("Belief and Power", "Creencia y poder")}</a> <a href="sky-and-power.html">{es("The Sky and Power", "El cielo y el poder")}</a> <a href="methodology.html">{es("How we weigh evidence", "Cómo evaluamos las pruebas")}</a> <label>Language / Idioma <select id="tt-lang"><option value="en">English</option><option value="es">Español</option></select></label></p></div></main>{ctx["footer"]}
<script defer src="assets/js/research-tools.js?v={ctx["version"]}"></script><script defer src="assets/js/shared-navigation.js?v={ctx["version"]}"></script><script type="module" src="assets/js/observatory/sacred.js?v={version}"></script></body></html>'''

def search_index():
    """For Theia: the page, its eight things and every voice."""
    out = [{"name": "The Sacred Sky", "es": "El cielo sagrado", "find": "cultural astronomy sky mythology star stories religion astronomía cultural mitología estrellas religión", "url": "sacred-sky.html"}]
    return out + [{"name": f'{v["title"]["en"]} ({t["title"]["en"]})', "es": f'{v["title"]["es"]} ({t["title"]["es"]})', "find": " ".join([v["people"]["en"], v["people"]["es"], v["place"]["en"], v["text"]["en"]] + [n["en"] for n in v["names"]]), "url": f'sacred-sky.html#{t["id"]}/{v["id"]}'} for t in things() for v in t["voices"]]

def write(ctx):
    found = things(); (ROOT / "sacred-sky.html").write_text(page(ctx, found), encoding="utf-8"); return found
