"""Write the Celestial Observatory's page: observatory.html, the Living Sky.

The words on the page, the moments and their sources stand in the page as plain HTML, so they can be read without JavaScript. assets/js/observatory/app.js brings the sky.
docs/observatory.md explains the parts. scripts/build_pages.py runs this.
"""
import hashlib, json
from html import escape
from pathlib import Path
from build_icons import ICONS

ROOT = Path(__file__).resolve().parents[1]
e_ = lambda s: escape(str(s), quote=True)
es = lambda en, sp: f'<span data-es="{e_(sp)}">{e_(en)}</span>'
two = lambda t: es(t["en"], t["es"])
label = lambda en, sp: f'aria-label="{e_(en)}" data-es-label="{e_(sp)}" title="{e_(en)}"'
SCRIPTS = sorted((ROOT / "assets/js/observatory").glob("*.js"))
DATA = ["orbits.json", "stars-1.bin", "stars-2.bin", "stars.json", "moments.json"]
# The site's line icons (data/icons.json), written into the page because the play button shows one of two.
ICON = {"full": "fullscreen", "back": "previous", "fwd": "next", "in": "zoom-in", "out": "zoom-out", "shut": "close"}
drawn = lambda n: f'<g class="ob-i-play">{ICONS["play"]["svg"]}</g><g class="ob-i-stop">{ICONS["pause"]["svg"]}</g>' if n == "play" else ICONS[ICON.get(n, n)]["svg"]
icon = lambda n: f'<svg viewBox="0 0 24 24" aria-hidden="true">{drawn(n)}</svg>'
# The sky's place is never empty: this stands in it until the first picture is drawn. The seven stars of the Plough light up one by one as the files arrive (loading.js), and after ten seconds it says that it is slow.
SEVEN = [(34, 75), (42, 62), (51, 60), (63, 58), (69, 65), (85, 59), (85, 47)]
def loading(what, que, id):
    stars = "".join(f'<circle cx="{x}" cy="{y}" r="2.6" style="--n:{i}"/>' for i, (x, y) in enumerate(SEVEN)); path = "M" + " L".join(f"{x} {y}" for x, y in SEVEN) + f" M{SEVEN[3][0]} {SEVEN[3][1]} L{SEVEN[6][0]} {SEVEN[6][1]}"
    ticks = "".join(f'<path d="M60 5v{5 if n % 3 == 0 else 3}" transform="rotate({n * 15} 60 60)"/>' for n in range(24))
    return f'''<div class="ob-load" role="status"><svg viewBox="0 0 120 120" aria-hidden="true"><g class="ob-load-ring">{ticks}</g><circle class="ob-load-way" cx="60" cy="60" r="55"/><circle class="ob-load-got" cx="60" cy="60" r="55" pathLength="100"/><g class="ob-load-hand"><path d="M60 1v8"/></g><path class="ob-load-line" d="{path}"/><g class="ob-load-stars">{stars}</g></svg><p><b>{es(what, que)}</b><span class="ob-load-slow">{es("This is taking longer than usual. The words below can already be read.", "Tarda más de lo normal. Los textos de más abajo ya se pueden leer.")}</span></p></div>
<script>(function(s){{s.classList.add("loading");setTimeout(function(){{if(s.classList.contains("loading"))s.classList.add("slow")}},10000);try{{if(JSON.parse(localStorage.getItem("oa-research-language"))==="es")s.querySelectorAll(".ob-load [data-es]").forEach(function(e){{e.textContent=e.dataset.es}})}}catch(e){{}}}})(document.getElementById("{id}"))</script>'''
LAYERS = [("kinds", "Say what I am seeing", "Decir lo que estoy viendo"), ("figures", "Constellation lines", "Líneas de las constelaciones"), ("names", "Names", "Nombres"), ("way", "Milky Way", "Vía Láctea"), ("ground", "Horizon and ground", "Horizonte y suelo"), ("day", "See the stars through daylight and air", "Ver las estrellas a través del día y del aire"),
          ("ecliptic", "Path of the sun and planets", "Camino del Sol y los planetas"), ("grid", "Height and direction", "Altura y dirección"), ("equator", "Turning of the sky", "Giro del cielo"), ("flat", "Draw without 3D", "Dibujar sin 3D"), ("doubt", "How unsure an old sky is", "La duda de un cielo antiguo")]
