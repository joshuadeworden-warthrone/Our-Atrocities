"""Generate a plain HTML page per event (events/<id>.html) plus events/index.html.

These pages let search engines and readers without JavaScript see every event.
Run from the repository root:  python3 scripts/build_pages.py
"""
import html, json, pathlib, re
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

ASSET_V = "20261226k"
e_ = lambda s: html.escape(str(s if s is not None else ""))
US_ROLES = {"perpetrated": "Perpetrated by the U.S.", "backed": "U.S.-backed or complicit",
            "response": "U.S. witness, relief or response", "none": "Little or no U.S. role"}
ERAS = [(-10000, 1491, "Before 1492"), (1492, 1775, "1492 to 1775"), (1776, 1899, "1776 to 1899"), (1900, 1945, "1900 to 1945"),
        (1946, 1991, "Cold War, 1946 to 1991"), (1992, 2019, "1992 to 2019"), (2020, 9999, "2020 to today")]

def year(ev):
    m = re.search(r"-?\d{3,4}", str(ev["date"].get("start", "")))
    return int(m.group(0)) if m else 0

def end_year(ev):
    """Last year of the event, as endYear in assets/js/app.js."""
    m = re.search(r"-?\d{3,4}", str(ev["date"].get("end") or ev["date"].get("start") or ""))
    return int(m.group(0)) if m else 0

def cited(ev, text):
    """Escape text and turn inline markers like [s3] into numbered source references."""
    return re.sub(r"\s*\[(s\d+)\]", lambda m: ref(ev, m.group(1)), e_(text))

NAV_LINKS = [("index.html", "Evidence Vault"), ("atlas.html", "Atlas of Humanity"), ("web.html", "Historical Web"), ("people/index.html", "Human Cost")]
MORE_LINKS = [("power.html", "Power and Accountability"), ("collections.html", "Collections"), ("now.html", "Now · updates"), ("progress.html", "Acts of Humanity · progress &amp; repair"), ("history/index.html", "Country histories"),
              ("transparency.html", "Transparency"), ("methodology.html", "Evidence standard"), ("research.html", "Research sources"), ("about.html", "About our mission")]

def site_header(root):
    """The same Our Atrocities header (logo, wordmark, nav) used on the research pages. root is the path to the site root."""
    nav = "".join(f'<a href="{root}{h}">{t}</a>' for h, t in NAV_LINKS)
    more = "".join(f'<a href="{root}{h}">{t}</a>' for h, t in MORE_LINKS)
    return (f'<header class="site-header"><div class="header-inner"><a class="wordmark" href="{root}index.html">'
            f'<span class="brand-symbol oa-logo" aria-hidden="true"></span><span>Our <strong>Atrocities</strong></span></a>'
            f'<nav class="site-nav" aria-label="Main navigation">{nav}<details class="nav-more"><summary>More</summary><div>{more}</div></details></nav></div></header>')

def atlas_nav():
    """The same links in the Atlas header. More repeats the main links for phones, where the header has no room for them."""
    nav = "".join(f'<a href="{h}"{" aria-current=" + chr(34) + "page" + chr(34) if h == "atlas.html" else ""}>{t}</a>' for h, t in NAV_LINKS)
    more = "".join(f'<a class="oa-nav-dup" href="{h}">{t}</a>' for h, t in NAV_LINKS) + "".join(f'<a href="{h}">{t}</a>' for h, t in MORE_LINKS)
    return f'<nav class="oa-institution-nav" aria-label="Research navigation">{nav}<details class="oa-nav-more"><summary>More</summary><div>{more}</div></details></nav>'

def section_of(ev):
    """The Atlas tab an event opens under. Same rule as fitSectionToEvent in assets/js/app.js."""
    if ev.get("kind") in ("positive", "good"): return "good"
    if ev.get("evidence_strength") in ("unproven", "disproven"): return "claims"
    types = [ev["type"]["primary"]] + ev["type"].get("secondary", [])
    return "covert" if ev.get("theory") or ev.get("corporate") or {"covert-program", "human-experimentation", "covert-intervention"} & set(types) else ""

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

