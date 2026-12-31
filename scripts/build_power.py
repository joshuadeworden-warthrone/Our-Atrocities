"""Write power.html, Power and Accountability: what happened to those responsible, how far up it reached, each presidency line by line,
what leaders said beside what the records show, and every person who held power.

The people come from data/leaders.json and data/people-tags.json, the outcomes and statements from the accountability sections in
data/events.json. What leads the page is picked by hand in data/power-front.json, and every pick is checked against its record.
The page shares its look with the Now page (assets/css/now.css); its own styles and filters are assets/css/power.css and assets/js/power.js.
scripts/build_pages.py runs this.
"""
import re
from build_now import ROOT, e_, es, read

ROLES = {  # key: the kinds in data/leaders.json, name, Spanish, the old address (#presidents and so on) that opens it
    "president": (("president",), "Presidents", "Presidentes", "presidents"),
    "official": (("cabinet", "figure"), "Officials", "Funcionarios", "officials"),
    "justice": (("justice",), "Justices", "Jueces", "justices"),
    "world": (("world",), "World leaders", "Líderes mundiales", "world"),
    "voice": ((), "Those who spoke up", "Quienes alzaron la voz", "voices"),
}
ERAS = [(1789, 1828, "Founding, 1789–1828"), (1829, 1860, "Expansion and slavery, 1829–1860"), (1861, 1876, "Civil War and Reconstruction, 1861–1876"), (1877, 1920, "Gilded Age and Progressive Era, 1877–1920"),
        (1921, 1952, "Depression and World War II, 1921–1952"), (1953, 1990, "Cold War, 1953–1990"), (1991, 9999, "Since 1991")]
PARTIES = ["Democratic", "Republican", "Democratic-Republican", "Whig", "Federalist", "Other"]
LISTS = {"good": ("g", "The good", "Lo bueno"), "bad": ("b", "The bad", "Lo malo"), "faults": ("f", "Criticism and faults", "Críticas y faltas"), "disputed": ("d", "Disputed", "En disputa")}
EVIDENCE = {"established": "Established", "well-documented": "Well documented", "contested": "Contested", "none": "No map record linked"}
ENDINGS = [  # key, name, Spanish, color, the outcome labels in assets/js/accountability.js it holds
    ("convicted", "Convicted", "Condenados", "held", ("convicted",)),
    ("paid", "Paid, or admitted wrong", "Pagaron o admitieron la falta", "held", ("paid", "fined", "ordered", "admitted")),
    ("disciplined", "Disciplined or sanctioned, not tried", "Sancionados, sin juicio", "part", ("disciplined", "honor-removed", "moved", "sanctioned")),
    ("mixed", "Different results within a group", "Resultados distintos en un grupo", "part", ("mixed",)),
    ("open", "Wanted, fled or no verdict", "Buscados, fugados o sin veredicto", "open", ("wanted", "absentia", "no-verdict", "toolate", "uncharged")),
    ("cleared", "Acquitted, or the case ended", "Absueltos o caso cerrado", "open", ("acquitted", "dropped", "dismissed", "overturned")),
    ("excused", "Pardoned, released or given immunity", "Indultados, liberados o con inmunidad", "free", ("pardoned", "immunity", "released")),
    ("never", "Never charged, or refused to pay", "Nunca acusados o se negaron a pagar", "free", ("none", "unpunished", "refused")),
    ("rewarded", "Promoted, honored or compensated", "Ascendidos, honrados o compensados", "free", ("promoted", "honored", "compensated")),
]
plain = lambda s: re.sub(r"\s*\[s\d+\]", "", s or "").strip()
years = lambda s: [int(y) for y in re.findall(r"\b(1[6-9]\d\d|20\d\d)\b", s or "")]

def party(l):
    p = l.get("party") or ""
    for find, name in ((r"Democratic-Republican", "Democratic-Republican"), (r"Whig", "Whig"), (r"Federalist", "Federalist"), (r"^Democratic|/ Democratic", "Democratic"), (r"Republican", "Republican")):
        if re.search(find, p): return name
    return "Other"

def active(l):
    """First and last year in public life, from the term or office; from age 20 when neither gives a year."""
    said = l.get("term") if l["kind"] == "president" else l.get("office")
    found = years(said) or [y + (0 if i else 20) for i, y in enumerate(years(l["life"]))]
    return found[0], max(found) if len(found) > 1 and not re.search(r"[–-]\s*$|present", said or "") else 9999 if len(found) == 1 and l["life"].endswith("–") or re.search(r"[–-]\s*$", said or "") else max(found)

