"""Write start.html, Start Here: what this place is, its eight main parts, how a record is made, and a first thing to do. It is optional; the Evidence Vault stays the home page.

The questions, the record of the day, the lesson and the person are chosen in data/vault-front.json and made by vault_front in build_pages.py.
The opened record in "How to read a record" is read from the archive, so it always says what the record says. The list of every place comes from
scripts/build_control_center.py. The pictures are cut by
scripts/build_vault_wall.py (START). Styles: assets/css/vault.css (shared with the Vault) and assets/css/start.css. scripts/build_pages.py runs this.
"""
import html, json, pathlib, re
import build_control_center as menu

ROOT = pathlib.Path(__file__).resolve().parent.parent
SAYS = "New to Our Atrocities? What this place is, what is in it, and how we know: the records, the map, the people, the lessons and the films."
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
            f'<p class="st-go"><a class="btn primary" href="events/{e_(ev["id"])}.html">{es("Open this record", "Abrir este registro")}</a> </p></div>')

def tiles(events, people):
    """The eight main parts of the site. Every number is counted when the page is built."""
    read = lambda name: json.loads((ROOT / "data" / name).read_text(encoding="utf-8"))
    stats, web = read("archive-stats.json"), read("web.json")
    lives = sum(p["status"] == "published" for p in people)
    lessons = sum(l["state"] == "open" for l in read("academy.json")["lessons"])
    films = len(list((ROOT / "data/museum").glob("*.json")))
    where = {p[0]: p for p in menu.MAIN + [p for g in menu.GROUPS for p in g[2]] + menu.QUIET}
    def tile(key, pic, text, text_es, fact, fact_es, href=None, look="50% 50%"):
        _, link, name, name_es, gem = where[key][:5]
        return (f'<li class="is-{key}"><a href="{href or link}"><img class="st-pic" src="assets/img/start/{pic}.webp" alt="" loading="lazy" style="object-position:{look}">'
                f'<span class="st-says"><span class="st-name"><img src="assets/img/emblems/{gem}-96.webp" alt="" width="48" height="48" loading="lazy"><b data-es="{e_(name_es)}">{e_(name)}</b></span>'
                f'{es(text, text_es)}{es(fact, fact_es, "small")}</span></a></li>')
    n = lambda x: f"{x:,}"
    return "".join([
        tile("vault", "vault", "Every record in the archive, each with its sources, how sure we are, and what is still disputed.", "Todos los registros del archivo, con sus fuentes, qué tan seguros estamos y qué se disputa aún.",
             f"{n(stats['records'])} records, {n(stats['citations'])} source citations", f"{n(stats['records'])} registros, {n(stats['citations'])} citas de fuentes", look="50% 0"),
        tile("atlas", "atlas", "The same records on a globe, where they happened, with a timeline to move through.", "Los mismos registros en un globo, donde ocurrieron, con una línea de tiempo.", "In 3D, with lessons and expeditions", "En 3D, con lecciones y expediciones", look="50% 60%"),
        tile("people", "people", "Life stories of the people the records are about, told as lives and not as numbers.", "Las vidas de las personas de las que hablan los registros, contadas como vidas y no como números.", f"{lives} life stories", f"{lives} historias de vida", look="50% 30%"),
        tile("web", "web", "How one event, law or person leads to the next, with the evidence for each link.", "Cómo un evento, una ley o una persona lleva a otra, con la evidencia de cada vínculo.", f"{n(len(web['nodes']))} entries, {n(len(web['links']))} links between them", f"{n(len(web['nodes']))} entradas, {n(len(web['links']))} vínculos entre ellas"),
        tile("academy", "academy", "Short lessons in telling good evidence from bad, with real documents.", "Lecciones cortas para distinguir la buena evidencia de la mala, con documentos reales.", f"{lessons} lessons, about 12 minutes each", f"{lessons} lecciones de unos 12 minutos", look="50% 100%"),
        tile("museum", "museum", "Documentaries you can pause, slow down and explore.", "Documentales que se pueden pausar, ralentizar y explorar.", f"{films} films", f"{films} películas", look="50% 25%"),
        tile("observatory", "observatory", "The real sky, past and present, and what people have read in it.", "El cielo real, ayer y hoy, y lo que la gente ha leído en él.", "Night skies, a globe of stars, lessons", "Cielos nocturnos, un globo de estrellas, lecciones"),
        tile("workspace", "workspace", "A desk of your own: save records, take notes, compare accounts.", "Un escritorio propio: guarde registros, tome notas, compare versiones.", "No account. It stays in your browser", "Sin cuenta. Se queda en su navegador", look="50% 30%"),
    ])

SHOWN_ABOVE = {"vault", "atlas", "people", "web", "museum", "observatory", "workspace", "academy"}

def places():
    """The other places in the menu, and the country histories, which the menu leaves out."""
    def item(p):
        says = menu.SAYS[p[0]]
        return f'<li><a href="{e_(p[1])}"><img src="assets/img/emblems/{p[4]}-96.webp" alt="" width="48" height="48" loading="lazy"><span><b data-es="{e_(p[3])}">{e_(p[2])}</b><small data-es="{e_(says[1])}">{e_(says[0])}</small></span></a></li>'
    return "".join(item(p) for p in [p for g in menu.GROUPS for p in g[2] if p[0] not in SHOWN_ABOVE] + [p for p in menu.QUIET if p[0] == "histories"])

