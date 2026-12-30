"""Write people/<id>.html, the profile of each person in Human Cost, and people/names.html, the wall of names:
the second view of Human Cost. remembrance.html, its address until December 2026, leads there. It also fills the parts of
people/index.html that come from data (the jump menu).

Everything shown comes from data/people.json (docs/evidence-standard.md, section 9), data/portraits.json and data/people-groups.json (the ten
sections, and the lines on the wall). A part a profile does not have yet is left out, and the page says what is still missing.
scripts/build_pages.py runs this.
"""
import json, re
from build_now import ROOT, day, e_, es, read

PARTS = [  # key in "profile", heading, Spanish, what to call it when it is missing
    ("background", "Early life", "Primeros años", "early life"),
    ("family", "Family and community", "Familia y comunidad", "family and community"),
    ("work", "Work and interests", "Trabajo e intereses", "work and interests"),
]
PAPERS = json.loads((ROOT / "data" / "photos.json").read_text(encoding="utf-8"))

def groups():
    """data/people-groups.json, checked: everyone on Human Cost is in at least one section, and every id exists."""
    cfg, folk, events = read("people-groups.json"), {p["id"]: p for p in read("people.json")["people"]}, {e["id"]: e for e in read("events.json")}
    everyone = set(folk) | {l["id"] for l in read("leaders.json")["leaders"] if l.get("spoke_up")} | {b["id"] for e in events.values() for b in e.get("exposed_by") or [] if b.get("id")}
    keys = {g["id"] for g in cfg["groups"]}
    bad = [f"{i} is in no section" for i in everyone - set(cfg["people"])] + [f"{i} is not on Human Cost" for i in set(cfg["people"]) - everyone]
    bad += [f"{i}: unknown section" for i, k in cfg["people"].items() if not k or not set(k) <= keys]
    bad += [f"community {c['id']}: unknown record or person" for c in cfg["communities"] if c["event"] not in events or not set(c["people"]) <= set(folk)]
    bad += [f"wall: no story for {w['id']}" for w in cfg["wall"] if w["id"] not in folk]
    if bad: raise SystemExit("data/people-groups.json: " + "; ".join(sorted(bad)))
    return cfg

