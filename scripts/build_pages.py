"""Generate a plain HTML page per event (events/<id>.html) plus events/index.html.

These pages let search engines and readers without JavaScript see every event.
Run from the repository root:  python3 scripts/build_pages.py
"""
import html, json, pathlib, re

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

NAV_LINKS = [("index.html", "Atlas"), ("library.html", "Library"), ("collections.html", "Collections"), ("people/index.html", "People")]
MORE_LINKS = [("now.html", "Now · updates"), ("progress.html", "The Good · progress &amp; repair"), ("history/index.html", "Country histories"),
              ("transparency.html", "Transparency"), ("methodology.html", "Evidence standard"), ("research.html", "Research sources"), ("about.html", "About our mission")]

def site_header(root):
    """The same Our Atrocities header (logo, wordmark, nav) used on the research pages. root is the path to the site root."""
    nav = "".join(f'<a href="{root}{h}">{t}</a>' for h, t in NAV_LINKS)
    more = "".join(f'<a href="{root}{h}">{t}</a>' for h, t in MORE_LINKS)
    return (f'<header class="site-header"><div class="header-inner"><a class="wordmark" href="{root}index.html">'
            f'<span class="brand-symbol oa-logo" aria-hidden="true"></span><span>Our <strong>Atrocities</strong></span></a>'
            f'<nav class="site-nav" aria-label="Main navigation">{nav}<details class="nav-more"><summary>More</summary><div>{more}</div></details></nav></div></header>')

def page(title, desc, body, canonical):
    return f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e_(title)} | Our Atrocities</title><meta name="description" content="{e_(desc)}">
