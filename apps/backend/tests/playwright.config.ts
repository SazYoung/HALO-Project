import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./api",
  timeout: 30_000,
  retries: 1,
  reporter: [
    ["list"],
    ["html", { open: "never", outputFolder: "playwright-report/backend" }],
  ],
  webServer: {
    command:
      "PORT=3101 MONITOR_INTERVAL_MS=150 npm --workspace @halo/backend run dev",
    url: "http://127.0.0.1:3101/health",
    reuseExistingServer: false,
    timeout: 120_000,
  },
  use: {
    baseURL: "http://127.0.0.1:3101",
  },
});
