"""List openly licensed Wikimedia Commons files for each topic in queries.json.

Run by the "Find Commons images" workflow (GitHub's network is not throttled the way
cloud sessions are). Writes candidates.json: for each topic, files whose licence is
public domain, CC0, CC BY or CC BY-SA, with author, date and description.
A person still picks the image and writes the caption before anything goes into
data/media.json.
"""
import json, re, sys, time, urllib.error, urllib.parse, urllib.request
from pathlib import Path

HERE = Path(__file__).parent
API = "https://commons.wikimedia.org/w/api.php?"
UA = {"User-Agent": "OurAtrocitiesImageSearch/1.0 (https://github.com/joshuadeworden-warthrone/Our-Atrocities)"}
OK = re.compile(r"^(public domain|pd|cc0|cc by(-sa)?|cc-by|no restrictions)", re.I)


def get(params):
    url = API + urllib.parse.urlencode({**params, "format": "json"})
    for attempt in range(8):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                return json.load(r)
        except (urllib.error.URLError, TimeoutError) as e:
            wait = 10 * (attempt + 1)
            print(f"retry in {wait}s: {e}", flush=True)
            time.sleep(wait)
    return None


def clean(s):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", s or "")).strip()


def main():
    queries = json.loads((HERE / "queries.json").read_text())
    out = {}
    for topic, prefixes in queries.items():
        titles = []
        for p in prefixes:
            d = get({"action": "opensearch", "namespace": 6, "limit": 25, "search": p})
            if d:
                titles += [t for t in d[1] if re.search(r"\.(jpe?g|png|tiff?)$", t, re.I)]
            time.sleep(1)
        titles = list(dict.fromkeys(titles))
        files = []
        for i in range(0, len(titles), 25):
            d = get({"action": "query", "titles": "|".join(titles[i:i + 25]), "prop": "imageinfo",
                     "iiprop": "size|extmetadata",
                     "iiextmetadatafilter": "LicenseShortName|Artist|ImageDescription|DateTimeOriginal|Credit"})
            for pg in ((d or {}).get("query", {}).get("pages", {}) or {}).values():
                ii = (pg.get("imageinfo") or [{}])[0]
                m = ii.get("extmetadata", {})
                f = lambda k: clean(m.get(k, {}).get("value", ""))
                lic = f("LicenseShortName")
                if OK.match(lic) and ii.get("width", 0) >= 600:
                    files.append({"file": pg["title"][5:], "license": lic, "width": ii.get("width"),
                                  "author": f("Artist")[:120], "date": f("DateTimeOriginal")[:40],
                                  "credit": f("Credit")[:160], "description": f("ImageDescription")[:300]})
            time.sleep(1)
        out[topic] = files
        print(topic, len(files), flush=True)
    (HERE / "candidates.json").write_text(json.dumps(out, indent=1, ensure_ascii=False) + "\n")


if __name__ == "__main__":
    sys.exit(main())
