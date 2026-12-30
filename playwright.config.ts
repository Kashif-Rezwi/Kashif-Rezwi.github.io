import { defineConfig } from '@playwright/test';

const base = (process.env.PREVIEW_BASE ?? '').trim().replace(/^\/+|\/+$/g, '');
const port = Number(process.env.PORT ?? 4321);
const url = `http://127.0.0.1:${port}/${base ? `${base}/` : ''}`;

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  fullyParallel: true,
  // Limit concurrent rendering on shared CI runners; keep local parallelism.
  workers: process.env.CI ? 2 : 4,
  use: { baseURL: url, trace: 'retain-on-failure' },
  webServer: {
    command: 'npm run preview',
    url,
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'firefox', use: { browserName: 'firefox' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
});
