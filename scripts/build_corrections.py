"""Check data/corrections.json and write the list into corrections.html. Run alone, or through build_pages.py."""
import html
import json
import re
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
KINDS = {"fact": "Fact", "number": "Number", "quote": "Quote", "source": "Source", "missing": "Missing", "date": "Date", "other": "Other"}
START, END = "<!-- corrections:start -->", "<!-- corrections:end -->"
e_ = lambda s: html.escape(str(s), quote=True)


def records():
    out = {}
    for name in ("events", "expansion", "good"):
        path = ROOT / "data" / f"{name}.json"
        if path.exists():
            d = json.loads(path.read_text(encoding="utf-8"))
            for x in d if isinstance(d, list) else d.get("events", []):
                out.setdefault(x["id"], x)
    return out


def sources(c, rec):
    known = {s["id"]: s for s in (rec or {}).get("sources", [])}
    out = []
    for s in c.get("sources", []):
        if isinstance(s, str) and s not in known:
            raise SystemExit(f"corrections.json: {c['id']} cites {s}, which {c.get('record')} does not have")
        s = known[s] if isinstance(s, str) else s
        if not re.match(r"https?://", s["url"]):
            raise SystemExit(f"corrections.json: {c['id']} has a source that is not a web address")
        out.append(s)
    return out


def check(data, recs):
    seen = set()
    for c in data:
        cid = c.get("id") or "an entry with no id"
        for k in ("id", "date", "kind", "before", "after", "why", "found_by"):
            if not c.get(k):
                raise SystemExit(f"corrections.json: {cid} has no {k}")
        date.fromisoformat(c["date"])
        if cid in seen:
            raise SystemExit(f"corrections.json: {cid} is listed twice")
        seen.add(cid)
        if c["kind"] not in KINDS or c["found_by"] not in ("editors", "reader"):
            raise SystemExit(f"corrections.json: {cid} has an unknown kind or found_by")
        if c.get("record") and c["record"] not in recs:
            raise SystemExit(f"corrections.json: {cid} names a record that does not exist")
        if not c.get("record") and not (c.get("page") and c.get("title")):
            raise SystemExit(f"corrections.json: {cid} needs a record, or a page and a title")
        if not c.get("sources"):
            raise SystemExit(f"corrections.json: {cid} has no source")
        if re.search(r"[\w.+-]+@[\w-]+\.\w", json.dumps(c)):
            raise SystemExit(f"corrections.json: {cid} contains an email address")
        yield c, recs.get(c.get("record"))


def day(s):
    d = date.fromisoformat(s)
    return f"{d:%B} {d.day}, {d.year}"


def item(c, rec):
    href = f"events/{rec['id']}.html" if rec else c["page"]
    title = rec["title"] if rec else c["title"]
    found = "Found by our own fact-check" if c["found_by"] == "editors" else "Reported by " + (e_(c["credit"]) if c.get("credit") else "a reader")
    src = "; ".join(f'<a href="{e_(s["url"])}" rel="noopener">{e_(s["title"])}</a>' for s in sources(c, rec))
    return (f'<li class="fix" id="{e_(c["id"])}" data-kind="{e_(c["kind"])}"><div class="fix-head"><time datetime="{c["date"]}">{day(c["date"])}</time>'
            f'<span class="fix-kind">{KINDS[c["kind"]]}</span></div><h3><a href="{e_(href)}">{e_(title)}</a></h3>'
            f'<dl><div class="fix-was"><dt>We said</dt><dd>{e_(c["before"])}</dd></div><div class="fix-now"><dt>It now says</dt><dd>{e_(c["after"])}</dd></div></dl>'
            f'<p class="fix-why"><b>Why:</b> {e_(c["why"])}</p><p class="fix-foot">{found}. Source: {src}</p></li>')


def build():
    data = json.loads((ROOT / "data" / "corrections.json").read_text(encoding="utf-8"))["corrections"]
    rows = sorted(check(data, records()), key=lambda r: r[0]["date"], reverse=True)
    n = len(rows)
    body = (f'<p class="fix-count">{n} correction{"" if n == 1 else "s"} so far. The latest was on {day(rows[0][0]["date"])}.</p>\n<ol class="fixes">\n'
            + "\n".join(item(c, r) for c, r in rows) + "\n</ol>") if n else '<p class="fix-count">No corrections yet.</p>'
    path = ROOT / "corrections.html"
    page = path.read_text(encoding="utf-8")
    head, rest = page.split(START, 1)
    path.write_text(head + START + "\n" + body + "\n" + END + rest.split(END, 1)[1], encoding="utf-8")
    return n


if __name__ == "__main__":
    print(f"Wrote corrections.html: {build()} corrections")
