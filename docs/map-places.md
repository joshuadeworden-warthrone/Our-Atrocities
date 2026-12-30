# What kind of place a record is about

Not every subject belongs at one point. `data/map-places.json` gives every record one kind, and the Atlas draws each kind differently.

| Kind | Shown as | Use it when |
|---|---|---|
| `site` One place | Circle | The sources name where it happened |
| `area` A city, region or country | Rounded square | It happened across an area |
| `policy` A law, policy or system | Double square | It applied across a wide area |
| `several` Several places or countries | Diamond | It happened in more than one place or country |
| `uncertain` Approximate or uncertain | Circle, with a dashed line and a halo | The sources do not fix the spot |
| `none` No single place | Circle, with a dotted line | The subject has no place of its own, such as a worldwide movement |

## How sure the spot is

The shape says what kind of place it is. The marker's line says how sure the spot is, read from `location.precision` by `OAPlaces.spot`.

| Line | Meaning | `location.precision` |
|---|---|---|
| Solid | Exact spot | `exact` |
| Dashed | Town or region | `city`, `region`, `regional` |
| Dotted | Stands for a wider place | `representative`, and every record of kind `none` |
| Dashed with a halo | Approximate | anything else, and every record of kind `uncertain` |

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

From far away, up to 10 records from one country share a marker. Closer in, a group holds one state or area. The state or province comes from the record in the United States and from `data/map-admin.json` elsewhere, built by `scripts/build_map_admin.py` from Natural Earth. It is today's province, used for grouping only. Laws, events in several places, and subjects with no place get their own group for each country, because where their marker stands says little.

## The icons

`assets/js/type-icons.js` holds one drawn icon for each kind of event. The globe, the 2D map, the 3D icons, the map key and the filters all read it, so change an icon there and nowhere else.

- Color and symbol say what happened. The marker's shape says what kind of place it is, and its line says how sure the spot is. This is the same in the flat and the 3D icons.
- Anything unproven or disproven shows the question mark, whatever it is about.
- An icon is drawn on a 24 by 24 grid with the path commands M, L, C and Z only, because `icons.js` builds the 3D version from the same outline. `node scripts/test_institution.mjs` checks this, and that no two kinds share an icon.
- Icons show things, not people being hurt.

## Place names, panels and links

- `placeLabels` in `assets/js/atlas-ux.js` chooses the place names for both maps. It keeps them clear of markers and of each other, and "Place names" in Layers sets how many there are.
- When a panel opens, `centerGlobe` in `assets/js/app.js` moves the middle of the globe to the middle of the space left free. It does not turn the globe.
- "Share view" copies a link with the filters, the view (`view`), the spot and height (`at`), the open group (`group`) or record, and the map settings (`map`). Without those parts a link opens the Atlas as before.
- Row photographs come from `data/card-photos.json`. A photograph that is marked there as showing the dead or the injured is left out of the rows.
- `node scripts/test_atlas_view.mjs` checks all of this.
