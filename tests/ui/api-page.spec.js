const { test, expect } = require('@playwright/test');
const { APIPage } = require('../../pages/APIPage');
const { products } = require('../../helpers/testData');

/**
 * Deterministic UI suite. Runs against the static fixture served by
 * playwright.config.js, so a failure here means the code or the fixture broke,
 * never that a third party site changed.
 */
test.describe('OpenWeatherMap API page, fixture contract', () => {
  let apiPage;

  test.beforeEach(async ({ page }) => {
    apiPage = new APIPage(page);
    const response = await apiPage.goto();
    expect(response.status()).toBe(200);
  });

  test('loads the page with a visible main heading', async () => {
    await expect(apiPage.heading).toBeVisible();
    await expect(apiPage.heading).toHaveText('Weather APIs for what you build next');
    expect(await apiPage.getPageTitle()).toContain('Weather API');
  });

  test('renders exactly the expected product cards', async () => {
    const names = (await apiPage.getProductNames()).map((name) => name.trim());
    expect(names).toEqual(products.map((product) => product.name));
    expect(await apiPage.getProductCount()).toBe(products.length);
  });

  test('every product card has a documentation link to the expected path', async () => {
    for (const product of products) {
      const docLink = apiPage.productDocLink(product.name);
      await expect(docLink, `documentation link for ${product.name}`).toBeVisible();
      await expect(docLink).toHaveAttribute('href', product.href);
    }
  });

  test('every product card has a subscribe link pointing at pricing', async () => {
    for (const product of products) {
      const subscribe = apiPage.productSubscribeLink(product.name);
      await expect(subscribe, `subscribe link for ${product.name}`).toBeVisible();
      await expect(subscribe).toHaveAttribute('href', /^\/pricing\?product=/);
    }
  });

  test('an unknown product name matches nothing', async () => {
    expect(await apiPage.productCard('Nonexistent API').count()).toBe(0);
    expect(await apiPage.productHeading('Nonexistent API').count()).toBe(0);
  });

  test('the layout does not scroll horizontally', async () => {
    expect(await apiPage.hasHorizontalScroll()).toBe(false);
    await expect(apiPage.heading).toBeVisible();
    await expect(apiPage.subscribeLinks.first()).toBeVisible();
  });
});
