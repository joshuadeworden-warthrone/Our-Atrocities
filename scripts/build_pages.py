"""Generate the pages made from the data: a record page per event (events/<id>.html), personal stories, leaders and histories.

Every page can be read in full by search engines and by readers without JavaScript.
Run from the repository root:  python3 scripts/build_pages.py  (needs Node for scripts/render_records.mjs)
"""
import html, json, pathlib, re, subprocess
from urllib.parse import quote

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "events"
TIERS = {1: "Primary record", 2: "Investigation or scholarship", 3: "Reference"}
TYPE_LABELS = {
    "genocide": "Genocide", "massacre": "Massacre", "war-crime": "War crime",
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

ASSET_V = "20261231a"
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

# The header menu for every page. This is the only place it is written: change a name or the order here, then run this script.
NAV_LINKS = [("index.html", "Evidence Vault"), ("atlas.html", "Atlas of Humanity"), ("web.html", "Historical Web"), ("people/index.html", "Human Cost"), ("now.html", "Now")]
TEACHERS = "teachers.html" if (ROOT / "teachers.html").exists() else "workspace.html#teach"
MORE_LINKS = [("workspace.html", "Research workspace"), ("progress.html", "Acts of Humanity"), ("power.html", "Power and Accountability"), ("history/index.html", "Country histories"),
              ("collections.html", "Thematic collections"), (TEACHERS, "Teach This History"), ("methodology.html", "Methodology"), ("transparency.html", "Transparency"),
              ("research.html", "Research sources"), ("about.html", "About Our Mission")]

def menu_links(root="", current=""):
    """The main links, then More. Narrow screens hide the main links in the header and show the copies at the top of the menu (class nav-main)."""
    def links(items, cls=""):
        return "".join(f'<a{cls} href="{root}{h}"{" aria-current=" + chr(34) + "page" + chr(34) if h == current else ""}>{t}</a>' for h, t in items)
    copies = links(NAV_LINKS, ' class="nav-main"')
    return links(NAV_LINKS), ('<summary><span class="nav-wide">More</span><span class="nav-narrow">Menu</span></summary><div>'
        f'<p class="nav-group nav-main">Main pages</p>{copies}<p class="nav-group nav-main">More</p>{links(MORE_LINKS)}</div>')

def site_nav(root="", current=""):
    main, more = menu_links(root, current)
    return f'<nav class="site-nav" aria-label="Main navigation">{main}<details class="nav-more">{more}</details></nav>'

def site_header(root, current="", tools=""):
    """The same Our Atrocities header (logo, wordmark, nav) used on the research pages. root is the path to the site root."""
    return (f'<header class="site-header"><div class="header-inner"><a class="wordmark" href="{root}index.html">'
            f'<span class="brand-symbol oa-logo" aria-hidden="true"></span><span>Our <strong>Atrocities</strong></span></a>'
            f'{site_nav(root, current)}{tools}</div></header>')

def atlas_nav():
    main, more = menu_links("", "atlas.html")
    return f'<nav class="oa-institution-nav" aria-label="Research navigation">{main}<details class="oa-nav-more">{more}</details></nav>'

def stamp_menus():
    """Write the menu into the pages kept by hand, so no page can carry its own version."""
    for path in sorted(ROOT.glob("*.html")) + [ROOT / "people" / "index.html"]:
        text = path.read_text(encoding="utf-8")
        new = re.sub(r'<nav class="site-nav".*?</nav>', lambda m: site_nav("", path.relative_to(ROOT).as_posix()), text, count=1, flags=re.S)
        if new != text: path.write_text(new, encoding="utf-8")

def page(title, desc, body, canonical):
    return f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e_(title)} | Our Atrocities</title><meta name="description" content="{e_(desc)}">
