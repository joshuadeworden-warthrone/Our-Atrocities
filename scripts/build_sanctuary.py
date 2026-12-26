"""Write sanctuary.html, the Sanctuary of Belief & Power: a 3D altar that a visitor arranges, with the history of each thing on it.

The words and sources come from data/sanctuary.json. The room is drawn by assets/js/sanctuary/ and nothing a visitor makes leaves their browser.
The build stops if a citation has no source, a source is never cited or a link inside the site is broken. scripts/build_pages.py runs this.
Rules: docs/evidence-standard.md, section 19. Test: node scripts/test_sanctuary.mjs.
"""
import json, re
from build_now import ROOT, e_, es, read
from build_belief import LANGUAGE, shell

TITLE, DESC = "The Sanctuary", "A quiet place to remember, reflect and learn. Arrange your own altar in 3D and read where each thing on it comes from."
SCRIPTS = ["state", "words", "sound", "effects", "things", "places", "scene"]

def check(data):
    kinds, ids = data["kinds"], {l["id"] for l in data["learn"]}
    for key, (_, _, about) in data["things"].items():
        if about not in ids: raise SystemExit(f"sanctuary.json: {key} has no entry in learn")
    for l in data["learn"]:
        if l["kind"] not in kinds: raise SystemExit(f"sanctuary.json: {l['id']} has an unknown kind")
        cited = set(map(int, re.findall(r"\[(\d)\]", " ".join(l["text"]))))
        if cited != set(range(1, len(l["sources"]) + 1)): raise SystemExit(f"sanctuary.json: {l['id']} cites {sorted(cited)} but has {len(l['sources'])} sources")
        if l["kind"] == "documented" and not cited: raise SystemExit(f"sanctuary.json: {l['id']} is called documented without a source")
        for href, _ in l["links"]:
            path, _, anchor = href.partition("#")
            if not (ROOT / path).exists() or (anchor and f'id="{anchor}"' not in (ROOT / path).read_text(encoding="utf-8")): raise SystemExit(f"sanctuary.json: {l['id']} links to {href}, which does not exist")

def entry(l, kinds):
    text = "".join("<p>" + re.sub(r"\[(\d)\]", lambda m: f'<sup><a href="#{l["id"]}-{m[1]}" aria-label="Source {m[1]}">{m[1]}</a></sup>', e_(p)) + "</p>" for p in l["text"])
    sources = "<ol>" + "".join(f'<li id="{l["id"]}-{i}"><a href="{e_(u)}" target="_blank" rel="noopener">{e_(a)}</a>, {e_(b)}</li>' for i, (a, b, u) in enumerate(l["sources"], 1)) + "</ol>" if l["sources"] else ""
    more = '<p class="s-more">' + " ".join(f'<a href="{u}">{e_(n)}</a>' for u, n in l["links"]) + "</p>" if l["links"] else ""
    kind = kinds[l["kind"]]
    return f'<article id="about-{l["id"]}"><header><h3>{es(l["name"], l["es"])}</h3><p class="s-kind">{es(kind[0], kind[1])}</p></header><div>{text}<p class="s-here">{e_(l["here"])}</p></div><footer>{sources}{more}</footer></article>'

def write(header, seo, version):
    data = read("sanctuary.json"); check(data)
    v = f"?v={version}"
    app = json.dumps({k: data[k] for k in ("places", "things", "kinds", "learn")}, ensure_ascii=False).replace("<", "\\u003c")
    header = header.replace('class="site-header"', 'class="site-header" data-out', 1).replace('class="main-row"', 'class="main-row" data-out', 1)
    maps = json.dumps({"imports": {"three": "./assets/vendor/three/three.module.min.js", **{f"./assets/js/sanctuary/{s}.js": f"./assets/js/sanctuary/{s}.js{v}" for s in SCRIPTS}}})
    later = "".join(f"<li><h3>{es(a, b)}</h3><p>{e_(c)}</p></li>" for a, b, c in data["later"])
    body = f"""{header}
<main class="now-page s-page" id="main">
<section class="s-hero" aria-labelledby="s-title"><div id="s-stage"><img id="s-still" src="assets/sanctuary/place-chamber.webp" alt="" fetchpriority="high"><canvas id="s-canvas" tabindex="-1" role="application"></canvas><p class="s-wait" data-es="Abriendo el lugar">Opening the room</p></div>
<div class="s-door" data-out><h1 id="s-title" data-es="El Santuario">The Sanctuary</h1><p data-es="Un lugar tranquilo para recordar, reflexionar y aprender.">A quiet place to remember, reflect and learn.</p>
<div><button type="button" id="s-enter" disabled data-es="Entrar">Enter</button><button type="button" id="s-enter-flat" disabled data-es="Entrar sin 3D">Enter without 3D</button></div><noscript><p>The Sanctuary needs JavaScript. The history of each thing on the altar is below and does not.</p></noscript></div></section>
<div data-out>
<section class="s-about" aria-label="About the Sanctuary"><div><h2 data-es="Es tuyo">It is yours</h2><p>Choose a place, set out candles, flowers, a stone or a name, and light what you like. Come from any faith or none. We never ask what you believe, and you can leave at any moment.</p></div>
<div><h2 data-es="Es privado">It is private</h2><p>Your altar and anything you write are saved in this browser only. We cannot see them. You can save a copy as a file, or erase everything, under Keep.</p></div>
<div><h2 data-es="Es honesto">It is honest</h2><p>Every place and object is a drawing made for this site. Nothing here predicts the future, heals, or takes the place of a doctor, a counselor or a religious community.</p></div></section>
<section class="s-learn-list" id="objects" aria-labelledby="objects-h"><header><h2 id="objects-h" data-es="De dónde vienen estas cosas">Where these things come from</h2><p>What people have done with them, and which sources say so. This part is under review until a person has checked it line by line.</p></header>{"".join(entry(l, data["kinds"]) for l in data["learn"])}</section>
<section class="s-later" aria-labelledby="later-h"><header><h2 id="later-h" data-es="Lo que aún no existe">Not built yet</h2><p>We will open each part when it works.</p></header><ul>{later}</ul></section>
<section class="now-how"><h2 data-es="Más">More</h2><div><p><a href="belief.html">Belief &amp; Power</a> <a href="remembrance.html">Remembrance Wall</a></p></div><div><p><a href="report.html">Report a mistake</a></p>{LANGUAGE}</div></section>
</div></main>
<div id="s-app" hidden></div><dialog id="s-learn" aria-labelledby="s-learn-h"></dialog>
<script type="application/json" id="s-data">{app}</script><script type="importmap">{maps}</script>"""
    page = shell(TITLE, DESC, header, seo(TITLE, DESC, "sanctuary.html"), version, body, ["research-tools", "shared-navigation"])
    page = page.replace(f'<link rel="stylesheet" href="assets/css/belief.css{v}">', f'<link rel="stylesheet" href="assets/css/sanctuary.css{v}">').replace("scripts/build_belief.py from data/belief.json", "scripts/build_sanctuary.py from data/sanctuary.json").replace("</body>", f'<script type="module" src="assets/js/sanctuary/ui.js{v}"></script></body>').replace('<footer class="footer">', '<footer class="footer" data-out>')
    (ROOT / "sanctuary.html").write_text(page, encoding="utf-8")
    return len(data["learn"])
