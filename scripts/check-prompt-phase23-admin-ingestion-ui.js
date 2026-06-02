const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");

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

function run() {
  const page = "client/src/pages/admin/ingestion/IngestionReviewDashboard.jsx";
  assert(fs.existsSync(path.join(root, page)), "Ingestion review dashboard page is missing.");
  assertIncludes(page, "/api/ingestion/status", "ingestion status API call");
  assertIncludes(page, "/api/ingestion/sources", "source list/create API call");
  assertIncludes(page, "/api/ingestion/stories", "story review API call");
  assertIncludes(page, "/api/ai-studio/providers", "provider preflight API call");
  assertIncludes(page, "generate-package", "AI package generation action");
  assertIncludes(page, "StatusBadge", "review status badge");
  assertIncludes(page, "ProviderBadge", "provider readiness badge");
  assertIncludes("client/src/App.jsx", "IngestionReviewDashboard", "admin ingestion route import");
  assertIncludes("client/src/App.jsx", 'path="ingestion-review"', "admin ingestion route");
  assertIncludes("client/src/components/admin/Sidebar.jsx", "Ingestion Review", "sidebar link");
  assertIncludes("README.md", "Prompt Phase 23", "Phase 23 documentation");
  assertScript("check:admin-ingestion-ui");
  console.log("Prompt Phase 23 admin ingestion UI checks passed.");
}

try {
  run();
} catch (error) {
  console.error("Prompt Phase 23 admin ingestion UI check failed:", error.message);
  process.exit(1);
}
