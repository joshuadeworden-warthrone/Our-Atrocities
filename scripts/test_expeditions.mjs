// Historical Expeditions: the journey on the globe, its links, the phone, Spanish, reduced motion, no 3D, and the page to read.
//   node scripts/test_expeditions.mjs [desktop|link|phone|spanish|flat|page|film|back|people|growth]   one part; with no word it runs all
// The page must be served on port 8765, or at the address in OA_BASE.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const part = process.argv[2] || 'all', base = process.env.OA_BASE || 'http://127.0.0.1:8765/', shots = process.env.OA_SHOTS;
const gl = ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'], noGl = ['--no-sandbox', '--disable-gpu', '--disable-3d-apis'];
const trip = JSON.parse(readFileSync('data/atlas/expeditions.json', 'utf8')).expeditions[0], films = JSON.parse(readFileSync('data/atlas/film-places.json', 'utf8')).films, many = trip.stops.length, errors = [];
let browser;
async function open(args, path, viewport, more = {}, change) {
  browser = await chromium.launch({ headless: true, ...(process.env.OA_CHROMIUM ? { executablePath: process.env.OA_CHROMIUM } : {}), args });
  const page = await (await browser.newContext({ viewport, ...more })).newPage(); page.asked = [];
  page.on('request', r => page.asked.push(r.url())); page.on('pageerror', e => errors.push(e.message)); page.setDefaultTimeout(60000);
  if (change) await page.addInitScript(change); await page.goto(base + path, { waitUntil: 'domcontentloaded' });
  return page;
}
const loaded = page => page.waitForFunction(() => document.querySelector('#oa-atlas-loading')?.hidden && window.OAMotion?.places().length);
const name = page => page.locator('#oax h2').textContent();
const arrived = (page, n) => page.waitForFunction(i => window.OAExpeditions?.at() === i && !OAExpeditions.flying() && !OAMotion.travelling() && document.querySelector('#oax-say').textContent, n - 1);
const shot = (page, n) => shots ? page.screenshot({ path: `${shots}/expedition-${n}.jpg`, type: 'jpeg', quality: 85 }) : null;
const near = (a, b, by) => Math.abs(a - b) < by;
const calm = { reducedMotion: 'reduce' };

