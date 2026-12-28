"""Write assets/img/icons.svg, the one file every line icon on the site comes from.

data/icons.json is the registry: a name, what the icon stands for, and its drawing on a 24 by 24 grid. Change an icon there, then run
    python3 scripts/build_icons.py          (scripts/build_pages.py runs it too)
    python3 scripts/build_icons.py --check  (says whether the file is up to date)
How to use an icon, and the rules for drawing one: docs/icons.md.
"""
import json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "img" / "icons.svg"
ICONS = json.loads((ROOT / "data" / "icons.json").read_text(encoding="utf-8"))
tidy = lambda s: re.sub(r"(\.\d*?[1-9])0+(?=\D)|\.0+(?=\D)", r"\1", s)

def sheet():
    """Every icon has the same line, corners and grid, and takes the color of the words beside it."""
    return ('<svg xmlns="http://www.w3.org/2000/svg">\n' + "".join(
        f'<symbol id="{name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">{tidy(x["svg"])}</symbol>\n'
        for name, x in ICONS.items()) + "</svg>\n")

def icon(name, root="", version="", cls="ico"):
    """An icon beside words. It says nothing to a screen reader, because the words do."""
    if name not in ICONS: raise SystemExit(f"No icon called {name} in data/icons.json")
    return f'<svg class="{cls}" aria-hidden="true"><use href="{root}assets/img/icons.svg?v={version}#{name}"/></svg>'

def write():
    if not OUT.exists() or OUT.read_text(encoding="utf-8") != sheet(): OUT.write_text(sheet(), encoding="utf-8")
    return len(ICONS)

if __name__ == "__main__":
    if "--check" in sys.argv:
        if not OUT.exists() or OUT.read_text(encoding="utf-8") != sheet(): raise SystemExit("assets/img/icons.svg is out of date: run python3 scripts/build_icons.py")
        print(f"{len(ICONS)} icons, up to date")
    else: print(f"Wrote {write()} icons, {OUT.stat().st_size} bytes")
