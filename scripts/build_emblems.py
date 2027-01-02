"""Make the web sizes of the sculpted gold emblems from their masters.

    python3 scripts/build_emblems.py          (needs pillow; run it after changing a master)
    python3 scripts/build_emblems.py atlas    (only the ones named)
    python3 scripts/build_emblems.py --check  (says whether every emblem is there and small enough)
The masters in assets/img/emblems/masters are cut from the owner's approved sheets, at the size they were drawn. data/emblems.json is the
registry. Where emblems belong and where line icons do: docs/icons.md.
"""
import json, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
FOLDER = ROOT / "assets" / "img" / "emblems"
EMBLEMS = json.loads((ROOT / "data" / "emblems.json").read_text(encoding="utf-8"))
WEB = [k for k, x in EMBLEMS.items() if not x.get("master_only")]
SIZES = (96, 192)  # shown at 48 and up to 96 pixels
HEAVIEST = {96: 9000, 192: 26000}

def build(names=WEB):
    from PIL import Image
    for name in names:
        master = Image.open(FOLDER / "masters" / f"{name}.png").convert("RGBA")
        solid = sum(master.getchannel("A").histogram()[128:])
        for size in SIZES:
            # Each is fitted to the square, and broad solid ones are held back a little, so that all of them look the same size. "fill" in the registry lets one be larger, and "quality" keeps a heavy one light: the whole menu opens under 170 KB.
            k = min(.98 * size / master.width, .98 * size / master.height, (EMBLEMS[name].get("fill", .56) * size * size / solid) ** .5)
            small = master.resize((max(1, round(master.width * k)), max(1, round(master.height * k))), Image.LANCZOS)
            square = Image.new("RGBA", (size, size)); square.paste(small, ((size - small.width) // 2, (size - small.height) // 2))
            square.save(FOLDER / f"{name}-{size}.webp", quality=EMBLEMS[name].get("quality", 86), alpha_quality=90, method=6)

def check():
    bad = [f"no master for {k}" for k in EMBLEMS if not (FOLDER / "masters" / f"{k}.png").exists()]
    for name in WEB:
        for size in SIZES:
            f = FOLDER / f"{name}-{size}.webp"
            if not f.exists(): bad.append(f"{f.name} is missing")
            elif f.stat().st_size > HEAVIEST[size]: bad.append(f"{f.name} is {f.stat().st_size} bytes")
    if bad: raise SystemExit("\n".join(bad))

if __name__ == "__main__":
    if "--check" not in sys.argv: build([n for n in WEB if n in sys.argv] or WEB)
    check(); print(f"{len(EMBLEMS)} emblems, {len(WEB)} in web sizes; all at 96 pixels: {sum((FOLDER / f'{k}-96.webp').stat().st_size for k in WEB)} bytes")