async function desktop() {
  const page = await open(gl, 'atlas.html#from=1992', { width: 1440, height: 900 }); await loaded(page);
  assert(!page.asked.some(u => /expedition/.test(u)), 'nothing of an expedition is loaded before a reader asks for one');
  const year = await page.evaluate(() => OABorders.wanted());
  await page.click('#discover-journeys'); await page.waitForSelector('#journeys [data-journey]');
  assert.equal(await page.locator('[data-journey^=trip], [data-journey^=film]').count(), 3 + films.length, 'the expeditions and the documentaries to choose from'); await page.click(`[data-journey="trip:${trip.id}"]`);
  assert.equal(await page.textContent('#jo-title'), trip.title.en); assert.equal(await page.locator('.jo-stops [data-stop]').count(), many); assert.match(await page.textContent('.jo-about'), /It is not the route/);
  await page.click('#journeys [data-jo=go]'); await arrived(page, 1);
  assert(!await page.locator('#timeline').isVisible(), 'the timeline steps aside');
  assert.equal(await name(page), trip.stops[0].name.en);
  assert.equal(await page.evaluate(() => OABorders.wanted()), trip.stops[0].year, 'the borders are those of the year');
  await page.click('#oax [data-do=next]'); await page.waitForFunction(() => OAExpeditions.flying()); await arrived(page, 2);
  const eye = await page.evaluate(() => OAAtlas.globe().pointOfView()).catch(() => null);
  if (eye) assert(near(eye.lat, trip.stops[1].lat, 1) && near(eye.lng, trip.stops[1].lng, 1), 'the globe stands over the stop');
  assert.equal(await page.evaluate(() => document.activeElement.tagName), 'H2', 'the reader’s place moves to the new stop');
  assert(await page.evaluate(() => document.querySelectorAll('#oax-way .oax-done').length) === 1, 'the way travelled is drawn');
  // The marker lies in the open part of the map, not under the panel.
  const spot = await page.locator('#oax-pins .is-here i').boundingBox(), panel = await page.locator('#oax').boundingBox();
  assert(spot.x > panel.x + panel.width && spot.x < 1440, 'the stop can be seen beside the panel');
  assert.match(await page.evaluate(() => OAExpeditions.link()), /#expedition=the-road-to-the-bomb\.2$/);
  // A close stop goes on down to the photographs of the place, and the way back up closes them.
  const close = trip.stops.findIndex(s => s.close); await page.click(`.oax-strip [data-stop="${close}"]`);
  await page.waitForFunction(() => document.body.classList.contains('oam-site') && !OAMotion.travelling(), null, { timeout: 90000 }); await shot(page, 'close');
  const dock = await page.locator('.oam-dock').boundingBox(); assert(dock.x >= panel.x + panel.width, 'the photographs’ controls lie beside the panel');
  await page.click(`.oax-strip [data-stop="${many - 1}"]`); await arrived(page, many); await page.click('#oax [data-do=finish]');
  assert.equal(await name(page), trip.question.en); assert.match(await page.locator('#oax').textContent(), /No historian has reviewed/);
  await page.keyboard.press('Escape'); assert(!await page.locator('#oax').isVisible()); assert.equal(await page.evaluate(() => OABorders.wanted()), year, 'the year the reader had is back');
  assert(await page.locator('#timeline').isVisible(), 'the timeline is back');
}

async function link() {
  const page = await open(gl, 'atlas.html#expedition=the-road-to-the-bomb.5', { width: 1280, height: 720 }, calm); await loaded(page); await arrived(page, 5);
  assert.equal(await name(page), trip.stops[4].name.en); await shot(page, 'link');
  await page.focus('#oax [data-do=next]'); await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => OAExpeditions.flying()), false, 'reduced motion: no flight'); await arrived(page, 6);
  await page.keyboard.press('Escape'); await page.click('#discover-journeys'); await page.click(`[data-journey="trip:${trip.id}"]`);
  assert.match(await page.textContent('#journeys [data-jo=go]'), /stop 6/); await page.click('#journeys [data-jo=go]'); await arrived(page, 6);
  await page.keyboard.press('Escape'); await page.evaluate(id => OAExpeditions.open(id), trip.id); await page.click('#oax [data-do=lessons]');
  assert(!await page.locator('#oax').isVisible(), 'the lessons are another thing, and take the place of the expedition'); assert.equal(await page.getAttribute('[data-jo-tab=lesson]', 'aria-selected'), 'true');
}

async function phone() {
  const page = await open(gl, 'atlas.html#expedition=the-road-to-the-bomb.2', { width: 390, height: 844 }, { ...calm, hasTouch: true, isMobile: true }); await loaded(page); await arrived(page, 2);
  // The stop is drawn once more when the globe has made room for the panel, and even a .01ms transition takes a drawn frame. It has to end up in sight.
  await page.waitForFunction(() => { const pin = document.querySelector('#oax-pins .is-here i').getBoundingClientRect(); return pin.top > document.querySelector('.main-row').getBoundingClientRect().bottom && pin.bottom < document.getElementById('oax').getBoundingClientRect().top; }, null, { timeout: 10000 }).catch(() => {});
  const panel = await page.locator('#oax').boundingBox(), spot = await page.locator('#oax-pins .is-here i').boundingBox(), bar = await page.locator('.main-row').boundingBox();
  assert(spot.y > bar.y + bar.height && spot.y + spot.height < panel.y, 'the stop can be seen above the panel'); assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
  const flat = await page.evaluate(() => [...document.querySelectorAll('#oax button, #oax footer a')].filter(b => b.offsetParent && b.getBoundingClientRect().height < 36).map(b => b.textContent)); assert.deepEqual(flat, []);
  await page.tap('.oax-min'); assert(!await page.locator('.oax-body').isVisible()); assert(await page.locator('#oa-canvas-tools').isVisible(), 'the map’s buttons are back'); await shot(page, 'phone');
  await page.tap('.oax-min'); assert(await page.locator('.oax-body').isVisible());
}

