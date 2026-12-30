"""Write belief/timeline.html: one line of time for every tradition that has a profile.

The moments are the ones on the profiles (chronology and dark chapters in data/belief.json), so nothing is written twice. data/belief-timeline.json
adds the part of the world and the guided journeys. build_belief.py runs this. assets/js/belief-timeline.js draws the lanes from the list on the page,
so the list is all there is without a script. Rules: docs/evidence-standard.md, section 18. Test: node scripts/test_belief_timeline.mjs.
"""
import re
from datetime import date
from build_belief import EVIDENCE, KINDS, ROLES, cited, curly, family_bar, shell, slug
from build_now import ROOT, e_, es, read

PATH = "belief/timeline.html"
TITLE, DESC = "The timeline of belief", "Many traditions on one line of time: beginnings, texts, reform, freedom and dark chapters side by side, each with its sources."
HUNDREDS = {"first": 1, "third": 3}

def span(when, year):
    """The years that a date in words covers: from, to, and whether it is only roughly known. "The 600s to the 800s" is 600 to 899."""
    s, now = when.replace("The ", "the "), date.today().year
    sure = not re.search(r"\b(about|by|more than|or|century|early|late|earlier|before|excavators|the present|reported|examined|^today)\b|\d0s\b", re.sub(r"\d+ or \d+,", "", s.lower()))
    if "Outlawed" in s or "Convicted" in s or "Reported" in s or "Examined" in s or not re.search(r"\d", s) and "century" not in s: return year, year, sure and bool(re.search(r"\d", s))
    s = re.sub(r"(?i)(first|third) century", lambda m: f"{HUNDREDS[m[1].lower()] * 100 - 100 or 1}s", s)
    s = re.sub(r"\b(January|February|March|April|May|June|July|August|September|October|November|December)\b( \d{1,2}\b(?!\d))?( (to|or) \d{1,2}\b(?!\d))?,?", "", s)
    if "years ago" in s: return year, year, False
    found = [(int(n.replace(",", "")), bool(tail), era == "BCE") for n, tail, era in re.findall(r"(\d[\d,]*)(s?)\s*(BCE|CE)?", s)]
    if not found: return year, year, False
    if found[-1][2]: found = [(n, t, True) for n, t, _ in found]  # "490 to 410 BCE" is BCE on both sides
    def ends(n, tail, bce):
        if not tail: return (-n, -n) if bce else (n, n)
        size = 100 if n % 100 == 0 or n == 1 else 10
        return (-(n + size - 1), -n) if bce else (n, n - n % size + size - 1)
    a, b = ends(*found[0])[0], ends(*found[-1])[1]
    if " to today" in s or s.startswith(("Since", "since")): b = now
    if s.startswith(("Early", "early")): b = a + 33
    if s.lower().startswith(("late", "the late")): a = ends(*found[0])[1] - 33
    if re.fullmatch(r"\d+ or \d+", s.strip()) and b - a > 1: a = b = year  # One or the other, and not the years between
    if "the years after" in s: b = year
    if s.startswith(("Until", "By", "From", "Into")) and len(found) == 1: a = b = year
    return min(a, b), max(a, b), sure

def key(m): return slug(m["title"])

def moments(profiles, extra, stop):
    out, where = [], curly(extra["where"])
    if list(where) != list(profiles): stop("every profile needs its regions, in the same order")
    for i, p in profiles.items():
        dark = [{**c, "text": c["text"][0], "dark": True, "href": f"belief/{i}.html#{slug(c['title'])}"} for part in p["parts"] for c in part.get("chapters", [])]
        for m in [{**m, "href": f"belief/{i}.html#{m['part']}"} for m in p["chronology"]] + dark:
            places = where[i].pop(m["title"], None)
            if not places or set(places) - set(extra["regions"]): stop(f"{i}: “{m['title']}” needs a region that is in the list")
            a, b, sure = span(m["when"], m["year"])
            if not a - 60 <= m["year"] <= b + 60: stop(f"{i}: “{m['when']}” was read as {a} to {b}, which does not hold {m['year']}")
            out.append({**m, "p": p, "of": i, "id": f"{i}-{key(m)}", "a": a, "b": b, "sure": sure and m.get("evidence") != "contested", "places": places})
        if where[i]: stop(f"{i}: there is no moment called {', '.join(where[i])}")
    ids = [m["id"] for m in out]
    if len(ids) != len(set(ids)): stop("two moments share an address")
    return sorted(out, key=lambda m: (m["year"], m["of"]))

