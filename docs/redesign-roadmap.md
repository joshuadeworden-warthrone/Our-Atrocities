# Our Atrocities: research institution and atlas

## Identity

**Committed to documenting history through evidence, regardless of who's responsible.**

Supporting lines for appropriate contexts:
- History, documented through evidence.
- Remember the past. Examine the evidence. Protect the future.
- An independent historical atlas, built around the record.

The globe remains the signature opening experience, not a decorative background. The library and collections are the second path into the same data. Evidence, editorial review, legal findings and source availability are distinct fields. Marker counts communicate record density rather than the magnitude of suffering.

## This release

- Institutional navigation, preserving Theia by the wordmark and the Now tab.
- 3D/2D/list views, zoom-dependent clusters, country labels and loading/failure states.
- Searchable library, save locally, collections, people, revised About, methodology and transparency pages.
- Shared event reading layout, source cards, evidence status and citation navigation.
- Separate documented covert records from unresolved claims. Preserve all existing records and permalinks.
- Five source-linked expansion drafts and a candidate research queue. Drafts are not presented as independently verified publications.

## Review before merging

- Check 3D rendering and texture loading on desktop, iOS Safari and Android Chrome, including reduced motion and slow connections.
- Check zoom clusters, exact co-located records, timeline, place labels, every tab and deep-link, keyboard focus, screen readers, contrast and mobile layout.
- Approve wordmark, palette and type specimens on actual hardware. Named font families use system fallbacks unless licensed fonts are installed or supplied.
- Check the new search filters, local saves, translation coverage and evidence/source anchors.
- Open each primary source in context. Verify every significant claim, distinguish a source's assertions from adjudicated findings, record uncertainty and archive preservation where permitted.
- Review existing records before promoting new drafts. Keep the research queue public and distinguish coverage from completeness. Do not assume an absent record means an absent event.

## Next editorial phases

1. Assess the existing review queue, source links and claims across the archive; publish a dated change log.
2. Expand thematic coverage and first-person histories with consent, context and citations. The Good should show prevention, accountability, solidarity and repair rather than treating history as a moral scorecard.
3. Develop dedicated Now briefings with date-stamped updates, sourcing, clear uncertainty and corrections; likewise deepen claims records without false equivalence.
4. Add geographic/detail choices, accessible map equivalents and translations based on usability testing.
5. Explore citation export, persistent research identifiers, public data downloads and a formal corrections workflow.

## Reference sites for design and editorial study

Study the clarity and methods, not their branding or proprietary designs:
- US Holocaust Memorial Museum: https://encyclopedia.ushmm.org/
- National Security Archive: https://nsarchive.gwu.edu/
- National Centre for Truth and Reconciliation: https://nctr.ca/
- Forensic Architecture: https://forensic-architecture.org/
- Our World in Data: https://ourworldindata.org/

This is an independent project; inclusion of a reference does not imply affiliation or endorsement.

## Second refinement: interaction and research usability

The first-click defect was reproduced on the merged live atlas: selecting a cluster above a state opened the underlying state's panel. The second refinement adds a pointer-intent guard, stops interaction events at the HTML marker, and guards both underlying object and polygon callbacks. Cluster selection opens the record chooser without moving the camera; the dedicated zoom button performs camera navigation. The 2D view follows the same interaction contract.

The common header, panels, landscape and mobile controls, library cards, collections and biographies use the same visual system. The library searches indexed record text and source metadata, exposes relevance/published-first ordering and source availability, preserves view state in the URL, offers local saves and copies individual record citations. Collections are grouped by subject and open their own detail view. Now is retained as a short title and receives a date-oriented page for developing records. The Good is retained as the recognizable project section with the descriptor **Progress & repair**.

The portrait registry records source, credit, alternative text and rights information separately from historical claims. Use real archival images only. For any profile without rights-cleared imagery or where an image does not load, display a transparent placeholder and source link when available. Do not fabricate an image of a real person. Respect family wishes and context, particularly for children and Indigenous cultural materials.

### Browser regression gate

The Node spatial and interaction tests exercise the marker guard deterministically. The Playwright browser test checks the actual click on a visible 3D cluster, requires the group to open without revealing an underlying story, and also exercises 2D/list, library search and bookmarks, collection details, portrait metadata, dedicated sections and mobile widths. The GitHub Actions workflow runs it on a local server. The actual browser test must pass before deploying; results should be reviewed for any device-specific WebGL differences. It does not validate external portrait host uptime or constitute WCAG conformance.

### Further atlas engineering

- Historical border layers require dated, licensed geospatial datasets and should never represent disputed historical sovereignty as settled.
- Improve multi-location records with explicit precision and region overlays. Do not change event coordinates without source review.
- Consider collision-aware label placement, keyboard map navigation, timeline persistence, and optional accessible data exports.
- Add source-level verification and corrections with dated reviewer actions, and continuously review claims before promoting drafts.
- Perform real-device iOS Safari and Android Chrome tests and assistive-technology audits after CI.
