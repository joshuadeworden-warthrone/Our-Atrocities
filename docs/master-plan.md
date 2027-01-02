# Our Atrocities: Institutional Development Master Plan

Adopted from the editor's plan of December 21, 2026. The 15 sections and six phases are his. The "today", "next" and "done when" lines were added from the audit in [master-plan-audit.md](master-plan-audit.md), so that each goal can be checked.

## 1. Mission and vision

Make Our Atrocities an exceptional, independent digital historical institution that documents humanity's atrocities, achievements, failures, struggles, injustices and progress. It should make historical knowledge accessible, preserve memory, encourage independent investigation, promote accountability and educate future generations.

**Principles:** truth, evidence, transparency, remembrance, accountability, education and intellectual independence.

- No nation, government, religion, ideology, institution or civilization is exempt from evidence-based scrutiny.
- The site is never a propaganda platform. The same evidence standard applies whoever is responsible.
- Established facts, documented allegations, disputed interpretations, unproven theories and disproven claims are always told apart.

## 2. Rules for every change

1. Inspect the repository and the site first. Extend what exists before building anything new.
2. Preserve working features, historical research, permanent links and the dark-and-gold identity.
3. Record a baseline commit before each phase, so the site can be restored.
4. Work on a branch. Never change `main` directly.
5. One reviewable **draft** pull request for each piece of work. The editor approves every merge and deployment.
6. Run the regression tests after every phase. A failing test is fixed, never skipped.
7. No invented sources, quotes, images, boundaries, coordinates or relationships. A gap is shown as a gap.
8. Editing a historical record means updating its citations, change log and any Historical Web thread that quotes it.

## 3. Evidence Vault

**Goal:** a primary-source archive covering declassified documents, court proceedings, congressional and international investigations, treaties, memoranda, newspapers, photographs, testimony, correspondence, maps and scientific reports. Each source shows its author, date, archive, page and reliability. Primary sources, secondary sources, testimony and interpretation are clearly distinct.

- **Today:** 1,086 source entries in three tiers, a source viewer with citation export, and one record with sentence-level evidence.
- **Next:** add `kind` (court record, testimony, treaty and so on), `author`, `published` and `archive` fields. Open a Vault page that can be filtered by them. Convert published records to sentence-level evidence.
- **Done when:** every published record has a citation on every factual sentence, every source has a kind and an archived copy, and page numbers are given for documents over ten pages.

## 4. Archival images

**Goal:** at least one authentic, relevant image for every report where one exists. Prefer the event itself, then contemporary documents, affected communities, locations, period illustrations, and maps and artifacts. No AI-generated history and no unrelated stock.

- **Today:** 364 of 451 records have an image with a caption, alt text, credit and source link. Of the 87 without one, 82 are in The Good.
- **Next:** fill The Good. Add `license`, `creator` and `relation` (contemporary, later, commemorative or contextual) to every image. No event image has a separate licence field yet.
- **Done when:** every record has a licensed image or a stated reason why none is suitable. Existing images change only when an error is found and the editor approves the correction.

## 5. Atlas of Humanity

**Goal:** historical boundaries and empires, time controls, uncertainty, regional density, custom layers, place comparisons, filters, accessible markers and research tools.

- **Today:** 3D, 2D and list views, a timeline, filters, clusters, a precision layer, and temporary import of a reader's own dated boundary file.
- **Next:** choose one openly licensed boundary dataset and bundle dated snapshots, labelled with their source and disputes. Merge the overlapping precision labels ("region" and "regional"). Add a two-place comparison.
- **Done when:** a reader can set a year and see sourced borders for it, or a plain statement that none are held. No cluster joins records from different regions at close zoom.

## 6. Historical Web

**Goal:** an interactive explorer connecting events, individuals, governments, military institutions, organizations, corporations, movements, laws, investigations and consequences. Every relationship has documented evidence, and no connection implies guilt, coordination or conspiracy.

- **Today:** built with this plan. See [historical-web.md](historical-web.md) for its rules.
- **Next:** more hand-checked threads for corporations, military units and redress, where the web is thinnest. Add a time filter.
- **Done when:** every published record outside Claims has at least one statement-level thread beyond its responsible party.

## 7. Human Cost and Remembrance

**Goal:** a dedicated place for biographies, testimony, photographs, letters, memorials, communities, displacement, cultural destruction and long-term consequences. People come before statistics.

- **Today:** 11 personal stories with family wishes recorded.
- **Next:** a Remembrance page built from those stories, then memorials and testimony from archives that permit linking or quotation.
- **Done when:** each genocide and massacre record leads to at least one named person, testimony or memorial, or says why none is given. Content notes, consent and privacy rules in the evidence standard apply to all of them.

## 8. Claims Observatory

