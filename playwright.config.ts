import webpush from "web-push";
import os from "node:os";
import path from "node:path";
import { defineConfig } from "@playwright/test";

const vapid = webpush.generateVAPIDKeys();

export default defineConfig({
  testDir: "tests/e2e",
  workers: 1, // one SMTP test port
  use: {
    baseURL: "http://localhost:3100",
    // Point at a preinstalled Chromium when Playwright's own download is unavailable.
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined },
  },
  webServer: {
    command: "pnpm start -p 3100",
    url: "http://localhost:3100",
    reuseExistingServer: false,
    env: { BETTER_AUTH_URL: "http://localhost:3100", SMTP_URL: "smtp://127.0.0.1:2525", UPLOAD_DIR: path.join(os.tmpdir(), "planty-e2e-uploads"),
      // Identification is tested against a stand-in; the real service is checked by tests/live.
      PLANTNET_API_URL: "http://127.0.0.1:2626", PLANTNET_API_KEY: "test-key",
      GEMINI_API_URL: "http://127.0.0.1:2627", GEMINI_API_KEY: "test-key",
      VAPID_PUBLIC_KEY: vapid.publicKey, VAPID_PRIVATE_KEY: vapid.privateKey },
  },
  projects: [
    { name: "mobile", use: { viewport: { width: 375, height: 740 } } },
    { name: "tablet", use: { viewport: { width: 820, height: 1100 } } },
    { name: "desktop", use: { viewport: { width: 1366, height: 850 } } },
  ],
});
