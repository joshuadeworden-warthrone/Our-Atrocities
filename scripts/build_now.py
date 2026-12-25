"""Write now.html, the Now page: a map, the newest dated updates, what comes next, the court cases and every developing record.

Everything shown comes from the records marked "current" in data/events.json and data/current-patches.json. Only the dates still
ahead are picked by hand, in data/now-front.json. scripts/build_pages.py runs this; it also draws assets/img/now-map.svg.
"""
import html, json, math, re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MONTHS = "January February March April May June July August September October November December".split()
STATUS = {  # name, Spanish, what it means
    "ongoing": ("Ongoing", "En curso", "The harm, or the conflict behind it, is still happening."),
    "in-court": ("In court", "En los tribunales", "The main news is a case before judges."),
    "recent": ("Recent", "Reciente", "The event is over or has slowed, but inquiries or answers are still open."),
}
STAGES = [  # stages in the data, heading, Spanish
    (("investigation", "warrant"), "Warrant issued", "Orden de arresto"),
    (("trial",), "Before the judges", "Ante los jueces"),
    (("appeal",), "On appeal", "En apelación"),
    (("verdict", "sentence"), "Decided", "Decidido"),
]
REGIONS = {
    "Americas": ("América", "United States;El Salvador;Haiti;Venezuela;International waters"),
    "Europe": ("Europa", "Ukraine;Netherlands"),
    "Middle East": ("Oriente Medio", "Palestine;Iran;Lebanon;Israel;Syria;Yemen;Iraq"),
    "Africa": ("África", "Sudan;South Sudan;Ethiopia;Tanzania;Democratic Republic of the Congo;Mali;Nigeria;Kenya;Uganda;Somalia"),
    "Asia": ("Asia", "Myanmar;Afghanistan;Philippines;China;India;Pakistan;Bangladesh;Sri Lanka"),
}
EVIDENCE = {"established": "Established", "well-documented": "Well documented", "contested": "Contested"}
KINDS = {"genocide": "Genocide", "massacre": "Massacre", "war": "War or military campaign", "concealment": "Cover-up or deception", "industrial-disaster": "Industrial or health disaster", "criminal-case": "Criminal case",
         "war-crime": "War crime", "torture-detention": "Torture and detention abuse", "forced-removal": "Forced removal",
         "repression": "Repression", "conquest-occupation": "Conquest and occupation", "protest-resistance": "Protest and resistance", "justice-accountability": "Justice and accountability",
         "famine": "Famine", "covert-intervention": "Covert intervention", "covert-program": "Covert program", "enslavement-forced-labor": "Enslavement and forced labor", "environment-health": "Environment and health"}
# The part of the world the map shows. One degree of longitude is drawn narrower than one of latitude, as at 30 degrees north.
WEST, EAST, SOUTH, NORTH, SQUEEZE = -130, 150, -38, 68, .87
WIDTH, HEIGHT = (EAST - WEST) * SQUEEZE, NORTH - SOUTH

COURTS = {"ICC": "International Criminal Court", "ICJ": "International Court of Justice"}
e_ = lambda s: html.escape(str(s if s is not None else ""), quote=True)
read = lambda name: json.loads((ROOT / "data" / name).read_text(encoding="utf-8"))
es = lambda en, spanish: f'<span data-es="{e_(spanish)}">{en}</span>'
xy = lambda lng, lat: ((lng - WEST) * SQUEEZE, NORTH - lat)

def day(iso, short=False):
    y, m, d = (str(iso).split("-") + ["", ""])[:3]
    if not m: return y
    name = MONTHS[int(m) - 1]
    if short and len(name) > 4: name = name[:3]
    return f"{name} {int(d)}, {y}" if d else f"{name} {y}"

