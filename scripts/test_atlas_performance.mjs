// How quickly the Atlas can be used, how fast a filter answers, how smoothly the Earth turns and how much memory it keeps.
// Prints the figures, and fails only where something is broken or many times slower than it should be: GitHub's machines have
// no graphics card, so their frame rate says little about a phone. Usage: node scripts/test_atlas_performance.mjs [desk|phone] [--report]
import { chromium } from 'playwright';
const base = process.env.OA_BASE || 'http://127.0.0.1:8765/', only = ['desk', 'phone'].find(k => process.argv.includes(k)), report = process.argv.includes('--report');
const LIMIT = { desk: { ready: 9000, first: 9000, filter: 60, place: 60 }, phone: { ready: 25000, first: 25000, filter: 250, place: 250 } };
let failed = 0; const ok = (yes, says) => { if (!yes) { failed++; console.log('  FAILED: ' + says); } };
async function measure(kind) {
  const phone = kind === 'phone', browser = await chromium.launch({ executablePath: process.env.OA_CHROMIUM || undefined, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--js-flags=--expose-gc'] });
  const page = await browser.newPage({ viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 800 }, isMobile: phone, hasTouch: phone, locale: 'en-US' }), cdp = await page.context().newCDPSession(page), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  if (phone) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await cdp.send('Performance.enable');
  const memory = async () => { await page.evaluate(() => window.gc()); const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x => [x.name, x.value])); return { nodes: m.Nodes, mb: +(m.JSHeapUsedSize / 1048576).toFixed(1), listeners: m.JSEventListeners }; };
  await page.goto(base + 'atlas.html');
  await page.waitForFunction(() => window.OAAtlas && document.querySelector('#oa-atlas-loading').hidden, null, { timeout: 60000 });
  const out = { ready: Math.round(await page.evaluate(() => performance.now())) };
  const clean = await page.evaluate(() => document.querySelectorAll('#globe .node-anchor, #globe .oa-cluster-anchor').length);
  // First interaction: a country can be opened, and its profile is there.
  await page.waitForFunction(() => window.OurAtrocities.openPlace('Chile'), null, { timeout: 30000, polling: 50 });
  out.first = Math.round(await page.evaluate(() => performance.now()));
  await page.evaluate(() => document.querySelector('#story .close').click());
  out.atRest = { ...await memory(), markers: clean };
  Object.assign(out, await page.evaluate(async () => {
    const mid = a => +a.sort((x, y) => x - y)[a.length >> 1].toFixed(1), wait = ms => new Promise(r => setTimeout(r, ms)), o = {}, $ = s => document.querySelector(s);
    const shown = () => +$('#research-n').textContent.replace(/\D/g, '');
    const everything = async () => { $('[data-hint=records]').click(); for (let i = 0; i < 200 && !$('#research-now [data-do=all]'); i++) await wait(50); $('#research-now [data-do=all]').click(); $('#close-filters').click(); }, filters = () => { $('#toggle-filters').click(); $('#research-tab-filters').click(); };
    await everything(); await wait(600);
    // One filter after another, with every count beside every other choice drawn again.
    filters(); for (let i = 0; i < 200 && !$('[data-k=region]'); i++) await wait(50);
    const pick = (k, v) => { const b = $(`[data-k="${k}"][data-v="${v}"]`), s = performance.now(); b.click(); return performance.now() - s; }, times = [], back = [];
    const all = shown(); for (const r of ['Europe', 'South America', 'Sub-Saharan Africa', 'South Asia', 'North America']) if ($(`[data-k="region"][data-v="${r}"]`)) { times.push(pick('region', r)); await wait(120); }
    o.narrowed = shown() < all;
    while ($('[data-do=undo]') && back.length < times.length) { const s = performance.now(); $('[data-do=undo]').click(); back.push(performance.now() - s); await wait(120); }
    o.undone = shown() === all; o.filter = mid(times); o.undo = mid(back);
    // 3D and 2D stand on the same records.
    pick('region', 'Europe'); await wait(200); const n = shown(), hash = location.hash; $('#close-filters').click(); $('[data-view=map]').click(); await wait(900);
    $('#oa-show-all').click(); await wait(400);   // single records in place of totals
    const groups = Array.from(document.querySelectorAll('#oa-map-svg [data-cluster]')), flat = groups.reduce((t, b) => t + +b.dataset.clusterSize, 0) + document.querySelectorAll('#oa-map-svg [role=button]:not([data-cluster])').length;
    o.shared = { n, flat, same: location.hash.replace(/&?(view=map|show=totals)/g, '') === hash.replace(/&?(view=map|show=totals)/g, '') && window.OAAtlas.mode() === 'map' };
    $('[data-view=globe]').click(); filters(); await wait(200); $('#research-body [data-do=clear]').click(); await wait(200); $('#close-filters').click(); await everything(); await wait(300); $('#oa-show-all').click(); await wait(500);
    // The timeline moved step by step: how many markers have to be made again.
    $('#discover-period').click(); const t = $('#t-from'), step = v => { t.value = v; const s = performance.now(); t.dispatchEvent(new Event('input')); return performance.now() - s; }, slide = [];
    const seen = new WeakSet(); let made = 0; document.querySelectorAll('#globe .node-anchor, #globe .oa-cluster-anchor').forEach(e => seen.add(e));
    new MutationObserver(l => l.forEach(x => x.addedNodes.forEach(e => { if (e.classList && (e.classList.contains('node-anchor') || e.classList.contains('oa-cluster-anchor')) && !seen.has(e)) { seen.add(e); made++; } }))).observe($('#globe'), { childList: true, subtree: true });
    for (let pass = 0; pass < 2; pass++) { if (pass) o.firstPass = made, made = 0; for (let i = 0; i < 12; i++) { slide.push(step(500 + (pass ? 11 - i : i) * 8)); await new Promise(r => requestAnimationFrame(r)); } await wait(200); }
    o.madeAgain = made; o.slide = mid(slide); $('#t-close').click();
    const places = []; for (const c of ['China', 'France', 'Brazil', 'United States', 'India', 'Germany', 'Iraq']) { const s = performance.now(); window.OurAtrocities.openPlace(c); places.push(performance.now() - s); } o.place = mid(places); $('#story .close').click();
    // Frames while the Earth turns, and none drawn while a panel covers it.
    await wait(1500); const cv = $('#globe canvas'); o.fullWidth = Math.floor(innerWidth * Math.min(devicePixelRatio, innerWidth <= 700 ? 1.5 : 2)); const draw = cv.getContext('webgl2') || cv.getContext('webgl'), real = draw.clear.bind(draw); let frames = 0; draw.clear = m => { frames++; return real(m); };
    const rate = async ms => { frames = 0; const s = performance.now(); await wait(ms); return +(frames / (performance.now() - s) * 1000).toFixed(1); };
    const turn = $('[data-map-action=rotate]'); turn.click(); await wait(2500); o.fps = await rate(3000); o.width = cv.width; turn.click(); for (let i = 0; i < 60 && cv.width !== o.fullWidth; i++) await wait(200); o.stillWidth = cv.width;
    $('#open-about').click(); await wait(1200); o.covered = await rate(1000); $('#about-start').click();
    // Without a graphics card one frame can take longer than a second: wait for the first one.
    frames = 0; for (let i = 0; i < 100 && !frames; i++) await wait(150); o.uncovered = frames;
    return o;
  }));
  out.afterwards = await memory(); await browser.close();
  const L = LIMIT[kind];
  console.log(`${kind}: ready ${out.ready} ms, first country ${out.first} ms, filter ${out.filter} ms, undo ${out.undo} ms, timeline step ${out.slide} ms, country profile ${out.place} ms, ${out.fps} frames a second (${out.width} of ${out.stillWidth} pixels wide while turning)`);
  console.log(`  at rest ${JSON.stringify(out.atRest)}, afterwards ${JSON.stringify(out.afterwards)}, markers made ${out.firstPass}, made again on the way back ${out.madeAgain}`);
  if (report) console.log(JSON.stringify(out));
  ok(!errors.length, 'errors on the page: ' + errors.join('; '));
  for (const k of Object.keys(L)) ok(out[k] < L[k], `${k} took ${out[k]} ms, more than ${L[k]}`);
  ok(out.atRest.markers === 0, 'a clean Earth has no markers, found ' + out.atRest.markers);
  ok(out.narrowed && out.undone, 'filters narrow the records and undo brings them back');
  ok(out.shared.same && out.shared.n > 0 && out.shared.flat === out.shared.n, '3D and 2D share one filter state: ' + JSON.stringify(out.shared));
  ok(out.madeAgain <= out.firstPass * .5, `markers are used again: ${out.madeAgain} of ${out.firstPass} were made a second time`);
  ok(out.covered === 0 && out.uncovered > 0, `drawing stops behind a panel and goes on after it: ${out.covered}, ${out.uncovered}`);
  ok(out.stillWidth === out.fullWidth, 'sharp again when it stands still');
  ok(out.afterwards.mb < out.atRest.mb + 60, `memory grew from ${out.atRest.mb} to ${out.afterwards.mb} MB`);
}
await Promise.all((only ? [only] : ['desk', 'phone']).map(measure));   // alone for figures to compare
if (failed) process.exit(1); console.log('The Atlas answers in time.');
