"""Write dhs.html, Homeland Security and ICE: who gives the orders, the figures on detention, deaths, deportations and money, what
officers may do, who can check them, the documented record, the claims that go further than the evidence, and what is not published.

Every text, figure and source is in data/dhs.json. scripts/agency_page.py holds the parts it shares with cia.html and the checks on
its sources. The charts are drawn here as plain HTML: each has a table with the same numbers, and every point opens on hover or focus.
The page shares its look with the Now page and the CIA page (assets/css/now.css, cia.css) and adds assets/css/dhs.css.
scripts/build_pages.py runs this.
"""
import datetime, json
from agency_page import Page
from build_now import MONTHS, ROOT, e_, es

ABOUT = "Who runs Homeland Security, ICE and Border Patrol, how many people they hold, how many have died, what officers may do, and who can check them."

def when(iso, short=False):
    y, m, d = map(int, iso.split("-")); name = MONTHS[m - 1]
    return f"{name[:3] if short and len(name) > 4 else name} {d}, {y}"

def build(header, seo, footer, version):
    p = Page("dhs.json"); d = p.d
    facts = p.facts(); sizes = json.loads((ROOT / "data" / "photos.json").read_text(encoding="utf-8"))

    def photo(key, eager=False):
        m = d["photos"][key]
        return (f'<figure class="dhs-photo"><img src="{e_(m["src"])}" srcset="{e_(m["src"].replace(".webp", "-small.webp"))} 640w, {e_(m["src"])} 1200w" sizes="(max-width:650px) 100vw, 1200px" alt="{e_(m["alt"])}" width="{sizes[m["src"]]["w"]}" height="{sizes[m["src"]]["h"]}"{" fetchpriority=high" if eager else " loading=lazy"}>'
                f'<figcaption>{e_(m["caption"])} <a href="{e_(m["link"])}" target="_blank" rel="noopener">{e_(m["credit"])}</a></figcaption></figure>')

    # Who answers to whom
    def post(x, kind=""):
        note = f' <span>({es("acting", "en funciones")})</span>' if x.get("note") == "acting" else ""
        name = f'<p class="cia-name{" link-row" if x.get("leader") else ""}">{p.person(x)}{note}</p>' if x.get("name") else ""
        return f'<div class="dhs-post {kind}"><h3>{es(e_(x["role"]), x["es"])}</h3>{name}<p>{p.cite(x["t"])}</p></div>'
    m = d["map"]
    chain = (f'<div class="dhs-map"><div class="dhs-top">{post(m["top"], "is-top")}{post(m["side"], "is-side")}</div>{post(m["secretary"], "is-secretary")}'
             f'<ul class="dhs-arms">{"".join(f"""<li>{post(a)}{post(a["under"], "is-under") if a.get("under") else ""}</li>""" for a in m["arms"])}</ul>'
             f'<p class="dhs-others"><b>{es(m["others"]["k"], m["others"]["es"])}</b> {p.cite(m["others"]["t"])}</p></div>')

    def table(head, rows):
        return (f'<details class="dhs-table"><summary>{es("See the numbers", "Ver las cifras")}</summary><table><thead><tr>{"".join(f"<th scope=col>{es(a, b)}</th>" for a, b in head)}</tr></thead>'
                f'<tbody>{"".join(f"""<tr><th scope="row">{r[0]}</th>{"".join(f"<td>{c}</td>" for c in r[1:])}</tr>""" for r in rows)}</tbody></table></details>')
    tip = lambda big, small: f'<span class="dhs-tip" role="tooltip"><b>{big}</b>{small}</span>'

    # People held: a line that ends on the last day ICE published a count
    det = d["detention"]; pts = det["points"]; top = 80000
    day = lambda iso: datetime.date.fromisoformat(iso).toordinal()
    start, end = day(pts[0][0]), day(det["end"])
    if [x[0] for x in pts] != sorted(x[0] for x in pts) or day(pts[-1][0]) > end or max(x[1] for x in pts) > top: p.stop("the counts of people held are out of order or off the chart")
    X = lambda iso: (day(iso) - start) / (end - start) * 100
    Y = lambda n: 100 - n / top * 100
    path = " ".join(f"{X(a):.2f},{Y(n):.2f}" for a, n, _ in pts); last = pts[-1]
    dots = "".join(f'<li style="left:{X(a):.2f}%;top:{Y(n):.2f}%"><button type="button" class="{"is-left" if X(a) > 70 else ""}" aria-label="{when(a)}: {n:,}">{tip(f"{n:,}", when(a))}</button></li>' for a, n, _ in pts)
    years = "".join(f'<span style="left:{X(f"{y}-01-01"):.2f}%">{y}</span>' for y in range(int(pts[0][0][:4]) + 1, int(det["end"][:4]) + 1))
    grid = "".join(f'<span style="top:{Y(n):.2f}%">{n:,}</span>' for n in (0, 20000, 40000, 60000, 80000))
    office = "2025-01-20"
    held = (f'<div class="dhs-line" role="group" aria-label="People held by ICE, {when(pts[0][0])} to {when(last[0])}"><div class="dhs-grid" aria-hidden="true">{grid}</div>'
            f'<div class="dhs-silence" style="left:{X(last[0]):.2f}%"><p>{es("No count published since July 2026", "Ninguna cifra publicada desde julio de 2026")}</p></div>'
            f'<div class="dhs-mark" style="left:{X(office):.2f}%"><p>{es("Trump takes office, January 20, 2025", "Trump asume, 20 de enero de 2025")}</p></div>'
            f'<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polygon points="{X(pts[0][0]):.2f},100 {path} {X(last[0]):.2f},100"/><polyline points="{path}"/></svg>'
            f'<ol>{dots}</ol><p class="dhs-end" style="left:{X(last[0]):.2f}%;top:{Y(last[1]):.2f}%"><b>{last[1]:,}</b></p><div class="dhs-years" aria-hidden="true">{years}</div></div>')
    held_text, held_note = p.cite(det["t"]), p.cite(det["note"])
    held_table = table([("Date", "Fecha"), ("People held", "Personas detenidas")], [(when(a), f"{n:,}") for a, n, _ in pts])

    sh = d["share"]; no, yes = sh["none"], sh["total"] - sh["none"]
    share = (f'<div class="dhs-share"><button type="button" style="flex:{no}" aria-label="No criminal conviction: {no:,}">{round(no / sh["total"] * 100)}%{tip(f"{no:,}", es("No criminal conviction", "Sin condena penal"))}</button>'
             f'<button type="button" class="is-b is-left" style="flex:{yes}" aria-label="Convicted of a crime: {yes:,}">{round(yes / sh["total"] * 100)}%{tip(f"{yes:,}", es("Convicted of a crime", "Con condena penal"))}</button></div>'
             f'<ul class="dhs-key"><li>{es("No criminal conviction", "Sin condena penal")}</li><li class="is-b">{es("Convicted of a crime", "Con condena penal")}</li></ul>')
    share_text = p.cite(sh["t"])
    share_table = table([("", ""), ("People", "Personas")], [(es("No criminal conviction", "Sin condena penal"), f"{no:,}"), (es("Convicted of a crime", "Con condena penal"), f"{yes:,}")])

    def columns(key, label, show, head):
        c = d[key]; most = max(n for _, n in c["points"])
        bars = "".join(f'<li><button type="button" aria-label="{y}: {n:,}"><span>{show(n)}</span><i style="height:{n / most * 86:.1f}%"></i>{tip(f"{n:,}", es(f"Fiscal year {y}", f"Año fiscal {y}"))}</button><b>{y}</b></li>' for y, n in c["points"])
        return (f'<ol class="dhs-cols" aria-label="{label}">{bars}</ol><p>{p.cite(c["t"])}</p>{table([("Fiscal year", "Año fiscal"), head], [(y, f"{n:,}") for y, n in c["points"]])}<p class="now-note">{p.cite(c["note"])}</p>')
    deaths = columns("deaths", "Deaths in ICE custody by fiscal year", str, ("Deaths", "Muertes"))
    removals = columns("removals", "Deportations by fiscal year", lambda n: f"{round(n / 1000)}K", ("Deportations", "Deportaciones"))
    mo = d["money"]; most = max(x["v"] for x in mo["points"])
    amount = lambda v: f"${v:g} billion"
    money = (f'<ul class="dhs-bars">{"".join(f"""<li><p>{es(x["k"], x["es"])}</p><div><i style="width:{x["v"] / most * 70:.1f}%"></i><b>{p.cite(("about " if n == 0 else "") + amount(x["v"]) + " [" + x["source"] + "]")}</b></div></li>""" for n, x in enumerate(mo["points"]))}</ul>')
    money_text = p.cite(mo["t"])

    powers = "".join(f'<li><h3>{es(x["q"], x["es"])}</h3><div><h4>{es("The rule", "La norma")}</h4><p>{p.cite(x["law"])}</p></div><div class="is-stop"><h4>{es("What is happening", "Qué ocurre")}</h4><p>{p.cite(x["now"])}</p></div></li>' for x in d["powers"])
    checks = p.checks()
    eras = "".join(p.era(x).replace("<ol>", f'{photo(x["photo"]) if x.get("photo") else ""}<ol>', 1) for x in d["eras"])
    claims = "".join(map(p.claim, d["claims"])); credit = p.credit(); gaps = p.lines("gaps"); listed = p.listed()
    v = f"?v={version}"
    return f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Homeland Security and ICE | Our Atrocities</title><meta name="description" content="{e_(ABOUT)}">
{seo}
<link rel="icon" href="assets/img/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="assets/img/favicon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="assets/img/apple-touch-icon.png"><link rel="stylesheet" href="assets/css/research.css{v}"><link rel="stylesheet" href="assets/css/now.css{v}"><link rel="stylesheet" href="assets/css/cia.css{v}"><link rel="stylesheet" href="assets/css/dhs.css{v}"></head>
<body><!-- Written by scripts/build_dhs.py from data/dhs.json. Edit those files, not this one. --><a class="skip" href="#main">Skip to content</a>{header}
<main class="now-page cia-page dhs-page" id="main">
<section class="cia-hero dhs-hero" aria-labelledby="dhs-title">{photo("hero", True)}<div class="dhs-intro"><p class="cia-up link-row"><a href="power.html" data-es="Poder y rendición de cuentas">Power and Accountability</a></p><h1 id="dhs-title" data-es="Seguridad Nacional e ICE">Homeland Security and ICE</h1>
<p class="now-lede" data-es="Quién da las órdenes, a cuántas personas retienen, qué pueden hacer los agentes y quién puede detenerlos.">Who gives the orders, how many people they hold, what officers may do, and who can stop them.</p></div></section>
<section class="dhs-facts"><ul class="cia-facts">{facts}</ul></section>
<section aria-labelledby="chain-h"><header><h2 id="chain-h" data-es="Quién responde ante quién">Who answers to whom</h2><p>{p.asof()}</p></header>{chain}</section>
<section class="is-dark" id="numbers" aria-labelledby="held-h"><h2 id="held-h" data-es="Personas detenidas por ICE en un día">People held by ICE on a given day</h2><p class="dhs-say">{held_text}</p>{held}<div class="dhs-under">{held_table}<p class="now-note">{held_note}</p></div></section>
<section class="dhs-two"><div><h2 data-es="Muertes bajo custodia de ICE">Deaths in ICE custody</h2>{deaths}</div><div><h2 data-es="Deportaciones">Deportations</h2>{removals}</div></section>
<section class="is-dark dhs-two"><div><h2 data-es="A quién retienen">Who is held</h2>{share}<p>{share_text}</p>{share_table}</div><div><h2 data-es="El dinero de ICE">ICE's money</h2>{money}<p>{money_text}</p></div></section>
<section id="powers" aria-labelledby="powers-h"><header><h2 id="powers-h" data-es="¿Pueden los agentes…?">Can officers…</h2><p data-es="Información general, no asesoramiento legal.">General information, not legal advice.</p></header><ul class="cia-checks dhs-powers">{powers}</ul></section>
<section class="is-dark" aria-labelledby="checks-h"><header><h2 id="checks-h" data-es="Quién los controla">Who can check them</h2><p data-es="Cada control tiene un límite.">Each check has a limit.</p></header><ul class="cia-checks">{checks}</ul></section>
<section id="record" aria-labelledby="record-h"><header><h2 id="record-h" data-es="Lo que muestran los registros">What the records show</h2><p data-es="La calificación indica la solidez de las pruebas.">The rating says how strong the evidence is.</p></header>{eras}</section>
<section class="is-dark" id="claims" aria-labelledby="claims-h"><header><h2 id="claims-h" data-es="Lo que se afirma, comparado con las pruebas">Claims, checked against the evidence</h2></header><ul class="cia-claims">{claims}</ul></section>
<section aria-labelledby="credit-h"><h2 id="credit-h" data-es="Trabajo que ayudó">Work that helped</h2><ul class="cia-three">{credit}</ul></section>
<section class="is-dark cia-gaps" aria-labelledby="gaps-h"><h2 id="gaps-h" data-es="Lo que no se sabe">What we are not told</h2><ul>{gaps}</ul></section>
<section class="cia-sources" id="sources" aria-labelledby="sources-h"><h2 id="sources-h" data-es="Fuentes">Sources</h2><ol>{listed}</ol>
<p class="link-row"><a href="government.html" data-es="Quién dirige el gobierno de EE. UU.">Who runs the U.S. government</a> <a href="cia.html" data-es="La CIA">The CIA</a> <a href="report.html" data-es="Informar de un error">Report a mistake</a> <a href="corrections.html" data-es="Ver nuestras correcciones">See our corrections</a> <a href="methodology.html" data-es="Cómo revisamos los registros">How we check records</a></p></section>
</main>{footer}<script defer src="assets/js/research-tools.js{v}"></script><script defer src="assets/js/agency.js{v}"></script><script defer src="assets/js/theia.js{v}"></script><script defer src="assets/js/shared-navigation.js{v}"></script></body></html>
""", len(p.order)

def write(header, seo, footer, version):
    page, n = build(header, seo, footer, version)
    (ROOT / "dhs.html").write_text(page, encoding="utf-8")
    return n
