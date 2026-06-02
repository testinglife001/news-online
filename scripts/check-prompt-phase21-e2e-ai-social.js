const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const { runAiSocialDryRunWorkflow } = require(path.join(root, "server/services/aiSocialDryRunWorkflow.service.js"));

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

function assertIncludes(relativePath, text, label = text) {
  const content = read(relativePath);
  if (!content.includes(text)) {
    throw new Error(`${relativePath} is missing ${label}`);
  }
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function assertExport(modulePath, exportName) {
  const mod = require(path.join(root, modulePath));
  if (typeof mod[exportName] === "undefined") {
    throw new Error(`${modulePath} is missing export: ${exportName}`);
  }
}

function assertScript(name) {
  const packageJson = require(path.join(root, "package.json"));
  if (!packageJson.scripts?.[name]) {
    throw new Error(`package.json is missing script: ${name}`);
  }
}

async function run() {
  const result = await runAiSocialDryRunWorkflow({
    outputName: "phase-21-e2e-ai-social-check",
    publicBaseUrl: "https://media.example.com",
  });

  if (result.skipped) {
    console.log(`Prompt Phase 21 e2e AI-social dry-run skipped: ${result.reason}`);
    return;
  }

  assert(result.outputs.some((output) => output.kind === "audio"), "Workflow should produce an audio output.");
  assert(result.outputs.some((output) => output.kind === "video"), "Workflow should produce video outputs.");
  assert(result.finalVideoUrl.startsWith("https://media.example.com/uploads/rendered/"), "Final video URL should use the public media base.");
  assert(result.drafts.length === 2, "Workflow should create Facebook and YouTube draft previews.");
  assert(result.drafts.some((draft) => draft.provider === "facebook" && draft.format === "video"), "Facebook draft should be a video post for 16:9 output.");
  assert(result.drafts.some((draft) => draft.provider === "youtube" && draft.format === "video"), "YouTube draft should be a video post for 16:9 output.");
  assert(result.previews.every((preview) => preview.validation.valid), "Dry-run publish previews should be valid.");
  assert(result.preflights.every((preflight) => preflight.blocked.some((item) => item.includes("SOCIAL_PUBLISH_DRY_RUN"))), "Live preflight should remain blocked by dry-run mode.");
  assert(result.publishDryRuns.every((item) => item.dryRun === true), "Provider executions must remain dry-run only.");

  assertIncludes("server/services/aiSocialDryRunWorkflow.service.js", "runAiSocialDryRunWorkflow", "AI social dry-run workflow");
  assertIncludes("server/services/aiSocialDryRunWorkflow.service.js", "publishSocialPost", "provider dry-run execution");
  assertIncludes("server/services/aiSocialDryRunWorkflow.service.js", "buildPostPublishPreflight", "preflight integration");
  assertIncludes("README.md", "End-to-End AI News-to-Social Dry-Run Workflow Test", "Prompt Phase 21 documentation");
  assertExport("server/services/aiSocialDryRunWorkflow.service.js", "runAiSocialDryRunWorkflow");
  assertExport("server/services/aiSocialDryRunWorkflow.service.js", "buildSyntheticProject");
  assertScript("check:e2e-ai-social");

  console.log("Prompt Phase 21 e2e AI-social dry-run checks passed.");
}

run().catch((error) => {
  console.error("Prompt Phase 21 e2e AI-social dry-run check failed:", error.message);
  process.exit(1);
});
