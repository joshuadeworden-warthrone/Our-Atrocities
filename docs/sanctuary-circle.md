# The Sanctuary Circle: plan

The brief of December 30, 2026 has 21 parts. It asks for one round room with the visitor in the middle and four workstations facing them: the altar (0°), the Grimoire (90°), the Ritual Studio (180°) and Divination (270°). Most of what the stations are for already exists. What was missing is the room that holds them together, and a few deep additions. Nothing that works is built a second time.

## What was there on December 30, and what became of each part

| Part of the brief | Already here | Now |
| --- | --- | --- |
| 1 Circle | One 3D scene that is never reloaded; altar; a desk beside it | Done in step 1 |
| 2, 4 Connections, shared context | One saved state (`state.js`), one practice engine (`practice.js`), drafts kept as they are typed, a practice that can be picked up again | Done in steps 1 to 8 |
| 3 Compass | Nothing | Done in step 1 |
| 5 Next steps at each station | A practice that starts at the desk is done at the altar, and the desk is there again afterwards | Done in steps 2, 3 and 5 |
| 6 Living Grimoire | Contents, reading, writing, lessons, books, encyclopedia, drawings, the visitor's own bound book on the desk | Done in step 4, see the end of this file |
| 7 Bookbinder | Covers, paper, borders, live preview, undo | Done in step 4; chapters' own look is still open |
| 8 Journal in the Grimoire | Journal, search, tags, dates, export, delete | Done in step 4 |
| 9 Ritual Studio | Builder with three levels over the same draft, blocks, checks, saved altars | Done in steps 1 and 2 |
| 10 Apothecary | 46 objects with histories and sources, the object encyclopedia | Done in step 2; more materials need sources first |
| 11 Tray | A tray as an object on the altar, free places, carrying things together | Done in step 2 |
| 12 Altar | Moving, turning, sizes, collisions, grid, undo, materials, saved altars, a list for everything | Done in step 7 |
| 13 Ceremony Director | Steps, choices, pause, back, skip, silence, closing, journal | Done in step 3, see the end of this file |
| 14 Divination | Tarot, oracle cards, runes, I Ching, geomancy; readings kept | Done in step 5 |
| 15 to 17 Familiars | Cat, owl, raven, one at a time, drawn with care | Done in step 6: several kept profiles, a cat of one's own, walking, flying, resting, following |
| 18 Floor circle | Eight patterns, stone, lines, light, histories (step 7) | Done in step 7 |
| 19, 20 Front page, orientation | Front page, library outside 3D, first altar step by step | Done in step 8 |
| 21 Continuity | Versions, moving old data, file out and in, erasing | Done in step 8 |

## Order of work

Each step is one pull request that works by itself.

1. **The circle and the compass.** Four stations in one scene, smooth turns, a view from the middle, the side behind the visitor, the compass with what is unfinished.
2. **The Tray and the Apothecary** (built, see the end), because ceremonies are prepared with them.
3. **The Ceremony Director**: what a ceremony needs, free mode, repeat, clearing up, and the way from studio to altar to journal.
4. **The Living Grimoire**: the book opens in the room, with the journal in it, and the Bookbinder's additions.
5. **Divination**: a surface for each method, better cards, and the way into the Grimoire.
6. **My Familiars**: profiles first, then the cats, then walking.
7. **The floor circle and the altar's finer handling.**
8. **Front page, orientation and "Go on with"**, last, when there is something finished to show. Then the check of the whole.

## Rules for every step

- One saved state and one practice engine. A new need becomes a new key in `state.js`, never a second store.
- The room is never built again when a station changes. Stations stand in the same spots in every place: the middle is 2.35 m in front of the altar, the others 1.95 m from it.
- Suggestions can be ignored. Nothing writes in the journal, changes an altar or starts a practice by itself.
- Everything works without 3D, by keyboard, with movement turned off, and in Spanish.
- New parts are fetched when they are needed. The front page stays under 380 KB, the room on a phone under 380 KB.
- History needs sources. What is ours is called ours.

