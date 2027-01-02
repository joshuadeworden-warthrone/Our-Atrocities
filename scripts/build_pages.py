"""Generate the pages made from the data: a record page per event (events/<id>.html), personal stories, leaders and histories.

Every page can be read in full by search engines and by readers without JavaScript.
Run from the repository root:  python3 scripts/build_pages.py  (needs Node for scripts/render_records.mjs)
"""
import html, json, pathlib, re, subprocess, sys
from urllib.parse import quote

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "events"
TIERS = {1: "Primary record", 2: "Investigation or scholarship", 3: "Reference"}
TYPE_LABELS = {
    "genocide": "Genocide", "massacre": "Massacre", "war-crime": "War crime",
    "war": "War or military campaign", "concealment": "Cover-up or deception", "industrial-disaster": "Industrial or health disaster", "criminal-case": "Criminal case", "claim": "Claim or allegation under examination",
    "torture-detention": "Torture and detention abuse", "forced-removal": "Forced removal and internment",
    "enslavement-forced-labor": "Enslavement and forced labor", "repression": "Repression", "famine": "Famine",
    "covert-intervention": "Covert intervention", "protest-resistance": "Protest and resistance",
    "covert-program": "Covert program", "human-experimentation": "Human experimentation",
    "conquest-occupation": "Conquest and occupation", "rights-law": "Rights and laws",
    "welfare-opportunity": "Welfare and opportunity", "humanitarian-aid": "Humanitarian aid",
    "environment-health": "Environment and health", "redress-apology": "Redress and apology",
    "justice-accountability": "Justice and accountability", "science-security": "Science and security",
}
# How a secret came out (Secrets Exposed). Labels match cameOut in assets/js/research-tools.js.
CAME_OUT = {"declassified": "Declassified", "leaked": "Leaked", "press": "Exposed by reporters", "inquiry": "Official inquiry", "court": "Proven in court"}
JUSTICE = {"convicted", "penalty", "compensated", "apology", "removed", "undone", "pardoned", "nobody"}  # shown in assets/js/research-ui.js
TOPICS = {"secret-groups", "governments", "science-health", "space-aliens", "ancient", "deaths-mysteries"}
def check_came_out(events):
    """Every tag must quote a sentence that is in the record itself."""
    def texts(x):
        if isinstance(x, str): yield x
        elif isinstance(x, list):
            for y in x: yield from texts(y)
        elif isinstance(x, dict):
            for k, y in x.items():
                if k not in ("came_out", "sources", "changelog", "review_notes"): yield from texts(y)
    bad = [f"{e['id']}: {t.get('how')} tag has no matching sentence in the record" for e in events for t in e.get("came_out", []) if t.get("how") not in CAME_OUT or not any(t["quote"] in s for s in texts(e))]
    vault = json.loads((ROOT / "data" / "vault-tags.json").read_text(encoding="utf-8")) if (ROOT / "data" / "vault-tags.json").exists() else {}
    known = {e["id"]: e for e in events}
    for rid, tags in vault.get("justice", {}).items():
        bad += [f"vault-tags: {rid}: {t['how']} has no matching sentence in the record" for t in tags if t["how"] not in JUSTICE or rid not in known or not any(t["quote"] in s for s in texts(known[rid]))]
    bad += [f"vault-tags: {rid}: unknown record or topic" for rid, tags in vault.get("topic", {}).items() if rid not in known or not set(tags) <= TOPICS]
    if bad: raise SystemExit("\n".join(bad))

ASSET_V = "20270407a"
e_ = lambda s: html.escape(str(s if s is not None else ""))
US_ROLES = {"perpetrated": "Perpetrated by the U.S.", "backed": "U.S.-backed or complicit",
            "response": "U.S. witness, relief or response", "none": "Little or no U.S. role"}
ERAS = [(-10000, 1491, "Before 1492"), (1492, 1775, "1492 to 1775"), (1776, 1899, "1776 to 1899"), (1900, 1945, "1900 to 1945"),
        (1946, 1991, "Cold War, 1946 to 1991"), (1992, 2019, "1992 to 2019"), (2020, 9999, "2020 to today")]

def year(ev):
    m = re.search(r"-?\d{3,4}", str(ev["date"].get("start", "")))
    return int(m.group(0)) if m else 0

def cited(ev, text):
    """Escape text and turn inline markers like [s3] into numbered source references."""
    return re.sub(r"\s*\[(s\d+)\]", lambda m: ref(ev, m.group(1)), e_(text))

# The header menu for every page. The destinations are written in scripts/build_control_center.py: change a name or the order there, then run this script.
sys.path.insert(0, str(ROOT / "scripts"))
import build_control_center as menu
menu.ASSETS = ASSET_V

def site_nav(root="", current=""):
    return menu.nav("site-nav", "Main navigation", root, current)

def main_row(root="", current=""):
    """The main pages as one row under the header, which phones slide sideways (styles at the end of brand.css).
    The short script runs before the row is drawn: it brings the current page into view (again when the phone is turned) and tells the fades which side has more."""
    links = menu.row(root, current)
    return (f'<!-- row:start --><nav class="main-row" aria-label="Main pages"><div>{links}</div></nav><script>(function(n){{var r=n.firstChild,c=r.querySelector("[aria-current]"),w=0;'
            'function f(){var m=r.scrollWidth-r.clientWidth;n.classList.toggle("more-left",r.scrollLeft>4);n.classList.toggle("more-right",r.scrollLeft<m-4)}'
            'function s(){if(c&&r.clientWidth!==w)r.scrollLeft=c.offsetLeft-(r.clientWidth-c.offsetWidth)/2;w=r.clientWidth;f()}'
            's();r.addEventListener("scroll",f,{passive:true});addEventListener("resize",s)})'
            '(document.currentScript.previousElementSibling)</script><!-- row:end -->')

def site_header(root, current="", tools=""):
    """The same Our Atrocities header (logo, wordmark, nav) used on the research pages. root is the path to the site root."""
    return (f'<header class="site-header"><div class="header-inner"><a class="wordmark" href="{root}index.html">'
            f'<span class="brand-symbol oa-logo" aria-hidden="true"></span><span>Our <strong>Atrocities</strong></span></a>'
            f'{site_nav(root, current)}{tools}</div></header>{main_row(root, current)}')

def atlas_nav():
    return menu.nav("oa-institution-nav", "Research navigation", "", "atlas.html")

def stamp_menus():
    """Write the menu into the pages kept by hand, so no page can carry its own version."""
    for path in sorted(ROOT.glob("*.html")) + [ROOT / "people" / "index.html"]:
        # A theme's own page belongs to the Evidence Vault.
        current = {"collections.html": "index.html"}.get(path.name, path.relative_to(ROOT).as_posix())
        text = path.read_text(encoding="utf-8")
        new = re.sub(r'<nav class="site-nav".*?</nav>', lambda m: site_nav("", current), text, count=1, flags=re.S)
        if 'class="site-header"' in new:
            new = re.sub(r"<!-- row:start -->.*?<!-- row:end -->", "", new, flags=re.S).replace("</header>", "</header>" + main_row("", current), 1)
        if new != text: path.write_text(new, encoding="utf-8")

def moving_notice(address, page):
    """What visitors read in the weeks before the site moves. A browser keeps saved work for one address only."""
    es = lambda en, es: f'<span data-es="{e_(es)}">{en}</span>'
    save = (f'<button type="button" class="btn primary" data-save-copy data-es="Guardar una copia">Save a copy</button>' if page == "workspace.html"
            else '<a class="btn primary" href="workspace.html" data-es="Guardar una copia en el Espacio de investigación">Save a copy in the Research Workspace</a>')
    return (f'<!-- moving:start --><section class="moving-note" aria-labelledby="moving-h"><h2 id="moving-h">{es("This site is moving to", "Este sitio se muda a")} {e_(address)}</h2>'
            f'<p>{es("Your browser will not take your saved records, notes, boards, cases and assignments along. Save a copy as a file now. At the new address, open it in the Research Workspace, under “Keep your work safe”.", "Su navegador no llevará consigo sus registros, notas, tableros, casos y tareas guardados. Guarde ahora una copia en un archivo. En la nueva dirección, ábrala en el Espacio de investigación, en «Proteja su trabajo».")}</p>'
            f'<p>{save}</p><p class="moving-more">{es("Things you made in the Sanctuary are not in this file. Save them there.", "Lo que hizo en el Santuario no está en este archivo. Guárdelo allí.")} <a href="sanctuary.html" data-es="Ir al Santuario">Go to the Sanctuary</a></p></section><!-- moving:end -->')

