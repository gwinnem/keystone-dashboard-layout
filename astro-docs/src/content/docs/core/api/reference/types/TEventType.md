---
editUrl: false
title: "TEventType"
description: "Matches mitt's own `EventType` — event names/keys are strings or symbols. Exported so call sites that previously imported `EventType` from `'mitt'` (e.g.…"
---

> **TEventType** = `string` \| `symbol`

Matches mitt's own `EventType` — event names/keys are strings or symbols. Exported so call sites that previously imported `EventType` from `'mitt'` (e.g. `GridLayout.vue`'s own `dragEvent`/`resizeEvent` parameter types) need only change their import source, not any type annotation.
