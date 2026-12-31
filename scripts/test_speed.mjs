// Every main page stays light, does not jump while it loads, and asks for nothing that is missing.
// Run: python3 -m http.server 8765 (repo root), then node scripts/test_speed.mjs
// The limits are in downloaded bytes and page movement, not seconds: seconds differ from one test machine to the next. See docs/speed.md.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gzipSync} from 'node:zlib';
import {chromium} from 'playwright';
const base = process.env.OA_BASE || 'http://127.0.0.1:8765/';
const root = new URL('../', import.meta.url);
const gl = ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
const browser = await chromium.launch({args: gl, executablePath: process.env.OA_CHROMIUM || undefined});

// What a visitor downloads: text files travel compressed.
const weights = new Map();
const weigh = path => {
  if (!weights.has(path)) {
    const file = new URL(path, root);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return 0;
    const raw = fs.readFileSync(file);
    weights.set(path, /\.(html|css|m?js|json|svg|geojson)$/.test(path) ? gzipSync(raw).length : raw.length);
  }
  return weights.get(path);
};

// page, most KB without the pictures further down, and the most for its largest picture on a phone
const PAGES = [
  ['index.html', 850, 100], ['index.html#themes', 850, 100], ['start.html', 900, 100], ['collections.html?collection=colonialism', 1440, 100], ['now.html', 500, 100],
  ['about.html', 430, 100], ['belief.html', 600, 130], ['teachers.html', 1500, 100], ['people/index.html', 1400, 100],
  ['power.html', 520, 100], ['progress.html', 620, 100], ['research.html', 800, 130], ['museum.html', 460, 120],
  ['web.html', 940, 100], ['workspace.html', 1600, 100], ['history/index.html', 450, 100], ['celestial-codex.html', 400, 100],
  ['codex/moon.html', 500, 100], ['methodology.html', 340, 100], ['serial-killers.html', 470, 100], ['events/tulsa-race-massacre.html', 470, 150],
  ['documents.html', 450, 100], ['documents/himmler-posen-speech.html', 450, 100],
  ['compare/amritsar.html', 700, 100],
  ['support.html', 700, 150], ['guardians.html', 700, 150], ['people/names.html', 700, 100], ['funding.html', 700, 100],
];
const failures = [];
const show = process.argv.includes('--show');

const look = p => p.evaluate(() => ({moved: window.oaMoved, what: window.oaWhat, later: [...document.querySelectorAll('img[loading=lazy]')].map(i => i.currentSrc)}));

