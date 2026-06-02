const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

function assertFile(relativePath) {
  if (!fs.existsSync(path.join(root, relativePath))) {
    throw new Error(`Missing Phase 10 file: ${relativePath}`);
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
  "server/models/SocialAccount.js",
  "server/models/SocialPost.js",
  "server/models/SocialPublishJob.js",
  "server/models/GeneratedSocialAsset.js",
  "server/services/socialContent.service.js",
  "server/services/socialProvider.service.js",
  "server/services/socialAutomation.service.js",
  "server/controllers/socialAutomation.controller.js",
  "server/routes/socialAutomation.routes.js",
  "client/src/pages/admin/social/SocialAutomationDashboard.jsx",
].forEach(assertFile);

assertIncludes("server/server.js", 'app.use("/api/social"', "social route mount");
assertIncludes("server/routes/socialAutomation.routes.js", 'router.post("/drafts"', "draft route");
assertIncludes("server/routes/socialAutomation.routes.js", 'router.post("/posts/:id/schedule"', "schedule route");
assertIncludes("server/routes/socialAutomation.routes.js", 'router.post("/jobs/:id/run"', "run job route");
assertIncludes("server/.env.example", "FACEBOOK_PAGE_ACCESS_TOKEN=", "Facebook token placeholder");
assertIncludes("server/.env.example", "YOUTUBE_REFRESH_TOKEN=", "YouTube refresh token placeholder");
assertIncludes("server/.env.example", "SOCIAL_PUBLISH_DRY_RUN=true", "dry-run guard placeholder");
assertIncludes("client/src/App.jsx", "SocialAutomationDashboard", "social dashboard route");
assertIncludes("client/src/components/admin/Sidebar.jsx", "/admin/social-automation", "social sidebar link");

assertExport("server/services/socialContent.service.js", "generateSocialAssets");
assertExport("server/services/socialContent.service.js", "buildCaption");
assertExport("server/services/socialProvider.service.js", "providerStatus");
assertExport("server/services/socialProvider.service.js", "publishSocialPost");
assertExport("server/services/socialAutomation.service.js", "createSocialDraft");
assertExport("server/services/socialAutomation.service.js", "scheduleSocialPost");
assertExport("server/services/socialAutomation.service.js", "runPublishJob");

console.log("Prompt Phase 10 social automation checks passed.");
