# Our Mission: support, Guardians, giving and funding

Four pages inside Our Mission (`about.html`), each with one job:

| Page | Job |
|---|---|
| `support.html` | Contributions to Our Atrocities itself |
| `guardians.html` | The community: free, open to anyone, giving or not |
| `give-to-humanity.html` | How we would choose other organizations, and how to check one today |
| `funding.html` | The rules for money, what is true today, and what must happen before payments open |

`scripts/build_mission.py` writes all four (run by `build_pages.py`). Look: `assets/css/mission.css`. Script: `assets/js/mission.js`. Amounts, purposes and requirements: `data/support.json`.

## How the form works
It stands at the top of `support.html`, so giving never needs a scroll, and the rest of the page is there for anyone who wants the reasons first.
- It starts at $5. The suggested amounts are `suggested`. There is one set for one-time and monthly.
- The slider (`slider`) moves one dollar at a time from $1 to `singles`, then `step` dollars at a time up to `to`. The round buttons move one dollar anywhere. Any amount from $1 to $100,000 can be typed.
- Purpose, tribute and recognition are optional and folded away.
- A small bar keeps three amounts within reach further down the page. Each goes back to the form with that amount set.
- The fire on the form, on the slider and on the emblem is the owner's approved logo flame (`assets/img/guardians/fire.webp`). It is the same size for every amount, on purpose.

## Payments are off
There is no payment code on the site, and no link to a donation page elsewhere. The owner had the Ko-fi button (ko-fi.com/ouratrocities) taken off Our Mission on 2026-12-28 until payments open. The form adds up a contribution on the page, and its button is disabled. Nothing typed there is stored or sent, and `scripts/test_mission.mjs` checks this.

`"open": true` in `data/support.json` stops the build on purpose. Changing one word must not be enough to take money. To open:
1. Meet every entry in `requirements`, and set each one's `met` to true. The owner decides this, with an accountant or lawyer where it says so.
2. Choose a payment company. Use its own hosted checkout, so that card details never touch this site.
3. Connect the form to it in `mission.js`, and show the real fee and the legal name of the recipient in the summary before anyone pays.
4. Correct everything that says contributions are not open: the note above the form, the tax line, `funding.html`, and the test.

## Supporters without accounts
The site has no accounts and is not to have any. A payment company can still give supporters their history, receipts, and a way to change or cancel a monthly gift: Stripe, for example, has a hosted page that sends a sign-in link by email (https://docs.stripe.com/customer-management/activate-no-code-customer-portal). Yearly summaries and thanks by name would need work of our own, or a donation platform that does them.

## Rules for these pages
- No numbers we can't show the records for: no totals, supporters, partners or impact.
- No countdowns, guilt, preselected extras or hard cancellation. A person's suffering is never a reason to give.
- A supporter's amount is never shown anywhere, including on the Guardian card.
- Card fees have a fixed part, so they take a large share of a $1 gift. Compare companies at $1 and $5 before choosing one, and show the fee.
- Research stays free, and money never decides what the archive says.
- Photographs are real, credited, and only resized or trimmed.

## The Guardians insignia
`scripts/guardian/emblem.js` sculpts the whole emblem as one piece (shield, eye, fire bowl and book share one height map and one light), so nothing looks placed on top. Only the fire and the Earth are pictures, the approved logo's own, kept in `assets/img/guardians/parts/`.

- `scripts/guardian/design.json` holds the chosen design: only what differs from the defaults at the top of `emblem.js`, so `{}` is the standard shield.
- `node scripts/guardian/draw.mjs` draws it into `assets/img/guardians/` (the emblem in five sizes, and the bowl and fire for the donation form). It needs Playwright and is not part of the build. Raise `ASSET_V` afterwards.
- `scripts/guardian/studio.html` is the private design menu. It is not on the site. Its "Copy my design" line (`Guardian shield: shape=crest, metal=gold, ...`) gives the values for `design.json`.

Everyone has the same insignia. The card is drawn in the visitor's browser and the name is not kept.
