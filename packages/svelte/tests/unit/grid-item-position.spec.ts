/** The position, size, classes, style and ARIA state of an item: the pixel box, fitting to the grid, the live rectangle and `resolveItemState`. */
import { describe, expect, it } from 'vitest';
import { topLeftStrategy, transformStrategy } from 'keystone-dashboard-layout-core';
import type { ILayoutItem } from 'keystone-dashboard-layout-core';
import {
  calcItemPixelBox,
  calcSpanPx,
  findLayoutItem,
  fitItemToGrid,
  instructionsId,
  liveRectToPixelBox,
  resolveItemState,
  styleToString,
  toCssProperty,
  unknownItemMessage,
} from '../../src/components/Grid/grid-item-position';
import type { IItemGridSettings } from '../../src/components/Grid/grid-item-position';

const grid = (overrides: Partial<IItemGridSettings> = {}): IItemGridSettings => ({
  colNum: 12,
  rowHeight: 100,
  margin: [10, 10],
  containerWidth: 1210,
  isDraggable: true,
  isResizable: true,
  enableEditMode: true,
  isMirrored: false,
  positionStrategy: transformStrategy,
  showResizeHandles: false,
  resizeHandleColor: 'red',
  resizeHandles: [],
  borderRadiusPx: 10,
  useBorderRadius: false,
  ariaLabels: undefined,
  ...overrides,
});

const item = (overrides: Partial<ILayoutItem> = {}): ILayoutItem => ({ i: 'a', x: 2, y: 1, w: 3, h: 2, ...overrides });

describe('liveRectToPixelBox', () => {
  const rect = { horizontal: 120, top: 40, width: 200, height: 90 };

  it('anchors on the left in left-to-right rendering', () => {
    expect(liveRectToPixelBox(rect, false)).toEqual({ top: 40, left: 120, width: 200, height: 90 });
  });

  it('anchors on the right when mirrored', () => {
    expect(liveRectToPixelBox(rect, true)).toEqual({ top: 40, right: 120, width: 200, height: 90 });
  });

  it('floors a negative width and height at zero, as a pointer dragged past the opposite edge gives', () => {
    expect(liveRectToPixelBox({ ...rect, width: -30, height: -5 }, false)).toEqual({ top: 40, left: 120, width: 0, height: 0 });
    expect(liveRectToPixelBox({ ...rect, width: -30, height: -5 }, true)).toEqual({ top: 40, right: 120, width: 0, height: 0 });
  });

  it('keeps a size of zero', () => {
    expect(liveRectToPixelBox({ ...rect, width: 0, height: 0 }, false)).toMatchObject({ width: 0, height: 0 });
  });
});

describe('fitItemToGrid', () => {
  it('keeps an item that already fits', () => {
    expect(fitItemToGrid(item(), 12)).toEqual({ x: 2, y: 1, w: 3, h: 2 });
  });

  it('pulls an item that overflows the right edge back inside', () => {
    expect(fitItemToGrid(item({ x: 20, w: 4 }), 12)).toEqual({ x: 8, y: 1, w: 4, h: 2 });
  });

  it('limits the width to the number of columns', () => {
    expect(fitItemToGrid(item({ x: 3, w: 20 }), 12)).toMatchObject({ x: 0, w: 12 });
  });

  it('never places an item left of column 0 or above row 0', () => {
    expect(fitItemToGrid(item({ x: -5, y: -3 }), 12)).toMatchObject({ x: 0, y: 0 });
  });

  it('gives an item at least one cell', () => {
    expect(fitItemToGrid(item({ w: 0, h: 0 }), 12)).toMatchObject({ w: 1, h: 1 });
  });

  it('copes with a single column', () => {
    expect(fitItemToGrid(item({ x: 4, w: 3 }), 1)).toMatchObject({ x: 0, w: 1 });
  });
});

describe('calcSpanPx', () => {
  it('counts the margins between cells', () => {
    expect(calcSpanPx(3, 90, 10)).toBe(290);
    expect(calcSpanPx(1, 90, 10)).toBe(90);
  });

  it('is zero for zero units', () => {
    expect(calcSpanPx(0, 90, 10)).toBe(0);
  });

  it('rounds to whole pixels', () => {
    expect(calcSpanPx(1, 90.6, 10)).toBe(91);
  });
});