def row(m, records, regions):
    kind, dark = m.get("role") or m["kind"], m.get("dark")
    label = ROLES[m["role"]][:2] if dark else KINDS[m["kind"]]; proof = EVIDENCE[m.get("evidence", "testimony")]
    event = "".join(f'<a href="events/{i}.html">{e_(records[i]["title"])}</a>' for i in m.get("records", []))
    # The globe has a place only for a record of the archive
    globe = f'<a href="atlas.html#event={m["records"][0]}">{es("See it on the Atlas", "Verlo en el Atlas")}</a>' if m.get("records") else ""
    return (f'<li id="{m["id"]}" class="{"is-dark " if dark else ""}is-{kind}" data-of="{m["of"]}" data-kind="{"dark" if dark else kind}" data-a="{m["a"]}" data-b="{m["b"]}" data-y="{m["year"]}" data-where="{" ".join(m["places"])}"{"" if m["sure"] else " data-about"}>'
        f'<p class="bp-when">{e_(m["when"])}</p><h3><a href="{m["href"]}">{e_(m["title"])}</a></h3><p>{cited(m["p"], m["text"])}</p>'
        f'<p class="bp-tags"><span>{es(m["p"]["name"], m["p"]["es"])}</span><span>{es(*label)}</span><span title="{e_(proof[2])}">{es(*proof[:2])}</span><span>{", ".join(es(*regions[w]) for w in m["places"])}</span></p>'
        + (f'<p class="bt-more">{event}{globe}</p>' if event else "") + "</li>")

