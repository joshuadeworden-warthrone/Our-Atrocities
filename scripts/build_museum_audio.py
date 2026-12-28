"""Read the narration of a museum exhibition aloud and write down when every phrase is spoken.

    python3 scripts/build_museum_audio.py origins-of-belief --voices /path/to/kokoro [--scene shanidar] [--lang es]

This is run by hand after a narration line changes, not by the site build. It needs `kokoro-onnx`, `soundfile` and `ffmpeg`, and the open Kokoro voice
model (kokoro-v1.0.onnx and voices-v1.0.bin, Apache 2.0) in the --voices folder. Nothing is sent to an outside service.

It writes assets/museum/<id>/<lang>/<scene>.mp3, the pictures described aloud in assets/museum/<id>/<lang>/told/ (a second voice), and assets/museum/<id>/timing.json.
A line with `"rest": seconds` is followed by that much more quiet. A scene's sound file is exactly as long as the scene, silences included,
so the player's one timeline and the voice cannot drift apart. timing.json also keeps a fingerprint of the words that were read:
scripts/build_museum.py stops when the script has changed and the voice has not.
"""
import argparse, hashlib, json, re, subprocess, sys, tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LEAD, SENTENCE, LINE, TAIL, RATE = 1.2, .38, .85, 1.7, 24000  # seconds of quiet before, between sentences, between lines and after; samples per second
SPEAK = {"en": ("en-us", .94), "es": ("es-419", .96)}
TELLER = {"en": ("bm_george", "en-gb", 1.02), "es": ("em_alex", "es-419", 1.02)}  # the voice that describes the pictures is another one, so that nobody takes it for the film's own words

# Names given by their exact sounds, in the alphabet the voice reads (IPA). Listen to a new name, or have a speech recognizer listen, before trusting it.
SOUNDS = {
    "en": {"Çatalhöyük": "tʃɑːtˈɑːlhəjˌuːk", "Göbekli Tepe": "ɡəbˈɛkli tˈɛpeɪ", "Solecki": "səlˈɛki", "Ain Ghazal": "ˈaɪn ɡəzˈɑːl", "Unas": "ˈuːnəs", "Paakantji": "pˈɑːkəndʒi", "Mutthi Mutthi": "mˈʊti mˈʊti", "Ngyimpaa": "njˈɪmpɑː",
           "Türkiye": "tˈʊɹkijˌɛ", "Sunghir": "sʊnɡˈɪɹ", "Qafzeh": "kˈɑːfzɛ", "Panga ya Saidi": "pˈɑːŋɡə jə saɪˈiːdi", "Enheduanna": "ɛnhˌɛduːˈɑːnə", "Inanna": "ɪnˈɑːnə", "Patagonia": "pˌæɾəɡˈoʊniə", "Ur": "ˈʊɹ",
           "Ptolemy": "tˈɑːləmi", "Copernicus": "kəpˈɜːnɪkəs", "Aristarchus": "ˌæɹɪstˈɑːɹkəs", "Medici": "mˈɛdɪtʃi", "Foucault": "fuːkˈoʊ", "Io": "ˈaɪoʊ", "Friedrich": "fɹˈiːdɹɪk", "Tycho Brahe": "tˈaɪkoʊ bɹˈɑːhi", "Galilei": "ɡˌælɪlˈeɪi", "Simplicio": "sɪmplˈiːtʃioʊ"},
    "es": {"Çatalhöyük": "tʃatˈalxojˌuk", "Göbekli Tepe": "ɡeβˈekli tepˈe", "Solecki": "solˈeki", "Ain Ghazal": "ˈain ɡasˈal", "paakantji": "pˈakandʒi", "mutthi mutthi": "mˈuti mˈuti", "ngyimpaa": "ɲˈimpa", "Sunghir": "sunɡˈiɾ", "Qafzeh": "kˈafse",
           "Panga ya Saidi": "pˈanɡa ja saˈidi", "Newgrange": "njˈuɡɾeintʃ", "Shanidar": "ʃaniðˈaɾ", "Chauvet": "ʃoβˈe", "Christopher Hawkes": "kɾˈistofeɾ xˈoks", "Klaus Schmidt": "klˈaus ʃmˈit", "Jill Cook": "dʒˈil kˈuk", "Ralph": "rˈalf",
           "Foucault": "fukˈo", "Tycho Brahe": "tˈiko βɾˈae", "James Bradley": "dʒˈeims βɾˈadli", "Friedrich Bessel": "fɾˈidɾik βˈesel"},
}
# A few words written out. Years are written out by year().
SAY = {
    "en": [("Newgrange", "New Grange"), ("shamans", "shahmens"), ("BCE", "B C E")],
    "es": [("a. C.", "antes de Cristo")],
}