def draw_map():
    """Land and borders from the Natural Earth file the globe already uses."""
    topo = json.loads((ROOT / "assets" / "vendor" / "countries-110m.json").read_text(encoding="utf-8"))
    (sx, sy), (tx, ty) = topo["transform"]["scale"], topo["transform"]["translate"]
    arcs = []
    for arc in topo["arcs"]:
        x = y = 0; points = []
        for dx, dy in arc:
            x += dx; y += dy; points.append(xy(x * sx + tx, y * sy + ty))
        arcs.append(points)
    def ring(ids):  # Fiji crosses the 180th meridian and would be drawn as a line across the whole map
        points = []
        for i in ids:
            part = arcs[i] if i >= 0 else arcs[~i][::-1]
            points += part[1:] if points else part
        if max(x for x, _ in points) - min(x for x, _ in points) > 300 * SQUEEZE and max(y for _, y in points) < 90 + NORTH - 60: return ""
        return "M" + "L".join(f"{x:.1f} {y:.1f}" for x, y in points) + "Z"
    path = []
    for g in topo["objects"]["countries"]["geometries"]:
        for polygon in ([g["arcs"]] if g["type"] == "Polygon" else g["arcs"]): path += [ring(r) for r in polygon]
    (ROOT / "assets" / "img" / "now-map.svg").write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {WIDTH:.1f} {HEIGHT}" width="{WIDTH * 5:.0f}" height="{HEIGHT * 5}"><path fill="#1b2634" stroke="#0a0f17" stroke-width=".35" stroke-linejoin="round" d="{"".join(path)}"/></svg>\n', encoding="utf-8")

def spread(points, gap):
    """Move marks that would cover each other apart, a little at a time, until every pair is at least gap away."""
    points = [list(p) for p in points]
    for _ in range(400):
        moved = False
        for i, a in enumerate(points):
            for b in points[i + 1:]:
                dx, dy = b[0] - a[0], b[1] - a[1]
                far = math.hypot(dx, dy)
                if far >= gap - .01: continue
                if far < .01: dx, dy, far = 1, .4, 1.08
                push = (gap - min(far, gap)) / 2 / far if far < gap else .5
                a[0] -= dx * push; a[1] -= dy * push; b[0] += dx * push; b[1] += dy * push; moved = True
        if not moved: break
    return points

def load():
    patches = read("current-patches.json")
    patches = patches.get("patches", patches)
    good = read("good.json")
    records = []
    for ev in read("events.json") + (good if isinstance(good, list) else good["events"]):
        p = patches.get(ev["id"], {})
        ev = {**ev, "current": p.get("current") or ev.get("current"), "court": p.get("court") or ev.get("court") or []}
        if not (ev["current"] or {}).get("status"): continue
        known = {s["id"] for s in ev.get("sources", [])}
        ev["sources"] = ev.get("sources", []) + [s for s in p.get("sources_add", []) if s["id"] not in known]
        ev["updates"] = sorted(({**u, "text": re.sub(r"\bHRW\b", "Human Rights Watch", u["text"])} for u in ev["current"].get("updates", []) if u.get("text")), key=lambda u: u["date"], reverse=True)
        countries = [c.strip() for c in ev["location"]["country"].split(";")]
        ev["region"] = next((r for r, (_, names) in REGIONS.items() if countries[0] in names.split(";")), None)
        if not ev["region"]: raise SystemExit(f"scripts/build_now.py: add {countries[0]} to REGIONS")
        for unknown in [k for k, table in ((ev["current"]["status"], STATUS), (ev["type"]["primary"], KINDS)) if k not in table]: raise SystemExit(f"scripts/build_now.py: {ev['id']} has an unknown label {unknown}")
        records.append(ev)
    return sorted(records, key=lambda ev: (ev["updates"][0]["date"] if ev["updates"] else "", ev["id"]), reverse=True)

