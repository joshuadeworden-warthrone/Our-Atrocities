// Lessons: the globe holds only the lesson's stops, activities work, and the reader's filters come back.
// Serve the repo root first: python3 -m http.server 8765
import { chromium } from 'playwright';
const BASE = process.env.BASE || 'http://127.0.0.1:8765/';
const SHOTS = process.env.SHOTS || '';
let failed = 0;
const check = (ok, name, extra) => { if (!ok) failed++; console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok || extra === undefined ? '' : ' -> ' + JSON.stringify(extra))); };
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });

async function open(hash, viewport) {
  const ctx = await browser.newContext({ viewport });
  if (!SHOTS) await ctx.addInitScript(() => { window.requestAnimationFrame = f => setTimeout(() => f(performance.now()), 250); window.cancelAnimationFrame = clearTimeout; });
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(BASE + 'atlas.html' + hash);
  await page.waitForFunction(() => document.querySelector('#oa-atlas-status-text')?.textContent.match(/^\d+ records/), null, { timeout: 60000 });
  await page.waitForTimeout(1500);
  const p = { page, errors, name: viewport.width + 'px',
    phase: () => page.getAttribute('#tour', 'data-phase'),
    count: () => page.$eval('#oa-atlas-status-text', e => parseInt(e.textContent, 10)),
    next: async () => { await page.$eval('#tour-next', b => b.click()); await page.waitForTimeout(80); },
    shot: async n => { if (SHOTS) { await page.waitForTimeout(3500); await page.screenshot({ path: `${SHOTS}/${n}-${viewport.width}.png` }); } } };
  return p;
}
async function solveOrder(page) {
  await page.evaluate(() => {
    // Selection sort through the real arrow buttons, using the years in the archive's own dates.
    const years = window.__years;
    for (let guard = 0; guard < 60; guard++) {
      const li = [...document.querySelectorAll('.lab-order li')], y = li.map(x => years[x.dataset.id]);
      const k = y.findIndex((v, i) => i && v < y[i - 1]); if (k < 1) break;
      li[k].querySelector('[data-move="-1"]').click();
    }
    document.querySelector('[data-check]').click();
  });
}

