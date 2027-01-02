"""The site's header menu: the main pages, and the Control Center that opens beside them.

This is the only place where the site's destinations are written: a name, its Spanish name, its icon and where it leads. Change them here, then run
scripts/build_pages.py. How the Control Center works: docs/control-center.md. Icons: docs/icons.md.
"""
import hashlib, html, json, re
from build_emblems import WEB
from build_icons import ICONS, ROOT, icon

OUT = ROOT / "data" / "control-center.json"
e_ = lambda s: html.escape(str(s))
VERSION = hashlib.sha1((ROOT / "data" / "icons.json").read_bytes()).hexdigest()[:8]
TEACHERS = "teachers.html" if (ROOT / "teachers.html").exists() else "workspace.html#teach"

# id, address, name, Spanish name, icon, other words Theia should know it by.
ATLAS = ("atlas", "atlas.html", "Atlas of Humanity", "Atlas de la Humanidad", "atlas", "map globe world mapa globo mundo")
MAIN = [  # The two places a newcomer should see first: in the header on a computer, and the largest in the menu where the header has no room. The Atlas stands in Education too, by the owner's wish
    ("vault", "index.html", "Evidence Vault", "Bóveda de evidencias", "vault", "home inicio historical records archive documents search all events by era timeline chronology registros archivo hechos por epoca cronologia"),
    ATLAS,
]
ROW = ("vault", "atlas", "web", "museum", "sanctuary", "now")  # The row under the header on a phone, which slides sideways
GROUPS = [  # The four panels of the launcher
    ("Research", "Investigar", [
        ("workspace", "workspace.html", "Research workspace", "Espacio de investigación", "workspace", "saved records research notes projects boards saved collections guardados notas proyectos"),
        ("sources", "research.html", "Research sources", "Fuentes", "sources", "primary sources bibliography archives libraries fuentes primarias archivos"),
        ("claims", "index.html?category=claims", "Claims Observatory", "Observatorio de afirmaciones", "claims", "conspiracy theories allegations myths teorias mitos"),
        ("secrets", "index.html?category=covert", "Secrets Exposed", "Secretos revelados", "secrets", "covert cover-ups declassified encubiertas desclasificados"),
        ("now", "now.html", "Now", "Ahora", "now", "current ongoing today news developing court actualidad")]),
    ("Education", "Aprender", [
        ATLAS,
        ("web", "web.html", "Historical Web", "Red histórica", "web", "connections links network conexiones"),
        ("humanity", "progress.html", "Acts of Humanity", "Actos de humanidad", "humanity", "progress repair good progreso reparacion"),
        ("accountability", "power.html", "Power and Accountability", "Poder y rendición de cuentas", "accountability", "leaders presidents officials justices lideres presidentes"),
        ("teachers", TEACHERS, "Teach This History", "Enseñar esta historia", "education", "education teachers lessons classroom students maestros lecciones clase")]),
    ("Exploration", "Explorar", [
        ("observatory", "observatory.html", "Celestial Observatory", "Observatorio celeste", "observatory", "sky stars planets astronomy moon night cielo estrellas planetas luna"),
        ("belief", "belief.html", "Belief & Power", "Creencia y poder", "belief", "religion religions faith traditions religiones tradiciones"),
        ("sanctuary", "sanctuary.html", "Sanctuary", "Santuario", "sanctuary", "reflect reflection quiet religion rezar reflexion"),
        ("museum", "museum.html", "Virtual Museum", "Museo Virtual", "museum", "exhibitions documentary documentaries film films exposiciones documental peliculas")]),
    ("Remembrance", "Recordar", [
        ("people", "people/index.html", "Human Cost", "El costo humano", "people", "victims survivors stories lives victimas sobrevivientes historias personas"),
        ("stolen", "serial-killers.html", "Stolen Lives", "Vidas robadas", "stolen", "serial killers murder victims asesinos"),
        ("about", "about.html", "Our Mission", "Nuestra misión", "mission", "about mission who we are guardians acerca guardianes")]),
]
INSIDE = [  # The pages inside Our Mission. They are listed there; here they can be asked for
    ("support", "support.html", "Support Our Mission", "Apoyar nuestra misión", "mission", "donate donation contribute give money fund donar donacion contribuir apoyo"),
    ("guardians", "guardians.html", "Guardians of History", "Guardianes de la Historia", "mission", "community join member card emblem comunidad unirse tarjeta"),
    ("giving", "give-to-humanity.html", "Give to Humanity", "Dar a la humanidad", "mission", "charity charities check caridad organizaciones ayuda"),
    ("funding", "funding.html", "Funding and Independence", "Financiación e independencia", "mission", "money financial transparency policy editorial dinero finanzas politica"),
]
OWN = [  # A visitor's own things. They can be asked for; the Sanctuary's page offers them too
    ("altar", "sanctuary.html#inside=altar", "My altar", "Mi altar", "altar", "altar personal candles velas"),
    ("journal", "sanctuary.html#inside=journal", "My journal", "Mi diario", "journal", "diary writing personal journal escribir"),
    ("calendar", "sanctuary.html#inside=calendar", "My sacred calendar", "Mi calendario sagrado", "calendar", "holy days moon festivals dias santos luna"),
    ("practice", "sanctuary.html#inside=practice", "Guided practice", "Práctica guiada", "practice", "ritual prayer meditation daily reflective practices oracion meditacion"),
    ("tarot", "sanctuary.html#inside=cards", "Tarot and oracles", "Tarot y oráculos", "tarot", "cards reading runes i ching pendulum cartas runas pendulo"),
]
TRUST = [  # How we work, in a place of its own under the groups: the owner wants people to see these two
    ("methodology", "methodology.html", "Methodology", "Metodología", "classification", "evidence standard how we check metodo"),
    ("transparency", "transparency.html", "Transparency", "Transparencia", "lens", "coverage verification cobertura"),
]
LESS = [  # The quiet row at the foot
    ("start", "start.html", "Start Here", "Empiece aquí", "lens", "welcome introduction beginner new visitor first visit tour guide how it works bienvenida introduccion principiante primera visita guia"),
    ("glossary", "glossary.html", "Glossary", "Glosario", "glossary", "terms words definitions terminos definiciones"),
    ("corrections", "corrections.html", "Corrections", "Correcciones", "edit", "changes errors cambios errores"),
    ("report", "report.html", "Report a mistake", "Informar de un error", "contested", "error wrong contact contacto"),
]
QUIET = [  # Views inside a page of the menu, and pages reached from one: the Eternal Flame from Stolen Lives, the country histories and the themes from the Vault, timelines from the Historical Web. Not listed in it, but Theia's line opens them
    ("flame", "sanctuary.html#flame", "Eternal Flame", "Llama eterna", "flame", "candle light vela"),
    ("histories", "history/index.html", "Country histories", "Historias por país", "histories", "nations countries paises"),
    ("collections", "index.html#themes", "Thematic collections", "Colecciones temáticas", "collections", "themes temas"),
    ("gaza", "gaza-timeline.html", "Gaza timeline", "Cronología de Gaza", "today", "palestine israel palestina"),
    ("wall", "people/names.html", "Wall of names", "Muro de nombres", "wall", "remembrance wall memorial names human cost muro del recuerdo nombres"),
    ("biographies", "biographies/index.html", "Biographies", "Biografías", "people", "biography scientists inventors famous people nikola tesla albert einstein thomas edison biografia cientificos inventores"),
    ("academy", "academy.html", "Historical Literacy Academy", "Academia de Alfabetización Histórica", "education", "learn lessons course source evaluation sourcing bias propaganda misinformation critical thinking who is speaking aprender lecciones curso fuentes sesgo propaganda desinformacion pensamiento critico"),
    ("compare", "compare/amritsar.html", "Evidence Comparison Laboratory", "Laboratorio de comparación de pruebas", "compare", "compare conflicting sources accounts testimony side by side amritsar jallianwala bagh dyer contradict disagree comparar fuentes relatos testimonios lado a lado contradiccion"),
    ("place-hiroshima", "places/hiroshima.html", "Hiroshima: Site Profile", "Hiroshima: perfil del lugar", "atlas", "hiroshima place city before and after aerial photographs atomic bomb dome hypocenter lugar ciudad antes y despues fotografias aereas bomba atomica cupula hipocentro"),
    ("place-nagasaki", "places/nagasaki.html", "Nagasaki: Site Profile", "Nagasaki: perfil del lugar", "atlas", "nagasaki place city before and after aerial photographs atomic bomb urakami cathedral hypocenter lugar ciudad antes y despues fotografias aereas bomba atomica catedral hipocentro"),
    ("expedition-bomb", "expeditions/the-road-to-the-bomb.html", "Historical Expedition: The Road to the Bomb", "Expedición histórica: El camino a la bomba", "atlas", "expedition journey atomic bomb manhattan project uranium congo shinkolobwe oak ridge hanford los alamos trinity tinian hiroshima nagasaki bikini expedicion recorrido bomba atomica proyecto manhattan uranio"),
    ("documents", "documents.html", "Historical Document Reader", "Lector de documentos históricos", "find", "read original papers letters scans primary sources archive transcription transcribe translate translation zoom annotate handwriting leer documentos originales cartas manuscritos transcripcion traduccion"),
]
# A few words on what each place is. Computers show them; a phone has no room.
SAYS = {
    "vault": ("Every record, with its sources", "Cada registro, con sus fuentes"), "atlas": ("The records on a globe", "Los registros en un globo"),
    "people": ("The stories of the people harmed", "Las historias de quienes sufrieron"), "web": ("How events connect", "Cómo se conectan los hechos"),
    "museum": ("Documentaries to explore", "Documentales para explorar"), "sanctuary": ("A private place to reflect", "Un lugar privado para reflexionar"),
    "now": ("What is still unfolding", "Lo que sigue ocurriendo"),
    "workspace": ("Your saved records and notes", "Tus registros y notas"), "sources": ("Where the evidence comes from", "De dónde vienen las pruebas"),
    "claims": ("Theories checked against evidence", "Teorías frente a las pruebas"), "secrets": ("Cover-ups, and how they came out", "Encubrimientos y cómo se supieron"),
    "teachers": ("Lessons for the classroom", "Lecciones para la clase"), "histories": ("One country at a time", "País por país"),
    "collections": ("Records grouped by theme", "Registros por tema"),
    "observatory": ("The real sky, past and present", "El cielo real, ayer y hoy"), "belief": ("Faiths and the power they held", "Las religiones y su poder"),
    "accountability": ("What leaders did and answered for", "Lo que hicieron los líderes"),
    "flame": ("Light a candle to remember", "Enciende una vela para recordar"), "stolen": ("The victims of serial killers", "Víctimas de asesinos en serie"),
    "humanity": ("Rescue, repair and progress", "Rescate, reparación y progreso"),
    "methodology": ("The standard every record must meet", "La norma que cumple todo registro"), "transparency": ("What is checked, and what is missing", "Qué se ha comprobado y qué falta"),
    "about": ("Why we exist, and how to help", "Por qué existimos y cómo ayudar"),
}
ALL = MAIN + [p for g in GROUPS for p in g[2] if p not in MAIN] + INSIDE + OWN + TRUST + LESS + QUIET
MAIN_NAMES, GRID_NAMES, LESS_NAMES = [p[2] for p in MAIN], [p[2] for g in GROUPS for p in g[2]], [p[2] for p in LESS]

