"""Write the Stolen Lives section: serial-killers.html and one page for each case in serial-killers/, from data/serial-killers.json.

The people who were killed come first on every page. Cases are listed by date, never by number of victims, and the four kinds of
count (proven in court, official finding, claimed, estimated) are never added together. scripts/build_pages.py runs this.
Rules: docs/evidence-standard.md, section 17.
"""
import html, json, math, random, re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LABELS = json.loads((ROOT / "data" / "serial-killers.json").read_text(encoding="utf-8"))
KINDS, OUTCOMES, WHYS = LABELS["kinds"], LABELS["outcomes"], LABELS["whys"]  # name, Spanish, meaning
COUNTS = {  # name, Spanish, what it means
    "court": ("Proven in court", "Probado en juicio", "A court convicted someone of this many killings."),
    "official": ("Official finding", "Hallazgo oficial", "An inquiry, police force or prosecutor named this many."),
    "claimed": ("Claimed or confessed", "Confesado", "What the person said. It can be false."),
    "estimate": ("Estimate", "Estimación", "What historians, reporters or an inquiry think is likely."),
}
ERAS = [(0, 1949, "Before 1950", "Antes de 1950"), (1950, 1975, "1950 to 1975", "1950 a 1975"), (1976, 9999, "Since 1976", "Desde 1976")]
TIERS = {1: "Primary record", 2: "Investigation or scholarship", 3: "Reference"}
PARTS = [("happened", "What happened"), ("how", "The Warnings Missed"), ("courts", "What the courts decided"), ("changed", "What changed afterwards"), ("unsettled", "What is not settled")]
EXAMPLES = {  # for each reason, the case and entry that the main page quotes
    "ignored": ("robert-pickton", 0),
    "warning": ("elizabeth-wettlaufer", 0),
    "silent": ("charles-cullen", 1),
    "released": ("john-wayne-gacy", 0),
    "unlinked": ("stephen-port", 0),
    "recorded": ("samuel-little", 1),
    "mistake": ("jeffrey-dahmer", 0),
    "blamed": ("andrei-chikatilo", 0),
    "valued": ("nithari", 0),
}
FIRST_LIFE = ("south-los-angeles", "Alicia Alexander")  # the life that stands beside the wall of names until the reader picks another
UNHEARD = [  # case, the exact words (they must be in the case's data), who said them
    ("robert-pickton", "probably on vacation", "What Cara Ellis's family was told when they reported her missing in Vancouver, in 1998 [s3]."),
    ("bowraville", "gone walkabout", "What families say police suggested when three Aboriginal children disappeared in Australia [s7]."),
    ("nithari", "These children were all from poor families so no-one took it seriously", "Aruna Arora, who led a residents' association near the houses in India where the children were killed [s2]."),
    ("south-los-angeles", "He's only killing hookers", "What Margaret Prescod remembers a police official telling her. She campaigned for years for Black women killed in Los Angeles [s1]."),
    ("samuel-little", "no one was accounting for his victims", "What Samuel Little believed, in the words of an FBI analyst. At least 68 of the 93 women he said he killed were Black [s5] [s1]."),
    ("moses-sithole", "You need a good number of poor people to die before the police will join the dots", "A psychology lecturer in South Africa, who studied later cases there [s4]."),
]
TITLE = "Stolen Lives: Serial Killers and the People They Killed"
MYTHS = [  # case, the number people repeat, how they put it, the number we found, what it is
    ("harold-shipman", "215", "“convicted of 215 murders”", "15", "The number he was convicted of. The 215 comes from a public inquiry two years later."),
    ("h-h-holmes", "200", "“up to 200 victims”", "1", "The one murder he was convicted of. The 200 comes from a 1940 book, and a historian counts about nine."),
    ("zodiac", "37", "“37 victims”", "5", "The killings police attribute to him. The 37 is what the killer claimed."),
    ("henry-lee-lucas", "600", "“600 victims”", "3", "The killings that can be firmly tied to him. He made up the rest."),
    ("luis-garavito", "193", "“193 victims”", "138", "The lowest count in the six reports we opened. They say 138, 143 or at least 190, and none says 193."),
    ("fernando-hernandez-leyva", "33", "“convicted of 33 murders”", "?", "We found no court record. He was arrested 13 years after the date the lists give."),
]
LISTS = [("Nobody agrees who counts.", "The FBI counts anyone who unlawfully kills two or more people in separate events. Other lists ask for three, or leave out nurses, contract killers or anyone before 1900.", "FBI", "https://www.fbi.gov/stats-services/publications/serial-murder"),
         ("Good records look like more killers.", "One research database lists 3,802 serial killers in the United States since 1900, and 188 in England. The professor behind it says the United States is better at tracking cases and has more public records.", "Mental Floss, on the Radford and Florida Gulf Coast University report", "https://www.mentalfloss.com/geography/countries-most-documented-serial-killers-ranked"),
         ("Some deaths were never called murder.", "Many of the women Samuel Little killed were first recorded as overdoses or accidents. A list can only hold the deaths somebody looked into.", "Al Jazeera", "https://www.aljazeera.com/amp/news/2019/10/7/fbi-confirms-samuel-little-is-uss-most-prolific-serial-killer"),
         ("Confessions can be false.", "Police closed 210 cases on the word of Henry Lee Lucas.", "A&E", "https://www.aetv.com/articles/henry-lee-lucas-confession-killer-confessed-hundreds-murders-only-committed-three")]

