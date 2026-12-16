const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

/**
 * Accessibility check on the controlled fixture, not on the real page.
 *
 * Reason: a rule that fails on someone else's page cannot be fixed here, so it
 * would only add noise a reader learns to ignore. On the fixture the rule is
 * ours to keep green, which is what makes the check mean something.
 *
 * Only serious and critical impacts fail the run. Minor findings are printed so
 * they stay visible without turning the suite red over a preference.
 */
test.describe('Accessibility, fixture page', () => {
  test('has no serious or critical accessibility violations', async ({ page }) => {
    await page.goto('/api');

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    const blocking = results.violations.filter(
      (violation) => violation.impact === 'serious' || violation.impact === 'critical'
    );

    const summary = blocking.map(
      (violation) =>
        `${violation.id} (${violation.impact}): ${violation.help} -> ${violation.nodes.length} node`
    );
    expect(summary, `violations: ${summary.join('; ')}`).toEqual([]);

    const minor = results.violations.filter((violation) => !blocking.includes(violation));
    if (minor.length > 0) {
      console.log(`Catatan aksesibilitas ringan: ${minor.map((v) => v.id).join(', ')}`);
    }
  });
});
