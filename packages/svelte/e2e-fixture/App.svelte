<script lang="ts">
  /**
   * The e2e fixture: one grid on a fixed-width stage, configured through the query string.
   *   ?scenario=empty   an empty layout
   *   ?transforms=0     position with top/left instead of transforms
   *   ?mirrored=1       mirror the grid right-to-left
   *   ?compact=none     turn automatic compaction off (the tidy-up button still compacts)
   *   ?responsive=1     turn responsive layouts on; breakpoint changes are logged as `breakpoint <name>`
   *   ?collision=swap   swap colliding items instead of pushing them
   * Two buttons drive the imperative methods: `tidy` calls `compactNow()` and `duplicate` calls `duplicateItem('a')`.
   */
  import type { TLayout } from 'keystone-dashboard-layout-core';
  import { ECompactType } from 'keystone-dashboard-layout-core';
  import { GridItem, GridLayout } from '../src/index';
  import Probe from './Probe.svelte';
  import '../styles/index.scss';
  import './style.css';

  const params = new URLSearchParams(window.location.search);

  let layout: TLayout = $state(
    params.get('scenario') === 'empty'
      ? []
      : [
          { i: 'a', x: 0, y: 0, w: 4, h: 2 },
          { i: 'b', x: 4, y: 0, w: 4, h: 2 },
          { i: 'c', x: 0, y: 5, w: 12, h: 1, isStatic: false },
        ],
  );
  let log: string[] = $state([]);
  let grid = $state.raw<ReturnType<typeof GridLayout>>();

  const record = (entry: string): void => {
    log.push(entry);
  };
</script>

<main class="fixture-main">
  <button type="button" data-testid="tidy" onclick={() => grid?.compactNow()}>Tidy up</button>
  <button type="button" data-testid="duplicate" onclick={() => record(`duplicated ${grid?.duplicateItem('a')}`)}>Duplicate a</button>
  <div class="fixture-stage" data-testid="stage">
    <GridLayout
      bind:this={grid}
      bind:layout
      compactType={params.get('compact') === 'none' ? ECompactType.NONE : ECompactType.VERTICAL}
      useCssTransforms={params.get('transforms') !== '0'}
      isMirrored={params.get('mirrored') === '1'}
      responsive={params.get('responsive') === '1'}
      collisionMode={params.get('collision') === 'swap' ? 'swap' : 'push'}
      onBreakpointChanged={(name) => record(`breakpoint ${name}`)}
      onLayoutUpdated={() => record('updated')}
      onItemMove={(i, x, y) => record(`move ${i} ${x} ${y}`)}
      onItemMoved={(i, x, y) => record(`moved ${i} ${x} ${y}`)}
      onItemResize={(i, h, w) => record(`resize ${i} ${h} ${w}`)}
      onItemResized={(i, h, w) => record(`resized ${i} ${h} ${w}`)}
    >
      <Probe />
      {#each layout as entry (entry.i)}
        <GridItem i={entry.i}>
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
