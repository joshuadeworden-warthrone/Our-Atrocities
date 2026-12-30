# The Sanctuary and the Grimoire: audit and plan

Joshua's brief of December 29, 2026, in 24 parts. This file says what already existed that day, what the brief adds, and in which order it is built. Whoever finishes a phase updates the table at the end. The rules for texts, sources and privacy stay in `evidence-standard.md`, section 19.

**Point to return to:** commit `c379065c` (main, December 29, 2026) is the site before this work.

## What exists

| In the brief | Found on main | What happens to it |
|---|---|---|
| Nine environments | All nine: chamber, ruin, woodland, sky, plain, garden, temple, study, newgrange. The hall of the Eternal Flame is separate | Kept. Refined last |
| Altar | 51 kinds of things, building and practicing apart, undo, saved altars, a version without 3D | Kept. Gains Use, Learn, Save |
| Practices | One engine (`practice.js`): 26 practices, 17 traditions, 9 intentions, an editor for the visitor's own | Extended, never doubled |
| Journal | Pages, folders, tags, search, ribbons, a copy as a file | Kept as it is, for personal thoughts |
| Tarot and other ways of asking | Tarot Studio with two decks, oracle cards, runes, I Ching, geomancy, and three that only explain | Kept |
| Sacred days | A calendar panel with moon, seasons, holy days, remembrance days, own reminders. A list by month, no weeks or file exchange | Becomes the Sacred Calendar |
| Research | A library with seven tabs, 70 sourced entries, and research beside practice | Becomes the ground for the three encyclopedias |
| Belief & Power | Profiles by family of traditions, each with its own line of time | Gains the shared timeline |
| Reader for old documents | `documents.html`: scans, transcripts line by line, translations, notes | The manuscript viewer is built on it |
| Theia | Finds the Sanctuary's public texts and nothing a visitor made | Gains the new records |
| Saving | `localStorage`, several tabs at once, versions, a file to keep. No accounts | Kept. Drawings need a second store |

## What the brief names but the site does not have

- **Familiars.** There were none on December 29, 2026, on main or on any branch. The first three, the cat, the owl and the raven, were built that day: see `familiars.md`.
- **Guardian unlocks.** There is no unlock system. `guardians.html` promises one insignia for everyone, and payments are off until the requirements in `support.md` are met. Anything tied to a contribution has to wait for that.
- **A Ritual Encyclopedia under that name.** The library holds object, practice and tradition entries. There are no ritual profiles of the kind part 10 describes.
- **Accounts and syncing.** There are none and none are planned. The site has no server, so a reminder can only show while the page is open. An exported calendar file lets the visitor's own calendar remind them.

## What limits the design

1. **Size.** The Sanctuary page is 355 KB of the 380 KB it is allowed, and the 3D room 346 of 380 KB on a phone. Everything new must load only when someone opens it.
2. **Room to save.** A browser keeps about 5 MB for a site in `localStorage`. Texts and practices stay there. Drawings and grimoire pages go into IndexedDB, and the saved copy file must hold both.
3. **Older tabs.** New data gets its own top-level key, and `needs()` in `state.js` marks only data that an older tab would damage.
4. **One record, one place.** Encyclopedias, lessons, calendar and altar point to the same entry by its id. No text is copied. Addresses such as `#about-candle` never change.
5. **Sources take the most time.** A lesson, ritual, symbol or manuscript record needs opened sources. These come in small batches, and an unfinished batch says what is missing.

## Rules that stay

No streaks, scores or pressure. No promise that a practice works on events or on other people. Closed ceremonies are described and never acted out. Private things are never searched, published or sent. Every new control works by keyboard, by touch, without 3D, with less motion and in Spanish.

## Order

