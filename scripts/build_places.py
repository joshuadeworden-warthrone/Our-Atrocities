"""Write the Site Profiles: places/<id>.html for each place in data/atlas/profiles.json.

The pictures, their credits and the position come from data/atlas/places.json, which the Atlas also uses, and Spanish for those words from
data/atlas/es.json. The rest is in data/atlas/profiles.json, where every dated line and every number names the source it was read in.
The pages can be read whole without scripts; assets/js/places.js adds the line between the two aerial photographs and Spanish.
How it works: docs/atlas-in-motion.md. scripts/build_pages.py runs this; `python3 scripts/build_places.py --check` only checks the data.
"""
import json, math, sys
from PIL import Image
from build_now import ROOT, e_, es, read
from build_academy import FOOT, OUT, tag, two

COMPASS = [("north", "al norte"), ("northeast", "al noreste"), ("east", "al este"), ("southeast", "al sureste"),
           ("south", "al sur"), ("southwest", "al suroeste"), ("west", "al oeste"), ("northwest", "al noroeste")]
CROP = .07  # city.webp is the 14 km satellite square without its soft edge: this share was cut off each side


def load():
    """The profiles joined to their places, and every reason one may not be published."""
    data = read("atlas/profiles.json"); words = read("atlas/es.json"); places = {p["id"]: p for p in read("atlas/places.json")["places"]}
    records = {e["id"]: e for e in read("events.json") if e.get("status") == "published"}
    out = []
    for pid, x in data["places"].items():
        def stop(why): raise SystemExit(f"data/atlas/profiles.json, {pid}: {why}")
        p = places.get(pid) or stop("is not in data/atlas/places.json")
        if p["record"] not in records: stop(f"{p['record']} is not a published record")
        shared = data["shared"][p["record"]]
        for s in x["sources"].values():
            if not (s["url"].startswith("https://") and s.get("read")): stop(f"{s['title']} needs an address and the day it was read")
        if {s["name"] for s in p["spots"]} != set(x["spots"]): stop("its spots are not the ones on the Atlas")
        sourced = [f["label"] for f in x["facts"]] + [t for _, t in x["years"]]
        for t in sourced:
            if not t.get("src"): stop(f"no source named for: {t['en']}")
        texts = sourced + list(x["spots"].values()) + [x["lead"], shared["disputed"]] + x["facts"] + x["ask"] + [t for m in x["more"] + shared["more"] for t in m[1:]]
        for t in texts:
            if not (t.get("en") and t.get("es")): stop(f"a text lacks one language: {t}")
            for s in t.get("src", []):
                if s not in x["sources"]: stop(f"names a source that is not listed: {s}")
        idle = set(x["sources"]) - {s for t in texts for s in t.get("src", [])}
        if idle: stop(f"lists sources that nothing uses: {sorted(idle)}")
        if [int(y) for y, _ in x["years"]] != sorted(int(y) for y, _ in x["years"]): stop("its years are out of order")
        for m in x["more"] + shared["more"]:
            if not (ROOT / m[0]).exists(): stop(f"leads to {m[0]}, which is not there")
        def spanish(en):
            if en not in words: stop(f"data/atlas/es.json has no Spanish for: {en}")
            return words[en]
        out.append(x | {"id": pid, "place": p, "event": records[p["record"]], "shared": shared, "say": lambda en, w=spanish: es(e_(en), w(en)), "word": spanish})
    return out


def away(p, s):
    """How far a spot is from the hypocenter, measured between the two positions and rounded to 50 meters."""
    east, north = (s["lng"] - p["lng"]) * 111320 * math.cos(math.radians(p["lat"])), (s["lat"] - p["lat"]) * 110940
    m = round(math.hypot(east, north) / 50) * 50
    if not m: return None
    en, sp = COMPASS[round(math.degrees(math.atan2(east, north)) / 45) % 8]
    return es(f"About {m:,} meters {en}", f"A unos {m:,} metros {sp}".replace(",", "."))


def share(bounds, lat, lng):
    w, s, e, n = bounds
    return (lng - w) / (e - w) * 100, (n - lat) / (n - s) * 100


