"""Work out the days in data/sanctuary-calendar.json that move from year to year, and write them into that file. Run by hand, never by the site build.

    pip install ephem holidays convertdate hijridate lunardate python-dateutil
    python3 scripts/make_sacred_dates.py [last year]

Each entry with a "rule" gets its "dates". No date is typed by hand. Hindu, Jain, Buddhist and Sikh days come from the tables of the holidays package,
and each is checked here against the moon over New Delhi: the script stops if one lies more than a day from the lunar day it should fall on.
Rules: docs/evidence-standard.md, section 19.
"""
import json, math, sys
from datetime import date, datetime, timedelta
from pathlib import Path
import ephem
from convertdate import bahai, hebrew
from dateutil.easter import EASTER_ORTHODOX, easter
from hijridate import Gregorian, Hijri
from holidays.calendars.hindu import _HinduLunisolar as Hindu
from lunardate import LunarDate

FILE = Path(__file__).resolve().parent.parent / "data/sanctuary-calendar.json"
data = json.loads(FILE.read_text(encoding="utf-8"))
FIRST, LAST = data["from"], int(sys.argv[1]) if len(sys.argv) > 1 else data["until"]
YEARS = range(FIRST, LAST + 1)
# The lunar day (1 to 30, new moon at the end of 30) at a moment of the day in New Delhi
TITHI = {"MAHA_SHIVARATRI": (29, "night"), "HOLI": (16, "rise"), "JANMASHTAMI": (23, "night"), "SHARAD_NAVRATRI": (1, "rise"), "DUSSEHRA": (10, "rise"), "DIWALI_INDIA": (30, "dusk"),
         "GURU_NANAK_JAYANTI": (15, "rise"), "BUDDHA_PURNIMA": (15, "rise"), "MAHAVIR_JAYANTI": (13, "rise"), "SAMVATSARI_PARVA": (5, "rise")}

def longitude(body, t): return math.degrees(ephem.Ecliptic(body(t), epoch=t).lon)

def tithi(day, when):
    o = ephem.Observer(); o.lat, o.lon = "28.61", "77.21"; o.date = datetime(day.year, day.month, day.day) - timedelta(hours=5.5)
    rise = o.next_rising(ephem.Sun()); dusk = o.next_setting(ephem.Sun(), start=rise)
    t = ephem.Date({"rise": rise, "dusk": dusk + 1 / 24, "night": dusk + (1 - (dusk - rise)) / 2}[when])
    return ((longitude(ephem.Moon, t) - longitude(ephem.Sun, t)) % 360) / 12 + 1

def hindu(name):
    goal, when = TITHI[name]; out = []
    for y in YEARS:
        d = date(y, *getattr(Hindu, name + "_DATES")[y])
        off = (tithi(d, when) - (goal + .5) + 15) % 30 - 15
        if abs(off) > 1.5: raise SystemExit(f"{name} on {d} does not fit the moon: {off:.2f} lunar days away")
        out.append(d)
    return out

def jewish(month, day):  # The year of the count changes in autumn, so look at both that touch a year. Purim falls in the last month before Nisan.
    out = []
    for y in YEARS:
        for h in (y + 3760, y + 3761):
            d = date(*hebrew.to_gregorian(h, month or (13 if hebrew.leap(h) else 12), day))
            if d.year == y: out.append(d)
    return out

def islamic(month, day):  # The Umm al-Qura calendar. A year of it is shorter than ours, so a day can come twice.
    days = [Hijri(h, month, day).to_gregorian() for h in range(Gregorian(FIRST, 1, 1).to_hijri().year, Gregorian(LAST, 12, 31).to_hijri().year + 1)]
    return [date(d.year, d.month, d.day) for d in days if d.year in YEARS]

def tehran(day):
    o = ephem.Observer(); o.lat, o.lon = "35.696111", "51.423056"; o.date = datetime(day.year, day.month, day.day, 8); return o.next_setting(ephem.Sun()).datetime()

def twin(y):  # The day after the day, counted from sunset in Tehran, that holds the eighth new moon after Naw-Rúz
    t = ephem.Date(tehran(date(y, *bahai.gregorian_nawruz(y)) - timedelta(1)))
    for _ in range(8): t = ephem.next_new_moon(t)
    new = ephem.Date(t).datetime(); d = new.date() - timedelta(1)
    while tehran(d) < new: d += timedelta(1)
    return d + timedelta(1)

def setsubun(y):  # The day before the sun, seen from Japan, reaches 315 degrees
    t = datetime(y, 2, 1)
    while longitude(ephem.Sun, ephem.Date(t)) < 315: t += timedelta(minutes=1)
    return (t + timedelta(hours=9)).date() - timedelta(1)

def work(rule):
    kind, *more = rule.split(":")
    if kind == "hindu": return hindu(more[0])
    if kind == "jewish": return jewish(int(more[0]), int(more[1]))
    if kind == "islamic": return islamic(int(more[0]), int(more[1]))
    if kind == "chinese": return [LunarDate(y, int(more[0]), int(more[1])).to_solar_date() for y in YEARS]
    if kind == "easter": return [easter(y) + timedelta(int(more[0])) for y in YEARS]
    if kind == "orthodox": return [easter(y, EASTER_ORTHODOX) + timedelta(int(more[0])) for y in YEARS]
    if kind == "nawruz": return [date(y, *bahai.gregorian_nawruz(y)) + timedelta(int(more[0])) for y in YEARS]
    if kind == "twin": return [twin(y) for y in YEARS]
    if kind == "setsubun": return [setsubun(y) for y in YEARS]
    raise SystemExit(f"Unknown rule {rule}")

for d in data["days"]:
    if "rule" in d: d["dates"] = [x.isoformat() for x in sorted(work(d["rule"]))]
data["until"] = LAST
body = ",\n  ".join(json.dumps(d, ensure_ascii=False) for d in data["days"]); faiths = ",\n  ".join(f"{json.dumps(k)}: {json.dumps(v, ensure_ascii=False)}" for k, v in data["faiths"].items())
FILE.write_text(f'{{\n "_note": {json.dumps(data["_note"], ensure_ascii=False)},\n "from": {FIRST},\n "until": {LAST},\n "sky": {json.dumps(data["sky"], ensure_ascii=False)},\n "faiths": {{\n  {faiths}\n }},\n "days": [\n  {body}\n ]\n}}\n', encoding="utf-8")
print(sum("rule" in d for d in data["days"]), "moving days,", FIRST, "to", LAST)
