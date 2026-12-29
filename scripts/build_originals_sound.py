#!/usr/bin/env python3
"""Compose the sound of the Originals opening, one piece for each edition.

Every tone is computed here. No recording, sample or sound library is used, so nothing has to be licensed.
The times come from data/originals/editions.json, the same file the picture is drawn from.

The identity is four notes, D A G E, struck softly while the camera draws back from the wheel. They stand on an open
fifth, neither major nor minor. The remembrance edition keeps two of them, lower, with no bright overtones.

Needs numpy, scipy and ffmpeg.   python3 scripts/build_originals_sound.py [edition ...]
"""
import json, subprocess, sys
from pathlib import Path
import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt, sosfiltfilt

ROOT = Path(__file__).resolve().parent.parent
RATE = 48000
NOTE = {n: 440 * 2 ** (s / 12) for n, s in {
    'D1': -43, 'A1': -36, 'D2': -31, 'A2': -24, 'D3': -19, 'E3': -17, 'G3': -14, 'A3': -12, 'D4': -7, 'E4': -5, 'G4': -2, 'A4': 0, 'D5': 5, 'E5': 7}.items()}


def ramp(t, a, b):
    x = np.clip((t - a) / (b - a), 0, 1)
    return x * x * (3 - 2 * x)


def shape(t, *points):
    """A smooth loudness curve through (time, level) points."""
    out = np.full_like(t, points[0][1])
    for (a, x), (b, y) in zip(points, points[1:]):
        out = np.where(t >= a, x + (y - x) * ramp(t, a, b), out)
    return out


def place(pan):
    """Where a sound stands between left (0) and right (1)."""
    return np.array([[np.cos(pan * np.pi / 2)], [np.sin(pan * np.pi / 2)]])


def bowed(t, f, rng, bright=1.0, voices=5):
    """A string section on one note: several players, none quite in tune, each breathing in their own time."""
    out = np.zeros((2, len(t)))
    for v in range(voices):
        cents, pan = rng.normal(0, 4.5), rng.uniform(.18, .82)
        drift = 1 + (2 ** (cents / 1200) - 1) + .0011 * np.sin(2 * np.pi * (rng.uniform(.07, .16) * t + rng.random()))
        vib = 1 + .0016 * np.sin(2 * np.pi * (rng.uniform(4.4, 5.3) * t + rng.random())) * ramp(t, 1.2, 4)
        phase = 2 * np.pi * np.cumsum(f * drift * vib) / RATE + rng.random() * 6.28
        breath = .82 + .18 * np.sin(2 * np.pi * (rng.uniform(.08, .2) * t + rng.random()))
        tone = np.zeros_like(t)
        for h in range(1, 15):
            if f * h > 7000:
                break
            tone += np.sin(phase * h + h * 1.7) * h ** (-1.25 - .55 / bright) * np.exp(-((f * h) / (2400 * bright)) ** 1.3)
        out += place(pan) * tone * breath
    return out / voices


def bell(t, at, f, long=4.5, bright=1.0, pan=.5):
    """A large bronze bowl, struck with felt: the partials of a real bowl, the high ones dying first."""
    s = np.maximum(t - at, 0)
    on = (t >= at) * (1 - np.exp(-s / .012))
    out = np.zeros_like(t)
    for ratio, level, life in ((1, 1, 1), (1.003, .55, .9), (2.0, .30, .62), (2.76, .20 * bright, .40), (4.1, .09 * bright, .24), (5.4, .06 * bright, .16), (.5, .30, 1.1)):
        out += level * np.sin(2 * np.pi * f * ratio * s) * np.exp(-s / (long * life))
    return place(pan) * out * on


def air(n, rng, low, high):
    x = rng.normal(size=(2, n))
    return sosfiltfilt(butter(2, [low, high], 'band', fs=RATE, output='sos'), x)


def hall(x, rng, long=4.6, wet=.42):
    n = int(long * RATE)
    t = np.arange(n) / RATE
    ir = rng.normal(size=(2, n)) * np.exp(-t * 6.9 / long) * ramp(t, 0, .03)
    ir = sosfilt(butter(1, 3200, fs=RATE, output='sos'), ir)
    ir /= np.sqrt((ir ** 2).sum(1, keepdims=True))
    late = np.stack([fftconvolve(x[c], ir[c])[:x.shape[1]] for c in (0, 1)])
    return x * (1 - wet * .5) + late * wet


