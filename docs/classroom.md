# Classrooms in the Research Workspace

`workspace.html` has four rooms: My research, Evidence board, Assignments and For teachers. The address after `#` picks the room.

- **No accounts and no server.** A teacher's assignment is stored inside its own link (`#assignment=...`). A student's answers and evidence boards stay in their browser. Never add anything that sends student work or names anywhere.
- **Words in a link are not ours.** They are escaped, capped in length and labeled as written by the sender (`clean()` in `assets/js/classroom.js`).
- **Teacher guides** are in `data/classroom.json`, one for each lesson in `data/tours.json`. Core records must be published. Class periods add up to 45 minutes each. Standards are given by code with our own short summary.
- **Evidence** is picked sentence by sentence from a record, with the sources marked beside it. Where no source is marked, the board says so.
- **Handouts** open as a white page at `#print/...` and print alone. Answer keys start on their own page.
- **Cite this page** is `assets/js/cite.js`. A button needs `data-cite-title`, `data-cite-path` and `data-cite-date`. The date is the last entry in the record's change log, not the day it was last checked.

Test: `python3 -m http.server 8765`, then `node scripts/test_classroom.mjs`.
