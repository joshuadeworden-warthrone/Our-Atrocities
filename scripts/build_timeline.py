"""Write gaza-timeline.html from data/gaza-timeline.json: one timeline, map and yearly chart shared by the occupation, West Bank,
October 7 and Gaza records. The timeline cites the records' own sources, so each date shown is the day that source was last read.
Run alone, or through build_pages.py."""
import hashlib
import html
import json
import re
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data" / "gaza-timeline.json"
CHAPTERS = {"before": "Before 1967", "occupation": "The occupation", "october7": "October 7", "gaza": "The Gaza war", "westbank": "The West Bank now"}
e_ = lambda s: html.escape(str(s), quote=True)


def day(iso):
    d = date.fromisoformat(iso)
    return f"{d:%B} {d.day}, {d.year}"


def checked_line(dates):
    """'Last checked' for a set of sources. When they were read on different days, the oldest comes first."""
    dates = sorted(set(d for d in dates if d))
    if not dates:
        return ""
    return "Last checked " + (day(dates[0]) if len(dates) == 1 else f"{day(dates[0])} to {day(dates[-1])}")


def check(data, recs):
    for r in data["records"]:
        if r["id"] not in recs:
            raise SystemExit(f"gaza-timeline.json names a record that does not exist: {r['id']}")
    for k, s in data["sources"].items():
        if not re.match(r"https://", s["url"]):
            raise SystemExit(f"gaza-timeline.json: {k} has no web address")
        date.fromisoformat(s["checked"])
    for t in data["timeline"]:
        refs = re.findall(r"\[([a-z0-9-]+):(s\d+)\]", t["text"])
        if not refs:
            raise SystemExit(f"gaza-timeline.json: {t['head']} cites no source")
        for rid, sid in refs:
            if not any(s["id"] == sid for s in recs[rid]["sources"]):
                raise SystemExit(f"gaza-timeline.json: {t['head']} cites {sid}, which {rid} does not have")
        if t["chapter"] not in CHAPTERS:
            raise SystemExit(f"gaza-timeline.json: {t['head']} has an unknown chapter")


def cited(text, recs):
    """The text with its [record:sN] markers turned into source links, and the dates those sources were read."""
    dates = []

    def cite(m):
        s = next(s for s in recs[m[1]]["sources"] if s["id"] == m[2])
        dates.append(s.get("checked"))
        n = [x["id"] for x in recs[m[1]]["sources"]].index(m[2]) + 1
        label = f"{s['title']}, {s.get('publisher', '')}. Source {n} in {recs[m[1]]['title']}"
        return f'<a class="gt-ref" href="{e_(s["url"])}" rel="noopener" target="_blank" title="{e_(label)}" aria-label="{e_(label)}">source</a>'
    text = re.sub(r"\[([a-z0-9-]+):(s\d+)\]", cite, e_(text).replace("&#x27;", "’"))
    return text, dates


def item(t, recs, short):
    text, dates = cited(t["text"], recs)
    links = "".join(f'<a href="events/{r}.html">{e_(short[r])}</a>' for r in t["records"])
    on_map = f'<button type="button" data-year="{t["year"]}">Show {t["year"]} on the map</button>' if t["year"] >= 1967 else ""
    return (f'<li data-year="{t["year"]}" data-records="{" ".join(t["records"])}"><h4>{e_(t["head"])}</h4><div><p>{text}</p>'
            f'<p class="gt-meta"><span class="gt-checked">{checked_line(dates)}</span><span>In full: {links}</span>{on_map}</p></div></li>')


