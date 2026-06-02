const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

function assertFile(relativePath) {
  if (!fs.existsSync(path.join(root, relativePath))) {
    throw new Error(`Missing Phase 13 file: ${relativePath}`);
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

assertFile("server/services/aiFfmpegComposer.service.js");
assertIncludes("server/services/aiRenderWorker.service.js", "composeFfmpegVideo", "FFmpeg composition hook");
assertIncludes("server/models/AiRenderJob.js", '"ffmpeg"', "FFmpeg render engine enum");
assertIncludes("server/.env.example", "AI_RENDER_COMPOSE_VIDEO=false", "FFmpeg compose toggle");
assertIncludes("server/.env.example", "AI_RENDER_FFMPEG_TIMEOUT_MS=120000", "FFmpeg timeout env");
assertIncludes("client/src/pages/admin/social/AiNewsStudioDashboard.jsx", 'value="ffmpeg"', "admin FFmpeg engine option");

assertExport("server/services/aiFfmpegComposer.service.js", "composeFfmpegVideo");
assertExport("server/services/aiFfmpegComposer.service.js", "buildFfmpegArgs");
assertExport("server/services/aiFfmpegComposer.service.js", "buildFfmpegCommand");
assertExport("server/services/aiFfmpegComposer.service.js", "hasFfmpeg");
assertExport("server/services/aiFfmpegComposer.service.js", "videoSizeFor");
assertExport("server/services/aiFfmpegComposer.service.js", "totalDuration");

console.log("Prompt Phase 13 FFmpeg composer checks passed.");
