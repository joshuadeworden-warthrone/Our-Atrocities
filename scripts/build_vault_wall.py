"""The pictures for the Evidence Vault's front page, from images already in this repository:

assets/img/vault-wall.webp   the documents behind the search box
assets/img/vault-people.webp the portraits on the Human Cost door
assets/img/vault-ask/        a small square photo for each suggested question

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

wall(); people(); questions()
print("Wrote the front page pictures in assets/img")
