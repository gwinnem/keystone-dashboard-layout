import type { Component } from 'svelte';
import AriaLabels from './examples/AriaLabels.svelte';
import BasicDragResize from './examples/BasicDragResize.svelte';
import Compaction from './examples/Compaction.svelte';
import CrossGrid from './examples/CrossGrid.svelte';
import GridLines from './examples/GridLines.svelte';
import GuidesSnapping from './examples/GuidesSnapping.svelte';
import HandleAndClose from './examples/HandleAndClose.svelte';
import Maximize from './examples/Maximize.svelte';
import MirroredRtl from './examples/MirroredRtl.svelte';
import MultiSelect from './examples/MultiSelect.svelte';
import OutsideDrop from './examples/OutsideDrop.svelte';
import Responsive from './examples/Responsive.svelte';
import SaveLoad from './examples/SaveLoad.svelte';
import Styling from './examples/Styling.svelte';
import SvgExport from './examples/SvgExport.svelte';
import UndoRedo from './examples/UndoRedo.svelte';

/** One example of the app: its route, its title and its component. */
export interface IExample {
  slug: string;
  title: string;
  component: Component;
}

/** Every example, in the order of the navigation. The slugs are what the documentation pages link to. */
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
];
