"""Write the pages inside Our Mission: support.html, guardians.html, give-to-humanity.html and funding.html.

What may be said about money comes from data/support.json, and every count from the archive's own data. The pages share their base styles with
About (assets/css/now.css); their own are in assets/css/mission.css and their script is assets/js/mission.js. How it all fits: docs/support.md.
scripts/build_pages.py runs this.
"""
from build_now import ROOT, e_, es, read

OUT_LINK = ' target="_blank" rel="noopener"'
FOOT = ('<footer class="footer"><span>Our Atrocities · Independent, evidence-led public archive</span><nav aria-label="Footer"><a href="methodology.html">Methodology</a><a href="transparency.html">Transparency</a>'
        '<a href="research.html">Research sources</a><a href="support.html">Support</a><a href="report.html">Report a mistake</a><a href="corrections.html">Corrections</a></nav></footer>')
PAGES = {
    "support.html": ("Support Our Mission", "Why the record must be kept, what keeping it takes, and how to help. Everything here stays free to read."),
    "guardians.html": ("Guardians of History", "A voluntary community for anyone who helps keep the record of humanity. Free to join, with one emblem for everyone."),
    "give-to-humanity.html": ("Give to Humanity", "How to check a charity before you give, and the evidence we will ask of any charity we recommend."),
    "funding.html": ("Funding and Independence", "Where the money stands, the rules for every contribution, and why no supporter can change what we publish."),
}

def p(en, spanish, cls=""): return f'<p{f" class={chr(34)}{cls}{chr(34)}" if cls else ""} data-es="{e_(spanish)}">{en}</p>'
def h(level, en, spanish, more=""): return f'<h{level}{more} data-es="{e_(spanish)}">{en}</h{level}>'
def a(href, en, spanish, cls="", more=""): return f'<a{f" class={chr(34)}{cls}{chr(34)}" if cls else ""} href="{e_(href)}"{OUT_LINK if href.startswith("http") else ""}{more} data-es="{e_(spanish)}">{en}</a>'
def credit(m): return f'<a href="{e_(m["link"])}"{OUT_LINK}>{e_(m["credit"])}</a>'
def language(): return '<label class="now-language">Language / Idioma <select id="now-language"><option value="en">English</option><option value="es">Español</option></select></label>'

def family(here):
    """The three things that must never be mixed up, each in a few words. At the foot of all of their pages."""
    items = [("support.html", "Support Our Mission", "Apoyar nuestra misión", "Pays for the archive itself.", "Paga el archivo mismo."),
             ("guardians.html", "Guardians of History", "Guardianes de la Historia", "A community. Free, and open to everyone.", "Una comunidad. Gratuita y abierta a todos."),
             ("give-to-humanity.html", "Give to Humanity", "Dar a la humanidad", "For other charities that help people today.", "Para otras organizaciones que ayudan hoy."),
             ("funding.html", "Funding and Independence", "Financiación e independencia", "The rules that all of it follows.", "Las normas que todo ello sigue.")]
    return ('<nav class="mis-family" aria-label="Our Mission"><ul>' + "".join(
        f'<li><a href="{u}"><b data-es="{e_(s)}">{t}</b>{es(d, ds)}</a></li>' for u, t, s, d, ds in items if u != here) + f'</ul>{language()}</nav>')