def body(data, recs):
    def note(text):
        text, dates = cited(text, recs)
        return f'{text} <span class="gt-checked">{checked_line(dates)}.</span>'
    short = {r["id"]: r["short"] for r in data["records"]}
    out = []
    for key, name in CHAPTERS.items():
        items = [t for t in data["timeline"] if t["chapter"] == key]
        if items and key not in ("gaza", "westbank"):
            out.append(f'<section class="gt-chapter" data-chapter="{key}"><h3>{name}</h3><ol>{"".join(item(t, recs, short) for t in items)}</ol></section>')
    # After October 7 the war in Gaza and the violence in the West Bank run side by side, so they share one list, in date order.
    after = [t for t in data["timeline"] if t["chapter"] in ("gaza", "westbank")]
    out.append(f'<section class="gt-chapter" data-chapter="after"><h3>The war in Gaza, and the West Bank</h3><ol>{"".join(item(t, recs, short) for t in after)}</ol></section>')
    timeline = "".join(out)
    src = "".join(f'<li><a href="{e_(s["url"])}" rel="noopener" target="_blank">{e_(s["title"])}</a><span>{e_(s["publisher"])}</span><p>{e_(s["used"])}.</p><small>{checked_line([s["checked"]])}</small></li>' for s in data["sources"].values())
    ochap = day(data["sources"]["ocha"]["checked"])
    rows = []
    disp, py = data["displaced_by_settlers"], str(data["partial_year"]["year"])
    for y in sorted(set(data["attacks"]) | set(data["killed_palestinians"])):
        v = lambda d: f'{d[y]:,}' if y in d else "No count"
        rows.append(f'<tr><th scope="row">{y}{" (to " + e_(data["partial_year"]["through"]) + ")" if y == py else ""}</th><td>{v(data["attacks"])}</td><td>{v(data["killed_palestinians"])}</td><td>{v(data["killed_israelis"])}</td><td>{v(disp)}</td></tr>')
    comm = "".join(f'<tr data-c="{i}"><th scope="row">{e_(c["name"])}</th><td>{day(c["date"])}</td><td>{"Everyone" if c["k"] != "P" else "Some families"}</td><td>{c["people"] if c["people"] is not None else "Not listed"}</td><td>{c["minors"] if c["minors"] is not None else "Not listed"}</td><td><button type="button" data-show="{i}">Show on map</button></td></tr>'
                   for i, c in sorted(enumerate(data["communities"]), key=lambda x: x[1]["date"]))
    missing_o = [o[0] for o in data["outposts"] if o[3] is None]
    whole = [c for c in data["communities"] if c["k"] == "E"]
    part = [c for c in data["communities"] if c["k"] == "P"]
    recs_nav = "".join(f'<li><a href="events/{r["id"]}.html"><small>{e_(recs[r["id"]]["date"]["display"])}</small><b>{e_(r["short"])}</b><span>Read the full record</span></a></li>' for r in data["records"])
    names = lambda a: ", ".join(e_(n) for n in a)
    return f"""<section class="hero gt-hero"><span class="eyebrow">Four records, one timeline</span><h1>From the occupation to October 7 to Gaza</h1><p>Pick a year. The map, the chart and the events move together. Every number shows where it came from and the day we last read that source.</p></section>
<nav aria-label="The four records"><ol class="gt-records">{recs_nav}</ol></nav>
<section class="gt-tool" aria-labelledby="gt-map-h"><h2 id="gt-map-h">The West Bank, year by year</h2>
<div class="gt-slider"><button type="button" id="gt-play" aria-pressed="false">Play</button><label for="gt-year">Year <output id="gt-year-out" for="gt-year">2026</output></label><input id="gt-year" type="range" min="{data["years"][0]}" max="{data["years"][1]}" value="{data["years"][1]}" step="1"></div>
<div class="gt-grid"><div class="gt-mapbox"><div class="gt-keys" role="group" aria-label="Show on the map"><button type="button" data-layer="s" aria-pressed="true"><i class="k-s"></i>Settlements</button><button type="button" data-layer="o" aria-pressed="true"><i class="k-o"></i>Outposts</button><button type="button" data-layer="c" aria-pressed="true"><i class="k-c"></i>Displaced Palestinian communities</button></div>
<svg id="gt-map" role="img" aria-label="Map of the West Bank. The displaced communities are also listed in a table below."></svg><p class="gt-small">White marks are new in the chosen year. A dashed ring means only some families were forced out. Select a mark to read about it.</p><p class="gt-small">Outline: Natural Earth, simplified, so dots near the edge can fall slightly outside it. Places are rounded to about 100 meters.</p><p class="gt-small">{note("Outposts are small settlements built without Israeli government permits. The government often approves them later [west-bank-settler-violence:s12].")}</p></div>
<div class="gt-side"><div id="gt-card" class="gt-card" hidden tabindex="-1"></div><dl id="gt-stats" class="gt-stats"></dl><div id="gt-year-events" class="gt-year-events" aria-live="polite"></div></div></div>
<noscript><p>The moving map needs JavaScript. The tables below hold the yearly counts and every displaced community.</p></noscript></section>
<section class="gt-tool" aria-labelledby="gt-chart-h"><h2 id="gt-chart-h">Attacks by Israeli settlers on Palestinians, by year</h2>
<p class="gt-lead">Attacks that hurt or killed someone or damaged property, as counted by the UN since 2006. The dashed bar for {data["partial_year"]["year"]} stops at {e_(data["partial_year"]["through"])}. Select a bar to move the map to that year.</p>
<div id="gt-attacks" class="gt-chart"></div>
<h2 class="gt-second">People killed in the West Bank, by year</h2>
<p class="gt-lead">{note("The UN counts Palestinians killed by Israeli forces and by settlers together here. In 2025, settlers killed nine of the Palestinians who died [west-bank-settler-violence:s5].")}</p>
<div id="gt-killed" class="gt-chart"></div>
<p class="gt-small">Source: UN OCHA, figures to {e_(data["partial_year"]["through"])}, 2026. Last checked {ochap}. The UN revises past years, so older reports can show slightly different numbers. October 7 and the war in Gaza are not in these charts, which cover the West Bank only.</p>
<details class="gt-table"><summary>See the numbers as a table</summary><div class="gt-scroll"><table><thead><tr><th scope="col">Year</th><th scope="col">Settler attacks</th><th scope="col">Palestinians killed by Israeli forces or settlers</th><th scope="col">Israelis killed by Palestinians</th><th scope="col">Palestinians displaced by settler violence and access limits</th></tr></thead><tbody>{"".join(rows)}</tbody></table></div></details></section>
<section class="gt-tool" aria-labelledby="gt-line-h"><h2 id="gt-line-h">The timeline</h2>
<div class="gt-filter" role="group" aria-label="Show events from"><button type="button" data-record="" aria-pressed="true">All events</button>{"".join(f'<button type="button" data-record="{r["id"]}" aria-pressed="false">{e_(r["short"])}</button>' for r in data["records"] if any(r["id"] in t["records"] for t in data["timeline"]))}</div>
<div id="gt-line">{timeline}</div></section>
<section class="gt-tool" aria-labelledby="gt-com-h"><h2 id="gt-com-h">Every displaced community on the map</h2>
<p class="gt-lead">B’Tselem, an Israeli human rights group, lists {len(whole)} communities emptied since October 7, 2023, home to {sum(c["people"] for c in whole):,} people, and {len(part)} more where some families were forced out ({sum(c["people"] for c in part)} people). It says settler violence and the military drove them out. Its map also marks 9 communities emptied before that date.</p>
<details class="gt-table"><summary>Open the full list</summary><div class="gt-scroll"><table><thead><tr><th scope="col">Community</th><th scope="col">Date</th><th scope="col">Who left</th><th scope="col">People</th><th scope="col">Of them children</th><th scope="col">Map</th></tr></thead><tbody>{comm}</tbody></table></div></details></section>
<section class="gt-tool" aria-labelledby="gt-gap-h"><h2 id="gt-gap-h">What this page cannot show</h2>
<ul class="gt-gaps"><li><b>Two different counts of displaced communities.</b> {note("The UN counts 137 communities where people were displaced since January 2023, 51 of them now empty [west-bank-settler-violence:s1].")} B’Tselem starts at October 7, 2023 and lists places the UN may count differently. The map uses B’Tselem because it publishes names, dates and locations.</li>
<li><b>Palestinian attacks on settlers.</b> The UN tracks these, but its public chart would not open when we checked, so there is no yearly count here. The number of Israelis killed is shown instead.</li>
<li><b>East Jerusalem.</b> Neither list includes settlements there, so the map leaves them out.</li>
<li><b>Settlements that were removed.</b> The map shows what is on the two lists now. Settlements and outposts taken down in earlier years are missing, so past years may show too few.</li>
<li><b>Outposts with a doubtful location ({len(missing_o)}).</b> The list gives places that do not agree with each other or with the settlement named beside them. They are counted but not drawn: {names(missing_o)}.</li>
<li><b>Settlements counted another way.</b> The map uses Israel’s own list, which has {len(data["settlements"])} settlements and ends in 2023, so any approved since then are missing. Peace Now counts 146, and includes places the official list does not, such as Shvut Rachel and Nofei Prat. Israeli homes inside the city of Hebron are not on the official list either.</li>
<li><b>Founding years that differ.</b> The official year can be much later than Peace Now’s: 2013 instead of 1991 for Rehelim, 2013 instead of 1999 for Sansana, and 2023 instead of 2000 for Tel Tsiyon. Sha’ar Shomron appears in 2022, when two older settlements were joined.</li>
<li><b>Years between settler counts.</b> The population is shown for the years printed in the bureau’s tables. In other years the page shows the last count before it, with its year.</li>
<li><b>Gaza.</b> There is no map of Gaza here yet.</li></ul></section>
<section class="gt-tool" aria-labelledby="gt-src-h"><h2 id="gt-src-h">Where the map and chart numbers come from</h2><ul class="gt-sources">{src}</ul><p class="gt-small">These are the sources’ own findings. Peace Now and B’Tselem are Israeli groups that oppose the settlements. We credit each source and do not speak for any of them.</p></section>"""


