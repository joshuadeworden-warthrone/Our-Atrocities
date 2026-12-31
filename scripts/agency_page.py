"""The parts that the pages on U.S. agencies share: cia.html (scripts/build_cia.py) and dhs.html (scripts/build_dhs.py).

Page(name) reads data/<name>.json. A row that names a record takes its title, evidence rating and link from that record, and a source
that names a record is read from it. The build stops when a statement cites a source that is not there, when a source is not cited, or
when a record's source was never opened.
"""
import datetime, re
from build_now import MONTHS, e_, es, read

RATED = ("established", "well-documented", "contested", "unproven", "disproven")

class Page:
    def __init__(self, name):
        self.name, self.d, self.order, self.sources = name, read(name), [], {}
        self.records = {ev["id"]: ev for file in ("events.json", "good.json") for ev in read(file)}
        self.ratings = {r["key"]: r for r in read("evidence-ratings.json")["ratings"]}
        self.leaders = {l["id"] for l in read("leaders.json")["leaders"]}
        if set(self.ratings) != set(RATED): self.stop("the ratings have changed")
        for s in self.d["sources"]:
            if s["id"] in self.sources: self.stop(f"source {s['id']} stands there twice")
            if "record" in s:
                of = next((x for x in self.record(s["record"])["sources"] if x["id"] == s["source"]), None) or self.stop(f"{s['record']} has no source {s['source']}")
                if not of["link_status"].startswith("opened"): self.stop(f"nobody has opened {s['record']} {s['source']}")
                s = {**of, "id": s["id"]}
            if s["tier"] not in (1, 2) or not s["url"].startswith("https://"): self.stop(f"source {s['id']} needs tier 1 or 2 and an https address")
            self.sources[s["id"]] = s

    def stop(self, why): raise SystemExit(f"data/{self.name}: {why}")

    def record(self, rid): return self.records.get(rid) or self.stop(f"no record {rid}")

    def cite(self, text):
        """The text, with each [source id] as a numbered link to the list at the end. Numbers follow the order of first use."""
        def number(sid):
            if sid not in self.sources: self.stop(f"no source {sid}")
            if sid not in self.order: self.order.append(sid)
            n = self.order.index(sid) + 1
            return f'<a class="cia-n" href="#s{n}" aria-label="Source {n}">{n}</a>'
        # The numbers stand after the full stop or comma, joined to the last word so that they never start a line.
        return re.sub(r"(\S+)((?:\s*\[[a-z0-9]+\])+)([.,;]?)", lambda m: f'<span class="cia-j">{m[1]}{m[3]}{"".join(map(number, re.findall(r"[a-z0-9]+", m[2])))}</span>', e_(text))

    def rating(self, key):
        if key not in self.ratings: self.stop(f"no rating {key}")
        r = self.ratings[key]
        return f'<span class="cia-rate is-{key}" title="{e_(r["means_en"])}">{es(r["en"], r["es"])}</span>'

    def to(self, rid):
        ev = self.record(rid)
        return f'<a href="events/{e_(rid)}.html">{e_(ev["title"])}</a>' + ("" if ev["status"] == "published" else f' <span class="now-review">{es("(under review)", "(en revisión)")}</span>')

    def row(self, r):
        ev = self.record(r["record"]) if "record" in r else None
        name = self.to(r["record"]) if ev else e_(r["name"])
        after = f'<p class="cia-after"><b>{es("What followed", "Qué pasó después")}</b> {self.cite(r["after"])}</p>' if r.get("after") else ""
        see = "".join(f'<p class="cia-see">{es("See also", "Véase también")} {self.to(x)}</p>' for x in r.get("see", ()))
        return (f'<li><p class="cia-year">{e_(r["year"])}</p><div><h4>{name}</h4>{self.rating(ev["evidence_strength"] if ev else r["rating"])}</div>'
                f'<div><p>{self.cite(r["t"])}</p>{after}{see}</div></li>')

    def claim(self, c):
        if "from_claim" in c:
            rid, words = c["from_claim"]
            key = next((x["label"] for x in self.record(rid)["claims"] if x["claim"].startswith(words)), None) or self.stop(f"{rid} has no claim \"{words}\"")
        else: key = self.record(c["record"])["evidence_strength"] if c.get("from_record") else c["label"]
        see = f'<p class="cia-see link-row">{self.to(c["record"])}</p>' if c.get("record") else ""
        return f'<li><h3>{e_(c["claim"])}</h3>{self.rating(key)}<p>{self.cite(c["t"])}</p>{see}</li>'

    def person(self, p):
        """The name, linked when the site has a page on this leader."""
        if p.get("leader") and p["leader"] not in self.leaders: self.stop(f"no page on {p['leader']}")
        return f'<a href="people/{e_(p["leader"])}.html">{e_(p["name"])}</a>' if p.get("leader") else e_(p["name"])

    def facts(self): return "".join(f'<li><p>{es(f["k"], f["es"])}</p><b>{e_(f["big"])}</b><p>{self.cite(f["t"])}</p></li>' for f in self.d["facts"])

    def checks(self):
        return "".join(f'<li><h3>{es(c["name"], c["es"])}</h3><p class="cia-who">{self.cite(c["who"])}</p><div><h4>{es("What it can do", "Qué puede hacer")}</h4><p>{self.cite(c["can"])}</p></div>'
                       f'<div class="is-stop"><h4>{es("Where it stops", "Dónde termina")}</h4><p>{self.cite(c["stops"])}</p></div></li>' for c in self.d["checks"])

    def era(self, e): return f'<section class="cia-era"><h3>{es(e["name"], e["es"])}</h3>{f"<p>{self.cite(e["t"])}</p>" if e["t"] else ""}<ol>{"".join(map(self.row, e["rows"]))}</ol></section>'

    def lines(self, key): return "".join(f"<li>{self.cite(t)}</li>" for t in self.d[key])

    def credit(self): return "".join(f'<li><h3>{self.to(c["record"]) if "record" in c else e_(c["name"])}</h3><p>{self.cite(c["t"])}</p></li>' for c in self.d["credit"])

    def listed(self):
        """The numbered list of sources. Call this last: a source gets its number where the page first uses it."""
        if set(self.sources) - set(self.order): self.stop(f"not cited anywhere: {', '.join(sorted(set(self.sources) - set(self.order)))}")
        return "".join(f'<li id="s{n}"><a href="{e_(s["url"])}" target="_blank" rel="noopener">{e_(s["title"])}</a><span>{e_(s["publisher"])}. {"Primary record" if s["tier"] == 1 else "Independent reporting or research"}. Checked {e_(s["checked"])}.</span></li>'
                       for n, s in enumerate((self.sources[i] for i in self.order), 1))

    def asof(self):
        day = datetime.date.fromisoformat(self.d["as_of"])
        return es(f"As of {MONTHS[day.month - 1]} {day.day}, {day.year}", f"A fecha de {day.day}/{day.month}/{day.year}")
