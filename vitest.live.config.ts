import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/** Calls the real outside services. Run in CI, where the network and keys are. */
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: { include: ["tests/live/**/*.test.ts"], setupFiles: ["dotenv/config"], disableConsoleIntercept: true, testTimeout: 40_000 },
});