SOURCES = [
    ("Stars", "Estrellas", "HYG Database 4.1, D. Nash", "https://codeberg.org/astronexus/hyg", "41,485 stars with place, motion, brightness and color, from the Hipparcos, Yale Bright Star and Gliese catalogues. CC BY-SA 4.0; our packed copy is under the same license.", "41 485 estrellas con lugar, movimiento, brillo y color, de los catálogos Hipparcos, Yale Bright Star y Gliese. CC BY-SA 4.0; nuestra copia compacta lleva la misma licencia."),
    ("Constellation lines", "Líneas de las constelaciones", "Stellarium, modern sky culture (IAU)", "https://github.com/Stellarium/stellarium-skycultures", "The figures of the International Astronomical Union and Sky & Telescope. CC BY-SA 4.0.", "Las figuras de la Unión Astronómica Internacional y Sky & Telescope. CC BY-SA 4.0."),
    ("Sun, moon and planets", "Sol, Luna y planetas", "VSOP87 and ELP/MPP02, by way of the astronomia library", "https://github.com/commenthol/astronomia", "The theories of P. Bretagnon and G. Francou, and of J. Chapront and G. Francou, shortened by us. MIT license.", "Las teorías de P. Bretagnon y G. Francou, y de J. Chapront y G. Francou, abreviadas por nosotros. Licencia MIT."),
    ("How the earth slows", "Cómo se frena la Tierra", "F. Espenak, NASA: Uncertainty in Delta T", "https://eclipse.gsfc.nasa.gov/LEcat5/uncertainty.html", "How unsure the clock is for distant centuries.", "Cuánta duda hay en el reloj de los siglos lejanos."),
    ("Milky Way", "Vía Láctea", "ESO/S. Brunier", "https://commons.wikimedia.org/wiki/File:ESO_-_Milky_Way.jpg", "A photograph of the whole sky. We took out the bright stars, which the catalogue draws, and turned the picture to fit them. CC BY 4.0.", "Una fotografía de todo el cielo. Quitamos las estrellas brillantes, que dibuja el catálogo, y giramos la imagen para que encajen. CC BY 4.0."),
    ("Faces of the moon and planets", "Caras de la Luna y los planetas", "Solar System Scope", "https://commons.wikimedia.org/wiki/Category:Solar_System_Scope", "Maps made from NASA pictures, with somewhat stronger colors, and with small gaps filled in by their maker. CC BY 4.0.", "Mapas hechos con imágenes de la NASA, con colores algo más fuertes y pequeños huecos rellenados por su autor. CC BY 4.0."),
]
TRUST = [
    ("Real", "Real", "Every star is a star in a catalogue, at its measured place, with its brightness, its color and its own slow motion. The sun, moon and planets stand where the theories of their orbits put them. None of it is placed by hand or by chance.", "Cada estrella está en un catálogo, en el lugar medido, con su brillo, su color y su lento movimiento propio. El Sol, la Luna y los planetas están donde los ponen las teorías de sus órbitas. Nada se coloca a mano ni al azar."),
    ("Checked", "Comprobado", "We compared 708 dates with NASA’s DE422 positions. Between 1500 and 2500 the planets are right to within half a minute of arc, a sixtieth of the moon’s width. Back to 2000 BCE the worst is about a minute and a half; before that, Saturn is off by up to five and a half.", "Comparamos 708 fechas con las posiciones DE422 de la NASA. Entre 1500 y 2500 los planetas tienen un error menor de medio minuto de arco, una sexagésima parte del ancho de la Luna. Hasta el 2000 a. C. el peor error es de un minuto y medio; antes de esa fecha, Saturno se desvía hasta cinco y medio."),
    ("Uncertain", "Incierto", "The earth’s turning slows unevenly. For ancient dates nobody knows the clock exactly, so the hour of an eclipse in 1000 BCE may be off by ten minutes and in 3000 BCE by two and a half hours. The sky says so beside the date.", "El giro de la Tierra se frena de forma desigual. Para fechas antiguas nadie conoce el reloj con exactitud, así que la hora de un eclipse en el 1000 a. C. puede errar en diez minutos y en el 3000 a. C. en dos horas y media. El cielo lo indica junto a la fecha."),
    ("Drawn", "Dibujado", "Twilight, the glow of the air and the rays of the corona are our drawing of what an eye would see, not a measurement. The horizon is flat: hills, houses and city lights are left out.", "El crepúsculo, el resplandor del aire y los rayos de la corona son nuestro dibujo de lo que vería un ojo, no una medición. El horizonte es llano: faltan montes, casas y luces de ciudad."),
]