def stamp_moving():
    """Put the notice on the pages that keep a visitor's work, or take it away, as data/site.json says."""
    address = json.loads((ROOT / "data" / "site.json").read_text(encoding="utf-8")).get("moving_to", "")
    for name in ("workspace.html", "teachers.html"):
        path = ROOT / name; text = path.read_text(encoding="utf-8")
        new = re.sub(r"<!-- moving:start -->.*?<!-- moving:end -->", "", text, flags=re.S)
        if address: new = new.replace('<main class="container" id="main">', '<main class="container" id="main">' + moving_notice(address, name), 1)
        if new != text: path.write_text(new, encoding="utf-8")

def page(title, desc, body, canonical):
    return f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e_(title)} | Our Atrocities</title><meta name="description" content="{e_(desc)}">
<link rel="canonical" href="{e_(canonical if canonical.startswith("http") else site_url() + canonical)}">
<style>body{{max-width:760px;margin:40px auto;padding:0 18px;font:17px/1.6 system-ui,sans-serif;background:#070707;color:#f1eae0}}a{{color:#e0a458}}h2{{font-size:15px;text-transform:uppercase;letter-spacing:.06em;color:#e0a458;margin-top:28px}}blockquote{{border-left:3px solid #e0a458;margin:12px 0;padding:6px 12px;background:#1c1a17}}.meta,.note{{color:#aba293;font-size:15px}}.banner{{background:#3a2a10;border:1px solid #7a5a20;padding:8px 12px;border-radius:8px}}</style>
<link rel="icon" href="../assets/img/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="../assets/img/favicon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="../assets/img/apple-touch-icon.png"><link rel="stylesheet" href="../assets/css/site-header.css?v={ASSET_V}">
</head><body>
{site_header("../")}
<p class="link-row"><a href="../atlas.html">&larr; Back to the map</a></p>
{body}
</body></html>
"""

def ref(ev, sid):
    ids = [s["id"] for s in ev.get("sources", [])]
    return f' <sup class="ref">[{ids.index(sid) + 1}]</sup>' if sid in ids else ""

VERDICTS = {"supported": "Supported by the source", "partly-supported": "Partly supported", "not-found": "Not found in the source"}

def claim_evidence_html(ev):
    """Sentence-level evidence (data/evidence/<id>.json) as a plain list, for readers without JavaScript."""
    path = ROOT / "data" / "evidence" / f"{ev['id']}.json"
    if not ev.get("claim_evidence") or not path.exists(): return []
    data = json.loads(path.read_text(encoding="utf-8"))
    srcs = {s["id"]: (i + 1, s) for i, s in enumerate(ev.get("sources", []))}
    out = ["<h2>Sentence by sentence evidence</h2>", f"<p class='note'>Each statement above with the passage of the source that supports it, checked {e_(data.get('checked'))}. Excerpts are copied word for word.</p><ol>"]
    for c in data.get("claims", []):
        text = re.sub(r"\s*\[s\d+\]", "", c["text"]).strip()
        items = []
        for x in c.get("evidence", []):
            n, s = srcs.get(x["source"], (None, {}))
            items.append(f"<blockquote>“{e_(x['excerpt'])}”<br><span class='note'>Source {n}: {e_(s.get('title'))}, {e_(x.get('locator'))}</span></blockquote>")
        note = f"<br><span class='note'>{e_(c['note'])}</span>" if c.get("note") else ""
        out.append(f"<li><p><b>{e_(text)}</b><br><span class='note'>{e_(VERDICTS.get(c.get('verdict'), ''))}</span>{note}</p>{''.join(items)}</li>")
    out.append("</ol>")
    return out

def describe(text, n=158):
    """Search description: whole sentences that fit, never a sentence cut off mid-way when avoidable."""
    text = re.sub(r"\s*\[s\d+\]", "", " ".join(str(text).split()))
    if len(text) <= n: return text
    out = ""
    for sent in re.split(r"(?<=[.!?])\s+", text):
        if len(out) + len(sent) + 1 > n: break
        out = (out + " " + sent).strip()
    return out or text[:n - 1].rsplit(" ", 1)[0] + "…"

def site_url():
    cfg = ROOT / "data" / "site.json"
    url = json.loads(cfg.read_text(encoding="utf-8")).get("base_url", "") if cfg.exists() else ""
    return url.rstrip("/") + "/" if url else ""

def og_image(base, oid):
    return f"{base}assets/og/{oid}.jpg" if (ROOT / "assets" / "og" / f"{oid}.jpg").exists() else f"{base}assets/og/site.jpg"

def seo_head(base, title, desc, path, image, kind="article", jsonld=None):
    url = base + path
    h = [f'<link rel="canonical" href="{e_(url)}">', f'<meta name="oa-site" content="{e_(base)}">',
         f'<meta property="og:type" content="{kind}">', '<meta property="og:site_name" content="Our Atrocities">',
         f'<meta property="og:title" content="{e_(title)}">', f'<meta property="og:description" content="{e_(desc)}">',
         f'<meta property="og:url" content="{e_(url)}">', f'<meta property="og:image" content="{e_(image)}">',
         '<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">',
         '<meta name="twitter:card" content="summary_large_image">', f'<meta name="twitter:title" content="{e_(title)}">',
         f'<meta name="twitter:description" content="{e_(desc)}">', f'<meta name="twitter:image" content="{e_(image)}">']
    if jsonld: h.append('<script type="application/ld+json">' + json.dumps(jsonld, ensure_ascii=False).replace("</", "<\\/") + '</script>')
    return "\n".join(h)

def write_timeline(base):
    """gaza-timeline.html: the timeline, map and yearly chart shared by the records in data/gaza-timeline.json."""
    import build_timeline
    title = "From the occupation to October 7 to Gaza"
    desc = "One timeline, a year-by-year map of the West Bank and a chart of settler attacks since 2006, with the source and last-checked date for every number."
    seo = seo_head(base, title, desc, "gaza-timeline.html", og_image(base, "west-bank-settler-violence"))
    return build_timeline.build(site_header("", "web.html"), seo, ASSET_V)

FOOTER = '<footer class="footer"><span>Our Atrocities · Independent, evidence-led public archive</span><nav aria-label="Footer"><a href="methodology.html">Methodology</a><a href="transparency.html">Transparency</a><a href="research.html">Research sources</a><a href="support.html">Support</a><a href="report.html">Report a mistake</a><a href="corrections.html">Corrections</a></nav></footer>'

def write_now(base):
    import build_now
    seo = seo_head(base, "Now: what is still happening", "What is still happening, which cases are in court and what comes next, with a date and a source for every update.", "now.html", f"{base}assets/og/site.jpg", "website")
    return build_now.write(site_header("", "now.html"), seo, ASSET_V)

def write_histories(base):
    import build_history
    seo = lambda title, desc, path: seo_head(base, title, desc, path, f"{base}assets/og/site.jpg", "website")
    return build_history.write({"header": site_header("../", "history/index.html"), "seo": seo, "version": ASSET_V})

def write_progress(base):
    import build_progress
    seo = seo_head(base, "Acts of Humanity", "What people did to stop harm, answer for it and protect each other, what those acts left undone, and a source for each.", "progress.html", f"{base}assets/og/site.jpg", "website")
    return build_progress.write(site_header("", "progress.html"), seo, ASSET_V)

def museum_context(base=None):
    base = base or site_url()
    return {"header": lambda root: site_header(root, "museum.html"), "seo": lambda title, desc, path: seo_head(base, title, desc, path, og_image(base, path.replace("/", "-").removesuffix(".html")), "website"),
            "version": ASSET_V, "footer": FOOTER}

def write_museum(base):
    import build_museum
    return build_museum.write(museum_context(base))

def observatory_context(base=None):
    return museum_context(base) | {"header": lambda root: site_header(root, "observatory.html")}

def write_observatory(base):
    import build_observatory
    return build_observatory.write(observatory_context(base))

def network_context(base=None):
    return museum_context(base) | {"header": lambda root: site_header(root, "web.html")}

def write_network(base):
    import build_network
    return build_network.write(network_context(base))

def write_people(base, people, by_id):
    """The personal profiles, the wall of names and the Human Cost jump menu."""
    import build_people
    return build_people.write({"header": site_header("", "people/index.html"), "footer": FOOTER, "base": base, "version": ASSET_V,
                               "seo_head": seo_head, "og_image": og_image, "describe": describe, "events": by_id, "people": people})

def write_cia(base):
    import build_cia
    seo = seo_head(base, "The CIA", build_cia.ABOUT, "cia.html", f"{base}assets/og/site.jpg", "website")
    return build_cia.write(site_header("", "power.html"), seo, FOOTER, ASSET_V)

def write_dhs(base):
    import build_dhs
    seo = seo_head(base, "Homeland Security and ICE", build_dhs.ABOUT, "dhs.html", f"{base}assets/og/site.jpg", "website")
    return build_dhs.write(site_header("", "power.html"), seo, FOOTER, ASSET_V)

def write_power(base):
    import build_power
    seo = seo_head(base, "Power and Accountability", "Who held power, what they did with it, and what happened to those responsible for documented harm. Every line links to its source.", "power.html", f"{base}assets/og/site.jpg", "website")
    return build_power.write(site_header("", "power.html"), seo, ASSET_V)

def write_government(base):
    import build_government
    seo = seo_head(base, "Who Runs the U.S. Government", build_government.DESCRIPTION, "government.html", f"{base}assets/og/site.jpg", "website")
    return build_government.write(site_header("", "power.html"), seo, ASSET_V)

def write_killers(base):
    import build_killers
    seo = lambda title, desc, path: seo_head(base, title, desc, path, og_image(base, path.replace("/", "-").removesuffix(".html").replace("serial-killers-", "case-")), "website" if path == "serial-killers.html" else "article")
    return build_killers.write(site_header("", "serial-killers.html"), seo, ASSET_V)

def write_belief(base):
    import build_belief
    image = lambda path: og_image(base, path.replace("/", "-").removesuffix(".html"))
    seo = lambda title, desc, path: seo_head(base, title, desc, path, image(path), "website" if path == "belief.html" else "article")
    return build_belief.write(site_header("", "belief.html"), seo, ASSET_V)

def write_sanctuary(base):
    import build_sanctuary
    seo = lambda title, desc, path: seo_head(base, title, desc, path, f"{base}assets/og/sanctuary.jpg", "website")
    return build_sanctuary.write(site_header("", "sanctuary.html"), seo, ASSET_V)

def write_sources(base):
    import build_sources
    seo = seo_head(base, "Research Sources", "Where our proof comes from, and where to look for yourself: archives, courts, testimony and datasets, and every website our records cite.", "research.html", f"{base}assets/og/site.jpg", "website")
    return build_sources.write(site_header("", "research.html"), seo, ASSET_V)

def write_about(base):
    import build_about
    seo = seo_head(base, "Our Mission", "Why Our Atrocities exists, the one standard it holds everyone to, what it has got wrong, and what it cannot tell you yet.", "about.html", f"{base}assets/og/site.jpg", "website")
    return build_about.write(site_header("", "about.html"), seo, ASSET_V)

def write_start(base, events, people):
    import build_start
    seo = seo_head(base, "Start Here", build_start.SAYS, "start.html", f"{base}assets/og/site.jpg", "website")
    return build_start.write(site_header("", "start.html"), seo, ASSET_V, START, events, people)

def write_mission(base):
    import build_mission
    seo = lambda title, desc, path: seo_head(base, title, desc, path, f"{base}assets/og/site.jpg", "website")
    return build_mission.write(lambda path: site_header("", path), seo, ASSET_V)

def write_compare(base):
    import build_compare
    seo = lambda title, desc, path: seo_head(base, title, desc, path, og_image(base, "amritsar-massacre-1919"), "website")
    return build_compare.write({"header": lambda root: site_header(root, "workspace.html"), "seo": seo, "version": ASSET_V})

def write_academy(base):
    import build_academy
    seo = lambda title, desc, path: seo_head(base, title, desc, path, f"{base}assets/og/site.jpg", "website")
    return build_academy.write({"header": lambda root: site_header(root, "academy.html"), "seo": seo, "version": ASSET_V})

def write_missions(base):
    import build_missions
    seo = lambda title, desc, path: seo_head(base, title, desc, path, f"{base}assets/og/site.jpg", "website")
    return build_missions.write({"header": lambda root: site_header(root, "academy.html"), "seo": seo, "version": ASSET_V})

def write_standards(base):
    import build_standards
    seo = lambda title, desc, path: seo_head(base, title, desc, path, f"{base}assets/og/site.jpg", "website")
    return build_standards.write({"header": lambda root: site_header(root, "methodology.html"), "seo": seo, "version": ASSET_V})

def write_places(base):
    import build_places
    from urllib.parse import quote
    seo = lambda title, desc, path: seo_head(base, title, desc, path, f"{base}assets/og/site.jpg", "website")
    return build_places.write({"header": lambda root: site_header(root, "atlas.html"), "seo": seo, "version": ASSET_V, "quote": quote})

def write_expeditions(base):
    import build_expeditions
    from urllib.parse import quote
    seo = lambda title, desc, path: seo_head(base, title, desc, path, f"{base}assets/og/site.jpg", "website")
    return build_expeditions.write({"header": lambda root: site_header(root, "atlas.html"), "seo": seo, "version": ASSET_V, "quote": quote})

def write_biographies(base):
    import build_biographies
    seo = lambda title, desc, path, kind: seo_head(base, title, desc, path, f"{base}assets/og/site.jpg", kind)
    return build_biographies.write({"header": site_header("", "biographies/index.html"), "footer": FOOTER, "seo": seo, "version": ASSET_V, "describe": describe})

def write_documents(base):
    import build_documents
    seo = lambda title, desc, path: seo_head(base, title, desc, path, f"{base}assets/og/site.jpg", "website")
    return build_documents.write({"header": lambda root: site_header(root, "documents.html"), "seo": seo, "version": ASSET_V})

def with_seo(page_html, base, title, path, desc, jsonld=None):
    head = "<!-- seo:start -->\n" + seo_head(base, title, desc, path, f"{base}assets/og/site.jpg", "website", jsonld) + "\n<!-- seo:end -->"
    out, n = re.subn(r"<!-- seo:start -->.*?<!-- seo:end -->", lambda m: head, page_html, count=1, flags=re.S)
    if not n: raise SystemExit(f"{path or 'index.html'} has lost its seo:start and seo:end markers")
    return out

def archive_stats(events):
    """The archive's totals, in one place: written to data/archive-stats.json for the Transparency page and stamped on the
    Evidence Vault's front page. Counts the sources current-patches.json adds, as every page that shows a record does."""
    patches = json.loads((ROOT / "data" / "current-patches.json").read_text(encoding="utf-8"))
    patches = patches.get("patches", patches)
    sources = []
    for e in events:
        own = e.get("sources") or []
        known = {s["id"] for s in own}
        patch = patches.get(e["id"])
        sources += own + [s for s in (patch.get("sources_add") or [] if isinstance(patch, dict) else []) if s["id"] not in known]
    stats = {"records": len(events), "published": sum(e.get("status") == "published" for e in events),
             "citations": len(sources), "archived_citations": sum(bool(s.get("archived_url")) for s in sources),
             "primary_citations": sum(s.get("tier") == 1 for s in sources)}
    (ROOT / "data" / "archive-stats.json").write_text(json.dumps(stats, indent=1) + "\n", encoding="utf-8")
    return stats

START = {}  # the parts of Start Here that vault_front has made

def vault_front(page_html, events, people):
    """Fill the Evidence Vault's page: its counts, the document of the day, its eras and the credits of the wall. What welcomes a visitor (the questions, the record of
    the day, the lesson and the person, from data/vault-front.json) goes to Start Here: it is kept in START for scripts/build_start.py."""
    read = lambda name: json.loads((ROOT / "data" / name).read_text(encoding="utf-8"))
    cfg, cards, media, tours = read("vault-front.json"), read("card-photos.json"), read("media.json")["events"], read("tours.json")
    by_id, folk = {e["id"]: e for e in events}, {p["id"]: p for p in people}
    bad = [i for i in cfg["records"] if by_id.get(i, {}).get("status") != "published"] + [q["finds"] for q in cfg["searches"] if by_id.get(q["finds"], {}).get("status") != "published"] + [p["id"] for p in cfg["people"] + cfg["human_cost"]["portraits"] if folk.get(p["id"], {}).get("status") != "published"]
    if bad: raise SystemExit("data/vault-front.json may only show published entries: " + ", ".join(bad))
    def photo(eid):
        card = cards["photos"].get(eid)
        if not card or eid in cards["skip"]: raise SystemExit(f"data/vault-front.json: {eid} has no photo cleared for cards")
        m = next(x for x in media[eid] if x["src"] == card["src"])
        x, y = card["focus"]
        img = f'<img src="assets/cards/{e_(eid)}.webp" alt="{e_(m["alt"])}" width="{card["w"]}" height="{card["h"]}" loading="lazy" style="object-position:{x:.0%} {y:.0%}">'
        return img, f'{e_(m.get("caption") or m["alt"])} <a href="{e_(m["link"])}" target="_blank" rel="noopener">{e_(m["credit"])}</a>'
    days = []
    for i in cfg["records"]:
        ev, (img, credit) = by_id[i], photo(i)
        src = ev.get("sources", [])
        first = sum(1 for s in src if s.get("tier") == 1)
        days.append(f'<article class="vault-day" hidden><figure><a href="events/{e_(i)}.html" tabindex="-1" aria-hidden="true">{img}</a><figcaption>{credit}</figcaption></figure>'
                    f'<div><p class="vault-when">{e_(ev["date"]["display"])}</p><h3><a href="events/{e_(i)}.html">{e_(ev["title"])}</a></h3><p>{e_(describe(ev["sections"]["what_happened"], 230))}</p>'
                    f'<p class="vault-proof">{len(src)} {"source" if len(src) == 1 else "sources"}, {first} primary {"record" if first == 1 else "records"}</p></div></article>')
    persons = []
    for c in cfg["people"]:
        p = folk[c["id"]]
        if c.get("photo_of"): img, credit = photo(c["photo_of"])
        else:
            m = portrait_of(p["id"])
            img, credit = f'<img src="{e_(c["photo"])}" alt="{e_(m["alt"])}" loading="lazy" style="object-position:{e_(c["focus"])}">', f'<a href="{e_(m["link"])}" target="_blank" rel="noopener">{e_(m["credit"])}</a>, {e_(m["license"])}'
        persons.append(f'<article class="vault-side vault-person" hidden>{img}<h3><a href="people/{e_(p["id"])}.html"><span data-es="Lee la historia de una persona">Read one person\'s story</span></a></h3>'
                       f'<p><b>{e_(p["name"])}.</b> {e_(p["role"])}.</p><p class="vault-credit">{credit}</p></article>')
    lesson = tours[cfg["lesson"]["id"]]
    img, credit = photo(cfg["lesson"]["photo_of"])
    stops = len(lesson["steps"])
    link = lambda x: f'<a href="{e_(x["link"])}" target="_blank" rel="noopener">{e_(x["credit"].rstrip("."))}</a>'
    papers, documents = read("web-documents.json"), []
    for name in dict.fromkeys(n for column in cfg["wall"]["columns"] for n in column):
        if name in papers: documents.append(f'<li>{e_(papers[name]["title"])}. {link(papers[name])}</li>')
        else: documents.append(f"<li>{photo(name)[1]}</li>")
    asked = [f'<li>{photo(q["finds"])[1]}</li>' for q in cfg["searches"]]
    faces = [(folk[f["id"]]["name"], portrait_of(f["id"])) for f in cfg["human_cost"]["portraits"]]
    licence = lambda m: f', <a href="{e_(m["license_url"])}" target="_blank" rel="noopener">{e_(m["license"])}</a>' if m.get("license_url") else f', {e_(m["license"].lower())}'
    stats = archive_stats(events)
    parts = {
        "counts": f'<b>{stats["records"]:,}</b> <span data-es="registros">records</span> · <b>{stats["citations"]:,}</b> <span data-es="citas de fuentes">source citations</span> · <b>{stats["primary_citations"]:,}</b> <span data-es="de fuentes primarias">from primary sources</span> · <b>{stats["published"]:,}</b> <span data-es="publicados">published</span> · <b>{stats["records"] - stats["published"]:,}</b> <span data-es="en revisión">under review</span>',
        "searches": "".join(f'<li><a href="index.html?q={quote(q["ask"])}" data-finds="{e_(q["finds"])}"><img src="assets/img/vault-ask/{e_(q["finds"])}.webp" alt="" width="176" height="176"><span data-es="{e_(q["es"])}">{e_(q["ask"])}</span></a></li>' for q in cfg["searches"]),
        "documents": "".join(dict.fromkeys(documents)),
        "kept": vault_kept(events),
        "papers": vault_papers(cfg["papers"]["list"], by_id),
        "human-cost": f'<b data-es="El costo humano.">Human Cost.</b> <span data-es="{sum(p["status"] == "published" for p in people)} historias publicadas de personas detrás de los registros.">{sum(p["status"] == "published" for p in people)} published life stories of the people behind the records.</span>',
        "faces": "".join(f"<li>{e_(n)}. {link(m)}{licence(m)}</li>" for n, m in faces),
        "days": "".join(days),
        "people": "".join(persons),
        "lesson": f'{img}<h3><a href="atlas.html#lesson={e_(cfg["lesson"]["id"])}"><span data-es="Haz una lección corta">Take a short lesson</span></a></h3><p><b>{e_(lesson["title"])}.</b> {stops} <span data-es="paradas en el globo, a tu ritmo.">stops on the globe, at your own pace.</span></p><p class="vault-credit">{credit}</p>',
    }
    START.update({k: parts.pop(k) for k in ("searches", "human-cost", "faces", "days", "people", "lesson")}, asked="".join(dict.fromkeys(asked)), photo=photo)
    for name, inner in parts.items():
        page_html, n = re.subn(rf"<!-- {name}:start -->.*?<!-- {name}:end -->", lambda m: f"<!-- {name}:start -->{inner}<!-- {name}:end -->", page_html, count=1, flags=re.S)
        if not n: raise SystemExit(f"index.html has lost its {name}:start and {name}:end markers")
    return page_html

# The same Settings button as the Atlas header, so it is there from the first paint.
SETTINGS_BUTTON = re.sub(r"icons\.svg\?v=\w+", f"icons.svg?v={menu.VERSION}", re.search(r'<button type="button" id="open-settings".*?</button>', (ROOT / "atlas.html").read_text(encoding="utf-8"), re.S).group(0))

def site_profiles(record):
    """Links to the Site Profiles of the places a record happened in."""
    here = [p for p in json.loads((ROOT / "data/atlas/places.json").read_text(encoding="utf-8"))["places"] if p["record"] == record and p.get("profile")]
    return "".join(f'<a class="record-go" href="{p["profile"]}"><svg class="ico" aria-hidden="true"><use href="assets/img/icons.svg?v={menu.VERSION}#place"/></svg><span data-es="{e_("El lugar: " + p["name"])}">{e_("The place: " + p["name"])}</span></a>' for p in here)

def comparisons(record):
    """Links to the Evidence Comparison Laboratory's pages on this record."""
    from build_compare import everything
    return "".join(f'<a class="record-go" href="compare/{x["id"]}.html"><svg class="ico" aria-hidden="true"><use href="assets/img/icons.svg?v={menu.VERSION}#compare"/></svg><span data-es="Comparar los relatos">Compare the accounts</span></a>' for x in everything() if x["record"] == record)

# A draft stays readable here, but search engines are asked not to list it until it is published.
NOINDEX = '<meta name="robots" content="noindex">'

def record_page(ev, base, desc, body, jsonld):
    """events/<id>.html: one record's reading page in the Evidence Vault. body comes from scripts/render_records.mjs."""
    path, v = f"events/{ev['id']}.html", f"?v={ASSET_V}"
    js = "".join(f'<script defer src="assets/js/{n}.js{v}"></script>' for n in ("shared-navigation", "research-tools", "accountability", "claim-evidence", "share-cards", "cite", "story", "web-kinds", "event-web"))
    css = "".join(f'<link rel="stylesheet" href="assets/css/{n}.css{v}">' for n in ("site", "institution", "accountability", "site-header", "record"))
    if 'class="record-timeline"' in body: css += f'<link rel="stylesheet" href="assets/css/gaza-timeline.css{v}">'
    evidence = "".join(claim_evidence_html(ev))
    from build_network import answers  # a person of the Historical Web in whose life this event stands
    if who := answers().get(f"event:{ev['id']}"): body += f'<p class="record-person"><a href="web/{who["id"]}.html"><span data-es="{e_("Parte de la vida de " + who["name"]["es"])}">{e_("Part of the life of " + who["name"]["en"])}</span></a></p>'
    if sites := site_profiles(ev["id"]) + comparisons(ev["id"]) + __import__("build_documents").links(ev["id"], menu.VERSION): body = body.replace('</div><div class="record-tools">', f'{sites}</div><div class="record-tools">', 1)
    if evidence: body = body.replace('<details class="oa-citation-coverage">', f'<noscript>{evidence}</noscript><details class="oa-citation-coverage">', 1)
    return f"""<!DOCTYPE html>
<html lang="en" class="oa-institution text-view record-page"><head>
<base href="../">
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e_(ev["title"])} | Our Atrocities</title>{NOINDEX if ev.get("status") == "review" else ""}<meta name="description" content="{e_(desc)}">
{seo_head(base, ev["title"], desc, path, og_image(base, ev["id"]), "article", jsonld)}
<link rel="icon" href="assets/img/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="assets/img/favicon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="assets/img/apple-touch-icon.png">{css}
<script src="assets/js/record.js{v}"></script><script src="assets/js/prefs.js{v}"></script>{js}
</head><body>
<a class="skip-link" href="{path}#story">Skip to the record</a>
{site_header("", "index.html", f'<span id="settings-slot">{SETTINGS_BUTTON}</span>')}
<main id="main" class="record-main">
{body}
</main>
<footer class="record-foot"><span>Our Atrocities · Independent, evidence-led public archive</span><nav aria-label="Footer"><a href="methodology.html">Methodology</a><a href="transparency.html">Transparency</a><a href="research.html">Research sources</a><a href="support.html">Donate</a><a href="https://github.com/joshuadeworden-warthrone/Our-Atrocities/issues/new?template=suggest-event.yml">Suggest an event</a></nav></footer>
</body></html>
"""

# The same six periods as the Period filter (periodHas in assets/js/research-ui.js).
PERIODS = [("ancient", -99999, 1499, "Before 1500", "Antes de 1500"), ("early", 1500, 1799, "1500 to 1799", "1500 a 1799"), ("1800", 1800, 1899, "1800 to 1899", "1800 a 1899"),
           ("1900", 1900, 1945, "1900 to 1945", "1900 a 1945"), ("cold", 1946, 1991, "1946 to 1991", "1946 a 1991"), ("modern", 1992, 99999, "1992 to today", "1992 a hoy")]

def vault_papers(chosen, by_id):
    """In the Vault, between Theia and the collections: a real document, another one each day. The line that matters is marked on the page itself."""
    from build_vault_wall import paper_box
    both = lambda en, sp, tag="span", more="": f'<{tag}{more} data-es="{e_(sp)}">{e_(en)}</{tag}>'
    out = []
    for p in chosen:
        d = json.loads((ROOT / f"data/documents/{p['id']}.json").read_text(encoding="utf-8"))
        if by_id.get(d["record"], {}).get("status") != "published": raise SystemExit(f"data/vault-front.json: the record of {p['id']} is not published")
        page, _, marks = paper_box(p)
        text = " ".join(l["t"] for l in page["lines"][p["lines"][0]:p["lines"][1] + 1])
        plain = lambda s: re.sub(r"[^a-z0-9]+", " ", s.lower()).strip()
        if not p.get("translated") and plain(p["says"]) not in plain(text): raise SystemExit(f"data/vault-front.json: {p['id']} does not say {p['says']!r} in the marked lines: {text!r}")
        marked = "".join(f'<i style="left:{x:.1f}%;top:{y:.1f}%;width:{w:.1f}%;height:{h:.1f}%"></i>' for x, y, w, h in marks)
        alt = {"en": f"Part of the page: {d['title']['en']}. The line that is marked is quoted beside it.", "es": f"Parte de la página: {d['title']['es']}. La línea marcada se cita al lado."}
        out.append(f'<article class="vault-paper-day" hidden><figure><div class="vault-paper-page"><img src="assets/img/vault-paper/{e_(p["id"])}.webp" alt="{e_(alt["en"])}" data-es-alt="{e_(alt["es"])}" width="1280" height="545" loading="lazy">{marked}</div>'
                   f'<figcaption><a href="{e_(d["url"])}" target="_blank" rel="noopener">{both(d["holder"]["name"], d["holder"]["name_es"])}</a></figcaption></figure>'
                   f'<div><blockquote>{both("“" + p["says"] + "”", "«" + p["es"] + "»", "p")}</blockquote>'
                   f'<p class="vault-paper-who">{both(d["who"]["en"], d["who"]["es"])}. {both(d["date"]["en"], d["date"]["es"])}.{" " + both("Our translation from the German.", "Traducción nuestra del alemán.") if p.get("translated") else ""}</p>{both(d["why"]["en"], d["why"]["es"], "p")}'
                   f'<p class="vault-paper-go"><a class="btn primary" href="events/{e_(d["record"])}.html">{both("See the record it helps prove", "Ver el registro que ayuda a probar")}</a><a class="btn" href="documents/{e_(p["id"])}.html">{both("Read the whole document", "Leer el documento completo")}</a></p></div></article>')
    return (f'<section class="vault-paper" aria-labelledby="paper-h">{both("Today’s document", "El documento de hoy", "h2", " id=" + chr(34) + "paper-h" + chr(34))}{"".join(out)}</section>'
            "<script>(function(){var all=document.querySelectorAll('.vault-paper-day');all[Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5)%all.length].hidden=false;})();</script>"
            "<noscript><style>.vault-paper-day:first-of-type{display:grid!important}</style></noscript>")

def vault_kept(events):
    """In the Vault: the records by era, beside the themes."""
    both = lambda en, sp: f'<span data-es="{e_(sp)}">{e_(en)}</span>'
    eras = "".join(f'<li><a href="index.html?period={k}" data-era="{k}">{both(en, sp)}<small>{sum(lo <= year(e) <= hi for e in events)}</small></a></li>' for k, lo, hi, en, sp in PERIODS)
    return (f'<section class="vault-kept" id="eras" aria-labelledby="eras-h"><h3 id="eras-h">{both("By era", "Por época")}</h3><ul class="vault-eras">{eras}</ul>'
        f'<p class="vault-eras-all"><a class="btn" href="events/index.html">{both("Every record in one plain list", "Todos los registros en una lista simple")}</a> <a class="btn" href="history/index.html">{both("Country histories", "Historias por país")}</a></p></section>')

def index_body(events):
    """All events grouped by era, then by how the U.S. relates to them; good actions listed last."""
    row = lambda ev: f"<li><a href='{e_(ev['id'])}.html'>{e_(ev['title'])}</a> <span class='note'>{e_(ev['date']['display'])}</span></li>"
    good = [e for e in events if e.get("kind") in ("good", "positive")]
    rest = sorted([e for e in events if e not in good], key=year)
    counts = {k: sum(1 for e in rest if (e.get("us_role") or {}).get("bucket") == k) for k in US_ROLES}
    b = ["<h1>All events</h1><p class='link-row'><a href='../index.html'>Open the Evidence Vault</a></p>", "<p class='note'>" + " · ".join(f"{e_(v)}: {counts[k]}" for k, v in US_ROLES.items()) + "</p>",
         "<p class='link-row'>" + " ".join(f"<a href='#era-{i}'>{e_(n)}</a>" for i, (_, _, n) in enumerate(ERAS)) + " <a href='#good'>The good</a></p>"]
    for i, (lo, hi, name) in enumerate(ERAS):
        evs = [e for e in rest if lo <= year(e) <= hi]
        if not evs: continue
        b.append(f"<h2 id='era-{i}'>{e_(name)} ({len(evs)})</h2>")
        for k, label in list(US_ROLES.items()) + [("", "U.S. relationship not yet set")]:
            grp = [e for e in evs if (e.get("us_role") or {}).get("bucket", "") == k]
            if grp: b.append(f"<h3>{e_(label)}</h3><ul class='all-events'>" + "".join(row(e) for e in grp) + "</ul>")
    if good:
        b.append(f"<h2 id='good'>The good ({len(good)})</h2><ul class='all-events'>" + "".join(row(e) for e in sorted(good, key=year)) + "</ul>")
    return "\n".join(b)

def last_change(x):
    """The day a record last changed, from its change log. The day it was last checked is not a change."""
    return max([c.get("date", "") for c in x.get("changelog") or []] or [""])

def cite_button(title, path, date=""):
    return f'<p class="cite-row"><button type="button" class="btn" data-cite-title="{e_(title)}" data-cite-path="{e_(path)}" data-cite-date="{e_(date)}">Cite this page</button></p>'

def hist_page(title, desc, body, canonical, root="../", script="", dated=""):
    """The page of a leader or public figure, in the site's research design (same header, fonts and colours as the Library and Collections)."""
    return f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e_(title)} | Our Atrocities</title><meta name="description" content="{e_(desc)}">
<link rel="canonical" href="{e_(site_url() + canonical)}">
<meta property="og:title" content="{e_(title)}"><meta property="og:description" content="{e_(desc)}"><meta property="og:type" content="article">
<link rel="icon" href="{root}assets/img/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="{root}assets/img/favicon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="{root}assets/img/apple-touch-icon.png"><link rel="stylesheet" href="{root}assets/css/research.css?v={ASSET_V}"><link rel="stylesheet" href="{root}assets/css/history.css?v={ASSET_V}">
</head><body class="history-page">
<a class="skip" href="#main">Skip to content</a>
{site_header(root)}
<main class="container" id="main">
{body}{cite_button(title, canonical, dated)}
</main>
<footer class="footer"><span>Our Atrocities · Independent, evidence-led public archive</span><nav aria-label="Footer"><a href="{root}methodology.html">Methodology</a><a href="{root}transparency.html">Transparency</a><a href="{root}research.html">Research sources</a><a href="{root}support.html">Support</a><a href="{root}report.html">Report a mistake</a><a href="{root}corrections.html">Corrections</a></nav></footer>
<script defer src="{root}assets/js/shared-navigation.js?v={ASSET_V}"></script><script defer src="{root}assets/js/cite.js?v={ASSET_V}"></script>{script}
</body></html>
"""

def ordinal(n):
    return f"{n}{'th' if 10 <= n % 100 <= 20 else {1: 'st', 2: 'nd', 3: 'rd'}.get(n % 10, 'th')}"

def term_ranges(term):
    out = []
    for part in str(term).split(','):
        ys = re.findall(r'\d{4}', part)
        if ys:
            out.append((int(ys[0]), int(ys[1]) if len(ys) > 1 else (2026 if part.strip().endswith('–') else int(ys[0]))))
    return out

GOOD_IDS = set()

def in_office_events(l, by_id):
    """Map records that began while this president was in office, where the U.S. acted, backed it, or it happened in the U.S."""
    rngs = term_ranges(l.get('term', ''))
    out = []
    for e in by_id.values():
        y = year(e)
        if y is None or not any(a <= y <= b for a, b in rngs) or e.get('evidence_strength') in ('unproven', 'disproven'):
            continue
        us_here = 'United States' in str((e.get('location') or {}).get('country', ''))
        bucket = (e.get('us_role') or {}).get('bucket')
        if e['id'] in GOOD_IDS:
            if us_here or any(r.get('party') == 'United States' for r in e.get('responsible', [])):
                out.append((y, e, 'good'))
        elif bucket in ('perpetrated', 'backed') or (us_here and bucket in (None, 'none')):
            prim = e['type']['primary']
            out.append((y, e, 'protest' if prim == 'protest-resistance' else 'justice' if prim == 'justice-accountability' else 'harm'))
    return sorted(out, key=lambda t: (t[0], t[1]['title']))

_PORTRAITS = None
# kind -> (eyebrow on the person page, People index anchor, breadcrumb label)
KIND_LABEL = {"figure": ("Political figure", "figures", "Political figures"), "justice": ("Supreme Court justice", "justices", "Supreme Court justices"),
              "cabinet": ("Cabinet member and official", "officials", "Cabinet and officials"), "world": ("World leader", "world", "World leaders")}
_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]

def fmt_date(d):
    try:
        y, m, dd = d.split("-")
        return f"{_MONTHS[int(m) - 1]} {int(dd)}, {y}"
    except Exception:
        return d

def portrait_of(pid):
    global _PORTRAITS
    if _PORTRAITS is None:
        f = ROOT / "data" / "portraits.json"
        _PORTRAITS = json.loads(f.read_text(encoding="utf-8")) if f.exists() else {}
    return _PORTRAITS.get(pid)

_PEOPLE_TAGS = None
# Line references: b2 is the third line of The bad. The rule for bad or faults is docs/evidence-standard.md, section 14.
LINE_PART = {"g": "good", "b": "bad", "f": "faults", "d": "disputed"}
def people_tags():
    """data/people-tags.json, checked: every tag on a person must point to a real line on their page or a listed source."""
    global _PEOPLE_TAGS
    if _PEOPLE_TAGS is None:
        path = ROOT / "data" / "people-tags.json"
        _PEOPLE_TAGS = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {"groups": [], "assign": {}, "sources": {}}
        leaders = {l["id"]: l for l in json.loads((ROOT / "data" / "leaders.json").read_text(encoding="utf-8"))["leaders"]}
        known = {t["id"] for g in _PEOPLE_TAGS["groups"] for t in g["tags"]}
        bad = []
        for pid, tags in _PEOPLE_TAGS["assign"].items():
            for tag, refs in tags.items():
                if pid not in leaders or tag not in known or not refs:
                    bad.append(f"{pid}/{tag}")
                    continue
                for r in refs:
                    if r.startswith("src:"):
                        ok = r[4:] in _PEOPLE_TAGS["sources"]
                    else:
                        lst = leaders[pid].get(LINE_PART.get(r[:1], ""), [])
                        ok = r[1:].isdigit() and int(r[1:]) < len(lst)
                    if not ok:
                        bad.append(f"{pid}/{tag}/{r}")
        if bad:
            raise SystemExit("data/people-tags.json points to missing lines or sources: " + ", ".join(bad))
    return _PEOPLE_TAGS

def leader_tags(l):
    """'Filed under' chips on a leader page; each links to the People filter and names the line or source behind it."""
    T = people_tags()
    mine = T["assign"].get(l["id"], {})
    if not mine:
        return ""
    label = {t["id"]: (t["label"], g["id"]) for g in T["groups"] for t in g["tags"]}
    order = [t["id"] for g in T["groups"] for t in g["tags"] if t["id"] in mine]
    def why(r):
        if r.startswith("src:"):
            s = T["sources"][r[4:]]
            return f"Source: {s['title']} ({s['publisher']})"
        it = l[LINE_PART[r[0]]][int(r[1:])]
        return "From this page: " + it["text"]
    chips = []
    for tid in order:
        r = mine[tid][0]
        tip = e_(why(r))
        ref = f" <a class='small' href='#line-{e_(r)}' aria-label='See the line behind {e_(label[tid][0])}'>see line</a>" if not r.startswith("src:") else f" <a class='small' href='{e_(T['sources'][r[4:]]['url'])}' rel='noopener'>source</a>"
        chips.append(f"<span><a class='tag-chip{' milestone' if label[tid][1] == 'milestones' else ''}' href='../power.html?tag={e_(tid)}' title='{tip}'>{e_(label[tid][0])}</a>{ref}</span>")
    return "<div class='leader-tags'><span class='small'>Filed under</span>" + "".join(chips) + "</div>"

def leader_body(l, by_id, prev=None, nxt=None):
    """people/<id>.html for a president or political figure: the good, the bad, criticism and faults, and what is disputed, each line cited."""
    num = {s["id"]: i + 1 for i, s in enumerate(l.get("sources", []))}
    def cite(ids):
        return "".join(f"<sup><a href='#src-{num[i]}' aria-label='Source {num[i]}'>[{num[i]}]</a></sup>" for i in ids if i in num)
    def recs(ids):
        links = [f"<a href='../events/{e_(r)}.html'>{e_(by_id[r]['title'])}</a>" for r in ids or [] if r in by_id]
        return f"<span class='ledger-records'>On the map: {', '.join(links)}</span>" if links else ""
    def mark(it):
        c = it.get("check") or {}
        if c.get("status") == "confirmed":
            return f"<span class='ledger-check' title='Checked against the source on {e_(c.get('date', ''))}'>✓ checked</span>"
        if c.get("status") == "unconfirmed":
            return "<span class='ledger-check open'>not yet confirmed</span>"
        return ""
    def ledger(items, empty, pre=""):
        if not items:
            return f"<p class='muted ledger-empty'>{empty}</p>"
        return "<ul class='ledger-list'>" + "".join(f"<li id='line-{pre}{i}'><span>{e_(it['text'])}{cite(it.get('sources', []))}{mark(it)}</span>{recs(it.get('records'))}</li>" for i, it in enumerate(items)) + "</ul>"
    pres = l.get("kind") == "president"
    if pres:
        eyebrow = " and ".join(ordinal(n) for n in l.get("number", [])) + " President of the United States"
        meta = [l.get("term", ""), l.get("party", ""), l.get("life", "")]
    else:
        eyebrow = "Spoke up for rights" if l.get("spoke_up") else KIND_LABEL.get(l.get("kind"), ("Political figure", ""))[0]
        meta = [l.get("office", ""), l.get("country", "") if l.get("kind") == "world" else "", l.get("life", "")]
    st = "Published" if l.get("status") == "published" else "Under review"
    g, b, f, d = l.get("good", []), l.get("bad", []), l.get("faults", []), l.get("disputed", [])
    pm = portrait_of(l["id"])
    fig = ""
    if pm:
        src = pm["src"] if pm["src"].startswith("http") else "../" + pm["src"]
        lic = f"<a href='{e_(pm['license_url'])}'>{e_(pm['license'])}</a>" if pm.get("license_url") else e_(pm.get("license", ""))
        fig = (f"<figure class='leader-portrait'><img src='{e_(src)}' alt='{e_(pm.get('alt', ''))}' width='280' loading='eager' referrerpolicy='no-referrer'>"
               f"<figcaption><a href='{e_(pm.get('link', ''))}' rel='noopener'>{e_(pm.get('credit', ''))}</a> · {lic}</figcaption></figure>")
    # People who spoke up live on Human Cost; everyone who held power lives on Power and Accountability.
    home, home_name = ("index.html", "Human Cost") if l.get("spoke_up") else ("../power.html", "Power and Accountability")
    anchor, group_name = ("voices", "Those who spoke up") if l.get("spoke_up") else ("presidents", "Presidents") if pres else KIND_LABEL.get(l.get("kind"), KIND_LABEL["figure"])[1:]
    out = [f"<nav class='hist-crumbs' aria-label='Breadcrumb'><a href='{home}'>{home_name}</a><span aria-hidden='true'>›</span><a href='{home}#{anchor}'>{group_name}</a><span aria-hidden='true'>›</span><span aria-current='page'>{e_(l['name'])}</span></nav>",
           f"<section class='hist-hero leader-hero{' has-portrait' if pm else ''}'>{fig}<span class='eyebrow'>{e_(eyebrow)}</span><h1>{e_(l['name'])}</h1>"
           f"<p class='leader-meta'>{' · '.join(e_(m) for m in meta if m)}</p><p class='hist-summary'>{e_(l.get('summary', ''))}</p>"
           f"<div class='hist-bar'><dl class='hist-stats'><div><dt>good</dt><dd>{len(g)}</dd></div><div><dt>bad</dt><dd>{len(b)}</dd></div>{f'<div><dt>criticism and faults</dt><dd>{len(f)}</dd></div>' if f else ''}<div><dt>disputed</dt><dd>{len(d)}</dd></div></dl>"
           f"<span class='chip {'published' if st == 'Published' else 'review'}'>{st}</span></div>{leader_tags(l)}</section>",
           "<p class='leader-method muted'>Good and bad sort documented actions by their effect on people's lives and rights, under our <a href='../methodology.html'>evidence standard</a>. <a href='../methodology.html#bad-or-faults'>The bad</a> is kept for serious harm or abuse of power, and everything milder goes under Criticism and faults, by one rule for everyone. They are not a party verdict, and a long list on either side does not make someone a hero or a villain. Every line cites its source; lines linked to the map open the full record.</p>",
           *([f"<section class='leader-quotes' aria-labelledby='h-words'><h2 id='h-words'>In their own words</h2>" + "".join(f"<figure class='leader-quote'><blockquote><p>{e_(q['text'])}</p></blockquote><figcaption>{e_(q.get('occasion', ''))}, {e_(fmt_date(q.get('date', '')))}{cite(q.get('sources', []))}</figcaption></figure>" for q in l.get('quotes', [])) + "</section>"] if l.get("quotes") else []),
           "<div class='ledger'>",
           f"<section class='ledger-col ledger-good' id='good' aria-labelledby='h-good'><h2 id='h-good'>The good</h2>{ledger(g, 'Nothing recorded yet.', 'g')}</section>",
           f"<section class='ledger-col ledger-bad' id='bad' aria-labelledby='h-bad'><h2 id='h-bad'>The bad</h2>{ledger(b, 'No serious harm found in our sources so far.', 'b')}</section>",
           "</div>"]
    if f:
        out.append(f"<section class='ledger-col ledger-faults' id='faults' aria-labelledby='h-faults'><h2 id='h-faults'>Criticism and faults</h2><p class='muted'>Milder than serious harm or abuse of power: personal failings, policies that went badly, charges that did not end in a finding, and what critics objected to.</p>{ledger(f, '', 'f')}</section>")
    if d:
        out.append(f"<section class='hist-section' id='disputed'><div class='hist-section-head'><h2>Disputed or unresolved</h2><p class='muted'>Where the record is contested.</p></div>{ledger(d, '', 'd')}</section>")
    if pres:
        tl = in_office_events(l, by_id)
        if tl:
            out.append(f"<section class='hist-section' id='timeline'><div class='hist-section-head'><h2>On the map during their presidency</h2><p class='muted'>{len(tl)} records that began while they were in office, where the U.S. acted or backed it, or that happened in the U.S. Not every one was the president's decision.</p></div><ol class='leader-timeline'>"
                       + "".join(f"<li class='{k}'><span class='lt-year'>{y}</span><a href='../events/{e_(e['id'])}.html'>{e_(e['title'])}</a><span class='lt-kind'>{ {'good': 'Acts of Humanity', 'protest': 'Protest', 'justice': 'Accountability'}.get(k, 'Harm') }</span></li>" for y, e, k in tl) + "</ol></section>")
    rel = [r for r in l.get("records", []) if r in by_id]
    if rel:
        out.append("<section class='hist-section' id='records'><div class='hist-section-head'><h2>Related records on the map</h2></div><ul class='ledger-list'>"
                   + "".join(f"<li><a href='../events/{e_(r)}.html'>{e_(by_id[r]['title'])}</a></li>" for r in rel) + "</ul></section>")
    out.append("<section class='hist-section' id='sources'><div class='hist-section-head'><h2>Sources</h2><p class='muted'>Read the originals. Tiers follow our <a href='../methodology.html'>evidence standard</a>.</p></div><ol class='hist-sources'>")
    for s in l.get("sources", []):
        chk = f"Checked {e_(s['checked'])}" if s.get("checked") else "Not yet checked"
        out.append(f"<li id='src-{num[s['id']]}'><a href='{e_(s['url'])}' rel='noopener'>{e_(s['title'])}</a><span>{e_(s.get('publisher', ''))}</span>"
                   f"<span class='hist-src-meta'><span class='chip'>{e_(TIERS.get(s.get('tier'), 'Source'))}</span>{chk}</span></li>")
    out.append("</ol></section>")
    if prev or nxt:
        out.append("<nav class='hist-pager' aria-label='More people'>"
                   + (f"<a href='{e_(prev['id'])}.html'><small>Previous</small>{e_(prev['name'])}</a>" if prev else "<span></span>")
                   + f"<a href='{home}#{anchor}' class='hist-all'>All: {group_name}</a>"
                   + (f"<a href='{e_(nxt['id'])}.html' class='next'><small>Next</small>{e_(nxt['name'])}</a>" if nxt else "<span></span>") + "</nav>")
    out.append("<p class='hist-note muted'>Spotted an error or something missing? <a href='../report.html'>Tell us</a>.</p>")
    return "\n".join(out)

def main():
    events = json.loads((ROOT / "data" / "events.json").read_text(encoding="utf-8"))
    check_came_out(events if isinstance(events, list) else events["events"])
    expansion_path = ROOT / "data" / "expansion.json"
    if expansion_path.exists():
        ids = {e["id"] for e in events}
        events += [e for e in json.loads(expansion_path.read_text(encoding="utf-8")) if e["id"] not in ids]
    good_path = ROOT / "data" / "good.json"
    if good_path.exists():
        g = json.loads(good_path.read_text(encoding="utf-8"))
        ids = {e["id"] for e in events}
        events += [e for e in (g if isinstance(g, list) else g.get("events", [])) if e["id"] not in ids]
    people_path = ROOT / "data" / "people.json"
    people = json.loads(people_path.read_text(encoding="utf-8")).get("people", []) if people_path.exists() else []
    base = site_url()
    import build_care, build_icons
    print("Wrote data/care.json: %d graphic pictures, %d hardest pages" % build_care.write(events))
    build_icons.write(); print(f"Wrote data/control-center.json: {menu.write(events)} destinations")
    stamp_menus()
    stamp_moving()
    import build_events_list
    print(f"Wrote data/events-list.json: {build_events_list.write() // 1024} KB")
    import build_atlas_research
    build_atlas_research.main()
    # index.html is the Evidence Vault (the home page). atlas.html is the globe.
    atlas_path = ROOT / "atlas.html"
    atlas_html = re.sub(r"<!-- row:start -->.*?<!-- row:end -->", lambda m: main_row("", "atlas.html"), atlas_path.read_text(encoding="utf-8"), count=1, flags=re.S)
    atlas_html = re.sub(r"<!-- nav:start -->.*?<!-- nav:end -->", lambda m: f"<!-- nav:start -->{atlas_nav()}<!-- nav:end -->", atlas_html, count=1, flags=re.S)
    template = with_seo(atlas_html, base, "Atlas of Humanity: a documented world map", "atlas.html",
                        "A free public 3D globe of documented atrocities, war crimes, covert programs and the good governments did, with every claim linked to its source.")
    template = re.sub(r"icons\.svg\?v=\w+", f"icons.svg?v={menu.VERSION}", template)
    atlas_path.write_text(template, encoding="utf-8")
    home_path = ROOT / "index.html"
    home = with_seo(home_path.read_text(encoding="utf-8"), base, "Our Atrocities: documented history, with the evidence", "",
                    "A free public archive of documented atrocities, war crimes, covert programs and acts of repair. Search the records, read the sources and see what is still disputed.",
                    {"@context": "https://schema.org", "@type": "WebSite", "name": "Our Atrocities", "url": base})
    home_path.write_text(vault_front(home, events, people), encoding="utf-8")
    OUT.mkdir(exist_ok=True)
    by_id = {e["id"]: e for e in events}
    # The web and its short lists come first: each record page says how the record connects.
    import build_web
    web = build_web.build()
    topics = build_web.build_topics()
    import build_web_front
    build_web_front.write(topics, web)
    build_web.write_near(web, topics)
    build_web.write_lessons(web, topics)
    print(f"Wrote data/web.json: {len(web['nodes'])} entries, {len(web['links'])} links")
    from build_sanctuary import flame, remembered
    flame(); lit = remembered()  # which records a candle can be lit for
    bodies = json.loads(subprocess.run(["node", str(ROOT / "scripts" / "render_records.mjs")], capture_output=True, check=True, encoding="utf-8").stdout)
    for ev in events:
        desc = describe(ev.get("summary") or (ev.get("record") or {}).get("description") or ev.get("sections", {}).get("what_happened") or ev["title"])
        ld = {"@context": "https://schema.org", "@type": "Article", "headline": ev["title"], "description": desc,
              "dateModified": ev.get("last_checked"), "about": {"@type": "Event", "name": ev["title"], "startDate": str(ev["date"].get("start")),
              "location": {"@type": "Place", "name": ev["location"].get("name")}}, "image": og_image(base, ev["id"])}
        (OUT / f"{ev['id']}.html").write_text(record_page(ev, base, desc, bodies[ev["id"]].replace('<span>Verify this</span></a></div>', '<span>Verify this</span></a>' + (f'<a class="record-go" href="sanctuary.html#flame=event:{e_(ev["id"])}">{menu.ico("stolen", "")}<span>Light a candle</span></a>' if ev["id"] in lit else '') + '</div>', 1), ld), encoding="utf-8")
    pdir = ROOT / "people"; pdir.mkdir(exist_ok=True)
    GOOD_IDS.update(e["id"] for e in (g if isinstance(g, list) else g.get("events", []))) if good_path.exists() else None
    leaders_path = ROOT / "data" / "leaders.json"
    leaders = json.loads(leaders_path.read_text(encoding="utf-8")).get("leaders", []) if leaders_path.exists() else []
    for kind in ("president", "voice", "figure", "justice", "cabinet", "world"):
        group = [l for l in leaders if ("voice" if l.get("spoke_up") else l.get("kind")) == kind]
        group.sort(key=(lambda l: l["number"][0]) if kind == "president" else (lambda l: l["name"].split()[-1]))
        for i, l in enumerate(group):
            title = l["name"] + (": the good and the bad of a presidency" if kind == "president" else ": the good and the bad")
            (pdir / f"{l['id']}.html").write_text(hist_page(title, describe(l.get("summary", l["name"])), leader_body(l, by_id, group[i-1] if i else None, group[i+1] if i + 1 < len(group) else None), f"people/{l['id']}.html", dated=last_change(l)), encoding="utf-8")
    histories = write_histories(base)
    killers = write_killers(base)
    belief = write_belief(base)
    (OUT / "index.html").write_text(page("All events", "Every documented event on the Our Atrocities map, by era and by U.S. relationship.", index_body(events), "events/index.html"), encoding="utf-8")
    urls = [base] + [f"{base}events/{e['id']}.html" for e in events if e.get("status") != "review"] + [f"{base}people/{p['id']}.html" for p in people + leaders] + [f"{base}events/index.html", f"{base}research.html", f"{base}report.html", f"{base}corrections.html", f"{base}gaza-timeline.html", f"{base}about.html", f"{base}start.html", f"{base}support.html", f"{base}guardians.html", f"{base}give-to-humanity.html", f"{base}funding.html", f"{base}places/hiroshima.html", f"{base}places/nagasaki.html", f"{base}expeditions/the-road-to-the-bomb.html", f"{base}atlas.html", f"{base}web.html", f"{base}people/index.html", f"{base}power.html", f"{base}government.html", f"{base}cia.html", f"{base}dhs.html", f"{base}people/names.html", f"{base}transparency.html", f"{base}methodology.html", f"{base}now.html", f"{base}sky-laboratory.html", f"{base}celestial-globe.html", f"{base}progress.html", f"{base}workspace.html", f"{base}teachers.html", f"{base}glossary.html", f"{base}source.html", f"{base}sanctuary.html", f"{base}museum.html", f"{base}observatory.html", f"{base}sky-through-time.html", f"{base}sky-and-power.html", f"{base}sky-lessons.html", f"{base}two-skies.html", f"{base}sacred-sky.html", f"{base}age-of-discovery.html", f"{base}beyond-earth.html", f"{base}celestial-sanctuary.html", f"{base}celestial-codex.html"] + [base + path for path in __import__("build_academy").paths()] + [base + path for path in __import__("build_missions").paths()] + [base + path for path in __import__("build_standards").paths()] + [base + path for path in __import__("build_compare").paths()] + [base + path for path in __import__("build_documents").paths()] + [base + path for path in __import__("build_biographies").paths()] + [f"{base}codex/{p.stem}.html" for p in sorted((ROOT / "codex").glob("*.html"))] + [f"{base}museum/{p.stem}.html" for p in sorted((ROOT / "data/museum").glob("*.json"))] + [f"{base}web/{p.stem}.html" for p in sorted((ROOT / "data/network").glob("*.json"))] + [base + path for path in histories + killers + belief]
    (ROOT / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
        "".join(f"  <url><loc>{e_(u)}</loc></url>\n" for u in urls) + "</urlset>\n", encoding="utf-8")
    (ROOT / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {base}sitemap.xml\n", encoding="utf-8")
    print(f"Wrote {len(events)} event pages, {len(people)} people pages, {len(leaders)} leader pages and sitemap.xml")
    import build_corrections
    print(f"Wrote corrections.html: {build_corrections.build()} corrections")
    print(f"Wrote gaza-timeline.html: {write_timeline(base)} events")
    print(f"Wrote now.html: {write_now(base)} developing records")
    print(f"Wrote progress.html: {write_progress(base)} acts")
    museum = [f["id"] for f in write_museum(base)]; print(f"Wrote museum.html and {len(museum)} exhibition")
    print(f"Wrote observatory.html with {len(write_observatory(base))} moments")
    print(f"Wrote web/: {len(write_network(base))} subjects")  # after every part it links to
    print(f"Wrote people/: {len(people)} profiles, {write_people(base, people, by_id)} of them full, and the wall of names")
    print(f"Wrote government.html: {write_government(base)} sources")  # before power.html, which links to it
    print(f"Wrote power.html: {write_power(base)} people")
    print(f"Wrote cia.html: {write_cia(base)} sources")
    print(f"Wrote dhs.html: {write_dhs(base)} sources")
    print(f"Wrote history/: {len(histories)} country and state histories")
    print(f"Wrote serial-killers.html and {len(killers) - 1} case pages")
    print(f"Wrote belief.html and {len(belief) - 1} pages under it")
    things, rituals = write_sanctuary(base)
    print(f"Wrote sanctuary.html: the history of {things} things on the altar and {rituals} guided practices")
    print(f"Wrote research.html: {write_sources(base)} places we cite")
    print(f"Wrote about.html: {write_about(base)} translated lines")
    print(f"Wrote start.html: {write_start(base, events, people)} translated lines")
    print(f"Wrote support.html, guardians.html, give-to-humanity.html and funding.html: {write_mission(base)} pages")
    print(f"Wrote the Historical Literacy Academy: {len(write_academy(base))} pages")
    print(f"Wrote Preservation Missions: {len(write_missions(base))} pages")
    print(f"Wrote the public standards: {len(write_standards(base))} page")
    print(f"Wrote compare/: {len(write_compare(base))} evidence comparisons")
    print(f"Wrote the Historical Expeditions: {len(write_expeditions(base))} pages")
    print(f"Wrote the Site Profiles: {len(write_places(base))} pages")
    print(f"Wrote the Historical Document Reader: {len(write_documents(base))} pages")
    print(f"Wrote biographies/: {len(write_biographies(base))} pages")
    import build_theia_index
    n, m, size = build_theia_index.build()
    print(f"Wrote data/theia-index.json: {n} entries, {m} personal stories, {size // 1024} KB")

    raise_versions()

# Pages with parts written by hand. sanctuary.html raises its own.
BY_HAND = ("index", "transparency", "teachers", "report", "web", "workspace", "collections", "glossary", "methodology", "atlas", "source", "corrections", "originals-opening", "people/index")

def raise_versions():
    """A changed style or script must never be read from a visitor's older copy: give every hand-written page the current version."""
    for name in BY_HAND:
        path = ROOT / f"{name}.html"
        old = path.read_text(encoding="utf-8")
        new = re.sub(r"(assets/(?:css|js|vendor)/[\w/.-]+\.(?:css|m?js)\?v=)\d{8}[a-z]", rf"\g<1>{ASSET_V}", old)
        if new != old: path.write_text(new, encoding="utf-8")

if __name__ == "__main__":
    main()
