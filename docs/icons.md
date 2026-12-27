# Line icons

`data/icons.json` is the registry: a name, what the icon stands for, and its drawing. `python3 scripts/build_icons.py` writes them all into `assets/img/icons.svg` (build_pages.py does it too).

## Use
```html
<svg class="ico" aria-hidden="true"><use href="assets/img/icons.svg?v=…#vault"/></svg>
```
In Python use `icon()` from build_icons.py, or `ico()` from build_control_center.py. The build keeps `?v=` right. An icon takes the color of the words beside it. A button with only an icon needs an `aria-label`.

## Drawing one
- A 24 by 24 grid, about 3 units of room at the edge, line 1.6, round ends and corners. No fill, except small solid parts.
- It must read at 16 pixels. Look at it at 16, 20 and 48.
- One icon has one meaning. The candle alone is Stolen Lives and lighting a candle. The flame in a bowl is the Eternal Flame. The arched door with a flame is the Sanctuary.
- Red is only for Now.
- `published` is for records that have been published. There is no checkmark for anything unchecked.
- Draw icons only for things the site can do.

## Not in this set
The Sanctuary's own controls, the Observatory's instruments and the Atlas's record markers keep their own drawings. The sculpted gold emblems wait for the owner's reference sheets.