ico = lambda name, root: icon(name, root, VERSION, "ico ico-now" if name == "now" else "ico")
# A tile shows the sculpted emblem, and its line icon when the visitor chooses the compact size. Nothing is fetched until the menu opens.
GEMS = hashlib.sha1(b"".join((ROOT / "assets/img/emblems" / f"{k}-96.webp").read_bytes() for k in sorted(WEB))).hexdigest()[:8]
gem = lambda name, root: f'<img class="cc-gem" src="{root}assets/img/emblems/{name}-96.webp?v={GEMS}" alt="" width="48" height="48" loading="lazy" decoding="async">'
# The launcher wears the Control Center's own emblem. It is on every page, so it loads at once with the header.
# One file shown four times, a quarter each, so that the four panels can move by themselves.
symbol = lambda root: '<span class="cc-symbol">' + f'<img src="{root}assets/img/emblems/control-96.webp?v={GEMS}" alt="" width="32" height="32">' * 4 + '</span>'
both = lambda en, es, tag="span", more="": f'<{tag}{more} data-es="{e_(es)}">{e_(en)}</{tag}>'

ASSETS = ""  # build_pages.py puts its ASSET_V here
# scripts/look.js without its notes and its margins. It runs inside the menu, before the page below is drawn.
LOOK = "".join(l.strip() for l in (ROOT / "scripts" / "look.js").read_text(encoding="utf-8").splitlines() if not l.strip().startswith("//"))
look = lambda root: f'<script data-care="{root}assets/js/care.js?v={ASSETS}">{LOOK}</script>'

