# What kind of place a record is about

Not every subject belongs at one point. `data/map-places.json` gives every record one kind, and the Atlas draws each kind differently.

| Kind | Shown as | Use it when |
|---|---|---|
| `site` One place | Circle | The sources name where it happened |
| `area` A city, region or country | Rounded square | It happened across an area |
| `policy` A law, policy or system | Double square | It applied across a wide area |
| `several` Several places or countries | Diamond | It happened in more than one place or country |
| `uncertain` Approximate or uncertain | Dashed circle with a halo | The sources do not fix the spot |
| `none` No single place | Dotted circle | The subject has no place of its own, such as a worldwide movement |

## Areas

`areas` lists the land to outline when the record is opened:

- `RWA`: a country, by its three-letter code
- `US-AL`: a state or province
- `1914:Ottoman Empire`: land as it was held in that year, by its name in the border data

Outline an area only when the record itself says the event covered it. If the area is not in the border data, leave it out. The halo around an uncertain place has no scale, because we do not know how far off the marker is.

## Adding a record

1. Add its id to `data/map-places.json` with a kind, and areas where the record supports them.
2. Set `location.precision` in the record itself. `exact` is only for a spot the sources name. Use `city`, `region`, `representative` or `approximate` for the rest.
3. If you used a new province code, run `scripts/build_borders.py`.
4. Run `node scripts/test_atlas_history.mjs`. It fails if a record has no kind or an area has no outline.

## Grouping

From far away, up to 10 records from one country share a marker. Closer in, a group holds one state or area. Laws, events in several places, and subjects with no place get their own group for each country, because where their marker stands says little.

## The icons

`assets/js/type-icons.js` holds one drawn icon for each kind of event. The globe, the 2D map, the 3D icons, the map key and the filters all read it, so change an icon there and nowhere else.

- Color and symbol say what happened. The marker's outline says what kind of place it is. A broken outline means the exact spot is uncertain. This is the same in the flat and the 3D icons.
- Anything unproven or disproven shows the question mark, whatever it is about.
- An icon is drawn on a 24 by 24 grid with the path commands M, L, C and Z only, because `icons.js` builds the 3D version from the same outline. `node scripts/test_institution.mjs` checks this, and that no two kinds share an icon.
- Icons show things, not people being hurt.
