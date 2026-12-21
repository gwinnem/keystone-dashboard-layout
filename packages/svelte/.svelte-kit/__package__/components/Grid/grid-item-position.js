import { calcColWidth, clamp, getLayoutItem, resolveAriaLabels } from 'keystone-dashboard-layout-core';
/**
 * Converts a live drag/resize rectangle to the pixel box the position strategy takes. Width and height never go below 0, since a
 * pointer dragged past the opposite edge would otherwise give a negative size.
 */
export function liveRectToPixelBox(rect, rtl) {
    const width = Math.max(0, rect.width);
    const height = Math.max(0, rect.height);
    return rtl ? { top: rect.top, right: rect.horizontal, width, height } : { top: rect.top, left: rect.horizontal, width, height };
}
/** The warning logged when a `GridItem`'s id matches nothing in the layout. */
export function unknownItemMessage(id) {
    return `GridItem "${id}" has no matching entry in the grid's layout and is not rendered.`;
}
/** Finds a layout entry by id, or `undefined` when there is none. */
export function findLayoutItem(layout, id) {
    return getLayoutItem(layout, id);
}
/**
 * Fits an item to the grid: the width is at least one column and at most all of them, the height at least one row, and the item
 * stays inside the columns and never above row 0. An item placed outside the container is therefore pulled back in, not lost.
 */
export function fitItemToGrid(item, colNum) {
    const w = clamp(item.w, 1, Math.max(1, colNum));
    return {
        x: clamp(item.x, 0, Math.max(0, colNum - w)),
        y: Math.max(0, item.y),
        w,
        h: Math.max(1, item.h),
    };
}
/**
 * An item's size in pixels along one axis: `units` cells of `cellSize` plus the margins between them. Same arithmetic as the
 * React package. It does not use the core `calcGridItemWH`, which throws for a non-positive cell size, because the grid is
 * seeded with a small width before it is measured and that makes the column width negative for a moment.
 */
export function calcSpanPx(units, cellSize, marginPx) {
    return Math.round(cellSize * units + Math.max(0, units - 1) * marginPx);
}
/**
 * The pixel position of an item inside the container: the same arithmetic as the React package, built on the core column-width
 * helper. `rtl` puts the horizontal offset in `right` instead of `left`.
 */
export function calcItemPixelBox(box, settings, rtl) {
    const colWidth = calcColWidth(settings.containerWidth, settings.margin[0], settings.colNum);
    const horizontal = Math.round(colWidth * box.x + (box.x + 1) * settings.margin[0]);
    const top = Math.round(settings.rowHeight * box.y + (box.y + 1) * settings.margin[1]);
    const width = calcSpanPx(box.w, colWidth, settings.margin[0]);
    const height = calcSpanPx(box.h, settings.rowHeight, settings.margin[1]);
    return rtl ? { top, right: horizontal, width, height } : { top, left: horizontal, width, height };
}
/** Converts a camelCase style key to its CSS property name (`WebkitTransform` → `-webkit-transform`, `msTransform` → `-ms-transform`). */
export function toCssProperty(key) {
    const dashed = key.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`);
    return /^ms-/.test(dashed) ? `-${dashed}` : dashed;
}
/** Serialises a style object, as a positioning strategy returns it, into an inline `style` string. */
export function styleToString(style) {
    return Object.entries(style)
        .map(([key, value]) => `${toCssProperty(key)}:${value}`)
        .join(';');
}
/** The id of the element holding an item's keyboard instructions, for `aria-describedby`. */
export function instructionsId(id) {
    return `kdl-grid-item-instructions-${id}`;
}
/**
 * Resolves everything an item needs to render. A setting is taken from the `GridItem` prop first, then from the layout entry,
 * then from the grid-wide default. An item is only draggable or resizable when it is not static and edit mode is on.
 */
export function resolveItemState(item, overrides, grid) {
    const box = fitItemToGrid(item, grid.colNum);
    const isStatic = overrides.isStatic ?? item.isStatic ?? false;
    const editable = !isStatic && (item.enableEditMode ?? grid.enableEditMode);
    const isDraggable = editable && (overrides.isDraggable ?? item.isDraggable ?? grid.isDraggable);
    const isResizable = editable && (overrides.isResizable ?? item.isResizable ?? grid.isResizable);
    const isDragging = overrides.isDragging ?? false;
    const isResizing = overrides.isResizing ?? false;
    const isSelected = overrides.isSelected ?? false;
    const rtl = grid.isMirrored && item.isMirrored !== false;
    const showHandles = item.showResizeHandles ?? grid.showResizeHandles;
    const handleColor = item.resizeHandleColor ?? grid.resizeHandleColor;
    const radius = (item.useBorderRadius ?? grid.useBorderRadius) ? (item.borderRadiusPx ?? grid.borderRadiusPx) : undefined;
    const ariaLabels = resolveAriaLabels(grid.ariaLabels, item.ariaLabels);
    const style = [
        styleToString(grid.positionStrategy.getStyle({ ...(overrides.liveRect ? liveRectToPixelBox(overrides.liveRect, rtl) : calcItemPixelBox(box, grid, rtl)), rtl })),
        item.zIndex === undefined || item.zIndex === null ? '' : `z-index:${item.zIndex}`,
        radius === undefined ? '' : `border-radius:${radius}px`,
        showHandles ? `--kdl-resize-handle-color:${handleColor}` : '',
    ]
        .filter(part => part !== '')
        .join(';');
    const classes = [
        'kdl-grid-item',
        grid.positionStrategy.className,
        overrides.hasHeader ? 'kdl-grid-item--has-header' : '',
        isStatic ? 'kdl-grid-item--static' : '',
        isDraggable ? 'kdl-grid-item--draggable' : '',
        isDragging ? 'kdl-grid-item--dragging' : '',
        isResizing ? 'kdl-grid-item--resizing' : '',
        isSelected ? 'kdl-grid-item--selected' : '',
        rtl ? 'kdl-grid-item--rtl' : '',
        showHandles ? 'kdl-grid-item--show-resize-handles' : '',
        overrides.extraClass ?? '',
    ]
        .filter(part => part !== undefined && part !== '')
        .join(' ');
    const instructions = [isDraggable ? ariaLabels.moveInstruction : '', isResizable ? ariaLabels.resizeInstruction : ''].filter(text => text !== '').join(' ');
    return {
        box,
        isStatic,
        isDraggable,
        isResizable,
        isDragging,
        isResizing,
        isSelected,
        resizeHandles: overrides.resizeHandles ?? item.resizeHandles ?? grid.resizeHandles,
        rtl,
        classes,
        style,
        ariaLabels,
        roleDescription: isDraggable || isResizable ? ariaLabels.itemRoleDescription : undefined,
        instructions,
    };
}