<link rel="canonical" href="{e_(canonical if canonical.startswith("http") else site_url() + canonical)}">
<style>body{{max-width:760px;margin:40px auto;padding:0 18px;font:17px/1.6 system-ui,sans-serif;background:#05070d;color:#e8ebf2}}a{{color:#e0a458}}h2{{font-size:15px;text-transform:uppercase;letter-spacing:.06em;color:#e0a458;margin-top:28px}}blockquote{{border-left:3px solid #e0a458;margin:12px 0;padding:6px 12px;background:#121a2b}}.meta,.note{{color:#9aa3b5;font-size:15px}}.banner{{background:#3a2a10;border:1px solid #7a5a20;padding:8px 12px;border-radius:8px}}</style>
<link rel="icon" href="../assets/img/favicon.svg"><link rel="stylesheet" href="../assets/css/site-header.css?v={ASSET_V}">
</head><body>
{site_header("../")}
<p><a href="../atlas.html">&larr; Back to the map</a></p>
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
    return build_timeline.build(site_header(""), seo, ASSET_V)

def write_now(base):
    import build_now
    seo = seo_head(base, "Now: what is still happening", "What is still happening, which cases are in court and what comes next, with a date and a source for every update.", "now.html", f"{base}assets/og/site.jpg", "website")
    return build_now.write(site_header("", "now.html"), seo, ASSET_V)

def write_progress(base):
    import build_progress
    seo = seo_head(base, "Acts of Humanity", "What people did to stop harm, answer for it and protect each other, what those acts left undone, and a source for each.", "progress.html", f"{base}assets/og/site.jpg", "website")
    return build_progress.write(site_header("", "progress.html"), seo, ASSET_V)

def write_sources(base):
    import build_sources
    seo = seo_head(base, "Research Sources", "Where our proof comes from, and where to look for yourself: archives, courts, testimony and datasets, and every website our records cite.", "research.html", f"{base}assets/og/site.jpg", "website")
    return build_sources.write(site_header("", "research.html"), seo, ASSET_V)

def write_about(base):
    import build_about
    seo = seo_head(base, "About Our Mission", "Why Our Atrocities exists, the one standard it holds everyone to, what it has got wrong, and what it cannot tell you yet.", "about.html", f"{base}assets/og/site.jpg", "website")
    return build_about.write(site_header("", "about.html"), seo, ASSET_V)

def with_seo(page_html, base, title, path, desc, jsonld=None):
    head = "<!-- seo:start -->\n" + seo_head(base, title, desc, path, f"{base}assets/og/site.jpg", "website", jsonld) + "\n<!-- seo:end -->"
    out, n = re.subn(r"<!-- seo:start -->.*?<!-- seo:end -->", lambda m: head, page_html, count=1, flags=re.S)
    if not n: raise SystemExit(f"{path or 'index.html'} has lost its seo:start and seo:end markers")
    return out

def vault_front(page_html, events, people):
    """Fill the front page of the Evidence Vault from data/vault-front.json: counts, the record of the day, the lesson and the person."""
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
        persons.append(f'<article class="vault-side vault-person" hidden>{img}<h3><a href="people/{e_(p["id"])}.html?view=text"><span data-es="Lee la historia de una persona">Read one person\'s story</span></a></h3>'
                       f'<p><b>{e_(p["name"])}.</b> {e_(p["role"])}.</p><p class="vault-credit">{credit}</p></article>')
    lesson = tours[cfg["lesson"]["id"]]
    img, credit = photo(cfg["lesson"]["photo_of"])
    stops = len(lesson["steps"])
    link = lambda x: f'<a href="{e_(x["link"])}" target="_blank" rel="noopener">{e_(x["credit"].rstrip("."))}</a>'
    papers, documents = read("web-documents.json"), []
    for name in dict.fromkeys(n for column in cfg["wall"]["columns"] for n in column):
        if name in papers: documents.append(f'<li>{e_(papers[name]["title"])}. {link(papers[name])}</li>')
        else: documents.append(f"<li>{photo(name)[1]}</li>")
    for q in cfg["searches"]: documents.append(f'<li>{photo(q["finds"])[1]}</li>')
    faces = [(folk[f["id"]]["name"], portrait_of(f["id"])) for f in cfg["human_cost"]["portraits"]]
    licence = lambda m: f', <a href="{e_(m["license_url"])}" target="_blank" rel="noopener">{e_(m["license"])}</a>' if m.get("license_url") else f', {e_(m["license"].lower())}'
    parts = {
        "counts": f'<b>{len(events):,}</b> <span data-es="registros">records</span> · <b>{sum(len(e.get("sources", [])) for e in events):,}</b> <span data-es="citas de fuentes">source citations</span> · <b>{sum(1 for e in events if e.get("status") == "published"):,}</b> <span data-es="publicados; los demás siguen en revisión">published, the rest still under review</span>',
        "searches": "".join(f'<li><a href="index.html?q={quote(q["ask"])}" data-finds="{e_(q["finds"])}"><img src="assets/img/vault-ask/{e_(q["finds"])}.webp" alt="" width="176" height="176"><span data-es="{e_(q["es"])}">{e_(q["ask"])}</span></a></li>' for q in cfg["searches"]),
        "documents": "".join(dict.fromkeys(documents)),
        "human-cost": f'<b data-es="El costo humano.">Human Cost.</b> <span data-es="{sum(p["status"] == "published" for p in people)} historias publicadas de personas detrás de los registros.">{sum(p["status"] == "published" for p in people)} published life stories of the people behind the records.</span>',
        "faces": "".join(f"<li>{e_(n)}. {link(m)}{licence(m)}</li>" for n, m in faces),
        "days": "".join(days),
        "people": "".join(persons),
        "lesson": f'{img}<h3><a href="atlas.html#lesson={e_(cfg["lesson"]["id"])}"><span data-es="Haz una lección corta">Take a short lesson</span></a></h3><p><b>{e_(lesson["title"])}.</b> {stops} <span data-es="paradas en el globo, a tu ritmo.">stops on the globe, at your own pace.</span></p><p class="vault-credit">{credit}</p>',
    }
    for name, inner in parts.items():
        page_html, n = re.subn(rf"<!-- {name}:start -->.*?<!-- {name}:end -->", lambda m: f"<!-- {name}:start -->{inner}<!-- {name}:end -->", page_html, count=1, flags=re.S)
        if not n: raise SystemExit(f"index.html has lost its {name}:start and {name}:end markers")
    return page_html

def clone(template, base, title, desc, path, image, start, static_html, jsonld, gated=False):
    """A copy of the app's atlas.html that opens at one story, with its own title and preview."""
    t = template.replace("<head>", '<head>\n<base href="../">', 1)
    t = re.sub(r"<title>.*?</title>", f"<title>{e_(title)} | Our Atrocities</title>", t, count=1, flags=re.S)
    t = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{e_(desc)}">', t, count=1)
    t = re.sub(r"<!-- seo:start -->.*?<!-- seo:end -->", "<!-- seo:start -->\n" + seo_head(base, title, desc, path, image, "article", jsonld) + "\n<!-- seo:end -->", t, count=1, flags=re.S)
    t = re.sub(r'<article id="story" class="story" hidden([^>]*)></article>',
               lambda m: f'<article id="story" class="story static-story is-static{" gated" if gated else ""}"{m.group(1)}>{static_html}</article>', t, count=1)
    # The first paint must match what the scripts will show: the story is open, under its own tab.
    t = t.replace("<body>", '<body class="story-open">', 1)
    t = t.replace('<script type="module"', '<script>window.OA_START = ' + json.dumps(start) + ';</script>\n<script type="module"', 1)
    return t

# The same Settings button as the Atlas header, so it is there from the first paint.
SETTINGS_BUTTON = re.search(r'<button type="button" id="open-settings".*?</button>', (ROOT / "atlas.html").read_text(encoding="utf-8"), re.S).group(0)

def record_page(ev, base, desc, body, jsonld):
    """events/<id>.html: one record's reading page in the Evidence Vault. body comes from scripts/render_records.mjs."""
    path, v = f"events/{ev['id']}.html", f"?v={ASSET_V}"
    js = "".join(f'<script defer src="assets/js/{n}.js{v}"></script>' for n in ("shared-navigation", "research-tools", "accountability", "claim-evidence", "share-cards", "cite", "story", "web-kinds", "event-web"))
    css = "".join(f'<link rel="stylesheet" href="assets/css/{n}.css{v}">' for n in ("site", "institution", "accountability", "site-header", "record"))
    if 'class="record-timeline"' in body: css += f'<link rel="stylesheet" href="assets/css/gaza-timeline.css{v}">'
    evidence = "".join(claim_evidence_html(ev))
    if evidence: body = body.replace('<details class="oa-citation-coverage">', f'<noscript>{evidence}</noscript><details class="oa-citation-coverage">', 1)
    return f"""<!DOCTYPE html>
<html lang="en" class="oa-institution text-view record-page"><head>
<base href="../">
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e_(ev["title"])} | Our Atrocities</title><meta name="description" content="{e_(desc)}">
{seo_head(base, ev["title"], desc, path, og_image(base, ev["id"]), "article", jsonld)}
<link rel="icon" href="assets/img/favicon.svg" type="image/svg+xml">{css}
<script src="assets/js/record.js{v}"></script><script src="assets/js/prefs.js{v}"></script>{js}
</head><body>
<a class="skip-link" href="{path}#story">Skip to the record</a>
{site_header("", "index.html", f'<span id="settings-slot">{SETTINGS_BUTTON}</span>')}
<main id="main" class="record-main">
{body}
</main>
<footer class="record-foot"><span>Our Atrocities · Independent, evidence-led public archive</span><nav aria-label="Footer"><a href="methodology.html">Methodology</a><a href="transparency.html">Transparency</a><a href="research.html">Research sources</a><a href="about.html#support">Donate</a><a href="https://github.com/joshuadeworden-warthrone/Our-Atrocities/issues/new?template=suggest-event.yml">Suggest an event</a></nav></footer>
</body></html>
"""

def person_body(p, events_by_id):
    b = [f"<h1>{e_(p['name'])}</h1>", f"<p class='meta'>{e_(p.get('role', ''))}{(' · ' + e_(p['life'])) if p.get('life') else ''}</p>"]
    ev = events_by_id.get(p.get("event"))
    if ev: b.append(f"<p class='meta'>Part of {e_(ev['title'])}</p>")
    # Same content note as openPerson in app.js. With scripts it covers the account from the first paint; without them the account simply follows it.
    if p.get("content_warning"):
        b.append(f'<div class="warning"><p>This story describes violence and loss.</p><button type="button" onclick="window.OA_READ=\'{e_(p["id"])}\';this.closest(\'.gated\').classList.remove(\'gated\')">Continue reading</button></div>')
    b += [f"<p>{cited(p, x)}</p>" for x in p.get("story", [])]
    if p.get("afterward"): b.append(f"<h2>Afterward</h2><p>{e_(p['afterward'])}</p>")
    b.append("<h2>Sources</h2><ol>" + "".join(f"<li><a href='{e_(s_['url'])}'>{e_(s_['title'])}</a>, {e_(s_.get('publisher', ''))}</li>" for s_ in p.get("sources", [])) + "</ol>")
    return "\n".join(b)

def index_body(events):
    """All events grouped by era, then by how the U.S. relates to them; good actions listed last."""
    row = lambda ev: f"<li><a href='{e_(ev['id'])}.html'>{e_(ev['title'])}</a> <span class='note'>{e_(ev['date']['display'])}</span></li>"
    good = [e for e in events if e.get("kind") in ("good", "positive")]
    rest = sorted([e for e in events if e not in good], key=year)
    counts = {k: sum(1 for e in rest if (e.get("us_role") or {}).get("bucket") == k) for k in US_ROLES}
    b = ["<h1>All events</h1><p><a href='../index.html'>Open the Evidence Vault</a></p>", "<p class='note'>" + " · ".join(f"{e_(v)}: {counts[k]}" for k, v in US_ROLES.items()) + "</p>",
         "<p>" + " · ".join(f"<a href='#era-{i}'>{e_(n)}</a>" for i, (_, _, n) in enumerate(ERAS)) + " · <a href='#good'>The good</a></p>"]
    for i, (lo, hi, name) in enumerate(ERAS):
        evs = [e for e in rest if lo <= year(e) <= hi]
        if not evs: continue
        b.append(f"<h2 id='era-{i}'>{e_(name)} ({len(evs)})</h2>")
        for k, label in list(US_ROLES.items()) + [("", "U.S. relationship not yet set")]:
            grp = [e for e in evs if (e.get("us_role") or {}).get("bucket", "") == k]
            if grp: b.append(f"<h3>{e_(label)}</h3><ul>" + "".join(row(e) for e in grp) + "</ul>")
    if good:
        b.append(f"<h2 id='good'>The good ({len(good)})</h2><ul>" + "".join(row(e) for e in sorted(good, key=year)) + "</ul>")
    return "\n".join(b)

def slug(n):
    return re.sub(r"[^a-z0-9]+", "-", str(n).lower()).strip("-")

US_STATES = []

def state_of(e):
    """Best guess at the U.S. state an event's marker sits in, from its location name (the globe uses the map shapes)."""
    loc = e.get("location", {})
    if "United States" not in str(loc.get("country", "")) and "U.S." not in str(loc.get("country", "")):
        return ""
    text = re.sub(r"Washington,? D\.?C\.?", "", str(loc.get("name", ""))).replace("New York City", "New York")
    for st in sorted(US_STATES, key=len, reverse=True):
        if re.search(r"\b" + re.escape(st) + r"\b", text):
            return st
    return ""

def tp_year(t):
    """Sort key for a turning point: the first year in its 'year' text (BCE counts as negative)."""
    s = str(t.get("year", ""))
    nums = re.findall(r"\d{1,4}", s)
    if not nums: return 99999
    y = int(next((n for n in nums if len(n) >= 3), nums[0]))  # skip day numbers such as "October 10, 1911"
    head = re.split(r" to |–|-", s)[0]
    bce = "BCE" in head or ("BCE" in s and not re.search(r"(?<!B)CE\b", s))
    return -y if bce else y

def tp_span(tps):
    """'1600 BCE–1976' style range from the first and last turning points."""
    if len(tps) < 2: return ""
    def end(t, first):
        parts = re.split(r" to |–| and ", str(t["year"]))
        seg = (parts[0] if first else parts[-1]).strip()
        m = re.fullmatch(r"(?:(?:January|February|March|April|May|June|July|August|September|October|November|December|Winter|Spring|Summer|Autumn|Fall) )?(?:\d{1,2}(?: and \d{1,2})?, )?(\d{3,4})", seg)  # "October 10, 1911" -> 1911
        if m: seg = m.group(1)
        seg = re.sub(r"^(About|about|By|Before|After|c\.) ", lambda x: "c. " if x.group(1).lower() in ("about", "c.") else x.group(0), seg)
        if first and tp_year(t) < 0 and "BCE" not in seg: seg += " BCE"
        return seg
    a, b = end(tps[0], True), end(tps[-1], False)
    return "" if a == b else f"{a}–{b}"

def last_change(x):
    """The day a record last changed, from its change log. The day it was last checked is not a change."""
    return max([c.get("date", "") for c in x.get("changelog") or []] or [""])

def cite_button(title, path, date=""):
    return f'<p class="cite-row"><button type="button" class="btn" data-cite-title="{e_(title)}" data-cite-path="{e_(path)}" data-cite-date="{e_(date)}">Cite this page</button></p>'

def hist_page(title, desc, body, canonical, root="../", script="", dated=""):
    """A history page in the site's research design (same header, fonts and colours as the Library and Collections)."""
    return f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e_(title)} | Our Atrocities</title><meta name="description" content="{e_(desc)}">
<link rel="canonical" href="{e_(site_url() + canonical)}">
<meta property="og:title" content="{e_(title)}"><meta property="og:description" content="{e_(desc)}"><meta property="og:type" content="article">
<link rel="icon" href="{root}assets/img/favicon.svg"><link rel="stylesheet" href="{root}assets/css/research.css?v={ASSET_V}"><link rel="stylesheet" href="{root}assets/css/history.css?v={ASSET_V}">
</head><body class="history-page">
<a class="skip" href="#main">Skip to content</a>
{site_header(root)}
<main class="container" id="main">
{body}{cite_button(title, canonical, dated)}
</main>
<footer class="footer"><span>Our Atrocities · Independent, evidence-led public archive</span><nav aria-label="Footer"><a href="{root}methodology.html">Methodology</a><a href="{root}transparency.html">Transparency</a><a href="{root}research.html">Research sources</a><a href="{root}about.html#support">Support</a><a href="{root}report.html">Report a mistake</a><a href="{root}corrections.html">Corrections</a></nav></footer>
<script defer src="{root}assets/js/shared-navigation.js?v={ASSET_V}"></script><script defer src="{root}assets/js/cite.js?v={ASSET_V}"></script>{script}
</body></html>
"""

def hist_events(name, events, state=False):
    if state:
        return [e for e in events if state_of(e) == name], []
    here = [e for e in events if name in [c.strip() for c in str(e["location"].get("country", "")).split(";")]]
    resp = [e for e in events if any(r.get("party") == name for r in e.get("responsible", [])) and e not in here]
    return here, resp

def era_of(e):
    y = year(e)
    for lo, hi, label in ERAS:
        if lo <= y <= hi: return label
    return "Undated"

def event_rows(evs):
    """Events grouped by era, as compact linked rows with type and review status."""
    out, by = [], {}
    for e in sorted(evs, key=year):
        by.setdefault(era_of(e), []).append(e)
    for era, group in by.items():
        opened = " open" if len(group) <= 12 or len(by) == 1 else ""
        out.append(f"<details class='hist-era'{opened}><summary><h3>{e_(era)} <span>{len(group)}</span></h3></summary><ul class='hist-events'>")
        for e in group:
            ty = e.get("type") or {}
            ty = ty.get("primary", "") if isinstance(ty, dict) else str(ty)
            t = TYPE_LABELS.get(ty, ty.replace("-", " ").capitalize())
            st = "" if e.get("status", "published") == "published" else "<span class='chip review'>Under review</span>"
            out.append(f"<li><a href='../events/{e_(e['id'])}.html'><span class='hist-ev-date'>{e_(e['date'].get('display',''))}</span>"
                       f"<span class='hist-ev-title'>{e_(e['title'])}</span><span class='hist-ev-meta'><span class='chip'>{e_(t)}</span>{st}</span></a></li>")
        out.append("</ul></details>")
    return "".join(out)

def history_body(name, h, events, state=False, prev=None, nxt=None):
    """A country's (or U.S. state's) general history: sourced timeline, the events on the map tied to it, and its sources."""
    sources = h.get("sources", [])
    num = {s["id"]: i + 1 for i, s in enumerate(sources)}
    tps = sorted(h.get("turning_points", []), key=tp_year)
    here, resp = hist_events(name, events, state)
    span = tp_span(tps)
    globe = f"../atlas.html#state={quote(name)}&from=all" if state else f"../atlas.html#country={quote(name)}&from=all"
    kind = "U.S. state history" if state else "General history"
    stats = [(len(tps), "turning points"), (len(here), "events on the map"), (len(sources), "sources")]
    if resp: stats.insert(2, (len(resp), "events abroad"))
    b = [f"<nav class='hist-crumbs' aria-label='Breadcrumb'><a href='index.html'>Country histories</a><span aria-hidden='true'>/</span>"
         + (f"<a href='united-states.html'>United States</a><span aria-hidden='true'>/</span>" if state else "") + f"<span aria-current='page'>{e_(name)}</span></nav>",
         f"<header class='hist-hero panel'><span class='eyebrow'>{kind}</span><h1>{e_(name)}</h1><p class='hist-summary'>{e_(h.get('summary', ''))}</p>",
         f"<div class='hist-bar'><dl class='hist-stats'>" + "".join(f"<div><dt>{e_(l)}</dt><dd>{n}</dd></div>" for n, l in stats)
         + (f"<div><dt>years covered</dt><dd class='hist-span'>{e_(span)}</dd></div>" if span else "") + "</dl>"
         f"<div class='hist-actions'><a class='btn primary' href='{globe}'>See {e_(name)} on the globe</a>"
         + (f"<a class='btn' href='#events'>Events on the map</a>" if here else "") + "</div></div>",
         "<nav class='hist-jump' aria-label='Page sections'><a href='#timeline'>Timeline</a>" + ("<a href='#events'>Events on the map</a>" if here else "")
         + ("<a href='#abroad'>Responsible abroad</a>" if resp else "") + "<a href='#sources'>Sources</a></nav></header>"]
    b.append("<section class='hist-section' id='timeline'><div class='hist-section-head'><h2>Timeline</h2><p class='muted'>Turning points in order. Each cites a source listed at the bottom of the page.</p></div><ol class='hist-timeline'>")
    for t in tps:
        n = num.get(t.get("source"))
        cite = f"<a class='hist-cite' href='#src-{n}' aria-label='Source {n}'>[{n}]</a>" if n else ""
        link = f"<a class='hist-entry' href='../events/{e_(t['event'])}.html'>Read the full entry →</a>" if t.get("event") else ""
        b.append(f"<li><span class='hist-year'>{e_(t['year'])}</span><div class='hist-card'><h3>{e_(t['title'])}</h3><p>{e_(t['text'])} {cite}</p>{link}</div></li>")
    b.append("</ol></section>")
    if here:
        b.append(f"<section class='hist-section' id='events'><div class='hist-section-head'><h2>Events on the map in {e_(name)}</h2><p class='muted'>{len(here)} documented {'entry' if len(here)==1 else 'entries'}, by era.</p></div>{event_rows(here)}</section>")
    if resp:
        b.append(f"<section class='hist-section' id='abroad'><div class='hist-section-head'><h2>Events elsewhere where {e_(name)} was responsible</h2><p class='muted'>{len(resp)} {'entry' if len(resp)==1 else 'entries'} outside its borders.</p></div>{event_rows(resp)}</section>")
    b.append("<section class='hist-section' id='sources'><div class='hist-section-head'><h2>Sources</h2><p class='muted'>Read the originals. Tiers follow our <a href='../methodology.html'>evidence standard</a>.</p></div><ol class='hist-sources'>")
    for s in sources:
        chk = f"Checked {e_(s['checked'])}" if s.get("checked") else "Not yet checked"
        b.append(f"<li id='src-{num[s['id']]}'><a href='{e_(s['url'])}' rel='noopener'>{e_(s['title'])}</a><span>{e_(s.get('publisher',''))}</span>"
                 f"<span class='hist-src-meta'><span class='chip'>{e_(TIERS.get(s.get('tier'), 'Source'))}</span>{chk}</span></li>")
    b.append("</ol></section>")
    if prev or nxt:
        pre = "us-" if state else ""
        b.append("<nav class='hist-pager' aria-label='More histories'>"
                 + (f"<a href='{pre}{slug(prev)}.html'><small>Previous</small>{e_(prev)}</a>" if prev else "<span></span>")
                 + "<a href='index.html' class='hist-all'>All histories</a>"
                 + (f"<a href='{pre}{slug(nxt)}.html' class='next'><small>Next</small>{e_(nxt)}</a>" if nxt else "<span></span>") + "</nav>")
    b.append("<p class='hist-note muted'>Spotted an error or a missing turning point? <a href='../report.html'>Tell us</a>.</p>")
    return "\n".join(b)

def history_index(hist, states, events):
    """history/index.html: a filterable directory of every country and U.S. state history."""
    def card(n, h, pre, state=False):
        tps = sorted(h.get("turning_points", []), key=tp_year)
        here, _ = hist_events(n, events, state)
        span = tp_span(tps)
        terms = " ".join([n, h.get("summary", "")] + [t.get("title", "") for t in tps]).lower()
        return (f"<a class='hist-tile' href='{pre}{slug(n)}.html' data-terms='{e_(terms)}'><h3>{e_(n)}</h3><p>{e_(h.get('summary',''))}</p>"
                f"<span class='hist-tile-meta'><span>{len(tps)} turning {'point' if len(tps) == 1 else 'points'}</span><span>{len(here)} {'event' if len(here) == 1 else 'events'}</span>{f'<span>{e_(span)}</span>' if span else ''}</span></a>")
    body = ["<section class='hero hist-index-hero'><span class='eyebrow'>General history</span><h1>Country histories</h1>"
            "<p>Sourced turning points for each country and U.S. state, next to the documented events on the map. Every point links to the record it comes from.</p></section>",
            "<div class='searchbar hist-search'><label class='theia-field'><span class='theia-identity'><span class='theia-wordmark'>Theia</span><span>Find a history</span></span>"
            "<span class='theia-input-wrap'><span class='theia-eye' aria-hidden='true'></span><input type='search' id='hist-query' autocomplete='off' placeholder='Find a country, state or turning point…'></span></label></div>",
            "<p id='hist-count' class='muted' role='status'></p>",
            f"<section class='hist-group' data-group><div class='hist-section-head'><h2>Countries</h2><p class='muted'>{len(hist)} histories</p></div><div class='hist-grid'>"
            + "".join(card(n, hist[n], "") for n in sorted(hist)) + "</div></section>"]
    if states:
        body.append(f"<section class='hist-group' data-group><div class='hist-section-head'><h2>U.S. states</h2><p class='muted'>{len(states)} histories</p></div><div class='hist-grid hist-grid-states'>"
                    + "".join(card(n, states[n], "us-", True) for n in sorted(states)) + "</div></section>")
    body.append("<p class='hist-empty muted' hidden>No history matches. Try another name or event.</p>")
    script = """<script>
