const { defineConfig, devices } = require("@playwright/test");

const origin = "http://127.0.0.1:4390";

module.exports = defineConfig({
  testDir: "./tests",
  forbidOnly: Boolean(process.env.CI),
  use: {
    ...devices["Desktop Chrome"],
    baseURL: origin,
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
    ...(process.env.RADAR_CHROMIUM_PATH && {
      launchOptions: { executablePath: process.env.RADAR_CHROMIUM_PATH }
    })
  },
  webServer: {
    command: "node tests/serve.mjs",
    url: origin,
    env: { RADAR_TEST_ORIGIN: origin },
    reuseExistingServer: false
  }
});