async function fullLesson(viewport) {
  const p = await open('#from=1950&to=1975', viewport), { page } = p;
  const before = await p.count(), hash = await page.evaluate(() => location.hash);
  await page.evaluate(async () => {
    const y = {}, get = async f => { const d = await (await fetch('data/' + f)).json(); return Array.isArray(d) ? d : d.events; };
    for (const f of ['events.json', 'expansion.json', 'good.json']) for (const e of await get(f)) y[e.id] = parseInt(e.date.start, 10);
    window.__years = y;
  });
  await page.click('#discover-journeys'); await page.click('[data-jo-tab=lesson]');
  await page.click('[data-journey="lesson:native-nations"]'); await page.click('#journeys [data-jo=go]'); await page.waitForTimeout(400);
  const T = n => `${p.name}: ${n}`;
  check(await p.count() === 11, T('map holds only the 11 lesson stops'), await p.count());
  await p.shot('intro');
  await p.next(); await page.waitForTimeout(2500);   // let the camera settle before clicking the globe
  check(await p.phase() === 'find', T('first stop asks the reader to find it'), await p.phase());
  check(await p.count() === 10, T('the answer is hidden while finding'), await p.count());
  await p.shot('find');
  const at = viewport.width > 700 ? [viewport.width / 2 + 60, 330] : [viewport.width / 2, 300];
  await page.mouse.click(...at);
  await page.waitForFunction(() => /miles/.test(document.getElementById('tour-body').textContent), null, { timeout: 15000 }).catch(() => {});
  check(/miles/.test(await page.textContent('#tour-body')), T('a tap drops a pin and gives the distance'), await page.textContent('#tour-body'));
  check(await p.count() === 11, T('the stop appears after the pin'));
  await p.shot('pin');
  await p.next();
  check(await p.phase() === 'read' && await page.locator('#lab-after .quiz').count() === 1, T('reading has its question'));
  const box = await page.evaluate(() => { const r = document.getElementById('tour-next').getBoundingClientRect(); return { b: r.bottom, t: r.top, h: innerHeight }; });
  check(box.b <= box.h && box.t > 0, T('Next stays on screen'), box);
  await p.shot('read');
  await p.next();
  check(await p.phase() === 'guess', T('second stop opens with a first guess'));
  await page.click('#lab-guess [data-opt="0"]');
  check(await page.locator('#lab-guess .feedback').count() === 1, T('a guess gets feedback'));
  await p.shot('guess');
  await p.next();
  check(await page.locator('.lab-deeper details').count() >= 1, T('Dig deeper is offered'));
  await p.next(); await p.next();
  check(await p.phase() === 'check', T('chapter ends in a checkpoint'), await p.phase());
  await p.shot('check');
  if (viewport.width > 700) {
    const first = () => page.$eval('.lab-order li', e => e.dataset.id), id = await first();
    const a = await page.locator('.lab-grip').first().boundingBox(), b = await page.locator('.lab-order li').nth(1).boundingBox();
    await page.mouse.move(a.x + 5, a.y + 10); await page.mouse.down(); await page.mouse.move(b.x + 5, b.y + b.height - 4, { steps: 6 }); await page.mouse.up();
    check(await first() !== id, T('rows can be dragged'));
  }
  await solveOrder(page);
  check(await page.locator('.lab-order li small').count() >= 3, T('a right order is confirmed with dates'));
  if (await page.locator('[data-pick]').count()) { await page.locator('[data-pick]').first().click(); check(/From:/.test(await page.textContent('#tour-body')), T('Who said it names the source')); }
  await p.shot('checked');
  let steps = 0;
  while (await p.phase() !== 'end' && steps++ < 60) await p.next();
  check(await p.phase() === 'end', T('the lesson reaches its end'), await p.phase());
  check(await page.locator('.node-anchor.active').count() === 0, T('no marker is left highlighted'));
  await page.waitForSelector('.lab-web-stage');
  const lessonWeb = await page.evaluate(async () => (await (await fetch('data/lesson-web-links.json')).json())['native-nations']);
  const tapped = l => page.evaluate(([a, b]) => { document.querySelector(`[data-lab-point="${a}"]`).click(); document.querySelector(`[data-lab-point="${b}"]`).click(); }, [l.a, l.b]);
  const apart = lessonWeb.points.map((_, b) => ({ a: 0, b })).slice(1).find(q => !lessonWeb.links.some(l => (l.a === q.a && l.b === q.b) || (l.a === q.b && l.b === q.a)));
  if (apart) { await tapped(apart); check(/no direct documented link/.test(await page.textContent('.lab-web')), T('two points with no link say so')); }
  for (const l of lessonWeb.links) await tapped(l);
  check(/You found every link/.test(await page.textContent('.lab-web')) && await page.locator('.lab-web-list li a').count() === lessonWeb.links.length, T('the student can build the whole web, each link with its evidence'));
  await p.shot('end');
  if (await page.locator('#lab-retry-go').count()) { await page.click('#lab-retry-go'); check(await page.locator('#lab-retry .quiz').count() >= 1, T('missed questions can be tried again')); }
  await page.evaluate(() => document.getElementById('tour-exit').click()); await page.waitForTimeout(400);
  check(await p.count() === before && await page.evaluate(() => location.hash) === hash, T("the reader's own filters come back"), [before, await p.count(), await page.evaluate(() => location.hash)]);
  check(await page.locator('[data-stop].node-anchor').count() === 0, T('stop numbers are cleared'));
  check(!p.errors.length, T('no page errors'), p.errors); await page.context().close();
}

async function linkAndReadOnly() {
  const p = await open('#lesson=genocide-law', { width: 1100, height: 760 }), { page } = p, T = n => 'link: ' + n;
  check(await page.isVisible('#tour') && await p.count() === 17, T('a lesson link opens the lesson, lesson-only stops included'), await p.count());
  await page.check('[name="lab-mode"][value="read"]'); await p.next();
  check(await p.phase() === 'read' && await page.locator('#tour .quiz').count() === 0, T('read only skips the activities'), await p.phase());
  await page.click('#tour-all'); await page.waitForTimeout(300);
  check(await p.count() > 17, T('other events can be shown'));
  await page.click('#tour-all'); await page.waitForTimeout(300);
  check(await p.count() === 17, T('and hidden again'));
  await page.evaluate(() => document.getElementById('oa-atlas-status-open').click()); await page.waitForSelector('#oa-atlas-list-body [data-record]'); await page.waitForTimeout(400);
  check(await page.locator('#oa-atlas-list-body [data-record]').count() === 17, T('the list of records shows the same stops'));
  await page.locator('[data-record^="stop-genocide-law-"]').first().click(); await page.waitForTimeout(300);
  check(/Stop \d+ of 17/.test(await page.textContent('#tour-step')) && !/Stop 1 of/.test(await page.textContent('#tour-step')), T('choosing a stop goes to it'), await page.textContent('#tour-step'));
  check(!p.errors.length, T('no page errors'), p.errors); await page.context().close();
}
await Promise.all([fullLesson({ width: 1280, height: 800 }), fullLesson({ width: 390, height: 844 }), linkAndReadOnly()]);
await browser.close();
console.log(failed ? `${failed} failed` : 'All lesson checks passed'); process.exit(failed ? 1 : 0);
