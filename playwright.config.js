// @ts-check
const { defineConfig, devices } = require('@playwright/test');

/**
 * Playwright configuration for OpenWeatherMap automation
 */
module.exports = defineConfig({
  testDir: './tests',
  
  // Timeout settings - keeping it simple
  timeout: 30 * 1000, // 30 seconds per test
  expect: {
    timeout: 5000 // 5 seconds for assertions
  },

  // Test execution settings
  fullyParallel: true, // Run tests in parallel
  forbidOnly: !!process.env.CI, // Fail CI if test.only is left
  retries: process.env.CI ? 2 : 0, // Retry on CI, not locally
  workers: process.env.CI ? 1 : undefined, // 1 worker on CI, auto locally
  
  // Reporter configuration
  reporter: [
    ['html'],
    ['list']
  ],

  // Shared settings for all tests
  use: {
    // Base URL for navigation
    baseURL: 'https://openweathermap.org',
    
    // Browser settings
    headless: true,
    viewport: { width: 1280, height: 720 },
    
    // Capture screenshot on failure
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    
    // Trace on first retry
    trace: 'on-first-retry',
    
    // Timeout for actions
    actionTimeout: 10000, // 10 seconds
  },

  // Configure projects for different browsers
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },

    // Uncomment to test on other browsers
    // {
    //   name: 'firefox',
    //   use: { ...devices['Desktop Firefox'] },
    // },

    // Mobile testing
    {
      name: 'Mobile Chrome',
      use: { ...devices['iPhone SE'] },
    },
  ],

  // Run local dev server before tests (if needed)
  // webServer: {
  //   command: 'npm run start',
  //   url: 'http://127.0.0.1:3000',
  //   reuseExistingServer: !process.env.CI,
  // },
});
