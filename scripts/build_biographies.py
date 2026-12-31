"""Write the Biographies section: biographies/index.html and one page for each person in data/biographies.json.

These are people who changed the world, told with what their work cost them and others. Victims, survivors and witnesses are on Human Cost.
The rules, and how to add a person: docs/biographies.md. The pages use the look and the script of the personal profiles (profile.css, profile.js).
scripts/build_pages.py runs this; `python3 scripts/build_biographies.py --check` only checks the data.
"""
import json, re, sys
from build_now import ROOT, day, e_, es, read

LABELS = {"established": ("Established", "Establecido"), "well-documented": ("Well documented", "Bien documentado"), "contested": ("Contested", "En disputa"),
          "unproven": ("Unproven", "Sin probar"), "disproven": ("Disproven", "Refutado")}  # the five labels of docs/evidence-standard.md, section 10
BLOCKED = re.compile(r"https?://([\w-]+\.)*(wikipedia|wikimedia|wikiwand|fandom)\.\w+", re.I)  # "Not citable" in section 2


def texts(p):
    return [t for s in p["sections"] for t in s["text"]] + [c["text"] for c in p["claims"]] + p["remembrance"]


def load():
    """Every person, checked against the reasons a biography may not be built."""
    folk = sorted(read("biographies.json")["people"], key=lambda p: p["sort"])
    lists = [read("events.json"), read("good.json")]
    records = {e["id"]: e for x in lists for e in (x if isinstance(x, list) else x["events"])}
    profiles, ids, bad = {p["id"]: p for p in read("people.json")["people"]}, [p["id"] for p in folk], []
    taken = set(profiles) | {l["id"] for l in read("leaders.json")["leaders"]}
    for p in folk:
        say = lambda why: bad.append(f'{p.get("id")}: {why}')
        for k in ("name", "life", "role", "summary", "sections", "claims", "remembrance", "sources", "changelog", "last_checked"):
            if not p.get(k): say(f"has no {k}")
        if ids.count(p["id"]) > 1 or p["id"] in taken: say("already has a page on this site")
        if p["status"] not in ("review", "published"): say("status is review or published")
        if p["status"] == "published" and p.get("review_notes"): say("is published but still has review notes")
        own = [s["id"] for s in p["sources"]]; cited = {m for t in texts(p) for m in re.findall(r"\[(s\d+)\]", t)}
        if len(own) != len(set(own)): say("lists a source id twice")
        for i in sorted(cited - set(own)): say(f"cites {i}, which is not in its sources")
        for i in sorted(set(own) - cited): say(f"lists {i} but never cites it")
        for t in texts(p):
            if not re.search(r"\[s\d+\]", t): say(f"has a paragraph with no source: {t[:60]}")
        for s in p["sources"]:
            if BLOCKED.match(s["url"]): say(f'{s["id"]} is a site we do not cite')
            if s.get("tier") not in (1, 2, 3) or not s.get("link_status"): say(f'{s["id"]} needs a tier and a link_status')
        if not any(s["tier"] == 1 for s in p["sources"]): say("has no Tier 1 source")
        for c in p["claims"]:
            if c["label"] not in LABELS: say(f'"{c["claim"]}" has an unknown label')
        for i in p.get("records", []):
            if records.get(i, {}).get("status") != "published": say(f"{i} is not a published record")
        for i in p.get("people", []):
            if profiles.get(i, {}).get("status") != "published": say(f"{i} is not a published story")
        for i in p.get("related", []):
            if i not in ids: say(f"{i} has no biography")
        for x in p.get("links", []):
            if not (ROOT / x["href"]).exists(): say(f'{x["href"]} does not exist')
    faces = read("portraits.json")
    bad += [f"{i}: its portrait has no {k}" for i in ids if i in faces for k in ("src", "alt", "credit", "link", "license") if not faces[i].get(k)]
    if bad: raise SystemExit("data/biographies.json:\n  " + "\n  ".join(bad))
    return folk, records, profiles


def licence(m):
    words = m["license"][0].lower() + m["license"][1:]
    return f'<a href="{e_(m["link"])}" target="_blank" rel="noopener">{e_(m["credit"])}</a>, ' + (f'<a href="{e_(m["license_url"])}" target="_blank" rel="noopener">{e_(words)}</a>' if m.get("license_url") else e_(words))


