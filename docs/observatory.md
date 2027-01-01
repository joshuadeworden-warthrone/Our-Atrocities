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

**The doubt is drawn.** When the clock of a century is unsure by enough to see, `labels.js` draws a broken line through the chosen thing, the sun and the moon (or a planet or bright star): one standard error of the earth's turning to either side. Only the turning is unsure, so everything moves along the circle around the pole and keeps its place among the stars. In Sky Through Time every number gets the values at both ends of that doubt (`range` in `records.js`), and an eclipse also how deep it may have been at its deepest (`depth`). The words above that sky say that it is computed, which of the proposed skies it is, and what the record as a whole can bear.

## Opening, and what you are seeing

- `loading()` in `build_observatory.py` puts a picture in the sky's place on all six moving pages. It is plain HTML with one short script, so it shows before anything else has arrived. `loading.js` counts the files: wrap every fetch that a sky waits for in `follow()`, and call `opened(stage)` instead of adding the class `ready` by hand. After ten seconds it says that it is slow.
- `seeing.js` lists what stands in the view. The Living Sky keeps that list beside the sky, and the layer `kinds` writes under each name what it is. Films and the other pages leave both off unless they ask for them.

## Sky Through Time

`sky-through-time.html` holds eleven old records against the sky of their day. `scripts/build_through.py` writes it (through `build_observatory.py`) from `data/observatory/records.json`; `assets/js/observatory/through.js` runs it, `records.js` does its measuring and `eye.js` turns the view.

- A record has its words (`record`, and `by`, which says whose words they are and whether we shortened them), a `story`, two to four `readings`, a `verdict` (`agrees`, `open` or `fails`), what the sky `settles`, what it `cannot`, and `sources`. Everything is in both languages, and the build stops if a part is missing.
- A reading is one sky to try: `at` is the moment at Greenwich, `place` another place than the record's, `run` the minutes before and after that the slider covers, `fov` and `close` the two views. The view holds `see` (a body), `mark` (a point in `records.js`), `see_star` or, with `north`, the still point of the sky.
- `measure` lists the numbers under the sky, and `expect` what they must be. `check_sky.mjs` measures them all again, so a text cannot drift away from the sky.
- `run: "ages"` turns the slider into five thousand years of the same spring evening. `even: true` lets the earth turn as if the tides had never slowed it.
- Times are counted from the place's own noon. A clock that is unsure by a minute or more says so.
- To add a record: open its sources, compute its sky first, write the text from the numbers, and say what the sky cannot tell. A record with only one possible reading belongs in the Living Sky's moments instead.


## The Sky and Power

`sky-and-power.html` (`scripts/build_power_sky.py`) tells of nine times that a question about the sky met a church, a court, a crowd or a state: Anaxagoras, Hypatia, the Maya books, the observatory of Istanbul, Bruno, the book of Copernicus, the Ming law and the eclipse of 1629, the astronomers of Pulkovo, and Maunakea. It uses the script and the layout of Sky Through Time (`through.js`, `through.css`); the page names its list in `data-list`.

A case in `data/observatory/power.json` has `record` and `by` (what was said, and who says so; a summary is called one), `power` (who could decide), `story`, `readings` (one or two computed skies with `expect`), `shows` (what the evidence shows), `claim` with `rating` and `why`, `after`, `links` and `sources`.

- `claim` is a sentence that people often repeat, and `rating` is one of the site's five ratings (`data/evidence-ratings.json`). It rates the sentence, not the event.
- Where historians disagree, both are named. Where a source gave us no number, the text gives none.
- The comet of 1577 is not drawn: the model has no comet orbits.
- `width` is the covered part of the sun's width, as the forecasters of 1629 counted it; `hidden` is the covered part of its area.
- Galileo has his own pages (`web/galileo.html`, the film, a bench in the Age of Discovery) and is only linked. If words about 1616 change, run `python3 scripts/build_network.py --check`.
- `node scripts/build_og.js --sky-and-power` draws the pictures.