def moments():
    found = json.loads((ROOT / "data/observatory/moments.json").read_text(encoding="utf-8"))
    for m in found:
        for t in [m["title"], m["text"], m["note"], m["place"]] + [s["for"] for s in m["sources"]]:
            if not (t.get("en") and t.get("es")): raise SystemExit(f"data/observatory/moments.json: {m['id']} lacks a text in one language")
        if not m["sources"] or not all(s["url"].startswith("https://") for s in m["sources"]): raise SystemExit(f"data/observatory/moments.json: {m['id']} has no source")
    return found

def years(m):
    y = m["at"][0]; return es(str(y), str(y)) if y > 0 else es(f"{1 - y} BCE", f"{1 - y} a. C.")

def stamp(paths): return hashlib.sha256(b"".join(p.read_bytes() for p in paths)).hexdigest()[:10]

def journey():
    """The way into the first guided journey, a film on the museum's engine (data/museum/galileo.json)."""
    from build_museum import poster; f, long, _ = poster("galileo")
    return f'''<section class="ob-journey" id="journey"><a href="museum/galileo.html"><img src="assets/museum/galileo/scene-three-stars.webp" width="960" height="540" alt="" loading="lazy"></a><div><h2>{two(f["title"])}</h2><p>{two(f["summary"])}</p>
<p class="mu-row"><a class="ob-go" href="museum/galileo.html">{es(f"Watch the film, {long} minutes", f"Ver la película, {long} minutos")}</a></p></div></section>'''

VERSION_OF = lambda: SCRIPTS + [ROOT / "data/observatory" / n for n in DATA]

def page(ctx, found):
    version = stamp(VERSION_OF()); css = stamp([ROOT / "assets/css/observatory.css"])
    files = json.dumps({"imports": {f"./assets/js/observatory/{p.name}": f"./assets/js/observatory/{p.name}?v={version}" for p in SCRIPTS}})
    layers = "".join(f'<li><label><input type="checkbox" data-layer="{k}"> {es(en, sp)}</label></li>' for k, en, sp in LAYERS)
    from build_network import back
    cards = "".join(f'<li><a href="#moment={m["id"]}" data-moment="{m["id"]}"><span class="ob-year">{years(m)}</span><b>{two(m["title"])}</b><span>{two(m["place"])}</span></a><details><summary>{es("The story and its sources", "La historia y sus fuentes")}</summary><p>{two(m["text"])}</p><p>{two(m["note"])}</p><ul>' + "".join(f'<li><a href="{e_(s["url"])}" rel="noopener" lang="en">{e_(s["title"])}</a>, {e_(s["who"])}. {two(s["for"])}.</li>' for s in m["sources"]) + "</ul>" + (f'<p><a href="{home[0]}">{es(*home[1:])}</a></p>' if (home := back(f"moments:{m['id']}")) else "") + "</details></li>" for m in found)
    shut = f'<button type="button" class="ob-x" data-shut {label("Close", "Cerrar")}>{icon("shut")}</button>'
    return f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>The Celestial Observatory | Our Atrocities</title>{ctx["seo"]("The Celestial Observatory", "The real sky over any place, from 3000 BCE to the year 3000, with the stories of the people who watched it.", "observatory.html")}<link rel="stylesheet" href="assets/css/research.css?v={ctx["version"]}"><link rel="stylesheet" href="assets/css/observatory.css?v={css}"><script type="importmap">{files}</script></head>
