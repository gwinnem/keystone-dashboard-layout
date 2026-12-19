/**
 * `keystone-dashboard-layout-core` — the public entry point.
 *
 * The framework-agnostic grid-layout engine behind the Vue, React and Angular packages in this monorepo (and the one a
 * further framework package builds on). Almost everything here takes plain data in and returns plain data out, with no
 * framework dependency and no live DOM, so it is also usable on its own: validating a layout server-side, computing
 * collisions or compaction for a batch job, or building a different UI layer on the same algorithms.
 *
 * Two kinds of export need a browser, and are documented as such where they are exported:
 *
 * - `createNativeDraggable`/`createNativeResizable`/`createNativeAutoScroll` (from `native-interaction.ts`) are built on the
 *   plain Pointer Events API and need a real DOM to do anything at all. They live here rather than in each framework package
 *   because they contain no framework-specific code, so every wrapper shares one implementation.
 * - `addWindowEventListener`/`removeWindowEventListener` (from `DOM.ts`) guard against a missing `window`, so they are safe to
 *   import during server-side rendering.
 *
 * One thing is deliberately NOT exported from this barrel: the cross-grid registry (`registerCrossGridZone`,
 * `findCrossGridZoneAt`). It is a runtime coordination singleton tied to a component's mount/unmount, not a pure
 * calculation, and it is published as its own subpath instead (`keystone-dashboard-layout-core/gridlayout/helpers/cross-grid-registry`)
 * so every package shares one instance of it. Its payload types (`ICrossGridZone` and friends) are exported from here.
 *
 * The event-name enums (`EGridItemEvent`, `EGridLayoutEvent`) keep the string values the Vue package emits (for example
 * `update:layout`, Vue's `v-model` convention). A wrapper that reports changes through callback props rather than emitted
 * events does not need them, but they are part of the public surface because the Vue package re-exports them.
 */

// Layout data shapes.
export type {
  ILayoutItem,
  ILayoutItemRequired,
  TLayout,
  TLayoutItem,
  TResponsiveLayout,
  TBreakpoint,
  TBreakpoints,
} from './layout-definition';
export type { IBreakpoints, IColumns } from './breakpoints.interfaces';

// Collision detection.
export { collides, getAllCollisions, getFirstCollision } from '@/core/gridlayout/helpers/collision-helper';
export { findFirstFitSlot } from '@/core/gridlayout/helpers/bin-pack-helper';

// Movement — resolving a target position/size against collisions and grid bounds.
export { moveToCorrectPlace, moveElement, moveElementAwayFromCollision } from '@/core/gridlayout/helpers/move-helper';

// Swap-on-drag collision mode — the `collisionMode: 'swap'` drag step.
export type { TCollisionMode, ISwapDragState } from '@/core/gridlayout/helpers/swap-helper';
export { createSwapDragState, swapElement } from '@/core/gridlayout/helpers/swap-helper';

// Maximize/restore — which id a grid may maximize, and the pixel rectangle that item fills. The grid keeps the id as its own
// state and never touches `layout`.
export type { IMaximizedPositionInput } from '@/core/gridlayout/helpers/maximize-helper';
export type { IMaximizedState } from '@/core/gridlayout/interfaces/layout-data.interface';
export { calcMaximizedPosition, resolveMaximizedItem } from '@/core/gridlayout/helpers/maximize-helper';

// Compaction, cloning, and pixel-position style generation.
export {
  cloneLayoutItem,
  cloneLayout,
  compactItem,
  compactLayout,
  compactItemHorizontal,
  compactLayoutHorizontal,
  compactLayoutOverlapVertical,
  compactLayoutOverlapHorizontal,
  getLayoutItem,
  setTransform,
  setTransformRtl,
  setTopLeft,
  setTopRight,
} from '@/core/helpers/utils';
export { getBottomYCoordinate } from '@/core/gridlayout/helpers/grid-layout-helper';

// Pluggable compaction — the interface a grid's own `compactor` prop takes, the five built-in strategies its default falls
// back to (one per `ECompactType` value), and a `getCompactor()` factory to look one up by that enum.
export type { ICompactor, ICompactorContext } from '@/core/gridlayout/helpers/compactor';
export {
  verticalCompactor,
  verticalFastCompactor,
  horizontalCompactor,
  noCompactor,
  verticalOverlapCompactor,
  horizontalOverlapCompactor,
  getCompactor,
} from '@/core/gridlayout/helpers/compactor';
export { compactLayoutFast } from '@/core/gridlayout/helpers/fast-compact-helper';
export { ECompactType } from '@/core/gridlayout/enums/ECompactType';

