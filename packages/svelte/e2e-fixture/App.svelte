<script lang="ts">
  /**
   * The e2e fixture: one grid on a fixed-width stage, configured through the query string.
   *   ?scenario=empty   an empty layout
   *   ?transforms=0     position with top/left instead of transforms
   *   ?mirrored=1       mirror the grid right-to-left
   *   ?compact=none     turn automatic compaction off (the tidy-up button still compacts)
   *   ?responsive=1     turn responsive layouts on; breakpoint changes are logged as `breakpoint <name>`
   *   ?collision=swap   swap colliding items instead of pushing them
   *   ?multi=1          multi-select on; selection changes are logged as `selected <ids>`
   *   ?undo=1           undo and redo on
   *   ?guides=1         alignment and spacing guides on
   *   ?maximize=1       the maximize button on every item; changes are logged as `maximized <id>`
   *   ?cross=1          a second grid above (so the first grid growing never moves it), and drag across grids on in both; accepted and rejected drops are logged
   *   ?noexternal=1     with `cross`, the second grid refuses items from the first
   *   ?outside=1        outside drop on, with a draggable source; drops are logged as `dropped <id> <x> <y>`
   *   ?static=1        item `c` is static
   *   ?gridlines=1      grid lines drawn behind the items
   *   ?persist=1        save, load, clear and preset buttons backed by localStorage; results are logged
   *   ?bounded=1        `isBounded` on the grid: a dragged item stays inside the container
   *   ?close=1          `showCloseButton` on the grid; a press is logged as `removed <id>` and the item stays
   *   ?aspect=1         `preserveAspectRatio` on the grid: a resize keeps the width to height ratio
   *   ?scenario=stack   two items in one column, `a` above `b`, for the drag-and-restore checks
   *   ?height=fit       `heightMode` of the grid: `auto`, `fixed`, `scroll` or `fit`
   *   ?shift=1          `horizontalShift` on the grid: a move that crosses an item pushes it sideways
   *   ?restore=1        `restoreOnDrag` on the grid: compaction does not lift items above where they stood when the drag began
   *   ?scale=0.5        the stage is drawn at that scale with CSS, and the grid is given the same `transformScale`
   * Buttons drive the imperative methods: `tidy` calls `compactNow()`, `duplicate` calls `duplicateItem('a')`, `undo`, `redo`,
   * `align` (left edges of the selection), `distribute` (horizontal spacing of the selection), `maximize-a`, `scroll-a` and
   * `focus-a` (`scrollToItem('a')` and `focusItem('a')`, logged as `scrolled a` and `focused a` once they settle) and
   * `focus-missing` (`focusItem('missing')`, logged as `focused missing`).
   */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { ECompactType } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout, useLayoutPresets, useLayoutStorage } from '../src/index';
  import Probe from './Probe.svelte';
  import '../styles/index.scss';
  import './style.css';

  const params = new URLSearchParams(window.location.search);

  const scenario = params.get('scenario');
  let layout: TLayout = $state(
    scenario === 'empty'
      ? []
      : scenario === 'stack'
        ? [
            { i: 'a', x: 0, y: 0, w: 4, h: 2 },
            { i: 'b', x: 0, y: 2, w: 4, h: 2 },
          ]
        : [
            { i: 'a', x: 0, y: 0, w: 4, h: 2 },
            { i: 'b', x: 4, y: 0, w: 4, h: 2 },
            { i: 'c', x: 0, y: 5, w: 12, h: 1, isStatic: params.get('static') === '1' },
          ],
  );
  /** The requested `heightMode`; anything but the four modes leaves it unset. */
  const requestedHeight = params.get('height');
  const heightMode = requestedHeight === 'auto' || requestedHeight === 'fixed' || requestedHeight === 'scroll' || requestedHeight === 'fit' ? requestedHeight : null;
  let layout2: TLayout = $state([{ i: 'o1', x: 0, y: 0, w: 4, h: 2 }]);
  let log: string[] = $state([]);
  let grid = $state.raw<ReturnType<typeof GridLayout>>();
  const cross = params.get('cross') === '1';
  /** The scale the stage is drawn at; anything that is not a positive number leaves it at 1. */
  const requestedScale = Number(params.get('scale') ?? '1');
  const scale = requestedScale > 0 && Number.isFinite(requestedScale) ? requestedScale : 1;

  const record = (entry: string): void => {
    log.push(entry);
  };

  const accessor = {
    get: (): TLayout => layout,
    set: (next: TLayout): void => {
      layout = next;
    },
  };
  const storage = useLayoutStorage('kdl-e2e-layout', accessor, { autoLoad: false });
  const presets = useLayoutPresets('kdl-e2e-presets', accessor);
  const persist = params.get('persist') === '1';
  let exported = $state('');
</script>

