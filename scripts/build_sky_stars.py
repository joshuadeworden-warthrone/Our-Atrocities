"""Write the Observatory's star files from the HYG catalogue 4.1 (D. Nash; Hipparcos, Yale Bright Star and Gliese catalogues; CC BY-SA 4.0) and the constellation figures of the IAU.

    python3 scripts/build_sky_stars.py <hygdata_v41.csv> <modern_iau/index.json of Stellarium>

data/observatory/stars-1.bin  every star a good eye can see (magnitude 6.5 and brighter)
data/observatory/stars-2.bin  the fainter ones down to magnitude 8, fetched only when a visitor zooms in
data/observatory/stars.json   names and distances of the brighter stars, and the constellation figures as pairs of stars

One star is 13 bytes: right ascension and declination (24 bits each, epoch 2000), proper motion in both directions (16 bits each, 1/1000 arcsecond a year), magnitude (16 bits, hundredths), color B-V (8 bits, fiftieths).
"""
import csv, json, math, struct, sys
from pathlib import Path

OUT = Path(__file__).resolve().parents[1] / "data/observatory"
rows = []
for r in csv.DictReader(open(sys.argv[1], encoding="utf-8")):
    if r["proper"] == "Sol" or not r["mag"]: continue
    if float(r["mag"]) <= 8.0 or r["hip"] and r["proper"]: rows.append(r)
figures = json.load(open(sys.argv[2], encoding="utf-8"))["constellations"]
drawn = {h for c in figures for l in c["lines"] for h in l if isinstance(h, int)}
seen, stars = set(), []
for r in sorted(rows, key=lambda r: float(r["mag"])):
    if r["hip"] and r["hip"] in seen: continue
    seen.add(r["hip"] or r["id"]); m = float(r["mag"])
    if m > 8: continue
    stars.append(r)

def pack(r):
    ra, dec = float(r["ra"]) / 24 % 1, (float(r["dec"]) + 90) / 180
    clip = lambda v: max(-32768, min(32767, round(v)))
    ci = float(r["ci"]) if r["ci"] else 0.6
    a, d = min(0xffffff, round(ra * 0x1000000)), min(0xffffff, round(dec * 0xffffff))
    return struct.pack("<I", a)[:3] + struct.pack("<I", d)[:3] + struct.pack("<hhhb", clip(float(r["pmra"] or 0)), clip(float(r["pmdec"] or 0)), clip(m * 100) if (m := float(r["mag"])) is not None else 0, max(-127, min(127, round(ci * 50))))

one, two = [r for r in stars if float(r["mag"]) <= 6.5 or r["hip"] and int(r["hip"]) in drawn], []
got = {id(r) for r in one}; two = [r for r in stars if id(r) not in got]
OUT.mkdir(parents=True, exist_ok=True)
(OUT / "stars-1.bin").write_bytes(b"".join(map(pack, one))); (OUT / "stars-2.bin").write_bytes(b"".join(map(pack, two)))
index = {int(r["hip"]): i for i, r in enumerate(one) if r["hip"]}
index[55203] = next(i for i, r in enumerate(one) if r["proper"] == "Alula Australis")  # the catalogue lists this double star without its Hipparcos number
GREEK = dict(zip("Alp Bet Gam Del Eps Zet Eta The Iot Kap Lam Mu Nu Xi Omi Pi Rho Sig Tau Ups Phi Chi Psi Ome".split(), "αβγδεζηθικλμνξοπρστυφχψω"))
def bayer(b):
    p = b.split("-"); g = GREEK.get(p[0], "")
    return g + ("".join("⁰¹²³⁴⁵⁶⁷⁸⁹"[int(x)] for x in p[1] if x.isdigit()) if g and len(p) > 1 else "")
names = []
for i, r in enumerate(one):
    b = bayer(r["bayer"]) if r["bayer"] else ""
    if not (r["proper"] or b and float(r["mag"]) < 5): continue
    far = float(r["dist"]); ly = round(far * 3.26156, 1 if far < 30 else 0) if 0 < far < 100000 else None
    names.append([i, r["proper"], b, r["con"], ly, int(r["hip"] or 0)])
lines, missing = {}, []
for c in figures:
    k = c["id"].split()[-1]; pairs = []
    for l in c["lines"]:
        l = [h for h in l if isinstance(h, int)]; missing += [h for h in l if h not in index]; p = [index[h] for h in l if h in index]; pairs += [x for a, b in zip(p, p[1:]) for x in (a, b)]
    lines[k] = {"name": c["common_name"]["native"], "means": c["common_name"].get("byname") or c["common_name"]["english"], "pairs": pairs}
(OUT / "stars.json").write_text(json.dumps({"note": "Written by scripts/build_sky_stars.py. Do not edit.", "names": names, "figures": lines}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print(len(one), "bright stars,", len(two), "fainter,", len(names), "named or lettered,", len(lines), "constellations; stars missing from the figures:", missing)
