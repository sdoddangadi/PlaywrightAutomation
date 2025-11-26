import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  testMatch: ['**/*.spec.@(ts|js)', '**/*.setup.@(ts|js)'],
  fullyParallel: true,

  reporter: [
    ['list'], // Console output
  // HTML report: output folder corrected and auto-open enabled so the report appears after a run
  ['html', { outputFolder: 'playwright-report', open: 'always' }],
    ['junit', { outputFile: 'test-results/results.xml' }], // JUnit XML report
    ['json', { outputFile: 'test-results/report.json' }], // JSON report
    ['blob', { outputDir: 'blob-report' }], // Blob report (used for merging in CI)
  ],

  use: {
    trace: 'on-first-retry',
    video: 'retain-on-failure',
    actionTimeout: 30000,      // default timeout per action
    navigationTimeout: 60000,  // increase for slow pages / Firefox
  },

  projects: [
    // Negative login tests
    {
      name: 'auth-tests',
      testMatch: /.*SSP\.login\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], browserName: 'chromium' },
    },
    {
      name: 'auth-tests-firefox',
      testMatch: /.*SSP\.login\.spec\.ts/,
      use: { ...devices['Desktop Firefox'], browserName: 'firefox' },
    },
    {
      name: 'auth-tests-edge',
      testMatch: /.*SSP\.login\.spec\.ts/,
      use: { ...devices['Desktop Edge'], browserName: 'chromium',
        channel: 'msedge', }, 
    },  

    // Setup login
    {
      name: 'setup-chromium',
      testMatch: /.*login\.setup\.(ts|js)/,
      use: { ...devices['Desktop Chrome'], browserName: 'chromium' },
       outputDir: 'test-results/setup-chromium',
    },
    {
      name: 'setup-firefox',
      testMatch: /.*login\.setup\.(ts|js)/,
      use: { ...devices['Desktop Firefox'], browserName: 'firefox' },
      outputDir: 'test-results/setup-firefox',
    },
    {
      name: 'setup-edge',
      testMatch: /.*login\.setup\.(ts|js)/,
      use: { ...devices['Desktop Edge'],browserName: 'chromium',channel: 'msedge',  },
      outputDir: 'test-results/setup-edge',
    },

    // E2E tests (use saved session)
    {
      name: 'e2e-chromium',
      dependencies: ['setup-chromium'],
      testMatch: ['**/*.spec.@(ts|js)'],
      testIgnore: /.*SSP\.login\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], browserName: 'chromium', storageState: 'auth-chromium.json' },
    },
  {
     name: 'e2e-firefox',
     dependencies: ['setup-firefox'],
     testMatch: ['**/*.spec.@(ts|js)'],
     testIgnore: /.*SSP\.login\.spec\.ts/,
     use: { ...devices['Desktop Firefox'], browserName: 'firefox', storageState: 'auth-firefox.json' },
   },

  {
    name: 'e2e-edge',
    dependencies: ['setup-edge'],
    testMatch: ['**/*.spec.@(ts|js)'],
    testIgnore: /.*SSP\.login\.spec\.ts/,
    use: { ...devices['Desktop Edge'], browserName: 'chromium', channel: 'msedge',storageState: 'auth-edge.json' },
  },
], 
});
