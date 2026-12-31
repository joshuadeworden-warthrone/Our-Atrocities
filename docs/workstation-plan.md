# Research Workstation and Guardian Academy: plan in phases

From the owner's plan of December 31, 2026. The goals are the owner's. The phases, the "today" lines, the "done when" lines and the open questions were added after reading the code on `main`. Nothing here is built until its phase says so.

The rules in [master-plan.md](master-plan.md), section 2, apply to every phase. Extend what exists, and open one draft pull request for each piece of work.

## What is already here

| The plan asks for | Today | So the work is |
|---|---|---|
| Research projects | A project is a name, a few words and a list of saved things (`assets/js/projects.js`) | Give it a question, scope, tasks, journal and conclusions |
| Evidence Board | A room of the workspace. Sentences are picked from records, with their sources (`docs/classroom.md`) | Add components, named connections and more views |
| Passage-level evidence | Sentences from records, and notes placed on seven scanned documents (`docs/documents.md`) | One evidence card that keeps the passage and where it came from |
| Theia in the workspace | The same search as the Evidence Vault | Give it the open project as context |
| Academy | Nine lessons, all in the first discipline or the third (`docs/academy.md`) | Keep them, and add disciplines around them |
| Observatory learning | Six guided sky lessons (`docs/observatory.md`) | Link to them and record completion |
| Portfolio without an account | Saved work, a backup file and a reminder to use it | Bring it together on one page |
| Mistake reports | `report.html` and a public corrections list | Add an exported submission package |

## Rules for this plan

1. **One set of research data.** Every view of a project reads and writes the same data. No view keeps its own copy.
2. **Nobody loses work.** Existing projects, notes, boards and backup files must open after every phase. Each phase tests this with files saved by the version before it.
3. **Work stays in the visitor's browser.** Nothing is sent anywhere. Browsers can delete stored data, and a new web address starts empty, so the backup file covers everything a visitor can save.
4. **Show only what works.** A tool that is not built is not shown, not even greyed out.
5. **Theia never invents.** It points to records, passages and links the archive holds, and says when it finds nothing. It never says what to believe.
6. **Speculation looks like speculation.** "Potentially related" and "Requires verification" are drawn and worded differently from the other connections, in every view and every export.
7. **No scores, ranks or streaks.** Show counts of real things. Never lose progress for a missed day or a stopped donation.
8. **Every drag has another way.** Whatever can be done by dragging can also be done with buttons and a keyboard.
9. **Page size limits hold** (`docs/speed.md`). The board and its views load only when they are opened.
10. Text comes in English and Spanish, as on the rest of these pages.

## Phases

### Phase 1. The foundation

Nothing much changes for a visitor. Everything later stands on this.

- One documented shape for a project: question and its revisions, scope, hypotheses, sources, evidence, claims, connections, tasks, journal, conclusions.
- Larger storage in the browser (IndexedDB), with a move from today's storage that can be repeated safely.
- Version history and undo, built on the same change list.
- Backup files carry a version number. Old ones still open.

**Done when:** work saved on today's site opens unchanged, and a backup made before the move can be restored after it.

### Phase 2. The front page and preferences

- **New visitors** see three choices: investigate a question, learn how to do research, explore historical evidence.
- **Returning visitors** see, in this order: continue my investigation, recent documents, unresolved questions, projects, current lesson, saved evidence. The three choices move to a small link. No repeated introduction.
- **Preferences**, remembered by themselves: first view, layout, compact or comfortable spacing, visible tools, light reading mode for documents, dark mode for the rest, recent projects, keyboard shortcuts, motion and accessibility.

**Done when:** a visitor with saved work reaches it in one tap, on a phone and on a computer.

### Phase 3. Projects

- All thirteen parts: question, scope, hypothesis notebook, source inbox, evidence, board, timeline, geographic view, tasks, journal, conclusions, report builder and version history. Parts that belong to phase 4 or 5 appear only when they are built.
- **The question keeps its history.** Each revision keeps its date and the reason for the change.
- **Readiness panel:** sources examined, sources waiting, claims with no citation, conflicting evidence, open questions, missing context, conclusions to verify. Counts and links, never a score.
- **Ten optional templates.** Each turns on only the tools it needs. Start with historical event, claim verification, primary source and open-ended, then add the rest.
- **Layout:** three panels on a computer. The side panels resize, collapse and are remembered, and the middle is always the widest. On a phone there is one workspace at a time, with sheets for details.

**Done when:** a person can go from a question to a cited report without leaving the project.

### Phase 4. The Evidence Board

Built in three steps, each useful alone.

**4a. Passages and meaning**

- Ten components: document, quotation, question, hypothesis, claim, person, institution, event, location, finding.
- Nine connections: supports, contradicts, qualifies, provides context, derived from, references, independently corroborates, requires verification, potentially related.
- An evidence card keeps the document, author, date, page, exact words, translation, link, the researcher's own reading, and rights. An unknown field says "not recorded".
- An outline that does everything the canvas does. It is built first, and it is the main view on a phone.

**4b. The canvas**

- Placing, aligning, automatic layout, groups, zoom, pan, selectable and labeled connections, undo, snapshots, small map, keyboard control, side inspector, search, and export as a picture.

