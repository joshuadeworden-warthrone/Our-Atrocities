# The Evidence Comparison Laboratory

`compare/<id>.html` sets several accounts of one event side by side, one question at a time. A visitor picks a question and two accounts, says how they compare, and only then sees the marked words, our reading, where every account stands and what the comparison shows. At the end they write a finding and copy it with its passages and sources.

- **A comparison** is `data/compare/<id>.json`: `record` (a published record), `accounts` (who, when, how they knew, what was at stake), `sources`, and `questions`.
  - Each question has a passage for every account, or `null` where the account does not say (then `silent` explains it). `key` is the words to mark and must be inside the passage. `via` says when words are second-hand.
  - `pairs` holds one letter for each pair of accounts, in the order of `accounts`: `a` agree, `p` in part, `c` conflict, `s` one does not say. `notes` adds a line for a pair. `claim` links to a rated claim of the record.
- **Its place**: the Research Workspace, beside the Academy (`laboratory()` in `assets/js/workspace.js`, from `data/comparisons.json`, which the build writes). `front` names the question and the two accounts whose marked words stand there. The record links to its comparison, the sitemap lists it, and Theia opens it by name.
- **Build**: `scripts/build_compare.py`, run by `scripts/build_pages.py`. `python3 scripts/build_compare.py --check` only checks.
- **Pages**: `assets/js/compare.js`, `assets/css/compare.css`. Without scripts the whole comparison can be read.
- **Test**: `python3 -m http.server 8765`, then `node scripts/test_compare.mjs`.

## Rules

- Quote word for word from a source that was opened. Correct only scanning errors. Say when a passage is second-hand, and when two accounts rest on one source.
- Our reading stays out of sight until the visitor has judged. Never score.
- Every comparison says what it lacks (`doubt`).
- Judgments and the finding live in `sessionStorage`. If they are ever kept between visits, they must go into the workspace backup.

## Not done

- One comparison (Amritsar).
- Its sources are not yet in the record's own list. Both reports' chapters on the shooting were read in full; the inquiry's appendices and evidence volumes were not.
- No historian or native Spanish reader has reviewed it. Not tried on a real phone, in Safari or with a screen reader.
