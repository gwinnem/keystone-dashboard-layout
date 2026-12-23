import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

/**
 * The advanced interaction of the Svelte grid in a real browser: selection, group move, align, undo and redo, guides, maximize,
 * dragging between grids and dropping from outside. The stage is 1210px wide with 12 columns and a 10px margin, so one column step
 * is 100px and one row step 160px. The fixture starts with `a` (0,0 4x2), `b` (4,0 4x2) and `c` (a full-width row below them).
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

const item = (page: Page, id: string): Locator => page.locator(`[data-testid="stage"] [data-grid-item-id="${id}"]`);

/** An item's left edge relative to the stage's left edge, in whole pixels. */
const leftOf = async (page: Page, id: string): Promise<number> => {
  const stage = await box(page.getByTestId('stage'));
  const element = await box(item(page, id));
  return Math.round(element.x - stage.x);
};

const centre = async (locator: Locator): Promise<{ x: number; y: number }> => {
  const b = await box(locator);
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};

/** Presses on the centre of an element and drags the pointer by an offset; the button is released unless `release` is false. */
async function dragBy(page: Page, locator: Locator, dx: number, dy: number, release = true): Promise<void> {
  const start = await centre(locator);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x + dx / 2, start.y + dy / 2, { steps: 8 });
  await page.mouse.move(start.x + dx, start.y + dy, { steps: 8 });
  if(release) {
    await page.mouse.up();
  }
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 1300 });
});

test.describe('selection', () => {
  test('does not select without multiSelect', async ({ page }) => {
    await page.goto('/');
    await item(page, 'a').click();
    await expect(page.getByTestId('log')).not.toContainText('selected');
  });

  test('selects with a click and adds with Ctrl', async ({ page }) => {
    await page.goto('/?multi=1');
    await item(page, 'a').click();
    await expect(page.getByTestId('log')).toContainText('selected a');
    await item(page, 'b').click({ modifiers: ['Control'] });
    await expect(page.getByTestId('log')).toContainText('selected a,b');
    await expect(item(page, 'a')).toHaveClass(/selected/);
    await expect(item(page, 'b')).toHaveClass(/selected/);
    await expect(item(page, 'c')).not.toHaveClass(/selected/);
  });

  test('clears the selection with a click on the background', async ({ page }) => {
    await page.goto('/?multi=1');
    await item(page, 'a').click();
    await page.locator('[data-testid="stage"] .kdl-grid-layout').click({ position: { x: 1100, y: 300 } });
    await expect(page.getByTestId('log').locator('li').last()).toHaveText('selected ');
    await expect(item(page, 'a')).not.toHaveClass(/selected/);
  });

  test('moves the whole selection together, keeping the distance between the items', async ({ page }) => {
    await page.goto('/?multi=1');
    await item(page, 'a').click();
    await item(page, 'b').click({ modifiers: ['Control'] });
    await dragBy(page, item(page, 'b'), 200, 0);
    await expect.poll(() => leftOf(page, 'b')).toBe(610);
    await expect.poll(() => leftOf(page, 'a')).toBe(210);
  });

  test('moves only the dragged item when it is not part of the selection', async ({ page }) => {
    await page.goto('/?multi=1');
    await item(page, 'a').click();
    await dragBy(page, item(page, 'b'), 200, 0);
    await expect.poll(() => leftOf(page, 'b')).toBe(610);
    expect(await leftOf(page, 'a')).toBe(10);
  });

  test('does not let a click that ends a drag change the selection', async ({ page }) => {
    await page.goto('/?multi=1');
    await item(page, 'a').click();
    await dragBy(page, item(page, 'b'), 200, 0);
    await expect.poll(() => leftOf(page, 'b')).toBe(610);
    await expect(page.getByTestId('log')).not.toContainText('selected b');
  });
});

test.describe('align and distribute', () => {
  test('aligns the left edges of the selected items to the first one selected, which stays put', async ({ page }) => {
    // No compaction, so the two items may share a place and the result is just the alignment.
    await page.goto('/?multi=1&compact=none');
    await item(page, 'b').click();
    await item(page, 'a').click({ modifiers: ['Control'] });
    expect(await leftOf(page, 'a')).toBe(10);
    await page.getByTestId('align').click();
    await expect(page.getByTestId('log')).toContainText('align true');
    await expect.poll(() => leftOf(page, 'a')).toBe(410);
    expect(await leftOf(page, 'b')).toBe(410);
  });

  test('does nothing for a selection of one', async ({ page }) => {
    await page.goto('/?multi=1');
    await item(page, 'a').click();
    await page.getByTestId('align').click();
    await page.getByTestId('distribute').click();
    await expect(page.getByTestId('log')).toContainText('align false');
    await expect(page.getByTestId('log')).toContainText('distribute false');
  });
});

test.describe('undo and redo', () => {
  test('undoes and redoes a drag as one step', async ({ page }) => {
    await page.goto('/?undo=1');
    await expect(item(page, 'b')).toBeVisible();
    await dragBy(page, item(page, 'b'), 200, 0);
    await expect.poll(() => leftOf(page, 'b')).toBe(610);
    await page.getByTestId('undo').click();
    await expect.poll(() => leftOf(page, 'b')).toBe(410);
    await page.getByTestId('redo').click();
    await expect.poll(() => leftOf(page, 'b')).toBe(610);
  });

  test('undoes with the keyboard', async ({ page }) => {
    await page.goto('/?undo=1');
    await dragBy(page, item(page, 'b'), 200, 0);
    await expect.poll(() => leftOf(page, 'b')).toBe(610);
    await page.getByTestId('duplicate').click();
    await expect(item(page, 'a-copy')).toBeVisible();
    await item(page, 'a').focus();
    await page.keyboard.press('Control+z');
    await expect(item(page, 'a-copy')).toHaveCount(0);
    await page.keyboard.press('Control+Shift+z');
    await expect(item(page, 'a-copy')).toBeVisible();
  });

  test('has nothing to undo by default', async ({ page }) => {
    await page.goto('/');
    await dragBy(page, item(page, 'b'), 200, 0);
    await expect.poll(() => leftOf(page, 'b')).toBe(610);
    await page.getByTestId('undo').click();
    await expect(page.getByTestId('log')).toContainText('undo false');
    expect(await leftOf(page, 'b')).toBe(610);
  });
});

