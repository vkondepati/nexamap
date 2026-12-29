// End-to-end tests of the release checklist (docs/RELEASE_CHECKLIST.md).
//   npm run e2e                      desktop app from source, and the web build
//   npm run e2e -- --project=desktop
//   NEXAMAP_EXECUTABLE=<path> ...    test an installed or packaged desktop app
const { defineConfig } = require('@playwright/test');

const webOnly = process.argv.includes('--project=web');
const desktopOnly = process.argv.includes('--project=desktop');
const API_PORT = 8797;
const WEB_PORT = 4183;

module.exports = defineConfig({
  testDir: 'e2e',
  globalSetup: webOnly ? undefined : './e2e/setup.js',
  outputDir: 'dist/e2e/results',
  timeout: 45 * 1000,
  expect: { timeout: 10 * 1000 },
  workers: process.env.CI ? 1 : 3,
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  use: { trace: 'retain-on-failure' },
  projects: [
    ...(webOnly ? [] : [{ name: 'desktop', use: { target: 'desktop' } }]),
    ...(desktopOnly ? [] : [{
      name: 'web',
      use: { target: 'web', baseURL: `http://localhost:${WEB_PORT}`, viewport: { width: 1280, height: 800 } },
    }]),
  ],
  webServer: desktopOnly ? [] : [
    {
      command: 'node server-api/server.js',
      url: `http://localhost:${API_PORT}/health`,
      env: {
        PORT: String(API_PORT),
        AUTH_DB_FILE: ':memory:',
        AUTH_USERS_FILE: 'dist/e2e/no-legacy-accounts.json',
        OPENAI_API_KEY: '',
      },
    },
    {
      command: `npm run web:build && npm run preview --prefix web-app -- --port ${WEB_PORT} --strictPort`,
      url: `http://localhost:${WEB_PORT}/web-app/`,
      env: { NEXAMAP_API_URL: `http://localhost:${API_PORT}` },
    },
  ],
});
