# The Virtual Museum

An exhibition is a documentary film that the browser draws while a voice reads it, with the evidence for each claim beside it. One data file holds everything; no exhibition needs its own code, except a 3D scene.

What an exhibition may say is in section 20 of the [evidence standard](evidence-standard.md).

## The parts

| Part | Where | What it does |
|---|---|---|
| Data | `data/museum/<id>.json` | Chapters, scenes, lines, shots, claims, journeys, objects, sources, pictures and study guide, in English and Spanish |
| Voice | `scripts/build_museum_audio.py` | Reads each scene aloud and writes `assets/museum/<id>/<lang>/<scene>.mp3` and `timing.json` (when each line and subtitle starts) |
| Page | `scripts/build_museum.py` | Checks the data and writes the page with every word, claim, source and credit as plain HTML |
| Time | `timeline.js` | Turns the timing into one line of time, and names moments as marks |
| Clock | `clock.js` | The voice leads. Without a voice the clock keeps time by itself |
| Director | `stage.js` | Draws the moment it is given: `photo.js`, `map.js`, `diagrams.js`, and 3D scenes such as `newgrange.js` |
| Player | `player.js` | Controls, the three modes, evidence, bookmarks, links and class view |
| Object viewer | `viewer.js` | One photograph up close, with notes |
| Memory | `store.js` | Place, bookmarks and settings, in this browser only |

The scripts are in `assets/js/museum/`.

**Marks.** A mark is `{ "scene": "shanidar", "at": 3.5 }`: halfway through the fourth line. Shots, notes, claims, bookmarks and links are all marks, so the camera turns at the same sentence in both languages, at every speed and in every journey.

**The same moment always gives the same picture.** Nothing on the stage remembers what came before. That is why seeking, links and changing the language work, and why a test can look at any frame.

**What is held.** Only the scene on the screen and the next one. Every other scene is taken down and its 3D memory released.

## Shots

- `photo`: `img`, and a camera that goes `from` one view `to` another. A view is `[x, y, width]` in parts of the picture; a width above 1 shows all of it. `notes` are pinned to points on the picture.
- `map`: views are `[longitude, latitude, degrees across]`, with `marks`.
- `diagram`: a drawing in `diagrams.js`, by `name`.
- `model`: a 3D scene in its own file with a `build()`, and `alt`, the drawing that stands in when 3D is off, missing or lost.

`sensitive: true` on a shot lets the visitor hide it.

## Adding an exhibition

1. Write `data/museum/<id>.json`. Copy the shape of `origins-of-belief.json`.
2. Put the pictures in `assets/museum/<id>/`, at 1920, 960 and 320 pixels wide.
3. Record the voice: `python scripts/build_museum_audio.py <id> --voices <folder>`. It uses [Kokoro](https://github.com/hexgrad/kokoro), which is free, runs on an ordinary computer and sends nothing anywhere. Only scenes whose words changed are read again.
4. Run `python3 scripts/build_pages.py`, then `node scripts/build_og.js --museum`, then `python3 scripts/build_pages.py` again.
5. Run `node scripts/test_museum.mjs`, and look at every shot at phone, tablet and desktop size, in both languages.

The build stops when a source, a translation, a picture or a license is missing, or when the voice does not match the words.

## Ways to link in

`museum/<id>.html#scene=<scene>&at=<line>`, `#object=<object>`, `#journey=<journey>`, `#mode=explore`, `#mode=investigate`, `#guide`, `#script`, `#sources`. Do not rename scenes or objects once they are public.

## What it costs, measured

Measured on 2026-12-27 on a test computer **without a graphics card**, so these are not frame rates for a real phone or laptop. No real phone, no Safari and no screen reader has been tried yet.

| | Desktop, 1280 wide | Phone size, on a line as fast as 4G (9 Mbit/s) |
|---|---|---|
| Fetched to open the page | 1.7 MB | 1.5 MB |
| Ready to play | 0.3 s (local) | 1.4 s |
| From pressing play to the voice | 0.13 s | 0.12 s |
| Jump to a scene not yet fetched: voice | under 0.05 s | up to 0.21 s |
| Jump to a scene not yet fetched: picture | 0.02 to 0.19 s | 0.03 to 0.8 s; Newgrange in 3D 1.5 s |

- The whole film in one language: about 4 MB of voice, plus pictures. All files of the exhibition in both languages: 19 MB.
- Voice and picture stay within about 0.01 s of each other while the film plays.
- Memory for scripts is about 4 MB, and the same after one, two and three rounds through all sixteen scenes.
- three.js (about 190 KB compressed) is fetched only when Newgrange is next.
- The budget for a new exhibition: 2 MB to open, 6 MB of voice per language, 750 KB for a picture at its largest.

## Left for later

A tour of the exhibitions chosen for a visitor, once there are several. Subtitles in more languages. A recorded human voice, if the owner wants one.