// Pluggable CSS positioning — the interface a grid's own `positionStrategy` prop takes, the two built-in strategies behind
// `useCssTransforms`, and a lookup by that flag.
export type { IPositionStrategy, IPositionStyleInput } from '@/core/gridlayout/helpers/position-strategy';
export { transformStrategy, topLeftStrategy, getPositionStrategy } from '@/core/gridlayout/helpers/position-strategy';

// Grid-unit <-> pixel math.
export { calcXY } from '@/core/helpers/calculate-utils';
export { clamp, calcGridItemWH, calcColWidth } from '@/core/griditem/helpers/grid-item-calculate-helper';

// Raw pointer-event -> grid-unit conversion helpers behind the drag/resize hooks of every framework package — plain DOM event
// reads and arithmetic, so shared here rather than duplicated.
export { offsetXYFromParentOf, createCoreData } from '@/core/helpers/draggable-utils';
export type { IDraggableCoreData } from '@/core/helpers/draggable-utils';
export type { IPoint } from '@/core/helpers/point.interface';

// The 8 resize-handle identifiers (`resizeHandles`), the `dragActivationDistance` value shape, and the native pointer-driven
// drag/resize/auto-scroll engine itself. These three factory functions need a live DOM (`addEventListener`, `PointerEvent`,
// `requestAnimationFrame`) to do anything at all, unlike most of what is exported here.
export type { TDragActivationDistance, TResizeHandle } from '@/core/helpers/native-interaction';
export { RESIZE_EDGE_MAP } from '@/core/helpers/native-interaction';
export type {
  INativeAutoScroll,
  INativeDragEvent,
  INativeDraggableOptions,
  INativeResizeEvent,
  INativeResizableOptions,
} from '@/core/helpers/native-interaction';
export {
  createNativeAutoScroll,
  createNativeDraggable,
  createNativeResizable,
} from '@/core/helpers/native-interaction';

// Ordering, static/non-static partitioning, and bounds correction.
export { sortLayoutItemsByRowCol, sortLayoutItemsByColRow } from '@/core/gridlayout/helpers/sort-helper';
export { getAllStaticGridItems, getAllNonStaticGridItems } from '@/core/common/helpers/grid-item-type-helpers';
export { correctBounds } from '@/core/helpers/responsive-utils';

// Alignment guides / magnetic snapping / spacing indicators.
export type { IAlignmentGuide } from '@/core/gridlayout/helpers/alignment-helper';
export type { ISpacingIndicator } from '@/core/gridlayout/helpers/alignment-helper';
export { findAlignmentGuides, findSnapAdjustment, findSpacingIndicators } from '@/core/gridlayout/helpers/alignment-helper';

// multiSelect align/distribute commands — pure position-adjustment computation. A framework package wires it to its own
// state; the maths lives here once.
export type { TAlignEdge, TDistributeAxis } from '@/core/gridlayout/helpers/align-distribute-helper';
export { computeAlignAdjustments, computeDistributeAdjustments } from '@/core/gridlayout/helpers/align-distribute-helper';

// multiSelect Shift-click range selection — the same "pure function here, wiring in the framework package" split, so every
// package's click handler calls one range computation instead of keeping its own.
export { computeRangeSelection } from '@/core/gridlayout/helpers/selection-range-helper';

// Responsive breakpoints.
export { findOrGenerateResponsiveLayout } from '@/core/gridlayout/helpers/responsive-helper';
export {
  sortBreakpoints,
  getBreakpointFromWidth,
  getColsFromBreakpoint,
} from '@/core/common/helpers/breakpoints-helper';

// Serialization, SVG export, and the outside-drop payload helper.
export { serializeLayout, deserializeLayout } from '@/core/helpers/layout-storage';

