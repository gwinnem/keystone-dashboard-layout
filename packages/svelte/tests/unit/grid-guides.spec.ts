/** Alignment and spacing guides and snapping: where the lines and badges are drawn (also mirrored), what they say, and how a move snaps to the other items. */
import { describe, expect, it } from 'vitest';
import type { TLayout } from 'keystone-dashboard-layout-core';
import { NO_GUIDES, alignmentGuideStyle, computeGuides, snapPosition, spacingIndicatorView, spacingLabel } from '../../src/components/Grid/grid-guides';
import type { IGuideSettings } from '../../src/components/Grid/grid-guides';

const settings = (rtl = false): IGuideSettings => ({ colNum: 12, rowHeight: 100, margin: [10, 10], containerWidth: 1210, rtl });
const row: TLayout = [{ i: 'a', x: 0, y: 0, w: 2, h: 2 }, { i: 'b', x: 4, y: 0, w: 2, h: 2 }];

describe('alignmentGuideStyle', () => {
  it('draws a vertical line at the column for the x axis', () => {
    expect(alignmentGuideStyle({ axis: 'x', position: 2 }, settings())).toBe('left:210px;top:0;height:100%;width:1px');
  });

  it('measures from the right when mirrored', () => {
    expect(alignmentGuideStyle({ axis: 'x', position: 2 }, settings(true))).toBe('right:210px;top:0;height:100%;width:1px');
  });

  it('draws a horizontal line at the row for the y axis', () => {
    expect(alignmentGuideStyle({ axis: 'y', position: 1 }, settings())).toBe('top:120px;left:0;width:100%;height:1px');
    expect(alignmentGuideStyle({ axis: 'y', position: 1 }, settings(true))).toBe('top:120px;left:0;width:100%;height:1px');
  });

  it('copes with a grid that has not been measured yet', () => {
    expect(alignmentGuideStyle({ axis: 'x', position: 1 }, { ...settings(), containerWidth: 0 })).toBe('left:20px;top:0;height:100%;width:1px');
  });
});

describe('alignmentGuideStyle on a container one pixel wide', () => {
  it('still measures the columns, which are then half a pixel wide with two columns and no margin', () => {
    const narrow: IGuideSettings = { colNum: 2, rowHeight: 100, margin: [0, 0], containerWidth: 1, rtl: false };
    expect(alignmentGuideStyle({ axis: 'x', position: 1 }, narrow)).toBe('left:0.5px;top:0;height:100%;width:1px');
  });
});

describe('spacingLabel', () => {
  it('uses the singular for one and the plural otherwise', () => {
    expect(spacingLabel({ axis: 'x', gapStart: 0, gapEnd: 1, distance: 1 })).toBe('1 col');
    expect(spacingLabel({ axis: 'x', gapStart: 0, gapEnd: 3, distance: 3 })).toBe('3 cols');
    expect(spacingLabel({ axis: 'y', gapStart: 0, gapEnd: 1, distance: 1 })).toBe('1 row');
    expect(spacingLabel({ axis: 'y', gapStart: 0, gapEnd: 2, distance: 2 })).toBe('2 rows');
  });
});

describe('spacingIndicatorView', () => {
  it('centres the badge on the gap and on the active item for a horizontal gap', () => {
    const view = spacingIndicatorView({ axis: 'x', gapStart: 1, gapEnd: 3, distance: 2 }, { i: 'a', x: 3, y: 2, w: 2, h: 2 }, settings());
    expect(view).toEqual({ axis: 'x', label: '2 cols', style: 'left:205px;top:335px' });
  });

  it('centres the badge for a vertical gap', () => {
    const view = spacingIndicatorView({ axis: 'y', gapStart: 0, gapEnd: 2, distance: 2 }, { i: 'a', x: 4, y: 2, w: 2, h: 1 }, settings());
    expect(view).toEqual({ axis: 'y', label: '2 rows', style: 'left:505px;top:115px' });
  });

  it('mirrors the horizontal position when the grid is mirrored', () => {
    const view = spacingIndicatorView({ axis: 'x', gapStart: 1, gapEnd: 3, distance: 2 }, { i: 'a', x: 3, y: 2, w: 2, h: 2 }, settings(true));
    expect(view.style).toBe('left:1005px;top:335px');
  });
});

describe('computeGuides', () => {
  it('finds both kinds when both are switched on', () => {
    const guides = computeGuides(row, row[1], true, true);
    expect(guides.alignment).toEqual([{ axis: 'y', position: 0 }, { axis: 'y', position: 2 }]);
    expect(guides.spacing).toEqual([{ axis: 'x', gapStart: 2, gapEnd: 4, distance: 2 }]);
  });

  it('finds only what is switched on', () => {
    expect(computeGuides(row, row[1], true, false).spacing).toEqual([]);
    expect(computeGuides(row, row[1], false, true).alignment).toEqual([]);
    expect(computeGuides(row, row[1], false, false)).toEqual(NO_GUIDES);
  });
});

describe('snapPosition', () => {
  const item = { i: 'b', x: 3, y: 0, w: 2, h: 2 };

  it('snaps to the nearest aligned edge within the threshold', () => {
    expect(snapPosition(row, item, 1)).toEqual({ x: 2, y: 0 });
  });

  it('keeps the position when nothing is close or the threshold is zero', () => {
    expect(snapPosition(row, { ...item, x: 8, y: 6 }, 1)).toEqual({ x: 8, y: 6 });
    expect(snapPosition(row, item, 0)).toEqual({ x: 3, y: 0 });
  });
});
