# The Historical Web

`web.html` draws the documented connections between events, people, governments, military units, organizations, corporations, movements, laws, investigations and redress. Its rule is short: **a thread says only what its quoted sentence says.**

## Where a thread can come from

| Level | Source | What the reader sees |
|---|---|---|
| Statement | A hand-checked link in `data/web-links.json` that quotes a sentence in a record | The full sentence and the sources it cites |
| Checked | A line on the People page whose quote was confirmed against an opened source | The line and its sources |
| Record | A record's own `responsible` field, or a personal story's parent record | The field and the record's sources |
| Archive | A record filed inside a larger one (`parent`) | A note that this is an editorial grouping |

## What never becomes a thread

- Anything on an `unproven` or `disproven` claims record, and any party described there as "accused".
- Editorial `related` lists. They carry no evidence, so they stay as reading suggestions on the record.
- A People-page record link whose line does not itself state that connection. These are listed under `people_links_excluded`.

Convictions, court rulings, charges, warrants, inquiry findings, settlements and apologies carry a `stage` label. An overturned conviction says so. Threads from records under review are off by default, and drawn with a broken line when a reader turns them on.

## What a connection means

Two entries being joined proves nothing by itself. So every connection has one of ten meanings, and the page never draws one without it. Do not reword the first eight definitions.

| `means` | Definition |
| --- | --- |
| `directed` | Exercised documented authority |
| `authorized` | Approved a documented decision |
| `funded` | Provided documented financial support |
| `investigated` | Examined through an official inquiry |
| `exposed` | Publicly disclosed documented wrongdoing |
| `opposed` | Resisted or challenged an action |
| `alleged` | Claimed but not established |
| `related` | Shares historical context without implying responsibility |
| `responsible` | Named as responsible by a court, an inquiry or the record |
| `harmed` | Hurt, or singled out as a target, according to the record |

The last two exist because about half the connections fit none of the eight: a record's list of responsible parties does not say who gave orders, and calling the people harmed "related" would hide what was done to them.

- The names, definitions, colors and the line "What it does not show" are in `assets/js/web-kinds.js`. The allowed values are in `scripts/build_web.py`.
- Choose the weakest meaning that the quoted sentence supports. If none fits, use `related`.
- The meaning describes the first entry. `"bears": "to"` says that it describes the second. Read from the other end, the page turns it round: "Investigated by", never "Investigated".
- `means` is required on every link in `data/web-links.json` and every tie in `data/topic-webs.json`. The build fails without it. Lines from the People page are set in `people_meanings`, victims' stories in `story_meanings`. A People line with no meaning shows as Related, and the build prints it.
- An `alleged` connection must also have `proof` `alleged`.

**Years.** The build takes the years from the quoted words. `when` sets them by hand: `[1971]`, `[1945, 1946]`, or `false` for none. Where no source dates the connection, the page shows the years of the event and labels them "event".

**How strong.** `record` is solid, `reported` dashed, `listed` a thin solid line (the record names the party but lists its sources together), `alleged` dotted, and `grouping` widely dotted (our own filing, always `related`).

**What disagrees.** "Why are these connected?" also shows the questions the record lists as disputed, a line the People page calls disputed, an overturned conviction, and what the person or institution said on the record. A tie may have `other`, in the same form as a point. When there is nothing, the page says that this can also mean we have not found it. These come from `data/web-details.json`, which the build writes and the page loads after the map.

## Ways to read the map

- **Branches.** A record opens as six groups: people, laws, institutions, documents, consequences and accountability. A branch with nothing in it stays, and says so. Any other entry with 25 or more neighbors opens in groups by meaning, then by period.
- **Filters** by meaning, strength and years, a **timeline** beside the map, and a **text list** with every connection the map draws. The list works without the drawing.
- **Profiles.** An institution, company or person shows counts of its own connections, the span of its records, and outcomes on record. Nothing in a profile is written by hand.
- **Address.** `node`, `group`, `link=a~b`, `means`, `proof`, `years`, `hide` and `view` hold the whole view, so a link or a saved investigation opens the same thing.
- **Saved investigations** (`assets/js/web-save.js`) are kept in the browser under `oa-saved-webs`, listed in the Research Workspace, and included in its backup file. Only addresses on our own page are accepted from a backup.

