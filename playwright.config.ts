import { defineConfig, devices } from '@playwright/test';

const CI = !!process.env.CI;

/**
 * E2E topology: the host MUST run in dev mode — `resolveEntryUrl()` picks each
 * remote's `devEntryUrl` (localhost:5003–5004) only when `import.meta.env.DEV`
 * is true, so a dev host + both remote dev servers exercises the full runtime
 * federation path without touching the production manifest.
 */
// E2E_HOST_PORT runs the host on another port so a worktree can test its own
// code while another checkout's `pnpm dev` already holds :5173 (reuse would
// silently test THAT checkout's code). Remotes keep their fixed ports.
const HOST_PORT = Number(process.env.E2E_HOST_PORT) || 5173;

export default defineConfig({
  testDir: 'e2e',
  // e2e/deploy is the post-deploy smoke suite — it targets a live Vercel URL
  // and runs via playwright.deploy.config.ts (pnpm test:smoke), never here.
  testIgnore: '**/deploy/**',
  fullyParallel: true,
  forbidOnly: CI,
  retries: CI ? 2 : 0,
  workers: CI ? 1 : undefined,
  reporter: CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${HOST_PORT}`,
    trace: 'on-first-retry',
  },
  projects: [
    // Functional E2E (pnpm test:e2e)
    {
      name: 'chromium',
      testDir: 'e2e',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: [
    {
      command: 'pnpm -C packages/remote-network dev',
      url: 'http://localhost:5003/mf-manifest.json',
      reuseExistingServer: !CI,
      timeout: 120_000,
    },
    {
      command: 'pnpm -C packages/remote-compute dev',
      url: 'http://localhost:5004/mf-manifest.json',
      reuseExistingServer: !CI,
      timeout: 120_000,
    },
    {
      command: HOST_PORT === 5173 ? 'pnpm dev' : `pnpm dev --port ${HOST_PORT}`,
      url: `http://localhost:${HOST_PORT}`,
      reuseExistingServer: !CI,
      timeout: 120_000,
    },
  ],
});