def curly(s):
    s = re.sub(r'(^|[\s(])"', r"\1“", str(s if s is not None else "")).replace('"', "”")
    return re.sub(r"(^|\s)'", r"\1‘", s).replace("'", "’")
e_ = lambda s: html.escape(curly(s), quote=True)
es = lambda en, spanish: f'<span data-es="{e_(spanish)}">{en}</span>'

def load():
    cases = json.loads((ROOT / "data" / "serial-killers.json").read_text(encoding="utf-8"))["cases"]
    for c in cases:
        ids = [s["id"] for s in c["sources"]]
        used = set(re.findall(r"\[(s\d+)\]", json.dumps(c))) | {x["source"] for x in c["counts"].values()}
        problems = [f"cites {s}, which is not in its sources" for s in used - set(ids)]
        if len(ids) != len(set(ids)): problems.append("repeats a source id")
        if any("wikipedia.org" in s["url"] for s in c["sources"]): problems.append("cites Wikipedia")
        if c["kind"] not in KINDS or c["outcome"] not in OUTCOMES or not set(c["counts"]) <= set(COUNTS) or "court" not in c["counts"]: problems.append("has an unknown label, or no court count")
        if c["status"] == "published" and (c.get("open") or not any(s["tier"] == 1 for s in c["sources"])): problems.append("cannot be published without a primary record, or with a check still open")
        if c["status"] != "published" and not c.get("open"): problems.append("is under review but does not say why")
        if not c["victims"] and not c.get("named_note"): problems.append("has no names and does not say why")
        if any(h.get("why") not in WHYS for h in c.get("how", [])) or bool(c.get("how")) == bool(c.get("how_note")): problems.append("needs either how entries with a known why, or a how_note")
        if any(not re.search(r"\[s\d+\]", x) for x in [v["life"] for v in c["victims"] if "life" in v] + [h["text"] for h in c.get("how", [])]): problems.append("has a life or how entry without a source")
        if problems: raise SystemExit(f"data/serial-killers.json: {c['id']} " + "; ".join(problems))
    return sorted(cases, key=lambda c: (c["start"], c["name"]))

def cited(c, text):
    names = {s["id"]: s for s in c["sources"]}
    link = lambda m: f'<a class="sk-ref" href="serial-killers/{c["id"]}.html#{m[1]}" title="{e_(names[m[1]]["publisher"])}: {e_(names[m[1]]["title"])}">{m[1][1:]}</a>'
    # A citation stays on the line with the word it follows.
    return re.sub(r"(\S+)((?:\s*\[s\d+\])+)([.,;]?)", lambda m: f'<span class="sk-cited">{m[1]}{re.sub(r"\s*\[(s\d+)\]", link, m[2])}{m[3]}</span>', e_(text))

def dots(n, kind, size=6, cols=0):
    """One mark for each person."""
    if not n: return '<span class="sk-nodots" aria-hidden="true"></span>'
    cols = cols or max(5, math.ceil(math.sqrt(n * 2.6))) if n > 5 else n
    rows, gap = math.ceil(n / cols), size
    r = size * (.34 if kind in ("court", "estimate") else .3)
    marks = "".join(f'<circle cx="{(i % cols + .5) * gap:g}" cy="{(i // cols + .5) * gap:g}" r="{r:.2f}"/>' for i in range(n))
    return f'<svg class="sk-dots is-{kind}" viewBox="0 0 {cols * gap} {rows * gap}" width="{cols * gap}" height="{rows * gap}" aria-hidden="true">{marks}</svg>'

def number(x): return e_(x.get("label") or x["n"])

def counts_html(c, size=6, cols=0):
    out = []
    for k, (name, spanish, meaning) in COUNTS.items():
        x = c["counts"].get(k)
        if not x:
            out.append(f'<div class="sk-count is-empty"><dt title="{meaning}">{es(name, spanish)}</dt><dd>{es("None found", "Sin datos")}</dd></div>'); continue
        doubt = f' <em>{es("in doubt", "en duda")}</em>' if x.get("doubted") else ""
        out.append(f'<div class="sk-count is-{k}"><dt title="{meaning}">{es(name, spanish)}</dt><dd><b{" class=is-words" if len(str(number(x))) > 4 else ""}>{number(x)}</b>{doubt}{dots(x["n"], k, size, cols)}<p>{cited(c, x["text"] + " [" + x["source"] + "]")}</p></dd></div>')
    return f'<dl class="sk-counts">{"".join(out)}</dl>'

