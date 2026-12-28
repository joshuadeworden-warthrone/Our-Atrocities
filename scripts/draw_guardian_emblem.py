"""Sculpt the Guardians of History emblem and save its pictures.

    python3 scripts/draw_guardian_emblem.py            (needs numpy, scipy and pillow; about half a minute)
The emblem is an original drawing: a shield that holds the site's golden eye, the Earth engraved inside it, the eternal flame above and an open
book below. It is built as a height map from the shapes below, then lit like blackened gold, so every size comes from one design.
Two versions are made. The full one is for large use. The small one drops the engraving that would turn to noise under about 100 pixels.
"""
import math, pathlib, re, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "img" / "guardians"
CX, CY, SPAN = 0, -40, 1900  # what the square picture shows, in the units the shapes are drawn in

# The left half of each shape is drawn and mirrored, so the emblem is exactly symmetrical. The flame is not: a flame leans.
SHIELD = "M0,-640 C-90,-640 -170,-655 -250,-690 C-370,-740 -500,-735 -640,-690 C-655,-560 -668,-430 -662,-290 C-645,190 -420,560 0,860"
EYE_OUT = "M0,-420 C-190,-420 -290,-330 -385,-240 C-440,-190 -490,-155 -560,-130 C-490,-105 -440,-60 -385,-5 C-300,85 -220,140 -120,165 C-60,180 -25,195 0,240"
EYE_IN = "M0,-352 C-165,-352 -255,-272 -335,-200 C-370,-168 -400,-148 -432,-130 C-400,-110 -370,-85 -335,-55 C-255,25 -165,100 0,100"
BOOK = "M0,352 C-50,310 -140,302 -214,326 L-214,496 C-140,474 -50,482 0,522"
CUP = "M0,-398 L-70,-398 C-74,-420 -100,-430 -112,-452 L0,-452"
FLAMES = [  # back to front: outline, how far forward it stands
    ("M-20,-440 C-120,-446 -168,-520 -150,-606 C-140,-656 -104,-690 -106,-752 C-70,-730 -56,-694 -62,-650 C-20,-700 26,-770 -4,-930 C96,-868 128,-770 104,-684 C124,-700 134,-724 132,-752 C176,-690 186,-600 160,-534 C138,-474 80,-438 -20,-440Z", 0),
    ("M-6,-440 C-84,-442 -118,-500 -104,-566 C-94,-612 -52,-640 -40,-700 C-6,-664 -8,-624 -20,-592 C24,-622 58,-672 48,-756 C108,-690 126,-602 104,-530 C90,-474 52,-440 -6,-440Z", 12),
    ("M2,-440 C-52,-442 -70,-486 -56,-530 C-44,-566 -12,-582 0,-632 C44,-588 66,-534 52,-488 C44,-458 26,-440 2,-440Z", 22),
]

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

def earth(r, R, cy, lon=-32, lat=12):
    """Land and grid lines of the Earth seen from space, on a disc of radius R."""
    sea = Image.open(ROOT / "assets/img/earth-water.png").convert("L").resize((3200, 1600), Image.BICUBIC)
    sea = np.asarray(sea, np.float32) / 255
    X, Y = r.x / R, -(r.y - cy) / R; rr = X * X + Y * Y; on = rr < 1
    Z = np.sqrt(np.clip(1 - rr, 0, 1)); f, l = math.radians(lat), math.radians(lon)
    phi = np.arcsin(np.clip(Y * math.cos(f) + Z * math.sin(f), -1, 1))
    lam = l + np.arctan2(X, Z * math.cos(f) - Y * math.sin(f))
    u = ((np.degrees(lam) + 180) % 360) / 360 * 3199; v = (90 - np.degrees(phi)) / 180 * 1599
    land = 1 - nd.map_coordinates(sea, [v, u], order=1, mode="grid-wrap")
    grid = np.minimum(np.abs((np.degrees(lam) + 7.5) % 15 - 7.5) * np.cos(phi), np.abs((np.degrees(phi) + 7.5) % 15 - 7.5))
    return on, Z, np.where(on, land, 0), grid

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
    # The eye
    o, n = r.mask(both(EYE_OUT)), r.mask(both(EYE_IN)); band = o & ~n; b = r.depth(band)
    lift = 62 * dome(b, 34)
    if not simple: lift -= 9 * bump(b, 17, 5)
    H = np.where(band, np.maximum(H, 0) + lift, H)
    H = np.where(n, -26, H)
    # The iris and the Earth
    ey, R = -128, 188; rad = np.hypot(r.x, r.y - ey)
    H = np.where(rad < R + 40, -26 + 66 * bump(rad, R + 21, 19) , H)
    if not simple:
        t = np.arctan2(r.x, r.y - ey); H += 5 * (np.cos(t * 72) > .2) * (np.abs(rad - R - 21) < 9)
    on, Z, land, grid = earth(r, R, ey)
    land = nd.gaussian_filter(land, r.k * (3 if simple else 1.1))
    if r.simple: ball = 100 * Z + 16 * land
    else: ball = 100 * Z + 10 * smooth(land, .3, .7) - 2.6 * np.clip(1 - grid / .8, 0, 1) * (land < .5)
    H = np.where(on, -20 + ball, H)
    # The bowl of the flame
    c = r.mask(both(CUP)); H = np.where(c, 74 + 26 * dome(r.depth(c), 22), H)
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
    # The flame
    F = np.zeros_like(H); fire = np.zeros_like(shield); layer = np.zeros_like(H)
    for i, (path, up) in enumerate(FLAMES):
        m = r.mask(points(path)); w = r.depth(m)
        F = np.where(m, 78 + up * 2.2 + 58 * dome(w, 44), F); fire |= m; layer = np.where(m, i + 1, layer)
    fire &= ~c; H = np.where(fire, F, H)
    body = shield | fire | c
    return r, H, body, fire, layer, on, land

