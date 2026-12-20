import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/**
 * Svelte compiler configuration, shared by the Vite plugin (tests and the e2e fixture), `svelte-check` and `svelte-package`.
 * `vitePreprocess` compiles the `<script lang="ts">` blocks.
 */
export default {
  preprocess: vitePreprocess(),
};