## Adding a thread

1. The sentence must already be in the record and meet the evidence standard. Fix the record first if it does not.
2. Add an entry to `entities` in `data/web-links.json` if the person or institution is new.
3. Add a link: `from`, `relation`, `to`, `record`, `quote` (a run of words copied exactly from the sentence) `means` (see above) and `stage` where a legal or official outcome is involved. Read it aloud as "from relation to". It must not say more than the sentence.
4. Run `python3 scripts/build_web.py`. It fails if a quote is no longer in its record, so an edited record cannot leave a stale thread behind.
5. Run `node scripts/test_web_browser.mjs` and `node scripts/test_web_meanings.mjs`.

`scripts/build_pages.py` also rebuilds `data/web.json`.

## Topic webs

The page opens on a gallery of guided webs: one story each, such as Jeffrey Epstein, a war, or the money. They are written by hand in `data/topic-webs.json`.

- `webs`: each has a question, a short answer, what is left out, and strands of points. A point has a kind, a year, one or two sentences and `ev`, the quoted evidence.
- `chain`: how America's wars connect. Its threads say what passed from one war to the next, each with evidence.
- `sources`: sources opened for these webs that no record cites. Each needs the date it was opened (`checked`).

Every quote must appear in a published record, in a confirmed People line, or name a checked source. `python3 scripts/build_web.py --check` fails otherwise. The build writes `data/topics.json`, which the page reads. The faint rings and spokes are decoration, and the page says so. The time slider hides points whose first year is later than the chosen one.

**Money.** A point may have `amount` (the words shown, such as `at least $31 billion`) and `usd` (the same sum in millions, which sets the thickness). The build fails if the amount is not in the quoted evidence. Each tenfold rise adds the same width. Sums are in the money of their own time and place, so euros and dollars both appear.

**Portraits.** A person point shows a portrait when the People page has one, or when `data/web-portraits.json` has an entry with that `name`. Use only images whose rights statement is clear. An image that does not say which person it shows stays out.

**How are these connected?** `assets/js/web-connect.js` joins the archive's links, the threads and the records each point quotes, then finds the shortest route. Every step shows its own quote. A route never passes through a whole government, because sharing a country says nothing about two people.

**Proof.** Every point and thread has a level, drawn as a line style. Readers can hide any level.

| Level | Line | Use it for |
|---|---|---|
| `record` | Solid | A court ruling, an official finding or an original document |
| `reported` | Dashed | Reporting, history writing or testimony |
| `alleged` | Dotted | An accusation that no court or inquiry has decided |

The build picks a level from the sources. Set `proof` by hand where it cannot tell. Wording such as "alleges" or "is accused of" must have a level set by hand, or the build fails.

**The other side.** `other` holds court rulings, official findings and what the accused said on the record, each with its own quoted evidence. Media opinion never goes here.

**Hidden, then revealed.** `hidden` has the year something happened (`from`), the year the public learned of it (`to`), `how`, and evidence that names the later year. The slider can run by either year.

**Documents and pictures.** `data/web-documents.json` lists scans of original documents, shown at the top of a point. Other points show the picture already used on their record. Each has a caption, a credit and a link to the original.

**Sources layer.** The Sources button lists every document in a web by how many points rest on it. A record that lists its sources together counts as itself.

**Ownership and monopoly.** The media web shows documented ownership and votes. It never says that an owner ordered a story unless a source proves it. The word "monopoly" is used as fact only where a court or jury found one.

**What changed.** `changes` lists new rulings, laws and releases: `date` (`2026-12-17` or `2026-12`), `web`, `point` and one sentence. The build fails unless the point or its evidence shows that month. The gallery lists the newest six. A point is marked "New" for about six months.