## The Sacred Sky

`sacred-sky.html` takes one thing in the sky (the Pleiades, Orion, the Dipper, the Milky Way, Canopus, Arcturus, Venus, the moon, the sun, the star of Bethlehem) and lets different peoples speak of it. `data/observatory/sacred.json` holds ten things and 35 voices; `scripts/build_sacred.py` writes them all into the page as plain HTML and stops when a text, a language or a source is missing. `assets/js/observatory/sacred.js` moves the sky; `voices.js` holds the parts that need no page, so `check_sky.mjs` measures every number in the texts with the same code.

A voice has: `kind` (`practice`, a living tradition; `belief`; `text`, words of an old text; `claim`, a later idea that is tested), `living`, `people`, `when`, `title`, `text`, `see` (what the computed sky shows), `limit` (what to keep in mind), `quote`, `place`, `at` (year, month, day, hour, minute by the sun of the place; -699 is 700 BCE), `aim` (a star, a body, `north`, or right ascension and declination), `fov`, `slide` (`minute` runs through the night, `day` through the year at one hour), `expect` (the numbers shown, with the values the text relies on), `names` and `lines` (stars by name, or letter and constellation).

- Lines are drawn only where a source tells which stars belong together. For Sah, the True Shepherd and Kesil no source does, so there is a name and no figure.
- The rules for living peoples are in `docs/evidence-standard.md`, section 21.
- `node scripts/build_og.js --sacred` draws the pictures.

## Age of Discovery

`age-of-discovery.html` holds ten benches, each an instrument or a measurement that visitors do themselves: a bowl sundial, the rings that showed the sky sliding, the gears from Antikythera, an astrolabe, the great arc of Samarkand, Mars on a circle and an ellipse, the phases of Venus, a sextant, Leavitt's beating stars and Payne's spectra. `data/observatory/benches.json` holds their texts; `scripts/build_discovery.py` writes them into the page as plain HTML. `bench.js` does the measuring and needs no page, `draw-bench.js` draws the instruments as SVG for the room they have (so no graphics card is needed), and `discovery.js` runs the page.

- A bench has `story`, `do` (what to try), `found` (what it showed), `limit` (what it did not), `price` (who paid, who was left out or harmed), `slide`, `choices`, `expect`, `more` and `sources`. Everything is in both languages, and the build stops if a part is missing.
- `expect` lists the numbers that the text relies on: at slider position `v`, `key` must be `is`, give or take `by`. With `v` -1 it is a value over the whole slider, such as the largest miss. `check_sky.mjs` measures them all.
- What is simplified: the pin and slot swing the moon by an even 5 degrees; the start of the gears (1 January 100 BCE) is our choice; Kepler's ellipse is the one that fits the computed Mars of 1604 to 1606 best; the beating stars have their real periods and brightness but a curve of ours; one pressure stands for all stars. The page says so under "What it did not".
- On a narrow screen only the first picture of a bench is drawn (the dial without its gears, the horizon without the sextant).
- `node scripts/build_og.js --discovery` draws the pictures.

## Sky Lessons

`sky-lessons.html` (`scripts/build_lessons.py`) holds six guided lessons for beginners, 29 steps in all: north, the turning sky, planets, the moon, the sun's year, and testing an old record.

Each lesson in `data/observatory/lessons.json` has a place, a moment, steps, something to try outside, links onward and sources. Everything stands in the page as HTML, so it can be read without a script.

