# Classrooms: the Research Workspace and the page for teachers

Students and teachers have separate pages.

- `workspace.html` is for students and anyone else doing research. Its four rooms are My research, Investigate, Evidence board and Assignments. The address after `#` picks the room. Nothing in it may link to the teachers' page or name it.
- **The front of the workspace** (`#research`, `assets/js/workspace.js`, `assets/css/workspace.css`) has the search, questions to start from, unfinished work, the shelf of saved records and saved investigations from the Historical Web (`#investigations`), a marked document, citations and the backup file. Its own content is `data/workspace.json`:
  - `questions` open an evidence board with four records. Name published records only, ask a question the records can answer more than one way, and never word it so it gives the answer.
  - `read` is one real document with six marked places. Each `box` is left, top, width and height as percentages of the scan. Every note must be true of the page shown or of its record.
  - `cards` are pictures for case cards. A picture must not give the case away or show someone being harmed. The My Lai and Abu Ghraib cases have none for that reason.
  - The opening photo is written in `workspace.html`, not by script, and `data-desk-room` on `<html>` hides it in the other rooms.
  - The search is Theia's own (`Theia.ask`), the same as the Evidence Vault's: `R.answer` and `R.passage` in `research-tools.js` word the answer on both pages.
  - **Projects** and **saved people** are in `assets/js/projects.js` (`oa-projects`, `oa-saved-people`). A project lists keys such as `record:<id>`, the same keys the notes use. Deleting one deletes nothing in it. With a project open, the shelf, the citations and the document hold only what is in it.
  - **One document** (`#print/research`, or `#print/research/<project>`) puts records, notes and citations on the printable page.
  - **The backup reminder** compares short fingerprints of the work with those kept at the last backup (`oa-last-backup`). It shows after 5 changes, or 3 in Safari, which [deletes a site's stored data after seven days of use without a visit](https://webkit.org/tracking-prevention/). Anything new that visitors can save must be added to `work()` in `workspace.js`, to the backup file and to `importFile`.
- `teachers.html` is for teachers: lessons, a page for each lesson (`#lesson/us`), cases, the skills chart, handouts, the assignment builder (`#build`) and everything that prints with answers (`#print/...`). The site has no sign-in, so a student who has the address can still open it.
- **Its name** is written in the `<title>` and `<h1>` of `teachers.html` (Spanish in `data-es`). The menu has its own copy in `scripts/build_pages.py`.
- Both pages use `assets/js/classroom.js`. `elsewhere()` moves an address to the page it belongs to, so old `workspace.html#teach` links still arrive. The teachers' screens are in `assets/js/teachers.js` and `assets/css/teachers.css`.
- **Pictures** on the teachers' page are `hero` and each guide's `cover` in `data/classroom.json`. Never use one that shows someone being harmed or dead, and use only pictures that are free for commercial use. `at` and `zoom` crop them.
- **Start here** (`#start`) is one ready class. Its steps are `start` in `data/classroom.json`: `prep` adds up to 10 minutes and `class` to 45. The documents come from the case it names.
- **Slides** are made, not drawn: `node scripts/build_slides.mjs` writes `assets/slides/*.pptx`, six previews of each and `data/slides.json` from the lessons, records and `data/classroom.json`. It needs pptxgenjs, sharp, LibreOffice and pdftoppm. Name decks after the command to make only those. Run it again after changing a lesson, a guide or a core record, and look at every slide. `slides.noPhoto` lists records shown without a picture.
- **The letter** (`#print/letter`) speaks for a teacher, so each sentence about the site must be true. Check it against `methodology.html` before changing it. It must fit one page.
- **How did it go?** (`#feedback`) sends to the same inbox as `report.html`. Show a teacher's words on the site only when `may_quote` is Yes, and never with a name or an email. Until then the page shows none.
- White paper on that page is always a real printed page, drawn small. Cream paper is always a document from a case.

- **No accounts and no server.** A teacher's assignment is stored inside its own link (`#assignment=...`). A student's answers and evidence boards stay in their browser. Never add anything that sends student work or names anywhere.
- **Words in a link are not ours.** They are escaped, capped in length and labeled as written by the sender (`clean()` in `assets/js/classroom.js`).
- **Teacher guides** are in `data/classroom.json`, one for each lesson in `data/tours.json`. Core records must be published. Class periods add up to 45 minutes each. Each standard has the published wording, checked word for word, the place in the lesson where students practice it, and what to look for. Do not list a standard the lesson does not practice. Teachers can switch between grades 9 to 10 and 11 to 12. The skill map reads the steps from that same line ("Day 1, Read; final task"), so keep the wording. For the cases it comes from `caseSteps` and `caseAt`.
- **Cases** ("Be the investigator") are in `data/cases.json` and shown by `assets/js/cases.js`. Officials' documents come first. The rest arrive one at a time, and students say where they stand after each. The answer, the titles of sources that give it away (`hide`) and the word "record" stay out of sight until the end.
  - Use only documents that a published record already quotes or describes. Every quote must be word for word in the record, and the test checks it. Write `held` about how the document stood up, `gaps` about what is missing (leave `found` empty when the record does not say) and `people` about who was harmed.
  - Tuskegee (`treatment`) is the model. It also has `timeline` (when someone could have acted) and `words` (hard words explained).
  - Pictures are optional and must be free for commercial use: `cover`, `scan` (the original of a document, with its words in `read`), `peoplePhoto` and `originals` (shown only at the end). Until the end a picture's credit is plain text, because the page it links to can give the answer away. Never draw a document to look like an original we do not have: the paper color is ours, and marked words are exact quotes.
  - The styles are in `assets/css/case.css`. Trust has three colors, always with its words.
  - Never score a student. The reveal comments on reasoning only. Never ask students to play victims or the people who harmed them.
- **What is in a lesson** is found by searching the words of each core record (`MENTIONS` in `classroom.js`), so it can miss things, and the pages say so. A gentler version is offered only where two or more records are left without the hardest topics. Reading level is a Flesch-Kincaid estimate shown as a band. Suggested grades are only a guide.
- **Evidence** is picked sentence by sentence from a record, with the sources marked beside it. Where no source is marked, the board says so.
- **Handouts** open as a white page at `#print/...` and print alone. Answer keys start on their own page.
- **Cite this page** is `assets/js/cite.js`. A button needs `data-cite-title`, `data-cite-path` and `data-cite-date`. The date is the last entry in the record's change log, not the day it was last checked.

Test: `python3 -m http.server 8765`, then `node scripts/test_classroom.mjs`, `node scripts/test_workspace.mjs` and `node scripts/test_workspace_saves.mjs`.
