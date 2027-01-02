# The Control Center

The menu on every page. It replaced "More" and is also Theia's command line.

## Where things are
- `scripts/build_control_center.py` is the only list of destinations: `MAIN` (the two in the header), `ROW` (the phone's sliding row), `GROUPS` (the four columns), `TRUST` (Methodology and Transparency), `OWN` (a visitor's own things in the Sanctuary), `LESS` (the foot, for pages without an emblem of their own), `QUIET` (views inside a page, such as the wall of names in Human Cost, and the country histories, the themes and the timelines, which the owner took off the menu on January 1, 2027: not listed, but Theia's line finds them), `INSIDE` (pages reached from Our Mission: they can be found and pinned, but the menu does not list them). It writes the header and phone row into every page and `data/control-center.json` for the script. To add a page, add one line there and run `python3 scripts/build_pages.py`.
- `assets/js/shared-navigation.js` opens and closes the menu and has the keys. It is on every page and small.
- `assets/js/control-center.js` is everything personal. It is fetched when someone points at, focuses or opens the menu.
- `assets/css/control-center.css` is the look, the header included. Icons: `docs/icons.md`.
- Test: `scripts/test_control_center.mjs`, and `scripts/test_menu.mjs` for every page and width.

Without JavaScript the menu still opens and reaches every place.

## What leads
- `MAIN` is Evidence Vault and Atlas, by the owner's wish the only links beside the button on a computer. The Atlas stands in Education as well, and Human Cost only in Remembrance. Where the header has no room they stand largest in the menu. `TRUST` stands under the groups, outside the part that scrolls, so that it is always in sight. `SAYS` holds the few words under each name; computers show them (1000 px and wider) and phones do not. `ASKS` holds the questions under Theia's line; each opens the Vault on her answer.
- On a phone every place stands open in one sheet that scrolls, so each is one tap away. Until January 2, 2027 the groups were folded; that took two taps and hid what the site has. A group with an odd number shows its first place across the whole line, with its few words, so no row ends in a hole. The day's suggestions wait under the places.
- The button reads Close while the menu is open. Its emblem turns and its four panels step apart, so the gaps between them form a cross; closing plays it backwards. Without motion it changes at once. On a phone a swipe down from the top closes it too.
- Places cannot be pinned. The owner took that out on January 2, 2027: it cluttered the menu, and everyone should learn where the places are. Choices saved before then open the normal menu, and `clean()` drops the pins.

- The order inside each group is the owner's. Timelines are kept in the Historical Web (`front.timelines` in `data/topic-webs.json`), not at the foot of the menu. The Eternal Flame is reached from Stolen Lives (`#eternal-flame` in `scripts/build_killers.py`) and from records and life stories, not from the menu or from inside the Sanctuary. Whoever entered from Stolen Lives goes back there on leaving.

## Language
The menu is the one place to change the language, by the owner's wish: pages, the film settings and the Atlas settings carry no selector of their own. The Sanctuary still shows one. Tests change it with `scripts/menu_language.mjs`.

## Links and buttons
A link that stands alone is an outlined button, by the owner's wish; a link inside a sentence and a source citation keep their underline. The rules stand once, at the end of `assets/css/brand.css`. For a new row of links write `class="link-row"`. Long lists of names and the foot of the page have no line until pointed at. `node scripts/test_link_buttons.mjs` checks both this and the language.

## Keys
Ctrl+K or Command+K opens it at Theia's line from any page. "/" goes to the page's own Theia bar when it has one. Escape clears what is typed, then goes back a view, then closes.

## Theia
There is one search. Commands and places are ranked with `Theia.rankList`, and records, people, the museum and public Sanctuary research come from the same functions the search bars use. "Open my altar" drops the verb and ranks the rest. A command that matches leaves records out.

## What is offered
- **On this page**: `TOOLS` in control-center.js. A tool presses the page's own button and is listed only while that button is there, visible and enabled. Four at most.
- **For you**: `shortcuts()`. Four at most, two on a phone. Each is offered only when what it promises exists in this browser. "On this day" follows the visitor's own date. "A record you saved has changed" compares the record's last change with the date it was first seen in this menu.

## What is kept, and what is never read
- `oa-control-center`: layout (what to suggest first), size, words, suggestions, and the dates of saved records. Everything read back passes through `clean()`.
- `oa-last-read`: one record and the heading reached. Written by record.js, cleared at the end of the record and when suggestions are turned off.
- Of `oa-sanctuary` the menu asks only whether it exists. It is never opened, so journals, readings, practices and altars cannot be searched, shown or sent.
- Nothing is sent anywhere.

The four groups, the two main pages, Methodology and Transparency cannot be removed by any setting.
