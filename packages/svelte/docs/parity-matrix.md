# Parity matrix with the Vue package

Every Vue prop, event, method and style hook, and where the Svelte package proves it. A row is either covered by a test or is a
documented deviation. Details of each prop are in [`prop-parity.md`](./prop-parity.md). The last column names the example of the
feature in `svelte-examples-app` (by its slug, the address is `#/<slug>`).

| Area | Vue | Svelte | Proven by | Example |
| --- | --- | --- | --- | --- |
| Layout binding | `v-model:layout` | `bind:layout` | `GridLayout.spec.ts`, `GridLayout.methods.spec.ts`, e2e `methods.spec.ts` | `basic-drag-resize` |
| Placement, compaction | props `colNum`, `rowHeight`, `margin`, `compactType`, `compactor`, `maxRows` | same names | `GridLayout.spec.ts`, `grid-layout-state.spec.ts`, e2e `grid.spec.ts`, `methods.spec.ts` | `compaction` |
| Drag, resize | pointer drag, handles, activation distance | same | `GridItem.interaction.spec.ts`, `GridLayout.interaction.spec.ts`, `grid-interaction.spec.ts`, `grid-item-position.spec.ts`, e2e `interaction.spec.ts` | `basic-drag-resize` |
| Responsive | `responsive`, `breakpoints`, `cols`, `layouts` | same | `grid-responsive.spec.ts`, e2e `interaction.spec.ts` | `responsive` |
| Collision | `collisionMode`, `preventCollision` | same | `grid-layout-state.interaction.spec.ts`, e2e `interaction.spec.ts` | `compaction` |
| Selection and group | `multiSelect`, `selectedItems` | same | `grid-selection.spec.ts`, `grid-group.spec.ts`, `grid-layout-state.group.spec.ts`, `GridLayout.advanced.spec.ts`, e2e `advanced.spec.ts` | `multi-select` |
| Undo and redo | `enableUndoRedo`, `undo()`, `redo()` | same, plus keyboard shortcuts | `grid-history.spec.ts`, `GridLayout.advanced.spec.ts` | `undo-redo` |
| Align, distribute | `alignSelected`, `distributeSelected` | same | `grid-align.spec.ts`, e2e `advanced.spec.ts` | `multi-select` |
| Guides, snapping | `showAlignmentGuides`, `showSpacingGuides`, `snapToGrid` | same | `grid-guides.spec.ts`, e2e `advanced.spec.ts` | `guides-snapping` |
| Maximize | `maximizedItem`, `showMaximizeButton`, methods | same | `grid-maximize.spec.ts`, `grid-item-position.maximize.spec.ts` | `maximize` |
| Cross-grid drag | `allowCrossGridDrag`, `layoutId`, `disableExternalDrop` | same | `grid-cross-grid.spec.ts`, e2e `advanced.spec.ts` | `cross-grid` |
| Outside drop | `allowOutsideDrop` and its props | same | `grid-outside-drop.spec.ts`, e2e `advanced.spec.ts` | `outside-drop` |
| Keyboard | arrow keys, Shift resize | same, plus Space or Enter to select and Escape to clear the selection with `multiSelect` | `grid-keyboard.spec.ts`, `GridItem.keyboard.spec.ts`, e2e `keyboard-persistence.spec.ts` | `basic-drag-resize` |
| Drag handle, close button | `CustomDragElement`, `CustomCloseButton` | `DragHandle`, `CloseButton` | `common-controls.spec.ts` | `handle-and-close` |
| Persistence | `useLayoutStorage`, `useLayoutPresets`, `useAsyncLayoutStorage` | same names; saved text is read by every framework package and the reverse | `layout-interchange.spec.ts`, `persistence-storage.spec.ts`, `use-layout-storage.spec.ts`, e2e `keyboard-persistence.spec.ts` | `save-load` |
| SVG export | `exportLayoutAsSvg()` | same | `common-controls.spec.ts`, e2e `keyboard-persistence.spec.ts` | `svg-export` |
| ARIA labels | `ariaLabels` three-layer merge | same, through core `resolveAriaLabels` | `GridItem.spec.ts`, `common-controls.spec.ts` | `aria-labels` |
| RTL | `isMirrored`, off by default | same, off by default (`GridLayout.mirrored.spec.ts`) | `GridLayout.mirrored.spec.ts`, `styles.spec.ts`, `GridItem.keyboard.spec.ts`, e2e `keyboard-persistence.spec.ts` (mirrored keyboard), `grid.spec.ts` | `mirrored-rtl` |
| Server rendering | n/a | seeded width, settling attribute | `ssr.spec.ts` | none: the SvelteKit consumer build (`check:consumer-sveltekit`) renders and hydrates a grid |
| Styling hooks | `kdl-` classes, CSS custom properties | same | `styles.spec.ts` | `styling` |
| Grid lines | `showGridLines` | same | `GridLayout.gridlines.spec.ts`, `ssr.spec.ts`, `styles.spec.ts`, e2e `gridlines.spec.ts` | `grid-lines` |
| Bounded drag | `isBounded` | same, grid and item | `grid-interaction.spec.ts`, `GridItem.bounded.spec.ts`, e2e `parity-props.spec.ts` | `bounded-drag` |
| Close button | `showCloseButton`, remove event | same, `onRemoveItem` on the item | `GridItem.close.spec.ts`, e2e `parity-props.spec.ts` | `close-button` |
| Height modes | `heightMode` | same | `GridLayout.heightMode.spec.ts` | `height-modes` |
| Auto-scroll | `autoScroll` | same, grid and item | `GridItem.autoscroll-aspect.spec.ts` | `auto-scroll` |
| Aspect ratio | `preserveAspectRatio` | same, grid and item | `grid-interaction.spec.ts`, `GridItem.autoscroll-aspect.spec.ts`, e2e `parity-props.spec.ts` | `size-constraints-aspect-ratio` |
| Horizontal shift, restore on drag | `horizontalShift`, `restoreOnDrag` | same | `grid-layout-state.move-options.spec.ts`, `GridLayout.parity-props.spec.ts` | `horizontal-shift`, `compaction` |
| Scaled parents | `transformScale` | same | `GridLayout.parity-props.spec.ts` | `grid-dimensions` |
| Scroll and focus | `scrollToItem`, `focusItem` | same | `GridLayout.parity-props.spec.ts`, e2e `parity-props.spec.ts` | `scroll-to-item-focus-item` |
| Core behaviour | `moveElement` and the compactors of core | same results for move and resize | `grid-layout-state.core-parity.spec.ts` | `compaction` |
| Features together | every advanced feature off by default | same; switched on together they do not interfere | `GridLayout.combined.spec.ts` | `multi-select` |
| Public surface | package exports | `EXPECTED_NAMED_EXPORTS` | `exports.spec.ts`, `check:package-install` | none: not a feature |
| Accessibility | n/a | axe in every fixture state | e2e `a11y.spec.ts` | `aria-labels` |

