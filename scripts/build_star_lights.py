"""Write data/observatory/lights.json: how sure we are of the distance of each named star, for the Celestial Sanctuary.

Usage: python3 -I scripts/build_star_lights.py <hipparcos main catalogue as CSV with HIP, Plx and e_Plx>
The distances in stars.json (HYG 4.1) mostly come from the second reduction of the Hipparcos measurements (van Leeuwen 2007). The catalogue of 1997 (ESA SP-1200)
measured the same stars with larger errors. "give" is the larger of the error of 1997 and the difference between the two, in light-years, so it errs on the careful side.
Stars whose distance is unsure by more than a tenth are left out: for them no year can be named.
"""
import csv, json, pathlib, sys

HERE = pathlib.Path(__file__).resolve().parents[1] / "data/observatory"; LY = 3261.563777

def main(path):
    table = {r["HIP"].strip(): r for r in csv.DictReader(open(path, encoding="utf-8")) if r["Plx"].strip() and r["e_Plx"].strip()}; out = []
    for i, name, letter, con, ly, hip in json.loads((HERE / "stars.json").read_text(encoding="utf-8"))["names"]:
        r = table.get(str(hip)); plx = float(r["Plx"]) if r else 0
        if not ly or plx <= 0 or name == "Toliman": continue  # Toliman is the companion of Rigil Kentaurus; the eye sees one star
        give = max(ly * float(r["e_Plx"]) / plx, abs(LY / plx - ly), .1)
        if give <= ly * .1: out.append([i, round(give, 1)])
    (HERE / "lights.json").write_text(json.dumps(out, separators=(",", ":")), encoding="utf-8"); print(len(out), "stars")

if __name__ == "__main__": main(sys.argv[1])
