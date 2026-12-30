// Links that stand alone look like buttons, and the menu is the one place to change the language.
// The Vault, Start Here and the Sanctuary are kept elsewhere and are not checked here.
// Run: python3 -m http.server 8765 (repo root), then node scripts/test_link_buttons.mjs
import assert from 'node:assert/strict';
import {readdirSync} from 'node:fs';
import {chromium} from 'playwright';
import {menuLanguage} from './menu_language.mjs';
const base = process.env.OA_BASE || 'http://127.0.0.1:8765/', root = new URL('../', import.meta.url);
const ELSEWHERE = ['index.html', 'collections.html', 'library.html', 'start.html', 'sanctuary.html', 'remembrance.html', 'originals-opening.html'];
const pages = [...readdirSync(root).filter(f => f.endsWith('.html') && !ELSEWHERE.includes(f)), 'academy/how-sure-can-we-be.html', 'belief/christianity.html', 'belief/those-who-said-no.html', 'codex/moon.html', 'compare/amritsar.html',
  'documents/annie-davis-letter.html', 'events/index.html', 'events/chemtrails.html', 'expeditions/people-on-the-move.html', 'expeditions/how-empires-and-cities-grew.html', 'history/index.html', 'history/afghanistan.html', 'museum/galileo.html', 'people/index.html', 'people/claudette-colvin.html', 'places/hiroshima.html', 'serial-killers/edmund-kemper.html', 'web/galileo.html'];
const browser = await chromium.launch({args: ['--no-sandbox']}), queue = [...pages], wrong = [];
// Wide letters, as on machines without Inter: they find what narrow ones hide.
const wide = page => page.addStyleTag({content: '*{font-family:"DejaVu Sans",Verdana,sans-serif!important}'});
async function look(path) {
  const context = await browser.newContext({viewport: {width: 360, height: 780}}), page = await context.newPage();
  try {
    await page.goto(base + path); await page.waitForTimeout(700);
    await wide(page);
    const found = await page.evaluate(() => {
      const plain = [], seen = e => { const r = e.getBoundingClientRect(); return r.width && r.height; };
      for (const e of document.querySelectorAll('main p a, main li a, main button, footer a, #desk-content button')) {
        if (!seen(e) || e.matches('.ref,[href^="http"]')) continue;
        const s = getComputedStyle(e); if (!s.textDecorationLine.includes('underline')) continue;
        // Alone: nothing but links in the paragraph or list row. A credit under a picture is a citation.
        const box = e.closest('p,li'); if (e.closest('figcaption,.pow-wall')) continue;
        const rest = box ? [...box.childNodes].filter(n => n.nodeType === 3 || !n.matches?.('a,button')).map(n => n.textContent).join('').replace(/[\s·|,.]+/g, '') : '';
        if (e.tagName === 'BUTTON' ? !e.matches('.oax-link') : !rest) plain.push(e.textContent.trim().slice(0, 50));
      }
      return {plain, selectors: [...document.querySelectorAll('select')].filter(s => /Español/.test(s.textContent)).length, wide: document.documentElement.scrollWidth > innerWidth + 1};
    });
    if (found.plain.length) wrong.push(`${path}: underlined and alone: ${found.plain.slice(0, 4).join(' / ')}`);
    if (found.selectors) wrong.push(`${path}: has its own language selector`);
    if (found.wide) wrong.push(`${path}: wider than a phone`);
    if (path === 'events/index.html') return; // a plain list in English, with no scripts
    await menuLanguage(page); await wide(page); await page.waitForTimeout(500);
    const lang = await page.evaluate(() => [JSON.parse(localStorage.getItem('oa-research-language')), document.querySelector('.cc-launch').textContent.trim(), [...document.querySelectorAll('main [data-es]')].filter(e => e.tagName !== 'INPUT' && e.dataset.es && e.childElementCount === 0 && e.textContent !== e.dataset.es).length]);
    if (lang[0] !== 'es') wrong.push(`${path}: the menu did not change the language`);
    if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) wrong.push(`${path}: wider than a phone in Spanish`);
    if (lang[2]) wrong.push(`${path}: ${lang[2]} translated lines stayed English`);
  } catch (e) { wrong.push(`${path}: ${e.message.split('\n')[0]}`); } finally { await context.close(); }
}
await Promise.all([1, 2, 3, 4].map(async () => { while (queue.length) await look(queue.shift()); }));
await browser.close();
assert.deepEqual(wrong, []);
console.log(`PASS ${pages.length} pages: buttons, no language selectors, the menu changes the language`);
