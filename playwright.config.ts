import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./apps/web/e2e",
  fullyParallel: true,
  // The production gate covers the current V5 desktop playable route.
  // Pixi worlds load several texture atlases per page. Capping local and CI
  // concurrency keeps fixed-step and first-frame assertions meaningful. Two
  // workers is the measured stable ceiling for the current atlas stack; four
  // workers produced renderer-readiness failures before feature assertions.
  workers: 2,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: [["html", { open: "never" }], ["list"]],
  use: {
    baseURL: "http://127.0.0.1:4173",
    trace: "retain-on-failure",
    screenshot: "only-on-failure"
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } }
  ],
  webServer: {
    command: "npm exec vite -- apps/web --host=127.0.0.1 --port=4173",
    url: "http://127.0.0.1:4173",
    reuseExistingServer: !process.env.CI
  }
});