def build(header, seo, version, made, events, people):
    ev = next(e for e in events if e["id"] == SHOWN)
    v = f"?v={version}"
    btn = lambda href, en, spanish, more="": f'<a class="btn{more}" href="{href}">{es(en, spanish)}</a>'
    learn = lambda href, gem, en, spanish, text, text_es: f'<li><a href="{href}"><img src="assets/img/emblems/{gem}-96.webp" alt="" width="48" height="48" loading="lazy"><span>{es(en, spanish, "b")}{es(text, text_es)}</span></a></li>'
    lessons = "".join([
        learn("academy/who-is-speaking.html", "education", "Learn to question a source", "Aprende a cuestionar una fuente", "The Academy’s first lesson. About 12 minutes.", "La primera lección de la Academia. Unos 12 minutos."),
        learn("museum/origins-of-belief.html", "museum", "Watch “The Origins of Belief”", "Mira «Los orígenes de la creencia»", "How we can know what people believed before writing. 11 minutes.", "Cómo saber en qué creía la gente antes de la escritura. 11 minutos."),
        learn("documents.html", "sources", "Read an original document", "Lee un documento original", "Letters, orders and laws, with the page beside the words.", "Cartas, órdenes y leyes, con la página junto al texto."),
    ])
    return f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Start Here | Our Atrocities</title><meta name="description" content="{e_(SAYS)}">
{seo}
<link rel="icon" href="assets/img/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="assets/img/favicon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="assets/img/apple-touch-icon.png"><link rel="stylesheet" href="assets/css/research.css{v}"><link rel="stylesheet" href="assets/css/vault.css{v}"><link rel="stylesheet" href="assets/css/start.css{v}"></head>
<body><!-- Written by scripts/build_start.py. Edit that file, not this one. --><a class="skip" href="#main">Skip to content</a>{header}
<main class="container vault start" id="main">
<section class="st-hero"><div class="st-welcome"><h1 data-es="Empiece aquí">Start Here</h1>
<p class="vault-lead">{es("Our Atrocities is a free, independent place to learn what governments, companies and armed groups did to people, and how we know.", "Our Atrocities es un lugar gratuito e independiente para aprender lo que gobiernos, empresas y grupos armados le hicieron a la gente, y cómo lo sabemos.")}</p>
<p>{es("In August 1864 Annie Davis, enslaved in Maryland, wrote to President Lincoln to ask if she was free. Her letter was filed. Here you can read it, see what it proves, and follow it to the rest of the story.", "En agosto de 1864, Annie Davis, esclavizada en Maryland, escribió al presidente Lincoln para preguntarle si era libre. Su carta se archivó. Aquí puede leerla, ver qué prueba y seguirla hasta el resto de la historia.")}</p>
<p class="st-go">{btn("index.html", "Enter the Evidence Vault", "Entrar en la Bóveda de evidencias", " primary")}{btn("#here", "See what is here", "Ver qué hay aquí")}</p></div>
<figure><a href="documents/annie-davis-letter.html"><img src="assets/img/start/letter.webp" alt="Annie Davis’s handwritten letter: “Mr president, It is my Desire to be free.”" data-es-alt="La carta manuscrita de Annie Davis: «Señor presidente, es mi deseo ser libre»." width="1100" height="1187" fetchpriority="high"></a><figcaption>{es("Annie Davis to Abraham Lincoln, August 25, 1864.", "Annie Davis a Abraham Lincoln, 25 de agosto de 1864.")} <a href="https://catalog.archives.gov/id/4662543" target="_blank" rel="noopener">{es("U.S. National Archives", "Archivos Nacionales de EE. UU.")}</a></figcaption></figure></section>
<section class="st-here" id="here" aria-labelledby="here-h"><h2 id="here-h" data-es="Qué hay aquí">What is here</h2><ul>{tiles(events, people)}</ul></section>
<section class="st-read" id="read" aria-labelledby="read-h"><header><h2 id="read-h" data-es="Cómo lo sabemos">How we know</h2><p>{es("Every record is built the same way, whoever was responsible: its sources are linked, its doubts are named, and its mistakes are corrected in public. Here is a real one, opened up.", "Todos los registros se construyen igual, sea quien sea el responsable: sus fuentes están enlazadas, sus dudas se nombran y sus errores se corrigen en público. Este es uno real, abierto por partes.")}</p></header>{opened(ev, made["photo"])}
<div class="st-trust"><p>{es("Read the rules we hold ourselves to, what is still missing, and what we got wrong.", "Lea las reglas que seguimos, lo que aún falta y en qué nos equivocamos.")}</p><p class="st-go">{btn("methodology.html", "Methodology", "Metodología")}{btn("transparency.html", "Transparency", "Transparencia")}{btn("corrections.html", "Corrections", "Correcciones")}</p></div></section>
<section class="vault-more" aria-labelledby="today-h"><header><h2 id="today-h" data-es="Empiece hoy con una sola cosa">Begin with one thing today</h2><button class="btn" type="button" id="vault-another" data-es="Ver otro registro">Show another record</button></header>
<div class="vault-more-grid"><div class="vault-today" id="vault-days" aria-live="polite">{made["days"]}</div><div class="vault-sides"><article class="vault-side">{made["lesson"]}</article>{made["people"]}</div></div><ul class="st-learn">{lessons}</ul></section>
<script>(function(){{var day=Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5);['.vault-day','.vault-person'].forEach(function(q){{var all=document.querySelectorAll(q);if(all.length)all[day%all.length].hidden=false;}});}})();</script>
<noscript><style>.vault-day:first-of-type,.vault-side:nth-of-type(2){{display:grid!important}}</style></noscript>
<section class="vault-ask" aria-labelledby="ask-h"><h2 id="ask-h" data-es="Pregunta a Theia">Ask Theia</h2><p>{es("Theia is the archive’s search. She answers with sentences from the records, and says so when there is not enough evidence.", "Theia es el buscador del archivo. Responde con frases de los registros y avisa cuando no hay evidencia suficiente.")}</p>
<form class="st-search" action="index.html" role="search"><span class="theia-eye" aria-hidden="true"></span><input type="search" name="q" required autocomplete="off" enterkeyhint="search" aria-label="Ask Theia a question" data-es-label="Hazle una pregunta a Theia" placeholder="What do you want to know?" data-es-hint="¿Qué quieres saber?"><button class="btn primary" type="submit" data-es="Preguntar">Ask</button></form><ul>{made["searches"]}</ul></section>
<section class="st-care" aria-labelledby="care-h"><img src="assets/img/emblems/flame-192.webp" alt="" width="96" height="96" loading="lazy"><div><h2 id="care-h" data-es="Parte de esto es difícil de leer">Some of this is hard to read</h2>
<p>{es("These records describe killing, abuse and loss, and the people in them were real. Stop whenever you need to. The Sanctuary is a quiet place to sit, or to light a candle for someone.", "Estos registros describen muertes, abusos y pérdidas, y sus protagonistas fueron personas reales. Deténgase cuando lo necesite. El Santuario es un lugar tranquilo para descansar o encender una vela por alguien.")}</p>
<p class="st-go">{btn("sanctuary.html", "Go to the Sanctuary", "Ir al Santuario")}{btn("progress.html", "Read about rescue and repair", "Leer sobre rescate y reparación")}</p></div></section>
<section class="st-places" aria-labelledby="places-h"><h2 id="places-h" data-es="También aquí">Also here</h2><ul>{places()}</ul></section>
<details class="vault-pictures"><summary data-es="Créditos de las imágenes de esta página">Credits for the pictures on this page</summary><h3 data-es="Las ocho partes del sitio">The eight parts of the site</h3><ul>
<li>Historical Literacy Academy: Executive Order 9066, February 19, 1942. <a href="https://catalog.archives.gov/id/124450932" target="_blank" rel="noopener">U.S. National Archives</a>, unrestricted.</li>
<li>Virtual Museum: portrait of Galileo by Justus Sustermans, 1636. <a href="https://commons.wikimedia.org/wiki/File:Justus_Sustermans_-_Portrait_of_Galileo_Galilei,_1636.jpg" target="_blank" rel="noopener">National Maritime Museum, Greenwich</a>, public domain.</li>
<li>Research workspace: Ernest D. Diggs, typist for the war crimes prosecution in Nuremberg. <a href="https://commons.wikimedia.org/wiki/File:Ernest_D._Diggs,_Typist_in_the_Office_of_the_Chief_of_Counsel_for_War_Crimes,_1947.jpg" target="_blank" rel="noopener">U.S. National Archives via Wikimedia Commons</a>, public domain.</li>
<li>Evidence Vault: the documents are credited on <a href="index.html">its own page</a>. The Atlas, the Historical Web and the Celestial Observatory are shown as they look on this site.</li></ul>
<h3 data-es="Retratos">Portraits</h3><ul>{made["faces"]}</ul><h3 data-es="Fotos de las preguntas">Photos beside the questions</h3><ul>{made["asked"]}</ul></details>
</main><footer class="footer"><span>Our Atrocities · Independent, evidence-led public archive</span><nav aria-label="Footer"><a href="methodology.html">Methodology</a><a href="transparency.html">Transparency</a><a href="research.html">Research sources</a><a href="support.html">Support</a><a href="report.html">Report a mistake</a><a href="corrections.html">Corrections</a></nav></footer><script defer src="assets/js/research-tools.js{v}"></script><script defer src="assets/js/vault-front.js{v}"></script><script defer src="assets/js/shared-navigation.js{v}"></script></body></html>
"""

def write(header, seo, version, made, events, people):
    page = build(header, seo, version, made, events, people)
    (ROOT / "start.html").write_text(page, encoding="utf-8")
    return page.count('data-es="')
