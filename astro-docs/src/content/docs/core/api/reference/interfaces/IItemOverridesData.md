---
editUrl: false
title: "IItemOverridesData"
description: "What a `GridItem`'s own props say about how the layout logic may treat it, reported to the grid over the eventBus (`itemOverrides`). The layout logic…"
---

What a `GridItem`'s own props say about how the layout logic may treat it, reported to the grid over the eventBus
(`itemOverrides`). The layout logic (collision handling, group move/resize) reads these from the layout *entries*, so
the grid writes the reported values onto the entry. Each field is the prop as given: `isStatic` defaults to `false`,
`isDraggable`/`isResizable` to `null` (inherit), `minW`/`minH` to `1` and `maxW`/`maxH` to `Infinity`.

## Properties

### i

> **i**: `string` \| `number`

***

### isDraggable

> **isDraggable**: `boolean` \| `null`

***

### isResizable

> **isResizable**: `boolean` \| `null`

***

### isStatic

> **isStatic**: `boolean`

***

### maxH

> **maxH**: `number`

***

### maxW

> **maxW**: `number`

***

### minH

> **minH**: `number`

***

### minW

> **minW**: `number`
