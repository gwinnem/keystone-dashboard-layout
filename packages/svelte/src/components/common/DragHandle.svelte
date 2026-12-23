<script lang="ts">
  /**
   * A drag handle to place inside a `GridItem`'s content when dragging should start from one element only. Pair it with the item's
   * `dragAllowFrom` prop (`dragAllowFrom=".kdl-draggable-handle"`). Optional: the grid and its items never use it themselves.
   *
   * The visible button sits in the content flow; the real hit area is the small `.kdl-draggable-handle` span, positioned against the
   * grid item (the nearest positioned ancestor), not against this component's own wrapper.
   */
  interface IDragHandleProps {
    /** Text of the visible button. Default `'x'`. */
    text?: string;
    /** Accessible name of the drag handle. Default `'Drag to move'`. */
    label?: string;
  }

  let { text = 'x', label = 'Drag to move' }: IDragHandleProps = $props();
</script>

<span class="kdl-drag-element-text">
  <button type="button">{text}</button>
  <span class="kdl-draggable-handle" role="img" aria-label={label}></span>
</span>
