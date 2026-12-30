"""Write the Historical Expeditions as pages: expeditions/<id>.html for each one in data/atlas/expeditions.json.

The Atlas shows the same texts on the globe (assets/js/expeditions.js). The page needs no scripts and no 3D: every stop in order, a drawn map
of the journey, the photographs and the sources. Every sentence of a stop, and every reason to go on to the next, names a source or the build stops.
How it works: docs/atlas-in-motion.md. scripts/build_pages.py runs this; `python3 scripts/build_expeditions.py --check` only checks the data.
"""
import json, sys
from build_now import ROOT, e_, es, read
from build_academy import FOOT, OUT, tag, two


def webp_size(path):
    """Width and height from the file itself, so that pages can be built without an image library."""
    b = path.read_bytes()[:30]
    if b[8:16] != b"WEBPVP8 ": raise SystemExit(f"{path}: save it as an ordinary lossy WebP")
    return int.from_bytes(b[26:28], "little") & 0x3FFF, int.from_bytes(b[28:30], "little") & 0x3FFF


def load():
    places = {p["id"]: p for p in read("atlas/places.json")["places"]}
    records = {e["id"] for e in read("events.json") if e.get("status") == "published"}; papers = {d["id"] for d in read("documents.json")["documents"]}
    out = read("atlas/expeditions.json")["expeditions"]; powers = json.loads((ROOT / "assets/borders/powers.json").read_text(encoding="utf-8"))["powers"]
    for x in out:
        def stop(why): raise SystemExit(f'data/atlas/expeditions.json, {x["id"]}: {why}')
        def said(t):
            if not (t.get("en") and t.get("es")): stop(f"a text lacks one language: {t}")
        used = set()
        for t in [x["title"], x["years"], x["lead"], x["question"], x["end"], *x["ask"], *[t for m in x["more"] for t in m[1:]]]: said(t)
        if x["record"] not in records: stop(f'{x["record"]} is not a published record')
        for i, s in enumerate(x["stops"]):
            if s.get("close"):
                if s["close"] not in places: stop(f'{s["id"]}: {s["close"]} is not in data/atlas/places.json')
                s["lat"], s["lng"], s["point"] = places[s["close"]]["lat"], places[s["close"]]["lng"], None
            elif not (s["point"]["source"].startswith("https://") and s["altitude"] >= .2): stop(f'{s["id"]} needs a source for its position and a height the Earth picture can bear')
            if i and not s.get("lead"): stop(f'{s["id"]} does not say why the journey goes there')
            if s.get("record", x["record"]) not in records: stop(f'{s["record"]} is not a published record')
            if s.get("document") and s["document"]["id"] not in papers: stop(f'{s["document"]["id"]} is not in the document reader')
            if s.get("film") and not (ROOT / s["film"]["link"].split("#")[0]).exists(): stop(f'{s["film"]["link"]} is not there')
            if not s.get("pictures") and not s.get("close") and not s.get("gap") and not s.get("ways") and not s.get("land") and not s.get("counts"): stop(f'{s["id"]} has no picture and does not say so')
            if s.get("years") and (s["years"] != sorted(set(s["years"])) or len(s["years"]) < 2 or s["year"] != s["years"][0]): stop(f'{s["id"]}: years go forward, and the first is the year of the stop')
            for w in s.get("ways", []):
                said(w["to"])
                if not all(-90 <= p[0] <= 90 and -180 <= p[1] <= 180 for p in (w["a"], w["b"])): stop(f'{s["id"]}: an end of a line is not on the Earth')
            if s.get("follow"):  # the land of one power, as measured on the border maps
                said(s["follow"]["title"]); power = next((p for p in powers if p["names"] == s["follow"]["names"]), None)
                if not power or not s.get("years"): stop(f'{s["id"]}: follow needs years, and names a power of data/borders/powers.json')
                held = lambda y: next((n for a, n in reversed(power["land"]) if a <= y), 0)
                if s.get("land") != [[y, held(y)] for y in s["years"]]: stop(f'{s["id"]}: land is not what assets/borders/powers.json says')
            if s.get("counts") and (len(s["counts"]) < 2 or [c[0] for c in s["counts"]] != sorted({c[0] for c in s["counts"]}) or not s.get("counted")): stop(f'{s["id"]}: counts go forward in time, and `counted` names their source')
            if s.get("counted"):
                said(s["counted"]); used |= set(s["counted"]["src"])
                if not s["counted"]["src"] or set(s["counted"]["src"]) - set(x["sources"]): stop(f'{s["id"]}: the counts name no listed source')
            if "look" in s and not (s.get("ways") or s.get("follow")) or (s.get("ways") or s.get("follow")) and not s.get("wide"): stop(f'{s["id"]}: look and wide belong to a stop with lines or a power to follow')
            for t in [s["name"], s["place"], s["when"], s["title"], *[s[k] for k in ("note", "gap") if k in s]]: said(t)
            for t in s["text"] + ([s["lead"]] if i else []):
                said(t)
                if not t.get("src"): stop(f'no source named for: {t["en"]}')
                for k in t["src"]:
                    if k not in x["sources"]: stop(f"names a source that is not listed: {k}")
                used |= set(t["src"])
            for p in s.get("pictures", []):
                for k in ("alt", "caption", "date", "license"): said(p[k])
                if not p["source"].startswith("https://") or not (ROOT / p["file"]).exists(): stop(f'{p["file"]} is missing, or its archive page is')
        idle = set(x["sources"]) - used
        if idle: stop(f"lists sources that nothing uses: {sorted(idle)}")
        for s in x["sources"].values():
            if not s.get("read") or not (s["url"].startswith("https://") or (ROOT / s["url"]).exists()): stop(f'{s["title"]} needs an address and the day it was read')
        for m in x["more"]:
            if not (ROOT / m[0]).exists(): stop(f"leads to {m[0]}, which is not there")
    return out


