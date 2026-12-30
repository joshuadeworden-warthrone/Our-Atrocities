# The Historical Document Reader

`documents.html` lists the documents; `documents/<id>.html` is the reader. It lets a visitor zoom into a scan, follow it line by line, read it in plain English or in translation, ask questions of it, try to read it unaided, and put notes of their own on it.

- **Data**: `data/documents/<id>.json`, one file a document. `data/documents.json` gives the order; its other fields are filled in by the builder and read by the Research Workspace.
- **Scans**: `assets/documents/<id>-<n>.webp` (up to 2100 px wide, fetched only when someone looks closer) and `-small.webp` (900 px).
- **Build**: `scripts/build_documents.py`, run by `scripts/build_pages.py`. It stops when a document has no published record, a line has no meaning, a text lacks one language, a box leaves its page, a note names an unread source, or nothing is said about what is uncertain. `--check` checks without writing.
- **Page**: `assets/js/documents.js`, `assets/css/documents.css`. Without scripts the scans, every line, the notes and the sources are all shown.
- **Visitors' notes**: ordinary workspace notes (`oa-research-notes`) under `document:<id>#<page>,<x>,<y>`, with x and y in percent of the page. The workspace shows, prints and backs them up. Do not change the key's form or an existing document's id or page order: notes would lose their place.
- **Place**: a section of the Research Workspace, and Theia's line opens it by name. It is not a tile in the menu.

## Adding a document

1. Use only an original whose keeper states that it may be shown. Put the rights, citation, catalogue number and link in the file.
2. Transcribe from the enlarged scan, word for word, with the writer's own spelling. Say in `doubt` what is hard to read.
3. `lines` hold the text `t` and its `box` (left, top, width, height in percent). `parts` cover every line with its meaning, `en` and `es`. `read_as` is `plain` for an English document and `translation` for any other.
4. `notes` ask a question and answer it at one place. A fact from outside the page needs `source` (in `sources`) or `record_source` (a source of the record marked opened and read).
5. Lay the boxes over the scan and look at every page before publishing.
6. Add the id at the end of `data/documents.json` and run `scripts/build_pages.py`. The document then appears on its own page, in the reader's list, in the Research Workspace, and as a link at the top of its record.

Test: `python3 -m http.server 8765`, then `node scripts/test_documents.mjs`.
