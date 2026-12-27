"""Read the narration of a museum exhibition aloud and write down when every phrase is spoken.

    python3 scripts/build_museum_audio.py origins-of-belief --voices /path/to/kokoro [--scene shanidar] [--lang es]

This is run by hand after a narration line changes, not by the site build. It needs `kokoro-onnx`, `soundfile` and `ffmpeg`, and the open Kokoro voice
model (kokoro-v1.0.onnx and voices-v1.0.bin, Apache 2.0) in the --voices folder. Nothing is sent to an outside service.

It writes assets/museum/<id>/<lang>/<scene>.mp3 and assets/museum/<id>/timing.json. A scene's sound file is exactly as long as the scene, silences included,
so the player's one timeline and the voice cannot drift apart. timing.json also keeps a fingerprint of the words that were read:
scripts/build_museum.py stops when the script has changed and the voice has not.
"""
import argparse, hashlib, json, re, subprocess, sys, tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LEAD, SENTENCE, LINE, TAIL, RATE = 1.2, .38, .85, 1.7, 24000  # seconds of quiet before, between sentences, between lines and after; samples per second
SPEAK = {"en": ("en-us", .94), "es": ("es-419", .96)}

# Names and dates respelled so the voice says them close to the way their own language does. Captions always show the real spelling.
SAY = {
    "en": [("Çatalhöyük", "Chatal Hoyook"), ("Göbekli Tepe", "Gobekly Teppeh"), ("Solecki", "Soletskee"), ("Ain Ghazal", "Ine Gazahl"), ("Unas", "Oonas"), ("Paakantji", "Pahkandjee"), ("Mutthi Mutthi", "Mutty Mutty"),
           ("Ngyimpaa", "Nyimpah"), ("Türkiye", "Turkeeyeh"), ("Sunghir", "Soongeer"), ("Qafzeh", "Kafzeh"), ("Newgrange", "New Grange"), ("shamans", "shahmens"), ("Ur.", "Oor."), ("BCE", "B C E"),
           ("1954", "nineteen fifty-four"), ("1951", "nineteen fifty-one"), ("1960", "nineteen sixty"), ("2023", "twenty twenty-three"), ("2021", "twenty twenty-one"), ("1992", "nineteen ninety-two"), ("2017", "twenty seventeen")],
    "es": [("Çatalhöyük", "Chatal Joyuk"), ("Göbekli Tepe", "Guébekli Tepé"), ("Solecki", "Soletski"), ("Ain Ghazal", "Áin Gasal"), ("paakantji", "pacanyi"), ("ngyimpaa", "ñimpa"), ("Sunghir", "Sunguir"), ("Qafzeh", "Cafsé"),
           ("Newgrange", "Niu Gréinch"), ("Shanidar", "Shánidar"), ("Chauvet", "Shové"), ("Christopher Hawkes", "Crístofer Jocs"), ("Klaus Schmidt", "Claus Shmit"), ("Jill Cook", "Yil Cuk"), ("Ralph", "Ralf"), ("a. C.", "antes de Cristo")],
}

def spoken(text, lang):
    if lang == "es": text = re.sub(r"(?<=\d)\.(?=\d{3})", "", text)
    for a, b in SAY[lang]: text = text.replace(a, b)
    return text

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

def fingerprint(scene, lang): return hashlib.sha256(json.dumps([l[lang] for l in scene["lines"]], ensure_ascii=False).encode()).hexdigest()[:16]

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
                if n: sound.append(quiet(LINE)); t += LINE
                first = t
                for m, s in enumerate(sentences(line[lang])):
                    if m: sound.append(quiet(SENTENCE)); t += SENTENCE
                    wave, rate = voice.create(spoken(s, lang), voice=data["voice"][lang], speed=speed, lang=accent)
                    assert rate == RATE
                    loud = np.flatnonzero(np.abs(wave) > .004)  # the model adds uneven quiet at both ends
                    wave = wave[max(0, loud[0] - 480):loud[-1] + 1200] if len(loud) else wave
                    d = len(wave) / RATE; sound.append(wave); caps += captions(s, t, t + d); t += d
                lines.append([round(first, 2), round(t, 2)])
            sound.append(quiet(TAIL)); wave = np.concatenate(sound); mp3.parent.mkdir(parents=True, exist_ok=True)
            with tempfile.NamedTemporaryFile(suffix=".wav") as f:
                sf.write(f.name, wave, RATE)
                subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f.name, "-af", "loudnorm=I=-19:TP=-2:LRA=9,aresample=24000", "-ac", "1", "-c:a", "libmp3lame", "-b:a", "48k", str(mp3)], check=True)
            timing.setdefault(lang, {})[scene["id"]] = {"seconds": round(len(wave) / RATE, 2), "lines": lines, "captions": caps, "words": mark}
            path.write_text(json.dumps(timing, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
            print(lang, scene["id"], round(len(wave) / RATE, 1), flush=True)

if __name__ == "__main__": sys.exit(main())
