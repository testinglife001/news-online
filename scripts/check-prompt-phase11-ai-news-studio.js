const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

function assertFile(relativePath) {
  if (!fs.existsSync(path.join(root, relativePath))) {
    throw new Error(`Missing Phase 11 file: ${relativePath}`);
  }
}

function assertIncludes(relativePath, text, label = text) {
  const content = read(relativePath);
  if (!content.includes(text)) {
    throw new Error(`${relativePath} is missing ${label}`);
  }
}

function assertExport(modulePath, exportName) {
  const mod = require(path.join(root, modulePath));
  if (typeof mod[exportName] === "undefined") {
    throw new Error(`${modulePath} is missing export: ${exportName}`);
  }
}

[
  "server/models/AiPresenterProfile.js",
  "server/models/AiNewsStudioProject.js",
  "server/services/aiNewsStudio.service.js",
  "server/controllers/aiNewsStudio.controller.js",
  "server/routes/aiNewsStudio.routes.js",
  "client/src/pages/admin/social/AiNewsStudioDashboard.jsx",
].forEach(assertFile);

assertIncludes("server/server.js", 'app.use("/api/ai-studio"', "AI studio route mount");
assertIncludes("server/routes/aiNewsStudio.routes.js", 'router.post("/presenters/default"', "default presenter route");
assertIncludes("server/routes/aiNewsStudio.routes.js", 'router.post("/projects/generate"', "project generation route");
assertIncludes("server/routes/aiNewsStudio.routes.js", 'router.post("/projects/:id/queue-render"', "render queue route");
assertIncludes("server/.env.example", "AI_NEWS_STUDIO_TEXT_PROVIDER=", "AI studio text provider env");
assertIncludes("server/.env.example", "AI_NEWS_STUDIO_REQUIRE_DISCLOSURE=true", "AI disclosure guard env");
assertIncludes("client/src/App.jsx", "AiNewsStudioDashboard", "AI news studio admin route");
assertIncludes("client/src/components/admin/Sidebar.jsx", "/admin/ai-news-studio", "AI news studio sidebar link");

assertExport("server/services/aiNewsStudio.service.js", "generateStudioProject");
assertExport("server/services/aiNewsStudio.service.js", "queueRender");
assertExport("server/services/aiNewsStudio.service.js", "buildScenes");
assertExport("server/services/aiNewsStudio.service.js", "buildVoiceoverScript");

console.log("Prompt Phase 11 AI news studio checks passed.");