def names_line(c, limit):
    names = [v["name"] for v in c["victims"]]
    if len(names) == limit + 1: limit += 1  # never "and 1 more names"
    if not names: return f'<p class="sk-withheld">{e_(c["named_note"])}</p>'
    return f'<p class="sk-names{" is-one" if len(names) == 1 else " is-few" if len(names) < 7 else ""}">' + "".join(f"<span>{e_(n)}</span> " for n in names[:limit]) + (f'<i>{es(f"and {len(names) - limit} more names", f"y {len(names) - limit} nombres más")}</i>' if len(names) > limit else "") + "</p>"

def tags(c):
    review = "" if c["status"] == "published" else f'<span class="now-review">{es("Under review", "En revisión")}</span>'
    return f'<p class="now-tags"><span class="sk-kind is-{c["kind"]}">{es(*KINDS[c["kind"]][:2])}</span><span class="sk-outcome">{es(*OUTCOMES[c["outcome"]])}</span>{review}</p>'

def proven(cases):
    """The killings a court proved, leaving out convictions in doubt and Garavito's, where the reports disagree."""
    return [c for c in cases if c["outcome"] == "convicted" and not c["counts"]["court"].get("label") and c["counts"]["court"]["n"]]

def candles(people, seed):
    """Rows of candles, small at the back and large in front. people: (name, place, case id) or empty strings. Named people stand in front."""
    rnd = random.Random(seed)
    if len(people) <= 12:  # a few people stand together, near the viewer
        return "".join(f'<i style="left:{50 + 7 * (k - (len(people) - 1) / 2) + rnd.uniform(-1, 1):.1f}%;top:{rnd.uniform(70, 88):.1f}%;--s:{rnd.uniform(.86, 1.08):.2f}"></i>' for k in range(len(people)))
    people = sorted(people, key=lambda p: (bool(p[0]), rnd.random()))
    rows = max(2, min(15, round(math.sqrt(len(people)) * .82)))
    scale = [.09 + .91 * ((k + .5) / rows) ** 1.7 for k in range(rows)]
    room = [1 / (s + .16) for s in scale]
    each = [max(1, round(len(people) * r / sum(room))) for r in room]
    each[0] += len(people) - sum(each)
    out, i = "", 0
    for k, n in enumerate(each):
        for j in rnd.sample(range(n), n):
            name, place, case = people[i]; i += 1
            x = 3 + 94 * (j + .5 + rnd.uniform(-.3, .3)) / n
            y = 8 + 86 * ((k + .5 + rnd.uniform(-.28, .28)) / rows) ** 1.45
            named = f' class="is-named" data-name="{e_(name)}" data-place="{e_(place)}" data-case="{case}"' if name else ""
            out += f'<i style="left:{x:.1f}%;top:{y:.1f}%;--s:{scale[k] * rnd.uniform(.9, 1.1):.2f}"{named}></i>'
    return out

def lights(cases):
    """The opening picture: one candle for each person whose murder a court proved. The brighter ones carry a name."""
    people = []
    for c in proven(cases):
        named = [v["name"] for v in c["victims"] if v.get("court") or not any(w.get("court") for w in c["victims"])]
        n = c["counts"]["court"]["n"]
        if c["id"] in ("samuel-little", "jeffrey-dahmer"): named = []  # these names include deaths outside the convictions
        people += [(name, c.get("court_place", c["place"]), c["id"]) for name in named[:n]] + [("", "", "")] * (n - len(named[:n]))
    return len(people), f'<div class="sk-lights" aria-hidden="true">{candles(people, 347)}</div>'

def people_of(c):
    """How many people the candles on a case's card stand for: proven in court, or else an official finding or estimate that is not in doubt."""
    return next((x["n"] for x in (c["counts"].get(k) for k in ("court", "official", "estimate")) if x and x["n"] and not x.get("doubted")), 0)