<main class="fixture-main">
  <button type="button" data-testid="tidy" onclick={() => grid?.compactNow()}>Tidy up</button>
  <button type="button" data-testid="duplicate" onclick={() => record(`duplicated ${grid?.duplicateItem('a')}`)}>Duplicate a</button>
  <button type="button" data-testid="undo" onclick={() => record(`undo ${grid?.undo()}`)}>Undo</button>
  <button type="button" data-testid="redo" onclick={() => record(`redo ${grid?.redo()}`)}>Redo</button>
  <button type="button" data-testid="align" onclick={() => record(`align ${grid?.alignSelected('left')}`)}>Align left</button>
  <button type="button" data-testid="distribute" onclick={() => record(`distribute ${grid?.distributeSelected('horizontal')}`)}>Distribute</button>
  <button type="button" data-testid="maximize-a" onclick={() => grid?.toggleMaximize('a')}>Maximize a</button>
  <button type="button" data-testid="scroll-a" onclick={async () => { await grid?.scrollToItem('a'); record('scrolled a'); }}>Scroll to a</button>
  <button type="button" data-testid="focus-a" onclick={async () => { await grid?.focusItem('a'); record('focused a'); }}>Focus a</button>
  <button type="button" data-testid="focus-missing" onclick={async () => { await grid?.focusItem('missing'); record('focused missing'); }}>Focus missing</button>
  <button type="button" data-testid="export" onclick={() => (exported = grid?.exportLayoutAsSvg() ?? '')}>Export SVG</button>
  {#if persist}
    <button type="button" data-testid="save" onclick={() => record(`save ${storage.save()}`)}>Save</button>
    <button type="button" data-testid="load" onclick={() => record(`load ${storage.load()}`)}>Load</button>
    <button type="button" data-testid="clear" onclick={() => record(`clear ${storage.clear()} has ${storage.hasSaved()}`)}>Clear</button>
    <button type="button" data-testid="preset-save" onclick={() => record(`preset-save ${presets.savePreset('one')}`)}>Save preset</button>
    <button type="button" data-testid="preset-load" onclick={() => record(`preset-load ${presets.loadPreset('one')} ${presets.listPresets().join(',')}`)}>Load preset</button>
    <button type="button" data-testid="preset-missing" onclick={() => record(`preset-missing ${presets.loadPreset('nope')}`)}>Load missing preset</button>
  {/if}
  <pre data-testid="export-output">{exported}</pre>
  {#if params.get('outside') === '1'}
    <div
      class="fixture-outside-source"
      data-testid="outside-source"
      role="button"
      tabindex="0"
      draggable="true"
      ondragstart={(event) => event.dataTransfer?.setData('text/plain', JSON.stringify({ i: 'dropped' }))}
    >Drag me in</div>
  {/if}
  {#if cross}
    <div class="fixture-stage" data-testid="stage2">
      <GridLayout
        bind:layout={layout2}
        layoutId="other"
        allowCrossGridDrag
        disableExternalDrop={params.get('noexternal') === '1'}
        onCrossGridItemDropped={(drop) => record(`other received ${drop.item.i}`)}
        onCrossGridDropRejected={(drop) => record(`other rejected ${drop.itemId}`)}
      >
        {#each layout2 as entry (entry.i)}
          <GridItem i={entry.i}>
            {#snippet children(l)}
              <div class="fixture-item-content" data-testid={`content-${l.i}`}>{l.i}</div>
            {/snippet}
          </GridItem>
        {/each}
      </GridLayout>
    </div>
  {/if}
  <div class="fixture-stage" data-testid="stage" style={scale === 1 ? undefined : `transform: scale(${scale}); transform-origin: top left;`}>
    <GridLayout
      bind:this={grid}
      bind:layout
      transformScale={scale}
      {heightMode}
      horizontalShift={params.get('shift') === '1'}
      restoreOnDrag={params.get('restore') === '1'}
      compactType={params.get('compact') === 'none' ? ECompactType.NONE : ECompactType.VERTICAL}
      useCssTransforms={params.get('transforms') !== '0'}
      isMirrored={params.get('mirrored') === '1'}
      showGridLines={params.get('gridlines') === '1'}
      responsive={params.get('responsive') === '1'}
      collisionMode={params.get('collision') === 'swap' ? 'swap' : 'push'}
      multiSelect={params.get('multi') === '1'}
      enableUndoRedo={params.get('undo') === '1'}
      showAlignmentGuides={params.get('guides') === '1'}
      showSpacingGuides={params.get('guides') === '1'}
      showMaximizeButton={params.get('maximize') === '1'}
      isBounded={params.get('bounded') === '1'}
      showCloseButton={params.get('close') === '1'}
      preserveAspectRatio={params.get('aspect') === '1'}
      allowCrossGridDrag={cross}
      layoutId="main"
      allowOutsideDrop={params.get('outside') === '1'}
      onItemDroppedFromOutside={(dropped) => record(`dropped ${dropped.i} ${dropped.x} ${dropped.y}`)}
      onSelectionChanged={(ids) => record(`selected ${ids.join(',')}`)}
      onMaximizedItemUpdate={(id) => record(`maximized ${id}`)}
      onCrossGridItemDropped={(drop) => record(`main received ${drop.item.i}`)}
      onCrossGridDropRejected={(drop) => record(`main rejected ${drop.itemId}`)}
      onBreakpointChanged={(name) => record(`breakpoint ${name}`)}
      onLayoutUpdated={() => record('updated')}
      onItemMove={(i, x, y) => record(`move ${i} ${x} ${y}`)}
      onItemMoved={(i, x, y) => record(`moved ${i} ${x} ${y}`)}
      onItemResize={(i, h, w) => record(`resize ${i} ${h} ${w}`)}
      onItemResized={(i, h, w) => record(`resized ${i} ${h} ${w}`)}
    >
      <Probe />
      {#each layout as entry (entry.i)}
        <GridItem i={entry.i} onRemoveItem={(id) => record(`removed ${id}`)}>
          {#snippet children(l)}
            <div class="fixture-item-content" data-testid={`content-${l.i}`}>{l.i}</div>
          {/snippet}
        </GridItem>
      {/each}
    </GridLayout>
  </div>
  <ul class="fixture-log" data-testid="log">
    {#each log as entry, index (index)}
      <li>{entry}</li>
    {/each}
  </ul>
</main>