async function visit([page, limit, picture]) {
  const context = await browser.newContext({viewport: {width: 390, height: 844}, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block'});
  const p = await context.newPage(), wrong = [], seen = new Map(), coming = new Set();
  p.on('pageerror', e => wrong.push(`error on the page: ${e.message}`));
  p.on('response', r => { if (r.url().startsWith(base) && r.status() >= 400) wrong.push(`missing: ${r.url().slice(base.length)}`); });
  p.on('request', r => { if (r.url().startsWith(base)) seen.set(decodeURIComponent(r.url().slice(base.length).split(/[?#]/)[0]) || 'index.html', r.resourceType()); });
  p.on('request', r => { if (r.resourceType() === 'image') coming.add(r); });
  for (const end of ['requestfinished', 'requestfailed']) p.on(end, r => coming.delete(r));
  await p.addInitScript(() => {
    let total = 0, first = 0, last = 0; window.oaMoved = 0; window.oaWhat = [];
    new PerformanceObserver(list => { for (const e of list.getEntries()) if (!e.hadRecentInput) {
      if (e.startTime - last > 1000 || e.startTime - first > 5000) { total = 0; first = e.startTime; }
      last = e.startTime; total += e.value; window.oaMoved = Math.max(window.oaMoved, total);
      if (e.value > 0.02) window.oaWhat.push(e.sources.map(s => s.node && (s.node.id || s.node.className || s.node.nodeName)).join(', '));
    } }).observe({type: 'layout-shift', buffered: true});
  });
  // Data files arrive late, as on a phone network, so a page that jumps when they come is caught.
  await p.route('**/data/*.json*', async r => { await new Promise(d => setTimeout(d, 700)); await r.continue().catch(() => {}); });
  await p.goto(base + page, {waitUntil: 'load', timeout: 60000});
  await p.waitForLoadState('networkidle', {timeout: 30000}).catch(() => {});
  await p.waitForTimeout(500);
  // A lazy picture has no currentSrc until it has arrived. Read too early, it would be counted as one of the first pictures.
  let read;
  for (let i = 0; i < 100; i++) {
    if (!coming.size) { read = await look(p); if (!coming.size) break; }
    await p.waitForTimeout(100);
  }
  const {moved, what, later} = read || await look(p);
  // Pictures further down are fetched as a reader gets near them, at a distance the browser chooses.
  for (const url of later) if (url.startsWith(base)) seen.delete(decodeURIComponent(url.slice(base.length).split('?')[0]));
  const kb = [...seen.keys()].reduce((n, f) => n + weigh(f), 0) / 1024;
  const [big, name] = [...seen].filter(([, t]) => t === 'image').map(([f]) => [weigh(f) / 1024, f]).sort((a, b) => b[0] - a[0])[0] || [0, ''];
  if (moved > 0.1) wrong.push(`moves while loading: ${moved.toFixed(3)}, the limit is 0.1 (${what.join(' | ')})`);
  if (kb > limit) wrong.push(`${Math.round(kb)} KB without the pictures further down, the limit is ${limit}`);
  if (big > picture) wrong.push(`a picture of ${Math.round(big)} KB (${name}), the limit is ${picture}`);
  if (show) console.log(page.padEnd(42), `${Math.round(kb)} KB`.padStart(8), `picture ${Math.round(big)} KB`.padStart(16), `moves ${moved.toFixed(3)}`);
  for (const w of wrong) { failures.push(`${page}: ${w}`); console.log(`FAILED: ${page}: ${w}`); }
  await context.close();
}

// The first pages load data/events-list.json, a short form of the archive. What they draw from it must be word for word what the whole archive gives.
const vault = async p => {
  await p.waitForSelector('.record-card', {state: 'attached', timeout: 30000});
  const out = [];
  for (let i = 0; i < 40; i++) {
    out.push(await p.evaluate(() => ['#library-results', '#library-count', '#theme-list', '.filter-panel'].map(q => document.querySelector(q)?.innerHTML).join('\n')));
    const next = p.locator('#library-next'); if (await next.isDisabled()) break; await next.evaluate(e => e.click());
  }
  return out;
};
async function same(name, path, read) {
  const draw = async whole => {
    const context = await browser.newContext({viewport: {width: 1280, height: 800}}), p = await context.newPage();
    if (whole) await p.route('**/data/events-list.json*', r => r.fulfill({path: new URL('data/events.json', root).pathname, contentType: 'application/json'}));
    else await p.route('**/data/events.json*', r => r.abort());
    await p.goto(base + path); const text = await read(p); await context.close(); return text;
  };
  const [short, all] = await Promise.all([draw(false), draw(true)]);
  if (JSON.stringify(short) !== JSON.stringify(all)) failures.push(`${name}: the short list of records draws something else than the whole archive. Add what it lacks in scripts/build_events_list.py`);
  else console.log(`Passed: ${name} reads the same from the short list`);
}

// A record opened on the Atlas says that it is loading until its own file arrives, then shows its full text. The whole archive is never asked for.
async function lateRecord() {
  const context = await browser.newContext({viewport: {width: 1280, height: 800}}), p = await context.newPage(); let go; const gate = new Promise(r => { go = r; });
  let archive = 0; p.on('request', r => { if (/data\/events\.json/.test(r.url())) archive++; });
  await p.route('**/data/records/*.json*', async r => { await gate; await r.continue().catch(() => {}); });
  await p.goto(base + 'atlas.html');
  await p.waitForFunction(() => window.OAAtlas && document.querySelector('#oa-atlas-loading').hidden, null, {timeout: 60000});
  await p.evaluate(() => { location.hash = 'event=tulsa-race-massacre'; });
  await p.waitForFunction(() => /Loading this record/.test(document.querySelector('#story').textContent), null, {timeout: 20000});
  assert.match(await p.locator('#story').textContent(), /Tulsa/);
  go();
  await p.locator('#story #ack').click({timeout: 30000}); // this record has a content note first
  await p.waitForFunction(() => document.querySelector('#story').textContent.length > 3000 && !/Loading this record/.test(document.querySelector('#story').textContent), null, {timeout: 20000});
  if (archive) failures.push('atlas.html: asks for the whole archive to show one record');
  await context.close(); console.log('Passed: a record opened early on the Atlas fills in');
}

// A link to the themes ends at the themes, also when the records arrive before the page has finished going there.
async function toThemes() {
  for (const [wait, busy] of [[100, 60], [250, 0], [400, 0]]) {
    const context = await browser.newContext({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true}), p = await context.newPage();
    await p.addInitScript(busy => { const json = Response.prototype.json; Response.prototype.json = async function () { const v = await json.call(this), end = performance.now() + busy; while (performance.now() < end); return v; }; }, busy);
    await p.route('**/data/*.json*', async r => { await new Promise(d => setTimeout(d, wait)); await r.continue().catch(() => {}); });
    await p.goto(base + 'index.html#themes'); await p.waitForSelector('#theme-list a', {timeout: 30000}); await p.waitForSelector('.record-card', {state: 'attached', timeout: 30000});
    let top, still = 0; for (let i = 0; i < 60 && still < 5; i++) { const now = await p.evaluate(() => document.querySelector('#themes').getBoundingClientRect().top); still = now === top ? still + 1 : 0; top = now; await p.waitForTimeout(100); }
    if (Math.abs(top - 92) > 2) failures.push(`index.html#themes: ends with the themes at ${Math.round(top)} pixels from the top, not 92 (records after ${wait} ms)`);
    await context.close();
  }
  if (!failures.some(f => f.includes('ends with the themes'))) console.log('Passed: a link to the themes ends at the themes');
}

try {
  const queue = [...PAGES];
  await Promise.all(Array.from({length: 4}, async () => { while (queue.length) await visit(queue.shift()); }));
  if (!failures.length) console.log(`Passed: ${PAGES.length} pages are light, steady and complete`);
  await Promise.all([same('the Evidence Vault', 'index.html', vault), same('the Claims Observatory', 'index.html?category=claims', vault), same('Secrets Exposed', 'index.html?category=covert', vault)]);
  await lateRecord();
  await toThemes();
  assert.deepEqual(failures, [], 'speed');
} finally { await browser.close(); }
