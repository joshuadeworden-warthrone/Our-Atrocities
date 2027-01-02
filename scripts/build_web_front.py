"""The landing page of the Historical Web, written into web.html as plain HTML so that it shows at once.

What it shows is chosen under "front" in data/topic-webs.json; the facts on the cards are each web's "card".
Every name, thread and figure is checked against the webs, so nothing here can say more than its evidence.
scripts/build_pages.py runs write() after the webs are built. After changing a picture or a crop, make the small pictures
in assets/webs/front first (needs Pillow): python3 scripts/build_web_front.py, then python3 scripts/build_pages.py
"""
import html, json, pathlib, re
from urllib.parse import quote

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = "assets/webs/front"
MONTHS = "January February March April May June July August September October November December".split()
load = lambda name: json.loads((ROOT / "data" / name).read_text(encoding="utf-8"))
esc = lambda s: html.escape(str(s), quote=True)
slug = lambda s: re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


class Front:
    def __init__(self, topics=None):
        self.topics = topics or load("topics.json")
        self.source = load("topic-webs.json")
        self.front, self.chain = self.source["front"], self.topics["chain"]
        self.webs = {w["id"]: w for w in self.topics["webs"]}
        self.points = {f"{w['id']}/{p['id']}": p for w in self.topics["webs"] for s in w["strands"] for p in s["points"]}
        self.crops = {w["id"]: w["card"].get("crop") for w in self.source["webs"] if w.get("card")}
        self.photo_of = {w["id"]: w["card"]["photo"] for w in self.source["webs"] if w.get("card")}
        self.cards, self.media = load("card-photos.json"), load("media.json")["events"]
        self.portraits, self.faces = load("portraits.json"), load("web-portraits.json")
        self.problems, self.credits, self.jobs = [], {}, {}

    def need(self, ok, text):
        if not ok: self.problems.append(text)
        return ok

    # ---------- pictures ----------
    def picture(self, ref):
        """Our own copy of a credited picture: (file, credit entry)."""
        if isinstance(ref, dict):
            return ref["src"], ref
        if ref.startswith("portrait:"):
            name = ref[9:]
            m = self.portraits.get(name) or self.faces.get(name)
            path = f"assets/portraits/{name}.jpg"
        else:
            card, path = self.cards["photos"].get(ref), f"assets/cards/{ref}.webp"
            if not self.need(card and ref not in self.cards["skip"], f"{ref} has no photo cleared for cards"): return path, None
            m = next((x for x in self.media.get(ref, []) if x["src"] == card["src"]), None) or self.portraits.get(ref)
        self.need(m and m.get("credit") and m.get("link") and (ROOT / path).exists(), f"{ref} needs a picture with a credit and a link")
        return path, m

    def credit(self, m):
        if m:
            licence = f', <a href="{esc(m["license_url"])}" target="_blank" rel="noopener">{esc(m["license"])}</a>' if m.get("license_url") else f', {esc(m["license"].lower())}' if m.get("license") else ""
            self.credits[m["link"]] = f'<li>{esc(m.get("caption") or m["alt"]).rstrip(".")}. <a href="{esc(m["link"])}" target="_blank" rel="noopener">{esc(m["credit"])}</a>{licence}</li>'

    def small(self, ref, cut=None):
        """A square, 176 pixels wide."""
        path, m = self.picture(ref)
        name = f"{OUT}/{slug(ref if isinstance(ref, str) else pathlib.Path(path).stem)}.webp"
        self.credit(m)
        if cut or name not in self.jobs: self.jobs[name] = (path, "square", cut)
        return f'<img src="{name}" alt="" width="176" height="176" loading="lazy" decoding="async">'

    def large(self, web, ref, crop):
        """A card picture, 16 by 10, with its credit behind the i button."""
        path, m = self.picture(ref)
        name = f"{OUT}/card-{web}.webp"
        self.jobs[name] = (path, "card", crop)
        m = m or {"alt": "", "link": "", "credit": ""}
        return (f'<img src="{name}" alt="{esc(m["alt"])}" width="800" height="500" loading="lazy" decoding="async">',
                f'<details><summary aria-label="About this picture">i</summary><p>{esc(m.get("caption") or m["alt"])} <a href="{esc(m["link"])}" target="_blank" rel="noopener">{esc(m["credit"])}</a></p></details>')

    def draw(self):
        from PIL import Image, ImageOps
        folder = ROOT / OUT
        folder.mkdir(exist_ok=True)
        for old in folder.glob("*.webp"):
            if f"{OUT}/{old.name}" not in self.jobs: old.unlink()
        for name, (path, shape, cut) in self.jobs.items():
            im = Image.open(ROOT / path).convert("RGB")
            w, h = im.size
            if shape == "square":
                cx, cy, part = cut or (.5, .42, min(1, h / w))
                side = min(part * w, h)
                x, y = min(max(0, cx * w - side / 2), w - side), min(max(0, cy * h - side / 2), h - side)
                out = im.crop((round(x), round(y), round(x + side), round(y + side))).resize((176, 176), Image.LANCZOS)
            else:
                x0, y0, x1, y1 = cut or (0, 0, 1, 1)
                out = ImageOps.fit(im.crop((round(x0 * w), round(y0 * h), round(x1 * w), round(y1 * h))), (800, 500), Image.LANCZOS, centering=(.5, .36))
            out.save(ROOT / name, quality=74, method=6)

    # ---------- the parts of the page ----------
    def by(self, thread):
        return thread["ev"][0]["s"][0]["p"].split(", copy hosted")[0].split(" (copy")[0]

    def wall(self):
        cfg, out, first = self.front["wall"], [], None
        for side in ("left", "right"):
            nodes = {n["point"].split("/")[1]: n for n in cfg[side]["nodes"]}
            lines, tiles = [], []
            for a, b in cfg[side]["threads"]:
                web = nodes[a]["point"].split("/")[0]
                i = next((i for i, t in enumerate(self.webs[web]["ties"]) if {t["a"], t["b"]} == {a, b}), None)
                if not self.need(i is not None, f"wall: {web} has no thread between {a} and {b}"): continue
                tie, p, q = self.webs[web]["ties"][i], nodes[a], nodes[b]
                lit = cfg["lit"] == f"{web}/{a}-{b}"
                bend = 7 if p["x"] < q["x"] else -7
                d = f'M{p["x"]} {p["y"]}Q{(p["x"] + q["x"]) / 2} {(p["y"] + q["y"]) / 2 - bend} {q["x"]} {q["y"]}'
                said = {"href": f"#web={web}&thread={i}", "a": p["name"], "b": q["name"], "says": tie["says"], "by": self.by(tie)}
                if lit: first = said
                lines.append(f'<a href="{esc(said["href"])}" data-ends="{a} {b}" data-a="{esc(p["name"])}" data-b="{esc(q["name"])}" data-says="{esc(tie["says"])}" data-by="{esc(said["by"])}"{" class=is-lit" if lit else ""} tabindex="-1"><path class="wf-hit" d="{d}"/><path d="{d}"/></a>')
            for key, n in nodes.items():
                if not self.need(n["point"] in self.points, f"wall: no point called {n['point']}"): continue
                tiles.append(f'<a class="wf-node" style="left:{n["x"]}%;top:{n["y"]}%" href="#web={n["point"].replace("/", "&amp;point=")}" data-node="{key}">{self.small(n["photo"], n["cut"])}<span>{esc(n["name"])}</span></a>')
            out.append(f'<div class="wf-side is-{side}"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{"".join(lines)}</svg>{"".join(tiles)}</div>')
        self.need(first, "wall: lit must name one of its threads")
        return "".join(out), self.said(first, "wf-said") if first else ""

    def said(self, t, cls):
        return f'<p class="wf-says {cls}" aria-live="polite"><b>{esc(t["a"])} <i aria-hidden="true"></i><span class="sr"> and </span>{esc(t["b"])}</b> <span>{esc(t["says"])}</span> <a href="{esc(t["href"])}">{esc(t["by"])}</a></p>'

    def pairs(self):
        out = []
        for x in self.front["examples"]:
            self.need({x["from"], x["to"]} <= self.points.keys(), f"front: the example “{x['ask']}” joins an unknown point")
            a, b = (self.small(r, self.front["cuts"].get(r)) for r in x["photos"])
            out.append(f'<li><a href="#web={x["from"].split("/")[0]}&amp;from={quote(x["from"], safe="")}&amp;to={quote(x["to"], safe="")}"><span class="wf-pair">{a}<i></i>{b}</span><span>{esc(x["ask"])}</span></a></li>')
        return "".join(out)

    def counts(self, web):
        links = sum(1 for x in web["links"] if not x.get("review"))
        return f'<b>{len(self.webs) + 1}</b> webs · <b>{links:,}</b> sourced connections · every thread opens the sentence behind it'

    def fact(self, says, href, by):
        return f'<p class="tw-fact">{esc(says)} <a href="{esc(href)}">{esc(by)}</a></p>'

    def card(self, web):
        w = self.webs[web]
        c = w["card"]
        img, about = self.large(web, self.photo_of[web], self.crops[web])
        return (f'<article class="tw-card is-photo"><figure>{img}{about}</figure><div class="tw-card-text"><small>{esc(w["when"])}</small><h3><a href="#web={web}">{esc(w["title"])}</a></h3>'
                + self.fact(c["says"], f"#web={web}&point={c['point']}", c["by"].split(", copy hosted")[0]) + "</div></article>")

    def questions(self):
        out = []
        for q in self.front["questions"]:
            web = q["web"]
            if web == self.chain["id"]:
                t = self.chain["threads"][q["thread"]]
                for n in re.findall(r"\d[\d,.]*\d|\d", q["says"]):
                    self.need(n in t["says"] + " ".join(e["q"] for e in t["ev"]), f"front: {n} is not on the thread the question about wars opens")
                img, about = self.large(web, q["photo"], None)
                name, size, fact = self.chain["title"], f'{len(self.chain["threads"])} documented threads', self.fact(q["says"], f"#web={web}&thread={q['thread']}", self.by(t))
            else:
                w = self.webs[web]
                img, about = self.large(web, self.photo_of[web], self.crops[web])
                name, size, fact = w["title"], f'{sum(len(s["points"]) for s in w["strands"])} sourced points', self.fact(w["card"]["says"], f"#web={web}&point={w['card']['point']}", w["card"]["by"].split(", copy hosted")[0])
            out.append(f'<article class="tw-card is-photo wf-question"><figure>{img}{about}</figure><h3><a href="#web={web}">{esc(q["ask"])}</a></h3><div class="tw-card-text"><small>{esc(name)} · {size}</small>{fact}</div></article>')
        return "".join(out)

    def timeline(self):
        """The wars in order. An arc joins two wars when a documented thread does."""
        cfg, stops, threads = self.front["timeline"], self.chain["stops"], self.chain["threads"]
        at, n = {s["id"]: i for i, s in enumerate(stops)}, len(stops)
        wide, tall, tiles = [], [], []
        for i, t in enumerate(threads):
            a, b = sorted((at[t["a"]], at[t["b"]]))
            names = [stops[at[t[k]]]["name"] for k in "ab"]
            x0, x1, up = a * 100 + 50, b * 100 + 50, 42 + 118 * min(1, (b - a - 1) / 3)
            wide.append(f'<a href="#web={self.chain["id"]}&amp;thread={i}" tabindex="-1" data-ends="{t["a"]} {t["b"]}" data-a="{esc(names[0])}" data-b="{esc(names[1])}" data-says="{esc(t["says"])}" data-by="{esc(self.by(t))}"{" class=is-lit" if i == cfg["lit"] else ""}>'
                        + "".join(f'<path{c} d="M{x0} 170C{x0} {170 - up * 1.3:.0f} {x1} {170 - up * 1.3:.0f} {x1} 170"/>' for c in (' class="wf-hit"', "")) + "</a>")
            y0, y1, out = a * 100 + 50, b * 100 + 50, 18 + 26 * min(1, (b - a - 1) / 3)
            tall.append(f'<path d="M60 {y0}C{60 - out * 1.3:.0f} {y0} {60 - out * 1.3:.0f} {y1} 60 {y1}"/>')
        for s in stops:
            ref = self.photo_of.get(s.get("web")) or cfg["photos"].get(s["id"])
            picture = self.small(ref) if ref else '<span class="wf-none" aria-hidden="true"></span>'
            inner = f'{picture}<b>{esc(s["name"])}</b><small>{esc(s["when"])}</small>'
            tiles.append(f'<li data-node="{s["id"]}">' + (f'<a href="#web={s["web"]}">{inner}</a>' if s.get("web") else f'<div>{inner}</div>') + "</li>")
        t = threads[cfg["lit"]]
        lit = {"href": f"#web={self.chain['id']}&thread={cfg['lit']}", "a": stops[at[t["a"]]]["name"], "b": stops[at[t["b"]]]["name"], "says": t["says"], "by": self.by(t)}
        return (f'<div class="wf-line" style="--n:{n}"><svg class="is-wide" viewBox="0 0 {n * 100} 170" preserveAspectRatio="none" aria-hidden="true">{"".join(wide)}</svg>'
                f'<svg class="is-tall" viewBox="0 0 60 {n * 100}" preserveAspectRatio="none" aria-hidden="true">{"".join(tall)}</svg><ol>{"".join(tiles)}</ol></div>{self.said(lit, "wf-line-said")}')

    def group(self, id, title, sub, webs, before=""):
        return f'<section class="tw-group" aria-labelledby="tw-g-{id}"><h2 id="tw-g-{id}">{esc(title)}</h2><p class="tw-sub">{esc(sub)}</p>{before}<div class="tw-cards">{"".join(self.card(w) for w in webs)}</div></section>'

    def timelines(self):
        """The timelines that are pages of their own. They are kept here, not in the menu: a new one is one entry under "timelines"."""
        out = []
        for x in self.front["timelines"]:
            self.need((ROOT / x["page"]).exists(), f"front: the timeline {x['page']} does not exist")
            img, about = self.large(slug(x["page"].removesuffix(".html")), x["photo"], x.get("crop"))
            out.append(f'<article class="tw-card is-photo"><figure>{img}{about}</figure><div class="tw-card-text"><small>{esc(x["when"])}</small><h3><a href="{esc(x["page"])}">{esc(x["title"])}</a></h3><p class="tw-fact">{esc(x["says"])}</p></div></article>')
        return f'<section class="tw-group tw-timelines" id="timelines" aria-labelledby="tw-g-timelines"><h2 id="tw-g-timelines">Timelines</h2><p class="tw-sub">What happened, in order, with the source of each entry.</p><div class="tw-cards">{"".join(out)}</div></section>'

    def rest(self):
        wars = [s["web"] for s in self.chain["stops"] if s.get("web")]
        shown = [q["web"] for q in self.front["questions"]] + [w for g in self.front["groups"] for w in g["webs"]] + wars
        self.need(sorted(shown) == sorted([*self.webs, self.chain["id"]]), "front: each web must be on the page once; check " + ", ".join(sorted(set(shown) ^ {*self.webs, self.chain["id"]})))
        icon = lambda d: f'<svg viewBox="0 0 48 32" aria-hidden="true">{d}</svg>'
        ways = [("#web=all-webs", "How the webs link", f'All {len(self.webs)} webs on one map, with {len(self.topics["pairs"])} documented links between them.', icon('<path d="M8 24 20 8 32 22 42 7M8 24l24-2"/><circle cx="8" cy="24" r="3.500"/><circle cx="20" cy="8" r="3.500"/><circle cx="32" cy="22" r="3.500"/><circle cx="42" cy="7" r="3.500"/>')),
                ("#compare=cia-coups,follow-the-money", "Compare two webs", "Put any two side by side and see what they share.", icon('<circle cx="18" cy="16" r="12"/><circle cx="30" cy="16" r="12"/>')),
                ("#web=follow-the-money&trail=opioids", "Trace a dollar", "Press play and watch money move from the one who pays to the result.", icon('<path d="M4 16h11m9 0h10m-4-5 5 5-5 5"/><circle cx="19" cy="16" r="4.500"/><circle cx="40" cy="16" r="4.500"/>')),
                ("#web=iraq-war&ledger=1", "Who benefited, who paid", "Every web ends with the gains on one side and the human cost on the other.", icon('<path d="M24 5v22M15 27h18M9 9h30M9 9 4 19h10zM39 9l-5 10h10z"/>'))]
        day = lambda d: f"{MONTHS[int(d[5:7]) - 1]}{f' {int(d[8:])},' if len(d) > 7 else ''} {d[:4]}"
        news = "".join(f'<li><a href="#web={c["web"]}&amp;point={c["point"]}"><time datetime="{c["date"]}">{day(c["date"])}</time><b>{esc(self.points[c["web"] + "/" + c["point"]]["name"])}</b><span>{esc(c["says"])}</span><small>{esc(self.webs[c["web"]]["title"])}</small></a></li>' for c in self.topics["changes"][:3])
        import build_network
        subjects = "".join(f'<a href="web/{s["id"]}.html"><img src="{build_network.small(build_network.picture(s["picture"]), 320)[0]}" alt="" width="104" height="130" loading="lazy" decoding="async"><b>{esc(s["name"]["en"])}</b><span>{esc(s["lead"]["en"])}</span></a>' for s in build_network.subjects())
        return (f'<section class="tw-group" aria-labelledby="tw-g-subjects"><h2 id="tw-g-subjects">Start from one person</h2><p class="tw-sub">Life, documents and open questions on one page, read from the same records as the rest of the site.</p><div class="tw-subjects">{subjects}</div></section>'
                + self.timelines()
                + "".join(self.group(**g) for g in self.front["groups"])
                + self.group("wars", self.chain["title"], self.chain["short"], wars, self.timeline())
                + '<h2>More ways to read a web</h2><div class="tw-ways">' + "".join(f'<a href="{esc(h)}">{i}<b>{esc(t)}</b><span>{esc(s)}</span></a>' for h, t, s, i in ways) + "</div>"
                + f'<h2>Recently updated</h2><ul class="tw-news">{news}</ul>'
                + f'<details class="wf-credits"><summary>Credits for the small pictures on this page</summary><ul>{"".join(self.credits.values())}</ul></details>')

    def parts(self, web):
        wall, said = self.wall()
        parts = {"wall": wall, "said": said, "pairs": self.pairs(), "counts": self.counts(web), "questions": self.questions(), "rest": self.rest()}
        if self.problems: raise SystemExit("Historical Web landing page:\n  " + "\n  ".join(self.problems))
        return parts


def write(topics=None, web=None):
    front = Front(topics)
    page_path = ROOT / "web.html"
    page = page_path.read_text(encoding="utf-8")
    for name, inner in front.parts(web or load("web.json")).items():
        page, n = re.subn(rf"<!-- {name}:start -->.*?<!-- {name}:end -->", lambda m: f"<!-- {name}:start -->{inner}<!-- {name}:end -->", page, count=1, flags=re.S)
        if not n: raise SystemExit(f"web.html has lost its {name}:start and {name}:end markers")
    missing = [name for name in front.jobs if not (ROOT / name).exists()]
    if missing: raise SystemExit("Run python3 scripts/build_web_front.py (needs Pillow) to make " + ", ".join(missing))
    page_path.write_text(page, encoding="utf-8")


if __name__ == "__main__":
    front = Front()
    front.parts(load("web.json"))
    front.draw()
    write()
    print(f"Wrote {len(front.jobs)} pictures in {OUT} and the landing page in web.html")
