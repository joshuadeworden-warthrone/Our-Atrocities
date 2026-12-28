"""Write about.html, Our Mission: why the archive exists, what it covers, one standard for everyone, our corrections, where it stands and how to help.

Every count comes from the data files, so the page never goes out of date. The records and corrections shown are picked by hand in
data/about-front.json. It shares its base styles with the Now page (assets/css/now.css); its own are in assets/css/about.css.
scripts/build_pages.py runs this, after build_now.py has drawn assets/img/now-map.svg.
Addresses used elsewhere on the site: #why #scope #principles #method #archive #limits #contribute #speak-up #support. Keep them.
"""
import re
from build_now import EAST, HEIGHT, NORTH, ROOT, SOUTH, WEST, WIDTH, e_, es, read, xy

LABELS = {"established": ("Established", "Establecido"), "well-documented": ("Well documented", "Bien documentado"), "contested": ("Contested", "En disputa")}
# Location labels that are not a country today, or name one twice. They are left out of the count of countries.
NOT_COUNTRIES = {"Antarctica (Antarctic Treaty area)", "Arctic Ocean", "Central Asia", "International", "International waters", "Various", "worldwide", "Soviet Union", "East Germany", "Türkiye"}
SUGGEST = "https://github.com/joshuadeworden-warthrone/Our-Atrocities/issues/new?template=suggest-event.yml"
GAP = "https://whistleblower.org/"

