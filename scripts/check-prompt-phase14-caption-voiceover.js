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

function assertExport(modulePath, exportName) {
  const mod = require(path.join(root, modulePath));
  if (typeof mod[exportName] === "undefined") {
    throw new Error(`${modulePath} is missing export: ${exportName}`);
  }
}

assertIncludes("server/services/aiFfmpegComposer.service.js", "composeCaptionedSceneVideo", "captioned scene composer");
assertIncludes("server/services/aiFfmpegComposer.service.js", "composeVoiceoverAudio", "voiceover audio composer");
assertIncludes("server/services/aiFfmpegComposer.service.js", "drawtext", "burned caption drawtext filter");
assertIncludes("server/services/aiRenderWorker.service.js", "generateVoiceoverAudio", "worker audio output hook");
assertIncludes("server/services/aiRenderWorker.service.js", "composeCaptionedSceneVideo", "worker captioned video hook");
assertIncludes("server/.env.example", "AI_RENDER_CAPTIONED_SCENES=true", "captioned scenes env");
assertIncludes("server/.env.example", "AI_RENDER_PLACEHOLDER_VOICEOVER=true", "placeholder voiceover env");

assertExport("server/services/aiFfmpegComposer.service.js", "composeCaptionedSceneVideo");
assertExport("server/services/aiFfmpegComposer.service.js", "composeVoiceoverAudio");
assertExport("server/services/aiFfmpegComposer.service.js", "buildSceneClipArgs");
assertExport("server/services/aiFfmpegComposer.service.js", "buildSceneFilter");
assertExport("server/services/aiFfmpegComposer.service.js", "videoDimensionsFor");

console.log("Prompt Phase 14 caption and voiceover checks passed.");