def compose(name, T):
    rng = np.random.default_rng(1945)
    t = np.arange(int(T['end'] * RATE)) / RATE
    hero, macro, push, over, hist, voice, end = (T[k] for k in ('hero', 'macro', 'push', 'handover', 'history', 'voice', 'end'))
    calm, short = bool(T['calm']), end < 9
    mix = np.zeros((2, len(t)))

    # The ground: an open fifth that is already there when the picture begins
    bed = shape(t, (0, 0), (min(1.4, macro), .55), (hero, 1), (over, .72), (hist, .5), (min(voice + 1, end - .4), .24), (end, .16))
    mix += bowed(t, NOTE['D2'], rng, .75) * bed * .50
    mix += bowed(t, NOTE['A2'], rng, .7) * bed * shape(t, (0, .2), (hero, 1), (end, .7)) * .30
    # The swell under the whole emblem
    swell = shape(t, (0, 0), (macro, .02), (hero, 1), (push + (over - push) * .6, .55), (over + (hist - over) * .5, .1), (end, 0))
    for n, g in (('D3', .34), ('A3', .24)) + ((('E3', .10),) if calm else (('E4', .11), ('D4', .13))):
        mix += bowed(t, NOTE[n], rng, .8 if calm else 1.05) * swell * g
    # The depth: felt more than heard, as the eye opens round the camera
    deep = shape(t, (0, 0), (hero, .25), (over, 1), (over + (hist - over) * .55, .25), (end, .06))
    mix += np.sin(2 * np.pi * NOTE['D1'] * t + .4 * np.sin(2 * np.pi * .13 * t)) * deep * (.13 if calm else .19)
    # Air, for the distance travelled: it rises toward the pass and falls away to the ground
    go = shape(t, (0, .15), (macro, .22), (hero, .12), (over, 1), (hist, .3), (end, .08))
    mix += air(len(t), rng, 180, 900) * go * (.030 if calm else .050)
    mix += air(len(t), rng, 1800, 5200) * go * go * (.006 if calm else .012)

    # The four notes. The last falls on the complete emblem.
    if calm:
        notes = [('A3', macro * .75, .30), ('D3', hero - .15, .40)]
    elif short:
        notes = [('D4', .10, .20), ('A4', macro + .20, .22), ('G4', macro + .72, .20), ('E4', hero - .12, .30)]
    else:
        step = (hero - macro) / 3.3
        notes = [('D4', macro * .45, .24), ('A4', macro + step * .55, .26), ('G4', macro + step * 1.9, .22), ('E4', hero - .1, .34)]
    for i, (n, at, g) in enumerate(notes):
        mix += bell(t, at, NOTE[n], 2.4 if short else 5 if calm else 4.2, .35 if calm else .8, .38 + .08 * i) * g
        mix += bowed(t, NOTE[n], rng, .7, 3) * shape(t, (0, 0), (at, 0), (at + (.5 if short else 1.4), 1), (at + (1.3 if short else 4), 0)) * .10
    mix += bell(t, hero - .1, NOTE['D3' if not calm else 'D2'], 6, .3) * .26
    # Arrival: one low note, and then room for the voice
    mix += bell(t, hist + (.1 if short else .5), NOTE['D3'], 3 if short else 6, .2, .5) * (.16 if calm else .22)
    if not calm:
        mix += bell(t, hist + (.45 if short else 1.7), NOTE['A3'], 3 if short else 5, .25, .6) * .13

    # Where the ruined city comes up, the music steps back almost to silence
    if 'second' in T:
        mix *= shape(t, (0, 1), (T['second'] - 1.2, 1), (T['second'] + 1.0, .10), (end, .16))

    mix = hall(mix, rng, 2.6 if short else 5.4 if calm else 4.6, .34 if short else .46)
    mix = sosfilt(butter(2, 27, 'high', fs=RATE, output='sos'), mix)
    mix *= ramp(t, 0, .05) * (1 - ramp(t, end - (.5 if short else 2.2), end) * (.6 if short else 1))
    mix *= 1 - ramp(t, end - .06, end)
    loud = np.sqrt(np.mean(mix[:, int(max(0, hero - 2) * RATE):int((hero + 2) * RATE)] ** 2))
    mix *= 10 ** ((-24 if calm else -21) / 20) / loud
    return np.tanh(mix * 1.05) * .92


def main():
    editions = json.loads((ROOT / 'data/originals/editions.json').read_text())['editions']
    for name in sys.argv[1:] or editions:
        x = compose(name, editions[name])
        out = ROOT / f'assets/originals/opening-{name}.mp3'
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '2', '-i', '-', '-b:a', '160k', str(out)], input=x.T.astype('<f4').tobytes(), check=True)
        print(f'{out.name}: {x.shape[1] / RATE:.1f} s, peak {20 * np.log10(np.abs(x).max()):.1f} dB')


if __name__ == '__main__':
    main()
