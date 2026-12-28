"""Write research.html, Research Sources: kinds of proof and where to find them, the places our records cite most, lists to start from, how to check a source, and every place we cite.

The places, counts and dots come from the sources in data/events.json, good.json, people.json and leaders.json. The rest is picked by hand in
data/sources-front.json. data/source-places.json says what kind of place each website is. The page shares its look and its filter bar with the Now
page (assets/css/now.css, assets/js/now.js). It also writes data/source-index.json: what we cite from each place, loaded when a reader opens one.
scripts/build_pages.py runs this.
"""
import json, re
from collections import Counter
from urllib.parse import urlparse
from build_now import ROOT, e_, es, read

KINDS = {  # key: name, Spanish
    "gov": ("Governments and archives", "Gobiernos y archivos"),
    "court": ("Courts", "Tribunales"),
    "world": ("World bodies", "Organismos mundiales"),
    "uni": ("Universities, museums and research", "Universidades, museos e investigación"),
    "rights": ("Rights groups", "Grupos de derechos"),
    "news": ("News", "Prensa"),
    "ref": ("Reference", "Referencia"),
    "other": ("Other", "Otros"),
}
TIERS = {1: ("primary", "Primary record", "Documento primario"), 2: ("research", "Independent research and reporting", "Investigación y prensa independientes"), 3: ("background", "Background", "Contexto")}
HOMES = {"api.parliament.uk": "https://api.parliament.uk/historic-hansard/index.html"}
TOP = 12  # places in the chart of dots

def host(url, same):
    h = re.sub(r"^www\.", "", urlparse(url).netloc.lower())
    return same.get(h, h)

def guess(h):
    if h.endswith("uscourts.gov") or h == "supremecourt.gov": return "court"
    if re.search(r"(^|\.)(gov|mil|gob|govt)(\.[a-z]{2})?$", h): return "gov"
    if re.search(r"\.edu(\.[a-z]{2})?$|\.ac\.[a-z]{2}$", h): return "uni"
    if h.endswith(".un.org"): return "world"
    return "other"

def tidy(publisher):
    """The website's own name, from a publisher such as "Associated Press, via KOMO News" or "NPR, May 19, 2021"."""
    m = re.search(r"(?:\bvia|published by|copy at|copy on|hosted by) (?:the )?([^();,]+)", publisher)
    name = m[1] if m else re.sub(r"\s*\([^)]*\)|,? (January|February|March|April|May|June|July|August|September|October|November|December) \d.*$", "", publisher)
    return re.sub(r"^US ", "U.S. ", name.strip())

def gather():
    same = (cfg := read("source-places.json"))["same"]
    kind_of = {h: k for k, hosts in cfg["kinds"].items() for h in hosts}
    places, everything = {}, set()
    for file, key, folder in (("events.json", None, "events"), ("good.json", None, "events"), ("people.json", "people", "people"), ("leaders.json", "leaders", "people")):
        rows = read(file)
        for rec in rows[key] if key else rows:
            for s in rec.get("sources", []):
                h = host(s["url"], same)
                p = places.setdefault(h, {"host": h, "records": {}, "cited": {}, "publishers": Counter()})
                name, path = rec.get("title") or rec.get("name"), f"{folder}/{rec['id']}.html"
                best = p["records"].get(path)
                p["records"][path] = (name, min(best[1], s["tier"]) if best else s["tier"])
                p["publishers"][s.get("publisher") or h] += 1
                c = p["cited"].setdefault(s["url"], {"t": s["title"], "u": s["url"], "a": s.get("archived_url") or "", "r": s["tier"], "in": []})
                c["r"] = min(c["r"], s["tier"])
                if [name, path] not in c["in"]: c["in"].append([name, path])
                everything.add(path)
    for h, p in places.items():
        p["kind"] = kind_of.get(h) or guess(h)
        p["name"] = cfg["names"].get(h) or tidy(p["publishers"].most_common(1)[0][0])
        p["tiers"] = Counter(c["r"] for c in p["cited"].values())
        p["home"] = HOMES.get(h, f"https://{h}/")
    return sorted(places.values(), key=lambda p: (-len(p["records"]), p["name"].lower())), len(everything)