def write(data, records, profiles, header, seo, version):
    extra = read("belief-timeline.json"); stop = lambda why: (_ for _ in ()).throw(SystemExit(f"data/belief-timeline.json: {why}"))
    regions, every = extra["regions"], moments(profiles, extra, stop); known = {f"{m['of']}:{m['title']}": m for m in every}
    journeys = ""
    for j in curly(extra["journeys"]):
        if set(j["stops"]) - set(known): stop(f"the journey {j['id']} stops at what does not exist: {sorted(set(j['stops']) - set(known))}")
        years = [known[s]["year"] for s in j["stops"]]
        if years != sorted(years): stop(f"the journey {j['id']} must go forward in time")
        journeys += f'<li><button type="button" data-journey="{j["id"]}" data-stops="{" ".join(known[s]["id"] for s in j["stops"])}"><b>{es(*j["title"])}</b><span>{es(*j["intro"])}</span><small>{len(years)} {es("moments", "momentos")}</small></button></li>'
    option = lambda v, pair: f'<option value="{v}" data-es="{e_(pair[1])}">{e_(pair[0])}</option>'
    names = "".join(f'<label><input type="checkbox" name="of" value="{i}" checked><span>{es(p["name"], p["es"])}</span></label>' for i, p in sorted(profiles.items(), key=lambda x: slug(x[1]["name"])))
    kinds = "".join(option(k, v) for k, v in KINDS.items()) + option("dark", ("Dark chapters", "Capítulos oscuros"))
    used = {w for m in every for w in m["places"]}
    body = f"""<a class="skip" href="{PATH}#main">Skip to content</a>{header}
<main class="now-page bp-page bt-page" id="main">{family_bar(data, PATH, "compare")}
<header class="bt-head"><a class="bp-back" href="belief.html">{es("Belief &amp; Power", "Creencia y poder")}</a><h1>{es(TITLE, "La línea del tiempo de las creencias")}</h1><p class="now-lede">{es(f"{len(every)} moments from {len(profiles)} traditions on one line of time. Each comes from a profile on this site and keeps its sources.", f"{len(every)} momentos de {len(profiles)} tradiciones en una sola línea del tiempo. Cada uno viene de un perfil de este sitio y conserva sus fuentes.")}</p></header>
<section class="bt-app" id="lanes" aria-label="Timeline" hidden>
<div class="bt-tools"><div class="bt-eras" role="group" aria-label="Part of time"></div><div class="bt-zoom"><button type="button" data-zoom="out" aria-label="Zoom out">−</button><input type="range" name="zoom" min="0" max="100" value="0" aria-label="Zoom"><button type="button" data-zoom="in" aria-label="Zoom in">+</button></div>
<label class="bt-pick">{es("Lanes", "Filas")}<select name="lanes">{option("of", ("Traditions", "Tradiciones"))}{option("kind", ("What happened", "Qué ocurrió"))}{option("where", ("Parts of the world", "Partes del mundo"))}</select></label>
<label class="bt-pick">{es("What happened", "Qué ocurrió")}<select name="kind">{option("", ("Everything", "Todo"))}{kinds}</select></label>
<label class="bt-pick">{es("Where", "Dónde")}<select name="where">{option("", ("Everywhere", "Todas"))}{"".join(option(w, v) for w, v in regions.items() if w in used and w != "world")}</select></label>
<details class="bt-of"><summary>{es("Traditions", "Tradiciones")} <span></span></summary><div>{names}<p><button type="button" data-all="1">{es("All", "Todas")}</button><button type="button" data-all="">{es("None", "Ninguna")}</button></p></div></details></div>
<div class="bt-scroll" tabindex="0" role="region" aria-label="The lanes. Arrow keys move through time."><div class="bt-strip"></div></div>
<ul class="bt-key"><li class="is-light">{es("Dated", "Con fecha")}</li><li class="is-light is-about">{es("Date only roughly known, or disputed", "Fecha aproximada o en disputa")}</li><li class="is-dark">{es("Dark chapter", "Capítulo oscuro")}</li><li class="is-long">{es("Lasted for years", "Duró años")}</li></ul>
<div class="bt-play" role="group" aria-label="Go through the moments"><button type="button" data-step="-1">{es("Before", "Anterior")}</button><button type="button" data-play aria-pressed="false">{es("Play", "Reproducir")}</button><button type="button" data-step="1">{es("After", "Siguiente")}</button><label class="bt-pick">{es("Pace", "Ritmo")}<select name="pace">{option("14", ("Slow", "Lento"))}<option value="8" selected data-es="Normal">Normal</option>{option("4", ("Fast", "Rápido"))}</select></label><p class="bt-count" role="status"></p></div>
<div class="bt-now"><div class="bp-moment" tabindex="-1"></div><div class="bt-same"></div></div></section>
<section class="bt-journeys" id="journeys" aria-labelledby="journeys-h" hidden><h2 id="journeys-h">{es("Guided journeys", "Recorridos guiados")}</h2><ul>{journeys}</ul></section>
<section class="bt-list" id="list" aria-labelledby="list-h"><details open><summary><h2 id="list-h">{es("Read it as a list", "Leerla como lista")}</h2></summary><ol class="bp-moments">{"".join(row(m, records, regions) for m in every)}</ol></details></section>
<section class="now-how" aria-labelledby="how-h"><h2 id="how-h">{es("How to read it", "Cómo leerla")}</h2><div><p>{es("Two things that stand above each other happened in the same years. That does not mean that one caused the other. Where a source shows a link, the profile says so.", "Dos cosas que están una encima de la otra ocurrieron en los mismos años. Eso no significa que una causara la otra. Cuando una fuente muestra un vínculo, el perfil lo dice.")}</p><p>{es("This is a selection from our profiles, not everything that happened. Do not compare traditions by counting dots. A tradition that starts further to the right is not less, and a tradition taught by voice leaves fewer dates.", "Es una selección de nuestros perfiles, no todo lo que ocurrió. No compare tradiciones contando puntos. Una tradición que empieza más a la derecha no es menos, y una que se enseña de viva voz deja menos fechas.")}</p></div><div><p>{es("A hollow mark means that the date is only roughly known or that experts disagree. A bar covers all the years in the date. For a text, the words on the card say whether it is the day it was made, the age of the oldest copy or the day it was printed.", "Una marca hueca significa que la fecha es aproximada o que los expertos no están de acuerdo. Una barra cubre todos los años de la fecha. En un texto, la ficha dice si es el día en que se compuso, la edad de la copia más antigua o el día en que se imprimió.")}</p><p>{es("Traditions that have no profile yet are missing here.", "Faltan las tradiciones que todavía no tienen perfil.")} <a href="belief.html#collections">{es("See which ones", "Vea cuáles")}</a>.</p></div></section></main>"""
    page = shell(TITLE, DESC, header, seo(TITLE, DESC, PATH), version, body, ["research-tools", "belief", "belief-timeline", "shared-navigation"], "../")
    page = page.replace("</head>", f'<link rel="stylesheet" href="assets/css/belief-timeline.css?v={version}"></head>', 1)
    (ROOT / PATH).write_text(page, encoding="utf-8"); return PATH
