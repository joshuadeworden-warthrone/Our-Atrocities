# The shape of a research project

Phase 1 of the Research Workstation. Every view of a project reads and writes this one shape. The code is `assets/js/project-shape.js` (the shape and what a change is) and `assets/js/projects.js` (where it is kept).

The inside of a project ([project-room.md](project-room.md)) shows these parts. The board ([project-board.md](project-board.md)) connects them.

## The parts

| Part | What it holds |
|---|---|
| `id`, `at` | The project's own id, and when it last changed |
| `name`, `about` | Its name, and a few words |
| `items` | Saved things in it: `record:<id>`, `source:<id>`, `person:<id>`, `collection:<id>`, `web:<address>` |
| `scope` | What the project covers |
| `template` | What kind of investigation it is: `event`, `claim`, `source` or `open`. It only decides which parts are shown |
| `questions` | Each wording of the question: `text`, `why` it changed, `at`. The last one is the question now |
| `hypotheses` | `text`, `why`, `state` (`open`, `supported`, `weakened`, `set-aside`), `at` |
| `sources` | The inbox: `key`, `state` (`waiting`, `examined`), `note`, `at` |
| `evidence` | `source`, `title`, `author`, `date`, `page`, `words` (exact), `translation`, `link`, `reading` (the researcher's own), `rights`, `at` |
| `claims` | `text`, `at` |
| `connections` | `from`, `to`, `kind`, `note`, `at` |
| `things` | Cards kept for the board: `kind` (`document`, `person`, `institution`, `event`, `location`), `text`, `date` (as it was typed), `note`, `at` |
| `places` | Where a card lies on the canvas: `card` (its id, or the key of something saved), `x`, `y`, `group` |
| `groups` | Named groups on the canvas: `text` |
| `board` | The id of the older evidence board it was made from, if any |
| `tasks` | `text`, `done`, `at` |
| `journal` | `text`, `at` |
| `conclusions` | `text`, `claims` (their ids), `at` |

- The kinds of connection are `supports`, `contradicts`, `qualifies`, `context`, `derived`, `references`, `corroborates`, `verify` and `related`.
- Every row of a list has an `id` of 4 to 30 small letters and numbers.
- **A part that is empty is left out.** So a project from before a part existed is still a whole project, and a view must expect a part to be missing. An evidence field that is missing is shown as "not recorded".
- `clean()` decides what the pages see. What it does not know is dropped from the view but stays in storage.
- To add a part, add it to `LISTS` (or beside `scope`, there and in `diff()`), to this table and to `scripts/test_projects.mjs`.

## Where it is kept

- In the browser's larger storage (IndexedDB), in the database `oa-research`: `projects`, `changes` and `meta`. Nothing is sent anywhere.
- **Pages read without waiting.** Wait for `OAProjects.ready` once. After that `list()`, `get()` and `change()` answer at once and the storing follows. `saved()` says whether everything was stored, and `listen()` hears of a failure and of other tabs.
- **Two tabs.** A change is stored as steps, taken on what is stored at that moment, so different parts changed in two tabs are both kept.
- **Leaving at once.** A browser stops an unfinished write when the page closes. So each change, and each deletion, is also written in `oa-projects-late` before it is stored and crossed out after, and the next visit takes in what is left there. `did` on a stored project lists the last changes it took, so none is taken twice.
- **A browser with no larger storage** keeps projects in the older storage as before, without a history.
- **Boards, notes and saved records are still in the older storage**, because other pages write to them. "Open as a project" makes a project from a board and leaves the board as it is.
- `oa-project-last` holds the last project's name, so that the menu on other pages can offer it.

## The move

- It runs on every visit and does nothing when there is nothing new. It is one transaction, so it cannot stop halfway.
- The older copy (`oa-projects`) stays, so the site can be put back to its last version without anyone losing a project. It is not updated after the move. Deleting a project takes it out of both.
- A tab still running the older site may write there. If its copy of a project is newer, its name, words and list come over, and the other parts stay.

## Changes, undo and versions

- `history(id)` lists the changes, newest first. `version(id, n)` gives the project as it was just after change `n`. `undo(id)` and `redo(id)` answer whether they did something.
- An undo is a change too, so nothing is taken out of the history. Typing in one field is one change until a pause of a minute.
- Each project keeps its last 500 changes. Deleting a project deletes its history.

## Backup files

- A file says its `version`. Version 1 is from before the move; version 2 carries every part of a project; version 3 adds the cards of its board; version 4 adds where they lie; version 5 adds their dates; version 6 adds the finished lessons (`learned`). The history is not in the file.
- Version 1 files open for good. They change only a project's name, words and list.
- A file with a higher version than the site knows is refused, with the reason, and nothing changes.
- When a file needs a new part, raise `backup` in `projects.js`, keep the older versions opening, and add a file saved by the site as it is now to `scripts/fixtures/`. Never change the fixtures that are there.

Test: `python3 -m http.server 8765`, then `node scripts/test_projects.mjs` and `node scripts/test_workspace_saves.mjs`.
