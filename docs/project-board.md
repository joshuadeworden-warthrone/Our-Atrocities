# The board of a project

Phase 4 of the Research Workstation: what connects to what, seen in six ways, at `workspace.html#project/<id>/board`. The outline is `assets/js/project-board.js` and the canvas is `assets/js/project-canvas.js`. The argument, the evidence table, the timeline and the map are in `assets/js/project-views.js`. Each file is fetched the first time it is needed. The styles are in `assets/css/project-room.css`.

## Cards

The ten kinds are question, possible answer, claim, conclusion, quotation, document, event, person, institution and place.

- **A card is a row the project already has.** A claim on the board is the claim under Claims. Nothing is copied.
- Saved records are events, saved sources and collections are documents, saved people are people.
- People, institutions, places, events and documents that the archive does not hold are kept in `things` ([project-shape.md](project-shape.md)).
- The question's card is the question as it is worded now. Connections made under an earlier wording stay with it.

## Connections

| Kind | Meaning |
|---|---|
| `supports`, `contradicts`, `qualifies`, `context` | As under Claims |
| `derived` | One comes from the other, so the two are not separate evidence |
| `references` | One mentions the other |
| `corroborates` | Agrees, and does not depend on the other. It counts as support |
| `verify`, `related` | **Not established.** Drawn dotted, labelled in words on every view, and listed apart in the report. They never count as evidence |

## The canvas

- A wide screen starts with the canvas and a phone with the outline. What the reader picks is kept in `oa-board-view`.
- Only where a card lies and its group are new: `places` and `groups` in [project-shape.md](project-shape.md). Looking at a board stores nothing. The first move stores every card's place, so the rest stay where they were seen.
- A card without a place is laid out with the question on top, then conclusions and possible answers, claims, quotations, and what was found. "Tidy up" lays out all of them the same way, with each group kept together, and can be undone.
- Dragging the round handle to another card only fills in the form beside the canvas. Nothing is connected until the reader says how.
- It is one SVG drawing, and "Save as a picture" draws the same thing with letters every computer has. The picture says that dotted lines are not established.
- Earlier layouts are in the project's history, under Earlier versions.
- With a keyboard: arrows go from card to card, Shift and an arrow moves, Space chooses several, Enter opens the card beside the canvas, Escape goes back, and plus, minus and zero change the size. Ctrl and the wheel, or two fingers, do too. The plain wheel scrolls the page.

## The other views

They keep nothing of their own, so a change in one is a change in all. Pressing a card opens it in the canvas or the outline, whichever was open last.

- **Argument.** The question, each conclusion, the claims it rests on, and under each claim the exact words with a link to their source. What is missing is said where it is missing. Evidence that bears on no claim is listed at the end.
- **Evidence table.** Evidence down the side, claims and possible answers across the top. Each cell changes the connection between the two. The last row counts what is for and against, without what is not established. A row that is derived from other evidence says that it is not a second witness.
- **Timeline.** Records, events, documents and evidence by year. It takes the first year in a date that was typed. A date with no year stays under "Without a date", because nothing is guessed. A gap of ten years or more is said.
- **Map.** The project's records, numbered as in the list under the map, each with a link to the Atlas. A dotted mark stands for a wider area. Places the reader added have no position and are listed apart. The outlines are `assets/vendor/countries-110m.json`. If they cannot be fetched, the list is still there.

The source view and the report view of the plan are the Sources and Report parts of the room.

## Everything without dragging

Cards are connected with a form, moved with Move up and Move down, and found by kind, by words, or by having no connection. All of it works with a keyboard and on a phone. Every change can be undone, like any other change to a project.

## Boards from the older room

"Open as a project" on the Evidence board room makes a project from a board, once. Its cards become evidence tied to the claim, with the reader's reasons as their own reading, and cards of the reader's own thinking go to the journal. The board itself stays as it was, because assignments use it. `board` in the project says which one it came from, so pressing again opens the same project.

Test: `python3 -m http.server 8765`, then `test_project_board.mjs`, `test_project_canvas.mjs` and `test_project_views.mjs` in `scripts/`, each with `node`.
