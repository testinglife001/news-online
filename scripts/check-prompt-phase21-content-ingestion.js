const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const {
  normalizeTitle,
  textSimilarity,
} = require(path.join(root, "server/services/ingestion.service.js"));

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function assertIncludes(relativePath, text, label = text) {
  assert(read(relativePath).includes(text), `${relativePath} is missing ${label}`);
}

function assertScript(name) {
  const packageJson = require(path.join(root, "package.json"));
  assert(packageJson.scripts?.[name], `package.json is missing script: ${name}`);
}

function assertExport(modulePath, exportName) {
  const mod = require(path.join(root, modulePath));
  assert(typeof mod[exportName] !== "undefined", `${modulePath} is missing export: ${exportName}`);
}

function run() {
  assert(normalizeTitle("  Breaking: Dhaka Flood Plan!  ") === "breaking dhaka flood plan", "normalizeTitle should produce duplicate-safe titles.");
  assert(textSimilarity("Dhaka launches flood response plan", "Dhaka flood response plan launches") > 0.8, "textSimilarity should catch close title duplicates.");

  assertIncludes("server/models/Source.js", "trustLevel", "source trust level");
  assertIncludes("server/models/Source.js", "language", "source language");
  assertIncludes("server/models/IngestedStory.js", "needs_fact_check", "fact-check status");
  assertIncludes("server/models/IngestedStory.js", "duplicateOf", "duplicate story reference");
  assertIncludes("server/services/ingestion.service.js", "generatePackageForStory", "AI MVP package bridge");
  assertIncludes("server/controllers/ingestionController.js", "listStories", "ingestion story review list");
  assertIncludes("server/routes/ingestion.routes.js", 'router.post("/stories/:storyId/generate-package"', "story package route");
  assertIncludes("server/server.js", 'app.use("/api/ingestion"', "ingestion route mount");
  assertIncludes("server/.env.example", "INGESTION_MAX_ITEMS_PER_SOURCE=30", "ingestion max items env");
  assertIncludes("README.md", "Prompt Phase 21", "Phase 21 docs");

  assertExport("server/services/ingestion.service.js", "ingestSource");
  assertExport("server/services/ingestion.service.js", "ingestActiveSources");
  assertExport("server/services/ingestion.service.js", "updateStoryStatus");
  assertExport("server/services/ingestion.service.js", "generatePackageForStory");
  assertScript("check:content-ingestion");

  console.log("Prompt Phase 21 content ingestion checks passed.");
}

try {
  run();
} catch (error) {
  console.error("Prompt Phase 21 content ingestion check failed:", error.message);
  process.exit(1);
}
