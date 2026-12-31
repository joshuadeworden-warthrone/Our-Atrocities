# Biographies

`biographies/index.html` lists the people; `biographies/<id>.html` is one biography. The section is for people who changed the world: what they made, what it cost them and others, and which famous stories about them are true. Victims, survivors, witnesses and people who spoke up stay on Human Cost (`data/people.json`), and people who held power stay on Power and Accountability (`data/leaders.json`). Nobody has a page in two of them.

- **Data**: `data/biographies.json`. **Build**: `scripts/build_biographies.py`, run by `scripts/build_pages.py`. `--check` checks without writing.
- **Page**: `assets/css/biographies.css` on top of the personal profiles' `profile.css` and `profile.js`.
- **Place**: a link at the top of Human Cost, and Theia's line opens it by name. It is not a tile in the menu.

## Rules

The evidence standard applies (`docs/evidence-standard.md`): the source tiers of section 2, the writing guide of section 6 and the respect owed to people in section 9. In addition:

- Every paragraph and every claim has a source marker. Wikipedia is never cited. Each person has at least one Tier 1 source.
- Name the people who paid for the work or did it without credit, not only the famous one.
- `claims` holds the famous stories. Each gets one of the five labels of section 10. "Disproven" needs evidence against the story, not only a lack of evidence for it.
- When two sources disagree, say so and cite both.
- Record a person's own harmful words or acts as plainly as their achievements.
- `status` stays `review` while `review_notes` lists a point that needs a stronger source. The page shows those notes to the reader. The build stops if a published biography still has one.
- A portrait needs the licence basis of section 9: an entry in `data/portraits.json` under the person's id, and our copy in `assets/portraits/`.

## Adding a person

1. Open every source, then write the entry in the shape of the others: `sections` (each paragraph with `[sN]`; `**bold**` works), `claims`, `remembrance`, `sources`.
2. `records`, `people`, `related` and `links` join the biography to published records, stories, other biographies and pages.
3. Set `content_warning` to true if the page describes killing, suicide or injury.
4. Run `python3 scripts/build_pages.py`.

Test: `python3 -m http.server 8765`, then `node scripts/test_biographies.mjs`.