- A finished lesson is remembered by `assets/js/sky-learned.js`, which watches for the case that `sky-lessons.js` marks as done (docs/academy.md). It stands outside `assets/js/observatory/`, because every change in that folder puts a new stamp on all of the Observatory's pages and on the Sanctuary's.
- A step has a `goal`: pick a star or a body (`pick`), bring a measured number into a range (`what` with `is`/`by`, `min` or `max`), move the slider by an amount (`slid`), or answer a question (`ask`, the number of the right option). `lessons.js` decides when a step is done and needs no page.
- `slide` is the slider: minutes, days, `starday` (the time in which the stars come round once, so that they stand still while a planet moves) or latitude. `solve` is where "Show me" takes it.
- Hours are mean solar time at the place.
- `node scripts/check_sky.mjs` solves every step with the computed sky, and tests the facts that the texts state.
- Wrong answers get their own explanation. There is no score, and nothing is stored.
- The match in the lesson on the Babylonian eclipse is not fully independent, because the clock rule for ancient times was drawn from old eclipse records. The lesson says so.
- No teacher or astronomer has reviewed the lessons.

## Two Skies

`two-skies.html` (`scripts/build_two_skies.py`) puts the heavens of two dates side by side: seven ready pairs, and two moments of the visitor's own.

Each pair in `data/observatory/pairs.json` has two sides (place, local date and hour, where to look), a question, what changed, what did not, what is unsure, and sources. All of it stands in the page as HTML.

- `pairs.js` measures and needs no page. A row's `what` is a kind and a name, such as `pole:Thuban` or `gap:jupiter:saturn`. `expect` holds the number for each side. `node scripts/check_sky.mjs` compares them with the computed sky, and tests the statements about 1100, 1582 and 1623 in the texts.
- `two-skies.js` runs the engine of the Living Sky twice (`Scene`, one shared star catalogue). A hand on one sky moves the other by the same angles until "Move together" is switched off. The slider turns both by the same hours.
- The table "Both skies in words" says what stands in both, for a screen reader or a device that cannot draw.
- A pair of one's own is written into the address (`#own/year,month,day,hour,minute,latitude,longitude/...`, the year counted as astronomers do), and nowhere else.
- The hour of old dates is unsure, and the page writes by how much. The constellation lines are today's Western ones on both sides.

## The Celestial Globe

`celestial-globe.html` (`scripts/build_globe.py`) is one globe to turn by hand, in the dress of seven: the visitor's own, the Farnese Atlas, al-Sahli's of 1080 or 1085, Santucci's armillary sphere, Blaeu's of 1602, one from Lahore and the bronze one of Beijing.

Each globe in `data/observatory/globes.json` has a story, a starting position, two or three views worth trying, what is unsure or left out, power and price, and sources. All of it stands in the page as HTML.

- `globe.js` does the reckoning and needs no page: the sun of a day, the stars of a century, the turn of the globe in its stand, rising and setting, and the eye outside or inside. `draw-globe.js` draws on a canvas, without a graphics card. `globe-room.js` holds the hand, the keys, the list and the views.
- `look` says how a globe is dressed: `skin` (its stuff), `figures` (`old`: Ptolemy's 48; `south`: with the twelve of about 1600; `all`: today's 88) and `stars` (the faintest drawn; 0 for a globe that has none).
- `set` in a view changes only what it names. A text about a view goes away when the visitor changes the place, the day or the century, because it may no longer be true. It stays while the globe is only turned.
- Seen from outside, the figures are mirrored, as on every real globe. The button "Look from inside" shows the sky the right way round.
- Simplified: hours are counted by the sun (no time zones, no equation of time), days by today's calendar in every century, the tilt of the axis is that of today, and there is no air. Over 6,000 years the tilt changes by about one degree. The pictures are ours: lines and materials, not the engravings of the real globes, and the globe of Beijing carries Chinese figures that we do not draw. The page says so.
- `expect` holds the numbers that the texts state. `node scripts/check_sky.mjs` measures them, holds the globe's sun and stars against the real sky, and checks the mirror.
- `node scripts/build_og.js --globe` draws the pictures. Nothing the visitor does here is kept.

## The Sky Laboratory

