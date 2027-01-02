"""Write data/care.json: the graphic pictures and the hardest pages, for the two choices under Sensitive content in the Control Center.

What counts is chosen by hand in data/sensitive.json, where the rule stands too. This file checks the list against the archive and adds what
follows from it: a record that shows a graphic picture, a life story told from a listed record, and every case in Stolen Lives.
Run by scripts/build_pages.py. How it works on a page: assets/js/care.js."""
import json, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
KINDS = ("sexual", "children", "torture", "murder", "picture")
load = lambda n: json.loads((ROOT / "data" / n).read_text(encoding="utf-8"))
stem = lambda src: src.rsplit("/", 1)[-1].removesuffix(".webp")

def sources(x):
    """Every picture a piece of data names."""
    if isinstance(x, str): yield x
    elif isinstance(x, dict):
        for v in x.values(): yield from sources(v)
    elif isinstance(x, list):
        for v in x: yield from sources(v)

def data(events):
    chosen, photos, media, cards = load("sensitive.json"), load("photos.json"), load("media.json")["events"], load("card-photos.json")["photos"]
    graphic = [p for group in chosen["pictures"].values() for p in group]; ids = {e["id"] for e in events}
    lost = [p for p in graphic if p not in photos] + [i for i in chosen["records"] if i not in ids] + [k for v in chosen["records"].values() for k in v if k not in KINDS]
    if lost: raise SystemExit("data/sensitive.json names what is not in the archive: " + ", ".join(lost))
    pages = {f"events/{i}": set(k) for i, k in chosen["records"].items()}
    for i in ids:
        if set(graphic) & set(sources(media.get(i))): pages.setdefault(f"events/{i}", set()).add("picture")
    for p in load("people.json")["people"]:
        told = pages.get(f"events/{p.get('event')}")
        if told and p.get("content_warning") and (ROOT / "people" / f"{p['id']}.html").exists(): pages[f"people/{p['id']}"] = told - {"picture"} or {"murder"}
    for f in (ROOT / "serial-killers").glob("*.html"):
        if f.stem != "index": pages[f"serial-killers/{f.stem}"] = {"murder"}
    return {"pictures": sorted({stem(p) for p in graphic}), "copies": sorted(i for i, c in cards.items() if c["src"] in graphic),
            "pages": {k: [x for x in KINDS if x in v] for k, v in sorted(pages.items())}}

def write(events):
    out = data(events); (ROOT / "data" / "care.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    return len(out["pictures"]), len(out["pages"])