async function spanish() {
  const page = await open(gl, 'atlas.html#expedition=the-road-to-the-bomb.3', { width: 1280, height: 800 }, calm, () => localStorage.setItem('oa-prefs', '{"lang":"es"}')); await loaded(page); await arrived(page, 3);
  const words = await page.locator('#oax').innerText(); assert(words.includes(trip.stops[2].title.es)); assert(!/\b(Stop|Back|On to|Sources|Primary)\b/.test(words), words);
}

async function flat() {
  const page = await open(noGl, 'atlas.html#expedition=the-road-to-the-bomb.2', { width: 1280, height: 800 }); await page.waitForFunction(() => window.OAExpeditions?.at() === 1);
  await page.waitForFunction(() => document.querySelector('#oax-pins .is-here:not(.is-away)'));
  const spot = await page.locator('#oax-pins .is-here i').boundingBox(), panel = await page.locator('#oax').boundingBox(); assert(spot.x > panel.x + panel.width && spot.x < 1280 && spot.y > 100 && spot.y < 780, 'the flat map shows the stop');
  await page.click('#oax [data-do=next]'); assert.equal(await name(page), trip.stops[2].name.en); await shot(page, 'flat');
}

// From a line of a documentary to its place and back to the same line, with the comparison of two places on the way.
async function film() {
  const f = films.find(x => x.stops.some(s => s.other)), n = f.stops.findIndex(s => s.other), s = f.stops[n];
  const page = await open(gl, `museum/${f.id}.html#scene=${s.id}&at=2`, { width: 1280, height: 800 });
  await page.waitForSelector('#mu-globe:not([hidden])'); assert((await page.locator('#mu-globe').innerText()).includes(s.name.en)); await page.click('#mu-globe'); await loaded(page);
  await page.waitForFunction(() => OAExpeditions?.flying() && document.querySelector('.oax-twin:not([hidden])') && document.querySelector('.oax-pair'), null, { timeout: 90000 }); await shot(page, 'compare');
  const [here, there, panel] = await page.evaluate(() => ['#oax-pins .is-here i', '.oax-twin i', '#oax'].map(q => { const r = document.querySelector(q).getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width }; }));
  for (const spot of [here, there]) assert(spot.x > panel.x + panel.width && spot.x < 1280 && spot.y > 100 && spot.y < 800, 'both places can be seen at once');
  await arrived(page, n + 1); assert.equal(await name(page), s.name.en); assert.match(await page.locator('#oax').innerText(), /12,600 km/);
  assert.match(await page.evaluate(() => OAExpeditions.link()), new RegExp(`#film=${f.id}\\.${s.id}$`));
  assert.equal(await page.locator('.oax-links a').first().getAttribute('href'), `museum/${f.id}.html#scene=${s.id}&at=2`); await page.click('.oax-links a >> nth=0');
  await page.waitForFunction(t => document.querySelector('#mu-now h2, #mu-now h3')?.textContent.includes(t), s.title.en); assert(page.url().includes(`museum/${f.id}.html`));
}

