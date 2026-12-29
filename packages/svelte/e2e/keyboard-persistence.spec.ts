import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

/**
 * Keyboard operation, saving and loading layouts, and SVG export in a real browser. The stage is 1210px wide with 12 columns and
 * a 10px margin, so one column step is 100px. The fixture starts with `a` (0,0 4x2), `b` (4,0 4x2) and `c` (a full-width row below).
 */

const item = (page: Page, id: string): Locator => page.locator(`[data-testid="stage"] [data-grid-item-id="${id}"]`);
const log = (page: Page): Locator => page.getByTestId('log').locator('li');

/** An item's left edge relative to the stage's left edge, in whole pixels. */
async function leftOf(page: Page, id: string): Promise<number> {
  const stage = await page.getByTestId('stage').boundingBox();
  const element = await item(page, id).boundingBox();
  if(!stage || !element) {
    throw new Error('element has no bounding box');
  }
  return Math.round(element.x - stage.x);
}

async function widthOf(page: Page, id: string): Promise<number> {
  const element = await item(page, id).boundingBox();
  if(!element) {
    throw new Error('element has no bounding box');
  }
  return Math.round(element.width);
}

test.describe('keyboard', () => {
  test('an arrow moves the focused item one column and keeps the focus', async ({ page }) => {
    await page.goto('/?compact=none');
    const before = await leftOf(page, 'b');
    await item(page, 'b').focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => leftOf(page, 'b')).toBe(before + 100);
    await expect(item(page, 'b')).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await expect.poll(() => leftOf(page, 'b')).toBe(before - 100);
    await expect(item(page, 'b')).toBeFocused();
  });

  test('reports the move through the callbacks', async ({ page }) => {
    await page.goto('/?compact=none');
    await item(page, 'b').focus();
    await page.keyboard.press('ArrowRight');
    await expect(log(page).filter({ hasText: 'moved b 5 0' })).toHaveCount(1);
  });

  test('Shift and an arrow resizes by one column', async ({ page }) => {
    await page.goto('/?compact=none');
    const before = await widthOf(page, 'a');
    await item(page, 'a').focus();
    await page.keyboard.press('Shift+ArrowRight');
    await expect.poll(() => widthOf(page, 'a')).toBe(before + 100);
    await page.keyboard.press('Shift+ArrowLeft');
    await expect.poll(() => widthOf(page, 'a')).toBe(before);
  });

  test('stops at the left edge without a move being reported', async ({ page }) => {
    await page.goto('/?compact=none');
    await item(page, 'a').focus();
    await page.keyboard.press('ArrowLeft');
    await expect(log(page).filter({ hasText: /^moved a/ })).toHaveCount(0);
    expect(await leftOf(page, 'a')).toBe(10);
  });

  test('follows the visual direction in a mirrored grid', async ({ page }) => {
    await page.goto('/?compact=none&mirrored=1');
    const before = await leftOf(page, 'b');
    await item(page, 'b').focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => leftOf(page, 'b')).toBe(before + 100);
  });

  test('Tab moves the focus from item to item', async ({ page }) => {
    await page.goto('/');
    await item(page, 'a').focus();
    await page.keyboard.press('Tab');
    await expect(item(page, 'b')).toBeFocused();
  });

  test('moves the selection together', async ({ page }) => {
    await page.goto('/?compact=none&multi=1');
    const a = await leftOf(page, 'a');
    const b = await leftOf(page, 'b');
    await item(page, 'a').click();
    await item(page, 'b').click({ modifiers: ['Control'] });
    await expect(log(page).filter({ hasText: 'selected a,b' })).toHaveCount(1);
    await item(page, 'a').focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => leftOf(page, 'a')).toBe(a + 100);
    await expect.poll(() => leftOf(page, 'b')).toBe(b + 100);
  });

  test('Space and Enter select the focused item, and Ctrl with them adds to the selection', async ({ page }) => {
    await page.goto('/?compact=none&multi=1');
    await item(page, 'a').focus();
    await page.keyboard.press('Space');
    await expect(log(page).filter({ hasText: /^selected a$/ })).toHaveCount(1);
    await item(page, 'b').focus();
    await page.keyboard.press('Control+Space');
    await expect(log(page).filter({ hasText: /^selected a,b$/ })).toHaveCount(1);
    await item(page, 'b').focus();
    await page.keyboard.press('Enter');
    await expect(log(page).filter({ hasText: /^selected b$/ })).toHaveCount(1);
  });

  test('Escape clears the selection', async ({ page }) => {
    await page.goto('/?compact=none&multi=1');
    await item(page, 'a').focus();
    await page.keyboard.press('Space');
    await item(page, 'b').focus();
    await page.keyboard.press('Control+Space');
    await page.keyboard.press('Escape');
    await expect(log(page).filter({ hasText: /^selected\s*$/ })).toHaveCount(1);
  });

  test('a keyboard selection moves together with the arrows, with no pointer used at all', async ({ page }) => {
    await page.goto('/?compact=none&multi=1');
    const a = await leftOf(page, 'a');
    const b = await leftOf(page, 'b');
    await item(page, 'a').focus();
    await page.keyboard.press('Space');
    await item(page, 'b').focus();
    await page.keyboard.press('Control+Space');
    await item(page, 'a').focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => leftOf(page, 'a')).toBe(a + 100);
    await expect.poll(() => leftOf(page, 'b')).toBe(b + 100);
  });

  test('Space does nothing to the selection while multi-select is off', async ({ page }) => {
    await page.goto('/?compact=none');
    await item(page, 'a').focus();
    await page.keyboard.press('Space');
    await expect(log(page).filter({ hasText: /^selected/ })).toHaveCount(0);
  });

  test('undoes a keyboard move', async ({ page }) => {
    await page.goto('/?compact=none&undo=1');
    const before = await leftOf(page, 'b');
    await item(page, 'b').focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => leftOf(page, 'b')).toBe(before + 100);
    await page.getByTestId('undo').click();
    await expect.poll(() => leftOf(page, 'b')).toBe(before);
  });
});

