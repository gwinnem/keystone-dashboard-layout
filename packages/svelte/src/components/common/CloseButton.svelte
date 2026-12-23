<script lang="ts">
  /**
   * A close button to place wherever you like, for example in a custom item header. Optional: the grid and its items never use it
   * themselves. It only reports the click; removing the item from the layout is up to the callback.
   *
   * Inside a `GridLayout` its label comes from the grid's `ariaLabels` (the `closeButton` entry, default "Close"); the `ariaLabels`
   * prop overrides the grid's, key by key.
   */
  import { resolveAriaLabels } from 'keystone-dashboard-layout-core';
  import type { IGridAriaLabels } from 'keystone-dashboard-layout-core';
  import { tryGridContext } from '../Grid/grid-context';

  interface ICloseButtonProps {
    /** The id of the item this button closes; handed to `onClose`. */
    i?: string | number;
    /** Called when the button is clicked, with `i`. */
    onClose?: (i: string | number | undefined) => void;
    /** Label overrides for this button. */
    ariaLabels?: IGridAriaLabels;
    /** Extra class on the button. */
    class?: string;
  }

  let { i, onClose, ariaLabels, class: className }: ICloseButtonProps = $props();

  const grid = tryGridContext();
  const label = $derived(resolveAriaLabels(grid?.ariaLabels, ariaLabels).closeButton);
</script>

<button type="button" class={['kdl-custom-close-button', className]} aria-label={label} onclick={() => onClose?.(i)}>
  <span class="kdl-custom-close-button-icon" aria-hidden="true"></span>
</button>