<body class="observatory"><!-- Written by scripts/build_observatory.py. Edit that file, not this one. --><a class="skip" href="#main">Skip to content</a>{ctx["header"]("")}
<main id="main" class="ob"><section class="ob-stage" id="ob-stage" aria-label="The Living Sky" data-es-label="El Cielo Vivo">
<div class="ob-view" id="ob-view" tabindex="0" role="application" aria-describedby="ob-help" aria-label="The sky" data-es-label="El cielo"></div>
<div class="ob-head"><h1>{es("The Celestial Observatory", "El Observatorio Celeste")}</h1><button type="button" id="ob-when" aria-expanded="false" aria-controls="ob-sheet-when"><span id="ob-at">{es("The Living Sky", "El Cielo Vivo")}</span><span id="ob-date"></span><small id="ob-doubt" hidden></small></button>
<div class="ob-seeing" id="ob-seeing" role="group" aria-label="What you are seeing" data-es-label="Lo que estás viendo" hidden><p id="ob-view-is"></p><ul id="ob-view-has"></ul><p id="ob-view-none" hidden>{es("Nothing with a name stands in this view. Turn or widen it.", "No hay nada con nombre en esta vista. Gírala o amplíala.")}</p><p id="ob-view-old" hidden></p></div></div>
<div class="ob-tools"><button type="button" id="ob-find" aria-expanded="false" aria-controls="ob-sheet-find" {label("Find something in the sky", "Buscar algo en el cielo")}>{icon("find")}</button><button type="button" id="ob-layers" aria-expanded="false" aria-controls="ob-sheet-layers" {label("What to show", "Qué mostrar")}>{icon("layers")}</button><button type="button" id="ob-full" {label("Fill the screen", "Pantalla completa")}>{icon("full")}</button></div>
<div class="ob-zoom"><button type="button" id="ob-in" {label("Closer", "Más cerca")}>{icon("in")}</button><button type="button" id="ob-out" {label("Wider", "Más lejos")}>{icon("out")}</button></div>
<div class="ob-time" role="group" aria-label="Time" data-es-label="Tiempo"><button type="button" id="ob-back" {label("One step back", "Un paso atrás")}>{icon("back")}</button><button type="button" id="ob-play" {label("Let time run", "Dejar correr el tiempo")}>{icon("play")}</button><button type="button" id="ob-fwd" {label("One step on", "Un paso adelante")}>{icon("fwd")}</button><select id="ob-speed" aria-label="How fast time runs" data-es-label="A qué velocidad corre el tiempo"></select><button type="button" id="ob-now" class="ob-word" hidden>{es("Now", "Ahora")}</button></div>
<aside class="ob-card" id="ob-card" hidden aria-labelledby="ob-name"><button type="button" class="ob-x" id="ob-shut" {label("Close", "Cerrar")}>{icon("shut")}</button><p id="ob-kind"></p><h2 id="ob-name"></h2><p id="ob-where"></p><p class="ob-acts"><button type="button" id="ob-closer"></button><button type="button" id="ob-follow" aria-pressed="false">{es("Follow", "Seguir")}</button></p><dl id="ob-facts"></dl><div id="ob-more"></div></aside>
<aside class="ob-card ob-caption" id="ob-caption" hidden aria-labelledby="ob-cap-title"><button type="button" class="ob-x" id="ob-cap-shut" {label("Close", "Cerrar")}>{icon("shut")}</button><h2 id="ob-cap-title"></h2><p id="ob-cap-text"></p><p id="ob-cap-note"></p><details><summary>{es("Sources", "Fuentes")}</summary><ul id="ob-cap-src"></ul></details></aside>
<div class="ob-sheet" id="ob-sheet-when" role="dialog" aria-label="Place and time" data-es-label="Lugar y hora" hidden tabindex="-1">{shut}<form id="ob-form" novalidate><h2>{es("Where and when", "Dónde y cuándo")}</h2>
<label>{es("Place", "Lugar")}<select id="ob-f-place" data-first></select></label><div class="ob-pair"><label>{es("Latitude", "Latitud")}<input id="ob-f-lat" type="number" min="-90" max="90" step="any" inputmode="text"></label><label>{es("Longitude", "Longitud")}<input id="ob-f-lon" type="number" min="-180" max="180" step="any" inputmode="text"></label></div><button type="button" id="ob-f-here" class="ob-link">{es("Use my location", "Usar mi ubicación")}</button>
<div class="ob-date"><label>{es("Day", "Día")}<input id="ob-f-day" type="number" min="1" max="31" inputmode="numeric"></label><label>{es("Month", "Mes")}<select id="ob-f-month"></select></label><label>{es("Year", "Año")}<input id="ob-f-year" type="number" min="1" max="3000" inputmode="numeric"></label><label>{es("Era", "Era")}<select id="ob-f-era"><option value="ce" data-es="d. C.">CE</option><option value="bce" data-es="a. C.">BCE</option></select></label><label>{es("Time", "Hora")}<input id="ob-f-time" type="time"></label></div>
<p id="ob-f-clock" class="ob-small"></p><p class="ob-small">{es("Dates before 15 October 1582 are in the Julian calendar, as in the old records.", "Las fechas anteriores al 15 de octubre de 1582 están en el calendario juliano, como en los registros antiguos.")}</p><p id="ob-f-say" role="status"></p><button class="btn primary">{es("Show this sky", "Mostrar este cielo")}</button></form></div>
<div class="ob-sheet" id="ob-sheet-find" role="dialog" aria-label="Find" data-es-label="Buscar" hidden tabindex="-1">{shut}<h2><label for="ob-q">{es("Find in the sky", "Buscar en el cielo")}</label></h2><input id="ob-q" data-first type="text" role="combobox" aria-expanded="true" aria-controls="ob-hits" aria-autocomplete="list" autocomplete="off" spellcheck="false" enterkeyhint="search"><ul id="ob-hits" role="listbox" aria-label="Results" data-es-label="Resultados"></ul><p id="ob-nohit" hidden>{es("Nothing by that name. Try a planet, a constellation or a bright star.", "No hay nada con ese nombre. Prueba con un planeta, una constelación o una estrella brillante.")}</p></div>
<div class="ob-sheet" id="ob-sheet-layers" role="dialog" aria-label="What to show" data-es-label="Qué mostrar" hidden tabindex="-1">{shut}<h2>{es("What to show", "Qué mostrar")}</h2><ul class="ob-checks">{layers}</ul></div>
{loading("Opening the sky", "Abriendo el cielo", "ob-stage")}
<p class="ob-status" id="ob-status" role="status" hidden></p><p class="ob-sr" id="ob-tell" aria-live="polite"></p><noscript><p class="ob-status">The moving sky needs JavaScript. The stories, sources and explanations below can be read without it.</p></noscript>
</section>
<div class="ob-below"><section class="ob-intro"><p>{es("This is the real sky. Drag it, come closer, and choose any place and any night from 3000 BCE to the year 3000. People have watched this same sky for thousands of years: to pray, to plant, to find their way, to rule others, and to learn what is true.", "Este es el cielo real. Arrástralo, acércate y elige cualquier lugar y cualquier noche desde el 3000 a. C. hasta el año 3000. La gente lleva miles de años mirando este mismo cielo: para rezar, para sembrar, para orientarse, para mandar sobre otros y para saber qué es verdad.")}</p></section>
<section aria-labelledby="ob-h-mom"><h2 id="ob-h-mom">{es("Nights that people wrote down", "Noches que alguien dejó escritas")}</h2><p>{es("Go to the place and the hour. The sky is computed from the orbits, not arranged to fit the story, so you can check the story against it.", "Ve al lugar y a la hora. El cielo se calcula a partir de las órbitas, no se arregla para que encaje con la historia, así que puedes comprobar la historia con él.")}</p><ol class="ob-moments">{cards}</ol></section>
<section class="ob-journey" id="through"><div><h2>{es("Sky Through Time", "El cielo a través del tiempo")}</h2><p>{es("Did an eclipse stop a war? Could the sun have gone dark at Passover? Which star stood over Caesar’s Rome? Eleven old records, held against the computed sky, with what it proves and what it cannot.", "¿Paró un eclipse una guerra? ¿Pudo oscurecerse el Sol en la Pascua judía? ¿Qué estrella había sobre la Roma de César? Once registros antiguos frente al cielo calculado, con lo que demuestra y lo que no puede demostrar.")}</p>
<p class="mu-row"><a class="ob-go" href="sky-through-time.html">{es("Test the records", "Poner a prueba los registros")}</a></p></div><a href="sky-through-time.html"><img src="assets/img/sky-through-time.webp" width="960" height="540" alt="" loading="lazy"></a></section>
<section class="ob-journey" id="sacred"><div><h2>{es("The Sacred Sky", "El cielo sagrado")}</h2><p>{es("The same seven stars are Matariki, who remembers the dead, a Greek farmer’s clock and the wives of seven sages. Choose a thing in the sky and see it as others have: 25 voices, each with its own names, on the real sky of its place.", "Las mismas siete estrellas son Matariki, que recuerda a los muertos, el reloj de un campesino griego y las esposas de siete sabios. Elige una cosa del cielo y mírala como la han visto otros: 25 voces, cada una con sus nombres, sobre el cielo real de su lugar.")}</p>
<p class="mu-row"><a class="ob-go" href="sacred-sky.html">{es("See what they saw", "Mira lo que vieron")}</a></p></div><a href="sacred-sky.html"><img src="assets/img/sacred-sky.webp" width="960" height="540" alt="" loading="lazy"></a></section>
<section class="ob-journey" id="discovery"><a href="age-of-discovery.html"><img src="assets/img/age-of-discovery.webp" width="960" height="540" alt="" loading="lazy"></a><div><h2>{es("Age of Discovery", "La era de los descubrimientos")}</h2><p>{es("Measure the earth with a shadow, tell the hour with a star, catch Mars leaving its circle. Ten instruments work under your hand, from 240 BCE to 1925, and each tells what it proved, what it did not, and who paid for it.", "Mide la Tierra con una sombra, di la hora con una estrella, descubre a Marte saliéndose de su círculo. Diez instrumentos funcionan en tus manos, del 240 a. C. a 1925, y cada uno cuenta lo que probó, lo que no, y quién pagó por ello.")}</p>
<p class="mu-row"><a class="ob-go" href="age-of-discovery.html">{es("Try the instruments", "Prueba los instrumentos")}</a></p></div></section>
<section class="ob-journey" id="beyond"><div><h2>{es("Beyond Earth", "Más allá de la Tierra")}</h2><p>{es("Fly from the ground to the edge of what can be seen, past ten thousand real stars and ten thousand real galaxies. Stop ten times and find out for yourself how anybody can know such distances.", "Vuela desde el suelo hasta el borde de lo que se puede ver, entre diez mil estrellas reales y diez mil galaxias reales. Detente diez veces y descubre por ti mismo cómo se pueden saber esas distancias.")}</p>
<p class="mu-row"><a class="ob-go" href="beyond-earth.html">{es("Start the flight", "Empezar el vuelo")}</a></p></div><a href="beyond-earth.html"><img src="assets/img/beyond-earth.webp" width="960" height="540" alt="" loading="lazy"></a></section>
<section class="ob-journey" id="celestial"><a href="celestial-sanctuary.html"><img src="assets/img/celestial-sanctuary.webp" width="960" height="540" alt="" loading="lazy"></a><div><h2>{es("Celestial Sanctuary", "Santuario Celeste")}</h2><p>{es("Sit in quiet under the sky of tonight. Or give the year of someone you remember, and find a star whose light set out then and reaches us only now. What you keep stays with you.", "Siéntate en silencio bajo el cielo de esta noche. O da el año de alguien a quien recuerdas y encuentra una estrella cuya luz salió entonces y nos llega ahora. Lo que guardes se queda contigo.")}</p>
<p class="mu-row"><a class="ob-go" href="celestial-sanctuary.html">{es("Go under the sky", "Ir bajo el cielo")}</a></p></div></section>
<section class="ob-journey" id="codex"><div><h2>{es("The Celestial Codex", "El Códice Celeste")}</h2><p>{es("The sun, the planets, stars, clouds and galaxies, in order of how old their light is. Each has a page that keeps apart what is measured, what was recorded, what people believed and what nobody knows yet.", "El Sol, los planetas, estrellas, nubes y galaxias, ordenados por la edad de su luz. Cada uno tiene una página que separa lo que está medido, lo que se anotó, lo que la gente creyó y lo que nadie sabe aún.")}</p>
<p class="mu-row"><a class="ob-go" href="celestial-codex.html">{es("Open the Codex", "Abrir el Códice")}</a></p></div><a href="celestial-codex.html"><img src="assets/img/celestial-codex.webp" width="960" height="540" alt="" loading="lazy"></a></section>
{journey()}
<section aria-labelledby="ob-h-words"><h2 id="ob-h-words">{es("The sky in words", "El cielo en palabras")}</h2><div id="ob-words"><p>{es("What stands in the sky appears here once it has loaded.", "Lo que hay en el cielo aparece aquí cuando se carga.")}</p></div></section>
<section aria-labelledby="ob-h-trust"><h2 id="ob-h-trust">{es("How far you can trust it", "Hasta dónde puedes fiarte")}</h2><p id="ob-sure" class="ob-sure"></p><dl class="ob-trust">{"".join(f"<div><dt>{es(a, b)}</dt><dd>{es(c, d)}</dd></div>" for a, b, c, d in TRUST)}</dl><p>{es("Astronomy measures where things are. Astrology claims that they shape our lives, and no test has shown that they do. This Observatory tells what people believed about the sky, and says so when it is a belief.", "La astronomía mide dónde están las cosas. La astrología afirma que moldean nuestra vida, y ninguna prueba lo ha demostrado. Este Observatorio cuenta lo que la gente creyó sobre el cielo, y lo dice cuando es una creencia.")}</p></section>
<section aria-labelledby="ob-h-keys"><h2 id="ob-h-keys">{es("Moving around", "Cómo moverse")}</h2><p id="ob-help">{es("Drag to look around, pinch or scroll to come closer, and press anything to learn what it is. With a keyboard: arrows to turn, plus and minus to zoom, space to let time run, comma and period for a step, C to name what stands in the middle, slash to search, D for the date, L for layers, F for the full screen, N for now.", "Arrastra para mirar alrededor, pellizca o usa la rueda para acercarte, y pulsa cualquier cosa para saber qué es. Con el teclado: flechas para girar, más y menos para acercar, espacio para dejar correr el tiempo, coma y punto para un paso, C para nombrar lo que está en el centro, barra para buscar, D para la fecha, L para las capas, F para la pantalla completa, N para ahora.")}</p></section>
<section aria-labelledby="ob-h-src"><h2 id="ob-h-src">{es("Data and credits", "Datos y créditos")}</h2><dl class="ob-credits">{"".join(f'<div><dt>{es(a, b)}</dt><dd><a href="{u}" rel="noopener">{e_(w)}</a>. {es(c, d)}</dd></div>' for a, b, w, u, c, d in SOURCES)}</dl></section>
<p class="ob-foot"><a href="museum.html">{es("Virtual Museum", "Museo Virtual")}</a> <a href="sanctuary.html">{es("The Sanctuary", "El Santuario")}</a> <a href="methodology.html">{es("How we weigh evidence", "Cómo evaluamos las pruebas")}</a> <label>Language / Idioma <select id="ob-lang"><option value="en">English</option><option value="es">Español</option></select></label></p></div></main>{ctx["footer"]}
<script defer src="assets/js/research-tools.js?v={ctx["version"]}"></script><script defer src="assets/js/shared-navigation.js?v={ctx["version"]}"></script><script type="module" src="assets/js/observatory/app.js?v={version}"></script></body></html>'''

def search_index():
    """For Theia: the page and its moments."""
    from build_through import search_index as through
    from build_sacred import search_index as sacred
    from build_discovery import search_index as discovery
    from build_beyond import search_index as beyond
    from build_celestial import search_index as celestial
    from build_codex import search_index as codex
    out = [{"name": "The Celestial Observatory", "es": "El Observatorio Celeste", "find": "living sky planetarium stars planets moon astronomy constellations eclipse cielo estrellas planetas luna astronomía", "url": "observatory.html"}]
    return out + [{"name": m["title"]["en"], "es": m["title"]["es"], "find": f'{m["place"]["en"]} {m["place"]["es"]} {m["text"]["en"]}', "url": f'observatory.html#moment={m["id"]}'} for m in moments()] + through() + sacred() + discovery() + beyond() + celestial() + codex()

def write(ctx):
    from build_through import write as through  # the second experience, Sky Through Time
    from build_sacred import write as sacred  # the third, The Sacred Sky
    from build_discovery import write as discovery  # the fourth, Age of Discovery
    from build_beyond import write as beyond  # the fifth, Beyond Earth
    from build_celestial import write as celestial  # the sixth, the Celestial Sanctuary
    from build_codex import write as codex  # the Celestial Codex
    found = moments(); (ROOT / "observatory.html").write_text(page(ctx, found), encoding="utf-8"); through(ctx); sacred(ctx); discovery(ctx); beyond(ctx); celestial(ctx); codex(ctx); return found

if __name__ == "__main__":
    from build_pages import observatory_context
    print("Wrote observatory.html with", len(write(observatory_context())), "moments")
