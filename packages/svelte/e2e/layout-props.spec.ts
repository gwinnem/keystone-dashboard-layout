import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

/**
 * The layout props of the grid that only had unit tests, in a real browser: `heightMode`, `horizontalShift` and `restoreOnDrag`.
 * The stage is 1210px wide with 12 columns and a 10px margin, so one column step is 100px and one row step 160px. The default
 * layout is `a` and `b` side by side (4 columns by 2 rows each) with a full-width row `c` at y = 5; the `stack` scenario is `a`
 * above `b` in the first four columns.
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
const root = (page: Page): Locator => page.locator('[data-testid="stage"] .kdl-grid-layout');

/** An item's top-left corner relative to the stage's, in whole pixels. */
const relative = async (page: Page, id: string): Promise<{ x: number; y: number }> => {
  const stage = await box(page.getByTestId('stage'));
  const element = await box(item(page, id));
  return { x: Math.round(element.x - stage.x), y: Math.round(element.y - stage.y) };
};

/** Presses on the middle of item `a` and moves the pointer by `dx`, `dy` pixels in steps; the button stays down. */
const dragAndHold = async (page: Page, dx: number, dy: number): Promise<void> => {
  const b = await box(item(page, 'a'));
  const x = b.x + b.width / 2;
  const y = b.y + b.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx / 2, y + dy / 2, { steps: 10 });
  await page.mouse.move(x + dx, y + dy, { steps: 10 });
};

/** Presses on the middle of item `a` and moves the pointer right by `distance` pixels in steps; the button stays down. */
const dragRightAndHold = (page: Page, distance: number): Promise<void> => dragAndHold(page, distance, 0);

/** The inline style of the grid's root element, which is what `heightMode` writes. */
const inlineStyle = (page: Page, property: 'height' | 'overflowY'): Promise<string> =>
  root(page).evaluate((element, name) => (element as HTMLElement).style[name], property);

test.describe('heightMode', () => {
  test('sizes the container to the layout when no mode is set', async ({ page }) => {
    await page.goto('/?compact=none');
    await expect(item(page, 'a')).toBeVisible();
    // Six rows of 150px with seven 10px gaps.
    expect(await inlineStyle(page, 'height')).toBe('970px');
    expect(await inlineStyle(page, 'overflowY')).toBe('');
  });

  test('auto sizes the container to the layout', async ({ page }) => {
    await page.goto('/?compact=none&height=auto');
    await expect(item(page, 'a')).toBeVisible();
    expect(await inlineStyle(page, 'height')).toBe('970px');
    expect(await inlineStyle(page, 'overflowY')).toBe('');
  });

  test('fixed sets no height and no overflow', async ({ page }) => {
    await page.goto('/?compact=none&height=fixed');
    await expect(item(page, 'a')).toBeVisible();
    expect(await inlineStyle(page, 'height')).toBe('');
    expect(await inlineStyle(page, 'overflowY')).toBe('');
  });

  test('scroll sets no height and scrolls vertically', async ({ page }) => {
    await page.goto('/?compact=none&height=scroll');
    await expect(item(page, 'a')).toBeVisible();
    expect(await inlineStyle(page, 'height')).toBe('');
    await expect(root(page)).toHaveCSS('overflow-y', 'auto');
  });

  test('fit fills the parent and scrolls vertically', async ({ page }) => {
    await page.goto('/?compact=none&height=fit');
    await expect(item(page, 'a')).toBeVisible();
    expect(await inlineStyle(page, 'height')).toBe('100%');
    await expect(root(page)).toHaveCSS('overflow-y', 'auto');
  });

  test('ignores a mode that does not exist', async ({ page }) => {
    await page.goto('/?compact=none&height=bogus');
    await expect(item(page, 'a')).toBeVisible();
    expect(await inlineStyle(page, 'height')).toBe('970px');
  });
});

test.describe('horizontalShift', () => {
  // `a` is four columns wide and `b` starts at column 4, so any move to the right crosses `b`. Dragging `a` four columns lands it
  // exactly on `b`.
  test('pushes the item that is crossed down when the prop is off', async ({ page }) => {
    await page.goto('/?compact=none');
    await expect(item(page, 'a')).toBeVisible();
    await dragRightAndHold(page, 400);
    await page.mouse.up();
    await expect(page.getByTestId('log')).toContainText('moved a 4 0');
    await expect.poll(async () => (await relative(page, 'b')).y).toBeGreaterThan(10);
    expect((await relative(page, 'b')).x).toBe(410);
  });

  test('moves the item that is crossed back by the width of the mover when the prop is on', async ({ page }) => {
    await page.goto('/?compact=none&shift=1');
    await expect(item(page, 'a')).toBeVisible();
    await dragRightAndHold(page, 400);
    await page.mouse.up();
    await expect(page.getByTestId('log')).toContainText('moved a 4 0');
    // `b` hops from column 4 to column 0, on the row `a` left: the two trade places.
    await expect.poll(() => relative(page, 'b')).toEqual({ x: 10, y: 10 });
  });

  test('leaves items alone that are not crossed', async ({ page }) => {
    await page.goto('/?compact=none&shift=1');
    await expect(item(page, 'a')).toBeVisible();
    await dragAndHold(page, 0, 160);
    await page.mouse.up();
    // One row down is clear of `b`, which is beside `a`.
    await expect(page.getByTestId('log')).toContainText('moved a 0 1');
    expect(await relative(page, 'b')).toEqual({ x: 410, y: 10 });
  });
});

test.describe('restoreOnDrag', () => {
  test('lets the item below rise into the gap while an item is dragged away, by default', async ({ page }) => {
    await page.goto('/?scenario=stack');
    await expect(item(page, 'b')).toBeVisible();
    expect((await relative(page, 'b')).y).toBe(330);
    await dragRightAndHold(page, 400);
    await expect.poll(async () => (await relative(page, 'b')).y).toBe(10);
    await page.mouse.up();
  });

  test('keeps the item below where it stood while an item is dragged away', async ({ page }) => {
    await page.goto('/?scenario=stack&restore=1');
    await expect(item(page, 'b')).toBeVisible();
    await dragRightAndHold(page, 400);
    // The dragged item has left column 0; without the prop `b` would now be on row 0.
    await expect(page.locator('.kdl-grid-layout--active-drag')).toHaveCount(1);
    await expect.poll(async () => (await relative(page, 'b')).y).toBe(330);
    await page.mouse.up();
    await expect(page.getByTestId('log')).toContainText('moved a 4 0');
  });

  test('compacts freely again once the drag is over', async ({ page }) => {
    await page.goto('/?scenario=stack&restore=1');
    await expect(item(page, 'b')).toBeVisible();
    await dragRightAndHold(page, 400);
    await expect.poll(async () => (await relative(page, 'b')).y).toBe(330);
    await page.mouse.up();
    await expect(page.getByTestId('log')).toContainText('moved a 4 0');
    // The floor lasts for the drag only: once it is dropped `b` rises into the gap.
    await expect.poll(async () => (await relative(page, 'b')).y).toBe(10);
  });
});
