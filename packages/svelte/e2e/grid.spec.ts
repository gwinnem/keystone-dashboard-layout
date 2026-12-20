import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

/**
 * Rendering, positioning and callback behaviour of the Svelte grid in a real browser. The stage is 1210px wide with 12 columns and
 * a 10px margin, so one column is exactly 90px and every expected pixel value below follows from that.
 */

interface IBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

type TKdlWindow = { __kdl: { moveItem: (id: string, x: number, y: number, final?: boolean) => void; resizeItem: (id: string, w: number, h: number, final?: boolean) => void } };

const box = async (locator: Locator): Promise<IBox> => {
  const result = await locator.boundingBox();
  if(!result) {
    throw new Error('element has no bounding box');
  }
  return result;
};

const item = (page: Page, id: string): Locator => page.locator(`[data-grid-item-id="${id}"]`);

/** An item's box relative to the stage's top-left corner. */
const relative = async (page: Page, id: string): Promise<IBox> => {
  const stage = await box(page.getByTestId('stage'));
  const element = await box(item(page, id));
  return { x: Math.round(element.x - stage.x), y: Math.round(element.y - stage.y), width: Math.round(element.width), height: Math.round(element.height) };
};

test.describe('rendering and positioning', () => {
  test('renders one element per layout entry with its content', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('[data-grid-item-id]')).toHaveCount(3);
    await expect(page.getByTestId('content-a')).toHaveText('a');
  });

  test('ends its settling state once the width is measured', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.kdl-grid-layout')).not.toHaveAttribute('data-kdl-settling', /.*/);
  });

  test('draws the items at their measured positions from the start, with no animation from the seed width', async ({ page }) => {
    await page.goto('/');
    await expect(item(page, 'a')).toBeVisible();
    // Read at once, with no polling: the item must already be where the maths put it, not part-way through a transition.
    expect(await relative(page, 'a')).toEqual({ x: 10, y: 10, width: 390, height: 310 });
    expect(await relative(page, 'c')).toEqual({ x: 10, y: 330, width: 1190, height: 150 });
  });

  test('places an item from the column and row maths', async ({ page }) => {
    await page.goto('/');
    await expect(item(page, 'a')).toBeVisible();
    expect(await relative(page, 'a')).toEqual({ x: 10, y: 10, width: 390, height: 310 });
    expect(await relative(page, 'b')).toEqual({ x: 410, y: 10, width: 390, height: 310 });
  });

  test('compacts an item placed too far down', async ({ page }) => {
    await page.goto('/');
    await expect(item(page, 'c')).toBeVisible();
    // `c` asks for row 5 but nothing is above it past row 2, so it floats up to row 2: top = 150 * 2 + 3 * 10.
    expect((await relative(page, 'c')).y).toBe(330);
    expect((await relative(page, 'c')).width).toBe(1190);
  });

  test('sizes the container to the layout', async ({ page }) => {
    await page.goto('/');
    await expect(item(page, 'c')).toBeVisible();
    // Three rows: 3 * (150 + 10) + 10.
    expect(Math.round((await box(page.locator('.kdl-grid-layout'))).height)).toBe(490);
  });

  test('renders an empty layout as a one-margin container', async ({ page }) => {
    await page.goto('/?scenario=empty');
    await expect(page.locator('.kdl-grid-layout')).toBeVisible();
    await expect(page.locator('[data-grid-item-id]')).toHaveCount(0);
    expect(Math.round((await box(page.locator('.kdl-grid-layout'))).height)).toBe(10);
  });

  test('positions with top and left when transforms are off', async ({ page }) => {
    await page.goto('/?transforms=0');
    await expect(item(page, 'b')).toBeVisible();
    await expect(item(page, 'b')).toHaveCSS('left', '410px');
    await expect(item(page, 'b')).toHaveCSS('top', '10px');
    expect(await relative(page, 'b')).toEqual({ x: 410, y: 10, width: 390, height: 310 });
  });

  test('mirrors the grid right to left', async ({ page }) => {
    await page.goto('/?mirrored=1');
    await expect(item(page, 'a')).toBeVisible();
    // Mirrored, `a` sits 10px from the right edge: 1210 - 10 - 390.
    expect((await relative(page, 'a')).x).toBe(810);
  });
});

test.describe('accessibility', () => {
  test('describes an interactive item and links its instructions', async ({ page }) => {
    await page.goto('/');
    const element = item(page, 'a');
    await expect(element).toHaveAttribute('aria-roledescription', 'Draggable, resizable item');
    const describedBy = await element.getAttribute('aria-describedby');
    await expect(page.locator(`#${describedBy}`)).toHaveText('Press arrow keys to move. Press shift plus arrow keys to resize.');
  });
});

test.describe('moving and resizing through the context', () => {
  test('moves an item and reports it through the callbacks', async ({ page }) => {
    await page.goto('/');
    await expect(item(page, 'b')).toBeVisible();
    await page.evaluate(() => (window as unknown as TKdlWindow).__kdl.moveItem('b', 8, 0, true));
    await expect.poll(async () => (await relative(page, 'b')).x).toBe(810);
    const log = page.getByTestId('log');
    await expect(log).toContainText('move b 8 0');
    await expect(log).toContainText('moved b 8 0');
  });

  test('keeps a moved item inside the columns', async ({ page }) => {
    await page.goto('/');
    await expect(item(page, 'b')).toBeVisible();
    await page.evaluate(() => (window as unknown as TKdlWindow).__kdl.moveItem('b', 99, 0, true));
    // `b` is 4 wide, so the last valid column is 8.
    await expect.poll(async () => (await relative(page, 'b')).x).toBe(810);
  });

  test('resizes an item and reports it through the callbacks', async ({ page }) => {
    await page.goto('/');
    await expect(item(page, 'a')).toBeVisible();
    await page.evaluate(() => (window as unknown as TKdlWindow).__kdl.resizeItem('a', 3, 2, true));
    await expect.poll(async () => (await relative(page, 'a')).width).toBe(290);
    expect((await relative(page, 'a')).height).toBe(310);
    const log = page.getByTestId('log');
    await expect(log).toContainText('resize a 2 3');
    await expect(log).toContainText('resized a 2 3');
  });

  test('pushes an item away when another moves onto it', async ({ page }) => {
    await page.goto('/');
    await expect(item(page, 'a')).toBeVisible();
    await page.evaluate(() => (window as unknown as TKdlWindow).__kdl.moveItem('b', 0, 0, true));
    await expect.poll(async () => (await relative(page, 'b')).x).toBe(10);
    // `a` was in the way, so it drops below `b`: row 2.
    await expect.poll(async () => (await relative(page, 'a')).y).toBe(330);
  });
});
