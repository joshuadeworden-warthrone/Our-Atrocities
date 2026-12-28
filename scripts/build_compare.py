"""Write the Evidence Comparison Laboratory: one page in compare/ for each file in data/compare/.

A comparison sets several accounts of one event side by side, question by question. The page can be read whole without scripts, with every
passage and our reading of it; assets/js/compare.js then turns it into a bench where a visitor picks two accounts and judges them first.
How it works and how to add a comparison: docs/compare.md. `python3 scripts/build_compare.py --check` only checks the data.
"""
import json, sys
from build_now import ROOT, e_, es, read
from build_academy import FOOT, OUT, tag, two

RELATIONS = "apcs"  # agree, in part, conflict, one does not say


def load(path):
    x = json.loads(path.read_text(encoding="utf-8")); ids = [a["id"] for a in x["accounts"]]
    def stop(why): raise SystemExit(f"{path.relative_to(ROOT)}: {why}")
    if x["id"] != path.stem: stop("its id is not its file name")
    events = read("events.json"); ev = next((e for e in (events if isinstance(events, list) else events["events"]) if e["id"] == x["record"]), None)
    if not ev or ev.get("status") != "published": stop(f'{x["record"]} is not a published record')
    claims = {k["id"] for k in json.loads((ROOT / "data/evidence" / f'{x["record"]}.json').read_text(encoding="utf-8")).get("key_claims", [])}
    pairs = [(a, b) for i, a in enumerate(ids) for b in ids[i + 1:]]
    def both(o, at):  # every text has both languages
        if isinstance(o, dict):
            if ("en" in o) != ("es" in o) or ("en" in o and not (o["en"] and o["es"])): stop(f"a text lacks one language, {at}")
            for k, v in o.items(): both(v, f"{at}/{k}")
        elif isinstance(o, list):
            for i, v in enumerate(o): both(v, f"{at}/{i}")
    both(x, x["id"]); used = set()
    for q in x["questions"]:
        at = f'question {q["id"]}'
        if set(q["passages"]) != set(ids): stop(f"{at} must have a place for every account")
        if len(q["pairs"]) != len(pairs) or set(q["pairs"]) - set(RELATIONS): stop(f"{at} needs one relation for each of its {len(pairs)} pairs")
        for (a, b), rel in zip(pairs, q["pairs"]):
            if (rel == "s") != (q["passages"][a] is None or q["passages"][b] is None): stop(f"{at}: {a} and {b} are marked wrongly as silent or not")
        for a, p in q["passages"].items():
            if p is None:
                if q["id"] not in x["silent"]: stop(f"{at} does not say why {a} is silent")
                continue
            if p["source"] not in x["sources"]: stop(f"{at}: {a} quotes a source that is not listed")
            used.add(p["source"])
            for lang in ("en", "es"):
                if p["key"][lang] not in p["text"][lang]: stop(f"{at}: the marked words of {a} are not in its passage ({lang})")
        for n in q["notes"]:
            if tuple(n.split("-")) not in pairs: stop(f"{at} has a note for a pair that does not exist: {n}")
        if q.get("claim") and q["claim"] not in claims: stop(f"{at} links to a rated claim that is not there")
    front = next((q for q in x["questions"] if q["id"] == x["front"]["question"]), None)
    if not front or len(x["front"]["accounts"]) != 2 or not all(front["passages"].get(a) for a in x["front"]["accounts"]): stop("front needs one question and two accounts that answer it")
    if used != set(x["sources"]): stop("the sources listed are not the ones quoted")
    x["_event"] = ev
    return x


