---
editUrl: false
title: "ILayoutItemRequired"
description: "`keystone-dashboard-layout-core` — the public entry point. The framework-agnostic grid-layout engine behind the Vue, React and Angular packages in this…"
---

`keystone-dashboard-layout-core` — the public entry point.

The framework-agnostic grid-layout engine behind the Vue, React and Angular packages in this monorepo (and the one a
further framework package builds on). Almost everything here takes plain data in and returns plain data out, with no
framework dependency and no live DOM, so it is also usable on its own: validating a layout server-side, computing
collisions or compaction for a batch job, or building a different UI layer on the same algorithms.

Two kinds of export need a browser, and are documented as such where they are exported:

- `createNativeDraggable`/`createNativeResizable`/`createNativeAutoScroll` (from `native-interaction.ts`) are built on the
  plain Pointer Events API and need a real DOM to do anything at all. They live here rather than in each framework package
  because they contain no framework-specific code, so every wrapper shares one implementation.
- `addWindowEventListener`/`removeWindowEventListener` (from `DOM.ts`) guard against a missing `window`, so they are safe to
  import during server-side rendering.

One thing is deliberately NOT exported from this barrel: the cross-grid registry (`registerCrossGridZone`,
`findCrossGridZoneAt`). It is a runtime coordination singleton tied to a component's mount/unmount, not a pure
calculation, and it is published as its own subpath instead (`keystone-dashboard-layout-core/gridlayout/helpers/cross-grid-registry`)
so every package shares one instance of it. Its payload types (`ICrossGridZone` and friends) are exported from here.

The event-name enums (`EGridItemEvent`, `EGridLayoutEvent`) keep the string values the Vue package emits (for example
`update:layout`, Vue's `v-model` convention). A wrapper that reports changes through callback props rather than emitted
events does not need them, but they are part of the public surface because the Vue package re-exports them.

## Extended by

- [`ILayoutItem`](/core/api/reference/interfaces/ilayoutitem/)

## Properties

### h

> **h**: `number`

Height, in grid row units.

***

### i

> **i**: `string` \| `number`

Unique identifier, matched against a `GridItem`'s `i` prop.

***

### w

> **w**: `number`

Width, in grid column units.

***

### x

> **x**: `number`

Horizontal position, in grid column units.

***

### y

> **y**: `number`

Vertical position, in grid row units.
