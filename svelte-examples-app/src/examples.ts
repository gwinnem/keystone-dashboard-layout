import type { Component } from 'svelte';
import AddRemoveItems from './examples/AddRemoveItems.svelte';
import AriaLabels from './examples/AriaLabels.svelte';
import AsyncPersistence from './examples/AsyncPersistence.svelte';
import AutoScroll from './examples/AutoScroll.svelte';
import AutoSizeGrid from './examples/AutoSizeGrid.svelte';
import BasicDragResize from './examples/BasicDragResize.svelte';
import BlockedMoveFeedback from './examples/BlockedMoveFeedback.svelte';
import BorderRadius from './examples/BorderRadius.svelte';
import BoundedDrag from './examples/BoundedDrag.svelte';
import CloseButton from './examples/CloseButton.svelte';
import CompactNowDuplicate from './examples/CompactNowDuplicate.svelte';
import Compaction from './examples/Compaction.svelte';
import CrossGrid from './examples/CrossGrid.svelte';
import CrossGridDropRestrictions from './examples/CrossGridDropRestrictions.svelte';
import CustomDragPlaceholder from './examples/CustomDragPlaceholder.svelte';
import CustomHeaderSlot from './examples/CustomHeaderSlot.svelte';
import DragActivationDistance from './examples/DragActivationDistance.svelte';
import DragAllowIgnoreElements from './examples/DragAllowIgnoreElements.svelte';
import EditModeToggle from './examples/EditModeToggle.svelte';
import Events from './examples/Events.svelte';
import GridDimensions from './examples/GridDimensions.svelte';
import GridLines from './examples/GridLines.svelte';
import GuidesSnapping from './examples/GuidesSnapping.svelte';
import HandleAndClose from './examples/HandleAndClose.svelte';
import HeightModes from './examples/HeightModes.svelte';
import HorizontalShift from './examples/HorizontalShift.svelte';
import LayoutBoundsRendering from './examples/LayoutBoundsRendering.svelte';
import LayoutLifecycleEvents from './examples/LayoutLifecycleEvents.svelte';
import Maximize from './examples/Maximize.svelte';
import MirroredRtl from './examples/MirroredRtl.svelte';
import MultiSelect from './examples/MultiSelect.svelte';
import MultipleGrids from './examples/MultipleGrids.svelte';
import NamedPresets from './examples/NamedPresets.svelte';
import OutsideDrop from './examples/OutsideDrop.svelte';
import OutsideDropAcceptPayload from './examples/OutsideDropAcceptPayload.svelte';
import OutsideDropMultipleGrids from './examples/OutsideDropMultipleGrids.svelte';
import PerItemAutoHeight from './examples/PerItemAutoHeight.svelte';
import PerItemZIndex from './examples/PerItemZIndex.svelte';
import PluggableCompaction from './examples/PluggableCompaction.svelte';
import PluggablePositioning from './examples/PluggablePositioning.svelte';
import PreventCollision from './examples/PreventCollision.svelte';
import ResizeDirectionToggles from './examples/ResizeDirectionToggles.svelte';
import ResizeHintAppearance from './examples/ResizeHintAppearance.svelte';
import Responsive from './examples/Responsive.svelte';
import ResponsivePredefinedLayouts from './examples/ResponsivePredefinedLayouts.svelte';
import RestrictResizeHandles from './examples/RestrictResizeHandles.svelte';
import SaveLoad from './examples/SaveLoad.svelte';
import ScrollToItemFocusItem from './examples/ScrollToItemFocusItem.svelte';
import SizeConstraintsAspectRatio from './examples/SizeConstraintsAspectRatio.svelte';
import SnapToGrid from './examples/SnapToGrid.svelte';
import SpacingIndicators from './examples/SpacingIndicators.svelte';
import StaticItems from './examples/StaticItems.svelte';
import Styling from './examples/Styling.svelte';
import SvgExport from './examples/SvgExport.svelte';
import SwapOnDrag from './examples/SwapOnDrag.svelte';
import SwitchingLayoutsRemount from './examples/SwitchingLayoutsRemount.svelte';
import TransitionDurationEasing from './examples/TransitionDurationEasing.svelte';
import UndoRedo from './examples/UndoRedo.svelte';

/** One example of the app: its route, its title and its component. */
export interface IExample {
  slug: string;
  title: string;
  component: Component;
}

/**
 * Every example, in the order of the navigation. The slugs are what the documentation pages link to. The slugs that also exist in the
 * Vue examples have the same name there, except for seven that stand in for Vue examples under a shorter name: `multi-select`
 * (multi-select-group-move-resize and align-distribute-selected), `guides-snapping` (alignment-guides), `save-load`
 * (save-load-layout), `cross-grid` (cross-grid-drag-drop), `outside-drop` (outside-drag-drop), `handle-and-close`
 * (custom-drag-handle-close-button) and `responsive` (responsive-breakpoints). `compaction` has no Vue counterpart of that name; it
 * is the overview of compaction and collisions, and the Vue examples on those topics have their own slugs. `styling` has no Vue
 * example page either.
 */
