// Generate social preview images (assets/og/<id>.jpg, 1200x630) for every event and person,
// plus assets/og/site.jpg for the home page. Needs Playwright with Chromium.
// Run from the repository root:  node scripts/build_og.js   (add --cards-only to leave site.jpg alone,
// or --killers for only the serial murder cases;
// then python3 scripts/build_pages.py)
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const { chromium } = require(process.env.PW || 'playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
}).listen(0, async () => {
  const port = server.address().port, out = path.join(ROOT, 'assets', 'og');
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] } : {});
  const openPage = async () => {
    const page = await b.newPage({ viewport: { width: 1200, height: 630 } });
    await page.addInitScript(() => localStorage.setItem('oa-seen-about', '1'));
    return page;
  };
  // Serial murder cases: the card each case page offers to share. The section itself gets its opening picture.
  const drawKillers = async () => {
    const page = await openPage(), cases = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'serial-killers.json'), 'utf8')).cases.map((c) => c.id);
    const save = async (name, change) => {
      const image = await page.evaluate(async ([more, site]) => {
        const d = Object.assign(JSON.parse(document.getElementById('sk-card').textContent), more); d.url = site + d.path;
        return (await window.OACards.draw(d, 'link')).toDataURL('image/jpeg', 0.86);
      }, [change || {}, JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'site.json'), 'utf8')).base_url]);
      fs.writeFileSync(path.join(out, name + '.jpg'), Buffer.from(image.split(',')[1], 'base64'));
    };
    for (const id of cases) { await page.goto(`http://localhost:${port}/serial-killers/${id}.html`); await save('case-' + id); }
    // The section's own picture is its opening: the title over the candles, without the menu, buttons or a name.
    await page.setViewportSize({ width: 1200, height: 630 }); await page.goto(`http://localhost:${port}/serial-killers.html`);
    await page.addStyleTag({ content: '.site-header,.sk-go,#sk-name{display:none!important}.now-page>.sk-hero{min-height:630px!important}' });
    await page.evaluate(() => { const lit = document.querySelector('.is-lit'); if (lit) lit.classList.remove('is-lit'); return document.fonts.ready; });
    await page.screenshot({ path: path.join(out, 'serial-killers.jpg'), type: 'jpeg', quality: 86 });
    await page.close(); console.log(`Wrote ${cases.length + 1} serial murder preview images`);
  };
  await drawKillers();
  if (process.argv.includes('--killers')) { await b.close(); server.close(); return; }
  // The cards come from the reading view, which has the same data but no 3D globe to slow it down.
  const drawers = await Promise.all([0, 1, 2].map(openPage));
  await Promise.all(drawers.map(async (page) => {
    await page.goto(`http://localhost:${port}/atlas.html?view=text`);
    await page.waitForFunction(() => window.OACards && window.topojson && window.OurAtrocities && window.OurAtrocities.ids().events.length, null, { timeout: 60000 });
  }));
  const all = await drawers[0].evaluate(() => { const x = window.OurAtrocities.ids(); return x.events.concat(x.people); });
  const queue = all.slice();
  let n = 0;
  await Promise.all(drawers.map(async (page) => {
    for (let id; (id = queue.shift());) {
      const data = await page.evaluate((x) => window.OurAtrocities.card(x), id);
      if (data) { fs.writeFileSync(path.join(out, id + '.jpg'), Buffer.from(data.split(',')[1], 'base64')); n++; }
    }
    await page.close();
  }));
  if (process.argv.includes('--cards-only')) { console.log(`Wrote ${n} preview images`); await b.close(); server.close(); return; }
  const p = await openPage();
  await p.goto(`http://localhost:${port}/atlas.html`, { waitUntil: 'networkidle' }); await p.waitForTimeout(4000);
  // Home page preview: the globe with the title.
  await p.evaluate(() => { document.getElementById('topics').hidden = true; document.querySelectorAll('.legend,.timeline,.foot,.otd-btn,#topics-open,.views,#theia').forEach(el => el.style.display = 'none');
    const t = document.createElement('div'); t.style.cssText = 'position:fixed;left:60px;bottom:70px;z-index:99;font:400 64px Georgia,serif;color:#fff;text-shadow:0 2px 20px #000';
    t.innerHTML = 'Our <span style="color:#e0a458">Atrocities</span><div style="font:26px system-ui,sans-serif;color:#d5dae4;margin-top:10px">Documented history, with the evidence attached.</div>'; document.body.appendChild(t); });
  await p.waitForTimeout(1500);
  await p.screenshot({ path: path.join(out, 'site.jpg'), type: 'jpeg', quality: 80 });
  console.log(`Wrote ${n} preview images and site.jpg`);
  await b.close(); server.close();
});
