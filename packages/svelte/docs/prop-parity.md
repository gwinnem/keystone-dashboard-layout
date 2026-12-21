# Prop parity with the Vue package

How the Svelte props and callbacks relate to the Vue package. Names and defaults are the same unless a row says otherwise.
Svelte 5 replaces emitted events with callback props, slots with snippets, and `v-model:layout` with `bind:layout`.

## `GridLayout` props

| Svelte prop | Vue prop | Default | Status |
| --- | --- | --- | --- |
| `layout` (`bind:layout`) | `v-model:layout` | `[]` | Done |
| `colNum` | `colNum` | `12` | Done |
| `rowHeight` | `rowHeight` | `150` | Done |
| `margin` | `margin` | `[10, 10]` | Done |
| `isDraggable` | `isDraggable` | `true` | Done: grid-wide default, resolved per item |
| `isResizable` | `isResizable` | `true` | Done: grid-wide default, resolved per item |
| `preventCollision` | `preventCollision` | `false` | Done (applies to `moveItem`) |
| `enableEditMode` | `enableEditMode` | `true` | Done |
| `autoSize` | `autoSize` | `true` | Done |
| `useCssTransforms` | `useCssTransforms` | `true` | Done |
| `positionStrategy` | `positionStrategy` | `null` | Done |
| `compactType` | `compactType` | `ECompactType.VERTICAL` | Done |
| `compactor` | `compactor` | `null` | Done |
| `resizeHandles` | `resizeHandles` | all eight | Done: the handles render and start a resize |
| `showResizeHandles` | `showResizeHandles` | `false` | Done: makes the handles visible |
| `resizeHandleColor` | `resizeHandleColor` | `'rgb(94 94 94 / 45%)'` | Done |
| `isMirrored` | `isMirrored` | `false` | Done |
| `borderRadiusPx` | `borderRadiusPx` | `10` | Done |
| `useBorderRadius` | `useBorderRadius` | `false` | Done |
| `transitionDurationMs` | `transitionDurationMs` | `200` | Done |
| `transitionTimingFunction` | `transitionTimingFunction` | `'ease'` | Done |
| `ariaLabels` | `ariaLabels` | built-in English | Done |
| `class` | `class` | none | Done |
| `maxRows` | `maxRows` | `Infinity` | Done: limits drag and resize |
| `responsive` | `responsive` | `false` | Done |
| `breakpoints` | `breakpoints` | xxl 1600, xl 1400, lg 1200, md 996, sm 768, xs 480, xxs 0 | Done |
| `cols` | `cols` | 12, 12, 12, 10, 6, 4, 2 | Done; capped by `colNum` |
| `layouts` (`bind:layouts`) | `v-model:layouts` | `{}` | Done: the stored layout per breakpoint |
| `distributeEvenly` | `distributeEvenly` | `false` | Done: used when a layout is fitted to fewer columns |
| `collisionMode` | `collisionMode` | `'push'` | Done: `'push'` or `'swap'` |
| `dragActivationDistance` | `dragActivationDistance` | `null` | Done: pixels, or per pointer type; an item can override it |
| `placeholder` | `placeholder` slot | default box | Done: snippet receiving the dragged item |
| `isBounded` | `isBounded` | `false` | Planned (S04) |
| `showGridLines`, `showCloseButton`, `showMaximizeButton` | same | `false` | Planned (S05) |
| `heightMode`, responsive props, selection, cross-grid, undo/redo | same | | Planned (S05 and later) |

## `GridLayout` callbacks

Each callback maps one-to-one to a core event and takes the Vue payload as positional arguments.
`GRID_LAYOUT_CALLBACK_EVENTS` exports the mapping.