export const examples: IExample[] = [
  { slug: 'basic-drag-resize', title: 'Basic drag and resize', component: BasicDragResize },
  { slug: 'compaction', title: 'Compaction and collisions', component: Compaction },
  { slug: 'multi-select', title: 'Multi-select, align and distribute', component: MultiSelect },
  { slug: 'guides-snapping', title: 'Guides and snapping', component: GuidesSnapping },
  { slug: 'grid-lines', title: 'Grid lines', component: GridLines },
  { slug: 'undo-redo', title: 'Undo and redo', component: UndoRedo },
  { slug: 'save-load', title: 'Save, load and presets', component: SaveLoad },
  { slug: 'cross-grid', title: 'Drag between grids', component: CrossGrid },
  { slug: 'outside-drop', title: 'Drop from outside', component: OutsideDrop },
  { slug: 'maximize', title: 'Maximize and restore', component: Maximize },
  { slug: 'mirrored-rtl', title: 'Mirrored (right to left)', component: MirroredRtl },
  { slug: 'handle-and-close', title: 'Drag handle and close button', component: HandleAndClose },
  { slug: 'aria-labels', title: 'Localised ARIA labels', component: AriaLabels },
  { slug: 'responsive', title: 'Responsive breakpoints', component: Responsive },
  { slug: 'styling', title: 'Styling', component: Styling },
  { slug: 'svg-export', title: 'Export as SVG', component: SvgExport },
  { slug: 'add-remove-items', title: 'Add and remove items', component: AddRemoveItems },
  { slug: 'async-persistence', title: 'Asynchronous persistence', component: AsyncPersistence },
  { slug: 'auto-scroll', title: 'Auto-scroll while dragging', component: AutoScroll },
  { slug: 'auto-size-grid', title: 'Auto-size the grid', component: AutoSizeGrid },
  { slug: 'blocked-move-feedback', title: 'Blocked move feedback', component: BlockedMoveFeedback },
  { slug: 'border-radius', title: 'Border radius', component: BorderRadius },
  { slug: 'bounded-drag', title: 'Bounded drag', component: BoundedDrag },
  { slug: 'close-button', title: 'Close button', component: CloseButton },
  { slug: 'compact-now-rearrange-duplicate-item', title: 'Compact now, rearrange and duplicate', component: CompactNowDuplicate },
  { slug: 'cross-grid-drop-restrictions', title: 'Cross-grid drop restrictions', component: CrossGridDropRestrictions },
  { slug: 'custom-drag-placeholder', title: 'Custom drag placeholder', component: CustomDragPlaceholder },
  { slug: 'custom-header-slot', title: 'Custom header', component: CustomHeaderSlot },
  { slug: 'drag-activation-distance', title: 'Drag activation distance', component: DragActivationDistance },
  { slug: 'drag-allow-ignore-elements', title: 'Drag allow and ignore elements', component: DragAllowIgnoreElements },
  { slug: 'edit-mode-toggle', title: 'Edit mode toggle', component: EditModeToggle },
  { slug: 'events', title: 'Events', component: Events },
  { slug: 'grid-dimensions', title: 'Grid dimensions', component: GridDimensions },
  { slug: 'height-modes', title: 'Height modes', component: HeightModes },
  { slug: 'horizontal-shift', title: 'Horizontal shift', component: HorizontalShift },
  { slug: 'layout-bounds-rendering-options', title: 'Layout bounds and rendering options', component: LayoutBoundsRendering },
  { slug: 'layout-lifecycle-events', title: 'Layout lifecycle events', component: LayoutLifecycleEvents },
  { slug: 'multiple-grids', title: 'Multiple grids', component: MultipleGrids },
  { slug: 'named-presets', title: 'Named presets', component: NamedPresets },
  { slug: 'outside-drag-drop-multiple-grids', title: 'Drop from outside onto several grids', component: OutsideDropMultipleGrids },
  { slug: 'outside-drop-accept-payload', title: 'Accept an outside drop', component: OutsideDropAcceptPayload },
  { slug: 'per-item-auto-height', title: 'Per-item auto height', component: PerItemAutoHeight },
  { slug: 'per-item-z-index', title: 'Per-item z-index', component: PerItemZIndex },
  { slug: 'pluggable-compaction', title: 'Pluggable compaction', component: PluggableCompaction },
  { slug: 'pluggable-positioning', title: 'Pluggable positioning', component: PluggablePositioning },
  { slug: 'prevent-collision', title: 'Prevent collision', component: PreventCollision },
  { slug: 'resize-direction-toggles', title: 'Resize direction toggles', component: ResizeDirectionToggles },
  { slug: 'resize-hint-appearance', title: 'Resize hint appearance', component: ResizeHintAppearance },
  { slug: 'responsive-predefined-layouts', title: 'Responsive predefined layouts', component: ResponsivePredefinedLayouts },
  { slug: 'restrict-resize-handles', title: 'Restrict resize handles', component: RestrictResizeHandles },
  { slug: 'scroll-to-item-focus-item', title: 'scrollToItem and focusItem', component: ScrollToItemFocusItem },
  { slug: 'size-constraints-aspect-ratio', title: 'Size constraints and aspect ratio', component: SizeConstraintsAspectRatio },
  { slug: 'snap-to-grid', title: 'Snap to other items', component: SnapToGrid },
  { slug: 'spacing-indicators', title: 'Spacing indicators', component: SpacingIndicators },
  { slug: 'static-items', title: 'Static items', component: StaticItems },
  { slug: 'swap-on-drag', title: 'Swap on drag', component: SwapOnDrag },
  { slug: 'switching-layouts-remount', title: 'Switching layouts and remounting', component: SwitchingLayoutsRemount },
  { slug: 'transition-duration-easing', title: 'Transition duration and easing', component: TransitionDurationEasing },
];