def support(cfg, stats, waiting, people):
    photo = read("media.json")["events"]["jeju-uprising"][0]
    vann = read("portraits.json")["vann-nath"]
    unsaved = stats["citations"] - stats["archived_citations"]
    def duty(pid, img, alt, crop, title, title_es, story, need, by):
        return (f'<li class="mis-duty" id="{pid}"><figure><img src="{img}" alt="{e_(alt)}" loading="lazy" style="object-position:{crop}"><figcaption>{by}</figcaption></figure>'
                f'<div>{h(3, title, title_es)}{story}{need}{a("#contribute", "Give to this work", "Dar para este trabajo", "mis-pick", f" data-purpose={chr(34)}{pid}{chr(34)}")}</div></li>')
    need = lambda en, spanish: p(en, spanish, "mis-need")
    duties = "".join([
        duty("truth", vann["src"], vann["alt"], "50% 12%", "Preserve the Truth", "Preservar la verdad",
             f'<p>{es("Vann Nath was kept alive in the S-21 prison to paint portraits of Pol Pot. Afterward he painted what he had seen there. In 2009 he became the first survivor to testify against the man who ran it.", "A Vann Nath lo mantuvieron con vida en la prisión S-21 para pintar retratos de Pol Pot. Después pintó lo que había visto allí. En 2009 fue el primer sobreviviente en testificar contra el hombre que la dirigía.")} {a("people/vann-nath.html", "Read his story", "Leer su historia")}</p>',
             need(f"Web pages vanish. {unsaved:,} of the {stats['citations']:,} source links in this archive have no saved copy yet. This work saves them, and pays for research time and access to records.",
                  f"Las páginas web desaparecen. {unsaved} de los {stats['citations']} enlaces a fuentes de este archivo aún no tienen copia guardada. Este trabajo las guarda y paga tiempo de investigación y acceso a registros."),
             credit(vann) + f' ({es("CC BY 2.0", "CC BY 2.0")})'),
        duty("educate", "assets/photos/jacobs-free-school-founded-by-harriet-jacobs-ori-d1d8a3.webp", "A large group of children and adults standing in front of a long wooden schoolhouse, 1864", "50% 30%", "Educate Humanity", "Educar a la humanidad",
             f'<p>{es("Harriet Jacobs escaped slavery after seven years hidden in a crawl space. She and her daughter then taught at this school in Alexandria, Virginia. She is in the photograph with her pupils.", "Harriet Jacobs escapó de la esclavitud tras siete años escondida en un hueco bajo el tejado. Después, ella y su hija enseñaron en esta escuela de Alexandria, Virginia. Aparece en la fotografía con sus alumnos.")} {a("people/harriet-jacobs.html", "Read her story", "Leer su historia")}</p>',
             need("Our lessons are free and need no account. This work pays for new ones, for translation, and for the museum.", "Nuestras lecciones son gratuitas y no requieren cuenta. Este trabajo paga otras nuevas, la traducción y el museo."),
             f'<a href="https://commons.wikimedia.org/wiki/File:Jacobs_Free_School,_founded_by_Harriet_Jacobs_-_Original.jpg"{OUT_LINK}>Robert Langmuir African American Photograph Collection, Emory University, 1864, public domain</a>'),
        duty("remember", photo["src"], photo["alt"], "50% 50%", "Remember Every Life", "Recordar cada vida",
             f'<p>{es("On the Korean island of Jeju, the dead of 1948 are carved in stone by name. Many others are still waiting. For decades the girl filmed looking out of a train at Westerbork had no name. In the 1990s a journalist found it: Settela Steinbach.", "En la isla coreana de Jeju, los muertos de 1948 están grabados en piedra por su nombre. Muchos otros aún esperan. Durante décadas, la niña filmada mirando desde un tren en Westerbork no tuvo nombre. En los años noventa un periodista lo encontró: Settela Steinbach.")} {a("people/settela-steinbach.html", "Read her story", "Leer su historia")}</p>',
             need(f"We have told the stories of {people} people so far. This work finds the next ones, from records that can be checked.", f"Hasta ahora hemos contado las historias de {people} personas. Este trabajo encuentra las siguientes, en registros que se pueden comprobar."),
             credit(photo)),
        duty("protect", "assets/img/mission-earthrise.webp", "The Earth, half lit, rising over the gray surface of the Moon", "50% 50%", "Protect the Future", "Proteger el futuro",
             p("On December 24, 1968, the crew of Apollo 8 photographed the Earth rising over the Moon. Everyone in every record we keep lived there, and so will everyone who reads it next.", "El 24 de diciembre de 1968, la tripulación del Apolo 8 fotografió la Tierra saliendo sobre la Luna. Todas las personas de nuestros registros vivieron allí, y también quienes los lean después."),
             need("An archive is only useful while it stays online. This work pays for hosting, backups, security, and access for people with disabilities.", "Un archivo solo sirve mientras sigue en línea. Este trabajo paga el alojamiento, las copias de seguridad, la protección y el acceso para personas con discapacidad."),
             f'<a href="https://commons.wikimedia.org/wiki/File:NASA_Earthrise_AS08-14-2383_Apollo_8_1968-12-24.jpg"{OUT_LINK}>NASA, Bill Anders, 1968, public domain</a>'),
    ])
    money = lambda n: f"${n:,}"
    def amounts(kind):
        return "".join(f'<label class="mis-amount"><input type="radio" name="{kind}" value="{n}"{" checked" if n == cfg["suggested"]["start"][kind] else ""}><span>{money(n)}</span></label>' for n in cfg["suggested"][kind]) + \
               f'<label class="mis-amount"><input type="radio" name="{kind}" value="other"><span data-es="Otra">Other</span></label>'
    purposes = "".join(f'<label class="mis-choice"><input type="radio" name="purpose" value="{x["id"]}"{" checked" if not i else ""}><span><b data-es="{e_(x["es"])}">{x["en"]}</b><small data-es="{e_(x["es_note"])}">{x["en_note"]}</small></span></label>' for i, x in enumerate(cfg["purposes"]))
    row = lambda key, en, spanish, val="", val_es="": f'<div><dt data-es="{e_(spanish)}">{en}</dt><dd id="sum-{key}"{f" data-es={chr(34)}{e_(val_es)}{chr(34)}" if val_es else ""}>{val}</dd></div>'
    return f"""<main class="now-page mis-page mis-support" id="main">
<section class="mis-hero" aria-labelledby="top-h"><picture><source media="(max-width:760px)" srcset="assets/img/mission-scrolls-small.webp"><img src="assets/img/mission-scrolls.webp" width="1878" height="1510" alt="In a vaulted cellar, a man in uniform and a prayer shawl leans over an unrolled Torah scroll. Hundreds more lie in heaps around him." fetchpriority="high"></picture>
<div><h1 id="top-h" data-es="LA HISTORIA NO DEBE OLVIDARSE.">HISTORY MUST NOT BE FORGOTTEN.</h1>
<p class="mis-lead">{es("Every life mattered.", "Cada vida importó.")} {es("Every truth deserves preservation.", "Cada verdad merece conservarse.")} {es("Every generation deserves to know.", "Cada generación merece saber.")}</p>
<p class="abt-actions">{a("#contribute", "Choose a contribution", "Elegir una contribución", "btn primary")}{a("#work", "See what it pays for", "Ver para qué sirve", "btn secondary")}</p></div></section>
<p class="mis-caption">{es("Frankfurt, July 6, 1945. U.S. Army chaplain Samuel Blinder examines one of hundreds of Torah scrolls the Nazis had stolen from across occupied Europe.", "Fráncfort, 6 de julio de 1945. El capellán del ejército estadounidense Samuel Blinder examina uno de los cientos de rollos de la Torá que los nazis habían robado en la Europa ocupada.")} <a href="https://www.docsteach.org/documents/document/cellar-race-institute-frankfurt-germany-torah-sacred-scrolls"{OUT_LINK}>{es("National Archives, public domain", "Archivos Nacionales de EE. UU., dominio público")}</a></p>
<section class="mis-buried" aria-labelledby="buried-h"><blockquote><p id="buried-h" data-es="«Lo que no pudimos gritar al mundo, lo hemos enterrado en la tierra».">“What we were unable to shout out to the world, we have buried in the ground.”</p>
<footer>{es("Dawid Graber, age 19, Warsaw ghetto, August 3, 1942", "Dawid Graber, 19 años, gueto de Varsovia, 3 de agosto de 1942")}</footer></blockquote>
<div>{p("He was helping to bury ten tin boxes. Inside were papers gathered in secret by Emanuel Ringelblum and dozens of others in the ghetto, so that the world would know what had been done to them, in their own words.", "Estaba ayudando a enterrar diez cajas de hojalata. Dentro había papeles reunidos en secreto por Emanuel Ringelblum y decenas de personas más del gueto, para que el mundo supiera, con sus propias palabras, lo que les habían hecho.")}
{p("The boxes were dug up in 1946. Two milk cans followed in 1950. The last part of the archive has never been found.", "Las cajas se desenterraron en 1946. En 1950 aparecieron dos lecheras. La última parte del archivo nunca se ha encontrado.")}
<p class="mis-src"><a href="https://encyclopedia.ushmm.org/content/en/article/the-oneg-shabbat-archive"{OUT_LINK}>United States Holocaust Memorial Museum</a> <a href="https://www.jhi.pl/en/articles/monday-august-3-4-pm-well-be-burying-the-last-part-in-a-moment,6184"{OUT_LINK}>{es("Jewish Historical Institute, Warsaw (translation by Olga Drenda)", "Instituto Histórico Judío, Varsovia (traducción al inglés de Olga Drenda)")}</a></p></div></section>
<section class="mis-work" id="work" aria-labelledby="work-h"><header>{h(2, "Knowledge is humanity’s inheritance", "El conocimiento es la herencia de la humanidad", ' id="work-h"')}{p("People risked their lives to leave us the record. Keeping it is ordinary, patient work, and it falls to us in four parts.", "Hubo quienes arriesgaron la vida para dejarnos el registro. Conservarlo es un trabajo corriente y paciente, y nos toca en cuatro partes.")}</header><ol>{duties}</ol></section>
<section class="mis-give" id="contribute" aria-labelledby="give-h"><header>{h(2, "Choose a contribution", "Elija una contribución", ' id="give-h"')}
<p class="mis-closed" role="note"><b data-es="Las contribuciones por esta página aún no están abiertas.">Contributions through this page are not open yet.</b> {es("You can look through every choice. Nothing you enter is saved, sent or charged.", "Puede ver todas las opciones. Nada de lo que escriba se guarda, se envía ni se cobra.")} {a("funding.html#open", "What has to happen first", "Qué debe ocurrir antes")}</p></header>
<form id="give" novalidate><div class="mis-fields">
<fieldset class="mis-when"><legend data-es="Frecuencia">How often</legend><label><input type="radio" name="when" value="once" checked><span data-es="Una vez">One time</span></label><label><input type="radio" name="when" value="monthly"><span data-es="Cada mes">Monthly</span></label></fieldset>
<fieldset id="set-once"><legend data-es="Cantidad">Amount</legend><div class="mis-amounts">{amounts("once")}</div></fieldset>
<fieldset id="set-monthly" hidden disabled><legend data-es="Cantidad al mes">Amount each month</legend><div class="mis-amounts">{amounts("monthly")}</div></fieldset>
<p class="mis-other" id="other-row" hidden><label for="other" data-es="Su cantidad, en dólares">Your amount, in dollars</label><input id="other" inputmode="decimal" autocomplete="off" aria-describedby="other-error"><span id="other-error" class="mis-error" role="alert"></span></p>
<fieldset><legend data-es="Destino">What it is for</legend>{purposes}</fieldset>
<details class="mis-more"><summary data-es="En memoria o en honor de alguien">In memory or in honor of someone</summary><div><label><input type="radio" name="tribute" value="" checked><span data-es="No">No</span></label><label><input type="radio" name="tribute" value="memory"><span data-es="En memoria de">In memory of</span></label><label><input type="radio" name="tribute" value="honor"><span data-es="En honor de">In honor of</span></label><p id="tribute-row" hidden><label for="tribute-name" data-es="Su nombre">Their name</label><input id="tribute-name" maxlength="80" autocomplete="off"></p></div></details>
<fieldset><legend data-es="Reconocimiento">Recognition</legend><label class="mis-choice"><input type="radio" name="public" value="no" checked><span><b data-es="Mantener privada mi contribución">Keep my contribution private</b></span></label><label class="mis-choice"><input type="radio" name="public" value="yes"><span><b data-es="Agradecerme por mi nombre">Thank me by name</b><small data-es="El nombre que usted elija. Nunca la cantidad.">The name you choose. Never the amount.</small></span></label><p id="public-row" hidden><label for="public-name" data-es="Nombre que se mostrará">Name to show</label><input id="public-name" maxlength="80" autocomplete="off"></p></fieldset>
</div><aside class="mis-sum" aria-labelledby="sum-h">{h(3, "Your contribution", "Su contribución", ' id="sum-h"')}<p class="mis-total" id="sum-total" aria-live="polite">$25</p><p id="sum-when" data-es="una sola vez">one time</p><dl>
{row("to", "To", "Para", "Our Atrocities")}{row("for", "For", "Destino", "General Operating Fund", "Fondo operativo general")}{row("tribute", "Tribute", "Homenaje", "None", "Ninguno")}{row("name", "Recognition", "Reconocimiento", "Private", "Privada")}{row("fee", "Fees", "Comisiones", "Shown here once a payment company is chosen", "Se mostrarán aquí cuando se elija una empresa de pagos")}{row("tax", "Tax", "Impuestos", "Not tax-deductible", "No deducible")}</dl>
<button class="btn primary" type="submit" disabled data-es="Aún no está abierto">Not open yet</button>
<p class="mis-fine">{es("No extra is ever added to your amount. A monthly contribution can be cancelled at any time.", "Nunca se añade nada a su cantidad. Una contribución mensual se puede cancelar en cualquier momento.")} {a("funding.html", "Funding rules", "Normas de financiación")}</p></aside></form></section>
<section class="mis-belong" aria-labelledby="belong-h"><img src="assets/img/guardians/emblem-600.webp" width="600" height="600" alt="The Guardians of History emblem: a shield holding a golden eye, the Earth, a flame and an open book" loading="lazy"><div>{h(2, "You already belong here", "Usted ya forma parte de esto", ' id="belong-h"')}
{p("Every record, lesson and film here is free to read, and always will be. Guardians of History is open to anyone who helps keep the record, whether or not they give.", "Todos los registros, lecciones y películas son gratuitos y siempre lo serán. Guardianes de la Historia está abierto a quien ayude a conservar el registro, dé dinero o no.")}
<p class="abt-actions">{a("guardians.html", "Become a Guardian", "Ser Guardián", "btn secondary")}</p></div></section>
{family("support.html")}</main><a class="mis-bar btn primary" href="#contribute" hidden data-es="Elegir una contribución">Choose a contribution</a>"""

