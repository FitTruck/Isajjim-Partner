import { defineConfig } from '@playwright/test';

const baseURL = `http://localhost:${process.env.MOCK_WEB_PORT || 8171}`;

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.e2e.ts',
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL,
    viewport: { width: 393, height: 852 },
  },
  webServer: [
    {
      command: 'npm run mock',
      url: `http://127.0.0.1:${process.env.MOCK_PORT || 8170}/__set`,
    },
    {
      command: 'npm run dev:mock',
      env: { CI: '1', BROWSER: 'none', EXPO_OFFLINE: '1' },
      url: baseURL,
      timeout: 120_000,
    },
  ],
});
