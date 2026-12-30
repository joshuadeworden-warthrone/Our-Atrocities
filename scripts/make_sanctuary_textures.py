"""Draw the stone, wood, bark and ground that the Sanctuary's rooms are made of: assets/sanctuary/*.webp. Each has a color picture and a "-n" picture that tells the light which way the surface faces. All are our own work and repeat without a seam. Needs numpy and Pillow. Run by hand.

The pictures of 1024 pixels also come in half the size ("-half"), for phones and slow lines. With the word half, the script makes only those, from the pictures that are there."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

OUT, N = Path(__file__).resolve().parent.parent / "assets" / "sanctuary", 1024
f = np.fft.fftfreq(N) * N
FX, FY = np.meshgrid(f, f)
yy, xx = np.mgrid[0:N, 0:N] / N

HALF = ("stone", "floor", "plaster", "wood")  # the same list is in assets/js/sanctuary/scene.js
def half(name):
    for suffix, quality in (("", 80), ("-n", 72)):
        path = OUT / f"{name}{suffix}-half.webp"
        with Image.open(OUT / f"{name}{suffix}.webp") as im: im.convert("RGB").resize((N // 2, N // 2), Image.LANCZOS).save(path, quality=quality, method=6)
        print(path.name, path.stat().st_size // 1024, "KB")

if "half" in sys.argv[1:]:
    for name in HALF: half(name)
    raise SystemExit

def noise(seed, slope=1.8, low=1, high=N, sx=1.0, sy=1.0):
    """Cloudy noise that repeats at the edges. A higher slope is smoother; sx and sy stretch it."""
    r = np.hypot(FX * sx, FY * sy); r[0, 0] = 1
    amp = np.where((r >= low) & (r <= high), r ** -slope, 0); amp[0, 0] = 0
    out = np.fft.ifft2(np.fft.fft2(np.random.default_rng(seed).normal(size=(N, N))) * amp).real
    return out / out.std()

def smooth(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def save(name, color, height, strength, q=80):
    """color is 0 to 1; height is in pixels of depth."""
    dx = (np.roll(height, -1, 1) - np.roll(height, 1, 1)) * strength
    dy = (np.roll(height, -1, 0) - np.roll(height, 1, 0)) * strength
    n = np.dstack([-dx, dy, np.ones_like(dx)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    for suffix, arr, quality in (("", color, q), ("-n", n * .5 + .5, 72)):
        path = OUT / f"{name}{suffix}.webp"
        im = Image.fromarray((np.clip(arr, 0, 1) * 255 + .5).astype("uint8"))
        if suffix and name in ("bark", "ground", "rock"): im = im.resize((N // 2, N // 2), Image.LANCZOS)  # rough all over, so half the size looks the same
        im.save(path, quality=quality, method=6)
        print(path.name, path.stat().st_size // 1024, "KB")

def tint(v, dark, light):
    return np.array(dark) + (np.array(light) - np.array(dark)) * np.clip(v, 0, 1)[..., None]

def blocks(rows, cols, joint, seed, wobble=.0035):
    """Cut stone in courses. Gives the depth of the joints (0 to 1) and a number for each block."""
    x, y = xx + noise(seed, 1.6, 2, 60) * wobble, yy + noise(seed + 1, 1.6, 2, 60) * wobble
    rng = np.random.default_rng(seed); row = np.floor(y * rows).astype(int) % rows
    edge, tone = np.ones((N, N)), np.zeros((N, N))
    for r in range(rows):
        cuts = np.sort((np.arange(cols) + rng.uniform(-.2, .2, cols)) / cols + (r % 2) * .5 / cols) % 1
        cuts.sort(); m = row == r
        k = np.searchsorted(cuts, x[m] % 1) % cols
        d = np.min([np.abs((x[m] - c + .5) % 1 - .5) for c in cuts], axis=0)
        edge[m] = np.minimum(d, np.abs((y[m] * rows + .5) % 1 - .5) / rows)
        tone[m] = rng.normal(size=cols)[k]
    return smooth(joint * .25, joint, edge + noise(seed + 2, 1.2, 8, 200) * joint * .16), tone

OUT.mkdir(exist_ok=True)
grain, cloud, pits = noise(1, 1.0, 20), noise(2, 2.0, 2, 120), noise(3, 1.2, 24, 260)
pit = smooth(1.5, 2.6, pits)

e, tone = blocks(4, 3, .0085, 11)
h = e * 5 + noise(12, 1.9, 3) * .9 + grain * .22 - pit * 2.4 + tone * .5
save("stone", tint(.5 + tone * .09 + cloud * .11 + grain * .045 - pit * .2 - (1 - e) * .42, (.25, .215, .18), (.72, .655, .56)), h, .55)

e, tone = blocks(3, 3, .007, 31, .006)
worn = noise(32, 2.1, 2, 90)
h = e * 4 + worn * 1.1 + grain * .16 - pit * 1.2 + tone * .8
save("floor", tint(.46 + tone * .1 + worn * .09 + grain * .04 - (1 - e) * .4, (.16, .145, .13), (.6, .55, .48)), h, .5)

rock = noise(41, 1.75, 2)
crack = smooth(.05, .0, np.abs(noise(42, 1.9, 2, 80)) * .5)
h = rock * 3.2 + grain * .3 - crack * 2.5
save("rock", tint(.45 + rock * .1 + cloud * .1 + grain * .05 - crack * .22, (.2, .19, .175), (.62, .59, .54)), h, .5)

plaster = noise(51, 1.7, 3)
save("plaster", tint(.6 + cloud * .06 + plaster * .035 + grain * .012, (.55, .5, .43), (.92, .88, .81)), plaster * .9 + grain * .1, .42, 74)

warp = noise(61, 2.6, 1, 3) * .012
rings = noise(62, 1.1, 5, 400, 1, 40)
line = np.sin((xx + warp) * 2 * np.pi * 26 + noise(63, 2, 1, 5) * 1.1)
pore = smooth(.9, 2.2, noise(64, .7, 30, N, 1, 30))
plank = np.minimum(np.abs((xx * 4 + .5) % 1 - .5) / 4, 1); gap = smooth(.0006, .0026, plank)
board = np.random.default_rng(65).normal(size=4)[(xx * 4).astype(int) % 4]
save("wood", tint(.45 + line * .09 + rings * .09 + board * .07 - pore * .16 - (1 - gap) * .4, (.105, .055, .03), (.5, .31, .175)), rings * .5 + line * .3 - pore * 1.1 + gap * 4, .5)

ridge = np.abs(noise(71, 1.45, 4, 300, 1, 5.5))
save("bark", tint(.16 + ridge * .34 + grain * .05, (.05, .042, .035), (.36, .31, .255)), np.minimum(ridge, 1.6) * 5 + grain * .4, .7)

leaf = noise(81, 1.0, 14, 300); moss = smooth(-.4, 1.1, noise(82, 1.9, 2, 60))
soil = tint(.4 + leaf * .16, (.045, .036, .025), (.27, .2, .125)) * (1 - moss[..., None]) + tint(.42 + leaf * .16, (.03, .045, .02), (.2, .26, .11)) * moss[..., None]
save("ground", soil, leaf * 2.2 + grain * .8, .6)
for name in HALF: half(name)
