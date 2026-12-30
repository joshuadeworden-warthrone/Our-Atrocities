# The Virtual Museum

An exhibition is a documentary film that the browser draws while a voice reads it, with the evidence for each claim beside it. One data file holds everything; no exhibition needs its own code, except a 3D scene or a drawing that only it uses.

What an exhibition may say is in section 20 of the [evidence standard](evidence-standard.md).

## The parts

| Part | Where | What it does |
|---|---|---|
| Data | `data/museum/<id>.json` | Chapters, scenes, lines, shots, claims, journeys, objects, sources, pictures and study guide, in English and Spanish |
| Voice | `scripts/build_museum_audio.py` | Reads each scene aloud and writes `assets/museum/<id>/<lang>/<scene>.mp3` and `timing.json` (when each line and subtitle starts) |
| Page | `scripts/build_museum.py` | Checks the data and writes the page with every word, claim, source and credit as plain HTML |
| Time | `timeline.js` | Turns the timing into one line of time, and names moments as marks |
| Clock | `clock.js` | The voice leads. Without a voice the clock keeps time by itself |
| Director | `stage.js` | Draws the moment it is given: `photo.js`, `map.js`, `diagrams.js`, `footage.js`, and 3D scenes such as `newgrange.js` and `gobekli.js`, which share the light, stone and clean-up in `solid.js` |
| Sound | `ambience.js` | A quiet chord and wind under the voice, made by the browser. No sound file |
| Opening | `prologue.js` | The Our Atrocities Originals opening before the full film: see “The opening” |
| Evidence Lens | `lens.js` | A drawer beside the film with two sides. Claims: what is claimed at this moment, and how well it stands. Sources: every sentence and picture of the scene with where it comes from |
| Time ruler | `ruler.js` | Where the scene stands in 300,000 years, on its title |
| Player | `player.js` | Controls, the three modes, evidence, bookmarks, links and class view |
| Object viewer | `viewer.js` | One photograph up close, with notes, a scale bar, and how the object was found and kept |
| Files to take away | `takehome.js` | The words, subtitles, sources and a class sheet, written in the browser when asked for |
| Front page | `lobby.js` | Continue where you stopped, and find a scene by time, region or theme |
| Memory | `store.js` | Place, bookmarks and settings, in this browser only |

The scripts are in `assets/js/museum/`.

**Marks.** A mark is `{ "scene": "shanidar", "at": 3.5 }`: halfway through the fourth line. Shots, notes, claims, bookmarks and links are all marks, so the camera turns at the same sentence in both languages, at every speed and in every journey.

**The same moment always gives the same picture.** Nothing on the stage remembers what came before. That is why seeking, links and changing the language work, and why a test can look at any frame.

**What is held.** Only the scene on the screen and the next one. Every other scene is taken down and its 3D memory released.

## Shots

- `photo`: `img`, and a camera that goes `from` one view `to` another. A view is `[x, y, width]` in parts of the picture; a width above 1 shows all of it. For a picture that stays for more than two sentences, write a `path` instead of `to`: `[{ "at": 1.3, "see": [x, y, width] }]`. The camera rests, travels to each view so that it arrives with the word, and rests again. Move only toward what is being said. `notes` are pinned to points on the picture.
- `map`: views are `[longitude, latitude, degrees across]`, with `marks`.
- `diagram`: a drawing in `diagrams.js`, by `name`.
- `model`: a 3D scene in its own file with a `build()`, and `alt`, the drawing that stands in when 3D is off, missing or lost.
- `footage`: a moving picture. `clip` names an entry in the film's `clips` (`files`, `still`, `kind`, `alt`, `credit`, `license`, `link`, and `changes` if it was cut), and `in` is the second to begin at. It is always silent and follows the film's clock. The first film has none yet; see "Left for later".
- `sky`: the Celestial Observatory's sky, from `assets/js/observatory/shot.js`. How to write one is in [observatory.md](observatory.md).

The way one shot takes over from the last follows from what the two are: from a map the camera goes on down to the place (`arrive`), a page is laid on the table (`lay`; mark the picture with `"paper": true`), a drawing rises out of a picture (`trace`), and a picture opens again from a drawing (`open`). Otherwise they cross. A shot may name its own `turn`: one of these, `cross`, `dip` (through black, for a change of place or time), `light` (through a warm wash), `push`, or `rebuild` (a line passes over the ruin and leaves the reconstruction behind it). A photograph may have `lamp`: a light that moves over it and darkens the rest. A lamp shows only what the photograph holds; it never adds a line or a color.

A film with drawings of its own puts them in `drawings-<name>.js`, says `"drawn": "<name>"`, and builds them from the helpers that `diagrams.js` exports.

`sensitive: true` on a shot lets the visitor hide it.

## The opening

A film with `"opening": { "place": "padua", "edition": "prestige" }` begins, when somebody presses “Watch the film”, with the Originals opening ([originals.md](originals.md)). The place comes from `data/originals/places.json` and needs its words in Spanish (`es`). In the last 1.6 seconds the opening gives way to the film, which has already begun under it.

