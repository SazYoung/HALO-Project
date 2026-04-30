import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  timeout: 30_000,
  retries: 1,
  reporter: [
    ["list"],
    ["html", { open: "never", outputFolder: "playwright-report/frontend" }],
  ],
  webServer: [
    {
      command:
        "PORT=3100 MONITOR_INTERVAL_MS=250 npm --workspace @halo/backend run dev",
      url: "http://127.0.0.1:3100/health",
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      command:
        "VITE_API_BASE_URL=http://127.0.0.1:3100 npm --workspace @halo/frontend run dev -- --host 127.0.0.1 --port 4174",
      url: "http://127.0.0.1:4174",
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
  use: {
    baseURL: "http://127.0.0.1:4174",
    trace: "on-first-retry",
  },
});
