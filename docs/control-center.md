# The Control Center

The menu on every page. It replaced "More" and is also Theia's command line.

## Where things are
- `scripts/build_control_center.py` is the only list of destinations: `MAIN` (in the header), `GROUPS` (the four columns), `OWN` (a visitor's own things in the Sanctuary), `LESS` (the foot, for pages without an emblem of their own and for how we work), `QUIET` (views inside a page, such as the wall of names in Human Cost: not listed, but Theia's line finds them and an old pin keeps working), `INSIDE` (pages reached from Our Mission: they can be found and pinned, but the menu does not list them). It writes the header and phone row into every page and `data/control-center.json` for the script. To add a page, add one line there and run `python3 scripts/build_pages.py`.
- `assets/js/shared-navigation.js` opens and closes the menu and has the keys. It is on every page and small.
- `assets/js/control-center.js` is everything personal. It is fetched when someone points at, focuses or opens the menu.
- `assets/css/control-center.css` is the look, the header included. Icons: `docs/icons.md`.
- Test: `scripts/test_control_center.mjs`, and `scripts/test_menu.mjs` for every page and width.

Without JavaScript the menu still opens and reaches every place.

## What leads
- `TOP` names the three places that stand largest: Evidence Vault, Atlas, Human Cost. `SAYS` holds the few words under each name; computers show them (1000 px and wider) and phones do not. `ASKS` holds the questions under Theia's line; each opens the Vault on her answer.
- On a phone `fold()` in shared-navigation.js folds the four groups and the foot, so the menu fits one screen. One is open at a time, and the group of the current page starts open. Without JavaScript they all stand open.
- The button reads Close while the menu is open. Its emblem turns and its four panels step apart, so the gaps between them form a cross; closing plays it backwards. Without motion it changes at once. On a phone a swipe down from the top closes it too.
- Pressing and holding a place for half a second pins it, or unpins a pinned one, with Undo. Customize does the same for the keyboard and screen readers.

## Keys
Ctrl+K or Command+K opens it at Theia's line from any page. "/" goes to the page's own Theia bar when it has one. Escape clears what is typed, then goes back a view, then closes.

## Theia
There is one search. Commands and places are ranked with `Theia.rankList`, and records, people, the museum and public Sanctuary research come from the same functions the search bars use. "Open my altar" drops the verb and ranks the rest. A command that matches leaves records out.

## What is offered
- **On this page**: `TOOLS` in control-center.js. A tool presses the page's own button and is listed only while that button is there, visible and enabled. Four at most.
- **For you**: `shortcuts()`. Four at most, two on a phone. Each is offered only when what it promises exists in this browser. "On this day" follows the visitor's own date. "A record you saved has changed" compares the record's last change with the date it was first seen in this menu.

## What is kept, and what is never read
- `oa-control-center`: layout, pins, size, words, suggestions, and the dates of saved records. Everything read back passes through `clean()`.
- `oa-last-read`: one record and the heading reached. Written by record.js, cleared at the end of the record and when suggestions are turned off.
- Of `oa-sanctuary` the menu asks only whether it exists. It is never opened, so journals, readings, practices and altars cannot be searched, shown or sent.
- Nothing is sent anywhere.

The four main groups and the seven main pages cannot be removed by any setting.
