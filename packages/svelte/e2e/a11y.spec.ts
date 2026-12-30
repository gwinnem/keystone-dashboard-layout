import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

/**
 * Automated accessibility checks (axe) of the Svelte grid in each state the fixture can show. A failure names the scenario and each
 * violated rule with the elements involved, so the example that broke is obvious from the report.
 */

const scenarios: { name: string; query: string }[] = [
  { name: 'default grid', query: '' },
  { name: 'empty grid', query: '?scenario=empty' },
  { name: 'mirrored grid', query: '?mirrored=1' },
  { name: 'multi-select with undo', query: '?multi=1&undo=1' },
  { name: 'maximize buttons', query: '?maximize=1' },
  { name: 'alignment guides', query: '?guides=1' },
  { name: 'two grids with cross-grid drag', query: '?cross=1' },
  { name: 'save and load controls', query: '?persist=1' },
];

/**
 * Waits until the page is still: the grid has left its settling state (item transitions are off until then), the fonts are loaded and
 * no animation is running. axe reads colours and sizes at the moment it runs, so a page caught half-way through a load or a
 * transition gives a different answer from run to run; waiting for the page to be still removes the cause, where a retry would only
 * hide it.
 */
async function waitUntilStill(page: Page): Promise<void> {
  await expect(page.locator('[data-kdl-settling]')).toHaveCount(0);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(document.getAnimations().map(animation => animation.finished.catch(() => undefined)));
  });
}

/** Runs axe on the whole page, once it is still, and fails with a readable list of violations. */
async function expectNoViolations(page: Page, name: string): Promise<void> {
  await waitUntilStill(page);
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  const report = results.violations.map(violation => `${name}: ${violation.id} (${violation.impact}) on ${violation.nodes.map(node => node.target.join(' ')).join(' | ')}`);
  expect(report, report.join('\n')).toEqual([]);
}

for(const scenario of scenarios) {
  test(`a11y: ${scenario.name} has no axe violations`, async ({ page }) => {
    await page.goto(`/${scenario.query}`);
    await expect(page.getByTestId('stage')).toBeVisible();
    await expectNoViolations(page, scenario.name);
  });
}

test('a11y: a grid with a focused and a moved item has no axe violations', async ({ page }) => {
  await page.goto('/?compact=none');
  await page.locator('[data-testid="stage"] [data-grid-item-id="b"]').focus();
  await page.keyboard.press('ArrowRight');
  await expectNoViolations(page, 'after a keyboard move');
});

test('a11y: items expose a group role with a role description and can take focus', async ({ page }) => {
  await page.goto('/');
  const first = page.locator('[data-testid="stage"] [data-grid-item-id="a"]');
  await expect(first).toHaveAttribute('role', 'group');
  await expect(first).toHaveAttribute('aria-roledescription', /.+/);
  await expect(first).toHaveAttribute('tabindex', '0');
});