def studio(nx, ny, nz):
    """What a polished surface facing this way reflects: a large soft light above left, a strip at the right, a dark floor."""
    rx, ry, rz = 2 * nz * nx, 2 * nz * ny, 2 * nz * nz - 1
    spot = lambda x, y, z, p: np.clip((rx * x + ry * y + rz * z) / math.sqrt(x*x + y*y + z*z), 0, 1) ** p
    sky = .10 + .34 * smooth(-ry, -.55, .95)
    return sky + 1.15 * spot(-.55, -.75, .55, 7) + 1.5 * spot(-.4, -.62, .72, 46) + .42 * spot(.95, -.05, .25, 9) + .16 * spot(.1, .95, .3, 8)

def light(size, simple=False, seed=1914):
    r, H, body, fire, layer, globe, land = sculpt(size, simple); s = r.k
    H = nd.gaussian_filter(H, .9 * s + .35)
    rng = np.random.default_rng(seed)
    if not simple:  # hammered and brushed, never perfectly smooth
        g = rng.standard_normal(H.shape).astype(np.float32)
        H = H + .9 * nd.gaussian_filter(g, 6 * s) * 6 * s * .5 + .10 * nd.gaussian_filter(g, (0.8 * s, 14 * s)) * 3 * (~fire)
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
    sea = globe & (land < .5); metal[sea] *= .42 if not simple else .30
    # The flame is red glass, lit from its root
    heat = np.clip((r.y + 930) / 500, 0, 1); tone = np.clip(.08 + .20 * (layer - 1) + .62 * (heat - .52), 0, 1)[..., None]
    stops = np.array([[.16, .003, .006], [.52, .012, .010], [.92, .10, .015], [1.0, .42, .07]], np.float32)
    j = np.clip(tone * 3, 0, 2.999); a = j.astype(int)[..., 0]; t = j - a[..., None]
    glass = stops[a] * (1 - t) + stops[np.minimum(a + 1, 3)] * t
    glass = glass * (.42 + .5 * nz + .35 * shine)[..., None] + (np.clip(shine - .95, 0, 1) * .55)[..., None]
    glow = lambda q: nd.zoom(nd.gaussian_filter(nd.zoom(fire.astype(np.float32), .25, order=1), q * s / 4), H.shape[0] / round(H.shape[0] * .25), order=1)[:size, :size]
    red = np.array([1.0, .13, .05], np.float32); near = glow(90)[..., None]
    metal += near * red * (.10 + .55 * (np.clip(-ny, 0, 1) * clear)[..., None])
    deep = metal.max(axis=2, keepdims=True); metal *= np.clip(deep / .42, .02, 2.6) ** (.55 if simple else .75)  # blackened: darks sink, edges catch the light
    out = np.where(fire[..., None], glass, metal)
    out = np.clip(out * (1.55 if not simple else 1.75), 0, None); out = out / (1 + .28 * out)  # soft shoulder instead of burnt whites
    rgb = np.clip(out, 0, 1) ** (1 / 1.9)
    alpha = np.clip(nd.gaussian_filter(body.astype(np.float32), .7) * 1.6 - .3, 0, 1)
    return Image.fromarray((np.dstack([rgb, alpha]) * 255 + .5).astype(np.uint8), "RGBA")

