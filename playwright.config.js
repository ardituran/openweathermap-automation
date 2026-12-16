// @ts-check
const { defineConfig, devices } = require('@playwright/test');

/**
 * Three targets, one config.
 *
 * ui-desktop / ui-mobile : deterministic UI checks against tests/ui/fixture.
 * api-stub               : API contract checks against tools/serve-api-stub.js.
 * live                   : smoke only, tagged @live, run on demand.
 *
 * `npm test` runs the first three and must stay green without network access.
 * `npm run test:live` runs the live projects.
 */
const FIXTURE_URL = 'http://127.0.0.1:8080';
const STUB_API_URL = 'http://127.0.0.1:8081';

module.exports = defineConfig({
  timeout: 30 * 1000,
  expect: { timeout: 5000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  // Both suites are small and the targets are local. One worker keeps the run
  // predictable on small machines; raise it with PW_WORKERS on a bigger runner.
  workers: Number(process.env.PW_WORKERS) || 1,
  // Local runs get a readable list plus HTML. CI adds JUnit, so a failure shows
  // up next to the code that caused it instead of only inside a log.
  reporter: process.env.CI
    ? [
        ['list'],
        ['html', { open: 'never' }],
        ['junit', { outputFile: 'test-results/junit.xml' }],
      ]
    : [['list'], ['html', { open: 'never' }]],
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
      name: 'api-stub',
      testDir: './tests/api',
      testIgnore: '**/live/**',
      use: { baseURL: STUB_API_URL },
    },
    {
      name: 'live',
      testDir: './tests',
      grep: /@live/,
      use: { ...devices['Desktop Chrome'], baseURL: 'https://openweathermap.org' },
    },
  ],
  // The mutation checker starts the servers itself and passes PW_OWN_SERVERS,
  // because it needs the same two servers across several separate Playwright
  // runs and cannot let Playwright tear them down between them.
  webServer: process.env.PW_OWN_SERVERS
    ? undefined
    : [
    {
      command: 'node tools/serve-fixture.js',
      url: `${FIXTURE_URL}/api`,
      reuseExistingServer: !process.env.CI,
      stdout: 'ignore',
      stderr: 'pipe',
    },
    {
      command: 'node tools/serve-api-stub.js',
      url: `${STUB_API_URL}/data/2.5/weather?q=London&appid=stub-key`,
      reuseExistingServer: !process.env.CI,
      stdout: 'ignore',
      stderr: 'pipe',
    },
  ],
});
