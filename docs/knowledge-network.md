# The Historical Knowledge Network

A subject page gathers everything the site has about one person: life, documents, film, sky, open questions, related discoveries. The first is Galileo, `web/galileo.html`. Copernicus, Kepler and Bellarmine follow, each with a link to the others.

It stores names of records, not copies. `scripts/build_network.py` reads each record from the file its own section is built from, so a corrected title, claim or source is corrected on the subject page at the next build.

## Names

| Name | Record | File |
|---|---|---|
| `film:galileo` | a museum film | `data/museum/` |
| `scene:galileo/venus` | a scene | same |
| `claim:galileo/decree/1` | the second claim of a scene, with its label and evidence | same |
| `object:galileo/telescope`, `picture:galileo/dialogue` | an object, a picture with its credit | same |
| `moments:`, `benches:`, `stops:`, `records:`, `power:` + id | a part of the Observatory | `data/observatory/` |
| `codex:jupiter` | a Codex record | `data/observatory/codex.json` |
| `belief:christianity/<question>` | a question on a Belief & Power page | `data/belief.json` |
| `history:Italy/<title>` | a turning point | `data/history.json` |
| `event:hubble-space-telescope` | a record of the Evidence Vault | `data/events.json`, `data/good.json` |
| `voice:bethlehem/kepler` | a voice of the Sacred Sky | `data/observatory/sacred.json` |
| `subject:kepler` | another person's page | `data/network/` |
| `doc:sentence` | a document on the subject's own page | `data/network/` |

In `src`, a source is a key of the subject's own `sources`, `film:galileo/sentence` for one that a film already lists, or `subject:galileo/prohibition` for one that another person's page lists.

A document belongs to one person. Another page shows it with `{"from": "galileo/certificate"}`: words, sources and saved address are the same.

A picture is `picture:galileo/dialogue` from a film, or `subject:kepler/portrait` from the subject's own `pictures`, which need files, a credit, a license and a link.

A link is a name, or `{"ref", "es", "say"}`. `es` gives a Spanish title where the record has an English one only; `say` is our line on why to go there.

## Add a subject

1. Write `data/network/<id>.json`, with `data/network/galileo.json` as the pattern. Open every source first.
2. Under `facts`, list what two or more sections tell, with the exact words each uses.
3. Under `missing`, say what the site does not have.
4. Run `python3 scripts/build_network.py --check`, then `python3 scripts/build_pages.py`. The links back appear by themselves in the Museum, the Observatory, the Codex, Belief & Power, the country histories and the event records. A record that several people share links back to the first of them by `order`.
5. Run `node scripts/test_network.mjs` with a server on port 8765.

`film`, `sky`, `claims`, `people` and `after` may be left out. `headings` gives the `sky` and `power` parts words of their own.

## When the build stops

- *names …, which is not on this site*: a record was renamed or removed. Point the name to its successor.
- *no longer says "…"*: a section changed words that a shared fact rests on. Read all the places listed for that fact. If they still agree, copy the new words into `facts`; if not, correct the record that is wrong.

## Saving

A page, a document or a claim is saved through `assets/js/web-save.js` and stands in the Research Workspace under investigations. A claim is saved under the film's own address, so saving it here and in the film is one saved claim.
