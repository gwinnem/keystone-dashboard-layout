import type { TLayout } from 'keystone-dashboard-layout-core';
import type { IGridLayoutProps } from './grid-layout-props.interface';
declare const GridLayout: import("svelte").Component<IGridLayoutProps, {
    compactNow: () => TLayout;
    rearrange: () => TLayout;
    duplicateItem: (id: string | number) => string | number | null;
}, "layout" | "layouts">;
type GridLayout = ReturnType<typeof GridLayout>;
export default GridLayout;