test.describe('guides', () => {
  test('draws none by default', async ({ page }) => {
    await page.goto('/');
    await dragBy(page, item(page, 'b'), 200, 0, false);
    await expect(page.locator('[data-kdl-guide]')).toHaveCount(0);
    await page.mouse.up();
  });

  test('draws guides while dragging, lets pointer events through, and removes them on release', async ({ page }) => {
    await page.goto('/?guides=1');
    await dragBy(page, item(page, 'b'), 200, 0, false);
    const guides = page.locator('[data-kdl-guide]');
    await expect.poll(() => guides.count()).toBeGreaterThan(0);
    await expect(guides.first()).toHaveCSS('pointer-events', 'none');
    await page.mouse.up();
    await expect(guides).toHaveCount(0);
    await expect(page.locator('[data-kdl-spacing]')).toHaveCount(0);
  });
});

test.describe('maximize', () => {
  test('shows no button by default', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('[data-kdl-maximize-button]')).toHaveCount(0);
  });

  test('maximizes from the button, hides the others and restores', async ({ page }) => {
    await page.goto('/?maximize=1');
    await item(page, 'a').locator('[data-kdl-maximize-button]').click();
    await expect(item(page, 'a')).toHaveClass(/maximized/);
    await expect(item(page, 'b')).toBeHidden();
    await expect(page.getByTestId('log')).toContainText('maximized a');
    await item(page, 'a').locator('[data-kdl-maximize-button]').click();
    await expect(item(page, 'b')).toBeVisible();
    await expect(page.getByTestId('log')).toContainText('maximized null');
  });

  test('restores on Escape and returns the item to its place', async ({ page }) => {
    await page.goto('/?maximize=1');
    const before = await box(item(page, 'a'));
    await item(page, 'a').locator('[data-kdl-maximize-button]').click();
    await expect(item(page, 'a')).toHaveClass(/maximized/);
    // The button holds the focus in every browser (WebKit does not focus a clicked button by itself), so Escape reaches the grid.
    await expect(item(page, 'a').locator('[data-kdl-maximize-button]')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(item(page, 'b')).toBeVisible();
    await expect.poll(async () => Math.round((await box(item(page, 'a'))).x)).toBe(Math.round(before.x));
    await expect.poll(async () => Math.round((await box(item(page, 'a'))).width)).toBe(Math.round(before.width));
  });

  test('can be driven by a method', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('maximize-a').click();
    await expect(item(page, 'a')).toHaveClass(/maximized/);
    await page.getByTestId('maximize-a').click();
    await expect(item(page, 'b')).toBeVisible();
  });
});

test.describe('dragging between grids', () => {
  const inSecond = (page: Page, id: string): Locator => page.locator(`[data-testid="stage2"] [data-grid-item-id="${id}"]`);

  test('moves an item into the other grid', async ({ page }) => {
    await page.goto('/?cross=1');
    await expect(inSecond(page, 'o1')).toBeVisible();
    const target = await centre(page.getByTestId('stage2'));
    const start = await centre(item(page, 'a'));
    await dragBy(page, item(page, 'a'), target.x - start.x, target.y - start.y);
    await expect(inSecond(page, 'a')).toBeVisible();
    await expect(item(page, 'a')).toHaveCount(0);
    await expect(page.getByTestId('log')).toContainText('other received a');
  });

  test('gives an item back when the other grid refuses it', async ({ page }) => {
    await page.goto('/?cross=1&noexternal=1');
    const target = await centre(page.getByTestId('stage2'));
    const start = await centre(item(page, 'a'));
    await dragBy(page, item(page, 'a'), target.x - start.x, target.y - start.y);
    await expect(page.getByTestId('log')).toContainText('other rejected a');
    await expect(item(page, 'a')).toBeVisible();
    await expect(inSecond(page, 'a')).toHaveCount(0);
  });

  test('keeps an item that is dropped on no grid', async ({ page }) => {
    await page.goto('/?cross=1');
    await dragBy(page, item(page, 'a'), 200, 0);
    await expect(item(page, 'a')).toBeVisible();
    await expect(page.getByTestId('log')).not.toContainText('received');
    await expect(page.getByTestId('log')).not.toContainText('rejected');
  });
});

test.describe('dropping from outside', () => {
  test('is off by default', async ({ page }) => {
    await page.goto('/');
    await expect(item(page, 'a')).toBeVisible();
    await expect(page.getByTestId('outside-source')).toHaveCount(0);
  });

  test('hands the dropped item and its cell to the callback', async ({ page }) => {
    await page.goto('/?outside=1');
    await page.getByTestId('outside-source').dragTo(page.getByTestId('stage'), { targetPosition: { x: 350, y: 50 } });
    await expect(page.getByTestId('log')).toContainText('dropped dropped 3 0');
    await expect(page.locator('[data-kdl-placeholder]')).toHaveCount(0);
  });
});
