# My Familiars

A cat, an owl and a raven that keep a visitor company in the Sanctuary. Someone may have up to twelve, each with its own name, look, ways and resting place. One of them is there at a time. The section opens with the Familiar button, or by touching the animal.

## Rules

- **It asks for nothing.** No feeding, no levels, no reminders, no reward for coming back. It is never hungry, sad or ill, and it never leaves. It does not know how long someone was away.
- **It is free and stays free.** A color or an animal may be added later, also as a gift to Guardians. What someone has is never taken back.
- **It is never in the way.** It rests behind a corner of the altar or beside a station, on a seat of its own. It walks only on free floor, and nothing on the altar can stand on it or push it.
- **It is quiet during a practice.** It goes home and stays there until the practice ends.
- **It makes a sound only** when someone has turned that on and touches it.
- **It has no powers.** No text says that it foretells, protects or answers.
- The panel tells what the word meant in the witch trials, where people were hanged because of such stories. That text stays.

## Files

| File | What it does |
|---|---|
| `scripts/make_familiars.py` | Models the bodies from soft solids and lays the feathers. Writes `assets/sanctuary/familiars/*.bin`. The cat has three: sitting (`cat`), curled up (`rest`) and on four legs (`walk`) |
| `assets/js/sanctuary/familiar.js` | Draws them: fur, feathers, eyes, seats. `dressed()` turns a saved look into colors and shape, `step()` is the walk, `stand()` puts each paw on the floor, `POSTURE` holds standing, lying, sitting and stretching, `wings()` the open wings |
| `assets/js/sanctuary/roam.js` | What it does: finds its way, walks, jumps, sits, grooms, sleeps, flies, comes when called, goes home |
| `assets/js/sanctuary/floor.js` | The free floor of each place in squares of 20 cm. Made by `scripts/measure_sanctuary_floor.mjs`: run it again after the model of a place changes |
| `assets/js/sanctuary/company.js` | The section: the collection, the editor with its turning picture, the words in both languages, the sounds |
| `scripts/make_familiar_pictures.mjs` | The pictures on the buttons, taken from the models |
| `state.js`: `familiars`, `pet` | What is kept, and the key of the one who is there. The single `familiar` of earlier versions becomes the first in the collection with its look, name and side. The file version is 21 |

Everything is fetched only for someone who has a familiar. Test parts `familiar` and `roam`.

## How it moves

- `cats()` and `birds()` in `roam.js` are written as a row of deeds, one after another. A deed can be cut short by a call or by a practice, and the animal first gets up or lands.
- A cat walks with four legs, one paw after another. A foot that carries weight stays where it is on the floor. Birds fly between their perches in an arc and walk or hop on the floor.
- **Calm** stays home most of the time, **Natural** strolls, **Playful** is out often and sometimes follows the visitor from station to station.
- **Call** brings it to the middle of the circle, and the visitor looks down at it. At the altar it goes to its place beside it.
- The change from one body to another is a fine sprinkle of dots, so that no picture is drawn twice.
- With movement turned off it sits still at home, and only its place and look can change.

## Not done

- Not tried on a real phone, on Safari or Firefox, or with a screen reader. The speed was not measured on a real graphics card.
- A resting place beside a station is seen from the middle of the circle, not while someone works at that station.
- It looks at the visitor and at the thing on the altar that someone holds or has chosen, not yet at a card that falls or a step of a practice.
- Without 3D the collection is kept and can be changed, but no animal walks about.