| Phase | What is delivered | Rests on | Main risk | Status |
|---|---|---|---|---|
| 1 | This audit and plan | | | Done December 29, 2026 |
| 2 | One engine for every kind of practice: more actions, more parts, timing for each step, choices along the way, three levels of editor, a check and a preview | | Practices already saved must open unchanged | Live since December 29, 2026 (PR 343) |
| 3 | The Workbench beside the altar, the short move between them, last place remembered | 2 | Download size, phones | Live since December 29, 2026 (PR 345). Destinations that later phases make are added when they work |
| 4 | My Grimoire and the drawing studio, with the second store and its backup | 3 | Losing private work | Built December 29, 2026: the drawing studio, and My Grimoire with twelve sections, chapters, search and connections. No synchronizing between devices, because there are no accounts; a copy as a file does it by hand |
| 5 | The Learning Grimoire: six volumes, lessons in batches | 3, 4 | Quality of sources | Built: the reader, seven kinds of exercise, Volumes I and II with eight lessons each and Volumes III to VI with nine each, some with pictures. The lessons of Volume VI lead to the tools they are about |
| 6 | Ritual, object and symbol encyclopedias; the first three historical books and their viewer | 3 | Rights for each edition | In parts. 6a, the Historical Library with three books, fourteen explained pages and the viewer: built December 29, 2026. 6b, the ritual encyclopedia with twelve entries and a mark on every statement: built December 29, 2026. 6c, thirteen objects with the choices Use, Learn and Save: built December 29, 2026. 6d, twelve symbols with 27 drawings to compare, take apart and trace: built December 29, 2026 |
| 7 | The shared timeline of belief and the Sacred Calendar. First part: week, day and upcoming views and a search beside the month; own days with a time, a clock of their own, weekly repeats and skipped days (`rule`, `turns` in `calendar.js`); calendar files in and out (`ics.js`), compared with an independent reader. There is no way to ring a phone from here, so a file can ask the visitor's own calendar to do it. Second part: a day of your own can have a practice, an altar or a lesson (`with` in `state.js`), and festivals lead to what we have about them (`with` in `data/sanctuary-calendar.json`). Eclipses from NASA’s tables and nine meteor showers from the IMO’s points on the sun’s path (`passes` in `moon.js`). The timeline of belief is `belief/timeline.html` (`scripts/build_belief_timeline.py`, regions and journeys in `data/belief-timeline.json`): it draws the dated moments of the profiles, so nothing is written twice. Not built: marks for the timeline on the globe itself; a moment with a record links to its place there | 6 | Dates, time zones | Done |
| 8 | The Bookbinder, built December 30, 2026: what can be chosen is `BOUND` in `state.js`, `cover.js` draws a cover, `bound.js` makes the 3D book of it, `binder.js` is the page. All of it is free; the first three familiars (cat, owl, raven), built December 29, 2026, ahead of the rest (`familiars.md`); Guardian designs once there is an unlock system | 4 | Payments are off | |
| 9 | Light, camera, objects, sound and speed for all places. First part: soft shade where things meet (`depth.js`), at Full and on strong devices at Automatic. Second part: the Spanish of the controls is a file of its own (25 KB less for everyone else), and each kind of sound has its own level. Third part: up to six views of the visitor's own (`spots`), and every model measured against the space it is given, so that things side by side do not run through each other (test part `places`). The air can be set: draft, specks, and how strong rain or mist is (`breathe` in `scene.js`). Still open: speed measured on real devices | 3 | Slow devices | In progress |
| 10 | The nine places one by one. First part: Old Pillars (columns of fluted drums, a gate of cut blocks) and Under the Stars (wooded hills, more stars, and the Milky Way of the Observatory turned to this hour). The slopes, haze, treetops (`hills`) and thin clouds (`sky`) in `places.js` also serve the Moonlit Garden and the Meditation Temple. Moonlit Garden: the moon’s near side (`moonrise`, cut from the Observatory’s map), ivy, a framed gate, calmer water. Woodland Clearing: ferns, mossy stones, a fallen trunk, a wood behind the wood. After a place changes, `scripts/draw_sanctuary_places.mjs` draws its picture for the chooser. Second part: Stone Chamber (`sconce`: a candle on each side), Quiet Room (jar with dry branches, woven rug), Candlelit Study (rounded backs on the books, a ladder). The Meditation Temple got the new view from its window. Newgrange was looked at and left as it was, because every stone of it follows its sources | 9 | Same | In progress |
| 11 | Full check against part 24 of the brief. The result is below, under “The final check” | all | | Checked December 30, 2026 |

