# The portfolio

`workspace.html#portfolio` shows everything a visitor did here on one page. Code: `assets/js/portfolio.js` with `assets/css/portfolio.css`, fetched when the page is opened.

| Part | Where it comes from |
| --- | --- |
| Lessons | `oa-learned` (`assets/js/learned.js`), with the names from `data/academy.json` and `data/observatory/lessons.json` |
| Projects and reports | `OAProjects`. A project with work in it links to its report, which holds its bibliography |
| Cases, boards and assignments | `OAClassroom.recent(true)`, which also gives the finished ones |
| Saved things and notes | The shelf, as counts |
| What you did, by day | The dates that each of these already keeps. Nothing is logged for it |
| Keep it | The same backup file as My research |

- **It keeps nothing of its own.** Something new that a visitor can save goes into the backup file first (docs/project-shape.md) and is then shown here.
- **Counts of real things only.** No score, rank, streak or percentage of what someone knows, and nothing is called a certificate.
- A day on which something was worked on shows the last time it changed, not every time.
- Museum films, the Sky Laboratory and the Sanctuary are not listed. The Sanctuary is private and stays out.

Test: `python3 -m http.server 8765`, then `node scripts/test_portfolio.mjs`.

## Practice missions

The portfolio also lists the [Preservation Missions](missions.md) a visitor practiced. They come from the same list as the lessons (`mission:<id>` in `oa-learned`) and are always called practice.
