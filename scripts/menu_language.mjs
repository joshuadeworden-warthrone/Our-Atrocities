// Change the language the way a visitor does: open the Control Center and press the other language. The page then loads again.
export async function menuLanguage(page) {
  await page.click('.cc-launch');
  await page.waitForFunction(() => document.querySelector('.cc').open && window.OAControl?.on);
  const other = page.locator('.cc-tools button[lang]');
  if (!await other.isVisible()) await page.evaluate(() => { for (let n = document.querySelector('.cc-tools'); n; n = n.parentElement) if (n.tagName === 'DETAILS') n.open = true; });
  await Promise.all([page.waitForEvent('load'), other.click()]);
}