def build(header, seo, version):
    cfg, media = read("about-front.json"), read("media.json")["events"]
    records = read("events.json") + read("expansion.json") + read("good.json")
    by_id = {ev["id"]: ev for ev in records}
    fixes = read("corrections.json")["corrections"]
    small = lambda src: re.sub(r"^(assets/photos/.+)\.webp$", r"\1-small.webp", src)
    p = lambda en, spanish, cls="": f'<p{f" class={cls}" if cls else ""} data-es="{e_(spanish)}">{en}</p>'
    h2 = lambda key, en, spanish: f'<h2 id="{key}-h" data-es="{e_(spanish)}">{en}</h2>'
    link = lambda href, en, spanish, more="": f'<a href="{e_(href)}"{more} data-es="{e_(spanish)}">{en}</a>'
    out = ' target="_blank" rel="noopener"'
    credit = lambda m: f'<a href="{e_(m["link"])}"{out}>{e_(m["credit"])}</a>'

    # What we document: three promises, each with the parts of the site that keep it
    def part(rid, crop, title, title_es, text, text_es, links):
        m = media[rid][0]
        return (f'<li><a class="abt-frame" href="events/{rid}.html" aria-label="{e_(by_id[rid]["title"])}"><img src="{e_(m["src"])}" alt="{e_(m["alt"])}" loading="lazy" style="object-position:{crop}"></a>'
                f'<h3 data-es="{e_(title_es)}">{title}</h3>{p(text, text_es)}<p class="abt-links">{" ".join(link(*l) for l in links)}</p><p class="abt-credit">{credit(m)}</p></li>')
    parts = "".join([
        part("canada-residential-schools", "50% 60%", "Remember the people.", "Recordar a las personas.",
             "Survivors, victims, witnesses and the people who resisted. Their names and words come before the numbers.", "Sobrevivientes, víctimas, testigos y quienes resistieron. Sus nombres y palabras van antes que las cifras.",
             [("people/index.html", "Human Cost", "El costo humano"), ("progress.html", "Acts of Humanity", "Actos de humanidad")]),
        part("operation-northwoods", "50% 0%", "Examine the record.", "Examinar los registros.",
             "Court files, declassified memos, official inquiries and testimony, with a link so you can read them yourself.", "Expedientes judiciales, memorandos desclasificados, investigaciones oficiales y testimonios, con un enlace para que usted los lea.",
             [("index.html", "Evidence Vault", "Bóveda de evidencia"), ("atlas.html", "Atlas of Humanity", "Atlas de la humanidad"), ("web.html", "Historical Web", "Red histórica")]),
        part("argentina-dirty-war", "60% 30%", "Understand the responsibility.", "Entender la responsabilidad.",
             "Who gave the orders, what they said at the time, and whether anyone ever answered for it.", "Quién dio las órdenes, qué dijo entonces y si alguien respondió por ello.",
             [("power.html", "Power and Accountability", "Poder y rendición de cuentas"), ("history/index.html", "Country histories", "Historia de los países"), ("now.html", "Now", "Ahora")]),
    ])

    # One standard: the same kind of record, whoever was responsible
    cards = []
    for n in cfg["standard"]:
        ev, m = by_id[n["id"]], media[n["id"]][0]
        if ev["status"] != "published": raise SystemExit(f"data/about-front.json: {n['id']} is not published")
        label = LABELS[ev["evidence_strength"]]
        cards.append(f'<li><a href="events/{e_(ev["id"])}.html"><span class="abt-frame"><img src="{e_(small(m["src"]))}" alt="{e_(m["alt"])}" loading="lazy" style="object-position:{n["crop"][0]}% {n["crop"][1]}%"></span>'
                     f'<b>{e_(ev["responsible"][0]["party"])}</b><span class="abt-title">{e_(ev["title"])}</span></a><span class="abt-label is-{ev["evidence_strength"]}">{es(*label)}</span><p class="abt-credit">{credit(m)}</p></li>')

    # When we are wrong
    wrong = []
    for cid in cfg["corrections"]:
        c = next((c for c in fixes if c["id"] == cid), None)
        if not c: raise SystemExit(f"data/about-front.json: no correction {cid}")
        wrong.append(f'<li><p class="abt-was"><b>{es("We said", "Decíamos")}</b><s>{e_(c["before"])}</s></p><div><p class="abt-now"><b>{es("Now it says", "Ahora dice")}</b><span>{e_(c["after"])}</span></p>'
                     f'<p class="abt-why">{e_(c["why"])} <a href="events/{e_(c["record"])}.html">{e_(by_id[c["record"]]["title"])}</a></p></div></li>')

    # Where it stands
    total, done = len(records), sum(ev["status"] == "published" for ev in records)
    states = sum("United States" in ev["location"]["country"] for ev in records)
    places = len({c.strip() for ev in records for c in ev["location"]["country"].split(";")} - NOT_COUNTRIES)
    dots, off = [], 0
    for ev in sorted(records, key=lambda ev: ev["status"] == "published"):
        lng, lat = ev["location"]["lng"], ev["location"]["lat"]
        if not (WEST <= lng <= EAST and SOUTH <= lat <= NORTH): off += 1; continue
        x, y = xy(lng, lat)
        dots.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="1"{"" if ev["status"] == "published" else ' class="w"'}/>')
    fact = lambda big, en, spanish: f'<li><b>{big}</b> {es(en, spanish)}</li>'
    limit = lambda en, spanish, text, text_es: f'<li><h3 data-es="{e_(spanish)}">{en}</h3>{p(text, text_es)}</li>'
    limits = "".join([
        limit("It is not a court.", "No es un tribunal.", "Being listed here is not a verdict. Where a court has ruled, the record says which one and when.", "Figurar aquí no es un veredicto. Si un tribunal ha fallado, el registro dice cuál y cuándo."),
        limit("It is not complete.", "No está completo.", f"We began with the United States, so {states} of {total} records are placed there. An event we have not listed may still have happened.", f"Empezamos por Estados Unidos, así que {states} de {total} registros están allí. Un hecho que no figura aquí también pudo ocurrir."),
        limit("It is not finished.", "No está terminado.", f"{total - done} records are still under review and say so at the top. A link to a source does not mean that we have checked every sentence.", f"{total - done} registros siguen en revisión y lo indican al comienzo. Un enlace a una fuente no significa que hayamos comprobado cada frase."),
        limit("It is not illustrated with fakes.", "No se ilustra con falsificaciones.", "We do not knowingly present a generated image as a historical one. Each photo on this page links to where it came from.", "No presentamos a sabiendas una imagen generada como histórica. Cada foto de esta página enlaza a su origen."),
    ])

    # The rules we hold ourselves to
    rule = lambda en, spanish, text, text_es: f'<div><dt data-es="{e_(spanish)}">{en}</dt><dd data-es="{e_(text_es)}">{text}</dd></div>'
    rules = "".join([
        rule("Evidence above allegiance", "La evidencia antes que la lealtad", "A source’s interests matter, but we test what it says. We do not accept or dismiss it because of who said it.", "Los intereses de una fuente importan, pero comprobamos lo que dice. No la aceptamos ni la descartamos por ser de quien es."),
        rule("Human dignity above spectacle", "La dignidad antes que el espectáculo", "Suffering is not entertainment or a contest. We handle painful images and testimony with care.", "El sufrimiento no es entretenimiento ni una competencia. Tratamos con cuidado las imágenes y los testimonios dolorosos."),
        rule("Context above simplification", "El contexto antes que la simplificación", "Explaining why something happened does not excuse it. We name those responsible, never a whole people.", "Explicar por qué ocurrió algo no lo justifica. Nombramos a los responsables, nunca a todo un pueblo."),
        rule("Openness above certainty", "La transparencia antes que la certeza", "We show what is disputed, what is missing and what we have not finished checking.", "Mostramos lo que se disputa, lo que falta y lo que aún no hemos terminado de comprobar."),
    ])
    step = lambda en, spanish, text, text_es: f'<li><h3 data-es="{e_(spanish)}">{en}</h3>{p(text, text_es)}</li>'
    steps = "".join([
        step("Find the record", "Buscar el registro", "We look for court files, archives, official inquiries, testimony and careful scholarship.", "Buscamos expedientes, archivos, investigaciones oficiales, testimonios y estudios rigurosos."),
        step("Open every source", "Abrir cada fuente", "We compare each claim with a source we have opened, and look for what contradicts it.", "Comparamos cada afirmación con una fuente que hemos abierto y buscamos lo que la contradice."),
        step("Label the evidence", "Calificar la evidencia", "The label says how strong the evidence is. What is disputed gets its own section.", "La etiqueta indica la solidez de la evidencia. Lo que se disputa tiene su propia sección."),
        step("Publish, then keep checking", "Publicar y seguir comprobando", "Drafts stay marked as under review. When better evidence appears, the record changes.", "Los borradores siguen marcados como en revisión. Si aparece mejor evidencia, el registro cambia."),
    ])

    who = cfg.get("who")
    who_html = (f'<section class="abt-who" id="who" aria-labelledby="who-h">{h2("who", "Who runs this", "Quién está detrás")}<div>'
                + "".join(p(e_(a), b) for a, b in zip(who["text"], who["text_es"])) + "</div></section>\n") if who else ""
    parade = media["east-st-louis-massacre-1917"][0]
    v = f"?v={version}"
    return f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Our Mission | Our Atrocities</title><meta name="description" content="Why Our Atrocities exists, the one standard it holds everyone to, what it has got wrong, and what it cannot tell you yet.">
{seo}
<link rel="icon" href="assets/img/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="assets/img/favicon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="assets/img/apple-touch-icon.png"><link rel="stylesheet" href="assets/css/research.css{v}"><link rel="stylesheet" href="assets/css/now.css{v}"><link rel="stylesheet" href="assets/css/about.css{v}"></head>
<body><!-- Written by scripts/build_about.py. Edit that file, not this one. --><a class="skip" href="#main">Skip to content</a>{header}
<main class="now-page abt-page" id="main">
<section class="abt-hero" aria-labelledby="mission-title"><img src="assets/img/about-parade.webp" srcset="assets/img/about-parade-small.webp 1200w, assets/img/about-parade-phone.webp 1500w, assets/img/about-parade.webp 2400w" sizes="(max-width:760px) 180vw, 100vw" width="2400" height="1366" alt="Hundreds of Black women in white march in rows down Fifth Avenue. A man in front carries a sign: The first blood for American independence was shed by a Negro, Crispus Attucks." fetchpriority="high">
<div class="abt-intro"><h1 id="mission-title">{es("History must be remembered.", "La historia debe recordarse.")} <em data-es="La evidencia debe guiar.">Evidence must lead.</em></h1>
<div><p class="abt-slogan">{es("Discover history.", "Descubra la historia.")} {es("Examine the evidence.", "Examine la evidencia.")} {es("Remember humanity.", "Recuerde a la humanidad.")}</p>
<p class="abt-statement" data-es="Comprometidos a documentar la historia con evidencia, sin importar quién sea el responsable.">Committed to documenting history through evidence, regardless of who's responsible.</p>
<p class="abt-actions">{link("atlas.html", "Explore the atlas", "Explorar el atlas", ' class="btn primary"')}{link("methodology.html", "How we check records", "Cómo comprobamos los registros", ' class="btn secondary"')}</p></div></div></section>
<p class="abt-caption">{es("The Silent Parade, New York City, July 28, 1917. Marchers protested the killings in", "El Desfile Silencioso, Nueva York, 28 de julio de 1917. Protestaban por las muertes de")} <a href="events/east-st-louis-massacre-1917.html">East St. Louis</a>. <a href="{e_(parade["link"])}"{out}>{es("Library of Congress, public domain", "Biblioteca del Congreso, dominio público")}</a></p>
<section class="abt-take" aria-label="Take part" data-es-label="Participe"><ul>
<li><a href="support.html"><img src="assets/img/emblems/mission-192.webp" alt="" width="96" height="96" loading="lazy"><h2 data-es="Apoyar nuestra misión">Support Our Mission</h2><p data-es="Por qué hay que conservar el registro y qué se necesita para hacerlo.">Why the record must be kept, and what keeping it takes.</p></a></li>
<li><a href="guardians.html"><img src="assets/img/guardians/emblem-192.webp" alt="" width="96" height="96" loading="lazy"><h2 data-es="Guardianes de la Historia">Guardians of History</h2><p data-es="Una comunidad voluntaria. Gratuita y con el mismo emblema para todos.">A voluntary community. Free, with one emblem for everyone.</p></a></li>
<li><a href="give-to-humanity.html"><img src="assets/img/emblems/humanity-192.webp" alt="" width="96" height="96" loading="lazy"><h2 data-es="Dar a la humanidad">Give to Humanity</h2><p data-es="Cómo comprobar una organización antes de darle dinero.">How to check a charity before you give to one.</p></a></li></ul>
<p class="abt-links">{link("funding.html", "How we are funded, and why no supporter can change what we publish", "Cómo nos financiamos y por qué ningún colaborador puede cambiar lo que publicamos")}</p></section>
<section class="abt-why-we" id="why" aria-labelledby="why-h">{h2("why", "Why we exist", "Por qué existimos")}
<div>{p("History is the lived experience of people, including those whose voices were suppressed and whose stories were left out of public memory.", "La historia es la experiencia vivida de las personas, incluidas aquellas cuyas voces fueron silenciadas y cuyas historias quedaron fuera de la memoria pública.", "abt-lead")}
<div class="abt-two">{p("Our Atrocities makes that record easier to find, examine and understand. We began with atrocities and abuses connected to the United States, and we are building a wider archive across countries, institutions and political systems.", "Our Atrocities hace que ese registro sea más fácil de encontrar, examinar y entender. Empezamos con las atrocidades y los abusos vinculados a Estados Unidos y estamos ampliando el archivo a otros países, instituciones y sistemas políticos.")}
{p("Accountability is not hostility toward a country or its people. It is a refusal to minimize harm because it was committed by a familiar institution, a powerful government or a group we identify with.", "Exigir responsabilidad no es hostilidad hacia un país ni hacia su gente. Es negarse a minimizar un daño porque lo cometió una institución conocida, un gobierno poderoso o un grupo con el que nos identificamos.")}</div></div></section>
<section class="abt-parts" id="scope" aria-labelledby="scope-h">{h2("scope", "What we document", "Qué documentamos")}<ul>{parts}</ul></section>
<section class="abt-standard" id="principles" aria-labelledby="principles-h"><header>{h2("principles", "One standard, whoever did it", "Una sola norma, sea quien sea el responsable")}{p("Each record below names the party the evidence points to. The label under it says how strong the evidence is, and never how grave the harm was.", "Cada registro nombra a la parte que señala la evidencia. La etiqueta indica la solidez de la evidencia, nunca la gravedad del daño.")}</header>
<ul>{"".join(cards)}</ul><dl>{rules}</dl></section>
<section class="abt-method" id="method" aria-labelledby="method-h">{h2("method", "How a record is made", "Cómo se hace un registro")}<ol>{steps}</ol><p class="abt-links">{link("methodology.html", "Read the full methodology", "Leer la metodología completa")} {link("research.html", "Browse research sources", "Ver las fuentes de investigación")}</p></section>
<section class="abt-wrong" id="corrections" aria-labelledby="corrections-h"><header>{h2("corrections", "When we are wrong, we say so", "Cuando nos equivocamos, lo decimos")}{p("These mistakes were on this site. We keep a public list of what changed and why.", "Estos errores estuvieron en este sitio. Mantenemos una lista pública de lo que cambió y por qué.")}</header>
<ol>{"".join(wrong)}</ol><p class="abt-links">{link("corrections.html", f"See all {len(fixes)} corrections", f"Ver las {len(fixes)} correcciones")} {link("report.html", "Report a mistake", "Informar de un error")}</p></section>
<section class="abt-stands" id="archive" aria-labelledby="archive-h">{h2("archive", "Where the archive stands today", "En qué punto está el archivo")}
<div class="abt-map"><img src="assets/img/now-map.svg{v}" alt="" width="{WIDTH * 5:.0f}" height="{HEIGHT * 5}" loading="lazy"><svg viewBox="0 0 {WIDTH:.1f} {HEIGHT}" role="img" aria-label="Map with one dot for each record">{"".join(dots)}</svg></div>
<div class="abt-facts"><ul>{fact(total, "records", "registros")}{fact(places, "countries and territories", "países y territorios")}<li class="is-done"><b>{done}</b> {es("published", "publicados")}</li><li class="is-wait"><b>{total - done}</b> {es("under review", "en revisión")}</li></ul>
<p class="abt-off">{es(f"{off} records lie outside this map, such as Hawaii and Antarctica.", f"{off} registros quedan fuera de este mapa, como los de Hawái y la Antártida.")} {link("transparency.html", "See the full progress report", "Ver el informe completo")}</p></div>
<div class="abt-limits" id="limits"><h3 class="abt-sub" data-es="Lo que no es">What it is not</h3><ul>{limits}</ul></div></section>
{who_html}<section class="abt-help" id="contribute" aria-labelledby="contribute-h">{h2("contribute", "Help preserve the record", "Ayude a preservar los registros")}
<ul><li><h3>{link(SUGGEST, "Suggest an event", "Proponga un hecho", out)}</h3>{p("Tell us what is missing and where the records are. The form is on GitHub, needs a free account, and is public.", "Díganos qué falta y dónde están los registros. El formulario está en GitHub, requiere una cuenta gratuita y es público.")}</li>
<li><h3>{link("report.html", "Report a mistake", "Informe de un error")}</h3>{p("Name the record, the sentence and the source that shows it is wrong.", "Indique el registro, la frase y la fuente que demuestra el error.")}</li>
<li><h3>{link("teachers.html", "Teach this history", "Enseñe esta historia")}</h3>{p("Free lessons, real documents and guides for a classroom.", "Lecciones gratuitas, documentos reales y guías para el aula.")}</li></ul></section>
<section class="abt-inside" id="speak-up" aria-labelledby="speak-h">{h2("speak", "If you have inside knowledge", "Si tiene información desde dentro")}
<div><p class="abt-stop" data-es="No la publique en nuestros formularios.">Do not post it in our forms.</p>{p("Everything sent through GitHub is public. Details that only an insider would know can identify you as surely as your name.", "Todo lo que se envía por GitHub es público. Los detalles que solo conoce alguien de dentro pueden identificarle tanto como su nombre.")}
<p>{es("Talk to a whistleblower lawyer first. The", "Hable antes con un abogado especializado en denunciantes.")} <a href="{GAP}">Government Accountability Project</a>{es(", a nonprofit that has defended whistleblowers since 1977, offers free confidential advice.", " es una organización sin fines de lucro que defiende a denunciantes desde 1977 y ofrece asesoría gratuita y confidencial.")}</p>
<p class="abt-links">{link(GAP + "wp-content/uploads/2021/03/Truth-Telling-in-Government_2nd-Edition.pdf", "Guide for federal employees", "Guía para empleados federales")} {link(GAP + "wp-content/uploads/2026/01/Government-Accountability-Project-Military-Whistleblowing-Guide.pdf", "Guide for service members", "Guía para militares")} {link(GAP + "resources/", "Other guides", "Otras guías")}</p></div>
<div><h3 data-es="Su consejo principal">Their core advice</h3><ul>
<li data-es="Lleve un registro con fechas.">Keep a dated log.</li><li data-es="Guarde solo los documentos que tiene permiso de guardar.">Keep only records you are allowed to keep.</li><li data-es="Nunca use teléfonos, computadoras ni horas de trabajo para contactar a personas de fuera.">Never use work phones, computers or hours to contact outsiders.</li><li data-es="Nunca comparta información clasificada fuera de los canales oficiales.">Never share classified information outside official channels.</li></ul>
{p("We publish an insider’s account only when documents, other witnesses or an official inquiry back it up.", "Publicamos el relato de alguien de dentro solo si lo respaldan documentos, otros testigos o una investigación oficial.")}</div></section>
<section class="abt-support" id="support" aria-labelledby="support-h">{h2("support", "Free to read. No paywall.", "Lectura gratuita. Sin muro de pago.")}
<div>{p("Contributions are not open yet. When they are, they will support research time, access to records, translation, hosting and verification. Giving will be voluntary and will buy no say over what we publish.", "Las contribuciones aún no están abiertas. Cuando lo estén, apoyarán la investigación, el acceso a registros, la traducción, el alojamiento y la verificación. Serán voluntarias y no darán ninguna influencia sobre lo que publicamos.")}
<p class="abt-links">{link("support.html", "Support Our Mission", "Apoyar nuestra misión")} {link("funding.html", "Funding and Independence", "Financiación e independencia")}</p>{p("Our Atrocities is not a registered charity. Donations are not tax-deductible.", "Our Atrocities no es una organización benéfica registrada. Las donaciones no son deducibles de impuestos.", "abt-small")}
<label class="now-language">Language / Idioma <select id="now-language"><option value="en">English</option><option value="es">Español</option></select></label></div></section>
</main><footer class="footer"><span>Our Atrocities · Independent, evidence-led public archive</span><nav aria-label="Footer"><a href="methodology.html">Methodology</a><a href="transparency.html">Transparency</a><a href="research.html">Research sources</a><a href="support.html">Support</a><a href="report.html">Report a mistake</a><a href="corrections.html">Corrections</a></nav></footer><script defer src="assets/js/research-tools.js{v}"></script><script defer src="assets/js/about.js{v}"></script><script defer src="assets/js/shared-navigation.js{v}"></script></body></html>
"""

def write(header, seo, version):
    page = build(header, seo, version)
    (ROOT / "about.html").write_text(page, encoding="utf-8")
    return page.count('data-es="')
