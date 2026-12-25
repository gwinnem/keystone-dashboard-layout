---
editUrl: false
title: "createEventEmitter"
description: "Creates a new, independent `IEventEmitter` instance — one per `GridLayout`, exactly like `mitt()` was called once per instance before this."
---

> **createEventEmitter**\<`Events`\>(): [`IEventEmitter`](/core/api/reference/interfaces/ieventemitter/)\<`Events`\>

Creates a new, independent `IEventEmitter` instance — one per
`GridLayout`, exactly like `mitt()` was called once per instance
before this.

## Type Parameters

### Events

`Events` *extends* `Record`\<`string`, `unknown`\>

## Returns

[`IEventEmitter`](/core/api/reference/interfaces/ieventemitter/)\<`Events`\>
