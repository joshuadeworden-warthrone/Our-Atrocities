# Borders by year

The Atlas can draw borders for any year from 500 BCE to today. Press "Borders by year" above the timeline, or open an address such as `atlas.html#borders=1914`. The map shows 1 January of the year chosen.

## Where the borders come from

| Years | Source | License |
|---|---|---|
| Up to 1945 | Cliopatria, from the Seshat Global History Databank. Bennett et al., *Scientific Data* 12, 247 (2025), https://doi.org/10.1038/s41597-025-04516-9 | CC BY 4.0: credit is required, and it is shown in the panel beside the year |
| 1946 to today | Shapes from Natural Earth. Dates of independence from the CIA World Factbook. Occupations and disputes from the UN, court and government sources named in `data/borders/notes.json` | Public domain |

Two other sources were looked at and refused. CShapes 2.0 may not be used on a site that raises money. The "historical-basemaps" collection covers few years, and its license would reach the rest of the site.

## Rules

1. **Never draw a border by hand.** Every outline comes from one of the sources above. The only cuts in `scripts/build_borders.py` follow province lines that Natural Earth already has.
2. **The map shows who controlled the land, not who had a right to it.** Occupied and disputed land is striped with a dashed edge, and its note says who disputes it, with a source.
3. **The same rule for every state.** Land counts as occupied when an international body or most states said so, whichever power held it.
4. **No name beats a wrong name.** Where the source is blank, the panel says "No state is recorded here" and adds that this does not mean nobody lived there.

## Historical Reconstruction

The panel opened from the "Borders by year" row. `assets/js/reconstruction.js` runs it and loads only when a reader opens it or presses Play. `node scripts/test_reconstruction.mjs` checks it.

| Part | What it shows | Where it comes from |
|---|---|---|
| Who ruled | One color for each ruling power | The border maps |
| How it was held | Ruled itself, part of a larger power, occupied, in dispute | The border maps, with the notes in `notes.json` |
| Political system | Closed autocracy, electoral autocracy, electoral democracy, liberal democracy, from 1900 | V-Dem Country-Year Dataset v16, "Regimes of the World" |
| Follow an empire | Land held over time | Measured on the border maps by `scripts/build_powers.py` |
| Compare with another year | The borders of any second year, in blue on top, and the ruling powers named on only one of the two maps | The border maps |
| Also in the Atlas for this year | Movements of people, archaeological sites and memorials whose years include the one on the map | The Atlas layers (`docs/atlas-in-motion.md`) |
| The history of one place | Every state recorded at that spot since 500 BCE | The border maps |

- **Land held from outside gets no rating of its own.** Coloring a colony like the state that ruled it would hide what the rule was.
- **A name we cannot match stays "Not rated".** `regimes-1900-1945.txt` lists the matches. Never fill a gap by hand.
- **Colonies the older source lists without a ruler**, such as the Belgian Congo, are named under `held` in `powers.json`, so they do not appear as states of their own.
- **What counts as one power** is our choice, written in `powers.json` and named on screen. It says nothing about whether one state was the rightful heir of another.
- **How sure the map is** appears for every year. Cliopatria's authors say it "does not currently encode possible border uncertainty and territorial disputes", so the older the map, the softer its lines. The width of a soft line is not a measured margin.
- **Years are those of the source's maps.** It draws a new map every few years or decades, so a change may have come earlier or later.
- The address keeps the panel: `#borders=1683&recon=power~follow:ottoman~place:44.8,20.5~today`. A second year other than today's is `~with:1914`.
- **A name found on only one map is not always a new state.** A government or a title may have changed. The panel says so under the list.
- **"Show them on the map, year by year"** turns those layers on while the panel is open and follows the year, also while it plays. Closing the panel brings back the layers the reader had.
- **Settlements are not here.** No data set of historical cities with a clear license was found.

`assets/borders/regimes.json` is adapted from V-Dem, which is under CC BY-SA 4.0. That file is under CC BY-SA 4.0 too, and carries its credit. The license covers that data file, not the rest of the site.

## What it leaves out

- **Native nations and many other peoples.** The source records states. Cherokee land in 1838 is drawn as the United States. The map says so on screen for the years concerned.
- **Occupied land in the Second World War** is drawn under the power that held it.
- **China from 1917 to 1929** is divided and partly blank.
- **Before 1946**, small territories and exact lines are approximate. Aden is drawn under its neighbors.
- **From 1946** these are not drawn: the Panama Canal Zone, British Togoland and the British Cameroons, Spanish Morocco and Ifni, Walvis Bay, Trieste, the Dodecanese before 1947, Israel's zone in southern Lebanon, and the front line in Ukraine.
- **Vietnam from 1954 to 1976** is split along the nearest province line, which is a little off the 17th parallel.

## Files

| File | What it is |
|---|---|
| `data/borders/since-1946.txt` | Who governed each country, and from which day |
| `data/borders/notes.json` | The note and sources behind each occupation or dispute |
| `data/borders/corrections-before-1946.txt` | Names corrected in the older source |
| `data/borders/cautions.json` | Warnings shown for a span of years |
| `data/borders/powers.json` | Names that count as one power, for following it through time |
| `data/borders/regimes-1900-1945.txt` | Which V-Dem country rates which state on the older maps |
| `assets/borders/` | Built files. Never edit them |
| `scripts/build_borders.py` | Builds them, and with `--check` compares every independence date with the Factbook |
| `scripts/build_powers.py` | Measures the land each power held. Run it after `build_borders.py`; `--check` says if it is out of date |
| `scripts/build_regimes.py` | Matches V-Dem's ratings to the names on the maps |
| `assets/js/borders.js` | Draws them |
| `assets/js/reconstruction.js` | The Historical Reconstruction panel |

To change a date after 1945, edit `since-1946.txt`, run the build command at the top of the script, then `node scripts/test_atlas_history.mjs`.
