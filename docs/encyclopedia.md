# The encyclopedia: how an entry is written

What people have done and with what, and how we know. It opens at the Workbench of the Sanctuary, at `sanctuary.html#inside=encyclopedia`, and each entry has its own address (`sanctuary.html#entry=hajj`). It has three sorts of entries: rituals, objects and symbols.

- **The front page**, the sorts, the kinds of each, the marks and the order of the entries are in `data/encyclopedia.json`.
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

`claims` holds the parts, each a list of `{proof, text}`. Five are needed: `first` (earliest evidence), `done` (what happens), `aim` (what it is for), `care` (how to treat it with respect) and `limits` (where accounts differ, and what is not known). An object also needs `made` (materials and making). A symbol does not need `done`. The others are `grew`, `kinds`, `things`, `people`, `seen` (examples in museums), `power` (politics, conflict, persecution, abuse) and `today`. Leave out a part that has nothing sourced to say.

`also` gives the names in their own languages. `sources` were opened, and each has a `kind` (study, archaeology, museum, the community itself and so on) and says what it was used for. `history` lists changes to the entry.

## Objects: use, learn, save

The entry of an object opens with three choices, each with its own picture, color and place, so that nobody takes one for another. `ours` says what the first one is:

- `{"thing": "lamp"}` names a thing of the altar (`things` in `data/sanctuary.json`). The button lays ours on the visitor's altar. The text beside it is what the library says about ours (`here`), so that our drawing is never taken for the real object. The library's entry gets a link back by itself.
- `{"none": [English, Spanish]}` says why there is nothing to use. That is the right choice for what was looted, is sacred to living people, or whose use nobody knows.

A thing on the altar has the same three choices on its card (`altar.js`).

## Symbols: compare, take apart, trace

`forms` holds our own drawings of a symbol, each with a `name`, a `text` and `items`. The items are the same parts that a visitor's drawing is made of (`item` in `drawing.js`), on a page of 1000 by 1000. `lines` are the circles and axes that show how it is built. Because of that, "Trace it" can lay the form, pale and locked, under an empty layer in the visitor's own drawings.

- Say in the text what is ours. A form that is simplified, or whose colors we chose, says so.
- After a change of the first form, run `scripts/make_symbol_pictures.mjs`: it makes the small picture in the list.
- A symbol has no single meaning. Say who says what, and when. Say how it was misused, and what does not follow from seeing it on someone.
- **Never add a swastika**, also not in its older and sacred forms. `data/sanctuary.json` says why, under "symbol".

## Rules

1. **History is not a recipe.** An entry describes. It gives no steps to follow, and closed rites are told from outside. Practices that can be followed are listed apart, in red, under “Something to do”, and only where the Sanctuary already has one.
2. **Let a tradition speak for itself** where it has published something, as U’mista has on the potlatch.
3. **Say what was done to people**, by a ritual or because of one. No pictures of human remains.
4. **A photograph says where the thing has been.** `picture` holds our own copy (`src`, `small`, in `assets/sanctuary/encyclopedia/`), its size, a description (`alt`), a caption (`text`), and the museum, its page and the license. Take only pictures the museum gives away freely (the Metropolitan Museum marks them CC0). The caption names the date, the size and what is known of how the thing left its place. When nothing is known, say so.
5. **Do not copy.** What the library or a lesson already tells is linked with `refs`.

## Not done yet

- Twelve rituals, thirteen objects and twelve symbols. Among the rituals, Africa has none of its own yet, apart from what crossed to Brazil, and Hinduism, Sikhism and most Indigenous traditions have none.
- Twenty-one entries have a photograph, sixteen have none. The signs of Hinduism, Jainism, Sikhism, Shinto and the Bahá’í Faith are only in the library so far. No links to people, to places on the Atlas or to a timeline.
- Several sources were read as page summaries and not in full, and many of those on symbols are Wikipedia articles, used for the works they cite. Nobody from the traditions, no scholar and no native Spanish reader has reviewed the entries.
