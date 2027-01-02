#!/usr/bin/env python3
"""Keep the site's own copy of every photo: assets/photos/<name>.webp (and <name>-small.webp for small cards,
<name>-tiny.webp for visitors who chose Use less data in the Control Center).

Photos are added to data/media.json, data/topics.json, data/tours.json, data/portraits.json, data/cases.json, data/classroom.json, data/sources-front.json, data/workspace.json, data/belief.json, data/dhs.json and data/people.json (documents) with the address
they come from in "src". This script downloads each one, saves a resized copy, and changes "src" to that copy.
The credit, license and link to the source record are never touched. Where each file came from is recorded in
data/photos.json: {"assets/photos/x.webp": {"from", "w", "h", "saved", "sha256" (of the file as downloaded)}}

Run from the repository root:
  python3 scripts/build_photos.py           copy whatever is still remote (safe to stop and run again)
  python3 scripts/build_photos.py --check   fail if a copy is missing, unrecorded or without a credit; list photos still remote
Then: python3 scripts/build_card_photos.py && python3 scripts/build_web.py && python3 scripts/build_pages.py
"""
import concurrent.futures, datetime, hashlib, io, json, pathlib, re, sys, time, unicodedata, urllib.error, urllib.parse, urllib.request
from PIL import Image, ImageOps

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = "assets/photos"
MANIFEST = ROOT / "data" / "photos.json"
FILES = ["media.json", "topics.json", "tours.json", "portraits.json", "card-photos.json", "cases.json", "classroom.json", "sources-front.json", "workspace.json", "people.json", "belief.json", "dhs.json"]
AGENT = "Mozilla/5.0 (compatible; photo-copies/1.0)"
LARGE, SMALL = 1200, 640
SITE_LIMIT_MB = 250  # GitHub Pages allows 1 GB for the whole site; photos should stay well inside it.
Image.MAX_IMAGE_PIXELS = 400_000_000


def commons_name(url):
    m = re.search(r"commons\.wikimedia\.org/wiki/(?:Special:FilePath/|File:)([^?#]+)", url)
    if m:
        return urllib.parse.unquote(m.group(1)).replace(" ", "_")
    m = re.search(r"(?:upload|thumb)\.wikimedia\.org/wikipedia/commons/(?:thumb/)?\w/\w\w/([^/?#]+)", url)
    return urllib.parse.unquote(m.group(1)) if m else None


def fetch(url):
    for wait in (5, 20, 60, 0):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": AGENT}), timeout=60) as r:
                return r.read()
        except urllib.error.HTTPError as err:
            if err.code not in (429, 503) or not wait:
                raise
            time.sleep(wait)
        except (urllib.error.URLError, TimeoutError) as err:
            if not wait or "Tunnel connection failed" in str(err):  # a blocked host stays blocked
                raise
            time.sleep(wait)


def download(url):
    name = commons_name(url)
    if not name:
        return fetch(url)
    q = urllib.parse.quote(name)
    for width in (1280, 960, 500, 330, 250):  # Commons refuses a thumbnail wider than the original.
        try:
            kind = pathlib.PurePosixPath(name).suffix.lower()
            page = {".tif": "&page=1&lossy=lossy", ".tiff": "&page=1&lossy=lossy", ".pdf": "&page=1"}.get(kind, "")
            return fetch(f"https://commons.wikimedia.org/w/thumb.php?f={q}&width={width}{page}")
        except urllib.error.HTTPError as err:
            if err.code != 400:
                raise
    raise ValueError("no usable size on Commons")


def key(url):
    return commons_name(url) or url


def file_name(url):
    stem = pathlib.PurePosixPath(commons_name(url) or urllib.parse.unquote(urllib.parse.urlparse(url).path)).stem
    stem = unicodedata.normalize("NFKD", stem).encode("ascii", "ignore").decode()
    stem = re.sub(r"[^a-z0-9]+", "-", stem.lower()).strip("-")[:48].strip("-") or "photo"
    return f"{OUT}/{stem}-{hashlib.sha256(key(url).encode()).hexdigest()[:6]}.webp"


def tiny(path):
    """360 px wide, about a third of the small copy. Made from the small copy, so nothing is fetched."""
    im = Image.open(ROOT / path.replace(".webp", "-small.webp")).convert("RGB")
    im.thumbnail((360, 10000), Image.LANCZOS)
    im.save(ROOT / path.replace(".webp", "-tiny.webp"), quality=60, method=6)


