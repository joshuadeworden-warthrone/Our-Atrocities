# Moving the site to its own domain

The site runs on any domain. Only two things name the address:

1. `data/site.json` → `base_url`. Share links, preview images, the sitemap and search tags use it.
2. A file named `CNAME` in the repository root holding the bare domain, for example `ouratrocities.org`.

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
