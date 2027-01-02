"""Sculpt the Guardians of History emblem and save its pictures.

    python3 scripts/draw_guardian_emblem.py            (needs numpy, scipy and pillow; about half a minute)
The shield and the open book are an original drawing, built as a height map from the shapes below and lit like blackened gold. The eye, the Earth,
the cup and the fire are the owner's approved logo itself (assets/img/guardians/parts, from the champagne-gold brand kit of December 25, 2026), so
this emblem and the header always carry the same flame.
Two versions are made. The full one is for large use. The small one drops the engraving that would turn to noise under about 100 pixels.
"""
import math, pathlib, re, sys
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter
from scipy import ndimage as nd

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "img" / "guardians"
CX, CY, SPAN = 0, -40, 1900  # what the square picture shows, in the units the shapes are drawn in

# The left half of each shape is drawn and mirrored, so the emblem is exactly symmetrical. The flame is not: a flame leans.
SHIELD = "M0,-640 C-90,-640 -170,-655 -250,-690 C-370,-740 -500,-735 -640,-690 C-655,-560 -668,-430 -662,-290 C-645,190 -420,560 0,860"
BOOK = "M0,352 C-50,310 -140,302 -214,326 L-214,496 C-140,474 -50,482 0,522"

def points(d, n=60):
    out, pos = [], None
    for op, nums in re.findall(r"([MCLZ])([^MCLZ]*)", d):
        v = [tuple(map(float, p.split(","))) for p in nums.split()]
        if op in "ML": out.append(v[0]); pos = v[0]
        for i in range(0, len(v) if op == "C" else 0, 3):
            a, b, c = v[i:i + 3]
            for t in np.linspace(0, 1, n)[1:]:
                u = 1 - t; out.append(tuple(u**3 * pos[k] + 3*u*u*t * a[k] + 3*u*t*t * b[k] + t**3 * c[k] for k in (0, 1)))
            pos = c
    return out

def both(d):
    left = points(d); return left + [(-x, y) for x, y in reversed(left)]

class Relief:
    def __init__(self, size, simple):
        self.n, self.k, self.simple = size, size / SPAN, simple
        g = (np.arange(size, dtype=np.float32) + .5) / self.k - SPAN / 2
        self.x, self.y = np.meshgrid(g + CX, g + CY)

    def mask(self, pts):
        im = Image.new("L", (self.n, self.n)); o = SPAN / 2
        ImageDraw.Draw(im).polygon([((x - CX + o) * self.k, (y - CY + o) * self.k) for x, y in pts], fill=255)
        return np.asarray(im) > 127

    def depth(self, m, where=False):
        """How far each point inside a shape is from its edge, in drawing units."""
        r = nd.distance_transform_edt(m, return_indices=where)
        return (r[0].astype(np.float32) / self.k, r[1]) if where else r.astype(np.float32) / self.k

dome = lambda d, w: np.sqrt(np.clip(1 - np.clip(1 - d / w, 0, 1) ** 2, 0, 1))
bump = lambda d, at, w: np.sqrt(np.clip(1 - ((d - at) / w) ** 2, 0, None))
smooth = lambda a, lo, hi: (lambda t: t * t * (3 - 2 * t))(np.clip((a - lo) / (hi - lo), 0, 1))

