import { defineConfig } from '@playwright/test';

const base = (process.env.PREVIEW_BASE ?? '').trim().replace(/^\/+|\/+$/g, '');
const port = Number(process.env.PORT ?? 4321);
const url = `http://127.0.0.1:${port}/${base ? `${base}/` : ''}`;
// Do not register capability-specific tests in projects that cannot/need not run
// them. The opt-in script selects only the real WebGL cases, not the whole deck.
const exclusions = process.env.TEST_SKILLS_WEBGL === '1' ? [] : [/@webgl\b/];
const nonChromiumExclusions = [...exclusions, /@chromium\b/];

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
    { name: 'chromium', grepInvert: exclusions, use: { browserName: 'chromium' } },
    { name: 'firefox', grepInvert: nonChromiumExclusions, use: { browserName: 'firefox' } },
    { name: 'webkit', grepInvert: nonChromiumExclusions, use: { browserName: 'webkit' } },
  ],
});
