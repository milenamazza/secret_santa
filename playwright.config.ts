import { defineConfig, devices } from '@playwright/test'
export default defineConfig({
  testDir: './tests/browser',
  fullyParallel: false,
  workers: 1,
  timeout: 30000,
  use: {
    baseURL: 'http://127.0.0.1:5173',
    channel: process.env.CI ? undefined : 'msedge',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 1100 } },
    },
  ],
  webServer: process.env.ELFI_EXTERNAL_SERVER
    ? undefined
    : [
        {
          command: 'npm run dev -- --port 5173 --strictPort',
          url: 'http://127.0.0.1:5173',
          reuseExistingServer: !process.env.CI,
          timeout: 30000,
          env: {
            VITE_SUPABASE_URL: '',
            VITE_SUPABASE_PUBLISHABLE_KEY: '',
            VITE_TURNSTILE_SITE_KEY: '',
          },
        },
        {
          command: 'npm run dev -- --port 5175 --strictPort --bypass-lock',
          url: 'http://127.0.0.1:5175',
          reuseExistingServer: !process.env.CI,
          timeout: 30000,
          env: {
            VITE_SUPABASE_URL: 'http://127.0.0.1:54321',
            VITE_SUPABASE_PUBLISHABLE_KEY: 'test-public-key',
            VITE_TURNSTILE_SITE_KEY: '',
          },
        },
      ],
})
