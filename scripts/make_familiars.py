"""Models the Sanctuary's familiars (assets/sanctuary/familiars/*.bin) from soft solids: a cat standing, a cat sitting, a cat curled up, an owl and a raven.

Every shape is ours, built here from rounded cones and ellipsoids that melt into each other. No model or photograph is copied.
Run after a change, then look at the result in the Sanctuary:  pip install numpy scikit-image fast-simplification  and  python3 scripts/make_familiars.py [walk cat rest owl raven]

A file is one line of JSON (how many corners, faces and feathers, the size of the box) and then:
  corners   3 x uint16 place, 3 x int8 outward, 1 x uint8 how open to the light, 4 x uint8 (belongs to the head, the tail, nose or bill, how long the fur is), 3 x int8 the way the fur lies, 1 x int8 inside of the ear or bare leg
  faces     3 x uint16
  feathers  3 x uint16 place, 3 x int8 outward, 3 x int8 the way it lies, uint8 length, uint8 width, uint8 kind, uint8 head, uint8 chance (14 bytes, then 2 empty)
"""
import json, sys
from pathlib import Path
import numpy as np
from skimage.measure import marching_cubes
import fast_simplification

OUT = Path(__file__).resolve().parent.parent / 'assets/sanctuary/familiars'
V = lambda *a: np.array(a, float)
mask = lambda d: np.clip(.5 - d / .008, 0, 1)  # A patch of another color. Its edge lies where this is one half, so that it stays sharp between the corners.


# Soft solids. p: points (n, 3). Each returns the distance to the surface, negative inside.
def ball(p, c, r, turn=None):
    q = p - V(*c)
    if turn is not None: q = q @ turn
    r = V(*r) if np.ndim(r) else V(r, r, r); k = np.linalg.norm(q / r, axis=1); g = np.linalg.norm(q / r ** 2, axis=1)
    return np.where(g > 1e-9, k * (k - 1) / np.maximum(g, 1e-9), -r.min())

def cone(p, a, b, r1, r2):  # A rounded cone from a to b
    a, b = V(*a), V(*b); ba = b - a; l = ba @ ba; h = np.clip((p - a) @ ba / l, 0, 1); return np.linalg.norm(p - a - h[:, None] * ba, axis=1) - (r1 + (r2 - r1) * h)

