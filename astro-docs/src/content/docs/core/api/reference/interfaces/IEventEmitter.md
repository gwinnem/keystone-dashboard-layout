---
editUrl: false
title: "IEventEmitter"
description: "The narrow emitter surface this codebase actually uses — `on`/`off`/`emit` for a fixed set of named events, no wildcard support."
---

The narrow emitter surface this codebase actually uses — `on`/`off`/`emit` for a fixed set of named events, no wildcard support.

## Type Parameters

### Events

`Events` *extends* `Record`\<`string`, `unknown`\>

## Methods

### emit()

#### Call Signature

> **emit**\<`Key`\>(`type`, `event`): `void`

Calls every handler registered for `type` with `event`, in registration order. A no-op if nothing is listening.

##### Type Parameters

###### Key

`Key` *extends* `string` \| `number` \| `symbol`

##### Parameters

###### type

`Key`

###### event

`Events`\[`Key`\]

##### Returns

`void`

#### Call Signature

> **emit**\<`Key`\>(`type`): `void`

The no-payload overload — only usable for a `type` whose event shape includes `undefined` (an optional property, or an explicit `void`/`undefined` value).

##### Type Parameters

###### Key

`Key` *extends* `string` \| `number` \| `symbol`

##### Parameters

###### type

`undefined` *extends* `Events`\[`Key`\] ? `Key` : `never`

##### Returns

`void`

***

### off()

> **off**\<`Key`\>(`type`, `handler?`): `void`

Removes `handler` from `type`'s listeners, if it was registered — a no-op otherwise. Omitting `handler` removes every listener for `type`.

#### Type Parameters

##### Key

`Key` *extends* `string` \| `number` \| `symbol`

#### Parameters

##### type

`Key`

##### handler?

[`TEventHandler`](/core/api/reference/types/teventhandler/)\<`Events`\[`Key`\]\>

#### Returns

`void`

***

### on()

> **on**\<`Key`\>(`type`, `handler`): `void`

Registers `handler` for `type`. Multiple handlers for the same `type` all run, in registration order.

#### Type Parameters

##### Key

`Key` *extends* `string` \| `number` \| `symbol`

#### Parameters

##### type

`Key`

##### handler

[`TEventHandler`](/core/api/reference/types/teventhandler/)\<`Events`\[`Key`\]\>

#### Returns

`void`
