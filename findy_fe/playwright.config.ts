import { defineConfig, devices } from '@playwright/test';
import { loadEnv } from 'vite';

// Same .env files as Vite, so specs can read E2E_USER_* (backend test account).
Object.entries(loadEnv('development', process.cwd(), '')).forEach(([name, value]) => {
  process.env[name] ??= value;
});

const PORT = 3100;
const BASE_URL = `http://localhost:${PORT}`;
const isCI = process.env.CI === 'true';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  reporter: isCI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: BASE_URL,
    locale: 'en-US',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    // CI tests the production build; locally the dev server gives faster feedback.
    command: isCI
      ? `npm run build && PORT=${PORT} npm run start`
      : `npm run dev -- --port ${PORT} --strictPort`,
    url: `${BASE_URL}/api/health`,
    reuseExistingServer: !isCI,
    timeout: 180_000,
  },
});
