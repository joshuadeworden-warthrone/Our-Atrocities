"""Write start.html, Start Here: the welcome for a visitor who wants an introduction to the whole site. It is optional; the Evidence Vault stays the home page.

The questions, the record of the day, the lesson and the person are chosen in data/vault-front.json and made by vault_front in build_pages.py.
The opened record in "How to read a record" is read from the archive, so it always says what the record says. The list of every place comes from
scripts/build_control_center.py. Styles: assets/css/vault.css (shared with the Vault) and assets/css/start.css. scripts/build_pages.py runs this.
"""
import html, pathlib, re
import build_control_center as menu

ROOT = pathlib.Path(__file__).resolve().parent.parent
SAYS = "New to Our Atrocities? What this archive is, how to read a record, and every way in: questions, the map, people, lessons and films."
SHOWN = "tuskegee-syphilis-study"  # the record that is opened up. It must be published, name who was responsible, and have a dispute and a cleared photo
LABELS = {"established": ("Established", "Establecido"), "well-documented": ("Well documented", "Bien documentado"), "contested": ("Contested", "En disputa")}
e_ = lambda s: html.escape(str(s))
es = lambda en, spanish, tag="span", more="": f'<{tag}{more} data-es="{e_(spanish)}">{e_(en)}</{tag}>'

def opened(ev, photo):
    """One real record with its parts explained beside it."""
    if ev["status"] != "published": raise SystemExit(f"scripts/build_start.py: {ev['id']} is not published")
    img, credit = photo(ev["id"])
    src, who, dispute = ev["sources"], ev["responsible"][0], ev["sections"]["what_is_disputed"][0]
    first = sum(s.get("tier") == 1 for s in src)
    sentence = re.match(r".+?[^A-Z][.!?](?=\s|$)", re.sub(r"\s*\[s\d+\]", "", ev["sections"]["what_happened"])).group(0)
    said = re.sub(r"\s*\[s\d+\]", "", dispute["positions"][0]["view"])
    part = lambda key, name, name_es, shown, note, note_es: (f'<div class="st-part is-{key}"><dt>{es(name, name_es)}</dt><dd class="st-shown">{shown}</dd><dd class="st-note">{es(note, note_es)}</dd></div>')
    parts = "".join([
        part("said", "What happened", "Qué pasó", f"<p>{e_(sentence)}</p>", "Plain words first. Each record then says who was affected and what the documents show.", "Primero, en palabras sencillas. Después, a quién afectó y qué muestran los documentos."),
        part("who", "Who was responsible", "Quién fue responsable", f'<p>{e_(who["party"])}{": " + e_(who["unit"]) if who.get("unit") else ""}</p>', "The state, group or company the evidence points to. Never a whole people.", "El Estado, grupo o empresa que señala la evidencia. Nunca todo un pueblo."),
        part("sure", "How sure we are", "Qué tan seguros estamos", f'<p><span class="st-label">{es(*LABELS[ev["evidence_strength"]])}</span></p>', "One of five labels. It is about the facts, never about how grave the harm was.", "Una de cinco etiquetas. Habla de los hechos, nunca de la gravedad del daño."),
        part("open", "What is still disputed", "Qué se disputa aún", f'<p><b>{e_(dispute["question"])}.</b> {e_(said)}</p>', "When good sources disagree, or something is not known, the record says so.", "Cuando las buenas fuentes discrepan, o algo no se sabe, el registro lo dice."),
        part("from", "Where it comes from", "De dónde viene", f'<p>{es(f"{len(src)} sources, {first} of them primary records", f"{len(src)} fuentes, {first} de ellas registros primarios")}</p>', "Every source is linked, so you can read it and check us.", "Cada fuente tiene su enlace, para que pueda leerla y comprobarnos."),
    ])
    return (f'<div class="st-record"><header><figure>{img}<figcaption>{credit}</figcaption></figure><div><p class="vault-when">{e_(ev["date"]["display"])}. {e_(ev["location"]["name"])}</p>'
            f'<h3><a href="events/{e_(ev["id"])}.html">{e_(ev["title"])}</a></h3></div></header><dl>{parts}</dl>'
            f'<p class="st-go"><a class="btn primary" href="events/{e_(ev["id"])}.html">{es("Open this record", "Abrir este registro")}</a> <a href="methodology.html">{es("Read the full method", "Leer el método completo")}</a></p></div>')