def build(header, seo, version):
    leaders, tags, cfg, portraits = read("leaders.json")["leaders"], read("people-tags.json"), read("power-front.json"), read("portraits.json")
    events = {ev["id"]: ev for name in ("events.json", "good.json") for ev in read(name)}
    by_id = {l["id"]: l for l in leaders}
    labels = dict(re.findall(r"'?([\w-]+)'?: \['([^']+)', '\w+'\]", (ROOT / "assets/js/accountability.js").read_text(encoding="utf-8")))
    ending = {o: end for end in ENDINGS for o in end[4]}
    if set(labels) != set(ending): raise SystemExit(f"scripts/build_power.py: put {set(labels) ^ set(ending)} in ENDINGS")
    role = lambda l: "voice" if l.get("spoke_up") else next(k for k, r in ROLES.items() if l["kind"] in r[0])
    url = lambda l: f"people/{e_(l['id'])}.html"
    held = [l for l in leaders if role(l) != "voice"]
    presidents = sorted((l for l in held if l["kind"] == "president"), key=lambda l: l["number"][0])
    order = {k: i for i, k in enumerate(ROLES)}
    everyone = sorted(leaders, key=lambda l: (order[role(l)], l["number"][0] if l["kind"] == "president" else 0, l["name"].split()[-1]))

    def face(l, size="head", lazy=True, alt=""):
        """A portrait cut by scripts/make_portrait_thumbs.py, or the person's initials where no portrait is cleared."""
        if l["id"] not in portraits: return f'<span class="pow-initials" aria-hidden="true">{"".join(w[0] for w in re.sub(r"[A-Z][.] ", "", l["name"]).split()[:2])}</span>'
        if not (ROOT / f"assets/portraits/{size}/{l['id']}.webp").exists(): raise SystemExit(f"No small portrait of {l['id']}: run scripts/make_portrait_thumbs.py")
        return f'<img src="assets/portraits/{size}/{e_(l["id"])}.webp" alt="{e_(alt)}"{" loading=lazy" if lazy else ""}>'

    # The wall of portraits, in the order they came to public life
    wall = [l for l in sorted(held, key=lambda l: (active(l)[0], l["name"])) if l["id"] in portraits]
    gap = -len(wall) % 10
    wall = "".join(f'<li{f" style=grid-column-start:{gap + 1}" if gap and not i else ""}><a href="{url(l)}" aria-label="{e_(l["name"])}">{face(l, lazy=False)}<span aria-hidden="true">{e_(l["name"])}</span></a></li>' for i, l in enumerate(wall))

    # What happened to those responsible
    records = [ev for ev in events.values() if (ev.get("accountability") or {}).get("fates")]
    fates = [(ev, f) for ev in records for f in ev["accountability"]["fates"]]
    unconvicted = sum(not any(f["outcome"] in ("convicted", "absentia", "mixed") for f in ev["accountability"]["fates"]) for ev in records)
    ends = []
    for key, name, spanish, color, outcomes in ENDINGS:
        mine = [(ev, f) for ev, f in fates if f["outcome"] in outcomes]
        rows = "".join(f'<li><p class="pow-who"><b>{e_(f["name"])}</b>{f"<span>{e_(f["role"])}</span>" if f.get("role") else ""}</p><div><p>{f"""<strong>{e_(labels[f["outcome"]])}.</strong> """ if len(outcomes) > 1 else ""}{e_(plain(f["text"]))}</p><p class="now-from"><a href="events/{e_(ev["id"])}.html#what-happened-to-those-responsible">{e_(ev["title"])}</a></p></div></li>' for ev, f in mine)
        ends.append(f'<li id="end-{key}"><details class="is-{color}"><summary><b>{len(mine)}</b><span class="pow-end">{es(name, spanish)}</span><span class="pow-marks" aria-hidden="true">{"<i></i>" * len(mine)}</span></summary><ul>{rows}</ul></details></li>')

    # How far up it reached
    ladders = []
    for n in cfg["ladders"]:
        ev = events[n["event"]]; named = {f["name"]: f for f in ev["accountability"]["fates"]}
        if set(n["order"]) - set(named): raise SystemExit(f"data/power-front.json: {set(n['order']) - set(named)} not in the outcomes of {ev['id']}")
        steps = "".join(f'<li class="is-{ending[f["outcome"]][3]}"><p class="pow-got">{e_(labels[f["outcome"]])}</p><h4>{e_(f["name"])}</h4><p>{e_(f["role"])}</p></li>' for f in (named[x] for x in n["order"]))
        ladders.append(f'<li><h3><a href="events/{e_(ev["id"])}.html#what-happened-to-those-responsible">{e_(ev["title"])}</a></h3><p class="now-place">{e_(ev["date"]["display"])}</p><ol>{steps}</ol></li>')

    # Each presidency, line by line: the good above the portrait, the bad and the faults below it
    tall, deep = max(len(l["good"]) for l in presidents), max(len(l["bad"]) + len(l.get("faults", [])) for l in presidents)
    def marks(l, key):
        pre = LISTS[key][0]
        return "".join(f'<a class="pow-mark is-{key}" href="{url(l)}#line-{pre}{i}" aria-label="{e_(LISTS[key][1])}: {e_(it["text"])}" data-line="{e_(it["text"])}"></a>' for i, it in enumerate(l.get(key, [])))
    terms = "".join(f'<li data-name="{e_(l["name"])}" data-term="{e_(l["term"])}"><div class="pow-up">{marks(l, "good")}</div><a class="pow-face" href="{url(l)}" aria-label="{e_(l["name"])}, {e_(l["term"])}">{face(l)}</a><div class="pow-down">{marks(l, "bad")}{marks(l, "faults")}</div>'
                    f'<span class="pow-year" aria-hidden="true">{years(l["term"])[0]}</span></li>' for i, l in enumerate(presidents))
    total = {k: sum(len(l.get(k, [])) for l in presidents) for k in LISTS}

    # What they said, and what the records show
    said = []
    for n in cfg["said"]:
        ev, l = events[n["event"]], by_id[n["leader"]]
        s = next((s for s in ev["accountability"]["said"] if s["said"].startswith(n["said"])), None)
        if not s or l["name"].split()[-1] not in s["who"]: raise SystemExit(f"data/power-front.json: {n['leader']} did not say \"{n['said']}\" on the record {n['event']}")
        said.append(f'<li><a class="pow-face" href="{url(l)}" tabindex="-1" aria-hidden="true">{face(l)}</a><div><h3><a href="{url(l)}">{e_(l["name"])}</a></h3><p class="now-place">{e_(s["when"])}</p><p class="pow-quote">{e_(plain(s["said"]))}</p>'
                    f'<p class="pow-truth"><b>{es("The records show", "Los registros muestran")}</b> {e_(plain(s["record"]))}</p><p class="now-from"><a href="events/{e_(ev["id"])}.html#what-they-said-and-what-the-records-show">{e_(ev["title"])}</a></p></div></li>')

    # Everyone who held power
    tag_name = {t["id"]: t["label"] for g in tags["groups"] for t in g["tags"]}
    milestones = [t["id"] for g in tags["groups"] if g["id"] == "milestones" for t in g["tags"]]
    grid = []
    for l in everyone:
        k, m, mine = role(l), portraits.get(l["id"]), tags["assign"].get(l["id"], {})
        first, last = active(l)
        linked = {r for key in LISTS for it in l.get(key, []) for r in it.get("records") or []} | set(l.get("records") or [])
        proof = {events[r]["evidence_strength"] for it in l.get("bad", []) for r in it.get("records") or [] if r in events and events[r].get("evidence_strength") in EVIDENCE} or {"none"}
        has = [name for name, there in (("portrait", m), ("quote", l.get("quotes")), ("disputed", l.get("disputed"))) if there]
        facts = {"id": l["id"], "role": k, "country": l["country"] if k == "world" else "United States", "era": " ".join(str(a) for a, b, _ in ERAS if first <= b and last >= a), "party": party(l) if k == "president" else "",
                 "tag": " ".join(mine), "ev": " ".join(sorted(proof)), "has": " ".join(has), "start": first, "good": len(l.get("good", [])), "bad": len(l.get("bad", [])), "records": len(linked),
                 "words": " ".join([l["name"], l["summary"], l.get("office") or "", l.get("party") or "", l.get("term") or "", l.get("country") or ""] + [it["text"] for key in LISTS for it in l.get(key, [])] + [tag_name[t] for t in mine] + [events[r]["title"] for r in linked if r in events]).lower()}
        pic = face(l, "card", alt=m["alt"] if m else "")
        lines = "".join(f'<div class="is-{key}"><h4>{es(LISTS[key][1], LISTS[key][2])}</h4><ul>' + "".join(f'<li><a href="{url(l)}#line-{LISTS[key][0]}{i}">{e_(it["text"])}</a></li>' for i, it in enumerate(l[key])) + "</ul></div>" for key in LISTS if l.get(key))
        counts = "".join(f'<li class="is-{key}"><b>{len(l[key])}</b> {es(*word)}</li>' for key, word in (("good", ("good", "buenas")), ("bad", ("bad", "malas")), ("faults", ("criticism" if len(l.get("faults") or []) == 1 else "criticisms", "críticas")), ("disputed", ("disputed", "en disputa"))) if l.get(key))
        what = f'{l["term"]} · {l["party"].replace("None (", "No party (")}' if k == "president" else f'{l["office"]}{", " + l["country"] if k == "world" and l["country"] not in l["office"] else ""}'
        grid.append(f'<article class="now-card pow-card" {" ".join(f"""data-{a}="{e_(v)}" """.strip() for a, v in facts.items())}{" hidden" if k == "voice" else ""}><a class="now-photo" href="{url(l)}" tabindex="-1" aria-hidden="true">{pic}</a>'
                    f'<div class="pow-head"><h3><a href="{url(l)}">{e_(l["name"])}</a></h3><p class="now-place">{e_(what)}</p>'
                    + (f'<p class="pow-tags">{" ".join(f"""<button type="button" data-tag="{t}">{e_(tag_name[t])}</button>""" for t in milestones if t in mine)}</p>' if set(milestones) & set(mine) else "") + "</div>"
                    + ("" if l.get("status") == "published" else f'<p class="now-review">{es("Under review", "En revisión")}</p>') +
                    f'<p class="pow-summary">{e_(l["summary"])}</p><ul class="pow-counts">{counts}</ul><details class="pow-lines"><summary>{es("Read every line", "Leer cada línea")}</summary>{lines}</details>'
                    f'<div class="now-do"><a href="{url(l)}">{es("Full page with sources", "Página completa con fuentes")}</a><button type="button" data-compare aria-pressed="false">{es("Compare", "Comparar")}</button></div></article>')

    count = {k: sum(role(l) == k for l in leaders) for k in ROLES}
    tabs = f'<button type="button" data-role="" aria-pressed="true">{es("Everyone in power", "Todos")} <b>{len(held)}</b></button>' + "".join(f'<button type="button" id="{r[3]}" data-role="{k}" aria-pressed="false">{es(r[1], r[2])} <b>{count[k]}</b></button>' for k, r in ROLES.items())
    credits = "".join(f'<li>{e_(l["name"])}: <a href="{e_(p["link"])}" target="_blank" rel="noopener">{e_(p["credit"])}</a>, ' + (f'<a href="{e_(p["license_url"])}" target="_blank" rel="noopener">{e_(p["license"])}</a>' if p.get("license_url") else e_(p["license"])) + "</li>" for l in sorted(leaders, key=lambda l: l["name"].split()[-1]) for p in [portraits.get(l["id"])] if p)
    option = lambda v, t: f'<option value="{e_(v)}">{e_(t)}</option>'
    pick = lambda name, label, spanish, everything, every_es, inside: f'<label><span data-es="{spanish}">{label}</span><select id="pow-{name}" name="{name}"><option value="" data-es="{every_es}">{everything}</option>{inside}</select></label>'
    used = {t for mine in tags["assign"].values() for t in mine}
    countries = sorted({l["country"] for l in leaders if l["kind"] == "world"})
    there = {party(l) for l in presidents}
    v = f"?v={version}"
    # The pages that go with this one. Each is offered once it exists.
    beside = "".join(f'<a class="btn secondary" href="{page}">{es(name, spanish)}</a> ' for page, name, spanish in (("government.html", "Who runs the U.S. government now", "Quién dirige hoy el gobierno de EE. UU."), ("cia.html", "Inside the CIA", "La CIA por dentro"), ("dhs.html", "Homeland Security and ICE", "Seguridad Nacional e ICE")) if (ROOT / page).exists())
    return f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Power and Accountability | Our Atrocities</title><meta name="description" content="Who held power, what they did with it, and what happened to those responsible for documented harm. Every line links to its source.">
{seo}
<link rel="icon" href="assets/img/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="assets/img/favicon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="assets/img/apple-touch-icon.png"><link rel="stylesheet" href="assets/css/research.css{v}"><link rel="stylesheet" href="assets/css/now.css{v}"><link rel="stylesheet" href="assets/css/power.css{v}"></head>
<body><!-- Written by scripts/build_power.py. Edit that file, not this one. --><a class="skip" href="#main">Skip to content</a>{header}
<main class="now-page pow-page" id="main">
<section class="pow-hero" aria-labelledby="pow-title"><ul class="pow-wall" aria-label="People on this page">{wall}</ul>
<div class="now-intro"><h1 id="pow-title" data-es="Poder y rendición de cuentas">Power and Accountability</h1><p class="now-lede" data-es="Quién tuvo el poder, qué hizo con él y si alguien respondió por ello.">Who held power, what they did with it, and whether anyone answered for it.</p>
<p class="now-note">{es("The people who lived with those decisions come first, on", "Las personas que vivieron con esas decisiones van primero, en")} <a href="people/index.html">Human Cost</a>.</p><p class="link-row pow-beside" style="margin-top:18px">{beside}</p></div></section>
<section class="pow-ends" aria-labelledby="ends-h"><header><h2 id="ends-h" data-es="Qué pasó con los responsables">What happened to those responsible</h2><p>{es(f"In {unconvicted} of these {len(records)} records, no one listed was convicted.", f"En {unconvicted} de estos {len(records)} registros no hubo condenas entre las personas citadas.")}</p></header>
<ol>{"".join(ends)}</ol>
<p class="now-note">{es(f"Each mark is one person, group, company or government named in the {len(records)} records where we have traced the outcome so far. Open a row to see who they are.", f"Cada marca es una persona, un grupo, una empresa o un gobierno citado en los {len(records)} registros cuyo resultado hemos seguido hasta ahora. Abra una fila para ver quiénes son.")}</p>
<p class="now-note">{es("Agencies in depth:", "Agencias a fondo:")} <a href="cia.html">{es("the CIA, who it answers to and its record", "la CIA, ante quién responde y su historial")}</a>; <a href="dhs.html">{es("Homeland Security and ICE, in numbers and records", "Seguridad Nacional e ICE, en cifras y registros")}</a>.</p></section>
<section class="pow-ladders" aria-labelledby="ladders-h"><header><h2 id="ladders-h" data-es="Hasta dónde llegó">How far up it reached</h2><p data-es="Los de mayor rango, arriba.">The highest rank is at the top.</p></header><ul>{"".join(ladders)}</ul></section>
<section class="pow-terms" aria-labelledby="terms-h"><header><h2 id="terms-h" data-es="Cada presidencia, línea por línea">Every presidency, line by line</h2><p data-es="No es una puntuación: muestra lo que hemos documentado hasta ahora.">This is not a score. It shows what we have documented so far.</p></header>
<ul class="pow-key"><li class="is-good"><b>{total["good"]}</b> {es("good", "buenas")}</li><li class="is-bad"><b>{total["bad"]}</b> {es("bad", "malas")}</li><li class="is-faults"><b>{total["faults"]}</b> {es("criticism and faults", "críticas y faltas")}</li></ul>
<div class="pow-scroll" tabindex="0" role="region" aria-label="Chart of every presidency"><ol style="--tall:{tall};--deep:{deep}">{terms}</ol></div>
<p class="pow-read" id="pow-read" data-hint="Point at a mark to read it. Select it to see the source." data-es-hint="Señale una marca para leerla. Selecciónela para ver la fuente." data-touch="Slide the chart sideways. Tap a mark to read it with its source." data-es-touch="Deslice el gráfico. Toque una marca para leerla con su fuente."></p></section>
<section class="pow-said" aria-labelledby="said-h"><h2 id="said-h" data-es="Lo que dijeron y lo que muestran los registros">What they said, and what the records show</h2><ul>{"".join(said)}</ul></section>
<section class="now-records" id="records" aria-labelledby="records-h"><h2 id="records-h" data-es="Quienes tuvieron el poder">Everyone who held power</h2>
<form class="now-refine" role="search" aria-label="Refine the people"><div class="now-tabs" role="group" aria-label="Role">{tabs}</div>
<span class="theia-input-wrap"><span class="theia-eye" aria-hidden="true"></span><input type="search" id="pow-q" name="q" autocomplete="off" aria-label="Search these people" placeholder="Search a name, act or event" data-es-placeholder="Busque un nombre, un acto o un hecho"></span>
<div class="now-picks">{pick("tag", "On the record", "En el registro", "Anything", "Todo", "".join(f'<optgroup label="{e_(g["label"])}">' + "".join(option(t["id"], t["label"]) for t in g["tags"] if t["id"] in used) + "</optgroup>" for g in tags["groups"]))}
{pick("era", "Era", "Época", "All years", "Todas", "".join(option(a, t) for a, _, t in ERAS))}
{pick("party", "Party", "Partido", "Any party", "Todos", "".join(option(p, p) for p in PARTIES if p in there))}
{pick("country", "Country", "País", "Everywhere", "Todos", option("United States", "United States") + "".join(option(c, c) for c in countries))}
{pick("ev", "Evidence behind the bad", "Evidencia", "Any strength", "Cualquiera", "".join(option(k, t) for k, t in EVIDENCE.items()))}
{pick("has", "Page has", "La página tiene", "Anything", "Todo", option("portrait", "A portrait") + option("quote", "Their own words") + option("disputed", "Disputed lines"))}
<label><span data-es="Orden">Sort</span><select id="pow-sort" name="sort"><option value="" data-es="Por cargo">By role</option><option value="name" data-es="Nombre A–Z">Name A–Z</option><option value="early" data-es="Más antiguos primero">Earliest first</option><option value="late" data-es="Más recientes primero">Most recent first</option><option value="bad" data-es="Más líneas malas">Most bad lines</option><option value="good" data-es="Más líneas buenas">Most good lines</option><option value="records" data-es="Más registros">Most map records</option></select></label></div></form>
<div class="now-found"><p id="pow-count" role="status">{len(held)} {es("people", "personas")}</p><button type="button" id="pow-voices" hidden></button><button type="button" id="pow-clear" hidden data-es="Quitar filtros">Clear filters</button><button type="button" id="pow-copy" data-es="Copiar enlace">Copy link to this view</button></div>
<section class="pow-compare" id="pow-compare" aria-label="Side by side" tabindex="-1" hidden></section>
<div class="now-grid">{"".join(grid)}</div>
<button type="button" class="btn now-all" id="pow-all" hidden></button>
<div class="now-none" hidden><p data-es="Nadie coincide.">No one matches that.</p><a href="people/index.html" data-es="Buscar en Human Cost">Look on Human Cost</a></div>
<div class="pow-bar" id="pow-bar" hidden><p role="status"></p><button type="button" class="btn primary" id="pow-open" data-es="Ver lado a lado">See side by side</button><button type="button" id="pow-drop" data-es="Quitar">Clear</button></div></section>
<section class="now-how" aria-labelledby="how-h"><h2 id="how-h" data-es="Cómo leer esta página">How to read this page</h2>
<div><p>Good and bad sort documented actions by their effect on people’s lives and rights. They are not a party verdict, and the same rule applies to everyone. <a href="methodology.html#bad-or-faults">The bad</a> is kept for serious harm or abuse of power. Anything milder goes under criticism and faults.</p><p>Grover Cleveland and Donald Trump each served two separate terms, so {len(presidents)} people held {sum(len(l["number"]) for l in presidents)} presidencies.</p></div>
<div><p>Someone who was acquitted is shown as acquitted. An arrest warrant or a sanction is not a conviction. We write “never charged” only when a source says so.</p>
<p class="link-row"><a href="report.html">Report a mistake</a> <a href="corrections.html">See our corrections</a> <a href="methodology.html">How we check records</a></p>
<details class="pow-credits"><summary>{es("Portrait credits", "Créditos de los retratos")}</summary><p>The portraits are cropped here. Each person’s page shows the full one.</p><ul>{credits}</ul></details></div></section>
</main><footer class="footer"><span>Our Atrocities · Independent, evidence-led public archive</span><nav aria-label="Footer"><a href="methodology.html">Methodology</a><a href="transparency.html">Transparency</a><a href="research.html">Research sources</a><a href="support.html">Support</a><a href="report.html">Report a mistake</a><a href="corrections.html">Corrections</a></nav></footer><script defer src="assets/js/research-tools.js{v}"></script><script defer src="assets/js/theia.js{v}"></script><script defer src="assets/js/power.js{v}"></script><script defer src="assets/js/shared-navigation.js{v}"></script></body></html>
"""

def write(header, seo, version):
    page = build(header, seo, version)
    (ROOT / "power.html").write_text(page, encoding="utf-8")
    return page.count('class="now-card')