def land():
    """The coastlines of the Atlas's own small country file, as one SVG path. One unit is one degree, west and north at the top left."""
    t = json.loads((ROOT / "assets/vendor/countries-110m.json").read_text(encoding="utf-8")); (sx, sy), (tx, ty) = t["transform"]["scale"], t["transform"]["translate"]; arcs = []
    for a in t["arcs"]:
        x = y = 0; line = []
        for dx, dy in a: x += dx; y += dy; line.append((x * sx + tx + 180, 90 - (y * sy + ty)))
        arcs.append(line)
    d = []
    for g in t["objects"]["land"]["geometries"] if t["objects"]["land"]["type"] == "GeometryCollection" else [t["objects"]["land"]]:
        for poly in g["arcs"] if g["type"] == "MultiPolygon" else [g["arcs"]]:
            for ring in poly:
                pts = []
                for i in ring: line = arcs[i] if i >= 0 else arcs[~i][::-1]; pts += line[1:] if pts else line
                for k in range(1, len(pts)):  # a coast that crosses the edge of the map goes on past it, and is drawn at the other side too
                    pts[k] = (pts[k][0] - 360 * round((pts[k][0] - pts[k - 1][0]) / 360), pts[k][1])
                far = [x for x, _ in pts]
                for shift in [0] + ([360] if min(far) < 0 else []) + ([-360] if max(far) > 360 else []): d.append("M" + "L".join(f"{x + shift:.1f} {y:.1f}" for x, y in pts) + "Z")
    return "".join(d)


def chart(x):
    """The world with the journey on it. A leg that crosses the edge of the map is drawn on both sides."""
    at = lambda s: (s["lng"] + 180, 90 - s["lat"]); pts = [at(s) for s in x["stops"]]; line = ""
    for i, (a, b) in enumerate(zip(pts, pts[1:])):
        way = (b[0] - a[0] + 540) % 360 - 180  # the short way round, drawn twice if it leaves the map on one side
        for shift in ({0} | ({360, -360} if abs((b[0] - a[0])) > 180 else set())): line += f"M{a[0] + shift:.1f} {a[1]:.1f}l{way:.1f} {b[1] - a[1]:.1f}"
    put, dots = [], ""
    for i, p in enumerate(pts, 1):  # numbers that would cover each other step aside
        q = next(((p[0] + dx, p[1] + dy) for dx, dy in ((0, 0), (0, -9), (9, 0), (-9, 0), (0, 9), (9, -9), (-9, -9), (9, 9), (-9, 9), (0, -18), (0, 18)) if all((p[0] + dx - u) ** 2 + (p[1] + dy - v) ** 2 > 72 for u, v in put)), p); put.append(q)
        dots += f'<path class="ex-stem" d="M{p[0]:.1f} {p[1]:.1f}L{q[0]:.1f} {q[1]:.1f}"/><circle cx="{q[0]:.1f}" cy="{q[1]:.1f}" r="4"/><text x="{q[0]:.1f}" y="{q[1] + 1.6:.1f}">{i}</text>'
    return f'<svg class="ex-map" viewBox="0 8 360 132" role="img" aria-labelledby="ex-map-t"><title id="ex-map-t" data-es="Mapa del mundo con las paradas numeradas en orden">Map of the world with the stops numbered in order</title><path class="ex-land" d="{land()}"/><path class="ex-line" d="{line if x.get("line", True) else ""}"/>{dots}</svg>'


