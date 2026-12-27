# Moving the site to its own domain

The site runs on any domain. Only two things name the address:

1. `data/site.json` → `base_url`. Share links, preview images, the sitemap and search tags use it.
2. A file named `CNAME` in the repository root holding the bare domain, for example `ouratrocities.org`.

## Before the move: what visitors have saved

A browser keeps saved things for one address only. Sanctuary journals, altars and candles, and the Research Workspace, do not follow the site to a new domain. GitHub also redirects the old address at once, and after that a visitor can no longer reach what they saved there. So start weeks before:

1. Put the new address in `moving_to` in `data/site.json` and run `python3 scripts/build_pages.py`. The Sanctuary, the Research Workspace and the teachers' page then ask visitors to save a copy as a file. Publish this and leave it up for at least a month.
2. Tell people in other places too, because someone who does not visit in that time will not see it.
3. After the move, empty `moving_to` again. There are two files, one for each place:
   - The Sanctuary's: under Journal, "Copies, saved altars and erasing", "Open a saved file", "Add it to what is here".
   - The Research Workspace's: under "Keep your work safe", "Open a backup file". It also holds a teacher's saved assignments and draft.

Not carried over, because each is quick to do again: quiz progress on records, the place reached in a guided tour, and display settings.

## Steps

1. Buy the domain.
2. At the domain seller, add DNS records for GitHub Pages:
   - Apex domain (`ouratrocities.org`): four `A` records to 185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153
     (and optional `AAAA` records 2606:50c0:8000::153, 2606:50c0:8001::153, 2606:50c0:8002::153, 2606:50c0:8003::153).
   - `www`: a `CNAME` record to `joshuadeworden-warthrone.github.io`.
3. On GitHub: repository Settings → Pages → Custom domain, type the domain, Save. Tick "Enforce HTTPS" once it is offered (can take up to a day).
4. Set `base_url` in `data/site.json` to `https://<domain>/` and run `python3 scripts/build_pages.py`, then `node scripts/build_og.js` and `python3 scripts/build_pages.py` again so preview images carry the new address. Commit and push.
5. Submit `https://<domain>/sitemap.xml` in Google Search Console and Bing Webmaster Tools.

All links inside the site are relative, so nothing else changes. Old github.io links redirect to the custom domain automatically.
