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

## Atlas and research-interface refinement
- A desktop right-docked geographic inspector and mobile bottom sheet keep the record group in a consistent location. Cluster titles derive from the historical record country fields, not the underlying polygon; counts are archive counts rather than severity measures.
- Stable DOM-based symbol markers and count medallions prioritize direct, keyboard-accessible activation; the existing 3D icons remain optional. Geographic labels adapt to camera view and available space.
- List mode, geographic groups, the map filter, and the research library use Theia's scoped index search. Collection themes and personal stories share Theia's text matching. Theia is an indexed research assistant, not a new generative AI service; where unavailable, existing text matching is a fallback.
- Library refinements stay in an independently scrollable, sticky desktop sidebar. Smaller screens expose the same controls as an expandable panel.
- Collections have group navigation, distinct theme symbols, published/under-review data, related themes, and a direct filtered-library route. Coverage still depends on recorded categories and keywords; no new historical claims were added.
- More contains only secondary routes and primary links that overflow at the current viewport.
- Next: visual review on physical devices and browser regression workflow; validate label collision at extreme zooms, keyboard flow, font contrast, and portrait licensing before release.

## Research experience and exhibition phase
- Full-height record inspector scrolls as a single reading surface; a wide explorer mode expands the same results. The compact sticky header preserves access to close/expand.
- Location precision comes directly from each record's precision field. Dashed symbols mean the record is not coded exact, not a measured error radius. Exact is the data's label, not an independent accuracy guarantee.
- A Layers menu changes marker grouping, geographic precision display and photographic/terrain globe imagery. Dated, attributed local GeoJSON Polygon/MultiPolygon layers display as outlines on the 3D or 2D atlas. The import is temporary and does not publish files. Use simplified WGS84 data under 10 MB / 100,000 coordinates. CShapes (https://icr.ethz.ch/data/cshapes/) is an independent reference; review dataset rights and dates before distributing historical layers. No historical boundaries have been guessed, bundled or substituted for current borders.
- Collection exhibitions add guide text, research questions, topic lenses, start-date timeline filtering, geography/status/sort filters, paginated records, primary-source reading rooms and linked people. The archive's topic matching is not individual historical curatorial review.
- Source viewer provides source provenance, original/archived links, local PDF viewing, bookmarks, notes and plain-text/BibTeX/RIS citation exports. No external document is copied or framed without clearance; available local PDF is supplied by its visitor.
- Workspace unifies existing saved record IDs with saved collections, sources and private browser-local notes, plus JSON backup/import and bibliography export. It is not a cloud account or synced workspace.
- English/Spanish research control translations and glossary definitions are a starting point; historical record and exhibition editorial text remains in its original language. Glossary legal summaries refer to linked legal instruments and are not legal determinations.
- Next: license-cleared historical datasets bundled as dated snapshots, rights-cleared exhibition imagery, fully translated source content and human editorial review of all collection guides.
