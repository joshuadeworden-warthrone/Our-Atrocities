# The Our Atrocities Grimoire: how a lesson is made

The Learning Grimoire teaches humanity's spiritual history in six volumes. It opens at the Workbench of the Sanctuary, at `sanctuary.html#inside=learn`, and each lesson has its own address (`sanctuary.html#lesson=what-is-magic`). It is free, and it is not My Grimoire, which holds what the visitor makes.

- **The volumes and the pathways** are in `data/grimoire.json`. A volume that has a file `data/grimoire/<volume>.json` is open. A volume with `topics` is only named, and the page says that it is not written yet. A pathway may only name lessons that exist.
- **The page** is `assets/js/sanctuary/lessons.js` with `assets/css/sanctuary-lessons.css`, fetched when someone opens it. `scripts/build_sanctuary.py` (`check_lesson`, `learning`) checks every lesson, writes `assets/sanctuary/grimoire.json` and gives the lessons to Theia.

## A lesson

Every text is a pair, `[English, Spanish]`. Each lesson stands on **one real piece of evidence** and has these parts:

| Part | What it is |
| --- | --- |
| `open` | The introduction: a scene or a problem that belongs to the evidence |
| `plain` | The idea for a complete beginner |
| `history` | Where it comes from, with sources |
| `evidence` | The thing itself: `name`, `text`, a `quote` (words, who says it) or `facts`, and a `picture` where there is a free one |
| `compare` | Two to four other views or traditions |
| `do` | The exercise, see below |
| `own` | Something to try for oneself. It is a question, never a task |
| `tool` | Optional. `[where, [en, es]]`: a button beside `own` that opens the tool the lesson is about. `where` is `practice`, `altar`, `easel` or a section of My Grimoire, such as `in:symbol` |
| `checks` | Optional questions, a reply for every answer, exactly one best answer |
| `words` | Words for the glossary |
| `doubt` | What we do not know, or could have wrong. Every lesson has it |
| `sources` | Opened and read, with what each was used for |
| `links`, `about` | Pages of this site, and entries of the Sanctuary's library |

Exercises (`do.kind`): `choose` (one best answer), `sort` (into bins; leave out `bin` where there is no right answer), `weigh` (evidence piece by piece, how sure are you), `match` (which telling has it), `views` (one thing from several places), `order` (by date), `mark` (tap the parts of a text that give it away; `0` starts a new paragraph). Each has `ask` and `end`.

## Pictures

`evidence.picture` has `src`, `w`, `h`, `alt`, `credit`, `license` and `link` (its page at Wikimedia Commons), and if needed a `note` and a numbered `key`. Pictures live in `assets/sanctuary/lessons/`, or are shared with the Virtual Museum. Say in the note when we cropped one. Our own drawings have no link, and the note says that they are ours. Do not take a picture whose license page is not clear about who made it.

## Rules

- A statement about the past has a source that was opened, marked `[1]`. Both languages cite the same sources.
- Quote word for word and briefly. The Spanish of a quotation is ours, and the page shows the English below it.
- Never score, count days or lock a lesson. The visitor alone marks a lesson as read.
- Do not teach a closed practice, and do not show an object that its people do not want shown.
- Say what science finds and what people have believed apart from each other.

## Not done

- Look for a museum, a university or the scholar's own paper first. Use Wikipedia only for what none of these gives, and say so in the lesson's doubts.
- In Volume V, every lesson keeps what science finds apart from what people have seen in it; keep that when editing. The lotus leaf, the lapis, the birth charts, the river and the shoes have no picture yet. The words in the two diagrams (phases.svg, seasons.svg) are English only, and the Spanish note under them gives the translation. Volume V rests partly on Wikipedia (the words of the records of the guest star, the lotus effect, the figures on hidden shoes).
- In Volume IV, the statue of Moses, the Visconti-Sforza cards, the rune sticks, the lead strips and the oracle bones have no picture yet (Wikimedia Commons refused our requests that day). The swastika is left without a picture on purpose.
- Volume IV rests partly on Wikipedia articles (the horns of Moses, some of the runes, Melencolia I). The circles at Abydos have no study by an archaeologist that we could find; the lesson says so. Murray's report of 1904 says nothing about them because the pillared hall was only dug out in 1913 to 1914, so do not use her silence as a clue again. The table of Saturn was read in Barrett's copy of 1801, not in Agrippa.
- In Volume III, the votive ear, the stepped pools, the clay tablet and Seneca have no picture yet. The comparisons with other traditions carry no citations and need readers from those traditions.
- The seal, the tablet and the early texts on meditation in Volume III rest partly on Wikipedia articles.
- Volume I has one picture. The Kandahar edict has none: the only photograph we found does not say clearly who took it.
- `world-map.svg` is drawn from descriptions of the tablet, and not traced from it.
- Some of the facts in Volume II rest on Wikipedia articles (the Shabaka Stone, the world map, the Isaiah Scroll, the Kandahar edict). The books that those articles cite should be read.
- Several sources were read as page summaries and not in full. No scholar, no member of the traditions named and no native Spanish reader has reviewed the lessons.

Test: `node scripts/test_sanctuary.mjs learn`.
