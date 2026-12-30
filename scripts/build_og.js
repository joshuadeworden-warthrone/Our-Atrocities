// Generate social preview images (assets/og/<id>.jpg, 1200x630) for every event and person,
// plus assets/og/site.jpg for the home page. Needs Playwright with Chromium.
// Run from the repository root:  node scripts/build_og.js   (add --cards-only to leave site.jpg alone,
// --belief for only Belief & Power and its profiles, --killers for only the serial murder cases, --sanctuary for only the Sanctuary, --museum for only the Virtual Museum, --observatory for only the Observatory, or --site for only site.jpg;
// then python3 scripts/build_pages.py)
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const { chromium } = require(process.env.PW || 'playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };
// The site's own preview: the emblem and the name over the Vault's wall of documents. The page supplies the fonts.
const drawSite = async (page, port) => {
  await page.goto(`http://localhost:${port}/about.html`);
  await page.evaluate(async () => {
    document.body.innerHTML = `<style>body{margin:0;overflow:hidden}.og{position:relative;width:1200px;height:630px;display:flex;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 46%,#090c13d9 0 38%,#090c13f2 78%),url(assets/img/vault-wall.webp) center/cover;color:#f4ecdb;text-align:center}
      .og img{width:372px;margin:-18px 0 30px}.og b{font:600 74px/1 "OA Wordmark",Georgia,serif;letter-spacing:.13em;margin-right:-.13em;text-transform:uppercase}.og span{margin-top:26px;font:500 29px/1.3 Inter,system-ui,sans-serif;color:#ccd3de}</style>
      <div class="og"><img src="assets/img/logo-still.webp" alt=""><b>Our Atrocities</b><span>Documented history, with the evidence attached.</span></div>`;
    await document.fonts.load('600 74px "OA Wordmark"'); await document.querySelector('.og img').decode();
  });
  await page.waitForTimeout(600);
};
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
  // Belief & Power and each profile: the opening picture and title, without the menu.
  const drawBelief = async () => {
    const page = await openPage(), belief = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'belief.json'), 'utf8')), ids = [...belief.profiles, ...belief.collections].map((p) => p.id).concat('those-who-said-no');
    for (const [url, name] of [['belief.html', 'belief'], ...ids.map((i) => [`belief/${i}.html`, 'belief-' + i])]) {
      const answer = await page.goto(`http://localhost:${port}/${url}`);
      if (!answer.ok()) throw new Error(`${url} is not there yet. Run python3 scripts/build_pages.py first, or its preview would be blank.`);
      await page.addStyleTag({ content: '.site-header,.main-row,.bp-bar,.bp-caption,.bp-state,.bp-back{display:none!important}.now-page>.bp-hero,.now-page.bp-profile>header,.now-page.bp-gallery>header{min-height:630px!important}' });
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: path.join(out, name + '.jpg'), type: 'jpeg', quality: 86 });
    }
    await page.close(); console.log(`Wrote ${ids.length + 1} Belief & Power preview images`);
  };
  if (process.argv.includes('--sanctuary')) {
    const page = await openPage(); await page.goto(`http://localhost:${port}/sanctuary.html`);
    await page.evaluate(async () => {
      document.body.innerHTML = `<style>body{margin:0;overflow:hidden}.og{position:relative;width:1200px;height:630px;text-align:center;color:#f3ead9;background:#0d0a08}.og img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.og::after{content:"";position:absolute;inset:0;background:linear-gradient(#0d0a08e0,#0d0a0800 62%)}
        .og div{position:absolute;z-index:1;inset:58px 0 auto}.og b{display:block;font:500 112px/1 "Source Serif 4",serif;letter-spacing:-.035em}.og span{display:block;margin-top:20px;font:500 30px/1.3 "Source Serif 4",serif}.og i{position:absolute;z-index:1;left:0;right:0;bottom:24px;font:600 21px/1 "OA Wordmark",serif;letter-spacing:.13em;text-transform:uppercase}</style>
        <div class="og"><img src="assets/sanctuary/place-chamber.webp" alt=""><div><b>The Sanctuary</b><span>A quiet place to remember, reflect and learn.</span></div><i>Our Atrocities</i></div>`;
      await Promise.all([document.fonts.load('500 112px "Source Serif 4"'), document.fonts.load('600 21px "OA Wordmark"'), document.querySelector('.og img').decode()]);
    });
    await page.screenshot({ path: path.join(out, 'sanctuary.jpg'), type: 'jpeg', quality: 86 }); await b.close(); server.close(); return;
  }
  // The Virtual Museum: the front page and each exhibition, its title over its opening picture.
  if (process.argv.includes('--museum')) {
    const page = await openPage(), films = fs.readdirSync(path.join(ROOT, 'data', 'museum')).map((f) => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'museum', f), 'utf8'))).sort((a, b) => (a.order || 1) - (b.order || 1));
    for (const [name, f, title, line] of [['museum', films[0], 'The Virtual Museum', 'Documentary exhibitions, with the evidence behind every claim.'], ...films.map((f) => ['museum-' + f.id, f, f.title.en, f.question.en])]) {
      await page.goto(`http://localhost:${port}/museum.html`);
      await page.evaluate(async ([src, title, line, at]) => {
        document.body.innerHTML = `<style>body{margin:0;overflow:hidden}.og{position:relative;width:1200px;height:630px;color:#f3ead9;background:#05070b}.og img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 60%}.og::after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,#05070bf7 5%,#05070ba6 48%,#05070b1a)}
          .og div{position:absolute;z-index:1;left:64px;right:64px;bottom:54px}.og b{display:block;font:500 88px/1.02 "Source Serif 4",serif;letter-spacing:-.035em;text-wrap:balance}.og span{display:block;margin:20px 0 30px;font:500 32px/1.3 "Source Serif 4",serif}.og i{font:600 21px/1 "OA Wordmark",serif;letter-spacing:.13em;text-transform:uppercase}</style>
          <div class="og"><img alt=""><div><b></b><span></span><i>Our Atrocities</i></div></div>`;
        document.querySelector('b').textContent = title; document.querySelector('span').textContent = line; const img = document.querySelector('img'); img.src = src; if (at) img.style.objectPosition = at;
        await Promise.all([document.fonts.load('500 88px "Source Serif 4"'), document.fonts.load('600 21px "OA Wordmark"'), img.decode()]);
      }, [f.pictures[f.poster].files[0][0], title, line, f.posterAt]);
      await page.screenshot({ path: path.join(out, name + '.jpg'), type: 'jpeg', quality: 86 });
    }
    await b.close(); server.close(); return;
  }
  // The Celestial Observatory: its own sky, the winter stars over Giza, drawn by the page itself.
  if (process.argv.includes('--observatory')) {
    const page = await openPage(); await page.setViewportSize({ width: 1200, height: 630 }); await page.goto(`http://localhost:${port}/observatory.html#moment=pyramid-star`); await page.waitForSelector('body[data-ready]'); await page.waitForTimeout(6000);
    await page.addStyleTag({ content: '#ob-view~*,#ob-stage>:not(#ob-view){visibility:hidden!important}' }); const seen = 'data:image/png;base64,' + (await page.locator('#ob-view').screenshot()).toString('base64');
    await page.evaluate(async (src) => {
      document.body.innerHTML = `<style>body{margin:0;overflow:hidden}.og{position:relative;width:1200px;height:630px;color:#f3ead9;background:#04060b}.og img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 40%}.og::after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,#04060bf2 4%,#04060b99 40%,#04060b00 70%)}.og div{position:absolute;z-index:1;left:64px;right:64px;bottom:54px}.og b{display:block;font:500 88px/1.02 "Source Serif 4",serif;letter-spacing:-.035em}.og span{display:block;margin:20px 0 30px;font:500 32px/1.3 "Source Serif 4",serif}.og i{font:600 21px/1 "OA Wordmark",serif;letter-spacing:.13em;text-transform:uppercase}</style>
        <div class="og"><img alt=""><div><b>The Celestial Observatory</b><span>The real sky over any place, from 3000 BCE to the year 3000.</span><i>Our Atrocities</i></div></div>`;
      const img = document.querySelector('.og img'); img.src = src; await Promise.all([document.fonts.load('500 88px "Source Serif 4"'), document.fonts.load('600 21px "OA Wordmark"'), img.decode()]);
    }, seen);
    await page.waitForTimeout(500); await page.screenshot({ path: path.join(out, 'observatory.jpg'), type: 'jpeg', quality: 86 }); await b.close(); server.close(); return;
  }
  // Sky Through Time: the eclipse that Babylon wrote down, close, as the page draws it. Also the picture on the Observatory's page.
  if (process.argv.includes('--through')) {
    const page = await openPage(); await page.setViewportSize({ width: 1700, height: 1100 }); await page.goto(`http://localhost:${port}/sky-through-time.html#babylon`); await page.waitForSelector('body[data-ready]'); await page.addStyleTag({ content: '.ob-names,#tt-stage>:not(#tt-view){visibility:hidden!important}.tt-stage{position:fixed!important;inset:0;width:1200px;height:675px!important;z-index:99999}' });
    await page.click('#tt-near', { force: true }).catch(() => {}); await page.evaluate(() => { skyThroughTime.S.near = true; document.getElementById('tt-back').click(); }); await page.waitForTimeout(4000); const seen = 'data:image/png;base64,' + (await page.locator('#tt-view').screenshot()).toString('base64');
    const small = await page.evaluate(async src => { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = 960; c.height = 540; c.getContext('2d').drawImage(i, 0, 0, 960, 540); return c.toDataURL('image/webp', .96).split(',')[1]; }, seen); fs.writeFileSync(path.join(out, '../img/sky-through-time.webp'), Buffer.from(small, 'base64'));
    await page.setViewportSize({ width: 1200, height: 630 }); await page.evaluate(async (src) => {
      document.body.innerHTML = `<style>body{margin:0;overflow:hidden}.og{position:relative;width:1200px;height:630px;color:#f3ead9;background:#04060b}.og img{position:absolute;inset:-60px 0 auto;width:100%}.og::after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,#04060bf2 4%,#04060b99 34%,#04060b00 62%)}.og div{position:absolute;z-index:1;left:64px;right:64px;bottom:44px}.og b{display:block;font:500 80px/1.02 "Source Serif 4",serif;letter-spacing:-.035em}.og span{display:block;margin:14px 0 24px;font:500 31px/1.3 "Source Serif 4",serif}.og i{font:600 21px/1 "OA Wordmark",serif;letter-spacing:.13em;text-transform:uppercase}</style>
        <div class="og"><img alt=""><div><b>Sky Through Time</b><span>Old records, held against the real sky of their day.</span><i>Our Atrocities</i></div></div>`;
      const img = document.querySelector('.og img'); img.src = src; await Promise.all([document.fonts.load('500 80px "Source Serif 4"'), document.fonts.load('600 21px "OA Wordmark"'), img.decode()]);
    }, seen);
    await page.waitForTimeout(500); await page.screenshot({ path: path.join(out, 'sky-through-time.jpg'), type: 'jpeg', quality: 86 }); await b.close(); server.close(); return;
  }
  // Two Skies: Orion over New York and over Sydney, as the page draws them. Also the picture on the Observatory's page.
  if (process.argv.includes('--two-skies')) {
    const page = await openPage(); await page.setViewportSize({ width: 1700, height: 1100 }); await page.goto(`http://localhost:${port}/two-skies.html#two-hunters`); await page.waitForSelector('body[data-ready]'); await page.addStyleTag({ content: '.ob-names,.ts-now,.ts-half dl,.ts-foot{display:none!important}.tt-stage{position:fixed!important;inset:0;width:1200px;height:675px!important;z-index:99999}' });
    await page.waitForTimeout(4000); const seen = 'data:image/png;base64,' + (await page.locator('#tt-stage').screenshot()).toString('base64');
    const small = await page.evaluate(async src => { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = 960; c.height = 540; c.getContext('2d').drawImage(i, 0, 0, 960, 540); return c.toDataURL('image/webp', .96).split(',')[1]; }, seen); fs.writeFileSync(path.join(out, '../img/two-skies.webp'), Buffer.from(small, 'base64'));
    await page.setViewportSize({ width: 1200, height: 630 }); await page.evaluate(async (src) => {
      document.body.innerHTML = `<style>body{margin:0;overflow:hidden}.og{position:relative;width:1200px;height:630px;color:#f3ead9;background:#04060b}.og img{position:absolute;inset:-60px 0 auto;width:100%}.og::after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,#04060bf2 4%,#04060b99 34%,#04060b00 62%)}.og div{position:absolute;z-index:1;left:64px;right:64px;bottom:44px}.og b{display:block;font:500 80px/1.02 "Source Serif 4",serif;letter-spacing:-.035em}.og span{display:block;margin:14px 0 24px;font:500 31px/1.3 "Source Serif 4",serif}.og i{font:600 21px/1 "OA Wordmark",serif;letter-spacing:.13em;text-transform:uppercase}</style>
        <div class="og"><img alt=""><div><b>Two Skies</b><span>The heavens of two dates, side by side.</span><i>Our Atrocities</i></div></div>`;
      const img = document.querySelector('.og img'); img.src = src; await Promise.all([document.fonts.load('500 80px "Source Serif 4"'), document.fonts.load('600 21px "OA Wordmark"'), img.decode()]);
    }, seen);
    await page.waitForTimeout(500); await page.screenshot({ path: path.join(out, 'two-skies.jpg'), type: 'jpeg', quality: 86 }); await b.close(); server.close(); return;
  }
  // Sky Lessons: the Big Dipper pointing to Polaris, as the first lesson ends its second step. Also the picture on the Observatory's page.
  if (process.argv.includes('--sky-lessons')) {
    const page = await openPage(); await page.setViewportSize({ width: 1700, height: 1100 }); await page.goto(`http://localhost:${port}/sky-lessons.html#north`); await page.waitForSelector('body[data-ready]'); await page.addStyleTag({ content: '.ls-top,.ls-deck,.ls-at{display:none!important}.tt-stage{position:fixed!important;inset:0;width:1200px;height:675px!important;z-index:99999}' });
    await page.evaluate(() => { const l = skyLessons; l.enter(1); l.show(); l.scene.picked = null; l.S.lesson.look = { az: 14, alt: 50, fov: 52 }; l.S.lesson.steps[1].look = l.S.lesson.look; l.enter(1); l.scene.picked = { type: 'star', id: l.scene.data.names.find(s => s.name === 'Polaris').i }; }); await page.waitForTimeout(4000); const seen = 'data:image/png;base64,' + (await page.locator('#tt-stage').screenshot()).toString('base64');
    const small = await page.evaluate(async src => { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = 960; c.height = 540; c.getContext('2d').drawImage(i, 0, 0, 960, 540); return c.toDataURL('image/webp', .96).split(',')[1]; }, seen); fs.writeFileSync(path.join(out, '../img/sky-lessons.webp'), Buffer.from(small, 'base64'));
    await page.setViewportSize({ width: 1200, height: 630 }); await page.evaluate(async (src) => {
      document.body.innerHTML = `<style>body{margin:0;overflow:hidden}.og{position:relative;width:1200px;height:630px;color:#f3ead9;background:#04060b}.og img{position:absolute;inset:-60px 0 auto;width:100%}.og::after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,#04060bf2 4%,#04060b99 34%,#04060b00 62%)}.og div{position:absolute;z-index:1;left:64px;right:64px;bottom:44px}.og b{display:block;font:500 80px/1.02 "Source Serif 4",serif;letter-spacing:-.035em}.og span{display:block;margin:14px 0 24px;font:500 31px/1.3 "Source Serif 4",serif}.og i{font:600 21px/1 "OA Wordmark",serif;letter-spacing:.13em;text-transform:uppercase}</style>
        <div class="og"><img alt=""><div><b>Sky Lessons</b><span>Six short lessons. You find it, the sky answers.</span><i>Our Atrocities</i></div></div>`;
      const img = document.querySelector('.og img'); img.src = src; await Promise.all([document.fonts.load('500 80px "Source Serif 4"'), document.fonts.load('600 21px "OA Wordmark"'), img.decode()]);
    }, seen);
    await page.waitForTimeout(500); await page.screenshot({ path: path.join(out, 'sky-lessons.jpg'), type: 'jpeg', quality: 86 }); await b.close(); server.close(); return;
  }
  // The Sky and Power: the total eclipse of 1936 over the steppe, where the astronomers of Pulkovo stood. Also the picture on the Observatory's page.
  if (process.argv.includes('--sky-and-power')) {
    const page = await openPage(); await page.setViewportSize({ width: 1700, height: 1100 }); await page.goto(`http://localhost:${port}/sky-and-power.html#pulkovo`); await page.waitForSelector('body[data-ready]'); await page.addStyleTag({ content: '.tt-now,.tt-acts,.tt-foot{display:none!important}.tt-stage{position:fixed!important;inset:0;width:1200px;height:675px!important;z-index:99999}' });
    await page.waitForTimeout(4000); const seen = 'data:image/png;base64,' + (await page.locator('#tt-stage').screenshot()).toString('base64');
    const small = await page.evaluate(async src => { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = 960; c.height = 540; c.getContext('2d').drawImage(i, 0, 0, 960, 540); return c.toDataURL('image/webp', .96).split(',')[1]; }, seen); fs.writeFileSync(path.join(out, '../img/sky-and-power.webp'), Buffer.from(small, 'base64'));
    await page.setViewportSize({ width: 1200, height: 630 }); await page.evaluate(async (src) => {
      document.body.innerHTML = `<style>body{margin:0;overflow:hidden}.og{position:relative;width:1200px;height:630px;color:#f3ead9;background:#04060b}.og img{position:absolute;inset:-60px 0 auto;width:100%}.og::after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,#04060bf2 4%,#04060b99 34%,#04060b00 62%)}.og div{position:absolute;z-index:1;left:64px;right:64px;bottom:44px}.og b{display:block;font:500 80px/1.02 "Source Serif 4",serif;letter-spacing:-.035em}.og span{display:block;margin:14px 0 24px;font:500 31px/1.3 "Source Serif 4",serif}.og i{font:600 21px/1 "OA Wordmark",serif;letter-spacing:.13em;text-transform:uppercase}</style>
        <div class="og"><img alt=""><div><b>The Sky and Power</b><span>Nine questions about the sky, and those who ruled.</span><i>Our Atrocities</i></div></div>`;
      const img = document.querySelector('.og img'); img.src = src; await Promise.all([document.fonts.load('500 80px "Source Serif 4"'), document.fonts.load('600 21px "OA Wordmark"'), img.decode()]);
    }, seen);
    await page.waitForTimeout(500); await page.screenshot({ path: path.join(out, 'sky-and-power.jpg'), type: 'jpeg', quality: 86 }); await b.close(); server.close(); return;
  }
  // The Sacred Sky: the river of stars over Cusco, as the page draws it. Also the picture on the Observatory's page.
  if (process.argv.includes('--sacred')) {
    const page = await openPage(); await page.setViewportSize({ width: 1700, height: 1100 }); await page.goto(`http://localhost:${port}/sacred-sky.html#milky-way/mayu`); await page.waitForSelector('body[data-ready]'); await page.addStyleTag({ content: '.ob-names,#tt-stage>:not(#tt-view){visibility:hidden!important}.tt-stage{position:fixed!important;inset:0;width:1200px;height:675px!important;z-index:99999}' });
    await page.waitForTimeout(4000); const seen = 'data:image/png;base64,' + (await page.locator('#tt-view').screenshot()).toString('base64');
    const small = await page.evaluate(async src => { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = 960; c.height = 540; c.getContext('2d').drawImage(i, 0, 0, 960, 540); return c.toDataURL('image/webp', .96).split(',')[1]; }, seen); fs.writeFileSync(path.join(out, '../img/sacred-sky.webp'), Buffer.from(small, 'base64'));
    await page.setViewportSize({ width: 1200, height: 630 }); await page.evaluate(async (src) => {
      document.body.innerHTML = `<style>body{margin:0;overflow:hidden}.og{position:relative;width:1200px;height:630px;color:#f3ead9;background:#04060b}.og img{position:absolute;inset:-60px 0 auto;width:100%}.og::after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,#04060bf2 4%,#04060b99 34%,#04060b00 62%)}.og div{position:absolute;z-index:1;left:64px;right:64px;bottom:44px}.og b{display:block;font:500 80px/1.02 "Source Serif 4",serif;letter-spacing:-.035em}.og span{display:block;margin:14px 0 24px;font:500 31px/1.3 "Source Serif 4",serif}.og i{font:600 21px/1 "OA Wordmark",serif;letter-spacing:.13em;text-transform:uppercase}</style>
        <div class="og"><img alt=""><div><b>The Sacred Sky</b><span>One sky, and what different peoples have seen in it.</span><i>Our Atrocities</i></div></div>`;
      const img = document.querySelector('.og img'); img.src = src; await Promise.all([document.fonts.load('500 80px "Source Serif 4"'), document.fonts.load('600 21px "OA Wordmark"'), img.decode()]);
    }, seen);
    await page.waitForTimeout(500); await page.screenshot({ path: path.join(out, 'sacred-sky.jpg'), type: 'jpeg', quality: 86 }); await b.close(); server.close(); return;
  }
  // Age of Discovery: the astrolabe, as the page draws it. Also the picture on the Observatory's page.
  if (process.argv.includes('--discovery')) {
    const page = await openPage(); await page.setViewportSize({ width: 1700, height: 1100 }); await page.goto(`http://localhost:${port}/age-of-discovery.html#astrolabe`); await page.waitForSelector('body[data-ready]'); await page.addStyleTag({ content: '#tt-stage>:not(#tt-view){visibility:hidden!important}.tt-stage{position:fixed!important;inset:0;width:1200px;height:675px!important;z-index:99999}' });
    await page.waitForTimeout(800); const seen = 'data:image/png;base64,' + (await page.locator('#tt-view').screenshot()).toString('base64');
    const small = await page.evaluate(async src => { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = 960; c.height = 540; c.getContext('2d').drawImage(i, 0, 0, 960, 540); return c.toDataURL('image/webp', .96).split(',')[1]; }, seen); fs.writeFileSync(path.join(out, '../img/age-of-discovery.webp'), Buffer.from(small, 'base64'));
    await page.setViewportSize({ width: 1200, height: 630 }); await page.evaluate(async (src) => {
      document.body.innerHTML = `<style>body{margin:0;overflow:hidden}.og{position:relative;width:1200px;height:630px;color:#f3ead9;background:#04060b}.og img{position:absolute;inset:-60px 0 auto;width:100%}.og::after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,#04060bf2 4%,#04060b99 34%,#04060b00 62%)}.og div{position:absolute;z-index:1;left:64px;right:64px;bottom:44px}.og b{display:block;font:500 80px/1.02 "Source Serif 4",serif;letter-spacing:-.035em}.og span{display:block;margin:14px 0 24px;font:500 31px/1.3 "Source Serif 4",serif}.og i{font:600 21px/1 "OA Wordmark",serif;letter-spacing:.13em;text-transform:uppercase}</style>
        <div class="og"><img alt=""><div><b>Age of Discovery</b><span>Ten instruments to use yourself, and what they changed.</span><i>Our Atrocities</i></div></div>`;
      const img = document.querySelector('.og img'); img.src = src; await Promise.all([document.fonts.load('500 80px "Source Serif 4"'), document.fonts.load('600 21px "OA Wordmark"'), img.decode()]);
    }, seen);
    await page.waitForTimeout(500); await page.screenshot({ path: path.join(out, 'age-of-discovery.jpg'), type: 'jpeg', quality: 86 }); await b.close(); server.close(); return;
  }
  // The Celestial Globe: the brass one, on a winter evening. Also the picture on the Observatory's page.
  if (process.argv.includes('--globe')) {
    const page = await openPage(); await page.setViewportSize({ width: 1700, height: 1100 }); await page.goto(`http://localhost:${port}/celestial-globe.html#valencia`); await page.waitForSelector('body[data-ready]'); await page.addStyleTag({ content: '#tt-stage>:not(#tt-view){display:none!important}.tt-stage{position:fixed!important;inset:0;width:1200px;height:675px!important;z-index:99999}#tt-view svg text{display:none}' });
    await page.evaluate(() => { Object.assign(celestialGlobe.S.set, { az: 148, up: 24, day: 15, hour: 21, zoom: 1.12 }); celestialGlobe.tell(); }); await page.waitForTimeout(800); const seen = 'data:image/png;base64,' + (await page.locator('#tt-view').screenshot()).toString('base64');
    const small = await page.evaluate(async src => { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = 960; c.height = 540; c.getContext('2d').drawImage(i, 0, 0, 960, 540); return c.toDataURL('image/webp', .96).split(',')[1]; }, seen); fs.writeFileSync(path.join(out, '../img/celestial-globe.webp'), Buffer.from(small, 'base64'));
    await page.setViewportSize({ width: 1200, height: 630 }); await page.evaluate(async (src) => {
      document.body.innerHTML = `<style>body{margin:0;overflow:hidden}.og{position:relative;width:1200px;height:630px;color:#f3ead9;background:#04060b}.og img{position:absolute;inset:-60px 0 auto;width:100%}.og::after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,#04060bf2 4%,#04060b99 34%,#04060b00 62%)}.og div{position:absolute;z-index:1;left:64px;right:64px;bottom:44px}.og b{display:block;font:500 80px/1.02 "Source Serif 4",serif;letter-spacing:-.035em}.og span{display:block;margin:14px 0 24px;font:500 31px/1.3 "Source Serif 4",serif}.og i{font:600 21px/1 "OA Wordmark",serif;letter-spacing:.13em;text-transform:uppercase}</style>
        <div class="og"><img alt=""><div><b>The Celestial Globe</b><span>Turn it with your hand. Then climb inside.</span><i>Our Atrocities</i></div></div>`;
      const img = document.querySelector('.og img'); img.src = src; await Promise.all([document.fonts.load('500 80px "Source Serif 4"'), document.fonts.load('600 21px "OA Wordmark"'), img.decode()]);
    }, seen);
    await page.waitForTimeout(500); await page.screenshot({ path: path.join(out, 'celestial-globe.jpg'), type: 'jpeg', quality: 86 }); await b.close(); server.close(); return;
  }
  // The Sky Laboratory: sunlight with its dark lines, and the gases that made them. Also the picture on the Observatory's page.
  if (process.argv.includes('--laboratory')) {
    const page = await openPage(); await page.setViewportSize({ width: 1700, height: 1100 }); await page.goto(`http://localhost:${port}/sky-laboratory.html#lines`); await page.waitForSelector('body[data-ready]'); await page.addStyleTag({ content: '#tt-stage>:not(#tt-view){display:none!important}.tt-stage{position:fixed!important;inset:0;width:1200px;height:675px!important;z-index:99999}#tt-view svg text{display:none}' });
    await page.evaluate(() => { Object.assign(skyLaboratory.S.set, { choice: 'sun', on: ['H', 'Na', 'Ca'] }); skyLaboratory.tell(); }); await page.waitForTimeout(800); const seen = 'data:image/png;base64,' + (await page.locator('#tt-view').screenshot()).toString('base64');
    const small = await page.evaluate(async src => { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = 960; c.height = 540; c.getContext('2d').drawImage(i, 0, 0, 960, 540); return c.toDataURL('image/webp', .96).split(',')[1]; }, seen); fs.writeFileSync(path.join(out, '../img/sky-laboratory.webp'), Buffer.from(small, 'base64'));
    await page.setViewportSize({ width: 1200, height: 630 }); await page.evaluate(async (src) => {
      document.body.innerHTML = `<style>body{margin:0;overflow:hidden}.og{position:relative;width:1200px;height:630px;color:#f3ead9;background:#04060b}.og img{position:absolute;inset:-60px 0 auto;width:100%}.og::after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,#04060bf2 4%,#04060b99 34%,#04060b00 62%)}.og div{position:absolute;z-index:1;left:64px;right:64px;bottom:44px}.og b{display:block;font:500 80px/1.02 "Source Serif 4",serif;letter-spacing:-.035em}.og span{display:block;margin:14px 0 24px;font:500 31px/1.3 "Source Serif 4",serif}.og i{font:600 21px/1 "OA Wordmark",serif;letter-spacing:.13em;text-transform:uppercase}</style>
        <div class="og"><img alt=""><div><b>The Sky Laboratory</b><span>Eight experiments. Guess first, then try.</span><i>Our Atrocities</i></div></div>`;
      const img = document.querySelector('.og img'); img.src = src; await Promise.all([document.fonts.load('500 80px "Source Serif 4"'), document.fonts.load('600 21px "OA Wordmark"'), img.decode()]);
    }, seen);
    await page.waitForTimeout(500); await page.screenshot({ path: path.join(out, 'sky-laboratory.jpg'), type: 'jpeg', quality: 86 }); await b.close(); server.close(); return;
  }
  // Beyond Earth: the Milky Way from outside, as the page draws it. Also the picture on the Observatory's page.
  if (process.argv.includes('--beyond')) {
    const page = await openPage(); await page.setViewportSize({ width: 1700, height: 1100 }); await page.goto(`http://localhost:${port}/beyond-earth.html#s2`); await page.waitForSelector('body[data-ready]'); await page.addStyleTag({ content: '#tt-stage>:not(#tt-view),.be-lines,.tt-stage::before{visibility:hidden!important}.tt-stage{position:fixed!important;inset:0;width:1200px;height:675px!important;z-index:99999}' });
    await page.waitForTimeout(500); await page.evaluate(() => { beyondEarth.setTo(20.98); beyondEarth.space.low = beyondEarth.space.top = 0; beyondEarth.show(); }); await page.waitForTimeout(500); const seen = 'data:image/png;base64,' + (await page.locator('#tt-view').screenshot()).toString('base64');
    const small = await page.evaluate(async src => { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = 960; c.height = 540; c.getContext('2d').drawImage(i, 0, 0, 960, 540); return c.toDataURL('image/webp', .96).split(',')[1]; }, seen); fs.writeFileSync(path.join(out, '../img/beyond-earth.webp'), Buffer.from(small, 'base64'));
    await page.setViewportSize({ width: 1200, height: 630 }); await page.evaluate(async (src) => {
      document.body.innerHTML = `<style>body{margin:0;overflow:hidden}.og{position:relative;width:1200px;height:630px;color:#f3ead9;background:#04060b}.og img{position:absolute;inset:-60px 0 auto;width:100%}.og::after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,#04060bf2 4%,#04060b99 34%,#04060b00 62%)}.og div{position:absolute;z-index:1;left:64px;right:64px;bottom:44px}.og b{display:block;font:500 80px/1.02 "Source Serif 4",serif;letter-spacing:-.035em}.og span{display:block;margin:14px 0 24px;font:500 31px/1.3 "Source Serif 4",serif}.og i{font:600 21px/1 "OA Wordmark",serif;letter-spacing:.13em;text-transform:uppercase}</style>
        <div class="og"><img alt=""><div><b>Beyond Earth</b><span>From the ground to the edge of what can be seen, and how we know.</span><i>Our Atrocities</i></div></div>`;
      const img = document.querySelector('.og img'); img.src = src; await Promise.all([document.fonts.load('500 80px "Source Serif 4"'), document.fonts.load('600 21px "OA Wordmark"'), img.decode()]);
    }, seen);
    await page.waitForTimeout(500); await page.screenshot({ path: path.join(out, 'beyond-earth.jpg'), type: 'jpeg', quality: 86 }); await b.close(); server.close(); return;
  }
  // The Celestial Codex: a card for the list and one for each record, from its own picture. Also the picture on the Observatory's page.
  if (process.argv.includes('--codex')) {
    const page = await openPage(), all = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'observatory', 'codex.json'), 'utf8')).records, by = (id) => all.find((r) => r.id === id); await page.goto(`http://localhost:${port}/celestial-codex.html`);
    const css = '<style>body{margin:0;overflow:hidden;background:#07090d}.og{position:relative;width:1200px;height:630px;color:#f3ead9;background:#07090d;overflow:hidden}.og>img{position:absolute;right:0;top:0;width:640px;height:630px;object-fit:contain}.og>div{position:absolute;left:64px;top:0;bottom:0;width:560px;display:flex;flex-direction:column;justify-content:center}.og b{font:500 78px/1.02 "Source Serif 4",serif;letter-spacing:-.035em}.og span{display:block;margin-top:20px;font:400 29px/1.35 "Source Serif 4",serif;color:#d9d2c4}.og i{margin-top:44px;font:600 21px/1 "OA Wordmark",serif;letter-spacing:.12em;color:#e6c88f}</style>';
    const draw = async (html) => { await page.evaluate(async (h) => { document.body.innerHTML = h; await Promise.all([document.fonts.load('500 78px "Source Serif 4"'), document.fonts.load('600 21px "OA Wordmark"'), ...[...document.images].map((i) => i.decode())]); }, css + html); await page.waitForTimeout(120); };
    for (const r of all) { await draw(`<div class="og"><img src="${r.picture.file}" alt=""><div><b>${r.name.en}</b><span>${r.sub.en}</span><i>Our Atrocities</i></div></div>`); await page.screenshot({ path: path.join(out, `codex-${r.id}.jpg`), type: 'jpeg', quality: 82 }); }
    const nine = ['moon', 'mars', 'sun', 'jupiter', 'sirius', 'pleiades', 'orion-nebula', 'crab', 'andromeda'], wall = (w, h) => `<div class="wall" style="display:grid;grid-template-columns:repeat(3,1fr);width:${w}px;height:${h}px;gap:6px;background:#07090d">${nine.map((id) => `<img src="${by(id).picture.file}" alt="" style="width:100%;height:${(h - 12) / 3}px;object-fit:cover">`).join('')}</div>`;
    await draw(`<div class="og"><div style="left:auto;right:0;width:600px">${wall(600, 630)}</div><div style="width:490px"><b>The Celestial Codex</b><span>What is measured, recorded, believed and still unknown.</span><i>Our Atrocities</i></div></div>`); await page.screenshot({ path: path.join(out, 'celestial-codex.jpg'), type: 'jpeg', quality: 86 });
    await draw(wall(960, 540)); const seen = 'data:image/png;base64,' + (await page.locator('.wall').screenshot()).toString('base64');
    const small = await page.evaluate(async (src) => { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = 960; c.height = 540; c.getContext('2d').drawImage(i, 0, 0, 960, 540); return c.toDataURL('image/webp', .86).split(',')[1]; }, seen); fs.writeFileSync(path.join(out, '../img/celestial-codex.webp'), Buffer.from(small, 'base64'));
    await b.close(); server.close(); return;
  }
  // The Celestial Sanctuary: the winter sky over New York, with one star ringed, as the page draws it. Also the picture on the Observatory's page.
  if (process.argv.includes('--celestial')) {
    const page = await openPage(); await page.setViewportSize({ width: 1700, height: 1100 }); await page.goto(`http://localhost:${port}/celestial-sanctuary.html`); await page.waitForSelector('body[data-ready]'); await page.addStyleTag({ content: '#cs-stage>:not(#cs-view){visibility:hidden!important}#cs-stage{position:fixed!important;inset:0;width:1200px;height:675px!important;z-index:99999}' });
    await page.waitForTimeout(400); await page.evaluate(() => { const C = celestialSanctuary; Object.assign(C.S, { live: false, d: 9859.62, place: { en: 'New York', es: 'Nueva York', lat: 40.71, lon: -74.01, zone: 'America/New_York' } }); C.S.home = C.S.place; C.scene.set({ d: C.S.d, lat: 40.71, lon: -74.01 }); C.at({ az: 158, alt: 32, fov: 58 }, 'Rigel'); }); await page.waitForTimeout(1500); const seen = 'data:image/png;base64,' + (await page.locator('#cs-view').screenshot()).toString('base64');
    const small = await page.evaluate(async src => { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = 960; c.height = 540; c.getContext('2d').drawImage(i, 0, 0, 960, 540); return c.toDataURL('image/webp', .94).split(',')[1]; }, seen); fs.writeFileSync(path.join(out, '../img/celestial-sanctuary.webp'), Buffer.from(small, 'base64'));
    await page.setViewportSize({ width: 1200, height: 630 }); await page.evaluate(async (src) => {
      document.body.innerHTML = `<style>body{margin:0;overflow:hidden}.og{position:relative;width:1200px;height:630px;color:#f3ead9;background:#04060b}.og img{position:absolute;inset:-20px 0 auto;width:100%}.og::after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,#04060bf2 4%,#04060b99 34%,#04060b00 62%)}.og div{position:absolute;z-index:1;left:64px;right:64px;bottom:44px}.og b{display:block;font:500 80px/1.02 "Source Serif 4",serif;letter-spacing:-.035em}.og span{display:block;margin:14px 0 24px;font:500 31px/1.3 "Source Serif 4",serif}.og i{font:600 21px/1 "OA Wordmark",serif;letter-spacing:.13em;text-transform:uppercase}</style>
        <div class="og"><img alt=""><div><b>Celestial Sanctuary</b><span>Quiet under the real sky, and starlight from a year you remember.</span><i>Our Atrocities</i></div></div>`;
      const img = document.querySelector('.og img'); img.src = src; await Promise.all([document.fonts.load('500 80px "Source Serif 4"'), document.fonts.load('600 21px "OA Wordmark"'), img.decode()]);
    }, seen);
    await page.waitForTimeout(500); await page.screenshot({ path: path.join(out, 'celestial-sanctuary.jpg'), type: 'jpeg', quality: 86 }); await b.close(); server.close(); return;
  }
  if (process.argv.includes('--belief')) { await drawBelief(); await b.close(); server.close(); return; }
  if (process.argv.includes('--site')) { const page = await openPage(); await drawSite(page, port); await page.screenshot({ path: path.join(out, 'site.jpg'), type: 'jpeg', quality: 86 }); await b.close(); server.close(); return; }
  await drawKillers(); await drawBelief();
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
  await drawSite(p, port);
  await p.screenshot({ path: path.join(out, 'site.jpg'), type: 'jpeg', quality: 86 });
  console.log(`Wrote ${n} preview images and site.jpg`);
  await b.close(); server.close();
});