- Nothing of it is fetched before the press. Then it is about 7.5 MB on a computer and 3.5 MB on a phone.
- It can be skipped at once: with the button, Escape or N. K or a click holds it. Going to another part of the page ends it.
- It does not play before Highlights, with the pictures described, from a link to a moment, or when going on from an earlier place. It does not play either with the camera kept still, sound only, drawings instead of 3D, or when “Play the opening before the film” is turned off in the settings.
- If it cannot start within 12 seconds, or at all, the film begins without it.
- Its sound follows the switch for the quiet sound and the volume of the voice.

## The voices

`python3 scripts/build_museum_audio.py <id> --voices <folder>` records what has changed; `--all` records everything. It needs `kokoro-onnx` and `soundfile`, and the open Kokoro model files from the kokoro-onnx releases on GitHub.

- **Names** are given by their exact sounds in `SOUNDS`. Without that the voice guesses, and guesses wrong: it said “FOW-kolt” for Foucault. For every new name, look at what `sounds()` returns, and let a speech recognizer listen to the recording.
- **Volume** is brought to the same loudness for every scene (-19 LUFS), and to -20 for the descriptions.
- **Descriptions aloud.** Every photograph, drawing, 3D scene and clip has its `alt` text recorded by a second voice in `<lang>/told/`. When a visitor turns them on, the film waits while the picture is described and then goes on. The build stops when a description has no recording.

## What the data must also say

- **Film:** `regions` and `themes` (names in both languages), `close` (the last card, with `related`, the id of one other film to offer; it never starts by itself) and `making` (how pictures, sound and reconstructions were made). `checks`, the questions at the end, are optional, and so are `order` (the place on the front page), `ruler` (`{ "from", "to", "now", "marks" }` for an even scale of years instead of the long one) and `posterAt` (which part of a tall poster shows in a wide frame).
- **Scene:** `theme`, and `when` and `region` if it has a date and a place. `when` is `{ "from", "to", "text" }`, in years, negative before the common era. `thumb` is a picture for the lists when the scene has no photograph.
- **Line:** `rest`, optional: seconds of extra quiet after it, for a sentence that needs time.
- **Reconstruction:** `guess`, what we had to imagine. It is shown in the drawer beside the film. The label on the picture begins with “Interpretation”.
- **Chapter:** `tone`, optional, for the sound under it.
- **Claim:** `strength`, and `sort`, which the lens shows: `fact`, `reading`, `contested` or `unsupported`. The build refuses a sort that its strength does not carry.
- **Source:** `primary: true` for the people who dug it up, measured it or wrote it.
- **Object:** `history`, how it was found and kept. Where we could not confirm a part, the viewer says so.

## Adding an exhibition

1. Write `data/museum/<id>.json`. Copy the shape of `origins-of-belief.json`.
2. Put the pictures in `assets/museum/<id>/`, at 1920, 960 and 320 pixels wide.
3. Record the voice: `python scripts/build_museum_audio.py <id> --voices <folder>`. It uses [Kokoro](https://github.com/hexgrad/kokoro), which is free, runs on an ordinary computer and sends nothing anywhere. Only scenes whose words changed are read again.
4. Run `python3 scripts/build_pages.py`, then `node scripts/build_og.js --museum`, then `python3 scripts/build_pages.py` again.
5. Run `node scripts/test_museum.mjs`, and look at every shot at phone, tablet and desktop size, in both languages.

The build stops when a source, a translation, a picture or a license is missing, or when the voice does not match the words.

## Ways to link in

`museum/<id>.html#scene=<scene>&at=<line>`, `#object=<object>`, `#journey=<journey>`, `#mode=explore`, `#mode=investigate`, `#scene=<scene>&claim=<number>`, `#guide`, `#script`, `#checks`, `#sources`. The front page takes `museum.html?era=`, `?region=` and `?theme=`. Do not rename scenes or objects once they are public.

A scene with a `globe` entry also links to its place on the Atlas, and the Atlas links back: see "Documentaries on the globe" in `atlas-in-motion.md`.

## What it costs, measured

Measured on 2026-12-27 on a test computer **without a graphics card**, so these are not frame rates for a real phone or laptop. No real phone, no Safari and no screen reader has been tried yet.

| | Desktop, 1280 wide | Phone size, on a line as fast as 4G (9 Mbit/s) |
|---|---|---|
| Fetched to open the page | 1.8 MB | 1.7 MB |
| Ready to play | 0.3 s (local) | 1.4 s |
| From pressing play to the voice | 0.13 s | 0.12 s |
| Jump to a scene not yet fetched: voice | under 0.05 s | up to 0.21 s |
| Jump to a scene not yet fetched: picture | 0.02 to 0.19 s | 0.03 to 0.8 s; Newgrange in 3D 1.5 s |

- The whole film in one language: about 4 MB of voice, plus pictures. All files of the exhibition in both languages: 19 MB.
- Voice and picture stay within about 0.01 s of each other while the film plays.
- Memory for scripts is about 4 MB, and the same after one, two and three rounds through all sixteen scenes.
- three.js (about 190 KB compressed) is fetched only when Göbekli Tepe or Newgrange is next.
- The budget for a new exhibition: 2 MB to open, 6 MB of voice per language, 750 KB for a picture at its largest.

## Left for later

Moving pictures in the first film. The player can show them, and four clips with an open license were found on Wikimedia Commons, but its server refused the downloads (error 429). 3D scans of the objects: none was found with a license this site can use. A tour of the exhibitions chosen for a visitor, once there are several. Subtitles in more languages. A recorded human voice, if the owner wants one.
