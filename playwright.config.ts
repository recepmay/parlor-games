import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;
const isOnGitHub = process.env.CI !== undefined;

/**
 * The end-to-end tests open the built site in a real browser, see `e2e/`. They use the Chrome that
 * is on the computer, so there is no browser to download. `PLAYWRIGHT_CHROMIUM` names another one.
 */
export default defineConfig({
  expect: { timeout: 10_000 },
  forbidOnly: isOnGitHub,
  fullyParallel: true,
  outputDir: 'test-results',
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { height: 800, width: 1280 } },
    },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
  reporter: isOnGitHub ? [['github'], ['html', { open: 'never' }]] : [['list']],
  // Only a machine that is shared with others is busy enough to need another try.
  retries: isOnGitHub ? 2 : 0,
  testDir: 'e2e',
  // A few games take many turns.
  timeout: 120_000,
  use: {
    actionTimeout: 10_000,
    baseURL: `http://localhost:${PORT}`,
    ...(process.env.PLAYWRIGHT_CHROMIUM
      ? { launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM } }
      : { channel: 'chrome' }),
    locale: 'en-GB',
    // The offline test turns it on for itself. Everywhere else it would only hide a missing file.
    serviceWorkers: 'block',
    timezoneId: 'Europe/Amsterdam',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `node scripts/serve-build.mjs ${PORT}`,
    reuseExistingServer: !isOnGitHub,
    url: `http://localhost:${PORT}/`,
  },
});
