import { defineConfig, devices } from "@playwright/test";
/** E2E needs a seeded database: npm run db:push && npm run db:seed, then `npm run e2e` (starts the dev server itself). */
export default defineConfig({
  testDir: "./e2e", timeout: 60_000, retries: process.env.CI ? 1 : 0, workers: 1, reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000", trace: "retain-on-failure", locale: "en-US" },
  webServer: process.env.E2E_BASE_URL ? undefined : { command: "npm run dev", url: "http://localhost:3000/login", reuseExistingServer: true, timeout: 120_000 },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }, { name: "mobile", use: { ...devices["Pixel 7"] }, testMatch: /pos\.spec\.ts/ }],
});
