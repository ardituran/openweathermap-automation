/**
 * Page Object Model for the OpenWeatherMap API page.
 *
 * The deterministic UI suite runs against `tests/ui/fixture/index.html`, which
 * mirrors the markup contract used here: one product card per `section` with a
 * `data-product` attribute, a heading inside, one documentation link, and one
 * subscribe link. Keeping the contract explicit is what makes the assertions
 * able to fail. The live smoke suite in `tests/live/` does not use this class,
 * because the real page no longer exposes a stable per-product card structure.
 */

class APIPage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    this.heading = page.getByRole('heading', { level: 1 });
    this.productCards = page.locator('section[data-product]');
    this.subscribeLinks = page.getByRole('link', { name: 'Subscribe' });
  }

  async goto() {
    const response = await this.page.goto('/api', { waitUntil: 'domcontentloaded' });
    await this.heading.waitFor();
    return response;
  }

  getPageTitle() {
    return this.page.title();
  }

  /** @param {string} name */
  productCard(name) {
    return this.productCards.filter({
      has: this.page.getByRole('heading', { name, exact: true }),
    });
  }

  /** @param {string} name */
  productHeading(name) {
    return this.productCard(name).getByRole('heading', { name, exact: true });
  }

  /** @param {string} name */
  productDocLink(name) {
    return this.productCard(name).getByRole('link', { name: 'Documentation' });
  }

  /** @param {string} name */
  productSubscribeLink(name) {
    return this.productCard(name).getByRole('link', { name: 'Subscribe' });
  }

  async getProductNames() {
    return this.productCards.getByRole('heading').allInnerTexts();
  }

  async getProductCount() {
    return this.productCards.count();
  }

  async hasHorizontalScroll() {
    return this.page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
  }
}

module.exports = { APIPage };