def melt(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def carve(a, b, k): h = np.clip(.5 - .5 * (a + b) / k, 0, 1); return a + (-b - a) * h + k * h * (1 - h)
def rx(d): c, s = np.cos(np.radians(d)), np.sin(np.radians(d)); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def ry(d): c, s = np.cos(np.radians(d)), np.sin(np.radians(d)); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def rz(d): c, s = np.cos(np.radians(d)), np.sin(np.radians(d)); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
def curve(pts, n):  # A smooth line through points (Catmull and Rom)
    P = np.array([pts[0], *pts, pts[-1]], float); out = []
    for i in range(1, len(P) - 2):
        for t in np.linspace(0, 1, n, endpoint=False): a, b, c, d = P[i - 1:i + 3]; out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array([*out, P[-2]])
def rope(p, pts, radii, n=6):
    c = curve(pts, n); r = np.interp(np.linspace(0, 1, len(c)), np.linspace(0, 1, len(radii)), radii); d = np.full(len(p), 1e3)
    for i in range(len(c) - 1): d = np.minimum(d, cone(p, c[i], c[i + 1], r[i], r[i + 1]))
    return d


# The head of the cat, looking along +z, its middle at the origin. Used by both cats.
def cat_head(p):
    m = p.copy(); m[:, 0] = np.abs(m[:, 0]); d = ball(m, (0, .002, -.004), (.0445, .0385, .043))
    d = melt(d, ball(m, (.024, -.012, .016), (.0205, .0185, .0205)), .016)  # Cheeks
    d = melt(d, cone(m, (0, .012, .026), (0, -.004, .045), .0145, .0085), .013)  # The bridge of the nose
    d = melt(d, ball(m, (.0085, -.0155, .0445), (.0115, .0092, .0112)), .006)  # Where the whiskers grow
    d = melt(d, ball(m, (0, -.0245, .037), (.0115, .0075, .0105)), .007)  # Chin
    d = melt(d, ball(m, (0, -.0045, .0535), (.0058, .0036, .0035)), .003)  # Nose
    d = carve(d, cone(m, (0, -.0095, .0575), (0, -.0175, .058), .0008, .0008), .0022); d = carve(d, cone(m, (0, -.0178, .0575), (.0115, -.0215, .051), .0007, .0004), .0022)  # Mouth
    d = melt(d, ball(m, (.021, .0215, .0235), (.013, .0055, .011)), .01)  # Brow
    d = carve(d, ball(m, (.0195, .0065, .0415), (.0115, .0092, .0105)), .006)  # Where the eye sits
    return melt(d, cat_ear(p), .008)
def cat_ear(p):
    m = p.copy(); m[:, 0] = np.abs(m[:, 0]); q = (m - V(.0275, .024, -.004)) @ (rz(-17) @ ry(24)); y = q[:, 1]; w = np.clip(1 - y / .049, 0, 1); half = .0215 * w ** .8 + .0012
    shell = np.sqrt((q[:, 0] / half) ** 2 + ((q[:, 2] + .0) / (half * .62)) ** 2); d = (shell - 1) * half * .55; d = np.maximum(d, np.maximum(-y - .012, y - .049))
    return carve(d, ball(q, (0, .012, .0115), (.0150, .032, .0118)), .002)

def cat(p):  # Sitting, the tail around the feet
    m = p.copy(); m[:, 0] = np.abs(m[:, 0])
    d = ball(m, (0, .083, -.052), (.071, .083, .083)); d = melt(d, cone(m, (0, .11, -.042), (0, .2, .012), .068, .05), .04)
    d = melt(d, ball(m, (0, .176, .03), (.044, .062, .04)), .03)  # Chest
    d = melt(d, ball(m, (.032, .17, .022), (.024, .05, .032)), .02)  # Shoulders
    d = melt(d, ball(m, (.056, .062, -.022), (.031, .058, .064), rx(-14)), .014)  # Thighs
    d = melt(d, cone(m, (.066, .016, -.035), (.062, .013, .046), .0145, .0125), .01); d = melt(d, ball(m, (.0615, .0125, .054), (.0155, .0125, .018)), .006)  # Hind feet
    d = melt(d, cone(m, (.028, .15, .036), (.0255, .045, .06), .022, .0128), .016); d = melt(d, cone(m, (.0255, .045, .06), (.0245, .016, .064), .0128, .0125), .006); d = melt(d, ball(m, (.0245, .0125, .073), (.0155, .0122, .02)), .006)  # Forelegs
    for x in (-.0075, 0, .0075): d = carve(d, cone(m, (.0245 + x + .0035, .004, .0955), (.0245 + x + .0035, .017, .088), .0006, .0003), .0022)  # Between the toes
    d = melt(d, cone(m, (0, .2, .012), (0, .262, .034), .049, .038), .03)
    d = melt(d, cat_head(p - CAT_HEAD), .016)
    return melt(d, rope(p, CAT_TAIL, (.017, .0165, .016, .0155, .0145, .013, .009)), .009)
CAT_HEAD = V(0, .301, .05); CAT_TAIL = [(0, .032, -.118), (.062, .02, -.118), (.101, .0165, -.058), (.103, .016, .02), (.071, .0155, .083), (.02, .015, .107), (-.024, .014, .102)]

def walk(p):  # Standing, with four legs apart. familiar.js bends the legs at the joints in WALK, so keep the two the same.
    m = p.copy(); m[:, 0] = np.abs(m[:, 0])
    d = ball(m, (0, .186, .03), (.05, .062, .098)); d = melt(d, cone(m, (0, .184, -.02), (0, .19, -.118), .05, .049), .03)  # Ribs and loin
    d = melt(d, ball(m, (0, .19, -.135), (.05, .054, .056)), .02); d = melt(d, ball(m, (0, .182, .095), (.036, .054, .042)), .025)  # Hips, breast
    d = melt(d, ball(m, (.032, .178, .072), (.022, .055, .036)), .016)  # Shoulders
    d = melt(d, ball(m, (.036, .15, -.13), (.024, .06, .044), rx(-14)), .016)  # Thighs
    f = cone(m, (.036, .165, .07), (.037, .112, .058), .024, .0165); f = melt(f, cone(m, (.037, .112, .058), (.034, .045, .073), .0162, .0112), .008); f = melt(f, cone(m, (.034, .045, .073), (.033, .015, .077), .0112, .0118), .006); f = melt(f, ball(m, (.033, .0122, .087), (.0148, .012, .0195)), .006)
    for x in (-.0075, 0, .0075): f = carve(f, cone(m, (.033 + x, .004, .1085), (.033 + x, .016, .101), .0006, .0003), .0022)
    h = cone(m, (.038, .15, -.125), (.043, .1, -.1), .034, .021); h = melt(h, cone(m, (.043, .1, -.1), (.042, .052, -.16), .0195, .0098), .01); h = melt(h, cone(m, (.042, .052, -.16), (.041, .015, -.146), .0098, .0112), .006); h = melt(h, ball(m, (.041, .0122, -.134), (.0145, .012, .0205)), .006)
    d = melt(d, f, .012); d = melt(d, h, .012)
    d = melt(d, cone(m, (0, .212, .1), WALK_HEAD * V(1, 1, 1) + V(0, -.022, -.03), .044, .036), .03)
    d = melt(d, cat_head(p - WALK_HEAD), .016)
    return melt(d, rope(p, WALK_TAIL, (.0185, .0172, .016, .0152, .0145, .0135, .0095)), .014)
WALK_HEAD = V(0, .292, .182); WALK_TAIL = [(0, .218, -.172), (0, .212, -.225), (0, .182, -.272), (0, .148, -.312), (0, .13, -.36), (0, .142, -.408), (0, .172, -.438)]

def rest(p):  # Curled up asleep, the chin on the tail
    a = np.linspace(-2.35, 1.75, 26); d = np.full(len(p), 1e3)
    for i in range(25):
        f = lambda t: (V(np.sin(t) * .092, .056 + .006 * np.sin((t + 2.3) / 4 * np.pi), -np.cos(t) * .082 + .0), .047 + .017 * np.sin(np.clip((t + 2.6) / 4.4, 0, 1) * np.pi) ** .8); (u, r), (v, s) = f(a[i]), f(a[i + 1]); d = np.minimum(d, cone(p, u, v, r, s))
    d = melt(d, ball(p, (0, .048, 0), (.075, .043, .07)), .03)
    d = melt(d, ball(p, (-.088, .058, .03), (.043, .05, .058), ry(18)), .02)  # Thigh
    d = melt(d, cone(p, (-.082, .015, .075), (-.012, .013, .112), .0145, .013), .012)  # A hind foot
    d = melt(d, ball(p, (.088, .062, .02), (.038, .046, .045)), .02)  # Shoulder
    d = melt(d, cone(p, (.092, .05, .045), (.062, .05, .072), .04, .034), .02)
    d = melt(d, cone(p, (.1, .018, .07), (.03, .0135, .125), .015, .0125), .01)  # A paw
    d = melt(d, cat_head((p - REST_HEAD) @ REST_TURN), .012)
    return melt(d, rope(p, REST_TAIL, (.017, .0165, .016, .0155, .014, .009)), .008)
REST_HEAD = V(.04, .064, .096); REST_TURN = ry(-24) @ rx(16) @ rz(-14)
REST_TAIL = [(-.11, .025, -.01), (-.142, .018, .045), (-.118, .017, .105), (-.055, .0165, .143), (.018, .0155, .152), (.07, .0145, .14)]

def toes(d, p, x, z, y=.0, size=1):  # Three toes forward and one back, around a perch
    for a, l in ((-22, .03), (0, .034), (22, .03), (180, .024)):
        s, c = np.sin(np.radians(a)), np.cos(np.radians(a)); j = V(x + s * l * .55 * size, y + .0085 * size, z + c * l * .55 * size); e = V(x + s * l * size, y - .002, z + c * l * size); f = V(x + s * (l + .007) * size, y - .013 * size, z + c * (l + .007) * size)
        d = melt(d, cone(p, (x, y + .009 * size, z), j, .0062 * size, .0055 * size), .003); d = melt(d, cone(p, j, e, .0055 * size, .0047 * size), .002); d = melt(d, cone(p, e, f, .0032 * size, .0006), .001)
    return d

def owl(p):
    m = p.copy(); m[:, 0] = np.abs(m[:, 0]); d = ball(m, (0, .152, -.004), (.074, .112, .07)); d = melt(d, ball(m, (0, .185, .012), (.07, .075, .062)), .03)
    d = melt(d, ball(m, (0, .295, .002), (.0735, .06, .062)), .035); d = melt(d, ball(m, (.012, .331, .0), (.046, .027, .04)), .02)
    d = carve(d, ball(m, (.030, .293, .088), (.0315, .035, .032)), .008)  # The two dishes of the face
    d = melt(d, cone(m, (0, .325, .053), (0, .29, .062), .007, .006), .006)
    d = melt(d, ball(m, (.03, .045, .008), (.026, .04, .03)), .015)
    beak = np.minimum(cone(m, (0, .297, .062), (0, .284, .0775), .0082, .0066), cone(m, (0, .284, .0775), (0, .2645, .0745), .0066, .0012)); d = melt(d, beak, .002)
    return melt(d, toes(np.full(len(p), 1e3), m, .03, .012, 0, 1), .004)

def raven(p):
    m = p.copy(); m[:, 0] = np.abs(m[:, 0]); d = ball(m, (0, .158, -.028), (.06, .062, .115), rx(-38)); d = melt(d, ball(m, (0, .19, .02), (.055, .062, .055)), .03)
    d = melt(d, cone(m, (0, .215, .025), (0, .268, .052), .049, .036), .03); d = melt(d, ball(m, (0, .287, .062), (.031, .0285, .039)), .02)
    d = melt(d, ball(m, (0, .255, .062), (.026, .03, .026)), .015)
    top = rope(p, [(0, .2865, .088), (0, .286, .112), (0, .2805, .138), (0, .266, .158)], (.0135, .0125, .0095, .0012)); low = rope(p, [(0, .2745, .085), (0, .2715, .11), (0, .268, .141)], (.0095, .0078, .0022)); bill = np.minimum(top, low)
    flat = np.abs(p[:, 0]); d = melt(d, np.maximum(bill, flat - .0098), .004); d = carve(d, rope(p, [(.0, .2785, .085), (0, .2768, .112), (0, .271, .146)], (.012, .012, .012)) + 0.0114, .0012)
    d = melt(d, cone(m, (.028, .115, -.016), (.03, .058, -.004), .026, .0105), .018); d = melt(d, cone(m, (.03, .058, -.004), (.031, .012, .004), .0062, .0056), .006)
    return melt(d, toes(np.full(len(p), 1e3), m, .031, .004, 0, 1.12), .003)


def surface(f, lo, hi, step, faces):
    n = [int(np.ceil((b - a) / step)) + 1 for a, b in zip(lo, hi)]; g = np.meshgrid(*[a + np.arange(k) * step for a, k in zip(lo, n)], indexing='ij'); p = np.stack([q.ravel() for q in g], 1); d = np.concatenate([f(c) for c in np.array_split(p, max(1, len(p) // 400000))]).reshape(n)
    v, t, *_ = marching_cubes(d, 0, spacing=(step,) * 3); v = v + V(*lo); t = t[:, ::-1]
    v, t = fast_simplification.simplify(v.astype(np.float32), t.astype(np.int32), target_count=faces, agg=4); v = v.astype(float); e = .0006
    for _ in range(2): v -= (f(v) * 1.0)[:, None] * grad(f, v, e)  # Back onto the true surface
    g = grad(f, v, e); a = v[t]; nn = np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]); bad = (nn * g[t].mean(1)).sum(1) < 0
    if bad.mean() > .5: t = t[:, ::-1]
    return v, t, g
def grad(f, v, e):
    g = np.stack([f(v + e * np.eye(3)[i]) - f(v - e * np.eye(3)[i]) for i in range(3)], 1); return g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-9)
def open_(f, v, n):  # How open each corner is to the light around it
    o = np.zeros(len(v)); far = (.006, .014, .03, .055)
    for r in far: o += np.clip(f(v + n * r) / r, 0, 1) / len(far)
    return o
ease = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def lie(n, d): return unit(d - (d * n).sum(1, keepdims=True) * n)  # A direction, laid along the surface

def save(name, v, t, n, o, head, tail, a, b, fur, comb, plumes, **more):
    lo, hi = v.min(0), v.max(0)
    if len(plumes): lo, hi = np.minimum(lo, plumes[:, :3].min(0)), np.maximum(hi, plumes[:, :3].max(0))
    size = hi - lo; q = lambda x: np.round((x - lo) / size * 65535).astype('<u2'); s8 = lambda x: np.round(np.clip(x, -1, 1) * 127).astype('i1'); u8 = lambda x: np.round(np.clip(x, 0, 1) * 255).astype('u1')
    c = np.zeros(len(v), dtype=[('p', '<u2', 3), ('n', 'i1', 3), ('o', 'u1'), ('k', 'u1', 4), ('c', 'i1', 4)]); c['p'], c['n'], c['o'] = q(v), s8(n), u8(o); c['k'][:, 0], c['k'][:, 1], c['k'][:, 2], c['k'][:, 3] = u8(head), u8(tail), u8(a), u8(fur); c['c'][:, :3] = s8(comb); c['c'][:, 3] = s8(b)
    f = np.zeros(len(plumes), dtype=[('p', '<u2', 3), ('n', 'i1', 3), ('d', 'i1', 3), ('s', 'u1', 2), ('k', 'u1', 2)])
    if len(plumes): f['p'], f['n'], f['d'] = q(plumes[:, :3]), s8(plumes[:, 3:6]), s8(plumes[:, 6:9]); f['s'] = np.round(np.clip(plumes[:, 9:11] / .3, 0, 1) * 255); f['k'][:, 0] = plumes[:, 11]; f['k'][:, 1] = u8(plumes[:, 12])
    h = json.dumps(dict(corners=len(v), faces=len(t), feathers=len(f), lo=[round(float(x), 5) for x in lo], size=[round(float(x), 5) for x in size], **more), separators=(',', ':')); h += ' ' * (-(len(h) + 1) % 4)
    OUT.mkdir(parents=True, exist_ok=True); b = h.encode() + b'\n' + c.tobytes() + f.tobytes() + t.astype('<u2').tobytes(); (OUT / f'{name}.bin').write_bytes(b)
    import gzip; print(name, len(v), 'corners', len(t), 'faces', len(f), 'feathers', len(b) // 1024, 'KB,', len(gzip.compress(b)) // 1024, 'KB as sent')


def make_cat(name, f, box, head_at, turn, tail, eyes):
    v, t, n = surface(f, *box, .0021, 15000); o = open_(f, v, n); q = (v - head_at) @ turn; near = cat_head(q)
    front = q[:, 2]; head = ease(-near, -.02, .004) * (ease(v[:, 1], .235, .275) if name == 'cat' else ease(v[:, 2] * .8 + v[:, 1] * .6, .236, .282)) if name != 'rest' else np.zeros(len(v))
    c = curve(tail, 12); far = np.stack([np.linalg.norm(v - x, axis=1) for x in c], 1); at = far.argmin(1) / (len(c) - 1); on = ease(far.min(1), .021, .0165) * (at > .02); tl = on * at
    m = np.abs(q[:, 0]); nose = ball(np.stack([m, q[:, 1], q[:, 2]], 1), (0, -.0042, .0555), (.0056, .0036, .006)); e = (np.stack([m, q[:, 1], q[:, 2]], 1) - V(.0275, .024, -.004)) @ (rz(-17) @ ry(24)); inner = ball(e, (0, .012, .0115), (.0150, .032, .0118)) - .0006; inner = np.where(near < .004, np.maximum(inner, .003 - e[:, 1]), .02)
    down = np.tile(V(0, -1, -.12), (len(v), 1)); fc = q - V(0, -.004, .056); fc = (unit(fc) * V(1, 1, 1) + V(0, 0, -.6)) @ turn.T; comb = down * (1 - head[:, None]) + fc * head[:, None]
    if name == 'walk': comb = np.where(v[:, 1:2] > .11, V(0, -.35, -1), down) * (1 - head[:, None]) + fc * head[:, None]  # Along the back, and down the legs
    if name == 'rest': w = ease(-near, -.012, .002)[:, None]; way = np.stack([-v[:, 2], np.full(len(v), -.03), v[:, 0]], 1); comb = unit(way) * (1 - w) + fc * w
    dt = np.gradient(c, axis=0)[far.argmin(1)]; comb = np.where(on[:, None] > .5, dt * 60, comb); comb = lie(n, comb)
    fur = np.full(len(v), .62); fur = np.where(near < .006, .3 - .22 * ease(front, .02, .05), fur); fur = np.where((v[:, 1] < .035) & (on < .3), .22, fur); fur = np.where(on > .5, .55, fur)
    if name == 'walk': fur = np.where((v[:, 1] < .1) & (on < .3), .22 + .3 * ease(v[:, 1], .05, .1), fur)
    if name == 'cat': fur += .3 * ease(-np.abs(v[:, 1] - .2), -.06, 0) * (v[:, 2] > .03)
    fur[(nose < .0004) | (inner < 0)] = .02; fur = np.where((e[:, 1] > .012) & (near < .004) & (m > .012) & (inner > 0), .12, fur)
    save(name, v, t, n, o, head, tl, mask(nose), mask(inner), fur, comb, np.zeros((0, 13)), pivot=[round(float(x), 5) for x in head_at], turn=[round(float(x), 5) for x in turn.ravel()], eyes=eyes)


rng = np.random.default_rng(7)
def spread(v, t, n, gap, ok):  # Points over the surface, no two nearer than gap(point)
    a = v[t]; area = np.linalg.norm(np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]), axis=1); i = rng.choice(len(t), 60000, p=area / area.sum()); u = rng.random((60000, 2)); u = np.where(u.sum(1, keepdims=True) > 1, 1 - u, u); w = np.stack([1 - u.sum(1), u[:, 0], u[:, 1]], 1)[:, :, None]; p = (a[i] * w).sum(1); m = unit((n[t][i] * w).sum(1)); keep = ok(p); p, m = p[keep], m[keep]; g = gap(p); cell = {}; out = []
    for k in range(len(p)):
        c = tuple((p[k] // .02).astype(int)); near = [j for x in (-1, 0, 1) for y in (-1, 0, 1) for z in (-1, 0, 1) for j in cell.get((c[0] + x, c[1] + y, c[2] + z), ())]
        if near and (np.linalg.norm(p[near] - p[k], axis=1) < g[k]).any(): continue
        cell.setdefault(c, []).append(k); out.append(k)
    return p[out], m[out]
BODY, FACE, WING, TAIL, HACKLE, COVER = 0, 1, 2, 3, 4, 5  # Kinds of feather
def row(p, n, d, l, w, k, h): m = len(p); full = lambda x: np.broadcast_to(np.asarray(x, float), (m,)); return np.column_stack([p, unit(n), unit(d), full(l), full(w), full(k), full(h)])
def both(r): m = r.copy(); m[:, 0] *= -1; m[:, 3] *= -1; m[:, 6] *= -1; return np.vstack([r, m])

def fold(shoulder, wrist, tip, out, count, long, wide, kind, lift):  # A row of long feathers that lie over each other, from the shoulder down to the tip
    r = []
    for i in range(count):
        k = i / (count - 1); a = shoulder + (wrist - shoulder) * k; e = tip + (V(0, 1, 0) * .0) + (wrist - tip) * (.42 * (1 - k)); d = e - a; r.append([*a + out * (lift + .0012 * i), *(out + V(0, 0, .0)), *unit(d), long[0] + (long[1] - long[0]) * k, wide, kind, 0])
    r = np.array(r, float); r[:, 3:6] = lie(r[:, 6:9], r[:, 3:6]); return r

def make_owl():
    f = owl; v, t, n = surface(f, (-.1, -.02, -.1), (.1, .37, .11), .0023, 7000); o = open_(f, v, n); head = ease(v[:, 1], .232, .262); m = np.abs(v[:, 0])
    mm = np.stack([m, v[:, 1], v[:, 2]], 1); bk = np.minimum(cone(mm, (0, .294, .066), (0, .284, .0775), .0082, .0066), cone(mm, (0, .284, .0775), (0, .2645, .0745), .0066, .0012)) - .0007; claw = v[:, 1] - .0065
    comb = lie(n, np.tile(V(0, -1, -.1), (len(v), 1)))
    dish = lambda p, k=1: (p[:, 2] > .02) & (((np.abs(p[:, 0]) - .027) / (.036 * k)) ** 2 + ((p[:, 1] - .292) / (.0405 * k)) ** 2 < 1); ok = lambda p: (p[:, 1] > .022) & ~dish(p, .97)
    q, qn = spread(v, t, n, lambda p: np.where(p[:, 1] > .25, .0062, .0093), ok); hd = ease(q[:, 1], .232, .262); c = V(0, .292, .06); away = q - c; hw = ease(q[:, 1], .24, .27)[:, None]; d = np.tile(V(0, -1, -.12), (len(q), 1)) * (1 - hw) + (unit(away) + V(0, -.25, -.9)) * hw; d = lie(qn, d)
    long = np.where(q[:, 1] > .25, .0165, .031) * (.85 + .3 * rng.random(len(q))); leg = q[:, 1] < .075; long[leg] = .02; a = row(q, qn, d, long, long * np.where(q[:, 1] > .25, .62, .56), BODY, hd)
    # Inside the face: small pale feathers that run outward from each eye
    fp, fn = spread(v, t, n, lambda p: np.full(len(p), .0036), lambda p: dish(p) & ((np.abs(p[:, 0]) > .0105) | (p[:, 1] > .312)) & (np.minimum(cone(np.abs(p) * V(1, 0, 0) + p * V(0, 1, 1), (0, .2965, .064), (0, .262, .074), .0098, .0075), np.linalg.norm(np.abs(p) * V(1, 0, 0) + p * V(0, 1, 1) - V(.0265, .296, .0555), axis=1) - .0118) > 0)); fd = lie(fn, fp - np.stack([np.sign(fp[:, 0]) * .0265, np.full(len(fp), .296), np.full(len(fp), .05)], 1)); a = np.vstack([a, row(fp, fn, fd, .0115, .0052, FACE, 1)])
    # The fringe of stiff small feathers around the face
    r = []
    for s in (-1, 1):
        for i in range(34):
            k = i / 33 * 2 * np.pi; x, y = .027 + np.cos(k) * .036, .292 + np.sin(k) * .0405
            if x < .009: continue
            r.append([s * x, y, .0, s * np.cos(k), np.sin(k)])
    r = np.array(r); z = np.array([max((zz for zz in np.arange(.09, 0, -.0008) if f(np.array([[x, y, zz]]))[0] < 0), default=.03) for x, y in r[:, :2]]); rim = np.column_stack([r[:, 0], r[:, 1], z]); rd = np.column_stack([r[:, 3], r[:, 4], np.full(len(r), -.75)]); rn = np.column_stack([r[:, 3] * .75, r[:, 4] * .75, np.ones(len(r))]); a = np.vstack([a, row(rim, rn, rd, .0155, .0085, HACKLE, 1)])
    # Wings folded along the sides, the tail behind
    out = unit(V(.92, .0, .0)); w = np.vstack([fold(V(.066, .215, .012), V(.076, .115, .006), V(.03, .0, -.064), unit(V(.9, .1, .12)), 9, (.10, .135), .031, WING, .004), fold(V(.062, .225, .02), V(.074, .15, .026), V(.052, .06, -.045), unit(V(.92, .1, .3)), 7, (.062, .082), .029, COVER, .010), fold(V(.058, .232, .022), V(.073, .185, .034), V(.066, .115, -.02), unit(V(.92, .15, .34)), 6, (.042, .05), .025, COVER, .013)])
    tail = np.array([[x * .6, .075, -.062 - .002 * abs(i - 2), x * 2.2, .25, -1, x * 1.4, -1, -.16, .125, .034, TAIL, 0] for i, x in enumerate((-.03, -.018, -.006, .006, .018, .03))]); tail = np.column_stack([tail[:, :3], unit(tail[:, 3:6]), unit(tail[:, 6:9]), tail[:, 9:]])
    save('owl', v, t, n, o, head, head * 0, mask(bk), mask(claw), np.zeros(len(v)), comb, np.vstack([a, both(w), tail]), pivot=[0, .25, 0], turn=[1, 0, 0, 0, 1, 0, 0, 0, 1], eyes=[.0265, .296, .0555, .0125])

def make_raven():
    f = raven; v, t, n = surface(f, (-.1, -.03, -.16), (.1, .33, .17), .002, 9000); o = open_(f, v, n); head = ease(v[:, 1] + v[:, 2] * .5, .245, .29); bill = np.where(v[:, 1] > .25, .0965 - v[:, 2], .02); leg = v[:, 1] - .06; comb = lie(n, np.tile(V(0, -.75, -1), (len(v), 1)))
    ok = lambda p: ~((p[:, 2] > .094) & (p[:, 1] > .25)) & (p[:, 1] > .062) & (cone(np.abs(p) * V(1, 0, 0) + p * V(0, 1, 1), (.027, .2935, .0775), (.025, .2985, .0905), .0082, .005) > 0)
    q, qn = spread(v, t, n, lambda p: np.where(p[:, 1] + p[:, 2] * .5 > .27, .0052, .0092), ok); hd = ease(q[:, 1] + q[:, 2] * .5, .245, .29); top = hd > .5; d = np.where(top[:, None], np.tile(V(0, -.5, -1), (len(q), 1)), np.tile(V(0, -.85, -.8), (len(q), 1))); d[q[:, 2] > .03] += V(0, -.6, .35); d = lie(qn, d)
    long = np.where(top, .0145, .032) * (.85 + .3 * rng.random(len(q))); long[q[:, 1] < .09] = .022; kind = np.full(len(q), BODY); throat = (q[:, 2] > .045) & (q[:, 1] < .272) & (q[:, 1] > .195); kind[throat] = HACKLE; long[throat] = .034; width = long * np.where(throat, .28, .56); a = row(q, qn, d, long, width, kind, hd)
    out = unit(V(.95, .25, .0)); w = np.vstack([fold(V(.05, .2, .03), V(.064, .135, .012), V(.012, .035, -.25), out, 11, (.16, .285), .03, WING, .004), fold(V(.047, .212, .035), V(.064, .16, .03), V(.045, .1, -.13), unit(V(.95, .3, .1)), 8, (.09, .115), .03, COVER, .010), fold(V(.043, .222, .035), V(.062, .185, .038), V(.055, .14, -.07), unit(V(.95, .35, .15)), 7, (.05, .062), .026, COVER, .014)])
    tail = []
    for i in range(9): x = (i - 4) / 4; tail.append([x * .016, .098 - .002 * abs(x), -.112, x * .4, 1, -.55, x * .22, -.5, -1, .185 - .05 * abs(x) ** 1.3, .034, TAIL, 0])
    tail = np.array(tail, float); tail = np.column_stack([tail[:, :3], unit(tail[:, 3:6]), unit(tail[:, 6:9]), tail[:, 9:]]); tail[:, 3:6] = lie(tail[:, 6:9], tail[:, 3:6])
    save('raven', v, t, n, o, head, head * 0, mask(bill), mask(leg), np.zeros(len(v)), comb, np.vstack([a, both(w), tail]), pivot=[0, .25, .04], turn=[1, 0, 0, 0, 1, 0, 0, 0, 1], eyes=[.0262, .2935, .0775, .0068])


MAKE = dict(walk=lambda: make_cat('walk', walk, ((-.09, -.01, -.47), (.09, .39, .27)), WALK_HEAD, np.eye(3), WALK_TAIL, [.0192, .0065, .0315, .0118]), cat=lambda: make_cat('cat', cat, ((-.13, -.01, -.16), (.13, .39, .14)), CAT_HEAD, np.eye(3), CAT_TAIL, [.0192, .0065, .0315, .0118]), rest=lambda: make_cat('rest', rest, ((-.18, -.01, -.17), (.18, .16, .19)), REST_HEAD, REST_TURN, REST_TAIL, [.0192, .0065, .0315, .0118]), owl=make_owl, raven=make_raven)
for k in sys.argv[1:] or MAKE: MAKE[k]()