def build(header, seo, version):
    cfg, media, photos = read("sources-front.json"), read("media.json")["events"], read("photos.json")
    titles = {ev["id"]: ev["title"] for f in ("events.json", "good.json") for ev in read(f)}
    places, records = gather()
    cited = [c for p in places for c in p["cited"].values()]
    tiers = Counter(c["r"] for c in cited)
    out = lambda url, text, cls="": f'<a{cls} href="{e_(url)}" target="_blank" rel="noopener">{e_(text)}</a>'
    wall = lambda src: next(p for p in (small(src).replace("assets/photos/", "assets/img/sources-wall/"), small(src)) if (ROOT / p).exists())  # scripts/make_page_pictures.py makes the lighter cut
    small = lambda src: re.sub(r"^(assets/photos/.+)\.webp$", r"\1-small.webp", src)
    def scan(rid):
        """The scanned document in a record: the first picture that is one."""
        m = next((m for m in media.get(rid, []) if m.get("credit") and re.search(r"document|page|poster|memorandum|order|map", m["alt"], re.I)), None)
        if not m: raise SystemExit(f"data/sources-front.json: {rid} has no scanned document in data/media.json")
        return m

    # The opening: scanned documents from our records, in three columns
    def sheet(n):
        m = scan(n["id"])
        w, h = photos[m["src"]]["w"], photos[m["src"]]["h"]
        return f'<li><a href="events/{e_(n["id"])}.html" title="{e_(titles[n["id"]])}"><img src="{e_(wall(m["src"]))}" width="{w}" height="{h}" alt="{e_(m["alt"])}"{f""" style="width:{n["zoom"]}%" """ if n.get("zoom") else ""}><span><b>{e_(n["year"])}</b> {e_(n["name"])}</span></a></li>'
    hero = "".join(f'<ul>{"".join(sheet(n) for n in column)}</ul>' for column in cfg["hero"])
    credits = ", ".join(out(scan(n["id"])["link"], n["year"]) for n in sorted((n for column in cfg["hero"] for n in column), key=lambda n: n["year"]))

    # Kinds of proof
    proof = []
    for n in cfg["proof"]:
        m = n.get("photo") or scan(n["record"])
        page = f'events/{n["record"]}.html' if n.get("record") else m["link"]
        where = "".join(f'<li>{out(w["url"], w["name"])} <span>{e_(w["text"])}</span></li>' for w in n["places"])
        proof.append(f'<article><figure><a class="src-scan" href="{e_(page)}"><img src="{e_(small(m["src"]))}" alt="{e_(m["alt"])}" loading="lazy"></a><figcaption>{e_(n["doc"])}. {out(m["link"], "Image source")}</figcaption></figure>'
                     f'<div><h3>{es(n["name"], n["es"])}</h3><p>{e_(n["shows"])}</p><p class="src-careful">{e_(n["careful"])}</p><h4>{es("Where to look", "Dónde buscar")}</h4><ul>{where}</ul></div></article>')

    # The places we cite most: one dot for each record
    top = places[:TOP]
    longest = len(top[0]["records"])
    chart = []
    for p in top:
        dots = []
        for i, (path, (name, tier)) in enumerate(sorted(p["records"].items(), key=lambda r: (r[1][1], r[1][0]))):
            side = " is-left" if i > longest * .55 else ""
            dots.append(f'<li><a class="now-pin is-{TIERS[tier][0]}" href="{e_(path)}" aria-label="{e_(name)}"></a><div class="now-tip{side}" aria-hidden="true"><b>{e_(name)}</b><span>{TIERS[tier][1]}</span></div></li>')
        chart.append(f'<li><p>{out(p["home"], p["name"])}</p><b>{len(p["records"])}</b><ol>{"".join(dots)}</ol></li>')
    legend = "".join(f'<li class="is-{t[0]}"><i></i>{es(t[1], t[2])}</li>' for t in TIERS.values())

    # Lists to start from
    lists = "".join(f'<li><p class="src-figure"><b>{e_(n["figure"])}</b> {e_(n["unit"])}</p><h3>{e_(n["name"])}</h3><p class="src-by">{e_(n["by"])}</p><p>{e_(n["text"])}</p><p class="src-links">{" ".join(out(u, t) for t, u in n["links"])}</p></li>' for n in cfg["lists"])

    # Every place
    unknown = set(cfg["places"]) - {p["host"] for p in places}
    if unknown: raise SystemExit(f"data/sources-front.json: no record cites {unknown}")
    rows = []
    for p in places:
        n, total = len(p["records"]), sum(p["tiers"].values())
        bar = "".join(f'<i class="is-{TIERS[t][0]}" style="flex:{p["tiers"][t]}"></i>' for t in TIERS if p["tiers"][t])
        has = ", ".join(f'{p["tiers"][t]} {TIERS[t][1].lower()}' for t in TIERS if p["tiers"][t])
        note = cfg["places"].get(p["host"])
        words = " ".join([p["name"], p["host"], KINDS[p["kind"]][0], note or "", *(re.sub(r"\s*\([^)]*\)", "", x) for x in p["publishers"])]).lower()
        rows.append(f'<article class="now-card src-row" data-id="{e_(p["host"])}" data-kind="{p["kind"]}" data-best="{TIERS[min(p["tiers"])][0]}" data-used="{"often" if n > 4 else "some" if n > 1 else "once"}" data-words="{e_(words)}">'
                    f'<div class="src-name"><h3>{out(p["home"], p["name"])}</h3><p>{e_(p["host"])}{f" · {e_(note)}" if note else ""}</p></div><p class="src-kind">{es(*KINDS[p["kind"]])}</p>'
                    f'<span class="src-bar" role="img" aria-label="{has}" title="{has}">{bar}</span><p class="src-count"><b>{n}</b> {es("record", "registro") if n == 1 else es("records", "registros")}</p>'
                    f'<details><summary>{es("See what we cite", "Ver lo que citamos")} <span>({total})</span></summary><div class="src-cited"></div></details></article>')
    count = Counter(p["kind"] for p in places)
    tabs = f'<button type="button" data-status="" aria-pressed="true">{es("All", "Todos")} <b>{len(places)}</b></button>' + "".join(f'<button type="button" data-status="{k}" aria-pressed="false">{es(*t)} <b>{count[k]}</b></button>' for k, t in KINDS.items() if count[k])
    pick = lambda name, label, spanish, every, every_es, options: f'<label><span data-es="{spanish}">{label}</span><select id="now-{name}" name="{name}"><option value="" data-es="{every_es}">{every}</option>' + "".join(f'<option value="{v}" data-es="{s}">{t}</option>' for v, t, s in options) + "</select></label>"
    saved = sum(bool(c["a"]) for c in cited)
    v = f"?v={version}"  # now.js gets a 1 after it: it changed for this page, and an older saved copy would call the places records
    index = {p["host"]: sorted(p["cited"].values(), key=lambda c: (c["r"], c["t"])) for p in places}
    (ROOT / "data" / "source-index.json").write_text(json.dumps(index, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    return f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Research Sources | Our Atrocities</title><meta name="description" content="Where our proof comes from, and where to look for yourself: archives, courts, testimony and datasets, and every website our records cite.">
{seo}
<link rel="icon" href="assets/img/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="assets/img/favicon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="assets/img/apple-touch-icon.png"><link rel="stylesheet" href="assets/css/research.css{v}"><link rel="stylesheet" href="assets/css/now.css{v}"><link rel="stylesheet" href="assets/css/sources.css{v}"></head>
<body data-category="sources"><!-- Written by scripts/build_sources.py. Edit that file, not this one. --><a class="skip" href="#main">Skip to content</a>{header}
<main class="now-page src-page" id="main">
<section class="src-hero" aria-labelledby="now-title"><div class="now-intro"><h1 id="now-title" data-es="Fuentes de investigación">Research Sources</h1><p class="now-lede" data-es="De dónde viene nuestra evidencia y dónde puede buscar usted.">Where our proof comes from, and where to look for yourself.</p>
<form class="src-find" action="research.html#records" role="search"><label for="src-q" data-es="Buscar entre los {len(places)} sitios que citamos">Search the {len(places)} places we cite</label><div><span class="theia-input-wrap"><span class="theia-eye" aria-hidden="true"></span><input type="search" id="src-q" name="q" autocomplete="off" placeholder="An archive, court or newspaper" data-es-placeholder="Un archivo, tribunal o periódico"></span><button data-es="Buscar">Search</button></div></form>
<p class="now-note">All six documents are in the public domain. Where the scans come from: {credits}.</p></div>
<div class="src-wall">{hero}</div></section>
<section class="src-proof" aria-labelledby="proof-h"><header><h2 id="proof-h" data-es="¿Qué tipo de prueba necesita?">What kind of proof do you need?</h2><p data-es="Cada tipo muestra algo distinto. Los registros más sólidos usan varios.">Each kind shows something different. The strongest records use several.</p></header><div>{"".join(proof)}</div></section>
<section class="src-most" aria-labelledby="most-h"><header><h2 id="most-h" data-es="Los sitios que más citamos">The places we cite most</h2><p data-es="Cada punto es un registro que cita ese sitio.">Each dot is one of our records that cites the place.</p></header><ul class="src-legend">{legend}</ul><ol class="src-chart" style="--most:{longest}">{"".join(chart)}</ol></section>
<section class="src-lists" aria-labelledby="lists-h"><h2 id="lists-h" data-es="Listas para empezar">Lists to start from</h2><ul>{lists}</ul>
<p class="src-wiki">Wikipedia can help you find sources, for example its list of <a href="https://en.wikipedia.org/wiki/United_States_involvement_in_regime_change" target="_blank" rel="noopener">U.S. involvement in regime change</a>. We never cite it. Follow its footnotes to the original records.</p></section>
<section class="src-check" aria-labelledby="check-h"><h2 id="check-h" data-es="Cómo comprobar una fuente">How to check a source</h2><ol>
<li><h3>Open it</h3><p>On any of our records, choose “Verify this” to see which sources stand behind a statement.</p></li>
<li><h3>Find the words</h3><p>Search the page for the number, name or quote. On a computer, press Ctrl and F, or ⌘ and F on a Mac.</p></li>
<li><h3>If the page is gone</h3><p>Open the saved copy next to the source. If there isn’t one, paste the address into the <a href="https://web.archive.org/" target="_blank" rel="noopener">Wayback Machine</a>.</p></li>
<li><h3>If it was never public</h3><p>U.S. law lets you ask a federal agency for its records. Check what is already posted, then <a href="https://www.foia.gov/how-to.html" target="_blank" rel="noopener">make a request</a>.</p></li></ol></section>
<section class="now-records" id="records" aria-labelledby="records-h"><h2 id="records-h" data-es="Todos los sitios que citamos">Every place we cite</h2>
<p class="src-caution" data-es="Estar en la lista no significa que confiemos en todo lo que publica un sitio. Juzgamos cada documento por separado.">Being listed does not mean we trust everything a place publishes. We judge each document on its own.</p>
<form class="now-refine" role="search" aria-label="Refine the places"><div class="now-tabs" data-key="kind" role="group" aria-label="Kind of place">{tabs}</div>
<span class="theia-input-wrap"><span class="theia-eye" aria-hidden="true"></span><input type="search" id="now-q" name="q" autocomplete="off" aria-label="Search the places we cite" placeholder="Name or web address" data-es-placeholder="Nombre o dirección web"></span>
<div class="now-picks">{pick("best", "Strongest source", "Fuente más sólida", "Any", "Cualquiera", [t for t in TIERS.values()])}
{pick("used", "Cited in", "Citado en", "Any number of records", "Cualquier número de registros", [("often", "5 records or more", "5 registros o más"), ("some", "2 to 4 records", "2 a 4 registros"), ("once", "1 record", "1 registro")])}
<label><span data-es="Orden">Sort</span><select id="now-sort" name="sort"><option value="" data-es="Más citados primero">Most cited first</option><option value="title" data-es="Nombre A–Z">Name A–Z</option></select></label></div></form>
<div class="now-found"><p id="now-count" role="status">{len(places)} {es("places", "sitios")}</p><button type="button" id="now-clear" hidden data-es="Quitar filtros">Clear filters</button><button type="button" id="now-copy" data-es="Copiar enlace">Copy link to this view</button></div>
<div class="now-grid" data-first="20" data-one="place" data-many="places" data-one-es="sitio" data-many-es="sitios">{"".join(rows)}</div>
<button type="button" class="btn now-all" id="now-all" hidden></button>
<div class="now-none" hidden><p data-es="Ningún sitio coincide.">No place matches that.</p><a id="now-vault" href="index.html" data-es="Buscar en toda la Bóveda">Search the Evidence Vault instead</a></div></section>
<section class="now-how" aria-labelledby="how-h"><h2 id="how-h" data-es="Cómo se mantiene esta página">How this page is kept</h2>
<div><p>The counts come from our records and update whenever a record changes. {records:,} records cite {len(cited):,} sources: {tiers[1]:,} primary records, {tiers[2]:,} pieces of independent research or reporting, and {tiers[3]:,} background pages.</p><p>We have saved copies of {saved:,} of them so far, in case the original disappears, and we are adding more.</p></div>
<div><p>Know an archive or collection that belongs here? <a href="https://github.com/joshuadeworden-warthrone/Our-Atrocities/issues/new?template=suggest-event.yml">Suggest it</a></p>
<p><a href="report.html">Report a mistake</a> <a href="methodology.html">How we check records</a> <a href="history/index.html">Country histories</a></p>
<label class="now-language">Language / Idioma <select id="now-language"><option value="en">English</option><option value="es">Español</option></select></label></div></section>
</main><footer class="footer"><span>Our Atrocities · Independent, evidence-led public archive</span><nav aria-label="Footer"><a href="methodology.html">Methodology</a><a href="transparency.html">Transparency</a><a href="research.html">Research sources</a><a href="about.html#support">Support</a><a href="report.html">Report a mistake</a><a href="corrections.html">Corrections</a></nav></footer><script defer src="assets/js/research-tools.js{v}"></script><script defer src="assets/js/theia.js{v}"></script><script defer src="assets/js/now.js{v}1"></script><script defer src="assets/js/sources.js{v}"></script><script defer src="assets/js/shared-navigation.js{v}"></script></body></html>
"""

def write(header, seo, version):
    page = build(header, seo, version)
    (ROOT / "research.html").write_text(page, encoding="utf-8")
    return page.count('class="now-card src-row"')
