import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';

/**
 * Vite configuration of the examples app. The package is consumed as built (`link:../packages/svelte`), as an app of yours would.
 * A build is served from `/svelte-examples/` of the documentation domain, which is the address the documentation pages link to; the
 * development server serves from the root. `vite preview` serves a build, so it uses the build's base too. The app routes by the URL
 * hash, so no host rewrite rule is needed.
 */
export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? '/svelte-examples/' : '/',
  plugins: [svelte()],
  server: { port: 4300 },
}));