def guardians():
    papers = [("eye", "The Eye", "El ojo"), ("shield", "The Shield", "El escudo")]
    wall = "".join(f'<li><img src="assets/img/guardians/{k}-preview.webp" width="800" height="450" alt="" loading="lazy"><h3 data-es="{e_(s)}">{t}</h3><p class="abt-links"><a href="assets/img/guardians/{k}-desktop.jpg" download="guardians-of-history-{k}-computer.jpg" data-es="Computadora, 3840 × 2160">Computer, 3840 × 2160</a><a href="assets/img/guardians/{k}-phone.jpg" download="guardians-of-history-{k}-phone.jpg" data-es="Teléfono, 1440 × 3120">Phone, 1440 × 3120</a></p></li>' for k, t, s in papers)
    parts = [("", "No description", "Sin descripción"), ("Reader", "Reader", "Lector/a"), ("Teacher", "Teacher", "Docente"), ("Student", "Student", "Estudiante"), ("Researcher", "Researcher", "Investigador/a"), ("Translator", "Translator", "Traductor/a"), ("Keeper of Family History", "Keeper of family history", "Guardián de la historia familiar"), ("Supporter", "Supporter", "Colaborador/a")]
    later = [("Receipts, and a summary of each year", "Recibos y un resumen de cada año", "Sent by email. No account to make.", "Por correo electrónico. Sin crear una cuenta."),
             ("Contribution history, and changing or stopping a monthly gift", "Historial de contribuciones y cambiar o detener una aportación mensual", "Through a private link sent to your email address by the payment company.", "Mediante un enlace privado que la empresa de pagos envía a su correo."),
             ("Thanks by name, if you ask for it", "Agradecimiento por su nombre, si lo pide", "Never with an amount.", "Nunca con una cantidad."),
             ("Invitations to educational events, if you ask for them", "Invitaciones a actos educativos, si las pide", "None are planned yet.", "Aún no hay ninguno previsto.")]
    return f"""<main class="now-page mis-page mis-guard" id="main">
<section class="mis-crest" aria-labelledby="top-h"><img src="assets/img/guardians/emblem-1200.webp" srcset="assets/img/guardians/emblem-600.webp 600w, assets/img/guardians/emblem-1200.webp 1200w" sizes="(max-width:760px) 82vw, 620px" width="1200" height="1200" alt="A shield of blackened gold. On it a golden eye holds the Earth, with a red flame above and an open book below." fetchpriority="high">
<div><h1 id="top-h" data-es="Guardianes de la Historia">Guardians of History</h1><p class="mis-motto">{es("Remember the past.", "Recordar el pasado.")} {es("Defend the truth.", "Defender la verdad.")} {es("Protect the future.", "Proteger el futuro.")}</p>
{p("A voluntary community of people who help keep the record of humanity. It is free. There is nothing to sign up for, and everyone carries the same emblem.", "Una comunidad voluntaria de personas que ayudan a conservar el registro de la humanidad. Es gratuita. No hay que inscribirse, y todos llevan el mismo emblema.", "mis-sub")}
<p class="abt-actions">{a("#card", "Make your Guardian card", "Crear su tarjeta de Guardián", "btn primary")}</p></div></section>
<section class="mis-do" aria-labelledby="do-h">{h(2, "What a Guardian does", "Qué hace un Guardián", ' id="do-h"')}<ul>
<li>{h(3, "Remember the past", "Recordar el pasado")}{p("Learn one person’s name and story. Light a candle for them.", "Aprenda el nombre y la historia de una persona. Encienda una vela por ella.")}<p class="abt-links">{a("people/index.html", "Human Cost", "El costo humano")}{a("sanctuary.html#flame", "Eternal Flame", "Llama eterna")}</p></li>
<li>{h(3, "Defend the truth", "Defender la verdad")}{p("Read the sources. Tell us when a record is wrong, and what proves it.", "Lea las fuentes. Díganos cuándo un registro está equivocado y qué lo demuestra.")}<p class="abt-links">{a("report.html", "Report a mistake", "Informar de un error")}{a("research.html", "Research sources", "Fuentes")}</p></li>
<li>{h(3, "Protect the future", "Proteger el futuro")}{p("Teach it to someone younger. Write down what your own family remembers.", "Enséñelo a alguien más joven. Escriba lo que recuerda su propia familia.")}<p class="abt-links">{a("teachers.html", "Teach This History", "Enseñar esta historia")}{a("workspace.html", "Research workspace", "Espacio de investigación")}</p></li></ul></section>
<section class="mis-card" id="card" aria-labelledby="card-h"><div>{h(2, "Your Guardian card", "Su tarjeta de Guardián", ' id="card-h"')}{p("The card is drawn on your own device. Your name is not saved or sent anywhere.", "La tarjeta se dibuja en su propio dispositivo. Su nombre no se guarda ni se envía.")}
<form id="card-form"><p><label for="card-name" data-es="Nombre en la tarjeta">Name on the card</label><input id="card-name" maxlength="40" autocomplete="off"></p>
<p><label for="card-part" data-es="Cómo participa (opcional)">How you take part (optional)</label><select id="card-part">{"".join(f'<option value="{e_(v)}" data-es="{e_(s)}">{t}</option>' for v, t, s in parts)}</select></p>
{p("You choose this yourself. It is not a rank, and it carries no privileges.", "Lo elige usted. No es un rango y no da ningún privilegio.", "mis-fine")}
<button class="btn primary" type="submit" data-es="Descargar la tarjeta">Download the card</button> <span id="card-done" role="status"></span></form></div>
<canvas id="card-art" width="1600" height="1000" role="img" aria-label="Preview of your Guardian card"></canvas></section>
<section class="mis-art" aria-labelledby="art-h"><header>{h(2, "The emblem and the artwork", "El emblema y las ilustraciones", ' id="art-h"')}{p("Drawn for this community. Use them freely for yourself, but not to speak in the name of Our Atrocities.", "Creados para esta comunidad. Úselos libremente para usted, pero no para hablar en nombre de Our Atrocities.")}</header>
<ul><li class="mis-badge"><img src="assets/img/guardians/badge.webp" width="800" height="800" alt="The emblem on black, for a profile picture" loading="lazy"><h3 data-es="Insignia">Insignia</h3><p class="abt-links"><a href="assets/img/guardians/badge.png" download="guardian-of-history-profile.png" data-es="Foto de perfil">Profile picture</a><a href="assets/img/guardians/emblem.png" download="guardian-of-history-emblem.png" data-es="Fondo transparente">Transparent background</a></p></li>{wall}</ul></section>
<section class="mis-later" aria-labelledby="later-h">{h(2, "If you also choose to give", "Si además decide contribuir", ' id="later-h"')}<div>{p("Giving never changes your standing here. These begin when contributions open, and none of them needs an account.", "Dar nunca cambia su lugar aquí. Esto empezará cuando se abran las contribuciones, y nada requiere una cuenta.")}<dl>{"".join(f"<div><dt data-es={chr(34)}{e_(bs)}{chr(34)}>{b}</dt><dd data-es={chr(34)}{e_(ds)}{chr(34)}>{d}</dd></div>" for b, bs, d, ds in later)}</dl>
<p class="abt-links">{a("support.html", "Support Our Mission", "Apoyar nuestra misión")}{a("funding.html#privacy", "How supporters’ privacy is protected", "Cómo se protege la privacidad")}</p></div></section>
{family("guardians.html")}</main>"""

