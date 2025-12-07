/**
 * Page Object Model for OpenWeatherMap API page
 */

class APIPage {
  constructor(page) {
    this.page = page;
    
    // Locators - using text-based selectors for stability
    this.mainHeading = page.locator('h1, h2').filter({ hasText: 'Weather API' }).first();
    
    // API product cards - flexible approach
    this.apiCards = page.locator('section, article, div').filter({ 
      has: page.locator('h2, h3, h4') 
    });
    
    // Buttons and links - more flexible selectors
    this.apiDocLinks = page.locator('a').filter({ hasText: 'API doc' });
    this.subscribeButtons = page.locator('a, button').filter({ hasText: 'Subscribe' });
    this.getQuoteButtons = page.locator('a, button').filter({ hasText: 'Get a quote' });
    
    // Mobile menu (hamburger)
    this.mobileMenuButton = page.locator('button[aria-label*="menu"], .hamburger, .mobile-menu-toggle, button.navbar-toggler');
  }

  /**
   * Navigate to API page
   */
  async goto() {
    await this.page.goto('/api');
    // Wait for main content to load
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Check if page loaded successfully
   */
  async isPageLoaded() {
    try {
      await this.mainHeading.waitFor({ timeout: 5000 });
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Get page title
   */
  async getPageTitle() {
    return await this.page.title();
  }

  /**
   * Find API product section by name
   * @param {string} productName - Name of the API product
   */
  async findAPIProduct(productName) {
    // Look for heading containing product name
    return this.page.locator(`h2, h3, h4`).filter({ hasText: productName }).first();
  }

  /**
   * Check if API product has "API doc" link
   * UPDATED: More resilient selector strategy
   * @param {string} productName - Name of the API product
   */
  async hasAPIDocLink(productName) {
    try {
      // Find the section/heading with product name
      const productHeading = this.page.locator(`h2, h3, h4`).filter({ hasText: productName }).first();
      
      // Check if heading exists
      const headingExists = await productHeading.count() > 0;
      if (!headingExists) {
        return false;
      }

      // Look in parent container
      const container = productHeading.locator('xpath=..');
      
      // Find API doc link within container
      const docLink = container.locator('a').filter({ hasText: 'API doc' });
      const docLinkCount = await docLink.count();
      
      if (docLinkCount > 0) {
        return await docLink.first().isVisible();
      }
      
      return false;
    } catch (error) {
      console.log(`  ℹ API doc link check failed for ${productName}: ${error.message}`);
      return false;
    }
  }

  /**
   * Check if API product has Subscribe button/link
   * UPDATED: More resilient selector strategy
   * @param {string} productName - Name of the API product
   */
  async hasSubscribeButton(productName) {
    try {
      const productHeading = this.page.locator(`h2, h3, h4`).filter({ hasText: productName }).first();
      
      // Check if heading exists
      const headingExists = await productHeading.count() > 0;
      if (!headingExists) {
        return false;
      }

      // Look in parent container
      const container = productHeading.locator('xpath=..');
      
      // Find Subscribe link/button within container
      const subscribeLink = container.locator('a, button').filter({ hasText: 'Subscribe' });
      const subscribeLinkCount = await subscribeLink.count();
      
      if (subscribeLinkCount > 0) {
        return await subscribeLink.first().isVisible();
      }
      
      return false;
    } catch (error) {
      console.log(`  ℹ Subscribe button check failed for ${productName}: ${error.message}`);
      return false;
    }
  }

  /**
   * Click API doc link for specific product
   * UPDATED: More reliable click strategy
   * @param {string} productName - Name of the API product
   */
  async clickAPIDocLink(productName) {
    try {
      const productHeading = this.page.locator(`h3, h4`).filter({ hasText: productName }).first();
      await productHeading.waitFor({ timeout: 5000 });
      
      // Find API doc link near the heading
      const apiDocLink = this.page.locator('a').filter({ hasText: 'API doc' }).first();
      await apiDocLink.waitFor({ timeout: 5000 });
      
      // Click and wait for navigation
      await apiDocLink.click();
      await this.page.waitForLoadState('networkidle', { timeout: 10000 });
    } catch (error) {
      console.log(`  ⚠ Error clicking API doc link: ${error.message}`);
      throw error;
    }
  }

  /**
   * Click Subscribe button for specific product
   * UPDATED: Handle both link and button types
   * @param {string} productName - Name of the API product
   */
  async clickSubscribeButton(productName) {
    try {
      const productHeading = this.page.locator(`h2, h3, h4`).filter({ hasText: productName }).first();
      await productHeading.waitFor({ timeout: 5000 });
      
      // Get parent container
      const container = productHeading.locator('xpath=..');
      
      // Find subscribe link/button
      const subscribeBtn = container.locator('a, button').filter({ hasText: 'Subscribe' }).first();
      await subscribeBtn.waitFor({ timeout: 5000 });
      
      // Click (might trigger navigation or modal)
      await subscribeBtn.click();
      
      // Small wait to allow action to complete
      await this.page.waitForTimeout(2000);
    } catch (error) {
      console.log(`  ⚠ Error clicking Subscribe button: ${error.message}`);
      throw error;
    }
  }

  /**
   * Set viewport to mobile size
   */
  async setMobileViewport() {
    await this.page.setViewportSize({ width: 375, height: 667 });
  }

  /**
   * Check if mobile menu button is visible
   */
  async isMobileMenuVisible() {
    try {
      const count = await this.mobileMenuButton.count();
      if (count > 0) {
        return await this.mobileMenuButton.first().isVisible();
      }
      return false;
    } catch {
      return false;
    }
  }

  /**
   * Check for horizontal scroll (indicates responsive issue)
   */
  async hasHorizontalScroll() {
    const scrollWidth = await this.page.evaluate(() => document.body.scrollWidth);
    const clientWidth = await this.page.evaluate(() => document.body.clientWidth);
    return scrollWidth > clientWidth;
  }

  /**
   * Count number of API products visible
   * UPDATED: More accurate counting
   */
  async getAPIProductCount() {
    // Count h3 headings that look like API products (contain "API" or common keywords)
    const headings = this.page.locator('h3, h4').filter({ 
      hasText: /API|Maps|Forecast|Weather|Pollution|Geocoding|Stations/i 
    });
    return await headings.count();
  }
}

module.exports = { APIPage };