describe('calcItemPixelBox', () => {
  const settings = { colNum: 12, rowHeight: 100, margin: [10, 10] as [number, number], containerWidth: 1210 };
  const box = { x: 2, y: 1, w: 3, h: 2 };

  it('places a left-to-right item with `left`', () => {
    expect(calcItemPixelBox(box, settings, false)).toEqual({ top: 120, left: 210, width: 290, height: 210 });
  });

  it('places a mirrored item with `right`', () => {
    expect(calcItemPixelBox(box, settings, true)).toEqual({ top: 120, right: 210, width: 290, height: 210 });
  });

  it('puts the first cell one margin from the corner', () => {
    expect(calcItemPixelBox({ x: 0, y: 0, w: 1, h: 1 }, settings, false)).toEqual({ top: 10, left: 10, width: 90, height: 100 });
  });

  it('follows the container width', () => {
    expect(calcItemPixelBox({ x: 0, y: 0, w: 1, h: 1 }, { ...settings, containerWidth: 610 }, false).width).toBe(40);
  });
});

describe('toCssProperty', () => {
  it.each([
    ['transform', 'transform'],
    ['height', 'height'],
    ['WebkitTransform', '-webkit-transform'],
    ['MozTransform', '-moz-transform'],
    ['OTransform', '-o-transform'],
    ['msTransform', '-ms-transform'],
  ])('converts %s to %s', (key, expected) => {
    expect(toCssProperty(key)).toBe(expected);
  });
});

describe('toCssProperty: ms prefix', () => {
  it('prefixes only a key that starts with ms, not one that contains it', () => {
    expect(toCssProperty('prefixMsThing')).toBe('prefix-ms-thing');
  });
});

describe('resolveItemState: class list', () => {
  it('adds nothing at all for an item that is not draggable', () => {
    const draggable = resolveItemState(item(), {}, grid()).classes;
    const notDraggable = resolveItemState(item(), { isDraggable: false }, grid()).classes;
    // The two lists differ by the draggable class and nothing else; in particular no stray text takes its place.
    expect(draggable).toContain('kdl-grid-item--draggable');
    expect(notDraggable).toBe(draggable.replace(' kdl-grid-item--draggable', ''));
  });
});

describe('styleToString', () => {
  it('joins declarations with semicolons', () => {
    expect(styleToString({ height: '10px', top: 5 })).toBe('height:10px;top:5');
  });

  it('is empty for an empty style', () => {
    expect(styleToString({})).toBe('');
  });
});

describe('ids and messages', () => {
  it('builds the instructions element id', () => {
    expect(instructionsId('a')).toBe('kdl-grid-item-instructions-a');
    expect(instructionsId(7)).toBe('kdl-grid-item-instructions-7');
  });

  it('names the unknown id in the warning', () => {
    expect(unknownItemMessage('zz')).toContain('"zz"');
  });
});

describe('findLayoutItem', () => {
  const layout = [item({ i: 'a' }), item({ i: 4 })];

  it('finds by string and by number id', () => {
    expect(findLayoutItem(layout, 'a')).toBe(layout[0]);
    expect(findLayoutItem(layout, 4)).toBe(layout[1]);
  });

  it('returns undefined for an unknown id', () => {
    expect(findLayoutItem(layout, 'nope')).toBeUndefined();
  });
});