def giving():
    checks = [("https://www.irs.gov/charities-non-profits/tax-exempt-organization-search", "Is it a real charity?", "¿Es una organización real?", "The IRS lists every group whose donations can be tax-deductible in the United States.", "El IRS enumera los grupos cuyas donaciones pueden ser deducibles en Estados Unidos.", "IRS Tax Exempt Organization Search"),
              ("https://www.nasconet.org/resources/state-government/", "Is it registered to ask for money?", "¿Está registrada para pedir dinero?", "Many U.S. states keep a public register. This page links to each state’s office.", "Muchos estados de EE. UU. tienen un registro público. Esta página enlaza con cada oficina.", "National Association of State Charity Officials"),
              ("https://www.charitywatch.org/", "How does it spend what it gets?", "¿Cómo gasta lo que recibe?", "Independent reviewers read charities’ accounts and grade them.", "Evaluadores independientes leen las cuentas de las organizaciones y las califican.", "CharityWatch"),
              ("https://www.givewell.org/", "Does the help work?", "¿Funciona la ayuda?", "GiveWell publishes the evidence behind the few programs it recommends.", "GiveWell publica las pruebas de los pocos programas que recomienda.", "GiveWell")]
    rules = [("It is a registered charity, and its accounts are public.", "Es una organización registrada y sus cuentas son públicas."),
             ("There is independent evidence that its work helps, and we link to it.", "Hay pruebas independientes de que su trabajo ayuda, y las enlazamos."),
             ("No one at Our Atrocities is paid by it or profits from it.", "Nadie de Our Atrocities cobra de ella ni se beneficia."),
             ("It pays us nothing to be listed.", "No nos paga nada por aparecer."),
             ("If the evidence changes, we say so, and remove it if we must.", "Si las pruebas cambian, lo decimos y la retiramos si hace falta.")]
    return f"""<main class="now-page mis-page mis-human" id="main">
<section class="mis-plain" aria-labelledby="top-h"><h1 id="top-h" data-es="Dar a la humanidad">Give to Humanity</h1>{p("History shows what happens when help does not come. This page is for giving to people who need help now, through other charities, on the strength of evidence.", "La historia muestra lo que ocurre cuando la ayuda no llega. Esta página es para dar a quienes necesitan ayuda ahora, mediante otras organizaciones y con pruebas.", "mis-lead")}
{p("We have not approved any charity yet, so none is recommended here. Until one is, this is how to check any charity yourself.", "Aún no hemos aprobado ninguna organización, así que no recomendamos ninguna. Mientras tanto, así puede comprobar cualquiera por su cuenta.")}</section>
<section class="mis-check" aria-labelledby="check-h">{h(2, "Check a charity in four questions", "Compruebe una organización con cuatro preguntas", ' id="check-h"')}<ol>{"".join(f'<li>{h(3, t, s)}{p(d, ds)}<p class="abt-links"><a href="{u}"{OUT_LINK}>{n}</a></p></li>' for u, t, s, d, ds, n in checks)}</ol>
<p class="mis-safe">{es("Pay by credit card or check. A charity that only takes gift cards, wire transfers or cryptocurrency is probably a scam.", "Pague con tarjeta de crédito o cheque. Si solo aceptan tarjetas de regalo, transferencias o criptomonedas, probablemente es una estafa.")} <a href="https://consumer.ftc.gov/articles/giving-charity"{OUT_LINK}>{es("Federal Trade Commission", "Comisión Federal de Comercio de EE. UU.")}</a></p></section>
<section class="mis-rules" aria-labelledby="rules-h">{h(2, "What we will ask of a charity before we list it", "Qué pediremos a una organización antes de incluirla", ' id="rules-h"')}<div><ul>{"".join(f'<li data-es="{e_(s)}">{t}</li>' for t, s in rules)}</ul>
{p("A gift made here will go to that charity. If we ever offer to add something for Our Atrocities, that box will start empty.", "Lo que se dé aquí irá a esa organización. Si alguna vez ofrecemos añadir algo para Our Atrocities, esa casilla empezará vacía.")}</div></section>
{family("give-to-humanity.html")}</main>"""