// People on the move: lines grow to where people went, and borders change from year to year. Without motion both are there at once, with buttons for the years.
async function people() {
  const t = JSON.parse(readFileSync('data/atlas/expeditions.json', 'utf8')).expeditions.find(x => x.id === 'people-on-the-move'), n = t.stops.findIndex(s => s.id === 'germans-1945'), s = t.stops[n];
  const page = await open(gl, `atlas.html#expedition=${t.id}.${n + 1}`, { width: 1280, height: 800 }, {}, () => { window.seen = []; document.addEventListener('oa-borders', () => window.seen.push(OABorders.wanted())); }); await loaded(page); await arrived(page, n + 1);
  await page.waitForFunction(k => document.querySelectorAll('.oax-went').length === k && [...document.querySelectorAll('.oax-twin span')].length > 0, s.ways.length, { timeout: 90000 }); await shot(page, 'people');
  assert.deepEqual(await page.evaluate(() => window.seen.filter((y, i, all) => y && y !== all[i - 1])), s.years, 'the borders of every year were on the map, in order');
  assert.equal(await page.locator('.oax-years [aria-pressed=true]').textContent(), String(s.years.at(-1))); assert.equal(await page.locator('#oax-year').textContent(), `Borders in ${s.years.at(-1)}`);
  await page.click(`.oax-years [data-year="${s.years[0]}"]`); await page.waitForFunction(y => OABorders.wanted() === y, s.years[0]); await page.waitForTimeout(3500); assert.equal(await page.evaluate(() => OABorders.wanted()), s.years[0], 'a reader’s own choice of year stays');
  await page.click('#oax [data-do=end]'); assert(!await page.locator('#oax-year').isVisible()); await browser.close();
  const still = await open(noGl, `atlas.html#expedition=${t.id}.1`, { width: 390, height: 844 }, calm); await still.waitForFunction(() => window.OAExpeditions?.at() === 0);
  for (const [i, s] of t.stops.entries()) {
    await still.waitForFunction(k => document.querySelectorAll('.oax-went').length === k, s.ways.length); assert.equal(await still.locator('#oax [data-do=again]').count(), 0, 'nothing to play without motion');
    assert.equal(await still.locator('.oax-years button').count(), (s.years || []).length); assert.equal(await still.evaluate(() => OABorders.wanted()), s.year); await still.click(i + 1 < t.stops.length ? '#oax [data-do=next]' : '#oax [data-do=finish]');
  }
  assert.equal(await name(still), t.question.en); assert.equal(await still.evaluate(() => document.documentElement.scrollWidth), 390);
}

// How empires and cities grew: one power stands out while its land changes, and a disc grows with the people counted. The numbers stand in the panel, and are buttons.
async function growth() {
  const t = JSON.parse(readFileSync('data/atlas/expeditions.json', 'utf8')).expeditions.find(x => x.id === 'how-empires-and-cities-grew'), city = t.stops.findIndex(s => s.counts), c = t.stops[city];
  const watch = () => { window.seen = []; document.addEventListener('oa-borders', () => window.seen.push(OABorders.wanted())); }, fill = names => OABorders.current().features.filter(f => names.includes(f.properties.name)).map(f => OABorders.fill(f));
  const page = await open(gl, `atlas.html#expedition=${t.id}.1`, { width: 1280, height: 800 }, {}, watch); await loaded(page); await arrived(page, 1); const s = t.stops[0], pressed = '.oax-bars [aria-pressed=true]';
  await page.waitForFunction(y => document.querySelector('.oax-bars [aria-pressed=true]').dataset.year === String(y) && OABorders.current()?.year === y, s.years.at(-1), { timeout: 90000 });
  assert.deepEqual(await page.evaluate(() => window.seen.filter((y, i, all) => y && y !== all[i - 1])), s.years, 'every year was on the map, in order'); await page.click('.oax-bars [data-year="-264"]');
  await page.waitForFunction(() => OABorders.current()?.year === -264); assert.equal(await page.locator('#oax-year').textContent(), 'Borders in 264 BCE'); assert.match(await page.locator(pressed).innerText(), /264 BCE\s+about 120,000 km²/);
  assert((await page.evaluate(fill, s.follow.names)).every(f => /224,164,88/.test(f)), 'the power stands out'); await shot(page, 'growth');
  await page.click(`.oax-strip [data-stop="${city}"]`); await arrived(page, city + 1); await page.waitForFunction(k => document.querySelector('.oax-bars [aria-pressed=true]').dataset.count === String(k), c.counts.length - 1, { timeout: 90000 });
  const size = () => page.locator('.oax-city').getAttribute('r').then(Number), most = await size(); assert.equal(await page.locator('#oax-year').textContent(), '1901 · 4,536,541 people'); await shot(page, 'city');
  await page.click('.oax-bars [data-count="0"]'); assert(near((await size() / most) ** 2, c.counts[0][1] / c.counts.at(-1)[1], .01), 'the disc’s area stands for the people');
  await page.click('#oax [data-do=end]'); assert.equal(await page.locator('.oax-city').count(), 0); await page.evaluate(() => OABorders.set(117)); await page.waitForFunction(() => OABorders.current()?.year === 117);
  assert(!(await page.evaluate(fill, s.follow.names)).some(f => /224,164,88/.test(f)), 'the colors of the map are its own again'); await browser.close();
  const still = await open(noGl, `atlas.html#expedition=${t.id}.1`, { width: 390, height: 844 }, calm, () => localStorage.setItem('oa-prefs', '{"lang":"es"}')); await still.waitForFunction(() => window.OAExpeditions?.at() === 0);
  for (const [i, s] of t.stops.entries()) {
    await still.waitForFunction(k => OAExpeditions.at() === k, i); assert.equal(await still.locator('#oax [data-do=again]').count(), 0); assert.equal(await still.locator('.oax-bars button').count(), (s.land || s.counts).length);
    if (s.counts) assert.equal(await still.locator(pressed).getAttribute('data-count'), String(s.counts.length - 1), 'without motion the last count is there at once');
    assert.deepEqual(await still.evaluate(() => [...document.querySelectorAll('.oax-bars button span')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent)), []); assert(!/\b(BCE|about|people|Land of)\b/.test(await still.locator('#oax').innerText()));
    await still.click(i + 1 < t.stops.length ? '#oax [data-do=next]' : '#oax [data-do=finish]');
  }
  assert.equal(await name(still), t.question.es); assert.equal(await still.evaluate(() => document.documentElement.scrollWidth), 390);
}