## Documented deviations

| Vue | Svelte | Why |
| --- | --- | --- |
| Emitted events | Callback props with the same payloads as positional arguments | Svelte 5 has no component events; `GRID_LAYOUT_CALLBACK_EVENTS` and `GRID_ITEM_CALLBACK_EVENTS` tie each callback to its core event |
| Event bus | none | Callbacks and the grid context cover it |
| Slots | Snippets | Svelte 5 |
| Composables take refs | Helpers take a `{ get, set }` accessor | Works with `$state` in a component, a store or a plain object |
| `compactNow()` returns nothing | Returns the new layout | Harmless addition |
| No undo shortcut | Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z, Ctrl+Y with `enableUndoRedo` | Keyboard users need a way to undo a keyboard move |
| Outside drop adds the item | Callback only, the consumer adds the item | Same as Vue; the payload must carry an `i` |
| Cross-grid drag and outside drop are pointer drag and drop, with no keyboard equivalent | Same, no keyboard equivalent | Decided: the same as Vue (the arrow keys move an item inside its own grid) |
| Events for drag start, blocked move, layout ready and columns changed | No callbacks | Not wired yet; the examples use the callbacks that exist |

A row that is not covered by a test, or a deviation missing from this table, is a defect in the matrix and should be fixed with it.

## Quality gates

Every command runs from the repo root and is run by the maintainer; none of them is part of CI.

| Suite | Command |
| --- | --- |
| Unit and component coverage (thresholds 90, as in the other packages) | `pnpm --filter keystone-dashboard-layout-svelte test:coverage` |
| End-to-end (chromium, firefox, webkit; 4 workers) | `pnpm --filter keystone-dashboard-layout-svelte test:e2e` |
| Visual regression, compare | `pnpm --filter keystone-dashboard-layout-svelte test:e2e:visual` |
| Visual regression, update baselines | `pnpm --filter keystone-dashboard-layout-svelte test:e2e:visual:update` |
| Mutation (100% gate, 4 runners) | `pnpm --filter keystone-dashboard-layout-svelte test:mutation` |
| Examples app end-to-end (chromium, firefox; 4 workers) | `pnpm --dir svelte-examples-app test:e2e` |
| Examples app builds with the packed packages and every example runs | `pnpm --dir svelte-examples-app check:tarball` |

The visual suite is opt-in through `RUN_VISUAL_REGRESSION=1`, which the two visual scripts set; the plain e2e run skips it. Baselines
live in `e2e/visual.spec.ts-snapshots` and are named per browser and platform (`-win32`), so they are compared and updated on the
platform they were made on.
