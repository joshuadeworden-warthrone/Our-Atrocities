#!/usr/bin/env python3
"""Open every file the archive keeps and see whether it is what its name says. Writes data/formats.json, which standards.html shows.

    python3 scripts/check_files.py            look at every file and write down the day and the result
    python3 scripts/check_files.py --dry      look, and write nothing

It reads the first bytes (pictures, sound, fonts, slides) or the whole text (data, pages, scripts). It does not play the sound or look at the pictures.
Uses only the standard library. Stops with an error when a file is not what its name says, and then writes nothing.
"""
import json, subprocess, sys, zipfile
from collections import Counter
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
STARTS = {
    "webp": lambda b: b[:4] == b"RIFF" and b[8:12] == b"WEBP",
    "jpg": lambda b: b[:3] == b"\xff\xd8\xff",
    "png": lambda b: b[:8] == b"\x89PNG\r\n\x1a\n",
    "ico": lambda b: b[:4] == b"\0\0\1\0",
    "mp3": lambda b: b[:3] == b"ID3" or (len(b) > 1 and b[0] == 0xFF and b[1] & 0xE0 == 0xE0),
    "woff2": lambda b: b[:4] == b"wOF2",
}
TEXT = {"html", "css", "js", "mjs", "py", "md", "txt", "svg", "xml", "yml", "csv"}


def wrong(path, kind):
    """Why this file is not what its name says, or nothing."""
    if kind in STARTS:
        with path.open("rb") as f: return None if STARTS[kind](f.read(16)) else "its first bytes say something else"
    if kind == "pptx": return None if zipfile.is_zipfile(path) else "it is not a slide file"
    if kind == "json" or kind in TEXT:
        try: text = path.read_text(encoding="utf-8")
        except UnicodeDecodeError: return "it is not UTF-8 text"
        if kind == "json":
            try: json.loads(text)
            except ValueError as e: return f"it does not open: {e}"
    elif kind == "bin": return None if path.stat().st_size else "it is empty"
    else: return "nobody has written down what this kind is"


def kept():
    """Every file in the repository that belongs to the archive."""
    names = subprocess.run(["git", "ls-files", "-z"], cwd=ROOT, capture_output=True, text=True, check=True).stdout.split("\0")
    return [n for n in names if n and "__pycache__" not in n and "." in Path(n).name and not Path(n).name.startswith(".") and (ROOT / n).is_file()]


if __name__ == "__main__":
    names = kept(); count = Counter(); bad = []
    for n in names:
        kind = Path(n).suffix[1:].lower(); count[kind] += 1
        why = wrong(ROOT / n, kind)
        if why: bad.append(f"{n}: {why}")
    if bad: raise SystemExit("\n".join(bad))
    print(f"{len(names)} files are what their names say: " + ", ".join(f"{k} {n}" for k, n in count.most_common()))
    if "--dry" not in sys.argv:
        (ROOT / "data/formats.json").write_text(json.dumps({"_note": "Written by scripts/check_files.py. Do not edit by hand.", "checked": date.today().isoformat(), "files": len(names), "count": dict(count.most_common())}, indent=1) + "\n", encoding="utf-8")