describe('resolveItemState: positioning', () => {
  it('positions with transforms by default', () => {
    const state = resolveItemState(item(), {}, grid());
    expect(state.style).toContain('transform:translate3d(210px,120px, 0)');
    expect(state.style).toContain('width:290px');
    expect(state.style).toContain('height:210px');
    expect(state.style).toContain('position:absolute');
    expect(state.classes).toBe('kdl-grid-item css-transforms kdl-grid-item--draggable');
  });

  it('positions with top/left when that strategy is used', () => {
    const state = resolveItemState(item(), {}, grid({ positionStrategy: topLeftStrategy }));
    expect(state.style).toBe('height:210px;left:210px;position:absolute;top:120px;width:290px');
    expect(state.classes).toBe('kdl-grid-item kdl-grid-item--draggable');
  });

  it('clamps an item outside the container', () => {
    const state = resolveItemState(item({ x: 50, y: -2 }), {}, grid({ positionStrategy: topLeftStrategy }));
    expect(state.box).toEqual({ x: 9, y: 0, w: 3, h: 2 });
    expect(state.style).toContain('top:10px');
  });

  it('mirrors with `right` and the rtl class', () => {
    const state = resolveItemState(item(), {}, grid({ positionStrategy: topLeftStrategy, isMirrored: true }));
    expect(state.rtl).toBe(true);
    expect(state.style).toContain('right:210px');
    expect(state.style).not.toContain('left:');
    expect(state.classes).toContain('kdl-grid-item--rtl');
  });

  it('lets an item opt out of mirroring', () => {
    const state = resolveItemState(item({ isMirrored: false }), {}, grid({ isMirrored: true }));
    expect(state.rtl).toBe(false);
    expect(state.classes).not.toContain('kdl-grid-item--rtl');
  });

  it('applies the z-index of the layout entry, including 0', () => {
    expect(resolveItemState(item({ zIndex: 5 }), {}, grid()).style).toContain('z-index:5');
    expect(resolveItemState(item({ zIndex: 0 }), {}, grid()).style).toContain('z-index:0');
    expect(resolveItemState(item({ zIndex: null }), {}, grid()).style).not.toContain('z-index');
    expect(resolveItemState(item(), {}, grid()).style).not.toContain('z-index');
  });

  it('applies the border radius only when enabled', () => {
    expect(resolveItemState(item(), {}, grid()).style).not.toContain('border-radius');
    expect(resolveItemState(item(), {}, grid({ useBorderRadius: true })).style).toContain('border-radius:10px');
    expect(resolveItemState(item({ borderRadiusPx: 4 }), {}, grid({ useBorderRadius: true })).style).toContain('border-radius:4px');
    expect(resolveItemState(item({ useBorderRadius: false }), {}, grid({ useBorderRadius: true })).style).not.toContain('border-radius');
    expect(resolveItemState(item({ useBorderRadius: true }), {}, grid()).style).toContain('border-radius:10px');
  });
});

describe('resolveItemState: classes', () => {
  it('adds the header class and an extra class', () => {
    const state = resolveItemState(item(), { hasHeader: true, extraClass: 'mine' }, grid());
    expect(state.classes).toContain('kdl-grid-item--has-header');
    expect(state.classes.endsWith(' mine')).toBe(true);
  });

  it('adds neither when not asked', () => {
    const state = resolveItemState(item(), {}, grid());
    expect(state.classes).not.toContain('has-header');
    expect(state.classes).not.toContain('mine');
  });

  it('shows resize handles with the configured colour', () => {
    const state = resolveItemState(item(), {}, grid({ showResizeHandles: true }));
    expect(state.classes).toContain('kdl-grid-item--show-resize-handles');
    expect(state.style).toContain('--kdl-resize-handle-color:red');
    expect(resolveItemState(item({ resizeHandleColor: 'blue' }), {}, grid({ showResizeHandles: true })).style).toContain('--kdl-resize-handle-color:blue');
  });

  it('lets an item override the grid-wide resize-handle setting', () => {
    expect(resolveItemState(item({ showResizeHandles: false }), {}, grid({ showResizeHandles: true })).classes).not.toContain('show-resize-handles');
    expect(resolveItemState(item({ showResizeHandles: true }), {}, grid()).classes).toContain('show-resize-handles');
  });

  it('does not set the handle colour when handles are hidden', () => {
    expect(resolveItemState(item(), {}, grid()).style).not.toContain('--kdl-resize-handle-color');
  });
});

describe('resolveItemState: gesture, selection and handles', () => {
  it('adds the state classes only when asked', () => {
    const plain = resolveItemState(item(), {}, grid());
    expect(plain).toMatchObject({ isDragging: false, isResizing: false, isSelected: false });
    expect(plain.classes).not.toMatch(/dragging|resizing|selected/);
    const busy = resolveItemState(item(), { isDragging: true, isResizing: true, isSelected: true }, grid());
    expect(busy).toMatchObject({ isDragging: true, isResizing: true, isSelected: true });
    expect(busy.classes).toContain('kdl-grid-item--dragging');
    expect(busy.classes).toContain('kdl-grid-item--resizing');
    expect(busy.classes).toContain('kdl-grid-item--selected');
  });

  it('takes the resize handles from the prop, then the entry, then the grid', () => {
    expect(resolveItemState(item(), {}, grid({ resizeHandles: ['se'] })).resizeHandles).toEqual(['se']);
    expect(resolveItemState(item({ resizeHandles: ['e'] }), {}, grid({ resizeHandles: ['se'] })).resizeHandles).toEqual(['e']);
    expect(resolveItemState(item({ resizeHandles: ['e'] }), { resizeHandles: ['n'] }, grid({ resizeHandles: ['se'] })).resizeHandles).toEqual(['n']);
    expect(resolveItemState(item(), { resizeHandles: [] }, grid({ resizeHandles: ['se'] })).resizeHandles).toEqual([]);
  });
});

