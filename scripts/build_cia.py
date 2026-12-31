"""Write cia.html, The CIA: what the agency is, who it answers to, how a covert action is approved, its documented record,
the claims that go further than the evidence, and what is still secret.

Every text and source is in data/cia.json. A row that names a record takes its title, evidence rating and link from that record, and
a source that names a record is read from it. The build stops when a statement cites a source that is not there, when a source is not
cited, or when a record's source was never opened. The page shares its look with the Now page (assets/css/now.css, assets/css/cia.css).
scripts/build_pages.py runs this.
"""
import datetime, re
from build_now import MONTHS, ROOT, e_, es, read

ABOUT = "What the CIA is, who it answers to, how covert action is approved, and what declassified records, courts and Congress have established."
RATED = ("established", "well-documented", "contested", "unproven", "disproven")

def build(header, seo, footer, version):
    d = read("cia.json")
    stop = lambda why: (_ for _ in ()).throw(SystemExit(f"data/cia.json: {why}"))
    records = {ev["id"]: ev for name in ("events.json", "good.json") for ev in read(name)}
    ratings = {r["key"]: r for r in read("evidence-ratings.json")["ratings"]}
    if set(ratings) != set(RATED): stop("the ratings have changed")
    record = lambda rid: records.get(rid) or stop(f"no record {rid}")

    sources = {}
    for s in d["sources"]:
        if s["id"] in sources: stop(f"source {s['id']} stands there twice")
        if "record" in s:
            of = next((x for x in record(s["record"])["sources"] if x["id"] == s["source"]), None) or stop(f"{s['record']} has no source {s['source']}")
            if not of["link_status"].startswith("opened"): stop(f"nobody has opened {s['record']} {s['source']}")
            s = {**of, "id": s["id"]}
        if s["tier"] not in (1, 2) or not s["url"].startswith("https://"): stop(f"source {s['id']} needs tier 1 or 2 and an https address")
        sources[s["id"]] = s
    order = []

    def cite(text):
        """The text, with each [source id] as a numbered link to the list at the end. Numbers follow the order of first use."""
        def number(sid):
            if sid not in sources: stop(f"no source {sid}")
            if sid not in order: order.append(sid)
            n = order.index(sid) + 1
            return f'<a class="cia-n" href="#s{n}" aria-label="Source {n}">{n}</a>'
        # The numbers stand after the full stop or comma, joined to the last word so that they never start a line.
        return re.sub(r"(\S+)((?:\s*\[[a-z0-9]+\])+)([.,;]?)", lambda m: f'<span class="cia-j">{m[1]}{m[3]}{"".join(map(number, re.findall(r"[a-z0-9]+", m[2])))}</span>', e_(text))

    def rating(key):
        if key not in ratings: stop(f"no rating {key}")
        r = ratings[key]
        return f'<span class="cia-rate is-{key}" title="{e_(r["means_en"])}">{es(r["en"], r["es"])}</span>'

    def to(rid):
        ev = record(rid)
        return f'<a href="events/{e_(rid)}.html">{e_(ev["title"])}</a>' + ("" if ev["status"] == "published" else f' <span class="now-review">{es("(under review)", "(en revisión)")}</span>')

    def row(r):
        ev = record(r["record"]) if "record" in r else None
        name = to(r["record"]) if ev else e_(r["name"])
        after = f'<p class="cia-after"><b>{es("What followed", "Qué pasó después")}</b> {cite(r["after"])}</p>' if r.get("after") else ""
        see = "".join(f'<p class="cia-see">{es("See also", "Véase también")} {to(x)}</p>' for x in r.get("see", ()))
        return (f'<li><p class="cia-year">{e_(r["year"])}</p><div><h4>{name}</h4>{rating(ev["evidence_strength"] if ev else r["rating"])}</div>'
                f'<div><p>{cite(r["t"])}</p>{after}{see}</div></li>')

    def claim(c):
        if "from_claim" in c:
            rid, words = c["from_claim"]
            key = next((x["label"] for x in record(rid)["claims"] if x["claim"].startswith(words)), None) or stop(f"{rid} has no claim \"{words}\"")
        else: key = record(c["record"])["evidence_strength"] if c.get("from_record") else c["label"]
        return f'<li><h3>{e_(c["claim"])}</h3>{rating(key)}<p>{cite(c["t"])}</p><p class="cia-see link-row">{to(c["record"])}</p></li>'

    facts = "".join(f'<li><p>{es(f["k"], f["es"])}</p><b>{e_(f["big"])}</b><p>{cite(f["t"])}</p></li>' for f in d["facts"])
    leaders = {l["id"] for l in read("leaders.json")["leaders"]}
    if any("leader" in p and p["leader"] not in leaders for p in d["people"]): stop("a leader has no page")
    named = lambda p: f'<a href="people/{e_(p["leader"])}.html">{e_(p["name"])}</a>' if p.get("leader") else e_(p["name"])
    people = "".join(f'<li><h3>{es(p["role"], p["es"])}</h3>{f"""<p class="cia-name{" link-row" if p.get("leader") else ""}">{named(p)}</p>""" if p["name"] else ""}<p>{cite(p["t"])}</p></li>' for p in d["people"])
    checks = "".join(f'<li><h3>{es(c["name"], c["es"])}</h3><p class="cia-who">{cite(c["who"])}</p><div><h4>{es("What it can do", "Qué puede hacer")}</h4><p>{cite(c["can"])}</p></div>'
                     f'<div class="is-stop"><h4>{es("Where it stops", "Dónde termina")}</h4><p>{cite(c["stops"])}</p></div></li>' for c in d["checks"])
    steps = "".join(f'<li><p>{cite(f["t"])}</p></li>' for f in d["finding"])
    never = "".join(f"<li>{cite(t)}</li>" for t in d["forbidden"])
    eras = "".join(f'<section class="cia-era"><h3>{es(e["name"], e["es"])}</h3>{f"<p>{cite(e["t"])}</p>" if e["t"] else ""}<ol>{"".join(map(row, e["rows"]))}</ol></section>' for e in d["eras"])
    claims = "".join(map(claim, d["claims"]))
    credit = "".join(f'<li><h3>{to(c["record"])}</h3><p>{cite(c["t"])}</p></li>' for c in d["credit"])
    gaps = "".join(f"<li>{cite(t)}</li>" for t in d["gaps"])
    if set(sources) - set(order): stop(f"not cited anywhere: {', '.join(sorted(set(sources) - set(order)))}")
    listed = "".join(f'<li id="s{n}"><a href="{e_(s["url"])}" target="_blank" rel="noopener">{e_(s["title"])}</a><span>{e_(s["publisher"])}. {"Primary record" if s["tier"] == 1 else "Independent reporting or research"}. Checked {e_(s["checked"])}.</span></li>'
                     for n, s in enumerate((sources[i] for i in order), 1))
    day = datetime.date.fromisoformat(d["as_of"])
    asof, asof_es = f"{MONTHS[day.month - 1]} {day.day}, {day.year}", f"{day.day}/{day.month}/{day.year}"
    v = f"?v={version}"
    return f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>The CIA | Our Atrocities</title><meta name="description" content="{e_(ABOUT)}">
{seo}
<link rel="icon" href="assets/img/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="assets/img/favicon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="assets/img/apple-touch-icon.png"><link rel="stylesheet" href="assets/css/research.css{v}"><link rel="stylesheet" href="assets/css/now.css{v}"><link rel="stylesheet" href="assets/css/cia.css{v}"></head>
<body><!-- Written by scripts/build_cia.py from data/cia.json. Edit those files, not this one. --><a class="skip" href="#main">Skip to content</a>{header}
<main class="now-page cia-page" id="main">
<section class="cia-hero" aria-labelledby="cia-title"><p class="cia-up link-row"><a href="power.html" data-es="Poder y rendición de cuentas">Power and Accountability</a></p><h1 id="cia-title" data-es="La CIA">The CIA</h1>
<p class="now-lede" data-es="Qué es, ante quién responde y qué han demostrado sus propios archivos, los tribunales y el Congreso.">What it is, who it answers to, and what its own files, the courts and Congress have established.</p>
<ul class="cia-facts">{facts}</ul></section>
<section aria-labelledby="chain-h"><header><h2 id="chain-h" data-es="Quién manda">Who is in charge</h2><p>{es(f"As of {asof}", f"A fecha de {asof_es}")}</p></header><ol class="cia-chain">{people}</ol></section>
<section class="is-dark" aria-labelledby="checks-h"><header><h2 id="checks-h" data-es="Quién la controla">Who can check it</h2><p data-es="Cada control tiene un límite.">Each check has a limit.</p></header><ul class="cia-checks">{checks}</ul></section>
<section class="cia-rules" aria-labelledby="covert-h"><div><h2 id="covert-h" data-es="Cómo se aprueba una operación encubierta">How a covert action is approved</h2><p class="cia-lead" data-es="Una operación encubierta busca influir en otro país sin que se vea la mano de Estados Unidos.">A covert action tries to influence events abroad while hiding the part of the United States.</p><ol class="cia-steps">{steps}</ol></div>
<div><h2 data-es="Lo que tiene prohibido">What it may not do</h2><ul class="cia-never">{never}</ul><p class="now-note">{e_(d["forbidden_note"])}</p></div></section>
<section class="is-dark" id="record" aria-labelledby="record-h"><header><h2 id="record-h" data-es="Lo que muestran los registros">What the records show</h2><p data-es="La calificación indica la solidez de las pruebas.">The rating says how strong the evidence is.</p></header>{eras}</section>
<section aria-labelledby="people-h"><h2 id="people-h" data-es="Personas en estos registros">People in these records</h2><ul class="cia-three"><li><h3><a href="people/frank-olson.html">Frank Olson</a></h3><p>An Army scientist who was given LSD without his knowledge at a CIA gathering in 1953. He fell to his death nine days later.</p></li><li><h3><a href="people/khaled-el-masri.html">Khaled El-Masri</a></h3><p>A traveler who was handed to the CIA and held for four months in a secret prison in Afghanistan.</p></li></ul></section>
<section class="is-dark" id="claims" aria-labelledby="claims-h"><header><h2 id="claims-h" data-es="Lo que se afirma y no está probado">Claims that go further than the evidence</h2></header><ul class="cia-claims">{claims}</ul></section>
<section aria-labelledby="credit-h"><h2 id="credit-h" data-es="Trabajo que ayudó">Work that helped</h2><ul class="cia-three">{credit}</ul></section>
<section class="is-dark cia-gaps" aria-labelledby="gaps-h"><h2 id="gaps-h" data-es="Lo que sigue siendo secreto">What is still secret</h2><ul>{gaps}</ul></section>
<section class="cia-sources" id="sources" aria-labelledby="sources-h"><h2 id="sources-h" data-es="Fuentes">Sources</h2><ol>{listed}</ol>
<p class="link-row"><a href="government.html" data-es="Quién dirige el gobierno de EE. UU.">Who runs the U.S. government</a> <a href="report.html" data-es="Informar de un error">Report a mistake</a> <a href="corrections.html" data-es="Ver nuestras correcciones">See our corrections</a> <a href="methodology.html" data-es="Cómo revisamos los registros">How we check records</a></p></section>
</main>{footer}<script defer src="assets/js/research-tools.js{v}"></script><script defer src="assets/js/agency.js{v}"></script><script defer src="assets/js/theia.js{v}"></script><script defer src="assets/js/shared-navigation.js{v}"></script></body></html>
""", len(order)

def write(header, seo, footer, version):
    page, n = build(header, seo, footer, version)
    (ROOT / "cia.html").write_text(page, encoding="utf-8")
    return n
