import { defineConfig } from 'vite';
import * as path from 'path';
import { fileURLToPath } from 'url';
import vue from '@vitejs/plugin-vue';
import dts from 'vite-plugin-dts';
import { fixDeclarationExtensions } from '../../scripts/dts-extensions.mjs';

// See vitest.config.js's matching comment for why this isn't just
// `import.meta.dirname` directly — Node 18 (still supported per this
// project's own `engines.node`) doesn't have it.
const __dirname = import.meta.dirname ?? path.dirname(fileURLToPath(import.meta.url));

// The `@/core/*` alias makes vite-plugin-dts emit relative specifiers into
// the sibling core package's source (`../../../core/src/<path>`), which
// is not in the published tarball. Rewrite them to core's types-only
// `./types/*` subpath export instead (see packages/core/package.json).
// Matches any quoting/form: `from '...'`, `import('...')`, `export ... from '...'`.
const CORE_SRC_PATH = /(?:\.\.\/)+core\/src\/([^'"`\s]+)/g;
const CORE_SRC_BARREL = /(?:\.\.\/)+core\/src(?=['"`])/g;
const rewriteCoreSrcSpecifiers = content =>
  content.replace(CORE_SRC_PATH, `keystone-dashboard-layout-core/types/$1`).replace(CORE_SRC_BARREL, `keystone-dashboard-layout-core`);

export default defineConfig({
  build: {
    emptyOutDir: true,
    lib: {
      entry: path.resolve(__dirname, `src/components/index.ts`),
      fileName: format => `keystone-dashboard-layout-vue.${format}.js`,
      formats: [
        `es`,
        `umd`,
      ],
      name: `KeystoneDashboardLayoutVue`,
    },
    outDir: `./dist`,
    rollupOptions: {
      external: [`vue`],
      output: {
        globals: {
          vue: `Vue`,
        },
      },
    },
  },
  define: { 'process.env': {} },
  plugins: [
    vue(),
    // Generates dist/types/**, rewriting the `@/*` path alias to real
    // relative imports in the emitted .d.ts files — `vue-tsc
    // --emitDeclarationOnly` alone preserves the alias verbatim, which
    // resolves fine inside this repo but is a nonexistent module path for
    // anyone consuming the published package (see docs/REFACTORING.md).
    // `vite-plugin-dts` was already a devDependency but wasn't wired up
    // anywhere before this.
    dts({
      // This package is `"type": "module"`, so under `moduleResolution: node16`/`nodenext` its declarations need explicit
      // `.js` extensions on relative specifiers. See scripts/dts-extensions.mjs (GitHub issue #10).
      afterBuild: fixDeclarationExtensions,
      entryRoot: `src`,
      outDir: `dist/types`,
      tsconfigPath: `./tsconfig.build-types.json`,
      beforeWriteFile: (filePath, content) => ({
        filePath,
        content: filePath.endsWith(`.d.ts`) ? rewriteCoreSrcSpecifiers(content) : content,
      }),
    }),
  ],
  resolve: {
    alias: {
      // Order matters here: Vite/rollup-plugin-alias matches in insertion
      // order and stops at the first hit, so these more-specific entries
      // (pointing into the extracted @keystone-dashboard-layout/core
      // package) must come before the generic '@' catch-all below, or
      // they'd never be reached.
      '@/core': path.resolve(__dirname, `../core/src`),
      '@/components/Grid/layout-definition': path.resolve(__dirname, `../core/src/layout-definition`),
      '@': path.resolve(__dirname, `./src`),
    },
  },
  server: {
    // Only auto-open for a real interactive dev session — CI (and
    // Playwright's own `webServer`, which starts this exact command)
    // shouldn't try to launch a browser window.
    open: !process.env.CI,
    port: 9000,
  },
});
