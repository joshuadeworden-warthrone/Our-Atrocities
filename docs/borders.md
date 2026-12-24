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
| `assets/borders/` | Built files. Never edit them |
| `scripts/build_borders.py` | Builds them, and with `--check` compares every independence date with the Factbook |
| `assets/js/borders.js` | Draws them |

To change a date after 1945, edit `since-1946.txt`, run the build command at the top of the script, then `node scripts/test_atlas_history.mjs`.
