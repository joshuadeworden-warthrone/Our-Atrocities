# Theia inside a project

The Ask Theia part of a project (`workspace.html#project/<id>/theia`). Code: `assets/js/project-theia.js`, fetched with `theia-research.js` the first time the part is opened.

## What she may read

- She starts with no access to the project. The question box works, on the archive alone.
- The reader allows one project at a time and can stop at any moment. The choice is kept in `oa-theia-projects`, on this device only and not in a backup, so a project opened elsewhere asks again.
- With access she reads the question, scope, possible answers, sources, evidence, claims, conclusions and connections. She never reads the journal or the tasks.
- Everything runs in the browser on the archive's own files. Nothing is sent, and no outside AI service is used.

## The nine things she looks up

| Button | What it rests on |
| --- | --- |
| Find related records | `related` in the project's records, and searches on the last question, five claims and three possible answers. A search result counts when one sentence holds two of the words or the title holds one. Each result says why. |
| Find historical connections | Pairs of the project's records that are listed as related, cite the same address, or share a country or responsible party within five years. They go on the board as "potentially related", never as a finding. |
| Compare the sources | Same address, same publisher, "is derived from" on the board, and what the archive marks as primary. |
| Find statements with no support | Claims without evidence (what is not established does not count), conclusions on no claim, quotations with no source, and the archive's own words. |
| List what is still open | No conclusion, open answers, evidence both ways, connections not established, sources not examined. |
| Show what else was happening | Other records from the same country within ten years. |
| Show what is disputed | `what_is_disputed` in the records, each position with its source, and the reader's own conflicts. |
| Explain the terms | `data/glossary.json`. |
| Arrange it as an outline | The reader's own words in order, with what is missing marked. It can go into the journal. |

## What she must always do

- Every line is a field or sentence of a record, or a row of the project, with a link to it. She writes no sentence of her own about history.
- When she finds nothing she says so, and says that it covers only this archive.
- She says that she cannot know of a shared origin that nobody has recorded.
- Quoted record text is English and is marked `lang="en"` on Spanish pages.

Test: `python3 -m http.server 8765`, then `node scripts/test_project_theia.mjs`.
