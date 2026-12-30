"""The pictures for the Evidence Vault's front page, from images already in this repository:

assets/img/vault-wall.webp   the documents behind the search box
assets/img/vault-people.webp the portraits on the Human Cost door
assets/img/vault-ask/        a small square photo for each suggested question
assets/img/start/            the pictures of Start Here: the letter that opens it, and one for each main part of the site
assets/img/vault-paper/      the part of a real page shown as the document of the day, uncoloured and unretouched

The lists live in data/vault-front.json. Needs Pillow. Run from the repository root after changing any of them:
python3 scripts/build_vault_wall.py, then python3 scripts/build_pages.py
"""
import json, pathlib
from PIL import Image, ImageEnhance, ImageOps

ROOT = pathlib.Path(__file__).resolve().parent.parent
cfg = json.loads((ROOT / "data" / "vault-front.json").read_text(encoding="utf-8"))
DOC_W, GAP, HEIGHT = 330, 18, 1000

def wall():
    columns = cfg["wall"]["columns"]
    out = Image.new("RGB", (len(columns) * (DOC_W + GAP) - GAP, HEIGHT), (8, 11, 17))
    for c, column in enumerate(columns):
        y = -30 if c % 2 else -110  # neighbouring columns do not line up
        for name in column:
            path = ROOT / ("assets/documents/" + name + ".jpg" if (ROOT / "assets/documents" / (name + ".jpg")).exists() else "assets/cards/" + name + ".webp")
            im = Image.open(path).convert("RGB")
            im = im.resize((DOC_W, round(im.height * DOC_W / im.width)), Image.LANCZOS)
            paper = ImageOps.colorize(ImageOps.autocontrast(ImageOps.grayscale(im), cutoff=1), (18, 16, 14), (214, 196, 164))
            out.paste(ImageEnhance.Brightness(paper).enhance(.62), (c * (DOC_W + GAP), y))
            y += im.height + GAP
    out.save(ROOT / "assets/img/vault-wall.webp", quality=62, method=6)
    phone = out.crop((DOC_W + GAP, 0, 4 * (DOC_W + GAP) - GAP, HEIGHT))
    phone.resize((phone.width * 7 // 10, phone.height * 7 // 10), Image.LANCZOS).save(ROOT / "assets/img/vault-wall-small.webp", quality=55, method=6)

def people():
    faces = cfg["human_cost"]["portraits"]
    w, h, gap = 1160, 696, 6
    each = (w - gap * (len(faces) - 1)) / len(faces)
    out = Image.new("RGB", (w, h), (8, 11, 17))
    for i, f in enumerate(faces):
        im = ImageOps.grayscale(Image.open(ROOT / f"assets/portraits/{f['id']}.jpg"))
        x0, x1 = round(i * (each + gap)), round(i * (each + gap) + each)
        cw = im.width * f["width"]; ch = cw * h / (x1 - x0)
        left, top = im.width * f["x"] - cw / 2, max(0, im.height * f["y"] - ch * .36)
        top = min(top, im.height - ch)
        assert ch <= im.height + 1 and left >= -1 and left + cw <= im.width + 1, f"{f['id']}: the crop is larger than the portrait"
        out.paste(ImageOps.autocontrast(im.crop((round(left), round(top), round(left + cw), round(top + ch))).resize((x1 - x0, h), Image.LANCZOS), cutoff=.5).convert("RGB"), (x0, 0))
    out.save(ROOT / "assets/img/vault-people.webp", quality=82, method=6)

def questions():
    cards = json.loads((ROOT / "data" / "card-photos.json").read_text(encoding="utf-8"))["photos"]
    folder = ROOT / "assets/img/vault-ask"
    folder.mkdir(exist_ok=True)
    for old in folder.glob("*.webp"): old.unlink()
    for q in cfg["searches"]:
        im = Image.open(ROOT / f"assets/cards/{q['finds']}.webp").convert("RGB")
        ImageOps.fit(im, (176, 176), Image.LANCZOS, centering=cards[q["finds"]]["focus"]).save(folder / f"{q['finds']}.webp", quality=80, method=6)

PAPER = 2.35  # width to height

def paper_box(p):
    """The part of the page that is cut out, and where its marked line lies inside it: both in percent. scripts/build_pages.py uses it too."""
    page = json.loads((ROOT / f"data/documents/{p['id']}.json").read_text(encoding="utf-8"))["pages"][p["page"]]
    boxes = [page["lines"][i]["box"] for i in range(p["lines"][0], p["lines"][1] + 1)]
    x0, x1 = p["across"]
    top, bottom = min(b[1] for b in boxes), max(b[1] + b[3] for b in boxes)
    high = (x1 - x0) * page["w"] / PAPER / page["h"]
    y0 = max(0, min(100 - high, (top + bottom - high) / 2))
    marks = [[(b[0] - x0) / (x1 - x0) * 100, (b[1] - y0) / high * 100, b[2] / (x1 - x0) * 100, b[3] / high * 100] for b in boxes]
    return page, (x0, y0, x1, y0 + high), marks

def papers():
    folder = ROOT / "assets/img/vault-paper"
    folder.mkdir(exist_ok=True)
    for old in folder.glob("*.webp"): old.unlink()
    for p in cfg["papers"]["list"]:
        page, (x0, y0, x1, y1), _ = paper_box(p)
        im = Image.open(ROOT / page["src"]).convert("RGB")
        im = im.crop((round(im.width * x0 / 100), round(im.height * y0 / 100), round(im.width * x1 / 100), round(im.height * y1 / 100)))
        if im.width > 1280: im = im.resize((1280, round(im.height * 1280 / im.width)), Image.LANCZOS)
        for q in (80, 72, 64, 56, 48):
            im.save(folder / f"{p['id']}.webp", quality=q, method=6)
            if (folder / f"{p['id']}.webp").stat().st_size < 95_000: break

START = [  # Start Here: name, original, the part that is used (left, top, right, bottom, in percent), width
    ("letter", "assets/documents/annie-davis-letter-1.webp", (5, 2.5, 94.4, 62), 1100),
    ("vault", "assets/img/vault-wall.webp", (12, 0, 70, 62), 1100),
    ("atlas", "assets/img/vault-globe.webp", (0, 0, 100, 100), 860),
    ("people", "assets/img/vault-people.webp", (0, 0, 100, 100), 960),
    ("web", "assets/img/vault-web.webp", (0, 0, 100, 100), 1100),
    ("academy", "assets/documents/executive-order-9066-1.webp", (12, 45.5, 92, 78), 640),
    ("museum", "assets/museum/galileo/galileo-960.webp", (0, 5, 100, 56), 640),
    ("observatory", "assets/img/celestial-globe.webp", (12, 0, 88, 100), 640),
    ("workspace", "assets/photos/ernest-diggs-nuremberg-1946.webp", (8, 18, 100, 100), 640),
]

def start():
    folder = ROOT / "assets/img/start"
    folder.mkdir(exist_ok=True)
    for name, src, (x0, y0, x1, y1), width in START:
        im = Image.open(ROOT / src).convert("RGB")
        im = im.crop((round(im.width * x0 / 100), round(im.height * y0 / 100), round(im.width * x1 / 100), round(im.height * y1 / 100)))
        im = im.resize((min(width, im.width), round(im.height * min(width, im.width) / im.width)), Image.LANCZOS)
        for q in (80, 72, 64, 56, 48, 40):
            im.save(folder / f"{name}.webp", quality=q, method=6)
            if (folder / f"{name}.webp").stat().st_size < 95_000: break

if __name__ == "__main__":
    wall(); people(); questions(); papers(); start()
    print("Wrote the front page pictures in assets/img")
