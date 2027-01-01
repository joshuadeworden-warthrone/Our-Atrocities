"""Write standards.html: what the archive promises about judging sources, publishing and preserving, and what it does not yet do.

The words are in data/standards.json and the numbers are counted from the records at each build. data/formats.json comes from scripts/check_files.py.
How to change it: docs/standards.md. scripts/build_pages.py runs this; `python3 scripts/build_standards.py --check` only checks the data.
"""
import json, re, sys
from build_now import ROOT, e_, es, read
from build_academy import FOOT, OUT, tag
from build_missions import day, texts

STATE = {"yes": ("Met", "Se cumple"), "part": ("In part", "En parte"), "no": ("Not yet", "Todavía no")}


def counts():
    """Every number the page may use, from the archive's own data."""
    x = read("events.json"); E = x if isinstance(x, list) else x["events"]
    P = [e for e in E if e["status"] == "published"]; S = [s for e in E for s in e["sources"]]; PS = [s for e in P for s in e["sources"]]
    files = [json.loads(f.read_text(encoding="utf-8")) for f in (ROOT / "data/evidence").glob("*.json")]
    rated = sum(bool(e.get("claim_ratings")) for e in E); archived = sum(bool(s["archived_url"]) for s in S)
    return {"records": len(E), "published": len(P), "review": len(E) - len(P), "sources": len(S), "pubsources": len(PS), "reliable": sum(bool(s.get("reliability")) for s in S),
            "opened": sum(str(s.get("link_status", "")).startswith("opened and read") for s in PS), "archived": archived, "unarchived": len(S) - archived, "rated": rated, "unrated": len(E) - rated,
            "disputed": sum(bool(e["sections"].get("what_is_disputed")) for e in P), "sentences": sum(bool(f.get("claims")) for f in files), "corrections": len(read("corrections.json")["corrections"]), "photos": len(read("photos.json"))}


def rules(d): return [r for s in d["standards"] for g in s["groups"] for r in g["rules"]]


def load():
    d = read("standards.json"); n = counts(); f = read("formats.json")
    def stop(why): raise SystemExit(f"data/standards.json: {why}")
    for t in texts(d):
        if not (t.get("en") and t.get("es")): stop(f"a text lacks one language: {t}")
        for k, style in (("en", "{:,}"), ("es", "{}")):
            for name in re.findall(r"\{(\w+)\}", t[k]):
                if name not in n: stop(f"nothing counts {{{name}}}")
                # Spanish parts thousands with a space only from five digits on.
                t[k] = t[k].replace(f"{{{name}}}", style.format(n[name]) if k == "en" or n[name] < 10000 else f"{n[name]:,}".replace(",", "\u00a0"))
    seen = {"levels", "kinds"} | {s["id"] for s in d["standards"]}
    for r in rules(d):
        if r["id"] in seen: stop(f'two things on the page are called {r["id"]}')
        seen.add(r["id"])
        if r["state"] not in STATE: stop(f'{r["id"]} has an unknown state')
        if (r["state"] != "yes") != ("lack" in r): stop(f'{r["id"]}: say what is missing when it is not fully met, and only then')
    for a in d["levels"]["areas"]:
        if a["level"] not in range(5) or "next" not in a: stop("an area needs its level, 0 to 4, and what comes next")
    listed = [k for x in d["formats"] for k in x["kinds"]]
    if len(set(listed)) != len(listed) or set(f["count"]) != set(listed): stop(f'the kinds of file differ from data/formats.json: {set(f["count"]) ^ set(listed)}')
    d["_files"] = f
    return d


def more(x):
    if "href" not in x: return ""
    away = OUT if x["href"].startswith("https:") else ""
    return f'<p class="st-more"><a href="{e_(x["href"])}"{away}>{es(e_(x["link"]["en"]), x["link"]["es"])}</a></p>'


def row(r):
    en, spanish = STATE[r["state"]]
    lack = f'<div class="st-lack"><dt>{es("Not yet met", "Aún no se cumple")}</dt>{tag("dd", r["lack"])}</div>' if "lack" in r else ""
    return (f'<li class="st-rule is-{r["state"]}" id="{r["id"]}"><div>{tag("h4", r["name"])}<p class="st-state">{es(en, spanish)}</p></div><div>{tag("p", r["rule"], " class=st-ask")}'
            f'<dl><div><dt>{es("What we do now", "Lo que hacemos ahora")}</dt>{tag("dd", r["now"])}</div>{lack}</dl>{more(r)}</div></li>')


def section(s):
    x = s.get("example"); shown = f'<div class="st-example">{tag("h3", x["title"])}{tag("p", x["text"])}{more(x)}</div>' if x else ""
    groups = "".join((tag("h3", g["title"], " class=st-group") if "title" in g else "") + f'<ul class="st-rules">{"".join(row(r) for r in g["rules"])}</ul>' for g in s["groups"])
    return f'<section id="{s["id"]}" aria-labelledby="{s["id"]}-h">{tag("h2", s["title"], f""" id="{s["id"]}-h" """.rstrip())}{tag("p", s["lead"], " class=aca-lead")}{shown}{groups}</section>'


