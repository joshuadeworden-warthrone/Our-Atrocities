"""Write history/: the Country Histories front page, a page for every country with at least three records and a page for every U.S. state.

Each page answers three questions: what did this country do, what was done to it, and did anyone answer for it? The turning points come
from data/history.json, everything else from the records (sorted in country_records.py) and from data/vault-tags.json, which marks what
happened to those responsible. Photos, one-line summaries and the front page's picks are in data/history-front.json.
The pages share their look with the Now page (assets/css/now.css). scripts/build_pages.py runs this.
"""
import json, re
import country_records as records
from build_now import ROOT, e_, es, read
from build_progress import opening, plain

ERAS = [(-10000, 1491, "Before 1492", "Antes de 1492"), (1492, 1775, "1492 to 1775", "1492 a 1775"), (1776, 1899, "1776 to 1899", "1776 a 1899"), (1900, 1945, "1900 to 1945", "1900 a 1945"),
        (1946, 1991, "1946 to 1991", "1946 a 1991"), (1992, 2019, "1992 to 2019", "1992 a 2019"), (2020, 9999, "2020 to today", "2020 a hoy")]
TIERS = {1: "Primary record", 2: "Investigation or scholarship", 3: "Reference"}
LANES = {  # heading, Spanish, what it holds
    "home": ("By its own government", "Por su propio gobierno", "Inside the country, where records name its own government or forces as responsible."),
    "abroad": ("By it, in other countries", "Por él, en otros países", "Outside the country, where records name its government or forces as responsible."),
    "outside": ("By others, inside it", "Por otros, dentro de él", "Inside the country, where records name another state or empire as responsible."),
    "groups": ("By groups and companies", "Por grupos y empresas", "Inside the country, where records name an armed group, a mob, a company or nobody."),
    "stood": ("Resistance and repair", "Resistencia y reparación", "Protests, trials, apologies, aid and rights won there or by its people."),
}
STATE_LANES = {"home": ("By government", "Por el gobierno"), "outside": ("By others", "Por otros"), "groups": LANES["groups"][:2], "stood": LANES["stood"][:2]}
OUTCOMES = {  # the names the Evidence Vault uses (assets/js/research-ui.js)
            "convicted": ("Convicted", "Condenados"), "penalty": ("Paid a penalty", "Pagaron una multa"), "compensated": ("Survivors were paid", "Se pagó a las víctimas"), "apology": ("Official apology", "Disculpa oficial"), "removed": ("Lost their post", "Perdieron el cargo"),
            "undone": ("Overturned or cut short", "Anulado o reducido"), "pardoned": ("Pardoned", "Indultados"), "nobody": ("Nobody convicted", "Nadie condenado"), "answer": ("Answered by", "Respuesta")}
REGIONS = {
    "Africa": ("África", "Algeria;Benin;Democratic Republic of the Congo;Egypt;Eritrea;Ethiopia;Ghana;Kenya;Liberia;Libya;Mali;Namibia;Nigeria;Rwanda;Senegal;Somalia;South Africa;Sudan;Tanzania;Tunisia;Uganda"),
    "Americas": ("América", "Argentina;Brazil;Canada;Chile;Cuba;Dominican Republic;El Salvador;Guatemala;Haiti;Jamaica;Mexico;Nicaragua;Panama;Peru;United States;Venezuela"),
    "Asia and the Pacific": ("Asia y el Pacífico", "Afghanistan;Australia;Bangladesh;Cambodia;China;India;Indonesia;Japan;Kazakhstan;Laos;Marshall Islands;Mongolia;Myanmar;Nepal;New Zealand;North Korea;Pakistan;Papua New Guinea;Philippines;South Korea;Sri Lanka;Thailand;Timor-Leste;Turkmenistan;Uzbekistan;Vietnam"),
    "Europe": ("Europa", "Belgium;Bosnia and Herzegovina;Cyprus;Czechia;Denmark;Finland;France;Germany;Greece;Iceland;Ireland;Italy;Kosovo;Luxembourg;Netherlands;Poland;Portugal;Russia;Serbia;Spain;Sweden;Switzerland;Ukraine;United Kingdom"),
    "Middle East": ("Oriente Medio", "Bahrain;Iran;Iraq;Israel;Kuwait;Lebanon;Palestine;Saudi Arabia;Syria;Turkey;United Arab Emirates;Yemen"),
}
MAP_NAMES = {"United States of America": "United States", "Dem. Rep. Congo": "Democratic Republic of the Congo", "Dominican Rep.": "Dominican Republic", "Bosnia and Herz.": "Bosnia and Herzegovina"}
MIDDLE = {"United States": (-97, 39), "France": (2.5, 46.6), "Marshall Islands": (171.2, 7.1), "Bahrain": (50.5, 26), "Russia": (55, 57), "Canada": (-98, 57), "United Kingdom": (-1.8, 52.8), "Malaysia": (102, 4)}
WEST, EAST, SOUTH, NORTH, SQUEEZE = -168, 180, -56, 78, .74
# Where each state sits on the tile map: column, row.
TILES = {"Alaska": (0, 0), "Maine": (10, 0), "Vermont": (9, 1), "New Hampshire": (10, 1), "Washington": (0, 2), "Idaho": (1, 2), "Montana": (2, 2), "North Dakota": (3, 2), "Minnesota": (4, 2), "Illinois": (5, 2), "Wisconsin": (6, 2), "Michigan": (7, 2),
         "New York": (8, 2), "Rhode Island": (9, 2), "Massachusetts": (10, 2), "Oregon": (0, 3), "Nevada": (1, 3), "Wyoming": (2, 3), "South Dakota": (3, 3), "Iowa": (4, 3), "Indiana": (5, 3), "Ohio": (6, 3), "Pennsylvania": (7, 3), "New Jersey": (8, 3), "Connecticut": (9, 3),
         "California": (0, 4), "Utah": (1, 4), "Colorado": (2, 4), "Nebraska": (3, 4), "Missouri": (4, 4), "Kentucky": (5, 4), "West Virginia": (6, 4), "Virginia": (7, 4), "Maryland": (8, 4), "Delaware": (9, 4), "Arizona": (1, 5), "New Mexico": (2, 5), "Kansas": (3, 5), "Arkansas": (4, 5),
         "Tennessee": (5, 5), "North Carolina": (6, 5), "South Carolina": (7, 5), "Oklahoma": (3, 6), "Louisiana": (4, 6), "Mississippi": (5, 6), "Alabama": (6, 6), "Georgia": (7, 6), "Hawaii": (0, 7), "Texas": (3, 7), "Florida": (8, 7)}
