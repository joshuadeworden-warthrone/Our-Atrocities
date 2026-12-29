# Finding things in the Atlas

## The opening

A plain address (`atlas.html`) opens a clean Earth: no markers, no timeline, no open panel. The visitor can turn it, choose a country, or use one of four ways in, each of which opens only its own choices:

| Button | What it opens |
|---|---|
| Subject | The five collections and the themes. A choice puts its records on the map. |
| Place | A search for a country or U.S. state, and the regions. |
| Period | The timeline, with borders by year. |
| Journeys | Lessons, Expeditions and On this day. |

**Research** opens the filters and the list of records. **Layers** holds everything about how the map looks (labels, borders, marker icons, rotation, marker colors), apart from the filters.

In `app.js` the clean opening is `state.quiet`. It ends with the first filter, collection, period or search, and an address that carries any of those never starts quiet. Links shared before this change that carry a position but no years still mean "since 1992". A view shared from a clean Earth says `from=none`.

## The filters

There is one filter state, `state` in `app.js`. The globe, the flat map, the timeline, the list of records and the address all read it, so 2D and 3D cannot differ.

- `assets/js/atlas-facets.js` counts. Each choice of each filter is a row of bits, one bit for each record. A choice's number is how many records it would leave, given every other active filter. One change with every count takes well under a millisecond, so there is no background worker: it would cost more than it saves.
- `FACETS` in `app.js` names the filters, how each reads a record, and how it is written in the address.
- `assets/js/atlas-research.js` draws the panel. It loads when the panel, Subject or Place first opens.
- `data/atlas/research.json` holds what the short list of records does not: themes, outcomes, and the people, institutions and investigations connected to each record. `scripts/build_atlas_research.py` writes it from `collections.json`, `vault-tags.json`, `web.json`, `people.json`, `documents.json` and `media.json`, and `build_pages.py` runs it.

**And, or.** A record must match every filter. Inside one filter, choices mean "any of these", except "The record includes", which means "all of these". With two or more choices the visitor can switch, and the address keeps it (`join=party.all`).

**To add a filter:** add it to `FACETS`, name it in `atlas-research.js`, and put it in a group. If it reads a new field of a record, add the field to `scripts/build_events_list.py`.

**Sending results on.** "Open in the Evidence Vault" opens `index.html` with `records` (ids), `label` (a short summary) and `from` (the way back). A set too long for an address is left in this browser as `oa-vault-set`, with `records=stored`. "Save this research" keeps the address of the whole configuration in the Research Workspace.

## The list of records

The former List view is the **Records** tab. It holds every record that matches, on the map or not, and works with a keyboard, with a screen reader, and when the globe cannot start. The first link of the page, "Skip to the list of records", opens it. Old `view=list` addresses open it too.

## A country's profile

`openPlace()` in `app.js` is the only country profile. Its tabs load their own files when chosen: History (`history.json`), Connections (`web-near.json`, `web.json`), Exhibits (expeditions, films, layers, documents, site profiles) and Geography (the borders index). The last three are in `assets/js/atlas-country.js`. A record opened from a profile has a button back to the same tab and position.

Neighbors come from the map's own shapes: two countries that share a border point. "Area" is measured on the simplified map, which is why it says "about". A place with nothing in a tab says so.

## Keeping it quick

- No marker is made before one is needed, and a marker or group that comes back is the same element.
- Which records lie in a country is worked out once for each country.
- When a device cannot keep up while the Earth turns, it is drawn softer until it stands still (`paceOf` in `app.js`).
- Nothing is drawn while a panel covers the Earth (`rest`).
- An answer that arrives after the visitor has moved on is dropped.

`node scripts/test_atlas_performance.mjs` measures time to first use, filter time, frame rate and memory. `node scripts/test_atlas_facets.mjs` compares every count with a slow, plain count.