def picture(root, f, alt_en, alt_es, more=""):
    w, h = Image.open(ROOT / f).size
    return f'<img src="{root}{e_(f)}" alt="{e_(alt_en)}" data-es-alt="{e_(alt_es)}" width="{w}" height="{h}"{more}>'


def page(ctx, x, others):
    root = "../"; v = f'?v={ctx["version"]}'; p = x["place"]; say, word = x["say"], x["word"]; name = p["name"]
    order = list(x["sources"]); note = lambda t: "".join(f'<a class="pl-n" href="#source-{order.index(s) + 1}" aria-label="Source {order.index(s) + 1}" data-es-label="Fuente {order.index(s) + 1}">{order.index(s) + 1}</a>' for s in t.get("src", []))
    credit = lambda c: f'{say(c["kind"])}. {say(c["date"])} <a href="{e_(c["source"])}"{OUT}>{say(c["credit"])}</a>. {say(c["license"])}.'
    img = lambda c, more="": picture(root, c["file"], c["alt"], word(c["alt"]), more)
    before, after = p["lens"]["pictures"][:2]; look = p["look"]
    title = f"{name}: Site Profile"; path = f'places/{x["id"]}.html'
    dots = "".join('<li style="left:{:.2f}%;top:{:.2f}%">{}</li>'.format(*share(p["lens"]["bounds"], s["lat"], s["lng"]), i) for i, s in enumerate(p["spots"], 1))
    spots = "".join(f'<li><h3>{say(s["name"])}</h3>{f"<p class={chr(34)}pl-far{chr(34)}>{d}</p>" if (d := away(p, s)) else ""}<p>{two(x["spots"][s["name"]])}{note(x["spots"][s["name"]])}</p></li>' for s in p["spots"])
    facts = "".join(f'<div><dt>{two(f)}</dt><dd>{two(f["label"])}{note(f["label"])}</dd></div>' for f in x["facts"])
    years = "".join(f'<li{" class=" + chr(34) + "is-main" + chr(34) if t.get("main") else ""}><b>{y}</b><p>{two(t)}{note(t)}</p></li>' for y, t in x["years"])
    square = p["ground_images"][-1]["bounds"]; w, s_, e, n = square; dx, dy = (e - w) * CROP, (n - s_) * CROP; seen = (w + dx, s_ + dy, e - dx, n - dy)
    b = p["lens"]["bounds"]; (l, t), (r, d) = share(seen, b[3], b[0]), share(seen, b[1], b[2]); km = round(p["ground_images"][-1]["km"] * (1 - 2 * CROP))
    deg = f'{abs(p["lat"]):.4f}° N, {abs(p["lng"]):.4f}° E'
    media = read("media.json")["events"]; sizes = read("photos.json")
    extra = "".join(f'<figure><img src="{root}{e_(m["src"])}" alt="{e_(m["alt"])}" width="{sizes.get(m["src"], {}).get("w", 1200)}" height="{sizes.get(m["src"], {}).get("h", 800)}" loading="lazy"><figcaption>{e_(m["caption"])} <a href="{e_(m["link"])}"{OUT}>{e_(m["credit"])}</a></figcaption></figure>'
                    for rec in x.get("photos_from", []) for m in media[rec][:1])
    links = [[f'events/{p["record"]}.html', {"en": "Read the full record", "es": "Lee el registro completo"}, {"en": "What happened, what is disputed and who answered for it.", "es": "Qué pasó, qué se discute y quién respondió por ello."}]] + x["more"] + x["shared"]["more"] + \
            [["atlas.html#lesson=empire-abroad", {"en": "Take the lesson", "es": "Haz la lección"}, {"en": "America at War and Abroad, a guided journey across the globe.", "es": "Estados Unidos en guerra y en el extranjero, un recorrido guiado por el globo."}]] + \
            [[f'places/{o["id"]}.html', {"en": o["place"]["name"], "es": o["place"]["name"]}, {"en": "The other city's Site Profile.", "es": "El perfil de la otra ciudad."}] for o in others]
    more = "".join(f'<li><a href="{root}{e_(u)}">{tag("b", a)}{two(c)}</a></li>' for u, a, c in links)
    asks = "".join(f'<li><a href="{root}index.html?q={ctx["quote"](a["en"])}">{two(a)}</a></li>' for a in x["ask"])
    srcs = "".join(f'<li id="source-{i}"><a href="{e_(s["url"])}"{OUT} lang="en">{e_(s["title"])}</a>, {e_(s["publisher"])}.{" " + es("In Japanese.", "En japonés.") if s.get("lang") else ""} {es("Read", "Leída el")} <time>{s["read"]}</time>.</li>' for i, s in enumerate(x["sources"].values(), 1))
    H = lambda i, en, sp: f'<h2 id="{i}-h" data-es="{e_(sp)}">{en}</h2>'
    return (f'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{e_(title)} | Our Atrocities</title><meta name="description" content="{e_(x["lead"]["en"])}">\n'
        f'{ctx["seo"](title, x["lead"]["en"], path)}\n<link rel="icon" href="{root}assets/img/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="{root}assets/img/favicon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="{root}assets/img/apple-touch-icon.png">'
        f'<link rel="stylesheet" href="{root}assets/css/research.css{v}"><link rel="stylesheet" href="{root}assets/css/places.css{v}"></head>\n'
        f'<body><!-- Written by scripts/build_places.py. Edit that file or data/atlas/, not this one. --><a class="skip" href="#main">Skip to content</a>{ctx["header"](root)}\n') + f'''<main class="pl" id="main">
<header class="pl-hero"><div class="pl-sky">{img(look, ' fetchpriority="high"')}</div><div class="pl-title"><p class="pl-kicker">{es("Site Profile", "Perfil del lugar")} · {say(p["region"])}</p><h1>{e_(name)}</h1>{tag("p", x["lead"], ' class="pl-lead"')}
<p class="pl-go"><a class="btn primary" href="{root}atlas.html#travel={x["id"]}">{es("Travel there on the globe", "Viaja hasta allí en el globo")}</a><a class="btn secondary" href="{root}events/{p["record"]}.html">{es("Read the record", "Leer el registro")}</a></p></div>
<p class="pl-credit">{say(look["label"])}. {say(look["date"])} <a href="{e_(look["source"])}"{OUT}>{say(look["credit"])}</a>.</p></header>
<section class="pl-facts" aria-labelledby="facts-h">{H("facts", "What is known", "Lo que se sabe")}<dl>{facts}</dl><p class="pl-disputed">{two(x["shared"]["disputed"])}</p></section>
<section class="pl-ground" aria-labelledby="ground-h">{H("ground", "Before and after", "Antes y después")}<div class="pl-pair"><div class="pl-lens" id="pl-lens" style="--ratio:{Image.open(ROOT / before["file"]).size[0]}/{Image.open(ROOT / before["file"]).size[1]}">
<figure class="pl-before">{img(before)}<figcaption>{say(before["label"])}</figcaption></figure><figure class="pl-after">{img(after)}<figcaption>{say(after["label"])}</figcaption></figure><ol class="pl-dots" aria-hidden="true">{dots}</ol>
<input type="range" id="pl-line" min="0" max="100" value="50" step="1" hidden aria-label="Move the line between the two photographs" data-es-label="Mueve la línea entre las dos fotografías" data-says="{{n}}% before the bombing" data-es-says="{{n}} % antes del bombardeo"></div>
<ol class="pl-spots">{spots}</ol></div>
<details><summary>{es("About these photographs", "Sobre estas fotografías")}</summary><p>{say(p["note"])}</p><p><b>{say(before["label"])}.</b> {credit(before)}</p><p><b>{say(after["label"])}.</b> {credit(after)}</p><p>{say(p["lens"]["fit"])}</p></details></section>
<section class="pl-time" aria-labelledby="time-h">{H("time", "The city through time", "La ciudad en el tiempo")}<ol class="pl-years">{years}</ol></section>
<section class="pl-where" aria-labelledby="where-h"><div class="pl-map">{picture(root, f'assets/atlas/{x["id"]}/city.webp', "Satellite picture of the rebuilt city.", word("Satellite picture of the rebuilt city."), ' loading="lazy"')}<span class="pl-box" style="left:{l:.2f}%;top:{t:.2f}%;width:{r - l:.2f}%;height:{d - t:.2f}%"></span><span class="pl-pin"></span></div>
<div>{H("where", "Where it is", "Dónde está")}<p class="pl-deg">{deg}</p><p>{say(p["point"]["text"])} <a href="{e_(p["point"]["source"])}"{OUT}>{say(p["point"]["publisher"]) if p["point"]["publisher"] in read("atlas/es.json") else e_(p["point"]["publisher"])}</a></p>
<p>{es(f"The picture shows the city from space in 2021, about {km} kilometers across. The frame is the ground the aerial photographs cover.", f"La imagen muestra la ciudad desde el espacio en 2021, unos {km} kilómetros de lado. El recuadro es el terreno que cubren las fotografías aéreas.")}</p>
<p>{es("Distances on this page are measured between the marked points and rounded to 50 meters. Sources measure to different parts of a building, so theirs can differ.", "Las distancias de esta página se miden entre los puntos marcados y se redondean a 50 metros. Las fuentes miden hasta partes distintas de un edificio, así que las suyas pueden variar.")}</p>
<p class="pl-small"><a href="{e_(p["ground_credit"]["source"])}"{OUT}>{e_(p["ground_credit"]["credit"])}</a>, {e_(p["ground_credit"]["license"])}. {es("Cut to size, with the colors adjusted.", "Recortada, con los colores ajustados.")}</p></div></section>
<section class="pl-photos" aria-labelledby="photos-h">{H("photos", "From the ground", "Desde el suelo")}<div><figure>{img(look, ' loading="lazy"')}<figcaption><b>{say(look["label"])}.</b> {say(look["where"])} {say(look["kind"])} <a href="{e_(look["source"])}"{OUT}>{say(look["credit"])}</a>. {say(look["license"])}.</figcaption></figure>{extra}</div></section>
<section class="pl-ask" aria-labelledby="ask-h">{H("ask", "Ask Theia", "Pregúntale a Theia")}<p>{es("Theia searches this archive and shows the records behind each answer.", "Theia busca en este archivo y muestra los registros que respaldan cada respuesta.")}</p><form action="{root}index.html" method="get" role="search"><label for="pl-q">{es("Your question", "Tu pregunta")}</label><div><input id="pl-q" name="q" type="search" required autocomplete="off"><button class="btn primary" type="submit">{es("Ask", "Preguntar")}</button></div></form><ul>{asks}</ul></section>
<section class="pl-more" aria-labelledby="more-h">{H("more", "Go further", "Sigue adelante")}<ul>{more}</ul></section>
<section class="pl-sources" aria-labelledby="sources-h">{H("sources", "Sources", "Fuentes")}<ol>{srcs}</ol><p class="pl-small">{es("Claude, an AI model, read these sources and wrote this page. No historian has reviewed it yet. It has no 3D reconstruction and no documentary, because none exists yet that we could stand behind.", "Claude, un modelo de IA, leyó estas fuentes y escribió esta página. Ningún historiador la ha revisado todavía. No tiene reconstrucción 3D ni documental, porque aún no existe ninguno que podamos respaldar.")} <a href="{root}report.html">{es("Report a mistake", "Informar de un error")}</a></p>
<p><label class="pl-language">Language / Idioma <select id="pl-language"><option value="en">English</option><option value="es">Español</option></select></label></p></section></main>
{FOOT.format(r=root)}<script defer src="{root}assets/js/research-tools.js{v}"></script><script defer src="{root}assets/js/places.js{v}"></script><script defer src="{root}assets/js/shared-navigation.js{v}"></script></body></html>
'''


def write(ctx):
    """ctx: header(root) gives the site header, seo(title, desc, path) the head tags, version the stamp for files, quote makes a question safe in an address."""
    all_ = load(); (ROOT / "places").mkdir(exist_ok=True)
    for x in all_:
        (ROOT / "places" / f'{x["id"]}.html').write_text(page(ctx, x, [o for o in all_ if o["id"] != x["id"] and o["place"]["record"] == x["place"]["record"]]), encoding="utf-8")
    return [f'places/{x["id"]}.html' for x in all_]


if __name__ == "__main__":
    if "--check" not in sys.argv: raise SystemExit("scripts/build_pages.py writes the pages. Use --check to check the data alone.")
    print(f"{len(load())} Site Profiles are sound")
