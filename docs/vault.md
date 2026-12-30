# The Evidence Vault and Start Here

Two pages with two jobs, by the owner's wish (29 December 2026).

- **`index.html`, the Evidence Vault**, is the searchable archive and stays the home page. Its order is the order of the work: Theia's search, the document of the day, the collections, the statistics, the results with their tools, suggestions made from those results, and how the evidence is checked. Only what helps research belongs here.
- **`start.html`, Start Here**, is an optional welcome: a real letter as its opening, the eight main parts of the site with figures counted at every build, one real record opened up part by part, one thing to begin with today, Theia's questions, and the other places in the menu. `scripts/build_start.py` writes it. The choices are in `data/vault-front.json`; `scripts/build_vault_wall.py` cuts the pictures (needs Pillow, run by hand).

Neither page has a language selector: the menu has it. No link on them is only underlined text. An action is a button (`.btn`); only links inside sentences and source credits are underlined.

`index.html` is partly written by hand. `vault_front` in `scripts/build_pages.py` fills only the parts between markers.

## How the Vault works
- **Collections** are the category filter. The page opens on Now, the first of them (`settle` in research-ui.js). That is a starting point, not a filter: the address stays clean, the statistics are the whole archive's, and a search, theme, era or any other choice looks through every record. `?category=` with nothing after it lists every record, and `?category=now` keeps to Now. Each tile's number is counted in the browser. Themes and eras wait under one line; `#themes` and `#eras` open it.
- **Two collections gather records that are also in History.** They follow what each record already says, so nothing is listed by hand (`massKilling` and `enslaved` in research-ui.js):
  - *Genocide and Mass Killing* (`?category=genocide`): the record's type, first or secondary, is `genocide` or `massacre`. A record whose highest count of the dead is under ten stays out.
  - *Slavery and Forced Labor* (`?category=slavery`): the type is `enslavement-forced-labor`, or its documented misconduct includes `slavery`, which always rests on quoted words.
  - Claims and Acts of Humanity are in neither. To move a record in or out, correct its type or its misconduct, never the collection. They borrow the emblems of the Eternal Flame and Human Cost.
- **The document of the day** comes from `papers` in `data/vault-front.json`, one a day in that order. The build stops when a quoted line is not on the marked lines of the page, or its record is not published. To add one, add it to the list and run `scripts/build_vault_wall.py`.
- **Statistics** are written into the page by `build_pages.py` and then follow what is listed (`showStats` in research-ui.js).
- **Themes** are in `data/collections.json`. A record belongs by its `types` (kind of event) or `keywords` (in its title or address). Two more lists settle what those cannot: `records` names records chosen one by one, and `except` leaves a record out. The six themes of December 30, 2026 (war, prisons, religious persecution, violence against women, children, police violence) use `records`: a record is on the list only when its own page tells of it. War and prisons also take in new records by type. **For the other four, add a new record to the list by hand.** `scripts/test_institution.mjs` fails when a list names something that is not a record.
- **Suggestions** (`showNarrow`) are the themes, places and periods found most often in the list. Each says how many records it leaves.
- **Grid and table** do different work. Cards are for looking through; the table has one record to a line with its evidence, sources and last check, sorts by its headings, and shows 50 to a page.

## Handing records to the Vault
Any part of the site can open the Vault on its own selection:

`index.html?records=<id,id,...>&label=<plain words>&from=atlas.html...`

- `records`: record ids. When the address would pass about 3,000 characters, write `records=stored` and first save `{"ids": [...], "label": "...", "from": "atlas.html..."}` in localStorage as `oa-vault-set`.
- `label`: what the selection is, in the visitor's language. It is shown as text, never as HTML.
- `from`: the address that makes the selection again. Only addresses that begin with `atlas.html` are linked. Always send it: a stored selection is used only when its `from` is the same, and a browser that does not hold the selection offers that link instead.

Everything on the page then works inside those records: search, filters, counts, suggestions, sorting and the table. Unknown ids are ignored. Serial murder cases are not records and cannot be handed over.

Test: `scripts/test_vault_front.mjs`.