def save(raw, path):
    im = ImageOps.exif_transpose(Image.open(io.BytesIO(raw)))
    if im.mode in ("P", "LA", "RGBA"):
        im = im.convert("RGBA")
        im = Image.alpha_composite(Image.new("RGBA", im.size, "white"), im)
    im = im.convert("RGB")
    im.thumbnail((LARGE, LARGE), Image.LANCZOS)
    size = im.size
    im.save(ROOT / path, quality=74, method=6)
    im.thumbnail((SMALL, SMALL * 2), Image.LANCZOS)
    im.save(ROOT / path.replace(".webp", "-small.webp"), quality=70, method=6)
    tiny(path)
    return size


def photos(node):
    """Every object in the data with a "src"."""
    if isinstance(node, dict):
        if isinstance(node.get("src"), str):
            yield node
        node = list(node.values())
    if isinstance(node, list):
        for child in node:
            yield from photos(child)


def read(name):
    return json.loads((ROOT / "data" / name).read_text(encoding="utf-8"))


def localize(name, copies):
    """Swap only the address strings, so the rest of the file keeps its exact formatting."""
    path = ROOT / "data" / name
    text = old = path.read_text(encoding="utf-8")
    for p in photos(json.loads(text)):
        local = copies.get(key(p["src"])) if p["src"].startswith("http") else None
        if local:
            for ascii_only in (False, True):
                was = json.dumps(p["src"], ensure_ascii=ascii_only)
                text = re.sub(r'("src":\s*)' + re.escape(was), lambda m: m.group(1) + json.dumps(local), text)
    if text != old:
        path.write_text(text, encoding="utf-8")


def check(manifest):
    bad, used, remote, total = [], set(), set(), 0
    for name in FILES:
        for p in photos(read(name)):
            src = p["src"]
            if src.startswith("http"):
                remote.add(src)
            elif src.startswith(OUT + "/"):
                used.add(src)
                if src not in manifest:
                    bad.append(f"{name}: not in data/photos.json: {src}")
            if not (ROOT / src).exists() and not src.startswith("http"):
                bad.append(f"{name}: file missing: {src}")
            if name != "card-photos.json" and not (p.get("credit") and p.get("link") and p.get("alt")):
                bad.append(f"{name}: no credit, source link or description: {src}")
    for src in used:
        if not (ROOT / src.replace(".webp", "-small.webp")).exists():
            bad.append(f"small copy missing: {src}")
        elif not (ROOT / src.replace(".webp", "-tiny.webp")).exists():
            bad.append(f"tiny copy missing: {src}")
    for f in (ROOT / OUT).glob("*.webp"):
        total += f.stat().st_size
    if total > SITE_LIMIT_MB * 1e6:
        bad.append(f"photos take {total / 1e6:.0f} MB, over the {SITE_LIMIT_MB} MB budget")
    print(f"{len(used)} photos with our own copy, {total / 1e6:.1f} MB in all, {len(remote)} still remote, {len(bad)} problems")
    print("\n".join(["  still remote: " + r for r in sorted(remote)] + ["  " + b for b in bad]))
    return 1 if bad else 0


def main():
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8")) if MANIFEST.exists() else {}
    if "--check" in sys.argv:
        return check(manifest)
    (ROOT / OUT).mkdir(parents=True, exist_ok=True)
    wanted = {}
    for name in FILES:
        for p in photos(read(name)):
            if p["src"].startswith("http"):
                wanted.setdefault(key(p["src"]), p["src"])
    copies, failed = {key(v["from"]): k for k, v in manifest.items() if (ROOT / k).exists()}, []
    todo = [k for k in wanted if k not in copies]
    def copy(k):
        try:
            raw = download(wanted[k])
            return k, raw, save(raw, file_name(wanted[k])), None
        except Exception as err:
            return k, None, (0, 0), err

    pool = concurrent.futures.ThreadPoolExecutor(3)  # Commons starts refusing requests above a few at a time.
    for n, (k, raw, (w, h), err) in enumerate(pool.map(copy, todo), 1):
        url, path = wanted[k], file_name(wanted[k])
        if err:
            failed.append(f"{url}: {err}")
            print("failed", failed[-1], flush=True)
            continue
        manifest[path] = {"from": url, "w": w, "h": h, "saved": datetime.date.today().isoformat(),
                          "sha256": hashlib.sha256(raw).hexdigest()}
        copies[k] = path
        MANIFEST.write_text(json.dumps(dict(sorted(manifest.items())), indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
        if n % 25 == 0:
            print(n, "of", len(todo), flush=True)
    for path in manifest:
        if (ROOT / path.replace(".webp", "-small.webp")).exists() and not (ROOT / path.replace(".webp", "-tiny.webp")).exists():
            tiny(path)
    for name in FILES:
        localize(name, copies)
    print(f"{len(todo) - len(failed)} photos copied, {len(failed)} failed")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
