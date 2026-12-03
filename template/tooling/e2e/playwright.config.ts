import { defineConfig, devices } from '@playwright/test'

const externalBaseUrl = process.env.E2E_BASE_URL

export default defineConfig({
  testDir: './tests',
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: externalBaseUrl ?? 'http://localhost:8082',
    trace: 'retain-on-failure',
  },
  // Without E2E_BASE_URL, build the web app and serve the static export with SPA
  // fallback, so deep links such as /profile work as they do behind the CDN.
  webServer: externalBaseUrl
    ? undefined
    : {
        command: 'pnpm --filter @minda/app build && node serve-spa.ts ../../apps/app/dist 8082',
        url: 'http://localhost:8082',
        reuseExistingServer: !process.env.CI,
        timeout: 240_000,
      },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
})
