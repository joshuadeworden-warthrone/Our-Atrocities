# The Celestial Observatory

`observatory.html` is the Living Sky: the real sky over any place on earth, from 3000 BCE to the year 3000. The first film played on it is "Galileo and the Moving Earth" (`museum/galileo.html`), which runs on the [museum's film engine](museum.md). What either may say is in section 21 of the [evidence standard](evidence-standard.md).

## The parts

| Part | Where | What it does |
|---|---|---|
| Page | `scripts/build_observatory.py` | Writes `observatory.html`, with the moments, the limits and the credits as plain HTML |
| Stars | `scripts/build_sky_stars.py` | Packs the HYG catalogue into `stars-1.bin` (the bright ones, fetched first), `stars-2.bin` (the faint ones, fetched after) and `stars.json` (names and constellation lines) |
| Orbits | `scripts/build_sky_tables.mjs` | Shortens the published tables for the planets and the moon into `orbits.json` |
| Time | `time.js`, `places.js` | Calendars, the slowing of the earth, places and their clocks |
| Turning | `frames.js` | From the axes of the year 2000 to north, east and up at one place and moment |
| Bodies | `orbits.js`, `bodies.js` | Where the sun, moon, planets and Jupiter's four large moons stand, how large and bright they look and how they are lit |
| Events | `events.js` | Rising and setting, phases, eclipses |
| Drawing | `scene.js`, `gl.js`, `flat.js`, `labels.js`, `look.js` | One picture for one moment. `gl.js` uses the graphics card, `flat.js` draws the same sky without one |
| Controls | `app.js` | Dragging, zooming, keys, the cards, the search, the date form. Everything a visitor touches is here |
| Film shot | `shot.js` | The same sky as a shot in a film |
| Moments | `data/observatory/moments.json` | Seven skies that people wrote about, with sources |

The scripts are in `assets/js/observatory/`, the data in `data/observatory/`. Nothing is asked of another server.

**One number for time.** `d` is the count of days since noon at Greenwich on 1 January 2000. Dates before 15 October 1582 are in the Julian calendar, as historians write them. Between 1900 and 2100 a listed place uses its own clock; outside that, the sun's time at that place, and the date form says which.

**The same moment always gives the same sky.** `scene.set({ d, lat, lon })` and `scene.render()` depend on nothing that came before, except how the eye is turned.

## How right it is

`node scripts/check_sky.mjs` holds the engine against numbers that other programs computed (`scripts/sky_reference.json`, from JPL's DE422 and from Astronomy Engine), against published eclipse times, and against what Galileo drew. Largest differences found, in arcseconds (the full moon is about 1,870 wide):

| Years | Sun | Moon | Mercury, Venus | Mars | Jupiter | Saturn | Uranus, Neptune |
|---|---|---|---|---|---|---|---|
| 1500 to 3000 | 1 | 6 | 8 | 28 | 12 | 15 | 24 |
| 2000 BCE to 1500 | 1 | 54 | 8 | 32 | 65 | 92 | 90 |
| 3000 to 2000 BCE | 2 | 77 | 10 | 27 | 177 | 330 | 90 |

These come from all 708 dates that were compared; the check in the repository keeps 118 of them.

What it does not know, and says on the page:

- **The clock of ancient dates.** The earth's turning slows unevenly. Around 1000 BCE an hour may be off by ten minutes, and around 3000 BCE by two and a half hours. The date shows this doubt.
- **Mountains, weather and city lights** are left out. The horizon is flat.
- **Twilight, the glow of the air and the corona** are drawings of what an eye would see, not measurements.
- Comets, satellites, novae and stars that change their brightness are not in it.

## A sky in a film

```json
{ "at": 2, "type": "sky", "alt": "notes", "place": { "lat": 45.41, "lon": 11.88 }, "eyepiece": true, "stars": true,
  "keys": [ { "at": 2, "t": [1610, 1, 7, 17, 0], "see": "jupiter", "fov": 0.4 } ], "say": { "en": "…", "es": "…" } }
```

- `keys` are the moments between which the camera moves. `t` is year, month, day, hour and minute at Greenwich. Look at a body with `see`, at a point of the horizon with `az` and `alt`, or at a star's place with `radec`. `even: true` lets time run evenly.
- `stars: true` looks at the stars with north up instead of from the ground. `eyepiece` gives a round field. `track` draws a body's path. `clock` is `"date"`, `"time"` or `false`. `say` is the small label; use it to say when the picture shows more than people could see at the time.
- `alt` names the drawing that stands in when there is no graphics card. It is not optional.

To add another film, follow "Adding an exhibition" in [museum.md](museum.md).

## In the Sanctuary

The place called "Under the stars" uses the same bright stars, turned to the hour and the visitor's time zone, looking south (north, in the southern hemisphere). The files are fetched only when that place is opened. Saved altars are not touched. The small picture of the place in the menu still shows the older sky.

## What it costs

Measured compressed: 12 KB for the page, 47 KB of scripts, 145 KB of data before the first sky, then 353 KB of faint stars. The pictures of the moon and planets are fetched when needed (moon 122 KB, or 442 KB on a large screen). The film adds 11 MB in all, both languages and every picture size; a visitor fetches one scene at a time.

## Tests

- `node scripts/check_sky.mjs`: is the sky right? A second or two, no browser.
- `node scripts/test_observatory.mjs`: does it answer? Mouse, keys, fingers, search, dates, layers, moments, Spanish, reduced motion, no graphics card, a graphics card that stops, no network, no JavaScript, the film's skies and the Sanctuary.

## Left for later

- Six experiences are planned. Living Sky and the first film are done. Sky Through Time, The Sacred Sky, more of Age of Discovery, Beyond Earth and Celestial Sanctuary are not begun, nor are the Celestial Codex, the instruments and the laboratory.
- No real phone, Safari, screen reader or graphics card has been tried. No astronomer or historian has read it. The Spanish is our own.