def funding(cfg):
    li = lambda rows: "".join(f'<li data-es="{e_(s)}">{t}</li>' for t, s in rows)
    policies = [("A contribution goes to the General Operating Fund, for whatever the archive needs most, unless the supporter chooses another purpose.", "Una contribución va al fondo operativo general, para lo que el archivo más necesite, salvo que la persona elija otro destino."),
                ("A contribution made for one purpose is spent only on that purpose. If that becomes impossible, the supporter is asked first.", "Una contribución con un destino concreto se gasta solo en él. Si eso resulta imposible, se pregunta antes a quien la hizo."),
                ("Before paying, everyone sees who receives the money, what it is for, how often it is charged, the fees and the total.", "Antes de pagar, todos ven quién recibe el dinero, para qué es, cada cuánto se cobra, las comisiones y el total."),
                ("Nothing is added or ticked in advance. A monthly contribution can be stopped as easily as it was started.", "No se añade ni se marca nada de antemano. Una contribución mensual se detiene tan fácilmente como se inicia."),
                ("We do not invent deadlines, and we do not claim results we cannot show.", "No inventamos plazos ni afirmamos resultados que no podamos demostrar.")]
    free = [("No supporter chooses what we research, changes what a record says, or sees it before anyone else.", "Ningún colaborador decide qué investigamos, cambia lo que dice un registro ni lo ve antes que los demás."),
            ("No level of giving brings authority, rank or access. Everything we publish is free for everyone.", "Ninguna cantidad da autoridad, rango ni acceso. Todo lo que publicamos es gratuito para todos."),
            ("If a supporter is part of a record, the record says so.", "Si un colaborador aparece en un registro, el registro lo dice.")]
    private = [("Contributions are private unless the supporter asks to be thanked by name. Amounts are never shown.", "Las contribuciones son privadas salvo que la persona pida que se le agradezca por su nombre. Nunca se muestran cantidades."),
               ("We do not sell, rent or trade supporters’ details.", "No vendemos, alquilamos ni intercambiamos los datos de quienes contribuyen."),
               ("Card numbers go to the payment company and never to us.", "Los números de tarjeta van a la empresa de pagos y nunca a nosotros.")]
    needs = "".join(f'<li class="{"is-met" if r["met"] else ""}"><b>{es("Done", "Hecho") if r["met"] else es("Not yet", "Aún no")}</b> {es(r["en"], r["es"])}</li>' for r in cfg["requirements"])
    sec = lambda sid, t, s, body: f'<section class="mis-rules" id="{sid}" aria-labelledby="{sid}-h">{h(2, t, s, f" id={chr(34)}{sid}-h{chr(34)}")}<div>{body}</div></section>'
    return f"""<main class="now-page mis-page mis-fund" id="main">
<section class="mis-plain" aria-labelledby="top-h"><h1 id="top-h" data-es="Financiación e independencia">Funding and Independence</h1>{p("An archive about the abuse of power has to be plain about its own money.", "Un archivo sobre el abuso de poder tiene que ser claro sobre su propio dinero.", "mis-lead")}</section>
{sec("money", "Financial transparency", "Transparencia financiera", p("We have not published any accounts yet, so there are no figures here. When there are, they will come from reconciled books: what came in, what it was spent on, and what is left.", "Aún no hemos publicado cuentas, así que aquí no hay cifras. Cuando las haya, saldrán de libros conciliados: lo que entró, en qué se gastó y lo que queda.") + p("Our Atrocities is not a registered charity. Contributions are not tax-deductible.", "Our Atrocities no es una organización benéfica registrada. Las contribuciones no son deducibles de impuestos."))}
{sec("rules", "Rules for every contribution", "Normas para cada contribución", f"<ul>{li(policies)}</ul>")}
{sec("independence", "Editorial independence", "Independencia editorial", f"<ul>{li(free)}</ul><p class={chr(34)}abt-links{chr(34)}>{a('methodology.html', 'How we decide what a record says', 'Cómo decidimos lo que dice un registro')}{a('corrections.html', 'Our corrections', 'Nuestras correcciones')}</p>")}
{sec("privacy", "Supporters’ privacy", "Privacidad de quienes contribuyen", f"<ul>{li(private)}</ul>")}
{sec("open", "Before contributions open", "Antes de abrir las contribuciones", p("The contribution form stays closed until each of these is done.", "El formulario sigue cerrado hasta que se cumpla cada uno de estos puntos.") + f"<ul class={chr(34)}mis-needs{chr(34)}>{needs}</ul>")}
{family("funding.html")}</main>"""

