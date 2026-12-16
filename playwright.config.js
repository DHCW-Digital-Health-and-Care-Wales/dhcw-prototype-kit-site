'use strict';

const { defineConfig, devices } = require('@playwright/test');

const PORT = 4174;

const server = (port, env = {}) => ({
  command: `node scripts/serve-test-site.js ${port}`,
  env,
  url: `http://localhost:${port}/index.html`,
  reuseExistingServer: !process.env.CI,
  timeout: 30000,
});

module.exports = defineConfig({
  testDir: 'specs/e2e',
  fullyParallel: true,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
  },
  webServer: [
    server(PORT),
    // The same site with analytics on, for cookies.spec.js.
    server(PORT + 1, { CLARITY_PROJECT_ID: 'test-project' }),
  ],
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
});