def head(ctx, title, desc, path, kind):
    v = f'?v={ctx["version"]}'
    return (f'<!DOCTYPE html>\n<html lang="en"><head><base href="../"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n<title>{e_(title)} | Our Atrocities</title><meta name="description" content="{e_(desc)}">\n'
            f'{ctx["seo"](title, desc, path, kind)}\n<link rel="icon" href="assets/img/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="assets/img/favicon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="assets/img/apple-touch-icon.png">'
            f'<link rel="stylesheet" href="assets/css/research.css{v}"><link rel="stylesheet" href="assets/css/profile.css{v}"><link rel="stylesheet" href="assets/css/biographies.css{v}">\n<script src="assets/js/profile.js{v}"></script></head>\n'
            f'<body class="profile-page bio-page"><!-- Written by scripts/build_biographies.py. Edit that file or data/biographies.json, not this one. --><a class="skip" href="{path}#main">Skip to content</a>{ctx["header"]}\n')


def tail(ctx):
    v = f'?v={ctx["version"]}'
    return f'{ctx["footer"]}\n<script defer src="assets/js/shared-navigation.js{v}"></script><script defer src="assets/js/cite.js{v}"></script></body></html>\n'


def page(ctx, p, folk, records, profiles):
    here, order, names = f'biographies/{p["id"]}.html', [s["id"] for s in p["sources"]], {q["id"]: q for q in folk}

    def cite(text):
        def mark(m):
            n = order.index(m.group(1)) + 1
            return f'<a class="ref" href="{here}#source-{m.group(1)}" aria-label="Source {n}">[{n}]</a>'
        return re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", re.sub(r"\s*\[(s\d+)\]", mark, e_(text)))

    parts = [(s["id"], s["title"], s["es"], "".join(f"<p>{cite(t)}</p>" for t in s["text"])) for s in p["sections"]]
    rows = "".join(f'<li><h3>{e_(c["claim"])}</h3><p class="bio-label is-{c["label"]}">{es(*LABELS[c["label"]])}</p><p>{cite(c["text"])}</p></li>' for c in p["claims"])
    parts.append(("claims", "Fact and legend", "Realidad y leyenda", f'<ul class="bio-claims">{rows}</ul>'))
    parts.append(("remembrance", "Remembrance", "Recuerdo", "".join(f"<p>{cite(t)}</p>" for t in p["remembrance"])))
    item = lambda href, name, note: f'<li><a href="{href}"><span><b>{name}</b><small>{note}</small></span></a></li>'
    near = [item(f"events/{i}.html", e_(records[i]["title"]), e_(records[i]["date"]["display"])) for i in p.get("records", [])]
    near += [item(f"people/{i}.html", e_(profiles[i]["name"]), e_(profiles[i]["role"])) for i in p.get("people", [])]
    near += [item(f"biographies/{i}.html", e_(names[i]["name"]), es("Biography", "Biografía")) for i in p.get("related", [])]
    near += [item(x["href"], es(e_(x["en"]), x["es"]), "") for x in p.get("links", [])]
    if near: parts.append(("records", "Related records", "Registros relacionados", f'<ul class="pf-links">{"".join(near)}</ul>'))
    parts.append(("sources", "Sources", "Fuentes", '<ol class="pf-sources">' + "".join(
        f'<li id="source-{s["id"]}" tabindex="-1"><a href="{e_(s["url"])}" target="_blank" rel="noopener">{e_(s["title"])}</a><span>{e_(s["publisher"])}. Tier {s["tier"]}. {"Partly read" if s["link_status"].startswith("partly") else "Read"} {day(s["checked"])}{". " + e_(s["reliability"]) if s.get("reliability") else ""}</span></li>' for s in p["sources"]) + "</ol>"))
    weak = "".join(f"<li>{e_(n)}</li>" for n in p.get("review_notes", []))
    state = (f'<div class="pf-review">{es("This biography is under review. These points still need a stronger source:", "Esta biografía está en revisión. Estos puntos aún necesitan una fuente más sólida:")}<ul lang="en">{weak}</ul></div>') if p["status"] == "review" else ""
    menu = "".join(f'<li><a href="{here}#{s}">{es(e_(t), sp)}</a></li>' for s, t, sp, _ in parts)
    body = "".join(f'<section class="pf-part" id="{s}" aria-labelledby="{s}-h"><h2 id="{s}-h">{es(e_(t), sp)}</h2>{h}</section>' for s, t, sp, h in parts)
    note, changed = p.get("content_warning"), max(c["date"] for c in p["changelog"])
    warn = f'<div class="pf-note"><p>{es("This story describes violence and loss.", "Esta historia describe violencia y pérdida.")}</p><button type="button" class="btn primary" id="ack">{es("Continue reading", "Seguir leyendo")}</button></div>' if note else ""
    m = read("portraits.json").get(p["id"])
    face = f'<figure class="pf-portrait"><img src="{e_(m["src"])}" alt="{e_(m["alt"])}" fetchpriority="high"><figcaption>{licence(m)}</figcaption></figure>' if m else ""
    return head(ctx, p["name"], ctx["describe"](p["summary"]), here, "article") + f'''<main class="container" id="main">
<nav class="pf-crumbs" aria-label="Breadcrumb"><a id="pf-back" href="biographies/index.html">← <span data-es="Biografías">Biographies</span></a></nav>
<article id="profile" class="{"is-noted" if note else ""}" data-person="{e_(p["id"])}">{"<script>window.OAProfileNote&&OAProfileNote()</script>" if note else ""}
<header class="pf-head{"" if m else " no-face"}">{face}<div><h1>{e_(p["name"])}</h1><p class="pf-life">{e_(p["life"])}</p><p class="pf-role">{e_(p["role"])}</p>
<div class="pf-go"><button type="button" class="btn" data-cite-title="{e_(p["name"])}" data-cite-path="{here}" data-cite-date="{e_(changed)}">{es("Cite this page", "Citar esta página")}</button></div></div></header>
{warn}
<div class="pf-body"><nav class="pf-menu" aria-label="On this page"><ol>{menu}</ol></nav><div class="pf-text">{state}<p class="pf-summary">{e_(p["summary"])}</p>{body}
<footer class="pf-end"><p>Last checked {day(p["last_checked"])}. <a href="report.html?page={here}">Report a mistake</a> <a href="methodology.html">How we check</a></p></footer></div></div>
</article></main>''' + tail(ctx)