**Trace a dollar.** A web may have `flows`. Each has `id`, `title`, `coin` (`$` or `€`) and `steps`. A step has a `role` (`payer`, then `middle`, then `result`), `name`, `kind`, `says`, and maybe `amount`. It rests on its own `evidence` or on the point it names. The build fails if the order is wrong, a step has no evidence, or an amount is not in the quoted words. Every trail says that it does not show who knew what.

**One story.** Play the story walks through every point in time order. A point without a year comes right after the one before it in its part. The slider moves with it, then the first money trail plays, and the story ends on who paid. It stops when the reader clicks anywhere else in the web. There is nothing to write for this: it uses the points, `flows` and `ledger`.

**Charts.** A web may have `charts` for the money page. Each has `id`, `title`, `says` and `rows`. A row has `name`, `figure`, `usd` (in millions, sets the length of the bar), maybe a `note`, and evidence or a point. The build fails if a figure is not in its evidence or does not match `usd`. For stock trades, the note says how the case ended, because good timing alone proves nothing.

**Who benefited, who paid.** Every web has a `ledger` with `gained` and `paid`. A row has `name`, `says`, maybe a large `figure`, and evidence or a point. The build fails if either side is empty or a number is not in the quoted words. Do not put a harm next to a gain in a way that suggests a cause no source supports. `note` adds a sentence under the lists.

The money trail and this panel share one page: every trail ends on the panel, and a web with no `flows` shows only the panel. `headline` picks the one large number at the top, as `paid:0` or `gained:1`, and that row must have a `figure`. `after` lists what happened afterward. Each row has `is` (tried, convicted, fined, settled, repaid, ordered, finding, regret, pardoned, undone, nothing, free, undecided or unknown), `name`, `says` and evidence or a point, and any number in it must be in the quoted words. Use `unknown` when a source says the answer is missing. If `after` is empty, the page says plainly that the records do not say.

**What we still don't know.** Points of kind `unknown` are drawn hollow. Each needs `gap` (such as Sealed, Destroyed, Missing or Never counted) and a source that says the record is missing. Never fill the gap with a guess.

**The revolving door.** Name a person only with a record of both jobs. Add their answer, recusal or clearance in `other` when there is one. A legal move is not proof of a favor.

**Source check.** `scripts/check_links.py` runs every Monday (`.github/workflows/check-links.yml`). It opens every source link and lists the points a person should read again: a `recheck` date that is near or past, an accusation last checked over 60 days ago, or anything last checked over a year ago. The result is kept in one GitHub issue called "Source check". It never changes the site. To clear a row, open the source, correct the point and update `checked`.

**How the webs link.** `web.html#web=all-webs` is drawn from `pairs`, which the build works out. Two webs are linked when they share a person, event or record, when a war thread joins them, or when a point leads to the other web. Nothing is linked by hand. `web.html#compare=<id>,<id>` shows two webs side by side.

**Saving.** Share offers a picture with numbered sources, or a text file with every quote and source. `assets/js/web-more.js` makes both in the reader's browser.

**Webs in lessons.** `data/lesson-webs.json` names five to seven entries for each lesson. The build finds the documented links between them and leaves out records still under review. It fails if an entry has no link. Students join the entries at the end of the lesson, and `assets/js/lesson-web.js` shows the evidence for each one they find.

**Reader suggestions.** "Suggest a link we missed" opens a GitHub form (`.github/ISSUE_TEMPLATE/suggest-link.yml`). Suggestions wait in the repository's issues with the label `Suggest a link`. To accept one, open the source, check the exact words, add the link here and close the issue. Nothing is added automatically.

Addresses can be shared: `web.html#web=<id>`, plus `&point=<id>` or `&thread=<number>` or `&source=<key>` or `&trail=<id>` or `&ledger=1` (opens the page at the panel), or `&from=<web>/<point>&to=<web>/<point>` for a route.

## The small web on each event page

`scripts/build_web.py` also writes `data/web-near.json`: up to six of the nearest documented links for each record, and the guided webs it belongs to. `assets/js/event-web.js` draws it. Claims records never get one. A record with no documented link shows nothing.

## Known limits

- Where a record lists sources but does not mark which one supports a sentence, the panel says so. Those sentences need their own citations (master plan, phase 3).
- "No documented route" means the archive holds none. It is not evidence that no connection exists.
- Page text is English only.

