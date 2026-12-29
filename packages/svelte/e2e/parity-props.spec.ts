import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

/**
 * The props and methods that bring the Svelte grid level with the Vue grid, in a real browser: `isBounded`, `showCloseButton`,
 * `preserveAspectRatio`, `transformScale`, `scrollToItem` and `focusItem`. The stage is 1210px wide with 12 columns and a 10px margin, so one
 * column step is 100px and one row step 160px. Item `a` is 4 columns by 2 rows (390 by 310px) and `c` is a full-width row at y = 5.
 */

interface IBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

const box = async (locator: Locator): Promise<IBox> => {
  const result = await locator.boundingBox();
  if(!result) {
    throw new Error('element has no bounding box');
  }
  return result;
};

const item = (page: Page, id: string): Locator => page.locator(`[data-grid-item-id="${id}"]`);
const closeButton = (page: Page, id: string): Locator => item(page, id).locator('[data-kdl-close-button]');

/** An item's rectangle relative to the stage's top-left corner, in whole pixels. */
const relative = async (page: Page, id: string): Promise<IBox> => {
  const stage = await box(page.getByTestId('stage'));
  const element = await box(item(page, id));
  return { x: Math.round(element.x - stage.x), y: Math.round(element.y - stage.y), width: Math.round(element.width), height: Math.round(element.height) };
};

/** The centre of an element, where a pointer gesture on it starts. */
const centre = async (locator: Locator): Promise<{ x: number; y: number }> => {
  const b = await box(locator);
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};

/** Drags item `a` straight down by `distance` pixels in steps, and drops it. */
const dragDown = async (page: Page, distance: number): Promise<void> => {
  const start = await centre(item(page, 'a'));
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x, start.y + distance / 2, { steps: 10 });
  await page.mouse.move(start.x, start.y + distance, { steps: 10 });
  await page.mouse.up();
};

/** Drags the east handle of item `a` to the right by `distance` pixels in steps, and drops it. */
const resizeEast = async (page: Page, distance: number): Promise<void> => {
  const start = await centre(item(page, 'a').locator('[data-kdl-resize-handle="e"]'));
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x + distance / 2, start.y, { steps: 6 });
  await page.mouse.move(start.x + distance, start.y, { steps: 6 });
  await page.mouse.up();
};

test.describe('isBounded', () => {
  // A 1200px drag has to stay inside the window: Firefox drops a pointer release outside it, which cancels the drag.
  test.use({ viewport: { width: 1280, height: 2000 } });

  test('keeps a dragged item inside the container', async ({ page }) => {
    await page.goto('/?compact=none&bounded=1');
    await expect(item(page, 'a')).toBeVisible();
    const stageHeight = (await box(page.getByTestId('stage'))).height;
    await dragDown(page, 1200);
    await expect(page.getByTestId('log')).toContainText('moved a');
    const a = await relative(page, 'a');
    expect(a.y + a.height).toBeLessThanOrEqual(Math.ceil(stageHeight) + 1);
  });

  test('lets the same drag leave the container when the grid is not bounded', async ({ page }) => {
    await page.goto('/?compact=none');
    await expect(item(page, 'a')).toBeVisible();
    const stageHeight = (await box(page.getByTestId('stage'))).height;
    await dragDown(page, 1200);
    await expect(page.getByTestId('log')).toContainText('moved a');
    // The container grows to the item, so the item ends below the bottom edge the container had when the drag began.
    const a = await relative(page, 'a');
    expect(a.y + a.height).toBeGreaterThan(Math.ceil(stageHeight) + 1);
  });

  test('still moves an item that stays inside the container', async ({ page }) => {
    await page.goto('/?compact=none&bounded=1');
    await expect(item(page, 'a')).toBeVisible();
    await dragDown(page, 160);
    await expect(page.getByTestId('log')).toContainText('moved a 0 1');
    expect((await relative(page, 'a')).y).toBe(170);
  });
});

