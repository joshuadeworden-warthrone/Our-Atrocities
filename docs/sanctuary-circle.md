# The Sanctuary Circle: plan

The brief of December 30, 2026 has 21 parts. It asks for one round room with the visitor in the middle and four workstations facing them: the altar (0°), the Grimoire (90°), the Ritual Studio (180°) and Divination (270°). Most of what the stations are for already exists. What was missing is the room that holds them together, and a few deep additions. Nothing that works is built a second time.

## What exists, and what each part still needs

| Part of the brief | Already here | Still missing |
| --- | --- | --- |
| 1 Circle | One 3D scene that is never reloaded; altar; a desk beside it | A view all the way round, two more stations, and the side behind the visitor in five of the nine places |
| 2, 4 Connections, shared context | One saved state (`state.js`), one practice engine (`practice.js`), drafts kept as they are typed, a practice that can be picked up again | Which station someone was at; what is unfinished, told in one place |
| 3 Compass | Nothing | All of it |
| 5 Next steps at each station | A practice that starts at the desk is done at the altar, and the desk is there again afterwards | The same for the other stations, always as an offer |
| 6 Living Grimoire | Contents, reading, writing, lessons, books, encyclopedia, drawings, the visitor's own bound book on the desk | Done in step 4, see the end of this file |
| 7 Bookbinder | Covers, paper, borders, live preview, undo | Done in step 4; chapters' own look is still open |
| 8 Journal in the Grimoire | Journal, search, tags, dates, export, delete | Done in step 4 |
| 9 Ritual Studio | Builder with three levels over the same draft, blocks, checks, saved altars | A station of its own; substitutions; a list of what a ceremony needs |
| 10 Apothecary | 46 objects with histories and sources, the object encyclopedia | Shelves by material, profiles for herbs, woods, oils, salts and incense, collections. Never a stock to run out of |
| 11 Tray | A tray as an object on the altar, free places, carrying things together | The tray between stations, kits, required and optional things |
| 12 Altar | Moving, turning, sizes, collisions, grid, undo, materials, saved altars, a list for everything | Snapping to each other, finer light |
| 13 Ceremony Director | Steps, choices, pause, back, skip, silence, closing, journal | Done in step 3, see the end of this file |
| 14 Divination | Tarot, oracle cards, runes, I Ching, geomancy; readings kept | A station of its own; a surface for each method; pendulum and scrying only when they truly work |
| 15 to 17 Familiars | Cat, owl, raven, one at a time, drawn with care | Several kept profiles, more cats, walking, resting and following |
| 18 Floor circle | Nothing | All of it, each pattern with its history, none that mixes sacred signs |
| 19, 20 Front page, orientation | Front page, library outside 3D, first altar step by step | What the circle is, a short tour, reading rooms easier to find |
| 21 Continuity | Versions, moving old data, file out and in, erasing | "Go on with" for every kind of work |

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
- **A thing is on the tray or on the altar, never on both.** Each thing of a tray has a key (`kit`). While an altar thing carries the same key, the tray shows its place as empty. So whatever takes it off the altar (the visitor, clearing it, opening a saved altar), it is on its tray again.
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
