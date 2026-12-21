import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

/**
 * Real-pointer drag, resize, placeholder, swap and responsive behaviour of the Svelte grid. The stage is 1210px wide with 12
 * columns and a 10px margin, so one column step is 100px and one row step 160px.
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

test.describe('dragging with the pointer', () => {
  test('moves an item to the column under the pointer', async ({ page }) => {
    await page.goto('/');
    await expect(item(page, 'b')).toBeVisible();
    const start = await centre(item(page, 'b'));
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(start.x + 200, start.y, { steps: 8 });
    await page.mouse.move(start.x + 400, start.y, { steps: 8 });
    await page.mouse.up();
    await expect.poll(async () => (await relative(page, 'b')).x).toBe(810);
    const log = page.getByTestId('log');
    await expect(log).toContainText('moved b 8 0');
  });

  test('shows the placeholder only while dragging', async ({ page }) => {
    await page.goto('/');
    await expect(item(page, 'b')).toBeVisible();
    await expect(page.locator('[data-kdl-placeholder]')).toHaveCount(0);
    const start = await centre(item(page, 'b'));
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(start.x + 300, start.y, { steps: 10 });
    await expect(page.locator('[data-kdl-placeholder]')).toHaveCount(1);
    await expect(page.locator('.kdl-grid-layout--active-drag')).toHaveCount(1);
    await page.mouse.up();
    await expect(page.locator('[data-kdl-placeholder]')).toHaveCount(0);
  });

  test('treats a click without movement as no move', async ({ page }) => {
    await page.goto('/');
    await expect(item(page, 'b')).toBeVisible();
    const start = await centre(item(page, 'b'));
    await page.mouse.click(start.x, start.y);
    await expect(page.getByTestId('log')).not.toContainText('moved');
    expect((await relative(page, 'b')).x).toBe(410);
  });

  test('pushes the item that is in the way', async ({ page }) => {
    await page.goto('/');
    await expect(item(page, 'a')).toBeVisible();
    const start = await centre(item(page, 'b'));
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(start.x - 200, start.y, { steps: 8 });
    await page.mouse.move(start.x - 400, start.y, { steps: 8 });
    await page.mouse.up();
    await expect.poll(async () => (await relative(page, 'b')).x).toBe(10);
    await expect.poll(async () => (await relative(page, 'a')).y).toBeGreaterThan(10);
  });

  test('swaps the two items in swap mode', async ({ page }) => {
    await page.goto('/?collision=swap');
    await expect(item(page, 'a')).toBeVisible();
    const start = await centre(item(page, 'b'));
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    // One jump, straight onto the other item: a swap only happens when the drag lands on exactly one item whose swap leaves no
    // overlap, and a slow drag would first push that item away (the push stays in the layout) before it could be swapped.
    await page.mouse.move(start.x - 400, start.y);
    await page.mouse.up();
    await expect.poll(async () => (await relative(page, 'b')).x).toBe(10);
    await expect.poll(async () => (await relative(page, 'a')).x).toBe(410);
  });
});

test.describe('resizing with the pointer', () => {
  test('grows an item from its south-east handle', async ({ page }) => {
    await page.goto('/');
    await expect(item(page, 'a')).toBeVisible();
    const start = await centre(item(page, 'a').locator('[data-kdl-resize-handle="se"]'));
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(start.x + 50, start.y + 80, { steps: 6 });
    await page.mouse.move(start.x + 100, start.y + 160, { steps: 6 });
    await page.mouse.up();
    await expect.poll(async () => (await relative(page, 'a')).width).toBe(490);
    expect((await relative(page, 'a')).height).toBe(470);
    await expect(page.getByTestId('log')).toContainText('resized a 3 5');
  });

  test('widens an item from its east handle without moving it', async ({ page }) => {
    await page.goto('/');
    await expect(item(page, 'b')).toBeVisible();
    const start = await centre(item(page, 'b').locator('[data-kdl-resize-handle="e"]'));
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(start.x + 100, start.y, { steps: 6 });
    await page.mouse.up();
    await expect.poll(async () => (await relative(page, 'b')).width).toBe(490);
    expect((await relative(page, 'b')).x).toBe(410);
  });
});

test.describe('responsive', () => {
  test('reports the breakpoint of the stage width', async ({ page }) => {
    await page.goto('/?responsive=1');
    await expect(item(page, 'a')).toBeVisible();
    await expect(page.getByTestId('log')).toContainText('breakpoint lg');
  });

  test('reports no breakpoint when responsive is off', async ({ page }) => {
    await page.goto('/');
    await expect(item(page, 'a')).toBeVisible();
    await expect(page.getByTestId('log')).not.toContainText('breakpoint');
  });
});
