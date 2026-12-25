"""Write progress.html, Acts of Humanity: the eight collections, what changed, when people acted, how long the answer took, how mass atrocities end, who acted, what was left undone and every act.

Everything shown comes from data/good.json. What leads the page is picked by hand in data/progress-front.json, and every pick is checked
against its record. The page shares its look and its filter bar with the Now page (assets/css/now.css, assets/js/now.js).
scripts/build_pages.py runs this, after build_now.py has drawn assets/img/now-map.svg.
"""
import json, re
from build_now import ROOT, WIDTH, HEIGHT, day, e_, es, read, xy

GROUPS = {  # The collections. key: name, Spanish, short name for the filter bar, Spanish, what it holds, Spanish. Each act names one in "collection" and may name more in "also_in".
    "courage": ("Resistance and Courage", "Resistencia y valentía", "Courage", "Valentía", "People who resisted oppression.", "Personas que resistieron la opresión."),
    "relief": ("Humanitarian Action", "Acción humanitaria", "Relief", "Ayuda", "Rescue, relief and protection.", "Rescate, ayuda y protección."),
    "rights": ("Rights and Freedoms", "Derechos y libertades", "Rights", "Derechos", "How human rights were widened and protected.", "Cómo se ampliaron y protegieron los derechos humanos."),
    "justice": ("Justice and Accountability", "Justicia y rendición de cuentas", "Justice", "Justicia", "Trials, investigations and truth commissions.", "Juicios, investigaciones y comisiones de la verdad."),
    "healing": ("Healing and Reconciliation", "Sanación y reconciliación", "Healing", "Sanación", "Apologies, repayment and recovery.", "Disculpas, reparaciones y recuperación."),
    "science": ("Scientific and Medical Ethics", "Ética científica y médica", "Ethics", "Ética", "Reforms that protect people from harm by science, medicine and industry.", "Reformas que protegen a las personas de daños de la ciencia, la medicina y la industria."),
    "peace": ("Peace and Diplomacy", "Paz y diplomacia", "Peace", "Paz", "Ending conflicts and preventing new ones.", "Poner fin a conflictos y prevenir otros."),
    "memory": ("Remembering History", "Recordar la historia", "Memory", "Memoria", "Memorials, museums and the work of keeping the record.", "Memoriales, museos y la conservación de los hechos."),
    "public": ("Public Works and Discovery", "Obras públicas y descubrimiento", "Public works", "Obras públicas", "Services, parks and science that anyone can use. These acts fall outside the eight collections.", "Servicios, parques y ciencia para todos. Estos actos quedan fuera de las ocho colecciones."),
}
KINDS = {"rights-law": "Rights and laws", "justice-accountability": "Justice and accountability", "redress-apology": "Redress and apology", "humanitarian-aid": "Humanitarian aid",
         "welfare-opportunity": "Welfare and opportunity", "environment-health": "Environment and health", "science-security": "Science and security"}
ERAS = [("before-1900", "Before 1900", "Antes de 1900", 0, 1899), ("1900-1945", "1900 to 1945", "1900 a 1945", 1900, 1945), ("1946-1979", "1946 to 1979", "1946 a 1979", 1946, 1979), ("since-1980", "Since 1980", "Desde 1980", 1980, 9999)]
FIRST_YEAR, LAST_YEAR = 1885, 2020  # the time line of harms and answers
plain = lambda s: re.sub(r"\s*\[s\d+\]", "", s or "").strip()

def opening(text, limit=230):
    """The first sentences of a record, up to about limit characters. A period after a single capital, "U.S." or "v." does not end a sentence."""
    parts = re.split(r"(?<=[a-z0-9)’'%]{2}[.])\s+(?=[A-Z])", plain(text))
    out = parts[0]
    for part in parts[1:]:
        if len(out) + len(part) > limit: break
        out += " " + part
    return out

