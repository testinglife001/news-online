const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

function assertFile(relativePath) {
  if (!fs.existsSync(path.join(root, relativePath))) {
    throw new Error(`Missing Phase 12 file: ${relativePath}`);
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
  "server/models/AiRenderJob.js",
  "server/services/aiRenderWorker.service.js",
  "server/controllers/aiRender.controller.js",
  "server/routes/aiRender.routes.js",
].forEach(assertFile);

assertIncludes("server/server.js", 'app.use("/api/ai-render"', "AI render route mount");
assertIncludes("server/routes/aiRender.routes.js", 'router.post("/jobs"', "render queue route");
assertIncludes("server/routes/aiRender.routes.js", 'router.post("/jobs/:id/run"', "render run route");
assertIncludes("server/controllers/aiNewsStudio.controller.js", "queueRenderJob", "AI studio creates render job");
assertIncludes("server/.env.example", "AI_RENDER_ENGINE=local-artifact", "render engine env");
assertIncludes("server/.env.example", "FFMPEG_PATH=ffmpeg", "ffmpeg path env");
assertIncludes("client/src/pages/admin/social/AiNewsStudioDashboard.jsx", "/api/ai-render/jobs", "admin render job API");
assertIncludes("client/src/pages/admin/social/AiNewsStudioDashboard.jsx", "Local render artifacts generated", "admin run render message");

assertExport("server/services/aiRenderWorker.service.js", "queueRenderJob");
assertExport("server/services/aiRenderWorker.service.js", "runRenderJob");
assertExport("server/services/aiRenderWorker.service.js", "buildSrt");
assertExport("server/services/aiRenderWorker.service.js", "buildThumbnailSvg");
assertExport("server/services/aiRenderWorker.service.js", "buildFfmpegCommand");

console.log("Prompt Phase 12 render worker checks passed.");