## What could go wrong

- **Speed.** Two more tables cost drawing time. They are drawn only when they are in view, and measured before and after.
- **Turning can make people unwell.** Turns are slow at both ends, never tilt, and become a cut when movement is turned off.
- **Newgrange is a real place.** Its passage is about a meter wide, so no circle ever stood there. What we add behind the visitor is ours, and its description says so.
- **Old addresses and saved data.** `#inside=desk` and every saved key keep working.

## Measured in step 1 (Dec 30 2026)

- The other three stations are about 32 KB, fetched after the altar shows. The page and the room stay inside their limits (369 and 356 KB of 380 on a phone, 702 of 750 on a large screen).
- What stands behind the visitor is not drawn (`unseen()` in `scene.js`), and the candles of the other stations light nothing while someone is at the altar. On a machine without a graphics card a picture takes about as long as before; Under the Stars on a phone takes about 17% longer.
- Not tried: a real phone, Safari, Firefox, a screen reader.

## Step 2: the Tray and the Apothecary (Dec 30 2026)

- **Files:** `apothecary.js` (both panels, fetched when first opened), `sanctuary-apothecary.css`, `data/sanctuary-apothecary.json` (shelves and 18 profiles in both languages), `STUFF` in `state.js` (which model a material is), test part `tray`.
- **A thing is on the tray or on the altar, never on both.** Each thing of a tray has a key (`kit`). While an altar thing carries the same key, it is not on the tray at all: not in the list, not in the count, and it takes no room there. So whatever takes it off the altar (the visitor, clearing it, opening a saved altar), it is on its tray again.
- **Room:** the tray is 51 cm wide and each thing takes the space it takes on the altar. A tray goes to the altar as it is laid out if there is room for that somewhere; if not, each thing gets the nearest free place. Nothing that stands there is moved. What does not fit stays on the tray and is named.
- **What a practice needs** is read from its steps (`needs()`), never kept as a second list. Something else can take the place of a thing (`as`), and `practice.js` then uses that.
- **To add a material:** open its sources and read them, write the profile, add the line in `STUFF`, draw its picture (`node scripts/draw_sanctuary_things.mjs stuff-<id>`), rebuild. The build stops if a material has no source, picture or Spanish.
- **Still open:** the vase, the branch and the green herbs are general models and their profiles say so. More materials (cinnamon, juniper, sweetgrass, turquoise, jade) need sources first. No reader from any of the traditions has seen the profiles.

## The bar and Settings (Dec 30 2026)

The compass goes to the stations, so the bar at the bottom holds what goes along everywhere. All of it is in `ui.js`.

- **The first button** is the work of the station where someone stands: Altar, Grimoire, Studio or Cards (`hereNow`, from `HOME`). In the middle of the circle it is the altar.
- **Then** Practice, Tray (with how many things lie on it), Journal, Calendar, Familiar and Settings. My Familiars (step 6) gets the Familiar button.
- **Settings** has five parts, each a panel of its own: `place`, `light`, `sound`, `view` and `keep` ("Your things"). It opens at the part that was open last. `sets()` says which parts are there: no light without 3D, and in the Eternal Flame neither place nor things.
- A new setting goes into one of these parts. A new part goes into `SETS` and `PANELS`; five names just fit a screen 320 px wide.
- What is saved has not changed.

## Step 3: the Ceremony Director (Dec 30 2026)

There is still one engine. `practice.js` runs a practice; `director.js` (fetched when a practice begins) shows the whole of it and has no steps or state of its own. Test part `director`.

