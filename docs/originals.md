# The opening of Our Atrocities Originals

One camera move, drawn live in the browser: a stroke on the engraved time wheel, back past the turning Earth to the whole golden eye, then through the eye and down to the place the film is about. The part from the eye to the ground is called **Through the Eye of History**.

State: a prototype for review. `originals-opening.html` shows it. The page is not in the menu or the site map and asks search engines to stay away. There is no Originals documentary yet; the two worked places are Rome, 1748, and Hiroshima, 1945.

## The parts

| Part | Where |
|---|---|
| Times of the editions | `data/originals/editions.json`, read by both the picture and the sound |
| Places, pictures, sources, licenses | `data/originals/places.json` |
| The camera move | `score()` in `assets/js/originals/opening.js` |
| Eye, time wheel, torch | `emblem.js`, traced from `assets/img/logo-still.webp` |
| Earth and ground | `earth.js` |
| Focus, glow, film tone | `lens.js` |
| Words on the picture | `titles.js` |
| Sound | `scripts/build_originals_sound.py`, computed, no samples |
| Satellite ground of a place | `scripts/build_originals_ground.py` |
| A film file | `node scripts/film_originals.mjs <edition> <place> 1920x1080 out.mp4` |
| Tests | `node scripts/test_originals.mjs` |

The same second always gives the same picture. That is why seeking, filming and testing work.

## What is true in it

- **The wheel** carries fifty-six centuries, 3500 BCE to the end of our own, one stroke for ten years, all the way around: where our century ends, 3500 BCE begins again. The strokes that pass at the start are those around the year of the film (`wheel`).
- **The fire** has the shape and colors of the flame in the site's emblem (`assets/img/logo-flame.webp`), traced as curves in `emblem.js` and set in motion.
- **The ground** is real: NASA Blue Marble, then five nested squares of the Sentinel-2 composite of 2021 (1500, 560, 200, 64 and 14 km wide), each at its exact bounds. All five went through one and the same color change, so no square shows against the next. The change from the colors of the Blue Marble to the satellite's own happens for the whole view at once, by height (`tone`, `close` in `earth.js`). Open sea without satellite data has the sea color of the Blue Marble. So the city seen before the historical picture is the city of today, and must not be called anything else.
- **Before the historical picture comes**, all of the ground takes its tone (`tint`), and the sheet has soft edges, so that no edge is seen.
- **The historical picture** lies on the ground at its own bounds. How well it fits is written in `pictures.fit` and shown on the page.
- **The light, the emblem and the turning speed of the Earth** are staged.

## The editions

`short` is upright, has no title card, and lets the voice begin at 2 seconds, on the emblem. `standard`, `prestige` and `remembrance` are wide. `remembrance` has less light and color, a lower torch, two notes in place of four, and near silence when the second picture comes up. Its historical picture fades in evenly and never spreads outward from a point, because at Hiroshima that would copy the explosion.

With reduced motion there is no camera move: four still pictures, one after the other.

## Meeting the Historical Atlas

At `handover` the camera looks at the center of the Earth from 2.2 Earth radii above the ground, north up, 50 degrees high, with the place in the middle and the emblem out of view. The page sends `originals:handover` on `window` with `{ place, lat, lng, altitude, fov, speed }`; `speed` is in halvings of the altitude per second. An Atlas page can stop the opening there and go on by itself from the same view. A film simply continues.

## Adding a place

Add it to `places.json` with `lat`, `lng`, `wheel` (the year the wheel shows), `altitude` (where the camera ends, in Earth radii), the five satellite squares with their `tone`, a `tint` and one or two historical pictures with their bounds, source and license. The tests check that every square holds the place and is square on the ground.

## Not checked

A real phone, Safari, a graphics card, a screen reader. The sound was checked by measurement (loudness, peaks, timing), not by ear.

## Before a museum film

Both films of the Virtual Museum begin with the prestige edition: `galileo` at `padua`, `origins-of-belief` at `manos`. `assets/js/museum/prologue.js` plays it; [museum.md](museum.md) says when.

Neither place has a historical picture, because we have none that shows it from above in its time. The words on the screen say that the ground is today's (`note`), and the film's own first picture is the historical one. `dusk` lets the evening fall on the ground at the end, for a film that begins with a night sky. `small` says that there are half-size squares for phones. `es` holds the words in Spanish.

The wheel of `manos` stands at 3300 BCE, close to the first writing. The hands are older than every mark on the wheel, and the film's credits say so. Where the ground has deep shadows and no large water, run `build_originals_ground.py` with `--dry`.