# Keep in step with OUTCOMES in assets/js/accountability.js (scripts/check_accountability.py compares them).
OUTCOMES = {"convicted": "Convicted", "fined": "Fined", "paid": "Paid", "admitted": "Admitted wrong", "disciplined": "Disciplined, not tried",
            "honor-removed": "Honors removed", "mixed": "Mixed", "dismissed": "Paid, then case dropped", "moved": "Moved to another post",
            "acquitted": "Acquitted", "none": "Never charged", "promoted": "Promoted", "no-verdict": "No verdict",
            "dropped": "Charges dismissed", "overturned": "Verdict overturned", "honored": "Later honored",
            "pardoned": "Pardoned", "immunity": "Given immunity", "refused": "Refused to pay",
            "sanctioned": "Under sanctions", "wanted": "Arrest warrant issued", "ordered": "Ordered to pay", "compensated": "Were paid instead", "released": "Held, then released", "uncharged": "No charges yet",
            "absentia": "Sentenced, but had fled", "toolate": "Died before a ruling", "unpunished": "Not punished"}

def accountability_html(ev):
    """The `accountability` object as plain HTML, in the same three places app.js puts it."""
    a = ev.get("accountability") or {}
    c = lambda t: cited(ev, t)
    when = lambda x: f"<b>{e_(x['when'])}.</b> " if x.get("when") else ""
    out = {"story": [], "said": [], "end": []}
    if a.get("warnings"):
        out["story"].append("<h2>Warning signs ignored</h2><ol>" + "".join(f"<li>{when(x)}<b>{e_(x['who'])}.</b> {c(x['text'])} <b>What came of it:</b> {c(x['then'])}</li>" for x in a["warnings"]) + "</ol>")
    if a.get("carried"):
        out["story"].append(f"<h2>How it was carried out</h2><p>{c(a['carried']['intro'])}</p><ol>" + "".join(f"<li>{when(x)}<b>{e_(x['name'])}.</b> {c(x['text'])}</li>" for x in a["carried"]["steps"]) + "</ol>")
    if a.get("failed"):
        f = a["failed"]
        out["story"].append(f"<h2>{e_(f.get('title') or 'How the system failed')}</h2><p>{c(f['intro'])}</p><ol>" + "".join(f"<li>{when(x)}<b>{e_(x['name'])}.</b> <b>What they had:</b> {c(x['had'])} <b>What they did:</b> {c(x['did'])}</li>" for x in f["steps"]) + "</ol>")
    if a.get("said"):
        out["said"].append("<h2>What they said, and what the records show</h2>" + "".join(f"<blockquote>{c(x['said'])}<br><span class='note'>{e_(x['who'])}{', ' + e_(x['when']) if x.get('when') else ''}</span></blockquote><p><b>The records show:</b> {c(x['record'])}</p>" for x in a["said"]))
    if a.get("fates"):
        out["end"].append("<h2>What happened to those responsible</h2><ul>" + "".join(f"<li><b>{e_(x['name'])}</b>{', ' + e_(x['role']) if x.get('role') else ''}. <b>{OUTCOMES[x['outcome']]}.</b> {c(x['text'])}</li>" for x in a["fates"]) + "</ul>")
    if a.get("after"):
        t = a["after"]
        out["end"].append("<h2>What changed afterward</h2><ol>" + "".join(f"<li>{when(x)}{c(x['text'])}</li>" for x in t["changed"]) + "</ol>"
                          + "".join(f"<p><b>What was never put right:</b> {c(x)}</p>" for x in t.get("never", []))
                          + (f"<p><b>Protections today:</b> {c(t['today'])}</p>" if t.get("today") else ""))
    return out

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
    acc = accountability_html(ev)
    b.extend(acc["story"])
    said = [q for q in s.get("what_those_responsible_said", []) if q.get("quote") or q.get("summary")]
    if said:
        b.append("<h2>What those responsible said</h2>")
        for q in said:
            body_ = f"“{e_(q['quote'])}”" if q.get("quote") else cited(ev, q["summary"])
            b.append(f"<blockquote>{body_}<br><span class='note'>{e_(q['speaker'])}, {e_(q.get('date'))}{ref(ev, q.get('source_id'))}</span></blockquote>")
    b.extend(acc["said"] + acc["end"])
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
    xb = [x for x in ev.get("exposed_by", []) if x.get("name")]
    if xb:
        b.append("<h2>Who exposed it</h2>")
        for x in xb:
            b.append(f"<h3>{e_(x['name'])}{(' · ' + e_(x['role'])) if x.get('role') else ''}</h3>"
                     + (f"<p>{cited(ev, x['what_they_did'])}</p>" if x.get("what_they_did") else "")
                     + (f"<p><b>What happened to them:</b> {cited(ev, x['what_happened_after'])}</p>" if x.get("what_happened_after") else ""))
    dc = [d for d in ev.get("declassified", []) if d.get("what")]
    out = ev.get("came_out", [])
    if out:
        b.append("<h2>How it came to light</h2>" + "".join(f"<p><b>{e_(CAME_OUT[t['how']])}.</b> {e_(t['quote'])}</p>" for t in out))
    if dc:
        b.append(("" if out else "<h2>How it came to light</h2>") + "<ol>" + "".join(f"<li><b>{e_(d.get('date'))}</b> {e_(d['what'])}{ref(ev, d.get('source_id'))}</li>" for d in dc) + "</ol>")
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
    b.extend(claim_evidence_html(ev))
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
        days.append(f'<article class="vault-day" hidden><figure><a href="events/{e_(i)}.html?view=text" tabindex="-1" aria-hidden="true">{img}</a><figcaption>{credit}</figcaption></figure>'
                    f'<div><p class="vault-when">{e_(ev["date"]["display"])}</p><h3><a href="events/{e_(i)}.html?view=text">{e_(ev["title"])}</a></h3><p>{e_(describe(ev["sections"]["what_happened"], 230))}</p>'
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

def clone(template, base, title, desc, path, image, start, static_html, jsonld, section="", gated=False, older=False):
    """A copy of the app's atlas.html that opens at one story, with its own title and preview."""
    t = template.replace("<head>", '<head>\n<base href="../">', 1)
    t = re.sub(r"<title>.*?</title>", f"<title>{e_(title)} | Our Atrocities</title>", t, count=1, flags=re.S)
    t = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{e_(desc)}">', t, count=1)
    t = re.sub(r"<!-- seo:start -->.*?<!-- seo:end -->", "<!-- seo:start -->\n" + seo_head(base, title, desc, path, image, "article", jsonld) + "\n<!-- seo:end -->", t, count=1, flags=re.S)
    t = re.sub(r'<article id="story" class="story" hidden([^>]*)></article>',
               lambda m: f'<article id="story" class="story static-story is-static{" gated" if gated else ""}"{m.group(1)}>{static_html}</article>', t, count=1)
    # The first paint must match what the scripts will show: the story is open, under its own tab.
    t = t.replace("<body>", '<body class="story-open">', 1)
    if older:   # app.js moves the timeline back for these, which counts as one filter
        t = t.replace('<span id="filter-count"></span>', '<span id="filter-count">(1)</span>', 1)
    if section:
        t = t.replace('data-section="" aria-pressed="true"', 'data-section="" aria-pressed="false"', 1).replace(f'data-section="{section}" aria-pressed="false"', f'data-section="{section}" aria-pressed="true"', 1)
    t = t.replace('<script type="module"', '<script>window.OA_START = ' + json.dumps(start) + ';</script>\n<script type="module"', 1)
    return t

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

def hist_page(title, desc, body, canonical, root="../", script=""):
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
{body}
</main>
<footer class="footer"><span>Our Atrocities · Independent, evidence-led public archive</span><nav aria-label="Footer"><a href="{root}methodology.html">Methodology</a><a href="{root}transparency.html">Transparency</a><a href="{root}research.html">Research sources</a><a href="{root}about.html#support">Support</a><a href="https://github.com/joshuadeworden-warthrone/Our-Atrocities/issues/new?template=report-error.yml">Report an error</a></nav></footer>
<script defer src="{root}assets/js/shared-navigation.js?v={ASSET_V}"></script>{script}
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
    b.append("<p class='hist-note muted'>Spotted an error or a missing turning point? <a href='https://github.com/joshuadeworden-warthrone/Our-Atrocities/issues/new?template=report-error.yml'>Tell us</a>.</p>")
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
        links = [f"<a href='../events/{e_(r)}.html?view=text'>{e_(by_id[r]['title'])}</a>" for r in ids or [] if r in by_id]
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
                       + "".join(f"<li class='{k}'><span class='lt-year'>{y}</span><a href='../events/{e_(e['id'])}.html?view=text'>{e_(e['title'])}</a><span class='lt-kind'>{ {'good': 'Acts of Humanity', 'protest': 'Protest', 'justice': 'Accountability'}.get(k, 'Harm') }</span></li>" for y, e, k in tl) + "</ol></section>")
    rel = [r for r in l.get("records", []) if r in by_id]
    if rel:
        out.append("<section class='hist-section' id='records'><div class='hist-section-head'><h2>Related records on the map</h2></div><ul class='ledger-list'>"
                   + "".join(f"<li><a href='../events/{e_(r)}.html?view=text'>{e_(by_id[r]['title'])}</a></li>" for r in rel) + "</ul></section>")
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
    out.append("<p class='hist-note muted'>Spotted an error or something missing? <a href='https://github.com/joshuadeworden-warthrone/Our-Atrocities/issues/new?template=report-error.yml'>Tell us</a>.</p>")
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
    # index.html is the Evidence Vault (the home page). atlas.html is the globe, and the template for every event and story page.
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
    ALL_IDS.update({e["id"]: e["title"] for e in events})
    for ev in events:
        body, desc = event_page(ev)
        ld = {"@context": "https://schema.org", "@type": "Article", "headline": ev["title"], "description": desc,
              "dateModified": ev.get("last_checked"), "about": {"@type": "Event", "name": ev["title"], "startDate": str(ev["date"].get("start")),
              "location": {"@type": "Place", "name": ev["location"].get("name")}}, "image": og_image(base, ev["id"])}
        (OUT / f"{ev['id']}.html").write_text(clone(template, base, ev["title"], desc, f"events/{ev['id']}.html", og_image(base, ev["id"]),
                                                   {"event": ev["id"]}, body, ld, section_of(ev), older=end_year(ev) < 1992), encoding="utf-8")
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
            (pdir / f"{l['id']}.html").write_text(hist_page(title, describe(l.get("summary", l["name"])), leader_body(l, by_id, group[i-1] if i else None, group[i+1] if i + 1 < len(group) else None), f"people/{l['id']}.html"), encoding="utf-8")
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
    urls = [base] + [f"{base}events/{e['id']}.html" for e in events] + [f"{base}people/{p['id']}.html" for p in people + leaders] + [f"{base}events/index.html", f"{base}research.html", f"{base}about.html", f"{base}history/index.html", f"{base}atlas.html", f"{base}collections.html", f"{base}web.html", f"{base}people/index.html", f"{base}power.html", f"{base}transparency.html", f"{base}methodology.html", f"{base}now.html", f"{base}progress.html", f"{base}workspace.html", f"{base}glossary.html", f"{base}source.html"] + [f"{base}history/{slug(n)}.html" for n in hist] + [f"{base}history/us-{slug(n)}.html" for n in states]
    (ROOT / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
        "".join(f"  <url><loc>{e_(u)}</loc></url>\n" for u in urls) + "</urlset>\n", encoding="utf-8")
    (ROOT / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {base}sitemap.xml\n", encoding="utf-8")
    print(f"Wrote {len(events)} event pages, {len(people)} people pages, {len(leaders)} leader pages and sitemap.xml")
    import build_theia_index
    n, m, size = build_theia_index.build()
    import build_web
    web = build_web.build()
    topics = build_web.build_topics()
    import build_web_front
    build_web_front.write(topics, web)
    build_web.write_near(web, topics)
    build_web.write_lessons(web, topics)
    print(f"Wrote data/web.json: {len(web['nodes'])} entries, {len(web['links'])} links")
    print(f"Wrote data/theia-index.json: {n} entries, {m} personal stories, {size // 1024} KB")

if __name__ == "__main__":
    main()