def page(ctx, x):
    root, v, ev = "../", f'?v={ctx["version"]}', x["_event"]; name = {a["id"]: a["name"] for a in x["accounts"]}
    title = f'Compare the evidence: {x["title"]["en"]}'; desc = "Set five accounts of one event side by side, judge where they agree and conflict, then see how the evidence compares. Every passage links to its source."
    photo = (read("media.json")["events"].get(x["record"]) or [None])[0]; size = read("photos.json").get(photo["src"], {}) if photo else {}
    cut = photo["src"].replace(".webp", "-small.webp") if photo else ""  # phones get the smaller copy
    small = f'<source media="(max-width:760px)" srcset="{root}{e_(cut)}">' if cut and (ROOT / cut).exists() else ""
    figure = (f'<figure class="cmp-photo"><div><picture>{small}<img src="{root}{e_(photo["src"])}" alt="{e_(photo["alt"])}" width="{size.get("w", 1200)}" height="{size.get("h", 800)}" fetchpriority="high"></picture></div><figcaption><span lang="en">{e_(photo["caption"])}</span> '
              f'<a href="{e_(photo["link"])}"{OUT}>{e_(photo["credit"])}</a></figcaption></figure>') if photo else ""
    people = "".join(f'<li><h3 data-es="{e_(a["name"]["es"])}">{e_(a["name"]["en"])}</h3>{tag("p", a["who"], " class=" + chr(34) + "cmp-who" + chr(34))}<dl><div><dt>{es("When", "Cuándo")}</dt><dd>{two(a["when"])}</dd></div>'
                     f'<div><dt>{es("How they knew", "Cómo lo sabían")}</dt><dd>{two(a["knew"])}</dd></div><div><dt>{es("What was at stake for them", "Qué se jugaban")}</dt><dd>{two(a["stake"])}</dd></div></dl></li>' for a in x["accounts"])
    def cell(q, a):
        p = q["passages"][a]
        if p is None: return f'<li><h4>{e_(name[a]["en"])}</h4><p>{e_(x["silent"][q["id"]]["en"])}</p></li>'
        return f'<li><h4>{e_(name[a]["en"])}: {e_(p["says"]["en"])}</h4><blockquote>{e_(p["text"]["en"])}</blockquote><p>{e_(p["via"]["en"]) + " " if "via" in p else ""}<a href="{e_(x["sources"][p["source"]]["url"])}">{e_(p["where"])}</a></p></li>'
    whole = "".join(f'<section><h3>{e_(q["ask"]["en"])}</h3><ul>{"".join(cell(q, a["id"]) for a in x["accounts"])}</ul><p>{e_(q["shows"]["en"])}</p><p>{e_(q["why"]["en"])}</p></section>' for q in x["questions"])
    srcs = "".join(f'<li><a href="{e_(s["url"])}"{OUT} lang="en">{e_(s["title"])}</a>, <span lang="en">{e_(s["publisher"])}</span></li>' for s in x["sources"].values())
    data = json.dumps({k: w for k, w in x.items() if k in ("id", "record", "title", "accounts", "sources", "questions", "silent")}, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    return (f'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{e_(title)} | Our Atrocities</title><meta name="description" content="{e_(desc)}">\n'
            f'{ctx["seo"](title, desc, f"compare/{x["id"]}.html")}\n<link rel="icon" href="{root}assets/img/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="{root}assets/img/favicon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="{root}assets/img/apple-touch-icon.png">'
            f'<link rel="stylesheet" href="{root}assets/css/research.css{v}"><link rel="stylesheet" href="{root}assets/css/compare.css{v}"><script>document.documentElement.classList.add("cmp-js")</script></head>\n'
            f'<body><!-- Written by scripts/build_compare.py. Edit that file or data/compare/, not this one. --><a class="skip" href="#main">Skip to content</a>{ctx["header"](root)}\n') + f'''<main class="cmp" id="main">
<header class="cmp-top"><div><p class="cmp-lab" data-es="Laboratorio de comparación de pruebas">Evidence Comparison Laboratory</p><h1 data-es="{e_(x["title"]["es"])}">{e_(x["title"]["en"])}</h1>
{"".join(tag("p", t) for t in x["scene"])}
<p class="cmp-small">{es("Content note: ", "Aviso de contenido: ")}{two(x["content"])}. <a href="{root}events/{e_(ev["id"])}.html" data-es="Leer el registro completo">Read the full record</a></p></div>{figure}</header>
<section class="cmp-bench" id="bench" aria-labelledby="bench-h" hidden><h2 id="bench-h" data-es="Pon dos relatos lado a lado">Put two accounts side by side</h2>
<div class="cmp-asks" id="cmp-asks" role="group" aria-label="Questions" data-es-label="Preguntas"></div>
<label class="cmp-pick"><span id="cmp-n"></span><b id="cmp-now"></b><select id="cmp-ask"></select></label>
<div class="cmp-table" id="cmp-table"><article class="cmp-sheet" id="cmp-a"></article><div class="cmp-seam" id="cmp-seam" aria-hidden="true"></div><article class="cmp-sheet" id="cmp-b"></article></div>
<div class="cmp-judge" id="cmp-judge"></div><div class="cmp-said" id="cmp-said" aria-live="polite"></div></section>
<section class="cmp-find" id="findings" aria-labelledby="find-h" hidden><h2 id="find-h" data-es="Tu conclusión">Your finding</h2><div id="cmp-find"></div></section>
<section class="cmp-people" aria-labelledby="people-h"><h2 id="people-h" data-es="Quién habla">Who is speaking</h2><ul>{people}</ul></section>
<section class="cmp-whole" aria-labelledby="whole-h"><h2 id="whole-h">The whole comparison</h2>{whole}</section>
<section class="cmp-doubt" aria-labelledby="doubt-h"><div><h2 id="doubt-h" data-es="Duda de esta comparación">Doubt this comparison</h2><ul>{"".join(tag("li", t) for t in x["doubt"])}</ul></div>
<div><h2 data-es="Fuentes">Sources</h2><ul>{srcs}</ul><p class="cmp-small"><label class="cmp-language">Language / Idioma <select id="cmp-language"><option value="en">English</option><option value="es">Español</option></select></label></p></div></section>
<script type="application/json" id="cmp-data">{data}</script></main>
{FOOT.format(r=root)}<script defer src="{root}assets/js/research-tools.js{v}"></script><script defer src="{root}assets/js/compare.js{v}"></script><script defer src="{root}assets/js/shared-navigation.js{v}"></script></body></html>
'''


def everything(): return [load(p) for p in sorted((ROOT / "data/compare").glob("*.json"))]


def paths(): return [f"compare/{p.stem}.html" for p in sorted((ROOT / "data/compare").glob("*.json"))]


def card(x):
    """What the Research Workspace shows of a comparison: its question and the marked words of two accounts."""
    q = next(q for q in x["questions"] if q["id"] == x["front"]["question"]); name = {a["id"]: a["name"] for a in x["accounts"]}
    return {"id": x["id"], "record": x["record"], "title": x["title"], "ask": q["ask"], "accounts": len(x["accounts"]), "questions": len(x["questions"]),
            "front": [{"name": name[a], "words": q["passages"][a]["key"]} for a in x["front"]["accounts"]]}


def listing(done): return json.dumps({"comparisons": [card(x) for x in done]}, ensure_ascii=False, indent=1) + "\n"


def write(ctx):
    """ctx: header(root) gives the site header, seo(title, desc, path) the head tags, version the stamp for files."""
    (ROOT / "compare").mkdir(exist_ok=True); done = everything()
    for x in done: (ROOT / "compare" / f'{x["id"]}.html').write_text(page(ctx, x), encoding="utf-8")
    (ROOT / "data/comparisons.json").write_text(listing(done), encoding="utf-8")
    return paths()


if __name__ == "__main__":
    if "--check" in sys.argv:
        done = everything()
        if (ROOT / "data/comparisons.json").read_text(encoding="utf-8") != listing(done): raise SystemExit("data/comparisons.json is out of date: run scripts/build_pages.py")
        print(f"Evidence comparisons: {len(done)}, every one complete in both languages")
    else: raise SystemExit("Run scripts/build_pages.py, or this file with --check.")