def table(s, note):
    """The numbers the globe shows growing: the land of a power, or the people of a city."""
    when = lambda y: es(f"{-y} BCE", f"{-y} a. e. c.") if y < 0 else str(y)
    if s.get("land"): rows, head, how = [(y, es(f"about {n:,} km²", f"unos {n:,} km²".replace(",", ".")) if n else es("not on the map", "no está en el mapa")) for y, n in s["land"]], es("Land held", "Tierra controlada"), es("Measured on the Atlas’s border maps, so approximate.", "Medida en los mapas de fronteras del Atlas, así que es aproximada.")
    else: rows, head, how = [(y, es(f"{n:,}", f"{n:,}".replace(",", "."))) for y, n in s["counts"]], es("People", "Personas"), two(s["counted"]) + note(s["counted"])
    return f'<table class="ex-count"><thead><tr><th scope="col">{es("Year", "Año")}</th><th scope="col">{head}</th></tr></thead><tbody>' + "".join(f'<tr><th scope="row">{when(y)}</th><td>{v}</td></tr>' for y, v in rows) + f'</tbody></table><p class="ex-small">{how}</p>'


def ends(s):
    return {k: ", ".join(dict.fromkeys(w["to"][k] for w in s["ways"])) for k in ("en", "es")}


def page(ctx, x):
    root = "../"; v = f'?v={ctx["version"]}'; order = list(x["sources"]); path = f'expeditions/{x["id"]}.html'; title = f'{x["title"]["en"]}: Historical Expedition'
    note = lambda t: "".join(f'<a class="ex-n" href="#source-{order.index(s) + 1}" aria-label="Source {order.index(s) + 1}" data-es-label="Fuente {order.index(s) + 1}">{order.index(s) + 1}</a>' for s in t.get("src", []))
    go = lambda u: u if u.startswith("https") else root + u
    def figure(p):
        w, h = webp_size(ROOT / p["file"])
        return f'<figure><img src="{root}{e_(p["file"])}" alt="{e_(p["alt"]["en"])}" data-es-alt="{e_(p["alt"]["es"])}" width="{w}" height="{h}" loading="lazy"><figcaption><b>{es("Primary evidence.", "Prueba primaria.")}</b> {two(p["caption"])} {two(p["date"])}. <a href="{e_(p["source"])}"{OUT}>{e_(p["credit"])}</a>. {two(p["license"])}</figcaption></figure>'
    def one(i, s):
        links = "".join([f'<li><a href="{root}documents/{s["document"]["id"]}.html">{two(s["document"]["text"])}</a></li>' if s.get("document") else "", f'<li><a href="{root}{e_(s["film"]["link"])}">{two(s["film"]["text"])}</a></li>' if s.get("film") else "",
                         f'<li><a href="{root}places/{s["close"]}.html">{es("See the city before and after, with its sources", "Mira la ciudad antes y después, con sus fuentes")}</a></li>' if s.get("close") else "",
                         f'<li><a href="{root}events/{s.get("record", x["record"])}.html">{es("Read the full record", "Lee el registro completo")}</a></li>' if s.get("record") or s.get("close") else "",
                         f'<li><a href="{root}atlas.html#expedition={x["id"]}.{i}">{es("See this stop on the globe", "Mira esta parada en el globo")}</a></li>'])
        point = f'<p class="ex-small">{two(s["point"]["text"])} <a href="{e_(s["point"]["source"])}"{OUT}>{e_(s["point"]["by"])}</a></p>' if s.get("point") else ""
        return (f'<li class="ex-stop" id="{s["id"]}">' + (f'<p class="ex-from">{two(s["lead"])}{note(s["lead"])}</p>' if s.get("lead") else "") + f'<div class="ex-body"><div><p class="ex-when">{two(s["when"])}</p><h2><span class="ex-no">{i}</span> {two(s["name"])}</h2><p class="ex-place">{two(s["place"])}</p>{tag("h3", s["title"])}'
                + "".join(f'<p>{two(t)}{note(t)}</p>' for t in s["text"]) + (f'<p class="ex-small">{two(s["gap"])}</p>' if s.get("gap") else "") + (f'<p class="ex-small">{es("The lines on the globe go to:", "Las líneas del globo van a:")} {two(ends(s))}. {es("They are not routes, and their ends are approximate.", "No son rutas, y sus extremos son aproximados.")}</p>' if s.get("ways") else "") + (table(s, note) if s.get("land") or s.get("counts") else "") + f'<ul class="ex-links">{links}</ul>{point}</div>' + (f'<div class="ex-pics">{"".join(map(figure, s["pictures"]))}</div>' if s.get("pictures") else "") + "</div></li>")
    more = "".join(f'<li><a href="{root}{e_(u)}">{tag("b", a)}{two(c)}</a></li>' for u, a, c in x["more"]); asks = "".join(f'<li><a href="{root}index.html?q={ctx["quote"](a["en"])}">{two(a)}</a></li>' for a in x["ask"])
    srcs = "".join(f'<li id="source-{i}"><a href="{e_(go(s["url"]))}"{OUT if s["url"].startswith("https") else ""} lang="en">{e_(s["title"])}</a>, {e_(s["publisher"])}. {es("Read", "Leída el")} <time>{s["read"]}</time>.</li>' for i, s in enumerate(x["sources"].values(), 1))
    return (f'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{e_(title)} | Our Atrocities</title><meta name="description" content="{e_(x["lead"]["en"])}">\n'
        f'{ctx["seo"](title, x["lead"]["en"], path)}\n<link rel="icon" href="{root}assets/img/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="{root}assets/img/favicon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="{root}assets/img/apple-touch-icon.png">'
        f'<link rel="stylesheet" href="{root}assets/css/research.css{v}"><link rel="stylesheet" href="{root}assets/css/expedition-page.css{v}"></head>\n'
        f'<body><!-- Written by scripts/build_expeditions.py. Edit that file or data/atlas/expeditions.json, not this one. --><a class="skip" href="#main">Skip to content</a>{ctx["header"](root)}\n') + f'''<main class="ex" id="main">
<header class="ex-hero"><p class="ex-kicker">{es("Historical Expedition", "Expedición histórica")} · {two(x["years"])}</p>{tag("h1", x["title"])}{tag("p", x["lead"], ' class="ex-lead"')}{tag("p", x["question"], ' class="ex-ask"')}
<p class="ex-go"><a class="btn primary" href="{root}atlas.html#expedition={x["id"]}">{es("Travel it on the globe", "Recórrela en el globo")}</a></p></header>
<div class="ex-chart">{chart(x)}<p class="ex-small">{es("The line shows the order of this journey. It is not the route that people or cargo took.", "La línea muestra el orden de este recorrido. No es la ruta que siguieron las personas ni la carga.") if x.get("line", True) else es("The numbers show the order of this journey.", "Los números muestran el orden de este recorrido.")}</p></div>
<ol class="ex-stops">{"".join(one(i, s) for i, s in enumerate(x["stops"], 1))}</ol>
<section class="ex-end" aria-labelledby="end-h">{tag("h2", x["question"], ' id="end-h"')}<p class="ex-lead">{two(x["end"])}</p><div class="ex-two"><div><h3 data-es="Sigue adelante">Go further</h3><ul class="ex-more">{more}</ul></div><div><h3 data-es="Pregúntale a Theia">Ask Theia</h3><ul class="ex-more">{asks}</ul></div></div></section>
<section class="ex-sources" aria-labelledby="sources-h"><h2 id="sources-h" data-es="Fuentes">Sources</h2><ol>{srcs}</ol><p class="ex-small">{es("Claude, an AI model, read these sources and wrote this page. No historian has reviewed it yet. There is no documentary on this subject yet.", "Claude, un modelo de IA, leyó estas fuentes y escribió esta página. Ningún historiador la ha revisado todavía. Aún no hay un documental sobre este tema.")}</p>
<p><label class="ex-language">Language / Idioma <select id="ex-language"><option value="en">English</option><option value="es">Español</option></select></label></p></section></main>
{FOOT.format(r=root)}<script defer src="{root}assets/js/research-tools.js{v}"></script><script defer src="{root}assets/js/expedition-page.js{v}"></script><script defer src="{root}assets/js/shared-navigation.js{v}"></script></body></html>
'''


def write(ctx):
    """ctx: header(root) gives the site header, seo(title, desc, path) the head tags, version the stamp for files, quote makes a question safe in an address."""
    all_ = load(); (ROOT / "expeditions").mkdir(exist_ok=True)
    for x in all_: (ROOT / "expeditions" / f'{x["id"]}.html').write_text(page(ctx, x), encoding="utf-8")
    return [f'expeditions/{x["id"]}.html' for x in all_]


if __name__ == "__main__":
    if "--check" not in sys.argv: raise SystemExit("scripts/build_pages.py writes the pages. Use --check to check the data alone.")
    print(f"{len(load())} Historical Expeditions are sound")
