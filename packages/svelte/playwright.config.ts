import { defineConfig, devices } from '@playwright/test';

/**
 * The port of the fixture's dev server. The fixture's Vite config reads the same variable, so the two always agree. Set `E2E_PORT` to
 * run beside other Playwright servers; the default is kept away from the ports the other packages use.
 */
const port = Number(process.env.E2E_PORT ?? 5186);

/**
 * Playwright configuration for keystone-dashboard-layout-svelte.
 *
 * Tests run against `./e2e-fixture`, a minimal Vite + Svelte harness that imports the library from `src/`, so tests always exercise
 * current, uncompiled source. Same structure as the React package's own configuration; its own port keeps the dev servers apart.
 *
 * Never more than 4 workers (repo rule), and never a retry (a flaky scenario is fixed). Run with:
 *   pnpm exec playwright install        (first time only)
 *   pnpm run test:e2e
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  workers: 4,
  forbidOnly: !!process.env.CI,
  // No retries: a scenario that fails once is a flaky scenario to fix, not one to retry into passing (backlog criterion of #219).
  retries: 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    // `127.0.0.1`, not `localhost`: Firefox can resolve `localhost` to `::1` first and get a refused connection on its first page load.
    baseURL: `http://127.0.0.1:${port}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    // A production build of the fixture, served by `vite preview`, not the dev server: the browsers then load one bundle instead of
    // hundreds of separate modules, which keeps Firefox's page loads short with four workers. The build runs from the library source,
    // so it is always current. Playwright starts this through the system shell, where `&&` chains the two commands.
    command: 'pnpm exec vite build --config e2e-fixture/vite.config.ts && pnpm exec vite preview --config e2e-fixture/vite.config.ts',
    env: { npm_config_loglevel: 'error' },
    url: `http://127.0.0.1:${port}`,
    // Never attach to a server already running on the port: it could be another project's, or an older build of this one.
    reuseExistingServer: false,
    // The server's own output goes into the test log, so a server that does not come up says why instead of just timing out.
    stdout: 'pipe',
    stderr: 'pipe',
    // The build and the start together; a cold cache needs far more than the default 60s.
    timeout: 120_000,
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
});
