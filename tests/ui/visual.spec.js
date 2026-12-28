const { test, expect } = require('@playwright/test');

/**
 * Visual check on the fixture only, never on the live site.
 *
 * The live page belongs to a third party and gets redesigned without warning,
 * so a screenshot there would be red for reasons nobody here can fix. On the
 * fixture a diff means someone changed the markup or the CSS, which is exactly
 * what the UI suite is written against.
 *
 * Playwright adds the project name and the platform to the file name, so
 * desktop and mobile get one baseline each. The tolerance is 1% of pixels,
 * enough to ignore anti-aliasing noise between machines and still catch a
 * moved card or a changed colour.
 */
// A full page screenshot compared pixel by pixel is heavier than the rest of
// the UI suite, and video encoding on a small machine pushed the teardown past
// the default timeout. No video here, the screenshot is the artifact.
test.use({ video: 'off', trace: 'off' });

// Font rendering differs between operating systems, so the baseline is stored
// for Linux, the platform CI runs on. On a laptop with another system the case
// skips with a reason instead of failing on pixels nobody can control.
test.skip(
  process.platform !== 'linux',
  `the stored baseline is rendered on Linux. Run npx playwright test tests/ui/visual.spec.js --update-snapshots to compare on ${process.platform}.`,
);

test.describe('Fixture visual check', () => {
  test.slow();

  test('the API fixture page matches its stored screenshot', async ({ page }) => {
    await page.goto('/api');

    await expect(page).toHaveScreenshot('api-page.png', {
      fullPage: true,
      animations: 'disabled',
      maxDiffPixelRatio: 0.01,
    });
  });
});