**Goal:** a professional investigation center covering origins, allegations, facts, evidence for and against, reliability, alternatives, open questions, assessment and related records. Documented conspiracies are kept apart from unsupported theories.

- **Today:** 52 unproven or disproven entries; 38 use the full record format.
- **Next:** finish converting the older entries, then add a comparison view of each claim's allegations by evidence label.
- **Done when:** `scripts/check_claims_records.py` reports no unconverted entries, and each record has a review date less than a year old.

## 9. Accountability Archive

**Goal:** investigations, tribunals, proceedings, convictions, acquittals, truth commissions, apologies, reparations, reforms and unresolved cases. Allegations, charges, warrants, findings and convictions are never blurred.

- **Today:** 19 justice and 7 redress records, court fields on a few current records, and legal-stage labels in the Historical Web.
- **Next:** one `accountability` list on every record (body, stage, date, outcome, source), and a page that can be filtered by stage. "No one has been held to account" is a valid, sourced outcome.
- **Done when:** every published atrocity record answers "what happened afterward?"

## 10. Theia research engine

**Goal:** one search for events, people, nations, organizations, periods, places, documents, claims, evidence labels and related subjects, with suggestions, synonyms and spelling tolerance. No redundant search bars.

- **Today:** an index of 451 records, 61 public figures and 11 personal stories, with more than 200 aliases.
- **Next:** index source documents and the Historical Web's institutions, and replace the web page's own finder with Theia when that is ready.
- **Done when:** a fixed list of 100 test questions returns the right record in the top three. Any future AI-written answer cites sources for every statement and says how certain it is.

## 11. Global coverage

**Goal:** consistent coverage of Africa, Asia, Europe, the Americas, Oceania, the Middle East, Indigenous and ancient civilizations, colonial empires and modern states, together with humanitarian achievement and reform. No artificial balance where the evidence differs.

- **Today:** 182 of 451 records are located wholly or partly in the United States. Most African and South American countries have none. 337 records begin in 1900 or later.
- **Next:** publish a gap list by region and century, and work through it from Tier 1 sources. Priorities are Africa under colonial rule, South America beyond Brazil, and Oceania beyond Australia.
- **Done when:** every region has published records from at least three centuries, and the gap list is public.

## 12. Education

**Goal:** exhibitions, timelines, reading guides, questions, glossary, reading rooms, comparisons, citation exports and downloads for students, teachers and researchers.

- **Today:** 9 lesson collections, 16 exhibitions, 25 glossary terms, citation exports, worksheets, 9 country and 50 state histories, and the Virtual Museum with its first film exhibition ([museum.md](museum.md)).
- **Next:** a teacher guide for each lesson, and one comparative study with a downloadable source pack.
- **Research Workstation and Academy:** planned in eight phases in [workstation-plan.md](workstation-plan.md).
- **Done when:** every lesson can be taught from its own page without outside preparation, at a stated reading level.

## 13. Transparency and editorial integrity

**Goal:** a public dashboard of totals, image and source coverage, evidence labels, review status, gaps, corrections, recent updates, methods and licensing, with an editorial policy and an easy way to report errors.

- **Today:** a transparency page, change logs, methodology, and error and suggestion forms.
- **Next:** add image licensing, archived-copy and sentence-citation coverage. Publish an editorial and corrections policy page. Offer a way to report errors without a GitHub account.
- **Done when:** each number in this plan's audit is on the public dashboard and calculated from the data.

## 14. Accessibility and reach

**Goal:** mobile, keyboard, screen reader, readability, speed, languages, search discovery, previews, permanent links and accessible citations, including on slow connections and older devices.

- **Today:** a list view, lite globe, high contrast, text size, reduced motion, Spanish controls, previews and permanent pages.
- **Next:** test with real screen readers and phones, set page-weight limits, and translate the most-read records with human review.
- **Done when:** pages meet WCAG 2.2 AA, a text record opens in under three seconds on a slow 3G connection, and at least 25 full records are available in Spanish.

## 15. Roadmap

| Phase | Scope | Ready to close when |
|---|---|---|
| 1 | Audit, stability, design consistency, existing features | Audit accepted; its phase 1 fixes merged |
| 2 | Images and individual report descriptions | Section 4 is done |
| 3 | Claim-level citations and the Evidence Vault | Section 3 is done for published records |
| 4 | Timelines, geographic layers, Historical Web | Sections 5 and 6 are done |
| 5 | Human Cost, Claims Observatory, Accountability | Sections 7 to 9 are done |
| 6 | Global expansion, education, languages | Sections 11, 12 and 14 are done |

The Historical Web is started ahead of phase 4 because the editor singled it out. Sections 10 and 13 run through every phase.

The final aim is not only a beautiful website. It is a trustworthy, accessible and enduring institution that preserves humanity's historical record for future generations.
