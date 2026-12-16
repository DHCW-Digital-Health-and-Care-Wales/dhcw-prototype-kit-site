const { test, expect } = require('@playwright/test');

test('the landing page content sits in a two-thirds column, in line with the hero', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/index.html');
  const container = await page.locator('main .nhsw-wide-container').boundingBox();
  const hero = await page.locator('.nhsw-site-header__hero-title').boundingBox();
  const heading = await page.locator('main .nhsw-h2').first().boundingBox();
  const cards = await page.locator('main .nhsw-card').evaluateAll((els) => els.map((el) => el.getBoundingClientRect()).map((r) => ({ left: r.left, right: r.right, width: r.width })));
  expect(Math.abs(heading.x - hero.x)).toBeLessThanOrEqual(1);
  expect(cards).toHaveLength(2);
  expect(Math.abs(cards[0].left - heading.x)).toBeLessThanOrEqual(1);
  expect(cards[1].right - container.x).toBeLessThanOrEqual(container.width * 2 / 3 + 1);
});

test('the landing page content fills the screen on a phone without scrolling sideways', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/index.html');
  expect((await page.locator('main .nhsw-card').first().boundingBox()).width).toBe(343);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});

test('the hero is the large one, with 48px above and below, 24px under its title and 32px under its text', async ({ page }) => {
  for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/index.html');
    const hero = page.locator('.nhsw-site-header__hero--large');
    await expect(hero).toHaveCSS('padding-top', '48px');
    await expect(hero).toHaveCSS('padding-bottom', '48px');
    await expect(hero.locator('.nhsw-site-header__hero-title')).toHaveCSS('margin-bottom', '24px');
    await expect(hero.locator('.nhsw-site-header__hero-text')).toHaveCSS('margin-bottom', '32px');
  }
});
