import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:4391";
export default defineConfig({
  testDir: "./tests/browser",
  // Keep these separate from Vitest's *.test.ts and *.spec.ts.
  testMatch: "**/*.pw.ts",
  workers: 1,
  timeout: 90_000,
  webServer: { command: "node tests/browser/server.ts", url: baseURL },
  use: { baseURL, browserName: "chromium" },
  projects: [
    { name: "computer", use: { viewport: { width: 1280, height: 800 } } },
    { name: "phone", use: { viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true } },
  ],
});
