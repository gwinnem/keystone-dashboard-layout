import type { TLayout } from 'keystone-dashboard-layout-core';
/**
 * The methods a bound `GridLayout` instance exposes (`bind:this`). The names match the methods the Vue package exposes on its
 * component instance; the Vue methods that belong to later stories (selection, undo, alignment and so on) are listed as planned
 * in `docs/prop-parity.md`.
 *
 * Every method does nothing before the component is mounted and after it is destroyed.
 */
export interface IGridLayoutApi {
    /**
     * Compacts the layout now, even when `compactType` is `none`, updates the bound `layout`, calls `onLayoutUpdated` and returns
     * the new layout. Before mount and after destroy it changes nothing and returns the current layout.
     */
    compactNow(): TLayout;
    /** Alias for {@link IGridLayoutApi.compactNow}. */
    rearrange(): TLayout;
    /**
     * Adds a copy of an item directly below it (`<id>-copy`, `<id>-copy-2`, ...), compacts, updates the bound `layout`, calls
     * `onLayoutUpdated` and returns the id of the copy. Returns `null`, and changes nothing, for an unknown id, before mount and
     * after destroy.
     */
    duplicateItem(id: string | number): string | number | null;
}
