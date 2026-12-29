"""Our own copies for the Historical Library of the Sanctuary (assets/js/sanctuary/books.js). Run by hand after a page is added to data/books/<id>.json; the site build does not run it.
Pages: each page that data/books/<id>.json shows, 1500 px wide, plus a small one. Whole, never cropped, never retouched: only made smaller. From Wellcome Collection, London (Public Domain Mark).
Words: what Wellcome Collection's machine read on every page of the book (assets/sanctuary/books/<id>.words.json), a list with one text for each picture. It has mistakes and is only used for searching.
Usage: python3 scripts/make_books.py [id ...] [--words]"""
import concurrent.futures as cf, html, io, json, re, sys, time, urllib.request
from pathlib import Path
from PIL import Image
ROOT = Path(__file__).resolve().parent.parent; OUT = ROOT / "assets/sanctuary/books"

def get(url):
    for wait in (1, 3, 9, 0):
        try: return urllib.request.urlopen(url, timeout=60).read()
        except Exception:
            if not wait: raise
            time.sleep(wait)

def read(scan, n):
    s = get(f"https://api.wellcomecollection.org/text/alto/{scan}/{scan}_{n:04d}.jp2").decode()
    lines = [" ".join(html.unescape(html.unescape(w)) for w in re.findall(r'<String[^>]*CONTENT="([^"]*)"', l)) for l in re.findall(r"<TextLine.*?</TextLine>", s, re.S)]
    return re.sub(r"\s+", " ", re.sub(r"(\w)- (?=[a-z])", r"\1", " ".join(lines))).strip()  # A word broken at the end of a line is joined again

def main():
    asked = [a for a in sys.argv[1:] if not a.startswith("--")]; OUT.mkdir(parents=True, exist_ok=True)
    for f in sorted((ROOT / "data/books").glob("*.json")):
        b = json.loads(f.read_text(encoding="utf-8"))
        if asked and b["id"] not in asked: continue
        for p in b["pages"]:
            big, small = OUT / f"{b['id']}-{p['n']}.webp", OUT / f"{b['id']}-{p['n']}-small.webp"
            if big.exists() and small.exists(): continue
            im = Image.open(io.BytesIO(get(f"https://iiif.wellcomecollection.org/image/{b['scan']}_{p['n']:04d}.jp2/full/1500,/0/default.jpg"))).convert("RGB")
            im.save(big, quality=74, method=6); im.thumbnail((260, 400), Image.LANCZOS); im.save(small, quality=74, method=6); print(big.name, big.stat().st_size // 1024, "KB")
        words = OUT / f"{b['id']}.words.json"
        if "--words" in sys.argv or not words.exists():
            with cf.ThreadPoolExecutor(8) as ex: texts = list(ex.map(lambda n: read(b["scan"], n), range(1, b["count"] + 1)))
            words.write_text(json.dumps(texts, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"); print(words.name, words.stat().st_size // 1024, "KB")

if __name__ == "__main__": main()
