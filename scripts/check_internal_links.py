#!/usr/bin/env python3
"""Check every link, script, stylesheet and picture that a page of the site points at on the site itself:
the file must exist, and a link to a part of a page (#something) must name a part that is there.
Reads files only, in about ten seconds: python3 scripts/check_internal_links.py"""
import html
import os
import re
import sys
from pathlib import Path
from urllib.parse import unquote, urljoin, urlparse

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://site.invalid/"
SKIP = {".git", "node_modules", "prototype", "docs", "scripts"}


def read(page, cache={}):
    if page not in cache:
        cache[page] = (ROOT / page).read_text(encoding="utf8")
    return cache[page]


def parts(page, cache={}):
    if page not in cache:
        cache[page] = {html.unescape("".join(x)) for x in re.findall(r"""(?<![\w-])id=(?:"([^"]+)"|'([^']+)'|([^\s"'>]+))""", read(page))}
    return cache[page]


SKY = ["data/observatory/*.json", "assets/js/observatory/*.js"]
# Pages that read the address themselves and draw or open the part it names: where those names are written
DRAWN = {"people/index.html": ["data/people-groups.json"], "workspace.html": ["assets/js/workspace.js"], "sanctuary.html": ["assets/js/sanctuary/ui.js"],
         **dict.fromkeys(["beyond-earth.html", "sky-laboratory.html", "age-of-discovery.html", "sky-through-time.html", "sacred-sky.html", "celestial-globe.html", "two-skies.html", "sky-and-power.html", "sky-lessons.html"], SKY)}


def drawn(page, name, cache={}):
    if page not in DRAWN:
        return False
    if page not in cache:
        cache[page] = read(page) + "".join(f.read_text(encoding="utf8") for g in DRAWN[page] for f in sorted(ROOT.glob(g)))
    name = re.escape(name)
    return bool(re.search(rf"""["'#]{name}\b|\b{name}\s*:""", cache[page]))


def main():
    pages = []
    for folder, below, files in os.walk(ROOT):
        below[:] = [x for x in below if x not in SKIP]
        pages += [os.path.relpath(os.path.join(folder, f), ROOT).replace(os.sep, "/") for f in files if f.endswith(".html")]
    bad, count = {}, 0
    for page in sorted(pages):
        text = re.sub(r"<script(?![^>]*\ssrc=).*?</script>|<!--.*?-->", "", read(page), flags=re.S)
        base = re.search(r'<base href="([^"]*)"', text)
        base = urljoin(SITE + page, html.unescape(base[1])) if base else SITE + page
        found = [v for v in re.findall(r'(?<![\w-])(?:href|src|data-src|poster)="([^"]*)"', text)]
        found += [x.strip().split(" ")[0] for s in re.findall(r'(?<![\w-])(?:image)?srcset="([^"]*)"', text) for x in s.split(",") if x.strip()]
        for v in found:
            url = urljoin(base, html.unescape(v))
            if not v or not url.startswith(SITE):
                continue
            count += 1
            at = urlparse(url)
            target = unquote(at.path)[1:] or "index.html"
            if target.endswith("/"):
                target += "index.html"
            if not (ROOT / target).is_file():
                bad.setdefault(f"no such file: {target}", set()).add(page)
                continue
            name = unquote(at.fragment)
            if name and target.endswith(".html") and "=" not in name and name not in parts(target) and not drawn(target, name.split("/")[0]):
                bad.setdefault(f"no such part: {target}#{name}", set()).add(page)
    print(f"{len(pages)} pages, {count:,} links inside the site, {len(bad)} broken")
    for what, where in sorted(bad.items())[:40]:
        print(f"  {what}  (from {', '.join(sorted(where)[:3])}{' and more' if len(where) > 3 else ''})")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
