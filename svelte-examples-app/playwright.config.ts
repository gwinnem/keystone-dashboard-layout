import { defineConfig, devices } from '@playwright/test';

/** The port of the preview server. Set `E2E_PORT` to run beside other servers; the default keeps clear of the dev server (4300). */
const port = Number(process.env.E2E_PORT ?? 4301);

/** The path the production build is served from, which is its `base` in `vite.config.ts`. */
const base = '/svelte-examples/';

/**
 * Playwright configuration of the Svelte examples app.
 *
 * The tests run against the production build served by `vite preview` from `/svelte-examples/`, the address the documentation pages link
 * to, so the deployed layout is what gets tested. Never more than 4 workers (repo rule). Run with:
 *   pnpm --dir svelte-examples-app test:e2e
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  workers: 4,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 1,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://127.0.0.1:${port}${base}`,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  webServer: {
    // A build, then preview. The shell chains the two with `&&`. The port is strict so a busy port fails instead of moving.
    // The host is the IPv4 address on purpose: `localhost` may resolve to ::1 first, which Firefox does not retry on refusal.
    command: `pnpm exec vite build && pnpm exec vite preview --host 127.0.0.1 --port ${port} --strictPort`,
    env: { npm_config_loglevel: 'error' },
    url: `http://127.0.0.1:${port}${base}`,
    // Never attach to a server already running on the port: it could be another project's, or an older build of this one.
    reuseExistingServer: false,
    stdout: 'pipe',
    stderr: 'pipe',
    timeout: 120_000,
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
  ],
});