**4c. More views of the same data**

- Argument tree, evidence matrix, timeline, geographic view (it opens the Atlas), source view and report view.

**Done when:** a change made in one view appears in every other view, and each conclusion can be followed back to a passage.

### Phase 5. Theia as a research assistant

All of these can run in the browser from the archive's own data: find related sources, find historical connections, compare sources, find statements with no citation, list open questions, show context, show recorded disagreement, explain terms, and arrange findings into an outline.

- **Duplicate origins:** the archive can spot the same address or publisher, and sources a person has marked "derived from". It cannot know that two accounts share an origin nobody has recorded, and it must say so.
- **The researcher decides** whether Theia may read the open project. The choice is shown and can be changed.
- **Not in this plan:** tools that write or reason with an outside AI service. They would need a secured server, a budget and a privacy notice, and they would send work off the visitor's device. That is a separate decision.

**Done when:** every answer links to what it rests on, and a question with no answer says so.

### Phase 6. The Academy and the portfolio

- **Seven disciplines:** Historical Intelligence, Human Civilization, Information and Media Literacy, Knowledge Preservation, Scientific Reasoning, Cosmic Exploration, Planetary Stewardship.
- The nine lessons stay, with the same addresses. They fill the first and third disciplines. A discipline with no lesson is not listed as open.
- **Cosmic Exploration and Planetary Stewardship** lead to the Observatory. Completion returns to the same portfolio. The six sky lessons are the start of the first. The second has no lessons yet.
- **Seven steps in a lesson:** discover, examine, question, compare, evaluate, apply (in the Workstation), preserve (in the portfolio).
- **Progress** records what was really done, such as examining a primary source or finishing an investigation. A percentage means activities completed, never expertise.
- **Portfolio:** projects, evidence, notes, lessons, Observatory work, exercises, reports, bibliographies and learning history on one page, with one backup.
- **Each new lesson states** its purpose, objectives, sources, context, activity, explanation, use of the skill, and review history.
- No completion record is described as a qualification.

**Done when:** a lesson finished today is still in the portfolio next month and in the backup file.

**This changes a promise.** The Academy page now says "Nothing is kept", and a test checks it. The words, the test and `docs/academy.md` must change in the same pull request, and saving must be something a visitor can turn off.

### Phase 7. Preservation Missions

- **Training missions** use documents the archive already holds, and say plainly that they are practice.
- **External opportunities** link to real projects run by others. Start with the Smithsonian Transcription Center and NASA's citizen science projects, and iNaturalist for nature. Check each link and its terms before it is listed, and show the date it was checked.
- Science projects appear in the Observatory, and history projects in Missions. There is no new item in the main menu.
- Each mission shows its importance, objective, sources, instructions, skills, time, result, rights, quality checks and a personal record.
- **Submission package:** a visitor can prepare, check and export a correction, source, transcription or translation as a file. They send it themselves.

**Done when:** nobody could mistake a practice exercise for a real contribution.

### Phase 8. Standards

This is mostly writing, so parts of it can go earlier.

- **Source and claim are judged apart:** authenticity, the creator's reliability, context, independence, strength of support, and what is still uncertain. A real document proves that someone said something, not that it was true.
- **Publication standard** for the archive's own articles: authorship, dates, citations, translations, limits, disagreement, corrections and editorial status.
- **Preservation standard:** stable identifiers, provenance, file checks, version history, backups in more than one place, open formats, rights records, languages, accessible formats, corrections and recovery. Compare it with the National Digital Stewardship Alliance's Levels of Digital Preservation, and state honestly which level is met.

**Done when:** each standard is public and says what is not yet met.

### Not now

Direct submissions, reviewer assignments, contributor permissions, independent review, conflict-of-interest statements and institutional missions wait for a real editorial team and a secure server.

## Look and feel

Charcoal and warm black, antique gold, and a muted burgundy second color. Serif headings, plain body text, thin borders, simple gold line icons, and short, optional motion. Detailed emblems only for main destinations. Documents keep their own paper color. New colors go into the shared styles, and they must pass the contrast check.

Pictures come only from sources whose license allows it, with credit. The pictures in the owner's draft were search previews with no license shown, so none of them are used.

On a phone: one workspace at a time, a full-screen reader, pinch to zoom, no sideways scrolling, and the visitor's place kept when the view changes. Nothing needs precise dragging.

## Order

1 comes first. 2 can follow at once. 3 needs 1. 4 needs 3. 5 is most useful after 4a. 6 needs 1, and can run beside 4. 7 needs 6. The written parts of 8 can be done at any time.

A move to a new web address should happen before phase 3 if it is going to happen. After that, visitors will have much more saved work to carry across (`docs/custom-domain.md`).

## Questions for the owner

1. The page is called the Historical Literacy Academy today, and the plan says Guardian Academy. Rename it?
2. The rooms are called the Research Workspace today, and the plan says Research Workstation. Rename them?
3. May the Academy remember finished lessons, with a switch to turn it off?
4. Sections 1, 2 and 8 of the plan, and the symbols for the ten board components, did not arrive in the message. Is there more to add?