def places():
    """Every place in the menu, in its groups."""
    def item(p):
        says = menu.SAYS[p[0]]
        return f'<li><a href="{e_(p[1])}"><img src="assets/img/emblems/{p[4]}-96.webp" alt="" width="48" height="48" loading="lazy"><span><b data-es="{e_(p[3])}">{e_(p[2])}</b><small data-es="{e_(says[1])}">{e_(says[0])}</small></span></a></li>'
    groups = [("The main rooms", "Las salas principales", menu.MAIN)] + menu.GROUPS
    return "".join(f'<section><h3 data-es="{e_(spanish)}">{e_(en)}</h3><ul>{"".join(map(item, items))}</ul></section>' for en, spanish, items in groups)

def build(header, seo, version, made, events):
    ev = next(e for e in events if e["id"] == SHOWN)
    v = f"?v={version}"
    door = lambda pic, w, h, gem, href, en, spanish, text: f'<article class="vault-door"><img src="assets/img/{pic}.webp" alt="" width="{w}" height="{h}" loading="lazy"><h3><img class="vault-emblem" src="assets/img/emblems/{gem}-96.webp" alt="" width="48" height="48" loading="lazy"><a href="{href}">{es(en, spanish)}</a></h3><p>{text}</p></article>'
    doors = "".join([
        door("vault-globe", 860, 516, "atlas", "atlas.html", "Explore the map", "Explora el mapa", f'{es("Atlas of Humanity.", "Atlas de la Humanidad.", "b")} {es("A globe with every event where it happened, and a timeline to move through.", "Un globo con cada evento en el lugar donde ocurrió y una línea de tiempo.")}'),
        door("vault-web", 1160, 696, "web", "web.html", "Follow the connections", "Sigue las conexiones", f'{es("Historical Web.", "Red histórica.", "b")} {es("How one event, law or person leads to the next, with the evidence for each link.", "Cómo un evento, una ley o una persona lleva a otra, con la evidencia de cada vínculo.")}'),
        door("vault-people", 1160, 696, "people", "people/index.html", "Meet the people", "Conoce a las personas", made["human-cost"]),
    ])
    learn = lambda href, en, spanish, text, text_es: f'<li><h3><a href="{href}">{es(en, spanish)}</a></h3><p>{es(text, text_es)}</p></li>'
    lessons = "".join([
        learn("academy/who-is-speaking.html", "Learn to question a source", "Aprende a cuestionar una fuente", "The first lesson of the Historical Literacy Academy: who made this document, and how do they know? About 12 minutes.", "La primera lección de la Academia de Alfabetización Histórica: ¿quién hizo este documento y cómo lo sabe? Unos 12 minutos."),
        learn("documents.html", "Read an original document", "Lee un documento original", "Letters, orders and laws, with the scan beside the words.", "Cartas, órdenes y leyes, con la imagen junto al texto."),
        learn("museum.html", "Watch a documentary", "Mira un documental", "The Virtual Museum’s films can be paused, slowed down and explored.", "Las películas del Museo Virtual se pueden pausar, ralentizar y explorar."),
        learn("teachers.html", "Teach with the archive", "Enseña con el archivo", "Lessons, documents and guides for a classroom.", "Lecciones, documentos y guías para el aula."),
    ])
    return f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Start Here | Our Atrocities</title><meta name="description" content="{e_(SAYS)}">
{seo}
<link rel="icon" href="assets/img/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="assets/img/favicon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="assets/img/apple-touch-icon.png"><link rel="stylesheet" href="assets/css/research.css{v}"><link rel="stylesheet" href="assets/css/vault.css{v}"><link rel="stylesheet" href="assets/css/start.css{v}"></head>
<body><!-- Written by scripts/build_start.py. Edit that file, not this one. --><a class="skip" href="#main">Skip to content</a>{header}
<main class="container vault start" id="main">
<section class="st-hero"><h1 data-es="Empiece aquí">Start Here</h1>
<div><p class="vault-lead">{es("A free public archive of what governments, companies and armed groups did to people, with the evidence for it.", "Un archivo público y gratuito de lo que gobiernos, empresas y grupos armados le hicieron a la gente, con la evidencia.")}</p>
<p>{es("You do not need to know any history first, and there is nothing to sign up for. Take whichever way in you like. If you already know what you are looking for, go to the Evidence Vault.", "No hace falta saber historia ni registrarse. Elija la entrada que prefiera. Si ya sabe lo que busca, vaya a la Bóveda de evidencias.")}</p>
<p class="st-go"><a class="btn primary" href="index.html">{es("Search the Evidence Vault", "Buscar en la Bóveda de evidencias")}</a> <a href="#read">{es("How to read a record", "Cómo leer un registro")}</a>
<label class="st-language">Language / Idioma <select id="start-language"><option value="en">English</option><option value="es">Español</option></select></label></p></div></section>
<section class="vault-begin" aria-labelledby="begin-h"><h2 id="begin-h" data-es="¿Por dónde quieres empezar?">Where do you want to begin?</h2><div class="vault-doors">{doors}</div></section>
<section class="st-read" id="read" aria-labelledby="read-h"><header><h2 id="read-h" data-es="Cómo leer un registro">How to read a record</h2><p>{es("Every record in the archive is built the same way, whoever was responsible. Here is a real one, opened up.", "Todos los registros se construyen igual, sea quien sea el responsable. Este es uno real, abierto por partes.")}</p></header>{opened(ev, made["photo"])}</section>
<section class="vault-ask" aria-labelledby="ask-h"><h2 id="ask-h" data-es="Pregunta algo a Theia">Ask Theia something</h2><p>{es("Theia is the archive’s search. She answers with sentences from the records, and says so when there is not enough evidence.", "Theia es el buscador del archivo. Responde con frases de los registros y avisa cuando no hay evidencia suficiente.")}</p><ul>{made["searches"]}</ul></section>
<section class="vault-more" aria-labelledby="today-h"><header><h2 id="today-h" data-es="Del archivo, hoy">From the archive today</h2><button class="btn" type="button" id="vault-another" data-es="Ver otro">Show another</button></header>
<div class="vault-more-grid"><div class="vault-today" id="vault-days" aria-live="polite">{made["days"]}</div><div class="vault-sides"><article class="vault-side">{made["lesson"]}</article>{made["people"]}</div></div></section>
<script>(function(){{var day=Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5);['.vault-day','.vault-person'].forEach(function(q){{var all=document.querySelectorAll(q);if(all.length)all[day%all.length].hidden=false;}});}})();</script>
<noscript><style>.vault-day:first-of-type,.vault-side:nth-of-type(2){{display:grid!important}}</style></noscript>
<section class="st-learn" aria-labelledby="learn-h"><h2 id="learn-h" data-es="Si quieres aprender a tu ritmo">If you want to learn at your own pace</h2><ul>{lessons}</ul></section>
<section class="st-care" aria-labelledby="care-h"><img src="assets/img/emblems/flame-192.webp" alt="" width="96" height="96" loading="lazy"><div><h2 id="care-h" data-es="Parte de esto es difícil de leer">Some of this is hard to read</h2>
<p>{es("These records describe killing, abuse and loss, and the people in them were real. Stop whenever you need to. The Sanctuary is a quiet place to sit, or to light a candle for someone.", "Estos registros describen muertes, abusos y pérdidas, y sus protagonistas fueron personas reales. Deténgase cuando lo necesite. El Santuario es un lugar tranquilo para descansar o encender una vela por alguien.")}</p>
<p class="st-links"><a href="sanctuary.html">{es("Go to the Sanctuary", "Ir al Santuario")}</a> <a href="progress.html">{es("Read about rescue and repair", "Leer sobre rescate y reparación")}</a></p></div></section>
<section class="st-places" aria-labelledby="places-h"><h2 id="places-h" data-es="Todo lo que hay aquí">Everything that is here</h2><div>{places()}</div></section>
<details class="vault-pictures"><summary data-es="Créditos de las imágenes de esta página">Credits for the pictures on this page</summary><h3 data-es="Fotos de las preguntas">Photos beside the questions</h3><ul>{made["asked"]}</ul><h3 data-es="Retratos">Portraits</h3><ul>{made["faces"]}</ul></details>
</main><footer class="footer"><span>Our Atrocities · Independent, evidence-led public archive</span><nav aria-label="Footer"><a href="methodology.html">Methodology</a><a href="transparency.html">Transparency</a><a href="research.html">Research sources</a><a href="support.html">Support</a><a href="report.html">Report a mistake</a><a href="corrections.html">Corrections</a></nav></footer><script defer src="assets/js/research-tools.js{v}"></script><script defer src="assets/js/vault-front.js{v}"></script><script defer src="assets/js/shared-navigation.js{v}"></script></body></html>
"""

def write(header, seo, version, made, events, people):
    page = build(header, seo, version, made, events)
    (ROOT / "start.html").write_text(page, encoding="utf-8")
    return page.count('data-es="')
