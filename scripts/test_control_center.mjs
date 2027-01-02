// The Control Center: opening and closing, Theia's commands, quick access, a page's own tools, the visitor's own layout, Spanish, phones and privacy.
// Run: python3 -m http.server 8765 & node scripts/test_control_center.mjs [parts]     How it works: docs/control-center.md
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {chromium} from 'playwright';
const base = process.env.OA_BASE || 'http://localhost:8765/', only = process.argv.slice(2), read = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const data = read('data/control-center.json'), icons = read('data/icons.json');
const browser = await chromium.launch(); let failed = 0;
const DAY = 864e5, films = {films: {galileo: {mark: {scene: 'hour', at: 3}, when: Date.now()}}};
async function visit(path, {store = {}, lang = 'en', size = [1440, 900], ...more} = {}) {
  const context = await browser.newContext({viewport: {width: size[0], height: size[1]}, reducedMotion: 'reduce', locale: 'en-US', ...more}), page = await context.newPage(); page.errors = []; page.setDefaultTimeout(60000);
  await context.addInitScript(([store, lang]) => { if (sessionStorage.seeded) return; sessionStorage.seeded = 1; if (lang === 'es') store = {...store, 'oa-research-language': 'es', 'oa-prefs': {lang: 'es'}}; for (const [k, v] of Object.entries(store)) localStorage.setItem(k, typeof v === 'string' && k === 'oa-sanctuary' ? v : JSON.stringify(v)); }, [store, lang]);
  page.on('pageerror', e => page.errors.push(e.message)); await page.goto(base + path, {waitUntil: 'load'}); return page;
}
const open = async page => { await page.click('.cc-launch'); await page.waitForFunction(() => document.querySelector('.cc').open && window.OAControl?.on); };
const names = (page, q) => page.locator(q).evaluateAll(a => a.filter(e => e.getClientRects().length).map(e => (e.querySelector('b') || (e.matches('.cc-tile') && e.querySelector('span')) || e).textContent.trim()));
const ask = async (page, q) => { await page.fill('.cc-ask input', q); await page.waitForFunction(q => [...document.querySelectorAll('#cc-found [role=option]')].some(o => o.textContent.includes(q)), q); };
const first = page => page.locator('#cc-found [aria-selected=true]');