(function(){var q=document.getElementById('hist-query'),tiles=[].slice.call(document.querySelectorAll('.hist-tile')),count=document.getElementById('hist-count');
var items=tiles.map(function(t){return {name:t.querySelector('h3').textContent,find:t.dataset.terms,tile:t};});
function run(){var v=q.value.trim(),hit=v?Theia.rankList(v,items).items:items,shown=hit.length;tiles.forEach(function(t){t.hidden=true;});hit.forEach(function(x){x.tile.hidden=false;});
document.querySelectorAll('[data-group]').forEach(function(g){g.hidden=!g.querySelector('.hist-tile:not([hidden])');});document.querySelector('.hist-empty').hidden=shown>0;count.textContent=v?shown+(shown===1?' history matches':' histories match'):'';}
q.addEventListener('input',run);document.addEventListener('DOMContentLoaded',function(){if(location.hash.length>1){q.value=decodeURIComponent(location.hash.slice(1));run();}});})();
</script><script defer src="../assets/js/theia.js?v=""" + ASSET_V + """"></script>"""
    return "\n".join(body), script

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
    stamp_menus()
    # index.html is the Evidence Vault (the home page). atlas.html is the globe, and the template for every personal story page.
    atlas_path = ROOT / "atlas.html"
    atlas_html = re.sub(r"<!-- nav:start -->.*?<!-- nav:end -->", lambda m: f"<!-- nav:start -->{atlas_nav()}<!-- nav:end -->", atlas_path.read_text(encoding="utf-8"), count=1, flags=re.S)
    template = with_seo(atlas_html, base, "Atlas of Humanity: a documented world map", "atlas.html",
                        "A free public 3D globe of documented atrocities, war crimes, covert programs and the good governments did, with every claim linked to its source.")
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
    bodies = json.loads(subprocess.run(["node", str(ROOT / "scripts" / "render_records.mjs")], capture_output=True, check=True, encoding="utf-8").stdout)
    for ev in events:
        desc = describe(ev.get("summary") or (ev.get("record") or {}).get("description") or ev.get("sections", {}).get("what_happened") or ev["title"])
        ld = {"@context": "https://schema.org", "@type": "Article", "headline": ev["title"], "description": desc,
              "dateModified": ev.get("last_checked"), "about": {"@type": "Event", "name": ev["title"], "startDate": str(ev["date"].get("start")),
              "location": {"@type": "Place", "name": ev["location"].get("name")}}, "image": og_image(base, ev["id"])}
        (OUT / f"{ev['id']}.html").write_text(record_page(ev, base, desc, bodies[ev["id"]], ld), encoding="utf-8")
    pdir = ROOT / "people"; pdir.mkdir(exist_ok=True)
    for p in people:
        desc = describe(p.get("summary") or (p.get("story") or [p["name"]])[0])
        ld = {"@context": "https://schema.org", "@type": "Article", "headline": p["name"], "description": desc, "about": {"@type": "Person", "name": p["name"]}, "image": og_image(base, p["id"])}
        (pdir / f"{p['id']}.html").write_text(clone(template, base, p["name"] + " — personal story", desc, f"people/{p['id']}.html", og_image(base, p["id"]),
                                                   {"person": p["id"]}, person_body(p, by_id), ld, gated=bool(p.get("content_warning"))), encoding="utf-8")
    GOOD_IDS.update(e["id"] for e in (g if isinstance(g, list) else g.get("events", []))) if good_path.exists() else None
    leaders_path = ROOT / "data" / "leaders.json"
    leaders = json.loads(leaders_path.read_text(encoding="utf-8")).get("leaders", []) if leaders_path.exists() else []
    for kind in ("president", "voice", "figure", "justice", "cabinet", "world"):
        group = [l for l in leaders if ("voice" if l.get("spoke_up") else l.get("kind")) == kind]
        group.sort(key=(lambda l: l["number"][0]) if kind == "president" else (lambda l: l["name"].split()[-1]))
        for i, l in enumerate(group):
            title = l["name"] + (": the good and the bad of a presidency" if kind == "president" else ": the good and the bad")
            (pdir / f"{l['id']}.html").write_text(hist_page(title, describe(l.get("summary", l["name"])), leader_body(l, by_id, group[i-1] if i else None, group[i+1] if i + 1 < len(group) else None), f"people/{l['id']}.html", dated=last_change(l)), encoding="utf-8")
    hist_path = ROOT / "data" / "history.json"
    hdata = json.loads(hist_path.read_text(encoding="utf-8")) if hist_path.exists() else {}
    hist, states = hdata.get("countries", {}), hdata.get("us_states", {})
    US_STATES[:] = list(states)
    hdir = ROOT / "history"; hdir.mkdir(exist_ok=True)
    names = sorted(hist)
    for i, name in enumerate(names):
        h = hist[name]
        (hdir / f"{slug(name)}.html").write_text(hist_page(f"{name}: general history", h.get("summary", ""), history_body(name, h, events, prev=names[i-1] if i else None, nxt=names[i+1] if i+1 < len(names) else None), f"history/{slug(name)}.html"), encoding="utf-8")
    snames = sorted(states)
    for i, name in enumerate(snames):
        h = states[name]
        (hdir / f"us-{slug(name)}.html").write_text(hist_page(f"{name}: state history", h.get("summary", ""), history_body(name, h, events, state=True, prev=snames[i-1] if i else None, nxt=snames[i+1] if i+1 < len(snames) else None), f"history/us-{slug(name)}.html"), encoding="utf-8")
    ibody, iscript = history_index(hist, states, events)
    (hdir / "index.html").write_text(hist_page("Country histories", "Sourced turning points in each country's and U.S. state's history, with the events on the map tied to it.", ibody, "history/index.html", script=iscript), encoding="utf-8")
    (OUT / "index.html").write_text(page("All events", "Every documented event on the Our Atrocities map, by era and by U.S. relationship.", "<p><a href='../index.html'>Search the Evidence Vault →</a></p>" + index_body(events), "events/index.html"), encoding="utf-8")
    urls = [base] + [f"{base}events/{e['id']}.html" for e in events] + [f"{base}people/{p['id']}.html" for p in people + leaders] + [f"{base}events/index.html", f"{base}research.html", f"{base}report.html", f"{base}corrections.html", f"{base}gaza-timeline.html", f"{base}about.html", f"{base}history/index.html", f"{base}atlas.html", f"{base}collections.html", f"{base}web.html", f"{base}people/index.html", f"{base}power.html", f"{base}transparency.html", f"{base}methodology.html", f"{base}now.html", f"{base}progress.html", f"{base}workspace.html", f"{base}teachers.html", f"{base}glossary.html", f"{base}source.html"] + [f"{base}history/{slug(n)}.html" for n in hist] + [f"{base}history/us-{slug(n)}.html" for n in states]
    (ROOT / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
        "".join(f"  <url><loc>{e_(u)}</loc></url>\n" for u in urls) + "</urlset>\n", encoding="utf-8")
    (ROOT / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {base}sitemap.xml\n", encoding="utf-8")
    print(f"Wrote {len(events)} event pages, {len(people)} people pages, {len(leaders)} leader pages and sitemap.xml")
    import build_corrections
    print(f"Wrote corrections.html: {build_corrections.build()} corrections")
    print(f"Wrote gaza-timeline.html: {write_timeline(base)} events")
    print(f"Wrote now.html: {write_now(base)} developing records")
    print(f"Wrote progress.html: {write_progress(base)} acts")
    print(f"Wrote research.html: {write_sources(base)} places we cite")
    print(f"Wrote about.html: {write_about(base)} translated lines")
    import build_theia_index
    n, m, size = build_theia_index.build()
    print(f"Wrote data/theia-index.json: {n} entries, {m} personal stories, {size // 1024} KB")

if __name__ == "__main__":
    main()