// Async persistence — the `IAsyncLayoutStorage` contract, IndexedDB/HTTP/in-memory adapters, and the ordered, never-rejecting
// wrapper the framework packages' own async-storage hook/service is built on.
export type {
  IAsyncLayoutPersistence,
  IAsyncLayoutStorage,
  IHttpStorageOptions,
  IIndexedDbStorageOptions,
} from '@/core/helpers/async-layout-storage';
export {
  createAsyncLayoutPersistence,
  createHttpStorage,
  createIndexedDbStorage,
  createMemoryAsyncStorage,
} from '@/core/helpers/async-layout-storage';
export type { IExportLayoutAsSvgOptions } from '@/core/gridlayout/helpers/export-svg';
export { exportLayoutAsSvg } from '@/core/gridlayout/helpers/export-svg';
export { readOutsideDropPayload } from '@/core/gridlayout/helpers/outside-drop-payload';

// Localizable UI/ARIA strings — the close button's label, the item's aria-roledescription, and the keyboard move/resize
// instructions read via aria-describedby. `resolveAriaLabels` merges three layers (built-in English defaults <- grid-wide
// override <- per-item override); every framework package uses this one merge.
export type { IGridAriaLabels } from '@/core/common/interfaces/aria-labels.interface';
export { DEFAULT_ARIA_LABELS, resolveAriaLabels } from '@/core/common/interfaces/aria-labels.interface';

// Validators — the same ones the framework packages use internally for prop validation, reachable standalone (for example to
// validate a layout that came from an API response before handing it to a grid).
export { breakpointsValidator } from '@/core/validators/breakpoint-validator';
export { keysValidator, validateLayoutItemRequiredKeys } from '@/core/validators/keys-validator';
export { layoutValidator } from '@/core/validators/layout-validator';
export { marginValidator } from '@/core/validators/margin-validator';

// The error message `layoutValidator`'s callers throw against, so every framework package throws the identical string rather
// than hardcoding its own copy that could drift.
export { EErrorMessage } from '@/core/common/enums/ErrorMessages';

// Shared enums/types the helpers above take or return.
export { EMovingDirections } from '@/core/common/enums/EMovingDirections';
export type { TMovingDirection } from '@/core/common/types/TMovingDirections';
export type {
  ITransformStyle,
  ITopLeftStyle,
  ITopRightStyle,
} from '@/core/common/interfaces/transform-style.interfaces';
export type { ICalcXy, ICalcWh, IGridItemPosition, IGridItemWidthHeight, IInteractEdges } from '@/core/griditem/interfaces/grid-item.interfaces';

// Event names — what a grid and its items emit. Real (value) exports, so a consumer can both type a handler's parameter and
// compare against them at runtime. `EDragEvent` is the native drag lifecycle (`dragstart`/`dragmove`/`dragend`) the drag
// engine reports.
export { EGridItemEvent } from '@/core/griditem/enums/EGridItemEvents';
export { EGridLayoutEvent } from '@/core/gridlayout/enums/EGridLayoutEvents';
export { EDragEvent } from '@/core/gridlayout/enums/EDragEvent';

// The grid <-> item message bus. A minimal typed emitter plus the two event maps it is instantiated with: a framework package
// that coordinates its grid and items through messages (rather than through context and callbacks) builds on exactly these.
export type { IEventEmitter, TEventHandler, TEventType } from '@/core/helpers/event-emitter';
export { createEventEmitter } from '@/core/helpers/event-emitter';
export type { IEventsData } from '@/core/common/interfaces/event-bus.interfaces';
export type { IItemClickedData, TGridItemEventBus } from '@/core/griditem/interfaces/grid-item.interfaces';
export type { IItemOverridesData, IPlaceholder, TGridLayoutEventBus } from '@/core/gridlayout/interfaces/layout-data.interface';

// Event payload shapes — cross-grid drag/drop (`allowCrossGridDrag`) and native outside drops (`allowOutsideDrop`). The cross-grid
// *registry* itself stays on its own subpath (see the header comment); only its types are exported here.
export type {
  ICrossGridDropRejected,
  ICrossGridItemDropped,
  ICrossGridZone,
} from '@/core/gridlayout/interfaces/cross-grid.interfaces';
export type { IOutsideItemDropped } from '@/core/gridlayout/interfaces/outside-drop.interfaces';

// Window listeners that are safe during server-side rendering: with no `window`, `addWindowEventListener` calls the callback
// straight away instead of throwing, and `removeWindowEventListener` does nothing.
export { addWindowEventListener, removeWindowEventListener } from '@/core/helpers/DOM';