Each phase is one or more pull requests that can be tested alone. Joshua approves each merge.

## Measured before the work, December 29, 2026

| | |
|---|---|
| Sanctuary page with its scripts and styles | 368 KB, compressed |
| Opening the 3D room | 346 KB more on a phone, 691 KB on a large screen |
| Saved data, journal and own-practice tests | passed |
| Frames per second | not measured: the test machine has no graphics card |
| Real phones, Safari, Firefox | not tested here |

## The final check, December 30, 2026

What part 24 of the brief asks, what was tried, and what came of it. “Here” is a test machine without a graphics card, with Chromium.

| Asked | Tried | Result |
|---|---|---|
| Saved data is preserved | Data saved by 15 older versions, from December 26 on, opened with today's code | Nothing lost |
| Navigation | 15 addresses followed from inside, with and without 3D, and Back | Two faults, both mended: a link followed from inside changed the address and not the screen, and Back into the hall forgot whose candle it was |
| One journey through everything | Calendar day, lesson, note in My Grimoire, practice, a copy of one's own, performing it, the reflection | Works. The last screen now also says that the reflection is in the journal |
| Same engine at Workbench and altar; save, reopen, edit, perform | Test parts `practice`, `own`, `maker` | Works |
| Keyboard, contrast, labels | WCAG 2.2 AA rules of axe-core on 66 screens, wide and phone, English and Spanish, plus contrast over the brightest room | No fault found. A tool finds only part of the problems, and nobody has used it with a screen reader |
| Enlarging | 17 screens and the front page at 200% zoom | Nothing cut off. Text is set in pixels, so the browser's zoom enlarges it and its separate font size does not |
| Files that fail to load | 3D library, places, textures, lessons, encyclopedia, scans | A plain sentence, or the version without 3D |
| Time zones and repeats | Test part `calendar` | Works here. Files were not tried in the real Google, Apple or Outlook calendars |
| Privacy | Nothing a visitor makes is sent, and Theia does not find it | Holds: there is no server |

### Before and after

The same machine, commit `c379065c` against December 30. Frame times come from drawing without a graphics card, so they only compare the two versions with each other.

| | Before | Now |
|---|---|---|
| Page with scripts and styles, compressed | 368 KB | 368 KB |
| 3D room on a phone / large screen, compressed | 346 / 691 KB | 352 / 698 KB |
| Loaded on entering, Stone Chamber, phone | 2575 KB | 2540 KB |
| One frame, Stone Chamber, large / phone | 436 / 222 ms | 448 / 222 ms |
| One frame, Moonlit Garden | 591 / 216 ms | 564 / 236 ms |
| One frame, Woodland Clearing | 456 / 212 ms | 558 / 276 ms |
| One frame, Under the Stars | 253 / 124 ms | 323 / 149 ms |

The woodland and Under the Stars cost about 20 to 30% more to draw than before. The brief's targets of 60 and 30 frames per second are **not confirmed**: that needs real devices.

### Limited or still open

- **Never tried:** real phones, Safari, Firefox, a screen reader.
- **Never read by others:** no scholar, no member of a tradition and no native reader of Spanish has reviewed the texts. Each entry says that it is under review.
- **Library:** three books with fourteen explained pages, not whole transcripts. Not begun: the Lesser Key of Solomon, Abramelin, Picatrix, Arbatel, the Fourth Book, the Greek Magical Papyri, the Book of Shadows and modern Pagan and Wiccan books.
- **Encyclopedias:** twelve rituals, thirteen objects, twelve symbols. A beginning, not a survey.
- **Calendar:** filters by tradition, none by region. Reminders show only while the page is open; an exported file lets a visitor's own calendar remind them.
- **Sound:** no music and no narration.
- **Guardian designs:** none. Payments are off and there is no unlock system. Everything in the Bookbinder is free.
- **No accounts and no syncing.** A file moves work to another device.
- **Links to sources** were opened when each text was written. They have not all been opened again.