| Svelte callback | Core event | Vue event name | Arguments |
| --- | --- | --- | --- |
| `onLayoutUpdated` | `EGridLayoutEvent.LAYOUT_UPDATED` | `layout-updated` | `layout` |
| `onItemMove` | `EGridItemEvent.MOVE` | `item-move` | `i, x, y` |
| `onItemMoved` | `EGridItemEvent.MOVED` | `item-moved` | `i, x, y` |
| `onItemResize` | `EGridItemEvent.RESIZE` | `resize` | `i, h, w, hPx, wPx` |
| `onItemResized` | `EGridItemEvent.RESIZED` | `resized` | `i, h, w, hPx, wPx` |
| `onBreakpointChanged` | `EGridLayoutEvent.BREAKPOINT_CHANGED` | the Vue event for `EGridLayoutEvent.BREAKPOINT_CHANGED` | `breakpoint, layout` |

All are optional. A missing callback is skipped, never an error. The move and resize callbacks fire whenever an item is moved or
resized through the grid context (`moveItem`, `resizeItem`), which is what the drag and resize handling calls.

## `GridLayout` methods

Available on the bound instance (`bind:this`). Type: `IGridLayoutApi`. Every method does nothing before mount and after destroy,
and updates the bound `layout` and calls `onLayoutUpdated` otherwise.

| Svelte method | Vue method | Returns | Status |
| --- | --- | --- | --- |
| `compactNow()` | `compactNow()` | The new layout (Vue returns nothing) | Done: compacts even when `compactType` is `none`, keeps the other directions |
| `rearrange()` | `rearrange()` | The new layout | Done: alias of `compactNow()` |
| `duplicateItem(id)` | `duplicateItem(id)` | The id of the copy (`<id>-copy`, `<id>-copy-2`, ...) or `null` | Done: same return value as Vue |
| `scrollToItem`, `focusItem`, `maximize`, `restore`, `toggleMaximize`, `alignSelected`, `distributeSelected`, `exportLayoutAsSvg`, `undo`, `redo`, selection methods | same | | Planned (S05 and later) |

## `GridItem` props

| Svelte prop | Meaning |
| --- | --- |
| `i` | Id of the layout entry to render. Required. An id with no entry renders nothing and logs a warning. An item registers with the grid under the id it was created with, so key your items by id (`{#each layout as entry (entry.i)}`). |
| `isDraggable`, `isResizable`, `isStatic` | Override the layout entry, which overrides the grid-wide default. |
| `minW`, `maxW`, `minH`, `maxH` | Size limits in grid units for this item; override the layout entry. Applied to every resize. |
| `resizeHandles` | Handles for this item; overrides the layout entry, which overrides the grid. |
| `dragAllowFrom` | Selector; only a press inside a match starts a drag. Overrides `dragIgnoreFrom`. Default `null`. |
| `dragIgnoreFrom` | Selector; a press inside a match never starts a drag. Default `'a, button'`. |
| `dragActivationDistance` | Pixels (or per pointer type) a press must move before a drag starts. Overrides the grid. |
| `resizeIgnoreFrom` | Selector; a press inside a match never starts a resize. Default `null`. |
| `autoHeight` | Sets the item's height to the rows its content needs, following the content as it changes. Default `false`. |
| `selected` | Marks the item as selected: adds `kdl-grid-item--selected` and sets `isSelected` for the snippets. Default `false`. |
| `header` | Snippet with the item's header, receiving `(item, state)`. |
| `children` | Snippet with the item's body, receiving `(item, state)`. |
| `class` | Extra class on the item's root element. |
| `onMove`, `onMoved`, `onResize`, `onResized` | The item's own callbacks, same payloads as the grid callbacks. |

The snippet `state` holds `isStatic`, `isDraggable`, `isResizable`, `isDragging`, `isResizing` and `isSelected`. While a gesture is
in progress (a non-final `moveItem` or `resizeItem`) the item also carries `kdl-grid-item--dragging` or `kdl-grid-item--resizing`.

Settings read from the layout entry: `isStatic`, `isDraggable`, `isResizable`, `enableEditMode`, `isMirrored`,
`showResizeHandles`, `resizeHandleColor`, `useBorderRadius`, `borderRadiusPx`, `zIndex`, `ariaLabels`, `minW`, `maxW`, `minH`,
`maxH`.
