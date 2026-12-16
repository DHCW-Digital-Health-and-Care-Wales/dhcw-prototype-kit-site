const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

const KEY = 'dhcw_prototype_kit_cookie_consent';
const banner = (page) => page.locator('.nhsw-cookie-banner');
const accept = (page) => page.getByRole('button', { name: "I'm OK with analytics cookies" });
const reject = (page) => page.getByRole('button', { name: 'Do not use analytics cookies' });

// What the page has asked Clarity to do, from the queue that Clarity reads when it loads.
const calls = (page) => page.evaluate(() => ((window.clarity && window.clarity.q) || []).map((args) => [...args]));

test.describe('With analytics on', () => {
  let requests;

  test.use({ baseURL: 'http://localhost:4175' });

  test.beforeEach(async ({ page }) => {
    requests = [];
    await page.route(/clarity\.ms/, (route) => {
      requests.push(route.request().url());
      return route.fulfill({ contentType: 'text/javascript', body: '' });
    });
  });

  test('nothing is sent to Clarity until the visitor chooses', async ({ page, context }) => {
    await page.goto('/index.html');
    await expect(banner(page)).toBeVisible();
    await page.goto('/guides.html');
    await expect(banner(page)).toBeVisible();
    expect(requests).toEqual([]);
    expect(await context.cookies()).toEqual([]);
  });

  test('accepting loads Clarity and tells it about the consent, on this page and the next', async ({ page }) => {
    const consent = ['consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' }];
    await page.goto('/index.html');
    await accept(page).click();
    await expect(page.locator('[data-cookie-message]')).toContainText('You have accepted analytics cookies');
    expect(await calls(page)).toEqual([consent]);
    await expect.poll(() => requests).toEqual(['https://www.clarity.ms/tag/test-project']);

    await page.goto('/guides.html');
    await expect(banner(page)).toBeHidden();
    expect(await calls(page)).toEqual([consent]);
    await expect.poll(() => requests.length).toBe(2);
  });

  test('rejecting never loads Clarity, and the banner does not come back', async ({ page }) => {
    await page.goto('/index.html');
    await reject(page).click();
    await page.getByRole('button', { name: 'Hide this message' }).click();
    await expect(banner(page)).toBeHidden();
    await page.goto('/guides.html');
    await expect(banner(page)).toBeHidden();
    expect(requests).toEqual([]);
  });

  test('Cookie settings lets the visitor change their mind, and removes the cookies', async ({ page, context }) => {
    await page.goto('/index.html');
    await accept(page).click();
    await context.addCookies([{ name: '_clck', value: 'a', url: 'http://localhost:4175' }, { name: '_clsk', value: 'b', url: 'http://localhost:4175' }]);
    await page.locator('.nhsw-site-footer').getByRole('button', { name: 'Cookie settings' }).click();
    await reject(page).click();
    expect((await calls(page)).at(-1)).toEqual(['consent', false]);
    expect(await context.cookies()).toEqual([]);
    expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)).choice, KEY)).toBe('rejected');
  });

  test('a choice made on the design system website does not count here', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('nhsw_cookie_consent', '{"choice":"accepted","version":"1"}'));
    await page.goto('/index.html');
    await expect(banner(page)).toBeVisible();
    expect(requests).toEqual([]);
  });

  test('the cookie and privacy policies describe Clarity', async ({ page }) => {
    await page.goto('/cookie-policy.html');
    await expect(page.locator('main')).toContainText('_clck');
    await expect(page.locator('main')).toContainText(KEY);
    await expect(page.locator('main')).not.toContainText('does not use analytics');
    await page.goto('/privacy-policy.html');
    await expect(page.locator('main')).toContainText('We use Microsoft Clarity');
    await expect(page.locator('main')).not.toContainText('We do not use analytics on this website');
  });

  for (const url of ['/index.html', '/cookie-policy.html', '/privacy-policy.html']) {
    test(`${url} has no accessibility problems with the banner showing`, async ({ page }) => {
      await page.goto(url);
      await expect(banner(page)).toBeVisible();
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      expect(violations.map((violation) => `${violation.id}: ${violation.nodes[0].html}`)).toEqual([]);
    });
  }
});

test('with analytics off there is no banner, script or Clarity wording', async ({ page }) => {
  await page.goto('/cookie-policy.html');
  await expect(banner(page)).toHaveCount(0);
  await expect(page.locator('[data-cookie-settings]')).toHaveCount(0);
  await expect(page.locator('script[src*="cookie-consent"]')).toHaveCount(0);
  await expect(page.locator('main')).toContainText('This website does not set any cookies and does not use analytics.');
  await expect(page.locator('main')).not.toContainText('Clarity');
});