SHORT = dict(zip("Alabama;Alaska;Arizona;Arkansas;California;Colorado;Connecticut;Delaware;Florida;Georgia;Hawaii;Idaho;Illinois;Indiana;Iowa;Kansas;Kentucky;Louisiana;Maine;Maryland;Massachusetts;Michigan;Minnesota;Mississippi;Missouri;Montana;Nebraska;Nevada;New Hampshire;New Jersey;New Mexico;New York;North Carolina;North Dakota;Ohio;Oklahoma;Oregon;Pennsylvania;Rhode Island;South Carolina;South Dakota;Tennessee;Texas;Utah;Vermont;Virginia;Washington;West Virginia;Wisconsin;Wyoming".split(";"),
                 "AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split()))

QUOTE_MARKS = "'‘’“” "
slug = lambda n: re.sub(r"[^a-z0-9]+", "-", str(n).lower()).strip("-")
the = lambda n: ("the " if n in ("United States", "United Kingdom", "Netherlands", "Philippines", "Democratic Republic of the Congo", "Dominican Republic", "United Arab Emirates", "Marshall Islands") else "") + n
many = lambda n, one, more=None: f"{n} {one if n == 1 else more or one + 's'}"
era_of = lambda y: next(i for i, (lo, hi, *_) in enumerate(ERAS) if lo <= y <= hi)
small = lambda src: "../" + re.sub(r"\.webp$", "-small.webp", src) if src.startswith("assets/photos/") else full(src)
full = lambda src: "../" + src if not src.startswith("http") else src  # a few photos are still shown from the archive that holds them

def tp_year(t):
    """Sort key for a turning point: the first year in its 'year' text (BCE counts as negative)."""
    s = str(t.get("year", ""))
    nums = re.findall(r"\d{1,4}", s)
    if not nums: return 99999
    y = int(next((n for n in nums if len(n) >= 3), nums[0]))  # skip day numbers such as "October 10, 1911"
    head = re.split(r" to |–|-", s)[0]
    bce = "BCE" in head or ("BCE" in s and not re.search(r"(?<!B)CE\b", s))
    return -y if bce else y

def state_of(ev, states):
    """The U.S. state an event's marker sits in, from its location name (the globe uses the map shapes)."""
    loc = ev["location"]
    if "United States" not in loc["country"]: return ""
    text = re.sub(r"Washington,? D\.?C\.?", "", loc["name"]).replace("New York City", "New York")
    return next((st for st in sorted(states, key=len, reverse=True) if re.search(r"\b" + re.escape(st) + r"\b", text)), "")

class Histories:
    def __init__(self):
        data = read("history.json")
        self.told, self.states, self.cfg = data["countries"], data["us_states"], read("history-front.json")
        self.events, self.acts, self.media = read("events.json"), read("good.json"), read("media.json")["events"]
        self.by_id = {ev["id"]: ev for ev in self.events + self.acts}
        self.tags = read("vault-tags.json")["justice"]
        self.answers = {}
        for act in self.acts:
            for harm in act.get("responds_to") or []: self.answers.setdefault(harm, []).append(act)
        self.sorted = records.sort_records(self.events, self.acts)
        size = lambda c: len({ev["id"] for k in LANES for ev in c[k]})
        self.names = sorted(n for n, c in self.sorted.items() if size(c) >= 3 or n in self.told)
        self.others = sorted(set(self.sorted) - set(self.names))
        self.region = {n: r for r, (_, names) in REGIONS.items() for n in names.split(";")}
        for n in self.sorted:
            if n not in self.region: raise SystemExit(f"scripts/build_history.py: add {n} to REGIONS")
        for n in self.names:
            if not self.summary(n): raise SystemExit(f"data/history-front.json: write a one-line summary for {n}")
        for n, (i, *_) in self.cfg["photo"].items():
            if not self.photo(self.by_id.get(i, {"id": i})): raise SystemExit(f"data/history-front.json: {n} has no photo in the record {i}")

    def summary(self, n): return self.cfg["summary"].get(n) or (self.told.get(n) or {}).get("summary")
    def photo(self, ev): return next((m for m in self.media.get(ev["id"], []) if m.get("src") and m.get("credit")), None)

# Small pieces --------------------------------------------------------------------------------------------------------------------------
review = lambda ev: "" if ev.get("status") == "published" else f'<span class="now-review" title="We are still checking this record">{es("Under review", "En revisión")}</span>'
link = lambda ev: f'<a href="../events/{e_(ev["id"])}.html">{e_(ev["title"])}</a>'
credit = lambda m: f'<a href="{e_(m["link"])}" target="_blank" rel="noopener">{e_(m["credit"])}</a>'

def lane_of(ev, lanes):
    return next(k for k in LANES if any(x["id"] == ev["id"] for x in lanes[k]))

def tip(ev, h, side):
    m = h.photo(ev)
    img = f'<img src="{e_(small(m["src"]))}" alt="" loading="lazy">' if m and not re.match(r"(map|chart|graph|diagram)\b", m["alt"], re.I) else ""
    return f'<div class="now-tip {side}" aria-hidden="true">{img}<b>{e_(ev["title"])}</b><span>{e_(ev["date"]["display"])}</span></div>'

def chart(h, lanes, names, tps):
    """One row for each kind of record and one column for each period; every dot is a record."""
    every = [records.year(ev) for k in names for ev in lanes[k]] + [tp_year(t) for t in tps]
    used = [i for i in range(len(ERAS)) if i or any(era_of(y) == 0 for y in every)]  # the same columns for every country
    head = "".join(f'<th scope="col"><span class="ch-full">{es(ERAS[i][2], ERAS[i][3])}</span><span class="ch-brief" aria-hidden="true">{ERAS[i][0] if i else "BCE"}</span></th>' for i in used)
    rows = []
    if tps:
        cells = "".join(f'<td>' + "".join(f'<a class="ch-turn" href="#t{n}" title="{e_(t["year"])}: {e_(t["title"])}" aria-label="{e_(t["year"])}: {e_(t["title"])}"></a>' for n, t in enumerate(tps) if era_of(tp_year(t)) == i) + "</td>" for i in used)
        rows.append(f'<tr class="is-turn"><th scope="row">{es("Turning points", "Momentos decisivos")} <b>{len(tps)}</b></th>{cells}</tr>')
    for k, label in names.items():
        if not lanes[k]: continue
        cells = "".join("<td>" + "".join(f'<span class="ch-dot"><a class="now-pin" href="../events/{e_(ev["id"])}.html" aria-label="{e_(ev["title"])}, {e_(ev["date"]["display"])}"></a>{tip(ev, h, "is-left" if n >= len(used) / 2 else "")}</span>' for ev in lanes[k] if era_of(records.year(ev)) == i) + "</td>" for n, i in enumerate(used))
        rows.append(f'<tr class="is-{k}"><th scope="row">{es(label[0], label[1])} <b>{len(lanes[k])}</b></th>{cells}</tr>')
    return f'<div class="ch-chart"><table><thead><tr><td></td>{head}</tr></thead><tbody>{"".join(rows)}</tbody></table></div>'

def outcomes(h, harms):
    """What the records say happened to those responsible, in words quoted from each record, and the acts that answered the harm."""
    rows, left = [], []
    for ev in harms:
        tags, acts = h.tags.get(ev["id"], []), h.answers.get(ev["id"], [])
        if not tags and not acts: left.append(ev); continue
        said = "".join(f'<li class="is-{t["how"]}"><b>{es(*OUTCOMES[t["how"]])}</b> <q>{e_(plain(t["quote"]).strip(QUOTE_MARKS))}</q></li>' for t in tags)
        said += "".join(f'<li class="is-answer"><b>{es(*OUTCOMES["answer"])}</b> {link(a)}, {e_(a["date"]["display"])}</li>' for a in acts)
        rows.append(f'<li><p class="ch-when">{e_(ev["date"]["display"])}</p><h3>{link(ev)} {review(ev)}</h3><ul>{said}</ul></li>')
    return rows, left

def story(h, lanes, tps, sources, country=""):
    """Turning points and records together, period by period."""
    from build_network import back
    num = {s["id"]: i + 1 for i, s in enumerate(sources)}
    seen, out = {}, []
    for k in LANES:
        for ev in lanes[k]: seen.setdefault(ev["id"], (ev, k))
    for i, (_, _, name, spanish) in enumerate(ERAS):
        turns = [(n, t) for n, t in enumerate(tps) if era_of(tp_year(t)) == i]
        evs = sorted((x for x in seen.values() if era_of(records.year(x[0])) == i), key=lambda x: (records.year(x[0]), x[0]["id"]))
        if not turns and not evs: continue
        told = []
        for n, t in turns:
            ev = h.by_id.get(t.get("event")); m = h.photo(ev) if ev else None
            if m and re.match(r"(map|chart|graph|diagram|bar chart)\b", m["alt"], re.I): m = None
            cite = "".join(f' <a class="ch-cite" href="#src-{num[s]}" aria-label="Source {num[s]}">[{num[s]}]</a>' for s in [t.get("source")] + t.get("also", []) if s in num)
            told.append(f'<li id="t{n}"{"" if m else " class=no-photo"}><p class="ch-year">{e_(t["year"])}</p><div><h4>{e_(t["title"])}</h4><p>{e_(t["text"])}{cite}</p>' + (f'<p class="ch-more"><a href="../events/{e_(ev["id"])}.html">{es("Read the record", "Leer el registro")}: {e_(ev["title"])}</a></p>' if ev else "") + (f'<p class="ch-more"><a href="{home[0]}">{es(*home[1:])}</a></p>' if (home := back(f"history:{country}/{t['title']}", "../")) else "") + "</div>"
                        + (f'<figure><img src="{e_(small(m["src"]))}" alt="{e_(m["alt"])}" loading="lazy"><figcaption>{credit(m)}</figcaption></figure>' if m else "") + "</li>")
        rows = "".join(f'<li><p class="ch-when">{e_(ev["date"]["display"])}</p><div class="is-{k}"><h4>{link(ev)} {review(ev)}</h4><p>{e_(opening((ev["sections"]["what_happened"] or ""), 170))}</p></div></li>' for ev, k in evs)
        many_here = len(evs) > 10
        block = f'<ul class="ch-records">{rows}</ul>' if evs else ""
        if many_here: block = f'<details><summary>{es(f"Show the {len(evs)} records from these years", f"Mostrar los {len(evs)} registros de estos años")}</summary>{block}</details>'
        out.append(f'<section class="ch-era"><h3>{es(name, spanish)}</h3><div>' + (f'<ol class="ch-turns">{"".join(told)}</ol>' if told else "") + block + "</div></section>")
    return "".join(out)

def source_list(sources):
    if not sources: return ""
    items = "".join(f'<li id="src-{i + 1}"><a href="{e_(s["url"])}" target="_blank" rel="noopener">{e_(s["title"])}</a> <span>{e_(s.get("publisher") or "")}. {TIERS.get(s.get("tier"), "Source")}, {"checked " + e_(s["checked"]) if s.get("checked") else "not yet checked"}.</span></li>' for i, s in enumerate(sources))
    return f'<section class="ch-sources" id="sources"><h2>{es("Sources for the turning points", "Fuentes de los momentos decisivos")}</h2><p>Every other record lists its own sources. Our <a href="../methodology.html">methodology</a> explains the labels.</p><ol>{items}</ol></section>'

def pager(names, n, pre=""):
    i = names.index(n)
    a = f'<a href="{pre}{slug(names[i - 1])}.html"><small>{es("Previous", "Anterior")}</small>{e_(names[i - 1])}</a>' if i else "<span></span>"
    b = f'<a href="{pre}{slug(names[i + 1])}.html"><small>{es("Next", "Siguiente")}</small>{e_(names[i + 1])}</a>' if i + 1 < len(names) else "<span></span>"
    return f'<nav class="ch-pager" aria-label="More histories">{a}<a href="index.html{"#states" if pre else ""}">{es("All histories", "Todas las historias")}</a>{b}</nav>'

def tiles(h, counts, here=None):
    cells = "".join(f'<li style="--x:{x + 1};--y:{y + 1}"><a href="us-{slug(st)}.html" class="{"is-here" if st == here else ""}{" is-many" if counts[st] >= 5 else ""}"{" aria-current=page" if st == here else ""} title="{e_(st)}: {many(counts[st], "record")}"><abbr title="{e_(st)}">{SHORT[st]}</abbr>{"" if here else f"<span>{counts[st] or ""}</span>"}</a></li>' for st, (x, y) in sorted(TILES.items(), key=lambda kv: (kv[1][1], kv[1][0])))
    return f'<ul class="ch-tiles">{cells}</ul>'

# Pages ---------------------------------------------------------------------------------------------------------------------------------
def document(tools, title, desc, body, path, script="", kind="country", dated=""):
    v = f"?v={tools['version']}"
    footer = '<footer class="footer"><span>Our Atrocities · Independent, evidence-led public archive</span><nav aria-label="Footer"><a href="../methodology.html">Methodology</a><a href="../transparency.html">Transparency</a><a href="../research.html">Research sources</a><a href="../about.html#support">Support</a><a href="../report.html">Report a mistake</a><a href="../corrections.html">Corrections</a></nav></footer>'
    return f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{e_(title)} | Our Atrocities</title><meta name="description" content="{e_(desc)}">
{tools["seo"](title, desc, path)}
<link rel="icon" href="../assets/img/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="../assets/img/favicon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="../assets/img/apple-touch-icon.png"><link rel="stylesheet" href="../assets/css/research.css{v}"><link rel="stylesheet" href="../assets/css/now.css{v}"><link rel="stylesheet" href="../assets/css/countries.css{v}"></head>
<body><!-- Written by scripts/build_history.py. Edit that file, not this one. --><a class="skip" href="#main">Skip to content</a>{tools["header"]}
<main class="now-page ch-page ch-{kind}" id="main">
{body}
</main>{footer}<script defer src="../assets/js/research-tools.js{v}"></script>{script}<script defer src="../assets/js/theia.js{v}"></script><script defer src="../assets/js/history.js{v}"></script><script defer src="../assets/js/cite.js{v}"></script><script defer src="../assets/js/shared-navigation.js{v}"></script></body></html>
"""

def cite(title, path): return f'<button type="button" class="btn" data-cite-title="{e_(title)}" data-cite-path="{e_(path)}" data-cite-date="">Cite this page</button>'

def tally(lanes, names):
    return '<ul class="now-tally ch-tally">' + "".join(f'<li class="is-{k}"><a href="#record"><b>{len(lanes[k])}</b> {es(l[0], l[1])}</a></li>' for k, l in names.items() if lanes[k]) + "</ul>"

def answered(h, harms, name, state=False):
    rows, left = outcomes(h, harms)
    if not harms: return ""
    shown, rest = "".join(rows[:6]), "".join(rows[6:])
    listed = f'<ul class="ch-outcomes">{shown}</ul>' + (f'<details><summary>{es(f"Show {len(rows) - 6} more", f"Mostrar {len(rows) - 6} más")}</summary><ul class="ch-outcomes">{rest}</ul></details>' if rest else "") if rows else ""
    where = f"where {e_(the(name))} is named as responsible" if not state else "here"
    gap = (f'<p class="ch-gap"><b>{len(left)}</b> {"of the " + str(len(harms)) + " records" if rows else ("record" if len(left) == 1 else "records")} {where} {"has" if len(left) == 1 else "have"} no outcome marked yet. That can mean nobody answered, or that we have not finished checking.</p>') if left else ""
    note = es("In each record’s own words. An outcome may cover only some of those responsible.", "Con las palabras de cada registro. Puede referirse solo a algunos responsables.")
    return f'<section class="ch-answered" id="answered"><header><h2>{es("Did anyone answer for it?", "¿Alguien respondió por ello?")}</h2><p>{note}</p></header>{listed}{gap}</section>'

def crossing_section(h, name, lanes):
    cross = records.crossings(name, lanes)
    if not cross: return ""
    page = lambda n: f'<a href="{slug(n)}.html">{e_(n)}</a>' if n in h.names else e_(n)
    side = lambda evs, text, k: f'<div class="is-{k}"><p class="ch-side">{text}</p><ul>{"".join(f"<li>{link(ev)}</li>" for ev in evs[:4])}</ul>' + (f'<details><summary>{len(evs) - 4} more</summary><ul>{"".join(f"<li>{link(ev)}</li>" for ev in evs[4:])}</ul></details>' if len(evs) > 4 else "") + "</div>" if evs else ""
    items = [f'<li><h3>{page(o)}</h3>{side(c["by"], f"Records there naming {e_(the(name))}", "abroad")}{side(c["from"], f"Records here naming {e_(the(o))}", "outside")}</li>' for o, c in cross.items()]
    more = f'<details class="ch-morecross"><summary>{es(f"Show {len(items) - 6} more countries", f"Mostrar {len(items) - 6} países más")}</summary><ul class="ch-cross">{"".join(items[6:])}</ul></details>' if len(items) > 6 else ""
    return f'<section class="ch-crossing" id="crossing"><header><h2>{es("Whose histories cross this one", "Qué historias se cruzan con esta")}</h2><p>{es("The same record appears on both countries’ pages.", "El mismo registro aparece en las páginas de ambos países.")}</p></header><ul class="ch-cross">{"".join(items[:6])}</ul>{more}</section>'

def country_page(h, name, tools):
    c, told = h.sorted.get(name) or {**{k: [] for k in LANES}, "earlier": set()}, h.told.get(name) or {}
    tps = sorted(told.get("turning_points", []), key=tp_year); sources = told.get("sources", [])
    own = {ev["id"]: ev for k in ("home", "abroad") for ev in c[k]}
    harms = sorted(own.values(), key=records.year, reverse=True)
    if not harms:  # nothing by this country itself: ask who answered for what was done there
        harms = sorted({ev["id"]: ev for k in ("outside", "groups") for ev in c[k]}.values(), key=records.year, reverse=True)
    pick = h.cfg["photo"].get(name); m = h.photo(h.by_id[pick[0]]) if pick else None
    if m:
        art = f'<img class="ch-photo" src="{e_(full(m["src"]))}" alt="{e_(m["alt"])}" style="object-position:{pick[1]}% {pick[2]}%" fetchpriority="high"><p class="act-caption">{e_(m.get("caption") or m["alt"])} {credit(m)}</p>'
    else:
        art = f'<div class="ch-locator" aria-hidden="true">{world(h, name)}</div>'
    earlier = sorted({re.sub(r" \(.*\)$", "", p) for p in c["earlier"]})
    counts = f'<p class="now-note">{es("Counted here with today’s country:", "Contados aquí con el país actual:")} {e_(", ".join(earlier[:-1]) + " and " + earlier[-1] if len(earlier) > 1 else earlier[0])}.</p>' if earlier else ""
    path = f"history/{slug(name)}.html"
    missing = "" if tps else f'<p class="ch-gap">We have not written the turning points of this country’s wider history yet. What follows is its records, in order.</p>'
    body = f"""<section class="ch-hero{'' if m else ' has-map'}" aria-labelledby="ch-title">{art}<div class="now-intro"><nav class="ch-crumbs" aria-label="Breadcrumb"><a href="index.html">{es("Country Histories", "Historias por país")}</a></nav><h1 id="ch-title">{e_(name)}</h1><p class="now-lede">{e_(h.summary(name))}</p>
{tally(c, LANES)}{counts}</div></section>
<section class="ch-record" id="record" aria-labelledby="record-h"><header><h2 id="record-h">{es("The record through time", "El registro a lo largo del tiempo")}</h2><p>{es("Each dot is one record, placed in the period when it began. A record can sit in two rows.", "Cada punto es un registro, en el período en que empezó. Un registro puede estar en dos filas.")}</p></header>{chart(h, c, LANES, tps)}
<div class="ch-do"><a class="btn primary" href="../atlas.html#country={e_(name.replace(" ", "%20"))}&amp;from=all">{es("See it on the globe", "Ver en el globo")}</a><a class="btn" href="index.html?a={e_(name.replace(" ", "%20"))}#compare">{es("Compare with another country", "Comparar con otro país")}</a>{cite(name + ": country history", path)}</div></section>
{answered(h, harms, name, state=not own)}
{crossing_section(h, name, c)}
<section class="ch-story" id="story" aria-labelledby="story-h"><h2 id="story-h">{es("The history, in order", "La historia, en orden")}</h2>{missing}{story(h, c, tps, sources, name)}</section>
{source_list(sources)}
{pager(h.names, name)}"""
    return document(tools, f"{name}: country history", h.summary(name), body, path)

def state_page(h, name, lanes, counts, tools):
    told = h.states[name]; tps = sorted(told.get("turning_points", []), key=tp_year); sources = told.get("sources", [])
    harms = sorted({ev["id"]: ev for k in ("home", "outside", "groups") for ev in lanes[k]}.values(), key=records.year, reverse=True)
    path = f"history/us-{slug(name)}.html"
    body = f"""<section class="ch-hero has-map is-state" aria-labelledby="ch-title"><nav class="ch-locator" aria-label="Other states">{tiles(h, counts, name)}</nav><div class="now-intro"><nav class="ch-crumbs" aria-label="Breadcrumb"><a href="index.html">{es("Country Histories", "Historias por país")}</a> <span aria-hidden="true">/</span> <a href="united-states.html">United States</a></nav><h1 id="ch-title">{e_(name)}</h1><p class="now-lede">{e_(told.get("summary", ""))}</p>{tally(lanes, STATE_LANES)}</div></section>
<section class="ch-record" id="record" aria-labelledby="record-h"><header><h2 id="record-h">{es("The record through time", "El registro a lo largo del tiempo")}</h2><p>{es("Each dot is one record, placed in the period when it began.", "Cada punto es un registro, en el período en que empezó.")}</p></header>{chart(h, lanes, STATE_LANES, tps)}
<div class="ch-do"><a class="btn primary" href="../atlas.html#state={e_(name.replace(" ", "%20"))}&amp;from=all">{es("See it on the globe", "Ver en el globo")}</a>{cite(name + ": state history", path)}</div></section>
{answered(h, harms, name, state=True)}
<section class="ch-story" id="story" aria-labelledby="story-h"><h2 id="story-h">{es("The history, in order", "La historia, en orden")}</h2>{story(h, lanes, tps, sources)}</section>
{source_list(sources)}
{pager(sorted(h.states), name, "us-")}"""
    return document(tools, f"{name}: state history", told.get("summary", ""), body, path)

_WORLD = None
def shapes():
    """{country: svg path} and {country: middle of its largest part}, from the Natural Earth file the globe already uses."""
    global _WORLD
    if _WORLD: return _WORLD
    topo = json.loads((ROOT / "assets" / "vendor" / "countries-110m.json").read_text(encoding="utf-8"))
    (sx, sy), (tx, ty) = topo["transform"]["scale"], topo["transform"]["translate"]
    arcs = []
    for arc in topo["arcs"]:
        x = y = 0; points = []
        for dx, dy in arc:
            x += dx; y += dy; points.append(at(x * sx + tx, y * sy + ty))
        arcs.append(points)
    paths, middles = {}, {}
    for g in topo["objects"]["countries"]["geometries"]:
        name = MAP_NAMES.get(g["properties"]["name"], g["properties"]["name"])
        if name == "Antarctica": continue
        path, best = "", 0
        for polygon in ([g["arcs"]] if g["type"] == "Polygon" else g["arcs"]):
            for ring in polygon:
                points = []
                for i in ring:
                    part = arcs[i] if i >= 0 else arcs[~i][::-1]
                    points += part[1:] if points else part
                if max(x for x, _ in points) - min(x for x, _ in points) > 250: continue  # Fiji crosses the 180th meridian
                path += "M" + "L".join(f"{x:.1f} {y:.1f}" for x, y in points) + "Z"
                a = [(p[0] * q[1] - q[0] * p[1], p[0] + q[0], p[1] + q[1]) for p, q in zip(points, points[1:] + points[:1])]
                area = sum(t[0] for t in a) / 2
                if abs(area) > best: best = abs(area); middles[name] = (sum(t[0] * t[1] for t in a) / (6 * area), sum(t[0] * t[2] for t in a) / (6 * area))
        paths[name] = path
    _WORLD = paths, middles
    return _WORLD

def at(lng, lat): return (lng - WEST) * SQUEEZE, NORTH - lat

def middle(h, n):
    if n in MIDDLE: return at(*MIDDLE[n])
    if n in shapes()[1]: return shapes()[1][n]
    raise SystemExit(f"scripts/build_history.py: add {n} to MIDDLE, because the map has no shape for it")

def world(h, here=None):
    paths, _ = shapes()
    land = "".join(p for n, p in paths.items() if n not in h.names)
    own = "".join(f'<a href="{slug(n)}.html" data-country="{e_(n)}" tabindex="-1"{" class=is-on" if n == here else ""}><path d="{paths[n]}"><title>{e_(n)}</title></path></a>' for n in h.names if n in paths) if not here else "".join(f'<path class="ch-lit{" is-on" if n == here else ""}" d="{paths[n]}"/>' for n in h.names if n in paths)
    x, y = middle(h, here) if here else (0, 0)
    w, t = (EAST - WEST) * SQUEEZE, NORTH - SOUTH
    if here: w, t, x, y = 120, 80, min(max(x - 78, 0), w - 120), min(max(y - 40, 0), t - 80)
    return f'<svg viewBox="{x:.1f} {y:.1f} {w:.1f} {t}" {"preserveAspectRatio=xMidYMid" if here else "role=group aria-label=Map"}><path class="ch-land" d="{land}"/>{own}<g class="ch-lines"></g></svg>'

def front_page(h, state_lanes, counts, tools):
    cfg, names = h.cfg, h.names
    region = {r: [n for n in names if h.region[n] == r] for r in REGIONS}
    # How countries have faced their past
    faced = []
    for n in cfg["faced"]:
        ev = h.by_id[n["id"]]; m = h.photo(ev); s = next(s for s in ev["sources"] if s["id"] == n["source_id"])
        if n["quote"] not in plain(json.dumps(ev, ensure_ascii=False)): raise SystemExit(f"data/history-front.json: \"{n['quote']}\" is not in the record {n['id']}")
        faced.append(f'<li><a class="act-frame" href="{slug(n["country"])}.html" tabindex="-1" aria-hidden="true"><img src="{e_(small(m["src"]))}" alt="{e_(m["alt"])}" loading="lazy" style="object-position:{n["crop"][0]}% {n["crop"][1]}%"></a><p class="ch-who"><a href="{slug(n["country"])}.html">{e_(n["country"])}</a></p><h3>{e_(n["answer"])}</h3><p>{e_(n["text"])}</p>'
                     f'<p class="now-from">{es("Record:", "Registro:")} {link(ev)} {review(ev)}<br>{es("Source:", "Fuente:")} <a class="now-source" href="{e_(s["url"])}" target="_blank" rel="noopener">{e_(s["publisher"])}</a></p><p class="now-credit">{es("Image:", "Imagen:")} {credit(m)}</p></li>')
    # Every country
    rows = []
    for n in names:
        c = h.sorted.get(n); told = h.told.get(n) or {}; tps = told.get("turning_points", [])
        every = list(dict.fromkeys(ev["id"] for k in LANES for ev in c[k]))
        first = min([records.year(ev) for k in LANES for ev in c[k]] + [tp_year(t) for t in tps])
        bar = "".join(f'<i class="is-{k}" style="flex:{len(c[k])}"></i>' for k in LANES if c[k])
        words = " ".join([n, h.summary(n)] + sorted(c["earlier"]) + [t["title"] for t in tps] + [h.by_id[i]["title"] for i in every]).lower()
        rows.append(f'<li class="ch-row" data-region="{e_(h.region[n])}" data-name="{e_(n)}" data-size="{len(every)}" data-first="{first}" data-told="{"yes" if tps else ""}" data-words="{e_(words)}"><h3><a href="{slug(n)}.html">{e_(n)}</a></h3><p>{e_(h.summary(n))}</p><div class="ch-bar" role="img" aria-label="{e_(", ".join(f"{LANES[k][0]}: {len(c[k])}" for k in LANES if c[k]))}">{bar}</div><p class="ch-size">{many(len(every), "record")}{f", {len(tps)} turning points" if tps else ""}</p></li>')
    tabs = f'<button type="button" data-region="" aria-pressed="true">{es("All", "Todos")} <b>{len(names)}</b></button>' + "".join(f'<button type="button" data-region="{r}" aria-pressed="false">{es(r, REGIONS[r][0])} <b>{len(region[r])}</b></button>' for r in REGIONS)
    others = ", ".join(f'<a href="../index.html?country={e_(n.replace(" ", "%20"))}">{e_(n)}</a>' if any(n in records.places(ev) for ev in h.events + h.acts) else e_(n) for n in h.others)
    # What the map and the comparison read
    titles, data = {}, {}
    for n in list(names) + h.others:
        c = h.sorted[n]; x, y = middle(h, n)
        entry = {"at": [round(x, 1), round(y, 1)]}
        if n in names:
            cross = records.crossings(n, c); own = dict.fromkeys(ev["id"] for k in ("home", "abroad") for ev in c[k])
            for v in cross.values():
                for ev in v["by"] + v["from"]: titles[ev["id"]] = ev["title"]
            how = {}
            for i in own:
                for k in sorted({t["how"] for t in h.tags.get(i, [])} | ({"answer"} if h.answers.get(i) else set())): how[k] = how.get(k, 0) + 1
            entry.update(url=f"{slug(n)}.html", about=h.summary(n), n=[len(c[k]) for k in LANES], own=len(own), marked=sum(bool(h.tags.get(i) or h.answers.get(i)) for i in own), how=how, cross={o: [[ev["id"] for ev in v["by"]], [ev["id"] for ev in v["from"]]] for o, v in cross.items()})
        data[n] = entry
    blob = json.dumps({"lanes": [[k, *l[:2]] for k, l in LANES.items()], "how": {k: v for k, v in OUTCOMES.items()}, "titles": titles, "countries": data, "map": cfg["map"], "compare": cfg["compare"]}, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    # The country chosen at first, as choose() in assets/js/history.js writes it, so the page does not grow once the script runs.
    c = data[cfg["map"]]; cross = list(c["cross"]); the = lambda n: ("the " if re.match("United|Netherlands|Philippines|Democratic|Dominican|Marshall", n) else "") + n
    chosen = (f'<h2>{e_(cfg["map"])}</h2><p>{e_(c["about"])}</p><ul class="now-tally ch-tally">' + "".join(f'<li class="is-{k}"><span><b>{n}</b> {e_(LANES[k][0])}</span></li>' for k, n in zip(LANES, c["n"]) if n) + "</ul>"
        + (f'<p class="ch-meets">Its history crosses {e_(", ".join(map(the, cross[:6])))}{f" and {len(cross) - 6} more" if len(cross) > 6 else ""}.</p>' if cross else "")
        + f'<a class="btn primary" href="{e_(c["url"])}">Open this history</a>')
    options = "".join(f"<option>{e_(n)}</option>" for n in names)
    us = sum("United States" in records.places(ev) or "United States" in records.parties(ev)[0] for ev in h.events if records.counted(ev)); total = sum(map(records.counted, h.events))
    body = f"""<section class="ch-top" aria-labelledby="ch-title"><div class="ch-map" id="ch-map">{world(h)}</div>
<div class="now-intro"><h1 id="ch-title" data-es="Historias por país">Country Histories</h1><p class="now-lede" data-es="Lo que hizo cada país, lo que le hicieron y si alguien respondió por ello.">What each country did, what was done to it, and whether anyone answered for it.</p>
<form class="ch-find" id="ch-find" role="search"><label for="ch-go" data-es="Vaya a un país o estado">Go to a country or state</label><div><input id="ch-go" list="ch-names" autocomplete="off" placeholder="Rwanda, Alabama…"><button class="btn primary" data-es="Abrir">Open</button></div><datalist id="ch-names">{options}{"".join(f"<option>{e_(s)}</option>" for s in sorted(h.states) if s != "Georgia")}<option>Georgia (U.S. state)</option></datalist></form></div>
<div class="ch-read" id="ch-read" aria-live="polite">{chosen}</div></section>
<section class="ch-faced" aria-labelledby="faced-h"><header><h2 id="faced-h" data-es="Cómo han enfrentado su pasado los países">How countries have faced their past</h2><p data-es="Seis respuestas distintas, y lo que cada una dejó sin resolver.">Six different answers.</p></header><ul>{"".join(faced)}</ul></section>
<section class="ch-compare" id="compare" aria-labelledby="compare-h" hidden><header><h2 id="compare-h" data-es="Compare dos países">Put two countries side by side</h2><p data-es="Más registros significa más investigación aquí, no un país peor.">More records means more research here, not a worse country.</p></header>
<div class="ch-picks"><label><span class="sr">First country</span><select id="ch-a">{options}</select></label><label><span class="sr">Second country</span><select id="ch-b">{options}</select></label></div><div id="ch-pair" aria-live="polite"></div></section>
<section class="now-records ch-all" id="records" aria-labelledby="records-h"><h2 id="records-h" data-es="Todos los países">Every country</h2>
<form class="now-refine" role="search" aria-label="Refine the countries"><div class="now-tabs" role="group" aria-label="Region">{tabs}</div><span class="theia-input-wrap"><span class="theia-eye" aria-hidden="true"></span><input type="search" id="ch-q" autocomplete="off" aria-label="Search these countries" placeholder="Search a country, empire or event" data-es-placeholder="Busque un país, un imperio o un hecho"></span>
<div class="now-picks"><label><span data-es="Orden">Sort</span><select id="ch-sort"><option value="" data-es="Nombre A–Z">Name A–Z</option><option value="size" data-es="Más registros">Most records</option><option value="first" data-es="Historia más antigua">Oldest history</option></select></label><label><span data-es="Mostrar">Show</span><select id="ch-told"><option value="" data-es="Todos">Every country</option><option value="yes" data-es="Con momentos decisivos">With turning points written</option></select></label></div></form>
<div class="now-found"><p id="ch-count" role="status">{many(len(names), "country", "countries")}</p><ul class="ch-key">{"".join(f'<li class="is-{k}">{es(l[0], l[1])}</li>' for k, l in LANES.items())}</ul></div>
<ul class="ch-rows">{"".join(rows)}</ul><button type="button" class="btn now-all" id="ch-more" hidden></button><p class="now-none" id="ch-none" hidden data-es="Ningún país coincide.">No country matches that.</p>
<p class="ch-others">{es("Named in one or two records so far:", "Nombrados en uno o dos registros por ahora:")} {others}.</p></section>
<section class="ch-states" id="states" aria-labelledby="states-h"><header><h2 id="states-h" data-es="Los 50 estados de EE. UU.">The 50 U.S. states</h2><p data-es="Cada estado tiene su propia historia. El número indica cuántos registros ocurrieron allí.">Each state has its own history. The number is how many records are placed there.</p></header>{tiles(h, counts)}</section>
<section class="now-how" aria-labelledby="how-h"><h2 id="how-h" data-es="Cómo se cuentan los registros">How records are counted</h2>
<div><dl class="ch-defs">{"".join(f'<div class="is-{k}"><dt>{es(l[0], l[1])}</dt><dd>{l[2]}</dd></div>' for k, l in LANES.items())}</dl></div>
<div><p>Earlier states are counted with the country that exists today, so the Ottoman Empire is under Turkey and the Soviet Union under Russia. Each page names the ones it counts. This is for finding records. It does not blame people alive today.</p><p>{us} of the {total} records counted involve the United States, because the archive began there. Claims and unproven theories are left out.</p><p>{len(h.told)} countries and all 50 states have their turning points written. The other {len(names) - len(set(h.told) & set(names))} countries show their records in order until theirs are ready.</p>
<p><a href="../report.html">Report a mistake</a> <a href="../methodology.html">How we check records</a></p>
<label class="now-language">Language / Idioma <select id="now-language"><option value="en">English</option><option value="es">Español</option></select></label></div></section>
<script type="application/json" id="ch-data">{blob}</script>"""
    return document(tools, "Country Histories", "What each country did, what was done to it, and whether anyone answered for it.", body, "history/index.html", kind="front")

def write(tools):
    """tools: header (html), seo(title, desc, path), version. Returns the page paths written, for the sitemap."""
    h, out = Histories(), ROOT / "history"
    out.mkdir(exist_ok=True)
    pages = {}
    for n in h.names: pages[f"{slug(n)}.html"] = country_page(h, n, tools)
    lanes = {st: {k: [] for k in LANES} for st in h.states}
    for k in ("home", "outside", "groups", "stood"):
        for ev in h.sorted["United States"][k]:
            st = state_of(ev, h.states)
            if st: lanes[st][k].append(ev)
    counts = {st: len({ev["id"] for k in l for ev in l[k]}) for st, l in lanes.items()}
    for st in h.states: pages[f"us-{slug(st)}.html"] = state_page(h, st, lanes[st], counts, tools)
    pages["index.html"] = front_page(h, lanes, counts, tools)
    for name, text in pages.items(): (out / name).write_text(text, encoding="utf-8")
    return [f"history/{n}" for n in sorted(pages)]