def sculpt(size, simple=False):
    r = Relief(size, simple); H = np.zeros((size, size), np.float32)
    shield = r.mask(both(SHIELD)); d, near = r.depth(shield, True)
    rim = 74 if simple else 52
    H += 46 * dome(d, 26) * shield
    inside = d > rim
    H -= 40 * smooth(d, rim - 12, rim + 4)
    if not simple:
        # Beads along the border, spaced by the distance along the edge
        poly = np.array(both(SHIELD)); seg = np.r_[0, np.cumsum(np.hypot(*np.diff(np.vstack([poly, poly[:1]]), axis=0).T))]
        from scipy.spatial import cKDTree
        fine = np.linspace(0, seg[-1], 9000); px = np.interp(fine, seg, np.r_[poly[:, 0], poly[0, 0]]); py = np.interp(fine, seg, np.r_[poly[:, 1], poly[0, 1]])
        belt = (d > 52) & (d < 96); _, i = cKDTree(np.c_[px, py]).query(np.c_[r.x[belt], r.y[belt]])
        step = seg[-1] / round(seg[-1] / 27); a = (fine[i] % step) - step / 2
        H[belt] += 15 * np.sqrt(np.clip(1 - (a * a + (d[belt] - 74) ** 2) / 11.5 ** 2, 0, None))
        H += 13 * bump(d, 104, 9) * shield
        field = d > 118
        # Fine rays engraved in the field, spreading from the eye
        ang = np.arctan2(r.x, r.y + 130); far = np.hypot(r.x, r.y + 130)
        H -= np.where(field, 3.4 * (.5 + .5 * np.cos(ang * 180)) ** 3 * smooth(far, 250, 420), 0)
    # The book
    k = r.mask(both(BOOK)); q = r.depth(k); X = np.abs(r.x)
    page = 40 + 34 * np.clip(np.sin(np.clip(X / 214, 0, 1) * math.pi), 0, 1) ** .8 - 20 * np.exp(-X / 14)
    under = r.mask([(x * 1.07, y + 30) for x, y in both(BOOK)]); H = np.where(under, np.maximum(H, 26 * dome(r.depth(under), 14)), H)
    H = np.where(k, page * dome(q, 9), H)
    if not simple:
        top = 352 - 50 * np.sin(np.clip(X / 214, 0, 1) * 2.1); row = (r.y - top)
        lines = k & (q > 22) & (X > 30) & (X < 184) & (row > 32) & (row < 152)
        H -= np.where(lines, 4.2 * (np.cos(row / 20 * 6.283) > .45), 0)
        for s in (12, 21): H -= np.where(under & ~k, 5 * bump(np.abs(r.y - (496 + s)), 0, 2.5), 0)
    return r, H, shield

def studio(nx, ny, nz):
    """What a polished surface facing this way reflects: a large soft light above left, a strip at the right, a dark floor."""
    rx, ry, rz = 2 * nz * nx, 2 * nz * ny, 2 * nz * nz - 1
    spot = lambda x, y, z, p: np.clip((rx * x + ry * y + rz * z) / math.sqrt(x*x + y*y + z*z), 0, 1) ** p
    sky = .10 + .34 * smooth(-ry, -.55, .95)
    return sky + 1.15 * spot(-.55, -.75, .55, 7) + 1.5 * spot(-.4, -.62, .72, 46) + .42 * spot(.95, -.05, .25, 9) + .16 * spot(.1, .95, .3, 8)

def light(size, simple=False, seed=1914):
    r, H, body = sculpt(size, simple); s = r.k
    H = nd.gaussian_filter(H, .9 * s + .35)
    rng = np.random.default_rng(seed)
    if not simple:  # hammered and brushed, never perfectly smooth
        g = rng.standard_normal(H.shape).astype(np.float32)
        H = H + .9 * nd.gaussian_filter(g, 6 * s) * 6 * s * .5 + .10 * nd.gaussian_filter(g, (0.8 * s, 14 * s)) * 3
    gy, gx = np.gradient(H * s); steep = 1.05
    nz = 1 / np.sqrt(1 + (gx * steep) ** 2 + (gy * steep) ** 2); nx, ny = -gx * steep * nz, -gy * steep * nz
    shine = studio(nx, ny, nz)
    # Hollows are dark: compare each point with the height around it
    hollow = sum(w * np.clip((nd.gaussian_filter(H, a * s) - H) / b, -.4, 1) for a, b, w in ((7, 16, .5), (24, 40, .5), (60, 80, .35)))
    clear = np.clip(1 - 1.25 * np.clip(hollow, 0, 1), .06, 1) * (1 + .35 * np.clip(-hollow, 0, .4))
    drop = nd.shift(nd.gaussian_filter(H, 10 * s), (26 * s, 16 * s), order=1); clear *= 1 - .45 * smooth(drop - H, 8, 70)
    soot = smooth(nd.gaussian_filter(H, 1.6 * s), -22, 34)  # raised metal is worn bright, low metal stays black
    if simple: soot = np.where(H > 8, .45 + .55 * soot, soot * .45)
    metal = (shine * clear * (.05 + .95 * soot ** 1.5))[..., None] * np.array([1.0, .655, .215], np.float32)
    metal += (np.clip(shine - 1.05, 0, None) * clear * soot)[..., None] * np.array([.62, .56, .36], np.float32)
    metal += (np.array([.020, .017, .015], np.float32) * clear[..., None])
    # The fire throws its light on the metal around it
    red = np.array([1.0, .16, .05], np.float32); near = np.exp(-((r.x / 250) ** 2 + ((r.y + 590) / 210) ** 2))[..., None]
    metal += near * red * (.10 + .50 * (np.clip(-ny, 0, 1) * clear)[..., None])
    deep = metal.max(axis=2, keepdims=True); metal *= np.clip(deep / .42, .02, 2.6) ** (.55 if simple else .75)  # blackened: darks sink, edges catch the light
    out = metal
    out = np.clip(out * (1.55 if not simple else 1.75), 0, None); out = out / (1 + .28 * out)  # soft shoulder instead of burnt whites
    rgb = np.clip(np.clip(out, 0, 1) ** (1 / 1.9) * np.array([1.07, .95, .70], np.float32), 0, 1)  # the warm gold of the site's other emblems
    alpha = np.clip(nd.gaussian_filter(body.astype(np.float32), .7) * 1.6 - .3, 0, 1)
    shield = Image.fromarray((np.dstack([rgb, alpha]) * 255 + .5).astype(np.uint8), "RGBA")
    return mount(shield, simple)

