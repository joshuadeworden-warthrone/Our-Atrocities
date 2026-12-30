# Finding things in the Atlas

## The opening

A plain address (`atlas.html`) opens a clean Earth: no markers, no timeline, no open panel. The visitor can turn it, choose a country, or use one of four ways in, each of which opens only its own choices:

| Button | What it opens |
|---|---|
| Subject | The five collections as cards, and the themes. |
| Place | A search for a country or U.S. state, the countries with most records, and the regions. |
| Journeys | Lessons, expeditions and documentaries under four tabs. A cover opens a page with the stops, a small map and one button to start or go on. Also On this day. |
| Period | The timeline, with a count for every era, and borders by year. Scroll down for the records of the chosen years, well-known periods, every decade, and maps of earlier years. |

These buttons and **Research** stand in one menu along the bottom (`.oa-mapbar`, styled in `assets/css/atlas-dock.css`, which only `atlas.html` loads, last). Each opens a shelf that rises from the menu. `freeArea()` in `app.js` is what the panels leave free, on every width, and `wholeEarth()` is the distance from which the whole Earth fits in it. `shelfMoved()` goes there when a shelf opens or changes height, and brings the old view back when it closes. An address that names a position or a year keeps it, and years of borders do not move the Earth.

## One question after another

A collection, a theme or a region leads to `narrow()` in `atlas-research.js`: where, in which country, when, what happened, which theme. A question is left out when it is already answered or has only one answer left. Each can be skipped, every choice can be taken back, and "Show … on the map" ends the questions at any point. With 12 records or fewer they stand in the shelf as cards. Resting the pointer or the keyboard on an answer shows on the Earth what it would leave (`glimpse()`).

**Totals.** More than 40 records (`CROWD`) are shown as one number for each region, or for each country inside a region. `makeTotals()` counts them, `tidyTotals()` keeps them off each other, and the flat map draws the same ones. "Show each one" puts every marker on the map. The address says `show=totals`; a link without it shows markers, so links shared earlier look as they did.

**Research** opens the list of records and the filters. **Layers** holds everything about how the map looks (labels, borders, marker icons, rotation, marker colors), apart from the filters.

In `app.js` the clean opening is `state.quiet`. It ends with the first filter, collection, period or search, and an address that carries any of those never starts quiet. Links shared before this change that carry a position but no years still mean "since 1992". A view shared from a clean Earth says `from=none`.

## The filters

There is one filter state, `state` in `app.js`. The globe, the flat map, the timeline, the list of records and the address all read it, so 2D and 3D cannot differ.

- `assets/js/atlas-facets.js` counts. Each choice of each filter is a row of bits, one bit for each record. A choice's number is how many records it would leave, given every other active filter. One change with every count takes well under a millisecond, so there is no background worker: it would cost more than it saves.
- `FACETS` in `app.js` names the filters, how each reads a record, and how it is written in the address.
- `assets/js/atlas-research.js` draws the panel. It loads when the panel, Subject or Place first opens.
- The panel has two sides, **Records** (first) and **Filters**. The bar with both names lies over the top of what scrolls: it steps aside on the way down and comes back at the first move up (`scrolled()`), and so does the button along the bottom on phones. Nothing else is pinned, so a list has the whole panel. Pressing the open side again goes to its top. Each side keeps its place until the records change.
- What is chosen stands above the list as one line of names, each with a cross (`drawNow()`).
- On phones the panel fills the space between the header and the menu. Its grip can be pulled down, or pressed, to leave part of the screen to the map (`low()`), and pulled down again to close. Nothing is drawn behind the full panel. A record opened from the list takes the panel's place, and closing it brings the list back at the same record (`back()`).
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

## Journeys and the listing under the timeline

Both are in `assets/js/atlas-journeys.js` and `assets/css/atlas-journeys.css`, loaded the first time a visitor opens one of them. The lessons come from `lessonCards()` in `app.js`, the expeditions and documentaries from `data/atlas/`. A lesson, an expedition and a documentary each start from the same page, and progress is read from the same places as before (`oa-tour-…-pos`, `oa-expedition-…`). `atlas.html#lessons` opens the shelf at Lessons.

The well-known periods (`NAMED`) and the maps of earlier years (`MAPS`) are short lists at the top of the second half of that file. A period only chooses years. It shows every record from those years, anywhere in the world, and the page says so: do not write that the records belong to the event named.

The tip on opening leads to Subject, and to every record as a list in Research ("Browse all … records"). On a clean Earth that button is the only one of its kind: the mark at the top left (`#oa-atlas-status`) shows once there are records on the map. "Show all of them on the map" stands above the list. In Subject, Now stands first and History second.
