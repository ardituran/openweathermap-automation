// @ts-check
const { defineConfig, devices } = require('@playwright/test');

/**
 * Two suites, two targets.
 *
 * ui-local  : deterministic. Runs against tests/ui/fixture through tools/serve-fixture.js.
 * live      : smoke only, tagged @live. Runs against openweathermap.org on demand.
 *
 * `npm test` runs the fixture suite twice, desktop and mobile. It must stay green
 * without network access. `npm run test:live` runs the live smoke suite.
 */
const FIXTURE_URL = 'http://127.0.0.1:8080';

module.exports = defineConfig({
  timeout: 30 * 1000,
  expect: { timeout: 5000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  // The fixture suite is tiny and the target is local. One worker keeps the run
  // predictable on small machines; raise it with PW_WORKERS on a bigger runner.
  workers: Number(process.env.PW_WORKERS) || 1,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : [['list'], ['html', { open: 'never' }]],
  use: {
    headless: true,
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    trace: 'on-first-retry',
    actionTimeout: 10000,
  },
  projects: [
    {
      name: 'ui-desktop',
      testDir: './tests/ui',
      use: { ...devices['Desktop Chrome'], baseURL: FIXTURE_URL },
    },
    {
      name: 'ui-mobile',
      testDir: './tests/ui',
      use: { ...devices['Pixel 5'], baseURL: FIXTURE_URL },
    },
    {
      name: 'live',
      testDir: './tests/live',
      grep: /@live/,
      use: { ...devices['Desktop Chrome'], baseURL: 'https://openweathermap.org' },
    },
  ],
  webServer: {
    command: 'node tools/serve-fixture.js',
    url: `${FIXTURE_URL}/api`,
    reuseExistingServer: !process.env.CI,
    stdout: 'ignore',
    stderr: 'pipe',
  },
});
