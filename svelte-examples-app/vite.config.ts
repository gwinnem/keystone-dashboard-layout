import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';

/** Vite configuration of the examples app. The package is consumed as built (`link:../packages/svelte`), as an app of yours would. */
export default defineConfig({
  plugins: [svelte()],
  server: { port: 4300 },
});
