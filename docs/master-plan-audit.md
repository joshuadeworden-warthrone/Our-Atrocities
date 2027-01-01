# Master plan audit, December 21, 2026

**Baseline:** commit `5a6478c` on `main`. To restore it, revert to that commit through a pull request.

**Method:** the repository, its data and all pages served locally in Chromium. The public website could not be opened from the build environment, so live hosting, real phones and screen readers were not tested. The existing institution, atlas, layout and sentence-evidence browser tests passed at the baseline.

## The archive in numbers

| Measure | Count |
|---|---|
| Records | 451: 361 events, 88 in The Good, 2 research drafts |
| Published | 207 (46%). The other 244 are under review and labelled so |
| Evidence labels | 244 established, 134 well documented, 21 contested, 32 unproven, 20 disproven |
| Source entries | 1,086: 540 Tier 1, 477 Tier 2, 69 Tier 3 |
| Records without a Tier 1 source | 136, none of them published |
| Records with one source | 170 |
| Sources with an archived copy | 7 |
| Records with an image | 364. 87 have none, 82 of them in The Good |
| Event images with a separate licence field | 0 of 364. Credits and source links are present |
| Records with sentence-level evidence | 1 |
| Sentences with an inline citation, in the three main sections of published records | about 410 of 1,240 |

## What exists and what is missing

| Section | Status | Exists | Missing |
|---|---|---|---|
| 3 Evidence Vault | Partial | Tiers, source viewer, citation export, sentence evidence format | Vault page, source kinds, authors, dates, archived copies |
| 4 Images | Strong | 81% coverage with credits and alt text | The Good, licence field, contemporary or later label |
| 5 Atlas | Strong | Globe, flat map, list, timeline, layers, clusters | Bundled historical borders, comparisons |
| 6 Historical Web | Added here | Related-event lists only, before this change | Time filter, more institution links |
| 7 Human Cost | Early | 11 stories | Its own page, testimony, memorials |
| 8 Claims | Strong | 38 full records, five labels, checker | 14 older entries, 5 of them rewritten in pull request 60 |
| 9 Accountability | Early | Justice and redress records | A common field, a page, outcomes on each record |
| 10 Theia | Strong | Shared index, aliases, scoped search | Source documents, institutions, a scored test set |
| 11 Coverage | Uneven | 97 location labels, ancient to 2026 | Africa, South America, Oceania, before 1800 |
| 12 Education | Strong | Lessons, exhibitions, glossary, worksheets | Teacher guides, comparative studies |
| 13 Transparency | Partial | Dashboard, change logs, issue forms | Licensing, corrections policy, reporting without GitHub |
| 14 Access | Partial | Settings, lite globe, list view, previews | Screen reader testing, translated records |

## Problems found

1. **Archived copies are not reaching the site.** The weekly job on December 21 saved about 150 copies on the branch `archive-sources-202612210734`, then failed at "Open pull request". The log says GitHub Actions is not permitted to create pull requests, which is a repository setting: *Settings > Actions > General > Workflow permissions.*
2. **People pages linked to records their text did not mention (corrected December 21).** 50 pairings were left out of the Historical Web for this reason. For example, a line about insulin prices linked to the Russia-Ukraine war, and one about air traffic controllers linked to the anti-apartheid protests. On a second reading, 47 were removed from `data/leaders.json`. Three stay because the line names the record: Grant and Yellowstone, Truman and No Gun Ri, Johnson and My Lai. Those three remain under `people_links_excluded` in `data/web-links.json`, so they are on the People pages but not in the web.
3. **Two thirds of sentences in published records lack their own citation.** Their sources are listed, but a reader cannot tell which one supports which sentence.
4. **Location precision uses overlapping words** (`region`, `regional`, `approximate`, `representative`), which weakens the uncertainty layer.
5. **Stray files are in the repository:** `ii_out.json` and a compiled Python file.

## Dependencies

- The editor: approval of merges, the Actions setting above, a custom domain, and any paid service.
- Historical borders need a dataset whose licence allows redistribution.
- Testimony and photographs of victims need archive permission and, where known, the family's wishes.
- Full translations need human reviewers.

## Risks

| Risk | Response |
|---|---|
| Expansion outruns verification: more records are under review than published | Pair each batch of new records with an equal number of reviews |
| Parallel work changes the same generated pages | Keep pull requests small and rebuild pages after merging |
| A connection is read as an accusation | Quoted sentence, legal-stage label and standing notice on every thread; claims records excluded |
| `events.json` is about 2 MB and growing | Split it by record before the archive doubles |
| Links rot before copies are saved | Fix problem 1 first |

## Recommended order

1. Fix archived copies (problem 1) and the People-page links (problem 2).
2. Finish images for The Good and add the licence field.
3. Add sentence citations to published records, most-connected records first.
4. Add the accountability field and page, reusing the legal-stage labels from the Historical Web.
5. Publish the coverage gap list, then expand region by region.
