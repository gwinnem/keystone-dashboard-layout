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
| `multiSelect` | `multiSelect` | `false` | Done: click selects, Ctrl/Cmd adds or removes, Shift selects a range, a click on the background clears |
| `selectedItems` (`bind:selectedItems`) | `selectedItems` | `[]` | Done: bindable; items that leave the layout leave the selection |
| `enableUndoRedo`, `undoHistoryLimit` | same | `false`, `50` | Done: drag, resize, duplicate and compact are one step each; the history is cleared for a new layout |
| `showAlignmentGuides`, `showSpacingGuides` | same | `false` | Done: shown while dragging or resizing, never intercept pointer events |
| `snapToGrid`, `snapThreshold` | same | `false`, `1` | Done: snaps a dragged item to the edges of the others |
| `maximizedItem` (`bind:maximizedItem`) | `maximizedItem` | `null` | Done: bindable |
| `showMaximizeButton` | `showMaximizeButton` | `false` | Done: a `GridItem` prop of the same name overrides it |
| `allowCrossGridDrag`, `layoutId`, `disableExternalDrop` | same | `false`, generated, `false` | Done: registers with the cross-grid registry and unregisters on destroy |
| `allowOutsideDrop`, `outsideDropWidth`, `outsideDropHeight`, `outsideDropAccept`, `outsideDropMimeType` | same | `false`, `2`, `2`, `null`, `'text/plain'` | Done: live preview; the payload must be a JSON object with an `i`, anything else is ignored |
| `isBounded` | `isBounded` | `false` | Done: a dragged item stops at the grid's edges; a `GridItem` prop of the same name overrides it |
| `showGridLines` | `showGridLines` | `false` | Done: faint lines behind the items, one column and one row apart (`--kdl-grid-line-column-size`, `--kdl-grid-line-row-size`) |
| `showCloseButton` | `showCloseButton` | `false` | Done: a button on every item (not static, edit mode on) that calls the item's `onRemoveItem`; a `GridItem` prop of the same name overrides it |
| `heightMode` | `heightMode` | `null` | Done: `'auto'`, `'fixed'`, `'scroll'`, `'fit'`; `null` follows `autoSize` (`THeightMode`) |
| `autoScroll` | `autoScroll` | `false` | Done: scrolls the nearest scrollable ancestor while an item is dragged or resized; a `GridItem` prop of the same name overrides it |
| `preserveAspectRatio` | `preserveAspectRatio` | `false` | Done: a resize keeps the ratio the item had when it began; a `GridItem` prop of the same name overrides it |
| `horizontalShift` | `horizontalShift` | `false` | Done: a move that crosses another item pushes it sideways, in the direction of the move, instead of down |
| `restoreOnDrag` | `restoreOnDrag` | `false` | Done: while a drag runs the compaction does not lift an item above where it stood when the drag began, and the dragged item stays where it was dropped |
| `transformScale` | `transformScale` | `1` | Done: pointer distances during a drag or resize are divided by it; a value that is not a positive number counts as `1` |

## Components and helpers outside the grid

| Svelte export | Vue counterpart | Notes |
| --- | --- | --- |
| `DragHandle` (`text`, `label`) | `CustomDragElement` | The same markup and `kdl-` classes; works with `dragAllowFrom` |
| `CloseButton` (`i`, `onClose`, `ariaLabels`, `class`) | `CustomCloseButton` | Label from the grid's `ariaLabels` when inside a grid; only reports the click |
| `tryGridContext()` | none | The grid context, or `undefined` outside a grid |
| `useLayoutStorage(key, layout, options)` | `useLayoutStorage` | `layout` is an accessor `{ get, set }`; `autoLoad`, `autoSave`, `debounceMs`, `storage`; `save`, `load`, `clear`, `hasSaved` |
| `useLayoutPresets(key, layout, options)` | `useLayoutPresets` | Named layouts under one key: `savePreset`, `loadPreset`, `deletePreset`, `listPresets`, `hasPreset` |
| `useAsyncLayoutStorage(key, layout, storage, options)` | `useAsyncLayoutStorage` | Reactive `isLoading`, `isSaving`, `error`; works with the core HTTP, IndexedDB and memory storages |
| `createLayoutStorage` | none | The framework-neutral part of `useLayoutStorage` |
| `serializeLayout`, `deserializeLayout`, `exportLayoutAsSvg`, `createAsyncLayoutPersistence`, `createHttpStorage`, `createIndexedDbStorage`, `createMemoryAsyncStorage` | same | Re-exported from the core package |

