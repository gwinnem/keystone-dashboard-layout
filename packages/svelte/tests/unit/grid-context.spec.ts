/**
 * Unit tests for the grid context a GridLayout provides to its items.
 */
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/svelte';
import type { IGridContext } from '../../src/index';
import ContextProbe from '../fixtures/ContextProbe.svelte';
import TestGrid from '../fixtures/TestGrid.svelte';

describe('useGridContext', () => {
  it('throws a clear error outside a GridLayout', () => {
    expect(() => render(ContextProbe, { props: { probe: () => {} } })).toThrow('GridItem must be rendered inside a GridLayout.');
  });

  it('hands every descendant the same context object', () => {
    const seen: IGridContext[] = [];
    render(TestGrid, { props: { layout: [], probe: (context: IGridContext) => seen.push(context) } });
    expect(seen).toHaveLength(1);
    expect(typeof seen[0].moveItem).toBe('function');
    expect(typeof seen[0].resizeItem).toBe('function');
    expect(typeof seen[0].registerItem).toBe('function');
  });

  it('gives two grids on one page separate contexts', () => {
    const seen: IGridContext[] = [];
    render(TestGrid, { props: { layout: [], probe: (context: IGridContext) => seen.push(context) } });
    render(TestGrid, { props: { layout: [], probe: (context: IGridContext) => seen.push(context) } });
    expect(seen[0]).not.toBe(seen[1]);
  });
});
