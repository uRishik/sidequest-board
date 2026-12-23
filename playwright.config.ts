import { defineConfig } from '@playwright/test'

const PORT = 5175

/**
 * Browser tests against the real app and a real Postgres in memory: see
 * supabase/local/server.ts. Every test is a new guest with a board of their
 * own, so they can all run at once.
 */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: 'chrome',
    viewport: { width: 1280, height: 800 },
    trace: 'retain-on-failure',
  },
  webServer: { command: 'npm run demo', env: { PORT: String(PORT) }, port: PORT },
})
