"""Phone-sized cuts of the large pictures that open a page, and the still first frame of the emblem's turning Earth.
Needs Pillow. Run by hand after one of the originals changes: python3 scripts/make_page_pictures.py"""
import pathlib
import re
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
# original, cut, width, quality
CUTS = [
    ("assets/img/belief-hero.webp", "assets/img/belief-hero-small.webp", 800, 58),
    ("assets/img/about-parade.webp", "assets/img/about-parade-phone.webp", 1500, 60),
    ("assets/photos/ernest-diggs-nuremberg-1946.webp", "assets/photos/ernest-diggs-nuremberg-1946-medium.webp", 960, 70),
    ("assets/photos/manzanar-biology-class-1943.webp", "assets/photos/manzanar-biology-class-1943-medium.webp", 960, 70),
]
CUTS += [(str(p.relative_to(ROOT)), str(p.relative_to(ROOT)).replace(".webp", "-m.webp"), 800, 72)
         for p in sorted((ROOT / "assets/observatory/codex").glob("*.webp")) if not p.stem.endswith(("-s", "-m")) and Image.open(p).width > 1000]
# The opening frame of each museum film, for phones
CUTS += [(str(p.relative_to(ROOT)), str(p.relative_to(ROOT)).replace("-1920.webp", "-800.webp"), 800, 66)
         for p in (ROOT / "assets/museum/origins-of-belief/cueva-manos-1920.webp", ROOT / "assets/museum/galileo/galileo-1920.webp")]
# The wall of documents that opens the sources page shows six scans at about 200 px each
CUTS += [(src, "assets/img/sources-wall/" + src.rsplit("/", 1)[1], 520, 66)
         for src in dict.fromkeys(re.findall(r"assets/photos/[^\s\"]+?-small\.webp", re.search(r'class="[^"]*src-wall.*?</section>', (ROOT / "research.html").read_text(), re.S)[0].replace("assets/img/sources-wall/", "assets/photos/")))]

if __name__ == "__main__":
    for src, out, width, quality in CUTS:
        im = Image.open(ROOT / src)
        (ROOT / out).parent.mkdir(parents=True, exist_ok=True)
        im.convert("RGB").resize((width, round(im.height * width / im.width)), Image.LANCZOS).save(ROOT / out, quality=quality, method=6)
        print(f"{out}: {(ROOT / src).stat().st_size // 1024} KB to {(ROOT / out).stat().st_size // 1024} KB")
    earth = Image.open(ROOT / "assets/img/earth-blue-marble.jpg").convert("RGB")  # the globe: full size, and the small one shown first
    earth.save(ROOT / "assets/img/earth-blue-marble.webp", quality=80, method=6)
    earth.resize((2048, 1024), Image.LANCZOS).save(ROOT / "assets/img/earth-blue-marble-lite.webp", quality=74, method=6)
    # Close up, the relief and the water mask. The .jpg and .png are the originals the site no longer sends.
    Image.MAX_IMAGE_PIXELS = None
    for name, src, quality in (("earth-blue-marble-8k", "jpg", 86), ("earth-topology", "jpg", 80), ("earth-water", "png", 80)):
        Image.open(ROOT / f"assets/img/{name}.{src}").convert("RGB").save(ROOT / f"assets/img/{name}.webp", quality=quality, method=6)
    # The browser's tab icon, 256 colors: every page carries it. In full color it was 44 KB.
    icon = Image.open(ROOT / "assets/img/favicon-192.png")
    if icon.mode != "P":
        icon.convert("RGBA").quantize(256, method=Image.Quantize.FASTOCTREE).save(ROOT / "assets/img/favicon-192.png", optimize=True)
    strip = Image.open(ROOT / "assets/img/logo-earth.webp")
    strip.crop((0, 0, strip.width // 96, strip.height)).save(ROOT / "assets/img/logo-earth-still.webp", quality=90, method=6)
    print("assets/img/logo-earth-still.webp:", (ROOT / "assets/img/logo-earth-still.webp").stat().st_size, "bytes")
