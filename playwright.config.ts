import { defineConfig, devices } from '@playwright/test';

const previewPort = 4173;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: 'list',
  use: {
    baseURL: `http://127.0.0.1:${previewPort}`,
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'mobile-chromium-375',
      use: {
        ...devices['Pixel 5'],
        viewport: { width: 375, height: 812 },
        browserName: 'chromium',
      },
    },
    {
      name: 'mobile-chromium-320',
      use: {
        ...devices['Pixel 5'],
        viewport: { width: 320, height: 640 },
        browserName: 'chromium',
      },
    },
    {
      name: 'mobile-webkit-iphone13',
      use: {
        ...devices['iPhone 13'],
        browserName: 'webkit',
      },
    },
    {
      name: 'desktop-chromium',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 800 },
      },
    },
  ],
  webServer: {
    command: `npm run preview -- --host 127.0.0.1 --port ${previewPort} --strictPort`,
    url: `http://127.0.0.1:${previewPort}`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