def home(ctx, folk):
    desc = "People who changed the world: what they made, what it cost them and others, and which famous stories about them are true."
    faces = read("portraits.json")
    pic = lambda p: f'<img src="{e_(faces[p["id"]]["src"])}" alt="" width="88" height="112">' if p["id"] in faces else ""
    rows = "".join(f'<li><a href="biographies/{p["id"]}.html">{pic(p)}<span class="bio-name">{e_(p["name"])}</span><span class="bio-years">{e_(p["life"])}</span><span class="bio-line">{e_(p["role"])}</span></a></li>' for p in folk)
    return head(ctx, "Biographies", desc, "biographies/index.html", "website") + f'''<main class="container" id="main"><header class="wall-head"><h1 data-es="Biografías">Biographies</h1>
<p>{es("People who changed the world. Each page tells what they made, what it cost them and others, and which famous stories about them are true.", "Personas que cambiaron el mundo. Cada página cuenta lo que crearon, lo que les costó a ellas y a otros, y qué historias famosas son ciertas.")}</p></header>
<ul class="bio-list">{rows}</ul>
<p class="bio-more">{es("The people harmed by the events in this archive come first, on", "Las personas dañadas por los hechos de este archivo van primero, en")} <a href="people/index.html" data-es="El costo humano">Human Cost</a>.</p></main>''' + tail(ctx)


def write(ctx):
    """ctx: header, footer, version, describe, and seo(title, desc, path, kind)."""
    folk, records, profiles = load(); out = ROOT / "biographies"; out.mkdir(exist_ok=True)
    for p in folk: (out / f'{p["id"]}.html').write_text(page(ctx, p, folk, records, profiles), encoding="utf-8")
    (out / "index.html").write_text(home(ctx, folk), encoding="utf-8")
    return paths()


def paths(): return ["biographies/index.html"] + [f'biographies/{p["id"]}.html' for p in read("biographies.json")["people"]]


if __name__ == "__main__":
    if "--check" in sys.argv:
        folk, _, _ = load()
        print(f'Biographies: {len(folk)} people, {sum(len(p["sources"]) for p in folk)} sources, {sum(p["status"] == "review" for p in folk)} under review')
    else: raise SystemExit("Run scripts/build_pages.py, or this file with --check.")
