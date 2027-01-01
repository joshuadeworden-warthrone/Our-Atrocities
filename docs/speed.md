# Keeping the site fast

Targets, on a middling phone: the main content shows within 2.5 seconds, a tap answers within 200 milliseconds, and the page moves less than 0.1 while it loads.

## What is in place

- **A short list of the records comes first.** `data/events.json` is large (about 790 KB when compressed). The Atlas, the Evidence Vault and the People page draw from `data/events-list.json` (about 160 KB), which `scripts/build_events_list.py` writes on every build. It holds only the fields those pages read. When a record is opened, the Atlas fetches that record alone from `data/records/<id>.json` (about 3 KB), which the same script writes; a lesson fetches its own stops. Only Theia reads the whole archive. If a list, a filter or a search result needs another field, add it to that script.
- **The Research Workspace starts from the short list too** (since December 31, 2026; it went from 1,489 to 800 KB). Its records are marked `light` until `whole(ids)` in `research-desk.js` fills them in from `data/records/`. `needs()` in `classroom.js` names the ones a room uses: what is saved, on a board, in an assignment or in a case. Anything new on that page that reads a record's text or the titles of its sources must be named there, and must never show a light record's text as if it were whole.
- **The opening picture has a size for phones.** `scripts/make_page_pictures.py` makes the smaller cuts. Run it by hand when an original changes.
- **Pictures for the globe never stop the page.** `assets/js/textures.js` lets the browser unpack a picture in the background and copies it to the graphics card in strips, one per frame, before it is shown. Browsers that cannot do this use three.js's own loader. New globe pictures should go through `OATexture.load()`. Apple browsers do not get the strips: on an iPhone they came out in the wrong order and the north of the Earth stood where the south should be (28 December 2026). They load the picture in one piece. Any other browser is first tried on a small picture. `node scripts/test_atlas_motion.mjs earth` compares the whole Earth row by row.
- **The Atlas draws today's borders eight at a time** (`drawModern()` in `app.js`), the states first. All 230 at once stopped a phone for about two seconds. The shapes have no side walls: those were invisible and took more than half of the drawing time of every frame.
- **The Earth's close-up, its relief and its water mask are WebP files**, made by `scripts/make_page_pictures.py` from the .jpg and .png beside them, at the same number of pixels.
- **The emblem opens as a still picture** and starts to turn once the page is idle. On the Atlas it waits for the globe. It stays still for visitors who ask for less motion.
- **Pages hold their space while data loads**, so nothing jumps when it arrives.
- **The Historical Web places its points in a background thread**, so the page keeps answering.
- **The headline font is one small file for the whole site.** `assets/fonts/source-serif-4-latin-headline.woff2` (56 KB) is Source Serif 4 cut to weights 400 to 700 and sizes 20 to 60, made with fontTools. `assets/css/brand.css` loads it, so every page has it. The Historical Web's limit went from 900 to 920 KB when it got the font. It went to 940 KB on December 31, 2026, because its data had grown with the archive to 517 records and 2,219 sources. The limit of a collection page went from 1400 to 1440 KB the same day, when five records and 150 archived links were added.
- **The stand-in fonts are matched to the real ones in size**, so text does not reflow when the fonts arrive (`assets/css/brand.css`).

## What checks it

- `node scripts/test_speed.mjs` opens 24 main pages at phone size. It fails if a page grows past its limit, moves while loading, has an error or asks for a missing file. It also checks that the Vault draws exactly the same from the short list as from the whole archive. Add `--show` to see the figures. If a page has to grow for a good reason, raise its limit in that file.
- `python3 scripts/check_internal_links.py` checks every link inside the site.
- `python3 scripts/build_events_list.py --check` fails if the short list is out of date.

All three run on every pull request. They measure size and movement, not seconds, because test machines differ.

The Atlas has its own: `node scripts/test_atlas_performance.mjs` (see `docs/atlas-research.md`).

## Not measured

Frames per second of the 3D pages on real phones, and loading in Safari. The test machines have no graphics card.
