#!/usr/bin/env python3
"""Make the small local photos used on share cards: assets/cards/<id>.webp + data/card-photos.json.

A canvas can only export an image from its own site, so share cards cannot use the remote photo a story shows.
This copies the first image of each event (data/media.json) and each portrait (data/portraits.json), at most
860 px on the long side. The credit printed on the card still comes from media.json / portraits.json.

data/card-photos.json: {"photos": {id: {"w", "h", "focus": [x, y], "src"}}, "skip": {id: reason}}
  focus  the point (0 to 1) that must stay in frame when the photo is cropped. Edit by hand; reruns keep it.
  zoom   optional, above 1 to crop past a mount or a caption printed on the image. Also kept.
  skip   images not suited to a card shown without warning in a social feed. The card draws a globe instead.

Run scripts/build_photos.py first. From the repository root:  python3 scripts/build_card_photos.py   (only fetches what is new or changed)
Then: node scripts/build_og.js && python3 scripts/build_pages.py
"""
import io, json, pathlib, re, time, urllib.parse, urllib.request
from PIL import Image, ImageOps

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "cards"
MANIFEST = ROOT / "data" / "card-photos.json"
AGENT = "Mozilla/5.0 (compatible; share-card-photos/1.0)"


def commons_file(item):
    for url in (item.get("src", ""), item.get("link", "")):
        m = re.search(r"commons\.wikimedia\.org/wiki/(?:Special:FilePath/|File:)([^?#]+)", url)
        if m:
            return urllib.parse.unquote(m.group(1)).replace(" ", "_")
    return None


def fetch(url):
    for wait in (5, 20, 60, 0):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": AGENT}), timeout=60).read()
        except urllib.error.HTTPError as err:
            if err.code not in (429, 503) or not wait:
                raise
            time.sleep(wait)


def load(item):
    if not item["src"].startswith("http"):  # our own copy, made by build_photos.py
        return (ROOT / item["src"]).read_bytes()
    name = commons_file(item)
    if not name:
        return fetch(item["src"])
    q = urllib.parse.quote(name)
    for width in (960, 500, 330, 250):  # Commons refuses a thumbnail wider than the original.
        try:
            return fetch(f"https://commons.wikimedia.org/w/thumb.php?f={q}&width={width}")
        except urllib.error.HTTPError as err:
            if err.code != 400:
                raise
    raise ValueError("no usable size on Commons")


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    old = json.loads(MANIFEST.read_text()) if MANIFEST.exists() else {}
    photos, skip = old.get("photos", {}), old.get("skip", {})
    media = json.loads((ROOT / "data" / "media.json").read_text())["events"]
    wanted = {i: v[0] for i, v in media.items() if v}
    people = {p["id"] for p in json.loads((ROOT / "data" / "people.json").read_text())["people"]}
    wanted.update({i: p for i, p in json.loads((ROOT / "data" / "portraits.json").read_text()).items() if i in people and p.get("src")})
    failed = []
    for oid, item in wanted.items():
        path = OUT / f"{oid}.webp"
        if oid in skip:
            path.unlink(missing_ok=True); photos.pop(oid, None)
            continue
        have = photos.get(oid)
        if have and have["src"] == item["src"] and path.exists():
            continue
        try:
            im = ImageOps.exif_transpose(Image.open(io.BytesIO(load(item))))
        except Exception as err:
            failed.append(f"{oid}: {err}")
            continue
        if im.mode in ("P", "LA", "RGBA"):
            im = im.convert("RGBA")
            im = Image.alpha_composite(Image.new("RGBA", im.size, "white"), im)
        im = im.convert("RGB")
        im.thumbnail((860, 860), Image.LANCZOS)
        im.save(path, quality=66, method=6)
        photos[oid] = {"w": im.width, "h": im.height, "focus": [0.5, 0.38], "src": item["src"]}
        if item["src"].startswith("http"):
            time.sleep(0.6)
    for oid in list(photos):
        if oid not in wanted:
            photos.pop(oid); (OUT / f"{oid}.webp").unlink(missing_ok=True)
    MANIFEST.write_text(json.dumps({"photos": dict(sorted(photos.items())), "skip": skip}, indent=1, ensure_ascii=False) + "\n")
    print(f"{len(photos)} card photos, {len(skip)} skipped, {len(failed)} failed")
    for f in failed:
        print("  failed", f)


if __name__ == "__main__":
    main()
