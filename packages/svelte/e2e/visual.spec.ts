import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

/**
 * Visual regression: screenshots of the grid in each state, compared with stored baselines. Opt-in, because baselines depend on the
 * platform's fonts and rendering: run `pnpm --filter keystone-dashboard-layout-svelte test:e2e:visual`, and
 * `test:e2e:visual:update` to write or refresh the baselines. Transitions and animations are switched off so a frame is stable.
 */

test.skip(process.env.RUN_VISUAL_REGRESSION !== '1', 'visual regression is opt-in: set RUN_VISUAL_REGRESSION=1');

const stage = (page: Page): Locator => page.getByTestId('stage');
const item = (page: Page, id: string): Locator => page.locator(`[data-testid="stage"] [data-grid-item-id="${id}"]`);

/** Opens a fixture scenario, freezes animation and waits for the grid to settle. */
async function open(page: Page, query: string): Promise<void> {
  await page.goto(`/${query}`);
  await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; animation: none !important; caret-color: transparent !important; }' });
  await expect(stage(page)).toBeVisible();
  await expect(page.locator('[data-kdl-settling]')).toHaveCount(0);
}

const shot = { maxDiffPixelRatio: 0.01 };

test('idle', async ({ page }) => {
  await open(page, '?compact=none');
  await expect(stage(page)).toHaveScreenshot('idle.png', shot);
});

test('dragging', async ({ page }) => {
  await open(page, '?compact=none');
  const box = await item(page, 'a').boundingBox();
  if(!box) {
    throw new Error('item a has no bounding box');
  }
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2 + 200, { steps: 10 });
  await expect(stage(page)).toHaveScreenshot('dragging.png', shot);
  await page.mouse.up();
});

test('resizing', async ({ page }) => {
  await open(page, '?compact=none');
  const box = await item(page, 'a').boundingBox();
  if(!box) {
    throw new Error('item a has no bounding box');
  }
  await page.mouse.move(box.x + box.width - 2, box.y + box.height - 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width + 98, box.y + box.height + 98, { steps: 10 });
  await expect(stage(page)).toHaveScreenshot('resizing.png', shot);
  await page.mouse.up();
});

test('selected', async ({ page }) => {
  await open(page, '?compact=none&multi=1');
  await item(page, 'a').click();
  await item(page, 'b').click({ modifiers: ['Control'] });
  await expect(stage(page)).toHaveScreenshot('selected.png', shot);
});

test('static item', async ({ page }) => {
  await open(page, '?compact=none&static=1');
  await expect(stage(page)).toHaveScreenshot('static.png', shot);
});

test('maximized', async ({ page }) => {
  await open(page, '?maximize=1');
  await page.getByTestId('maximize-a').click();
  await expect(stage(page)).toHaveScreenshot('maximized.png', shot);
});

test('right to left', async ({ page }) => {
  await open(page, '?compact=none&mirrored=1&maximize=1');
  await expect(stage(page)).toHaveScreenshot('rtl.png', shot);
});

test('alignment guides', async ({ page }) => {
  await open(page, '?compact=none&guides=1');
  const box = await item(page, 'a').boundingBox();
  if(!box) {
    throw new Error('item a has no bounding box');
  }
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 5, box.y + box.height / 2 + 40, { steps: 10 });
  await expect(stage(page)).toHaveScreenshot('guides.png', shot);
  await page.mouse.up();
});
