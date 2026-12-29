# The encyclopedia: how an entry is written

What people have done, and how we know. It opens at the Workbench of the Sanctuary, at `sanctuary.html#inside=encyclopedia`, and each entry has its own address (`sanctuary.html#entry=hajj`). Rituals came first. Objects and symbols are to use the same page and the same marks.

- **The front page**, the kinds of ritual, the marks and the order of the entries are in `data/encyclopedia.json`.
- **Each entry** is `data/encyclopedia/<id>.json`.
- **The page** is `assets/js/sanctuary/encyclopedia.js` with `assets/css/sanctuary-encyclopedia.css`, fetched when someone opens it. `scripts/build_sanctuary.py` (`check_entry`, `encyclopedia`) checks every entry, writes `assets/sanctuary/encyclopedia.json` and gives the entries to Theia.

## A mark on every statement

No entry gets one mark for the whole of it. Each statement says what it rests on:

| `proof` | When |
| --- | --- |
| `found` | An object, a text of the time or a reliable report shows it |
| `scholar` | People who study it have drawn this conclusion. Name them where you can |
| `belief` | What the people of the tradition say. Told as theirs, never as proved |
| `disputed` | Sources or scholars disagree. Say who says what |
| `unknown` | Nobody can say. This is the only mark that needs no source |

If a sentence would need two marks, make it two statements.

## The parts

`claims` holds the parts, each a list of `{proof, text}`. Five are needed: `first` (earliest evidence), `done` (what happens), `aim` (what it is for), `care` (how to treat it with respect) and `limits` (where accounts differ, and what is not known). The others are `grew`, `kinds`, `things`, `people`, `power` (politics, conflict, persecution, abuse) and `today`. Leave out a part that has nothing sourced to say.

`also` gives the names in their own languages. `sources` were opened, and each has a `kind` (study, archaeology, museum, the community itself and so on) and says what it was used for. `history` lists changes to the entry.

## Rules

1. **History is not a recipe.** An entry describes. It gives no steps to follow, and closed rites are told from outside. Practices that can be followed are listed apart, in red, under “Something to do”, and only where the Sanctuary already has one.
2. **Let a tradition speak for itself** where it has published something, as U’mista has on the potlatch.
3. **Say what was done to people**, by a ritual or because of one. No pictures of human remains.
4. **Do not copy.** What the library or a lesson already tells is linked with `refs`.

## Not done yet

- Twelve entries, one for each kind. Africa has none of its own yet, apart from what crossed to Brazil, and Hinduism, Sikhism and most Indigenous traditions have none.
- No pictures. No links to people, to places on the Atlas or to a timeline.
- Several sources were read as page summaries and not in full, and four are Wikipedia articles, used for the works they cite. Nobody from the traditions, no scholar and no native Spanish reader has reviewed the entries.
