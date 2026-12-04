import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  use: {
    baseURL: "http://localhost:3103",
    browserName: "chromium",
    ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ? { launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } } : {}),
  },
  webServer: [
    { command: "node e2e/choiceflow-backend.mjs", port: 3199, reuseExistingServer: false },
    { command: "npm run dev -- --hostname localhost --port 3103", url: "http://localhost:3103/nl", reuseExistingServer: false, timeout: 120_000, env: { NEXT_PUBLIC_API_BASE_URL: "http://localhost:3199" } },
  ],
});