def link(p, root, current, cls=""):
    here = ' aria-current="page"' if p[1] == current else ""
    if "cc-link" in cls: here += f' title="{e_(SAYS[p[0]][0])}" data-es-title="{e_(SAYS[p[0]][1])}"'
    return f'<a{f" class={chr(34)}{cls}{chr(34)}" if cls else ""} href="{root}{e_(p[1])}" data-cc="{p[0]}"{here}>{gem(p[4], root) if "cc-tile" in cls and "cc-trust" not in cls else ""}{ico(p[4], root)}{both(p[2], p[3])}{both(*SAYS[p[0]], "small") if "cc-tile" in cls else ""}</a>'

def nav(cls, label, root="", current=""):
    """The main links, then the Control Center. It opens and lists every page without any script; assets/js/control-center.js adds what is personal."""
    main = "".join(link(p, root, current, "cc-link") for p in MAIN)
    copies = "".join(link(p, root, current, "cc-tile cc-copy cc-top") for p in MAIN)
    trust = "".join(link(p, root, current, "cc-tile cc-trust") for p in TRUST)
    groups = "".join(f'<div class="cc-group" role="group" aria-label="{en}" data-es-label="{es}">{both(en, es, "p", chr(32) + "class=" + chr(34) + "cc-h" + chr(34))}{"".join(link(p, root, current, "cc-tile") for p in items)}</div>' for en, es, items in GROUPS)
    less = "".join(f'<a href="{root}{p[1]}" data-cc="{p[0]}"{" aria-current=" + chr(34) + "page" + chr(34) if p[1] == current else ""} data-es="{e_(p[3])}">{e_(p[2])}</a>' for p in LESS)
    return (f'<nav class="{cls}" aria-label="{label}">{look(root)}{main}<details class="cc"><summary class="cc-launch">{symbol(root)}<span class="cc-word">{both("Control Center", "Centro de control", "span", " class=" + chr(34) + "cc-wide" + chr(34))}{both("Menu", "Menú", "span", " class=" + chr(34) + "cc-narrow" + chr(34))}{both("Close", "Cerrar", "span", " class=" + chr(34) + "cc-shut" + chr(34))}</span></summary>'
            f'<div class="cc-panel"><i class="cc-grip" aria-hidden="true"></i><form class="cc-ask" role="search" action="{root}index.html"><span class="theia-eye" aria-hidden="true"></span><input type="search" name="q" autocomplete="off" enterkeyhint="search" placeholder="Ask Theia" data-es-hint="Pregunta a Theia" aria-label="Ask Theia, or name a page to open" data-es-label="Pregunta a Theia, o nombra una página"></form>'
            f'<div class="cc-body"><div class="cc-main">{copies}</div><div class="cc-own" hidden></div><div class="cc-groups">{groups}</div></div><div class="cc-how" role="group" aria-label="How we work" data-es-label="Cómo trabajamos">{trust}</div><div class="cc-less">{less}</div></div></details></nav>')