test.describe('showCloseButton', () => {
  test('shows no close button by default', async ({ page }) => {
    await page.goto('/');
    await expect(item(page, 'a')).toBeVisible();
    await expect(page.locator('[data-kdl-close-button]')).toHaveCount(0);
  });

  test('shows a close button on every item', async ({ page }) => {
    await page.goto('/?close=1');
    await expect(item(page, 'a')).toBeVisible();
    await expect(page.locator('[data-kdl-close-button]')).toHaveCount(3);
  });

  test('reports the item to onRemoveItem and leaves it in the grid', async ({ page }) => {
    await page.goto('/?close=1');
    await closeButton(page, 'b').click();
    await expect(page.getByTestId('log')).toContainText('removed b');
    await expect(item(page, 'b')).toBeVisible();
    await expect(page.locator('[data-grid-item-id]')).toHaveCount(3);
  });

  test('does not start a drag or a move', async ({ page }) => {
    await page.goto('/?close=1');
    await closeButton(page, 'a').click();
    await expect(page.getByTestId('log')).toContainText('removed a');
    await expect(page.getByTestId('log').locator('li', { hasText: /^(move|moved) / })).toHaveCount(0);
  });

  test('is not shown on a static item', async ({ page }) => {
    await page.goto('/?close=1&static=1');
    await expect(item(page, 'c')).toBeVisible();
    await expect(closeButton(page, 'c')).toHaveCount(0);
    await expect(closeButton(page, 'a')).toHaveCount(1);
  });

  test('can be pressed from the keyboard', async ({ page }) => {
    await page.goto('/?close=1');
    await closeButton(page, 'a').focus();
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('log')).toContainText('removed a');
  });
});

test.describe('preserveAspectRatio', () => {
  test('keeps the ratio when an item is widened from its east handle', async ({ page }) => {
    await page.goto('/?aspect=1');
    await expect(item(page, 'a')).toBeVisible();
    await resizeEast(page, 400);
    // 390 by 310 grows to 8 columns (790px) and 790 / (390 / 310) = 628px, which is 4 rows.
    await expect(page.getByTestId('log')).toContainText('resized a 4 8');
  });

  test('changes only the width without the prop', async ({ page }) => {
    await page.goto('/');
    await expect(item(page, 'a')).toBeVisible();
    await resizeEast(page, 400);
    await expect(page.getByTestId('log')).toContainText('resized a 2 8');
  });
});

test.describe('transformScale', () => {
  // The stage is drawn at half size with CSS, so a pointer travels half as far on screen as the item does in the grid.
  test('counts the pointer travel in grid pixels on a scaled stage', async ({ page }) => {
    await page.goto('/?compact=none&scale=0.5');
    await expect(item(page, 'a')).toBeVisible();
    await dragDown(page, 160);
    // 160 screen pixels are 320 grid pixels, which is two row steps.
    await expect(page.getByTestId('log')).toContainText('moved a 0 2');
  });

  test('moves one row step for one row step of travel at the normal scale', async ({ page }) => {
    await page.goto('/?compact=none');
    await expect(item(page, 'a')).toBeVisible();
    await dragDown(page, 160);
    await expect(page.getByTestId('log')).toContainText('moved a 0 1');
  });

  test('ignores a scale that is not a positive number', async ({ page }) => {
    await page.goto('/?compact=none&scale=-1');
    await expect(item(page, 'a')).toBeVisible();
    await dragDown(page, 160);
    await expect(page.getByTestId('log')).toContainText('moved a 0 1');
  });
});

test.describe('focusItem', () => {
  test('moves the focus to the item', async ({ page }) => {
    await page.goto('/');
    await expect(item(page, 'a')).toBeVisible();
    await page.getByTestId('focus-a').click();
    await expect(page.getByTestId('log')).toContainText('focused a');
    await expect(item(page, 'a')).toBeFocused();
  });

  test('does nothing for an id that is not in the grid', async ({ page }) => {
    await page.goto('/');
    await expect(item(page, 'a')).toBeVisible();
    await page.getByTestId('focus-missing').click();
    await expect(page.getByTestId('log')).toContainText('focused missing');
    await expect(page.locator('[data-grid-item-id]:focus')).toHaveCount(0);
  });
});

test.describe('scrollToItem', () => {
  test('settles and leaves the item in view', async ({ page }) => {
    await page.goto('/');
    await expect(item(page, 'a')).toBeVisible();
    await page.getByTestId('scroll-a').click();
    await expect(page.getByTestId('log')).toContainText('scrolled a');
    await expect(item(page, 'a')).toBeInViewport();
  });
});
