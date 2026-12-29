/** How an item is resolved while another one (or itself) is maximized: it fills the grid, or is hidden, and keeps its own state. */
import { describe, expect, it } from 'vitest';
import { topLeftStrategy } from 'keystone-dashboard-layout-core';
import type { ILayoutItem } from 'keystone-dashboard-layout-core';
import { resolveItemState } from '../../src/components/Grid/grid-item-position';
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
  positionStrategy: topLeftStrategy,
  showResizeHandles: false,
  resizeHandleColor: 'red',
  resizeHandles: [],
  borderRadiusPx: 10,
  useBorderRadius: false,
  ariaLabels: undefined,
  ...overrides,
});
const item: ILayoutItem = { i: 'a', x: 2, y: 1, w: 3, h: 2 };

describe('resolveItemState: maximize', () => {
  it('is not maximized or hidden by default', () => {
    expect(resolveItemState(item, {}, grid())).toMatchObject({ isMaximized: false, isHidden: false });
  });

  it('fills the container minus one margin on every side', () => {
    const state = resolveItemState(item, { maximize: { isMaximized: true, isHidden: false, containerHeight: 600 } }, grid());
    expect(state.isMaximized).toBe(true);
    expect(state.style).toBe('height:580px;left:10px;position:absolute;top:10px;width:1190px');
    expect(state.classes).toContain('kdl-grid-item--maximized');
  });

  it('anchors on the right when mirrored', () => {
    const state = resolveItemState(item, { maximize: { isMaximized: true, isHidden: false, containerHeight: 600 } }, grid({ isMirrored: true }));
    expect(state.style).toContain('right:10px');
    expect(state.style).not.toContain('left:');
  });

  it('cannot be dragged or resized while maximized, and has no instructions', () => {
    const state = resolveItemState(item, { maximize: { isMaximized: true, isHidden: false, containerHeight: 600 } }, grid());
    expect(state).toMatchObject({ isDraggable: false, isResizable: false, roleDescription: undefined, instructions: '' });
    expect(state.classes).not.toContain('kdl-grid-item--draggable');
  });

  it('is hidden, and keeps its own place, while another item is maximized', () => {
    const state = resolveItemState(item, { maximize: { isMaximized: false, isHidden: true, containerHeight: 600 } }, grid());
    expect(state.isHidden).toBe(true);
    expect(state.style).toContain('display:none');
    expect(state.style).toContain('left:210px');
    expect(state.classes).not.toContain('maximized');
  });

  it('never gets smaller than one pixel before the container is measured', () => {
    const state = resolveItemState(item, { maximize: { isMaximized: true, isHidden: false, containerHeight: 0 } }, grid({ containerWidth: 0 }));
    expect(state.style).toContain('height:1px');
    expect(state.style).toContain('width:1px');
  });
});
