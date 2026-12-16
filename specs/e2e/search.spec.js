const { test, expect } = require('@playwright/test');

const results = (page) => page.locator('.nhsw-search-results__title a');

test.describe('Site search', () => {
  test('pressing Enter in the header search lists matching pages, best match first', async ({ page }) => {
    await page.goto('/create-a-new-prototype/publish-and-share.html');
    await page.fill('#site-search', 'node.js');
    await page.press('#site-search', 'Enter');
    await expect(page).toHaveURL(/\/search\.html\?q=node\.js/);
    await expect(page.locator('h1')).toHaveText('Search results for node.js');
    await expect(page).toHaveTitle('Search results for node.js – Prototype kit');
    await expect(results(page).first()).toHaveText('Step 4: Install Node.js – Set up your computer');
    await results(page).first().click();
    await expect(page.locator('h1')).toHaveText('Step 4: Install Node.js');
  });

  test('clicking the search icon searches too', async ({ page }) => {
    await page.goto('/index.html');
    await page.fill('#site-search', 'password');
    await page.click('.nhsw-site-header__search-button');
    await expect(page.locator('h1')).toHaveText('Search results for password');
  });

  test('steps with the same name show which guide they are from', async ({ page }) => {
    await page.goto('/search.html?q=first+change');
    await expect(results(page).nth(0)).toHaveText('Step 4: Make your first change – Create a new prototype');
    await expect(results(page).nth(1)).toHaveText('Step 4: Make your first change – Work on an existing prototype');
  });

  test('shows No results with suggestions when nothing matches', async ({ page }) => {
    await page.goto('/search.html?q=qqqqzzzz');
    await expect(page.locator('h1')).toHaveText('No results');
    await expect(page.getByText('You could try:')).toBeVisible();
  });

  test('more than 10 results are paged, with a Next link that works', async ({ page }) => {
    await page.goto('/search.html?q=prototype');
    await expect(page.locator('.nhsw-search-results__item')).toHaveCount(10);
    await page.click('.nhsw-pagination-item--next a');
    await expect(page).toHaveURL(/page=2/);
    await expect(page.locator('.nhsw-search-results__summary')).toContainText('11 – 20 of');
  });

  test('shows what was typed as text, not markup', async ({ page }) => {
    await page.goto('/search.html?q=' + encodeURIComponent('prototype <b id="injected">'));
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('#injected')).toHaveCount(0);
  });

  test('the clear button empties the search box', async ({ page }) => {
    await page.goto('/search.html?q=github');
    await page.click('#search-clear');
    await expect(page.locator('#search-query')).toHaveValue('');
    await expect(page.locator('#search-query')).toBeFocused();
  });

  test('the results page has one search box, and no accessibility problems', async ({ page }) => {
    const AxeBuilder = require('@axe-core/playwright').default;
    await page.goto('/search.html?q=github');
    await expect(results(page).first()).toBeVisible();
    await expect(page.getByRole('searchbox')).toHaveCount(1);
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(violations.map((violation) => violation.id)).toEqual([]);
  });
});

test('the site sets no cookies and stores nothing, as the cookie policy says', async ({ page, context }) => {
  for (const url of ['/index.html', '/search.html?q=github', '/create-a-new-prototype/build-the-prototype.html']) {
    await page.goto(url);
    expect(await page.evaluate(() => localStorage.length + sessionStorage.length), url).toBe(0);
  }
  expect(await context.cookies()).toEqual([]);
});
