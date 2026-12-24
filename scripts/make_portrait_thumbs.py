"""Cut the portraits power.html shows: a square head for its wall and chart, and a 4 by 5 portrait for its cards. Needs Pillow.

"face" in data/power-front.json says where each face is: across, down and wide, as parts of the picture's width, height and width.
Run it after adding a portrait of someone in data/leaders.json, with a face line for them: python3 scripts/make_portrait_thumbs.py
"""
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
read = lambda name: json.loads((ROOT / "data" / name).read_text(encoding="utf-8"))
EDGE = .055  # many of these are prints or glass negatives with a white or torn border
CUTS = {  # folder: how many faces wide, height by width, where the face sits from the top, size in pixels
    "head": (1.75, 1, .5, (180, 180)),
    "card": (2.3, 1.25, .4, (520, 650)),
}

def cut(im, face, wide, tall, top):
    w, h = im.size; x, y, size = face[0] * w, face[1] * h, face[2] * w
    left, up, right, down = w * EDGE, h * EDGE, w * (1 - EDGE), h * (1 - EDGE)
    width = min(size * wide, right - left, (down - up) / tall); height = width * tall
    x, y = min(max(x - width / 2, left), right - width), min(max(y - height * top, up), down - height)
    return tuple(round(v) for v in (x, y, x + width, y + height))

def main():
    portraits, faces = read("portraits.json"), read("power-front.json")["face"]
    for l in read("leaders.json")["leaders"]:
        if l["id"] not in portraits: continue
        if l["id"] not in faces: raise SystemExit(f"data/power-front.json: say where the face of {l['id']} is")
        im = Image.open(ROOT / portraits[l["id"]]["src"]).convert("RGB")
        for folder, (wide, tall, top, size) in CUTS.items():
            out = ROOT / "assets" / "portraits" / folder / f"{l['id']}.webp"
            out.parent.mkdir(exist_ok=True)
            part = im.crop(cut(im, faces[l["id"]], wide, tall, top))
            part.thumbnail(size, Image.LANCZOS)
            part.save(out, quality=80, method=6)

if __name__ == "__main__":
    main()