def year(m):
    """1543 as fifteen forty-three, 1300 as thirteen hundred. Counts have a comma (1,543) and are read as counts."""
    small = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(); tens = "twenty thirty forty fifty sixty seventy eighty ninety".split()
    two = lambda n: small[n] if n < 20 else tens[n // 10 - 2] + ("-" + small[n % 10] if n % 10 else "")
    a, b = divmod(int(m[0]), 100)
    if a == 20 and b < 10: return "two thousand" + (" " + small[b] if b else "")
    return two(a) + " " + ("hundred" if not b else "oh " + small[b] if b < 10 else two(b))

def spoken(text, lang):
    if lang == "en": text = re.sub(r"(?<![\d,.])[1-9]\d{3}(?![\d,]\d|\d)", year, text)
    if lang == "es": text = re.sub(r"(?<=\d)\.(?=\d{3})", "", text)
    for a, b in SAY[lang]: text = text.replace(a, b)
    return text

def sounds(text, lang, accent, voice):
    """The sentence as the sounds to make: the names above exactly as written there, everything else as the voice's own reader has it."""
    names = SOUNDS[lang]; out = []
    for part in re.split(r"(\b(?:" + "|".join(map(re.escape, sorted(names, key=len, reverse=True))) + r")(?:[’']s)?(?!\w))", spoken(text, lang)):
        name = re.sub(r"[’']s$", "", part)
        if name in names: out.append(names[name] + ("" if name == part else "ɪz" if name[-1] in "sxz" else "z"))
        elif re.fullmatch(r"\W*", part): out.append(part.strip() + (" " if part.strip() else ""))
        else:
            head = re.match(r"[\s,;:.?!]*", part)[0]; out.append(head.strip() + " " + voice.tokenizer.phonemize(part[len(head):], accent))
    return re.sub(r"\s+([,;:.?!])", r"\1", re.sub(r"\s+", " ", " ".join(out))).strip()

def sentences(text):
    """Split into sentences; "a. C." and single capitals do not end one."""
    parts = re.split(r"(?<=[.?!])\s+(?=[A-ZÁÉÍÓÚÑ¿¡])", text)
    out = []
    for p in parts:
        if out and re.search(r"\b(?:a|[A-Z])\.$", out[-1]): out[-1] += " " + p
        else: out.append(p)
    return out

def captions(text, start, end, limit=84):
    """One sentence as captions of at most two short lines, cut at commas or spaces, each given its share of the time."""
    pieces = [text]
    while max(map(len, pieces)) > limit:
        i = max(range(len(pieces)), key=lambda k: len(pieces[k])); p = pieces[i]; mid = len(p) / 2
        cuts = [m.end() for m in re.finditer(r"[,;:]\s", p) if len(p) * .25 < m.end() < len(p) * .75] or [m.end() for m in re.finditer(r"\s", p)]
        c = min(cuts, key=lambda k: abs(k - mid)); pieces[i:i + 1] = [p[:c].strip(), p[c:].strip()]
    total, t, out = sum(map(len, pieces)), start, []
    for p in pieces:
        d = (end - start) * len(p) / total; out.append([round(t, 2), round(t + d, 2), p]); t += d
    return out

def fingerprint(scene, lang): return hashlib.sha256(json.dumps([[l[lang], l["rest"]] if l.get("rest") else l[lang] for l in scene["lines"]], ensure_ascii=False).encode()).hexdigest()[:16]

def told(film):
    """What can be described aloud: every photograph, drawing, 3D scene and clip the film shows, by the name the player knows it by. Maps say their own names."""
    out = {}
    for s in film["scenes"]:
        for x in s["shots"]:
            if x["type"] == "photo": out[x["img"]] = film["pictures"][x["img"]]["alt"]
            elif x["type"] == "footage": out[x["clip"]] = film["clips"][x["clip"]]["alt"]
            elif x["type"] != "map":
                out[x["name"]] = film["drawings"][x["name"]]["alt"]
                if x.get("alt"): out[x["alt"]] = film["drawings"][x["alt"]]["alt"]
    return out

def mark_of(text): return hashlib.sha256(text.encode()).hexdigest()[:12]

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("exhibition"); ap.add_argument("--voices", required=True); ap.add_argument("--scene"); ap.add_argument("--lang"); ap.add_argument("--all", action="store_true", help="read every scene again, also the unchanged ones")
    a = ap.parse_args()
    import numpy as np, soundfile as sf
    from kokoro_onnx import Kokoro
    voice = Kokoro(f"{a.voices}/kokoro-v1.0.onnx", f"{a.voices}/voices-v1.0.bin")
    data = json.loads((ROOT / "data/museum" / f"{a.exhibition}.json").read_text(encoding="utf-8"))
    out = ROOT / "assets/museum" / a.exhibition; path = out / "timing.json"
    timing = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}
    quiet = lambda s: np.zeros(int(s * RATE), np.float32)
    for lang, (accent, speed) in SPEAK.items():
        if a.lang and lang != a.lang: continue
        for scene in data["scenes"]:
            if a.scene and scene["id"] != a.scene: continue
            mark, mp3 = fingerprint(scene, lang), out / lang / f"{scene['id']}.mp3"
            if not a.all and mp3.exists() and timing.get(lang, {}).get(scene["id"], {}).get("words") == mark: continue
            sound, t, lines, caps = [quiet(LEAD)], LEAD, [], []
            for n, line in enumerate(scene["lines"]):
                if n: gap = LINE + scene["lines"][n - 1].get("rest", 0); sound.append(quiet(gap)); t += gap
                first = t
                for m, s in enumerate(sentences(line[lang])):
                    if m: sound.append(quiet(SENTENCE)); t += SENTENCE
                    wave, rate = voice.create(sounds(s, lang, accent, voice), voice=data["voice"][lang], speed=speed, lang=accent, is_phonemes=True)
                    assert rate == RATE
                    loud = np.flatnonzero(np.abs(wave) > .004)  # the model adds uneven quiet at both ends
                    wave = wave[max(0, loud[0] - 480):loud[-1] + 1200] if len(loud) else wave
                    d = len(wave) / RATE; sound.append(wave); caps += captions(s, t, t + d); t += d
                lines.append([round(first, 2), round(t, 2)])
            sound.append(quiet(TAIL + scene["lines"][-1].get("rest", 0))); wave = np.concatenate(sound); mp3.parent.mkdir(parents=True, exist_ok=True)
            with tempfile.NamedTemporaryFile(suffix=".wav") as f:
                sf.write(f.name, wave, RATE)
                subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f.name, "-af", "loudnorm=I=-19:TP=-2:LRA=9,aresample=24000", "-ac", "1", "-c:a", "libmp3lame", "-b:a", "48k", str(mp3)], check=True)
            timing.setdefault(lang, {})[scene["id"]] = {"seconds": round(len(wave) / RATE, 2), "lines": lines, "captions": caps, "words": mark}
            path.write_text(json.dumps(timing, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
            print(lang, scene["id"], round(len(wave) / RATE, 1), flush=True)
        if a.scene: continue
        done, (who, accent2, pace) = timing.setdefault("told", {}).setdefault(lang, {}), TELLER[lang]; wanted = told(data)
        for k in [k for k in done if k not in wanted]: (out / lang / "told" / f"{done.pop(k)['file']}.mp3").unlink(missing_ok=True)
        for k, text in wanted.items():
            mark, name = mark_of(text[lang]), re.sub(r"[^a-z0-9]+", "-", k.rsplit("/", 1)[-1].rsplit(".", 1)[0].lower()); mp3 = out / lang / "told" / f"{name}.mp3"
            if not a.all and mp3.exists() and done.get(k, {}).get("words") == mark: continue
            parts = [quiet(.25)]
            for s in sentences(text[lang]): parts += [voice.create(sounds(s, lang, accent2, voice), voice=who, speed=pace, lang=accent2, is_phonemes=True)[0], quiet(.2)]
            wave = np.concatenate(parts); mp3.parent.mkdir(parents=True, exist_ok=True)
            with tempfile.NamedTemporaryFile(suffix=".wav") as f:
                sf.write(f.name, wave, RATE)
                subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f.name, "-af", "loudnorm=I=-20:TP=-2:LRA=9,aresample=24000", "-ac", "1", "-c:a", "libmp3lame", "-b:a", "40k", str(mp3)], check=True)
            done[k] = {"file": name, "words": mark, "seconds": round(len(wave) / RATE, 1)}
        path.write_text(json.dumps(timing, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

if __name__ == "__main__": sys.exit(main())