def flames(n):
    """A row of small flames for a card, one for each person."""
    if not n: return ""
    u = 24 if n <= 12 else 17 if n <= 18 else 13 if n <= 50 else 9
    cols = min(n, 306 // u); rows = math.ceil(n / cols)
    marks = "".join(f'<use href="#sk-flame" x="{(i % cols) * u}" y="{(i // cols) * u * 1.5:g}" width="{u}" height="{u * 1.5:g}"/>' for i in range(n))
    return f'<svg class="sk-flames" viewBox="0 0 {cols * u} {rows * u * 1.5:g}" width="{cols * u}" height="{rows * u * 1.5:g}" aria-hidden="true">{marks}</svg>'
FLAME = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><radialGradient id="sk-glow"><stop stop-color="#ffb25e" stop-opacity=".62"/><stop offset="1" stop-color="#ffb25e" stop-opacity="0"/></radialGradient><symbol id="sk-flame" viewBox="0 0 20 30"><circle cx="10" cy="17" r="10" fill="url(#sk-glow)"/><path d="M10 6c3 5 4.6 8 4.6 11.200a4.600 4.800 0 0 1-9.200 0C5.400 14 7 11 10 6Z" fill="#ffc46f"/><path d="M10 12c1.500 2.600 2.200 4 2.200 5.600a2.200 2.500 0 0 1-4.400 0C7.800 16 8.500 14.600 10 12Z" fill="#fff6df"/></symbol></defs></svg>'

def wall(cases):
    """Every name we have, by surname. Names with a life story are bright, and killers.js opens the story beside the wall."""
    everyone = sorted(((v["name"], c["id"], bool(v.get("life"))) for c in cases for v in c["victims"]), key=lambda p: (re.sub(r",? (Sr|Jr)\.?$", "", p[0]).split()[-1].lower(), p[0]))
    return len(everyone), " ".join(f'<li><a href="serial-killers/{i}.html"{" class=has-life" if life else ""}>{e_(name)}</a></li>' for name, i, life in everyone)

SPAN_FROM, SPAN_TO = 1960, 2020
def spans(cases):
    """How long each case went on. Leaves out cases before 1960, and those whose dates are not known."""
    out, shown = "", []
    for c in cases:
        years = [int(y) for y in re.findall(r"\d{4}(?!s)", c["years"])]
        if c["start"] < SPAN_FROM or c["years"].startswith(("From", "Reported")): continue
        parts = [(years[0], years[0]), (years[1], years[2])] if "then" in c["years"] else [(c["start"], years[-1])]
        at = lambda y: 100 * (y - SPAN_FROM) / (SPAN_TO - SPAN_FROM)
        bars = "".join(f'<i style="left:{at(a):.2f}%;width:{at(b + 1) - at(a):.2f}%"></i>' for a, b in parts)
        shown.append(c); left = at(parts[-1][1] + 1) > 72
        out += f'<li><a href="serial-killers/{c["id"]}.html">{e_(c["name"])}</a><div class="sk-span">{bars}<span class="{"is-left" if left else ""}" style="{f"right:{100 - at(parts[0][0]):.2f}%" if left else f"left:{at(parts[-1][1] + 1):.2f}%"}">{e_(c["years"])}</span></div></li>'
    axis = "".join(f'<span style="left:{100 * (y - SPAN_FROM) / (SPAN_TO - SPAN_FROM):.2f}%">{y}</span>' for y in range(SPAN_FROM, SPAN_TO, 10))
    return len(shown), f'<div class="sk-spans"><div class="sk-axis" aria-hidden="true">{axis}</div><ol>{out}</ol></div>'

def shares(c):
    """What the share card shows (assets/js/share-cards.js): one light for each person, never a victim's name or a photo."""
    court, official = c["counts"]["court"], c["counts"].get("official")
    shown = court if court["n"] else official or court
    facts = [["Proven in court", str(court.get("label") or court["n"] or "None")]] + ([["Official finding", str(official.get("label") or official["n"])]] if official else []) + [["Outcome", OUTCOMES[c["outcome"]][0]]]
    names = list(dict.fromkeys(s["publisher"] for s in sorted(c["sources"], key=lambda s: s["tier"])))[:3]
    return {"id": "case-" + c["id"], "path": f"serial-killers/{c['id']}.html", "title": curly(c["name"]), "when": c["years"], "kicker": "Serial murder" + (" · Medical" if c["kind"] == "medical" else "") + ("" if c["status"] == "published" else " · Under review"),
            "meta": f"{c['place']}. {c['years']}", "color": "#f0cf93", "text": curly(c["summary"]), "facts": facts, "sources": names, "credit": "", "lights": shown["n"] or 0}

def share_css():
    """The share window's rules live in site.css, which these pages do not load, so they are copied from there."""
    css = (ROOT / "assets" / "css" / "site.css").read_text(encoding="utf-8")
    return re.search(r"/\* -+ Share card modal -+ \*/\n(.*?)\n(?=/\* -+)", css, re.S)[1]

def shell(title, desc, header, seo, version, body, scripts, root="", style=""):
    v = f"?v={version}"
    base = f'<base href="{root}">' if root else ""
    return f"""<!doctype html><html lang="en"><head><meta charset="utf-8">{base}<meta name="viewport" content="width=device-width,initial-scale=1"><title>{e_(title)} | Our Atrocities</title><meta name="description" content="{e_(desc)}">
{seo}
<link rel="icon" href="assets/img/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="assets/img/favicon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="assets/img/apple-touch-icon.png"><link rel="stylesheet" href="assets/css/research.css{v}"><link rel="stylesheet" href="assets/css/now.css{v}"><link rel="stylesheet" href="assets/css/killers.css{v}">{f"<style>{style}</style>" if style else ""}</head>
{body}<footer class="footer"><span>Our Atrocities · Independent, evidence-led public archive</span><nav aria-label="Footer"><a href="methodology.html">Methodology</a><a href="transparency.html">Transparency</a><a href="research.html">Research sources</a><a href="support.html">Support</a><a href="report.html">Report a mistake</a><a href="corrections.html">Corrections</a></nav></footer>{"".join(f'<script defer src="assets/js/{s}.js{v}"></script>' for s in scripts)}</body></html>
"""

def era(c): return next(i for i, (a, b, _, _) in enumerate(ERAS) if a <= c["start"] <= b)

def unheard(by_id):
    """What was said about people whose deaths or disappearances were not taken seriously."""
    out = ""
    for i, words, who in UNHEARD:
        if words not in json.dumps(by_id[i], ensure_ascii=False): raise SystemExit(f"scripts/build_killers.py: UNHEARD quotes words that are not in the data for {i}")
        out += f'<li{" class=is-long" if len(words) > 45 else ""}><blockquote>“{e_(words).replace('no-one', 'no&#8209;one')}”</blockquote><p>{cited(by_id[i], who)}</p><a href="serial-killers/{i}.html">{e_(by_id[i]["name"])}</a></li>'
    return out

def main_page(cases, header, seo, version):
    n, sky = lights(cases)
    by_id = {c["id"]: c for c in cases}
    total, names = wall(cases); lasted, chart = spans(cases)
    rows = "".join(f'<li id="count-{c["id"]}"><header><h3><a href="serial-killers/{c["id"]}.html">{e_(c["name"])}</a></h3><p>{e_(c["years"])}. {e_(c["place"])}</p></header>{counts_html(c, 12, 20)}</li>' for c in cases)
    cards = []
    for c in cases:
        words = " ".join([c["name"], c["known_as"], c["place"], c["country"], KINDS[c["kind"]][0], OUTCOMES[c["outcome"]][0], c["summary"]] + [v["name"] for v in c["victims"]])
        court = c["counts"]["court"]
        shown = f'<b>{number(court)}</b> {es("proven in court", "probados en juicio") if not court.get("doubted") else es("convictions, now in doubt", "condenas, hoy en duda")}' if court["n"] else es("No murder proven in court" if court["n"] == 0 else "No conviction confirmed", "Ningún asesinato probado en juicio" if court["n"] == 0 else "Ninguna condena confirmada")
        cards.append(f'<article class="now-card sk-card" data-id="{c["id"]}" data-kind="{c["kind"]}" data-place="{e_(c["country"])}" data-era="{era(c)}" data-outcome="{c["outcome"]}" data-how="{" ".join(dict.fromkeys(h["why"] for h in c.get("how", [])))}" data-review="{"published" if c["status"] == "published" else "review"}" data-words="{e_(words.lower())}">'
                     f'<a class="sk-wall" href="serial-killers/{c["id"]}.html" tabindex="-1" aria-hidden="true">{names_line(c, 9)}{flames(people_of(c))}</a>{tags(c)}<h3><a href="serial-killers/{c["id"]}.html">{e_(c["name"])}</a></h3><p class="now-place">{e_(c["country"])} · {e_(c["years"])}</p><p class="sk-summary">{e_(c["summary"])}</p><p class="sk-court">{shown}</p></article>')
    pick = lambda name, label, spanish, everything, every_es, options, more="": f'<label><span data-es="{spanish}">{label}</span><select id="now-{name}" name="{name}"{more}><option value="" data-es="{every_es}">{everything}</option>' + "".join(f'<option value="{e_(v)}"{f""" data-es="{e_(s)}" """ if s else ""}>{e_(t)}</option>' for v, t, s in options) + "</select></label>"
    tabs = f'<button type="button" data-status="" aria-pressed="true">{es("All cases", "Todos")} <b>{len(cases)}</b></button>' + "".join(f'<button type="button" data-status="{k}" aria-pressed="false" title="{e_(m)}">{es(a, s)} <b>{sum(c["kind"] == k for c in cases)}</b></button>' for k, (a, s, m) in KINDS.items())
    i, name = FIRST_LIFE
    life = f'<h3>{e_(name)}</h3><p>{cited(by_id[i], next(v["life"] for v in by_id[i]["victims"] if v["name"] == name))}</p><a href="serial-killers/{i}.html">{e_(by_id[i]["name"])}</a>'
    told, whys = [c for c in cases if c.get("how")], ""
    for k, (a, s, m) in WHYS.items():
        i, nth = EXAMPLES[k]
        has = {c["id"] for c in told if any(h["why"] == k for h in c["how"])}
        said = [h["text"] for h in by_id[i]["how"] if h["why"] == k][nth]
        ticks = "".join(f'<a href="serial-killers/{c["id"]}.html" class="is-on" title="{e_(c["name"])}" tabindex="-1"></a>' if c["id"] in has else "<i></i>" for c in told)
        whys += (f'<li><b>{len(has)}</b><h3>{es(a, s)}</h3><p class="sk-means">{m}</p><span class="sk-ticks" aria-hidden="true">{ticks}</span>'
                 f'<p class="sk-example">{cited(by_id[i], said)}</p><p class="sk-from"><a href="serial-killers/{i}.html">{e_(by_id[i]["name"])}</a> <a href="serial-killers.html?how={k}#records">{es(f"See all {len(has)} cases", f"Ver los {len(has)} casos")}</a></p></li>')
    myths = "".join(f'<li><p class="sk-fix"><del aria-label="Often repeated: {n}">{n}</del> <b>{real}</b></p><p class="sk-said">{said}</p><p>{e_(found)} <a href="serial-killers/{i}.html">{e_(by_id[i]["name"])}</a></p></li>' for i, n, said, real, found in MYTHS)
    waiting = sum(c["status"] != "published" for c in cases)
    body = f"""<body data-category="serial-killers"><!-- Written by scripts/build_killers.py. Edit that file, not this one. --><a class="skip" href="#main">Skip to content</a>{header}
<main class="now-page sk-page" id="main">
{FLAME}<section class="sk-hero" aria-labelledby="sk-title"><div class="now-intro"><h1 id="sk-title"><span data-es="Vidas robadas">Stolen Lives</span> <small data-es="Los asesinos en serie y las personas a las que mataron">Serial Killers and the People They Killed</small></h1>
<p class="now-note" data-es="Cada vela es una persona cuyo asesinato probó un tribunal: {n} en {len(proven(cases))} casos. Las más brillantes tienen nombre.">Each candle is one person whose murder was proven in court: {n} people, in {len(proven(cases))} cases. We know the names of those that burn brighter.</p>
<p class="sk-go"><a class="btn" href="serial-killers.html#lives-h" data-es="Lea sus nombres">Read their names</a> <a class="btn" href="serial-killers.html#records" data-es="Ver los {len(cases)} casos">See the {len(cases)} cases</a> <a class="btn sk-light" href="sanctuary.html#flame" data-es="Encender una vela">Light a candle</a></p></div><p id="sk-name"></p>{sky}</section>
<section class="sk-lives" aria-labelledby="lives-h"><div class="sk-head"><h2 id="lives-h" data-es="Los nombres antes que los asesinos">Names Before Killers</h2><p class="sk-note">Most lists of serial killers leave these people out. These are the {total} names we have. The brighter ones open a short life story: {sum("life" in v for c in cases for v in c["victims"])} people so far.</p></div>
<div class="sk-memorial"><div class="sk-life"><div id="sk-life" aria-live="polite">{life}</div><button type="button" class="btn" id="sk-another" hidden data-es="Otra vida">Another life</button></div><div class="sk-stone"><ul id="sk-wall">{names}</ul><button type="button" class="btn" id="sk-every" hidden data-es="Mostrar todos los nombres">Show every name</button></div></div></section>
<section class="sk-eternal" id="eternal-flame" aria-labelledby="flame-h"><picture><source media="(max-width:700px)" srcset="assets/img/eternal-flame-tall.webp" width="740" height="888"><img src="assets/img/eternal-flame.webp" width="1588" height="888" alt="" loading="lazy" decoding="async"></picture><div><h2 id="flame-h" data-es="La llama eterna">The Eternal Flame</h2><p data-es="Una sala tranquila alrededor de un solo fuego. Encienda una vela por alguien de nuestros registros, o escriba un nombre usted. La vela se queda en su dispositivo y nadie más la ve.">A quiet hall around a single fire. Light a candle for someone in our records, or write a name of your own. The candle stays on your device, and nobody else sees it.</p><p class="sk-go"><a class="btn" href="sanctuary.html#flame" data-es="Entrar en la sala">Enter the hall</a></p></div></section>
<section class="now-records" id="records" aria-labelledby="records-h"><h2 id="records-h" data-es="Los casos">The cases</h2><p class="sk-note" data-es="Por fecha, nunca por número de víctimas. Estas páginas describen asesinatos, sin detalles gráficos.">Listed by date, never by number of victims. These pages describe murder, without graphic detail.</p>
{"".join(f'<p class="sk-note">{e_(c["notice"])}</p>' for c in cases if c.get("notice"))}
<form class="now-refine" role="search" aria-label="Refine the cases"><div class="now-tabs" data-key="kind" role="group" aria-label="Kind of case">{tabs}</div>
<span class="theia-input-wrap"><span class="theia-eye" aria-hidden="true"></span><input type="search" id="now-q" name="q" autocomplete="off" aria-label="Search these cases" placeholder="Search a victim, place or case" data-es-placeholder="Busque una víctima, un lugar o un caso"></span>
<div class="now-picks">{pick("place", "Country", "País", "Everywhere", "Todo el mundo", [(p, p, "") for p in sorted({c["country"] for c in cases})])}
{pick("era", "Began", "Comenzó", "Any time", "Cualquier época", [(str(i), a, s) for i, (_, _, a, s) in enumerate(ERAS)])}
{pick("outcome", "Outcome", "Resultado", "Any outcome", "Cualquiera", [(k, a, s) for k, (a, s) in OUTCOMES.items()])}
{pick("how", "The Warnings Missed", "Las advertencias ignoradas", "Any reason", "Cualquiera", [(k, w[0], w[1]) for k, w in WHYS.items()], " data-list")}
{pick("review", "Review", "Revisión", "Any stage", "Cualquiera", [("published", "Published", "Publicado"), ("review", "Under review", "En revisión")])}
<label><span data-es="Orden">Sort</span><select id="now-sort" name="sort"><option value="" data-es="Más antiguo">Earliest first</option><option value="latest" data-es="Más reciente">Latest first</option><option value="title" data-es="Nombre A–Z">Name A–Z</option></select></label></div></form>
<div class="now-found"><p id="now-count" role="status">{len(cases)} cases</p><button type="button" id="now-clear" hidden data-es="Quitar filtros">Clear filters</button><button type="button" id="now-copy" data-es="Copiar enlace">Copy link to this view</button></div>
<div class="now-grid" data-one="case" data-one-es="caso" data-many="cases" data-many-es="casos">{"".join(cards)}</div>
<button type="button" class="btn now-all" id="now-all" hidden></button>
<div class="now-none" hidden><p data-es="Ningún caso coincide.">No case matches that.</p><a id="now-vault" href="index.html" data-es="Buscar en toda la Bóveda">Search the whole Evidence Vault</a></div></section>
<section class="sk-unheard" aria-labelledby="unheard-h"><h2 id="unheard-h" data-es="Sin ser escuchadas">Unheard</h2><p class="sk-note">Some of the dead and the missing were not looked for, or were treated as if they mattered less. These are the words that were used.</p><ul>{unheard(by_id)}</ul></section>
<section class="sk-went" aria-labelledby="went-h"><h2 id="went-h" data-es="Las advertencias ignoradas">The Warnings Missed</h2><div class="sk-lasted"><h3 data-es="Cuánto duró">How long it went on</h3><p class="sk-note">From the first killing to the last, as our sources give them, for {lasted} of the {len(cases)} cases. The others are older, or their dates are not certain.</p>{chart}</div><h3 class="sk-why-h" data-es="Lo que se pasó por alto">What was missed</h3><p class="sk-note">Again and again, there was a chance to stop the killings and it was lost. We found sources on this for {len(told)} of the {len(cases)} cases. Each mark is one case, and a case can appear in several rows. An empty mark means that we found no source, not that it did not happen.</p><ol>{whys}</ol></section>
<section class="sk-compare" aria-labelledby="compare-h"><h2 id="compare-h" data-es="Un caso, hasta cuatro números">One case, up to four numbers</h2><p class="sk-note">Most lists mix these together. Each mark is one person, with 20 in a full row. The four numbers overlap, so they are never added up.</p>
<div id="sk-pick" hidden><button type="button" class="btn" data-step="-1" aria-label="Earlier case">←</button><label><span class="sk-hide" data-es="Elija un caso">Choose a case</span><select id="sk-which">{"".join(f'<option value="{c["id"]}"{" selected" if c["id"] == "harold-shipman" else ""}>{e_(c["name"])}</option>' for c in cases)}</select></label><button type="button" class="btn" data-step="1" aria-label="Later case">→</button></div>
<dl class="sk-key">{"".join(f'<div><dt class="is-{k}">{es(a, s)}</dt><dd>{m}</dd></div>' for k, (a, s, m) in COUNTS.items())}</dl><ol class="sk-rows">{rows}</ol></section>
<section class="sk-myths" aria-labelledby="myths-h"><h2 id="myths-h" data-es="Números que no se sostienen">Numbers that do not hold up</h2><ul>{myths}</ul></section>
<section class="sk-lists" aria-labelledby="lists-h"><h2 id="lists-h" data-es="Por qué ninguna lista está completa">Why no list is complete</h2><ul>{"".join(f'<li><h3>{a}</h3><p>{b} <a class="now-source" href="{u}" target="_blank" rel="noopener">{e_(p)}</a></p></li>' for a, b, p, u in LISTS)}</ul></section>
<section class="now-how" aria-labelledby="how-h"><h2 id="how-h" data-es="Cómo tratamos estos casos">How we handle these cases</h2><dl>{"".join(f"<div><dt>{es(a, s)}</dt><dd>{m}</dd></div>" for a, s, m in KINDS.values())}</dl>
<div><p>We show no portraits of killers and rank nobody. We do not name survivors, suspects who were never charged or people who were acquitted. Where the dead were children and we do not know their families' wishes, we leave out their names.</p><p>{waiting} of the {len(cases)} cases are still under review. Each one says what we still need to see.</p>
<p class="link-row"><a href="report.html">Report a mistake</a> <a href="corrections.html">See our corrections</a> <a href="methodology.html">How we check records</a></p></div></section>
</main>"""
    return shell(TITLE, "Serial murder cases with the victims first, and what was proven in court kept apart from what was only claimed.", header, seo, version, body, ["research-tools", "theia", "now", "killers", "shared-navigation"])

def case_page(c, before, after, header, seo, version):
    age = lambda v: f'<span class="sk-age">{v["age"]}</span>' if v.get("age") else ""
    told, others = [v for v in c["victims"] if v.get("life")], [v for v in c["victims"] if not v.get("life")]
    names = "".join(f'<li>{e_(v["name"])}{age(v)}</li>' for v in others) + "".join(f'<li class="is-unknown">{es("Not yet identified", "Sin identificar")}</li>' for _ in range(c.get("unnamed", 0)))
    lives = f'<ul class="sk-told{" is-many" if len(told) > 6 else ""}">' + "".join(f'<li><h3>{e_(v["name"])}{age(v)}</h3><p>{cited(c, v["life"])}</p></li>' for v in told) + "</ul>" if told else ""
    rest = f'<p class="sk-note">We have not yet found a source about the {"life" if len(others) == 1 else "lives"} of:</p>' if told and others else ""
    reasons = {}
    for h in c.get("how", []): reasons.setdefault(h["why"], []).append(f'<p>{cited(c, h["text"])}</p>')
    how = "".join(f'<div class="sk-reason"><h3>{es(*WHYS[k][:2])}</h3>{"".join(p)}</div>' for k, p in reasons.items()) or f'<p>{e_(c["how_note"])}</p>'
    parts = "".join(f'<section><h2>{title}</h2>{"".join(f"<p>{cited(c, t)}</p>" for t in c[key]) if key != "how" else how}</section>' for key, title in PARTS if c.get(key) or key == "how")
    sources = "".join(f'<li id="{s["id"]}" value="{s["id"][1:]}"><a href="{e_(s["url"])}" target="_blank" rel="noopener">{e_(s["title"])}</a><span>{e_(s["publisher"])}. {TIERS[s["tier"]]}</span></li>' for s in sorted(c["sources"], key=lambda s: int(s["id"][1:])))
    n = people_of(c)
    vigil = f'<div class="sk-lights" aria-hidden="true">{candles([("", "", "")] * n, c["id"])}</div>' if n else ""
    step = lambda x, label, spanish: f'<a href="serial-killers/{x["id"]}.html"><span>{es(label, spanish)}</span>{e_(x["name"])}</a>' if x else "<span></span>"
    body = f"""<body><!-- Written by scripts/build_killers.py from data/serial-killers.json. Do not edit by hand. --><a class="skip" href="serial-killers/{c["id"]}.html#main">Skip to content</a>{header}
<main class="now-page sk-case" id="main"><header{"" if n else " class=is-dark"}>{vigil}<a class="sk-back" href="serial-killers.html">{es("Stolen Lives: all cases", "Vidas robadas: todos los casos")}</a><h1>{e_(c["name"])}</h1><p class="now-place">{e_(c["place"])}. {e_(c["years"])}.</p>{tags(c)}<p class="now-lede">{e_(c["summary"])}</p>{f'''<p class="sk-notice">{e_(c["notice"])}</p>''' if c.get("notice") else ""}<p><button type="button" class="btn" id="sk-share" hidden data-es="Compartir este caso">Share this case</button></p><script type="application/json" id="sk-card">{json.dumps(shares(c), ensure_ascii=False).replace("<", "\\u003c")}</script>{f'''<p class="sk-open"><b>Still to check.</b> {e_(c["open"])}</p>''' if c.get("open") else ""}</header>
<section class="sk-people"><h2 data-es="Las personas asesinadas">The people who were killed</h2>{lives}{rest}{f'<ul class="sk-named">{names}</ul>' if names else ""}{f'<p class="sk-note">{e_(c["named_note"])}</p>' if c.get("named_note") else ""}{"<div>" + "".join(f"<p>{cited(c, t)}</p>" for t in c["victims_text"]) + "</div>" if c.get("victims_text") else ""}</section>
<section class="sk-numbers"><h2 data-es="Qué se cuenta">What is counted</h2><p class="sk-note">Each mark is one person. The numbers overlap, so they are not added up.</p>{counts_html(c, 8)}</section>
<div class="sk-text">{parts}<section class="sk-sources"><h2 data-es="Compruébelo usted">Check for yourself</h2><ol>{sources}</ol><p class="link-row"><a href="report.html">Report a mistake</a></p></section></div>
<nav class="sk-steps" aria-label="Other cases">{step(before, "Earlier case", "Caso anterior")}{step(after, "Later case", "Caso siguiente")}</nav></main>"""
    return shell(c["name"], c["summary"], header, seo, version, body, ["research-tools", "share-cards", "killers", "shared-navigation"], "../", share_css())

def write(header, seo, version):
    """seo(title, desc, path) writes the preview tags. Returns the paths written, for the sitemap."""
    cases = load()
    desc = "Serial murder cases with the victims first, and what was proven in court kept apart from what was only claimed."
    (ROOT / "serial-killers.html").write_text(main_page(cases, header, seo(TITLE, desc, "serial-killers.html"), version), encoding="utf-8")
    out = ROOT / "serial-killers"; out.mkdir(exist_ok=True)
    for old in out.glob("*.html"):
        if old.stem not in {c["id"] for c in cases}: old.unlink()
    for i, c in enumerate(cases):
        path = f"serial-killers/{c['id']}.html"
        (ROOT / path).write_text(case_page(c, cases[i - 1] if i else None, cases[i + 1] if i + 1 < len(cases) else None, header, seo(c["name"], c["summary"], path), version), encoding="utf-8")
    return ["serial-killers.html"] + [f"serial-killers/{c['id']}.html" for c in cases]
