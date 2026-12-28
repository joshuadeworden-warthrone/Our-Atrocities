# Atlas in Motion

The way down from the whole Earth to one street, and the pictures seen there. Code: `assets/js/atlas-motion.js`, `assets/css/atlas-motion.css`. Places: `data/atlas/places.json`. Pictures: `assets/atlas/<place>/`.

## The six levels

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

## Links and other pages

`atlas.html#travel=<place>` opens the Atlas and travels there. From code: `OAMotion.travel({ place, year, from, pace, speed })`. It resolves to true on arrival and sends `oa-arrived`. `from` and `speed` let another scene hand over a camera that is already moving. Paces are `short`, `standard`, `prestige` and `remembrance`.

## Without motion, or without 3D

With reduced motion the flight is a short fade. Without 3D the same pictures open as a plain page.
