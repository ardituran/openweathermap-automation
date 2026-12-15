const { test, expect } = require('@playwright/test');
const { live } = require('../../helpers/testData');

/**
 * Live smoke suite, tagged @live. Not part of `npm test`, because it depends on
 * a third party site. Run it with `npm run test:live`, manually or on a schedule.
 *
 * The real page was redesigned and no longer exposes one card per product with
 * an "API doc" link, so this suite checks only facts that survive a redesign:
 * the page is reachable, it is the right page, and it still lists products and a
 * subscribe entry point. Deep, per-product assertions stay in the fixture suite.
 */
test.describe('OpenWeatherMap API page, live smoke @live', () => {
  test('@live the API page is reachable and titled correctly', async ({ page }) => {
    const response = await page.goto(live.path, { waitUntil: 'domcontentloaded' });
    expect(response).not.toBeNull();
    expect(response.status()).toBe(200);
    await expect(page).toHaveTitle(live.titlePattern);
  });

  test('@live the main heading is visible', async ({ page }) => {
    await page.goto(live.path, { waitUntil: 'domcontentloaded' });
    const heading = page.getByRole('heading', { level: 1 }).first();
    await expect(heading).toBeVisible();
    await expect(heading).not.toHaveText('');
  });

  test('@live the page still lists products and a subscribe entry point', async ({ page }) => {
    await page.goto(live.path, { waitUntil: 'domcontentloaded' });
    const headings = page.getByRole('heading', { level: 1 });
    expect(await headings.count()).toBeGreaterThanOrEqual(live.minTopLevelHeadings);
    expect(await page.getByRole('link', { name: /subscribe/i }).count()).toBeGreaterThan(0);
  });
});
