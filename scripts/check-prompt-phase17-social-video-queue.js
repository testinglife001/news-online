const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

function assertIncludes(relativePath, text, label = text) {
  const content = read(relativePath);
  if (!content.includes(text)) {
    throw new Error(`${relativePath} is missing ${label}`);
  }
}

function assertFile(relativePath) {
  if (!fs.existsSync(path.join(root, relativePath))) {
    throw new Error(`Missing Phase 17 file: ${relativePath}`);
  }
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

assertFile("server/services/socialVideoQueue.service.js");
assertIncludes("server/models/SocialPost.js", "renderJob", "render job social post link");
assertIncludes("server/models/SocialPost.js", "studioProject", "studio project social post link");
assertIncludes("server/models/GeneratedSocialAsset.js", '"video"', "rendered video asset kind");
assertIncludes("server/services/socialVideoQueue.service.js", "createDraftsFromRenderJob", "render job to social draft bridge");
assertIncludes("server/services/socialVideoQueue.service.js", "SocialPublishJob.insertMany", "publish job creation");
assertIncludes("server/controllers/socialAutomation.controller.js", "createVideoDraftsFromRenderJob", "social video draft controller");
assertIncludes("server/routes/socialAutomation.routes.js", 'router.post("/render-jobs/:id/video-drafts"', "render job video draft route");
assertIncludes("client/src/pages/admin/social/AiNewsStudioDashboard.jsx", "/api/social/render-jobs/", "AI Studio social draft action");
assertIncludes("client/src/pages/admin/social/AiNewsStudioDashboard.jsx", "Social Drafts", "social drafts button");
assertIncludes("README.md", "Prompt Phase 17", "Prompt Phase 17 documentation");

assertExport("server/services/socialVideoQueue.service.js", "createDraftsFromRenderJob");
assertExport("server/services/socialVideoQueue.service.js", "createRenderedVideoAssets");
assertExport("server/services/socialVideoQueue.service.js", "pickRenderedVideo");
assertExport("server/services/socialVideoQueue.service.js", "socialFormatFor");
assertScript("check:social-video-queue");

console.log("Prompt Phase 17 social video queue checks passed.");
