const { spawnSync } = require("child_process");

const command = process.execPath;
const playwrightCli = require.resolve("@playwright/test/cli");
const result = spawnSync(
  command,
  [playwrightCli, "test", "-c", "playwright.config.js", "tests/smoke/cms.api.smoke.spec.js"],
  {
    stdio: "inherit",
    env: {
      ...process.env,
      REQUIRE_API: "1",
    },
  }
);

if (result.error) {
  console.error(result.error);
  process.exit(1);
}

if (typeof result.status !== "number") {
  console.error("Playwright API smoke process did not return an exit status.");
  process.exit(1);
}

process.exit(result.status);