def write(headers, seo, version):
    cfg = read("support.json")
    if cfg["open"]: raise SystemExit("data/support.json: contributions cannot be opened yet. The form has no payment code; docs/support.md says what is needed first.")
    stats, people = read("archive-stats.json"), sum(x["status"] == "published" for x in read("people.json")["people"])
    bodies = {"support.html": support(cfg, stats, stats["records"] - stats["published"], people), "guardians.html": guardians(), "give-to-humanity.html": giving(), "funding.html": funding(cfg)}
    v = f"?v={version}"
    for path, (title, desc) in PAGES.items():
        (ROOT / path).write_text(f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{title} | Our Atrocities</title><meta name="description" content="{e_(desc)}">
{seo(title, desc, path)}
<link rel="icon" href="assets/img/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="assets/img/favicon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="assets/img/apple-touch-icon.png"><link rel="stylesheet" href="assets/css/research.css{v}"><link rel="stylesheet" href="assets/css/now.css{v}"><link rel="stylesheet" href="assets/css/mission.css{v}"></head>
<body><!-- Written by scripts/build_mission.py. Edit that file, not this one. --><a class="skip" href="#main">Skip to content</a>{headers(path)}
{bodies[path]}{FOOT}<script defer src="assets/js/research-tools.js{v}"></script><script defer src="assets/js/about.js{v}"></script><script defer src="assets/js/mission.js{v}"></script><script defer src="assets/js/shared-navigation.js{v}"></script></body></html>
""", encoding="utf-8")
    return len(PAGES)
