"""Draw the candle that the Stolen Lives opening repeats for every person: assets/img/candle.webp, and two lower lights of it. Needs numpy and Pillow. Run by hand."""
from pathlib import Path
import numpy as np
from PIL import Image

W, H, S = 200, 380, 2  # size on the page at full scale, drawn at twice that
y, x = np.mgrid[0:H * S, 0:W * S] / S + .25
cx, tip, wick, base = 100, 62, 132, 296  # flame tip, wick and foot of the candle
soft = lambda v, w=1.2: np.clip(v / w + .5, 0, 1)
rgb, alpha = np.zeros((H * S, W * S, 3)), np.zeros((H * S, W * S))
def over(color, a):
    global rgb, alpha
    a = np.clip(a, 0, 1); out = a + alpha * (1 - a)
    rgb = np.where(out[..., None] > 1e-5, (np.asarray(color) * a[..., None] + rgb * (alpha * (1 - a))[..., None]) / np.maximum(out, 1e-5)[..., None], rgb); alpha = out

d = np.hypot(x - cx, (y - 108) * .92)
over([255, 150, 58], .34 * np.clip(1 - d / 99, 0, 1) ** 2.1)          # light in the air
over([255, 190, 105], .5 * np.exp(-(d / 27) ** 2))
over([255, 164, 74], .3 * np.exp(-((x - cx) / 40) ** 2 - ((y - base) / 9) ** 2))   # light on the ground
r = np.clip(1 - (y - base) / 70, 0, 1) * (y > base)
over([255, 170, 84], .24 * r ** 2 * np.exp(-((x - cx) / (9 + (y - base) * .1)) ** 2))   # reflection
# The candle: round, lit from inside at the top.
half = 13.5; u = (x - cx) / half; top = wick + 9 + 2.2 * u ** 2 * -1 + 2 * np.sin(x * .33)
shade = np.sqrt(np.clip(1 - u ** 2, 0, 1)); down = np.clip((y - top) / (base - top), 0, 1)
glow = np.exp(-down * 3.4)
wax = np.stack([58 + 197 * glow, 44 + 158 * glow, 37 + 85 * glow], -1) * (.5 + .5 * shade)[..., None]
over(wax, soft(half - abs(x - cx)) * soft(y - top) * soft(base + 2 * shade - y))
over([48, 28, 18], soft(1.1 - abs(x - cx - .02 * (y - wick))) * soft(y - wick + 8) * soft(wick + 10 - y))
# The flame.
t = np.clip((y - tip) / (wick + 2 - tip), 0, 1); lean = cx + 2.4 * np.sin(t * 2.6) - 1
width = 15.5 * np.sin(np.pi * t ** .8) ** .9 * (.45 + .75 * t) + .2
inside = soft(width - abs(x - lean), 5) * (y > tip) * (y < wick + 3)
core = np.clip(1 - ((x - lean) / np.maximum(width, .1)) ** 2, 0, 1) * np.clip(1.15 - .5 * abs(t - .6), 0, 1)
flame = np.stack([255 + 0 * t, 150 + 100 * core ** .5 * np.clip(1.25 - .3 * t, 0, 1), 44 + 180 * core ** 1.6], -1)
low = np.clip((t - .82) / .18, 0, 1)[..., None]
flame = flame * (1 - .55 * low) + np.array([92, 120, 215]) * .55 * low
over(np.clip(flame, 0, 255), inside * (1 - .35 * low[..., 0]))
for name, tint in (("candle", (1, 1, 1)), ("candle-mid", (.93, .8, .66)), ("candle-low", (.66, .45, .32))):  # lit, named, and not named
    light = .45 + .55 * tint[1]  # a lower flame throws less light around it
    img = Image.fromarray(np.dstack([np.clip(rgb * tint, 0, 255), np.where(alpha > .9, 1, alpha * light) * 255]).astype("uint8"), "RGBA")
    img.save(Path(__file__).resolve().parent.parent / "assets" / "img" / f"{name}.webp", quality=88, method=6)
