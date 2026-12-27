import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';

/** The source of the example registry; the slugs and titles are read from it so the tests cannot drift from the app. */
const registry = readFileSync(path.join(import.meta.dirname, '..', 'src', 'examples.ts'), 'utf-8');

/** The slug of every example, in the order of the navigation. */
const slugs = [...registry.matchAll(/slug:\s*'([^']+)'/g)].map(match => match[1]);

/** The title of every example, in the order of the navigation. */
const titles = [...registry.matchAll(/title:\s*'([^']+)'/g)].map(match => match[1]);

/** A grid that is on the page and has left its settling state. */
const settledGrid = '.kdl-grid-layout:not([data-kdl-settling])';

/**
 * Waits for the grid of the current page to leave its settling state. When it never does, the console errors and page errors of the
 * page are reported first, since an error thrown while the grid starts is what usually keeps it from settling.
 * @param page The page to wait on.
 * @param problems The list filled by {@link watchProblems} for the same page.
 */
async function expectSettledGrid(page: Page, problems: string[]): Promise<void> {
  try {
    await expect(page.locator(settledGrid).first()).toBeVisible();
  } catch(error) {
    expect(problems, 'the grid did not settle; the page reported').toEqual([]);
    throw error;
  }
}

/**
 * Collects the console errors and uncaught page errors of a page, so a test can require that there were none.
 * @param page The page to watch.
 * @returns The list the problems are pushed to as they happen.
 */
function watchProblems(page: Page): string[] {
  const problems: string[] = [];
  page.on('console', message => {
    if(message.type() === 'error') {
      problems.push(`console error: ${message.text()}`);
    }
  });
  page.on('pageerror', error => problems.push(`page error: ${error.message}`));
  return problems;
}

test.describe('examples registry', () => {
  test('lists every example once, each with a title', () => {
    expect(slugs.length).toBeGreaterThan(0);
    expect(titles).toHaveLength(slugs.length);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(new Set(titles).size).toBe(titles.length);
  });
});

test.describe('navigation', () => {
  test('lists one link per example and marks the first as current by default', async ({ page }) => {
    await page.goto('./');
    const links = page.getByRole('navigation', { name: 'Examples' }).getByRole('link');
    await expect(links).toHaveCount(slugs.length);
    await expect(links.first()).toHaveAttribute('aria-current', 'page');
    await expect(page.getByRole('heading', { level: 2 })).toHaveText(titles[0]);
  });

  test('falls back to the first example for an unknown route', async ({ page }) => {
    await page.goto('./#/no-such-example');
    await expect(page.getByRole('heading', { level: 2 })).toHaveText(titles[0]);
    await expect(page.locator(settledGrid).first()).toBeVisible();
  });

  test('follows the hash when the link of another example is clicked', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('navigation', { name: 'Examples' }).getByRole('link', { name: titles[1], exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`#/${slugs[1]}$`));
    await expect(page.getByRole('heading', { level: 2 })).toHaveText(titles[1]);
    await expect(page.getByRole('link', { name: titles[1], exact: true })).toHaveAttribute('aria-current', 'page');
    await expect(page.getByRole('link', { name: titles[0], exact: true })).not.toHaveAttribute('aria-current', 'page');
  });

  test('follows the hash when it changes without a reload', async ({ page }) => {
    await page.goto('./#/' + slugs[0]);
    await page.evaluate(slug => { window.location.hash = `#/${slug}`; }, slugs[slugs.length - 1]);
    await expect(page.getByRole('heading', { level: 2 })).toHaveText(titles[titles.length - 1]);
  });

  test('accepts a route written without the slash', async ({ page }) => {
    await page.goto(`./#${slugs[2]}`);
    await expect(page.getByRole('heading', { level: 2 })).toHaveText(titles[2]);
  });
});

test.describe('every example', () => {
  for(const [index, slug] of slugs.entries()) {
    test(`"${slug}" renders a settled grid with no errors`, async ({ page }) => {
      const problems = watchProblems(page);
      await page.goto(`./#/${slug}`);
      await expect(page.getByRole('heading', { level: 2 })).toHaveText(titles[index]);
      await expect(page.getByRole('navigation', { name: 'Examples' }).locator('[aria-current="page"]')).toHaveCount(1);
      await expectSettledGrid(page, problems);
      await expect(page.locator('.kdl-grid-item').first()).toBeVisible();
      expect(problems).toEqual([]);
    });
  }
});

test.describe('accessibility', () => {
  for(const [index, slug] of slugs.entries()) {
    test(`"${slug}" has no axe violations`, async ({ page }) => {
      const problems = watchProblems(page);
      await page.goto(`./#/${slug}`);
      await expect(page.getByRole('heading', { level: 2 })).toHaveText(titles[index]);
      await expectSettledGrid(page, problems);
      const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
      // The report names the example and each violated rule with the elements involved, so the example that broke is obvious.
      const report = results.violations.map(violation => `${slug}: ${violation.id} (${violation.impact}) on ${violation.nodes.map(node => node.target.join(' ')).join(' | ')}`);
      expect(report, report.join('\n')).toEqual([]);
    });
  }
});

test.describe('examples behaviour', () => {
  test('the basic example shows its three items', async ({ page }) => {
    await page.goto('./#/basic-drag-resize');
    await expect(page.locator(settledGrid)).toBeVisible();
    await expect(page.locator('.kdl-grid-item')).toHaveCount(3);
  });

  test('the grid lines example switches the lines on and off', async ({ page }) => {
    await page.goto('./#/grid-lines');
    const grid = page.locator(settledGrid);
    await expect(grid).toHaveClass(/kdl-grid-layout--grid-lines/);
    await page.getByLabel('Grid lines').uncheck();
    await expect(grid).not.toHaveClass(/kdl-grid-layout--grid-lines/);
    await page.getByLabel('Grid lines').check();
    await expect(grid).toHaveClass(/kdl-grid-layout--grid-lines/);
  });

  test('switching from one example to another and back leaves no error', async ({ page }) => {
    const problems = watchProblems(page);
    await page.goto(`./#/${slugs[0]}`);
    for(const slug of [slugs[1], slugs[2], slugs[0]]) {
      await page.evaluate(next => { window.location.hash = `#/${next}`; }, slug);
      await expect(page.locator(settledGrid).first()).toBeVisible();
    }
    expect(problems).toEqual([]);
  });
});
