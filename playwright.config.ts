import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  use: {
    baseURL: "http://localhost:3100",
    // Point at a preinstalled Chromium when Playwright's own download is unavailable.
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined },
  },
  webServer: { command: "pnpm start -p 3100", url: "http://localhost:3100", reuseExistingServer: false },
  projects: [
    { name: "mobile", use: { viewport: { width: 375, height: 740 } } },
    { name: "tablet", use: { viewport: { width: 820, height: 1100 } } },
    { name: "desktop", use: { viewport: { width: 1366, height: 850 } } },
  ],
});
