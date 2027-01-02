/* Save the Guardian emblem's pictures for the site, from the design in design.json.
   node scripts/guardian/draw.mjs        (needs playwright; about a minute. Run it after changing the design or emblem.js)
   design.json holds only what differs from the defaults in emblem.js. The owner picks it on the private design page (studio.html). */
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
const here = f => new URL(f, import.meta.url), out = here('../../assets/img/guardians/'), part = f => 'data:image/png;base64,' + readFileSync(new URL('parts/' + f, out)).toString('base64');
const design = JSON.parse(readFileSync(here('design.json'), 'utf8')), browser = await chromium.launch({ args: ['--no-sandbox'] }), page = await browser.newPage();
try {
  await page.addScriptTag({ content: readFileSync(here('emblem.js'), 'utf8') });
  await page.evaluate(a => Emblem.load(a), { flame: part('flame.png'), earth: part('earth.png') });
  // Below about 200 pixels fine ornament turns to noise, so the small sizes leave it out.
  for (const [sizes, more] of [[[1200, 600], {}], [[192, 96, 48], { pattern: design.pattern === 'sun' ? 'sun' : 'plain', rim: 'plain', depth: 120 }]]) {
    const made = await page.evaluate(async ([o, sizes]) => {
      let c = Emblem.render(o, sizes[0] > 400 ? 2400 : 1536); const all = {};
      for (const s of [...sizes].sort((a, b) => b - a)) {
        while (c.width > s * 2) { const h = new OffscreenCanvas(c.width >> 1, c.width >> 1); h.getContext('2d').drawImage(c, 0, 0, h.width, h.width); c = h; }
        const q = new OffscreenCanvas(s, s), x = q.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, s, s);
        const b = new Uint8Array(await (await q.convertToBlob({ type: 'image/webp', quality: .9 })).arrayBuffer()); let t = ''; for (const v of b) t += String.fromCharCode(v); all[s] = btoa(t);
      }
      return all;
    }, [{ ...design, ...more }, sizes]);
    for (const [s, b] of Object.entries(made)) { writeFileSync(new URL(`emblem-${s}.webp`, out), Buffer.from(b, 'base64')); console.log(`emblem-${s}.webp`, Buffer.from(b, 'base64').length); }
  }
  // The fire that stands on the donation form, in three layers so that it can sway inside the bowl
  const parts = await page.evaluate(async o => { const all = {}; for (const [name, part, wide] of [['bowl', 'bowl', 400], ['bowl-front', 'front', 400], ['fire', 'fire', 300]]) { const c = Emblem.render({ ...o, part, light: 50 }, 2400), q = new OffscreenCanvas(wide, Math.round(wide * c.height / c.width)), x = q.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, q.width, q.height); const b = new Uint8Array(await (await q.convertToBlob({ type: 'image/webp', quality: .9 })).arrayBuffer()); let t = ''; for (const v of b) t += String.fromCharCode(v); all[name] = [btoa(t), q.width, q.height]; } return all; }, design);
  for (const [name, [b, w, h]] of Object.entries(parts)) { writeFileSync(new URL(name + '.webp', out), Buffer.from(b, 'base64')); console.log(name + '.webp', w, h); }
} finally { await browser.close(); }