def mount(pic, simple):
    """Set the approved logo on the shield: its eye with the Earth inside, its gold cup, and its fire, drawn larger than in the header."""
    n = pic.width; at = lambda u, mid: (u - mid + SPAN / 2) / SPAN * n
    def put(part, width, x, y, ax, ay, shade=0):
        """Width and place in the units of the drawing; (ax, ay) is the point of the picture, from 0 to 1, that lands on (x, y)."""
        w = width / SPAN * n; h = w * part.height / part.width
        part = part.resize((round(w), round(h)), Image.LANCZOS); spot = (round(at(x, CX) - ax * w), round(at(y, CY) - ay * h))
        layer = Image.new("RGBA", pic.size); layer.paste(part, spot)
        if shade:  # what stands forward throws a shadow down and to the right
            dark = layer.getchannel("A").filter(ImageFilter.GaussianBlur(shade / SPAN * n))
            dark = ImageChops.offset(dark, round(10 / SPAN * n), round(22 / SPAN * n))
            dark = ImageChops.multiply(dark, pic.getchannel("A")).point(lambda v: round(v * .82))
            pic.paste(Image.composite(Image.new("RGBA", pic.size, (4, 3, 2, 255)), pic, dark).convert("RGB"), (0, 0), pic.getchannel("A").point(lambda v: 255 if v else 0))
        pic.alpha_composite(layer)
    eye, fire = (Image.open(OUT / "parts" / f"{k}.png").convert("RGBA") for k in ("eye", "flame"))
    wide = 1190 if simple else 1130
    put(eye, wide, 0, -128, .5, 316 / 670, 20)
    scale = 1.98 if simple else 2.1; unit = wide / 908  # one pixel of the logo, in the units of the drawing
    cup = eye.crop((374, 0, 532, 35)); rim = -128 - 290 * unit  # where the cup meets the brow
    # The foot of the flame is cut straight, so it is rounded before the cup covers it
    m = Image.new("L", (fire.width * 4, fire.height * 4)); ImageDraw.Draw(m).rounded_rectangle((0, -400, m.width, m.height), 190, fill=255)
    fire.putalpha(ImageChops.multiply(fire.getchannel("A"), m.resize(fire.size, Image.LANCZOS)))
    halo = Image.new("RGBA", pic.size); glow = Image.new("RGBA", fire.size, (255, 74, 18, 0)); glow.putalpha(fire.getchannel("A"))
    w = fire.width * unit * scale; top = rim - 24 * unit * scale
    size = (round(w / SPAN * n), round(w * fire.height / fire.width / SPAN * n)); spot = (round(at(0, CX) - size[0] * .5), round(at(top + 12 * unit * scale, CY) - size[1]))
    halo.paste(glow.resize(size), spot); a = halo.getchannel("A").filter(ImageFilter.GaussianBlur(44 / SPAN * n)).point(lambda v: round(v * .55))
    halo = Image.new("RGBA", pic.size, (255, 70, 16, 255)); halo.putalpha(a); pic.alpha_composite(halo)
    put(fire, w, 0, top + 12 * unit * scale, .5, 1)
    put(cup, cup.width * unit * scale, 0, rim + 4, .5, 1)
    return pic

def main():
    OUT.mkdir(parents=True, exist_ok=True)
    full, small = light(2048), light(1024, True)
    keep = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
    if keep: full.save(keep / "guardian-2048.png"); small.save(keep / "guardian-small-1024.png")
    for size in (1200, 600): full.resize((size, size), Image.LANCZOS).save(OUT / f"emblem-{size}.webp", quality=88, alpha_quality=90, method=6)
    for size in (192, 96, 48): small.resize((size, size), Image.LANCZOS).save(OUT / f"emblem-{size}.webp", quality=90, alpha_quality=95, method=6)

if __name__ == "__main__": main()
