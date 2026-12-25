---
editUrl: false
title: "TGridLayoutEventBus"
description: "The eventBus contract GridLayout creates and provides to its GridItem children. Shared with GridLayout's composables so both sides of every…"
---

> **TGridLayoutEventBus** = [`IEventEmitter`](/core/api/reference/interfaces/ieventemitter/)\<\{ `changeDirection`: `boolean`; `compact`: `void`; `dragEvent`: [`IEventsData`](/core/api/reference/interfaces/ieventsdata/); `itemClicked`: [`IItemClickedData`](/core/api/reference/interfaces/iitemclickeddata/); `itemOverrides`: [`IItemOverridesData`](/core/api/reference/interfaces/iitemoverridesdata/); `resizeEvent?`: [`IEventsData`](/core/api/reference/interfaces/ieventsdata/); `setAutoScroll`: `boolean`; `setBorderRadiusPx`: `number`; `setBounded`: `boolean`; `setColNum`: `number`; `setDraggable`: `boolean`; `setEnableEditMode`: `boolean`; `setMargin`: `number`[]; `setMaxRows`: `number`; `setPositionStrategy`: [`IPositionStrategy`](/core/api/reference/interfaces/ipositionstrategy/) \| `null`; `setPreserveAspectRatio`: `boolean`; `setResizable`: `boolean`; `setResizeHandles`: [`TResizeHandle`](/core/api/reference/types/tresizehandle/)[]; `setRowHeight`: `number`; `setShowCloseButton`: `boolean`; `setTransformScale`: `number`; `setUseBorderRadius`: `boolean`; `setUseCssTransforms`: `boolean`; `toggleMaximize`: `string` \| `number`; `updateWidth`: `number` \| `null`; \}\>

The eventBus contract GridLayout creates and provides to its GridItem
children. Shared with GridLayout's composables so both sides of every
eventBus.on/emit pair stay in sync with a single type definition.