Saved layouts use the core JSON shape, so a layout saved by one framework package loads in another. The helpers call `localStorage`
only when it exists, and treat a missing or throwing storage as nothing saved, so they are safe during server rendering.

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
| `onSelectionChanged` | selection change | the Vue selection event | `ids` |
| `onMaximizedItemUpdate` | maximized item update | the Vue maximize event | `id` or `null` |
| `onCrossGridItemDropped` | cross-grid drop | the Vue cross-grid event | `{ item, sourceLayoutId }` |
| `onCrossGridDropRejected` | cross-grid reject | the Vue cross-grid reject event | `{ itemId, sourceLayoutId }` |
| `onItemDroppedFromOutside` | outside drop | the Vue outside-drop event | `item, drop` |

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
| `undo()`, `redo()` | same | Whether a step was taken | Done: nothing happens unless `enableUndoRedo` is on |
| `canUndo()`, `canRedo()`, `clearHistory()` | same | Boolean, boolean, nothing | Done |
| `maximize(id)`, `restore()`, `toggleMaximize(id)` | same | Nothing | Done |
| `alignSelected(edge)`, `distributeSelected(axis)` | same | Whether the layout changed | Done: fewer than two selected items is a no-op; static items are skipped |
| `selectItem(id, additive?)`, `deselectItem(id)`, `toggleItemSelection(id)`, `clearSelection()` | same | Nothing | Done: only with `multiSelect` on |
| `exportLayoutAsSvg(options?)` | same | An SVG string | Done: the current layout with the grid's columns, row height, margin and width; `options` override them |
| `scrollToItem(id)`, `focusItem(id)` | same | A promise | Done: wait for the next DOM update, then scroll the item into view (the least distance needed) or focus it; an unknown id does nothing |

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
| `onRemoveItem` | Called with the id when the item's close button is pressed (`showCloseButton`). The grid does not remove the item; the consumer takes it out of the layout. |
| `isBounded` | Overrides the grid's `isBounded` for this item. |
| `showCloseButton` | Overrides the grid's `showCloseButton` for this item. |
| `autoScroll` | Overrides the grid's `autoScroll` for this item. |
| `preserveAspectRatio` | Overrides the grid's `preserveAspectRatio` for this item. |

The snippet `state` holds `isStatic`, `isDraggable`, `isResizable`, `isDragging`, `isResizing`, `isSelected` and `isMaximized`. The
`showMaximizeButton` prop shows the maximize button on this item and overrides the grid's.

Keyboard: an item that can be moved or resized is focusable (`tabindex="0"`, `role="group"` with its role description). Arrow keys move
it one cell, Shift and an arrow resize it one cell; Ctrl, Alt and Meta combinations and keys typed into a field inside the item are
left alone. The arrows follow the visual direction in a mirrored grid. A keyboard step takes the same path as a pointer gesture, so
collisions, group moves, undo and the callbacks behave the same.

Keyboard (Svelte only, Vue has no undo shortcut): with `enableUndoRedo` on, Ctrl/Cmd+Z undoes and Ctrl/Cmd+Shift+Z or Ctrl+Y redoes;
Escape restores a maximized item. Shortcuts typed into an editable field are left alone.

While a gesture is in progress (a non-final `moveItem` or `resizeItem`) the item also carries `kdl-grid-item--dragging` or
`kdl-grid-item--resizing`.

Static items that overlap each other cannot be moved apart, so the grid logs one `console.warn` per distinct problem rather than on
every layout change.

Settings read from the layout entry: `isStatic`, `isDraggable`, `isResizable`, `enableEditMode`, `isMirrored`,
`showResizeHandles`, `resizeHandleColor`, `useBorderRadius`, `borderRadiusPx`, `zIndex`, `ariaLabels`, `minW`, `maxW`, `minH`,
`maxH`.