def build(header="", seo="", version=""):
    from build_corrections import records
    recs, data = records(), json.loads(DATA.read_text(encoding="utf-8"))
    check(data, recs)
    v = f"?v={version}"
    # The script is only used here, so it carries its own version and a change to it does not touch every other page.
    js = "?v=" + hashlib.sha256((ROOT / "assets/js/gaza-timeline.js").read_bytes()).hexdigest()[:10]
    keep = {k: data[k] for k in ("years", "attacks", "attacks_2023", "killed_palestinians", "killed_israelis", "partial_year", "displaced_by_settlers", "settler_population", "settlements", "outposts", "communities", "outline", "cities")}
    keep["checked"] = {k: day(s["checked"]) for k, s in data["sources"].items()}
    keep["urls"] = {k: s["url"] for k, s in data["sources"].items()}
    blob = json.dumps(keep, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    (ROOT / "gaza-timeline.html").write_text(f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>From the occupation to October 7 to Gaza | Our Atrocities</title><meta name="description" content="One timeline, a year-by-year map of the West Bank and a chart of settler attacks since 2006, with the source and last-checked date for every number.">
{seo}
<link rel="icon" href="assets/img/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="assets/img/favicon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="assets/img/apple-touch-icon.png"><link rel="stylesheet" href="assets/css/research.css{v}"><link rel="stylesheet" href="assets/css/gaza-timeline.css{v}"></head>
<body><a class="skip" href="#main">Skip to content</a>{header}
<main class="container" id="main">
{body(data, recs)}
</main><footer class="footer"><span>Our Atrocities · Independent, evidence-led public archive</span><nav aria-label="Footer"><a href="methodology.html">Methodology</a><a href="transparency.html">Transparency</a><a href="research.html">Research sources</a><a href="report.html">Report a mistake</a><a href="corrections.html">Corrections</a></nav></footer>
<script type="application/json" id="gt-data">{blob}</script><script defer src="assets/js/gaza-timeline.js{js}"></script><script defer src="assets/js/theia.js{v}"></script><script defer src="assets/js/research-tools.js{v}"></script><script defer src="assets/js/shared-navigation.js{v}"></script></body></html>
""", encoding="utf-8")
    return len(data["timeline"])


if __name__ == "__main__":
    import build_pages
    print(f"Wrote gaza-timeline.html: {build_pages.write_timeline(build_pages.site_url())} events")
