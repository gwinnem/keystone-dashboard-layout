---
editUrl: false
title: "EGridItemEvent"
description: "Events emitted by the `GridItem` component. Re-exported from the package's public entry point (`src/components/index.ts`) as a real (value) export, so…"
---

Events emitted by the `GridItem` component. Re-exported from the
package's public entry point (`src/components/index.ts`) as a real
(value) export, so consumers can both type an event handler's parameter
and compare against these at runtime, e.g.
`if (eventName === EGridItemEvent.RESIZED) { ... }`.

## Enumeration Members

### CONTAINER\_RESIZED

> **CONTAINER\_RESIZED**: `"container-resized"`

The item's rendered pixel size changed; fired after `createStyle()` recomputes `styleObj`.

***

### DRAG

> **DRAG**: `"drag"`

Declared in `defineEmits` but not currently emitted anywhere in the
component — `MOVE`/`MOVED` are the events that actually fire during a
drag. Kept for backwards compatibility with existing type usage;
don't rely on this one firing.

***

### DRAGGED

> **DRAGGED**: `"dragged"`

See `DRAG` — declared but not currently emitted; `MOVED` fires instead.

***

### ITEM\_CLICKED

> **ITEM\_CLICKED**: `"item-clicked"`

Fired on a genuine click/tap on the item — not the trailing click a
browser can still dispatch immediately after a drag/resize gesture
ends, which is suppressed. Payload: `(id, event)`, the native
`MouseEvent` included so a consumer (or `GridLayout`'s own
`multiSelect` handling) can check `shiftKey`/`ctrlKey`/`metaKey` for
additive-selection gestures. See `multiSelect`/`selectedItems`.

***

### MOVE

> **MOVE**: `"item-move"`

Fired continuously while a drag is in progress, whenever the grid-unit position changes.

***

### MOVED

> **MOVED**: `"item-moved"`

Fired once when a drag completes and the item's position actually changed.

***

### REMOVE\_ITEM

> **REMOVE\_ITEM**: `"remove-grid-item"`

Fired when the item's close button is clicked (only rendered when `showCloseButton` and `enableEditMode` are both true).

***

### RESIZE

> **RESIZE**: `"resize"`

Fired continuously while a resize is in progress, whenever the grid-unit size changes.

***

### RESIZED

> **RESIZED**: `"resized"`

Fired once when a resize completes and the item's size actually changed.
