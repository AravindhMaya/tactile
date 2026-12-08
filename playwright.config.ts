import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  retries: process.env.CI ? 1 : 0,
  use: { baseURL: "http://localhost:3123" },
  webServer: { command: "npx next start -p 3123", url: "http://localhost:3123", reuseExistingServer: !process.env.CI },
});
