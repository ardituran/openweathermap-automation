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

// The baseline is stored from the ubuntu-24.04 CI runner. Font metrics differ
// between operating systems and even between Linux images, so a laptop run
// compares against pixels rendered somewhere else and fails by a few pixels.
// The case therefore runs on CI only and skips everywhere else with a reason.
// Update the baseline with the temporary workflow described in
// docs/maintenance-guide.md in the qa-workspace-guide repo.
test.skip(
  !process.env.CI,
  'the stored baseline is rendered on the ubuntu-24.04 CI runner, so this case runs on CI only',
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
