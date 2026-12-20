import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright configuration for keystone-dashboard-layout-svelte.
 *
 * Tests run against `./e2e-fixture`, a minimal Vite + Svelte harness that imports the library from `src/`, so tests always exercise
 * current, uncompiled source. Same structure as the React package's own configuration; port 5176 keeps the dev servers apart.
 *
 * Never more than 4 workers (repo rule). Run with:
 *   pnpm exec playwright install        (first time only)
 *   pnpm run test:e2e
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  workers: 4,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 1,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:5176',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'pnpm exec vite --config e2e-fixture/vite.config.ts',
    env: { npm_config_loglevel: 'error' },
    url: 'http://localhost:5176',
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
});