def build(header, seo, version):
    acts = sorted(read("good.json"), key=lambda ev: (ev["date"]["start"], ev["id"]), reverse=True)
    cfg, media, harms = read("progress-front.json"), read("media.json")["events"], {ev["id"]: ev for ev in read("events.json")}
    by_id = {ev["id"]: ev for ev in acts}
    unknown = {ev["type"]["primary"] for ev in acts} - set(KINDS) | {c for ev in acts for c in [ev.get("collection"), *ev.get("also_in", [])]} - set(GROUPS)
    if unknown: raise SystemExit(f"scripts/build_progress.py: add {unknown} to KINDS or GROUPS, or give every act a collection")
    url = lambda ev: f"events/{e_(ev['id'])}.html"
    year = lambda ev: int(ev["date"]["start"][:4])
    group = lambda ev: ev["collection"]
    within = lambda ev: [ev["collection"], *ev.get("also_in", [])]
    badge = lambda ev: "".join(f'<span class="now-status">{es(GROUPS[k][0], GROUPS[k][1])}</span>' for k in within(ev))
    review = lambda ev: "" if ev.get("status") == "published" else f'<span class="now-review" title="We are still checking this record">{es("Under review", "En revisión")}</span>'
    photo = lambda ev: next((m for m in media.get(ev["id"], []) if m.get("src") and m.get("credit")), None)
    small = lambda src: re.sub(r"^(assets/photos/.+)\.webp$", r"\1-small.webp", src)
    def crop(ev, own=None):
        x, y, zoom = own or cfg["crop"].get(ev["id"], (50, 38, 1))
        return f"object-position:{x}% {y}%" + (f";transform:scale({zoom});transform-origin:{x}% {y}%" if zoom != 1 else "")
    def source(ev, sid):
        s = next((s for s in ev["sources"] if s["id"] == sid), None)
        if not s: raise SystemExit(f"{ev['id']} has no source {sid}")
        return f'<a class="now-source" href="{e_(s["url"])}" target="_blank" rel="noopener" title="{e_(s["title"])}">{e_(s.get("publisher") or s["title"])}</a>'
    def picked(n, key="id"):
        ev = by_id.get(n[key])
        if not ev or n["quote"] not in plain(json.dumps([ev, media.get(n[key])], ensure_ascii=False)): raise SystemExit(f"data/progress-front.json: \"{n['quote']}\" is not in the record {n[key]}")
        return ev
    credit = lambda m: f'<a href="{e_(m["link"])}" target="_blank" rel="noopener">{e_(m["credit"])}</a>'

    # The opening picture
    hero = photo(by_id["universal-declaration-of-human-rights"])
    count = {k: sum(k in within(ev) for ev in acts) for k in GROUPS}
    places = {c.strip() for ev in acts for c in ev["location"]["country"].split(";")}

    # The collections
    shelves, notes = [], []
    for k, g in GROUPS.items():
        n = cfg["collections"][k]
        extra = [harms[i] for i in n.get("vault", [])]
        notes.append(f'<div class="act-about" data-about="{k}" hidden><h3>{es(g[0], g[1])}</h3><p>{es(g[4], g[5])}</p>' + (f'<p class="act-more">{es("Also in the Evidence Vault:", "También en la Bóveda:")} ' + ", ".join(f'<a href="events/{e_(h["id"])}.html">{e_(h["title"])}</a>' for h in extra) + "</p>" if extra else "") + "</div>")
        if k == "public": continue
        ev = by_id[n["photo"]]; m = photo(ev)
        if k not in within(ev): raise SystemExit(f"data/progress-front.json: {n['photo']} is not in the collection {k}")
        shelves.append(f'<li><a class="act-shelf" href="progress.html?group={k}#records" data-status="{k}"><span class="act-frame"><img src="{e_(small(m["src"]))}" alt="{e_(m["alt"])}" loading="lazy" style="{crop(ev, n.get("crop"))}"></span><h3>{es(g[0], g[1])}</h3><p>{es(g[4], g[5])}</p><p class="act-count"><b>{count[k]}</b> {es("acts", "actos")}</p></a><p class="now-credit">{es("Image:", "Imagen:")} {credit(m)}</p></li>')

    # What changed
    changed = []
    for i, n in enumerate(cfg["changed"]):
        ev = picked(n); m = photo(ev)
        changed.append(f'<article class="{"act-lead" if not i else "act-change"}"><figure><a class="act-frame" href="{url(ev)}" tabindex="-1" aria-hidden="true"><img src="{e_(m["src"] if not i else small(m["src"]))}" alt="{e_(m["alt"])}" style="{crop(ev)}"{"" if not i else " loading=lazy"}></a>'
                       + (f'<figcaption>{e_(m.get("caption") or m["alt"])} {credit(m)}</figcaption>' if not i else "") + f'</figure><div><h3>{e_(n["figure"])}</h3><p>{e_(n["text"])}</p><p class="now-from"><a href="{url(ev)}">{e_(ev["title"])}</a> {review(ev)} {es("Source:", "Fuente:")} {source(ev, n["source_id"])}</p>'
                       + (f'<p class="now-credit">{es("Image:", "Imagen:")} {credit(m)}</p>' if i else "") + "</div></article>")

    # When people acted: a row for each collection, one mark for each act, stacked by ten years
    decades = list(range(min(map(year, acts)) // 10 * 10, max(map(year, acts)) // 10 * 10 + 1, 10))
    lanes = []
    for k, g in GROUPS.items():
        cells = []
        for i, d in enumerate(decades):
            side = "is-left" if i > len(decades) * .6 else ""
            marks = []
            for ev in sorted((ev for ev in acts if group(ev) == k and year(ev) // 10 * 10 == d), key=lambda ev: (year(ev), ev["id"])):
                m = photo(ev)
                marks.append(f'<li><a class="now-pin{"" if ev.get("status") == "published" else " is-review"}" href="{url(ev)}" aria-label="{e_(ev["title"])}, {year(ev)}"></a><div class="now-tip {side}{" is-up" if len(lanes) > 4 else ""}" aria-hidden="true">{f"""<img src="{e_(small(m["src"]))}" alt="" loading="lazy" style="{crop(ev)}">""" if m else ""}<b>{e_(ev["title"])}</b><span>{e_(ev["date"]["display"])}</span></div></li>')
            cells.append(f'<li{" class=is-major" if d % 40 == 20 else ""}>' + (f'<ol aria-label="{d}s">{"".join(marks)}</ol>' if marks else "") + "</li>")
        lanes.append(f'<li><h3><a href="progress.html?group={k}#records" data-status="{k}">{es(g[0], g[1])}</a></h3><ol class="act-lane">{"".join(cells)}</ol></li>')
    ruler = "".join(f'<span{" class=is-major" if d % 40 == 20 else ""}>{d}s</span>' for d in decades)

    # How long the answer took
    at = lambda y: (y - FIRST_YEAR) / (LAST_YEAR - FIRST_YEAR) * 100
    rows = []
    for n in sorted(cfg["answered"], key=lambda n: n["answer"] - n["to"]):
        ev, harm = picked(n, "act"), harms[n["harm"]]
        whole = [int(harm["date"][k][:4]) for k in ("start", "end")]
        if not whole[0] <= n["from"] <= n["to"] <= whole[1] or str(n["answer"]) not in json.dumps([ev["date"], ev["sections"]]) or n["harm"] not in (ev.get("responds_to") or []): raise SystemExit(f"data/progress-front.json: the years for {n['act']} do not match the records")
        wait, name = n["answer"] - n["to"], n.get("name") or harm["title"]
        start = max(at(n["from"]), 0); end = max(at(n["to"]), start)
        rows.append(f'<li><div class="act-wait"><b>{wait}</b> {es("years", "años")}</div>' if wait else f'<li><div class="act-wait is-same">{es("The same year", "El mismo año")}</div>')
        rows[-1] += (f'<div class="act-answer"><p class="act-harm"><a href="events/{e_(harm["id"])}.html">{e_(name)}</a> <span>{n["from"]}{"" if n["from"] == n["to"] else "–" + str(n["to"])}</span></p><h3><a href="{url(ev)}">{e_(ev["title"])}</a></h3><p>{e_(n["text"])} {review(ev)}</p></div>'
                     f'<div class="act-line{"" if wait else " is-same"}" aria-hidden="true" style="--from:{start:.2f}%;--to:{end:.2f}%;--answer:{at(n["answer"]):.2f}%"><i></i><s></s><u></u><em>{n["answer"]}</em></div></li>')
    axis = "".join(f'<span style="left:{at(y):.2f}%">{y}</span>' for y in range(1900, LAST_YEAR, 25))

    # How mass atrocities end, as the World Peace Foundation counted them
    ends, total = [], sum(n["count"] for n in cfg["endings"]["kinds"])
    for n in cfg["endings"]["kinds"]:
        cases = "".join(f'<li><a href="events/{e_(harms[c["id"]]["id"])}.html">{e_(harms[c["id"]]["title"])}</a> <a class="now-source" href="{e_(c["url"])}" target="_blank" rel="noopener">{es("case study", "estudio del caso")}</a></li>' for c in n["cases"])
        ends.append(f'<li><p class="act-ended"><b>{n["count"]}</b> {es(f"of {total}", f"de {total}")}</p><div class="act-tally" aria-hidden="true">{"<i></i>" * n["count"]}{"<s></s>" * (total - n["count"])}</div><h3>{es(n["name"], n["name_es"])}</h3><p>{es(n["text"], n["text_es"])}</p><h4>{es("In our records", "En nuestros registros")}</h4><ul>{cases}</ul></li>')
    lessons = "".join(f'<li><h3>{es(n["head"], n["head_es"])}</h3><p>{es(n["text"], n["text_es"])}</p><p class="now-from">{es("Source:", "Fuente:")} <a class="now-source" href="{e_(n["url"])}" target="_blank" rel="noopener">{e_(n["source"])}</a></p></li>' for n in cfg["endings"]["findings"])

    # The people
    people = []
    for n in cfg["people"]:
        ev = picked(n); m = media[ev["id"]][n["photo"]] if "photo" in n else photo(ev)
        people.append(f'<li><a class="act-frame" href="{url(ev)}" tabindex="-1" aria-hidden="true"><img src="{e_(small(m["src"]))}" alt="{e_(m["alt"])}" loading="lazy" style="{crop(ev, n["crop"])}"></a><h3><a href="{url(ev)}">{e_(n["name"])}</a></h3><p>{e_(n["text"])}</p><p class="now-credit">{es("Image:", "Imagen:")} {credit(m)}</p></li>')

    # What they left undone
    limits = []
    for n in cfg["limits"]:
        ev = by_id[n["id"]]; q = next((q for q in ev["sections"]["what_is_disputed"] if q["question"] == n["question"]), None)
        if not q: raise SystemExit(f"data/progress-front.json: {n['id']} has no question \"{n['question']}\"")
        limits.append(f'<li><p class="act-of"><a href="{url(ev)}">{e_(ev["title"])}</a></p><h3>{e_(q["question"])}</h3><p>{e_(plain(q["positions"][0]["view"]))}</p><p class="now-from">{es("Source:", "Fuente:")} {source(ev, q["positions"][0]["source_id"])}</p></li>')

    # Every act
    grid = []
    for ev in acts:
        m, k, sec = photo(ev), group(ev), ev["sections"]
        if m:
            chart = re.match(r"(map|bar chart|line chart|chart|graph|diagram|timeline)\b", m["alt"], re.I)
            pic = f'<img src="{e_(small(m["src"]))}" alt="{e_(m["alt"])}" loading="lazy"{" class=is-chart" if chart else ""} style="{crop(ev)}">'
            by = f'<p class="now-credit">{es("Image:", "Imagen:")} <a href="{e_(m["link"])}" target="_blank" rel="noopener" title="{e_(m.get("caption") or m["alt"])}">{e_(m["credit"])}</a></p>'
        else:
            zoom = 5; x, y = xy(ev["location"]["lng"], ev["location"]["lat"])
            part = lambda v, size: min(max((v / size * zoom - .5) / (zoom - 1), 0), 1)
            pic = f'<span class="now-where" role="img" aria-label="Map showing {e_(ev["location"]["name"])}" style="--x:{part(x, WIDTH):.2%};--y:{part(y, HEIGHT):.2%}"></span>'
            by = f'<p class="now-credit">{es("No photo cleared yet. Map: Natural Earth", "Aún sin foto autorizada. Mapa: Natural Earth")}</p>'
        answers = [harms[i] for i in ev.get("responds_to") or [] if i in harms]
        disputed = [(q["question"], p) for q in sec["what_is_disputed"] for p in q["positions"]]
        era = next(e[0] for e in ERAS if e[3] <= year(ev) <= e[4])
        words = " ".join([ev["title"], ev["location"]["name"], ev["location"]["country"], KINDS[ev["type"]["primary"]], *(GROUPS[c][0] for c in within(ev)), ev["date"]["display"], plain(sec["what_happened"]), plain(sec["who_was_affected"])] + [f'{r["party"]} {r.get("unit") or ""}' for r in ev.get("responsible", [])] + [h["title"] for h in answers])
        grid.append(f'<article class="now-card" data-id="{e_(ev["id"])}" data-group="{" ".join(within(ev))}" data-kind="{ev["type"]["primary"]}" data-place="{e_(ev["location"]["country"])}" data-era="{era}" data-answers="{"harm" if answers else ""}" data-review="{"published" if ev.get("status") == "published" else "review"}" data-words="{e_(words.lower())}">'
                    f'<a class="now-photo" href="{url(ev)}" tabindex="-1" aria-hidden="true">{pic}</a><p class="now-tags">{badge(ev)}{review(ev)}</p><h3><a href="{url(ev)}">{e_(ev["title"])}</a></h3><p class="now-place">{e_(ev["date"]["display"])} · {e_(ev["location"]["country"].replace(";", ","))}</p>'
                    f'<div class="now-last"><p>{e_(opening(sec["what_happened"]))}</p>'
                    + (f'<p class="act-to">{es("Answers", "Responde a")} ' + ", ".join(f'<a href="events/{e_(h["id"])}.html">{e_(h["title"])}</a>' for h in answers) + "</p>" if answers else "") + "</div>"
                    + (f'<details><summary>{es("What it left undone or in dispute", "Lo que quedó pendiente o en disputa")}</summary><ul>' + "".join(f'<li><p><b>{e_(q)}</b> {e_(plain(p["view"]))} {source(ev, p["source_id"])}</p></li>' for q, p in disputed) + "</ul></details>" if disputed else "") +
                    f'<div class="now-do"><a href="atlas.html#section=good&amp;event={e_(ev["id"])}">{es("See it on the globe", "Ver en el globo")}</a><button type="button" data-oa-save="record" data-save-key="{e_(ev["id"])}" aria-pressed="false">{es("Save to workspace", "Guardar")}</button></div>{by}</article>')
    pick = lambda name, label, spanish, everything, every_es, options: (f'<label><span data-es="{spanish}">{label}</span><select id="now-{name}" name="{name}"><option value="" data-es="{every_es}">{everything}</option>' + "".join(f'<option value="{e_(v)}"{f""" data-es="{e_(s)}" """ if s else ""}>{e_(t)}</option>' for v, t, s in options) + "</select></label>")
    tabs = f'<button type="button" data-status="" aria-pressed="true">{es("All", "Todos")} <b>{len(acts)}</b></button>' + "".join(f'<button type="button" data-status="{k}" aria-pressed="false" title="{e_(g[0])}">{es(g[2], g[3])} <b>{count[k]}</b></button>' for k, g in GROUPS.items())
    waiting = sum(ev.get("status") != "published" for ev in acts)
    checked = sorted(ev["last_checked"] for ev in acts if ev.get("last_checked"))
    span = f"on {day(checked[0])}" if checked[0] == checked[-1] else f"between {day(checked[0])} and {day(checked[-1])}"
    states = sum(ev["location"]["country"] == "United States" for ev in acts)
    v = f"?v={version}"
    return f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Acts of Humanity | Our Atrocities</title><meta name="description" content="What people did to stop harm, answer for it and protect each other, what those acts left undone, and a source for each.">
{seo}
<link rel="icon" href="assets/img/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="assets/img/favicon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="assets/img/apple-touch-icon.png"><link rel="stylesheet" href="assets/css/research.css{v}"><link rel="stylesheet" href="assets/css/now.css{v}"><link rel="stylesheet" href="assets/css/progress.css{v}"></head>
<body data-category="good"><!-- Written by scripts/build_progress.py. Edit that file, not this one. --><a class="skip" href="#main">Skip to content</a>{header}
<main class="now-page act-page" id="main">
<section class="act-hero" aria-labelledby="now-title"><img src="{e_(hero["src"])}" alt="{e_(hero["alt"])}" fetchpriority="high">
<div class="now-intro"><h1 id="now-title" data-es="Actos de humanidad">Acts of Humanity</h1><p class="now-lede" data-es="Lo que hizo la gente para detener el daño, responder por él y protegerse entre sí.">What people did to stop harm, answer for it and protect each other.</p>
<p class="now-note" data-es="Estos actos no borran el daño. Si los registros muestran lo que quedó pendiente, lo decimos.">These acts do not erase harm. Where our records show what an act left undone, we say so.</p></div>
<p class="act-caption">{e_(hero["caption"])} {credit(hero)}</p></section>
<section class="act-shelves" aria-labelledby="shelves-h"><header><h2 id="shelves-h" data-es="Ocho colecciones">Eight collections</h2><p data-es="Algunos actos están en más de una.">Some acts belong to more than one.</p></header><ul>{"".join(shelves)}</ul></section>
<section class="act-changed" aria-labelledby="changed-h"><h2 id="changed-h" data-es="Lo que cambió">What it changed</h2><div>{changed[0]}<div class="act-changes">{"".join(changed[1:])}</div></div></section>
<section class="act-when" aria-labelledby="when-h"><header><h2 id="when-h" data-es="Cuándo actuó la gente">When people acted</h2><p class="act-key"><span data-es="Cada punto es un acto, en la década en que empezó.">Each dot is one act, placed in the decade when it began.</span> <i></i>{es("Still under review", "Aún en revisión")}</p></header>
<ol class="act-lanes" style="--decades:{len(decades)}">{"".join(lanes)}</ol><div class="act-ruler" aria-hidden="true" style="--decades:{len(decades)}">{ruler}</div></section>
<section class="act-waits" aria-labelledby="waits-h"><header><h2 id="waits-h" data-es="Cuánto tardó la respuesta">How long the answer took</h2><p data-es="Contado desde el año en que terminó el daño.">Counted from the year the harm ended.</p></header>
<div class="act-axis" aria-hidden="true"><p><i></i>{es("The harm", "El daño")} <s></s>{es("The wait", "La espera")} <u></u>{es("The answer", "La respuesta")}</p><div>{axis}</div></div><ol>{"".join(rows)}</ol></section>
<section class="act-ends" aria-labelledby="ends-h"><header><h2 id="ends-h" data-es="Cómo terminan las atrocidades masivas">How mass atrocities end</h2><p>{es(cfg["endings"]["intro"], cfg["endings"]["intro_es"])}</p></header>
<ol class="act-endings">{"".join(ends)}</ol><ul class="act-lessons">{lessons}</ul></section>
<section class="act-people" aria-labelledby="people-h"><h2 id="people-h" data-es="Personas que lo hicieron posible">People who made it happen</h2><ul>{"".join(people)}</ul></section>
<section class="act-limits" aria-labelledby="limits-h"><h2 id="limits-h" data-es="Lo que quedó pendiente">What they left undone</h2><ul>{"".join(limits)}</ul></section>
<section class="now-records" id="records" aria-labelledby="records-h"><h2 id="records-h" data-es="Todos los actos">Every act</h2>
<form class="now-refine" role="search" aria-label="Refine the acts"><div class="now-tabs" data-key="group" role="group" aria-label="Group">{tabs}</div>
<span class="theia-input-wrap"><span class="theia-eye" aria-hidden="true"></span><input type="search" id="now-q" name="q" autocomplete="off" aria-label="Search these acts" placeholder="Law, person or place" data-es-placeholder="Ley, persona o lugar"></span>
<div class="now-picks">{pick("kind", "Kind", "Tipo", "Every kind", "Todos", [(k, t, "") for k, t in KINDS.items()])}
{pick("place", "Place", "Lugar", "Everywhere", "Todo el mundo", [(c, c, "") for c in sorted(places, key=lambda c: (c != "United States", c))])}
{pick("era", "Years", "Años", "All years", "Todos", [e[:3] for e in ERAS])}
{pick("answers", "Show", "Mostrar", "Every act", "Todos", [("harm", "Answers to a recorded harm", "Respuestas a un daño registrado")])}
{pick("review", "Review", "Revisión", "Any stage", "Cualquiera", [("published", "Published", "Publicado"), ("review", "Under review", "En revisión")])}
<label><span data-es="Orden">Sort</span><select id="now-sort" name="sort"><option value="" data-es="Más recientes primero">Newest first</option><option value="oldest" data-es="Más antiguos primero">Oldest first</option><option value="title" data-es="Nombre A–Z">Name A–Z</option></select></label></div></form>
<div class="now-found"><p id="now-count" role="status">{len(acts)} {es("records", "registros")}</p><button type="button" id="now-clear" hidden data-es="Quitar filtros">Clear filters</button><button type="button" id="now-copy" data-es="Copiar enlace">Copy link to this view</button></div>
{"".join(notes)}
<div class="now-grid">{"".join(grid)}</div>
<button type="button" class="btn now-all" id="now-all" hidden></button>
<div class="now-none" hidden><p data-es="Ningún acto coincide.">No act matches that.</p><a id="now-vault" href="index.html" data-es="Buscar en toda la Bóveda">Search the whole Evidence Vault</a></div></section>
<section class="now-how" aria-labelledby="how-h"><h2 id="how-h" data-es="Cómo se mantiene esta página">How this page is kept</h2>
<div><p>An act belongs here when records show that it stopped a harm, repaired one, protected people or added to what everyone can know and use. A government, a court, a group or one person may have done it.</p><p>{states} of the {len(acts)} acts are placed in the United States, because the archive began there. The rest come from {len(places - {"United States"})} other countries, and we are adding more.</p></div>
<div><p>We last checked these records {span}. {waiting} of the {len(acts)} are still under review, which means we have not finished checking every sentence.</p>
<p><a href="report.html">Report a mistake</a> <a href="corrections.html">See our corrections</a> <a href="methodology.html">How we check records</a></p>
<label class="now-language">Language / Idioma <select id="now-language"><option value="en">English</option><option value="es">Español</option></select></label></div></section>
</main><footer class="footer"><span>Our Atrocities · Independent, evidence-led public archive</span><nav aria-label="Footer"><a href="methodology.html">Methodology</a><a href="transparency.html">Transparency</a><a href="research.html">Research sources</a><a href="about.html#support">Support</a><a href="report.html">Report a mistake</a><a href="corrections.html">Corrections</a></nav></footer><script defer src="assets/js/research-tools.js{v}"></script><script defer src="assets/js/theia.js{v}"></script><script defer src="assets/js/now.js{v}"></script><script defer src="assets/js/shared-navigation.js{v}"></script></body></html>
"""

def write(header, seo, version):
    page = build(header, seo, version)
    (ROOT / "progress.html").write_text(page, encoding="utf-8")
    return page.count('class="now-card"')