def row(root="", current=""):
    """The links of the phone row (main_row in build_pages.py)."""
    return "".join(link(p, root, current) for k in ROW for p in ALL if p[0] == k)

def data(events):
    """What the Control Center can only know from the archive: names, films, lessons, what began or ended on a day, and when a record last changed."""
    load = lambda n: json.loads((ROOT / "data" / n).read_text(encoding="utf-8"))
    days, changed = {}, {}
    for ev in events:
        d = ev.get("date") or {}; start, end = str(d.get("start") or ""), str(d.get("end") or d.get("start") or "")
        log = [str(c.get("date") or "") for c in ev.get("changelog") or []]
        if log: changed[ev["id"]] = max(log)
        if ev.get("status") != "published" or ev.get("evidence_strength") in ("unproven", "disproven"): continue
        for when, kind in ((start, "on" if start == end else "began"), (end, "ended")):
            m = re.fullmatch(r"(\d{4})-(\d\d-\d\d)", when)
            if m and not (kind == "ended" and start == end): days.setdefault(m[2], []).append([ev["id"], ev["title"], int(m[1]), kind])
    films = sorted((load(f"museum/{p.name}") for p in (ROOT / "data" / "museum").glob("*.json")), key=lambda f: f.get("order", 0))
    return {"places": [dict(zip(("id", "href", "en", "es", "icon", "find"), p)) for p in ALL],
            "films": {f["id"]: [f["title"]["en"], f["title"]["es"]] for f in films},
            "lessons": {k: t["title"] for k, t in load("tours.json").items() if isinstance(t, dict) and t.get("title")},
            "days": {k: sorted(v, key=lambda x: x[2]) for k, v in sorted(days.items())}, "changed": changed}

def write(events):
    text = json.dumps(data(events), ensure_ascii=False, separators=(",", ":")) + "\n"
    OUT.write_text(text, encoding="utf-8")
    return len(ALL)
