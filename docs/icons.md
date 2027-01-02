# Icons and emblems

There are two families, both from the owner's approved sheets. **Emblems** (sculpted gold) stand for places: the Control Center's button and tiles, and the ways in on the home page. **Line icons** are for controls, the header, the compact size and anything under 40 pixels, except the Control Center's button, which wears its emblem at 32 by the owner's wish.

## Emblems
`data/emblems.json` is the registry. Masters are transparent PNGs in `assets/img/emblems/masters`, cut one by one from the sheets at the size they were drawn (about 200 pixels, so nothing larger than about 100 on screen stays sharp). `python3 scripts/build_emblems.py` makes `name-96.webp` and `name-192.webp`, evened out so that all look the same size. Ten masters have no web size (`master_only`): controls use line icons.
- `sanctuary` is the arch. `offering`, a flame in a low bowl from the first sheet, is not used, so that the Sanctuary and the Eternal Flame are never mixed up.
- `verified` has a checkmark. It may stand only beside evidence that has been verified.
- `atlas` is the owner's Earth set in the heavier gold ring of his `now` emblem, lifted a little so that the sea does not sink into the dark menu. It is shown as large as `now` (`fill` in the registry).
- `mission` is the owner's own mark, the eye, Earth and flame of the logo (`assets/img/logo-still.webp`).
- `web` is an orb web with a bead where the threads meet. The owner asked for it on January 2, 2027, in place of the five joined balls. It was modeled in 3D in the gold of the sheets; the scene is `scripts/emblem_web.html`.
- Do not draw new emblems without a sheet from the owner. The exceptions are `web` and the Guardians of History insignia, which their specification asked for: `docs/support.md`.

## Line icons

`data/icons.json` is the registry: a name, what the icon stands for, and its drawing. `python3 scripts/build_icons.py` writes them all into `assets/img/icons.svg` (build_pages.py does it too).

## Use
```html
<svg class="ico" aria-hidden="true"><use href="assets/img/icons.svg?v=…#vault"/></svg>
```
In Python use `icon()` from build_icons.py, or `ico()` from build_control_center.py. The build keeps `?v=` right. An icon takes the color of the words beside it. A button with only an icon needs an `aria-label`.

## Drawing one
- A 24 by 24 grid, about 3 units of room at the edge, line 1.5, round ends and corners. No fill, except small solid parts.
- It must read at 16 pixels. Look at it at 16, 20 and 48.
- One icon has one meaning. The candle alone is Stolen Lives and lighting a candle. The flame in a bowl is the Eternal Flame. The arched door with a flame is the Sanctuary.
- Thirty follow the owner's line-art sheet; the rest share its line, corners and color (#deb363).
- Red is only for Now.
- `published` is for records that have been published. There is no checkmark for anything unchecked.
- Draw icons only for things the site can do.

## In the Sanctuary and the Observatory
Their controls use this set too. The Sanctuary's `icon()` (assets/js/sanctuary/ui.js) takes them from the same file; its short map `ICON` says which of its own names stands for which icon. The Observatory's pages and the museum's player have the drawings in the page, because their play buttons show one of two.

## Not in this set
The Atlas's record markers, the instruments in Age of Discovery, and the cards, signs and altar things of the Sanctuary keep their own drawings.
