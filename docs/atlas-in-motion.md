# Atlas in Motion

The way down from the whole Earth to one street, and the pictures seen there. Code: `assets/js/atlas-motion.js`, `assets/css/atlas-motion.css`. Places: `data/atlas/places.json`. Pictures: `assets/atlas/<place>/`.

## The six levels

The World button opens a panel: a slider for how close the camera is, the six levels with a small picture of the place under the camera, and nine parts of the world to fly to (`PARTS` in `atlas-motion.js`).

World, Continent, Country, City, Site, On the ground. The first three work everywhere. The last three work only at a place in `places.json`, because the picture of the whole Earth has nothing sharper to show. Away from such a place the old limit on closeness holds (`floor`).

Nothing here is asked for until the camera comes near a place, except the small list of places.

## Rules

- **Only real pictures.** Every picture names its kind, date, credit, license and source. No drawing, model or generated image goes in this list.
- **Say how it was lined up.** Old photographs were stretched to match the ground. `lens.fit` says how, and how far off it still is.
- **Say what is estimated.** A picture from the ground names compass directions only if they are known (`degrees`, `east`), and says so if they are estimated.
- **Look at each picture in full** before adding it. Pictures that show the dead or injured stay out.
- **Borders fade** on the way down. They are too coarse to mean anything over one city.

## Adding a place

1. Five lined-up satellite squares, 1,500, 560, 200, 64 and 14 km wide (`ground_images`, widest first, bounds as west, south, east, north), and `tone`, the one color change they share. `scripts/build_originals_ground.py <id> <lat> <lng>` on the branch `originals-opening` makes both. The page softens the edges, moves the colors from those of the Earth picture to the satellite's own on the way down, and high up leaves the open sea to the globe, so no square shows.
2. At least two pictures of the same ground for the Time Lens, both cut to `lens.bounds`. North is up. Then run `scripts/soften_atlas_photos.py <id>` once, which fades their edges into the map. The page tones down the satellite picture around them, but leaves it some color and says that it is today's city, so that nobody takes it for the old photograph.
3. The point itself, with a source for it (`point`), and the record it belongs to (`record`).
4. If there is one, a photograph from the ground (`look`).
5. Give every new text its Spanish in `data/atlas/es.json`.
6. Run `node scripts/test_atlas_motion.mjs`.

## Site Profiles

`places/<id>.html` is a page about one place on this list. It works without 3D. `scripts/build_places.py` writes it; the pictures, credits and position come from `places.json`, the rest from `data/atlas/profiles.json`:

- `sources`: each page that was opened and read, with the day. A source nothing uses stops the build.
- `facts`, `years`: every number and every dated line names its sources in `src`. A line without one stops the build.
- `spots`: a text for each spot of the place, under the same name. The page measures the distance from the hypocenter itself and rounds it to 50 meters.
- `more`, `ask`: pages of this archive, and questions for Theia. `shared` holds what the profiles of one record have in common.

To add one: write its entry in both languages, cut `assets/atlas/<id>/city.webp` from the 14 km satellite square (7 % off each side), set `profile` in `places.json`, add it to `QUIET` in `scripts/build_control_center.py` and to the list of addresses in `scripts/build_pages.py`, then run `node scripts/test_places.mjs`.

There is no 3D model and no documentary for either city. Show neither until there is a real one, and never a reconstruction as evidence.

## Atlas Layers

The Layers panel starts with what the map shows. Code: `assets/js/atlas-layers.js`, `assets/css/atlas-layers.css`; places: `data/atlas/layers.json`. Nothing of it is asked for until the panel opens or a shared link names a layer, and the list of photographs waits until that layer is on.

| Layer | Where it comes from |
|---|---|
| Historical events | the records already on the map; the only layer that is on at first |
| Acts of humanity and resistance | the records of `data/good.json`, beside the events |
| Museums and memorials | `layers.json`: places on UNESCO's World Heritage List, and 23 in the United States, Canada and Mexico from the pages of park services and the museums themselves |
| Archaeological sites | `layers.json`: places on UNESCO's World Heritage List, position and facts read on their own pages |
| Movements of people | `data/atlas/moves.json`, loaded only when this layer is on: removals, flights, migrations and contract labor, each with the page its facts are from |
| Historical sites from close up | the places of `places.json` |
| Photographs from the archive | `data/card-photos.json`, without the pictures it marks as showing the dead or injured |
| Original documentaries | `layers.json`: scenes of the museum's films whose map names a place |
| Civilizations, empires and their borders | a switch for “Borders by year” (`docs/borders.md`) |

- Each layer has its own shape, not only its own color. A mark is a button on a stem, and the stem ends on the place.
- Marks never shrink. When the map rests, `choose()` finds which ones have room, moves some aside for the records, and lets the rest wait until the reader is closer. The panel says how many wait. At most 50 stand on a large screen and 24 on a phone; at most 12 and 5 of them are photographs, and those only from nearby.
- “Only places from the years on the timeline” uses `from` and `to`, or the year of the borders if they are on. These two numbers are rounded for that purpose; what the reader sees is `when`. The switch is off at first, because the timeline starts in 1992 and would hide nearly every ancient place.
- “In view now” in the panel lists the same places as text, for a keyboard or a screen reader.
- “Share view” adds `layers=memorials.sites`, `noevents` and `years` to the link.
- To add a place: open its page, take position and facts from there and not from memory, write your own sentence in both languages, and give `source` and `listed`. A place outside UNESCO's list gives `source` and `by` (who wrote the page) instead, and `where` and `where_by` if its position comes from another page. A park's position can be its entrance, so it is not the exact spot of an event. Then run `node scripts/test_atlas_layers.mjs`.

