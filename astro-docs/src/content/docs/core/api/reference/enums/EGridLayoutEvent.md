---
editUrl: false
title: "EGridLayoutEvent"
description: "Events emitted by the `GridLayout` component. Re-exported from the package's public entry point (`src/components/index.ts`) as a real (value) export, so…"
---

Events emitted by the `GridLayout` component. Re-exported from the
package's public entry point (`src/components/index.ts`) as a real
(value) export, so consumers can both type an event handler's parameter
and compare against these at runtime.

`LAYOUT_UPDATE`'s value (`update:layout`) is Vue's `v-model` convention —
it's what lets `<GridLayout v-model:layout="layout">` work.

## Enumeration Members

### BREAKPOINT\_CHANGED

> **BREAKPOINT\_CHANGED**: `"breakpoint-changed"`

Fired when responsive mode picks a different breakpoint than before.

***

### CHANGED\_DIRECTION

> **CHANGED\_DIRECTION**: `"changed-direction"`

Declared on the enum but not wired into `defineEmits` or emitted
anywhere in `GridLayout.vue` — dead. Kept for backwards compatibility;
don't rely on it firing.

***

### COLUMNS\_CHANGED

> **COLUMNS\_CHANGED**: `"columns-changed"`

Fired when the resolved `colNum` changes (either the prop, or the responsive-breakpoint column count).

***

### CONTAINER\_RESIZED

> **CONTAINER\_RESIZED**: `"container-resized"`

Declared on the enum but not wired into `defineEmits` or emitted
anywhere in `GridLayout.vue` — dead. (`GridItem` has its own,
functioning `CONTAINER_RESIZED` event — see `EGridItemEvent` — this is
a different, unused one on the layout itself.)

***

### CROSS\_GRID\_DROP\_REJECTED

> **CROSS\_GRID\_DROP\_REJECTED**: `"cross-grid-drop-rejected"`

Fired on the *target* `GridLayout` when a cross-grid drop is
attempted (via `allowCrossGridDrag`) but rejected because that grid
has `disableExternalDrop` set. Payload: `{ itemId, sourceLayoutId }`
— see `ICrossGridDropRejected`. The item stays in its source grid;
nothing about either grid's `layout` array changes.

***

### CROSS\_GRID\_ITEM\_DROPPED

> **CROSS\_GRID\_ITEM\_DROPPED**: `"cross-grid-item-dropped"`

Fired on the *target* `GridLayout` when an item is successfully
moved into it from another grid via `allowCrossGridDrag`. Payload:
`{ item, sourceLayoutId }` — the moved layout item (already inserted
into this grid's `layout`) and the source grid's `layoutId`.

***

### DRAG\_END

> **DRAG\_END**: `"dragend"`

Fired when a drag ends (mirrors the browser's own `dragend`).

***

### DRAG\_MOVE

> **DRAG\_MOVE**: `"dragmove"`

Fired while a drag is in progress (mirrors the browser's own `dragmove`, i.e. every `dragmove`/`drag` tick).

***

### DRAG\_START

> **DRAG\_START**: `"dragstart"`

Fired when a drag begins (mirrors the browser's own `dragstart`).

***

### ITEM\_DROPPED\_FROM\_OUTSIDE

> **ITEM\_DROPPED\_FROM\_OUTSIDE**: `"item-dropped-from-outside"`

Fired when something is dropped via native HTML5 drag-and-drop from
outside the grid system entirely (`allowOutsideDrop`) — a plain
`draggable="true"` element, not a `GridItem` or another `GridLayout`.
Payload: `{ x, y, w, h, dataTransfer }` — the resolved grid position
and size (from `outsideDropWidth`/`outsideDropHeight`), and the
native `DataTransfer` object so the handler can read whatever the
dragged element attached to it (e.g. via `dataTransfer.getData(...)`)
to decide what — if anything — to actually add to `layout`. The
library has no way to know what a dropped element represents on its
own, so nothing is added automatically.

***

### LAYOUT\_READY

> **LAYOUT\_READY**: `"layout-ready"`

Fired once, after the container's width is known and every GridItem's size is stable — the first reliable point to inspect final positions/sizes.

***

### LAYOUT\_UPDATE

> **LAYOUT\_UPDATE**: `"update:layout"`

The `v-model:layout` update event — fired whenever the layout array is
replaced internally (compaction, responsive breakpoint switch, drag
completion, etc). Consumers using `v-model:layout` don't need to
listen for this directly; Vue wires it up automatically.

***

### LAYOUT\_UPDATED

> **LAYOUT\_UPDATED**: `"layout-updated"`

Fired after a layout mutation (compaction, drag/resize completion, responsive switch) has fully settled.

***

### MAXIMIZED\_ITEM\_UPDATE

> **MAXIMIZED\_ITEM\_UPDATE**: `"update:maximizedItem"`

The `v-model:maximized-item` update event — fired when `maximize()`, `restore()` or Escape changes which item is
maximized. Payload: the new maximized item's id, or `null` once restored. `layout` is never touched by maximizing, so no
`update:layout`/`layout-updated` accompanies it.

***

### MOVE\_BLOCKED\_BY\_COLLISION

> **MOVE\_BLOCKED\_BY\_COLLISION**: `"move-blocked-by-collision"`

Fired when `preventCollision` blocks an in-progress drag or resize —
the item stays exactly where it was (the collision-blocked position
is never committed), with no other signal otherwise indicating this
happened, since a blocked move looks identical to "the pointer
hasn't moved yet" from a consumer's perspective. Payload: the
blocked item's `id` — useful for a "can't place item here" shake,
flash, or toast without needing to reimplement collision detection
against the same layout array just to know when to show one.

***

### SELECTION\_CHANGED

> **SELECTION\_CHANGED**: `"selection-changed"`

Fired whenever the current multi-selection changes (`multiSelect`)
— an item selected/deselected, the selection replaced by a plain
click, or cleared by clicking empty grid background. Payload: the
full current selection as an array of item ids (not just the one
that changed), matching the exposed `selectedItems` value at the
moment this fires.
