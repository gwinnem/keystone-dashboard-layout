---
editUrl: false
title: "TLayoutItem"
description: "Structurally identical to `ILayoutItem`. Both exist in the codebase; prefer `ILayoutItem` for new code — `TLayoutItem` is kept for backwards compatibility…"
---

> **TLayoutItem**\<`TMeta`\> = [`ILayoutItemRequired`](/core/api/reference/interfaces/ilayoutitemrequired/) & `object`

Structurally identical to `ILayoutItem`. Both exist in the codebase;
prefer `ILayoutItem` for new code — `TLayoutItem` is kept for backwards
compatibility with existing consumer type annotations.

## Type Declaration

### ariaLabels?

> `optional` **ariaLabels?**: [`IGridAriaLabels`](/core/api/reference/interfaces/igridarialabels/)

### autoHeight?

> `optional` **autoHeight?**: `boolean`

### autoScroll?

> `optional` **autoScroll?**: `boolean`

### borderRadiusPx?

> `optional` **borderRadiusPx?**: `number`

### data?

> `optional` **data?**: `TMeta`

### dragActivationDistance?

> `optional` **dragActivationDistance?**: [`TDragActivationDistance`](/core/api/reference/types/tdragactivationdistance/) \| `null`

### dragAllowFrom?

> `optional` **dragAllowFrom?**: `string` \| `null`

### dragIgnoreFrom?

> `optional` **dragIgnoreFrom?**: `string`

### enableEditMode?

> `optional` **enableEditMode?**: `boolean`

### isBounded?

> `optional` **isBounded?**: `boolean` \| `null`

### isDraggable?

> `optional` **isDraggable?**: `boolean`

### isMirrored?

> `optional` **isMirrored?**: `boolean`

### isResizable?

> `optional` **isResizable?**: `boolean`

### isStatic?

> `optional` **isStatic?**: `boolean`

### maxH?

> `optional` **maxH?**: `number`

### maxW?

> `optional` **maxW?**: `number`

### minH?

> `optional` **minH?**: `number`

### minW?

> `optional` **minW?**: `number`

### moved?

> `optional` **moved?**: `boolean`

### preserveAspectRatio?

> `optional` **preserveAspectRatio?**: `boolean`

### resizeHandleColor?

> `optional` **resizeHandleColor?**: `string`

### resizeHandles?

> `optional` **resizeHandles?**: [`TResizeHandle`](/core/api/reference/types/tresizehandle/)[] \| `null`

### resizeIgnoreFrom?

> `optional` **resizeIgnoreFrom?**: `string` \| `null`

### showCloseButton?

> `optional` **showCloseButton?**: `boolean`

### showMaximizeButton?

> `optional` **showMaximizeButton?**: `boolean`

### showResizeHandles?

> `optional` **showResizeHandles?**: `boolean`

### useBorderRadius?

> `optional` **useBorderRadius?**: `boolean`

### zIndex?

> `optional` **zIndex?**: `number` \| `null`

## Type Parameters

### TMeta

`TMeta` = `unknown`
