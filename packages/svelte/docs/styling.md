# Styling the Svelte package

Import the stylesheet once, next to the components:

```ts
import 'keystone-dashboard-layout-svelte/style.css';
```

The stylesheet is plain global CSS under the `kdl-` prefix (the same class names as the React package). It has no scoped, hashed
class names, so an ordinary selector overrides any rule.

## Custom properties

`GridLayout` sets these on its root from its props; they can also be set from your own CSS.

| Property | Set from | Default | Used for |
| --- | --- | --- | --- |
| `--kdl-transition-duration` | `transitionDurationMs` | `200ms` | How long an item takes to move or resize into its new place. |
| `--kdl-transition-timing` | `transitionTimingFunction` | `ease` | The easing of that transition. |
| `--kdl-grid-line-column-size` | `showGridLines` | `1px` | The distance between vertical grid lines: one column plus one horizontal margin. Set only while `showGridLines` is on. |
| `--kdl-grid-line-row-size` | `showGridLines` | `1px` | The distance between horizontal grid lines: `rowHeight` plus one vertical margin. Set only while `showGridLines` is on. |
| `--kdl-resize-handle-color` | `resizeHandleColor` (on each item) | `rgb(94 94 94 / 45%)` | The colour of the visible resize handles shown with `showResizeHandles`. |

## State hooks

| Selector | Meaning |
| --- | --- |
| `.kdl-grid-layout[data-kdl-settling]` | The grid has not been measured yet; item transitions are off so the first paint does not animate. |
| `.kdl-grid-layout--active-drag` | An item is being dragged or resized. |
| `.kdl-grid-layout--maximized` | An item is maximized. |
| `.kdl-grid-layout--grid-lines` | `showGridLines` is on; the lines are the root's `::before`, drawn behind the items. |
| `.kdl-grid-item--rtl` | The item is mirrored: it is anchored to the right edge and its controls sit in the left corner. |
| `.kdl-grid-item:focus-visible` | The keyboard focus outline (2px solid). |

Right-to-left rendering is switched on with `isMirrored`; no extra stylesheet is needed.