def write(H):
    """H holds what build_pages.py shares: header, footer, base, version, seo_head, og_image, describe, events, people."""
    cfg, portraits, media, near = groups(), read("portraits.json"), read("media.json")["events"], {n["id"] for n in read("web.json")["nodes"]}
    names = {g["id"]: g for g in cfg["groups"]}
    by_id, folk, v, base = H["events"], {p["id"]: p for p in H["people"]}, f"?v={H['version']}", H["base"]
    ids_of = lambda p: list(dict.fromkeys([p["event"]] + (p.get("events") or [])))
    small = lambda src: re.sub(r"^(assets/photos/.+)\.webp$", r"\1-small.webp", src)
    face = lambda pid: small(portraits[pid]["src"]) if pid in portraits else ""

    def cite(p, text):
        order = [s["id"] for s in p["sources"]]
        def mark(m):
            if m.group(1) not in order: raise SystemExit(f"{p['id']} has no source {m.group(1)}")
            n = order.index(m.group(1)) + 1
            return f'<a class="ref" href="people/{p["id"]}.html#source-{m.group(1)}" aria-label="Source {n}">[{n}]</a>'
        return re.sub(r"\s*\[(s\d+)\]", mark, e_(text))

    def licence(m):
        return f'<a href="{e_(m["link"])}" target="_blank" rel="noopener">{e_(m["credit"])}</a>' + (f', <a href="{e_(m["license_url"])}" target="_blank" rel="noopener">{e_(m["license"])}</a>' if m.get("license_url") else f', {e_(m["license"][0].lower() + m["license"][1:])}' if m.get("license") else "")

    def profile(p):
        pid, prof, m, here = p["id"], p.get("profile") or {}, portraits.get(p["id"]), f"people/{p['id']}.html"
        records, parts = [by_id[i] for i in ids_of(p) if i in by_id], []
        def part(slug, title, spanish, html):
            if html: parts.append((slug, title, spanish, html))
        paras = lambda key: "".join(f"<p>{cite(p, t)}</p>" for t in prof.get(key) or [])
        for key, title, spanish, _ in PARTS: part(key, title, spanish, paras(key))
        part("story", "What happened", "Lo que pasó", "".join(f"<p>{cite(p, t)}</p>" for t in p["story"]))
        part("acts", "What they did", "Lo que hicieron", paras("acts"))
        quotes = [q for q in p.get("quotes") or [] if q.get("quote")]
        when = lambda d: day(d) if d else ""
        part("words", "Testimony", "Testimonio", "".join(f'<blockquote>“{e_(q["quote"])}”<cite>{e_(q["speaker"])}{", " + when(q["date"]) if q.get("date") and str(q["date"]) not in q["speaker"] else ""}{cite(p, " [" + q["source_id"] + "]")}</cite></blockquote>' for q in quotes))
        docs = []
        for d in p.get("documents") or []:
            own = PAPERS.get(d["src"], {"w": 1200, "h": 900})
            docs.append(f'<li><figure><a class="pf-frame" href="{e_(d["src"])}" target="_blank" aria-label="Open the full picture: {e_(d["title"])}"><img src="{e_(small(d["src"]))}" alt="{e_(d["alt"])}" width="{own["w"]}" height="{own["h"]}" loading="lazy"></a><figcaption><b>{e_(d["title"])}</b><span>{e_(d["kind"])}{", " + e_(d["date"]) if d.get("date") else ""}</span><p>{e_(d["text"])}</p><small>{licence(d)}</small></figcaption></figure></li>')
        part("documents", "Letters, photographs and documents", "Cartas, fotografías y documentos", f'<ul class="pf-docs">{"".join(docs)}</ul>' if docs else "")
        dates = [t for t in p.get("timeline") or [] if t.get("text")]
        part("dates", "Key dates", "Fechas clave", '<ol class="pf-dates">' + "".join(f'<li><b>{when(t["date"])}</b><span>{cite(p, t["text"] + (" [" + t["source_id"] + "]" if t.get("source_id") else ""))}</span></li>' for t in dates) + "</ol>" if dates else "")
        wishes = p.get("family_wishes") or p.get("remembered_by")
        part("remembrance", "Legacy and remembrance", "Legado y recuerdo", paras("remembrance") + (f'<p class="pf-wishes">{e_(wishes)}</p>' if wishes else ""))

        cards = []
        for ev in records:
            pic = next((x for x in media.get(ev["id"], []) if x.get("src", "").startswith("assets/")), None)
            cards.append(f'<li><a href="events/{e_(ev["id"])}.html">{f"""<img src="{e_(small(pic["src"]))}" alt="" loading="lazy">""" if pic else ""}<span><b>{e_(ev["title"])}</b><small>{e_(ev["date"]["display"])} · {e_(ev["location"]["name"])}</small></span></a></li>')
        others = [q for q in H["people"] if q is not p and set(ids_of(q)) & set(ids_of(p))]
        more = "".join(f'<li><a href="people/{e_(q["id"])}.html">{f"""<img src="{e_(face(q["id"]))}" alt="" loading="lazy">""" if face(q["id"]) else ""}<span><b>{e_(q["name"])}</b><small>{e_(q["role"])}</small></span></a></li>' for q in others)
        part("records", "Related records", "Registros relacionados", f'<ul class="pf-links">{"".join(cards)}</ul>' + (f'<h3>{es("Others from the same history", "Otras personas de la misma historia")}</h3><ul class="pf-links is-people">{more}</ul>' if more else ""))
        part("sources", "Sources", "Fuentes", '<ol class="pf-sources">' + "".join(f'<li id="source-{e_(s["id"])}" tabindex="-1"><a href="{e_(s["url"])}" target="_blank" rel="noopener">{e_(s["title"])}</a><span>{e_(s.get("publisher", ""))}{". Read " + day(s["checked"]) if s.get("checked") else ""}</span></li>' for s in p["sources"]) + "</ol>")

        missing = [word for key, _, _, word in PARTS if not prof.get(key)]
        gap = f'<p class="pf-gap">We have not yet written about {", ".join(missing[:-1]) + " or " + missing[-1] if len(missing) > 1 else missing[0]}. <a href="report.html">Tell us about a source</a> we should read.</p>' if missing else ""
        if m: portrait = f'<figure class="pf-portrait"><img src="{e_(m["src"])}" alt="{e_(m["alt"])}" fetchpriority="high"><figcaption>{licence(m)}</figcaption></figure>'
        else:
            # Survivors who may be living are never pictured, so the page does not suggest that a photo is on its way.
            portrait = f'<p class="pf-noface">{e_(p["portrait_note"])}</p>' if p.get("portrait_note") else ""
        state = "" if p.get("status") == "published" else f'<p class="pf-review">{es("This story is under review. We are still checking its facts and quotes against the sources.", "Esta historia está en revisión. Aún comprobamos sus datos y citas con las fuentes.")}</p>'
        chips = "".join(f'<a href="people/index.html?role={k}">{es(names[k]["name"], names[k]["es"])}</a>' for k in cfg["people"][pid])
        menu = "".join(f'<li><a href="{here}#{s}">{es(t, sp)}</a></li>' for s, t, sp, _ in parts)
        note = bool(p.get("content_warning"))
        changed = max([c.get("date", "") for c in p.get("changelog") or []] or [""])
        web = f'<a class="record-go" href="web.html#node={e_(pid)}">{es("View on the Historical Web", "Ver en la Red histórica")}</a>' if pid in near else ""
        light = f'<a class="record-go" href="sanctuary.html#flame=person:{e_(pid)}">{es("Light a candle", "Encender una vela")}</a>' if pid in {w["id"] for w in cfg["wall"]} else ""
        body = "".join(f'<section class="pf-part" id="{s}" aria-labelledby="{s}-h"><h2 id="{s}-h">{es(t, sp)}</h2>{h}</section>' for s, t, sp, h in parts)
        title, desc = p["name"], H["describe"](p.get("summary") or p["story"][0])
        ld = {"@context": "https://schema.org", "@type": "Article", "headline": title, "description": desc, "about": {"@type": "Person", "name": title}, "image": H["og_image"](base, pid)}
        return f"""<!DOCTYPE html>
<html lang="en"><head><base href="../"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e_(title)} | Our Atrocities</title><meta name="description" content="{e_(desc)}">
{H["seo_head"](base, title, desc, here, H["og_image"](base, pid), "article", ld)}
<link rel="icon" href="assets/img/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="assets/img/favicon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="assets/img/apple-touch-icon.png"><link rel="stylesheet" href="assets/css/research.css{v}"><link rel="stylesheet" href="assets/css/profile.css{v}">
<script src="assets/js/profile.js{v}"></script></head>
<body class="profile-page"><!-- Written by scripts/build_people.py. Edit that file or data/people.json, not this one. --><a class="skip" href="{here}#main">Skip to content</a>{H["header"]}
<main class="container" id="main">
<nav class="pf-crumbs" aria-label="Breadcrumb"><a id="pf-back" href="people/index.html">← <span data-es="Costo humano">Human Cost</span></a></nav>
<article id="profile" class="{"is-noted" if note else ""}" data-person="{e_(pid)}">{"<script>window.OAProfileNote&&OAProfileNote()</script>" if note else ""}
<header class="pf-head{"" if m else " no-face"}">{portrait if m else ""}<div><p class="pf-groups">{chips}</p><h1>{e_(title)}</h1><p class="pf-life">{e_(p.get("life", ""))}</p><p class="pf-role">{e_(p["role"])}</p>
<div class="pf-go"><a class="record-go" href="atlas.html#person={e_(pid)}">{es("View on the Atlas", "Ver en el Atlas")}</a>{web}{light}<button type="button" class="btn" data-cite-title="{e_(title)}" data-cite-path="{here}" data-cite-date="{e_(changed)}">{es("Cite this page", "Citar esta página")}</button></div>{"" if m else portrait}</div></header>
{f'''<div class="pf-note"><p>{es("This story describes violence and loss.", "Esta historia describe violencia y pérdida.")}</p><button type="button" class="btn primary" id="ack">{es("Continue reading", "Seguir leyendo")}</button></div>''' if note else ""}
<div class="pf-body"><nav class="pf-menu" aria-label="On this page"><ol>{menu}</ol></nav><div class="pf-text">{state}<p class="pf-summary">{e_(p.get("summary", ""))}</p>{body}
<footer class="pf-end">{gap}<p>{"Last checked " + day(p["last_checked"]) + ". " if p.get("last_checked") else ""}<a href="report.html?page={here}">Report a mistake</a> <a href="methodology.html#people">How we tell people’s stories</a></p></footer></div></div>
</article></main>{H["footer"]}
<script defer src="assets/js/shared-navigation.js{v}"></script><script defer src="assets/js/cite.js{v}"></script></body></html>
"""

    out = ROOT / "people"
    for p in H["people"]: (out / f"{p['id']}.html").write_text(profile(p), encoding="utf-8")

    # The wall of names. Alphabetical by last name, no counts and no reactions: nobody here is ranked against anybody else.
    last = lambda w: re.sub(r"[^a-z ]", "", (w.get("sort") or (w.get("name") or folk[w["id"]]["name"]).split(" (")[0].split()[-1]).lower())
    wall = []
    for w in sorted(cfg["wall"], key=lambda w: (last(w), w.get("name") or folk[w["id"]]["name"])):
        p, name = folk[w["id"]], w.get("name") or folk[w["id"]]["name"]
        pic = f'<img src="{e_(face(w["id"]))}" alt="{e_(portraits[w["id"]]["alt"])}" loading="lazy">' if face(w["id"]) else ""
        wall.append(f'<li class="{"has-face" if pic else ""}"><a href="people/{e_(w["id"])}.html">{pic}<span class="wall-name">{e_(name)}</span><span class="wall-years">{e_(w["years"])}</span><span class="wall-line">{e_(w["line"])}</span></a></li>')
    credits = "".join(f'<li>{e_(folk[i]["name"])}: {licence(portraits[i])}</li>' for i in dict.fromkeys(w["id"] for w in cfg["wall"]) if face(i))
    places = "".join(f'<li><a href="events/{e_(c["event"])}.html">{e_(c["name"])}</a></li>' for c in cfg["communities"])
    desc = "The people in this archive who have died, by name, with a line about who each of them was."
    page = f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><base href="../"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Wall of names, Human Cost | Our Atrocities</title><meta name="description" content="{desc}">
{H["seo_head"](base, "Wall of names", desc, "people/names.html", f"{base}assets/og/site.jpg", "website")}
<link rel="icon" href="assets/img/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="assets/img/favicon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="assets/img/apple-touch-icon.png"><link rel="stylesheet" href="assets/css/research.css{v}"><link rel="stylesheet" href="assets/css/profile.css{v}"><script src="assets/js/profile.js{v}"></script></head>
<body class="wall-page"><!-- Written by scripts/build_people.py. Edit that file or data/people-groups.json, not this one. --><a class="skip" href="people/names.html#main">Skip to content</a>{H["header"]}
<main class="container" id="main"><header class="wall-head"><nav class="hc-views" aria-label="Human Cost"><a href="people/index.html" data-es="Historias">Stories</a><a href="people/names.html" aria-current="page" data-es="Muro de nombres">Wall of names</a></nav><h1 data-es="Muro de nombres">Wall of names</h1><p data-es="Quiénes fueron, antes de lo que les hicieron.">Who they were, before what was done to them.</p></header>
<ol class="wall">{"".join(wall)}</ol>
<section class="wall-unnamed"><h2 data-es="Y todos los que no podemos nombrar">And everyone we cannot name</h2><p>Most of the people in this archive left no name in the records we have. They belonged to families and places like these.</p><ul>{places}</ul></section>
<section class="wall-how"><p>The names are in alphabetical order. Nobody is ranked, and the page counts no visits or reactions. Only people who have died are here, and each line comes from the story it opens.</p><p class="link-row"><a href="sanctuary.html#flame">Light a candle at the Eternal Flame</a> <a href="report.html">Ask us to change or remove a name</a></p><details><summary>Photo credits</summary><ul>{credits}</ul></details></section>
</main>{H["footer"]}<script defer src="assets/js/shared-navigation.js{v}"></script></body></html>
"""
    (out / "names.html").write_text(page, encoding="utf-8")
    (ROOT / "remembrance.html").write_text("""<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Wall of names | Our Atrocities</title>
<!-- Written by scripts/build_people.py. The Remembrance Wall is now a view inside Human Cost. Old links go there. -->
<script>location.replace('people/names.html'+location.search+location.hash);</script>
<noscript><meta http-equiv="refresh" content="0;url=people/names.html"></noscript>
<meta name="robots" content="noindex,follow"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body><p>The Remembrance Wall is now the wall of names, inside Human Cost. <a href="people/names.html">Open the wall of names</a>.</p></body></html>
""", encoding="utf-8")

    index = out / "index.html"; html = index.read_text(encoding="utf-8")
    jump = "".join(f'<a href="people/index.html#{g["id"]}">{es(g["name"], g["es"])}</a>' for g in cfg["groups"])
    html, n = re.subn(r"<!-- jump:start -->.*?<!-- jump:end -->", lambda _: f"<!-- jump:start -->{jump}<!-- jump:end -->", html, count=1, flags=re.S)
    if not n: raise SystemExit("people/index.html has lost its jump:start and jump:end markers")
    index.write_text(html, encoding="utf-8")
    return sum(bool(p.get("profile")) for p in H["people"])