`sky-laboratory.html` (`scripts/build_laboratory.py`) holds eight experiments: phases, seasons, eclipses, the loops of the planets, gravity, the telescope, spectra and the sundial. Age of Discovery asks what one instrument showed at one moment in history; the laboratory lets visitors change the cause and see what disappears.

Each experiment in `data/observatory/experiments.json` has a question with guesses, two to four sliders (and choices or switches), three tasks, the answer, how people found out, power and price, what the model leaves out, and sources. All of it stands in the page as HTML.

- `lab.js` does the reckoning and needs no page. `RUN` gives what comes out, `DONE` says when a task is solved. `draw-lab.js` draws (SVG), `laboratory.js` turns the controls.
- A task counts when the sliders have rested there for about half a second, so that passing by is not enough.
- A wrong guess is not corrected at once. The answer opens when all three tasks are done, or when the visitor opens it.
- Guesses and finished tasks are kept nowhere. They are gone when the page is closed.
- These are models, simple on purpose: even circles in the phases, eclipses and loops, one star and one planet for gravity, a perfect lens. `limit` says so in each. The close pair of stars and Light 3 are made up, and the texts say that.
- `expect` holds the numbers that the texts state, and `solve` one way to do each task. `node scripts/check_sky.mjs` tests both, that no task is done at the start, and that the seasons and the sundial's clock agree with the real sky of 2027.
- A new experiment needs an entry in the JSON, `RUN`, `DONE`, a drawing and its readings (`READ` in `laboratory.js`). The build stops if a text is missing in one language.

## Beyond Earth

`beyond-earth.html` is one flight from 300 km above the ground to the edge of what can be seen, with ten stops and an experiment at each: Newton's cannon, a laser echo from the moon, Voyager 1, the parallax of 61 Cygni, the shadows of TRAPPIST-1, a constellation from the side, the star S2, Hubble's lamp in Andromeda, his 24 nebulae, and the oldest light. `data/observatory/stops.json` holds the texts (built like a bench of Age of Discovery, plus `view`: distance as the power of ten in meters, and the side it is seen from); `scripts/build_beyond.py` writes them into the page as plain HTML. `space.js` draws space on an ordinary canvas, so no graphics card is needed; `far.js` measures and needs no page; `draw-far.js` draws the experiments as SVG; `beyond.js` runs the page. `#s2` leads to a stop, `#s2/try` to its experiment.

What stands where:

- **Stars:** the 10,050 of the HYG catalogue that have a usable distance and are bright to the eye or near to us (`far-stars.bin`, 11 bytes each: right ascension, declination, distance, true brightness, color). **Galaxies:** 10,042 of the OpenNGC catalogue, placed by their redshift (`far-galaxies.bin`, 9 bytes each). `far.json` holds the stars that are named or belong to a figure. `python3 -I scripts/build_far_data.py <hyg.csv> <NGC.csv>` writes all three.
- **Distances of neighbors:** Triangulum Galaxy 840 kpc (arXiv 2304.00037), Large Magellanic Cloud 49.59 kpc (Pietrzynski 2019), Small Magellanic Cloud 62.44 kpc (Graczyk 2020). The edge and the age use the Planck 2018 numbers.
- **Voyager 1** flies a straight, even line through two dated distances: 40.1 times earth to sun on February 14, 1990, and one light-day from the earth on November 18, 2026, 10:16 UT.

What is simplified, and said on the page:

- The Milky Way from outside is a drawing after measured arms, and the shapes of the near galaxies are drawn. Planets are dots much larger than life.
- Galaxies placed by redshift stand a little nearer or farther than they are, because they also move on their own. The dark wedges are where our own galaxy hides what lies behind.
- The cannon knows no air. The dip of a TRAPPIST-1 planet is worked out from its published size, with an evenly bright star. The figures turn as if the stars stood still.
- Space is shown at one moment; the light that we see from far away is old.

`expect` works as for the benches, and `check_sky.mjs` measures every number. `node scripts/build_og.js --beyond` draws the pictures.

## The Celestial Sanctuary

