"""Write data/observatory/far-stars.bin, far-galaxies.bin and far.json for Beyond Earth: how far the stars and galaxies are.

Usage: python3 -I scripts/build_far_data.py <hygdata_v41.csv> <NGC.csv>
  stars     HYG 4.1, https://github.com/astronexus/HYG-Database (CC BY-SA 4.0), distances mostly from Hipparcos
  galaxies  OpenNGC, https://github.com/mattiaverga/OpenNGC (CC BY-SA 4.0), redshifts from NED
A star is 11 bytes: right ascension and declination (24 bits each), distance (16 bits, logarithmic), true brightness (16 bits, hundredths), color (8 bits). A galaxy is 9: the same without the color, and the brightness in 8 bits.
"""
import csv, json, math, pathlib, struct, sys

OUT = pathlib.Path(__file__).resolve().parents[1] / "data/observatory"
LY, LIGHT, H0 = 3.261563777, 299792.458, 70.0  # light-years in a parsec; km/s; km/s for each million parsecs, a round value between the two that are argued about
three = lambda v: struct.pack("<I", max(0, min(0xffffff, round(v))))[:3]
far = lambda ly, a, b: struct.pack("<H", max(0, min(65535, round(math.log(ly / a) / math.log(b / a) * 65535))))

def stars(path):
    out, named, figures = b"", {}, {"Ori": [], "UMa": [], "Cas": []}
    want = {"Ori": ["Alp", "Bet", "Gam", "Del", "Eps", "Zet", "Kap"], "UMa": ["Alp", "Bet", "Gam", "Del", "Eps", "Zet", "Eta"], "Cas": ["Alp", "Bet", "Gam", "Del", "Eps"]}
    for s in csv.DictReader(open(path, encoding="utf-8")):
        ly, mag = float(s["dist"]) * LY, float(s["mag"])
        if not 0 < ly < 300000 or not (mag <= 6.5 or ly <= 60): continue
        ra, dec = float(s["ra"]) * 15, float(s["dec"]); color = float(s["ci"] or .8)
        out += three(ra / 360 * 0x1000000) + three((dec + 90) / 180 * 0xffffff) + far(ly, 4, 40000) + struct.pack("<hb", round(float(s["absmag"]) * 100), max(-127, min(127, round(color * 50))))
        row = [round(ra, 4), round(dec, 4), round(ly, 2), round(mag, 2), round(color, 2)]
        if s["proper"] in ("Rigil Kentaurus", "Sirius", "Vega", "Arcturus", "Aldebaran", "Betelgeuse", "Deneb", "Polaris", "Barnard's Star") or s["hip"] == "104214": named[s["proper"] or "61 Cygni"] = row
        if s["bayer"] in want.get(s["con"], []) and s["proper"]: figures[s["con"]].append([s["bayer"], s["proper"], *row])
    for k, v in figures.items(): assert len(v) == len(want[k]), (k, v)
    return out, named, figures

def galaxies(path):
    out = b""
    for g in csv.DictReader(open(path, encoding="utf-8"), delimiter=";"):
        if g["Type"] != "G" or not g["Redshift"] or float(g["Redshift"]) < .0017: continue  # nearer than some 24 million light-years a galaxy's own motion spoils the measure
        h, m, s = g["RA"].split(":"); ra = 15 * (int(h) + int(m) / 60 + float(s) / 3600); d = g["Dec"].split(":"); dec = (abs(int(d[0])) + int(d[1]) / 60 + float(d[2]) / 3600) * (-1 if d[0][0] == "-" else 1)
        mpc = float(g["Redshift"]) * LIGHT / H0; mag = float(g["B-Mag"] or g["V-Mag"] or 14.5) - 5 * math.log10(mpc * 1e5)
        out += three(ra / 360 * 0x1000000) + three((dec + 90) / 180 * 0xffffff) + far(mpc * LY * 1e6, 1e7, 1e10) + struct.pack("<B", max(0, min(255, round(-mag * 10))))
    return out

if __name__ == "__main__":
    s, named, figures = stars(sys.argv[1]); g = galaxies(sys.argv[2])
    (OUT / "far-stars.bin").write_bytes(s); (OUT / "far-galaxies.bin").write_bytes(g); (OUT / "far.json").write_text(json.dumps({"stars": named, "figures": figures}, separators=(",", ":")), encoding="utf-8")
    print(len(s) // 11, "stars", len(g) // 9, "galaxies", list(named), {k: [(x[0], x[1], x[4]) for x in v] for k, v in figures.items()})