## Movements of people

- **A line is not a route.** It joins where people left and where they arrived, by the shortest way, dashed, and every card says so. Never draw a route unless a source maps it.
- **The ends are approximate.** An end stands for a region. It is a city from Natural Earth's list of populated places (public domain) or the position of a record in the archive. One is neither: the camps in Bangladesh, near Cox's Bazar, set by hand.
- `how` is `forced`, `fled`, `left` or `contract`. If the source gives a range or says nobody knows, the text says so too.
- `ways` holds the lines: `a` and `b` as latitude and longitude, `to` and `to_es` for the name of the end. `both` means people left in both directions.
- This is a first set of 18, not a survey. Large movements are missing, and most land in the Atlas has none marked.

## Historical Expeditions

An expedition follows one subject across the globe in a chosen order of places. At each stop the reader sees why the journey goes there, what happened, and the evidence. It is not a lesson (Lessons teach a collection of records and ask questions) and not free exploring (closing the panel gives the Atlas back as it was: year, records and timeline).

- Words, sources, pictures and stops: `data/atlas/expeditions.json`, in English and Spanish. Every claim lists the sources (`src`) that say it. A stop with `close` goes down to a place in `places.json`; its position is read from there.
- The line on the map shows the order of the journey. It is not a route that people or cargo took, and the panel says so.
- `assets/js/expeditions.js` and `assets/css/expeditions.css` load only when a reader opens an expedition, or by a link: `atlas.html#expedition=<id>.<stop>`.
- `film` on a stop links to a documentary. Use it only when a published one covers the subject. The first expedition has none, and its last card says so.
- `python3 scripts/build_expeditions.py` writes `expeditions/<id>.html`, the same journey as a page with a drawn map, for readers without 3D. `--check` holds the data against its rules. `build_pages.py` runs it too.
- Test: `node scripts/test_expeditions.mjs`.

### What a map can show at a stop

Once the camera is there, a stop can play one or more of these (`ACTS` in `expeditions.js`):

- `years`, such as `[1937, 1946, 1950]`: the borders change from one year to the next, with the year on the map. The first is also the stop's `year`. Look at every year on the globe before you choose it: the border source has gaps, and says nothing about most Native nations.
- `ways`: lines grow from `a` to `b`, the documented ends of a movement of people. The rules of "Movements of people" above hold here too: a line is never a route. `look` is the point the camera stands over and `wide` how many degrees the flat map shows.
- `acts` gives the order when the lines come first.

The panel offers the years as buttons and names every end in words, so nothing can only be seen in motion. With reduced motion the lines are there at once and the borders wait for a button. "Play it again" repeats a stop. Touching the globe ends the playing. `"line": false` on an expedition leaves out the line between its stops, so that it is not taken for a movement.

- `follow` with `years`: the land of one power stands out while it changes. `names` are those of a power in `data/borders/powers.json`; `land` is its land in each of the years, and the build stops if it is not what `assets/borders/powers.json` measured. `look` and `wide` as above. The years are those of the source's maps, so a change may have come earlier or later.
- `counts`, such as `[[1840, 4470], [1890, 1099850]]`, with `counted`, which says who counted and names the source: a disc over the city grows. Its area stands for the people, not for the ground the city covers. Only counts and dated estimates from a named source belong here, and a number is shown only for a year that has one. No data set of historical cities has a license that lets us copy it whole, so take each figure from its own source. Give such a stop no `year`, and the map keeps today's borders.

"People on the Move" takes its facts and lines from `moves.json`. "How Empires and Cities Grew" shows `follow` and `counts`.

## Documentaries on the globe

The museum's films travel the same way. A scene in `data/museum/<film>.json` may carry a `globe` entry: the line it belongs to, name, place, position, height, `point` (what the point is and who says so) and, where the borders of the time are known, a `year`. `scripts/build_museum.py` checks it and writes `data/atlas/film-places.json`; the words, times and sources there are the film's own, so never edit that file.

- In the film, "… on the globe" under the picture opens `atlas.html#film=<film>.<scene>.<line>`. The stop's first link goes back to that same line.
- The Expeditions button lists expeditions first and the documentaries under their own heading. The panel says which documentary the words come from.
- A place that is only known roughly is shown from high up and its `point` says so. Without a `year` the map keeps today's borders, and the panel says that.
- A position nobody could check has no `globe` entry: Shanidar is left out for that reason.

A stop of a film or an expedition may name a camera move with `move` (`MOVES` in `expeditions.js`): `arrive`, which is the usual one, or `compare`, which first shows the stop and its `other` place together with the distance between them. With reduced motion, or on the flat map, the distance stands in the text only.

## Links and other pages

`atlas.html#travel=<place>` opens the Atlas and travels there. From code: `OAMotion.travel({ place, year, from, pace, speed })`. It resolves to true on arrival and sends `oa-arrived`. `from` and `speed` let another scene hand over a camera that is already moving. Paces are `short`, `standard`, `prestige` and `remembrance`.

## Without motion, or without 3D

With reduced motion the flight is a short fade. Without 3D the same pictures open as a plain page.