`celestial-sanctuary.html` is the sky of tonight over the visitor's place with three doors: **Sit** (a time of quiet, at true speed or with the whole night passing), **Remember** (a year, and a star whose light set out then) and **Kept** (the lights a visitor has kept). `scripts/build_celestial.py` writes the page, `celestial.js` runs it, and `lights.js` works out the rest without a page. `#sit`, `#remember` and `#kept` open a door; `#event=<id>` finds the light for a record.

- **Which star.** `lights.json` holds how sure the distance of each named star is, as `[star, light-years]`: the larger of the error in the 1997 Hipparcos catalogue and the difference between that and the newer distance in `stars.json`. Stars unsure by more than a tenth, or fainter than magnitude 4.6, are not used. `python3 -I scripts/build_star_lights.py <catalogue.csv>` writes it. A star answers for a year when its light set out within that error (at least 0.3 years) and half a year; among those that can rise at the place, the nearest in time, surest, brightest and named come first. When none fits the page says so and shows the closest. For the last few years it says when the light will arrive.
- **The archive.** `light-events.json` is written with the page: the published records that have a candle in the Eternal Flame and a first year. Decades such as "1880s" are left out.
- **The sky of a past night** is the middle of the night after that day. The page says that the hour is our choice and the weather unknown.
- **What is private.** Kept lights are the list `lights` in the Sanctuary's own saved data (`oa-sanctuary`, see `state.js`), so its copies, merging and erasing cover them. Nothing is saved before the visitor presses Keep. What they write never goes into an address, a request or Theia. The place is the one of the Living Sky (`oa-observatory`).
- `node scripts/build_og.js --celestial` draws the pictures. `check_sky.mjs` part 11 checks every year since 1500 from four latitudes.

## The Celestial Codex

`celestial-codex.html` lists things in the sky in order of how old their light is, and each has a page in `codex/`. `scripts/build_codex.py` writes them all from `data/observatory/codex.json`, and `codex.js` adds how old the light is at this moment, where the thing stands over the visitor's place, and the search. Without JavaScript the pages are complete, with rounded ages.

- **A record** has `facts` (measured), `seen` (records), `told` (belief, story, symbol), `found` (the history of the discovery), `now` (today's science) and `open` (what is not settled). The margin of the page names the kind of knowledge, so nothing may stand under the wrong one. Every statement has `src`: keys of `sources`, or `@benches:mars` and the like for a part of the Observatory that lists its own sources. The build stops when a statement has no source, a language is missing or a link leads nowhere.
- **Links.** `voices`, `tests` and `more` lead to The Sacred Sky, to the parts where a visitor can test something, and to a film or a record of the archive. `see` is what `observatory.html#see=` finds; the constant `CODEX` in `app.js` leads back.
- **Pictures** stand in `assets/observatory/codex/` with a small one (`-s`) for the list. `picture.shows` says when, by what, and what is not as an eye would see it (chosen colors, radar, many pictures joined). Credit and license were read on each file's page on Wikimedia Commons.
- `node scripts/build_og.js --codex` draws the sharing pictures. Then run `build_observatory.py` again.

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
- `node scripts/test_observatory.mjs`: does it answer? Mouse, keys, fingers, search, dates, layers, moments, Spanish, reduced motion, no graphics card, a graphics card that stops, no network, no JavaScript, the film's skies, the Sanctuary, the other experiences and every record of the Codex.

## Left for later

- The laboratory has eight experiments. The armillary sphere, the celestial globe and a mechanical model of the solar system are still missing.
- Six experiences are planned. All six have a first version, with one film, and the Codex has sixteen records: Uranus, Neptune, the southern stars and much else are missing from it. The celestial globe and the rest of the laboratory are not begun. Age of Discovery still lacks China, India, the Maya and the Pacific.
- No real phone, Safari, screen reader or graphics card has been tried. No astronomer or historian has read it. The Spanish is our own.