<link rel="canonical" href="{e_(canonical if canonical.startswith("http") else site_url() + canonical)}">
<style>body{{max-width:760px;margin:40px auto;padding:0 18px;font:17px/1.6 system-ui,sans-serif;background:#05070d;color:#e8ebf2}}a{{color:#e0a458}}h2{{font-size:15px;text-transform:uppercase;letter-spacing:.06em;color:#e0a458;margin-top:28px}}blockquote{{border-left:3px solid #e0a458;margin:12px 0;padding:6px 12px;background:#121a2b}}.meta,.note{{color:#9aa3b5;font-size:15px}}.banner{{background:#3a2a10;border:1px solid #7a5a20;padding:8px 12px;border-radius:8px}}</style>
<link rel="icon" href="../assets/img/favicon.svg"><link rel="stylesheet" href="../assets/css/site-header.css?v=20261218j">
</head><body>
{site_header("../")}
<p><a href="../index.html">&larr; Back to the map</a></p>
{body}
</body></html>
"""

def killed(ev):
    k = (ev.get("scale") or {}).get("killed")
    if not k: return "Not estimated"
    lo, hi = k.get("low"), k.get("high")
    if lo is None and hi is None: return "Not estimated"
    if hi is None: return f"At least {lo:,}"
    if lo is None: return f"Up to {hi:,}"
    return f"{lo:,}" if lo == hi else f"{lo:,} to {hi:,}"

def ref(ev, sid):
    ids = [s["id"] for s in ev.get("sources", [])]
    return f' <sup class="ref">[{ids.index(sid) + 1}]</sup>' if sid in ids else ""

def event_page(ev):
    s = ev.get("sections", {})
    types = [ev["type"]["primary"]] + ev["type"].get("secondary", [])
    b = [f"<h1>{e_(ev['title'])}</h1>",
         f"<p class='meta'>{e_(ev['date']['display'])} · {e_(ev['location']['name'])}<br>"
         f"Responsible: {e_('; '.join(r['party'] + (' (' + r['unit'] + ')' if r.get('unit') else '') for r in ev.get('responsible', [])))}<br>"
         f"Type: {e_(', '.join(TYPE_LABELS.get(t, t) for t in types))} · Evidence: {e_(ev.get('evidence_strength'))} · Killed: {e_(killed(ev))}</p>"]
    if ev.get("content_warning"):
        b.append("<p class='banner'>Content note: this account describes killing and abuse in factual detail.</p>")
    ur = ev.get("us_role") or {}
    if ur.get("bucket") in US_ROLES:
        b.append(f"<p><b>U.S. relationship: {e_(US_ROLES[ur['bucket']])}.</b> {cited(ev, ur.get('text', ''))}{''.join(ref(ev, i) for i in ur.get('source_ids', []))}</p>")
    if ev.get("status") != "published":
        b.append("<p class='banner'>Draft under review. Facts and quotes are still being checked against the sources below.</p>")
    for key, title in [("what_happened", "What happened"), ("who_was_affected", "Who was affected"), ("what_the_records_show", "What the records show")]:
        if s.get(key): b.append(f"<h2>{title}</h2><p>{cited(ev, s[key])}</p>")
    for c in ev.get("context") or []:
        if c.get("title") and c.get("text"): b.append(f"<h2>{e_(c['title'])}</h2><p>{cited(ev, c['text'])}</p>")
    said = [q for q in s.get("what_those_responsible_said", []) if q.get("quote") or q.get("summary")]
    if said:
        b.append("<h2>What those responsible said</h2>")
        for q in said:
            body_ = f"“{e_(q['quote'])}”" if q.get("quote") else cited(ev, q["summary"])
            b.append(f"<blockquote>{body_}<br><span class='note'>{e_(q['speaker'])}, {e_(q.get('date'))}{ref(ev, q.get('source_id'))}</span></blockquote>")
    disp = [d for d in s.get("what_is_disputed", []) if d.get("question")]
    if disp:
        b.append("<h2>What is disputed</h2>")
        for d in disp:
            b.append(f"<p><b>{e_(d['question'])}</b></p><ul>" + "".join(f"<li>{cited(ev, p['view'])}{ref(ev, p.get('source_id'))}</li>" for p in d.get("positions", [])) + "</ul>")
    strength = ev.get("evidence_strength")
    if strength == "disproven":
        b.insert(2, "<p class='banner'><b>Disproven theory.</b> Official investigations and independent experts directly refute the core claim.</p>")
    elif strength == "unproven":
        b.insert(2, "<p class='banner'><b>Theory, not established fact.</b> The record does not settle the core claim either way.</p>")
    rec = ev.get("record") or {}
    LABELS = {"established": "Established", "well-documented": "Well documented", "contested": "Contested", "unproven": "Unproven", "disproven": "Disproven"}
    def rlist(arr, k):
        out = []
        for x in arr:
            if isinstance(x, str): out.append(f"<li>{cited(ev, x)}</li>"); continue
            ids = x.get("sources_for") or ([x["source_id"]] if x.get("source_id") else [])
            rel_ = f"<br><span class='note'><b>Reliability:</b> {cited(ev, x['reliability'])}</span>" if x.get("reliability") else ""
            body_ = (x.get(k) or x.get('text') or '') + (x.get('reliability') or '')
            out.append(f"<li>{cited(ev, x.get(k) or x.get('text') or '')}{rel_}{'' if re.search(r'\[s\d+\]', body_) else ''.join(ref(ev, i) for i in ids)}</li>")
        return "<ul>" + "".join(out) + "</ul>"
    if rec.get("description"):
        b.insert(3 if strength in ("disproven", "unproven") else 2, f"<p><b>{cited(ev, rec['description'])}</b></p>")
    if rec.get("background"): b.append(f"<h2>Historical background</h2><p>{cited(ev, rec['background'])}</p>")
    if rec.get("origins"): b.append(f"<h2>Origins of the theory</h2><p>{cited(ev, rec['origins'])}</p>")
    th = {} if rec else (ev.get("theory") or {})
    def item(x):
        if isinstance(x, str): return f"<li>{e_(x)}</li>"
        ids = x.get("sources_for") or ([x["source_id"]] if x.get("source_id") else [])
        return f"<li>{e_(x.get('text') or x.get('claim') or '')}{''.join(ref(ev, i) for i in ids)}</li>"
    if th.get("claim"):
        b.append(f"<h2>The claim</h2><p>{e_(th['claim'])}</p>")
        if th.get("what_is_supported"): b.append("<h2>What the record supports</h2><ul>" + "".join(item(x) for x in th["what_is_supported"]) + "</ul>")
        if th.get("what_is_not_supported"): b.append("<h2>What the record does not support</h2><ul>" + "".join(item(x) for x in th["what_is_not_supported"]) + "</ul>")
    cl = [c for c in ev.get("claims", []) if c.get("claim")]
    if cl:
        b.append(f"<h2>{'Central allegations, assessed one by one' if rec else 'Claim by claim'}</h2>")
        for c in cl:
            ids = c.get("sources_for") or ([c["source_id"]] if c.get("source_id") else [])
            lab = LABELS.get(c.get("label"), c.get("verdict") or "")
            b.append(f"<h3>{e_(c['claim'])}{' · ' + e_(lab) if lab else ''}</h3>"
                     + (f"<p><b>What believers say:</b> {e_(c['believers_say'])}</p>" if c.get("believers_say") else "")
                     + (f"<p><b>What the evidence shows:</b> {cited(ev, c['evidence'])}{'' if re.search(r'\[s\d+\]', c['evidence']) else ''.join(ref(ev, i) for i in ids)}</p>" if c.get("evidence") else ""))
    for key, title in [("documented_facts", "Documented facts"), ("proponent_evidence", "Evidence cited by proponents, and how reliable it is"),
                       ("contradictory_evidence", "Contradictory evidence"), ("alternative_explanations", "Alternative explanations"), ("unanswered_questions", "Unanswered questions")]:
        if rec.get(key): b.append(f"<h2>{title}</h2>" + rlist(rec[key], "evidence" if key == "proponent_evidence" else "text"))
    dc = [d for d in ev.get("declassified", []) if d.get("what")]
    if dc:
        b.append("<h2>How it came to light</h2><ol>" + "".join(f"<li><b>{e_(d.get('date'))}</b> {e_(d['what'])}{ref(ev, d.get('source_id'))}</li>" for d in dc) + "</ol>")
    tl = [t for t in ev.get("timeline", []) if t.get("event")]
    if tl:
        b.append((f"<h2>{'Chronological development' if rec else 'Key dates'}</h2><ol>") + "".join(f"<li><b>{e_(t.get('date'))}</b> {cited(ev, t['event'])}{ref(ev, t.get('source_id'))}</li>" for t in tl) + "</ol>")
    if rec.get("assessment"): b.append(f"<h2>Current evidence assessment</h2><p>{cited(ev, rec['assessment'])}</p>")
    qs = [q for q in ev.get("questions_to_consider", []) if q]
    if qs:
        b.append("<h2>Questions to consider</h2><ul>" + "".join(f"<li>{e_(q)}</li>" for q in qs) + "</ul>")
    # Event pages carry <base href="../">, so links are relative to the site root.
    rel = [r for r in ev.get("related", []) if r != ev["id"] and r in ALL_IDS]
    if rel:
        b.append("<h2>Related events</h2><ul>" + "".join(f"<li><a href='events/{e_(r)}.html'>{e_(ALL_IDS[r])}</a></li>" for r in rel) + "</ul>")
    b.append("<h2>Check for yourself</h2><ol>")
    for src in ev.get("sources", []):
        arch = f" · <a href='{e_(src['archived_url'])}'>archived copy</a>" if src.get("archived_url") else ""
        b.append(f"<li id='{e_(src['id'])}'><a href='{e_(src['url'])}'>{e_(src['title'])}</a>, {e_(src['publisher'])}. <span class='note'>{e_(TIERS.get(src.get('tier'), ''))}{arch}</span></li>")
    b.append("</ol>")
    log = [c for c in ev.get("changelog", []) if c.get("change")]
    if log:
        b.append("<h2>Change log</h2><ol>" + "".join(f"<li><b>{e_(c.get('date'))}</b> {e_(c['change'])}</li>" for c in log) + "</ol>")
    b.append(f"<p class='note'>{'Last editorial review ' + e_(rec['last_reviewed']) + '. ' if rec.get('last_reviewed') else ''}Last checked {e_(ev.get('last_checked'))}.</p>")
    return "\n".join(b), describe(ev.get("summary") or rec.get("description") or s.get("what_happened") or ev["title"])

ALL_IDS = {}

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

def clone(template, base, title, desc, path, image, start, static_html, jsonld):
    """A copy of the app's index.html that opens at one story, with its own title and preview."""
    t = template.replace("<head>", '<head>\n<base href="../">', 1)
    t = re.sub(r"<title>.*?</title>", f"<title>{e_(title)} | Our Atrocities</title>", t, count=1, flags=re.S)
    t = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{e_(desc)}">', t, count=1)
    t = re.sub(r"<!-- seo:start -->.*?<!-- seo:end -->", "<!-- seo:start -->\n" + seo_head(base, title, desc, path, image, "article", jsonld) + "\n<!-- seo:end -->", t, count=1, flags=re.S)
    t = re.sub(r'<article id="story" class="story" hidden([^>]*)></article>',
               lambda m: f'<article id="story" class="story static-story"{m.group(1)}>{static_html}</article>', t, count=1)
    t = t.replace('<script type="module"', '<script>window.OA_START = ' + json.dumps(start) + ';</script>\n<script type="module"', 1)
    return t

def person_body(p, events_by_id):
    b = [f"<h1>{e_(p['name'])}</h1>", f"<p class='meta'>{e_(p.get('role', ''))}{(' · ' + e_(p['life'])) if p.get('life') else ''}</p>"]
    ev = events_by_id.get(p.get("event"))
    if ev: b.append(f"<p class='meta'>Part of {e_(ev['title'])}</p>")
    b += [f"<p>{e_(x)}</p>" for x in p.get("story", [])]
    if p.get("afterward"): b.append(f"<h2>Afterward</h2><p>{e_(p['afterward'])}</p>")
    b.append("<h2>Sources</h2><ol>" + "".join(f"<li><a href='{e_(s_['url'])}'>{e_(s_['title'])}</a>, {e_(s_.get('publisher', ''))}</li>" for s_ in p.get("sources", [])) + "</ol>")
    return "\n".join(b)

def index_body(events):
    """All events grouped by era, then by how the U.S. relates to them; good actions listed last."""
    row = lambda ev: f"<li><a href='{e_(ev['id'])}.html'>{e_(ev['title'])}</a> <span class='note'>{e_(ev['date']['display'])}</span></li>"
    good = [e for e in events if e.get("kind") in ("good", "positive")]
    rest = sorted([e for e in events if e not in good], key=year)
    counts = {k: sum(1 for e in rest if (e.get("us_role") or {}).get("bucket") == k) for k in US_ROLES}
    b = ["<h1>All events</h1><p><a href='../library.html'>Open the interactive research library</a></p>", "<p class='note'>" + " · ".join(f"{e_(v)}: {counts[k]}" for k, v in US_ROLES.items()) + "</p>",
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

def history_body(name, h, events, state=False):
    """A country's (or U.S. state's) general history: sourced turning points, then the events on the map tied to it."""
    srcs = {s["id"]: (i + 1, s) for i, s in enumerate(h.get("sources", []))}
    b = [f"<h1>{e_(name)}: general history</h1>", f"<p class='meta'>{e_(h.get('summary', ''))}</p>", "<h2>Turning points</h2><ul>"]
    for t in h.get("turning_points", []):
        n = srcs.get(t.get("source"))
        link = f" <a href='../events/{e_(t['event'])}.html'>Read the entry</a>" if t.get("event") else ""
        b.append(f"<li><b>{e_(t['year'])}: {e_(t['title'])}.</b> {e_(t['text'])}" + (f" <sup>[{n[0]}]</sup>" if n else "") + link + "</li>")
    b.append("</ul>")
    if state:
        b.insert(1, "<p class='meta'>A U.S. state. <a href='united-states.html'>U.S. general history</a> &middot; <a href='index.html'>All states and countries</a></p>")
        here = [e for e in events if state_of(e) == name]
        resp = []
    else:
        here = [e for e in events if name in [c.strip() for c in str(e["location"].get("country", "")).split(";")]]
        resp = [e for e in events if any(r.get("party") == name for r in e.get("responsible", [])) and e not in here]
    row = lambda e: f"<li><a href='../events/{e_(e['id'])}.html'>{e_(e['title'])}</a> <span class='note'>{e_(e['date']['display'])}</span></li>"
    if here: b.append(f"<h2>Events on the map in {e_(name)} ({len(here)})</h2><ul>" + "".join(row(e) for e in sorted(here, key=year)) + "</ul>")
    if resp: b.append(f"<h2>Events elsewhere where {e_(name)} was responsible ({len(resp)})</h2><ul>" + "".join(row(e) for e in sorted(resp, key=year)) + "</ul>")
    b.append("<h2>Sources</h2><ol>" + "".join(f"<li><a href='{e_(s['url'])}'>{e_(s['title'])}</a>, {e_(s['publisher'])}" + ("" if s.get("checked") else " <span class='note'>(not yet checked)</span>") + "</li>" for _, (_, s) in sorted(srcs.items(), key=lambda x: x[1][0])) + "</ol>")
    return "\n".join(b)

def main():
    events = json.loads((ROOT / "data" / "events.json").read_text(encoding="utf-8"))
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
    index_path = ROOT / "index.html"
    template = index_path.read_text(encoding="utf-8")
    # Home page preview tags.
    home_desc = "A free public 3D globe of documented atrocities, war crimes, covert programs and the good governments did, with every claim linked to its source."
    template = re.sub(r"<!-- seo:start -->.*?<!-- seo:end -->", "<!-- seo:start -->\n" + seo_head(base, "Our Atrocities: a documented world map", home_desc, "", f"{base}assets/og/site.jpg", "website",
                      {"@context": "https://schema.org", "@type": "WebSite", "name": "Our Atrocities", "url": base}) + "\n<!-- seo:end -->", template, count=1, flags=re.S)
    index_path.write_text(template, encoding="utf-8")
    OUT.mkdir(exist_ok=True)
    by_id = {e["id"]: e for e in events}
    ALL_IDS.update({e["id"]: e["title"] for e in events})
    for ev in events:
        body, desc = event_page(ev)
        ld = {"@context": "https://schema.org", "@type": "Article", "headline": ev["title"], "description": desc,
              "dateModified": ev.get("last_checked"), "about": {"@type": "Event", "name": ev["title"], "startDate": str(ev["date"].get("start")),
              "location": {"@type": "Place", "name": ev["location"].get("name")}}, "image": og_image(base, ev["id"])}
        (OUT / f"{ev['id']}.html").write_text(clone(template, base, ev["title"], desc, f"events/{ev['id']}.html", og_image(base, ev["id"]),
                                                   {"event": ev["id"]}, body, ld), encoding="utf-8")
    pdir = ROOT / "people"; pdir.mkdir(exist_ok=True)
    for p in people:
        desc = describe(p.get("summary") or (p.get("story") or [p["name"]])[0])
        ld = {"@context": "https://schema.org", "@type": "Article", "headline": p["name"], "description": desc, "about": {"@type": "Person", "name": p["name"]}, "image": og_image(base, p["id"])}
        (pdir / f"{p['id']}.html").write_text(clone(template, base, p["name"] + " — personal story", desc, f"people/{p['id']}.html", og_image(base, p["id"]),
                                                   {"person": p["id"]}, person_body(p, by_id), ld), encoding="utf-8")
    hist_path = ROOT / "data" / "history.json"
    hdata = json.loads(hist_path.read_text(encoding="utf-8")) if hist_path.exists() else {}
    hist, states = hdata.get("countries", {}), hdata.get("us_states", {})
    US_STATES[:] = list(states)
    hdir = ROOT / "history"; hdir.mkdir(exist_ok=True)
    for name, h in hist.items():
        (hdir / f"{slug(name)}.html").write_text(page(f"{name}: general history", h.get("summary", ""), history_body(name, h, events), f"history/{slug(name)}.html"), encoding="utf-8")
    for name, h in states.items():
        (hdir / f"us-{slug(name)}.html").write_text(page(f"{name}: state history", h.get("summary", ""), history_body(name, h, events, state=True), f"history/us-{slug(name)}.html"), encoding="utf-8")
    (hdir / "index.html").write_text(page("General history by country and U.S. state", "Sourced turning points in each country's and U.S. state's history, with the events on the map tied to it.",
        "<h1>General history by country</h1><p class='meta'>Click a country or U.S. state on the globe to see its history beside the events there.</p><ul>" +
        "".join(f"<li><a href='{slug(n)}.html'>{e_(n)}</a></li>" for n in sorted(hist)) + "</ul>" +
        ("<h2>U.S. states</h2><ul>" + "".join(f"<li><a href='us-{slug(n)}.html'>{e_(n)}</a></li>" for n in sorted(states)) + "</ul>" if states else ""), "history/index.html"), encoding="utf-8")
    (OUT / "index.html").write_text(page("All events", "Every documented event on the Our Atrocities map, by era and by U.S. relationship.", "<p><a href='../library.html'>Open the searchable research library →</a></p>" + index_body(events), "events/index.html"), encoding="utf-8")
    urls = [base] + [f"{base}events/{e['id']}.html" for e in events] + [f"{base}people/{p['id']}.html" for p in people] + [f"{base}events/index.html", f"{base}research.html", f"{base}about.html", f"{base}history/index.html", f"{base}library.html", f"{base}collections.html", f"{base}people/index.html", f"{base}transparency.html", f"{base}methodology.html", f"{base}now.html", f"{base}progress.html", f"{base}workspace.html", f"{base}glossary.html", f"{base}source.html"] + [f"{base}history/{slug(n)}.html" for n in hist] + [f"{base}history/us-{slug(n)}.html" for n in states]
    (ROOT / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
        "".join(f"  <url><loc>{e_(u)}</loc></url>\n" for u in urls) + "</urlset>\n", encoding="utf-8")
    (ROOT / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {base}sitemap.xml\n", encoding="utf-8")
    print(f"Wrote {len(events)} event pages, {len(people)} people pages and sitemap.xml")
    import build_theia_index
    n, m, size = build_theia_index.build()
    print(f"Wrote data/theia-index.json: {n} entries, {m} personal stories, {size // 1024} KB")

if __name__ == "__main__":
    main()
