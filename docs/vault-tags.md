# Tags in the Evidence Vault

Each main category has its own row of tags. A tag is shown only where the record already supports it, so a record without tags means nobody has tagged it yet, not that nothing happened.

| Category | Tag row | Where it comes from |
| --- | --- | --- |
| History | What happened to those responsible | `justice` in `data/vault-tags.json` |
| Secrets Exposed | How it came out | `came_out` on the record in `data/events.json` |
| Claims Observatory | Has a part rated | the labels on the record's own claims |
| Claims Observatory | What it is about | `topic` in `data/vault-tags.json` |
| Claims Observatory | Independently verified | `record.inquiry.independent` in the record |
| Acts of Humanity | The kind of good | the record's type |

## Adding a tag for what happened to those responsible

Add `{"how": …, "quote": …}` under the record's id. `quote` is an exact run of words from the record, and it must show the outcome by itself. `scripts/build_pages.py` stops if the words are not in the record, so a tag cannot outlive the sentence it rests on.

- `convicted`: a court or tribunal found someone guilty, or they pleaded guilty.
- `penalty`: a company paid a fine or a settlement to a government.
- `compensated`: survivors, families or victims received money.
- `apology`: a government or its leaders apologized.
- `removed`: someone was dismissed or resigned.
- `undone`: a conviction was thrown out, or a sentence was reduced.
- `pardoned`: a pardon or an amnesty law protected someone.
- `nobody`: the record says no one was tried, convicted or held responsible. Never use it just because the record is silent.

A record can carry several tags, because one person may be convicted and later pardoned.
