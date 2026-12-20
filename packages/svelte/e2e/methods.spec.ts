import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

/**
 * The imperative methods of the bound GridLayout in a real browser. The fixture has two buttons: "Tidy up" calls `compactNow()` and
 * "Duplicate a" calls `duplicateItem('a')`. The stage is 1210px wide with 12 columns and a 10px margin, so one column is 90px and a
 * row is 150px plus the 10px margin.
 */

const item = (page: Page, id: string): Locator => page.locator(`[data-grid-item-id="${id}"]`);

/** An item's top edge relative to the stage's top edge, in whole pixels. */
const topOf = async (page: Page, id: string): Promise<number> => {
  const stage = await page.getByTestId('stage').boundingBox();
  const element = await item(page, id).boundingBox();
  if(!stage || !element) {
    throw new Error('element has no bounding box');
  }
  return Math.round(element.y - stage.y);
};

test.describe('compactNow', () => {
  test('closes a gap that automatic compaction left open', async ({ page }) => {
    await page.goto('/?compact=none');
    await expect(item(page, 'c')).toBeVisible();
    // Row 5: 5 * (150 + 10) + 10.
    expect(await topOf(page, 'c')).toBe(810);
    await page.getByTestId('tidy').click();
    await expect.poll(() => topOf(page, 'c')).toBe(330);
  });

  test('tells the consumer the layout was updated', async ({ page }) => {
    await page.goto('/?compact=none');
    await expect(item(page, 'c')).toBeVisible();
    await page.getByTestId('tidy').click();
    await expect(page.getByTestId('log').locator('li', { hasText: 'updated' })).not.toHaveCount(0);
  });

  test('changes nothing visible for a grid that is already compact', async ({ page }) => {
    await page.goto('/');
    await expect(item(page, 'c')).toBeVisible();
    const before = await topOf(page, 'c');
    await page.getByTestId('tidy').click();
    expect(await topOf(page, 'c')).toBe(before);
  });
});

test.describe('duplicateItem', () => {
  test('adds a copy of the item and reports its id', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('[data-grid-item-id]')).toHaveCount(3);
    await page.getByTestId('duplicate').click();
    await expect(page.locator('[data-grid-item-id]')).toHaveCount(4);
    await expect(item(page, 'a-copy')).toBeVisible();
    await expect(page.getByTestId('log').locator('li', { hasText: 'duplicated a-copy' })).toHaveCount(1);
  });

  test('gives each further copy its own id', async ({ page }) => {
    await page.goto('/');
    await expect(item(page, 'a')).toBeVisible();
    await page.getByTestId('duplicate').click();
    await expect(item(page, 'a-copy')).toBeVisible();
    await page.getByTestId('duplicate').click();
    await expect(item(page, 'a-copy-2')).toBeVisible();
    await expect(page.locator('[data-grid-item-id]')).toHaveCount(5);
  });
});