## Webs about living people

The Epstein web sets the pattern. Any web can use the same fields in `data/topic-webs.json`.

- **`brief`** is the opening view: exactly four key points, each `{label, point, says}`. `short` plus the four lines may not pass 115 words, about 30 seconds of reading, and each line must say only what its point's evidence says. A click on a key point, or on the name, grows the rest of the web.
- **`mentions`** turns on "What a mention means". Every person and company in that web then needs a `standing`: `convicted`, `finding`, `charged`, `investigated`, `settled`, `testified`, `business` or `survivor`, with one sentence and its own evidence where the point's evidence does not cover it. The build stops without it. Use the strongest label that the record supports today, and add the person's denial under `other`.
- **Nobody is added because their name is in the files.** A flight log, a contact book, a photo, an email or a tip is not enough.
- **`paths`** adds pages. `kind: "failed"` lists what each institution had, what happened, and its answer. `kind: "voices"` is for survivors.
- **Survivors are named only if they chose to speak in public under their own name.** They get no portrait. A survivor who is not a point of the web carries her own `standing` on the step, with evidence that she spoke under her name. Quote only words they said on the record. Never name someone because a release, a lawsuit or another site exposed them, and never link to a raw file that could show a name.
- **`rest`** on a `voices` page says how many people are not named: `figure`, `says` and `counts`. Each count has a `figure`, `who` counted, `what` they counted and evidence that holds the number. Never add counts together.
- **`page`** on a quote is the page number printed in the document. **`dated`** on a source is the date of the document.
- Sites that collect the files, such as epsteinnetwork.org, are for leads only. Cite the official record.

## Trace a connection
Two Theia boxes (or two points chosen on the map) give one plain sentence, the path lit on the map and the quoted steps beside it. A path that runs through a whole government is labelled a weak link. Suggestion lists show at most seven entries and open upward when there is more room above.

## Theia in the search bars
Every search bar on the site uses Theia. On this page `OAConnect.wire` connects a box to her: `Theia.rankList` matches names, other names, typos and most of a question without loading anything, and when fewer than five entries match, `Theia.records` finds the records that answer the question and offers the entries that quote them, naming the record. A guess at a typo is always shown ("Theia read this as"). A new search bar needs the eye (`.theia-input-wrap` with `.theia-eye`) and one of these two functions, never its own matcher.

## The front page

`web.html` opens on a landing page of plain HTML, so it shows at once. `scripts/build_web_front.py` writes it between the `<!-- name:start -->` markers, and `scripts/build_pages.py` runs that script. Do not edit the page between the markers.

- What it shows is under `front` in `data/topic-webs.json`: `wall` (the pictures on both sides of the search and the threads between them), `examples` (the three joined pairs), `questions` (six big questions), `groups`, `timeline` (the wars) and `timelines`.
- **Timelines live here**, by the owner's wish. A timeline with a page of its own is one entry under `timelines`: `page`, `title`, `when`, `says` and `photo`.
- Every thread on the wall must be a documented thread of that web. Place the pictures so that no thread passes behind a third one, because that would look like a link the records do not show.
- Each web is on the page once: as a question, in a group, or among the wars. The build stops if one is missing.
- `card` on each web is its picture and one fact. The fact is under 125 characters, and every figure in it must be on the point it opens. `photo` is a record id, or an object with `src`, `alt`, `caption`, `credit` and `link`. When a picture is older than the story, or is a cartoon, the caption says so. `crop` keeps part of a picture (left, top, right, bottom, from 0 to 1) and `cut` a square (middle x, middle y, width).
- Pictures come from `assets/cards`, `assets/portraits` or `assets/webs`, so they must already be cleared and credited. After changing one, run `python3 scripts/build_web_front.py` (needs Pillow), then `python3 scripts/build_pages.py`. The small copies are in `assets/webs/front`.
- The styles are in `assets/css/web-front.css`. `assets/js/web-front.js` only lights a thread and shows its sentence; every thread, picture and card is a plain link without it.
