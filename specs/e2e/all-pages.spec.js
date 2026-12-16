const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;
const fs = require('fs');
const path = require('path');

const SRC = path.join(__dirname, '../../src');
const pages = fs
  .readdirSync(SRC, { recursive: true })
  .map((file) => '/' + file.split(path.sep).join('/'))
  .filter((file) => file.endsWith('.html') && !/^\/(_|google)/.test(file));

test('every page is tested', () => {
  expect(pages).toHaveLength(29);
});

for (const url of pages) {
  test(`${url} loads all of its files, and its links open`, async ({ page, request, baseURL }) => {
    const failed = [];
    page.on('response', (response) => {
      if (response.status() >= 400 && !response.url().endsWith('/favicon.ico')) failed.push(response.url());
    });
    await page.goto(url);
    for (const image of await page.locator('img').all()) await image.scrollIntoViewIfNeeded();
    const links = await page.locator('a[href]').evaluateAll((els) => [...new Set(els.map((el) => el.href.split('#')[0]))]);
    for (const link of links.filter((href) => href.startsWith(baseURL))) {
      if ((await request.get(link)).status() !== 200) failed.push(link);
    }
    expect(failed).toEqual([]);
  });

  test(`${url} has no accessibility problems that axe can find`, async ({ page }) => {
    await page.goto(url);
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(results.violations.map((violation) => `${violation.id}: ${violation.nodes[0].html}`)).toEqual([]);
  });
}
