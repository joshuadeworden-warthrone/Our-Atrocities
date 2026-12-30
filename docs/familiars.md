# The familiars

A cat, an owl and a raven that keep a visitor company in the Sanctuary. Someone chooses one in the Place panel, or by touching the animal once it is there.

## Rules

- **It asks for nothing.** No feeding, no levels, no reminders, no reward for coming back. It is never hungry, sad or ill, and it never leaves. It does not know how long someone was away.
- **It is free and stays free.** A color or an animal may be added later, also as a gift to Guardians. What someone has is never taken back.
- **It is never in the way.** It stands behind a corner of the altar, left or right, on a seat of its own, and nothing on the altar can stand on it or push it.
- **It is quiet.** It makes a sound only when someone has turned that on and touches it.
- **It has no powers.** No text says that it foretells, protects or answers.
- The panel tells what the word meant in the witch trials, where people were hanged because of such stories. That text stays.

## Files

| File | What it does |
|---|---|
| `scripts/make_familiars.py` | Models the four bodies from soft solids and lays the feathers. Writes `assets/sanctuary/familiars/*.bin` (100 to 170 KB each as sent) |
| `assets/js/sanctuary/familiar.js` | Draws them: fur of 7,000, 20,000 or 50,000 single hairs (by picture setting) over a thin undercoat, more than a thousand single feathers with a fringed edge (two or three times as many on the better picture settings), eyes, seat, movement |
| `assets/js/sanctuary/company.js` | The panel, its words in both languages, the sounds |
| `scripts/make_familiar_pictures.mjs` | The pictures in the panel, taken from the models |
| `state.js`, `familiar` | What is kept: `kind`, `coat`, `name`, `side`, `rest`, `voice`. Older copies of the page leave it alone |

Everything is fetched only for someone who has chosen a familiar. Each hair takes one color where it is rooted, bends the way the fur lies, and shares a lock with its neighbors. None may lie over an open eye. A raven has its eyes at the sides, so it turns its head to look with one of them. On the "Simple" picture setting there are fewer, thicker hairs and no undercoat. With movement turned off the animal sits still.

## Not done

- Not tried on a real phone, on Safari or Firefox. The speed was not measured on a real graphics card.
- They do not walk or fly, and they always have the same seat.
- Without 3D the choice is kept, but the animal is not drawn.
