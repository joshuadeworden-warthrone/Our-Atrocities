# Preservation Missions

`missions.html` lists them; `missions/<id>.html` is one practice mission. Phase 7 of the [workstation plan](workstation-plan.md).

- **Data**: `data/missions.json`. `practice` uses documents and pictures this archive already holds. `history` and `science` are projects run by others.
- **Build**: `scripts/build_missions.py`, run by `scripts/build_pages.py`. `--check` checks without writing. It stops when a text lacks one language, when a document or picture is gone, when our copy no longer holds a word a note is about, or when an outside project has no day it was checked.
- **Page**: `assets/js/missions.js`, `assets/css/missions.css`. Without scripts the original, the steps and our version are all shown.
- **Place**: linked from the Academy, the Observatory and the portfolio, and found by Theia. It is not in the main menu. The science projects stand in `observatory.html#real-science`.

## Practice is never mistaken for a contribution

This is the rule the whole part is built on, and `scripts/test_missions.mjs` checks it.

- Every practice page and card carries the stamp "Practice" and says that nothing is added to any archive.
- The saved file is called `practice-…` and says PRACTICE on its first line.
- The portfolio lists it under "Practice missions" and repeats it.
- A real project is always labelled "Real project, run by others", names who runs it and leads to its own site.

## A real contribution

`missions/prepare.html` (`assets/js/prepare.js`, the `prepare` part of the data) prepares a correction, a source, a transcription or a translation and saves it as a plain text file. The visitor sends it. The page never sends anything and never says that something was sent.

- The list "Still open" names every unanswered question, a link that is not complete, unconfirmed rights, a translation nobody could check, and an email address in the text. The file can be saved all the same, and then carries that list.
- The file says "Nobody has reviewed this yet". It holds no name unless the visitor types one.
- `?kind=translation` chooses the kind. `?page=events/x.html&title=X` fills in the page, and only a page of this site is accepted. The link to the report form then carries it on.
- What is written stays in the tab (`oa-prepare` in `sessionStorage`).

## What is kept

What a visitor writes stays in the tab (`sessionStorage`, `oa-mission-<id>`) until it is closed. That a mission was finished, with the date, goes in the list of finished lessons (`assets/js/learned.js`, `mission:<id>`), so the switch, the portfolio and the backup file already cover it. Nothing is sent.

There is no score. A copy of a letter shows which words we read in another way, never how many.

## Adding a practice mission

Add it to `practice`. Kinds: `transcribe` (a document's first page; our copy is the document's own transcription), `catalog` (lines with `ours`, and a `note` on where the fact stands) and `describe` (a picture from `data/media.json`). Look at the original yourself before you write `ours`. Do not rename a published id: the finished date would be lost.

## Adding or checking an outside project

Read the project's own pages on what volunteers do, accounts and age, what happens to the work, and terms. Put those pages in `pages` and the day in `checked`. Where the pages are silent, say so. Where only a stored copy could be read, `checked` is the day of that copy. Check every project again at least twice a year.
