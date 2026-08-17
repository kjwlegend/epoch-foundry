import { defineConfig, devices } from "@playwright/test";

/**
 * Frozen visual-candidate verification only.
 *
 * This config intentionally does not participate in `npm run test:e2e`.
 * It preserves deterministic evidence for rejected/retired R5-R7 UI-shell
 * candidates without treating their trade dress as current product behavior.
 */
export default defineConfig({
  testDir: "./apps/web/e2e",
  testMatch: [
    "ui-shell-atlas-candidate.spec.ts",
    "ui-shell-atlas-v2-readability.spec.ts",
    "ui-shell-atlas-v2-r5.spec.ts",
    "ui-shell-atlas-v2-r5-accessibility.spec.ts",
    "ui-shell-atlas-v2-r6-glyphs.spec.ts",
    "ui-shell-atlas-v2-r6-scroll.spec.ts",
    "ui-shell-atlas-v2-r7-safe-frame.spec.ts"
  ],
  fullyParallel: true,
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