test.describe('saving and loading', () => {
  test('saves a layout, and loads it back after a change', async ({ page }) => {
    await page.goto('/?compact=none&persist=1');
    const original = await leftOf(page, 'b');
    await page.getByTestId('save').click();
    await expect(log(page).filter({ hasText: 'save true' })).toHaveCount(1);
    await item(page, 'b').focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => leftOf(page, 'b')).toBe(original + 100);
    await page.getByTestId('load').click();
    await expect(log(page).filter({ hasText: 'load true' })).toHaveCount(1);
    await expect.poll(() => leftOf(page, 'b')).toBe(original);
  });

  test('survives a reload', async ({ page }) => {
    await page.goto('/?compact=none&persist=1');
    const original = await leftOf(page, 'b');
    const moved = original + 100;
    await item(page, 'b').focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => leftOf(page, 'b')).toBe(moved);
    await page.getByTestId('save').click();
    await page.reload();
    await page.getByTestId('load').click();
    await expect.poll(() => leftOf(page, 'b')).toBe(moved);
  });

  test('loads nothing, and keeps the layout, when nothing was saved', async ({ page }) => {
    await page.goto('/?compact=none&persist=1');
    const before = await leftOf(page, 'b');
    await page.getByTestId('load').click();
    await expect(log(page).filter({ hasText: 'load false' })).toHaveCount(1);
    expect(await leftOf(page, 'b')).toBe(before);
  });

  test('clears what was saved', async ({ page }) => {
    await page.goto('/?compact=none&persist=1');
    await page.getByTestId('save').click();
    await page.getByTestId('clear').click();
    await expect(log(page).filter({ hasText: 'clear true has false' })).toHaveCount(1);
  });

  test('saves and loads a named preset, and refuses an unknown one', async ({ page }) => {
    await page.goto('/?compact=none&persist=1');
    const original = await leftOf(page, 'b');
    await page.getByTestId('preset-save').click();
    await item(page, 'b').focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => leftOf(page, 'b')).toBe(original + 100);
    await page.getByTestId('preset-load').click();
    await expect(log(page).filter({ hasText: 'preset-load true one' })).toHaveCount(1);
    await expect.poll(() => leftOf(page, 'b')).toBe(original);
    await page.getByTestId('preset-missing').click();
    await expect(log(page).filter({ hasText: 'preset-missing false' })).toHaveCount(1);
  });
});

test.describe('SVG export', () => {
  test('exports every item of the layout', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('export').click();
    const output = page.getByTestId('export-output');
    await expect(output).toContainText('<svg');
    for(const id of ['a', 'b', 'c']) {
      await expect(output).toContainText(`>${id}<`);
    }
  });

  test('exports the layout as it is now', async ({ page }) => {
    await page.goto('/?compact=none');
    await item(page, 'b').focus();
    await page.keyboard.press('ArrowRight');
    await page.getByTestId('export').click();
    const first = await page.getByTestId('export-output').textContent();
    await item(page, 'b').focus();
    await page.keyboard.press('ArrowRight');
    await page.getByTestId('export').click();
    const second = await page.getByTestId('export-output').textContent();
    expect(second).not.toBe(first);
  });
});