def levels(d):
    L = d["levels"]
    def line(a):
        said = es(f'Level {a["level"]} of 4', f'Nivel {a["level"]} de 4') if a["level"] else es("Below level 1", "Por debajo del nivel 1")
        dots = "".join(f'<i{" class=on" if n < a["level"] else ""}></i>' for n in range(4))
        return f'<li><div>{tag("h4", a["name"])}<p class="st-level"><span class="st-dots" aria-hidden="true">{dots}</span>{said}</p></div><div>{tag("p", a["why"])}<p class="st-next"><b>{es("Next:", "Lo siguiente:")}</b> {es(e_(a["next"]["en"]), a["next"]["es"])}</p></div></li>'
    f = d["_files"]
    kinds = "".join(f'<tr><th scope="row">{es(e_(x["name"]["en"]), x["name"]["es"])}</th><td>{sum(f["count"][k] for k in x["kinds"]):,}</td></tr>' for x in d["formats"])
    return (f'<section id="levels" aria-labelledby="levels-h">{tag("h2", L["title"], " id=levels-h")}{tag("p", L["lead"], " class=aca-lead")}<ul class="st-levels">{"".join(map(line, L["areas"]))}</ul>{tag("p", L["note"], " class=st-note")}{more(L)}'
            f'<div id="kinds" class="st-formats">{tag("h3", {"en": "The kinds of file we keep", "es": "Los tipos de archivo que guardamos"})}<p>{es("A program opened every file and looked at how it begins, to see that it is what its name says. Last done on ", "Un programa abrió cada archivo y miró cómo empieza, para ver que es lo que dice su nombre. Última vez: ")}{day(f["checked"])}.</p>'
            f'<table><thead><tr><th scope="col">{es("Kind", "Tipo")}</th><th scope="col">{es("Files", "Archivos")}</th></tr></thead><tbody>{kinds}</tbody></table></div></section>')


def write(ctx):
    d = load(); R = rules(d); v = f'?v={ctx["version"]}'
    title = "Our standards"; desc = "What this archive promises about judging sources, publishing and preserving, and what it does not yet do."
    def tally(k):
        mine = [r for r in R if r["state"] == k]; en, spanish = STATE[k]
        return f'<div class="is-{k}"><dt><b>{len(mine)}</b> <span class="st-state">{es(en, spanish)}</span></dt><dd>' + ", ".join(f'<a href="#{r["id"]}">{es(e_(r["name"]["en"]), r["name"]["es"])}</a>' for r in mine) + "</dd></div>"
    css = "".join(f'<link rel="stylesheet" href="assets/css/{n}.css{v}">' for n in ("research", "academy", "standards"))
    nav = "".join(f'<li><a href="#{s["id"]}">{es(e_(s["title"]["en"]), s["title"]["es"])}</a></li>' for s in d["standards"] + [{"id": "levels", "title": d["levels"]["title"]}])
    (ROOT / "standards.html").write_text(f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{title} | Our Atrocities</title><meta name="description" content="{desc}">
{ctx["seo"](title, desc, "standards.html")}
<link rel="icon" href="assets/img/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="assets/img/favicon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="assets/img/apple-touch-icon.png">{css}</head>
<body><!-- Written by scripts/build_standards.py. Edit that file or data/standards.json, not this one. --><a class="skip" href="#main">Skip to content</a>{ctx["header"]("")}
<main class="aca st" id="main"><header class="aca-hero"><h1 data-es="Nuestras normas">Our standards</h1>
<p class="aca-lead" data-es="Lo que prometemos y lo que todavía no cumplimos.">What we promise, and what we do not do yet.</p>
<p class="aca-sub">{es("How we choose records and rate evidence is on the ", "Cómo elegimos los registros y calificamos las pruebas está en la página de ")}<a href="methodology.html">{es("Methodology page", "Metodología")}</a>{es(". This page measures us against our own rules. Last reviewed ", ". Esta página nos mide con nuestras propias reglas. Última revisión: ")}{day(d["checked"])}.</p>
<dl class="st-tally">{tally("no")}{tally("part")}{tally("yes")}</dl></header>
<nav class="st-nav" aria-label="On this page" data-es-label="En esta página"><ul>{nav}</ul></nav>
{"".join(section(s) for s in d["standards"])}{levels(d)}
<section class="st-end"><p>{es("Do you see something we got wrong, or a promise we should make? ", "¿Ves algo que hicimos mal o una promesa que deberíamos hacer? ")}<a href="report.html">{es("Tell us", "Avísanos")}</a>.</p></section></main>
''' + FOOT.format(r="") + "".join(f'<script defer src="assets/js/{n}.js{v}"></script>' for n in ("research-tools", "standards", "shared-navigation")) + "</body></html>\n", encoding="utf-8")
    return paths()


def paths(): return ["standards.html"]


if __name__ == "__main__":
    if "--check" in sys.argv:
        R = rules(load()); print("Standards: " + ", ".join(f'{sum(r["state"] == k for r in R)} {STATE[k][0].lower()}' for k in STATE))
    else: raise SystemExit("Run scripts/build_pages.py, or this file with --check.")