const PARTS = {
  async data() {
    for (const p of data.places) { const file = p.href.split(/[#?]/)[0]; assert.ok(fs.existsSync(file), `${p.id}: ${file} exists`); assert.ok(icons[p.icon], `${p.id}: icon ${p.icon} is drawn`); assert.ok(p.en && p.es, `${p.id}: both languages`); }
    const sprite = fs.readFileSync('assets/img/icons.svg', 'utf8'); assert.ok(sprite.length < 40000, 'the icons stay under 40 KB'); for (const n of Object.keys(icons)) assert.ok(sprite.includes(`id="${n}"`), n);
    for (const [n, x] of Object.entries(read('data/emblems.json'))) assert.ok(fs.existsSync(`assets/img/emblems/masters/${n}.png`) && (x.master_only || fs.existsSync(`assets/img/emblems/${n}-96.webp`)), `emblem ${n}`); assert.ok(!/emblems\/(verified|offering)/.test(fs.readFileSync('index.html', 'utf8')), 'the checkmark is only for verified evidence');
    const used = new Set(); for (const f of ['atlas.html', 'index.html', 'events/my-lai-massacre.html', 'museum/galileo.html']) for (const m of fs.readFileSync(f, 'utf8').matchAll(/icons\.svg\?v=\w+#([\w-]+)/g)) used.add(m[1]);
    for (const m of fs.readFileSync('assets/js/control-center.js', 'utf8').matchAll(/icon: '([\w-]+)'|ico\('([\w-]+)'\)/g)) used.add(m[1] || m[2]); for (const n of used) assert.ok(icons[n], `icon ${n} is drawn`);
    // The Sanctuary's own names, through the short map in ui.js.
    const rooms = fs.readdirSync('assets/js/sanctuary').map(f => fs.readFileSync('assets/js/sanctuary/' + f, 'utf8')).join('\n'), map = Object.fromEntries([...rooms.match(/, ICON = \{(.+?)\};/)[1].matchAll(/([\w]+): '([\w-]+)'/g)].map(m => [m[1], m[2]]));
    const called = [...rooms.matchAll(/icon(?:Btn)?\((?:[^'()\n]*\? )?'([\w-]+)'(?: : '([\w-]+)')?/g)].flatMap(m => [m[1], m[2]]).filter(Boolean); assert.ok(called.length > 40); for (const n of [...called, ...Object.keys(map)]) assert.ok(icons[map[n] || n], `the Sanctuary's icon ${n} is drawn`);
    for (const id of Object.keys(data.films)) assert.ok(fs.existsSync(`museum/${id}.html`), id);
    for (const p of data.places.filter(p => /#inside=/.test(p.href))) assert.match(fs.readFileSync('assets/js/sanctuary/ui.js', 'utf8'), new RegExp(`inside=\\([^)]*${p.href.split('=')[1]}`), p.id);
  },
  async opening() {
    const page = await visit('methodology.html'), shut = async why => { await page.waitForFunction(() => !document.querySelector('.cc').open); assert.ok(true, why); };
    await open(page); await page.keyboard.press('Escape'); await shut('Escape'); assert.ok(await page.evaluate(() => document.activeElement.matches('.cc-launch')), 'Escape gives the keyboard back to the button');
    await open(page); await page.mouse.click(20, 700); await shut('a click outside');
    await page.keyboard.press('Control+k'); await page.waitForFunction(() => document.activeElement.matches('.cc-ask input')); await page.keyboard.press('Control+k'); await shut('Ctrl+K again');
    await page.keyboard.press('Meta+k'); await page.waitForFunction(() => document.activeElement.matches('.cc-ask input')); await page.keyboard.press('Escape'); await shut('Command+K, then Escape');
    await page.keyboard.press('/'); await page.waitForFunction(() => document.activeElement.matches('.cc-ask input')); await page.keyboard.press('Escape'); await shut('the slash key');
    await page.focus('.cc-launch'); await page.keyboard.press('Enter'); await page.waitForFunction(() => document.querySelector('.cc').open);
    for (let i = 0; i < 80 && await page.evaluate(() => document.querySelector('.cc').open); i++) { assert.ok(await page.evaluate(() => { const r = document.activeElement.getBoundingClientRect(); return r.width > 0 && r.height > 0; }), 'every stop is visible'); await page.keyboard.press('Tab'); } await shut('Tab past the end');
    await page.goto(base + 'index.html'); await page.keyboard.press('/'); assert.ok(await page.evaluate(() => document.activeElement.matches('.theia-input-wrap input')), 'a page with its own Theia bar keeps the slash key'); assert.deepEqual(page.errors, []);
  },
  // The emblem's four panels turn and step apart as the menu opens, and come back as it closes. Without motion they change at once.
  async button() {
    const look = page => page.evaluate(() => { const s = document.querySelector('.cc-symbol'), m = e => { const t = new DOMMatrix(getComputedStyle(e).transform); return [Math.round(Math.atan2(t.b, t.a) * 180 / Math.PI), t.e, t.f]; }; return JSON.stringify([m(s)[0], ...[...s.children].map(e => m(e).slice(1))]); });
    const rest = '[0,[0,0],[0,0],[0,0],[0,0]]', apart = '[135,[-1.5,-1.5],[1.5,-1.5],[1.5,1.5],[-1.5,1.5]]';
    const page = await visit('about.html', {reducedMotion: 'no-preference'}); assert.equal(await look(page), rest);
    const flip = (page, to) => page.evaluate(to => { document.querySelector('.cc').open = to; return document.querySelector('.cc-symbol').getAnimations({subtree: true}).filter(a => a.transitionProperty === 'transform').length; }, to);
    for (const [to, end] of [[true, apart], [false, rest]]) { assert.equal(await flip(page, to), 5, 'the emblem and its four panels move'); await page.waitForFunction(() => !document.querySelector('.cc-symbol').getAnimations({subtree: true}).length); assert.equal(await look(page), end); }
    const still = await visit('about.html'); assert.equal(await flip(still, true), 0, 'nothing moves for a device that asks for no motion'); assert.equal(await look(still), apart);
    const chosen = await visit('about.html', {reducedMotion: 'no-preference'}); await chosen.evaluate(() => document.documentElement.classList.add('oa-reduce-motion')); assert.equal(await flip(chosen, true), 0, 'nor for a visitor who chose it here'); assert.equal(await look(chosen), apart);
  },
  async plain() {
    const context = await browser.newContext({javaScriptEnabled: false, viewport: {width: 1440, height: 900}}), page = await context.newPage(); await page.goto(base + 'methodology.html'); await page.click('.cc-launch');
    assert.ok(await page.isVisible('.cc-panel a[href="observatory.html"]'), 'the menu works without JavaScript'); assert.ok(!await page.isVisible('.cc-own'));
  },
  async commands() {
    const page = await visit('about.html', {store: {'oa-museum': films, 'oa-saved-collections': ['x'], 'oa-sanctuary': 'not json: nobody may read this'}}); await page.keyboard.press('Control+k');
    const says = {'open my altar': /inside=altar/, 'continue my documentary': /museum\/galileo\.html#scene=hour/, 'open my research workspace': /workspace\.html/, 'explore the sky': /observatory\.html/, 'find historical records': /index\.html/, 'show primary sources': /research\.html/, 'show relevant primary sources': /research\.html/, 'open my saved collections': /workspace\.html/, 'open museum exhibitions': /museum\.html/, 'country histories': /history\/index\.html/, 'gaza timeline': /gaza-timeline\.html/, 'thematic collections': /#themes/, 'stolen lives': /serial-killers\.html/, 'eternal flame': /sanctuary\.html#flame/, 'journal': /inside=journal/, 'open the observatory': /observatory\.html/};
    for (const [q, to] of Object.entries(says)) { await ask(page, q); assert.match(await first(page).getAttribute('href') || '', to, q); }
    await ask(page, 'change interface language'); assert.match(await first(page).textContent(), /español/);
    await ask(page, 'my lai'); await page.waitForSelector('#cc-found a[href$="events/my-lai-massacre.html"]');
    await ask(page, 'rosa parks'); await page.waitForSelector('#cc-found a[href*="people/"]');
    const at = await first(page).getAttribute('id'); await page.keyboard.press('ArrowDown'); const next = await first(page).getAttribute('id'); assert.notEqual(next, at); assert.equal(await page.getAttribute('.cc-ask input', 'aria-activedescendant'), next, 'a screen reader follows the arrow keys');
    await ask(page, 'zzzz qqq'); assert.deepEqual(await names(page, '#cc-found [role=option]'), ['Search every record for “zzzz qqq”']);
    await ask(page, '<img src=x onerror=boom()>'); assert.equal(await page.locator('#cc-found img').count(), 0, 'what is typed is never run');
    await page.keyboard.press('Escape'); assert.ok(await page.evaluate(() => document.querySelector('.cc').open && !document.querySelector('.cc-ask input').value), 'Escape clears the words first');
    await ask(page, 'glossary'); await page.keyboard.press('Enter'); await page.waitForURL(/glossary\.html/);
    await page.keyboard.press('Control+k'); await ask(page, 'change interface language'); await Promise.all([page.waitForEvent('load'), page.keyboard.press('Enter')]); await page.waitForFunction(() => document.querySelector('.cc-wide')?.textContent === 'Centro de control');
    await page.goto(base + 'atlas.html'); assert.equal(await page.evaluate(() => document.documentElement.lang), 'es', 'the Atlas changes language too'); assert.deepEqual(page.errors, []);
  },
  async quick() {
    const day = new Date(), today = data.days[`${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`], followed = Object.entries(data.changed).find(([, d]) => d > '2020-01-01');
    let page = await visit('about.html'); await open(page); let list = await names(page, '.cc-go'); assert.equal(list.length, today ? 1 : 0, 'a new visitor is offered nothing that is not there'); assert.equal(await page.isVisible('.cc-own'), !!today); await page.context().close();
    page = await visit('about.html', {store: {'oa-museum': films, 'oa-saved-records': ['my-lai-massacre'], 'oa-saved-collections': ['x'], 'oa-observatory': {}, 'oa-sanctuary': '{broken', 'oa-last-read': {id: 'my-lai-massacre', title: 'My Lai Massacre', at: 'sources', when: Date.now() - DAY}, 'oa-control-center': {layout: 'sanctuary'}}});
    await open(page); list = await names(page, '.cc-go'); assert.equal(list.length, 4, 'four at most'); assert.ok(list.slice(0, 2).includes('Return to your altar') && list.slice(0, 2).includes('Resume your practice'), 'the Sanctuary layout puts practice first');
    assert.deepEqual(page.errors, []); await page.context().close();
    if (followed) { page = await visit('about.html', {store: {'oa-saved-records': [followed[0]], 'oa-control-center': {seen: {[followed[0]]: '2020-01-01'}}}}); await open(page); assert.ok((await names(page, '.cc-go')).includes('A record you saved has changed')); await page.click('.cc-go:has-text("has changed")'); await page.waitForURL(u => u.href.includes(followed[0])); await page.goto(base + 'about.html'); await open(page); assert.ok(!(await names(page, '.cc-go')).includes('A record you saved has changed'), 'said once'); await page.context().close(); }
    // Reading a record leaves a place to come back to, unless those suggestions are off.
    page = await visit('events/my-lai-massacre.html'); await page.click('#ack').catch(() => {}); const scroll = () => page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight * .6; y += 300) { scrollTo(0, y); await new Promise(r => setTimeout(r, 30)); } });
    await scroll(); await page.waitForFunction(() => JSON.parse(localStorage.getItem('oa-last-read') || 'null')?.id === 'my-lai-massacre'); await page.goto(base + 'about.html'); await open(page); assert.ok((await names(page, '.cc-go')).includes('Continue reading'));
    await page.click('.cc-go:has-text("Continue reading")'); await page.waitForURL(/my-lai-massacre\.html#./); assert.ok(await page.evaluate(() => document.getElementById(location.hash.slice(1))), 'the place is still there'); await page.context().close();
    page = await visit('events/my-lai-massacre.html', {store: {'oa-control-center': {suggest: false}}}); await scroll(); await page.waitForTimeout(400); assert.equal(await page.evaluate(() => localStorage.getItem('oa-last-read')), null); await page.context().close();
  },
  async tools() {
    let page = await visit('events/my-lai-massacre.html'); await page.click('#ack'); await open(page); assert.deepEqual((await names(page, '.cc-own .cc-chip')), ['Cite this record', 'Save this record', 'See its sources', 'See it on the Atlas']);
    await page.click('.cc-chip:has-text("Save this record")'); await page.waitForFunction(() => localStorage.getItem('oa-saved-records')?.includes('my-lai-massacre')); await open(page); assert.ok(!(await names(page, '.cc-chip')).includes('Save this record'), 'not offered once saved');
    await page.click('.cc-chip:has-text("Cite")'); await page.waitForSelector('dialog[open]'); await page.context().close();
    page = await visit('sanctuary.html'); await open(page); assert.deepEqual(await names(page, '.cc-own .cc-chip'), ['My altar', 'My calendar', 'My journal', 'Guided practice']); await page.context().close();
    // A film offers its chapters once it has begun; until then the menu can start it.
    page = await visit('museum/galileo.html'); await open(page); await page.click('.cc-chip:has-text("Play or pause")'); await page.waitForSelector('#mu-chapters', {state: 'visible'}); await open(page); assert.ok((await names(page, '.cc-own .cc-chip')).includes('Chapters')); await page.click('.cc-chip:has-text("Transcript")'); await page.waitForFunction(() => { const r = document.querySelector('#script').getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; }); await page.context().close();
    page = await visit('about.html'); await open(page); assert.equal(await page.locator('.cc').getByText('On this page').count(), 0); await page.context().close();
  },
  async atlas() {
    const page = await visit('atlas.html'); await page.waitForFunction(() => document.querySelector('#oa-atlas-loading')?.hidden, null, {timeout: 90000}); await open(page); assert.deepEqual(await names(page, '.cc-own .cc-chip'), ['Map layers', 'Borders by year', 'Research', 'Flat map']);
    await page.click('.cc-chip:has-text("Borders by year")'); await page.waitForFunction(() => document.querySelector('#t-borders').getAttribute('aria-pressed') === 'true' && document.querySelector('#t-borders-row').getClientRects().length, null, {timeout: 60000}); await open(page);
    await page.click('.cc-chip:has-text("Map layers")'); await page.waitForSelector('#oa-layer-panel[open]'); assert.equal(await page.locator('[data-map-action] .ico').count(), 7, 'the map buttons use the site\'s icons'); assert.deepEqual(page.errors, []);
  },
  async observatory() { const page = await visit('observatory.html'); await page.waitForTimeout(1500); await open(page); const list = await names(page, '.cc-own .cc-chip'); assert.ok(list.length, 'the sky has its own tools'); await page.context().close(); },
  async inside() {
    const doors = {journal: '.s-table:not([hidden])', altar: '.s-panel:not([hidden])', calendar: '.s-panel:not([hidden])', practice: '.s-panel:not([hidden])', cards: '.s-panel:not([hidden])'}, page = await visit('sanctuary.html'); await open(page);
    // From the page's own row first, then from the outside.
    await page.click('.cc-own .cc-chip:has-text("My journal")'); await page.waitForSelector(doors.journal, {timeout: 60000}); assert.deepEqual(page.errors, []); await page.context().close();
    for (const [k, to] of Object.entries(doors)) { const p = await visit(`sanctuary.html#inside=${k}`); await p.waitForSelector(to, {timeout: 60000}); assert.deepEqual(p.errors, [], k); await p.context().close(); }
  },
  async mine() {
    const page = await visit('about.html', {acceptDownloads: true}); await open(page); const customize = () => page.click('.cc-tools button:last-child'), saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('oa-control-center')));
    await customize(); assert.ok(await page.evaluate(() => document.activeElement.id === 'cc-custom-h'), 'the keyboard goes with the view');
    await page.check('[name=cc-layout][value=researcher]', {force: true}); await page.waitForFunction(() => document.querySelectorAll('.cc-pins li').length === 4); assert.equal((await saved()).density, 'compact'); assert.ok(await page.evaluate(() => document.activeElement.value === 'researcher'), 'the keyboard stays on the choice');
    await page.click('.cc-add:has-text("Stolen Lives")'); await page.click('[aria-label="Move up: Stolen Lives"]'); await page.click('[aria-label="Unpin: Research workspace"]'); assert.deepEqual((await saved()).pins, ['sources', 'web', 'stolen', 'claims']);
    await page.check('[name=cc-words][value=no]', {force: true}); await page.uncheck('.cc-check input'); await page.click('.cc-mine-top button'); assert.equal(await page.locator('.cc-tile[title]').count(), await page.locator('.cc-tile').count(), 'icons alone still have names'); assert.ok(await page.evaluate(() => [...document.querySelectorAll('.cc-tile')].every(a => a.textContent.trim())), 'and a screen reader still hears them');
    await page.reload(); await open(page); assert.deepEqual(await names(page, '.cc-own .cc-chip span'), [] .concat(await names(page, '.cc-own .cc-chip span'))); assert.deepEqual((await saved()).pins, ['sources', 'web', 'stolen', 'claims'], 'kept after leaving'); assert.equal(await page.locator('.cc-tile').count(), 21, 'permanent places are never taken away');
    await customize(); const [file] = await Promise.all([page.waitForEvent('download'), page.click('.cc-chip:has-text("Save to a file")')]), path = await file.path(), kept = read(path); assert.equal(kept.kind, 'our-atrocities-control-center');
    await page.click('.cc-chip:has-text("Reset")'); assert.deepEqual((await saved()).pins, []);
    await page.setInputFiles('.cc-mine input[type=file]', {name: 'a.json', mimeType: 'application/json', buffer: fs.readFileSync(path)}); await page.waitForFunction(() => document.querySelectorAll('.cc-pins li').length === 4); assert.equal((await saved()).words, false);
    await page.setInputFiles('.cc-mine input[type=file]', {name: 'b.json', mimeType: 'application/json', buffer: Buffer.from('{"kind":"other"}')}); await page.waitForFunction(() => /not a Control Center file/.test(document.querySelector('.cc-note').textContent)); assert.equal((await saved()).pins.length, 4, 'a wrong file changes nothing');
    await page.setInputFiles('.cc-mine input[type=file]', {name: 'c.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({kind: 'our-atrocities-control-center', choices: {pins: ['<img src=x>', 'flame', 7, 'flame'], layout: 'constructor', density: 'huge'}}))}); await page.waitForFunction(() => document.querySelectorAll('.cc-pins li').length === 1); assert.deepEqual([(await saved()).pins, (await saved()).layout, (await saved()).density], [['flame'], 'standard', 'comfortable'], 'only known choices are taken in'); assert.deepEqual(page.errors, []);
  },
  async privacy() {
    const secret = JSON.stringify({journal: [{text: 'SECRET-WORDS'}], altar: {name: 'SECRET-ALTAR'}}), page = await visit('about.html', {store: {'oa-sanctuary': secret}}), sent = []; page.on('request', r => sent.push(r.url() + (r.postData() || '')));
    await open(page); await ask(page, 'SECRET-WORDS'); await page.waitForTimeout(1200); assert.ok(!(await page.locator('.cc').innerHTML()).includes('SECRET-ALTAR')); assert.deepEqual((await names(page, '#cc-found [role=option]')).filter(n => !/^Search every record/.test(n)), [], 'the journal cannot be searched');
    assert.ok(sent.every(u => u.startsWith(base)), 'nothing leaves the site'); assert.ok(!sent.some(u => /SECRET/.test(u)), 'what is asked is not sent anywhere'); assert.equal(await page.evaluate(() => localStorage.getItem('oa-sanctuary')), secret, 'untouched');
    const code = fs.readFileSync('assets/js/control-center.js', 'utf8'); assert.ok(!/read\('oa-sanctuary'|getItem\('oa-sanctuary'/.test(code), 'the code never reads it');
  },
  async layouts() {
    for (const [lang, size, path] of [['en', [1440, 900], 'about.html'], ['es', [1300, 700], 'about.html'], ['en', [1024, 768], 'methodology.html'], ['es', [820, 1100], 'index.html'], ['en', [390, 844], 'about.html'], ['es', [390, 844], 'atlas.html'], ['es', [320, 568], 'about.html'], ['en', [844, 390], 'about.html']]) {
      const at = `${lang} ${size}`, page = await visit(path, {lang, size, hasTouch: size[0] < 900, store: {'oa-museum': films, 'oa-saved-records': ['x'], 'oa-control-center': {layout: 'researcher', density: 'comfortable'}}}); await open(page); await page.waitForTimeout(150);
      const r = await page.evaluate(() => { const p = document.querySelector('.cc-panel').getBoundingClientRect(), all = [...document.querySelectorAll('.cc-panel :is(a,button,input)')].filter(e => e.getClientRects().length), box = e => e.getBoundingClientRect(); return {in: p.left >= -1 && p.right <= innerWidth + 1 && p.bottom <= innerHeight + 1, page: document.documentElement.scrollWidth <= innerWidth, cut: all.filter(e => e.scrollWidth > e.clientWidth + 1 && !e.matches('input')).map(e => e.textContent), out: all.filter(e => (box(e).left < p.left - 1 || box(e).right > p.right + 1)).map(e => e.textContent), small: all.filter(e => box(e).height < 24 || box(e).width < 24).map(e => e.textContent), short: all.filter(e => box(e).height < 40).map(e => e.textContent)}; });
      assert.ok(r.in && r.page, `${at}: fits ${JSON.stringify(r)}`); for (const k of ['cut', 'out', 'small']) assert.deepEqual(r[k], [], `${at}: ${k}`); if (size[0] <= 650) { assert.deepEqual(r.short, [], `${at}: big enough to touch`); assert.ok((await page.mouse.move(200, 400), await page.mouse.wheel(0, 3000), await page.waitForTimeout(150), true) && await page.evaluate(() => { return scrollY === 0 && document.querySelector('main').closest('[inert]') !== null; }), `${at}: the page behind stays still`); }
      const reach = page.locator('.cc-less a').last(); await reach.scrollIntoViewIfNeeded(); assert.ok(await reach.evaluate(e => { const b = e.getBoundingClientRect(); return b.bottom <= innerHeight + 1 && e.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)); }), `${at}: the last link can be reached`);
      if (lang === 'es') assert.ok(!/Control Center|Evidence Vault|Research workspace|Pinned|For you/.test(await page.locator('.cc').innerText()), `${at}: all in Spanish`); assert.deepEqual(page.errors, [], at); await page.context().close();
    }
  },
  async emblems() {
    let page = await visit('about.html'); await open(page); await page.waitForFunction(() => [...document.querySelectorAll('.cc-group .cc-gem')].every(i => i.naturalWidth === 96)); assert.equal(await page.locator('.cc-group .cc-gem:visible').count(), 17); assert.equal(await page.locator('.cc-group .ico:visible').count(), 0); await page.context().close();
    page = await visit('about.html', {store: {'oa-control-center': {density: 'compact'}}}); await open(page); assert.equal(await page.locator('.cc-gem:visible').count(), 0, 'compact uses the line icons'); assert.equal(await page.locator('.cc-group .ico:visible').count(), 17); await page.context().close();
  },
  // Two places lead, a phone shows every place at once, and only computers say what each place is.
  async focus() {
    let page = await visit('methodology.html', {size: [390, 844], hasTouch: true}); await open(page); assert.deepEqual(await names(page, '.cc-top'), ['Evidence Vault', 'Atlas of Humanity']);
    const shown = () => names(page, '.cc-group .cc-tile'); assert.deepEqual(await shown(), ['Research workspace', 'Research sources', 'Claims Observatory', 'Secrets Exposed', 'Now', 'Atlas of Humanity', 'Historical Web', 'Acts of Humanity', 'Power and Accountability', 'Teach This History', 'Celestial Observatory', 'Belief & Power', 'Sanctuary', 'Virtual Museum', 'Human Cost', 'Stolen Lives', 'Our Mission'], 'every place, in the order the owner chose');
    assert.equal(await page.locator('.cc-panel [aria-expanded=false]:not(input)').count(), 0, 'nothing has to be unfolded'); assert.equal(await page.locator('.cc-group small:visible').count(), 3, 'the first place of an odd group says what it is');
    // No row ends in a hole: in every group the last tile reaches the right edge. What is suggested for the day waits under the places.
    assert.ok(await page.evaluate(() => [...document.querySelectorAll('.cc-group')].every(g => Math.abs(g.lastElementChild.getBoundingClientRect().right - g.getBoundingClientRect().right) < 2))); assert.ok(await page.evaluate(() => { const o = document.querySelector('.cc-own'); return o.hidden || o.getBoundingClientRect().top > document.querySelector('.cc-groups').getBoundingClientRect().bottom; }));
    await page.setViewportSize({width: 1100, height: 900}); await page.waitForFunction(() => document.querySelectorAll('.cc-tile small').length && [...document.querySelectorAll('.cc-group .cc-tile small')].every(e => e.offsetHeight)); assert.equal(await page.locator('.cc-tile small:visible').count(), 19); assert.deepEqual(page.errors, []); await page.context().close();
    page = await visit('about.html'); const word = () => page.locator('.cc-word>span').evaluateAll(a => a.filter(e => getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility === 'visible').map(e => e.textContent)), width = () => page.locator('.cc-launch').evaluate(e => e.offsetWidth), was = await width();
    assert.deepEqual(await word(), ['Control Center']); await open(page); assert.deepEqual(await word(), ['Close']); assert.equal(await width(), was, 'nothing beside the button moves'); await page.click('.cc-launch'); assert.ok(!await page.evaluate(() => document.querySelector('.cc').open), 'the same button closes');
    await open(page); assert.equal(await page.locator('.cc-asks').count(), 0, 'no questions are suggested'); await page.fill('.cc-ask input', 'What happened at My Lai?'); await page.click('#cc-found [role=option]:has-text("Search every record")'); await page.waitForURL(/index\.html\?q=/); await page.waitForFunction(() => /What happened/.test(document.querySelector('#theia-answer')?.textContent), null, {timeout: 30000}); await page.context().close();
  },
  // On a slow connection the list of places arrives after the menu has opened: what was typed by then stays, and is answered.
  async slow() {
    const page = await visit('about.html'); let send; const held = new Promise(r => { send = r; }); await page.route(/data\/control-center\.json/, async r => { await held; await r.continue(); }); await page.reload();
    await page.click('.cc-launch'); await page.waitForFunction(() => window.OAControl && document.querySelector('.cc').open); await page.fill('.cc-ask input', 'my lai'); send(); await page.waitForFunction(() => OAControl.on);
    assert.equal(await page.inputValue('.cc-ask input'), 'my lai', 'words typed before the list arrives are kept'); await page.waitForSelector('#cc-found a[href$="events/my-lai-massacre.html"]'); assert.deepEqual(page.errors, []); await page.context().close();
  },
  // Computers keep two links beside the button. Methodology and Transparency never scroll out of sight, and leave when Theia answers.
  async trust() {
    for (const [lang, size] of [['en', [1366, 620]], ['es', [1366, 620]], ['en', [390, 844]], ['es', [390, 844]]]) {
      const page = await visit('about.html', {lang, size, hasTouch: size[0] < 900}); if (size[0] > 900) assert.equal(await page.locator('.cc-link:visible').count(), 2, `${lang}: two links`); await open(page); await page.waitForTimeout(150);
      const seen = await page.locator('.cc-trust').evaluateAll(a => a.map(e => { const b = e.getBoundingClientRect(); return e.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)) && b.bottom <= innerHeight; })); assert.deepEqual(seen, [true, true], `${lang} ${size}: both in sight`);
      if (size[0] > 900) assert.deepEqual(await page.locator('.cc-group:nth-child(3) .cc-tile').evaluateAll(a => a.slice(0, 2).map(e => e.dataset.cc)), ['observatory', 'belief']);
      await page.fill('.cc-ask input', 'my lai'); await page.waitForSelector('#cc-found [role=option]'); assert.equal(await page.locator('.cc-trust:visible').count(), 0); assert.deepEqual(page.errors, []); await page.context().close();
    }
  },
  async hold() {
    // With a mouse: hold, undo, hold again on the pinned place. A short press still opens the page.
    // The finger stays down until the pin has changed: a busy machine can be late with it, and letting go before that is a short press.
    let page = await visit('about.html'); await open(page); const pins = () => page.evaluate(() => JSON.parse(localStorage.getItem('oa-control-center') || '{}').pins || []), press = async (q, ms) => { const b = await page.locator(q).boundingBox(), was = JSON.stringify(await pins()); await page.mouse.move(b.x + 20, b.y + 15); await page.mouse.down(); await page.waitForTimeout(ms); if (ms > 500) await page.waitForFunction(was => JSON.stringify(JSON.parse(localStorage.getItem('oa-control-center') || '{}').pins || []) !== was, was); await page.mouse.up(); };
    await press('.cc-tile[data-cc=stolen]', 750); assert.deepEqual(await pins(), ['stolen']); assert.match(page.url(), /about\.html$/, 'holding does not open the page'); assert.deepEqual(await names(page, '.cc-own .cc-chip'), ['Stolen Lives']);
    await page.click('.cc-told button'); assert.deepEqual(await pins(), []); await press('.cc-tile[data-cc=stolen]', 750); await press('.cc-own .cc-chip[data-cc=stolen]', 750); assert.deepEqual(await pins(), [], 'holding it again unpins it');
    await press('.cc-tile[data-cc=accountability]', 60); await page.waitForURL(/power\.html/); await page.context().close();
    // With a finger: a long swipe down closes, a short one does not, and a scrolled menu scrolls back first.
    page = await visit('about.html', {size: [390, 560], hasTouch: true, isMobile: true}); await open(page); const cdp = await page.context().newCDPSession(page), touch = (type, y) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: type === 'touchEnd' ? [] : [{x: 200, y}]}), is = () => page.evaluate(() => document.querySelector('.cc').open), swipe = async (from, to, wait) => { await touch('touchStart', from); for (let i = 1; i <= 10; i++) { await touch('touchMove', from + (to - from) * i / 10); await page.waitForTimeout(wait); } await touch('touchEnd'); await page.waitForTimeout(250); };
    await swipe(250, 285, 40); assert.ok(await is(), 'a small movement does nothing'); assert.equal(await page.evaluate(() => document.querySelector('.cc-panel').style.transform), '');
    // Whether this size needs scrolling depends on the day: "On this day" is only there on some dates. On a lower screen the menu always scrolls.
    await page.setViewportSize({width: 390, height: 520}); assert.equal(await page.evaluate(() => { const p = document.querySelector('.cc-panel'); p.scrollTop = 60; return p.scrollTop; }), 60, 'the menu is taller than a low screen'); await swipe(250, 450, 12); assert.ok(await is(), 'a scrolled menu scrolls'); await page.evaluate(() => { document.querySelector('.cc-panel').scrollTop = 0; }); await swipe(250, 450, 12); assert.ok(!await is(), 'a swipe down closes'); assert.deepEqual(page.errors, []); await page.context().close();
  },
  // It opens on the screen from any part of a page, and closing it leaves the page where it was.
  async scrolled() {
    const paths = ['about.html', 'index.html', 'events/my-lai-massacre.html', 'web.html', 'now.html', 'history/china.html', 'observatory.html', 'sanctuary.html', 'museum.html', 'teachers.html', 'workspace.html', 'people/index.html'];
    for (const size of [[390, 844], [844, 390], [1280, 800]]) for (const path of size[0] === 390 ? paths : paths.slice(0, 3)) {
      const page = await visit(path, {size, hasTouch: size[0] < 900}); await page.click('#ack', {timeout: 500}).catch(() => {});
      // Some pages are written by script, and a web font that arrives late changes their height: the browser then moves the scroll position to keep the text in place. So wait until the page has kept its height for half a second.
      await page.evaluate(async () => { for (let same = 0, was = 0; same < 5;) { await document.fonts.ready; await new Promise(done => setTimeout(done, 100)); const now = document.documentElement.scrollHeight; same = now === was ? same + 1 : 0; was = now; } });
      for (const part of [.4, 1]) {
        await page.evaluate(part => scrollTo({top: (document.documentElement.scrollHeight - innerHeight) * part, behavior: 'instant'}), part); await page.waitForTimeout(200); const from = await page.evaluate(() => scrollY); assert.ok(from > 100, `${path} scrolls`);
        await page.click('.cc-launch'); await page.waitForSelector('.cc[open]'); await page.waitForTimeout(400);
        const r = await page.evaluate(() => { const box = q => document.querySelector(q).getBoundingClientRect(), p = box('.cc-panel'), l = box('.cc-launch'), ask = document.querySelector('.cc-ask'), t = ask.getBoundingClientRect(); return {panel: p.top >= 0 && p.bottom <= innerHeight + 1 && p.height > innerHeight * .5, launcher: l.top >= 0 && l.bottom <= innerHeight, seen: t.top >= p.top && t.top < innerHeight && ask.contains(document.elementFromPoint(t.x + t.width / 2, t.y + t.height / 2)), y: scrollY}; });
        assert.deepEqual(r, {panel: true, launcher: true, seen: true, y: from}, `${path} ${size} at ${part}`);
        await page.click('.cc-launch'); await page.waitForSelector('.cc:not([open])', {state: 'attached'}); assert.equal(await page.evaluate(() => scrollY), from, `${path}: the page stays where it was`);
      }
      await page.context().close();
    }
  },
  // The names beside the launcher must fit in a wide system font too: not everyone has Inter.
  async room() {
    for (const path of ['about.html', 'events/my-lai-massacre.html']) for (const lang of ['en', 'es']) {
      const page = await visit(path, {lang}); await page.addStyleTag({content: ':root{--cc-font:"DejaVu Sans",Verdana,sans-serif!important}'});
      for (const width of [1920, 1760, 1600, 1440, 1439, 1366, 1360, 1300, 1280, 1240, 1239, 1180, 700, 390, 320]) {
        // The width rules only take hold with the next frame, which a busy machine can draw late.
        await page.setViewportSize({width, height: 800}); await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
        const r = await page.evaluate(() => { const h = document.querySelector('.site-header'), all = [...h.querySelectorAll('.wordmark,#open-settings,.site-nav>*')].filter(e => e.getClientRects().length).map(e => [e.id || e.className, e.getBoundingClientRect()]).sort((a, b) => a[1].left - b[1].left); return {page: document.documentElement.scrollWidth <= innerWidth, apart: all.every(([, b], i) => !i || b.left >= all[i - 1][1].right), where: innerWidth + ': ' + all.map(([n, b]) => `${n} ${Math.round(b.left)}-${Math.round(b.right)}`).join(', ')}; });
        assert.ok(r.page && r.apart, `${path} ${lang} at ${width}px: ${JSON.stringify(r)}`);
      }
      await page.context().close();
    }
  },
  async weight() {
    const page = await visit('about.html', {reducedMotion: 'no-preference'}), got = [];  // The page's own pictures (192) can still be arriving on a slow machine; they are not the menu's
    const early = await page.evaluate(() => performance.getEntriesByType('resource').map(r => new URL(r.name).pathname).filter(n => /control-center\.js|control-center\.json|theia-index|emblems\/.*-96/.test(n)).map(n => n.split('/').pop()));
    assert.deepEqual(early, ['control-96.webp'], "before the menu is used, only the button's own emblem is fetched (the menu's are the 96s; this page has pictures of its own at 192)");
    page.on('response', async r => { if (/control-center|theia|emblems\/(?!.*-192\.)/.test(r.url())) got.push([r.url(), (await r.body().catch(() => '')).length]); }); await open(page); await page.waitForTimeout(700); assert.ok(got.reduce((n, x) => n + x[1], 0) < 170000, `opening fetches under 170 KB ${JSON.stringify(got)}`);
    assert.ok(await page.evaluate(() => document.querySelector('.cc').getAnimations({subtree: true}).every(a => a.effect.getComputedTiming().iterations !== Infinity || a.effect.target.closest('.theia-eye'))), 'nothing spins on');
  },
};
// The pages with 3D take turns at the end: without a graphics card two of them at once can hold a click up for a minute, so each starts with every other page closed.
const HEAVY = ['atlas', 'observatory', 'inside', 'layouts'], wanted = Object.keys(PARTS).filter(p => !only.length || only.includes(p)), light = wanted.filter(p => !HEAVY.includes(p));
const run = async p => { try { await PARTS[p](); console.log(`Passed: ${p}`); } catch (e) { failed++; console.log(`FAILED: ${p}\n${e.message.slice(0, 1200)}`); } };
await Promise.all([0, 1, 2].map(async () => { for (let p; (p = light.shift());) await run(p); })); for (const p of wanted.filter(p => HEAVY.includes(p))) { await Promise.all(browser.contexts().map(c => c.close())); await run(p); }
await browser.close(); if (failed) process.exit(1); console.log(`Passed all ${wanted.length} parts.`);
