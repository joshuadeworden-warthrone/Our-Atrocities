"""Write government.html, Who Runs the U.S. Government: the three branches and who leads them now, who answers to whom, the checks each branch
has on the others, where those checks are under strain, and what the public can do.

Every word comes from data/government.json. Each statement there has English, Spanish and at least one source, and the build stops if one is
missing or if a source is never cited. The names were true on the day in "as_of". The rules: docs/evidence-standard.md, section 24.
The page shares its look with the Now page (assets/css/now.css); its own styles are assets/css/government.css. scripts/build_pages.py runs this.
"""
import hashlib, re
from build_now import MONTHS, ROOT, e_, read

MESES = "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split()
BRANCH = {"congress": ("Congress", "El Congreso"), "executive": ("The President", "El presidente"), "courts": ("The courts", "Los tribunales")}
OVER = {"congress": ("Congress", "el Congreso"), "executive": ("the President", "el presidente"), "courts": ("the courts", "los tribunales")}
es = lambda en, spanish: f'<span data-es="{e_(spanish)}">{e_(en)}</span>'
two = lambda x: es(x["en"], x["es"])

def day(iso):
    y, m, d = map(int, iso.split("-"))
    return f"{MONTHS[m - 1]} {d}, {y}", f"{d} de {MESES[m - 1]} de {y}"