// Each place of each documentary, without 3D: its words, its way back, and no scene promised that has none.
async function back() {
  for (const f of films) {
    const page = await open(noGl, `atlas.html#film=${f.id}`, { width: 390, height: 844 }, calm); await page.waitForSelector('#oax h2'); assert.equal(await name(page), f.title.en);
    await page.click('#oax [data-do=start], #oax footer .is-main');
    for (const [i, s] of f.stops.entries()) {
      await page.waitForFunction(n => OAExpeditions.at() === n, i); const words = await page.locator('#oax').textContent();
      for (const l of s.text) assert(words.includes(l.en.slice(0, 40)), s.id); assert.equal(await page.locator('.oax-links a').first().getAttribute('href'), `museum/${f.id}.html#scene=${s.id}&at=${s.line}`);
      await page.click(i + 1 < f.stops.length ? '#oax [data-do=next]' : '#oax [data-do=finish]');
    }
    assert.equal(await name(page), f.question.en); assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390); await browser.close();
  }
}

async function page() {
  for (const lang of ['en', 'es']) {
    const p = await open(noGl, `expeditions/${trip.id}.html`, { width: 390, height: 844 }, {}, lang === 'es' ? () => localStorage.setItem('oa-research-language', '"es"') : undefined);
    await p.waitForLoadState('load'); const words = await p.locator('main').innerText();
    for (const s of trip.stops) assert(words.includes(s.title[lang]), `${lang}: ${s.id}`);
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 390); assert.equal(await p.locator('a[href*="#expedition="]').count(), many + 1);
    for (const img of await p.locator('main img').all()) { await img.scrollIntoViewIfNeeded(); await p.waitForFunction(i => i.complete && i.naturalWidth, await img.elementHandle()); }
    if (lang === 'en') await browser.close();
  }
}

for (const [key, run] of Object.entries({ page, back, flat, link, phone, spanish, film, people, growth, desktop })) if (part === 'all' || part === key) {
  try { await run(); } finally { await browser?.close(); }
  assert.deepEqual(errors, [], key); console.log('ok', key);
}