def ground(w, h, cx, cy, r, warm=1.0):
    """Black stone with a low red light behind the emblem."""
    y, x = np.mgrid[0:h, 0:w].astype(np.float32); q = np.hypot(x - cx, (y - cy) * .92) / r
    lit = np.exp(-q * q * 1.6)[..., None] * np.array([.030, .0036, .002], np.float32) * warm + np.exp(-q * q * 5)[..., None] * np.array([.040, .008, .003], np.float32) * warm
    noise = np.random.default_rng(7).standard_normal((h, w)).astype(np.float32); stone = nd.gaussian_filter(noise, 2.2) * 2.2 + nd.gaussian_filter(noise, 26) * 22
    base = np.array([.0040, .0034, .0030], np.float32) * (1 + .35 * stone[..., None])
    rgb = np.clip(base + lit * (1 + .10 * stone[..., None]), 0, 1) ** (1 / 2.2) + noise[..., None] * .004  # the grain keeps the dark from banding
    return Image.fromarray((np.clip(rgb, 0, 1) * 255 + .5).astype(np.uint8))

def put(back, im, size, cx, cy):
    im = im.resize((size, size), Image.LANCZOS); soft = Image.new("RGBA", back.size); soft.paste((0, 0, 0, 190), (int(cx - size / 2), int(cy - size / 2 + size * .02)), im.getchannel("A"))
    small = soft.resize((back.width // 8, back.height // 8)); arr = nd.gaussian_filter(np.asarray(small.getchannel("A"), np.float32), size / 260)
    shade = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)).resize(back.size, Image.BICUBIC); back.paste((0, 0, 0), (0, 0), shade)
    back.paste(im, (int(cx - size / 2), int(cy - size / 2)), im); return back

def artwork(full):
    full.resize((1024, 1024), Image.LANCZOS).save(OUT / "emblem.png")
    badge = put(ground(1024, 1024, 512, 480, 520), full, 860, 512, 512); badge.save(OUT / "badge.png"); badge.resize((800, 800), Image.LANCZOS).save(OUT / "badge.webp", quality=84, method=6)
    for name, w, h in (("desktop", 3840, 2160), ("phone", 1440, 3120)):
        wide = w > h
        size = int(h * .80) if wide else int(w * 1.02)
        shield = put(ground(w, h, w / 2, h * .46, h * .62 if wide else w * .95), full, size, w / 2, h * .5 if wide else h * .56)
        big = int(h * 1.36) if wide else int(w * 2.1)
        k = full.resize((big, big), Image.LANCZOS) if big != full.width else full
        close = ground(w, h, w * .5, h * .4, h * .7 if wide else w); cy = h * .6 + big * .046 if wide else h * .60
        close = put(close, k, big, w / 2, cy); a = np.asarray(close, np.float32); yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
        d = np.hypot((xx - w / 2) / (w * (.62 if wide else .78)), (yy - h * (.46 if wide else .5)) / (h * (.72 if wide else .50))); close = Image.fromarray((a * np.clip(1.12 - d ** 2.4, .02, 1)[..., None]).astype(np.uint8))
        for key, im in (("shield", shield), ("eye", close)):
            im.save(OUT / f"{key}-{name}.jpg", quality=86, progressive=True)
            if wide: im.resize((800, 450), Image.LANCZOS).save(OUT / f"{key}-preview.webp", quality=82, method=6)

def main():
    OUT.mkdir(parents=True, exist_ok=True)
    full, small = light(2048), light(1024, True)
    keep = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
    if keep: full.save(keep / "guardian-2048.png"); small.save(keep / "guardian-small-1024.png")
    artwork(full)
    for size in (1200, 600): full.resize((size, size), Image.LANCZOS).save(OUT / f"emblem-{size}.webp", quality=88, alpha_quality=90, method=6)
    for size in (192, 96, 48): small.resize((size, size), Image.LANCZOS).save(OUT / f"emblem-{size}.webp", quality=90, alpha_quality=95, method=6)

if __name__ == "__main__": main()
