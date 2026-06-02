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

function assertScript(name) {
  const packageJson = require(path.join(root, "package.json"));
  if (!packageJson.scripts?.[name]) {
    throw new Error(`package.json is missing script: ${name}`);
  }
}

assertIncludes("server/services/aiTtsProvider.service.js", "generateVoiceoverAudio", "real TTS voiceover adapter");
assertIncludes("server/services/aiTtsProvider.service.js", "edge-tts", "Edge TTS adapter");
assertIncludes("server/services/aiTtsProvider.service.js", "piper", "Piper adapter");
assertIncludes("server/services/aiTtsProvider.service.js", "AI_TTS_FALLBACK_TO_PLACEHOLDER", "placeholder fallback guard");
assertIncludes("server/services/aiFfmpegComposer.service.js", "muxVideoWithAudio", "TTS audio muxer");
assertIncludes("server/services/aiRenderWorker.service.js", "generateVoiceoverAudio", "render worker TTS hook");
assertIncludes("server/services/aiRenderWorker.service.js", "AI_RENDER_MUX_TTS_AUDIO", "render worker mux toggle");
assertIncludes("server/models/AiRenderJob.js", "provider", "render output provider metadata");
assertIncludes("server/.env.example", "AI_TTS_PROVIDER=placeholder", "TTS provider env");
assertIncludes("server/.env.example", "EDGE_TTS_VOICE=en-US-AriaNeural", "Edge TTS voice env");
assertIncludes("server/.env.example", "PIPER_MODEL_PATH=", "Piper model env");
assertIncludes("server/.env.example", "AI_RENDER_MUX_TTS_AUDIO=true", "audio mux env");
assertIncludes("README.md", "Prompt Phase 15", "Prompt Phase 15 documentation");

assertExport("server/services/aiTtsProvider.service.js", "generateVoiceoverAudio");
assertExport("server/services/aiTtsProvider.service.js", "providerStatus");
assertExport("server/services/aiTtsProvider.service.js", "selectedTtsProvider");
assertExport("server/services/aiTtsProvider.service.js", "voiceoverText");
assertExport("server/services/aiFfmpegComposer.service.js", "muxVideoWithAudio");
assertScript("check:tts");

console.log("Prompt Phase 15 real TTS provider adapter checks passed.");
