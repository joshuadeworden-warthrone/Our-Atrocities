"""Write cia.html, The CIA: what the agency is, who it answers to, how a covert action is approved, its documented record,
the claims that go further than the evidence, and what is still secret.

Every text and source is in data/cia.json. scripts/agency_page.py holds the parts it shares with dhs.html and the checks on its sources. The page shares its look with the Now page (assets/css/now.css, assets/css/cia.css).
scripts/build_pages.py runs this.
"""
from agency_page import Page
from build_now import ROOT, e_, es

ABOUT = "What the CIA is, who it answers to, how covert action is approved, and what declassified records, courts and Congress have established."

def build(header, seo, footer, version):
    p = Page("cia.json"); d = p.d
    facts = p.facts()
    people = "".join(f'<li><h3>{es(x["role"], x["es"])}</h3>{f"""<p class="cia-name{" link-row" if x.get("leader") else ""}">{p.person(x)}</p>""" if x["name"] else ""}<p>{p.cite(x["t"])}</p></li>' for x in d["people"])
    checks = p.checks()
    steps = "".join(f'<li><p>{p.cite(f["t"])}</p></li>' for f in d["finding"])
    never = p.lines("forbidden")
    eras, claims, credit, gaps = "".join(map(p.era, d["eras"])), "".join(map(p.claim, d["claims"])), p.credit(), p.lines("gaps")
    listed = p.listed()
    v = f"?v={version}"
    return f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>The CIA | Our Atrocities</title><meta name="description" content="{e_(ABOUT)}">
{seo}
<link rel="icon" href="assets/img/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="assets/img/favicon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="assets/img/apple-touch-icon.png"><link rel="stylesheet" href="assets/css/research.css{v}"><link rel="stylesheet" href="assets/css/now.css{v}"><link rel="stylesheet" href="assets/css/cia.css{v}"></head>
<body><!-- Written by scripts/build_cia.py from data/cia.json. Edit those files, not this one. --><a class="skip" href="#main">Skip to content</a>{header}
<main class="now-page cia-page" id="main">
<section class="cia-hero" aria-labelledby="cia-title"><p class="cia-up link-row"><a href="power.html" data-es="Poder y rendición de cuentas">Power and Accountability</a></p><h1 id="cia-title" data-es="La CIA">The CIA</h1>
<p class="now-lede" data-es="Qué es, ante quién responde y qué han demostrado sus propios archivos, los tribunales y el Congreso.">What it is, who it answers to, and what its own files, the courts and Congress have established.</p>
<ul class="cia-facts">{facts}</ul></section>
<section aria-labelledby="chain-h"><header><h2 id="chain-h" data-es="Quién manda">Who is in charge</h2><p>{p.asof()}</p></header><ol class="cia-chain">{people}</ol></section>
<section class="is-dark" aria-labelledby="checks-h"><header><h2 id="checks-h" data-es="Quién la controla">Who can check it</h2><p data-es="Cada control tiene un límite.">Each check has a limit.</p></header><ul class="cia-checks">{checks}</ul></section>
<section class="cia-rules" aria-labelledby="covert-h"><div><h2 id="covert-h" data-es="Cómo se aprueba una operación encubierta">How a covert action is approved</h2><p class="cia-lead" data-es="Una operación encubierta busca influir en otro país sin que se vea la mano de Estados Unidos.">A covert action tries to influence events abroad while hiding the part of the United States.</p><ol class="cia-steps">{steps}</ol></div>
<div><h2 data-es="Lo que tiene prohibido">What it may not do</h2><ul class="cia-never">{never}</ul><p class="now-note">{d["forbidden_note"]}</p></div></section>
<section class="is-dark" id="record" aria-labelledby="record-h"><header><h2 id="record-h" data-es="Lo que muestran los registros">What the records show</h2><p data-es="La calificación indica la solidez de las pruebas.">The rating says how strong the evidence is.</p></header>{eras}</section>
<section aria-labelledby="people-h"><h2 id="people-h" data-es="Personas en estos registros">People in these records</h2><ul class="cia-three"><li><h3><a href="people/frank-olson.html">Frank Olson</a></h3><p>An Army scientist who was given LSD without his knowledge at a CIA gathering in 1953. He fell to his death nine days later.</p></li><li><h3><a href="people/khaled-el-masri.html">Khaled El-Masri</a></h3><p>A traveler who was handed to the CIA and held for four months in a secret prison in Afghanistan.</p></li></ul></section>
<section class="is-dark" id="claims" aria-labelledby="claims-h"><header><h2 id="claims-h" data-es="Lo que se afirma y no está probado">Claims that go further than the evidence</h2></header><ul class="cia-claims">{claims}</ul></section>
<section aria-labelledby="credit-h"><h2 id="credit-h" data-es="Trabajo que ayudó">Work that helped</h2><ul class="cia-three">{credit}</ul></section>
<section class="is-dark cia-gaps" aria-labelledby="gaps-h"><h2 id="gaps-h" data-es="Lo que sigue siendo secreto">What is still secret</h2><ul>{gaps}</ul></section>
<section class="cia-sources" id="sources" aria-labelledby="sources-h"><h2 id="sources-h" data-es="Fuentes">Sources</h2><ol>{listed}</ol>
<p class="link-row"><a href="government.html" data-es="Quién dirige el gobierno de EE. UU.">Who runs the U.S. government</a> <a href="dhs.html" data-es="Seguridad Nacional e ICE">Homeland Security and ICE</a> <a href="report.html" data-es="Informar de un error">Report a mistake</a> <a href="corrections.html" data-es="Ver nuestras correcciones">See our corrections</a> <a href="methodology.html" data-es="Cómo revisamos los registros">How we check records</a></p></section>
</main>{footer}<script defer src="assets/js/research-tools.js{v}"></script><script defer src="assets/js/agency.js{v}"></script><script defer src="assets/js/theia.js{v}"></script><script defer src="assets/js/shared-navigation.js{v}"></script></body></html>
""", len(p.order)

def write(header, seo, footer, version):
    page, n = build(header, seo, footer, version)
    (ROOT / "cia.html").write_text(page, encoding="utf-8")
    return n
