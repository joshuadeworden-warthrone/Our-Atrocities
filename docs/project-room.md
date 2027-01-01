# The inside of a project

Phase 3 of the Research Workstation. One project, from its question to a cited report, at `workspace.html#project/<id>/<part>`. The code is `assets/js/project-room.js` with `assets/css/project-room.css`. `workspace.js` fetches both the first time a project is opened, so the front of the workspace stays light (`docs/speed.md`).

Everything reads and writes the one shape in [project-shape.md](project-shape.md). Nothing here keeps a copy of its own.

## The parts

| Part | What a visitor does there |
|---|---|
| Question | Writes it, changes it with a reason, sees each earlier wording. Also what the project covers, and its name |
| Possible answers | Writes several, says where each stands and what would prove it wrong |
| Sources | Finds records without leaving, adds what is on the shelf, marks what was examined |
| Evidence | Picks sentences from a record, or writes down words from somewhere else. Their own reading is a separate field |
| Claims | Links each claim to evidence that supports, contradicts, limits or gives background to it |
| Conclusions | Says which claims each one rests on |
| Board | Sees every card of the project and connects them ([project-board.md](project-board.md)) |
| Ask Theia | Looks things up in the archive and in the project, when the reader allows it ([project-theia.md](project-theia.md)) |
| Tasks, Journal | Short lists |
| Report | Opens `#print/project/<id>`, the page that is printed or copied |
| Earlier versions | Reads the project as it was, and brings a version back. That is a change too, so Undo returns |

The timeline and the map are ways to see the board ([project-board.md](project-board.md)).

## Kinds of investigation

A new project offers four kinds: a historical event, checking a claim, reading one document, and open-ended. Each shows only the parts it needs and adds four first steps to the tasks, once. It is optional and can be changed under Question.

**A part with work in it is always shown**, whatever the kind. To add a kind, add it to `TEMPLATES` in `project-shape.js` and to `KINDS` in `project-room.js`.

## The panels

On a computer the two side panels resize (drag, or the arrow keys on the line between them) and fold away. The choice is kept in `oa-project-panels`, in this browser only and not in the backup file. A panel never takes more than about a quarter of the width, so the middle is always the widest. Below 1000 pixels there is one column, and a list takes the place of the left panel.

## What the counts mean

"Where this stands" counts real things and links to them. It is never a score.

- **Claims with no evidence:** nothing is linked to the claim.
- **Claims with conflicting evidence:** something supports it and something contradicts it.
- **Evidence with details missing:** no title, author, date or page. The archive's own pages are left out, because they have none of these to give.
- **Conclusions to check:** the conclusion rests on no claim, or on one that has no supporting evidence or has evidence against it.

## Rules

- A sentence of the archive is cited as the archive's page and marked as the archive's own words. Only a quotation is cited as the document it comes from.
- What is missing is said ("Not recorded", "No evidence is linked to this claim yet"). Nothing is filled in by guessing.
- Taking out a claim or a piece of evidence also takes out its links, in one change, so one Undo brings all of it back.

Test: `python3 -m http.server 8765`, then `node scripts/test_project_room.mjs`.