def build(header, seo, version):
    records, cfg, media, cards = load(), read("now-front.json"), read("media.json")["events"], read("card-photos.json")
    by_id = {ev["id"]: ev for ev in records}
    url = lambda ev: f"events/{e_(ev['id'])}.html"
    badge = lambda k: f'<span class="now-status is-{k}">{es(STATUS[k][0], STATUS[k][1])}</span>'
    review = lambda ev: "" if ev.get("status") == "published" else f'<span class="now-review" title="We are still checking this record">{es("Under review", "En revisión")}</span>'
    def source(ev, sid):
        s = next((s for s in ev["sources"] if s["id"] == sid), None)
        if not s: raise SystemExit(f"{ev['id']}: an update names source {sid}, which the record does not have")
        return f'<a class="now-source" href="{e_(s["url"])}" target="_blank" rel="noopener" title="{e_(s["title"])}">{e_(s.get("publisher") or s["title"])}</a>'
    def photo(ev): return next((m for m in media.get(ev["id"], []) if m.get("src") and m.get("credit")), None)
    small = lambda src: re.sub(r"^(assets/photos/.+)\.webp$", r"\1-small.webp", src)
    def focus(ev):
        x, y = cards["photos"].get(ev["id"], {}).get("focus", (.5, .5))
        return f"{x:.0%} {y:.0%}"

    # The map
    unit = WIDTH / 900   # marks are placed for a map about 900 px wide
    spots = spread([xy(ev["location"]["lng"], ev["location"]["lat"]) for ev in records], 23 * unit)
    pins = []
    for ev, (x, y) in sorted(zip(records, spots), key=lambda p: p[1][0]):
        m, up = photo(ev), ev["updates"][0]
        side = ("is-left" if x > WIDTH * .6 else "") + (" is-up" if y > HEIGHT * .5 else "")
        pins.append(f'<li style="left:{x / WIDTH:.2%};top:{y / HEIGHT:.2%}"><a class="now-pin is-{ev["current"]["status"]}" href="{url(ev)}" aria-label="{e_(ev["title"])}, {STATUS[ev["current"]["status"]][0].lower()}"></a>'
                    f'<div class="now-tip {side}" aria-hidden="true">{f"""<img src="{e_(small(m["src"]))}" alt="" loading="lazy" style="object-position:{focus(ev)}">""" if m else ""}<b>{e_(ev["title"])}</b><span>{day(up["date"])}</span></div></li>')
    count = {k: sum(ev["current"]["status"] == k for ev in records) for k in STATUS}
    tally = "".join(f'<li><a class="is-{k}" href="now.html?status={k}#records" data-status="{k}"><b>{count[k]}</b> {es(STATUS[k][0], STATUS[k][1])}</a></li>' for k in STATUS if count[k])

    # The newest updates
    stream = sorted(((u, ev) for ev in records for u in ev["updates"]), key=lambda p: (p[0]["date"], p[1]["id"]), reverse=True)
    lead = next(p for p in stream if len(p[0]["date"]) == 10 and p[1]["id"] in cards["photos"] and p[1]["id"] not in cards["skip"] and photo(p[1]))
    rest = [p for p in stream if p is not lead]
    u, ev = lead; m = photo(ev)
    lead_html = (f'<article class="now-lead"><figure><a href="{url(ev)}" tabindex="-1" aria-hidden="true"><img src="{e_(m["src"])}" alt="{e_(m["alt"])}" style="object-position:{focus(ev)}"></a>'
                 f'<figcaption>{e_(m.get("caption") or m["alt"])} <a href="{e_(m["link"])}" target="_blank" rel="noopener">{e_(m["credit"])}</a></figcaption></figure>'
                 f'<p class="now-when"><time datetime="{u["date"]}">{day(u["date"])}</time>{badge(ev["current"]["status"])}{review(ev)}</p><h3>{e_(u["text"])}</h3>'
                 f'<p class="now-from"><a href="{url(ev)}">{e_(ev["title"])}</a> {es("Source:", "Fuente:")} {source(ev, u["source_id"])}</p></article>')
    def item(p):
        u, ev = p
        return (f'<li><time datetime="{u["date"]}">{day(u["date"], True)}</time><div><p>{e_(u["text"])}</p><p class="now-from"><a href="{url(ev)}">{e_(ev["title"])}</a> {es("Source:", "Fuente:")} {source(ev, u["source_id"])}</p></div></li>')

    # What comes next
    ahead = []
    for n in sorted(cfg["next"], key=lambda n: n["until"]):
        ev = by_id.get(n["id"])
        if not ev or n["quote"] not in re.sub(r"\s*\[s\d+\]", "", json.dumps(ev, ensure_ascii=False)): raise SystemExit(f"data/now-front.json: the quote for {n['id']} ({n['when']}) is not in that record")
        ahead.append(f'<li data-until="{e_(n["until"])}"><h3>{e_(n["when"])}</h3><p>{e_(n["text"])}</p><p class="now-from"><a href="{url(ev)}">{e_(ev["title"])}</a> {es("Source:", "Fuente:")} {source(ev, n["source_id"])}</p></li>')

    # The court cases: one card for each record and court. Where two records follow one case, the fuller record keeps it.
    cases, taken = [], set()
    for ev in sorted(records, key=lambda ev: -len(ev["court"])):
        for body in dict.fromkeys(c["body"] for c in ev["court"]):
            steps = sorted((c for c in ev["court"] if c["body"] == body), key=lambda c: c["date"], reverse=True)
            marks = {(body, c["date"], c["stage"]) for c in steps}
            if marks <= taken: continue
            taken |= marks
            lines = [(c["date"], c["summary"], c["source_id"]) for c in steps]
            lines += [(u["date"], u["text"], u["source_id"]) for u in ev["updates"] if u["date"] in cfg["court_updates"].get(ev["id"], [])]
            cases.append((steps[0]["stage"], max(l[0] for l in lines), max((c["case"] for c in steps), key=len), body, ev, sorted(lines, reverse=True)))
    known = {s for stages, _, _ in STAGES for s in stages}
    if {c[0] for c in cases} - known: raise SystemExit("scripts/build_now.py: add the new court stage to STAGES")
    columns = []
    for stages, name, spanish in STAGES:
        mine = sorted((c for c in cases if c[0] in stages), key=lambda c: c[1], reverse=True)
        if not mine: continue
        columns.append(f'<section><h3>{es(name, spanish)} <span>{len(mine)}</span></h3>' + "".join(
            f'<article><p class="now-body">{e_(COURTS.get(body, body))}</p><h4><a href="{url(ev)}">{e_(case)}</a></h4><ol>' + "".join(f'<li><time datetime="{d}">{day(d, True)}</time><p>{e_(text)} {source(ev, sid)}</p></li>' for d, text, sid in lines) + "</ol></article>"
            for _, _, case, body, ev, lines in mine) + "</section>")

    # Every developing record
    grid = []
    for i, ev in enumerate(records):
        m, up, k = photo(ev), ev["updates"][0], ev["current"]["status"]
        if m:
            chart = re.match(r"(map|bar chart|line chart|chart|graph)\b", m["alt"], re.I)
            pic = f'<img src="{e_(small(m["src"]))}" alt="{e_(m["alt"])}" loading="lazy"{" class=is-chart" if chart else ""} style="object-position:{focus(ev)}">'
            credit = f'<p class="now-credit">{es("Image:", "Imagen:")} <a href="{e_(m["link"])}" target="_blank" rel="noopener" title="{e_(m.get("caption") or m["alt"])}">{e_(m["credit"])}</a></p>'
        else:
            zoom = 5; x, y = xy(ev["location"]["lng"], ev["location"]["lat"])
            at = lambda v, size, part: min(max((v / size * zoom - part) / (zoom - 1), 0), 1)
            pic = f'<span class="now-where" role="img" aria-label="Map showing {e_(ev["location"]["name"])}" style="--x:{at(x, WIDTH, .5):.2%};--y:{at(y, HEIGHT, .5):.2%}"></span>'
            credit = f'<p class="now-credit">{es("No photo cleared yet. Map: Natural Earth", "Aún sin foto autorizada. Mapa: Natural Earth")}</p>'
        words = " ".join([ev["title"], ev["location"]["name"], ev["location"]["country"], ev["region"], KINDS[ev["type"]["primary"]]] + [r["party"] for r in ev.get("responsible", [])] + [u["text"] for u in ev["updates"]] + [c["case"] + " " + c["body"] for c in ev["court"]])
        more = "".join(f'<li><time datetime="{u["date"]}">{day(u["date"], True)}</time><p>{e_(u["text"])} {source(ev, u["source_id"])}</p></li>' for u in ev["updates"][1:])
        grid.append(f'<article class="now-card" data-id="{e_(ev["id"])}" data-status="{k}" data-region="{e_(ev["region"])}" data-kind="{ev["type"]["primary"]}" data-evidence="{ev["evidence_strength"]}" data-review="{"published" if ev.get("status") == "published" else "review"}" data-updated="{up["date"]}" data-words="{e_(words.lower())}">'
                    f'<a class="now-photo" href="{url(ev)}" tabindex="-1" aria-hidden="true">{pic}</a><p class="now-tags">{badge(k)}{review(ev)}</p><h3><a href="{url(ev)}">{e_(ev["title"])}</a></h3><p class="now-place">{e_(ev["location"]["country"].replace(";", ","))} · {e_(KINDS[ev["type"]["primary"]])}</p>'
                    f'<div class="now-last"><time datetime="{up["date"]}">{day(up["date"])}</time><p>{e_(up["text"])} {source(ev, up["source_id"])}</p></div>'
                    + (f'<details><summary>{len(ev["updates"]) - 1} {es("earlier update" if len(ev["updates"]) == 2 else "earlier updates", "anteriores")}</summary><ol>{more}</ol></details>' if more else "") +
                    f'<div class="now-do"><a href="atlas.html#section=now&amp;event={e_(ev["id"])}">{es("See it on the globe", "Ver en el globo")}</a><button type="button" data-oa-save="record" data-save-key="{e_(ev["id"])}" aria-pressed="false">{es("Save to workspace", "Guardar")}</button></div>{credit}</article>')
    pick = lambda name, label, spanish, everything, every_es, options: (f'<label><span data-es="{spanish}">{label}</span><select id="now-{name}" name="{name}"><option value="" data-es="{every_es}">{everything}</option>' + "".join(f'<option value="{e_(v)}"{f""" data-es="{e_(s)}" """ if s else ""}>{e_(t)}</option>' for v, t, s in options) + "</select></label>")
    used = lambda table, get: [(k, table[k], "") for k in table if any(get(ev) == k for ev in records)]
    tabs = f'<button type="button" data-status="" aria-pressed="true">{es("All", "Todos")} <b>{len(records)}</b></button>' + "".join(f'<button type="button" class="is-{k}" data-status="{k}" aria-pressed="false" title="{e_(STATUS[k][2])}">{es(STATUS[k][0], STATUS[k][1])} <b>{count[k]}</b></button>' for k in STATUS if count[k])
    checked = sorted(ev["current"]["as_of"] for ev in records if ev["current"].get("as_of"))
    span = day(checked[0]) if checked[0] == checked[-1] else f"{day(checked[0])} and {day(checked[-1])}"
    waiting = sum(ev.get("status") != "published" for ev in records)
    v = f"?v={version}"
    SHOWN = 5
    return f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Now | Our Atrocities</title><meta name="description" content="What is still happening, which cases are in court and what comes next, with a date and a source for every update.">
{seo}
<link rel="icon" href="assets/img/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="assets/img/favicon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="assets/img/apple-touch-icon.png"><link rel="stylesheet" href="assets/css/research.css{v}"><link rel="stylesheet" href="assets/css/now.css{v}"></head>
<body><!-- Written by scripts/build_now.py. Edit that file, not this one. --><a class="skip" href="#main">Skip to content</a>{header}
<main class="now-page" id="main">
<section class="now-hero" aria-labelledby="now-title"><div class="now-map"><img src="assets/img/now-map.svg{v}" alt="" width="{WIDTH * 5:.0f}" height="{HEIGHT * 5}"><ul aria-label="Developing records on the map">{"".join(pins)}</ul></div>
<div class="now-intro"><h1 id="now-title" data-es="Ahora">Now</h1><p class="now-lede" data-es="Lo que sigue ocurriendo, quién está ante un tribunal y qué viene después.">What is still happening, who is before a court, and what comes next.</p>
<ul class="now-tally">{tally}</ul><p class="now-note" data-es="Cada fecha viene de una fuente que usted puede abrir. No son noticias en vivo.">Every date comes from a source you can open. This is not a live news feed.</p></div></section>
<section class="now-latest" aria-labelledby="latest-h"><h2 id="latest-h" data-es="Últimas novedades">Latest updates</h2><div class="now-latest-grid">{lead_html}<div><ol class="now-stream">{"".join(map(item, rest[:SHOWN]))}</ol>
<details class="now-earlier"><summary>{es(f"Show {len(rest) - SHOWN} earlier updates", f"Mostrar {len(rest) - SHOWN} novedades anteriores")}</summary><ol class="now-stream">{"".join(map(item, rest[SHOWN:]))}</ol></details></div></div></section>
<section class="now-next" aria-labelledby="next-h"><h2 id="next-h" data-es="Qué viene después">What comes next</h2><ol>{"".join(ahead)}</ol></section>
<section class="now-court" aria-labelledby="court-h"><header><h2 id="court-h" data-es="En los tribunales">In court</h2><p data-es="Una orden de arresto o un juicio es una acusación, no una condena.">A warrant or a trial is an accusation, not a finding of guilt.</p></header><div class="now-docket">{"".join(columns)}</div></section>
<section class="now-records" id="records" aria-labelledby="records-h"><h2 id="records-h" data-es="Todos los registros en desarrollo">Every developing record</h2>
<form class="now-refine" role="search" aria-label="Refine the records"><div class="now-tabs" data-key="status" role="group" aria-label="Status">{tabs}</div>
<span class="theia-input-wrap"><span class="theia-eye" aria-hidden="true"></span><input type="search" id="now-q" name="q" autocomplete="off" aria-label="Search these records" placeholder="Search a place, person or court" data-es-placeholder="Busque un lugar, una persona o un tribunal"></span>
<div class="now-picks">{pick("region", "Region", "Región", "Everywhere", "Todo el mundo", [(r, r, s) for r, (s, _) in REGIONS.items() if any(ev["region"] == r for ev in records)])}
{pick("kind", "Kind", "Tipo", "Every kind", "Todos", used(KINDS, lambda ev: ev["type"]["primary"]))}
{pick("evidence", "Evidence", "Evidencia", "Any strength", "Cualquiera", used(EVIDENCE, lambda ev: ev["evidence_strength"]))}
{pick("review", "Review", "Revisión", "Any stage", "Cualquiera", [("published", "Published", "Publicado"), ("review", "Under review", "En revisión")])}
<label><span data-es="Orden">Sort</span><select id="now-sort" name="sort"><option value="" data-es="Más reciente">Latest update</option><option value="title" data-es="Nombre A–Z">Name A–Z</option></select></label></div></form>
<div class="now-found"><p id="now-count" role="status">{len(records)} {es("records", "registros")}</p><button type="button" id="now-clear" hidden data-es="Quitar filtros">Clear filters</button><button type="button" id="now-copy" data-es="Copiar enlace">Copy link to this view</button></div>
<div class="now-grid">{"".join(grid)}</div>
<button type="button" class="btn now-all" id="now-all" hidden></button>
<div class="now-none" hidden><p data-es="Ningún registro en desarrollo coincide.">No developing record matches that.</p><a id="now-vault" href="index.html" data-es="Buscar en toda la Bóveda">Search the whole Evidence Vault</a></div></section>
<section class="now-how" aria-labelledby="how-h"><h2 id="how-h" data-es="Cómo se mantiene esta página">How this page is kept</h2><dl>{"".join(f"<div><dt>{badge(k)}</dt><dd>{STATUS[k][2]}</dd></div>" for k in STATUS)}</dl>
<div><p>We last checked these records between {span}. Things may have changed since. {waiting} of the {len(records)} are still under review, which means we have not finished checking every sentence.</p>
<p><a href="report.html">Report a mistake</a> <a href="corrections.html">See our corrections</a> <a href="methodology.html">How we check records</a></p>
<label class="now-language">Language / Idioma <select id="now-language"><option value="en">English</option><option value="es">Español</option></select></label></div></section>
</main><footer class="footer"><span>Our Atrocities · Independent, evidence-led public archive</span><nav aria-label="Footer"><a href="methodology.html">Methodology</a><a href="transparency.html">Transparency</a><a href="research.html">Research sources</a><a href="about.html#support">Support</a><a href="report.html">Report a mistake</a><a href="corrections.html">Corrections</a></nav></footer><script defer src="assets/js/research-tools.js{v}"></script><script defer src="assets/js/theia.js{v}"></script><script defer src="assets/js/now.js{v}"></script><script defer src="assets/js/shared-navigation.js{v}"></script></body></html>
"""

def write(header, seo, version):
    draw_map()
    page = build(header, seo, version)
    (ROOT / "now.html").write_text(page, encoding="utf-8")
    return page.count('class="now-card"')