- **Two ways through.** One step at a time, or every step at once, in any order. The visitor chooses before beginning ("Show every step at once") and can change over at any moment. Nothing has to be done: a step can be ticked, unticked, opened or left.
- **What was done** is two lists in the session: `did` (the step's deed was done, by its button or by hand on the altar, see `touched()`) and `seen` (read, or ticked by the visitor). There is no score, and the journal is not told what was left out.
- **What is missing** on the altar is worked out from the steps that are left (`lacks()`), never kept as a second list.
- **The ring** on the altar shows the thing a step is about, until the step is done.
- **Repeat this step** first puts out, empties or closes what that step lit, filled or opened (`undo()`), so nothing is set out twice.
- **A quiet step** can be had without a clock, also after it has begun (`calm`).
- **Put it aside:** up to six practices wait in `aside`, each with its own altar if it had one. The visitor's own altar comes back at once. "Go on with" in the compass and the list under Practice bring a practice back. Nothing there is ever overwritten; the file version is 18.
- **The closing** names what was left out, each as a way back, and offers to put out the lights and to put a tray's things back on the tray. Every one of these can be passed over.
- **Still open:** a step's deed that takes something away (`take`) cannot be repeated or undone. Only the practices' own steps are known, so nothing says how a tradition would order them differently.

## Step 4: the Living Grimoire (Dec 30 2026)

My Grimoire and the journal are two parts of one bound book. No engine was replaced: `grimoire.js` and `journal.js` still write their own parts, and `volume.js` (fetched when either opens) puts them between the same covers. Test part `volume`.

- **In the room** the desk is seen from above behind the open book (`read()` in `scene.js`), then the picture rests until the book closes. The visitor's place in the circle does not change. Everything on the pages is ordinary text that can be selected, searched and read aloud. Without 3D it is the same book.
- **The binding is the visitor's own** wherever the book opens: cover, corners, paper, border, ink, ribbon.
- **On a phone** there is one page at a time. The contents are a page of their own.
- **The tools:** "Only the page" hides the contents, the moon turns the pages dark for reading at night (`desk.night`), and two buttons change the size of the letters (`desk.size`).
- **New kinds of journal page:** gratitude, something noticed, own writing. A visitor's own kinds are the folders that existed already.
- **Connections** are always made by hand. A journal page keeps them in `links`, with the same names My Grimoire uses (`ritual:`, `about:` and so on). My Grimoire shows them the other way round under "In your journal"; nothing is kept twice. What was deleted leaves a line that can be removed.
- **The Bookbinder** also has "Bindings you keep" (up to 12, in `covers`), lined or dotted paper where you write, and three kinds of letters. The file version is 19.
- **Private:** everything stays in this browser, and the journal says so on its contents page. It is not locked, so anyone using the same browser can read it.
- **Still open:** a chapter cannot have its own look. Not tried on a real phone, in Safari or Firefox, or with a screen reader.

## Step 5: the Divination table (Dec 30 2026)

The ways of asking kept their engines (`tarot.js`, `oracles.js`, `signs.js`, `deck.js`). Test part `signs`.

- **Each way has the table to itself** while someone is with it: `laying()` in `circle.js` holds one surface for each (red or blue cloth and cards, white linen and stones, lacquer board with yarrow stalks and coins, sand tray, round board and pendulum, dark cloth with mirror and bowl, brass sphere, scroll and quill). They are made the first time they are needed. With nothing open the table has something of everything on it, as before. To add one, write it in `SURFACE` and say in `AT` which of the table's own things stay.
- **While something is cast** the table is seen from above (`read('signs')` in `scene.js`), and the cards, stones or lines lie on its surface. Then the picture rests. Without 3D the board has a plain surface of its own (`--lay` in `sanctuary.css`). Tarot keeps the cloth the visitor chose in the Tarot Studio.
- **Stones roll from their bag and cards come off the pack.** What came was settled by `deck.js` before anything moves. With movement off they are simply there.
- **The white cloth** follows Tacitus (Germania 10), who has the slips of wood thrown on a white garment. The stones, the bag and the other surfaces are our own arrangement, and no text calls them old.
- **Dark mirrors and still water** (`scrying`, drawn by `asking.js`, fetched when opened) has no chance in it and shows no pictures: only the light of two candles wavers. Its page says why people see things in the dark. What came to mind can be kept or taken to the journal like any other reading. The file version is 20.
- **The pendulum in your own hand** (`hang()` in `asking.js`) follows the equations of a weight on a 25 cm thread. The hand moves far less than the pointer, so a wide swing comes from a small rhythm. It gives no answers and says so. It can be pushed with buttons or the arrow keys.
- **Still open:** the weight swings on the board in the panel, not on the one in the room. No reader from any of these traditions has seen the pages. Not tried on a real phone, in Safari or Firefox, or with a screen reader.

## Step 6: My Familiars (Dec 31 2026)

The single familiar became a collection with animals that walk and fly. How it is built, the rules and what is still open: [familiars.md](familiars.md). Test parts `familiar` and `roam`.

- **Up to twelve,** each kept with its own name, look, way (Calm, Natural, Playful) and resting place. One is there at a time, or nobody. The familiar someone already had becomes the first, unchanged.
- **A cat of one's own:** nine colors, a second color, tabby stripes, spots, patches or dark points, white in four amounts, three lengths of fur, two eyes of different color, nose, ears, muzzle, cheeks, body, tail and size. Eleven coats are ready to begin with. Every measure stays within what a cat can look like.
- **They walk on measured floor.** `floor.js` holds the free floor of all nine places. After the model of a place changes, `scripts/measure_sanctuary_floor.mjs` must run again.
- **A practice comes first.** The animal goes home when one begins.
- **The page limit:** the calendar's `almanac.js` is now fetched when it is needed, which made the room for this.

## Step 7: the round floor and the altar (Dec 31 2026)

**The round floor** lies in the middle of the circle, 2.6 m wide, in every place except the hall of the Eternal Flame. It is chosen in Settings, Floor. Test part `floor`.

- **`inlay.js` draws it** (fetched when the 3D room opens). A pattern is painted once as a mask: red is metal, green the second stone, blue the joints. The material turns the mask into stone and metal lit by the place. To add a pattern: a function in `DRAW`, its name in `FLOOR` (`state.js`), and its names and history in `rounded.js`.
- **Eight patterns:** compass rose, plain stone, six petals, leaves and flower, northern stars (from the Observatory's catalog), phases of the moon, a seven-round labyrinth, and one made by chance that stands for nothing old. Three have a history with sources. No pattern mixes the signs of two traditions, and there is no sacred sign among them.
- **It may show where you are.** The rim shines softly toward the station, and during a practice it fills with the steps. Both can be turned off, and the lines give no light unless someone asks for it.
- **From the middle one can look down at it** (`BETWEEN` in `compass.js`), and it is seen from above while someone chooses.
- **Familiars** stand on it: `rise` in `roam.js`. The woodland's ground is level around it.
- **Without 3D** there is no floor, so the setting is not shown.

**At the altar:**

- **Things line up while they are dragged** (`align.js`, fetched at the first move): into a row or a file with another thing, in the middle of the altar, or as far from two neighbors as they are from each other. A thin line of light shows why it stopped. Shift, or "Line up" under More tools, turns this off (`loose`).
- **The same without dragging:** "To the middle" and "Into line with the nearest" are buttons, and a screen reader is told what a thing now stands in line with.
- **Small steps:** one centimeter and five degrees, on the buttons or with Shift and the arrow, comma and period keys.
- **How high a flame burns** (`burn`): low, usual or high. It changes the light the flame gives, too.
- The file version is 22, but only once someone uses one of these.
- **Still open:** not tried on a real phone, in Safari or Firefox, on a real graphics card, or with a screen reader.

## Step 8: the front page, being shown around, and "Go on with" (Dec 31 2026)

- **The front page** (`front()` in `build_sanctuary.py`) says what the circle is and how to use it, shows the four stations around a picture of the floor, and offers three ways to begin: learn, practice, make it yours. The pictures are photographs of our own room (`assets/sanctuary/station-*.webp`, `circle.webp`). Take them again after a change to a station.
- **Two reading rooms** (`build_sanctuary_rooms.py`): `sanctuary-texts.html` and `sanctuary-manuscripts.html`. They need neither the 3D room nor scripts, and keep nothing about the reader. Nothing is written there a second time; the words come from the same data as the room.
- **Being shown around** (`tour.js`, fetched when needed): five short stops and a question where to begin. The compass moves the words along. It is offered on the front page, in the first question, and under Settings, View. Without 3D each stop shows a picture.
- **A first line of help** at the Grimoire, the Ritual Studio and Divination. It is gone after "Got it" or once someone comes back to the station (`hints` in the saved data, which older copies leave alone). Settings, View, brings it back.
- **"Go on with"** (`onward.js`): one list of practices set aside, drafts, readings, the tray, the journal, My Grimoire, lessons, old books, research, the familiar and saved altars. It is read from what is saved anyway. Outside, the page only says that something waits, never what, because others may use the same browser.
- **Addresses:** `#inside=tour`, `#inside=first`, `#inside=onward`, `#inside=place`, `#inside=familiar`. Whoever follows an address into the Sanctuary is not asked the first question.
- **Still open:** the same as in step 7, and no one from the traditions has reviewed the texts.

## The whole brief, read again (Dec 31 2026)

All eight steps are built. These points of the brief are not, or not fully:

- **Chapters of My Grimoire** can be ordered and named, but cannot have a look of their own (part 7).
- **Materials:** cinnamon, juniper, sweetgrass, turquoise and jade wait for sources (part 10).
- **The pendulum** swings on the board in the panel, not on the one in the room (part 14).
- **A step that takes a thing away** cannot be repeated or undone (part 13).
- **Manuscripts:** the reading room holds three printed books and one handwritten page, no whole manuscript yet (part 19). Work on more old books is on hold.
- **Never tried** on a real phone, in Safari or Firefox, on a real graphics card, or with a screen reader. No one from the traditions has read our texts.

## The Ritual Studio as one path (Jan 2 2027)

What was wrong: a thing that stood on the altar was still listed on its tray, greyed out, as a reminder of its place. That was built on purpose and read as a fault. The studio was a list of eight doors, and nothing said which came first.

- **One path** (`prepare.js`, part of the same late download as `apothecary.js`): choose, gather, set the altar, begin. There is one main button at a time, and under it a list of the ritual's things that says where each one is. Nothing new is saved for it. The ritual is the one the open tray is for (`of`), and the step is read from where the things are (`where()`).
- **Gather** is over when everything a step needs is there, or after "Gather everything". Something put back on the shelf after that is not asked for again. Whoever skips it loses nothing: a step still sets out what it needs.
- **"Place everything on the altar"** uses `plan()` and `send()`, so nothing that stands there is moved. Then the visitor stands at the altar, with "Begin the ritual" beside it. Undo brings everything back to the workbench.
- **The tray** is only what is being carried. It is hidden on the bar while it is empty, and in the studio, where it lies on the bench.
- **Kits** are the trays someone keeps. They are all still there, folded under the tray and under "More in the studio". The first ritual someone chooses takes over the loose "My tray", so what they had gathered comes along.
- **The workbench in the room** (`studio()` in `circle.js`): the tray in the middle, a gold ring where each missing thing will lie (a touch brings it), and a page with the ritual's name and a tick for each thing that is here. The quill opens the builder.
- **For someone new:** "Start a simple ritual" begins Three thanks with its own altar set out. The visitor's altar comes back at the end.
- **Still open:** not tried on a real phone, in Safari or Firefox, or with a screen reader.
