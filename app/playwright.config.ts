import { defineConfig, devices } from '@playwright/test'

const port = 4173
const baseURL = `http://localhost:${String(port)}`
const isCI = Boolean(process.env['CI'])

// Built app via `vite preview`: closer to production and steadier than the dev server.
export default defineConfig({
  testDir: './e2e',
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  reporter: isCI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL,
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `npm run build && npm run preview -- --port ${String(port)} --strictPort`,
    url: baseURL,
    reuseExistingServer: !isCI,
  },
})