describe('resolveItemState: what an item may do', () => {
  it('is draggable and resizable by default', () => {
    const state = resolveItemState(item(), {}, grid());
    expect(state.isDraggable).toBe(true);
    expect(state.isResizable).toBe(true);
    expect(state.isStatic).toBe(false);
  });

  it('is neither for a static item', () => {
    const state = resolveItemState(item({ isStatic: true }), {}, grid());
    expect(state).toMatchObject({ isStatic: true, isDraggable: false, isResizable: false, roleDescription: undefined, instructions: '' });
    expect(state.classes).toContain('kdl-grid-item--static');
    expect(state.classes).not.toContain('kdl-grid-item--draggable');
  });

  it('takes a prop over the layout entry over the grid default', () => {
    expect(resolveItemState(item({ isDraggable: false }), {}, grid()).isDraggable).toBe(false);
    expect(resolveItemState(item({ isDraggable: false }), { isDraggable: true }, grid()).isDraggable).toBe(true);
    expect(resolveItemState(item({ isDraggable: true }), { isDraggable: false }, grid()).isDraggable).toBe(false);
    expect(resolveItemState(item({ isResizable: false }), {}, grid()).isResizable).toBe(false);
    expect(resolveItemState(item({ isResizable: false }), { isResizable: true }, grid()).isResizable).toBe(true);
    expect(resolveItemState(item(), { isResizable: false }, grid()).isResizable).toBe(false);
  });

  it('takes the static prop over the layout entry', () => {
    expect(resolveItemState(item({ isStatic: true }), { isStatic: false }, grid()).isStatic).toBe(false);
    expect(resolveItemState(item(), { isStatic: true }, grid()).isStatic).toBe(true);
  });

  it('follows the grid-wide defaults', () => {
    const state = resolveItemState(item(), {}, grid({ isDraggable: false, isResizable: false }));
    expect(state.isDraggable).toBe(false);
    expect(state.isResizable).toBe(false);
  });

  it('is not interactive when edit mode is off, whatever else says', () => {
    const state = resolveItemState(item({ isDraggable: true, isResizable: true }), { isDraggable: true, isResizable: true }, grid({ enableEditMode: false }));
    expect(state.isDraggable).toBe(false);
    expect(state.isResizable).toBe(false);
  });

  it('lets an item switch edit mode back on', () => {
    expect(resolveItemState(item({ enableEditMode: true }), {}, grid({ enableEditMode: false })).isDraggable).toBe(true);
    expect(resolveItemState(item({ enableEditMode: false }), {}, grid()).isDraggable).toBe(false);
  });
});

describe('resolveItemState: accessibility', () => {
  it('describes a draggable and resizable item', () => {
    const state = resolveItemState(item(), {}, grid());
    expect(state.roleDescription).toBe('Draggable, resizable item');
    expect(state.instructions).toBe('Press arrow keys to move. Press shift plus arrow keys to resize.');
  });

  it('gives only the move instruction to an item that cannot resize', () => {
    const state = resolveItemState(item(), { isResizable: false }, grid());
    expect(state.instructions).toBe('Press arrow keys to move.');
    expect(state.roleDescription).toBe('Draggable, resizable item');
  });

  it('gives only the resize instruction to an item that cannot be dragged', () => {
    expect(resolveItemState(item(), { isDraggable: false }, grid()).instructions).toBe('Press shift plus arrow keys to resize.');
  });

  it('has no description and no instructions when nothing is interactive', () => {
    const state = resolveItemState(item(), { isDraggable: false, isResizable: false }, grid());
    expect(state.roleDescription).toBeUndefined();
    expect(state.instructions).toBe('');
  });

  it('merges grid-wide and per-item labels over the defaults', () => {
    const state = resolveItemState(item({ ariaLabels: { resizeInstruction: 'Endre' } }), {}, grid({ ariaLabels: { moveInstruction: 'Flytt', resizeInstruction: 'Ignorert' } }));
    expect(state.instructions).toBe('Flytt Endre');
    expect(state.ariaLabels.closeButton).toBe('Close');
  });
});
