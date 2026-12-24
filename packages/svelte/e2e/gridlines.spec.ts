import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

/**
 * The grid lines (`showGridLines`) in a real browser. The stage is 1210px wide with 12 columns and a 10px margin, so one column
 * step is 100px and one row step 160px.
 */

/**
 * The grid root's `::before` computed `background-size`, the pitch of the lines actually drawn. The rule has two gradient layers
 * (vertical and horizontal lines) and Chromium and Firefox list the size once per layer, WebKit once; the first layer is compared.
 */
const lineSize = (page: Page): Promise<string> =>
  page
    .locator('[data-testid="stage"] .kdl-grid-layout')
    .evaluate(element => getComputedStyle(element, '::before').backgroundSize.split(',')[0].trim());

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 1300 });
});

test.describe('grid lines', () => {
  test('draws nothing by default', async ({ page }) => {
    await page.goto('/');
    const root = page.locator('[data-testid="stage"] .kdl-grid-layout');
    await expect(root).not.toHaveClass(/kdl-grid-layout--grid-lines/);
    expect(await root.evaluate(element => getComputedStyle(element, '::before').content)).toBe('none');
  });

  test('draws lines one column and one row apart when on', async ({ page }) => {
    await page.goto('/?gridlines=1');
    const root = page.locator('[data-testid="stage"] .kdl-grid-layout');
    await expect(root).toHaveClass(/kdl-grid-layout--grid-lines/);
    const properties = await root.evaluate(element => ({
      column: element.style.getPropertyValue('--kdl-grid-line-column-size'),
      row: element.style.getPropertyValue('--kdl-grid-line-row-size'),
    }));
    expect(properties).toEqual({ column: '100px', row: '160px' });
    expect(await lineSize(page)).toBe('100px 160px');
  });

  test('puts item b on a line: it starts one margin after a multiple of the pitch', async ({ page }) => {
    await page.goto('/?gridlines=1');
    const stage = await page.getByTestId('stage').boundingBox();
    const second = await page.locator('[data-testid="stage"] [data-grid-item-id="b"]').boundingBox();
    // Item `b` starts at column 4: 10 + 4 * 100 = 410px from the stage edge.
    expect(Math.round((second?.x ?? 0) - (stage?.x ?? 0)) % 100).toBe(10);
  });

  test('follows a narrower container', async ({ page }) => {
    await page.goto('/?gridlines=1');
    await page.getByTestId('stage').evaluate(element => {
      (element as HTMLElement).style.width = '610px';
    });
    // 12 columns in 610px: (610 - 130) / 12 = 40, so the pitch is 50px.
    await expect.poll(() => lineSize(page)).toBe('50px 160px');
  });

  test('does not stop an item from being dragged', async ({ page }) => {
    await page.goto('/?gridlines=1');
    const target = page.locator('[data-testid="stage"] [data-grid-item-id="a"]');
    const start = await target.boundingBox();
    if(!start) {
      throw new Error('item a has no bounding box');
    }
    await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
    await page.mouse.down();
    await page.mouse.move(start.x + start.width / 2 + 60, start.y + start.height / 2, { steps: 8 });
    await page.mouse.up();
    await expect(page.getByTestId('log')).toContainText('moved a');
  });
});
