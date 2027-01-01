# Our standards

`standards.html` says what the archive promises and what it does not yet do. Phase 8 of the workstation plan. The fuller rules for records are in [evidence-standard.md](evidence-standard.md).

- **Data**: `data/standards.json`. Each rule has a `state` (`yes`, `part` or `no`), the `rule`, what we do `now`, and, unless it is fully met, what is missing (`lack`).
- **Numbers** in braces, such as `{rated}`, are counted from the records at each build (`counts()` in `scripts/build_standards.py`). Never type a count.
- **Build**: `scripts/build_standards.py`, run by `scripts/build_pages.py`. `--check` only checks the data. It stops when a text lacks one language or a rule that is not met does not say what is missing.
- **Kinds of file**: `python3 scripts/check_files.py` opens every file, checks that it is what its name says and writes `data/formats.json` with the day. Run it now and then, and after adding a new kind of file. A new kind also needs a line under `formats` in the data.
- **Test**: `scripts/test_standards.mjs`.

## When something changes

Change the `state` only when the page's own words are true today, and change `checked` to the day you reviewed the whole page. A rule that got worse is changed too.

## The national measure

The NDSA Levels of Digital Preservation judge five areas one by one, so there is no single level for the archive. We used version 2.0 (October 2019). Version 2.1 (March 2026) changed the wording of Storage levels 1 and 4 and Metadata levels 1 and 2. Its text could not be opened from the build environment on January 1, 2027, so read it at ndsa.org before raising either area.

The quickest gain is a second whole copy of the repository, with its history, somewhere other than GitHub. That brings Storage to level 1.
