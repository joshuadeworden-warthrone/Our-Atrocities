# The Historical Literacy Academy

`academy.html` lists the lessons. Each open lesson has a page in `academy/`. The lessons teach how to investigate, not what happened: judging a source, comparing accounts, context, close reading, bias, propaganda, false stories, and reaching a conclusion.

- **The disciplines** are in `data/academy.json` too. Each lesson names one. Cosmic Exploration takes its lessons from Sky Lessons (`data/observatory/lessons.json`). The build stops if a listed discipline has no lesson: one that is empty is left out, not shown as coming. The owner's plan names seven; Human Civilization, Knowledge Preservation, Scientific Reasoning and Planetary Stewardship have no lessons yet.
- **The list** is `data/academy.json`. A lesson is `open` or `planned`. A planned lesson is only named, and the page says it is not written yet. Never mark a lesson open before its file is complete.
- **A lesson** is `data/academy/<id>.json`. It names one published record (`record`) and takes every quotation from that record's sources.
  - `passages`: each has its `source` (an id in the record, marked "opened and read"), `who` said it, and `parts` (the words, with our Spanish translation). A passage gives either `from` (its place in a rated claim of `data/evidence/<record>.json`: claim, side, number) or `read` (the day the source was opened for this lesson). `gap` is the number of the part before which words were left out; the page shows […].
  - `steps`: `weigh` (how much weight, asked without a right answer; `again` points back at an earlier weigh step and shows both answers), `choose` (exactly one best answer, and a reply for every option) and `mark` (tap one part of the passage; `target` is its number). `then` and `after` show only after the best answer. `link` leads to a rated claim of the record. `{q:passage-id}` inside a text is replaced with the passage's own words in quotation marks.
  - `learned`, `doubt` (what the lesson left out or could have wrong; every lesson has it), `next`, and `uses` (what each source was used for; it must list exactly the sources quoted).
- **Build**: `scripts/build_academy.py`, run by `scripts/build_pages.py`. It stops when a quoted passage is no longer word for word in the rated claim it names, when a source is not marked opened and read, or when a text lacks one language. `python3 scripts/build_academy.py --check` checks without writing.
- **Its place on the site** is the front of the Research Workspace (the owner's choice, 2026-12-28): `academy()` in `assets/js/workspace.js` reads `data/academy.json` and shows a card for each open lesson between "Start with a question" and the shelf, with a link to `academy.html`. It shows which lessons were finished. `scripts/test_workspace.mjs` checks it. The Academy has no menu tile; Theia opens it by name (`QUIET` in `scripts/build_control_center.py`).
- **A quotation inside a sentence**: write `{q:passage-id}` in `say`, `reply` or `after`, and the builder puts the passage's own words there in quotation marks. The build stops if a mark is left unfilled.
- `"photo": false` in a lesson leaves out the record's picture (lesson 2: the record's picture shows a burial trench).
- **Pages**: `assets/js/academy.js` and `assets/css/academy.css`. Without scripts a lesson shows every step, every answer and its explanation at once.

## Rules

- Quote word for word, from a source that was opened. If a source has a stake in the matter, say so in `doubt`.
- A step asks for judgment before it explains. Never score. A reply to a wrong answer says why, without scolding.
- Never ask a visitor to play a victim or someone who harmed them.
- The Spanish wording of a quotation is our translation: the page says so and shows the English beside it.
- Answers last only for the visit: they live in `sessionStorage`, so that changing the language keeps the place.
- **Finished lessons are remembered** (the owner's choice, 2026-12-31: "Remember, with an off switch"). `assets/js/learned.js` keeps the lesson and two dates in `oa-learned`, in this browser, and the workspace's backup file carries them. Never keep an answer there, or a score. The switch and the list's deletion are on `academy.html`, at the end of a lesson, in Sky Lessons and in the portfolio (docs/portfolio.md). Turning it off keeps what is there and adds nothing new. The pages say this, so change the words with the behavior.
- Cases ("Be the investigator") are practice for these skills. Do not build a lesson on the documents of a case, or the lesson gives the case away. Bloody Sunday, Wounded Knee, MKUltra, the Armenian genocide, Myall Creek, the Holocaust, the Gulf of Tonkin incident and the Iraq weapons claims have no case.

## Not done

- All eight lessons of the first plan are written, and a ninth was added at the person's request: "How hatred is taught" (seventh in the list), on the Rohingya record, which has no rated claims, so every one of its passages carries the day its source was read. Lesson 1 is on Bloody Sunday, lesson 2 on Wounded Knee, lesson 3 on MKUltra, lesson 4 on the Armenian genocide, lesson 5 on Myall Creek, lesson 6 on the Holocaust (the Red Cross visit to Theresienstadt in 1944), lesson 7 on the Gulf of Tonkin incident, lesson 8 on the Iraq weapons claims. In lesson 8 the reader rates claims with the five ratings; the option marked right is the archive's own rating, and the replies say where a careful reader could differ. Lesson 7 follows one false story spread by a government; rumors and forgeries are not covered. Lesson 6 covers propaganda made to deceive outsiders; propaganda that stirs hatred of neighbors still has no lesson.
- No historian, teacher or native Spanish reader has reviewed the lessons. Not tried on a real phone, in Safari or with a screen reader.

Test: `python3 -m http.server 8765`, then `node scripts/test_academy.mjs`.