def build(header, seo, version):
    data = read("government.json")
    events = {ev["id"]: ev for ev in read("events.json")}
    sources, order = {s["id"]: s for s in data["sources"]}, []
    stop = lambda why: (_ for _ in ()).throw(SystemExit(f"data/government.json: {why}"))
    checked, checked_es = day(data["as_of"])

    def cite(x):
        """The numbers after a statement. A statement may rest on a page of this site instead, which has sources of its own."""
        ids = x.get("src") or []
        if not ids and not x.get("link"): stop(f"no source for {str(x)[:90]}")
        out = ""
        for i in ids:
            if i not in sources: stop(f"there is no source called {i}")
            out += f"[[{i}]]"  # numbered at the end, in the order a reader meets them
        return f'<sup class="gov-ref">{out}</sup>' if out else ""

    def say(x):
        """One statement with its sources, and the page of this site that tells more."""
        if not (x.get("en") and x.get("es")): stop(f"a text lacks one language: {str(x)[:90]}")
        link = f' <a class="gov-more" href="{e_(x["link"])}">{es("Read more", "Leer más")}</a>' if x.get("link") else ""
        return two(x) + cite(x) + link

    def person(x):
        """A name, linked to the person's page where there is one."""
        name = es(x["who"], x["who_es"]) if x.get("who_es") else e_(x["who"])
        page = f'people/{x["person"]}.html' if x.get("person") else x.get("link")
        return f'<a href="{e_(page)}">{name}</a>' if page and (ROOT / page).exists() else name

    tops = "".join(f'<li class="is-{b["id"]}"><p class="gov-art">{es("Article " + b["article"], "Artículo " + b["article"])}</p><h2><a href="#{b["id"]}">{two(b["name"])}</a></h2><p class="gov-job">{two(b["job"])}{cite(b)}</p>'
                   + "<dl>" + "".join(f'<div><dt>{two(p["post"])}</dt><dd>{person(p)}{cite(p)}</dd></div>' for p in b["people"]) + "</dl></li>" for b in data["tops"])
    ch = data["change"]
    change = "".join(f'<tr><th scope="row">{two(r["what"])}</th><td data-label="Until January 3" data-es-label="Hasta el 3 de enero">{two(r["now"])}</td><td data-label="From January 3" data-es-label="Desde el 3 de enero">{two(r["then"])}{cite(r)}</td></tr>' for r in ch["rows"])

    inner = "".join(f'<li><p class="gov-post">{two(p["post"])}</p><h4>{person(p)}{cite(p)}</h4>' + (f'<p class="gov-small">{say(p["note"])}</p>' if p.get("note") else "") + "</li>" for p in data["inner"])
    if len(data["departments"]) != 15: stop("there are 15 departments")
    departments = ""
    for d in data["departments"]:
        for r in d["records"]:
            if r not in events: stop(f"there is no record called {r}")
        records = "".join(f'<li><a href="events/{r}.html">{e_(events[r]["title"])}</a></li>' for r in d["records"])
        departments += (f'<li><p class="gov-post">{two(d["post"])}</p><h4>{e_(d["who"])}{cite(d)}</h4><p class="gov-does">{two(d["does"])}</p>'
                        + (f'<p class="gov-small"><b>{es("Includes", "Incluye")}</b> {two(d["parts"])}</p>' if d["parts"]["en"] else "")
                        + (f'<p class="gov-small">{say(d["note"])}</p>' if d.get("note") else "")
                        + (f'<details><summary>{es(f"{len(d['records'])} records on this site", f"{len(d['records'])} registros en este sitio")}</summary><ul class="link-row">{records}</ul></details>' if records else "") + "</li>")
    independent = "".join(f'<div><dt>{two(p["post"])}</dt><dd>{person(p)}{cite(p)}</dd></div>' for p in data["independent"]["list"])

    chains = ""
    for c in data["chains"]:
        steps = "".join(f'<li><p class="gov-post">{two(s["who"])}</p>' + (f'<h4>{e_(s["name"])}</h4>' if s["name"] else "") + f'<p>{two(s["does"])}{cite(s)}</p></li>' for s in c["steps"])
        chains += f'<li><h3>{two(c["name"])}</h3><ol>{steps}</ol>' + (f'<p class="gov-small">{say(c["note"])}</p>' if c["note"] else "") + "</li>"

    rules = "".join(f"<li>{say(x)}</li>" for x in data["congress"])
    committees = "".join(f'<tr><th scope="row">{two(c["watch"])}</th><td data-label="House" data-es-label="Cámara">{e_(c["house"])}</td><td data-label="Senate" data-es-label="Senado">{e_(c["senate"])}</td></tr>' for c in data["committees"])
    if len(data["justices"]) != 9: stop("the Supreme Court has nine seats")
    justices = "".join(f'<li{" class=is-chief" if chief else ""}><h4>{e_(name)}</h4><p class="gov-small">{es("Chief Justice. ", "Presidente del Tribunal. ") if chief else ""}{es(f"Chosen by {by}, {year}", f"Elección de {by}, {year}")}</p></li>' for name, by, year, chief in data["justices"])
    levels = "".join(f'<li><b>{c["n"]}</b><div><h4>{two(c["name"])}</h4><p>{two(c["text"])}{cite(c)}</p></div></li>' for c in data["courts"])

    checks = ""
    for by in BRANCH:
        blocks = ""
        for c in (c for c in data["checks"] if c["by"] == by):
            items = "".join(f'<li><p>{say(x)}</p>' + (f'<p class="gov-used"><b>{es("In use", "En la práctica")}</b> {say(x["used"])}</p>' if x.get("used") else "") + "</li>" for x in c["items"])
            blocks += f'<div><h4>{es("Over " + OVER[c["on"]][0], "Sobre " + OVER[c["on"]][1])}</h4><ul>{items}</ul></div>'
        checks += f'<section class="is-{by}" aria-labelledby="by-{by}"><h3 id="by-{by}">{es(*BRANCH[by])}</h3>{blocks}</section>'

    strain = "".join(f'<li id="{s["id"]}"><h3>{two(s["name"])}</h3>' + "".join(f"<p>{say(x)}</p>" for x in s["text"]) + ("<ul>" + "".join(f"<li>{say(x)}</li>" for x in s["sides"]) + "</ul>" if s["sides"] else "")
                     + f'<p class="gov-left"><b>{es("What is left", "Lo que queda")}</b> {say(s["left"])}</p></li>' for s in data["strain"])
    remove = "".join(f'<div><dt>{two(r["who"])}</dt><dd>{two(r["how"])}{cite(r)}</dd></div>' for r in data["remove"])
    # The line of succession repeats names from above: they must agree.
    held = {d["post"]["en"]: d["who"] for d in data["departments"]}
    for post, _, name in data["line"][3:]:
        if held["Justice" if post == "Attorney General" else post.replace("Secretary of the ", "").replace("Secretary of ", "")] != name: stop(f"two names for {post}")
    line = "".join(f'<li><span class="gov-post">{es(a, b)}</span> <b>{e_(name)}</b></li>' for a, b, name in data["line"])
    public = "".join(f"<li>{say(x)}</li>" for x in data["people"])
    says = {"intro": say(ch["intro"]), "apart": say(data["independent"]["intro"]), "courts": say(data["courts_note"]), "acting": say(data["acting"]), "line": say(data["line_note"]),
            "checks": cite({"src": ["usagov"]}), "justices": cite({"src": data["justices_src"]}), "committees": cite({"src": data["committees_src"]})}
    tier = {1: ("Primary record", "Documento primario"), 2: ("Reporting or scholarship", "Periodismo o estudio")}
    style = hashlib.sha1((ROOT / "assets/css/government.css").read_bytes()).hexdigest()[:8]
    cia = f'<p class="link-row"><a href="cia.html">{es("A closer look at the CIA", "La CIA, más de cerca")}</a></p>' if (ROOT / "cia.html").exists() else ""
    dhs = f'<p class="link-row"><a href="dhs.html">{es("Homeland Security and ICE, in depth", "Seguridad Nacional e ICE, a fondo")}</a></p>' if (ROOT / "dhs.html").exists() else ""
    v = f"?v={version}"
    jump = "".join(f'<li><a href="#{a}">{es(b, c)}</a></li>' for a, b, c in (("changes", "What changes January 3", "Qué cambia el 3 de enero"), ("executive", "The President’s side", "El lado del presidente"), ("answers", "Who answers to whom", "Quién responde ante quién"),
                   ("congress", "Congress", "El Congreso"), ("courts", "The courts", "Los tribunales"), ("checks", "Checks and balances", "Pesos y contrapesos"), ("strain", "Under strain", "Bajo presión"), ("remove", "Who can remove whom", "Quién puede destituir"), ("public", "What you can do", "Qué puede hacer usted")))
    page = f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Who Runs the U.S. Government | Our Atrocities</title><meta name="description" content="{DESCRIPTION}">
{seo}
<link rel="icon" href="assets/img/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="assets/img/favicon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="assets/img/apple-touch-icon.png"><link rel="stylesheet" href="assets/css/research.css{v}"><link rel="stylesheet" href="assets/css/now.css{v}"><link rel="stylesheet" href="assets/css/government.css?v={style}"></head>
<body><!-- Written by scripts/build_government.py. Edit data/government.json, not this file. --><a class="skip" href="#main">Skip to content</a>{header}
<main class="now-page gov-page" id="main">
<section class="gov-hero" aria-labelledby="gov-title"><h1 id="gov-title" data-es="Quién dirige el gobierno de Estados Unidos">Who Runs the U.S. Government</h1>
<p class="now-lede" data-es="Tres ramas, quién encabeza cada una y qué puede detenerlas.">Three branches, who leads each one, and what can stop them.</p>
<p class="now-note">{es(f"Names checked on {checked}.", f"Nombres comprobados el {checked_es}.")} <a href="#changes">{es("Congress changes hands on January 3, 2027.", "El Congreso cambia de manos el 3 de enero de 2027.")}</a></p>
<ul class="gov-tops">{tops}</ul>
<nav class="gov-jump" aria-label="On this page" data-es-label="En esta página"><ul>{jump}</ul></nav></section>
<section class="gov-change" id="changes" aria-labelledby="changes-h"><h2 id="changes-h" data-es="Qué cambia el 3 de enero de 2027">What changes on January 3, 2027</h2><p class="gov-lead">{says["intro"]}</p>
<table class="gov-table"><thead><tr><td></td><th scope="col">{es("Until January 3", "Hasta el 3 de enero")}</th><th scope="col">{es("From January 3", "Desde el 3 de enero")}</th></tr></thead><tbody>{change}</tbody></table></section>
<section class="gov-exec is-executive" id="executive" aria-labelledby="exec-h"><h2 id="exec-h" data-es="El lado del presidente">The President’s side</h2>
<h3>{es("Closest to the President", "Los más cercanos al presidente")}</h3><ul class="gov-grid">{inner}</ul>{cia}
<h3 id="departments">{es("The 15 departments", "Los 15 departamentos")}</h3><p class="gov-lead">{es("Each head was chosen by the President, confirmed by the Senate, and can be fired by the President.", "Cada responsable fue elegido por el presidente, confirmado por el Senado y puede ser despedido por el presidente.")}{cite({"src": ["depts", "constitution", "slaughterlaw"]})}</p><ul class="gov-grid is-departments">{departments}</ul>{dhs}
<h3 id="independent">{es("Agencies meant to stand apart", "Agencias pensadas para ser independientes")}</h3><p class="gov-lead">{says["apart"]}</p><dl class="gov-list">{independent}</dl></section>
<section class="gov-answers" id="answers" aria-labelledby="answers-h"><h2 id="answers-h" data-es="Quién responde ante quién">Who answers to whom</h2><p class="gov-lead">{es("Three examples. Orders go down each line, and responsibility goes back up.", "Tres ejemplos. Las órdenes bajan por cada línea y la responsabilidad vuelve a subir.")}</p><ul class="gov-chains">{chains}</ul></section>
<section class="is-congress" id="congress" aria-labelledby="congress-h"><h2 id="congress-h" data-es="El Congreso">Congress</h2><ul class="gov-facts">{rules}</ul>
<h3 id="committees">{es("Who will watch the administration", "Quién vigilará al gobierno")}</h3><p class="gov-lead">{es("Congress investigates through its committees. These are the chairs chosen by the incoming majority.", "El Congreso investiga por medio de sus comités. Estas son las presidencias elegidas por la nueva mayoría.")}{says["committees"]}</p>
<table class="gov-table"><thead><tr><td></td><th scope="col">{es("House", "Cámara")}</th><th scope="col">{es("Senate", "Senado")}</th></tr></thead><tbody>{committees}</tbody></table></section>
<section class="is-courts" id="courts" aria-labelledby="courts-h"><h2 id="courts-h" data-es="Los tribunales">The courts</h2><p class="gov-lead">{says["courts"]}</p><ol class="gov-levels">{levels}</ol>
<h3>{es("The nine justices", "Los nueve jueces del Supremo")}{says["justices"]}</h3><ul class="gov-grid is-justices">{justices}</ul></section>
<section class="gov-checks" id="checks" aria-labelledby="checks-h"><h2 id="checks-h" data-es="Pesos y contrapesos">Checks and balances</h2><p class="gov-lead">{es("What each branch can do to stop another, with recent examples.", "Qué puede hacer cada rama para frenar a otra, y ejemplos recientes.")}{says["checks"]}</p><div>{checks}</div></section>
<section class="gov-strain" id="strain" aria-labelledby="strain-h"><h2 id="strain-h" data-es="Donde los contrapesos están bajo presión">Where the checks are under strain</h2><p class="gov-lead">{es("Six fights over how much one branch can still stop another.", "Seis disputas sobre cuánto puede frenar una rama a otra.")}</p><ol>{strain}</ol></section>
<section class="gov-remove" id="remove" aria-labelledby="remove-h"><h2 id="remove-h" data-es="Quién puede destituir a quién">Who can remove whom</h2><dl class="gov-list">{remove}</dl><p class="gov-lead">{says["acting"]}</p>
<details><summary>{es("Who becomes president if the office falls empty", "Quién asume si queda vacía la presidencia")}</summary><ol class="gov-line">{line}</ol><p class="gov-small">{says["line"]}</p></details></section>
<section class="gov-public" id="public" aria-labelledby="public-h"><h2 id="public-h" data-es="Qué puede hacer usted">What you can do</h2><ul class="gov-facts">{public}</ul></section>
<section class="now-how gov-sources" id="sources" aria-labelledby="sources-h"><h2 id="sources-h" data-es="Fuentes y cómo leer esta página">Sources, and how to read this page</h2>
<div><p>{es("Being listed here is not an accusation. Records linked to a department are events in which our record names that department or a part of it.", "Figurar aquí no es una acusación. Los registros enlazados a un departamento son hechos en los que nuestro registro nombra a ese departamento o a una parte de él.")}</p><p>{es("Officials change. If a name is out of date, tell us.", "Los cargos cambian. Si un nombre ya no es correcto, avísenos.")}</p>
<p class="link-row"><a href="report.html">{es("Report a mistake", "Informar de un error")}</a> <a href="power.html">{es("Power and Accountability", "Poder y rendición de cuentas")}</a> <a href="methodology.html">{es("How we check records", "Cómo comprobamos los registros")}</a></p></div>
<details><summary>{es(f"All {len(sources)} sources", f"Las {len(sources)} fuentes")}</summary><ol>[[list]]</ol></details></section>
</main><footer class="footer"><span>Our Atrocities · Independent, evidence-led public archive</span><nav aria-label="Footer"><a href="methodology.html">Methodology</a><a href="transparency.html">Transparency</a><a href="research.html">Research sources</a><a href="support.html">Support</a><a href="report.html">Report a mistake</a><a href="corrections.html">Corrections</a></nav></footer><script defer src="assets/js/research-tools.js{v}"></script><script defer src="assets/js/theia.js{v}"></script><script defer src="assets/js/government.js?v={hashlib.sha1((ROOT / "assets/js/government.js").read_bytes()).hexdigest()[:8]}"></script><script defer src="assets/js/shared-navigation.js{v}"></script></body></html>
"""
    def number(m):
        if m[1] not in order: order.append(m[1])
        n = order.index(m[1]) + 1
        return f'<a href="#source-{n}" aria-label="Source {n}">{n}</a>'
    page = re.sub(r"\[\[(?!list\])(\w+)\]\]", number, page)
    if set(sources) != set(order): stop(f"never cited: {', '.join(sorted(set(sources) - set(order)))}")
    listed = "".join(f'<li id="source-{n}"><a href="{e_(s["url"])}" target="_blank" rel="noopener" lang="en">{e_(s["title"])}</a> <span lang="en">{e_(s["publisher"])}{", " + e_(s["date"]) if s["date"] else ""}.</span> {es(*tier[s["tier"]])}.'
                     + (f' <a href="{e_(s["archived_url"])}" target="_blank" rel="noopener">{es("Saved copy", "Copia guardada")}</a>' if s["archived_url"] else "") + "</li>" for n, s in enumerate((sources[i] for i in order), 1))
    return page.replace("[[list]]", listed)

DESCRIPTION = "The three branches of the U.S. government, who leads them now, who answers to whom, and the checks each has on the others. Every line links to its source."

def search_index():
    """For Theia: the page, found by the posts and the names on it."""
    data = read("government.json")
    names = [f'{p["post"]["en"]} {p["post"]["es"]} {p["who"]}' for p in data["inner"] + data["departments"] + data["independent"]["list"]] + [j[0] for j in data["justices"]]
    return "government administration cabinet branches checks and balances separation of powers congress courts president gobierno gabinete ramas " + " ".join(names)

def write(header, seo, version):
    (ROOT / "government.html").write_text(build(header, seo, version), encoding="utf-8")
    return len(read("government.json")["sources"])
