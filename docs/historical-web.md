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

Convictions, court rulings, charges, warrants, inquiry findings, settlements and apologies carry a `stage` label. An overturned conviction says so. Threads from records under review are off by default, and dashed when a reader turns them on.

## Adding a thread

1. The sentence must already be in the record and meet the evidence standard. Fix the record first if it does not.
2. Add an entry to `entities` in `data/web-links.json` if the person or institution is new.
3. Add a link: `from`, `relation`, `to`, `record`, `quote` (a run of words copied exactly from the sentence) and `stage` where a legal or official outcome is involved. Read it aloud as "from relation to". It must not say more than the sentence.
4. Run `python3 scripts/build_web.py`. It fails if a quote is no longer in its record, so an edited record cannot leave a stale thread behind.
5. Run `node scripts/test_web_browser.mjs`.

`scripts/build_pages.py` also rebuilds `data/web.json`.

## Known limits

- Where a record lists sources but does not mark which one supports a sentence, the panel says so. Those sentences need their own citations (master plan, phase 3).
- "No documented route" means the archive holds none. It is not evidence that no connection exists.
- Page text is English only.
